const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const LoyaltyTxSchema = new Schema({
  customerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
  points: { type: Number },
  reason: { type: String },
  orderId: { type: Schema.Types.ObjectId, ref: 'Order' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('LoyaltyTx', LoyaltyTxSchema);
