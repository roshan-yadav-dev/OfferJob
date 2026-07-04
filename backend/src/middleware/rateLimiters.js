const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

const logger = require('../config/logger');

function securityRateLimit({
    windowMs,
    max,
    name,
    keyGenerator,
    skipSuccessfulRequests = false,
}) {
    return rateLimit({
        windowMs,
        max,
        standardHeaders: true,
        legacyHeaders: false,
        skipSuccessfulRequests,
        keyGenerator,
        handler: (req, res) => {
            logger.warn('Rate limit exceeded', {
                event: 'rate_limit_exceeded',
                limiter: name,
                request_id: req.requestId || null,
                user_id: req.user?._id?.toString?.() || null,
            });

            res.status(429).json({
                success: false,
                code: 'RATE_LIMITED',
                message: 'Too many requests. Please try again later.',
                ...(req.requestId ? { requestId: req.requestId } : {}),
            });
        },
    });
}

function authenticatedUserOrIpKey(req) {
    const ipKey = ipKeyGenerator(req.ip);
    const userId = req.user?._id?.toString?.();

    return userId ? `${ipKey}:user:${userId}` : ipKey;
}

const globalRateLimiter = securityRateLimit({
    name: 'global',
    windowMs: 15 * 60 * 1000,
    max: 100,
});

const loginRateLimiter = securityRateLimit({
    name: 'auth_login',
    windowMs: 15 * 60 * 1000,
    max: 8,
});

const registerRateLimiter = securityRateLimit({
    name: 'auth_register',
    windowMs: 60 * 60 * 1000,
    max: 5,
});

const forgotPasswordRateLimiter = securityRateLimit({
    name: 'auth_forgot_password',
    windowMs: 60 * 60 * 1000,
    max: 5,
});

const resetPasswordRateLimiter = securityRateLimit({
    name: 'auth_reset_password',
    windowMs: 60 * 60 * 1000,
    max: 8,
});

const resumeUploadRateLimiter = securityRateLimit({
    name: 'resume_upload',
    windowMs: 60 * 60 * 1000,
    max: 10,
    keyGenerator: authenticatedUserOrIpKey,
});

const preApplicationScoreRateLimiter = securityRateLimit({
    name: 'pre_application_ai_score',
    windowMs: 15 * 60 * 1000,
    max: 20,
    keyGenerator: authenticatedUserOrIpKey,
});

module.exports = {
    globalRateLimiter,
    loginRateLimiter,
    registerRateLimiter,
    forgotPasswordRateLimiter,
    resetPasswordRateLimiter,
    resumeUploadRateLimiter,
    preApplicationScoreRateLimiter,
};
