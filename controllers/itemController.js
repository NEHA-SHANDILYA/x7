const { RestaurantItem, PharmacyItem, GroceryItem } = require("../models/Item");

const Category = require("../models/Category");
const Catalog = require("../models/Catalog");
const Merchant = require("../models/Merchant");
const { FoodType } = require("../models/foodType");

const { success, error } = require("../utils/response");
const paginate = require("../services/paginationService");
const { ObjectId } = require("mongoose").Types;

const getItemModel = (itemType) => {
  switch (itemType) {
    case "restaurant":
      return RestaurantItem;
    case "pharmacy":
      return PharmacyItem;
    case "grocery":
      return GroceryItem;
    default:
      return null;
  }
};
const formatItemResponse = async (items) => {
  if (!items) return null;
  if (!Array.isArray(items)) items = [items];

  return Promise.all(
    items.map(async (item) => {
      const [category, merchant, catalog, foodType] = await Promise.all([
        Category.findById(item.categoryId).select("name").lean(),
        Merchant.findById(item.merchantId).select("ownerName").lean(),
        Catalog.findById(item.catalogId).select("catalogName").lean(),
        item.foodTypeId
          ? FoodType.findById(item.foodTypeId).select("foodType").lean()
          : null,
      ]);

      return {
        ...item,
        categoryName: category?.name || null,
        merchantName: merchant?.ownerName || null,
        catalogName: catalog?.catalogName || null,
        foodType: foodType?.foodType || null,
      };
    })
  );
};

exports.addItem = async (req, res) => {
  try {
    const { itemType, name, categoryId, catalogId, merchantId } = req.body;

    if (!itemType || !name || !categoryId || !merchantId) {
      return error(res, "Required fields missing", 400);
    }

    const Model = getItemModel(itemType);
    if (!Model) return error(res, "Invalid itemType", 400);

    const exists = await Model.findOne({
      name: name.trim(),
      categoryId,
      catalogId,
      merchantId,
      isDeleted: false,
    });

    if (exists) return error(res, "Item already exists", 409);

    const item = await Model.create(req.body);
    return success(res, "Item added successfully", item, 201);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.getAllItems = async (req, res) => {
  try {
    const {
      itemType,
      page,
      limit,
      name,
      categoryId,
      catalogId,
      promotionalCatalogId,
      merchantId,
    } = req.query;

    const Model = getItemModel(itemType);
    if (!Model) return error(res, "itemType is required", 400);

    const filter = { isDeleted: false };

    if (name) filter.name = { $regex: name, $options: "i" };
    if (categoryId) filter.categoryId = categoryId;
    if (catalogId) filter.catalogId = catalogId;
    if (promotionalCatalogId)
      filter.promotionalCatalogId = promotionalCatalogId;
    if (merchantId) filter.merchantId = merchantId;

    const { pagination, list } = await paginate(Model, filter, {
      page,
      limit,
      sort: { createdAt: -1 },
    });

    const formatted = await formatItemResponse(list);
    return success(res, "Items fetched", { pagination, list: formatted });
  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.getItemById = async (req, res) => {
  try {
    const { itemType } = req.query;
    const Model = getItemModel(itemType);

    if (!Model) return error(res, "itemType required", 400);

    const item = await Model.findById(req.params.id).lean();
    if (!item) return error(res, "Item not found", 404);

    const formatted = await formatItemResponse(item);
    return success(res, "Item fetched", formatted[0]);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.updateItemById = async (req, res) => {
  try {
    const { itemType } = req.body;
    const Model = getItemModel(itemType);

    if (!Model) return error(res, "Invalid itemType", 400);

    const item = await Model.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    ).lean();

    if (!item) return error(res, "Item not found", 404);

    const formatted = await formatItemResponse(item);
    return success(res, "Item updated", formatted[0]);
  } catch (err) {
    return error(res, err.message, 500);
  }
};
exports.deleteItemsByIds = async (req, res) => {
  try {
    const { itemType, ids } = req.body;
    const Model = getItemModel(itemType);

    if (!Model || !ids?.length)
      return error(res, "itemType and ids required", 400);

    const result = await Model.updateMany(
      { _id: { $in: ids } },
      { $set: { isDeleted: true } }
    );

    return success(res, `${result.modifiedCount} items deleted`);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.getItemVariantsById = async (req, res) => {
  try {
    const { itemType } = req.query;
    const Model = getItemModel(itemType);

    if (!Model) return error(res, "itemType required", 400);

    const item = await Model.findById(req.params.itemId).lean();
    if (!item) return error(res, "Item not found", 404);

    const data = itemType === "restaurant" ? item.itemVariants : item.addOns;

    return success(res, "Fetched successfully", data || []);
  } catch (err) {
    return error(res, err.message, 500);
  }
};
