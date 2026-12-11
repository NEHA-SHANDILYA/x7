const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const PromoSchema = new Schema({
  code: { type: String, required: true },
  rulesJSON: { type: Schema.Types.Mixed },
  startsAt: { type: Date },
  endsAt: { type: Date },
  budget: { type: Number, default: 0 },
  usageCount: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Promo', PromoSchema);
