const ItemVariant = require('../models/itemVariant');
const { Item } = require('../models/Item');
const { success, error } = require('../utils/response');


exports.addItemVariant = async (req, res) => {
    try {
        const { itemId, name, deltaPrice, sku, stockQty } = req.body;

        if (!itemId || !name || !sku) {
            return error(res, 'itemId, name and sku are required', 400);
        }

        const item = await Item.findById(itemId);

        if (!item) {
            return error(res, 'Item not found', 404);
        }

        const variant = new ItemVariant({
            itemId,
            name,
            deltaPrice,
            sku,
            stockQty
        });

        await variant.save();
        return success(res, 'Item variant added successfully', variant, 201);
    } catch (err) {
        return error(res, err.message, 500);
    }
};


exports.getAllItemVariants = async (req, res) => {
    try {
        const filter = {};

        if (req.query.itemId) {
            filter.itemId = req.query.itemId;
        }

        if (req.query.sku) {
            filter.sku = req.query.sku;
        }

        if (req.query.name) {
            filter.name = new RegExp(req.query.name, 'i');
        }

        const variants = await ItemVariant.find(filter).populate('itemId', 'name').lean();


        variants.forEach(item => {
            item.itemName = item.itemId?.name || null;
            item.itemId = item.itemId?._id || item.itemId;
        });

        return success(res, 'Item variants fetched successfully', variants);
    } catch (err) {
        return error(res, err.message, 500);
    }
};


exports.getItemVariantById = async (req, res) => {
    try {
        const variant = await ItemVariant.findById(req.params.id).populate('itemId', 'name').lean();

        if (!variant) {
            return error(res, 'Item variant not found', 404);
        }
        variant.itemName = variant.itemId?.name || null;
        variant.itemId = variant.itemId?._id || variant.itemId;

        return success(res, 'Item variant fetched successfully', variant);
    } catch (err) {
        return error(res, err.message, 500);
    }
};


exports.updateItemVariantById = async (req, res) => {
    try {
        const variant = await ItemVariant.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true }
        );
        if (!variant) {
            return error(res, 'Item variant not found', 404);
        }
        return success(res, 'Item variant updated successfully', variant);
    } catch (err) {
        return error(res, err.message, 500);
    }
};


exports.deleteItemVariantById = async (req, res) => {
    try {
        const variant = await ItemVariant.findByIdAndDelete(req.params.id);
        if (!variant) {
            return error(res, 'Item variant not found', 404);
        }
        return success(res, 'Item variant deleted successfully');
    } catch (err) {
        return error(res, err.message, 500);
    }
};
