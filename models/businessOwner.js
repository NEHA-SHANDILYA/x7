const mongoose = require("mongoose");

const merchantAccountSchema = new mongoose.Schema({
  ownerName: { type: String, default: null },
  email: { type: String, default: null },
  phone: { type: String, default: null },

  socialId: { type: String, default: null },
  signupType: { type: String, default: null },

  isEmailVerified: { type: Boolean, default: false },
  isPhoneVerified: { type: Boolean, default: false },

  otp: String,
  otpExpiry: Date,

  fcmToken: { type: String, default: null },
  token: { type: String, default: null },
  socketId: { type: String, default: null },

  isDeleted: { type: Boolean, default: false },

  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Business_Owner", merchantAccountSchema);
