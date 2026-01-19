const mongoose = require('mongoose');

const AuditLogSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    },
    ip: {
        type: String,
        required: true,
    },
    endpoint: {
        type: String,
        required: true,
    },
    method: {
        type: String,
        required: true,
    },
    reason: {
        type: String, // e.g., 'Rate Limit Exceeded', 'Blocked IP'
        required: true,
    },
    meta: {
        type: Object, // Store limit details, etc.
    },
    timestamp: {
        type: Date,
        default: Date.now,
    },
});

module.exports = mongoose.model('AuditLog', AuditLogSchema);
