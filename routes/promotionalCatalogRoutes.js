const express = require("express");
const router = express.Router();

const promotionalCatalogController = require("../controllers/promotionalCatalogController");
const { auth, restrictTo } = require("../middleware/authMiddleware");

router.post("/", auth, promotionalCatalogController.createPromotionalCatalog);
router.get("/", auth, promotionalCatalogController.getPromotionalCatalogs);
router.get(
  "/:id",
  auth,
  promotionalCatalogController.getPromotionalCatalogById
);
router.put("/:id", auth, promotionalCatalogController.updatePromotionalCatalog);
router.delete(
  "/:id",
  auth,
  promotionalCatalogController.deletePromotionalCatalog
);

module.exports = router;
