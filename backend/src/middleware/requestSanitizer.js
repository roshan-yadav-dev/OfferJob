const { sendErrorResponse } = require('../utils/appError');

function isPlainObject(value) {
    return (
        value !== null &&
        typeof value === 'object' &&
        !Array.isArray(value) &&
        Object.getPrototypeOf(value) === Object.prototype
    );
}

function sanitizeValue(value) {
    if (Array.isArray(value)) {
        let changed = false;
        const sanitized = value.map((item) => {
            const result = sanitizeValue(item);
            changed = changed || result.changed;
            return result.value;
        });

        return { value: sanitized, changed };
    }

    if (!isPlainObject(value)) {
        return { value, changed: false };
    }

    let changed = false;
    const sanitized = {};

    Object.entries(value).forEach(([key, nestedValue]) => {
        if (key.includes('$') || key.includes('.')) {
            changed = true;
            return;
        }

        const result = sanitizeValue(nestedValue);
        changed = changed || result.changed;
        sanitized[key] = result.value;
    });

    return { value: sanitized, changed };
}

function requestSanitizer(req, res, next) {
    const bodyResult = sanitizeValue(req.body);
    const queryResult = sanitizeValue(req.query);
    const paramsResult = sanitizeValue(req.params);

    if (bodyResult.changed || queryResult.changed || paramsResult.changed) {
        return sendErrorResponse(
            res,
            400,
            'INVALID_REQUEST_PAYLOAD',
            'Invalid request payload',
            req.requestId,
        );
    }

    req.body = bodyResult.value;

    next();
}

module.exports = requestSanitizer;
