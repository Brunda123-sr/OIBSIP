const mongoose = require("mongoose");
const InventoryItem = require("../models/InventoryItem");
const Order = require("../models/Order");
const HttpError = require("../utils/httpError");
const { checkLowStock } = require("../services/stockService");
const { notifyUser, notifyAdmins } = require("../services/socketService");

const checkId = (id) => {
    if (!mongoose.isValidObjectId(id)) {
        throw new HttpError(404, "Not found");
    }
};

const isCount = (value) => Number.isInteger(value) && value >= 0 && value <= 100000;

const getInventory = async (req, res) => {
    res.json({ items: await InventoryItem.find().sort("category name") });
};

// Set the stock and threshold of one item
const updateInventoryItem = async (req, res) => {
    checkId(req.params.id);

    const { stock, threshold, expectedStock } = req.body;

    if (!isCount(stock) || !isCount(threshold) || !isCount(expectedStock)) {
        throw new HttpError(400, "Stock and threshold must be whole numbers, 0 or more");
    }

    // Refuse to overwrite a sale that happened while the admin was typing
    const item = await InventoryItem.findOneAndUpdate(
        { _id: req.params.id, stock: expectedStock },
        { stock, threshold },
        { returnDocument: "after" }
    );

    if (!item) {
        throw new HttpError(409, "The stock changed while you were editing. Check the new number and save again.");
    }

    notifyAdmins("inventory:updated", {});
    res.json({ item });
};

// Runs the scheduled low-stock check immediately
const runStockCheck = async (req, res) => {
    let items;

    try {
        items = await checkLowStock();
    } catch (error) {
        console.error("Low-stock check failed:", error.message);
        throw new HttpError(502, "The alert email could not be sent. Check the email settings.");
    }

    res.json({
        message:
            items.length > 0
                ? `Alert sent for ${items.length} item${items.length === 1 ? "" : "s"}`
                : "No new low-stock items to report"
    });
};

// Only paid orders reach the kitchen
const getOrders = async (req, res) => {
    const orders = await Order.find({ paymentStatus: "paid" })
        .sort("-paidAt")
        .limit(200)
        .populate("user", "name email");

    res.json({ orders, statuses: Order.ORDER_STATUSES });
};

const updateOrderStatus = async (req, res) => {
    checkId(req.params.id);

    const { status } = req.body;

    if (!Order.ORDER_STATUSES.includes(status)) {
        throw new HttpError(400, "Please choose a valid status");
    }

    const order = await Order.findOneAndUpdate(
        { _id: req.params.id, paymentStatus: "paid", status: { $ne: status } },
        { status, $push: { statusHistory: { status, at: new Date() } } },
        { returnDocument: "after" }
    );

    if (!order) {
        throw new HttpError(409, "This order was not found or already has that status");
    }

    notifyUser(order.user, "order:updated", order);
    notifyAdmins("order:status", { id: order._id, status });

    res.json({ order: { id: order._id, status: order.status } });
};

module.exports = {
    getInventory,
    updateInventoryItem,
    runStockCheck,
    getOrders,
    updateOrderStatus
};
