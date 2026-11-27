const AuditLog = require('../models/AuditLog');

// Audit failures must never break the main request.
module.exports = async function logAction(action, performedBy, details = {}) {
  try {
    await AuditLog.create({ action, performedBy, details });
  } catch (err) {
    console.error('Audit log failed:', err.message);
  }
};
