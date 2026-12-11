// const Order = require("../models/Order");
// const Customer = require("../models/Customer");
// const Merchant = require("../models/Merchant");
// const Category = require("../models/Category");
// const { Item } = require("../models/Item");
// const { success, error } = require("../utils/response");
// const { sendOrderEmail } = require("../utils/otpService");
// const paginate = require("../services/paginationService");

// // ---------------- Helper: Fetch item + variant/add-on names ----------------
// const fetchItemNames = async (orderItem) => {
//   const itemDoc = await Item.findById(orderItem.itemId).lean();
//   if (!itemDoc) return { itemName: null, itemPic: null, itemVariantName: null };

//   let itemVariantName = null;

//   if (itemDoc.itemType === "RestaurantItem" && itemDoc.itemVariants) {
//     if (orderItem.itemVariantId) {
//       const variant = itemDoc.itemVariants.find(
//         (v) => v._id.toString() === orderItem.itemVariantId.toString()
//       );
//       itemVariantName = variant?.variantName || null;
//     }
//   }

//   if (
//     itemDoc.itemType === "PharmacyItem" &&
//     itemDoc.addOns &&
//     itemDoc.addOns.length > 0
//   ) {
//     // Always take the first add-on if no addOnId is provided
//     const addOn = orderItem.addOnId
//       ? itemDoc.addOns.find(
//         (a) => a._id.toString() === orderItem.addOnId.toString()
//       )
//       : itemDoc.addOns[0];

//     itemVariantName = addOn?.addOnName || null;
//   }

//   return {
//     itemName: itemDoc.name || null,
//     itemPic: itemDoc.item_img || null,
//     itemVariantName,
//   };
// };

// // ---------------- Helper: Enrich single order ----------------

// // const enrichOrderItem = async (orderItem) => {
// //   const payload = { ...(orderItem || {}) };

// //   const itemDoc = payload.itemId
// //     ? await Item.findById(payload.itemId).lean()
// //     : null;

// //   if (!itemDoc) {
// //     return {
// //       itemId: payload.itemId,
// //       itemVariantId: payload.itemVariantId,
// //       quantity: Number(payload.quantity || 0),
// //       unitPrice: Number(payload.unitPrice || 0),
// //       currency: payload.currency || "USD",
// //     };
// //   }

// //   let variantName = null;

// //   // Get variant name (BUT DO NOT TAKE VARIANT PRICE)
// //   if (itemDoc.itemVariants?.length && payload.itemVariantId) {
// //     const variant = itemDoc.itemVariants.find(
// //       (v) => v._id.toString() === payload.itemVariantId.toString()
// //     );
// //     if (variant) {
// //       variantName = variant.variantName;
// //     }
// //   }
// //   // console.log(payload.unitPrice);
// //   return {
// //     itemId: itemDoc._id,
// //     itemName: itemDoc.name,
// //     itemVariantId: payload.itemVariantId,
// //     itemVariantName: variantName,
// //     itemPic: itemDoc.item_img,
// //     quantity: Number(payload.quantity),
// //     unitPrice: Number(payload.unitPrice), // <<<<<< FIXED HERE
// //     currency: payload.currency || "USD",
// //   };
// // };

// const enrichOrderItem = async (orderItem) => {
//   const payload = { ...(orderItem || {}) };

//   if (!payload.itemId) {
//     throw new Error("itemId is required");
//   }

//   const itemDoc = await Item.findById(payload.itemId).lean();

//   if (!itemDoc || itemDoc.isDeleted || !itemDoc.availability) {
//     throw new Error("Item not available");
//   }

//   let variantPrice = 0;

//   if (payload.selectedVariant?.variantId) {
//     if (!itemDoc.itemVariants?.length) {
//       throw new Error("Variants not supported for this item");
//     }

//     const variant = itemDoc.itemVariants.find(
//       (v) => v._id.toString() === payload.selectedVariant.variantId.toString()
//     );

//     if (!variant) {
//       throw new Error("Invalid variant selected");
//     }

//     variantPrice = Number(variant.price || 0);
//   }

//   let addOnsTotal = 0;
//   const enrichedAddOns = [];

//   if (Array.isArray(payload.selectedAddOns)) {
//     for (const addOn of payload.selectedAddOns) {
//       const validAddOn = itemDoc.addOns?.find(
//         (a) => a._id.toString() === addOn.addOnId.toString()
//       );

//       if (!validAddOn) {
//         throw new Error("Invalid add-on selected");
//       }

//       const qty = Number(addOn.quantity || 1);
//       const price = Number(validAddOn.addOnPrice || 0);

//       addOnsTotal += price * qty;

//       enrichedAddOns.push({
//         addOnId: validAddOn._id,
//         addOnPrice: price,
//         quantity: qty,
//       });
//     }
//   }

//   const basePrice = Number(itemDoc.basePrice || 0);

//   const unitPrice = basePrice + variantPrice + addOnsTotal;
//   const quantity = Number(payload.quantity || 1);
//   const totalPrice = unitPrice * quantity;

//   return {
//     itemId: itemDoc._id,
//     itemType: itemDoc.itemType,
//     selectedVariant: payload.selectedVariant?.variantId
//       ? {
//         variantId: payload.selectedVariant.variantId,
//         variantPrice,
//       }
//       : undefined,
//     selectedAddOns: enrichedAddOns,
//     quantity,
//     unitPrice,
//     totalPrice,
//     currency: payload.currency || "USD",
//   };
// };

// // ---------------- Helper: Enrich full order ----------------
// const enrichOrder = async (order) => {
//   if (!order) return null;

//   const [customer, merchant, category] = await Promise.all([
//     Customer.findById(order.customerId).select("firstName lastName"),
//     Merchant.findById(order.merchantId).select("ownerName"),
//     Category.findById(order.categoryId).select("name"),
//   ]);

//   const customerName = customer
//     ? `${customer.firstName || ""} ${customer.lastName || ""}`.trim()
//     : null;
//   const merchantName = merchant?.ownerName || null;
//   const categoryName = category?.name;
//   const enrichedItems = await Promise.all(
//     (order.items || []).map(async (it) => await enrichOrderItem(it))
//   );
//   return {
//     ...order,
//     customerName,
//     merchantName,
//     categoryName,
//     items: enrichedItems,
//   };
// };

// // ---------------- Add Orders ----------------
// // const addOrder = async (req, res) => {
// //   try {
// //     const { categoryId, customerId, orders } = req.body;

// //     if (!customerId || !Array.isArray(orders) || orders.length === 0) {
// //       return error(res, "customerId and at least one order are required", 400);
// //     }

// //     const customer = await Customer.findById(customerId).select(
// //       "firstName lastName email"
// //     );
// //     const customerName = customer
// //       ? `${customer.firstName || ""} ${customer.lastName || ""}`.trim()
// //       : null;
// //     const customerEmail = customer?.email || null;

// //     const savedOrders = [];

// //     for (const order of orders) {
// //       const {
// //         merchantId,
// //         status = "pending",
// //         currency = "USD",
// //         items,
// //         fees = [],
// //         tip = 0,
// //         tax = 0,
// //         totals,
// //         timeline = [],
// //         deliveryAddressId,
// //         instructions,
// //       } = order;

// //       if (
// //         !merchantId ||
// //         !items ||
// //         !Array.isArray(items) ||
// //         items.length === 0
// //       ) {
// //         return error(res, "Each order must have merchantId and items", 400);
// //       }

// //       const merchant = await Merchant.findById(merchantId).select(
// //         "ownerName email"
// //       );
// //       const merchantName = merchant?.ownerName || null;
// //       const merchantEmail = merchant?.email || null;

// //       // ================================
// //       // ENRICH ITEMS (IMPORTANT)
// //       // ================================
// //       const enrichedItems = await Promise.all(
// //         items.map(async (it) => await enrichOrderItem(it))
// //       );

// //       // ================================
// //       // CALCULATE TOTALS BASED ON NEW SCHEMA
// //       // ================================
// //       let computedTotals = totals;

// //       // If totals NOT provided → compute automatically
// //       if (!totals) {
// //         const subTotal = enrichedItems.reduce(
// //           (sum, it) =>
// //             sum + Number(it.quantity || 0) * Number(it.unitPrice || 0),
// //           0
// //         );

// //         const grandTotal =
// //           Number(subTotal) + Number(tip || 0) + Number(tax || 0);

// //         computedTotals = {
// //           subTotal,
// //           tax,
// //           tip,
// //           grandTotal,
// //         };
// //       }

// //       // Create order document
// //       const orderDoc = new Order({
// //         categoryId,
// //         customerId,
// //         merchantId,
// //         status,
// //         currency,
// //         items: enrichedItems,
// //         fees,
// //         tip,
// //         tax,
// //         totals: computedTotals,
// //         timeline,
// //         deliveryAddressId,
// //         instructions,
// //       });

// //       const saved = await orderDoc.save();

// //       // Send email
// //       await sendOrderEmail(
// //         customerEmail,
// //         customerName,
// //         merchantEmail,
// //         merchantName,
// //         enrichedItems,
// //         "CREATED"
// //       );

// //       savedOrders.push({
// //         ...saved.toObject(),
// //         customerName,
// //         merchantName,
// //       });
// //     }

// //     return success(res, "Orders created successfully", savedOrders, 201);
// //   } catch (err) {
// //     console.error(err);
// //     return error(res, err.message, 500);
// //   }
// // };

// const addOrder = async (req, res) => {
//   try {
//     const { categoryId, customerId, orders } = req.body;

//     if (!categoryId || !customerId || !Array.isArray(orders) || orders.length === 0) {
//       return error(res, "categoryId, customerId and at least one order are required", 400);
//     }

//     const customer = await Customer.findById(customerId).select(
//       "firstName lastName email"
//     );

//     if (!customer) {
//       return error(res, "Customer not found", 404);
//     }

//     const customerName = `${customer.firstName || ""} ${customer.lastName || ""}`.trim();
//     const customerEmail = customer.email;

//     const merchantOrders = [];

//     for (const order of orders) {
//       const {
//         merchantId,
//         status = "pending",
//         currency = "USD",
//         items,
//         fees = [],
//         tip = 0,
//         tax = 0,
//         deliveryAddressId,
//         instructions,
//       } = order;

//       if (!merchantId || !deliveryAddressId || !Array.isArray(items) || items.length === 0) {
//         return error(
//           res,
//           "Each merchant order must have merchantId, deliveryAddressId and items",
//           400
//         );
//       }

//       const merchant = await Merchant.findById(merchantId).select(
//         "ownerName email"
//       );

//       if (!merchant) {
//         return error(res, "Merchant not found", 404);
//       }

//       const enrichedItems = await Promise.all(
//         items.map((item) => enrichOrderItem(item))
//       );

//       const subtotal = enrichedItems.reduce(
//         (sum, item) => sum + Number(item.totalPrice || 0),
//         0
//       );

//       const totalFees = fees.reduce(
//         (sum, fee) => sum + Number(fee.amount || 0),
//         0
//       );

//       const totalAmount =
//         subtotal +
//         Number(tax || 0) +
//         Number(tip || 0) +
//         Number(totalFees || 0);

//       merchantOrders.push({
//         merchantId,
//         status,
//         currency,
//         items: enrichedItems,
//         fees,
//         tip,
//         tax,
//         subtotal,
//         totalAmount,
//         timeline: [
//           {
//             status,
//             timestamp: new Date(),
//           },
//         ],
//         deliveryAddressId,
//         instructions,
//       });

//       await sendOrderEmail(
//         customerEmail,
//         customerName,
//         merchant.email,
//         merchant.ownerName,
//         enrichedItems,
//         "CREATED"
//       );
//     }

//     const orderDoc = new Order({
//       categoryId,
//       customerId,
//       orders: merchantOrders,
//       paymentStatus: "pending",
//     });

//     const savedOrder = await orderDoc.save();

//     return success(res, "Order created successfully", savedOrder, 201);
//   } catch (err) {
//     console.error(err);
//     return error(res, err.message, 500);
//   }
// };

// // ---------------- Get All Orders ----------------
// // const getAllOrders = async (req, res) => {
// //   try {
// //     const { page, limit } = req.query;
// //     const filter = { isDeleted: false };

// //     if (req.query.customerId) filter.customerId = req.query.customerId;
// //     if (req.query.categoryId) filter.categoryId = req.query.categoryId;
// //     if (req.query.merchantId) filter.merchantId = req.query.merchantId;
// //     if (req.query.status) filter.status = req.query.status;

// //     const { pagination, list } = await paginate(Order, filter, {
// //       page,
// //       limit,
// //       sort: { createdAt: -1 },
// //     });

// //     const enrichedOrders = await Promise.all(
// //       list.map(async (order) => {
// //         const enriched = await enrichOrder(order);
// //         return {
// //           _id: enriched._id,
// //           customerId: enriched.customerId,
// //           customerName: enriched.customerName,
// //           merchantId: enriched.merchantId,
// //           merchantName: enriched.merchantName,
// //           categoryName: enriched.categoryName,
// //           status: enriched.status,
// //           currency: enriched.currency,
// //           totals: enriched.totals,
// //           tip: enriched.tip,
// //           tax: enriched.tax,
// //           fees: enriched.fees,
// //           timeline: enriched.timeline,
// //           deliveryAddressId: enriched.deliveryAddressId,
// //           instructions: enriched.instructions,
// //           createdAt: enriched.createdAt,
// //           updatedAt: enriched.updatedAt,
// //           items: enriched.items.map((it) => ({
// //             itemId: it.itemId,
// //             itemName: it.itemName,
// //             itemVariantName: it.itemVariantName,
// //             itemPic: it.itemPic,
// //             quantity: it.quantity,
// //             unitPrice: it.unitPrice,
// //           })),
// //         };
// //       })
// //     );

// //     return success(res, "Orders fetched successfully", {
// //       pagination,
// //       list: enrichedOrders,
// //     });
// //   } catch (err) {
// //     return error(res, err.message, 500);
// //   }
// // };

// const getAllOrders = async (req, res) => {
//   try {
//     const { page, limit, customerId, categoryId, merchantId, status } = req.query;

//     const filter = {};

//     if (customerId) filter.customerId = customerId;
//     if (categoryId) filter.categoryId = categoryId;

//     const { pagination, list } = await paginate(Order, filter, {
//       page,
//       limit,
//       sort: { createdAt: -1 },
//     });

//     const results = [];

//     for (const order of list) {
//       for (const merchantOrder of order.orders) {
//         if (merchantId && merchantOrder.merchantId.toString() !== merchantId) {
//           continue;
//         }

//         if (status && merchantOrder.status !== status) {
//           continue;
//         }

//         const enrichedItems = await Promise.all(
//           merchantOrder.items.map(async (it) => {
//             const item = await Item.findById(it.itemId).select("name item_img");
//             return {
//               itemId: it.itemId,
//               itemName: item?.name || null,
//               itemPic: item?.item_img || null,
//               quantity: it.quantity,
//               unitPrice: it.unitPrice,
//               totalPrice: it.totalPrice,
//               selectedVariant: it.selectedVariant,
//               selectedAddOns: it.selectedAddOns,
//             };
//           })
//         );

//         const customer = await Customer.findById(order.customerId).select(
//           "firstName lastName"
//         );

//         const merchant = await Merchant.findById(merchantOrder.merchantId).select(
//           "ownerName"
//         );

//         results.push({
//           orderId: order._id,
//           categoryId: order.categoryId,
//           customerId: order.customerId,
//           customerName: customer
//             ? `${customer.firstName} ${customer.lastName}`
//             : null,

//           merchantId: merchantOrder.merchantId,
//           merchantName: merchant?.ownerName || null,

//           status: merchantOrder.status,
//           currency: merchantOrder.currency,

//           subtotal: merchantOrder.subtotal,
//           tax: merchantOrder.tax,
//           tip: merchantOrder.tip,
//           fees: merchantOrder.fees,
//           totalAmount: merchantOrder.totalAmount,

//           deliveryAddressId: merchantOrder.deliveryAddressId,
//           instructions: merchantOrder.instructions,
//           timeline: merchantOrder.timeline,

//           items: enrichedItems,

//           createdAt: order.createdAt,
//           updatedAt: order.updatedAt,
//         });
//       }
//     }

//     return success(res, "Orders fetched successfully", {
//       pagination,
//       list: results,
//     });
//   } catch (err) {
//     console.error(err);
//     return error(res, err.message, 500);
//   }
// };

// // ---------------- Get Order by ID ----------------

// // const getOrderById = async (req, res) => {
// //   try {
// //     const order = await Order.findById(req.params.id);

// //     if (!order) return error(res, "Order not found", 404);

// //     const enriched = await enrichOrder(order);
// //     const doc = enriched._doc;

// //     const itemDetails = await Promise.all(
// //       order.items.map(async (it) => {
// //         const itemData = await Item.findById(it.itemId);

// //         if (!itemData) return null;
// //         const selectedVariant = itemData.itemVariants?.find(
// //           (v) => v._id.toString() === it.itemVariantId.toString()
// //         );

// //         return {
// //           itemId: itemData._id,
// //           itemName: itemData.name,
// //           itemDescription: itemData.description,
// //           itemPic: itemData.item_img,
// //           availability: itemData.availability,
// //           foodType: itemData.foodType,
// //           preparationTime: itemData.preparationTime,
// //           itemType: itemData.itemType,
// //           catalogId: itemData.catalogId,
// //           merchantId: itemData.merchantId,
// //           categoryId: itemData.categoryId,
// //           itemVariants: itemData.itemVariants,
// //           selectedVariant: {
// //             variantId: selectedVariant?._id,
// //             variantName: selectedVariant?.variantName,
// //             variantPrice: selectedVariant?.price,
// //           },
// //           quantity: it.quantity,
// //           unitPrice: it.unitPrice,
// //         };
// //       })
// //     );

// //     const formattedOrder = {
// //       _id: doc._id,
// //       customerId: doc.customerId,
// //       customerName: enriched.customerName,
// //       merchantId: doc.merchantId,
// //       merchantName: enriched.merchantName,
// //       status: doc.status,
// //       currency: doc.currency,

// //       totals: doc.totals?.grandTotal ?? 0,
// //       tip: doc.totals?.tip ?? 0,
// //       tax: doc.totals?.tax ?? 0,
// //       fees: doc.totals?.fees ?? 0,

// //       timeline: doc.timeline,
// //       deliveryAddressId: doc.deliveryAddressId,
// //       instructions: doc.instructions,
// //       createdAt: doc.createdAt,
// //       updatedAt: doc.updatedAt,

// //       items: itemDetails.filter(Boolean),
// //     };

// //     return success(res, "Order fetched successfully", formattedOrder);
// //   } catch (err) {
// //     return error(res, err.message, 500);
// //   }
// // };

// const getOrderById = async (req, res) => {
//   try {
//     const order = await Order.findById(req.params.id);

//     if (!order) {
//       return error(res, "Order not found", 404);
//     }

//     const customer = await Customer.findById(order.customerId).select(
//       "firstName lastName email"
//     );

//     const customerName = customer
//       ? `${customer.firstName || ""} ${customer.lastName || ""}`.trim()
//       : null;

//     const merchantOrders = [];

//     for (const mo of order.orders) {
//       const merchant = await Merchant.findById(mo.merchantId).select(
//         "ownerName email"
//       );

//       const enrichedItems = await Promise.all(
//         mo.items.map(async (it) => {
//           const itemDoc = await Item.findById(it.itemId).lean();

//           if (!itemDoc) return null;

//           return {
//             itemId: itemDoc._id,
//             itemName: itemDoc.name,
//             itemDescription: itemDoc.description,
//             itemPic: itemDoc.item_img,
//             itemType: itemDoc.itemType,
//             catalogId: itemDoc.catalogId,
//             categoryId: itemDoc.categoryId,
//             merchantId: itemDoc.merchantId,

//             selectedVariant: it.selectedVariant || null,
//             selectedAddOns: it.selectedAddOns || [],

//             quantity: it.quantity,
//             unitPrice: it.unitPrice,
//             totalPrice: it.totalPrice,
//           };
//         })
//       );

//       merchantOrders.push({
//         merchantId: mo.merchantId,
//         merchantName: merchant?.ownerName || null,
//         merchantEmail: merchant?.email || null,

//         status: mo.status,
//         currency: mo.currency,

//         subtotal: mo.subtotal,
//         tax: mo.tax,
//         tip: mo.tip,
//         fees: mo.fees,
//         totalAmount: mo.totalAmount,

//         deliveryAddressId: mo.deliveryAddressId,
//         instructions: mo.instructions,
//         timeline: mo.timeline,

//         items: enrichedItems.filter(Boolean),
//       });
//     }

//     const response = {
//       _id: order._id,
//       categoryId: order.categoryId,
//       customerId: order.customerId,
//       customerName,
//       paymentIntentId: order.paymentIntentId,
//       paymentStatus: order.paymentStatus,
//       createdAt: order.createdAt,
//       updatedAt: order.updatedAt,
//       orders: merchantOrders,
//     };

//     return success(res, "Order fetched successfully", response);
//   } catch (err) {
//     console.error(err);
//     return error(res, err.message, 500);
//   }
// };

// // ---------------- Update Order ----------------
// // const updateOrderById = async (req, res) => {
// //   try {
// //     const { orderId } = req.params;
// //     const payload = req.body;

// //     if (!orderId) return error(res, "orderId required", 400);

// //     const order = await Order.findById(orderId);
// //     if (!order) return error(res, "Order not found", 404);

// //     // ==========================
// //     // DIRECT FIELD UPDATES (TOP-LEVEL + orders[0])
// //     // ==========================
// //     const directFields = [
// //       "merchantId",
// //       "status",
// //       "currency",
// //       "deliveryAddressId",
// //       "instructions",
// //       "categoryId",
// //     ];

// //     directFields.forEach((field) => {
// //       const incomingValue =
// //         payload[field] !== undefined
// //           ? payload[field]
// //           : payload.orders?.[0]?.[field] !== undefined
// //             ? payload.orders[0][field]
// //             : undefined;

// //       if (incomingValue !== undefined) {
// //         order[field] = incomingValue;
// //       }
// //     });

// //     // ==========================
// //     // TIMELINE UPDATE
// //     // ==========================
// //     if (payload.timeline !== undefined) {
// //       order.timeline = payload.timeline;
// //     }

// //     // ==========================
// //     // FEES UPDATE
// //     // ==========================
// //     if (payload.fees !== undefined) {
// //       order.fees = payload.fees;
// //     }

// //     // ==========================
// //     // TAX / TIP (supports both payload.* and payload.orders[0].*)
// //     // ==========================
// //     const incomingTip =
// //       payload.tip !== undefined
// //         ? payload.tip
// //         : payload.orders?.[0]?.tip !== undefined
// //           ? payload.orders[0].tip
// //           : undefined;

// //     const incomingTax =
// //       payload.tax !== undefined
// //         ? payload.tax
// //         : payload.orders?.[0]?.tax !== undefined
// //           ? payload.orders[0].tax
// //           : undefined;

// //     if (incomingTip !== undefined) {
// //       order.tip = Number(incomingTip);
// //     }

// //     if (incomingTax !== undefined) {
// //       order.tax = Number(incomingTax);
// //     }

// //     // ==========================
// //     // ITEMS UPDATE
// //     // Supports: payload.orders[0].items
// //     // ==========================
// //     const incomingItems =
// //       payload?.orders?.[0]?.items !== undefined
// //         ? payload.orders[0].items
// //         : undefined;

// //     if (incomingItems !== undefined) {
// //       if (!Array.isArray(incomingItems)) {
// //         return error(res, "items must be an array", 400);
// //       }

// //       const enrichedItems = await Promise.all(
// //         incomingItems.map((item) => enrichOrderItem(item))
// //       );

// //       order.items = enrichedItems;
// //     }

// //     // ==========================
// //     // ALWAYS RECALCULATE TOTALS
// //     // ==========================
// //     const items = order.items || [];

// //     const subTotal = items.reduce(
// //       (sum, item) =>
// //         sum + Number(item.quantity || 0) * Number(item.unitPrice || 0),
// //       0
// //     );

// //     const feesTotal = (order.fees || []).reduce(
// //       (sum, f) => sum + Number(f.amount || 0),
// //       0
// //     );

// //     const taxNum = Number(order.tax || 0);
// //     const tipNum = Number(order.tip || 0);

// //     const grandTotal = subTotal + feesTotal + taxNum + tipNum;

// //     order.totals = {
// //       subTotal,
// //       tax: taxNum,
// //       tip: tipNum,
// //       fees: feesTotal,
// //       grandTotal,
// //     };

// //     order.updatedAt = new Date();

// //     // ==========================
// //     // SAVE ORDER
// //     // ==========================
// //     const saved = await order.save();

// //     // Enrich response (optional)
// //     const enrichedResponse = await enrichOrder(saved.toObject());

// //     return success(res, "Order updated", enrichedResponse, 200);
// //   } catch (err) {
// //     console.error(err);
// //     return error(res, err.message, 500);
// //   }
// // };

// const updateOrderById = async (req, res) => {
//   try {
//     const { orderId } = req.params;
//     const {
//       merchantOrderId,
//       status,
//       items,
//       fees,
//       tip,
//       tax,
//       deliveryAddressId,
//       instructions,
//     } = req.body;

//     if (!orderId || !merchantOrderId) {
//       return error(res, "orderId and merchantOrderId are required", 400);
//     }

//     const order = await Order.findById(orderId);
//     if (!order) {
//       return error(res, "Order not found", 404);
//     }

//     const merchantOrder = order.orders.id(merchantOrderId);
//     if (!merchantOrder) {
//       return error(res, "Merchant order not found", 404);
//     }

//     if (status) merchantOrder.status = status;
//     if (deliveryAddressId) merchantOrder.deliveryAddressId = deliveryAddressId;
//     if (instructions !== undefined) merchantOrder.instructions = instructions;
//     if (Array.isArray(fees)) merchantOrder.fees = fees;
//     if (tip !== undefined) merchantOrder.tip = Number(tip);
//     if (tax !== undefined) merchantOrder.tax = Number(tax);

//     if (Array.isArray(items)) {
//       const enrichedItems = await Promise.all(
//         items.map((item) => enrichOrderItem(item))
//       );
//       merchantOrder.items = enrichedItems;
//     }

//     const subtotal = merchantOrder.items.reduce(
//       (sum, it) => sum + Number(it.totalPrice || 0),
//       0
//     );

//     const feesTotal = (merchantOrder.fees || []).reduce(
//       (sum, f) => sum + Number(f.amount || 0),
//       0
//     );

//     merchantOrder.subtotal = subtotal;
//     merchantOrder.totalAmount =
//       subtotal +
//       Number(merchantOrder.tax || 0) +
//       Number(merchantOrder.tip || 0) +
//       feesTotal;

//     if (status) {
//       merchantOrder.timeline.push({
//         status,
//         timestamp: new Date(),
//       });
//     }

//     await order.save();

//     return success(res, "Order updated successfully", order, 200);
//   } catch (err) {
//     console.error(err);
//     return error(res, err.message, 500);
//   }
// };

// // ---------------- Delete Order ----------------
// // const deleteOrderById = async (req, res) => {
// //   try {
// //     let { ids } = req.body;
// //     if (!ids || (Array.isArray(ids) && ids.length === 0))
// //       return error(res, "No order IDs provided", 400);
// //     if (!Array.isArray(ids)) ids = [ids];
// //     const orders = await Order.find({
// //       _id: { $in: ids },
// //       isDeleted: { $ne: true },
// //     });
// //     if (orders.length === 0)
// //       return error(res, "No orders found for given IDs", 404);

// //     await Order.updateMany(
// //       { _id: { $in: ids } },
// //       { $set: { isDeleted: true } }
// //     );

// //     return success(res, `${orders.length} customer(s) marked as deleted`);
// //   } catch (err) {
// //     return error(res, err.message);
// //   }
// // };

// const deleteOrderById = async (req, res) => {
//   try {
//     let { ids } = req.body;

//     if (!ids) {
//       return error(res, "No order IDs provided", 400);
//     }

//     if (!Array.isArray(ids)) {
//       ids = [ids];
//     }

//     const orders = await Order.find({
//       _id: { $in: ids },
//       isDeleted: false,
//     });

//     if (orders.length === 0) {
//       return error(res, "No orders found for given IDs", 404);
//     }

//     await Order.updateMany(
//       { _id: { $in: ids } },
//       {
//         $set: {
//           isDeleted: true,
//           updatedAt: new Date(),
//         },
//       }
//     );

//     return success(
//       res,
//       `${orders.length} order(s) marked as deleted`,
//       null,
//       200
//     );
//   } catch (err) {
//     console.error(err);
//     return error(res, err.message, 500);
//   }
// };

// module.exports = {
//   enrichOrderItem,
//   enrichOrder,
//   addOrder,
//   getAllOrders,
//   getOrderById,
//   updateOrderById,
//   deleteOrderById,
// };
