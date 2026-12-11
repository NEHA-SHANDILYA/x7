const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const AuditLogSchema = new Schema({
  actorId: { type: Schema.Types.ObjectId, ref: 'User' },
  action: { type: String },
  entity: { type: String },
  entityId: { type: Schema.Types.ObjectId },
  diff: { type: Schema.Types.Mixed },
  ip: { type: String },
  ts: { type: Date, default: Date.now }
});

module.exports = mongoose.model('AuditLog', AuditLogSchema);
