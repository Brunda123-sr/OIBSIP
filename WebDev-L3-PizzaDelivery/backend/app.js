const express = require("express");
const cors = require("cors");
const errorHandler = require("./middleware/errorHandler");

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json({ limit: "50kb" }));

// A request without a JSON body gets an empty one
app.use((req, res, next) => {
    req.body = req.body || {};
    next();
});

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/menu", require("./routes/menuRoutes"));
app.use("/api/orders", require("./routes/orderRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));

// Test route
app.get("/", (req, res) => {
    res.send("Backend server is running successfully!");
});

app.use((req, res) => {
    res.status(404).json({ message: "Not found" });
});

app.use(errorHandler);

module.exports = app;
