import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import FormField from "../components/FormField";
import { AuthLayout } from "../components/Layout";
import Notice from "../components/Notice";
import useForm from "../hooks/useForm";
import { API } from "../services/api";

function ResetPassword() {
    const [params] = useSearchParams();
    const [loginPath, setLoginPath] = useState("/login");

    const form = useForm({ password: "" }, async ({ password }) => {
        const response = await API.post("/auth/reset-password", { token: params.get("token"), password });

        if (response.data.role === "admin") {
            setLoginPath("/admin/login");
        }

        return response.data.message;
    });

    return (
        <AuthLayout title="Choose a new password">
            <Notice error={form.error} success={form.success} />

            {!form.success && (
                <form onSubmit={form.handleSubmit}>
                    <FormField label="New password" type="password" autoComplete="new-password" minLength={8} hint="At least 8 characters" {...form.field("password")} />
                    <button className="button" type="submit" disabled={form.loading}>
                        {form.loading ? "Saving..." : "Save new password"}
                    </button>
                </form>
            )}

            <p className="auth-link"><Link to={loginPath}>Go to login</Link></p>
        </AuthLayout>
    );
}

export default ResetPassword;
