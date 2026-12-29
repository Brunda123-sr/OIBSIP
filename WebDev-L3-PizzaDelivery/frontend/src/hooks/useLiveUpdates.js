import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { SERVER_URL } from "../services/api";

// Listens for server events. onConnect also runs after a dropped connection
// returns, so the page can reload anything it missed.
export default function useLiveUpdates(tokenKey, onConnect, handlers) {
    const [connected, setConnected] = useState(false);
    const latest = useRef({ onConnect, handlers });

    useEffect(() => {
        latest.current = { onConnect, handlers };
    });

    useEffect(() => {
        const socket = io(SERVER_URL, {
            auth: { token: sessionStorage.getItem(tokenKey) }
        });

        socket.on("connect", () => {
            setConnected(true);
            latest.current.onConnect();
        });
        socket.on("disconnect", () => setConnected(false));
        socket.onAny((event, data) => latest.current.handlers[event]?.(data));

        return () => socket.disconnect();
    }, [tokenKey]);

    return connected;
}
