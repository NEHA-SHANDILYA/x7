const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const WalletTxSchema = new Schema({
  customerId: { type: Schema.Types.ObjectId, ref: 'Cusomer', required: true },
  type: { type: String },
  amount: { type: Number },
  ref: { type: String },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('WalletTx', WalletTxSchema);
