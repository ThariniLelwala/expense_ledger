/**
 * Sliding window rate limiter middleware with pluggable store support.
 * @param {Object} options
 * @param {number} options.windowMs - Time window in milliseconds (default: 15 mins)
 * @param {number} options.max - Max requests allowed within windowMs (default: 30)
 * @param {string} options.message - Error message when rate limit exceeded
 * @param {Object} options.store - Custom store implementation (must implement hit(key))
 */
module.exports = function createRateLimiter(options = {}) {
    const windowMs = options.windowMs || 15 * 60 * 1000;
    const max = options.max || 30;
    const message = options.message || 'Too many requests, please try again later.';
    
    // Default in-memory store for local development
    const defaultMemoryStore = {
        hits: new Map(),
        cleanupInterval: null,
        
        init() {
            if (!this.cleanupInterval) {
                this.cleanupInterval = setInterval(() => {
                    const now = Date.now();
                    for (const [key, timestamps] of this.hits.entries()) {
                        const valid = timestamps.filter(time => now - time < windowMs);
                        if (valid.length === 0) {
                            this.hits.delete(key);
                        } else {
                            this.hits.set(key, valid);
                        }
                    }
                }, 5 * 60 * 1000);
                if (typeof this.cleanupInterval.unref === 'function') {
                    this.cleanupInterval.unref();
                }
            }
        },

        async hit(key) {
            this.init();
            const now = Date.now();
            const timestamps = this.hits.get(key) || [];
            const validTimestamps = timestamps.filter(time => now - time < windowMs);

            if (validTimestamps.length >= max) {
                const oldest = validTimestamps[0];
                const retryAfter = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
                return { exceeded: true, retryAfter };
            }

            validTimestamps.push(now);
            this.hits.set(key, validTimestamps);
            return { exceeded: false };
        }
    };

    const store = options.store || defaultMemoryStore;

    return async (req, res, next) => {
        const ip = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
        const token = req.params.token || '';
        const key = `${ip}:${token}`;

        try {
            const result = await store.hit(key);
            if (result.exceeded) {
                res.setHeader('Retry-After', result.retryAfter);
                return res.status(429).json({ error: message, retryAfter: result.retryAfter });
            }
            next();
        } catch (err) {
            // Fail-open standard: Log store errors but don't block API access
            console.error('[RateLimiter Error] PLuggable store failed:', err);
            next();
        }
    };
};
