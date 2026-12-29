const express = require("express");
const auth = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");
const authLimiter = require("../middleware/rateLimiter");

const router = express.Router();

router.post("/register", authLimiter, auth.registerUser);
router.post("/verify-email", authLimiter, auth.verifyEmail);
router.post("/resend-verification", authLimiter, auth.resendVerification);
router.post("/login", authLimiter, auth.loginUser);
router.post("/forgot-password", authLimiter, auth.forgotPassword);
router.post("/reset-password", authLimiter, auth.resetPassword);

router.get("/profile", protect, auth.getProfile);

module.exports = router;
