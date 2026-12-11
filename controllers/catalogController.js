const Catalog = require("../models/Catalog");
const { success, error } = require("../utils/response");

exports.createCatalog = async (req, res) => {
  try {
    const { merchantId, categoryId, catalogName } = req.body;

    if (!merchantId || !catalogName) {
      return error(res, "merchantId and catalogName are required", 400);
    }

    // Check duplicate per merchant + category + name
    const existing = await Catalog.findOne({
      merchantId,
      categoryId: categoryId || null,
      catalogName,
    });

    if (existing) {
      return error(
        res,
        "Catalog with this name already exists for the merchant in this category",
        400,
      );
    }

    const catalog = await Catalog.create({
      merchantId,
      categoryId,
      catalogName,
    });

    return success(res, "Catalog created successfully", catalog, 201);
  } catch (err) {
    console.error(err);
    return error(res, err.message);
  }
};

exports.getCatalogs = async (req, res) => {
  try {
    const { merchantId, categoryId } = req.query;

    const filter = {};
    if (merchantId) filter.merchantId = merchantId;
    if (categoryId) filter.categoryId = categoryId;

    const catalogs = await Catalog.find(filter);

    return success(res, "Catalog list fetched successfully", catalogs);
  } catch (err) {
    console.error(err);
    return error(res, err.message);
  }
};

exports.getCatalogById = async (req, res) => {
  try {
    const { id } = req.params;

    const catalog = await Catalog.findById(id);

    if (!catalog) return error(res, "Catalog not found", 404);

    return success(res, "Catalog fetched successfully", catalog);
  } catch (err) {
    console.error(err);
    return error(res, err.message);
  }
};

exports.updateCatalog = async (req, res) => {
  try {
    const { id } = req.params;

    const updated = await Catalog.findByIdAndUpdate(
      id,
      { ...req.body },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!updated) return error(res, "Catalog not found", 404);

    return success(res, "Catalog updated successfully", updated);
  } catch (err) {
    console.error(err);
    return error(res, err.message);
  }
};

exports.deleteCatalog = async (req, res) => {
  try {
    const { id } = req.params;

    const deleted = await Catalog.findByIdAndDelete(id);
    if (!deleted) return error(res, "Catalog not found", 404);

    return success(res, "Catalog deleted successfully");
  } catch (err) {
    console.error(err);
    return error(res, err.message);
  }
};
