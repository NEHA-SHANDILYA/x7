const jwt = require("jsonwebtoken");
const Message = require("../models/Message");
const Order = require("../models/Order");

module.exports = (chatNS) => {

    /* ---------- AUTH (driver + customer) ---------- */
    chatNS.use((socket, next) => {
        try {
            const token = socket.handshake.auth.token;
            const payload = jwt.verify(token, process.env.JWT_SECRET);

            socket.userId = payload.id;
            socket.userType = payload.role.toLowerCase(); // "driver" | "customer"

            next();
        } catch {
            next(new Error("Unauthorized"));
        }
    });


    chatNS.on("connection", async (socket) => {
        console.log(
            `Chat connected: ${socket.userType} → ${socket.userId}`
        );


        /* ---------- JOIN ORDER CHAT ---------- */
        socket.on("chat:join", async ({ orderId }) => {
            const order = await Order.findById(orderId);
            if (!order) {
                return socket.emit("chat:error", { message: "Invalid order" });
            }

            // auth check
            if (
                socket.userType === "driver" &&
                String(order.driverId) !== socket.userId
            ) {
                return socket.emit("chat:error", { message: "Not your order" });
            }

            if (
                socket.userType === "customer" &&
                String(order.customerId) !== socket.userId
            ) {
                return socket.emit("chat:error", { message: "Not your order" });
            }

            const room = `order:${orderId}`;

            const socketsInRoom = await chatNS.in(room).fetchSockets();

            for (const s of socketsInRoom) {
                if (
                    s.userId === socket.userId &&
                    s.id !== socket.id
                ) {
                    console.log(
                        `Removing old socket ${s.id} from room ${room}`
                    );
                    s.leave(room);
                }
            }

            if (!socket.rooms.has(room)) {
                socket.join(room);
            }

            socket.emit("chat:joined", { orderId });

            const finalMembers = await chatNS.in(room).fetchSockets();
            console.log(
                `ROOM ${room} MEMBERS:`,
                finalMembers.map(s => ({
                    id: s.id,
                    userType: s.userType,
                    userId: s.userId
                }))
            );
        });


        /* ---------- SEND MESSAGE ---------- */
        socket.on("message:send", async ({ orderId, content }) => {

            try {
                const order = await Order.findById(orderId);
                if (!order) {
                    return socket.emit("message:error", { message: "Invalid order" });
                }

                let recipientType;
                let recipientId;


                if (socket.userType === "driver") {
                    recipientType = "customer";
                    recipientId = order.customerId;
                } else {
                    recipientType = "driver";
                    recipientId = order.driverId;
                }

                const message = await Message.create({
                    orderId,
                    senderType: socket.userType.toLowerCase(),
                    senderId: socket.userId,
                    recipientType,
                    recipientId,
                    content,
                });

                socket.to(`order:${orderId}`).emit("message:receive", message);
                socket.emit("message:sent", message);

            } catch (err) {
                console.error(err);
                socket.emit("message:error", { message: "Failed to send message" });
            }
        });


        /* ---------- TYPING ---------- */
        socket.on("chat:typing", ({ orderId }) => {
            socket.to(`order:${orderId}`).emit("chat:typing", {
                userType: socket.userType,
                userId: socket.userId,
            });
        });

        socket.on("chat:stop_typing", ({ orderId }) => {
            socket.to(`order:${orderId}`).emit("chat:stop_typing", {
                userType: socket.userType,
                userId: socket.userId,
            });
        });

        /* ---------- READ RECEIPT ---------- */
        socket.on("message:read", async ({ orderId }) => {
            await Message.updateMany(
                {
                    orderId,
                    recipientType: socket.userType,
                    recipientId: socket.userId,
                    isRead: false,
                },
                { $set: { isRead: true } }
            );

            socket.to(`order:${orderId}`).emit("message:read", {
                readerType: socket.userType,
                readerId: socket.userId,
            });
        });

        socket.on("disconnect", (reason) => {
            console.log(
                `Disconnected: ${socket.userType} → ${socket.userId} | ${reason}`
            );
        });
    });
};
