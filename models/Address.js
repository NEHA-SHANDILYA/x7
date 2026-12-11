const mongoose = require("mongoose");

const addressSchema = new mongoose.Schema({
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Customer",
    required: true,
  },
  address_line1: { type: String, default: null },
  address_line2: { type: String, default: null },
  city: { type: String, default: null },
  state: { type: String, default: null },
  country: { type: String, default: null },
  zipCode: { type: String, default: null },
  addressType: { type: String, default: null }, 
  additionalDetails: { type: String, default: null },
  label: { type: String, default: null },
  isDefault: { type: Boolean, default: false },
  coordinates: {
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
  },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Address", addressSchema);
