const Order = require("../models/Order");
const Customer = require("../models/Customer");
const Merchant = require("../models/Merchant");
const { RestaurantItem, GroceryItem, PharmacyItem } = require("../models/Item");
const { success, error } = require("../utils/response");
const { sendOrderEmail } = require("../utils/otpService");
const mongoose = require("mongoose");
const paginate = require("../services/paginationService");
const calcPercent = require("../utils/calcPercent");
const Address = require("../models/Address");
const Driver = require("../models/Driver");
const Owner = require("../models/businessOwner");
const { getIO } = require("../sockets/socket");
const { getDistanceInKm, getEtaMinutes } = require("../utils/getDistanceInKm");

/* ======================================================
   ITEM MODEL RESOLVER
====================================================== */
const getItemModelByType = (itemType) => {
  switch (itemType) {
    case "restaurant":
      return RestaurantItem;
    case "grocery":
      return GroceryItem;
    case "pharmacy":
      return PharmacyItem;
    default:
      throw new Error("Invalid itemType");
  }
};

/* ======================================================
   BUILD ORDER ITEM (ADD-ONS INCLUDED CORRECTLY)
====================================================== */

const normalizeId = (id) => id?.toString();
const buildOrderItem = async (item) => {
  const {
    RestaurantItem,
    GroceryItem,
    PharmacyItem,
  } = require("../models/Item");

  const getItemModelByType = (itemType) => {
    switch (itemType) {
      case "restaurant":
        return RestaurantItem;
      case "grocery":
        return GroceryItem;
      case "pharmacy":
        return PharmacyItem;
      default:
        throw new Error("Invalid itemType");
    }
  };

  const ItemModel = getItemModelByType(item.itemType);
  const itemDoc = await ItemModel.findById(item.itemId).lean();

  if (!itemDoc || itemDoc.isDeleted || !itemDoc.availability) {
    throw new Error("Item not available");
  }

  const quantity = Number(item.quantity || 1);

  let unitPrice = 0;
  let selectedVariant = null;
  let itemVariantName = null;

  /* ================= VARIANT / BASE PRICE ================= */
  if (item.itemType === "restaurant" && item.selectedVariant?.variantId) {
    const variant = itemDoc.itemVariants?.find(
      (v) => v._id.toString() === item.selectedVariant.variantId.toString()
    );

    if (!variant) throw new Error("Invalid variant selected");

    unitPrice = Number(variant.price || 0);
    itemVariantName = variant.variantName || null;

    selectedVariant = {
      variantId: variant._id,
      variantPrice: unitPrice,
    };
  } else {
    unitPrice = Number(itemDoc.basePrice || 0);
  }

  /* ================= ADD-ONS ================= */
  const selectedAddOns = [];
  let addOnsTotal = 0;

  if (Array.isArray(item.selectedAddOns)) {
    for (const addOn of item.selectedAddOns) {
      const addOnDoc = itemDoc.addOns?.find(
        (a) => a._id.toString() === addOn.addOnId.toString()
      );

      if (!addOnDoc) continue;

      const addOnQty = Number(addOn.quantity || 1);
      const addOnPrice = Number(addOnDoc.addOnPrice || 0);

      addOnsTotal += addOnPrice * addOnQty;

      selectedAddOns.push({
        addOnId: addOnDoc._id,
        addOnName: addOnDoc.addOnName || "Add-on",
        addOnPrice,
        quantity: addOnQty,
      });
    }
  }

  /* ================= TOTAL ================= */
  const totalPrice = unitPrice * quantity + addOnsTotal;

  return {
    /* IDs */
    itemId: itemDoc._id,
    itemType: item.itemType,

    /* EMAIL SAFE FIELDS ✅ */
    itemName: itemDoc.name || "Item",
    itemPic: itemDoc.item_img || "",
    itemVariantName,

    /* PRICES (ALWAYS NUMBERS) ✅ */
    unitBasePrice: unitPrice,
    unitPrice,
    totalPrice,

    /* ORDER DATA */
    quantity,
    selectedVariant,
    selectedAddOns,

    currency: item.currency || "USD",
  };
};

const enrichOrderItems = async (merchantOrders) => {
  for (const order of merchantOrders) {
    for (const item of order.items) {
      const ItemModel = getItemModelByType(item.itemType);
      const itemDoc = await ItemModel.findById(item.itemId).lean();

      if (!itemDoc) continue;

      // Item info
      item.itemName = itemDoc.name;
      item.itemPic = itemDoc.item_img || "";

      // Variant name (restaurant)
      if (item.itemType === "restaurant" && item.selectedVariant?.variantId) {
        const variant = itemDoc.itemVariants?.find(
          (v) => v._id.toString() === item.selectedVariant.variantId.toString()
        );
        item.variantName = variant?.variantName || null;
      }

      //  Add-on names
      if (Array.isArray(item.selectedAddOns)) {
        item.addOns = item.selectedAddOns.map((a) => {
          const addOnDoc = itemDoc.addOns?.find(
            (ad) => ad._id.toString() === a.addOnId.toString()
          );

          return {
            addOnId: a.addOnId,
            addOnName: addOnDoc?.addOnName || null,
            addOnPrice: a.addOnPrice,
            quantity: a.quantity,
          };
        });
      }
    }
  }

  return merchantOrders;
};

exports.addOrder = async (req, res) => {
  try {
    const { categoryId, customerId, orders, orderType } = req.body;

    // Validate required fields
    if (!categoryId || !customerId || !Array.isArray(orders) || !orderType)
      return error(
        res,
        "Invalid payload: categoryId, customerId, orders, and orderType are required",
        400
      );

    // Validate orderType
    if (!["pickup", "delivery"].includes(orderType))
      return error(
        res,
        "Invalid orderType. Must be 'pickup' or 'delivery'",
        400
      );

    // Fetch customer
    const customer = await Customer.findById(customerId).select(
      "firstName lastName email"
    );
    if (!customer) return error(res, "Customer not found", 404);

    const customerName = `${customer.firstName} ${customer.lastName}`.trim();

    const merchantOrders = [];

    for (const order of orders) {
      const {
        merchantId,
        items,
        fees = [],
        tip = 0,
        tax = 0,
        currency = "USD",
        deliveryAddressId,
        instructions,
      } = order;

      const merchant = await Merchant.findById(merchantId)
      if (!merchant) return error(res, "Merchant not found", 404);

      let subtotal = 0;
      const validatedItems = [];

      for (const item of items) {
        const builtItem = await buildOrderItem(item, currency);
        subtotal += builtItem.totalPrice;
        validatedItems.push(builtItem);
      }

      const feeTotal = fees.reduce((s, f) => s + Number(f.amount || 0), 0);

      // Add merchant order
      merchantOrders.push({
        merchantId,
        items: validatedItems,
        fees,
        tip,
        tax,
        currency,
        subtotal,
        totalAmount: subtotal + tax + tip + feeTotal,
        deliveryAddressId: orderType === "delivery" ? deliveryAddressId : null, // only for delivery
        instructions,
        timeline: [{ status: "pending", timestamp: new Date() }],
      });

      let ownerEmail = null;

      if (merchant.OwnerId) {
        const owner = await Owner.findOne({
          _id: merchant.OwnerId,
        })
          .select("email")
          .lean();

        ownerEmail = owner?.email || null;
      }

      // Send order email
      await sendOrderEmail(
        customer.email,
        customerName,
        ownerEmail,
        merchant.business?.businessName || null,
        validatedItems,
        "CREATED",
        {
          subtotal,
          tip,
          tax,
          fees,
          totalAmount: subtotal + tip + tax + feeTotal,
        }
      );
    }

    // Create root order with orderType
    const orderDoc = await new Order({
      categoryId,
      customerId,
      orderType,
      orders: merchantOrders,
    }).save();

    /* ---------------- SOCKET: NEW ORDER REQUEST ---------------- */
    if (orderType === "delivery") {

      const deliveryAddressId = merchantOrders[0].deliveryAddressId;

      if (deliveryAddressId) {
        const merchant = await Merchant.findById(
          merchantOrders[0].merchantId
        ).select("ownerName business");

        const deliveryAddress = await Address.findById(deliveryAddressId);

        if (deliveryAddress) {
          const drivers = await Driver.find({
            isOnline: true,
            isOnOrder: false,
            // location: {
            //   $near: {
            //     $geometry: {
            //       type: "Point",
            //       coordinates: [
            //         deliveryAddress.coordinates.longitude,
            //         deliveryAddress.coordinates.latitude,
            //       ],
            //     },
            //     $maxDistance: 5000, // 5 km
            //   },
            // },
          });

          const io = getIO();

          drivers.forEach((driver) => {
            if (driver.socketId && driver.location?.coordinates) {
              const driverLat = driver.location.coordinates[1];
              const driverLng = driver.location.coordinates[0];

              const pickupLat = merchant.business.location.coordinates.latitude;
              const pickupLng = merchant.business.location.coordinates.longitude;

              const dropLat = deliveryAddress.coordinates.latitude;
              const dropLng = deliveryAddress.coordinates.longitude;


              const pickupDistance = getDistanceInKm(driverLat, driverLng, pickupLat, pickupLng);
              const dropDistance = getDistanceInKm(pickupLat, pickupLng, dropLat, dropLng);
              const tripDistance = pickupDistance + dropDistance;
              const etaMinutes = getEtaMinutes(pickupDistance);

              const socketPayload = {
                orderId: orderDoc._id,
                amount: {
                  total: merchantOrders[0].totalAmount,
                  currency: merchantOrders[0].currency,
                },
                pickup: {
                  businessName: merchant.business.businessName,
                  address: `${merchant.business.location.complete_address}`,
                  distance: pickupDistance.toFixed(1),
                  eta: `${etaMinutes} mins`,
                },
                drop: {
                  address: deliveryAddress.additionalDetails || "Address not provided",
                  lat: dropLat,
                  lng: dropLng,
                  distance: dropDistance.toFixed(1),
                },
              };

              io.of("/drivers").to(driver.socketId).emit("order:new_request", socketPayload);
            }
          });
        }
      }
    }

    return success(res, "Order created successfully", orderDoc, 201);
  } catch (err) {
    console.error(err);
    return error(res, err.message, 500);
  }
};


// exports.addOrder = async (req, res) => {
//   try {
//     const { categoryId, customerId, orders, orderType } = req.body;

//     // Validate required fields
//     if (!categoryId || !customerId || !Array.isArray(orders) || !orderType)
//       return error(
//         res,
//         "Invalid payload: categoryId, customerId, orders, and orderType are required",
//         400
//       );

//     // Validate orderType
//     if (!["pickup", "delivery"].includes(orderType))
//       return error(
//         res,
//         "Invalid orderType. Must be 'pickup' or 'delivery'",
//         400
//       );

//     // Fetch customer
//     const customer = await Customer.findById(customerId).select(
//       "firstName lastName email"
//     );
//     if (!customer) return error(res, "Customer not found", 404);

//     const customerName = `${customer.firstName} ${customer.lastName}`.trim();

//     const merchantOrders = [];

//     for (const order of orders) {
//       const {
//         merchantId,
//         items,
//         fees = [],
//         tip = 0,
//         tax = 0,
//         currency = "USD",
//         deliveryAddressId,
//         instructions,
//       } = order;

//       const merchant = await Merchant.findById(merchantId).select(
//         "ownerName email"
//       );
//       if (!merchant) return error(res, "Merchant not found", 404);

//       let subtotal = 0;
//       const validatedItems = [];

//       for (const item of items) {
//         const builtItem = await buildOrderItem(item, currency);
//         subtotal += builtItem.totalPrice;
//         validatedItems.push(builtItem);
//       }

//       const feeTotal = fees.reduce((s, f) => s + Number(f.amount || 0), 0);

//       // Add merchant order
//       merchantOrders.push({
//         merchantId,
//         items: validatedItems,
//         fees,
//         tip,
//         tax,
//         currency,
//         subtotal,
//         totalAmount: subtotal + tax + tip + feeTotal,
//         deliveryAddressId: orderType === "delivery" ? deliveryAddressId : null, // only for delivery
//         instructions,
//         timeline: [{ status: "pending", timestamp: new Date() }],
//       });

//       // Send order email
//       await sendOrderEmail(
//         customer.email,
//         customerName,
//         merchant.email,
//         merchant.ownerName,
//         validatedItems,
//         "CREATED",
//         {
//           subtotal,
//           tip,
//           tax,
//           fees,
//           totalAmount: subtotal + tip + tax + feeTotal,
//         }
//       );
//     }

//     // Create root order with orderType
//     const orderDoc = await new Order({
//       categoryId,
//       customerId,
//       orderType,
//       orders: merchantOrders,
//     }).save();

//     /* ---------------- SOCKET: NEW ORDER REQUEST ---------------- */
//     if (orderType === "delivery") {

//       const deliveryAddressId = merchantOrders[0].deliveryAddressId;

//       if (deliveryAddressId) {
//         const merchant = await Merchant.findById(
//           merchantOrders[0].merchantId
//         ).select("ownerName business");

//         const deliveryAddress = await Address.findById(deliveryAddressId);

//         if (deliveryAddress) {
//           const drivers = await Driver.find({
//             isOnline: true,
//             // isOnOrder: false,
//             // location: {
//             //   $near: {
//             //     $geometry: {
//             //       type: "Point",
//             //       coordinates: [
//             //         deliveryAddress.coordinates.longitude,
//             //         deliveryAddress.coordinates.latitude,
//             //       ],
//             //     },
//             //     $maxDistance: 5000, // 5 km
//             //   },
//             // },
//           });

//           const io = getIO();

//           drivers.forEach((driver) => {
//             if (driver.socketId && driver.location?.coordinates) {
//               const driverLat = driver.location.coordinates[1];
//               const driverLng = driver.location.coordinates[0];

//               const pickupLat = merchant.business.location.coordinates.latitude;
//               const pickupLng = merchant.business.location.coordinates.longitude;

//               const dropLat = deliveryAddress.coordinates.latitude;
//               const dropLng = deliveryAddress.coordinates.longitude;


//               const pickupDistance = getDistanceInKm(driverLat, driverLng, pickupLat, pickupLng);
//               const dropDistance = getDistanceInKm(pickupLat, pickupLng, dropLat, dropLng);
//               const tripDistance = pickupDistance + dropDistance;
//               const etaMinutes = getEtaMinutes(pickupDistance);

//               const socketPayload = {
//                 orderId: orderDoc._id,
//                 amount: {
//                   total: merchantOrders[0].totalAmount,
//                   currency: merchantOrders[0].currency,
//                 },
//                 pickup: {
//                   businessName: merchant.business.businessName,
//                   address: `${merchant.business.location.complete_address}`,
//                   distance: pickupDistance.toFixed(1),
//                   eta: `${etaMinutes} mins`,
//                 },
//                 drop: {
//                   address: deliveryAddress.additionalDetails || "Address not provided",
//                   lat: dropLat,
//                   lng: dropLng,
//                   distance: dropDistance.toFixed(1),
//                 },
//               };

//               io.of("/drivers").to(driver.socketId).emit("order:new_request", socketPayload);
//             }
//           });
//         }
//       }
//     }

//     return success(res, "Order created successfully", orderDoc, 201);
//   } catch (err) {
//     console.error(err);
//     return error(res, err.message, 500);
//   }
// };

exports.updateOrderById = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { orders: updates, orderType, driverId } = req.body;

    // Validate orderType if provided
    if (orderType && !["pickup", "delivery"].includes(orderType)) {
      return error(
        res,
        "Invalid orderType. Must be 'pickup' or 'delivery'",
        400
      );
    }

    if (!Array.isArray(updates)) {
      return error(res, "Invalid orders payload", 400);
    }

    const order = await Order.findById(orderId);
    if (!order) return error(res, "Order not found", 404);

    // Update root orderType if provided
    if (orderType) {
      order.orderType = orderType;
    }
    if (driverId) {
      order.driverId = driverId;
    }

    const allowedStatuses = [
      "pending",
      "confirmed",
      "preparing",
      "ready",
      "picked_up",
      "delivered",
      "cancelled",
    ];

    for (const upd of updates) {
      if (!upd.merchantId) continue;

      const merchantOrder = order.orders.find(
        (o) => o.merchantId.toString() === upd.merchantId
      );
      if (!merchantOrder) continue;

      /* ================= STATUS ================= */
      if (upd.status) {
        const newStatus = upd.status.toLowerCase();
        if (!allowedStatuses.includes(newStatus)) {
          return error(res, `Invalid status: ${upd.status}`, 400);
        }

        if (merchantOrder.status !== newStatus) {
          merchantOrder.status = newStatus;
          merchantOrder.timeline.push({
            status: newStatus,
            timestamp: new Date(),
          });
        }
      }

      /* ================= APPLY UPDATES ================= */
      if (Array.isArray(upd.fees)) {
        merchantOrder.fees = upd.fees;
      }

      if (typeof upd.tip === "number") {
        merchantOrder.tip = upd.tip;
      }

      if (typeof upd.tax === "number") {
        merchantOrder.tax = upd.tax;
      }

      if (upd.deliveryAddressId) {
        merchantOrder.deliveryAddressId = upd.deliveryAddressId;
      }

      if (typeof upd.instructions === "string") {
        merchantOrder.instructions = upd.instructions;
      }

      if (upd.currency) {
        merchantOrder.currency = upd.currency;
      }

      /* ================= REBUILD ITEMS ================= */
      const rebuiltItems = [];

      for (const dbItem of merchantOrder.items) {
        const updatedItem = upd.items?.find(
          (i) => i.itemId.toString() === dbItem.itemId.toString()
        );

        const itemToBuild = {
          itemId: dbItem.itemId,
          itemType: dbItem.itemType,
          quantity: updatedItem?.quantity ?? dbItem.quantity,
          selectedVariant:
            updatedItem?.selectedVariant ?? dbItem.selectedVariant,
          selectedAddOns: updatedItem?.selectedAddOns ?? dbItem.selectedAddOns,
        };

        const rebuilt = await buildOrderItem(itemToBuild);
        rebuiltItems.push(rebuilt);
      }

      merchantOrder.items = rebuiltItems;

      /* ================= TOTALS ================= */
      const subtotal = rebuiltItems.reduce(
        (sum, i) => sum + Number(i.totalPrice || 0),
        0
      );

      const feeTotal = merchantOrder.fees.reduce(
        (s, f) => s + Number(f.amount || 0),
        0
      );

      merchantOrder.subtotal = subtotal;
      merchantOrder.totalAmount =
        subtotal + merchantOrder.tip + merchantOrder.tax + feeTotal;
    }

    await order.save();
    return success(res, "Order updated successfully", order);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

/* ======================================================
   DELETE ORDER → STATUS CANCELLED + EMAIL
====================================================== */
exports.deleteOrder = async (req, res) => {
  try {
    let ids = [];

    // Single order
    if (req.body.id) {
      ids = [req.body.id];
    }

    // Multiple orders
    if (Array.isArray(req.body.ids)) {
      ids = req.body.ids;
    }

    if (!ids.length) {
      return error(res, "Invalid order id(s)", 400);
    }

    const result = await Order.updateMany(
      { _id: { $in: ids }, isDeleted: { $ne: true } },
      { $set: { isDeleted: true } }
    );

    if (result.matchedCount === 0) {
      return error(res, "No orders found", 404);
    }

    return success(res, "Orders cancelled successfully");
  } catch (err) {
    return error(res, err.message, 500);
  }
};

/* ======================================================
   GET ORDER BY ID
====================================================== */
exports.getOrderById = async (req, res) => {
  try {
    /* ---------------- FETCH ORDER ---------------- */
    const order = await Order.findById(req.params.id)
      .populate("customerId", "firstName lastName email")
      .lean();

    if (!order) return error(res, "Order not found", 404);

    /* ---------------- ADD CUSTOMER NAME ---------------- */
    order.customerName = order.customerId
      ? `${order.customerId.firstName} ${order.customerId.lastName}`
      : null;
    delete order.customerId;

    /* ---------------- ENRICH ITEMS ---------------- */
    order.orders = await enrichOrderItems(order.orders);

    /* ---------------- COLLECT MERCHANT IDS ---------------- */
    const merchantIds = new Set();
    order.orders.forEach((o) => {
      if (o.merchantId) {
        merchantIds.add(o.merchantId.toString());
      }
    });

    /* ---------------- FETCH MERCHANTS ---------------- */
    const merchants = await Merchant.find(
      { _id: { $in: [...merchantIds] } },
      { OwnerId: 1, business: 1 }
    ).lean();

    /* ---------------- COLLECT OWNER IDS ---------------- */
    const ownerIds = new Set();
    merchants.forEach((m) => {
      if (m.OwnerId) {
        ownerIds.add(m.OwnerId.toString());
      }
    });

    /* ---------------- FETCH OWNERS ---------------- */
    const owners = await Owner.find(
      { _id: { $in: [...ownerIds] } },
      { ownerName: 1 }
    ).lean();

    const ownerMap = {};
    owners.forEach((o) => {
      ownerMap[o._id.toString()] = o.ownerName;
    });

    /* ---------------- BUILD MERCHANT MAP ---------------- */
    const merchantMap = {};
    merchants.forEach((m) => {
      merchantMap[m._id.toString()] = {
        ownerName: ownerMap[m.OwnerId?.toString()] || null,
        businessName: m.business?.businessName || null,
        location: m.business?.location || null,
        branding: m.business?.branding || null,
      };
    });

    /* ---------------- ENRICH MERCHANT DATA ---------------- */
    order.orders = order.orders.map((o) => {
      const merchantInfo =
        merchantMap[o.merchantId?.toString()] || {};

      return {
        ...o,
        ownerName: merchantInfo.ownerName,
        businessName: merchantInfo.businessName,
        location: merchantInfo.location,
        branding: merchantInfo.branding,

      };
    });

    /* ---------------- ADD DRIVER DETAILS ---------------- */
    if (order.driverId) {
      const driver = await Driver.findById(order.driverId)
        .select("firstName lastName phone rating documents")
        .lean();

      if (driver) {
        order.driverDetails = {
          driverId: driver._id,
          driverName: `${driver.firstName ?? ""} ${driver.lastName ?? ""}`.trim(),
          contactNumber: driver.phone || null,
          rating: driver.rating ?? null,
          profilePic: driver.documents?.profilePic || null,
        };
      } else {
        order.driverDetails = null;
      }
    } else {
      order.driverDetails = null;
    }

    delete order.driverId;

    return success(res, "Order fetched successfully", order);
  } catch (err) {
    return error(res, err.message, 500);
  }
};


/* ======================================================
   GET ALL ORDERS
====================================================== */

exports.getAllOrders = async (req, res) => {
  try {
    const {
      page,
      limit,
      customerId,
      categoryId,
      paymentStatus,
      status,
      merchantId,
      itemType,
    } = req.query;

    const filter = { isDeleted: false };

    /* ---------------- ROOT FILTERS ---------------- */
    if (customerId) filter.customerId = customerId;
    if (categoryId) filter.categoryId = categoryId;
    if (paymentStatus) filter.paymentStatus = paymentStatus;

    /* ---------------- MERCHANT FILTERS ---------------- */
    if (status) filter["orders.status"] = status;
    if (merchantId) filter["orders.merchantId"] = merchantId;

    /* ---------------- ITEM TYPE FILTER ---------------- */
    if (itemType) {
      filter.orders = {
        $elemMatch: {
          items: {
            $elemMatch: { itemType },
          },
        },
      };
    }

    /* ---------------- PAGINATION ---------------- */
    const { pagination, list } = await paginate(Order, filter, {
      page,
      limit,
      sort: { createdAt: -1 },
      lean: true,
    });

    /* ---------------- COLLECT IDS ---------------- */
    const customerIds = new Set();
    const merchantIds = new Set();

    for (const order of list) {
      if (order.customerId) {
        customerIds.add(order.customerId.toString());
      }

      for (const o of order.orders || []) {
        if (o.merchantId) {
          merchantIds.add(o.merchantId.toString());
        }
      }
    }

    /* ---------------- FETCH CUSTOMERS ---------------- */
    const customers = await Customer.find(
      { _id: { $in: [...customerIds] } },
      { firstName: 1, lastName: 1 }
    ).lean();

    const customerMap = {};
    customers.forEach((c) => {
      customerMap[c._id.toString()] = `${c.firstName} ${c.lastName}`;
    });

    /* ---------------- FETCH MERCHANTS ---------------- */
    const merchants = await Merchant.find(
      { _id: { $in: [...merchantIds] } },
      {
        OwnerId: 1,
        business: 1,
      }
    ).lean();

    /* ---------------- COLLECT OWNER IDS ---------------- */
    const ownerIds = new Set();
    merchants.forEach((m) => {
      if (m.OwnerId) {
        ownerIds.add(m.OwnerId.toString());
      }
    });

    /* ---------------- FETCH OWNERS ---------------- */
    const owners = await Owner.find(
      { _id: { $in: [...ownerIds] } },
      { ownerName: 1 }
    ).lean();

    const ownerMap = {};
    owners.forEach((o) => {
      ownerMap[o._id.toString()] = o.ownerName;
    });

    /* ---------------- BUILD MERCHANT MAP ---------------- */
    const merchantMap = {};
    merchants.forEach((m) => {
      merchantMap[m._id.toString()] = {
        ownerName: ownerMap[m.OwnerId?.toString()] || null,
        businessName: m.business?.businessName || null,
        location: m.business?.location || null,
        branding: m.business?.branding || null,
      };
    });

    /* ---------------- ENRICH RESPONSE ---------------- */
    for (const order of list) {
      // customer name
      order.customerName =
        customerMap[order.customerId?.toString()] || null;

      // enrich items
      order.orders = await enrichOrderItems(order.orders);

      // attach merchant info
      order.orders = order.orders.map((o) => ({
        ...o,
        owner: merchantMap[o.merchantId?.toString()] || null,
      }));
    }

    return success(res, "Orders fetched successfully", {
      pagination,
      list,
    });
  } catch (err) {
    console.error(err);
    return error(res, err.message, 500);
  }
};


