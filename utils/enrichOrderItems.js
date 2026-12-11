const getItemModelByType = require("./getItemModelByType");

const enrichOrderItems = async (merchantOrders = []) => {
    for (const order of merchantOrders) {
        for (const item of order.items) {
            const ItemModel = getItemModelByType(item.itemType);
            const itemDoc = await ItemModel.findById(item.itemId).lean();

            if (!itemDoc) continue;
            item.itemName = itemDoc.name;
            item.itemPic = itemDoc.item_img || "";

            if (item.itemType === "restaurant" && item.selectedVariant?.variantId) {
                const variant = itemDoc.itemVariants?.find(
                    (v) => v._id.toString() === item.selectedVariant.variantId.toString()
                );
                item.variantName = variant?.variantName || null;
            }

            if (Array.isArray(item.selectedAddOns)) {
                item.addOns = item.selectedAddOns.map((a) => {
                    const addOnDoc = itemDoc.addOns?.find(
                        (ad) => ad._id.toString() === a.addOnId.toString()
                    );

                    return {
                        addOnId: a.addOnId,
                        addOnName: addOnDoc?.addOnName || null,
                        addOnPrice: a.addOnPrice,
                        quantity: a.quantity,
                    };
                });
            }
        }
    }

    return merchantOrders;
};


module.exports = enrichOrderItems;