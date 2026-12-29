import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import ProtectedRoute from "./components/ProtectedRoute";
import { AdminLayout, UserLayout } from "./components/Layout";
import { CartProvider } from "./context/CartContext";
import { PaymentProvider } from "./context/PaymentContext";
import { ADMIN_TOKEN, USER_TOKEN } from "./services/api";

import Register from "./pages/Register";
import Login from "./pages/Login";
import VerifyEmail from "./pages/VerifyEmail";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Dashboard from "./pages/Dashboard";
import PizzaBuilder from "./pages/PizzaBuilder";
import OrderSummary from "./pages/OrderSummary";
import MyOrders from "./pages/MyOrders";
import Profile from "./pages/Profile";
import AdminLogin from "./pages/admin/AdminLogin";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminInventory from "./pages/admin/AdminInventory";

import "./App.css";

function App() {
    return (
        <BrowserRouter>
            <CartProvider>
                <PaymentProvider>
                    <Routes>
                        <Route path="/register" element={<Register />} />
                        <Route path="/login" element={<Login />} />
                        <Route path="/verify-email" element={<VerifyEmail />} />
                        <Route path="/forgot-password" element={<ForgotPassword />} />
                        <Route path="/reset-password" element={<ResetPassword />} />
                        <Route path="/admin/login" element={<AdminLogin />} />

                        <Route element={<ProtectedRoute tokenKey={USER_TOKEN} loginPath="/login" />}>
                            <Route element={<UserLayout />}>
                                <Route path="/dashboard" element={<Dashboard />} />
                                <Route path="/build" element={<PizzaBuilder />} />
                                <Route path="/summary" element={<OrderSummary />} />
                                <Route path="/orders" element={<MyOrders />} />
                                <Route path="/profile" element={<Profile />} />
                            </Route>
                        </Route>

                        <Route element={<ProtectedRoute tokenKey={ADMIN_TOKEN} loginPath="/admin/login" />}>
                            <Route element={<AdminLayout />}>
                                <Route path="/admin/orders" element={<AdminOrders />} />
                                <Route path="/admin/inventory" element={<AdminInventory />} />
                            </Route>
                        </Route>

                        <Route path="/admin/*" element={<Navigate to="/admin/orders" replace />} />
                        <Route path="*" element={<Navigate to="/dashboard" replace />} />
                    </Routes>
                </PaymentProvider>
            </CartProvider>
        </BrowserRouter>
    );
}

export default App;
