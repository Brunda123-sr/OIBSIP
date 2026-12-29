const { Server } = require("socket.io");
const User = require("../models/User");
const { verifyLoginToken } = require("../utils/tokens");

let io = null;

const startSockets = (httpServer) => {
    io = new Server(httpServer, {
        cors: { origin: process.env.CLIENT_URL }
    });

    // Sockets use the same login token as the API
    io.use(async (socket, next) => {
        try {
            const decoded = verifyLoginToken(socket.handshake.auth.token);
            const user = await User.findById(decoded.id);

            if (!user || user.tokenVersion !== decoded.version) {
                return next(new Error("Not authorized"));
            }

            socket.join(user.role === "admin" ? "admins" : `user:${user._id}`);
            next();
        } catch {
            next(new Error("Not authorized"));
        }
    });

    return io;
};

const notifyUser = (userId, event, data) => io?.to(`user:${userId}`).emit(event, data);
const notifyAdmins = (event, data) => io?.to("admins").emit(event, data);

module.exports = { startSockets, notifyUser, notifyAdmins };
