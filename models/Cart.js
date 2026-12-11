const mongoose = require("mongoose");

const CartSchema = new mongoose.Schema({
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Customer",
    required: true,
  },

  itemId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Item",
    required: true,
  },
  itemType: {
    type: String,
    enum: ["restaurant", "grocery", "pharmacy"],
    required: true,
  },
  itemVariants: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ItemVariant",
    },
  ],

  quantity: {
    type: Number,
    required: true,
    min: 1,
  },

  addons: [
    {
      addonId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Addon",
        required: true,
      },
      quantity: {
        type: Number,
        default: 1,
        min: 1,
      },
    },
  ],

  currency: {
    type: String,
    required: true,
    uppercase: true,
    trim: true,
  },

  basePrice: {
    type: Number,
    required: true,
    min: 0,
  },
  totalPrice: {
    type: Number,
    required: true,
  },

  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Cart", CartSchema);
