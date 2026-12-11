// const {
//   Item,
//   RestaurantItem,
//   PharmacyItem,
//   GroceryItem,
// } = require("../models/Item");
// const Category = require("../models/Category");
// const Catalog = require("../models/Catalog");
// const Merchant = require("../models/Merchant");
// const { success, error } = require("../utils/response");
// const paginate = require("../services/paginationService");
// const { FoodType } = require("../models/foodType");
// const { ObjectId } = require("mongoose").Types;

// const formatItemResponse = async (itemOrItems) => {
//   if (!itemOrItems) return null;
//   const items = Array.isArray(itemOrItems) ? itemOrItems : [itemOrItems];
//   const formattedItems = await Promise.all(
//     items.map(async (item) => {
//       const [category, merchant, catalog, foodType] = await Promise.all([
//         Category.findById(item.categoryId).select("name").lean(),
//         Merchant.findById(item.merchantId).select(" ownerName").lean(),
//         Catalog.findById(item.catalogId).select("catalogName").lean(),
//         FoodType.findById(item.foodTypeId).select("foodType").lean(),
//       ]);

//       return {
//         ...item,
//         categoryName: category?.name || null,
//         merchantName: merchant?.ownerName || null,
//         catalogName: catalog?.catalogName || null,
//         foodType: foodType?.foodType || null,
//         categoryId: item?.categoryId || null,
//         merchantId: item?.merchantId || null,
//         catalogId: item?.catalogId || null,
//       };
//     })
//   );

//   return Array.isArray(itemOrItems) ? formattedItems : formattedItems[0];
// };

// exports.addItem = async (req, res) => {
//   try {
//     const { itemType, categoryId, catalogId, merchantId, name, basePrice } =
//       req.body;

//     if (
//       !itemType ||
//       !categoryId ||
//       !catalogId ||
//       !merchantId ||
//       !name ||
//       !basePrice
//     ) {
//       return error(
//         res,
//         "itemType, categoryId, catalogId, merchantId, name, foodTypeId, and basePrice are required",
//         400
//       );
//     }

//     const allowedItemTypes = ["RestaurantItem", "PharmacyItem", "GroceryItem"];
//     if (!allowedItemTypes.includes(itemType)) {
//       return error(
//         res,
//         `Invalid itemType. Must be one of: ${allowedItemTypes.join(", ")}`,
//         400
//       );
//     }

//     const existingItem = await Item.findOne({
//       name: name.trim(),
//       merchantId,
//       categoryId,
//       catalogId,
//     });

//     if (existingItem) {
//       return error(
//         res,
//         "An item with the same name already exists for this merchant, category, and catalog.",
//         409
//       );
//     }

//     let Model;
//     switch (itemType) {
//       case "RestaurantItem":
//         Model = RestaurantItem;
//         break;

//       case "PharmacyItem":
//         Model = PharmacyItem;
//         break;

//       case "GroceryItem":
//         Model = GroceryItem;
//         break;
//     }

//     const item = new Model({ ...req.body });
//     await item.save();

//     return success(res, "Item added successfully", item, 201);
//   } catch (err) {
//     return error(res, err.message, 500);
//   }
// };

// exports.getAllItems = async (req, res) => {
//   try {
//     const { categoryId, catalogId, merchantId, foodTypeId, name, itemType, page, limit } =
//       req.query;

//     const filter = {
//       isDeleted: false,
//     };

//     if (categoryId) filter.categoryId = categoryId;
//     if (catalogId) filter.catalogId = catalogId;
//     if (merchantId) filter.merchantId = merchantId;
//     if (foodTypeId) filter.foodTypeId = new ObjectId(foodTypeId);
//     if (itemType) filter.itemType = itemType;
//     if (name) filter.name = { $regex: name, $options: "i" };

//     const { pagination, list } = await paginate(Item, filter, {
//       page,
//       limit,
//       sort: { createdAt: -1 },
//     });

//     const formatted = await formatItemResponse(list);

//     return success(res, "Items fetched successfully", {
//       pagination,
//       list: formatted,
//     });
//   } catch (err) {
//     return error(res, err.message, 500);
//   }
// };

// exports.getItemsByCatalog = async (req, res) => {
//   try {
//     const { catalogId } = req.params;
//     if (!catalogId) return error(res, "catalogId is required", 400);

//     const items = await Item.find({ catalogId }).lean();

//     const formatted = await formatItemResponse(items);
//     return success(res, "Items fetched successfully", formatted);
//   } catch (err) {
//     return error(res, err.message, 500);
//   }
// };

// exports.getItemById = async (req, res) => {
//   try {
//     const item = await Item.findById(req.params.id).lean();
//     if (!item) return error(res, "Item not found", 404);

//     const formatted = await formatItemResponse(item);
//     return success(res, "Item fetched successfully", formatted);
//   } catch (err) {
//     return error(res, err.message, 500);
//   }
// };

// exports.updateItemById = async (req, res) => {
//   try {
//     const itemType = req.body.itemType || "Item";

//     let Model;
//     switch (itemType) {
//       case "RestaurantItem":
//         Model = RestaurantItem;
//         break;
//       case "PharmacyItem":
//         Model = PharmacyItem;
//         break;
//       case "GroceryItem":
//         Model = GroceryItem;
//         break;
//       default:
//         Model = Item;
//     }

//     const item = await Model.findByIdAndUpdate(
//       req.params.id,
//       { $set: req.body },
//       { new: true, runValidators: true }
//     ).lean();

//     if (!item) return error(res, "Item not found", 404);

//     const formatted = await formatItemResponse(item);
//     return success(res, "Item updated successfully", formatted);
//   } catch (err) {
//     return error(res, err.message, 500);
//   }
// };

// exports.deleteItemsByIds = async (req, res) => {
//   try {
//     let { ids } = req.body;

//     if (!ids || (Array.isArray(ids) && ids.length === 0))
//       return error(res, "No item IDs provided", 400);

//     if (!Array.isArray(ids)) ids = [ids];

//     const items = await Item.find({
//       _id: { $in: ids },
//       isDeleted: { $ne: true },
//     });
//     if (items.length === 0)
//       return error(res, "No items found for given IDs", 404);

//     await Item.updateMany({ _id: { $in: ids } }, { $set: { isDeleted: true } });

//     return success(res, `${items.length} item(s) marked as deleted`);
//   } catch (err) {
//     return error(res, err.message, 500);
//   }
// };

// exports.getItemVariantsById = async (req, res) => {
//   try {
//     const { itemId } = req.params;

//     if (!itemId) return error(res, "itemId is required", 400);

//     const item = await Item.findById(itemId).lean();
//     if (!item) return error(res, "Item not found", 404);

//     let variants = [];

//     switch (item.itemType) {
//       case "RestaurantItem":
//         variants = item.itemVariants || [];
//         break;
//       case "PharmacyItem":
//         variants = item.addOns || [];
//         break;
//       case "GroceryItem":
//         variants = item.addOns || [];
//         break;
//       default:
//         variants = [];
//     }

//     return success(res, "Item variants fetched successfully", variants);
//   } catch (err) {
//     return error(res, err.message, 500);
//   }
// };
