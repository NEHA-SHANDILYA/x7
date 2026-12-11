const { FoodType } = require("../../models/foodType");
const paginate = require("../../services/paginationService");
const { error, success } = require("../../utils/response");

exports.createFoodType = async (req, res) => {
  try {
    const { foodType, image } = req.body;

    if (!foodType || !image) {
      return error(res, "foodType and its image  is required", 400);
    }

    const existing = await FoodType.findOne({ foodType });
    if (existing) {
      return error(res, "food Type with this name already exists.", 400);
    }

    const newFoodType = await FoodType.create({ foodType, image });
    return success(res, "Food Type created successfully", newFoodType, 201);
  } catch (err) {
    console.error(err);
    return error(res, err.message);
  }
};

exports.getFoodTypes = async (req, res) => {
  try {
    const { page, limit } = req.query;

    const result = await paginate(
      FoodType,
      {},
      { page, limit, pipeline: [] },
      true
    );

    return success(res, "Food Types fetched successfully", result);
  } catch (err) {
    console.error(err);
    return error(res, err.message, 500);
  }
};



exports.getFoodTypesForMerchant = async (req, res) => {
  try {

    const result = await FoodType.find({});
    return success(res, "Food Types fetched successfully", result);
  } catch (err) {
    console.error(err);
    return error(res, err.message, 500);
  }
};

exports.getFoodTypesById = async (req, res) => {
  try {
    const { id } = req.params;
    const foodType = await FoodType.findById(id);
    if (!foodType) return error(res, "food type not found", 404);

    return success(res, "food type fetched successfully", foodType);
  } catch (err) {
    console.error(err);
    return error(res, err.message);
  }
};

exports.updateFoodType = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body };

    const updated = await FoodType.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!updated) return error(res, "food type  not found", 404);

    return success(res, "food Type updated successfully", updated);
  } catch (err) {
    console.error(err);
    return error(res, err.message);
  }
};

exports.deleteFoodType = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await FoodType.findByIdAndDelete(id);
    if (!deleted) return error(res, "food type  not found", 404);

    return success(res, "food type  deleted successfully");
  } catch (err) {
    console.error(err);
    return error(res, err.message);
  }
};
