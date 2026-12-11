const express = require("express");
const router = express.Router();

const driverReviewController = require("../controllers/driverReviewController");
const merchantReviewController = require("../controllers/merchantReviewController");

const { auth, restrictTo } = require("../middleware/authMiddleware");
// ------driver-------------------------------------------------------------------
router.post("/driver", auth, driverReviewController.createReview);
router.get("/driver", auth, driverReviewController.getReviews);
router.get("/driver/:id", auth, driverReviewController.getReviewById);
router.put("/driver/:id", auth, driverReviewController.updateReview);
router.delete("/driver/:id", auth, driverReviewController.deleteReview);

// -----------Merchant----------------------------------------------------------------
router.post("/merchant", auth, merchantReviewController.createReview);
router.get("/merchant", auth, merchantReviewController.getReviews);
router.get("/merchant/:id", auth, merchantReviewController.getReviewById);
router.put("/merchant/:id", auth, merchantReviewController.updateReview);
router.delete("/merchant/:id", auth, merchantReviewController.deleteReview);

module.exports = router;
