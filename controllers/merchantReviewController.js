const Review = require("../models/merchantReview");
const Merchant = require("../models/Merchant");
const Order = require("../models/Order");

const {
  RestaurantItem,
  GroceryItem,
  PharmacyItem
} = require("../models/Item");

const { success, error } = require("../utils/response");

/* -------------------------------------------------------
   Resolve item model
-------------------------------------------------------- */
const getItemModelByType = (itemType) => {
  switch (itemType) {
    case "restaurant":
      return RestaurantItem;
    case "grocery":
      return GroceryItem;
    case "pharmacy":
      return PharmacyItem;
    default:
      throw new Error("Invalid itemType");
  }
};

/* -------------------------------------------------------
   Update ITEM rating (avg from all reviews)
-------------------------------------------------------- */
const updateItemRating = async (itemId, itemType) => {
  const reviews = await Review.find({ "items.itemId": itemId });

  let total = 0;
  let count = 0;

  for (const review of reviews) {
    const item = review.items.find(
      (i) => i.itemId.toString() === itemId.toString()
    );
    if (item?.rating) {
      total += item.rating;
      count++;
    }
  }

  const avg = count ? Number((total / count).toFixed(1)) : 0;
  const ItemModel = getItemModelByType(itemType);

  await ItemModel.findByIdAndUpdate(itemId, { rating: avg });
};

/* -------------------------------------------------------
   Update ORDER rating
-------------------------------------------------------- */
const updateOrderRating = async (review) => {
  const avg =
    review.items.reduce((s, i) => s + i.rating, 0) /
    review.items.length;

  await Order.findByIdAndUpdate(review.orderId, {
    rating: Number(avg.toFixed(2))
  });

  return avg;
};

/* -------------------------------------------------------
   Update MERCHANT rating
-------------------------------------------------------- */

const updateMerchantRating = async (merchantId) => {
  // 1️⃣ Get all reviews for this merchant
  const reviews = await Review.find({ merchantId });

  if (!reviews.length) {
    await Merchant.findByIdAndUpdate(merchantId, { rating: 0 });
    return;
  }

  let totalOrderAverage = 0;
  let reviewCount = 0;

  // 2️⃣ Calculate average for EACH review (order)
  for (const review of reviews) {
    if (!review.items || !review.items.length) continue;

    const orderAvg =
      review.items.reduce((sum, item) => sum + item.rating, 0) /
      review.items.length;

    totalOrderAverage += orderAvg;
    reviewCount++;
  }

  if (!reviewCount) {
    await Merchant.findByIdAndUpdate(merchantId, { rating: 0 });
    return;
  }

  // 3️⃣ Final merchant average
  const merchantAvg = totalOrderAverage / reviewCount;

  // 4️⃣ Store rounded value
  await Merchant.findByIdAndUpdate(merchantId, {
    rating: Number(merchantAvg.toFixed(1))
  });
};


/* =======================================================
   CREATE REVIEW (ONE DOCUMENT)
======================================================= */
exports.createReview = async (req, res) => {
  try {
    const {
      orderId,
      customerId,
      merchantId,
      itemType,
      items,
      review
    } = req.body;

    if (!orderId || !merchantId || !itemType || !items?.length) {
      return error(res, "Missing required fields", 400);
    }

    const exists = await Review.findOne({ orderId,customerId });
    if (exists) {
      return error(res, "Review already exists for this order", 400);
    }

    const newReview = await Review.create({
      orderId,
      customerId,
      merchantId,
      itemType,
      items,
      review
    });

    // Update item ratings
    for (const item of items) {
      await updateItemRating(item.itemId, itemType);
    }

    await updateOrderRating(newReview);
    await updateMerchantRating(merchantId);

    return success(res, "Review created successfully", newReview, 201);

  } catch (err) {
    console.error(err);
    return error(res, err.message);
  }
};

/* =======================================================
   GET ALL REVIEWS
======================================================= */
exports.getReviews = async (req, res) => {
  try {
    const { merchantId, orderId } = req.query;
    const filter = {};

    if (merchantId) filter.merchantId = merchantId;
    if (orderId) filter.orderId = orderId;

    const reviews = await Review.find(filter).sort({ createdAt: -1 });
    return success(res, "Reviews fetched successfully", reviews);

  } catch (err) {
    return error(res, err.message);
  }
};

/* =======================================================
   GET REVIEW BY ID
======================================================= */
exports.getReviewById = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return error(res, "Review not found", 404);

    return success(res, "Review fetched successfully", review);

  } catch (err) {
    return error(res, err.message);
  }
};

/* =======================================================
   UPDATE REVIEW
======================================================= */
exports.updateReview = async (req, res) => {
  try {
    const updated = await Review.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!updated) return error(res, "Review not found", 404);

    for (const item of updated.items) {
      await updateItemRating(item.itemId, updated.itemType);
    }

    await updateOrderRating(updated);
    await updateMerchantRating(updated.merchantId);

    return success(res, "Review updated successfully", updated);

  } catch (err) {
    return error(res, err.message);
  }
};

/* =======================================================
   DELETE REVIEW
======================================================= */
exports.deleteReview = async (req, res) => {
  try {
    const review = await Review.findByIdAndDelete(req.params.id);
    if (!review) return error(res, "Review not found", 404);

    for (const item of review.items) {
      await updateItemRating(item.itemId, review.itemType);
    }

    await Order.findByIdAndUpdate(review.orderId, { rating: null });
    await updateMerchantRating(review.merchantId);

    return success(res, "Review deleted successfully");

  } catch (err) {
    return error(res, err.message);
  }
};
