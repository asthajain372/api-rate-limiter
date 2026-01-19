const RateLimiterService = require('../services/rateLimiter.service');
const BlockService = require('../services/block.service');
const AuditLog = require('../models/AuditLog');

/**
 * Rate Limiter Middleware Factory
 * @param {Object} options
 * @param {string} options.type - 'ip', 'user', 'endpoint'
 * @param {number} options.limit - Default limit
 * @param {number} options.window - Window in seconds
 * @param {boolean} options.blockOnViolation - Whether to temporarily block on repeated violations
 */
const rateLimiter = (options) => {
    return async (req, res, next) => {
        try {
            const ip = req.ip || req.connection.remoteAddress;
            const userId = req.user ? req.user.id : null;
            const userRole = req.user ? req.user.role : 'guest';
            const userPlan = req.user ? req.user.plan : 'free';
            const endpoint = req.originalUrl;
            const method = req.method;

            // 1. Check Whitelist/Blacklist (IP based)
            if (await BlockService.isWhitelisted(ip)) {
                return next();
            }
            if (await BlockService.isBlacklisted(ip)) {
                return res.status(403).json({ error: 'Access Denied: IP Blacklisted' });
            }

            // 2. Determine Key and Limit based on Strategy
            let key = '';
            let limit = options.limit;
            let window = options.window || 60;

            if (options.type === 'ip') {
                key = `ip:${ip}`;
                // Per-IP Limit: 200 req/min
                limit = 200;
            } else if (options.type === 'user') {
                if (!userId) {
                    // If user strategy but no user, fall back to IP or skip? 
                    // Requirement says "Applies even if user is authenticated" for IP limit.
                    // But for User limit, we need a user.
                    return next();
                }
                key = `user:${userId}`;

                // Role/Plan based limits
                if (userRole === 'admin') {
                    return next(); // Admin Unlimited
                }
                limit = userPlan === 'paid' ? 1000 : 100;
            } else if (options.type === 'endpoint') {
                // Endpoint limits can be specific
                key = `endpoint:${endpoint}:${ip}`; // Rate limit endpoint per IP usually
                // Example overrides could be passed in options or looked up
                if (options.endpointLimits && options.endpointLimits[endpoint]) {
                    limit = options.endpointLimits[endpoint];
                }
            }

            // 3. Check Temporary Block
            if (await BlockService.isBlocked(key)) {
                return res.status(429).json({
                    error: 'Too Many Requests',
                    message: 'You are temporarily blocked due to repeated violations.',
                    retryAfter: 300 // Just a placeholder, ideally calculate remaining TTL
                });
            }

            // 4. Check Rate Limit
            const result = await RateLimiterService.checkLimit(key, limit, window);

            // Set Headers
            res.setHeader('X-RateLimit-Limit', limit);
            res.setHeader('X-RateLimit-Remaining', result.remaining);
            res.setHeader('X-RateLimit-Reset', result.reset);

            if (!result.allowed) {
                // 5. Handle Violation

                // Log to Audit
                await AuditLog.create({
                    userId,
                    ip,
                    endpoint,
                    method,
                    reason: 'Rate Limit Exceeded',
                    meta: { limit, window, type: options.type }
                });

                // Progressive Blocking Logic (Simplified)
                // If we want to block after N violations, we need another counter.
                // For now, let's say if they exceed limit by X amount or just on every 429?
                // Requirement: "If a user/IP violates limits N times, block for..."
                // We can use a separate counter for "violations".

                const violationKey = `violation:${key}`;
                const violations = await RateLimiterService.checkLimit(violationKey, 5, 600); // 5 violations in 10 mins

                if (!violations.allowed) {
                    // Block for 5 minutes
                    await BlockService.block(key, 300);
                    return res.status(429).json({
                        error: 'Rate limit exceeded',
                        message: 'You have been temporarily blocked for 5 minutes.',
                        retryAfter: 300
                    });
                }

                return res.status(429).json({
                    error: 'Rate limit exceeded',
                    retryAfter: result.reset - Math.floor(Date.now() / 1000)
                });
            }

            next();
        } catch (err) {
            console.error('Rate Limiter Middleware Error:', err);
            next(); // Fail open
        }
    };
};

module.exports = rateLimiter;
