const Merchant = require("../models/businessOwner");
const Order = require("../models/Order");
const jwt = require("jsonwebtoken");
const { getIO } = require("./socket");

module.exports = (merchantNS) => {
    /* ------------ AUTH ------------ */
    merchantNS.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth.token;
            const payload = jwt.verify(token, process.env.JWT_SECRET);
            socket.merchantId = payload.id;
            next();
        } catch {
            next(new Error("Unauthorized"));
        }
    });

    merchantNS.on("connection", async (socket) => {
        console.log("Merchant connected:", socket.merchantId);

        await Merchant.findByIdAndUpdate(socket.merchantId, {
            socketId: socket.id,
        });


        /* ---------- DISCONNECT ---------- */
        socket.on("disconnect", async () => {
            await Merchant.findByIdAndUpdate(socket.merchantId, { socketId: null });
        });
    });
};
