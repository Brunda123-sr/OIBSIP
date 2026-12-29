const mongoose = require("mongoose");

const CATEGORIES = ["base", "sauce", "cheese", "vegetable"];

const inventoryItemSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, unique: true, trim: true },
        category: { type: String, enum: CATEGORIES, required: true },
        price: { type: Number, required: true, min: 0 },
        stock: { type: Number, required: true, min: 0 },

        // The admin is emailed when stock falls below this number
        threshold: { type: Number, required: true, min: 0, default: 20 },

        // Set once the alert is sent, cleared when the item is restocked
        lowStockAlertedAt: { type: Date, default: null }
    },
    { timestamps: true }
);

module.exports = mongoose.model("InventoryItem", inventoryItemSchema);
module.exports.CATEGORIES = CATEGORIES;
