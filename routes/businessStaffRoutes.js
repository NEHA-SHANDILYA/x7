const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");

const businessStaffController = require("../controllers/businessStaffController");
const { auth, restrictTo } = require("../middleware/authMiddleware");


router.post(
  "/",
  auth,
  businessStaffController.createBusinessStaff
);

router.get(
  "/",
  auth,
  businessStaffController.getAllBusinessStaff
);


router.get(
  "/:id",
  auth,
  businessStaffController.getBusinessStaffById
);


router.put(
  "/:id",
  auth,
  businessStaffController.updateBusinessStaffById
);


router.delete(
  "/",
  auth,
  businessStaffController.deleteBusinessStaffById
);




module.exports = router;
