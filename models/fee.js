const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const feeSchema = new Schema(
  {
    distanceRange: {
      type: String, // e.g. "0-5 km"
      required: true,
    },

    deliveryFee: {
      type: Number,
      required: true,
    },

    serviceFee: {
      type: Number,
      required: true,
    },

    tax: {
      type: Number,
      required: true,
    },

    currency: {
      type: String,
      default: "AWG",
    },
  },
  { timestamps: true }
);

const Fee = mongoose.model("Fee", feeSchema);

module.exports = { Fee };
