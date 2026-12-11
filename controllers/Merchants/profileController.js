const Merchant = require("../../models/Merchant");
const paginate = require("../../services/paginationService");
const { success, error } = require("../../utils/response");
const mongoose = require("mongoose");
const BusinessOwner = require("../../models/businessOwner");



exports.createMerchant = async (req, res) => {
  try {
    const body = { ...req.body };

    /* ---------------- REQUIRED FIELD ---------------- */
    if (!body.OwnerId) {
      return error(res, "OwnerId is required", 400);
    }

    if (!mongoose.Types.ObjectId.isValid(body.OwnerId)) {
      return error(res, "Invalid OwnerId", 400);
    }

    if (
      body.categoryId &&
      !mongoose.Types.ObjectId.isValid(body.categoryId)
    ) {
      return error(res, "Invalid categoryId", 400);
    }

    /* ---------------- CREATE MERCHANT ---------------- */
    const merchant = await Merchant.create(body);

    /* ---------------- OWNER DETAILS ---------------- */
    const ownerDetails = await BusinessOwner
      .findById(body.OwnerId)
      .select("ownerName email phone");

    /* ---------------- EXISTING BUSINESSES ---------------- */
    const existingBusinesses = await Merchant.find({
      OwnerId: body.OwnerId,
      _id: { $ne: merchant._id } // exclude newly created one
    });

    /* ---------------- RESPONSE ---------------- */
    return success(
      res,
      "Merchant created successfully",
      {
        merchant,
        ownerDetails,
        existingBusinesses
      },
      201
    );

  } catch (err) {
    return error(res, err.message, 500);
  }
};


exports.getAll = async (req, res) => {
  try {
    const { page = 1, limit = 10, categoryId, OwnerId } = req.query;
    const user = req.user;

    let match;

    if (user.role === "admin") {
      match = {
        isDeleted: false,
        isDocumentVerified: true,
      };
    } else {
      match = {
        isDeleted: false,

      };
    }

    /* ---------------- ADD OWNER FILTER ---------------- */
    if (OwnerId) {
      if (!mongoose.Types.ObjectId.isValid(OwnerId)) {
        return error(res, "Invalid ownerId", 400);
      }
      match.OwnerId = new mongoose.Types.ObjectId(OwnerId);
    }

    /* ---------------- ADD CATEGORY FILTER ---------------- */
    if (categoryId) {
      if (!mongoose.Types.ObjectId.isValid(categoryId)) {
        return error(res, "Invalid categoryId", 400);
      }
      match.categoryId = new mongoose.Types.ObjectId(categoryId);
    }

    const pipeline = [
      { $match: match },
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
      { $project: { category: 0 } },
    ];

    const { pagination, list } = await paginate(
      Merchant,
      {},
      { page, limit, pipeline },
      true
    );

    return success(res, "Merchants fetched successfully", { pagination, list });
  } catch (err) {
    return error(res, err.message);
  }
};



exports.getAllPendings = async (req, res) => {
  try {
    const merchants = await Merchant.find({
      isDeleted: false,
      isDocumentVerified: false,
    }).select("-otp -password");
    return success(res, "Pending Merchants fetched", merchants);
  } catch (err) {
    return error(res, err.message);
  }
};



exports.getById = async (req, res) => {
  try {
    const id = req.params.id || req.query.id || req.user?.id;

    if (!id) return error(res, "Merchant ID not found", 400);

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return error(res, "Invalid Merchant ID", 400);
    }

    const data = await Merchant.aggregate([
      {
        $match: {
          _id: new mongoose.Types.ObjectId(id),
          isDeleted: false,
        },
      },

      /* ---------------- CATEGORY ---------------- */
      {
        $lookup: {
          from: "categories",
          localField: "categoryId",
          foreignField: "_id",
          as: "category",
        },
      },
      { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },

      /* ---------------- OWNER DETAILS ---------------- */
      {
        $lookup: {
          from: "business_owners",
          localField: "OwnerId",
          foreignField: "_id",
          as: "ownerDetails",
        },
      },
      {
        $unwind: {
          path: "$ownerDetails",
          preserveNullAndEmptyArrays: true,
        },
      },

      /* ---------------- EXISTING BUSINESSES ---------------- */
      {
        $lookup: {
          from: "merchants",
          let: { ownerId: "$OwnerId", merchantId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$OwnerId", "$$ownerId"] },
                    { $ne: ["$_id", "$$merchantId"] },
                    { $eq: ["$isDeleted", false] },
                  ],
                },
              },
            },
          ],
          as: "existingBusinesses",
        },
      },

      /* ---------------- FINAL SHAPE ---------------- */
      {
        $project: {
          merchant: {
            _id: "$_id",
            name: "$name",
            OwnerId: "$OwnerId",
            categoryId: "$categoryId",
            categoryName: "$category.name",
            isDocumentVerified: "$isDocumentVerified",
            business: "$business",
            ownerVerification: "$ownerVerification",
            createdAt: "$createdAt",
            status: "$status"
          },
          ownerDetails: {
            ownerName: "$ownerDetails.ownerName",
            email: "$ownerDetails.email",
            phone: "$ownerDetails.phone",
          },
          existingBusinesses: 1,
        },
      },
    ]);

    if (!data.length) {
      return error(res, "Merchant not found", 404);
    }

    return success(
      res,
      "Merchant fetched successfully",
      data[0]
    );
  } catch (err) {
    return error(res, err.message, 500);
  }
};


exports.updateMerchantById = async (req, res) => {
  try {
    const merchantId = req.params.id || req.user?.id;
    if (!merchantId) return error(res, "Merchant ID is required", 400);

    let updateFields = { ...req.body };

    // Remove restricted fields
    delete updateFields._id;
    delete updateFields.otp;

    /* ---------------- FIND MERCHANT ---------------- */
    const existingMerchant = await Merchant.findById(merchantId);
    if (!existingMerchant) return error(res, "Merchant not found", 404);

    /* ---------------- SPLIT OWNER FIELDS ---------------- */
    const ownerUpdate = {};
    const ownerKeys = ["ownerName", "email", "phone"];

    ownerKeys.forEach((key) => {
      if (updateFields[key] !== undefined) {
        ownerUpdate[key] = updateFields[key];
        delete updateFields[key]; // remove from merchant payload
      }
    });

    /* ---------------- UPDATE BUSINESS OWNER ---------------- */
    if (Object.keys(ownerUpdate).length > 0) {
      await BusinessOwner.findOneAndUpdate(
        { _id: existingMerchant.OwnerId, isDeleted: false },
        { $set: ownerUpdate },
        { new: true, runValidators: true }
      );
    }

    /* ---------------- FLATTEN MERCHANT UPDATE ---------------- */
    const flattenObject = (obj, parent = "", resObj = {}) => {
      for (let key in obj) {
        const propName = parent ? `${parent}.${key}` : key;
        if (
          typeof obj[key] === "object" &&
          obj[key] !== null &&
          !Array.isArray(obj[key])
        ) {
          flattenObject(obj[key], propName, resObj);
        } else {
          resObj[propName] = obj[key];
        }
      }
      return resObj;
    };

    const flattenedUpdate = flattenObject(updateFields);

    /* ---------------- DOCUMENT UPLOAD CHECK ---------------- */
    const docKeys = [
      "business.verification",
      "business.branding",
      "ownerVerification"
    ];

    if (
      docKeys.some((key) =>
        Object.keys(flattenedUpdate).some((k) => k.startsWith(key))
      )
    ) {
      flattenedUpdate.isUploaded = true;
    }

    if (flattenedUpdate.status === "rejected") {
      flattenedUpdate.isProfileCompleted = false;
    }

    /* ---------------- UPDATE MERCHANT ---------------- */
    const updatedMerchant = await Merchant.findOneAndUpdate(
      { _id: merchantId, isDeleted: false },
      { $set: flattenedUpdate },
      { new: true, runValidators: true }
    );

    return success(res, "Merchant updated successfully", updatedMerchant);

  } catch (err) {
    return error(res, err.message, 500);
  }
};

// exports.updateMerchantById = async (req, res) => {
//   try {
//     const merchantId = req.params.id || req.user?.id;
//     if (!merchantId) return error(res, "Merchant ID is required", 400);

//     let updateFields = req.body;

//     // Remove restricted fields
//     delete updateFields._id;
//     delete updateFields.otp;

//     const existingMerchant = await Merchant.findById(merchantId);
//     if (!existingMerchant) return error(res, "Merchant not found", 404);

//     // Validate email uniqueness
//     if (updateFields.email && updateFields.email !== existingMerchant.email) {
//       const emailExists = await Merchant.findOne({
//         _id: { $ne: merchantId },
//         email: updateFields.email,
//         isDeleted: false,
//       });
//       if (emailExists) return error(res, "Email already exists", 400);
//     }

//     // Validate phone uniqueness
//     if (updateFields.phone && updateFields.phone !== existingMerchant.phone) {
//       const phoneExists = await Merchant.findOne({
//         _id: { $ne: merchantId },
//         phone: updateFields.phone,
//         isDeleted: false,
//       });
//       if (phoneExists) return error(res, "Phone number already exists", 400);
//     }

//     // Convert nested object to dot notation for partial field updating
//     const flattenObject = (obj, parent = "", resObj = {}) => {
//       for (let key in obj) {
//         const propName = parent ? `${parent}.${key}` : key;
//         if (
//           typeof obj[key] === "object" &&
//           obj[key] !== null &&
//           !Array.isArray(obj[key])
//         ) {
//           flattenObject(obj[key], propName, resObj);
//         } else {
//           resObj[propName] = obj[key];
//         }
//       }
//       return resObj;
//     };

//     const flattenedUpdate = flattenObject(updateFields);

//     // Detect document upload fields
//     const docKeys = [
//       "business.verification",
//       "business.branding",
//       "ownerVerification"
//     ];

//     if (
//       docKeys.some((key) =>
//         Object.keys(flattenedUpdate).some((k) => k.startsWith(key))
//       )
//     ) {
//       flattenedUpdate["isUploaded"] = true;
//     }


//     if (flattenedUpdate.status === "rejected") {
//       flattenedUpdate.isprofileCOmpleted = false;
//     }

//     // Update merchant only with provided fields
//     const updatedMerchant = await Merchant.findOneAndUpdate(
//       { _id: merchantId, isDeleted: false },
//       { $set: flattenedUpdate },
//       { new: true, runValidators: true }
//     ).select("-otp -password");

//     return success(res, "Merchant updated successfully", updatedMerchant);
//   } catch (err) {
//     return error(res, err.message, 500);
//   }
// };

exports.deleteByIds = async (req, res) => {
  try {
    let { ids } = req.body;

    if (!ids || (Array.isArray(ids) && ids.length === 0))
      return error(res, "No merchant IDs provided", 400);

    if (!Array.isArray(ids)) ids = [ids];

    // Find merchants
    const merchants = await Merchant.find({
      _id: { $in: ids },
      isDeleted: { $ne: true },
    });
    if (merchants.length === 0)
      return error(res, "No merchants found for given IDs", 404);

    // Mark all as deleted
    await Merchant.updateMany(
      { _id: { $in: ids } },
      { $set: { isDeleted: true } }
    );

    return success(res, `${merchants.length} merchant(s) marked as deleted`);
  } catch (err) {
    return error(res, err.message);
  }
};

exports.checkMerchantExists = async (req, res) => {
  try {
    const { email, phone } = req.body;

    if (!email && !phone) {
      return error(res, "Please provide either email or phone", 400);
    }

    const filter = { isDeleted: false };

    // Dynamically add email or phone
    if (email) filter.email = email;
    if (phone) filter.phone = phone;

    const merchant = await BusinessOwner.findOne(filter);

    if (merchant) {
      return success(res, "User found in database", {
        exists: true,
        // merchant,
      });
    } else {
      return success(res, "User NOT found in database", {
        exists: false,
      });
    }
  } catch (err) {
    return error(res, err.message);
  }
};

exports.getByStatus = async (req, res) => {
  const { page = 1, limit = 10, categoryId, status } = req.query;

  try {
    let match = { isDeleted: false };

    if (categoryId) {
      match.categoryId = new mongoose.Types.ObjectId(categoryId);
    }

    if (status) {
      match.status = status;
    }

    const pipeline = [
      { $match: match },

      /* ---------------- CATEGORY ---------------- */
      {
        $lookup: {
          from: "categories",
          localField: "categoryId",
          foreignField: "_id",
          as: "category",
        },
      },
      { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },

      /* ---------------- OWNER DETAILS ---------------- */
      {
        $lookup: {
          from: "business_owners",
          localField: "OwnerId",
          foreignField: "_id",
          as: "ownerDetails",
        },
      },
      {
        $unwind: {
          path: "$ownerDetails",
          preserveNullAndEmptyArrays: true,
        },
      },

      /* ---------------- FINAL SHAPE ---------------- */
      {
        $project: {
          name: 1,
          OwnerId: 1,
          categoryId: 1,
          categoryName: "$category.name",
          status: 1,
          isDocumentVerified: 1,
          business: 1,
          ownerVerification: 1,
          createdAt: 1,

          ownerDetails: {
            ownerName: "$ownerDetails.ownerName",
            email: "$ownerDetails.email",
            phone: "$ownerDetails.phone",
          },
        },
      },
    ];

    const { pagination, list } = await paginate(
      Merchant,
      {},
      { page, limit, pipeline },
      true
    );

    return success(res, "Merchants fetched successfully", {
      pagination,
      list,
    });

  } catch (err) {
    return error(res, err.message);
  }
};

exports.searchMerchants = async (req, res) => {
  const {
    q,
    fromDate,
    toDate,
    categoryId,
    page = 1,
    limit = 10
  } = req.query;

  try {

    const match = { isDeleted: false };

    if (categoryId) {
      match.categoryId = new mongoose.Types.ObjectId(categoryId);
    }

    if (fromDate || toDate) {
      match.createdAt = {};
      if (fromDate) match.createdAt.$gte = new Date(fromDate);
      if (toDate) match.createdAt.$lte = new Date(toDate);
    }

    const pipeline = [
      { $match: match },
      ...(q
        ? [{
          $match: {
            $or: [
              { ownerName: { $regex: q, $options: "i" } },
              { "business.businessName": { $regex: q, $options: "i" } }
            ]
          }
        }]
        : []),
      {
        $lookup: {
          from: "categories",
          localField: "categoryId",
          foreignField: "_id",
          as: "category"
        }
      },
      { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
      { $addFields: { categoryName: "$category.name" } },
      { $project: { category: 0 } }
    ];

    const { pagination, list } = await paginate(
      Merchant,
      {},
      { page, limit, pipeline },
      true
    );

    return success(res, "Search results fetched successfully", {
      pagination,
      list
    });

  } catch (err) {
    return error(res, err.message);
  }
};

// Business Owner
exports.updateBusinessOwner = async (req, res) => {
  try {
    const ownerId = req.params.id || req.user?.id;

    if (!ownerId) {
      return error(res, "Owner ID is required", 400);
    }

    if (!mongoose.Types.ObjectId.isValid(ownerId)) {
      return error(res, "Invalid Owner ID", 400);
    }

    const body = { ...req.body };

    /* ---------------- PROTECT SYSTEM FIELDS ---------------- */
    const protectedFields = [
      "_id",
      "isDeleted",
      "createdAt",
      "otp",
      "otpExpiry"
    ];

    protectedFields.forEach((field) => delete body[field]);

    if (Object.keys(body).length === 0) {
      return error(res, "No valid fields provided for update", 400);
    }

    /* ---------------- UPDATE ---------------- */
    const updatedOwner = await BusinessOwner.findOneAndUpdate(
      { _id: ownerId, isDeleted: false },
      { $set: body },
      { new: true, runValidators: true }
    );

    if (!updatedOwner) {
      return error(res, "Business owner not found", 404);
    }

    return success(res, "Business owner updated successfully", updatedOwner);

  } catch (err) {
    return error(res, err.message, 500);
  }
};

// create merchant from admin side
exports.createMerchantWithOwner = async (req, res) => {
  try {
    const payload = { ...req.body };

    /* ---------------- SCHEMA KEYS ---------------- */
    const businessOwnerKeys = [
      "ownerName",
      "email",
      "phone",
      "socialId",
      "signupType",
      "isEmailVerified",
      "isPhoneVerified",
      "otp",
      "otpExpiry",
      "fcmToken",
      "token",
      "socketId",
      "isDeleted",
      "createdAt"
    ];

    const merchantKeys = [
      "categoryId",
      "profilePic",
      "business",
      "ownerVerification",
      "isDeleted",
      "isVerified",
      "isDocumentVerified",
      "isProfileCompleted",
      "isUploaded",
      "status",
      "rejectedReason",
      "rating",
      "delivery_fee",
      "createdAt"
    ];

    /* ---------------- SPLIT PAYLOAD ---------------- */
    const ownerPayload = {};
    const merchantPayload = {};

    Object.keys(payload).forEach((key) => {
      if (businessOwnerKeys.includes(key)) {
        ownerPayload[key] = payload[key];
      }
      if (merchantKeys.includes(key)) {
        merchantPayload[key] = payload[key];
      }
    });

    /* ---------------- CREATE BUSINESS OWNER ---------------- */
    const owner = await BusinessOwner.create(ownerPayload);

    /* ---------------- CREATE MERCHANT ---------------- */
    merchantPayload.OwnerId = owner._id;

    const merchant = await Merchant.create(merchantPayload);

    return success(res, "Merchant & Business Owner created successfully", {
      businessOwner: owner,
      merchant
    }, 201);

  } catch (err) {
    return error(res, err.message, 500);
  }
};
