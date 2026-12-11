const Customer = require("../models/Customer");
const jwt = require("jsonwebtoken");
const Message = require("../models/Message");
const Order = require("../models/Order");
const { getIO } = require("./socket");
const Driver = require("../models/Driver");
const Merchant = require("../models/Merchant");
const Address = require("../models/Address");
const { generateOTP, generateOTP4, hashOtp } = require("../utils/otpService");
const emitCustomerOrderUpdate = require("../utils/emitCustomerOrderUpdate");

module.exports = (customerNS) => {
  /* ------------ AUTH ------------ */
  customerNS.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;

      const payload = jwt.verify(token, process.env.JWT_SECRET);
      socket.customerId = payload.id;
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  customerNS.on("connection", async (socket) => {
    console.log("Customer connected:", socket.customerId);
    socket.join(`customer:${socket.customerId}`);

    await Customer.findByIdAndUpdate(socket.customerId, {
      socketId: socket.id,
    });


    /* -------- CUSTOMER SYNC -------- */
    socket.on("customer:sync", async ({ orderId }) => {
      try {
        const order = await Order.findOne({ _id: orderId });

        if (!order) {
          return socket.emit("customer:sync", {
            hasActiveOrder: false
          });
        }

        const orderBlock = order.orders[0];
        const status = orderBlock.status
        let driver = null;

        if (order.driverId) {
          driver = await Driver.findById(order.driverId);
        }

        await emitCustomerOrderUpdate({
          order,
          status,
          message: {
            title: "Order Status Updated",
            description: "Your order is now synced with the latest driver and delivery updates."
          },
          driver,
          extra: { hasActiveOrder: true }
        });


        if (orderBlock.status === "reached_drop" && order.deliveryOtp && !order.deliveryOtp.verified) {
          const newOtp = generateOTP4();

          order.deliveryOtp = {
            code: hashOtp(newOtp),
            expiresAt: new Date(Date.now() + 30 * 60 * 1000),
            verified: false
          };

          await order.save();

          otpDetails = {
            code: newOtp,
            expiresAt: order.deliveryOtp.expiresAt
          };

          await emitCustomerOrderUpdate({
            order,
            status,
            message: {
              title: "Order Status Updated",
              description: "Your order is now synced with the latest driver and delivery updates."
            },
            driver,
            extra: { hasActiveOrder: true, otpDetails }
          });
        }

        // socket.emit("customer:sync", response);

      } catch (err) {
        console.error(err);
        socket.emit("customer:sync:error", {
          message: "Failed to sync customer state"
        });
      }
    });

    socket.on("order:cancel", async ({ orderId, reason }) => {
      try {
        const order = await Order.findOne({
          _id: orderId,
          customerId: socket.customerId,
        });

        if (!order) {
          return socket.emit("order:error", { message: "Order not found" });
        }

        if (["picked_up", "delivered"].includes(order.status)) {
          return socket.emit("order:error", {
            message: "Order cannot be cancelled now",
          });
        }

        order.status = "cancelled";
        order.cancelledBy = "customer";
        order.cancelReason = reason || null;
        order.cancelledAt = new Date();

        order.orders.forEach(o => {
          o.status = "cancelled";
          o.timeline.push({
            status: "cancelled",
            timestamp: new Date(),
          });
        });

        await order.save();

        const io = getIO();

        // Notify driver (if assigned)
        if (order.driverId) {
          io.of("/drivers")
            .to(`order:${orderId}`)
            .emit("order:cancelled", {
              orderId,
              cancelledBy: "customer",
            });
        }

        // Notify customer UI
        socket.emit("order:cancelled", {
          orderId,
          cancelledBy: "customer",
        });

      } catch (err) {
        console.error(err);
        socket.emit("order:error", { message: "Failed to cancel order" });
      }
    });

    /* ---------- DISCONNECT ---------- */
    socket.on("disconnect", async () => {
      await Customer.findByIdAndUpdate(socket.customerId, { socketId: null });
    });
  });
};
