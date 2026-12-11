const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const { auth, restrictTo } = require("../middleware/authMiddleware");
const adminController = require("../controllers/adminController");

// ------Authentication-----

router.post("/signup", authController.signupAdmin);
router.post("/verify-otp", authController.verifyOTPAdmin);
router.post("/login", authController.adminLogin);
router.post("/resetPassword", authController.resetPassword);
router.post("/requestOTP", authController.requestOTPAdmin);

// Custmer & Driver
router.use("/customers", require("./customerRoutes"));
router.use("/drivers", require("../routes/driverRoutes"));

// order
router.use("/order", require("./orderRoutes"));

// ------Admin------
router.get("/", auth, adminController.getAll);
router.get("/getById", auth, adminController.getById);
router.put("/:id", auth, adminController.updateAdminById);
router.delete("/:id", auth, adminController.deleteById);

router.get("/dashboard", auth, restrictTo("admin"), (req, res) => {
  res.json({ message: "Welcome admin dashboard", user: req.user });
});

// Merchant
router.use("/merchants", require("../routes/MerchantsRoutes/index"));

// fees
router.use("/fee", require("../routes/feeRoutes"));

module.exports = router;
