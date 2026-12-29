const mongoose = require("mongoose");

const ORDER_STATUSES = ["Order Received", "In Kitchen", "Sent to Delivery"];

const orderSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        // Names and prices are copied, so old orders never change
        items: [
            {
                _id: false,
                name: { type: String, required: true },
                base: { type: String, required: true },
                sauce: { type: String, required: true },
                cheese: { type: String, required: true },
                vegetables: [String],
                ingredientIds: [
                    { type: mongoose.Schema.Types.ObjectId, ref: "InventoryItem" }
                ],
                unitPrice: { type: Number, required: true },
                quantity: { type: Number, required: true, min: 1 }
            }
        ],

        total: { type: Number, required: true },
        phone: { type: String, required: true },
        address: { type: String, required: true },

        paymentStatus: {
            type: String,
            enum: ["pending", "paid"],
            default: "pending"
        },
        paymentMode: { type: String, enum: ["razorpay", "mock"], required: true },
        gatewayOrderId: { type: String, required: true, unique: true },
        gatewayPaymentId: String,
        paidAt: Date,

        // Empty until the payment is confirmed
        status: { type: String, enum: ORDER_STATUSES },
        statusHistory: [
            { _id: false, status: String, at: { type: Date, default: Date.now } }
        ],

        // Ingredients that ran out between checkout and payment
        shortages: [String]
    },
    { timestamps: true }
);

module.exports = mongoose.model("Order", orderSchema);
module.exports.ORDER_STATUSES = ORDER_STATUSES;
