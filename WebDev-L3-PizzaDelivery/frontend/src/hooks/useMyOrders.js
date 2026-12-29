import { useCallback, useState } from "react";
import { API, USER_TOKEN, getErrorMessage } from "../services/api";
import useLiveUpdates from "./useLiveUpdates";

// The user's orders, kept up to date while the page is open
export default function useMyOrders() {
    const [orders, setOrders] = useState(null);
    const [error, setError] = useState("");

    const load = useCallback(async () => {
        try {
            const response = await API.get("/orders");
            setOrders(response.data.orders);
            setError("");
        } catch (err) {
            setError(getErrorMessage(err));
        }
    }, []);

    const replaceOrder = (updated) =>
        setOrders((current) =>
            current?.map((order) => (order._id === updated._id ? updated : order))
        );

    const connected = useLiveUpdates(USER_TOKEN, load, { "order:updated": replaceOrder });

    return { orders, error, connected, reload: load };
}
