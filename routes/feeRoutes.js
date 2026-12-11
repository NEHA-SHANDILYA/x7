const express = require("express");
const router = express.Router();
const feeController = require("../controllers/feeController");
const { auth, restrictTo } = require("../middleware/authMiddleware");

router.post("/", auth, feeController.createFee);
router.get("/", auth, feeController.getFees);
router.get("/:id", auth, feeController.getFeeById);
router.put("/:id", auth, feeController.updateFee);
router.delete("/:id", auth, feeController.deleteFee);

module.exports = router;
