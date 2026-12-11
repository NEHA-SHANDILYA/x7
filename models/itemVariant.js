const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const ItemVariantSchema = new Schema({
  itemId: { type: Schema.Types.ObjectId, ref: 'Item', required: true },
  name: { type: String, required: true },
  deltaPrice: { type: Number, default: 0 },
  sku: { type: String, required: true, unique: true },
  stockQty: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('ItemVariant', ItemVariantSchema);
