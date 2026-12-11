const { getIO } = require("../sockets/socket");
const Merchant = require("../models/Merchant");
const Address = require("../models/Address");
const Customer = require("../models/Customer");

module.exports = async function emitCustomerOrderUpdate({
    order,
    status,
    message,
    driver,
    extra = {}
}) {
    const io = getIO();

    const orderBlock = order.orders[0];

    const customer = await Customer.findById(order.customerId);
    const customerId = customer._id;

    console.log(`customerId:`, customerId);


    // Destination 
    let destination = null;

    if (["picked_up", "reached_drop"].includes(status)) {
        const address = await Address.findById(orderBlock.deliveryAddressId);
        destination = address?.coordinates
            ? {
                lat: address.coordinates.latitude,
                lng: address.coordinates.longitude
            }
            : null;
    } else {
        const merchant = await Merchant.findById(orderBlock.merchantId);
        destination = merchant?.business?.location?.coordinates
            ? {
                lat: merchant.business.location.coordinates.latitude,
                lng: merchant.business.location.coordinates.longitude
            }
            : null;
    }

    const payload = {
        orderId: order._id,
        status,
        customerId: customerId,
        message,
        driverDetails: {
            id: driver._id,
            fullName: `${driver.firstName} ${driver.lastName}`,
            rating: driver.rating,
            phone: driver.phone,
            profilePic: driver.profilePic,
            vehicleDetails: driver.documents?.vehicleDetails || null
        },

        coordinates: {
            lat: driver.location.coordinates[1],
            lng: driver.location.coordinates[0]
        },

        destination, // restaurant OR customer

        updatedAt: new Date(),

        ...extra
    };

    console.log(`payload:`,payload);
    
    
    io.of("/customers")
        .to(`customer:${order.customerId}`)
        .emit("order:update", payload);
};
