
const Address = require('../models/Address');
const Customer = require('../models/Customer');
const { success, error } = require('../utils/response');


exports.addAddress = async (req, res) => {
  try {
 const customerId = req.body.customerId;

    if (!customerId) {
      return error(res, 'Customer ID is required', 400);
    }

    const customer = await Customer.findById(customerId);
    if (!customer) {
      return error(res, 'Customer not found', 404);
    }

    const address = new Address({
      customer: customerId,
      ...req.body
    });

    await address.save();
    return success(res, 'Address added successfully', address, 201);
  } catch (err) {
    return error(res, err.message, 500);
  }
};



exports.getAllAddresses = async (req, res) => {
  try {

    const addresses = await Address.find();
    return success(res, 'Addresses fetched successfully', addresses);
  } catch (err) {
    return error(res, err.message, 500);
  }
};


exports.getAddressById = async (req, res) => {
  try {
    const address = await Address.findById(req.params.id);
    if (!address) {
      return error(res, 'Address not found', 404);
    }
    return success(res, 'Address fetched successfully', address);
  } catch (err) {
    return error(res, err.message, 500);
  }
};


exports.getAddressesByCustomerId = async (req, res) => {
  try {
    const addresses = await Address.find({ customerId: req.params.customerId });

    return success(res, 'Customer addresses fetched successfully', addresses);
  } catch (err) {
    return error(res, err.message, 500);
  }
};


exports.updateAddressById = async (req, res) => {
  try {
    const address = await Address.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    if (!address) {
      return error(res, 'Address not found', 404);
    }
    return success(res, 'Address updated successfully', address);
  } catch (err) {
    return error(res, err.message, 500);
  }
};


exports.deleteAddressById = async (req, res) => {
  try {
    const address = await Address.findByIdAndDelete(req.params.id);
    if (!address) {
      return error(res, 'Address not found', 404);
    }
    return success(res, 'Address deleted successfully');
  } catch (err) {
    return error(res, err.message, 500);
  }
};
