const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const WalletSchema = new Schema({
  CustomerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
  balance: { type: Number, default: 0 },
},
  { timestamps: true });


module.exports = mongoose.model('Wallet', WalletSchema);
