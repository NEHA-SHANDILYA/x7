const Driver = require("../models/Driver");
const paginate = require("../services/paginationService");
const { success, error } = require("../utils/response");

exports.getAll = async (req, res) => {
  try {
    const { page, limit } = req.query;
    const filter = { isDeleted: false, isDocumentVerified: true };
    const { pagination, list } = await paginate(Driver, filter, {
      page,
      limit,
    });
    return success(res, "Drivers fetched successfully", { pagination, list });
  } catch (err) {
    return error(res, err.message);
  }
};

exports.getAllForAdmin = async (req, res) => {
  try {
    const { page, limit } = req.query;
    const filter = { isDeleted: false };
    const { pagination, list } = await paginate(Driver, filter, {
      page,
      limit,
    });
    return success(res, "Admin fetched driver successfully", {
      pagination,
      list,
    });
  } catch (err) {
    return error(res, err.message);
  }
};

// pending Merchants
exports.getAllPendings = async (req, res) => {
  try {
    const drivers = await Driver.find({
      isDeleted: false,
      isDocumentVerified: false,
    })
      .select("-otp -password")
      .sort({ createdAt: -1 });

    return success(res, "Drivers fetched", drivers);
  } catch (err) {
    return error(res, err.message);
  }
};

exports.getById = async (req, res) => {
  try {
    const { id } = req.params;

    const driver = await Driver.findOne({ _id: id, isDeleted: false }).select(
      "-otp -password"
    );

    if (!driver) return error(res, "Driver not found", 404);

    return success(res, "Driver fetched", {
      token: driver.token || null,
      user: driver,
    });
  } catch (err) {
    return error(res, err.message);
  }
};

exports.updateDriverById = async (req, res) => {
  try {
    const { id } = req.params;

    const updateFields = { ...req.body };
    delete updateFields._id;
    delete updateFields.otp;

    // 👉 Check for existing email
    if (updateFields.email) {
      const emailExists = await Driver.findOne({
        _id: { $ne: id },
        isDeleted: false,
        email: updateFields.email,
      });

      if (emailExists) {
        return error(res, "Email already exists", 400);
      }
    }

    // 👉 Check for existing phone
    if (updateFields.phone) {
      const phoneExists = await Driver.findOne({
        _id: { $ne: id },
        isDeleted: false,
        phone: updateFields.phone,
      });

      if (phoneExists) {
        return error(res, "Phone number already exists", 400);
      }
    }

    // ---------------------------------------------------------
    // 👉 NEW LOGIC: CHECK IF ANY DOCUMENT FIELD IS BEING UPDATED
    // ---------------------------------------------------------
    if (updateFields.documents) {
      const docs = updateFields.documents;

      const documentValues = JSON.stringify(docs);

      if (documentValues !== "{}" && documentValues !== "null") {
        updateFields.isUploaded = true;
      }
    }
    // ---------------------------------------------------------

    const driver = await Driver.findOneAndUpdate(
      { _id: id, isDeleted: false },
      updateFields,
      { new: true, runValidators: true }
    ).select("-otp -password");

    if (!driver) return error(res, "Driver not found", 404);

    return success(res, "Driver updated successfully", {
      token: driver.token || null,
      user: driver,
    });
  } catch (err) {
    return error(res, err.message);
  }
};

exports.deleteByIds = async (req, res) => {
  try {
    let { ids } = req.body;

    if (!ids || (Array.isArray(ids) && ids.length === 0))
      return error(res, "No driver IDs provided", 400);

    if (!Array.isArray(ids)) ids = [ids];

    const drivers = await Driver.find({
      _id: { $in: ids },
      isDeleted: { $ne: true },
    });
    if (drivers.length === 0)
      return error(res, "No drivers found for given IDs", 404);

    // Soft delete
    await Driver.updateMany(
      { _id: { $in: ids } },
      { $set: { isDeleted: true } }
    );

    return success(res, `${drivers.length} driver(s) marked as deleted`);
  } catch (err) {
    return error(res, err.message);
  }
};

exports.checkDriverExists = async (req, res) => {
  try {
    const { email, phone } = req.body;

    if (!email && !phone) {
      return error(res, "Please provide either email or phone", 400);
    }

    const filter = { isDeleted: false };

    // Dynamically add email or phone in filter
    if (email) filter.email = email;
    if (phone) filter.phone = phone;

    const driver = await Driver.findOne(filter);

    if (driver) {
      return success(res, "Driver found in database", {
        exists: true,
        // driver,
      });
    } else {
      return success(res, "Driver NOT found in database", {
        exists: false,
      });
    }
  } catch (err) {
    return error(res, err.message);
  }
};
