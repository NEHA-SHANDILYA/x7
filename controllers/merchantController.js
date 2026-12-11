// const Merchant = require("../models/Merchant");
// const { success, error } = require("../utils/response");

// exports.getAll = async (req, res) => {
//   try {
//     const merchants = await Merchant.find({
//       isDeleted: false,
//       isDocumentVerified: true,
//     })
//       .select("-otp -password")
//       .sort({ createdAt: -1 }); // DESC

//     return success(res, "Merchants fetched", merchants);
//   } catch (err) {
//     return error(res, err.message);
//   }
// };

// // get pending merchants
// exports.getAllPendings = async (req, res) => {
//   try {
//     const merchants = await Merchant.find({
//       isDeleted: false,
//       isDocumentVerified: false,
//     })
//       .select("-otp -password")
//       .sort({ createdAt: -1 }); // DESC

//     return success(res, "Pending Merchants fetched", merchants);
//   } catch (err) {
//     return error(res, err.message);
//   }
// };

// exports.getById = async (req, res) => {
//   try {
//     const { id } = req.params;
//     const merchant = await Merchant.findOne({
//       _id: id,
//       isDeleted: false,
//     }).select("-otp -password");
//     if (!merchant) return error(res, "Merchant not found", 404);
//     return success(res, "Merchant fetched", merchant);
//   } catch (err) {
//     return error(res, err.message);
//   }
// };

// exports.updateMerchantById = async (req, res) => {
//   try {
//     const { id } = req.params;

//     const updateFields = { ...req.body };
//     delete updateFields._id;
//     delete updateFields.otp;
//     delete updateFields.email;
//     delete updateFields.phone;

//     const merchant = await Merchant.findOneAndUpdate(
//       { _id: id, isDeleted: false },
//       updateFields,
//       { new: true, runValidators: true }
//     ).select("-otp -password");

//     if (!merchant) return error(res, "Merchant not found", 404);

//     return success(res, "Merchant updated successfully", merchant);
//   } catch (err) {
//     return error(res, err.message);
//   }
// };

// exports.deleteById = async (req, res) => {
//   try {
//     const { id } = req.params;
//     const merchant = await Merchant.findById(id);
//     if (!merchant) return error(res, "Merchant not found", 404);

//     merchant.isDeleted = true;
//     await merchant.save();

//     return success(res, "Merchant marked as deleted");
//   } catch (err) {
//     return error(res, err.message);
//   }
// };
