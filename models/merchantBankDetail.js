const mongoose = require("mongoose");

const merchantBankDetailSchema = new mongoose.Schema({
  merchantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Merchant",
    required: true,
    index: true,
  },

  holderName: {
    type: String,
    required: true,
  },

  bankName: {
    type: String,
    required: true,
  },

  accountNumber: {
    type: String,
    required: true,
  },

  ifscCode: {
    type: String,
    required: true,
  },

  swiftBicCode: {
    type: String,
  },

  bankProofUrl: {
    type: String,
  },

  isPrimary: {
    type: Boolean,
    default: false,
  },

  isVerified: {
    type: Boolean,
    default: false,
  },

  isDeleted: {
    type: Boolean,
    default: false,
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model(
  "Merchant_BankDetail",
  merchantBankDetailSchema
);
