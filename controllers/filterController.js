const Merchant = require("../models/Merchant");
const Catalog = require("../models/Catalog");
const { FoodType } = require("../models/foodType");
// const { Item } = require("../models/Item");
const { RestaurantItem, GroceryItem, PharmacyItem } = require("../models/Item");

const paginate = require("../services/paginationService");
const { success, error } = require("../utils/response");
const SearchLog = require("../models/searchLog");
const mongoose = require("mongoose");
const ObjectId = mongoose.Types.ObjectId;

/* =====================================================
   CONSTANTS
===================================================== */
const PROCESSING_TIME_MIN = 30; // minutes
const DELIVERY_SPEED_KMPH = 30; // km/hr
const MAX_DISTANCE_KM = 10;

/* =====================================================
   SHARED HELPERS (SAME FILE)
===================================================== */

// MongoDB distance stage
const getDistanceStage = (lat, lng) => ({
  $addFields: {
    distance: {
      $multiply: [
        6371,
        {
          $acos: {
            $add: [
              {
                $multiply: [
                  { $sin: { $degreesToRadians: lat } },
                  {
                    $sin: {
                      $degreesToRadians:
                        "$business.location.coordinates.latitude",
                    },
                  },
                ],
              },
              {
                $multiply: [
                  { $cos: { $degreesToRadians: lat } },
                  {
                    $cos: {
                      $degreesToRadians:
                        "$business.location.coordinates.latitude",
                    },
                  },
                  {
                    $cos: {
                      $degreesToRadians: {
                        $subtract: [
                          "$business.location.coordinates.longitude",
                          lng,
                        ],
                      },
                    },
                  },
                ],
              },
            ],
          },
        },
      ],
    },
  },
});

// Format distance
const formatDistance = (km) => {
  if (km == null) return null;
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
};

// Delivery time
const calculateDeliveryTime = (km) => {
  if (km == null) return null;

  const travelTime = (km / DELIVERY_SPEED_KMPH) * 60;
  const total = Math.round(PROCESSING_TIME_MIN + travelTime);

  if (total < 60) return `${total} mins`;

  const hrs = Math.floor(total / 60);
  const mins = total % 60;
  return `${hrs} hr${hrs > 1 ? "s" : ""} ${mins} mins`;
};

// Attach distance + deliveryTime
const attachDistanceAndTime = (doc) => {
  doc.deliveryTime = calculateDeliveryTime(doc.distance);
  doc.distance = formatDistance(doc.distance);
};

/* =====================================================
   1. GET ALL MERCHANTS WITH LOCATION
===================================================== */
exports.getAllWithLocation = async (req, res) => {
  try {
    const { page = 1, limit = 10, categoryId, latitude, longitude } = req.query;

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);

    const match = {
      isDeleted: false,
      isDocumentVerified: true,
      "business.location.coordinates.latitude": { $ne: null, $ne: 0 },
      "business.location.coordinates.longitude": { $ne: null, $ne: 0 },
    };

    if (categoryId) match.categoryId = new ObjectId(categoryId);

    const pipeline = [{ $match: match }];

    if (!isNaN(lat) && !isNaN(lng)) {
      pipeline.push(
        getDistanceStage(lat, lng),
        { $match: { distance: { $lte: MAX_DISTANCE_KM } } },
        { $sort: { distance: 1 } }
      );
    }

    pipeline.push(
      {
        $lookup: {
          from: "categories",
          localField: "categoryId",
          foreignField: "_id",
          as: "category",
        },
      },
      { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
      { $addFields: { categoryName: "$category.name" } },
      {
        $project: {
          otp: 0,
          otpExpiry: 0,
          fcmToken: 0,
          socialId: 0,
          category: 0,
        },
      }
    );

    const { pagination, list } = await paginate(
      Merchant,
      {},
      { page, limit, pipeline },
      true
    );

    list.forEach(attachDistanceAndTime);

    return success(res, "Merchants fetched successfully", {
      pagination,
      list,
    });
  } catch (err) {
    return error(res, err.message);
  }
};

/* =====================================================
   2. GET MERCHANTS BY CATALOG + CATEGORY + DISTANCE
===================================================== */
// exports.getAllCatalogs = async (req, res) => {
//   try {
//     const { page = 1, limit = 10 } = req.query;

//     const pipeline = [
//       {
//         $lookup: {
//           from: "merchants",
//           localField: "merchantId",
//           foreignField: "_id",
//           as: "merchantDetails",
//         },
//       },
//       { $unwind: "$merchantDetails" },

//       {
//         $match: {
//           "merchantDetails.isDeleted": false,
//           "merchantDetails.isDocumentVerified": true,
//         },
//       },

//       {
//         $group: {
//           _id: "$catalogName",
//           merchants: {
//             $push: {
//               merchantId: "$merchantDetails._id",
//               merchantName: "$merchantDetails.business.businessName",
//               profilePic: "$merchantDetails.profilePic",
//               categoryId: "$merchantDetails.categoryId",
//               rating: "$merchantDetails.rating",
//             },
//           },
//           totalMerchants: { $sum: 1 },
//         },
//       },

//       {
//         $project: {
//           _id: 0,
//           catalogName: "$_id",
//           totalMerchants: 1,
//           merchants: 1,
//         },
//       },

//       { $sort: { catalogName: 1 } },
//     ];

//     const { pagination, list } = await paginate(
//       Catalog,
//       {},
//       { page, limit, pipeline },
//       true
//     );

//     return success(res, "Catalogs fetched successfully", {
//       pagination,
//       list,
//     });
//   } catch (err) {
//     console.log(err);
//     return error(res, err.message);
//   }
// };
// exports.getMerchantsByCatalogsCategoryDistance = async (req, res) => {
//   try {
//     const {
//       page = 1,
//       limit = 10,
//       catalogNames,
//       categoryId,
//       latitude,
//       longitude,
//     } = req.body;

//     if (!catalogNames?.length)
//       return error(res, "catalogNames array is required");

//     if (!latitude || !longitude)
//       return error(res, "latitude & longitude required");

//     const lat = parseFloat(latitude);
//     const lng = parseFloat(longitude);

//     const merchantIds = await Catalog.find({
//       catalogName: { $in: catalogNames },
//     }).distinct("merchantId");

//     if (!merchantIds.length)
//       return success(res, "No merchants found", {
//         pagination: null,
//         list: [],
//       });

//     const match = {
//       _id: { $in: merchantIds },
//       isDeleted: false,
//       isDocumentVerified: true,
//     };

//     if (categoryId) match.categoryId = new ObjectId(categoryId);

//     const pipeline = [
//       { $match: match },
//       getDistanceStage(lat, lng),
//       { $match: { distance: { $lte: MAX_DISTANCE_KM } } },
//       { $sort: { distance: 1 } },
//     ];

//     const { pagination, list } = await paginate(
//       Merchant,
//       {},
//       { page, limit, pipeline },
//       true
//     );

//     list.forEach(attachDistanceAndTime);

//     return success(res, "Merchants fetched successfully", {
//       pagination,
//       list,
//     });
//   } catch (err) {
//     return error(res, err.message);
//   }
// };

/* =====================================================
   3. FILTER RESTAURANTS
===================================================== */
exports.getFilterRestaurants = async (req, res) => {
  try {
    const {
      categoryId,
      latitude,
      longitude,
      rating,
      isNew,
      maxDeliveryTime,
      promo,
      page = 1,
      limit = 20,
    } = req.query;

    if (!latitude || !longitude) {
      return error(res, "latitude & longitude are required");
    }

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);
    const now = new Date();

    const skip = (page - 1) * limit;

    let match = {
      isDeleted: false,
      isDocumentVerified: true,
      "business.location.coordinates.latitude": { $ne: null, $ne: 0 },
      "business.location.coordinates.longitude": { $ne: null, $ne: 0 },
    };

    if (rating) {
      match.rating = { $gte: 4.5 };
    }

    if (categoryId) {
      match.categoryId = new mongoose.Types.ObjectId(categoryId);
    }


    const pipeline = [{ $match: match }];

    /* ================= Distance Calculation ================= */
    pipeline.push({
      $addFields: {
        distance: {
          $multiply: [
            6371,
            {
              $acos: {
                $add: [
                  {
                    $multiply: [
                      { $sin: { $degreesToRadians: lat } },
                      {
                        $sin: {
                          $degreesToRadians:
                            "$business.location.coordinates.latitude",
                        },
                      },
                    ],
                  },
                  {
                    $multiply: [
                      { $cos: { $degreesToRadians: lat } },
                      {
                        $cos: {
                          $degreesToRadians:
                            "$business.location.coordinates.latitude",
                        },
                      },
                      {
                        $cos: {
                          $degreesToRadians: {
                            $subtract: [
                              "$business.location.coordinates.longitude",
                              lng,
                            ],
                          },
                        },
                      },
                    ],
                  },
                ],
              },
            },
          ],
        },
      },
    });

    /* ================= Delivery Time Filter ================= */
    if (maxDeliveryTime && parseInt(maxDeliveryTime) === 35) {
      pipeline.push({ $match: { distance: { $lte: 3 } } });
    } else {
      pipeline.push({ $match: { distance: { $lte: 10 } } });
    }

    /* ================= Promo Lookup ================= */
    pipeline.push({
      $lookup: {
        from: "promotional_catalogs",
        localField: "_id",
        foreignField: "merchantId",
        as: "promoCatalog",
      },
    });

    if (promo === "true") {
      pipeline.push({
        $match: {
          promoCatalog: { $ne: [] },
          "promoCatalog.expiresOn": { $gt: now },
        },
      });
    }

    /* ================= Category Lookup ================= */
    pipeline.push(
      {
        $lookup: {
          from: "categories",
          localField: "categoryId",
          foreignField: "_id",
          as: "category",
        },
      },
      { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
      { $addFields: { categoryName: "$category.name" } }
    );

    /* ================= Catalog Lookup ================= */
    pipeline.push(
      {
        $lookup: {
          from: "catalogs",
          localField: "_id",
          foreignField: "merchantId",
          as: "catalogData",
        },
      },
      {
        $addFields: {
          catalogNames: {
            $map: {
              input: "$catalogData",
              in: "$$this.catalogName",
            },
          },
        },
      }
    );

    /* ================= REMOVE UNWANTED FIELDS ================= */
    pipeline.push({
      $project: {
        verification: 0,
        ownerVerification: 0,
        otp: 0,
        otpExpiry: 0,
        fcmToken: 0,
        socialId: 0,
        signupType: 0,
        "business.verification": 0,
        category: 0,
        catalogData: 0,
        promoCatalog: 0,
      },
    });

    /* ================= Sorting ================= */
    if (isNew === "true") {
      pipeline.push({ $sort: { createdAt: -1 } });
    } else {
      pipeline.push({ $sort: { rating: -1, distance: 1 } });
    }

    /* ================= Pagination ================= */
    pipeline.push({ $skip: skip }, { $limit: parseInt(limit) });

    const list = await Merchant.aggregate(pipeline);

    const totalItems = await Merchant.countDocuments(match);

    /* ================= Format Distance ================= */
    list.forEach((item) => {
      if (item.distance != null) {
        const d = item.distance;
        item.distance =
          d < 1 ? `${Math.round(d * 1000)} m` : `${d.toFixed(1)} km`;
      }
    });

    return success(res, "Merchants fetched successfully", {
      pagination: {
        totalItems,
        totalPages: Math.ceil(totalItems / limit),
        currentPage: Number(page),
        limit: Number(limit),
        hasNextPage: page * limit < totalItems,
        hasPrevPage: page > 1,
      },
      list,
    });
  } catch (err) {
    console.log(err);
    return error(res, err.message);
  }
};

/* =====================================================
   4. SEARCH FOOD TYPE ITEMS
===================================================== */

exports.searchFoodTypeItems = async (req, res) => {
  try {
    const { text, latitude, longitude, page = 1, limit = 10 } = req.query;

    if (!text || text.trim().length < 3)
      return error(res, "Minimum 3 characters required");

    if (!latitude || !longitude)
      return error(res, "latitude & longitude required");

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);

    const searchRegex = new RegExp(text, "i");

    /* =====================================================
       1. FIND MATCHING FOOD TYPES
    ===================================================== */
    const foodTypes = await FoodType.find({
      foodType: { $regex: searchRegex },
    }).select("_id");

    const foodTypeIds = foodTypes.map((f) => f._id);

    /* =====================================================
       2. FIND MATCHING ITEMS (foodType OR item name)
    ===================================================== */
    const items = await RestaurantItem.find({
      isDeleted: false,
      $or: [
        { foodTypeId: { $in: foodTypeIds } },
        { name: { $regex: searchRegex } },
      ],
    }).select("merchantId");

    if (!items.length)
      return success(res, "No results", {
        list: [],
        pagination: { page, limit, total: 0 },
      });

    /* =====================================================
       3. UNIQUE MERCHANT IDS
    ===================================================== */
    const merchantIds = [
      ...new Set(items.map((i) => i.merchantId.toString())),
    ].map((id) => new mongoose.Types.ObjectId(id));

    /* =====================================================
       4. MERCHANT AGGREGATION (DISTANCE + PAGINATION)
    ===================================================== */
    const pipeline = [
      {
        $match: {
          _id: { $in: merchantIds },
          isDeleted: false,
          isDocumentVerified: true,
          "business.location.coordinates.latitude": { $ne: null },
          "business.location.coordinates.longitude": { $ne: null },
        },
      },

      // Distance calculation
      getDistanceStage(lat, lng),

      { $match: { distance: { $lte: MAX_DISTANCE_KM } } },

      // Delivery time (minutes)
      {
        $addFields: {
          deliveryTime: {
            $round: [{ $multiply: ["$distance", 2.73] }, 0],
          },
        },
      },

      // ❌ REMOVE UNWANTED FIELDS
      {
        $project: {
          "business.verification": 0,
          ownerVerification: 0,
          otp: 0,
          otpExpiry: 0,
          fcmToken: 0,
          socialId: 0,
          signupType: 0,
        },
      },

      { $sort: { distance: 1 } },
    ];

    const { pagination, list } = await paginate(
      Merchant,
      {},
      { pipeline, page, limit },
      true
    );

    /* =====================================================
       5. FORMAT DISTANCE & DELIVERY TIME
    ===================================================== */
    list.forEach((item) => {
      if (item.distance !== undefined) {
        item.distance =
          item.distance < 1
            ? `${Math.round(item.distance * 1000)} m`
            : `${item.distance.toFixed(1)} km`;
      }

      if (item.deliveryTime !== undefined) {
        item.deliveryTime = `${item.deliveryTime} min`;
      }
    });

    return success(res, "Search results fetched", {
      pagination,
      list,
    });
  } catch (err) {
    console.error(err);
    return error(res, err.message);
  }
};

/* =====================================================
   5. GET ITEMS BY RESTAURANT
===================================================== */
exports.getItemsByRestuarant = async (req, res) => {
  try {
    const { merchantId, latitude, longitude } = req.query;

    if (!merchantId || !latitude || !longitude)
      return error(res, "merchantId, latitude & longitude are required", 400);

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);

    /* -------------------- FETCH MERCHANT -------------------- */
    const merchantAgg = await Merchant.aggregate([
      {
        $match: {
          _id: new ObjectId(merchantId),
          isDeleted: false,
          isDocumentVerified: true,
          "business.location.coordinates.latitude": { $ne: null, $ne: 0 },
          "business.location.coordinates.longitude": { $ne: null, $ne: 0 },
        },
      },
      getDistanceStage(lat, lng),
      {
        $project: {
          rating: 1,
          distance: 1,
          businessName: "$business.businessName",
          storeLogo: "$business.branding.storeLogo",
          storePic: "$business.branding.storePic",
        },
      },
    ]);

    if (!merchantAgg.length) return error(res, "Merchant not found", 404);

    const merchant = merchantAgg[0];
    attachDistanceAndTime(merchant);

    /* -------------------- ITEMS PIPELINE -------------------- */
    const pipeline = [
      { $match: { merchantId: new ObjectId(merchantId), isDeleted: false } },

      // ===== Lookup Promotional Catalog =====
      {
        $lookup: {
          from: "promotional_catalogs",
          localField: "promotionalCatalogId",
          foreignField: "_id",
          as: "promoCatalog",
        },
      },

      // ===== Lookup Normal Catalog =====
      {
        $lookup: {
          from: "catalogs",
          localField: "catalogId",
          foreignField: "_id",
          as: "catalog",
        },
      },

      // ===== Extract Names =====
      {
        $addFields: {
          promotionalCatalogName: {
            $arrayElemAt: ["$promoCatalog.promotionalCatalogName", 0],
          },
          catalogName: { $arrayElemAt: ["$catalog.catalogName", 0] },
        },
      },

      // ===== Facet for catalogs =====
      {
        $facet: {
          promotionalCatalogs: [
            { $match: { promotionalCatalogId: { $ne: null } } },
            {
              $group: {
                _id: "$promotionalCatalogId",
                promotionalCatalogId: { $first: "$promotionalCatalogId" },
                promotionalCatalogName: { $first: "$promotionalCatalogName" },
                items: {
                  $push: {
                    _id: "$_id",
                    name: "$name",
                    price: "$price",
                    image: "$item_img",
                    basePrice: "$basePrice",
                  },
                },
              },
            },
          ],
          catalogs: [
            {
              $group: {
                _id: "$catalogId",
                catalogId: { $first: "$catalogId" },
                catalogName: { $first: "$catalogName" },
                items: {
                  $push: {
                    _id: "$_id",
                    name: "$name",
                    price: "$price",
                    image: "$item_img",
                    basePrice: "$basePrice",
                  },
                },
              },
            },
          ],
        },
      },
    ];

    const [result] = await RestaurantItem.aggregate(pipeline);

    return success(res, "Items fetched successfully", {
      merchant,
      promotionalCatalogs: result.promotionalCatalogs,
      catalogs: result.catalogs,
    });
  } catch (err) {
    console.error(err);
    return error(res, err.message, 500);
  }
};

exports.topSearchKeywords = async (req, res) => {
  const limit = Number(req.query.limit) || 10;

  const data = await SearchLog.aggregate([
    {
      $group: {
        _id: { $toLower: "$searchText" },
        count: { $sum: 1 },
      },
    },
    { $sort: { count: -1 } },
    { $limit: limit },
    {
      $project: {
        keyword: "$_id",
        count: 1,
        _id: 0,
      },
    },
  ]);

  return success(res, "Top search keywords fetched", data);
};

exports.getFoodTypesByLocation = async (req, res) => {
  try {
    const { latitude, longitude } = req.query;

    if (!latitude || !longitude)
      return error(res, "latitude & longitude required");

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);

    const pipeline = [
      /* 1️⃣ Valid merchants */
      {
        $match: {
          isDeleted: false,
          isDocumentVerified: true,
          "business.location.coordinates.latitude": { $ne: null, $ne: 0 },
          "business.location.coordinates.longitude": { $ne: null, $ne: 0 },
        },
      },

      /* 2️⃣ Calculate distance */
      getDistanceStage(lat, lng),

      /* 3️⃣ Filter within 10km */
      {
        $match: {
          distance: { $lte: MAX_DISTANCE_KM },
        },
      },

      /* 4️⃣ Lookup restaurant items */
      {
        $lookup: {
          from: "restaurantitems",
          localField: "_id",
          foreignField: "merchantId",
          as: "items",
        },
      },
      { $unwind: "$items" },

      /* 5️⃣ Active items only */
      {
        $match: {
          "items.isDeleted": false,
          "items.availability": true,
        },
      },

      /* 6️⃣ Unique foodTypeIds */
      {
        $group: {
          _id: "$items.foodTypeId",
        },
      },

      /* 7️⃣ Fetch food type details */
      {
        $lookup: {
          from: "foodtypes",
          localField: "_id",
          foreignField: "_id",
          as: "foodType",
        },
      },
      { $unwind: "$foodType" },

      /* 8️⃣ Final shape */
      {
        $project: {
          _id: 0,
          foodTypeId: "$foodType._id",
          foodTypeName: "$foodType.foodType",
          foodTypeImg: "$foodType.image",
        },
      },

      { $sort: { foodTypeName: 1 } },
    ];

    const foodTypes = await Merchant.aggregate(pipeline);

    return success(res, "Food types fetched successfully", foodTypes);
  } catch (err) {
    return error(res, err.message);
  }
};

exports.getRestaurantsByFoodTypeIds = async (req, res) => {
  try {
    const {
      latitude,
      longitude,
      foodTypeIds = [],
      page = 1,
      limit = 10,
    } = req.body;

    if (!latitude || !longitude) {
      return error(res, "Latitude and Longitude are required");
    }

    if (!Array.isArray(foodTypeIds) || foodTypeIds.length === 0) {
      return error(res, "foodTypeIds must be a non-empty array");
    }

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);
    const skip = (page - 1) * limit;

    const foodTypeObjectIds = foodTypeIds.map(
      (id) => new mongoose.Types.ObjectId(id)
    );

    // 1️⃣ Find matching items
    const items = await RestaurantItem.find({
      foodTypeId: { $in: foodTypeObjectIds },
      availability: true,
      isDeleted: false,
    }).select("merchantId");

    if (!items.length) {
      return success(res, "No restaurants found", {
        pagination: { page, limit, total: 0 },
        list: [],
      });
    }

    const merchantIds = [
      ...new Set(items.map((i) => i.merchantId.toString())),
    ].map((id) => new mongoose.Types.ObjectId(id));

    // 2️⃣ Aggregation
    const pipeline = [
      {
        $match: {
          _id: { $in: merchantIds },
          isDeleted: false,
          isDocumentVerified: true,
          "business.location.coordinates.latitude": { $ne: null },
          "business.location.coordinates.longitude": { $ne: null },
        },
      },

      // Distance calculation
      {
        $addFields: {
          distance: {
            $multiply: [
              6371,
              {
                $acos: {
                  $add: [
                    {
                      $multiply: [
                        { $sin: { $degreesToRadians: lat } },
                        {
                          $sin: {
                            $degreesToRadians:
                              "$business.location.coordinates.latitude",
                          },
                        },
                      ],
                    },
                    {
                      $multiply: [
                        { $cos: { $degreesToRadians: lat } },
                        {
                          $cos: {
                            $degreesToRadians:
                              "$business.location.coordinates.latitude",
                          },
                        },
                        {
                          $cos: {
                            $degreesToRadians: {
                              $subtract: [
                                "$business.location.coordinates.longitude",
                                lng,
                              ],
                            },
                          },
                        },
                      ],
                    },
                  ],
                },
              },
            ],
          },
        },
      },

      { $match: { distance: { $lte: 10 } } },

      // Delivery time (minutes)
      {
        $addFields: {
          deliveryTime: {
            $round: [{ $multiply: ["$distance", 2.73] }, 0],
          },
        },
      },

      // Category name
      {
        $lookup: {
          from: "categories",
          localField: "categoryId",
          foreignField: "_id",
          as: "category",
        },
      },
      {
        $unwind: {
          path: "$category",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $addFields: {
          categoryName: "$category.name",
        },
      },

      // ❌ REMOVE UNWANTED FIELDS HERE
      {
        $project: {
          "business.verification": 0,
          ownerVerification: 0,
          otp: 0,
          otpExpiry: 0,
          fcmToken: 0,
          socialId: 0,
          signupType: 0,
          category: 0,
        },
      },

      { $sort: { distance: 1 } },
      { $skip: skip },
      { $limit: parseInt(limit) },
    ];

    const list = await Merchant.aggregate(pipeline);

    const total = await Merchant.countDocuments({
      _id: { $in: merchantIds },
      isDeleted: false,
      isDocumentVerified: true,
    });

    // Format distance & delivery time
    list.forEach((m) => {
      if (m.distance !== undefined) {
        m.distance =
          m.distance < 1
            ? `${Math.round(m.distance * 1000)} m`
            : `${m.distance.toFixed(1)} km`;
      }

      if (m.deliveryTime !== undefined) {
        m.deliveryTime = `${m.deliveryTime} min`;
      }
    });

    return success(res, "Restaurants fetched successfully", {
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
      },
      list,
    });
  } catch (err) {
    console.error(err);
    return error(res, err.message);
  }
};
