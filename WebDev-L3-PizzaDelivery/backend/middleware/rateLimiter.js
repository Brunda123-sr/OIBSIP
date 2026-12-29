const { rateLimit } = require("express-rate-limit");

// Slows down password guessing and email flooding
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 50,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === "test",
    message: { message: "Too many attempts. Please try again in 15 minutes." }
});

module.exports = authLimiter;
