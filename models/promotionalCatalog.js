const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const promotionalCatalog = new Schema({
  merchantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Merchant",
    required: true,
  },
  promotionalCatalogName: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },

  // New field → default = createdAt + 7 days
  expiresOn: {
    type: Date,
    default: function () {
      return new Date(this.createdAt.getTime() + 7 * 24 * 60 * 60 * 1000);
    },
  },
});

module.exports = mongoose.model("Promotional_Catalog", promotionalCatalog);
