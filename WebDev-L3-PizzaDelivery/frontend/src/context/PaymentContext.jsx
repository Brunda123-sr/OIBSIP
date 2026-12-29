import { createContext, useContext, useState } from "react";
import { API } from "../services/api";
import { formatPrice } from "../services/format";
import { openRazorpay } from "../services/razorpay";

const PaymentContext = createContext(null);

export function PaymentProvider({ children }) {
    // The open simulated payment, only used when the server runs in mock mode
    const [mock, setMock] = useState(null);

    const openMock = (checkout) =>
        new Promise((resolve) => {
            setMock({
                amount: checkout.amount / 100,
                finish: (result) => {
                    setMock(null);
                    resolve(result);
                }
            });
        });

    // Returns true when the payment was made and the server confirmed it
    const payForOrder = async (order, checkout) => {
        const payment =
            checkout.mode === "mock" ? await openMock(checkout) : await openRazorpay(checkout);

        if (!payment) {
            return false;
        }

        await API.post(`/orders/${order._id}/verify`, payment);
        return true;
    };

    return (
        <PaymentContext.Provider value={payForOrder}>
            {children}

            {mock && (
                <div className="modal-backdrop">
                    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="mock-title">
                        <h2 id="mock-title">Simulated payment</h2>
                        <p>
                            The server is in mock mode, so Razorpay is not used and no
                            money moves.
                        </p>
                        <p className="modal-amount">{formatPrice(mock.amount)}</p>
                        <div className="button-row">
                            <button className="button" autoFocus onClick={() => mock.finish({})}>
                                Success
                            </button>
                            <button className="button button-quiet" onClick={() => mock.finish(null)}>
                                Failure
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </PaymentContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export const usePayment = () => useContext(PaymentContext);
