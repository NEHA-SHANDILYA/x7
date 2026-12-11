const PromotionalCatalog = require("../models/promotionalCatalog");
const { success, error } = require("../utils/response");

exports.createPromotionalCatalog = async (req, res) => {
  try {
    const { merchantId, promotionalCatalogName } = req.body;

    if (!merchantId || !promotionalCatalogName) {
      return error(
        res,
        "merchantId and promotionalCatalogName are required",
        400
      );
    }

    const existing = await PromotionalCatalog.findOne({
      merchantId,
      promotionalCatalogName,
    });

    if (existing) {
      return error(
        res,
        "Promotional catalog with this name already exists for the merchant",
        400
      );
    }

    const promoCatalog = await PromotionalCatalog.create({
      merchantId,
      promotionalCatalogName,
    });

    return success(
      res,
      "Promotional catalog created successfully",
      promoCatalog,
      201
    );
  } catch (err) {
    console.error(err);
    return error(res, err.message);
  }
};

exports.getPromotionalCatalogs = async (req, res) => {
  try {
    const { merchantId } = req.query;
    const filter = merchantId ? { merchantId } : {};

    const promoCatalogs = await PromotionalCatalog.find(filter);
    return success(
      res,
      "Promotional catalog list fetched successfully",
      promoCatalogs
    );
  } catch (err) {
    console.error(err);
    return error(res, err.message);
  }
};

exports.getPromotionalCatalogById = async (req, res) => {
  try {
    const { id } = req.params;

    const promoCatalog = await PromotionalCatalog.findById(id);
    if (!promoCatalog) return error(res, "Promotional catalog not found", 404);

    return success(
      res,
      "Promotional catalog fetched successfully",
      promoCatalog
    );
  } catch (err) {
    console.error(err);
    return error(res, err.message);
  }
};

exports.updatePromotionalCatalog = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body };

    const updated = await PromotionalCatalog.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!updated) return error(res, "Promotional catalog not found", 404);

    return success(res, "Promotional catalog updated successfully", updated);
  } catch (err) {
    console.error(err);
    return error(res, err.message);
  }
};

exports.deletePromotionalCatalog = async (req, res) => {
  try {
    const { id } = req.params;

    const deleted = await PromotionalCatalog.findByIdAndDelete(id);
    if (!deleted) return error(res, "Promotional catalog not found", 404);

    return success(res, "Promotional catalog deleted successfully");
  } catch (err) {
    console.error(err);
    return error(res, err.message);
  }
};
