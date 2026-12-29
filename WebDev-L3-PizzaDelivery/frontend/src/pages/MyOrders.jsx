import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Notice from "../components/Notice";
import OrderCard from "../components/OrderCard";
import { usePayment } from "../context/PaymentContext";
import useMyOrders from "../hooks/useMyOrders";
import { API, getErrorMessage } from "../services/api";

function MyOrders() {
    const location = useLocation();
    const payForOrder = usePayment();
    const { orders, error, connected, reload } = useMyOrders();
    const [notice, setNotice] = useState(location.state);
    const [busy, setBusy] = useState(false);

    const handlePay = async (order) => {
        setBusy(true);
        setNotice(null);

        try {
            const { data } = await API.post(`/orders/${order._id}/pay`);

            // Without checkout details, the earlier payment had gone through
            const paid = !data.checkout || (await payForOrder(data.order, data.checkout));

            setNotice(
                paid
                    ? { success: "Payment received. Your order is with the kitchen." }
                    : { error: "The payment was not completed." }
            );
            await reload();
        } catch (err) {
            setNotice({ error: err.response ? getErrorMessage(err) : err.message });
        } finally {
            setBusy(false);
        }
    };

    return (
        <section>
            <div className="section-title">
                <h1>My orders</h1>
                <span className={`live ${connected ? "on" : ""}`} role="status">
                    {connected ? "Live updates on" : "Reconnecting..."}
                </span>
            </div>

            <Notice {...notice} />
            <Notice error={error} />
            {!orders && !error && <p>Loading your orders...</p>}
            {orders?.length === 0 && <p>No orders yet. <Link to="/dashboard">See the menu</Link></p>}

            <div className="order-list">
                {orders?.map((order) => (
                    <OrderCard key={order._id} order={order} onPay={handlePay} busy={busy} />
                ))}
            </div>
        </section>
    );
}

export default MyOrders;
