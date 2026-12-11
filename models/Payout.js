const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const PayoutSchema = new Schema({
  merchantId: { type: Schema.Types.ObjectId, ref: 'Merchant' },
  driverId: { type: Schema.Types.ObjectId, ref: 'Driver' },
  period: { type: String },
  amount: { type: Number, required: true },
  status: { type: String, default: 'pending' },
  bankRef: { type: String },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Payout', PayoutSchema);
