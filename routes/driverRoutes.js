const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const driverController = require("../controllers/driverController");

const { auth, restrictTo } = require("../middleware/authMiddleware");

router.post("/signup", authController.signupDriver);
router.post(
  "/create/user",
  auth,
  restrictTo("admin"),
  authController.signupDriverByAdmin
);
router.post("/googleSignIn", authController.googleSignInDriver);

router.post("/requestOtp", authController.requestOTPDriver);
router.post("/verify-otp", authController.verifyOTPDriver);
router.post("/login", authController.loginDriver);
router.post("/resetPassword", authController.resetPassword);
router.post("/mobile-otp", authController.sendMobileOTPDriver);
router.post("/verifyMobileOTP", authController.verifyMobileOTPDriver);

// -------Driver------
router.get("/", auth, driverController.getAll);
router.get("/get", auth, driverController.getAllForAdmin);
router.get("/getAllPendings", auth, driverController.getAllPendings);
router.get("/:id", auth, driverController.getById);
router.put("/:id", driverController.updateDriverById);
router.delete("/", auth, driverController.deleteByIds);
router.post("/checkDriverExists", driverController.checkDriverExists);

module.exports = router;
