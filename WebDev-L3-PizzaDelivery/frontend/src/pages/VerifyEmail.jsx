import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AuthLayout } from "../components/Layout";
import Notice from "../components/Notice";
import { API, getErrorMessage } from "../services/api";

function VerifyEmail() {
    const [params] = useSearchParams();
    const [result, setResult] = useState(null);
    const requested = useRef(false);

    useEffect(() => {
        // The link works once, so it must not be sent twice
        if (requested.current) {
            return;
        }
        requested.current = true;

        API.post("/auth/verify-email", { token: params.get("token") })
            .then((response) => setResult({ success: response.data.message }))
            .catch((err) => setResult({ error: getErrorMessage(err) }));
    }, [params]);

    return (
        <AuthLayout title="Email verification">
            {result ? <Notice {...result} /> : <p className="auth-subtitle">Checking your link...</p>}
            <p className="auth-link"><Link to="/login">Go to login</Link></p>
        </AuthLayout>
    );
}

export default VerifyEmail;
