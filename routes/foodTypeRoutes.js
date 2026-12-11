const express = require("express");
const router = express.Router();
const { auth } = require("../middleware/authMiddleware");
const foodTypeContoller = require("../controllers/Merchants/foodTypeController");

router.post("/", auth, foodTypeContoller.createFoodType);
router.get("/", auth, foodTypeContoller.getFoodTypes);
router.get("/merchant", auth, foodTypeContoller.getFoodTypesForMerchant);
router.get("/:id", auth, foodTypeContoller.getFoodTypesById);
router.put("/:id", auth, foodTypeContoller.updateFoodType);
router.delete("/:id", auth, foodTypeContoller.deleteFoodType);

module.exports = router;
