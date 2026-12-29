import { Link } from "react-router-dom";
import Notice from "../components/Notice";
import OrderCard from "../components/OrderCard";
import PizzaArt from "../components/PizzaArt";
import { useCart } from "../context/CartContext";
import useMenu from "../hooks/useMenu";
import useMyOrders from "../hooks/useMyOrders";
import { formatPrice } from "../services/format";

const names = (items) => items.map((item) => item.name);
const ids = (items) => items.map((item) => item.id);

function Dashboard() {
    const { menu, error } = useMenu();
    const { orders } = useMyOrders();
    const { lines, addPizza } = useCart();

    const latest = orders?.filter((order) => order.paymentStatus === "paid").slice(0, 2) || [];

    return (
        <>
            {latest.length > 0 && (
                <section aria-labelledby="track-title">
                    <div className="section-title">
                        <h2 id="track-title">Track your orders</h2>
                        <Link to="/orders">See all orders</Link>
                    </div>
                    <div className="order-list">
                        {latest.map((order) => <OrderCard key={order._id} order={order} />)}
                    </div>
                </section>
            )}

            <section aria-labelledby="menu-title">
                <div className="section-title">
                    <h1 id="menu-title">Pizzas on the menu</h1>
                    <Link className="button" to="/build">Build your own</Link>
                </div>

                <Notice error={error} />
                {!menu && !error && <p>Loading the menu...</p>}

                <ul className="pizza-grid">
                    {menu?.pizzas.map((pizza) => {
                        const inCart = lines
                            .filter((line) => line.name === pizza.name)
                            .reduce((sum, line) => sum + line.quantity, 0);

                        return (
                            <li className="pizza-card" key={pizza.id}>
                                <PizzaArt
                                    base={pizza.base.name}
                                    sauce={pizza.sauce.name}
                                    cheese={pizza.cheese.name}
                                    vegetables={names(pizza.vegetables)}
                                />
                                <h2>{pizza.name}</h2>
                                <p>{pizza.description}</p>
                                <div className="pizza-card-footer">
                                    <strong>{formatPrice(pizza.price)}</strong>
                                    <button
                                        className="button"
                                        disabled={!pizza.available}
                                        aria-label={`Add ${pizza.name} to cart`}
                                        onClick={() =>
                                            addPizza({
                                                name: pizza.name,
                                                base: pizza.base.id,
                                                sauce: pizza.sauce.id,
                                                cheese: pizza.cheese.id,
                                                vegetables: ids(pizza.vegetables)
                                            })
                                        }
                                    >
                                        {!pizza.available ? "Sold out" : inCart ? `Add (${inCart} in cart)` : "Add to cart"}
                                    </button>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            </section>
        </>
    );
}

export default Dashboard;
