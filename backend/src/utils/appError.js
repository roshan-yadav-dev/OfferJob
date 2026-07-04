function createAppError(message, statusCode = 500, code = 'INTERNAL_ERROR') {
    const error = new Error(message);
    error.statusCode = statusCode;
    error.code = code;
    return error;
}

function sendErrorResponse(res, statusCode, code, message, requestId) {
    return res.status(statusCode).json({
        success: false,
        code,
        message,
        ...(requestId ? { requestId } : {}),
    });
}

module.exports = {
    createAppError,
    sendErrorResponse,
};
