const InventoryItem = require("../models/InventoryItem");
const Pizza = require("../models/Pizza");

const publicIngredient = (item) => ({
    id: item._id,
    name: item.name,
    category: item.category,
    price: item.price,
    available: item.stock > 0
});

// The ready-made pizzas and everything the builder offers
const getMenu = async (req, res) => {
    const [items, pizzas] = await Promise.all([
        InventoryItem.find().sort("price name"),
        Pizza.find()
            .sort("_id")
            .populate(["base", "sauce", "cheese", "vegetables"])
    ]);

    const byCategory = (category) =>
        items.filter((item) => item.category === category).map(publicIngredient);

    res.json({
        ingredients: {
            bases: byCategory("base"),
            sauces: byCategory("sauce"),
            cheeses: byCategory("cheese"),
            vegetables: byCategory("vegetable")
        },
        pizzas: pizzas.map((pizza) => {
            const parts = [pizza.base, pizza.sauce, pizza.cheese, ...pizza.vegetables];

            return {
                id: pizza._id,
                name: pizza.name,
                description: pizza.description,
                base: publicIngredient(pizza.base),
                sauce: publicIngredient(pizza.sauce),
                cheese: publicIngredient(pizza.cheese),
                vegetables: pizza.vegetables.map(publicIngredient),
                price: parts.reduce((sum, part) => sum + part.price, 0),
                available: parts.every((part) => part.stock > 0)
            };
        })
    });
};

module.exports = { getMenu };
