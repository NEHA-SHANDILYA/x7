const { Fee } = require("../models/fee");
const paginate = require("../services/paginationService");
const { error, success } = require("../utils/response");

exports.createFee = async (req, res) => {
  try {
    const { distanceRange, deliveryFee, serviceFee, tax, tip, currency } =
      req.body;

    if (
      !distanceRange ||
      deliveryFee == null ||
      serviceFee == null ||
      tax == null ||
      !currency
    ) {
      return error(
        res,
        "distanceRange, deliveryFee, serviceFee, tax and currency are required",
        400
      );
    }

    const existing = await Fee.findOne({ distanceRange, currency });
    if (existing) {
      return error(
        res,
        "Fee for this distance range and currency already exists",
        400
      );
    }

    const newFee = await Fee.create({
      distanceRange,
      deliveryFee,
      serviceFee,
      tax,
      tip,
      currency,
    });

    return success(res, "Fee created successfully", newFee, 201);
  } catch (err) {
    console.error(err);
    return error(res, err.message);
  }
};

exports.getFees = async (req, res) => {
  try {
    const { page, limit } = req.query;

    const result = await paginate(Fee, {}, { page, limit, pipeline: [] }, true);

    return success(res, "Fees fetched successfully", result);
  } catch (err) {
    console.error(err);
    return error(res, err.message, 500);
  }
};

exports.getFeeById = async (req, res) => {
  try {
    const { id } = req.params;

    const fee = await Fee.findById(id);
    if (!fee) return error(res, "Fee not found", 404);

    return success(res, "Fee fetched successfully", fee);
  } catch (err) {
    console.error(err);
    return error(res, err.message);
  }
};

exports.updateFee = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body };

    const updated = await Fee.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!updated) return error(res, "Fee not found", 404);

    return success(res, "Fee updated successfully", updated);
  } catch (err) {
    console.error(err);
    return error(res, err.message);
  }
};

exports.deleteFee = async (req, res) => {
  try {
    const { id } = req.params;

    const deleted = await Fee.findByIdAndDelete(id);
    if (!deleted) return error(res, "Fee not found", 404);

    return success(res, "Fee deleted successfully");
  } catch (err) {
    console.error(err);
    return error(res, err.message);
  }
};
