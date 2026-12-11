const Customer = require("../models/Customer");
const paginate = require("../services/paginationService");
const { success, error } = require("../utils/response");

exports.getAll = async (req, res) => {
  try {
    const { page, limit } = req.query;
    const filter = { isDeleted: false };

    const { pagination, list } = await paginate(Customer, filter, {
      page,
      limit,
      sort: { createdAt: -1 },
    });

    return success(res, "Customers fetched successfully", {
      pagination,
      list,
    });
  } catch (err) {
    return error(res, err.message);
  }
};

exports.getById = async (req, res) => {
  try {
    const { id } = req.params;
    const customer = await Customer.findOne({
      _id: id,
      isDeleted: false,
    }).select("-otp -password");

    if (!customer) return error(res, "Customer not found", 404);

    return success(res, "Customer fetched", {
      token: customer.token,
      user: customer,
    });
  } catch (err) {
    return error(res, err.message);
  }
};

exports.updateCustomerById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) return error(res, "Customer ID is required", 400);

    const updateFields = { ...req.body };
    delete updateFields._id;
    delete updateFields.otp;

    const existingCustomer = await Customer.findById(id);
    if (!existingCustomer) return error(res, "Customer not found", 404);

    // 👉 Validate email only if changed
    if (updateFields.email && updateFields.email !== existingCustomer.email) {
      const emailExists = await Customer.findOne({
        _id: { $ne: id },
        isDeleted: false,
        email: updateFields.email,
      });

      if (emailExists) {
        return error(res, "Email already exists", 400);
      }
    }

    // 👉 Validate phone only if changed
    if (updateFields.phone && updateFields.phone !== existingCustomer.phone) {
      const phoneExists = await Customer.findOne({
        _id: { $ne: id },
        isDeleted: false,
        phone: updateFields.phone,
      });

      if (phoneExists) {
        return error(res, "Phone number already exists", 400);
      }
    }

    let customer;

    try {
      customer = await Customer.findOneAndUpdate(
        { _id: id, isDeleted: false },
        { $set: updateFields },
        { new: true, runValidators: true }
      ).select("-otp -password");
    } catch (err) {
      // Handle Mongo duplicate key errors (E11000)
      if (err.code === 11000) {
        const field = Object.keys(err.keyPattern)[0];
        return error(
          res,
          `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`,
          400
        );
      }
      throw err;
    }

    return success(res, "Customer updated successfully", {
      token: null,
      user: customer,
    });
  } catch (err) {
    return error(res, err.message);
  }
};

exports.deleteByIds = async (req, res) => {
  try {
    let { ids } = req.body;

    if (!ids || (Array.isArray(ids) && ids.length === 0))
      return error(res, "No customer IDs provided", 400);

    if (!Array.isArray(ids)) ids = [ids];

    // Find customers
    const customers = await Customer.find({
      _id: { $in: ids },
      isDeleted: { $ne: true },
    });
    if (customers.length === 0)
      return error(res, "No customers found for given IDs", 404);

    // Mark all as deleted
    await Customer.updateMany(
      { _id: { $in: ids } },
      { $set: { isDeleted: true } }
    );

    return success(res, `${customers.length} customer(s) marked as deleted`);
  } catch (err) {
    return error(res, err.message);
  }
};

exports.checkCustomerExists = async (req, res) => {
  try {
    const { email, phone } = req.body;
    if (!email && !phone) {
      return error(res, "Please provide either email or phone", 400);
    }

    const filter = { isDeleted: false };

    // Add dynamic filters
    if (email) filter.email = email;
    if (phone) filter.phone = phone;

    const customer = await Customer.findOne(filter);

    if (customer) {
      return success(res, "Customer found in database", {
        exists: true,
        // customer,
      });
    } else {
      return success(res, "Customer NOT found in database", {
        exists: false,
      });
    }
  } catch (err) {
    return error(res, err.message);
  }
};
