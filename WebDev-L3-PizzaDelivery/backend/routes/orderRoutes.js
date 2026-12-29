const express = require("express");
const orders = require("../controllers/orderController");
const { protect, requireRole } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect, requireRole("user"));

router.get("/", orders.getMyOrders);
router.post("/", orders.createOrder);
router.post("/:id/pay", orders.resumePayment);
router.post("/:id/verify", orders.verifyPayment);

module.exports = router;
