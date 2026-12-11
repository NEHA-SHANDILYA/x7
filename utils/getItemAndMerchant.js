const { RestaurantItem, GroceryItem, PharmacyItem } = require("../models/Item");

const getItemAndMerchant = async (itemId, itemType) => {
  let item;

  if (itemType === "restaurant") {
    item = await RestaurantItem.findById(itemId);
  } else if (itemType === "grocery") {
    item = await GroceryItem.findById(itemId);
  } else if (itemType === "pharmacy") {
    item = await PharmacyItem.findById(itemId);
  }

  if (!item) return null;

  return {
    item,
    merchantId: item.merchantId.toString(),
  };
};

module.exports = getItemAndMerchant;
