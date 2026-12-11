const Customer = require("../models/Customer");
const Merchant = require("../models/Merchant");

const buildOrderAcceptedPayload = async (order, driverId) => {
    const orderBlock = order.orders[0];
    const merchantId = order.orders[0].merchantId;
    const customerId = order.customerId;

    const merchant = await Merchant.findById(merchantId)
        .select("business");

    const customer = await Customer.findById(customerId)
        .select("firstName lastName phone nickName");

    const customerName = [
        customer.firstName,
        customer.lastName
    ].filter(Boolean).join(" ") || customer.nickName;

    return {
        orderId: order._id,
        status: orderBlock.status,
        hasActiveOrder: true,
        businessName: merchant.business.businessName,
        address: merchant.business.location.coordinates,
        coordinates: {
            lat: merchant.business.location.coordinates.latitude,
            lng: merchant.business.location.coordinates.longitude
        },
        customer: {
            id: customer._id,
            name: customerName,
            phone: customer.phone
        }
    };
}

module.exports = { buildOrderAcceptedPayload }
