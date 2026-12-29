const crypto = require("crypto");
const jwt = require("jsonwebtoken");

const hashToken = (token) =>
    crypto.createHash("sha256").update(token).digest("hex");

// A random token for an email link, with the hash to store
const createEmailToken = () => {
    const token = crypto.randomBytes(32).toString("hex");
    return { token, hash: hashToken(token) };
};

const signLoginToken = (user) =>
    jwt.sign(
        { id: user._id, version: user.tokenVersion },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
    );

const verifyLoginToken = (token) =>
    jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });

module.exports = { hashToken, createEmailToken, signLoginToken, verifyLoginToken };
