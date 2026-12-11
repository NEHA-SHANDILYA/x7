const BusinessStaff = require("../models/businessStaff");
const paginate = require("../services/paginationService");
const { success, error } = require("../utils/response");
const { ObjectId } = require("mongoose").Types;
const mongoose = require("mongoose");


/* =========================
   CREATE BUSINESS STAFF
========================= */
exports.createBusinessStaff = async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      ownerId,
      roles,
      profilePic,
      idVerification,
    } = req.body;

    if (!ownerId || !ObjectId.isValid(ownerId)) {
      return error(res, "Valid ownerId is required", 400);
    }

    if (!roles || !Array.isArray(roles) || roles.length === 0) {
      return error(res, "At least one role is required", 400);
    }

    // Check if email or phone already exists (case-insensitive for email)
    const existingStaff = await BusinessStaff.findOne({
      $or: [
        { email: email ? email.toLowerCase() : null },
        { phone: phone || null },
      ],
      isDeleted: false,
    });

    if (existingStaff) {
      if (existingStaff.email === email) {
        return error(res, "Email already exists", 409);
      } else if (existingStaff.phone === phone) {
        return error(res, "Phone number already exists", 409);
      }
    }

    const staff = new BusinessStaff({
      name,
      email: email ? email.toLowerCase() : null,
      phone,
      ownerId,
      roles,
      profilePic,
      idVerification,
    });

    await staff.save();

    return success(res, "Business staff created successfully", staff, 201);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

/* =========================
   GET STAFF BY ID
========================= */


exports.getBusinessStaffById = async (req, res) => {
  try {
    const { id } = req.params;
    const { categoryId } = req.query;

    if (!ObjectId.isValid(id)) {
      return error(res, "Invalid staff id", 400);
    }

    if (categoryId && !ObjectId.isValid(categoryId)) {
      return error(res, "Invalid category id", 400);
    }

    const pipeline = [
      // 1️⃣ Match staff
      {
        $match: {
          _id: new ObjectId(id),
          isDeleted: false,
        },
      },

      // 2️⃣ Collect all merchantIds from roles
      {
        $addFields: {
          allMerchantIds: {
            $reduce: {
              input: "$roles",
              initialValue: [],
              in: {
                $concatArrays: ["$$value", "$$this.merchantIds"],
              },
            },
          },
        },
      },

      // 3️⃣ Lookup merchants (optional category filter)
      {
        $lookup: {
          from: "merchants",
          let: {
            merchantIds: "$allMerchantIds",
            categoryId: categoryId ? new ObjectId(categoryId) : null,
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $in: ["$_id", "$$merchantIds"] },
                    { $eq: ["$isDeleted", false] },
                    ...(categoryId
                      ? [{ $eq: ["$categoryId", "$$categoryId"] }]
                      : []),
                  ],
                },
              },
            },
            {
              $project: {
                _id: 0, // ❌ remove _id
                merchantId: "$_id", // ✅ rename
                categoryId: 1,
                business: {
                  businessName: 1,
                  location: 1,
                  branding: 1,
                },
              },
            },
          ],
          as: "merchantDetails",
        },
      },

      // 4️⃣ Attach merchant details to roles
      {
        $addFields: {
          roles: {
            $map: {
              input: "$roles",
              as: "role",
              in: {
                $mergeObjects: [
                  "$$role",
                  {
                    merchants: {
                      $filter: {
                        input: {
                          $map: {
                            input: "$$role.merchantIds",
                            as: "mId",
                            in: {
                              $arrayElemAt: [
                                {
                                  $filter: {
                                    input: "$merchantDetails",
                                    as: "m",
                                    cond: {
                                      $eq: ["$$m.merchantId", "$$mId"],
                                    },
                                  },
                                },
                                0,
                              ],
                            },
                          },
                        },
                        as: "m",
                        cond: { $ne: ["$$m", null] },
                      },
                    },
                  },
                ],
              },
            },
          },
        },
      },

      // 5️⃣ Final projection
      {
        $project: {
          name: 1,
          email: 1,
          phone: 1,
          profilePic: 1,
          idVerification: 1,
          ownerId: 1,
          roles: 1,
          isActive: 1,
          createdAt: 1,
        },
      },
    ];

    const result = await BusinessStaff.aggregate(pipeline);

    if (!result.length) {
      return error(res, "Business staff not found", 404);
    }

    return success(
      res,
      "Business staff fetched successfully",
      result[0]
    );
  } catch (err) {
    console.error(err);
    return error(res, err.message, 500);
  }
};


/* =========================
   UPDATE STAFF BY ID
========================= */
exports.updateBusinessStaffById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return error(res, "Invalid staff id", 400);
    }

    const updated = await BusinessStaff.findOneAndUpdate(
      { _id: id, isDeleted: false },
      { $set: req.body },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return error(res, "Business staff not found", 404);
    }

    return success(res, "Business staff updated successfully", updated);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

/* =========================
   SOFT DELETE STAFF
========================= */
exports.deleteBusinessStaffById = async (req, res) => {
  try {
    const { id, ids } = req.body;

    let filter = { isDeleted: false };

    if (id) {
      // Single ID
      if (!ObjectId.isValid(id)) {
        return error(res, "Invalid staff id", 400);
      }
      filter._id = id;
    } else if (ids && Array.isArray(ids) && ids.length > 0) {
      // Multiple IDs
      const invalidIds = ids.filter((i) => !ObjectId.isValid(i));
      if (invalidIds.length > 0) {
        return error(res, "One or more invalid staff ids", 400);
      }
      filter._id = { $in: ids };
    } else {
      return error(res, "Provide either id or ids array", 400);
    }

    const result = await BusinessStaff.updateMany(filter, {
      isDeleted: true,
      isActive: false,
    });

    if (result.matchedCount === 0) {
      return error(res, "No staff found to delete", 404);
    }

    return success(
      res,
      `Staff deleted successfully`,
      { deletedCount: result.modifiedCount }
    );
  } catch (err) {
    return error(res, err.message, 500);
  }
};



/* =========================
   GET ALL STAFF (FILTER + PAGINATION)
========================= */
exports.getAllBusinessStaff = async (req, res) => {
  try {
    const { ownerId, role, merchantId, isActive, page, limit } = req.query;

    const matchStage = { isDeleted: false };

    if (ownerId && ObjectId.isValid(ownerId)) {
      matchStage.ownerId = new ObjectId(ownerId);
    }

    if (typeof isActive !== "undefined") {
      matchStage.isActive = isActive === "true";
    }

    const pipeline = [
      { $match: matchStage },

      ...(role
        ? [
            {
              $match: {
                "roles.role": role,
              },
            },
          ]
        : []),

      ...(merchantId && ObjectId.isValid(merchantId)
        ? [
            {
              $match: {
                "roles.merchantIds": new ObjectId(merchantId),
              },
            },
          ]
        : []),

      {
        $project: {
          name: 1,
          email: 1,
          phone: 1,
          profilePic: 1,
          roles: 1,
          ownerId: 1,
          isActive: 1,
          createdAt: 1,
        },
      },
    ];

    const result = await paginate(
      BusinessStaff,
      {},
      { page, limit, pipeline },
      true
    );

    return success(res, "Business staff fetched successfully", result);
  } catch (err) {
    return error(res, err.message, 500);
  }
};
