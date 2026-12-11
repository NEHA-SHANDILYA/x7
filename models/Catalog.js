const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const catalogSchema = new Schema({
  merchantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Merchant",
    required: true,
  },
    categoryId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Category",
  },
  catalogName: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Catalog", catalogSchema);
