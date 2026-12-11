const mongoose = require("mongoose");

const customerSchema = new mongoose.Schema({
  firstName: { type: String, default: null },
  lastName: { type: String, default: null },
  nickName: { type: String, default: null },
  email: { type: String, default: null },
  profilePic: { type: String, default: null },
  phone: { type: String, default: null },
  locale: { type: String, default: null },
  status: { type: String, default: "active" },
  country: { type: String, default: null },
  baseCurrency: { type: String, default: null },
  otp: { type: String, default: null },
  otpExpiry: { type: Date },
  idNumber: { type: String, default: null },
  dob: { type: String, default: null },
  gender: { type: String, default: null },
  socialId: { type: String, default: null },
  signupType: { type: String, default: null },
  deliveryOptions: {
    iWillReceiveOrder: { type: Boolean, default: false },
    leaveAtDoor: { type: Boolean, default: false },
    deliveryInstructions: { type: String, default: null },
  },
  // password: { type: String, select: null },
  token: {
    type: String,
    default: null,
  },
  socketId: { type: String, default: null },
  fcmToken: { type: String, default: null },
  isDeleted: { type: Boolean, default: false },
  isVerified: { type: Boolean, default: false },
  isEmailVerified: { type: Boolean, default: false },
  isPhoneVerified: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Customer", customerSchema);
