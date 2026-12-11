const express = require("express");
const router = express.Router();
const filterController = require("../controllers/filterController");
const { auth } = require("../middleware/authMiddleware");

router.get("/location", auth, filterController.getAllWithLocation);
// router.get("/getAllCatalogs", auth, filterController.getAllCatalogs);
// router.post(
//   "/getByCatalogs",
//   auth,
//   filterController.getMerchantsByCatalogsCategoryDistance
// );
//  get all filtered
router.get(
  "/getFilterRestaurants",
  auth,
  filterController.getFilterRestaurants
);
//
router.get("/searchFoodType", auth, filterController.searchFoodTypeItems);
router.get("/topSearchKeywords", auth, filterController.topSearchKeywords);
router.get(
  "/getItemsByRestuarant",
  auth,
  filterController.getItemsByRestuarant
);

router.get("/foodType", auth, filterController.getFoodTypesByLocation);
router.post(
  "/getRestaurantsByFoodTypeIds",
  auth,
  filterController.getRestaurantsByFoodTypeIds
);

module.exports = router;
