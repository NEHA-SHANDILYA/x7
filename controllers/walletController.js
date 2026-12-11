const Wallet = require("../models/Wallet");
const paginate = require("../services/paginationService");
const { error, success } = require("../utils/response");

exports.createWallet = async (req, res) => {
    try {
        const { CustomerId, balance } = req.body;
        if (!CustomerId || !balance) {
            return error(res, "CustomerId and balance is required", 400);
        }

        const existing = await Wallet.findOne({ CustomerId, balance });
        if (existing) {
            return error(
                res,
                "Wallet already exist.",
                400
            );
        }

        const newWallet = await Wallet.create({ CustomerId, balance });
        newWallet.save();
        return success(res, "Wallet created successfully", newWallet, 201);
    } catch (err) {
        console.error(err);
        return error(res, err.message);
    }
};


exports.getWallet = async (req, res) => {
    const { page, limit } = req.query
    try {
        const { pagination, list } = await paginate(Wallet, {}, {
            page,
            limit
        });
        return success(res, "Wallet fetched successfully", { pagination, list });
    } catch (err) {
        console.error(err);
        return error(res, err.message);
    }
};

exports.getWalletById = async (req, res) => {
    try {
        const { id } = req.params;
        const wallet = await Wallet.findById(id);
        if (!wallet) return error(res, "Wallet not found", 404);

        return success(res, "Wallet fetched successfully", wallet);
    } catch (err) {
        console.error(err);
        return error(res, err.message);
    }
};

exports.updateWallet = async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = { ...req.body };

        const updated = await Wallet.findByIdAndUpdate(id, updateData, {
            new: true,
            runValidators: true,
        });

        if (!updated) return error(res, "Wallet not found", 404);

        return success(res, "Wallet updated successfully", updated);
    } catch (err) {
        console.error(err);
        return error(res, err.message);
    }
};

exports.deleteWallet = async (req, res) => {
    try {
        const { id } = req.params;
        const deleted = await Wallet.findByIdAndDelete(id);
        if (!deleted) return error(res, "Wallet  not found", 404);

        return success(res, "Wallet deleted successfully");
    } catch (err) {
        console.error(err);
        return error(res, err.message);
    }
};
 