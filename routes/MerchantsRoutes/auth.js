const express = require("express");
const merchantAuth = express.Router();
const authController = require("../../controllers/authController");
const { auth, restrictTo } = require("../../middleware/authMiddleware");

merchantAuth.post("/signup", authController.signupMerchant);
merchantAuth.post("/googleSignIn", authController.googleSignInMerchant);

merchantAuth.post("/requestOTP", authController.requestEmailOTPBusinessUser);
merchantAuth.post("/verify-otp", authController.verifyOTPMerchant);
merchantAuth.post("/login", authController.loginBusinessUser);
merchantAuth.post("/resetPassword", authController.resetPassword);
merchantAuth.post("/mobile-otp", authController.requestMobileOTPBusinessUser);
merchantAuth.post("/verifyMobileOTP", authController.verifyMobileOTPMerchant);

// -------- Admin Creates Merchant  -------- //
merchantAuth.post(
  "/create/user",
  auth,
  restrictTo("admin"),
  authController.signupMerchantByAdmin
);

module.exports = merchantAuth;
