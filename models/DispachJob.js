const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const DispatchJobSchema = new Schema({
  orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true },
  driverId: { type: Schema.Types.ObjectId, ref: 'Driver' },
  status: { type: String, default: 'pending' },
  assignedAt: { type: Date },
  eta: { type: Date },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('DispatchJob', DispatchJobSchema);
