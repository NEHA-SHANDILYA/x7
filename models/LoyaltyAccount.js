const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const LoyaltyAccountSchema = new Schema({
  customerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
  points: { type: Number, default: 0 },
  tier: { type: String, default: 'bronze' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('LoyaltyAccount', LoyaltyAccountSchema);
