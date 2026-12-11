const Inventory = require('../models/Inventory');
const { success, error } = require('../utils/response');


exports.createInventory = async (req, res) => {
    try {
        const { merchantId, sku, stockQty } = req.body;
        if (!merchantId || !sku)
            return error(res, 'merchantId and sku are required', 400);


        const existing = await Inventory.findOne({ sku });
        if (existing) return error(res, 'SKU already exists', 400);

        const inventory = await Inventory.create({
            merchantId,
            sku,
            stockQty: stockQty || 0
        });

        return success(res, 'Inventory created successfully', inventory, 201);
    } catch (err) {
        console.error(err);
        return error(res, err.message);
    }
};


exports.getInventories = async (req, res) => {
    try {
        const { merchantId } = req.query;
        const filter = merchantId ? { merchantId } : {};

        const inventories = await Inventory.find(filter);
        return success(res, 'Inventory list fetched successfully', inventories);
    } catch (err) {
        console.error(err);
        return error(res, err.message);
    }
};


exports.getInventoryById = async (req, res) => {
    try {
        const { id } = req.params;
        const inventory = await Inventory.findById(id);
        if (!inventory) return error(res, 'Inventory not found', 404);

        return success(res, 'Inventory fetched successfully', inventory);
    } catch (err) {
        console.error(err);
        return error(res, err.message);
    }
};


exports.updateInventory = async (req, res) => {
  try {
    const { id } = req.params;

    const updateData = { ...req.body };

    // If lastSyncAt not provided, default to now
    if (!('lastSyncAt' in updateData)) {
      updateData.lastSyncAt = Date.now();
    }

    const updated = await Inventory.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!updated) return error(res, 'Inventory not found', 404);

    return success(res, 'Inventory updated successfully', updated);
  } catch (err) {
    console.error(err);
    return error(res, err.message);
  }
};



exports.deleteInventory = async (req, res) => {
    try {
        const { id } = req.params;
        const deleted = await Inventory.findByIdAndDelete(id);
        if (!deleted) return error(res, 'Inventory not found', 404);

        return success(res, 'Inventory deleted successfully');
    } catch (err) {
        console.error(err);
        return error(res, err.message);
    }
};


