import { useState } from "react";
import Notice from "../../components/Notice";
import useLiveUpdates from "../../hooks/useLiveUpdates";
import { ADMIN_TOKEN, AdminAPI, getErrorMessage } from "../../services/api";
import { describePizza, formatPrice, formatTime, orderNumber } from "../../services/format";

function AdminOrders() {
    const [data, setData] = useState(null);
    const [filter, setFilter] = useState("");
    const [error, setError] = useState("");

    const load = async () => {
        try {
            const response = await AdminAPI.get("/admin/orders");
            setData(response.data);
        } catch (err) {
            setError(getErrorMessage(err));
        }
    };

    const showStatus = ({ id, status }) =>
        setData((current) => current && {
            ...current,
            orders: current.orders.map((order) => (order._id === id ? { ...order, status } : order))
        });

    const connected = useLiveUpdates(ADMIN_TOKEN, load, {
        "order:new": load,
        "order:status": showStatus
    });

    const changeStatus = async (order, status) => {
        setError("");

        try {
            const response = await AdminAPI.patch(`/admin/orders/${order._id}/status`, { status });
            showStatus(response.data.order);
        } catch (err) {
            setError(getErrorMessage(err));
        }
    };

    const orders = data?.orders.filter((order) => !filter || order.status === filter);
    const countOf = (status) => data.orders.filter((order) => order.status === status).length;

    return (
        <section>
            <div className="section-title">
                <h1>Orders</h1>
                <span className={`live ${connected ? "on" : ""}`} role="status">
                    {connected ? "Live updates on" : "Reconnecting..."}
                </span>
            </div>

            <Notice error={error} />
            {!data && !error && <p>Loading orders...</p>}

            {data && (
                <div className="filters" role="group" aria-label="Filter by status">
                    <button aria-pressed={!filter} onClick={() => setFilter("")}>All ({data.orders.length})</button>
                    {data.statuses.map((status) => (
                        <button key={status} aria-pressed={filter === status} onClick={() => setFilter(status)}>
                            {status} ({countOf(status)})
                        </button>
                    ))}
                </div>
            )}

            {orders?.length === 0 && <p>No orders here yet. New paid orders appear on their own.</p>}

            <div className="order-list">
                {orders?.map((order) => (
                    <article className="order-card" key={order._id}>
                        <header>
                            <h2>{orderNumber(order)}</h2>
                            <span>{formatTime(order.paidAt)}</span>
                            <strong>{formatPrice(order.total)}</strong>
                        </header>

                        {order.shortages.length > 0 && (
                            <Notice error={`Stock ran out while this customer was paying: ${order.shortages.join(", ")}. Restock or refund the order.`} />
                        )}

                        <ul className="order-items">
                            {order.items.map((item, index) => (
                                <li key={index}>
                                    <strong>{item.quantity} × {item.name}</strong>
                                    <span>{describePizza(item)}</span>
                                </li>
                            ))}
                        </ul>

                        <p className="customer">
                            {order.user ? `${order.user.name} (${order.user.email})` : "Deleted account"}, {order.phone}
                            <br />
                            {order.address}
                        </p>

                        <div className="status-buttons" role="group" aria-label={`Status of order ${orderNumber(order)}`}>
                            {data.statuses.map((status) => (
                                <button
                                    key={status}
                                    aria-pressed={order.status === status}
                                    disabled={order.status === status}
                                    onClick={() => changeStatus(order, status)}
                                >
                                    {status}
                                </button>
                            ))}
                        </div>
                    </article>
                ))}
            </div>
        </section>
    );
}

export default AdminOrders;
