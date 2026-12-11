const mongoose = require("mongoose");
const MerchantBankDetail = require("../../models/merchantBankDetail");
const { error, success } = require("../../utils/response");
const paginate = require("../../services/paginationService");

/**
 * 🔁 Common aggregation to get ownerName from Merchant
 */
const merchantLookupPipeline = [
  {
    $lookup: {
      from: "merchants", // MongoDB collection name
      localField: "merchantId",
      foreignField: "_id",
      as: "merchant",
    },
  },
  {
    $unwind: {
      path: "$merchant",
      preserveNullAndEmptyArrays: true,
    },
  },
  {
    $addFields: {
      ownerName: "$merchant.ownerName",
    },
  },
  {
    $project: {
      merchant: 0,
    },
  },
];

/**
 * ➕ Create Bank Detail
 */
exports.createBankDetail = async (req, res) => {
  try {
    const {
      merchantId,
      holderName,
      bankName,
      accountNumber,
      ifscCode,
      swiftBicCode,
      bankProofUrl,
      isPrimary,
    } = req.body;

    if (!merchantId || !holderName || !bankName || !accountNumber || !ifscCode) {
      return error(res, "Required bank details are missing", 400);
    }

    if (isPrimary) {
      await MerchantBankDetail.updateMany(
        { merchantId, isPrimary: true },
        { $set: { isPrimary: false } }
      );
    }

    const created = await MerchantBankDetail.create({
      merchantId,
      holderName,
      bankName,
      accountNumber,
      ifscCode,
      swiftBicCode,
      bankProofUrl,
      isPrimary,
    });

    const result = await MerchantBankDetail.aggregate([
      { $match: { _id: created._id } },
      ...merchantLookupPipeline,
    ]);

    return success(res, "Bank detail added successfully", result[0], 201);
  } catch (err) {
    console.error(err);
    return error(res, err.message, 500);
  }
};

/**
 * 📥 Get Bank Details By Merchant
 */
exports.getBankDetailsByMerchant = async (req, res) => {
  try {
    const { merchantId } = req.params;

    const banks = await MerchantBankDetail.aggregate([
      {
        $match: {
          merchantId: new mongoose.Types.ObjectId(merchantId),
          isDeleted: false,
        },
      },
      { $sort: { createdAt: -1 } },
      ...merchantLookupPipeline,
    ]);

    return success(res, "Bank details fetched successfully", banks);
  } catch (err) {
    console.error(err);
    return error(res, err.message, 500);
  }
};

/**
 * ⭐ Get Primary Bank Detail
 */
exports.getPrimaryBankDetail = async (req, res) => {
  try {
    const { id } = req.params;

    const banks = await MerchantBankDetail.aggregate([
      {
        $match: {
          _id: new mongoose.Types.ObjectId(id),
          isDeleted: false,
        },
      },
      ...merchantLookupPipeline,
    ]);

    if (!banks.length) {
      return error(res, "Bank detail not found", 404);
    }

    return success(res, "Bank detail fetched successfully", banks[0]);
  } catch (err) {
    console.error(err);
    return error(res, err.message, 500);
  }
};

/**
 * ✏️ Update Bank Detail
 */
exports.updateBankDetail = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body };

    if (updateData.isPrimary === true) {
      const bank = await MerchantBankDetail.findById(id);
      if (!bank) return error(res, "Bank detail not found", 404);

      await MerchantBankDetail.updateMany(
        { merchantId: bank.merchantId, isPrimary: true },
        { $set: { isPrimary: false } }
      );
    }

    const updated = await MerchantBankDetail.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!updated) return error(res, "Bank detail not found", 404);

    const result = await MerchantBankDetail.aggregate([
      { $match: { _id: updated._id } },
      ...merchantLookupPipeline,
    ]);

    return success(res, "Bank detail updated successfully", result[0]);
  } catch (err) {
    console.error(err);
    return error(res, err.message, 500);
  }
};

/**
 * 🗑️ Delete Bank Detail (Soft Delete)
 */
exports.deleteBankDetail = async (req, res) => {
  try {
    const { id } = req.params;

    const deleted = await MerchantBankDetail.findByIdAndUpdate(
      id,
      { isDeleted: true },
      { new: true }
    );

    if (!deleted) return error(res, "Bank detail not found", 404);

    return success(res, "Bank detail deleted successfully");
  } catch (err) {
    console.error(err);
    return error(res, err.message, 500);
  }
};

/**
 * 📄 Get All Bank Details (Admin + Pagination)
 */
exports.getAllBankDetails = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const skip = (page - 1) * limit;

    const data = await MerchantBankDetail.aggregate([
      { $match: { isDeleted: false } },
      ...merchantLookupPipeline,
      { $sort: { createdAt: -1 } },
      { $skip: Number(skip) },
      { $limit: Number(limit) },
    ]);

    const total = await MerchantBankDetail.countDocuments({
      isDeleted: false,
    });

    return success(res, "Bank details fetched successfully", {
      data,
      total,
      page: Number(page),
      limit: Number(limit),
    });
  } catch (err) {
    console.error(err);
    return error(res, err.message, 500);
  }
};
