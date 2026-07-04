const jwt = require('jsonwebtoken');
const User = require('../modules/users/user.model');
const config = require('../config/env');
const { sendErrorResponse } = require('../utils/appError');

// Protect Middleware
const protect = async (req, res, next) => {
    try {
        let token;

        // Check Authorization Header
        if (
            req.headers.authorization &&
            req.headers.authorization.startsWith('Bearer')
        ) {
            token = req.headers.authorization.split(' ')[1];
        }

        // No Token
        if (!token) {
            return sendErrorResponse(
                res,
                401,
                'UNAUTHENTICATED',
                'Not authorized, token missing',
                req.requestId,
            );
        }

        // Verify Token
        const decoded = jwt.verify(token, config.JWT_SECRET);

        const user = await User.findById(decoded.id).select('-password');

        if (!user || user.isActive === false) {
            return sendErrorResponse(
                res,
                401,
                'UNAUTHENTICATED',
                'Invalid token',
                req.requestId,
            );
        }

        req.user = user;

        next();
    } catch (error) {
        return sendErrorResponse(
            res,
            401,
            'UNAUTHENTICATED',
            'Invalid token',
            req.requestId,
        );
    }
};

module.exports = protect;
