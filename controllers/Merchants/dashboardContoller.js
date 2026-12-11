
const { success, error } = require('../../utils/response');
const Order = require("../../models/Order");
const paginate = require('../../services/paginationService');
const enrichOrderItems = require('../../utils/enrichOrderItems');
const getItemModelByType = require('../../utils/getItemModelByType');
const Review = require("../../models/merchantReview");
const Customer = require("../../models/Customer");
const Merchant = require("../../models/Merchant");
const mongoose = require("mongoose");
const calcPercent = require("../../utils/calcPercent");




exports.getDashboardOverview = async (req, res) => {
  try {
    const { id } = req.user;

    const { itemType } = req.query;
    const merchantId = id;
    const totalOrders = await Order.countDocuments({
      "orders.merchantId": merchantId
    });

    const revenueResult = await Order.aggregate([
      { $unwind: "$orders" },
      {
        $match: {
          "orders.merchantId": merchantId,
          "orders.status": "delivered"
        }
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$orders.totalAmount" }
        }
      }
    ]);

    const ItemModel = getItemModelByType(itemType);

    const totalRevenue = revenueResult[0]?.totalRevenue || 0;

    const pendingDeliveries = await Order.countDocuments({
      "orders.merchantId": merchantId,
      "orders.status": { $in: ["pending"] },
    });

    let stockAlerts = await ItemModel.countDocuments({
      "orders.merchantId": merchantId,
      $or: [
        { itemType: "GroceryItem", pcs: { $lt: 5 } },
        { itemType: "PharmacyItem", stockQuantity: { $lt: 5 } },
      ],
    });
    return success(res, "Dashboard overview fetched successfully", {
      totalOrders,
      totalRevenue,
      pendingDeliveries,
      stockAlerts,
    });
  } catch (err) {
    console.error(err);
    return error(res, err.message);
  }
};

exports.getDashboardSalesTrends = async (req, res) => {
  try {
    const { id } = req.user;
    const merchantId = id;
    const { type = "weekly" } = req.query;

    let result = [];

    if (type === "weekly") {
      const startOfWeek = new Date();
      startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(endOfWeek.getDate() + 6);

      const weeklyData = await Order.aggregate([
        {
          $match: {
            merchantId,
            status: { $in: ["completed", "delivered"] },
            createdAt: { $gte: startOfWeek, $lte: endOfWeek },
          },
        },
        {
          $group: {
            _id: { $dayOfWeek: "$createdAt" },
            totalRevenue: { $sum: "$totals.grandTotal" },
            totalOrders: { $sum: 1 },
          },
        },
        { $sort: { "_id": 1 } },
      ]);

      const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      result = Array.from({ length: 7 }, (_, i) => {
        const found = weeklyData.find(d => d._id === i + 1);
        return {
          day: dayNames[i],
          totalRevenue: found?.totalRevenue || 0,
          totalOrders: found?.totalOrders || 0,
        };
      });
    }

    else if (type === "monthly") {
      const last30Days = new Date();
      last30Days.setDate(last30Days.getDate() - 29);

      result = await Order.aggregate([
        {
          $match: {
            merchantId,
            status: { $in: ["completed", "delivered"] },
            createdAt: { $gte: last30Days },
          },
        },
        {
          $group: {
            _id: {
              week: { $week: "$createdAt" },
              year: { $year: "$createdAt" },
            },
            totalRevenue: { $sum: "$totals.grandTotal" },
            totalOrders: { $sum: 1 },
          },
        },
        { $sort: { "_id.year": 1, "_id.week": 1 } },
      ]);
    }

    return success(res, "Sales trends fetched successfully", { type, result });
  } catch (err) {
    console.error(err);
    return error(res, err.message);
  }
};

exports.recentOrders = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const filter = { isDeleted: false };

    /* ---------------- ROOT-LEVEL FILTERS ---------------- */
    if (req.query.customerId) {
      filter.customerId = req.query.customerId;
    }

    if (req.query.categoryId) {
      filter.categoryId = req.query.categoryId;
    }

    if (req.query.paymentStatus) {
      filter.paymentStatus = req.query.paymentStatus;
    }

    /* ---------------- MERCHANT ORDER FILTERS ---------------- */
    if (req.query.status) {
      filter["orders.status"] = req.query.status;
    }

    if (req.query.merchantId) {
      filter["orders.merchantId"] = req.query.merchantId;
    }

    /* ---------------- ITEM TYPE FILTER ---------------- */
    if (req.query.itemType) {
      filter.orders = {
        $elemMatch: {
          items: {
            $elemMatch: {
              itemType: req.query.itemType,
            },
          },
        },
      };
    }

    /* ---------------- PAGINATED QUERY ---------------- */
    const { pagination, list } = await paginate(
      Order,
      filter,
      { page, limit }
    );

    /* ---------------- POPULATE & ENRICH ---------------- */
    const enrichedOrders = await Promise.all(
      list.map(async (order) => {
        await Order.populate(order, [
          { path: "customerId", select: "firstName lastName email" },
          { path: "orders.merchantId", select: "ownerName" },
        ]);

        order.orders = await enrichOrderItems(order.orders);
        return order;
      })
    );

    return success(res, "Orders fetched successfully", {
      pagination,
      list: enrichedOrders,
    });

  } catch (err) {
    console.error("Error in recentOrders:", err);
    return error(res, err.message, 500);
  }
};

// order management

exports.orderData = async (req, res) => {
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
      search,
      fromDate,
      toDate,
    } = req.query;

    const filter = { isDeleted: false };

    /* ---------------- ROOT FILTERS ---------------- */
    if (customerId) filter.customerId = customerId;
    if (categoryId) filter.categoryId = categoryId;
    if (paymentStatus) filter.paymentStatus = paymentStatus;

    /* ---------------- DATE RANGE FILTER ---------------- */
    if (fromDate || toDate) {
      filter.createdAt = {};

      if (fromDate) {
        filter.createdAt.$gte = new Date(fromDate);
      }

      if (toDate) {
        const endDate = new Date(toDate);
        endDate.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = endDate;
      }
    }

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

    /* ---------------- SEARCH (ORDER ID / CUSTOMER NAME) ---------------- */
    if (search) {
      const orConditions = [];

      // 1️⃣ Order ID search
      if (mongoose.Types.ObjectId.isValid(search)) {
        orConditions.push({ _id: search });
      }

      // 2️⃣ Customer name search (first / last / full name)
      const searchParts = search.trim().split(/\s+/);

      let customerQuery = [];

      if (searchParts.length === 1) {
        customerQuery = [
          { firstName: { $regex: searchParts[0], $options: "i" } },
          { lastName: { $regex: searchParts[0], $options: "i" } },
        ];
      } else {
        customerQuery = [
          {
            $and: [
              { firstName: { $regex: searchParts[0], $options: "i" } },
              {
                lastName: {
                  $regex: searchParts.slice(1).join(" "),
                  $options: "i",
                },
              },
            ],
          },
        ];
      }

      const customers = await Customer.find(
        { $or: customerQuery },
        { _id: 1 }
      ).lean();

      if (customers.length) {
        orConditions.push({
          customerId: { $in: customers.map(c => c._id) },
        });
      }

      if (orConditions.length) {
        filter.$or = orConditions;
      }
    }

    /* ---------------- PAGINATION ---------------- */
    const { pagination, list } = await paginate(Order, filter, {
      page,
      limit,
      sort: { createdAt: -1 },
      lean: true,
    });

    /* ---------------- COLLECT IDS ---------------- */
    const customerIds = [];
    const merchantIds = new Set();

    for (const order of list) {
      if (order.customerId) customerIds.push(order.customerId.toString());
      for (const o of order.orders || []) {
        if (o.merchantId) merchantIds.add(o.merchantId.toString());
      }
    }

    /* ---------------- FETCH CUSTOMERS ---------------- */
    const customers = await Customer.find(
      { _id: { $in: customerIds } },
      { firstName: 1, lastName: 1 }
    ).lean();

    const customerMap = {};
    customers.forEach(c => {
      customerMap[c._id.toString()] = `${c.firstName} ${c.lastName}`;
    });

    /* ---------------- FETCH MERCHANTS ---------------- */
    const merchants = await Merchant.find(
      { _id: { $in: [...merchantIds] } },
      { ownerName: 1 }
    ).lean();

    const merchantMap = {};
    merchants.forEach(m => {
      merchantMap[m._id.toString()] = m.ownerName;
    });

    /* ---------------- ENRICH RESPONSE ---------------- */
    for (const order of list) {
      order.customerName =
        customerMap[order.customerId?.toString()] || null;
      delete order.customerId;

      order.orders = await enrichOrderItems(order.orders);

      order.orders = order.orders.map(o => ({
        ...o,
        ownerName: merchantMap[o.merchantId?.toString()] || null,
      }));
    }

    /* ================= MERCHANT DASHBOARD STATS ================= */
    let merchantStats = null;

    if (merchantId) {
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);

      const endOfToday = new Date();
      endOfToday.setHours(23, 59, 59, 999);

      const startOfYesterday = new Date(startOfToday);
      startOfYesterday.setDate(startOfYesterday.getDate() - 1);

      const endOfYesterday = new Date(endOfToday);
      endOfYesterday.setDate(endOfYesterday.getDate() - 1);

      const startOfMonth = new Date(
        startOfToday.getFullYear(),
        startOfToday.getMonth(),
        1
      );

      const startOfLastMonth = new Date(
        startOfToday.getFullYear(),
        startOfToday.getMonth() - 1,
        1
      );

      const endOfLastMonth = new Date(
        startOfToday.getFullYear(),
        startOfToday.getMonth(),
        0,
        23,
        59,
        59,
        999
      );

      const stats = await Order.aggregate([
        { $match: { isDeleted: false } },
        { $unwind: "$orders" },
        {
          $match: {
            "orders.merchantId": new mongoose.Types.ObjectId(merchantId),
          },
        },
        {
          $facet: {
            todayOrders: [
              { $match: { createdAt: { $gte: startOfToday, $lte: endOfToday } } },
              { $count: "count" },
            ],
            yesterdayOrders: [
              {
                $match: {
                  createdAt: { $gte: startOfYesterday, $lte: endOfYesterday },
                },
              },
              { $count: "count" },
            ],
            pendingOrders: [
              { $match: { "orders.status": "pending" } },
              { $count: "count" },
            ],
            todayRevenue: [
              { $match: { createdAt: { $gte: startOfToday, $lte: endOfToday } } },
              { $group: { _id: null, total: { $sum: "$orders.totalAmount" } } },
            ],
            yesterdayRevenue: [
              {
                $match: {
                  createdAt: { $gte: startOfYesterday, $lte: endOfYesterday },
                },
              },
              { $group: { _id: null, total: { $sum: "$orders.totalAmount" } } },
            ],
            currentMonthRevenue: [
              { $match: { createdAt: { $gte: startOfMonth } } },
              { $group: { _id: null, total: { $sum: "$orders.totalAmount" } } },
            ],
            lastMonthRevenue: [
              {
                $match: {
                  createdAt: { $gte: startOfLastMonth, $lte: endOfLastMonth },
                },
              },
              { $group: { _id: null, total: { $sum: "$orders.totalAmount" } } },
            ],
          },
        },
      ]);

      const todayOrders = stats[0]?.todayOrders[0]?.count || 0;
      const yesterdayOrders = stats[0]?.yesterdayOrders[0]?.count || 0;

      const todayRevenue = stats[0]?.todayRevenue[0]?.total || 0;
      const yesterdayRevenue = stats[0]?.yesterdayRevenue[0]?.total || 0;

      const currentMonthRevenue =
        stats[0]?.currentMonthRevenue[0]?.total || 0;
      const lastMonthRevenue =
        stats[0]?.lastMonthRevenue[0]?.total || 0;

      merchantStats = {
        totalOrdersToday: {
          value: todayOrders,
          percentChange: calcPercent(todayOrders, yesterdayOrders),
        },
        pendingOrders: {
          value: stats[0]?.pendingOrders[0]?.count || 0,
        },
        revenueToday: {
          value: todayRevenue,
          percentChange: calcPercent(todayRevenue, yesterdayRevenue),
        },
        monthlyRevenue: {
          value: currentMonthRevenue,
          percentChange: calcPercent(
            currentMonthRevenue,
            lastMonthRevenue
          ),
        },
      };
    }

    return success(res, "Orders fetched successfully", {
      pagination,
      list,
      ...(merchantId ? { merchantStats } : {}),
    });
  } catch (err) {
    return error(res, err.message, 500);
  }
};



// REVIEWS

exports.reviewData = async (req, res) => {
  try {
    const {
      merchantId,
      startDate,
      endDate,
      rating,
      search,
      page = 1,
      limit = 10,
    } = req.query;

    if (!merchantId) {
      return error(res, "merchantId is required", 400);
    }

    /* -------------------------------------------------
       BUILD REVIEW FILTER
    ------------------------------------------------- */
    const filter = { merchantId };

    // Date filter (created_at)
    if (startDate || endDate) {
      filter.created_at = {};

      if (startDate) {
        filter.created_at.$gte = new Date(`${startDate}T00:00:00.000Z`);
      }

      if (endDate) {
        filter.created_at.$lte = new Date(`${endDate}T23:59:59.999Z`);
      }
    }

    /* -------------------------------------------------
       SEARCH FILTER (Customer Name)
    ------------------------------------------------- */
    if (search) {
      const nameParts = search.trim().split(/\s+/);

      let customerQuery = {};
      if (nameParts.length === 1) {
        customerQuery = {
          $or: [
            { firstName: { $regex: nameParts[0], $options: "i" } },
            { lastName: { $regex: nameParts[0], $options: "i" } },
          ],
        };
      } else {
        customerQuery = {
          firstName: { $regex: nameParts[0], $options: "i" },
          lastName: {
            $regex: nameParts.slice(1).join(" "),
            $options: "i",
          },
        };
      }

      const customers = await Customer.find(customerQuery).select("_id");
      filter.customerId = customers.length
        ? { $in: customers.map((c) => c._id) }
        : null;
    }

    /* -------------------------------------------------
       FETCH PAGINATED REVIEWS
    ------------------------------------------------- */
    const { pagination, list } = await paginate(Review, filter, {
      page,
      limit,
      sort: { created_at: -1 },
    });

    /* -------------------------------------------------
       ENRICH REVIEWS + CALCULATE ORDER AVG
    ------------------------------------------------- */
    let enrichedReviews = await Promise.all(
      list.map(async (review) => {
        const customer = await Customer.findById(review.customerId)
          .select("firstName lastName");

        const orderAvg =
          review.items.reduce((sum, item) => sum + item.rating, 0) /
          review.items.length;

        return {
          _id: review._id,
          orderId: review.orderId,
          customerId: review.customerId,
          merchantId: review.merchantId,
          itemType: review.itemType,
          orderRating: Number(orderAvg.toFixed(2)),
          review: review.review,
          created_at: review.created_at,
          customerName: customer
            ? `${customer.firstName || ""} ${customer.lastName || ""}`.trim()
            : null,
        };
      })
    );

    /* -------------------------------------------------
       FILTER BY ORDER RATING (POST CALCULATION)
    ------------------------------------------------- */
    if (rating) {
      enrichedReviews = enrichedReviews.filter(
        (r) => Number(r.orderRating.toFixed(1)) === Number(rating)
      );
    }

    /* -------------------------------------------------
       MERCHANT SUMMARY
    ------------------------------------------------- */
    const totalReviews = await Review.countDocuments({ merchantId });

    const merchant = await Merchant.findById(merchantId).select("rating");
    if (!merchant) {
      return error(res, "Merchant not found", 404);
    }

    // Orders that already have reviews
    const reviewedOrderIds = await Review.find({ merchantId }).distinct(
      "orderId"
    );

    // Total orders for this merchant
    const totalOrders = await Order.countDocuments({
      "orders.merchantId": merchantId,
      isDeleted: false,
      // "orders.status": "delivered" // enable if required
    });

    // Pending responses
    const pendingResponses = await Order.countDocuments({
      "orders.merchantId": merchantId,
      _id: { $nin: reviewedOrderIds },
      isDeleted: false,
      // "orders.status": "delivered"
    });

    // ✅ RESPONSE RATE (%)
   const responseRate =
  totalOrders > 0
    ? `${((totalReviews / totalOrders) * 100).toFixed(1)}%`
    : "0%";


    /* -------------------------------------------------
       FINAL RESPONSE
    ------------------------------------------------- */
    return success(
      res,
      "Merchant reviews & summary fetched successfully",
      {
        summary: {
          merchantId,
          totalReviews,
          totalOrders,
          rating: merchant.rating || 0,
          pendingResponses,
          responseRate, // ✅ NEW FIELD
        },
        reviews: {
          pagination,
          list: enrichedReviews,
        },
      }
    );
  } catch (err) {
    console.error("Error in reviewData:", err);
    return error(res, err.message, 500);
  }
};

// exports.reviewData = async (req, res) => {
//   try {
//     const {
//       merchantId,
//       startDate,
//       endDate,
//       rating,  
//       search,
//       page = 1,
//       limit = 10,
//     } = req.query;

//     if (!merchantId) {
//       return error(res, "merchantId is required", 400);
//     }

//     /* -------------------------------------------------
//        BUILD REVIEW FILTER
//     ------------------------------------------------- */
//     const filter = { merchantId };

//     // Date filter (created_at)
//     if (startDate || endDate) {
//       filter.created_at = {};

//       if (startDate) {
//         filter.created_at.$gte = new Date(`${startDate}T00:00:00.000Z`);
//       }

//       if (endDate) {
//         filter.created_at.$lte = new Date(`${endDate}T23:59:59.999Z`);
//       }
//     }

//     /* -------------------------------------------------
//        SEARCH FILTER (Customer Name)
//     ------------------------------------------------- */
//     if (search) {
//       const nameParts = search.trim().split(/\s+/);

//       let customerQuery = {};
//       if (nameParts.length === 1) {
//         customerQuery = {
//           $or: [
//             { firstName: { $regex: nameParts[0], $options: "i" } },
//             { lastName: { $regex: nameParts[0], $options: "i" } },
//           ],
//         };
//       } else {
//         customerQuery = {
//           firstName: { $regex: nameParts[0], $options: "i" },
//           lastName: {
//             $regex: nameParts.slice(1).join(" "),
//             $options: "i",
//           },
//         };
//       }

//       const customers = await Customer.find(customerQuery).select("_id");
//       filter.customerId = customers.length
//         ? { $in: customers.map((c) => c._id) }
//         : null;
//     }

//     /* -------------------------------------------------
//        FETCH PAGINATED REVIEWS
//     ------------------------------------------------- */
//     const { pagination, list } = await paginate(Review, filter, {
//       page,
//       limit,
//       sort: { created_at: -1 },
//     });

//     /* -------------------------------------------------
//        ENRICH REVIEWS + CALCULATE ORDER AVG
//     ------------------------------------------------- */
//     let enrichedReviews = await Promise.all(
//       list.map(async (review) => {
//         const customer = await Customer.findById(review.customerId)
//           .select("firstName lastName");

//         const orderAvg =
//           review.items.reduce((sum, item) => sum + item.rating, 0) /
//           review.items.length;

//         return {
//           _id: review._id,
//           orderId: review.orderId,
//           customerId: review.customerId,
//           merchantId: review.merchantId,
//           itemType: review.itemType,
//           // items: review.items,
//           orderRating: Number(orderAvg.toFixed(2)),
//           review: review.review,
//           created_at: review.created_at,
//           customerName: customer
//             ? `${customer.firstName || ""} ${customer.lastName || ""}`.trim()
//             : null,
//         };
//       })
//     );

//     /* -------------------------------------------------
//        FILTER BY ORDER RATING (POST CALCULATION)
//     ------------------------------------------------- */
//     if (rating) {
//       enrichedReviews = enrichedReviews.filter(
//         (r) => Number(r.orderRating.toFixed(1)) === Number(rating)
//       );
//     }

//     /* -------------------------------------------------
//        MERCHANT SUMMARY
//     ------------------------------------------------- */
//     const totalReviews = await Review.countDocuments({ merchantId });

//     const merchant = await Merchant.findById(merchantId).select("rating");
//     if (!merchant) {
//       return error(res, "Merchant not found", 404);
//     }

//     // ✅ FIXED PENDING RESPONSES LOGIC
//     const reviewedOrderIds = await Review.find({ merchantId }).distinct(
//       "orderId"
//     );

//     const pendingResponses = await Order.countDocuments({
//       "orders.merchantId": merchantId,
//     // "orders.status": "delivered",
//       _id: { $nin: reviewedOrderIds },
//       isDeleted: false,
//     });

//     /* -------------------------------------------------
//        FINAL RESPONSE
//     ------------------------------------------------- */
//     return success(
//       res,
//       "Merchant reviews & summary fetched successfully",
//       {
//         summary: {
//           merchantId,
//           totalReviews,
//           rating: merchant.rating || 0,
//           pendingResponses,
//         },
//         reviews: {
//           pagination,
//           list: enrichedReviews,
//         },
//       }
//     );
//   } catch (err) {
//     console.error("Error in reviewData:", err);
//     return error(res, err.message, 500);
//   }
// };



