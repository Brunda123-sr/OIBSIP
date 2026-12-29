require("dotenv").config({ quiet: true });

const http = require("http");
const mongoose = require("mongoose");

process.env.CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

const app = require("./app");
const { startSockets } = require("./services/socketService");
const { getPaymentMode } = require("./services/paymentService");
const startStockAlertJob = require("./jobs/stockAlertJob");

const PORT = process.env.PORT || 5000;

// Stop early with a clear message when a setting is missing
const checkSettings = () => {
    const required = ["MONGO_URI", "JWT_SECRET"];

    if (getPaymentMode() === "razorpay") {
        required.push("RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET");
    }

    const missing = required.filter((name) => !process.env[name]);

    if (missing.length > 0) {
        console.error(`Missing in backend/.env: ${missing.join(", ")}. See .env.example.`);
        process.exit(1);
    }

    if (getPaymentMode() === "mock") {
        if (process.env.NODE_ENV === "production") {
            console.error("PAYMENT_MODE=mock is not allowed in production.");
            process.exit(1);
        }

        console.warn("PAYMENT_MODE=mock: payments are simulated, Razorpay is not used.");
    }
};

checkSettings();

// Connect MongoDB and start server
mongoose
    .connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB connected successfully!");

        const server = http.createServer(app);

        startSockets(server);
        startStockAlertJob();

        server.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    })
    .catch((error) => {
        console.error("MongoDB connection failed:", error.name);
        process.exit(1);
    });
