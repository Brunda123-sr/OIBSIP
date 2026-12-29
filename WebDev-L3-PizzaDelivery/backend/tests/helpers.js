// The tests need a running MongoDB. They empty the database they use, so its
// name must end in "_test".
process.env.NODE_ENV = "test";
process.env.CLIENT_URL = "http://localhost:5173";
process.env.JWT_SECRET = "test-secret";
process.env.RAZORPAY_KEY_ID = "rzp_test_key";
process.env.RAZORPAY_KEY_SECRET = "razorpay-test-secret";
process.env.PAYMENT_MODE = "razorpay";
process.env.STOCK_ALERT_EMAIL = "";

const http = require("http");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

// Replaced before the controllers load, so no real email or payment is made
const emails = [];
const emailService = require("../services/emailService");
emailService.sendVerificationEmail = async (user, token) => emails.push({ type: "verify", to: user.email, token });
emailService.sendResetEmail = async (user, token) => emails.push({ type: "reset", to: user.email, token });
emailService.sendLowStockEmail = async (to, items) => emails.push({ type: "stock", to, items: items.map((i) => i.name) });

const gateway = { completedPayment: null, count: 0, lastAmount: null };
const payments = require("../services/paymentService");
payments.createGatewayOrder = async (rupees) => {
    gateway.lastAmount = rupees;
    return `order_test_${++gateway.count}`;
};
payments.findCompletedPayment = async () => gateway.completedPayment;

const app = require("../app");
const { startSockets } = require("../services/socketService");
const User = require("../models/User");
const seedMenu = require("../scripts/seedData");

const MONGO_URI = process.env.TEST_MONGO_URI || "mongodb://127.0.0.1:27017/pizza_delivery_test";

let server;
let baseUrl;

const start = async () => {
    await mongoose.connect(MONGO_URI);

    if (!mongoose.connection.name.endsWith("_test")) {
        throw new Error("The test database name must end in _test");
    }

    await mongoose.connection.dropDatabase();
    await Promise.all(Object.values(mongoose.models).map((model) => model.syncIndexes()));
    await seedMenu();

    server = http.createServer(app);
    startSockets(server);
    await new Promise((resolve) => server.listen(0, resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
};

const stop = async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
};

const request = async (method, path, { token, body } = {}) => {
    const response = await fetch(`${baseUrl}/api${path}`, {
        method,
        headers: {
            ...(body && { "Content-Type": "application/json" }),
            ...(token && { Authorization: `Bearer ${token}` })
        },
        body: body && JSON.stringify(body)
    });

    return { status: response.status, body: await response.json() };
};

const createAccount = async (email, role = "user") => {
    await User.create({
        name: "Test Person",
        email,
        password: await bcrypt.hash("password123", 4),
        role,
        isVerified: true
    });

    const path = role === "admin" ? "/admin/login" : "/auth/login";
    const login = await request("POST", path, { body: { email, password: "password123" } });

    return login.body.token;
};

module.exports = { start, stop, request, createAccount, emails, gateway, getBaseUrl: () => baseUrl };
