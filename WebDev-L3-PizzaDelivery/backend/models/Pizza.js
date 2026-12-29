const mongoose = require("mongoose");

const ingredient = { type: mongoose.Schema.Types.ObjectId, ref: "InventoryItem" };

// A ready-made variety. Its price is the sum of its ingredients.
const pizzaSchema = new mongoose.Schema({
    name: { type: String, required: true, unique: true, trim: true },
    description: { type: String, required: true },
    base: { ...ingredient, required: true },
    sauce: { ...ingredient, required: true },
    cheese: { ...ingredient, required: true },
    vegetables: [ingredient]
});

module.exports = mongoose.model("Pizza", pizzaSchema);
