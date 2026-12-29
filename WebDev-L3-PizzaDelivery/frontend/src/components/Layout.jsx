import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { ADMIN_TOKEN, USER_TOKEN } from "../services/api";

export function UserLayout() {
    const navigate = useNavigate();
    const { count, clearCart } = useCart();

    const handleLogout = () => {
        sessionStorage.removeItem(USER_TOKEN);
        clearCart();
        navigate("/login", { replace: true });
    };

    return (
        <>
            <header className="site-header">
                <Link className="brand" to="/dashboard">Slicebox</Link>
                <nav aria-label="Main">
                    <NavLink to="/dashboard">Menu</NavLink>
                    <NavLink to="/build">Build a pizza</NavLink>
                    <NavLink to="/orders">My orders</NavLink>
                    <NavLink to="/summary">Cart ({count})</NavLink>
                    <NavLink to="/profile">Profile</NavLink>
                    <button className="link-button" onClick={handleLogout}>Log out</button>
                </nav>
            </header>
            <main className="page"><Outlet /></main>
        </>
    );
}

export function AdminLayout() {
    const navigate = useNavigate();

    const handleLogout = () => {
        sessionStorage.removeItem(ADMIN_TOKEN);
        navigate("/admin/login", { replace: true });
    };

    return (
        <>
            <header className="site-header admin-header">
                <Link className="brand" to="/admin/orders">Slicebox <span>Admin</span></Link>
                <nav aria-label="Admin">
                    <NavLink to="/admin/orders">Orders</NavLink>
                    <NavLink to="/admin/inventory">Inventory</NavLink>
                    <button className="link-button" onClick={handleLogout}>Log out</button>
                </nav>
            </header>
            <main className="page"><Outlet /></main>
        </>
    );
}

export function AuthLayout({ title, subtitle, children }) {
    return (
        <div className="auth-container">
            <main className="auth-card">
                <p className="brand">Slicebox</p>
                <h1>{title}</h1>
                {subtitle && <p className="auth-subtitle">{subtitle}</p>}
                {children}
            </main>
        </div>
    );
}
