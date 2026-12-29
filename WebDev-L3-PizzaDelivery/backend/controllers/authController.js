const bcrypt = require("bcryptjs");
const User = require("../models/User");
const HttpError = require("../utils/httpError");
const { hashToken, createEmailToken, signLoginToken } = require("../utils/tokens");
const { sendVerificationEmail, sendResetEmail } = require("../services/emailService");

const VERIFY_HOURS = 24;
const RESET_MINUTES = 30;

const publicUser = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role
});

const readEmail = (value) => {
    if (typeof value !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) {
        throw new HttpError(400, "Please enter a valid email");
    }

    return value.trim().toLowerCase();
};

const hashPassword = (password) => {
    // bcrypt ignores everything after 72 bytes
    if (
        typeof password !== "string" ||
        password.length < 8 ||
        Buffer.byteLength(password) > 72
    ) {
        throw new HttpError(400, "Password must be at least 8 characters and at most 72 bytes");
    }

    return bcrypt.hash(password, 12);
};

const emailVerificationLink = async (user) => {
    const { token, hash } = createEmailToken();

    user.verifyTokenHash = hash;
    user.verifyTokenExpires = new Date(Date.now() + VERIFY_HOURS * 60 * 60 * 1000);
    await user.save();

    await sendVerificationEmail(user, token);
};

// Register a new user
const registerUser = async (req, res) => {
    const { name, password } = req.body;

    if (typeof name !== "string" || !name.trim() || name.trim().length > 80) {
        throw new HttpError(400, "Please enter your name");
    }

    const email = readEmail(req.body.email);
    const hashedPassword = await hashPassword(password);

    let user;

    try {
        // The role is never read from the request
        user = await User.create({ name: name.trim(), email, password: hashedPassword });
    } catch (error) {
        if (error.code === 11000) {
            throw new HttpError(409, "User already exists");
        }
        throw error;
    }

    let emailSent = true;

    try {
        await emailVerificationLink(user);
    } catch (error) {
        // The account exists, so the user can ask for the email again
        console.error("Verification email failed:", error.message);
        emailSent = false;
    }

    res.status(201).json({
        message: emailSent
            ? "Account created. Check your email for the verification link."
            : "Account created, but the verification email could not be sent. Try to log in and ask for it again.",
        emailSent
    });
};

const verifyEmail = async (req, res) => {
    const user =
        typeof req.body.token === "string" &&
        (await User.findOneAndUpdate(
            {
                verifyTokenHash: hashToken(req.body.token),
                verifyTokenExpires: { $gt: new Date() }
            },
            {
                isVerified: true,
                $unset: { verifyTokenHash: 1, verifyTokenExpires: 1 }
            }
        ));

    if (!user) {
        throw new HttpError(400, "This link is invalid or has expired. Log in to get a new one.");
    }

    res.json({ message: "Email verified. You can log in now." });
};

const resendVerification = async (req, res) => {
    const user = await User.findOne({ email: readEmail(req.body.email), isVerified: false });

    if (user) {
        await emailVerificationLink(user);
    }

    res.json({ message: "If this account still needs verification, a new link is on its way." });
};

// Users and admins log in through separate routes
const loginAs = (role) => async (req, res) => {
    const email = readEmail(req.body.email);
    const { password } = req.body;

    if (typeof password !== "string" || !password) {
        throw new HttpError(400, "Please enter your password");
    }

    const user = await User.findOne({ email, role }).select("+password");

    if (!user || !(await bcrypt.compare(password, user.password))) {
        throw new HttpError(401, "Invalid email or password");
    }

    if (!user.isVerified) {
        throw new HttpError(403, "Please verify your email before logging in", "EMAIL_NOT_VERIFIED");
    }

    res.json({
        message: "Login successful",
        user: publicUser(user),
        token: signLoginToken(user)
    });
};

const forgotPassword = async (req, res) => {
    const user = await User.findOne({ email: readEmail(req.body.email) });

    if (user) {
        const { token, hash } = createEmailToken();

        user.resetTokenHash = hash;
        user.resetTokenExpires = new Date(Date.now() + RESET_MINUTES * 60 * 1000);
        await user.save();

        // Not awaited, so the reply does not reveal which emails have accounts
        sendResetEmail(user, token).catch((error) =>
            console.error("Password reset email failed:", error.message)
        );
    }

    res.json({ message: "If that email has an account, a reset link is on its way." });
};

const resetPassword = async (req, res) => {
    const { token, password } = req.body;
    const hashedPassword = await hashPassword(password);

    const user =
        typeof token === "string" &&
        (await User.findOneAndUpdate(
            {
                resetTokenHash: hashToken(token),
                resetTokenExpires: { $gt: new Date() }
            },
            {
                password: hashedPassword,
                // The link was opened from the inbox, which proves the address
                isVerified: true,
                $inc: { tokenVersion: 1 },
                $unset: { resetTokenHash: 1, resetTokenExpires: 1 }
            },
            { returnDocument: "after" }
        ));

    if (!user) {
        throw new HttpError(400, "This link is invalid or has expired. Please ask for a new one.");
    }

    res.json({ message: "Password changed. You can log in now.", role: user.role });
};

const getProfile = (req, res) => {
    res.json({ user: publicUser(req.user) });
};

module.exports = {
    registerUser,
    verifyEmail,
    resendVerification,
    loginUser: loginAs("user"),
    loginAdmin: loginAs("admin"),
    forgotPassword,
    resetPassword,
    getProfile
};
