const logger = require('../config/logger');

const DEFAULT_ERROR_CODES = {
    400: 'BAD_REQUEST',
    401: 'UNAUTHENTICATED',
    403: 'FORBIDDEN',
    404: 'NOT_FOUND',
    409: 'CONFLICT',
    422: 'VALIDATION_ERROR',
    429: 'RATE_LIMITED',
    503: 'SERVICE_UNAVAILABLE',
};

const errorHandler = (err, req, res, next) => {
    const isCastError = err.name === 'CastError';
    const statusCode = isCastError ? 400 : err.statusCode || err.status || 500;
    const safeStatusCode = statusCode >= 400 && statusCode < 600 ? statusCode : 500;
    const code =
        (isCastError ? 'BAD_REQUEST' : null) ||
        (typeof err.code === 'string' ? err.code : null) ||
        DEFAULT_ERROR_CODES[safeStatusCode] ||
        'INTERNAL_ERROR';

    const message =
        safeStatusCode >= 500
            ? 'Server Error'
            : isCastError
              ? 'Invalid request identifier'
              : err.message || 'Server Error';

    if (safeStatusCode >= 500) {
        logger.error('Unhandled request error', {
            request_id: req.requestId || null,
            method: req.method,
            route: req.originalUrl,
            error_name: err.name,
            error_code: code,
        });
    }

    res.status(safeStatusCode).json({
        success: false,
        code,
        message,
        ...(req.requestId ? { requestId: req.requestId } : {}),
    });
};

module.exports = errorHandler;
