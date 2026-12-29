const InventoryItem = require("../models/InventoryItem");
const User = require("../models/User");
const { sendLowStockEmail } = require("./emailService");

// How many units of each ingredient a list of order items needs
const countIngredients = (items) => {
    const needed = new Map();

    for (const item of items) {
        for (const id of item.ingredientIds) {
            const key = String(id);
            needed.set(key, (needed.get(key) || 0) + item.quantity);
        }
    }

    return needed;
};

// Takes a paid order's ingredients out of stock. Each update is atomic and
// stops at 0. Returns the names of ingredients that ran short.
const deductStock = async (items) => {
    const shortages = [];

    for (const [id, quantity] of countIngredients(items)) {
        const before = await InventoryItem.findOneAndUpdate(
            { _id: id },
            [{ $set: { stock: { $max: [0, { $subtract: ["$stock", quantity] }] } } }],
            { updatePipeline: true, returnDocument: "before" }
        );

        if (before && before.stock < quantity) {
            shortages.push(before.name);
        }
    }

    return shortages;
};

// Emails the admin about items below their threshold. An item is reported
// once, and again only after it has been restocked and falls below again.
const checkLowStock = async () => {
    await InventoryItem.updateMany(
        { lowStockAlertedAt: { $ne: null }, $expr: { $gte: ["$stock", "$threshold"] } },
        { lowStockAlertedAt: null }
    );

    const items = await InventoryItem.find({
        lowStockAlertedAt: null,
        $expr: { $lt: ["$stock", "$threshold"] }
    }).sort("category name");

    if (items.length === 0) {
        return [];
    }

    const recipients =
        process.env.STOCK_ALERT_EMAIL ||
        (await User.find({ role: "admin" })).map((admin) => admin.email).join(", ");

    if (!recipients) {
        throw new Error("No admin email address for the stock alert");
    }

    await sendLowStockEmail(recipients, items);

    // Marked only after the email was accepted, so a failure is retried
    await InventoryItem.updateMany(
        { _id: { $in: items.map((item) => item._id) } },
        { lowStockAlertedAt: new Date() }
    );

    return items;
};

module.exports = { countIngredients, deductStock, checkLowStock };
