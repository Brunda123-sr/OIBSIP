const mongoose = require("mongoose");
const InventoryItem = require("../models/InventoryItem");
const Order = require("../models/Order");
const HttpError = require("../utils/httpError");
const payments = require("../services/paymentService");
const { countIngredients, deductStock } = require("../services/stockService");
const { notifyUser, notifyAdmins } = require("../services/socketService");

const MAX_LINES = 10;
const MAX_QUANTITY = 10;

const isId = (value) => typeof value === "string" && mongoose.isValidObjectId(value);

// Turns the browser's choices into order items. Only ingredient ids and
// quantities are trusted, names and prices always come from the database.
const buildOrderItems = async (lines) => {
    if (!Array.isArray(lines) || lines.length === 0 || lines.length > MAX_LINES) {
        throw new HttpError(400, `Please order between 1 and ${MAX_LINES} different pizzas`);
    }

    const ingredients = new Map(
        (await InventoryItem.find()).map((item) => [String(item._id), item])
    );

    const pick = (id, category) => {
        const item = isId(id) && ingredients.get(id);

        if (!item || item.category !== category) {
            throw new HttpError(400, `Please choose a valid ${category}`);
        }

        return item;
    };

    const items = lines.map((line) => {
        if (!Number.isInteger(line?.quantity) || line.quantity < 1 || line.quantity > MAX_QUANTITY) {
            throw new HttpError(400, `Quantity must be between 1 and ${MAX_QUANTITY}`);
        }

        if (!Array.isArray(line.vegetables)) {
            throw new HttpError(400, "Please choose valid vegetables");
        }

        const base = pick(line.base, "base");
        const sauce = pick(line.sauce, "sauce");
        const cheese = pick(line.cheese, "cheese");
        const vegetables = [...new Set(line.vegetables)].map((id) => pick(id, "vegetable"));
        const parts = [base, sauce, cheese, ...vegetables];
        const name = typeof line.name === "string" ? line.name.trim().slice(0, 60) : "";

        return {
            name: name || "Custom pizza",
            base: base.name,
            sauce: sauce.name,
            cheese: cheese.name,
            vegetables: vegetables.map((item) => item.name),
            ingredientIds: parts.map((item) => item._id),
            unitPrice: parts.reduce((sum, item) => sum + item.price, 0),
            quantity: line.quantity
        };
    });

    for (const [id, quantity] of countIngredients(items)) {
        const item = ingredients.get(id);

        if (item.stock < quantity) {
            throw new HttpError(409, `Sorry, there is not enough ${item.name} left for this order`);
        }
    }

    return items;
};

const checkoutDetails = (order, user) => ({
    mode: order.paymentMode,
    keyId: order.paymentMode === "razorpay" ? process.env.RAZORPAY_KEY_ID : undefined,
    gatewayOrderId: order.gatewayOrderId,
    amount: order.total * 100,
    currency: "INR",
    customer: { name: user.name, email: user.email, phone: order.phone }
});

const findOwnOrder = async (req) => {
    const order =
        isId(req.params.id) &&
        (await Order.findOne({ _id: req.params.id, user: req.user._id }));

    if (!order) {
        throw new HttpError(404, "Order not found");
    }

    return order;
};

// Marks the order paid and takes its ingredients out of stock. The filter lets
// only one request through, so a repeated confirmation cannot deduct twice.
const confirmPayment = async (order, paymentId) => {
    const now = new Date();
    const paid = await Order.findOneAndUpdate(
        { _id: order._id, paymentStatus: "pending" },
        {
            paymentStatus: "paid",
            gatewayPaymentId: paymentId,
            paidAt: now,
            status: "Order Received",
            statusHistory: [{ status: "Order Received", at: now }]
        },
        { returnDocument: "after" }
    );

    if (!paid) {
        return Order.findById(order._id);
    }

    const shortages = await deductStock(paid.items);

    if (shortages.length > 0) {
        paid.shortages = shortages;
        await Order.updateOne({ _id: paid._id }, { shortages });
    }

    notifyUser(paid.user, "order:updated", paid);
    notifyAdmins("order:new", { id: paid._id });

    return paid;
};

// Create an unpaid order and open a payment for it
const createOrder = async (req, res) => {
    const phone = typeof req.body.phone === "string" ? req.body.phone.trim() : "";
    const address = typeof req.body.address === "string" ? req.body.address.trim() : "";

    if (!/^[6-9]\d{9}$/.test(phone)) {
        throw new HttpError(400, "Please enter a 10-digit mobile number");
    }

    if (address.length < 10 || address.length > 300) {
        throw new HttpError(400, "Please enter your full delivery address");
    }

    const items = await buildOrderItems(req.body.items);
    const total = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

    let gatewayOrderId;

    try {
        gatewayOrderId = await payments.createGatewayOrder(total);
    } catch (error) {
        console.error("Razorpay order failed:", error.error?.description || error.message);
        throw new HttpError(502, "The payment could not be started. Please try again.");
    }

    const order = await Order.create({
        user: req.user._id,
        items,
        total,
        phone,
        address,
        paymentMode: payments.getPaymentMode(),
        gatewayOrderId
    });

    res.status(201).json({ order, checkout: checkoutDetails(order, req.user) });
};

// Reopen the payment of an unpaid order
const resumePayment = async (req, res) => {
    let order = await findOwnOrder(req);

    if (order.paymentStatus === "pending" && order.paymentMode === "razorpay") {
        const paymentId = await payments.findCompletedPayment(order.gatewayOrderId);

        if (paymentId) {
            order = await confirmPayment(order, paymentId);
        }
    }

    if (order.paymentStatus === "paid") {
        return res.json({ order });
    }

    res.json({ order, checkout: checkoutDetails(order, req.user) });
};

// Called after the payment window reports success
const verifyPayment = async (req, res) => {
    const order = await findOwnOrder(req);
    let paymentId;

    if (order.paymentMode === "mock") {
        if (payments.getPaymentMode() !== "mock") {
            throw new HttpError(400, "Simulated payments are turned off");
        }

        paymentId = `mock_payment_${order._id}`;
    } else {
        const { razorpay_payment_id: id, razorpay_signature: signature } = req.body;

        // The order id comes from our database, not from the browser
        if (
            typeof id !== "string" ||
            typeof signature !== "string" ||
            !payments.isSignatureValid(order.gatewayOrderId, id, signature)
        ) {
            throw new HttpError(400, "The payment could not be verified");
        }

        paymentId = id;
    }

    res.json({ order: await confirmPayment(order, paymentId) });
};

const getMyOrders = async (req, res) => {
    const orders = await Order.find({ user: req.user._id }).sort("-createdAt").limit(50);

    res.json({ orders });
};

module.exports = { createOrder, resumePayment, verifyPayment, getMyOrders };
