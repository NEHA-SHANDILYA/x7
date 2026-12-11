const mongoose = require("mongoose");
const adminSchema = new mongoose.Schema({
  // role: { type: String, default: 'admin' },
  name: String,
  email: { type: String, required: true },
  phone: String,
  password: { type: String, select: null },
  profilePic: { type: String, required: false },
  otp: String,
  otpExpiry: { type: Date },
  email: { type: String, default: null },
  status: { type: String, default: "active" },
  fcmToken: { type: String, default: null },
  isDeleted: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});
module.exports = mongoose.model("Admin", adminSchema);
