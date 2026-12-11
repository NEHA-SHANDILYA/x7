const express = require("express");
const router = express.Router();
const customerController = require("../controllers/customerController");
const authController = require("../controllers/authController");
const addressController = require("../controllers/addressController");

const { auth, restrictTo } = require("../middleware/authMiddleware");

router.post("/signup", authController.signupCustomer);
router.post("/googleSignIn", authController.googleSignInCustomer);
router.post("/requestOtp", authController.requestOTPCustomer);
router.post("/verify-otp", authController.verifyOTPCustomer);
router.post("/login", authController.loginCustomer);
router.post("/resetPassword", authController.resetPassword);
router.post("/mobile-otp", authController.sendMobileOTPCustomer);
router.post("/verifyMobileOTP", authController.verifyMobileOTPCustomer);
router.post(
  "/create/user",
  auth,
  restrictTo("admin"),
  authController.signupCustomerByAdmin
);

// Customer
router.get("/", auth, customerController.getAll);
router.get("/:id", auth, customerController.getById);
router.put("/:id", customerController.updateCustomerById);
router.delete("/", auth, customerController.deleteByIds);
router.post("/checkCustomerExists", customerController.checkCustomerExists);
// address
router.use("/address", require("./Customers/addressController"));

module.exports = router;
