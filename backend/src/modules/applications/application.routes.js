const express = require('express');

const {
    applyToJobController,
    getMyApplicationsController,
    getPreApplicationScoreController,
    getStudentDashboardController,
} = require('./application.controller');

const protect = require('../../middleware/authMiddleware');

const authorizeRoles = require('../../middleware/roleMiddleware');
const {
    preApplicationScoreRateLimiter,
} = require('../../middleware/rateLimiters');

const router = express.Router();

// Student Apply To Job
router.post('/apply', protect, authorizeRoles('student'), applyToJobController);

// Student Get Pre-Application AI Match Score
router.post(
    '/pre-application-score',
    protect,
    authorizeRoles('student'),
    preApplicationScoreRateLimiter,
    getPreApplicationScoreController,
);

// Student View Own Applications
router.get(
    '/my-applications',
    protect,
    authorizeRoles('student'),
    getMyApplicationsController,
);

// Student Dashboard Stats
router.get(
    '/student/dashboard',
    protect,
    authorizeRoles('student'),
    getStudentDashboardController,
);

module.exports = router;
