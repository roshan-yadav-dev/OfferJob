const { body, param, validationResult } = require('express-validator');

const PASSWORD_MIN_LENGTH = 10;
const PASSWORD_MAX_LENGTH = 128;

const passwordValidation = (field = 'password') =>
    body(field)
        .exists({ checkFalsy: true })
        .withMessage('Password is required')
        .bail()
        .isString()
        .withMessage('Password must be a string')
        .bail()
        .isLength({
            min: PASSWORD_MIN_LENGTH,
            max: PASSWORD_MAX_LENGTH,
        })
        .withMessage(
            `Password must be between ${PASSWORD_MIN_LENGTH} and ${PASSWORD_MAX_LENGTH} characters`,
        );

const emailValidation = () =>
    body('email')
        .exists({ checkFalsy: true })
        .withMessage('Valid email required')
        .bail()
        .isString()
        .withMessage('Valid email required')
        .bail()
        .trim()
        .normalizeEmail()
        .isEmail()
        .withMessage('Valid email required')
        .bail()
        .isLength({ max: 254 })
        .withMessage('Valid email required');

// Register Validation Rules
const registerValidation = [
    body('name')
        .exists({ checkFalsy: true })
        .withMessage('Name is required')
        .bail()
        .isString()
        .withMessage('Name must be a string')
        .bail()
        .trim()
        .isLength({ min: 2, max: 80 })
        .withMessage('Name must be between 2 and 80 characters'),

    emailValidation(),

    passwordValidation(),

    body('role')
        .optional()
        .isString()
        .withMessage('Invalid registration role')
        .bail()
        .isIn(['student', 'recruiter'])
        .withMessage('Invalid registration role'),
];

const loginValidation = [
    emailValidation(),
    body('password')
        .exists({ checkFalsy: true })
        .withMessage('Password is required')
        .bail()
        .isString()
        .withMessage('Password must be a string')
        .bail()
        .isLength({ min: 1, max: PASSWORD_MAX_LENGTH })
        .withMessage('Invalid credentials'),
];

const forgotPasswordValidation = [
    emailValidation(),
];

const resetPasswordValidation = [
    param('token')
        .exists({ checkFalsy: true })
        .withMessage('Invalid or expired reset token')
        .bail()
        .isString()
        .withMessage('Invalid or expired reset token')
        .bail()
        .isLength({ min: 64, max: 64 })
        .withMessage('Invalid or expired reset token')
        .bail()
        .isHexadecimal()
        .withMessage('Invalid or expired reset token'),

    passwordValidation(),
];

const updateProfileValidation = [
    body('name')
        .optional()
        .isString()
        .withMessage('Name must be a string')
        .bail()
        .trim()
        .isLength({ min: 2, max: 80 })
        .withMessage('Name must be between 2 and 80 characters'),

    body('email')
        .optional()
        .isString()
        .withMessage('Valid email required')
        .bail()
        .trim()
        .normalizeEmail()
        .isEmail()
        .withMessage('Valid email required')
        .bail()
        .isLength({ max: 254 })
        .withMessage('Valid email required'),

    body('password')
        .not()
        .exists()
        .withMessage('Password cannot be updated from this endpoint'),
    body('role')
        .not()
        .exists()
        .withMessage('Role cannot be updated from this endpoint'),
];

// Validation Middleware - Convert errors to object format
const validate = (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        // Convert array of errors to object format for consistency
        const errorObj = {};
        errors.array().forEach((err) => {
            errorObj[err.path || err.param] = err.msg;
        });

        return res.status(400).json({
            success: false,
            code: 'VALIDATION_ERROR',
            message: 'Validation failed',
            errors: errorObj,
            ...(req.requestId ? { requestId: req.requestId } : {}),
        });
    }

    next();
};

module.exports = {
    PASSWORD_MIN_LENGTH,
    PASSWORD_MAX_LENGTH,
    registerValidation,
    loginValidation,
    forgotPasswordValidation,
    resetPasswordValidation,
    updateProfileValidation,
    validate,
};
