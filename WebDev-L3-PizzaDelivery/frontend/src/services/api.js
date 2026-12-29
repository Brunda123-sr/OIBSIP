import axios from "axios";

export const SERVER_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

// Customers and admins have separate logins, so each has its own token
export const USER_TOKEN = "token";
export const ADMIN_TOKEN = "adminToken";

const createClient = (tokenKey, loginPath) => {
    const client = axios.create({ baseURL: `${SERVER_URL}/api` });

    client.interceptors.request.use((config) => {
        const token = sessionStorage.getItem(tokenKey);

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    });

    // Go back to the login page when the session has ended
    client.interceptors.response.use(undefined, (error) => {
        if (error.response?.status === 401 && sessionStorage.getItem(tokenKey)) {
            sessionStorage.removeItem(tokenKey);
            window.location.assign(loginPath);
        }

        return Promise.reject(error);
    });

    return client;
};

export const API = createClient(USER_TOKEN, "/login");
export const AdminAPI = createClient(ADMIN_TOKEN, "/admin/login");

export const getErrorMessage = (error) =>
    error.response?.data?.message || "Could not reach the server. Please try again.";
