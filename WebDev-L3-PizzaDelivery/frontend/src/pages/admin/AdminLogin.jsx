import { Link, useNavigate } from "react-router-dom";
import FormField from "../../components/FormField";
import { AuthLayout } from "../../components/Layout";
import Notice from "../../components/Notice";
import useForm from "../../hooks/useForm";
import { ADMIN_TOKEN, AdminAPI } from "../../services/api";

function AdminLogin() {
    const navigate = useNavigate();

    const form = useForm({ email: "", password: "" }, async (values) => {
        const response = await AdminAPI.post("/admin/login", values);
        sessionStorage.setItem(ADMIN_TOKEN, response.data.token);
        navigate("/admin/orders");
    });

    return (
        <AuthLayout title="Admin login" subtitle="For restaurant staff only.">
            <Notice error={form.error} />
            <form onSubmit={form.handleSubmit}>
                <FormField label="Admin email" type="email" autoComplete="email" {...form.field("email")} />
                <FormField label="Password" type="password" autoComplete="current-password" {...form.field("password")} />
                <button className="button" type="submit" disabled={form.loading}>
                    {form.loading ? "Logging in..." : "Log in as admin"}
                </button>
            </form>
            <p className="auth-link"><Link to="/forgot-password">Forgot your password?</Link></p>
        </AuthLayout>
    );
}

export default AdminLogin;
