const DispatchJob = require('../models/DispachJob');
const Order = require('../models/Order');
const Driver = require('../models/Driver');
const { success, error } = require('../utils/response');
const paginate = require('../services/paginationService');


exports.createDispatchJob = async (req, res) => {
  try {
    const { orderId, driverId, status, assignedAt, eta } = req.body;

    if (!orderId) return error(res, 'orderId is required', 400);

    const orderExists = await Order.findById(orderId).select('_id');
    if (!orderExists) return error(res, 'Order not found', 404);
    // ✅ Check if driver already assigned
    if (driverId) {
      const existingJob = await DispatchJob.findOne({
        driverId,
        status: 'assigned'
      }).select('_id');
      if (existingJob) {
        return error(res, 'Driver is already assigned to another dispatch job', 400);
      }
    }

    const dispatchJob = new DispatchJob({
      orderId,
      driverId,
      status,
      assignedAt,
      eta
    });

    const saved = await dispatchJob.save();

    return success(res, 'Dispatch job created successfully', saved, 201);
  } catch (err) {
    return error(res, err.message, 500);
  }
};


exports.getAllDispatchJobs = async (req, res) => {
  try {
    const { page, limit } = req.query
    const filter = {};
    if (req.query.orderId) filter.orderId = req.query.orderId;
    if (req.query.driverId) filter.driverId = req.query.driverId;
    if (req.query.status) filter.status = req.query.status;

    const { pagination, list } = await paginate(DispatchJob, filter, { page, limit });

    return success(res, "Dispatch jobs fetched successfully", {
      pagination,
      list,
    });


  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.getDispatchJobById = async (req, res) => {
  try {
    const job = await DispatchJob.findById(req.params.id)


    if (!job) return error(res, 'Dispatch job not found', 404);

    return success(res, 'Dispatch job fetched successfully', job);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.updateDispatchJobById = async (req, res) => {
  try {
    const job = await DispatchJob.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    )

    if (!job) return error(res, 'Dispatch job not found', 404);

    return success(res, 'Dispatch job updated successfully', job);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

exports.deleteDispatchJobById = async (req, res) => {
  try {
    const job = await DispatchJob.findByIdAndDelete(req.params.id);

    if (!job) return error(res, 'Dispatch job not found', 404);

    return success(res, 'Dispatch job deleted successfully', job);
  } catch (err) {
    return error(res, err.message, 500);
  }
};
