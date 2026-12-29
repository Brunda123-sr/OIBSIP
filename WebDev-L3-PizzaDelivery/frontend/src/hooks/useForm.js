import { useState } from "react";
import { getErrorMessage } from "../services/api";

// Shared state for the login, register and password forms
export default function useForm(initial, submit) {
    const [values, setValues] = useState(initial);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);

    const field = (name) => ({
        name,
        value: values[name],
        onChange: (event) =>
            setValues((current) => ({ ...current, [name]: event.target.value }))
    });

    const run = async (action) => {
        setError("");
        setSuccess("");
        setLoading(true);

        try {
            setSuccess((await action()) || "");
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        run(() => submit(values));
    };

    return { values, field, error, success, loading, run, handleSubmit };
}
