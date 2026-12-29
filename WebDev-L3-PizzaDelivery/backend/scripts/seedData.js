const InventoryItem = require("../models/InventoryItem");
const Pizza = require("../models/Pizza");

// [name, price in rupees, stock]
const INGREDIENTS = {
    base: [
        ["Thin Crust", 99, 60],
        ["Classic Hand Tossed", 109, 60],
        ["Whole Wheat", 119, 50],
        ["Pan Crust", 129, 50],
        ["Cheese Burst", 159, 40]
    ],
    sauce: [
        ["Classic Tomato", 20, 80],
        ["Spicy Arrabbiata", 25, 60],
        ["Smoky Barbecue", 30, 60],
        ["Basil Pesto", 35, 50],
        ["Creamy Garlic", 35, 50]
    ],
    cheese: [
        ["Mozzarella", 50, 90],
        ["Cheddar", 55, 60],
        ["Paneer", 60, 60],
        ["Vegan Cheese", 70, 40]
    ],
    vegetable: [
        ["Onion", 15, 100],
        ["Tomato", 15, 100],
        ["Capsicum", 20, 90],
        ["Sweet Corn", 20, 90],
        ["Jalapeno", 25, 70],
        ["Mushroom", 30, 70],
        ["Black Olives", 30, 70],
        ["Baby Spinach", 25, 60]
    ]
};

const PIZZAS = [
    ["Margherita", "Tomato sauce and mozzarella, kept simple.", "Classic Hand Tossed", "Classic Tomato", "Mozzarella", []],
    ["Farmhouse", "Onion, capsicum, tomato and mushroom on a hand-tossed base.", "Classic Hand Tossed", "Classic Tomato", "Mozzarella", ["Onion", "Capsicum", "Tomato", "Mushroom"]],
    ["Smoky Paneer", "Paneer, onion and capsicum with barbecue sauce.", "Pan Crust", "Smoky Barbecue", "Paneer", ["Onion", "Capsicum"]],
    ["Fiery Jalapeno", "Arrabbiata sauce with jalapeno, onion and olives.", "Thin Crust", "Spicy Arrabbiata", "Cheddar", ["Jalapeno", "Onion", "Black Olives"]],
    ["Pesto Garden", "Basil pesto, spinach, mushroom and tomato on whole wheat.", "Whole Wheat", "Basil Pesto", "Mozzarella", ["Baby Spinach", "Mushroom", "Tomato"]],
    ["Corn & Cheese Burst", "Creamy garlic sauce and sweet corn on a cheese-filled crust.", "Cheese Burst", "Creamy Garlic", "Mozzarella", ["Sweet Corn"]]
];

// Adds whatever is missing. Existing stock numbers are left alone.
const seedMenu = async () => {
    for (const [category, items] of Object.entries(INGREDIENTS)) {
        for (const [name, price, stock] of items) {
            await InventoryItem.updateOne(
                { name },
                { $setOnInsert: { category, price, stock, threshold: 20 } },
                { upsert: true }
            );
        }
    }

    const ids = new Map((await InventoryItem.find()).map((item) => [item.name, item._id]));

    for (const [name, description, base, sauce, cheese, vegetables] of PIZZAS) {
        await Pizza.updateOne(
            { name },
            {
                $setOnInsert: {
                    description,
                    base: ids.get(base),
                    sauce: ids.get(sauce),
                    cheese: ids.get(cheese),
                    vegetables: vegetables.map((vegetable) => ids.get(vegetable))
                }
            },
            { upsert: true }
        );
    }
};

module.exports = seedMenu;
