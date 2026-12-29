const User = require("../models/User");
const { verifyLoginToken } = require("../utils/tokens");

const protect = async (req, res, next) => {
    const authorization = req.headers.authorization;

    // Check whether a token is provided
    if (!authorization || !authorization.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Not authorized, no token"
        });
    }

    let decoded;

    try {
        decoded = verifyLoginToken(authorization.split(" ")[1]);
    } catch {
        return res.status(401).json({
            message: "Not authorized, invalid or expired token"
        });
    }

    const user = await User.findById(decoded.id);

    // The version changes when the password is reset
    if (!user || user.tokenVersion !== decoded.version) {
        return res.status(401).json({
            message: "Not authorized, please log in again"
        });
    }

    req.user = user;
    next();
};

const requireRole = (role) => (req, res, next) => {
    if (req.user.role !== role) {
        return res.status(403).json({
            message: "You do not have access to this page"
        });
    }

    next();
};

module.exports = { protect, requireRole };
