import { describePizza, formatPrice, formatTime, orderNumber } from "../services/format";

const STEPS = ["Order Received", "In Kitchen", "Sent to Delivery"];

function OrderCard({ order, onPay, busy }) {
    const current = STEPS.indexOf(order.status);

    return (
        <article className="order-card">
            <header>
                <h3>{orderNumber(order)}</h3>
                <span>{formatTime(order.createdAt)}</span>
                <strong>{formatPrice(order.total)}</strong>
            </header>

            <ul className="order-items">
                {order.items.map((item, index) => (
                    <li key={index}>
                        <strong>{item.quantity} × {item.name}</strong>
                        <span>{describePizza(item)}</span>
                    </li>
                ))}
            </ul>

            {order.paymentStatus === "paid" ? (
                <ol className="tracker" aria-label={`Status: ${order.status}`}>
                    {STEPS.map((step, index) => (
                        <li
                            key={step}
                            className={index <= current ? "done" : ""}
                            aria-current={index === current ? "step" : undefined}
                        >
                            {step}
                        </li>
                    ))}
                </ol>
            ) : (
                <div className="unpaid">
                    <span>Not paid yet, so the kitchen has not received it.</span>
                    <button className="button" disabled={busy} onClick={() => onPay(order)}>
                        Pay {formatPrice(order.total)}
                    </button>
                </div>
            )}
        </article>
    );
}

export default OrderCard;
