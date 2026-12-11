const express = require("express");
const router = express.Router();
const itemController = require("../controllers/itemController");
const { auth } = require("../middleware/authMiddleware");

router.post("/", auth, itemController.addItem);
router.get("/", auth, itemController.getAllItems);
router.get("/:id", auth, itemController.getItemById);
router.put("/:id", auth, itemController.updateItemById);
router.delete("/", auth, itemController.deleteItemsByIds);
router.get("/variants/:itemId", auth, itemController.getItemVariantsById);

module.exports = router;
