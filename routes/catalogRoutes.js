const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const { auth, restrictTo } = require("../middleware/authMiddleware");
const catalogController = require("../controllers/catalogController");

router.post("/", auth, catalogController.createCatalog);
router.get("/", auth, catalogController.getCatalogs);
router.get("/:id", auth, catalogController.getCatalogById);
router.put("/:id", auth, catalogController.updateCatalog);
router.delete("/:id", auth, catalogController.deleteCatalog);

module.exports = router;
