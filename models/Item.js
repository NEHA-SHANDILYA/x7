// const mongoose = require("mongoose");
// const Schema = mongoose.Schema;

// const itemBaseOptions = { discriminatorKey: "itemType", timestamps: true };

// const itemBaseSchema = new mongoose.Schema(
//   {
//     catalogId: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "Catalog",
//       required: true,
//     },
//     categoryId: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "Category",
//       required: true,
//     },
//     merchantId: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "Merchant",
//       required: true,
//     },
//     promotionalCatalogId: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "Promotional_Catalog",
//       default: null,
//     },
//     name: { type: String, required: true },
//     description: String,
//     basePrice: Number,
//     item_img: String,
//     availability: { type: Boolean, default: true },
//     rating: {
//       type: Number,
//       default: 2.5,
//     },
//     isDeleted: { type: Boolean, default: false },
//   },
//   itemBaseOptions
// );

// const Item = mongoose.model("Item", itemBaseSchema);

// // Restaurant Menu
// const restaurantMenuSchema = new mongoose.Schema({
//   preparationTime: String,
//   foodTypeId: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: "FoodType",
//     required: true,
//   },
//   dishType: { type: String, enum: ["veg", "non-veg"], required: true },
//   itemVariants: [
//     {
//       variantName: String,
//       price: Number,
//     },
//   ],

//   addOns: [
//     {
//       addOnName: String,
//       addOnPrice: Number,
//     },
//   ],
// });

// const RestaurantItem = Item.discriminator(
//   "RestaurantItem",
//   restaurantMenuSchema
// );

// // Pharmacy Menu
// const pharmacyMenuSchema = new mongoose.Schema({
//   stockQuantity: Number,
//   expiryDate: Date,
//   addOns: [
//     {
//       addOnName: String,
//       addOnPrice: Number,
//       addOnImg: String,
//     },
//   ],
// });

// const PharmacyItem = Item.discriminator("PharmacyItem", pharmacyMenuSchema);

// // Grocery Store menu
// const groceryMenuSchema = new mongoose.Schema({
//   brand: String,
//   quantity: String,
//   pcs: Number,
//   expiryDate: Date,
//   addOns: [
//     {
//       addOnName: String,
//       addOnPrice: Number,
//       addOnImg: String,
//     },
//   ],
// });

// const GroceryItem = Item.discriminator("GroceryItem", groceryMenuSchema);

// module.exports = { Item, RestaurantItem, PharmacyItem, GroceryItem };

const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const baseItemFields = {
  catalogId: {
    type: Schema.Types.ObjectId,
    ref: "Catalog",
    required: true,
  },
  categoryId: {
    type: Schema.Types.ObjectId,
    ref: "Category",
    required: true,
  },
  merchantId: {
    type: Schema.Types.ObjectId,
    ref: "Merchant",
    required: true,
  },
  promotionalCatalogId: {
    type: Schema.Types.ObjectId,
    ref: "Promotional_Catalog",
    default: null,
  },
  name: { type: String, required: true },
  description: String,
  basePrice: Number,
  item_img: String,
  availability: { type: Boolean, default: true },
  rating: { type: Number, default: 2.5 },
  isDeleted: { type: Boolean, default: false },
};

const restaurantItemSchema = new Schema(
  {
    ...baseItemFields,

    preparationTime: String,
    foodTypeId: {
      type: Schema.Types.ObjectId,
      ref: "FoodType",
      required: true,
    },
    dishType: {
      type: String,
      enum: ["veg", "non-veg"],
      required: true,
    },

    itemVariants: [
      {
        variantName: String,
        price: Number,
      },
    ],

    addOns: [
      {
        addOnName: String,
        addOnPrice: Number,
      },
    ],
  },
  { timestamps: true }
);

const RestaurantItem = mongoose.model("RestaurantItem", restaurantItemSchema);

const groceryItemSchema = new Schema(
  {
    ...baseItemFields,

    brand: String,
    quantity: String,
    pcs: Number,
    expiryDate: Date,
    addOns: [
      {
        addOnName: String,
        addOnPrice: Number,
        addOnImg: String,
      },
    ],
  },
  { timestamps: true }
);

const GroceryItem = mongoose.model("GroceryItem", groceryItemSchema);

const pharmacyItemSchema = new Schema(
  {
    ...baseItemFields,

    stockQuantity: Number,
    expiryDate: Date,

    addOns: [
      {
        addOnName: String,
        addOnPrice: Number,
        addOnImg: String,
      },
    ],
  },
  { timestamps: true }
);

const PharmacyItem = mongoose.model("PharmacyItem", pharmacyItemSchema);

module.exports = {
  RestaurantItem,
  GroceryItem,
  PharmacyItem,
};
