const { randomUUID } = require('crypto');

const REQUEST_ID_HEADER = 'X-Request-Id';
const SAFE_REQUEST_ID_PATTERN = /^[A-Za-z0-9._:-]{8,128}$/;

function requestIdMiddleware(req, res, next) {
    const incomingRequestId = req.get(REQUEST_ID_HEADER);
    const requestId = SAFE_REQUEST_ID_PATTERN.test(incomingRequestId || '')
        ? incomingRequestId
        : randomUUID();

    req.requestId = requestId;
    res.setHeader(REQUEST_ID_HEADER, requestId);

    next();
}

module.exports = requestIdMiddleware;
