const Driver = require("../models/Driver");
const jwt = require("jsonwebtoken");
const { getIO } = require("./socket");
const Message = require("../models/Message");
const Order = require("../models/Order");
const Merchant = require("../models/Merchant");
const Customer = require("../models/Customer");
const Address = require("../models/Address");
const getItemModelByType = require("../utils/getItemModelByType");
const buildDriverOrderResponse = require("../utils/buildDriverOrderResponse");
const calculateETA = require("../utils/calculateETA");
const emitCustomerOrderUpdate = require("../utils/emitCustomerOrderUpdate");
const { hashOtp, verifyOtp, generateOTP4 } = require("../utils/otpService");
const { buildOrderAcceptedPayload } = require("../utils/buildOrderAcceptedPayload");
const { getDistanceInKm, getEtaMinutes } = require("../utils/getDistanceInKm");
const { getFeeByDistance } = require("../utils/getFeeByDistance");
const Business_Owner = require('../models/businessOwner')


module.exports = (driverNS) => {

    /* ---------------- AUTH MIDDLEWARE ---------------- */
    driverNS.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth.token;
            if (!token) return next(new Error("No token"));
            const payload = jwt.verify(token, process.env.JWT_SECRET);
            socket.driverId = payload.id;
            next();
        } catch (err) {
            next(new Error("Unauthorized"));
        }
    });

    /* ---------------- CONNECTION ---------------- */
    driverNS.on("connection", async (socket) => {
        console.log("Driver connected:", socket.driverId);

        await Driver.findByIdAndUpdate(socket.driverId, {
            socketId: socket.id,
            isOnline: true,
        });

        /* -------- DRIVER GO ONLINE -------- */
        socket.on("driver:goOnline", async ({ lat, lng }) => {
            await Driver.findByIdAndUpdate(socket.driverId, {
                isOnline: true,
                location: {
                    type: "Point",
                    coordinates: [lng, lat],
                },
            });
            socket.emit("driver:online");
        });

        /* -------- DRIVER GO OFFLINE -------- */
        socket.on("driver:goOffline", async () => {
            await Driver.findByIdAndUpdate(socket.driverId, {
                isOnline: false,
            });
            socket.emit("driver:offline");
        });

        /* -------- LOCATION UPDATE -------- */
        // socket.on("driver:location_update", async ({ lat, lng }) => {
        //     const driver = await Driver.findByIdAndUpdate(
        //         socket.driverId,
        //         {
        //             location: { type: "Point", coordinates: [lng, lat] }
        //         },
        //         { new: true }
        //     );

        //     const activeOrders = await Order.find({
        //         driverId: socket.driverId,
        //         status: { $ne: "delivered" }
        //     });

        //     const io = getIO();

        //     for (const order of activeOrders) {
        //         const orderResponse = await buildDriverOrderResponse(order);

        //         const orderBlock = order.orders[0];

        //         let destLat, destLng;

        //         /* ================= DESTINATION DECISION ================= */
        //         if (orderBlock.status === "picked_up") {
        //             // ➜ Go to customer
        //             const address = await Address.findById(orderBlock.deliveryAddressId);
        //             if (!address?.coordinates) continue;

        //             destLat = address.coordinates.latitude;
        //             destLng = address.coordinates.longitude;
        //         } else {
        //             // ➜ Go to restaurant
        //             const merchant = await Merchant.findById(orderBlock.merchantId);
        //             if (!merchant?.business?.location?.coordinates) continue;

        //             destLat = merchant.business.location.coordinates.latitude;
        //             destLng = merchant.business.location.coordinates.longitude;
        //         }

        //         /* ================= ETA CALCULATION ================= */
        //         const { distanceKm, etaMinutes } = calculateETA({
        //             driverLat: lat,
        //             driverLng: lng,
        //             destLat,
        //             destLng
        //         });

        //         /* ================= RESPONSE ================= */
        //         const response = {
        //             ...orderResponse,

        //             driver: {
        //                 id: driver._id,
        //                 fullName: `${driver.firstName} ${driver.lastName}`,
        //                 phone: driver.phone,
        //                 rating: driver.rating,
        //                 avatar: driver.profilePic
        //             },

        //             vehicleDetails: {
        //                 modelName: driver.documents.vehicleDetails.modelName,
        //                 brand: driver.documents.vehicleDetails.brand,
        //                 registrationNumber: driver.documents.vehicleDetails.registrationNumber,
        //             },

        //             liveLocation: {
        //                 lat,
        //                 lng
        //             },

        //             eta: {
        //                 minutes: etaMinutes,
        //                 distanceKm,
        //             },

        //             updatedAt: new Date()
        //         };

        //         io.of("/customers")
        //             .to(`customer:${order.customerId}`)
        //             .emit("driver:location_update", response);
        //     }
        // });

        socket.on("driver:location_update", async ({ orderId, lat, lng }) => {

            const driver = await Driver.findByIdAndUpdate(
                socket.driverId,
                {
                    location: {
                        type: "Point",
                        coordinates: [lng, lat]
                    }
                },
                { new: true }
            );

            if (!driver) return;

            const order = await Order.findOne({
                _id: orderId,
                driverId: socket.driverId,
                status: { $ne: "delivered" }
            });

            if (!order) return;

            const orderResponse = await buildDriverOrderResponse(order);
            const orderBlock = order.orders[0];

            let destLat, destLng;

            /* ================= DESTINATION ================= */
            if (orderBlock.status === "picked_up") {
                const address = await Address.findById(orderBlock.deliveryAddressId);
                if (!address?.coordinates) return;

                destLat = address.coordinates.latitude;
                destLng = address.coordinates.longitude;
            } else {
                const merchant = await Merchant.findById(orderBlock.merchantId);
                if (!merchant?.business?.location?.coordinates) return;

                destLat = merchant.business.location.coordinates.latitude;
                destLng = merchant.business.location.coordinates.longitude;
            }

            /* ================= ETA ================= */
            const { distanceKm, etaMinutes } = calculateETA({
                driverLat: lat,
                driverLng: lng,
                destLat,
                destLng
            });

            /* ================= RESPONSE ================= */
            const response = {
                ...orderResponse,

                driver: {
                    id: driver._id,
                    fullName: `${driver.firstName} ${driver.lastName}`,
                    phone: driver.phone,
                    rating: driver.rating,
                    avatar: driver.profilePic
                },

                vehicleDetails: {
                    modelName: driver.documents.vehicleDetails.modelName,
                    brand: driver.documents.vehicleDetails.brand,
                    registrationNumber:
                        driver.documents.vehicleDetails.registrationNumber
                },

                liveLocation: { lat, lng },

                eta: {
                    minutes: etaMinutes,
                    distanceKm
                },

                updatedAt: new Date()
            };

            getIO()
                .of("/customers")
                .to(`customer:${order.customerId}`)
                .emit("driver:location_update", response);
        });


        /* ================= ORDER EVENTS ================= */

        /* -------- ORDER ACCEPT -------- */
        socket.on("order:accept", async ({ orderId }) => {
            try {
                const order = await Order.findOne({
                    _id: orderId,
                    driverId: null,
                    isDeleted: false,
                });

                if (!order) {
                    return socket.emit("order:failed", {
                        message: "Order already assigned",
                    });
                }

                // Assign driver
                order.driverId = socket.driverId;
                order.assignedAt = new Date();

                // Update merchant order status
                order.orders.forEach((o) => {
                    o.status = "confirmed";
                    o.timeline.push({
                        status: "confirmed",
                        timestamp: new Date(),
                    });
                });

                await order.save();
                await Driver.findByIdAndUpdate(socket.driverId, { isOnOrder: true });

                const driver = await Driver.findById(socket.driverId);

                const merchantId = order.orders[0].merchantId;

                const merchant = await Merchant.findById(merchantId)
                    .select("ownerName business");

                const customerId = order?.customerId
                const customerDetails = await Customer.findOne({ _id: customerId });
                const customerName = [
                    customerDetails.firstName,
                    customerDetails.lastName
                ].filter(Boolean).join(" ") || customerDetails.nickName;

                const acceptedPayload = await buildOrderAcceptedPayload(order, socket.driverId);

                socket.emit("order:accepted", acceptedPayload);

                await emitCustomerOrderUpdate({
                    order,
                    status: "confirmed",
                    driver,
                    message: {
                        title: "Order Accepted",
                        description: "Your order has been confirmed"
                    }
                });

            } catch (err) {
                console.error(err);
                socket.emit("order:error", {
                    message: "Something went wrong",
                });
            }
        });


        /* -------- ORDER REJECT -------- */
        socket.on("order:reject", async ({ orderId }) => {
            try {
                socket.emit("order:rejected", {
                    orderId,
                });
            } catch (err) {
                console.error(err);
            }
        });

        /* -------- DRIVER ON THE WAY TO RESTAURANT -------- */
        // socket.on("driver:onTheWayToRestaurant", async ({ orderId }) => {
        //     try {
        //         const order = await Order.findById(orderId);
        //         if (!order) return socket.emit("order:error", { message: "Order not found" });
        //         if (String(order.driverId) !== String(socket.driverId))
        //             return socket.emit("order:error", { message: "You are not assigned this order" });

        //         order.orders.forEach(o => {
        //             o.status = "on_the_way_to_restaurant";
        //             o.timeline.push({ status: "on_the_way_to_restaurant", timestamp: new Date() });
        //         });

        //         await order.save();

        //         // Notify customer
        //         const io = getIO();
        //         io.of("/customers")
        //             .to(`order:${orderId}`)
        //             .emit("order:onTheWayToRestaurant", { orderId });

        //         socket.emit("order:onTheWayToRestaurant:confirmed", { orderId });
        //     } catch (err) {
        //         console.error(err);
        //         socket.emit("order:error", { message: "Something went wrong" });
        //     }
        // });

        /* -------- DRIVER REACHED RESTAURANT -------- */
        socket.on("driver:atRestaurant", async ({ orderId }) => {
            try {
                const order = await Order.findById(orderId);
                if (!order)
                    return socket.emit("order:error", { message: "Order not found" });

                if (String(order.driverId) !== String(socket.driverId))
                    return socket.emit("order:error", { message: "You are not assigned this order" });

                // Update order status
                order.orders.forEach(o => {
                    o.status = "at_restaurant";
                    o.timeline.push({
                        status: "at_restaurant",
                        timestamp: new Date()
                    });
                });

                await order.save();

                /* ---------------- FETCH DATA ---------------- */

                // Customer
                const customer = await Customer.findById(order.customerId)
                    .select("firstName lastName");

                const orderBlock = order.orders[0];
                const deliveryAddress = await Address.findById(orderBlock.deliveryAddressId);


                if (!deliveryAddress) {
                    return socket.emit("order:error", {
                        message: "Delivery address not found"
                    });
                }

                // Driver
                const driver = await Driver.findById(socket.driverId);

                // Merchant
                const merchantId = order.orders[0].merchantId;
                const merchant = await Merchant.findById(merchantId)
                    .select("business phone");

                const businessOwner = await Business_Owner.findById(merchant.OwnerId);
                const contact = businessOwner?.phone

                const enrichedItems = [];

                for (const item of orderBlock.items) {
                    const ItemModel = getItemModelByType(item.itemType);
                    const itemDoc = await ItemModel.findById(item.itemId).lean();

                    if (!itemDoc) continue;

                    enrichedItems.push({
                        itemId: item.itemId,
                        name: itemDoc.name,
                        quantity: item.quantity,
                    });
                }

                const today = new Date().toLocaleDateString("en-US", {
                    weekday: "long"
                });

                const todayHours = merchant?.business?.hours?.find(
                    h => h.day === today
                ) || null;
                /* ---------------- BUILD RESPONSE ---------------- */

                const response = {
                    orderId: order._id,
                    displayOrderId: String(order._id).slice(-4),

                    customer: {
                        name: `${customer.firstName} ${customer.lastName}`,
                        coordinates: {
                            lat: deliveryAddress.coordinates.latitude,
                            lng: deliveryAddress.coordinates.longitude
                        },
                        address: deliveryAddress
                            ? `${deliveryAddress.address_line1 || ""} ${deliveryAddress.address_line2 || ""}, 
                       ${deliveryAddress.city || ""}, ${deliveryAddress.state || ""}`
                            : null,
                        deliveryNote: order.orders[0].instructions || null
                    },

                    restaurant: {
                        businessName: merchant?.business?.businessName,
                        address: merchant?.business?.location?.complete_address,
                        contact: contact || null,
                        timing: todayHours || null
                    },

                    orderDetails: {
                        items: enrichedItems
                    }
                };
                
                /* ---------------- EMIT EVENTS ---------------- */

                await emitCustomerOrderUpdate({
                    order,
                    status: "at_restaurant",
                    driver,
                    message: {
                        title: "Order Preparing",
                        description: "Restaurant is preparing your food"
                    }
                });

                // Confirm to driver
                socket.emit("order:atRestaurant:confirmed", response);

            } catch (err) {
                console.error(err);
                socket.emit("order:error", { message: "Something went wrong" });
            }
        });


        /* -------- DRIVER PICKUP -------- */
        socket.on("driver:pickup", async ({ orderId }) => {
            try {
                const order = await Order.findById(orderId);

                if (!order)
                    return socket.emit("order:error", { message: "Order not found" });

                if (String(order.driverId) !== String(socket.driverId))
                    return socket.emit("order:error", { message: "You are not assigned this order" });

                /* ---------------- UPDATE STATUS ---------------- */

                const orderBlock = order.orders[0];

                orderBlock.status = "picked_up";
                orderBlock.timeline.push({
                    status: "picked_up",
                    timestamp: new Date()
                });

                await order.save();

                /* ---------------- FETCH REQUIRED DATA ---------------- */

                const customer = await Customer.findById(order.customerId)

                // Driver
                const driver = await Driver.findById(socket.driverId);

                const deliveryAddress = await Address.findById(
                    orderBlock.deliveryAddressId
                );

                if (!deliveryAddress)
                    return socket.emit("order:error", {
                        message: "Delivery address not found"
                    });

                /* ---------------- BUILD RESPONSE ---------------- */

                const response = {
                    orderId: order._id,
                    displayOrderId: String(order._id).slice(-6),
                    status: "picked_up",

                    customer: {
                        customerId: customer?._id,
                        name: `${customer.firstName} ${customer.lastName}`,
                        phone: customer.phone || null,
                        address: `${deliveryAddress.address_line1 || ""} ${deliveryAddress.address_line2 || ""},
${deliveryAddress.city || ""}, ${deliveryAddress.state || ""} ${deliveryAddress.zipCode || ""}`,
                        coordinates: deliveryAddress.coordinates
                            ? {
                                lat: deliveryAddress.coordinates.latitude,
                                lng: deliveryAddress.coordinates.longitude
                            }
                            : null
                    }
                };

                /* ---------------- EMIT EVENTS ---------------- */

                await emitCustomerOrderUpdate({
                    order,
                    status: "picked_up",
                    driver,
                    message: {
                        title: "Out for Delivery",
                        description: "Your delivery partner is on the way"
                    }
                });

                // Driver confirmation
                socket.emit("order:pickup:confirmed", response);

            } catch (err) {
                console.error(err);
                socket.emit("order:error", {
                    message: "Something went wrong during pickup"
                });
            }
        });


        /* -------- DRIVER REACHED DROP LOCATION -------- */
        socket.on("driver:reachedDrop", async ({ orderId }) => {
            try {
                const order = await Order.findById(orderId);

                if (!order)
                    return socket.emit("order:error", { message: "Order not found" });

                if (String(order.driverId) !== String(socket.driverId))
                    return socket.emit("order:error", { message: "You are not assigned this order" });

                /* ---------------- UPDATE STATUS ---------------- */

                const orderBlock = order.orders[0];

                orderBlock.status = "reached_drop";
                orderBlock.timeline.push({
                    status: "reached_drop",
                    timestamp: new Date()
                });

                const otp = generateOTP4();

                order.deliveryOtp = {
                    code: hashOtp(otp),
                    expiresAt: new Date(Date.now() + 30 * 60 * 1000),
                    verified: false
                };


                await order.save();

                /* ---------------- FETCH REQUIRED DATA ---------------- */

                const customer = await Customer.findById(order.customerId)
                    .select("firstName lastName phone rating");

                const deliveryAddress = await Address.findById(
                    orderBlock.deliveryAddressId
                );

                if (!deliveryAddress)
                    return socket.emit("order:error", {
                        message: "Delivery address not found"
                    });

                const merchant = await Merchant.findById(orderBlock.merchantId)
                    .select("business");

                // Driver
                const driver = await Driver.findById(socket.driverId);

                const enrichedItems = [];

                for (const item of orderBlock.items) {
                    const ItemModel = getItemModelByType(item.itemType);
                    const itemDoc = await ItemModel.findById(item.itemId).lean();
                    if (!itemDoc) continue;

                    enrichedItems.push({
                        itemId: item.itemId,
                        name: itemDoc.name,
                        quantity: item.quantity
                    });
                }

                /* ---------------- BUILD RESPONSE ---------------- */

                const response = {
                    orderId: order._id,
                    displayOrderId: String(order._id).slice(-6),
                    status: "reached_drop",

                    payment: {
                        method: order.paymentMethod || "online",
                        status: "paid"
                    },

                    customer: {
                        name: `${customer.firstName} ${customer.lastName}`,
                        phone: customer.phone || null,
                        address: `${deliveryAddress.address_line1 || ""} ${deliveryAddress.address_line2 || ""},
${deliveryAddress.city || ""}, ${deliveryAddress.state || ""} ${deliveryAddress.zipCode || ""}`,
                        coordinates: deliveryAddress?.coordinates
                            ? {
                                lat: deliveryAddress.coordinates.latitude,
                                lng: deliveryAddress.coordinates.longitude
                            }
                            : null
                    },

                    restaurant: {
                        name: merchant?.business?.businessName || null
                    },

                    orderDetails: {
                        items: enrichedItems,
                        otp,
                        expiresAt: order.deliveryOtp.expiresAt
                    }
                };

                /* ---------------- EMIT EVENTS ---------------- */
                const { getIO } = require("../sockets/socket");
                const io = getIO();

                io.of("/customers")
                    .to(`customer:${order.customerId}`)
                    .emit("order:delivery_otp", {
                        orderId: order._id,
                        otp,
                        expiresAt: order.deliveryOtp.expiresAt
                    });

                // Customer app
                await emitCustomerOrderUpdate({
                    order,
                    status: "reached_drop",
                    driver,
                    message: {
                        title: "Arrived",
                        description: "Driver has reached your location"
                    }
                });

                // Driver confirmation
                socket.emit("order:reachedDrop:confirmed", response);

            } catch (err) {
                console.error(err);
                socket.emit("order:error", {
                    message: "Something went wrong while reaching drop"
                });
            }
        });


        /* -------- DRIVER DELIVERED -------- */
        socket.on("driver:delivered", async ({ orderId }) => {
            try {
                const order = await Order.findById(orderId);

                if (!order)
                    return socket.emit("order:error", { message: "Order not found" });

                if (String(order.driverId) !== String(socket.driverId))
                    return socket.emit("order:error", { message: "Unauthorized" });

                if (!order.deliveryOtp)
                    return socket.emit("order:error", {
                        message: "Delivery OTP not generated yet",
                    });

                if (order.deliveryOtp.verified)
                    return socket.emit("order:error", {
                        message: "Order already delivered",
                    });

                const driver = await Driver.findById(socket.driverId);

                await emitCustomerOrderUpdate({
                    order,
                    status: "waiting_for_otp",
                    driver,
                    message: {
                        title: "Arrived",
                        description: "Driver has reached your location and is waiting for the delivery OTP",
                    },
                });

                socket.emit("order:awaitingOtp", {
                    orderId,
                    message: "Please ask customer for delivery OTP",
                });



            } catch (err) {
                console.error(err);
                socket.emit("order:error", {
                    message: "Unable to proceed with delivery",
                });
            }
        });

        /* -------- VERIFY DELIVERY -------- */
        socket.on("order:verifyDeliveryOtp", async ({ orderId, otp }) => {
            try {
                const order = await Order.findById(orderId);

                if (!order || !order.deliveryOtp)
                    return socket.emit("otp:error", { message: "OTP not found" });

                if (String(order.driverId) !== String(socket.driverId))
                    return socket.emit("otp:error", { message: "Unauthorized" });

                if (order.deliveryOtp.verified)
                    return socket.emit("otp:error", { message: "OTP already used" });

                if (order.deliveryOtp.expiresAt < new Date())
                    return socket.emit("otp:error", { message: "OTP expired" });

                const isValid = verifyOtp(otp, order.deliveryOtp.code);

                if (!isValid)
                    return socket.emit("otp:error", { message: "Invalid OTP" });

                /* ---------- OTP VERIFIED ---------- */

                order.deliveryOtp.verified = true;

                order.orders.forEach(o => {
                    o.status = "delivered";
                    o.timeline.push({
                        status: "delivered",
                        timestamp: new Date()
                    });
                });

                await order.save();

                const customerId = order?.customerId;

                const customer = await Customer.findOne({ _id: customerId })

                const orderBlock = order.orders[0];

                const deliveryAddress = await Address.findById(orderBlock.deliveryAddressId);

                const merchant = await Merchant.findById(orderBlock.merchantId)




                const merchantCoords = {
                    lat: merchant.business.location.coordinates.latitude,
                    lng: merchant.business.location.coordinates.longitude
                };

                const customerCoords = {
                    lat: deliveryAddress.coordinates.latitude,
                    lng: deliveryAddress.coordinates.longitude
                };

                const distanceKm = getDistanceInKm(
                    merchantCoords.lat,
                    merchantCoords.lng,
                    customerCoords.lat,
                    customerCoords.lng
                );

                const feeDoc = await getFeeByDistance(distanceKm);

                const tripPay = feeDoc?.deliveryFee || 0;

                const eta = getEtaMinutes(distanceKm);

                const payload = {
                    orderId: order?._id,
                    customerName: `${customer?.firstName} ${customer?.lastName} `,
                    profilePic: customer?.profilePic,
                    tripDetails: {
                        tripDistance: distanceKm,
                        tripPay: tripPay,
                        tripTime: eta

                    }

                }
                // Free driver
                await Driver.findByIdAndUpdate(socket.driverId, { isOnOrder: false });



                socket.emit("otp:verified", {
                    orderId,
                    message: "Delivery completed successfully",
                    payload
                });

                const io = getIO();
                io.of("/customers")
                    .to(`customer:${order.customerId}`)
                    .emit("order:delivered", {
                        orderId,
                        message: "Your order has been delivered"
                    });

            } catch (err) {
                console.error(err);
                socket.emit("otp:error", {
                    message: "OTP verification failed"
                });
            }
        });

        /* -------- RATE CUSTOMER -------- */
        // socket.on("driver:rateCustomer", async ({ orderId, rating }) => {
        //     try {
        //         const order = await Order.findById(orderId)
        //             .populate("customerId", "name phone")
        //             .populate("driverId", "name");

        //         if (!order)
        //             return socket.emit("rating:error", { message: "Order not found" });

        //         if (String(order.driverId._id) !== String(socket.driverId))
        //             return socket.emit("rating:error", { message: "Unauthorized" });

        //         if (!order.deliveryOtp?.verified)
        //             return socket.emit("rating:error", {
        //                 message: "Order not delivered yet",
        //             });

        //         if (order.ratings?.driverToCustomer?.rating)
        //             return socket.emit("rating:error", {
        //                 message: "Customer already rated",
        //             });

        //         order.ratings.driverToCustomer = {
        //             rating,
        //             ratedAt: new Date(),
        //         };

        //         await order.save();

        //         /* -------------------- TRIP DETAILS (EXAMPLE) -------------------- */
        //         const tripPay =
        //             order.orders.reduce((sum, m) => sum + (m.tip || 0), 0) +
        //             order.orders.reduce(
        //                 (sum, m) =>
        //                     sum +
        //                     m.fees.filter((f) => f.type === "delivery").reduce((s, f) => s + f.amount, 0),
        //                 0
        //             );

        //         const tripDistance = order.tripDistance || 6.5; // km (from tracking service)
        //         const tripTime = order.tripTime || 30; // mins (from timestamps)

        //     } catch (err) {
        //         console.error(err);
        //         socket.emit("rating:error", {
        //             message: "Failed to submit rating",
        //         });
        //     }
        // });



        /* -------- DRIVER SYNC -------- */
        socket.on("driver:sync", async () => {
            try {
                const order = await Order.findOne({
                    driverId: socket.driverId,
                    "orders.status": { $ne: "delivered" }
                });

                if (!order) {
                    return socket.emit("driver:sync", {
                        hasActiveOrder: false
                    });
                }

                const orderStatus = order.orders[0].status;

                if (orderStatus === "confirmed") {
                    const acceptedPayload = await buildOrderAcceptedPayload(order, socket.driverId);
                    return socket.emit("driver:sync", acceptedPayload);
                }

                const fullResponse = await buildDriverOrderResponse(order);

                socket.emit("driver:sync", {
                    hasActiveOrder: true,
                    ...fullResponse
                });

            } catch (err) {
                console.error(err);
                socket.emit("order:error", {
                    message: "Failed to sync order"
                });
            }
        });


        /* -------- DISCONNECT -------- */
        socket.on("disconnect", async () => {
            console.log("Driver disconnected:", socket.driverId);
            await Driver.findByIdAndUpdate(socket.driverId, {
                isOnline: false,
                socketId: null,
            });
        });
    });
};
