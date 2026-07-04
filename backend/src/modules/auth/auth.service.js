const User = require('../users/user.model');
const crypto = require('crypto');

const PUBLIC_REGISTRATION_ROLES = new Set(['student', 'recruiter']);

function createAuthError(message, statusCode = 401) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

// Register User
const registerUser = async (userData) => {
    const registrationPayload = {
        name: userData.name,
        email: userData.email,
        password: userData.password,
        role: userData.role || 'student',
    };

    if (!PUBLIC_REGISTRATION_ROLES.has(registrationPayload.role)) {
        throw new Error('Invalid registration role');
    }

    const existingUser = await User.findOne({
        email: registrationPayload.email,
    });

    if (existingUser) {
        throw new Error('User already exists');
    }

    const user = await User.create({
        name: registrationPayload.name,
        email: registrationPayload.email,
        password: registrationPayload.password,
        role: registrationPayload.role,
        isActive: true,
    });

    return user;
};

// Login User
// Login User
const loginUser = async (email, password) => {
    if (typeof email !== 'string' || typeof password !== 'string') {
        throw createAuthError('Invalid credentials');
    }

    // Normal User Login
    const user = await User.findOne({ email });

    if (!user) {
        throw createAuthError('Invalid credentials');
    }

    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
        throw createAuthError('Invalid credentials');
    }

    if (user.isActive === false) {
        throw createAuthError('Account is not active', 403);
    }

    return user;
};
const requestPasswordReset = async (email) => {
    if (typeof email !== 'string') {
        return null;
    }

    const user = await User.findOne({ email });

    if (!user) {
        return null;
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto
        .createHash('sha256')
        .update(resetToken)
        .digest('hex');

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpire = Date.now() + 10 * 60 * 1000;
    await user.save({ validateBeforeSave: false });

    return { user, resetToken };
};

const resetPassword = async (token, newPassword) => {
    if (typeof token !== 'string' || typeof newPassword !== 'string') {
        throw createAuthError('Invalid or expired reset token', 400);
    }

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
        resetPasswordToken: hashedToken,
        resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) {
        throw createAuthError('Invalid or expired reset token', 400);
    }

    user.password = newPassword;
    user.resetPasswordToken = null;
    user.resetPasswordExpire = null;
    await user.save();

    return user;
};

module.exports = {
    registerUser,
    loginUser,
    requestPasswordReset,
    resetPassword,
};
