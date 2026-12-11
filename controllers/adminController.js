const Admin = require("../models/Admin");
const { success, error } = require("../utils/response");

exports.getAll = async (req, res) => {
  try {
    const admins = await Admin.find({ isDeleted: false }).select(
      "-otp -password"
    );
    return success(res, "Admins fetched", admins);
  } catch (err) {
    return error(res, err.message);
  }
};

exports.getById = async (req, res) => {
  try {
    // const { id } = req.params;
    const id = req.user.id;
    const admin = await Admin.findOne({ _id: id, isDeleted: false }).select(
      "-otp -password"
    );
    if (!admin) return error(res, "Admin not found", 404);
    return success(res, "Admin fetched", admin);
  } catch (err) {
    return error(res, err.message);
  }
};

exports.updateAdminById = async (req, res) => {
  try {
    const { id } = req.params;
    const updateFields = { ...req.body };
    delete updateFields._id;
    delete updateFields.otp;
    delete updateFields.email;
    delete updateFields.phone;
  
    const admin = await Admin.findOneAndUpdate(
      { _id: id, isDeleted: false },
      updateFields,
      { new: true, runValidators: true }
    ).select("-otp -password");

    if (!admin) return error(res, "Admin not found", 404);

    return success(res, "Admin updated successfully", admin);
  } catch (err) {
    return error(res, err.message);
  }
};

exports.deleteById = async (req, res) => {
  try {
    const { id } = req.params;
    const admin = await Admin.findById(id);
    if (!admin) return error(res, "Admin not found", 404);

    admin.isDeleted = true;
    await admin.save();

    return success(res, "Admin marked as deleted", admin);
  } catch (err) {
    return error(res, err.message);
  }
};
