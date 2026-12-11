const {
    RestaurantItem,
    GroceryItem,
    PharmacyItem,
} = require("../models/Item");

const getItemModelByType = (itemType) => {
    switch (itemType) {
        case "restaurant":
            return RestaurantItem;
        case "grocery":
            return GroceryItem;
        case "pharmacy":
            return PharmacyItem;
        default:
            throw new Error("Invalid itemType");
    }
};

module.exports = getItemModelByType;