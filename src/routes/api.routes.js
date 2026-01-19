const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth.middleware');
const rateLimiter = require('../middlewares/rateLimiter.middleware');

// Public Endpoint with IP Limit (Global applies, but we can add specific)
router.get('/public', (req, res) => {
    res.json({ msg: 'This is a public endpoint' });
});

// Protected Endpoint with User Limit
// Free: 100/min, Paid: 1000/min
router.get('/dashboard', auth, rateLimiter({ type: 'user' }), (req, res) => {
    res.json({ msg: 'Welcome to the dashboard', user: req.user });
});

// Specific Endpoint Limit
// GET /reports 20 req / min
router.get('/reports', auth, rateLimiter({
    type: 'endpoint',
    limit: 20,
    endpointLimits: { '/api/reports': 20 } // The key will be endpoint:/api/reports:ip
}), (req, res) => {
    res.json({ msg: 'Here are your reports' });
});

module.exports = router;
