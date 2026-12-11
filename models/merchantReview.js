const mongoose = require("mongoose");

const reviewItemSchema = new mongoose.Schema(
  {
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    }
  },
  { _id: false }
);

const merchantReviewSchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      unique: true // ONE review per order
    },

    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },

    merchantId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },

    itemType: {
      type: String,
      enum: ["restaurant", "grocery", "pharmacy"],
      required: true
    },

    items: {
      type: [reviewItemSchema],
      required: true
    },

    review: {
      type: String,
      trim: true
    },

  created_at: {
    type: Date,
    default: Date.now
  }
  },
  
);

module.exports = mongoose.model("Merchant_Review", merchantReviewSchema);
