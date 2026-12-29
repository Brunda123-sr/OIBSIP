const express = require("express");
const { loginAdmin } = require("../controllers/authController");
const admin = require("../controllers/adminController");
const { protect, requireRole } = require("../middleware/authMiddleware");
const authLimiter = require("../middleware/rateLimiter");

const router = express.Router();

router.post("/login", authLimiter, loginAdmin);

// Everything below needs an admin login
router.use(protect, requireRole("admin"));

router.get("/inventory", admin.getInventory);
router.patch("/inventory/:id", admin.updateInventoryItem);
router.post("/inventory/check", admin.runStockCheck);
router.get("/orders", admin.getOrders);
router.patch("/orders/:id/status", admin.updateOrderStatus);

module.exports = router;
