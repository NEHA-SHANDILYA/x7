const Payment = require('../models/Payment');
const Order = require('../models/Order');
const { success, error } = require('../utils/response');
const paginate = require('../services/paginationService');


exports.createPayment = async (req, res) => {
  try {
    const { orderId, provider, method, amount, status, txRef } = req.body;

    if (!orderId || !amount) {
      return error(res, 'orderId and amount are required', 400);
    }

    const orderExists = await Order.findById(orderId).select('_id');
    if (!orderExists) {
      return error(res, 'Order not found', 404);
    }

    const payment = new Payment({
      orderId,
      provider,
      method,
      amount,
      status,
      txRef
    });

    const saved = await payment.save();
    return success(res, 'Payment created successfully', saved, 201);
  } catch (err) {
    return error(res, err.message, 500);
  }
};


exports.getAllPayments = async (req, res) => {
  try {
    const {page,limit} = req.query;
    const filter = {};
    if (req.query.orderId) filter.orderId = req.query.orderId;
    if (req.query.status) filter.status = req.query.status;

    const { pagination, list } = await paginate(Payment, filter, { page, limit });

    return success(res, 'Payments fetched successfully', { pagination, list });
  } catch (err) {
    return error(res, err.message, 500);
  }
};


exports.getPaymentById = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      return error(res, 'Payment not found', 404);
    }
    return success(res, 'Payment fetched successfully', payment);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

// Update payment by ID
exports.updatePaymentById = async (req, res) => {
  try {
    const payment = await Payment.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!payment) {
      return error(res, 'Payment not found', 404);
    }
    return success(res, 'Payment updated successfully', payment);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

// Delete payment by ID
exports.deletePaymentById = async (req, res) => {
  try {
    const payment = await Payment.findByIdAndDelete(req.params.id);
    if (!payment) {
      return error(res, 'Payment not found', 404);
    }
    return success(res, 'Payment deleted successfully', payment);
  } catch (err) {
    return error(res, err.message, 500);
  }
};
