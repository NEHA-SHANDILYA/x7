const mongoose = require("mongoose");

const SearchLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: false,
  },
  searchText: { type: String, required: true }, // what user typed
  //   searchType: {
  //     type: String,
  //     enum: ["ITEM", "MERCHANT"],
  //     required: true
  //   },
  itemId: { type: mongoose.Schema.Types.ObjectId, ref: "Item" },
  merchantId: { type: mongoose.Schema.Types.ObjectId, ref: "Merchant" },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("SearchLog", SearchLogSchema);
