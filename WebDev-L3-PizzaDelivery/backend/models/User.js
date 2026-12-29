const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        password: {
            type: String,
            required: true,
            select: false
        },

        role: {
            type: String,
            enum: ["user", "admin"],
            default: "user"
        },

        isVerified: {
            type: Boolean,
            default: false
        },

        // Only hashes of the emailed tokens are stored
        verifyTokenHash: { type: String, select: false },
        verifyTokenExpires: { type: Date, select: false },
        resetTokenHash: { type: String, select: false },
        resetTokenExpires: { type: Date, select: false },

        // Raised on password reset, so older login tokens stop working
        tokenVersion: {
            type: Number,
            default: 0
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("User", userSchema);
