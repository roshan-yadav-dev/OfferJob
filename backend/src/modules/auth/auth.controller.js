const asyncHandler = require('../../utils/asyncHandler');
const generateToken = require('../../utils/generateToken');
const logger = require('../../config/logger');

const {
    registerUser,
    loginUser,
    requestPasswordReset,
    resetPassword,
} = require('./auth.service');
const { updateUserProfile, getUserProfile } = require('../users/user.service');
const {
    dispatchEmail,
    sendWelcomeEmail,
    sendPasswordResetEmail,
} = require('../../services/emailService');

function buildRegistrationPayload(body) {
    return {
        name: body.name,
        email: body.email,
        password: body.password,
        ...(body.role ? { role: body.role } : {}),
    };
}

// Register Controller
const register = async (req, res) => {
    try {
        const user = await registerUser(buildRegistrationPayload(req.body));

        const token = generateToken(user._id);

        dispatchEmail(() =>
            sendWelcomeEmail({
                userId: user._id,
                email: user.email,
                name: user.name,
            }),
        );

        res.status(201).json({
            success: true,
            message: 'User registered successfully',
            token,
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                resumeUrl: user.resumeUrl,
                resumePublicId: user.resumePublicId,
            },
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

// Login Controller
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await loginUser(email, password);

        const token = generateToken(user._id);

        logger.info('Login successful', {
            event: 'login_success',
            user_id: user._id.toString(),
            role: user.role,
        });

        if (user.role === 'admin') {
            logger.info('Admin login successful', {
                event: 'admin_login_success',
                user_id: user._id.toString(),
            });
        }

        res.status(200).json({
            success: true,
            message: 'Login successful',
            token,
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                resumeUrl: user.resumeUrl,
                resumePublicId: user.resumePublicId,
                mobileNumber: user.mobileNumber,
                city: user.city,
                state: user.state,
                collegeName: user.collegeName,
                currentCGPA: user.currentCGPA,
                currentSemester: user.currentSemester,
                passoutYear: user.passoutYear,
                companyName: user.companyName,
                currentPosition: user.currentPosition,
                address: user.address,
            },
        });
    } catch (error) {
        const statusCode = error.statusCode === 403 ? 403 : 401;

        logger.warn('Login failed', {
            event: 'login_failure',
            reason: statusCode === 403 ? 'inactive_account' : 'invalid_credentials',
        });

        res.status(statusCode).json({
            success: false,
            message:
                statusCode === 403
                    ? 'Account is not active'
                    : 'Invalid credentials',
        });
    }
};

const getMe = async (req, res) => {
    res.status(200).json({
        success: true,
        user: req.user,
    });
};

// Get User Profile
const getProfile = asyncHandler(async (req, res) => {
    const profile = await getUserProfile(req.user._id);

    res.status(200).json({
        success: true,
        profile,
    });
});

// Update User Profile
const updateProfile = asyncHandler(async (req, res) => {
    const profile = await updateUserProfile(req.user._id, req.body);

    res.status(200).json({
        success: true,
        message: 'Profile updated successfully',
        user: profile,
    });
});

const forgotPassword = asyncHandler(async (req, res) => {
    const { email } = req.body;

    const resetData = await requestPasswordReset(email);

    logger.info('Password reset requested', {
        event: 'password_reset_requested',
    });

    if (resetData) {
        dispatchEmail(() =>
            sendPasswordResetEmail({
                userId: resetData.user._id,
                email: resetData.user.email,
                name: resetData.user.name,
                resetToken: resetData.resetToken,
            }),
        );
    }

    res.status(200).json({
        success: true,
        message:
            'If an account exists with that email, a password reset link has been sent.',
    });
});

const resetPasswordController = asyncHandler(async (req, res) => {
    const { token } = req.params;
    const { password } = req.body;

    await resetPassword(token, password);

    logger.info('Password reset completed', {
        event: 'password_reset_completed',
    });

    res.status(200).json({
        success: true,
        message: 'Password reset successful. You can now log in.',
    });
});

module.exports = {
    register,
    login,
    getMe,
    getProfile,
    updateProfile,
    forgotPassword,
    resetPasswordController,
};
