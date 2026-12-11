const express = require("express");
const router = express.Router();
const customerController = require("../../controllers/customerController");
const authController = require("../../controllers/authController");
const addressController = require("../../controllers/addressController");

const { auth, restrictTo } = require("../../middleware/authMiddleware");

router.post("/", addressController.addAddress);
router.get("/getAll", addressController.getAllAddresses);
router.get("/:id", addressController.getAddressById);
router.get("/customer/:customerId", addressController.getAddressesByCustomerId);
router.put("/:id", addressController.updateAddressById);
router.delete("/:id", addressController.deleteAddressById);

module.exports = router;
