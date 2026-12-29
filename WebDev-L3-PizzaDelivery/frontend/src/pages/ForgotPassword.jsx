import { Link } from "react-router-dom";
import FormField from "../components/FormField";
import { AuthLayout } from "../components/Layout";
import Notice from "../components/Notice";
import useForm from "../hooks/useForm";
import { API } from "../services/api";

function ForgotPassword() {
    const form = useForm({ email: "" }, async (values) => {
        const response = await API.post("/auth/forgot-password", values);
        return response.data.message;
    });

    return (
        <AuthLayout title="Forgot your password?" subtitle="Enter your email and we will send you a reset link.">
            <Notice error={form.error} success={form.success} />

            {!form.success && (
                <form onSubmit={form.handleSubmit}>
                    <FormField label="Email address" type="email" autoComplete="email" {...form.field("email")} />
                    <button className="button" type="submit" disabled={form.loading}>
                        {form.loading ? "Sending..." : "Send reset link"}
                    </button>
                </form>
            )}

            <p className="auth-link"><Link to="/login">Back to login</Link></p>
        </AuthLayout>
    );
}

export default ForgotPassword;
