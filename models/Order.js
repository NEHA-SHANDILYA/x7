const mongoose = require("mongoose");
const Schema = mongoose.Schema;

/* -------------------- ORDER ITEM -------------------- */
const OrderItemSchema = new Schema(
  {
    itemId: {
      type: Schema.Types.ObjectId,
      ref: "Item",
      required: true,
    },

    itemType: {
      type: String,
      enum: ["restaurant", "grocery", "pharmacy"],
      required: true,
    },
    selectedVariant: {
      variantId: {
        type: Schema.Types.ObjectId,
      },
      variantPrice: {
        type: Number,
      },
    },

    selectedAddOns: [
      {
        addOnId: {
          type: Schema.Types.ObjectId,
        },
        addOnPrice: {
          type: Number,
        },
        quantity: {
          type: Number,
          default: 1,
        },
      },
    ],

    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    unitPrice: {
      type: Number,
    },
    totalPrice: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: "USD",
    },
  },
  { _id: false }
);

/* -------------------- FEES -------------------- */
const FeeSchema = new Schema(
  {
    type: {
      type: String,
      enum: ["delivery", "service", "other"],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

/* -------------------- TIMELINE -------------------- */
const TimelineEventSchema = new Schema(
  {
    status: {
      type: String,
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

/* -------------------- SINGLE MERCHANT ORDER -------------------- */
const MerchantOrderSchema = new Schema({
  merchantId: {
    type: Schema.Types.ObjectId,
    ref: "Merchant",
    required: true,
  },

  status: {
    type: String,
    enum: [
      "pending",
      "confirmed",
      "preparing",
      "ready",
      "at_restaurant",
      "picked_up",
      "reached_drop",
      "delivered",
      "cancelled",
    ],
    default: "pending",
  },

  currency: {
    type: String,
    default: "USD",
  },

  items: {
    type: [OrderItemSchema],
    required: true,
  },

  fees: {
    type: [FeeSchema],
    default: [],
  },

  tip: {
    type: Number,
    default: 0,
    min: 0,
  },

  tax: {
    type: Number,
    default: 0,
    min: 0,
  },

  subtotal: {
    type: Number,
    default: 0,
  },

  totalAmount: {
    type: Number,
    default: 0,
  },

  timeline: {
    type: [TimelineEventSchema],
    default: [],
  },

  deliveryAddressId: {
    type: Schema.Types.ObjectId,
    ref: "Address",
  },

  instructions: {
    type: String,
    trim: true,
  },

  rating: {
    type: Number,
    default: 2.5,
    min: 1,
    max: 5,
  },
});

/* -------------------- ROOT ORDER -------------------- */
const OrderSchema = new Schema(
  {
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },

    customerId: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },

    orders: {
      type: [MerchantOrderSchema],
      required: true,
    },
    paymentMethod: {
      type: String,
      enum: ["card", "wallet", "cash", "apple_pay", "google_pay"],
      default: null,
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },
    orderType: {
      type: String,
      enum: ["pickup", "delivery"],
      required: true,
    },
    driverId: {
      type: Schema.Types.ObjectId,
      ref: "Driver",
      default: null,
    },
    deliveryOtp: {
      code: String,
      expiresAt: Date,
      verified: { type: Boolean, default: false }
    },
    ratings: {
      driverToCustomer: {
        rating: {
          type: Number,
          min: 1,
          max: 5
        },
        ratedAt: {
          type: Date
        }
      },
      customerToDriver: {
        rating: {
          type: Number,
          min: 1,
          max: 5
        },
        ratedAt: {
          type: Date
        }
      }
    },

    assignedAt: {
      type: Date,
      default: null,
    },
    cancelledBy: { type: String },
    cancelReason: { type: String },
    cancelledAt: {
      type: Date,
      default: null,
    },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Order", OrderSchema);
