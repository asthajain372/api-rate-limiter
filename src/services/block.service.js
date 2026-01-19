const redis = require('../config/redis');

const BLOCK_PREFIX = 'block:';
const BLACKLIST_SET = 'blacklist:ip';
const WHITELIST_SET = 'whitelist:ip';

class BlockService {
    /**
     * Block a key (user or IP) for a duration
     * @param {string} key - Identifier
     * @param {number} durationSeconds - Duration in seconds
     */
    static async block(key, durationSeconds) {
        await redis.set(`${BLOCK_PREFIX}${key}`, '1', 'EX', durationSeconds);
    }

    /**
     * Check if a key is blocked
     * @param {string} key - Identifier
     * @returns {Promise<boolean>}
     */
    static async isBlocked(key) {
        const blocked = await redis.get(`${BLOCK_PREFIX}${key}`);
        return !!blocked;
    }

    /**
     * Add IP to blacklist
     * @param {string} ip 
     */
    static async addToBlacklist(ip) {
        await redis.sadd(BLACKLIST_SET, ip);
    }

    /**
     * Check if IP is blacklisted
     * @param {string} ip 
     * @returns {Promise<boolean>}
     */
    static async isBlacklisted(ip) {
        const isMember = await redis.sismember(BLACKLIST_SET, ip);
        return isMember === 1;
    }

    /**
     * Add IP to whitelist
     * @param {string} ip 
     */
    static async addToWhitelist(ip) {
        await redis.sadd(WHITELIST_SET, ip);
    }

    /**
     * Check if IP is whitelisted
     * @param {string} ip 
     * @returns {Promise<boolean>}
     */
    static async isWhitelisted(ip) {
        const isMember = await redis.sismember(WHITELIST_SET, ip);
        return isMember === 1;
    }
}

module.exports = BlockService;
