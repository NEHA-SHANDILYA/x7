const Review = require("../models/driverReview");
const Customer = require("../models/Customer");
const Driver = require("../models/Driver");
const { success, error } = require("../utils/response");

/* -------------------------------------------------------
   HELPER: Attach customer + driver names
-------------------------------------------------------- */
const attachNames = async (review) => {
  let customerName = null;
  let driverName = null;

  const customer = await Customer.findById(review.customerId)
    .select("firstName lastName");

  if (customer) {
    customerName =
      `${customer.firstName || ""} ${customer.lastName || ""}`.trim() || null;
  }

  const driver = await Driver.findById(review.driverId)
    .select("firstName lastName");

  if (driver) {
    driverName =
      `${driver.firstName || ""} ${driver.lastName || ""}`.trim() || null;
  }

  return {
    ...review.toObject(),
    customerName,
    driverName
  };
};

/* -------------------------------------------------------
   HELPER: Update driver average rating
-------------------------------------------------------- */
const updateAverageRating = async (driverId) => {
  const reviews = await Review.find({ driverId }).select("rating");

  if (!reviews.length) {
    await Driver.findByIdAndUpdate(driverId, { rating: 0 });
    return;
  }

  const total = reviews.reduce(
    (sum, r) => sum + Number(r.rating || 0),
    0
  );

  const average = Number((total / reviews.length).toFixed(1));

  await Driver.findByIdAndUpdate(driverId, { rating: average });
};

/* =======================================================
   CREATE DRIVER REVIEW
======================================================= */
exports.createReview = async (req, res) => {
  try {
    const { orderId, customerId, driverId, rating, review } = req.body;

    if (!orderId || !customerId || !driverId || !rating) {
      return error(res, "Missing required fields", 400);
    }

    // Only one review per order
    const existing = await Review.findOne({ orderId });
    if (existing) {
      return error(res, "Driver review already exists for this order", 400);
    }

    const newReview = await Review.create({
      orderId,
      customerId,
      driverId,
      rating,
      review
    });

    await updateAverageRating(driverId);

    return success(
      res,
      "Driver review created successfully",
      await attachNames(newReview),
      201
    );

  } catch (err) {
    console.error(err);
    return error(res, err.message);
  }
};

/* =======================================================
   GET DRIVER REVIEWS
======================================================= */
exports.getReviews = async (req, res) => {
  try {
    const { driverId, customerId } = req.query;
    const filter = {};

    if (driverId) filter.driverId = driverId;
    if (customerId) filter.customerId = customerId;

    const reviews = await Review.find(filter);
    const result = [];

    for (const review of reviews) {
      result.push(await attachNames(review));
    }

    return success(res, "Driver reviews fetched successfully", result);

  } catch (err) {
    console.error(err);
    return error(res, err.message);
  }
};

/* =======================================================
   GET DRIVER REVIEW BY ID
======================================================= */
exports.getReviewById = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return error(res, "Driver review not found", 404);

    return success(
      res,
      "Driver review fetched successfully",
      await attachNames(review)
    );

  } catch (err) {
    console.error(err);
    return error(res, err.message);
  }
};

/* =======================================================
   UPDATE DRIVER REVIEW
======================================================= */
exports.updateReview = async (req, res) => {
  try {
    const updated = await Review.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!updated) return error(res, "Driver review not found", 404);

    await updateAverageRating(updated.driverId);

    return success(
      res,
      "Driver review updated successfully",
      await attachNames(updated)
    );

  } catch (err) {
    console.error(err);
    return error(res, err.message);
  }
};

/* =======================================================
   DELETE DRIVER REVIEW
======================================================= */
exports.deleteReview = async (req, res) => {
  try {
    const deleted = await Review.findByIdAndDelete(req.params.id);
    if (!deleted) return error(res, "Driver review not found", 404);

    await updateAverageRating(deleted.driverId);

    return success(res, "Driver review deleted successfully");

  } catch (err) {
    console.error(err);
    return error(res, err.message);
  }
};
