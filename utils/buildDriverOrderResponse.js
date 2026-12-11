const Address = require("../models/Address");
const Customer = require("../models/Customer");
const Merchant = require("../models/Merchant");
const getItemModelByType = require("./getItemModelByType");
const Business_Owner = require('../models/businessOwner')

module.exports = async function buildDriverOrderResponse(order) {
    const orderBlock = order.orders[0];

    const customer = await Customer.findById(order.customerId)
        .select("firstName lastName phone");

    const deliveryAddress = await Address.findById(orderBlock.deliveryAddressId);

    const merchant = await Merchant.findById(orderBlock.merchantId)
        .select("business phone");

    const businessOwner = await Business_Owner.findById(merchant.OwnerId);
    const contact = businessOwner?.phone

    const enrichedItems = [];

    for (const item of orderBlock.items) {
        const ItemModel = getItemModelByType(item.itemType);
        const itemDoc = await ItemModel.findById(item.itemId).lean();
        if (!itemDoc) continue;

        enrichedItems.push({
            itemId: item.itemId,
            name: itemDoc.name,
            quantity: item.quantity
        });
    }

    const today = new Date().toLocaleDateString("en-US", { weekday: "long" });
    const todayHours =
        merchant?.business?.hours?.find(h => h.day === today) || null;

    return {
        orderId: order._id,
        displayOrderId: String(order._id).slice(-6),
        status: orderBlock.status,

        customer: customer ? {
            customerId: customer?._id,
            name: `${customer.firstName} ${customer.lastName}`,
            phone: customer.phone || null,
            address: deliveryAddress
                ? `${deliveryAddress.address_line1 || ""} ${deliveryAddress.address_line2 || ""},
${deliveryAddress.city || ""}, ${deliveryAddress.state || ""}`
                : null,
            coordinates: deliveryAddress?.coordinates
                ? {
                    lat: deliveryAddress.coordinates.latitude,
                    lng: deliveryAddress.coordinates.longitude
                }
                : null
        } : null,

        restaurant: merchant ? {
            businessName: merchant.business?.businessName || null,
            address: merchant.business?.location?.complete_address || null,
            contact: contact || null,
            timing: todayHours
        } : null,

        orderDetails: {
            items: enrichedItems
        }
    };
};
