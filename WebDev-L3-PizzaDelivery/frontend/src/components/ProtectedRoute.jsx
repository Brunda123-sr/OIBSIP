import { Navigate, Outlet } from "react-router-dom";

function ProtectedRoute({ tokenKey, loginPath }) {
    return sessionStorage.getItem(tokenKey) ? <Outlet /> : <Navigate to={loginPath} replace />;
}

export default ProtectedRoute;
