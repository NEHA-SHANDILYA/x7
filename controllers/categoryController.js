const Category = require("../models/Category");
const { success, error } = require("../utils/response");

exports.addCategory = async (req, res) => {
  try {
    const { name, sort } = req.body;

    if (!name) {
      return error(res, " Name is required", 400);
    }

    const category = new Category({
      name,
      sort,
    });

    await category.save();
    return success(res, "Category added successfully", category, 201);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.getAllCategories = async (req, res) => {
  try {
    const categories = await Category.find();
    return success(res, "Categories fetched successfully", categories);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.getCategoryById = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return error(res, "Category not found", 404);
    }
    return success(res, "Category fetched successfully", category);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.updateCategoryById = async (req, res) => {
  try {
    const category = await Category.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });
    if (!category) {
      return error(res, "Category not found", 404);
    }
    return success(res, "Category updated successfully", category);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.deleteCategoryById = async (req, res) => {
  try {
    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) {
      return error(res, "Category not found", 404);
    }
    return success(res, "Category deleted successfully");
  } catch (err) {
    return error(res, err.message, 500);
  }
};
