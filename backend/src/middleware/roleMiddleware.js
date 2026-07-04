const { sendErrorResponse } = require('../utils/appError');

const authorizeRoles = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return sendErrorResponse(
                res,
                403,
                'FORBIDDEN',
                'Access denied',
                req.requestId,
            );
        }

        next();
    };
};
module.exports = authorizeRoles;
