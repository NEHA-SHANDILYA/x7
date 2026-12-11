const mongoose = require("mongoose");

const DriverReviewSchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },

    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true
    },

    // Driver being reviewed
    driverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Driver",
      required: true
    },

    rating: {
      type: Number,
      required: true
    },

    review: {
      type: String,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

/* -------------------------------------------------------
   One review per order
-------------------------------------------------------- */
DriverReviewSchema.index(
  { orderId: 1 },
  { unique: true }
);

module.exports = mongoose.model("Driver_Review", DriverReviewSchema);
