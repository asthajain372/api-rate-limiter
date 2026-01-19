const redis = require('../config/redis');
const BlockService = require('./block.service');

class RateLimiterService {
    /**
     * Check rate limit using Sliding Window algorithm
     * @param {string} key - Unique identifier (e.g., ip:127.0.0.1)
     * @param {number} limit - Max requests
     * @param {number} windowSeconds - Window size in seconds
     * @returns {Promise<{allowed: boolean, remaining: number, reset: number, current: number}>}
     */
    static async checkLimit(key, limit, windowSeconds) {
        const now = Date.now();
        const windowStart = now - windowSeconds * 1000;
        const redisKey = `ratelimit:${key}`;

        // Use a transaction (pipeline) for atomicity
        const multi = redis.multi();

        // Remove requests older than the window
        multi.zremrangebyscore(redisKey, 0, windowStart);

        // Count requests in current window
        multi.zcard(redisKey);

        // Add current request timestamp (only if we are going to allow it, but we need to check count first)
        // However, in sliding window with ZSET, we usually add first then check, or check then add.
        // To be strict, we should check count first. But ZCARD is O(1).
        // Let's do: REMOVE -> COUNT -> (if count < limit) ADD -> EXPIRE

        // We can't conditionally ADD inside a pipeline based on the result of previous commands in the SAME pipeline without Lua.
        // So we will use a Lua script for true atomicity and efficiency.

        const script = `
      local key = KEYS[1]
      local limit = tonumber(ARGV[1])
      local windowStart = tonumber(ARGV[2])
      local now = tonumber(ARGV[3])
      local windowSeconds = tonumber(ARGV[4])

      -- Remove old entries
      redis.call('ZREMRANGEBYSCORE', key, 0, windowStart)

      -- Count current entries
      local count = redis.call('ZCARD', key)

      if count < limit then
        -- Add new entry
        redis.call('ZADD', key, now, now)
        -- Set expiry to clean up if inactive
        redis.call('EXPIRE', key, windowSeconds + 1)
        return {1, count + 1} -- Allowed, new count
      else
        return {0, count} -- Denied, current count
      end
    `;

        try {
            const result = await redis.eval(script, 1, redisKey, limit, windowStart, now, windowSeconds);
            const allowed = result[0] === 1;
            const currentCount = result[1];
            const remaining = Math.max(0, limit - currentCount);
            const resetTime = Math.ceil((now + windowSeconds * 1000) / 1000); // Rough estimate of reset, or we could return oldest timestamp

            return {
                allowed,
                remaining,
                reset: resetTime,
                current: currentCount
            };
        } catch (err) {
            console.error('Rate Limiter Redis Error:', err);
            // Fail open or closed? Usually fail open to avoid downtime, but for security fail closed.
            // Let's fail open for now but log error.
            return { allowed: true, remaining: 1, reset: 0, current: 0 };
        }
    }
}

module.exports = RateLimiterService;
