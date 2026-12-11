const mongoose = require('mongoose');

const customerCardSchema = new mongoose.Schema(
  {
    cardNumber: {
      type: String,
      required: true,
      trim: true,
      minlength: 12,
      maxlength: 19, // Visa, MasterCard, Amex etc.
    },
    firstName: {
      type: String,
      required: true,
      trim: true,
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
    },
    expiration: {
      type: String,
      required: true,
      match: /^(0[1-9]|1[0-2])\/\d{2}$/, // format MM/YY
    },
    securityCode: {
      type: String,
      required: true,
      minlength: 3,
      maxlength: 4, // CVV/CVC (3 for Visa/MasterCard, 4 for Amex)
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
    },
    createdAt: { type: Date, default: Date.now }
  });

module.exports = mongoose.model('CustomerCard', customerCardSchema);
