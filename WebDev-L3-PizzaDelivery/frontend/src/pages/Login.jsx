import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import FormField from "../components/FormField";
import { AuthLayout } from "../components/Layout";
import Notice from "../components/Notice";
import useForm from "../hooks/useForm";
import { API, USER_TOKEN } from "../services/api";

function Login() {
    const navigate = useNavigate();
    const [unverified, setUnverified] = useState(false);

    const form = useForm({ email: "", password: "" }, async (values) => {
        setUnverified(false);

        try {
            const response = await API.post("/auth/login", values);
            sessionStorage.setItem(USER_TOKEN, response.data.token);
            navigate("/dashboard");
        } catch (error) {
            setUnverified(error.response?.data?.code === "EMAIL_NOT_VERIFIED");
            throw error;
        }
    });

    const resend = () =>
        form.run(async () => {
            const response = await API.post("/auth/resend-verification", { email: form.values.email });
            setUnverified(false);
            return response.data.message;
        });

    return (
        <AuthLayout title="Welcome back" subtitle="Log in to order and track your pizza.">
            <Notice error={form.error} success={form.success} />

            {unverified && (
                <button className="button button-quiet" onClick={resend} disabled={form.loading}>
                    Send the verification email again
                </button>
            )}

            <form onSubmit={form.handleSubmit}>
                <FormField label="Email address" type="email" autoComplete="email" {...form.field("email")} />
                <FormField label="Password" type="password" autoComplete="current-password" {...form.field("password")} />
                <button className="button" type="submit" disabled={form.loading}>
                    {form.loading ? "Logging in..." : "Log in"}
                </button>
            </form>

            <p className="auth-link"><Link to="/forgot-password">Forgot your password?</Link></p>
            <p className="auth-link">New here? <Link to="/register">Create an account</Link></p>
        </AuthLayout>
    );
}

export default Login;
