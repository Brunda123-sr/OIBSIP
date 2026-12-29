import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import FormField from "../components/FormField";
import Notice from "../components/Notice";
import { MAX_LINES, MAX_QUANTITY, useCart } from "../context/CartContext";
import { usePayment } from "../context/PaymentContext";
import useMenu from "../hooks/useMenu";
import { API, getErrorMessage } from "../services/api";
import { describePizza, formatPrice } from "../services/format";

function OrderSummary() {
    const navigate = useNavigate();
    const payForOrder = usePayment();
    const { lines, setQuantity, clearCart } = useCart();
    const { menu, error: menuError } = useMenu();
    const [phone, setPhone] = useState("");
    const [address, setAddress] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    if (!menu) {
        return menuError ? <Notice error={menuError} /> : <p>Loading your order...</p>;
    }

    const ingredients = new Map(
        Object.values(menu.ingredients).flat().map((item) => [item.id, item])
    );

    const rows = lines.map((line) => {
        const [base, sauce, cheese, ...vegetables] = [line.base, line.sauce, line.cheese, ...line.vegetables]
            .map((id) => ingredients.get(id));
        const parts = [base, sauce, cheese, ...vegetables];

        // An ingredient can be missing if the menu changed since it was added
        if (parts.some((item) => !item)) {
            return { ...line, removed: true, price: 0 };
        }

        return {
            ...line,
            price: parts.reduce((sum, item) => sum + item.price, 0),
            description: describePizza({
                base: base.name,
                sauce: sauce.name,
                cheese: cheese.name,
                vegetables: vegetables.map((item) => item.name)
            })
        };
    });

    const total = rows.reduce((sum, row) => sum + row.price * row.quantity, 0);
    const problem = rows.some((row) => row.removed)
        ? "Remove the pizzas that are no longer available to continue."
        : rows.length > MAX_LINES
          ? `One order can hold ${MAX_LINES} different pizzas. Remove some to continue.`
          : "";

    const handlePay = async (event) => {
        event.preventDefault();
        setError("");
        setBusy(true);

        let response;

        try {
            response = await API.post("/orders", {
                phone,
                address,
                items: lines.map(({ name, base, sauce, cheese, vegetables, quantity }) => ({
                    name, base, sauce, cheese, vegetables, quantity
                }))
            });
        } catch (err) {
            setError(getErrorMessage(err));
            setBusy(false);
            return;
        }

        // The order is saved now. If payment fails, it waits in My orders.
        const { order, checkout } = response.data;
        let notice;

        try {
            notice = (await payForOrder(order, checkout))
                ? { success: "Payment received. Your order is with the kitchen." }
                : { error: "The payment was not completed. You can still pay for the order below." };
        } catch (err) {
            notice = { error: `${err.response ? getErrorMessage(err) : err.message} Press Pay on the order below to try again.` };
        }

        clearCart();
        navigate("/orders", { state: notice });
    };

    if (rows.length === 0) {
        return (
            <section className="empty">
                <h1>Your cart is empty</h1>
                <p>Pick a pizza from the <Link to="/dashboard">menu</Link> or <Link to="/build">build your own</Link>.</p>
            </section>
        );
    }

    return (
        <div className="summary">
            <section>
                <h1>Order summary</h1>
                <ul className="summary-lines">
                    {rows.map((row) => (
                        <li key={row.key}>
                            <div>
                                <h2>{row.name}</h2>
                                <p>{row.removed ? "No longer available" : row.description}</p>
                            </div>
                            <div className="quantity">
                                <button aria-label={`One less ${row.name}`} onClick={() => setQuantity(row.key, row.quantity - 1)}>−</button>
                                <span aria-label="Quantity">{row.quantity}</span>
                                <button
                                    aria-label={`One more ${row.name}`}
                                    disabled={row.quantity >= MAX_QUANTITY}
                                    onClick={() => setQuantity(row.key, row.quantity + 1)}
                                >+</button>
                                <button className="link-button" onClick={() => setQuantity(row.key, 0)}>Remove</button>
                            </div>
                            <strong>{formatPrice(row.price * row.quantity)}</strong>
                        </li>
                    ))}
                </ul>
                <p className="summary-total"><span>Total to pay</span><strong>{formatPrice(total)}</strong></p>
            </section>

            <form className="panel" onSubmit={handlePay}>
                <h2>Delivery details</h2>
                <Notice error={error || problem} />
                <FormField
                    label="Mobile number"
                    name="phone"
                    type="tel"
                    autoComplete="tel-national"
                    pattern="[6-9][0-9]{9}"
                    title="10-digit mobile number"
                    hint="10 digits, without +91"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                />
                <div className="form-group">
                    <label htmlFor="address">Delivery address</label>
                    <textarea
                        id="address"
                        rows="3"
                        autoComplete="street-address"
                        minLength={10}
                        maxLength={300}
                        required
                        value={address}
                        onChange={(event) => setAddress(event.target.value)}
                    />
                </div>
                <button className="button" type="submit" disabled={busy || !!problem}>
                    {busy ? "Waiting for payment..." : `Pay ${formatPrice(total)}`}
                </button>
            </form>
        </div>
    );
}

export default OrderSummary;
