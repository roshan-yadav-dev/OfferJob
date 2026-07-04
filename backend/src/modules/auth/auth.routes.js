const express = require('express');

const protect = require('../../middleware/authMiddleware');

const {
    registerValidation,
    loginValidation,
    forgotPasswordValidation,
    resetPasswordValidation,
    updateProfileValidation,
    validate,
} = require('../../validators/auth.validator');
const {
    loginRateLimiter,
    registerRateLimiter,
    forgotPasswordRateLimiter,
    resetPasswordRateLimiter,
} = require('../../middleware/rateLimiters');

const {
    register,
    login,
    getMe,
    getProfile,
    updateProfile,
    forgotPassword,
    resetPasswordController,
} = require('./auth.controller');

const router = express.Router();

router.post(
    '/register',
    registerRateLimiter,
    registerValidation,
    validate,
    register,
);
router.get('/me', protect, getMe);
router.get('/profile', protect, getProfile);
router.patch('/profile', protect, updateProfileValidation, validate, updateProfile);

router.post('/login', loginRateLimiter, loginValidation, validate, login);
router.post(
    '/forgot-password',
    forgotPasswordRateLimiter,
    forgotPasswordValidation,
    validate,
    forgotPassword,
);
router.post(
    '/reset-password/:token',
    resetPasswordRateLimiter,
    resetPasswordValidation,
    validate,
    resetPasswordController,
);

module.exports = router;
