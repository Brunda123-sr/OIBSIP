// Adds the menu, the starting stock and the admin account. Safe to run again.
require("dotenv").config({ quiet: true });

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/User");
const seedMenu = require("./seedData");

const seedAdmin = async () => {
    const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD || "";

    if (!email || password.length < 8 || Buffer.byteLength(password) > 72) {
        throw new Error("Set ADMIN_EMAIL and an ADMIN_PASSWORD of 8 to 72 characters in backend/.env");
    }

    const existing = await User.findOne({ email });

    if (existing && existing.role !== "admin") {
        throw new Error("ADMIN_EMAIL already belongs to a customer account. Use a different address.");
    }

    if (existing) {
        console.log("The admin account already exists, its password was not changed.");
        return;
    }

    await User.create({
        name: process.env.ADMIN_NAME || "Admin",
        email,
        password: await bcrypt.hash(password, 12),
        role: "admin",
        isVerified: true
    });

    console.log("Admin account created.");
};

const run = async () => {
    await mongoose.connect(process.env.MONGO_URI);
    await seedMenu();
    console.log("Menu and inventory are ready.");
    await seedAdmin();
};

run()
    .catch((error) => {
        console.error("Seeding failed:", error.message);
        process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
