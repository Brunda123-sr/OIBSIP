import { useEffect, useState } from "react";
import { API, getErrorMessage } from "../services/api";

export default function useMenu() {
    const [menu, setMenu] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        API.get("/menu")
            .then((response) => setMenu(response.data))
            .catch((err) => setError(getErrorMessage(err)));
    }, []);

    return { menu, error };
}
