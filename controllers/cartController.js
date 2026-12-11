const Cart = require("../models/Cart");
const CartItem = require("../models/Cart");
const Customer = require("../models/Customer");
const { Item } = require("../models/Item");
const paginate = require("../services/paginationService");
const getItemAndMerchant = require("../utils/getItemAndMerchant");
const getItemModelByType = require("../utils/getItemModelByType");
const { success, error } = require("../utils/response");
const { ObjectId } = require("mongoose").Types;

exports.addCartItem = async (req, res) => {
  try {
    const {
      customerId,
      itemId,
      itemType,
      itemVariants,
      addons,
      quantity,
      currency,
      basePrice,
      totalPrice,
    } = req.body;

    if (
      !customerId ||
      !itemId ||
      !quantity ||
      !currency ||
      !basePrice ||
      !totalPrice ||
      !itemType
    ) {
      return error(res, "Please fill all required fields", 400);
    }

    if (itemType === "restaurant" && !itemVariants) {
      return error(res, "itemVariants is required for restaurant", 400);
    }

    const itemData = await getItemAndMerchant(itemId, itemType);
    if (!itemData) {
      return error(res, "Item not found", 404);
    }

    const { merchantId } = itemData;

    const existingCartItems = await CartItem.find({ customerId });

    if (existingCartItems.length > 0) {
      const existingItem = existingCartItems[0];

      const existingItemData = await getItemAndMerchant(
        existingItem.itemId,
        existingItem.itemType
      );

      if (
        existingItemData &&
        existingItemData.merchantId.toString() !== merchantId.toString()
      ) {
        return error(
          res,
          "Your cart contains items from another merchant. Please clear your cart before adding items from a different merchant.",
          409
        );
      }
    }

    const alreadyExists = await CartItem.findOne({
      customerId,
      itemId,
      itemType,
    });

    if (alreadyExists) {
      return error(res, "Item already in cart", 409);
    }

    const cartItem = new CartItem({
      customerId,
      itemId,
      itemType,
      itemVariants: itemVariants || [],
      addons: addons || [],
      quantity,
      currency,
      basePrice,
      totalPrice,
    });

    await cartItem.save();

    return success(res, "Cart item added successfully", cartItem, 201);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.getCartItemById = async (req, res) => {
  try {
    const cartId = req.params.id;

    if (!ObjectId.isValid(cartId)) {
      return error(res, "Invalid cart item id", 400);
    }

    const pipeline = [
      {
        $match: {
          _id: new ObjectId(cartId),
        },
      },

      {
        $lookup: {
          from: "customers",
          localField: "customerId",
          foreignField: "_id",
          as: "customer",
        },
      },
      { $unwind: "$customer" },

      {
        $lookup: {
          from: "restaurantitems",
          localField: "itemId",
          foreignField: "_id",
          as: "restaurantItem",
        },
      },
      {
        $lookup: {
          from: "groceryitems",
          localField: "itemId",
          foreignField: "_id",
          as: "groceryItem",
        },
      },
      {
        $lookup: {
          from: "pharmacyitems",
          localField: "itemId",
          foreignField: "_id",
          as: "pharmacyItem",
        },
      },
      {
        $addFields: {
          item: {
            $switch: {
              branches: [
                {
                  case: { $eq: ["$itemType", "restaurant"] },
                  then: { $arrayElemAt: ["$restaurantItem", 0] },
                },
                {
                  case: { $eq: ["$itemType", "grocery"] },
                  then: { $arrayElemAt: ["$groceryItem", 0] },
                },
                {
                  case: { $eq: ["$itemType", "pharmacy"] },
                  then: { $arrayElemAt: ["$pharmacyItem", 0] },
                },
              ],
              default: null,
            },
          },
        },
      },
      {
        $addFields: {
          addons: {
            $filter: {
              input: {
                $map: {
                  input: "$addons",
                  as: "cartAddon",
                  in: {
                    $let: {
                      vars: {
                        matchedAddon: {
                          $arrayElemAt: [
                            {
                              $filter: {
                                input: "$item.addOns",
                                as: "itemAddon",
                                cond: {
                                  $eq: [
                                    "$$itemAddon._id",
                                    "$$cartAddon.addonId",
                                  ],
                                },
                              },
                            },
                            0,
                          ],
                        },
                      },
                      in: {
                        _id: "$$matchedAddon._id",
                        name: "$$matchedAddon.addOnName",
                        price: "$$matchedAddon.addOnPrice",
                        quantity: "$$cartAddon.quantity",
                      },
                    },
                  },
                },
              },
              as: "addon",
              cond: { $ne: ["$$addon._id", null] },
            },
          },
        },
      },
      {
        $addFields: {
          variants: {
            $cond: [
              { $eq: ["$itemType", "restaurant"] },
              {
                $filter: {
                  input: "$item.itemVariants",
                  as: "variant",
                  cond: { $in: ["$$variant._id", "$itemVariants"] },
                },
              },
              [],
            ],
          },
        },
      },
      {
        $project: {
          _id: 1,
          itemType: 1,
          itemId: 1,
          quantity: 1,
          basePrice: 1,
          totalPrice: 1,
          currency: 1,
          createdAt: 1,

          customerName: {
            $concat: [
              { $ifNull: ["$customer.firstName", ""] },
              " ",
              { $ifNull: ["$customer.lastName", ""] },
            ],
          },
          merchantId: "$item.merchantId",
          itemName: "$item.name",
          item_img: "$item.item_img",

          addons: 1,
          variants: 1,
        },
      },
    ];

    const result = await CartItem.aggregate(pipeline);

    if (!result.length) {
      return error(res, "Cart item not found", 404);
    }

    return success(res, "Cart item fetched successfully", result[0]);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.updateCartItemById = async (req, res) => {
  try {
    const id = req.params.id;
    const { page, limit } = req.query;

    const updateData = { ...req.body };

    if (req.body.addons) {
      const cart = await CartItem.findById(id);
      if (!cart) return error(res, "Cart item not found", 404);

      const incomingAddons = Array.isArray(req.body.addons)
        ? req.body.addons
        : [req.body.addons];

      incomingAddons.forEach((newAddon) => {
        const index = cart.addons.findIndex(
          (a) => a.addonId.toString() === newAddon.addonId
        );

        if (index !== -1) {
          cart.addons[index].quantity = newAddon.quantity;
        } else {
          cart.addons.push(newAddon);
        }
      });
      updateData.addons = cart.addons;
    }

   const updated = await CartItem.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });
    if (!updated) return error(res, "Cart item not found", 404);

    const pipeline = [
      { $match: { _id: new ObjectId(id) } },

      {
        $lookup: {
          from: "customers",
          localField: "customerId",
          foreignField: "_id",
          as: "customer",
        },
      },
      { $unwind: "$customer" },

      {
        $lookup: {
          from: "restaurantitems",
          localField: "itemId",
          foreignField: "_id",
          as: "restaurantItem",
        },
      },
      {
        $lookup: {
          from: "groceryitems",
          localField: "itemId",
          foreignField: "_id",
          as: "groceryItem",
        },
      },
      {
        $lookup: {
          from: "pharmacyitems",
          localField: "itemId",
          foreignField: "_id",
          as: "pharmacyItem",
        },
      },
      {
        $addFields: {
          item: {
            $switch: {
              branches: [
                {
                  case: { $eq: ["$itemType", "restaurant"] },
                  then: { $arrayElemAt: ["$restaurantItem", 0] },
                },
                {
                  case: { $eq: ["$itemType", "grocery"] },
                  then: { $arrayElemAt: ["$groceryItem", 0] },
                },
                {
                  case: { $eq: ["$itemType", "pharmacy"] },
                  then: { $arrayElemAt: ["$pharmacyItem", 0] },
                },
              ],
              default: null,
            },
          },
        },
      },
      {
        $addFields: {
          addons: {
            $filter: {
              input: {
                $map: {
                  input: "$addons",
                  as: "cartAddon",
                  in: {
                    $let: {
                      vars: {
                        matchedAddon: {
                          $arrayElemAt: [
                            {
                              $filter: {
                                input: "$item.addOns",
                                as: "itemAddon",
                                cond: {
                                  $eq: [
                                    "$$itemAddon._id",
                                    "$$cartAddon.addonId",
                                  ],
                                },
                              },
                            },
                            0,
                          ],
                        },
                      },
                      in: {
                        _id: "$$matchedAddon._id",
                        name: "$$matchedAddon.addOnName",
                        price: "$$matchedAddon.addOnPrice",
                        quantity: "$$cartAddon.quantity",
                      },
                    },
                  },
                },
              },
              as: "addon",
              cond: { $ne: ["$$addon._id", null] },
            },
          },
        },
      },
      {
        $addFields: {
          variants: {
            $cond: [
              { $eq: ["$itemType", "restaurant"] },
              {
                $filter: {
                  input: "$item.itemVariants",
                  as: "variant",
                  cond: { $in: ["$$variant._id", "$itemVariants"] },
                },
              },
              [],
            ],
          },
        },
      },
      {
        $project: {
          _id: 1,
          itemType: 1,
          quantity: 1,
          basePrice: 1,
          totalPrice: 1,
          currency: 1,
          createdAt: 1,

          customerName: {
            $concat: [
              { $ifNull: ["$customer.firstName", ""] },
              " ",
              { $ifNull: ["$customer.lastName", ""] },
            ],
          },
          merchantId: "$item.merchantId",
          itemName: "$item.name",
          item_img: "$item.item_img",

          addons: 1,
          variants: 1,
        },
      },
    ];
    const result = await paginate(
      CartItem,
      {},
      { page, limit, pipeline },
      true
    );

    return success(res, "Cart item updated successfully", result || null);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.deleteAllCartItems = async (req, res) => {
  try {
    const { customerId } = req.params;

    if (!customerId) {
      return error(res, "customerId is required", 400);
    }
    const deleteResult = await CartItem.deleteMany({ customerId });
    return success(
      res,
      `All cart items removed successfully for customer ${customerId}`,
      { deletedCount: deleteResult.deletedCount }
    );
  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.deleteCartItemById = async (req, res) => {
  try {
    const cartItem = await CartItem.findByIdAndDelete(req.params.id);

    if (!cartItem) {
      return error(res, "Cart item not found", 404);
    }

    return success(res, "Cart item removed successfully");
  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.getAllCartItems = async (req, res) => {
  try {
    const { customerId, itemId, itemType, page, limit } = req.query;

    const matchStage = {};
    if (customerId) matchStage.customerId = new ObjectId(customerId);
    if (itemId) matchStage.itemId = new ObjectId(itemId);
    if (itemType) matchStage.itemType = itemType;

    const pipeline = [
      { $match: matchStage },

      {
        $lookup: {
          from: "customers",
          localField: "customerId",
          foreignField: "_id",
          as: "customer",
        },
      },
      { $unwind: "$customer" },

      {
        $lookup: {
          from: "restaurantitems",
          localField: "itemId",
          foreignField: "_id",
          as: "restaurantItem",
        },
      },
      {
        $lookup: {
          from: "groceryitems",
          localField: "itemId",
          foreignField: "_id",
          as: "groceryItem",
        },
      },
      {
        $lookup: {
          from: "pharmacyitems",
          localField: "itemId",
          foreignField: "_id",
          as: "pharmacyItem",
        },
      },
      {
        $addFields: {
          item: {
            $switch: {
              branches: [
                {
                  case: { $eq: ["$itemType", "restaurant"] },
                  then: { $arrayElemAt: ["$restaurantItem", 0] },
                },
                {
                  case: { $eq: ["$itemType", "grocery"] },
                  then: { $arrayElemAt: ["$groceryItem", 0] },
                },
                {
                  case: { $eq: ["$itemType", "pharmacy"] },
                  then: { $arrayElemAt: ["$pharmacyItem", 0] },
                },
              ],
              default: null,
            },
          },
        },
      },
      {
        $addFields: {
          addons: {
            $filter: {
              input: {
                $map: {
                  input: "$addons",
                  as: "cartAddon",
                  in: {
                    $let: {
                      vars: {
                        matchedAddon: {
                          $arrayElemAt: [
                            {
                              $filter: {
                                input: "$item.addOns",
                                as: "itemAddon",
                                cond: {
                                  $eq: [
                                    "$$itemAddon._id",
                                    "$$cartAddon.addonId",
                                  ],
                                },
                              },
                            },
                            0,
                          ],
                        },
                      },
                      in: {
                        _id: "$$matchedAddon._id",
                        name: "$$matchedAddon.addOnName",
                        price: "$$matchedAddon.addOnPrice",
                        quantity: "$$cartAddon.quantity",
                      },
                    },
                  },
                },
              },
              as: "addon",
              cond: { $ne: ["$$addon._id", null] },
            },
          },
        },
      },
      {
        $addFields: {
          variants: {
            $cond: [
              { $eq: ["$itemType", "restaurant"] },
              {
                $filter: {
                  input: "$item.itemVariants",
                  as: "variant",
                  cond: { $in: ["$$variant._id", "$itemVariants"] },
                },
              },
              [],
            ],
          },
        },
      },
      {
        $project: {
          _id: 1,
          itemType: 1,
          itemId: 1,
          quantity: 1,
          basePrice: 1,
          totalPrice: 1,
          currency: 1,
          createdAt: 1,

          customerName: {
            $concat: [
              { $ifNull: ["$customer.firstName", ""] },
              " ",
              { $ifNull: ["$customer.lastName", ""] },
            ],
          },
          merchantId: "$item.merchantId",
          itemName: "$item.name",
          item_img: "$item.item_img",

          addons: 1,
          variants: 1,
        },
      },
    ];

    const result = await paginate(
      CartItem,
      {},
      { page, limit, pipeline },
      true
    );

    return success(res, "Cart items fetched successfully", result);
  } catch (err) {
    return error(res, err.message, 500);
  }
};
