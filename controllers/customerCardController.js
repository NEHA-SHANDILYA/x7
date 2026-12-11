const CustomerCard = require('../models/customerCard');
const { success, error } = require('../utils/response');


exports.addCustomerCard = async (req, res) => {
    try {
        const { customerId, cardNumber, firstName, lastName, expiration, securityCode } = req.body;

        if (!customerId || !cardNumber || !firstName || !lastName || !expiration || !securityCode) {
            return error(res, 'customerId, cardNumber, firstName, lastName, expiration and securityCode are required', 400);
        }

        const customerCard = new CustomerCard({
            customerId,
            cardNumber,
            firstName,
            lastName,
            expiration,
            securityCode,
        });

        await customerCard.save();
        return success(res, 'Customer card added successfully', customerCard, 201);
    } catch (err) {
        return error(res, err.message, 500);
    }
};


exports.getAllCards = async (req, res) => {
    try {
        const filter = {};
        if (req.query.customerId) filter.customerId = req.query.customerId;

        const cards = await CustomerCard.find(filter);
        return success(res, 'Customer cards fetched successfully', cards);
    } catch (err) {
        return error(res, err.message, 500);
    }
};


exports.getCardById = async (req, res) => {
    try {
        const card = await CustomerCard.findById(req.params.id);
        if (!card) return error(res, 'Customer card not found', 404);

        return success(res, 'Customer card fetched successfully', card);
    } catch (err) {
        return error(res, err.message, 500);
    }
};


exports.updateCardById = async (req, res) => {
    try {
        const card = await CustomerCard.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!card) return error(res, 'Customer card not found', 404);

        return success(res, 'Customer card updated successfully', card);
    } catch (err) {
        return error(res, err.message, 500);
    }
};


exports.deleteCardById = async (req, res) => {
    try {
        const card = await CustomerCard.findByIdAndDelete(req.params.id);
        if (!card) return error(res, 'Customer card not found', 404);

        return success(res, 'Customer card removed successfully');
    } catch (err) {
        return error(res, err.message, 500);
    }
};
