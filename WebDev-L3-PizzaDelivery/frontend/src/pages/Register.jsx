import { Link } from "react-router-dom";
import FormField from "../components/FormField";
import { AuthLayout } from "../components/Layout";
import Notice from "../components/Notice";
import useForm from "../hooks/useForm";
import { API } from "../services/api";

function Register() {
    const form = useForm({ name: "", email: "", password: "" }, async (values) => {
        const response = await API.post("/auth/register", values);
        return response.data.message;
    });

    return (
        <AuthLayout title="Create your account" subtitle="We will email you a link to verify your address.">
            <Notice error={form.error} success={form.success} />

            {!form.success && (
                <form onSubmit={form.handleSubmit}>
                    <FormField label="Full name" type="text" autoComplete="name" maxLength={80} {...form.field("name")} />
                    <FormField label="Email address" type="email" autoComplete="email" {...form.field("email")} />
                    <FormField label="Password" type="password" autoComplete="new-password" minLength={8} hint="At least 8 characters" {...form.field("password")} />
                    <button className="button" type="submit" disabled={form.loading}>
                        {form.loading ? "Creating account..." : "Create account"}
                    </button>
                </form>
            )}

            <p className="auth-link">Already have an account? <Link to="/login">Log in</Link></p>
        </AuthLayout>
    );
}

export default Register;
