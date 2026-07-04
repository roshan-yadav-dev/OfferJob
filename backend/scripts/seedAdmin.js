/**
 * Seed a platform admin user.
 * Usage: node scripts/seedAdmin.js
 *
 * Env: ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME
 */
require('dotenv').config();
const mongoose = require('mongoose');

const User = require('../src/modules/users/user.model');
const config = require('../src/config/env');
const {
    PASSWORD_MIN_LENGTH,
    PASSWORD_MAX_LENGTH,
} = require('../src/validators/auth.validator');

function requireEnv(name) {
    const value = process.env[name];

    if (!value || !value.trim()) {
        throw new Error(`${name} is required`);
    }

    return value.trim();
}

function validateAdminInput({ email, password, name }) {
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email) || email.length > 254) {
        throw new Error('ADMIN_EMAIL must be a valid email address');
    }

    if (
        password.length < PASSWORD_MIN_LENGTH ||
        password.length > PASSWORD_MAX_LENGTH
    ) {
        throw new Error(
            `ADMIN_PASSWORD must be between ${PASSWORD_MIN_LENGTH} and ${PASSWORD_MAX_LENGTH} characters`,
        );
    }

    if (name.length < 2 || name.length > 80) {
        throw new Error('ADMIN_NAME must be between 2 and 80 characters');
    }
}

async function seedAdmin() {
    const email = requireEnv('ADMIN_EMAIL').toLowerCase();
    const password = requireEnv('ADMIN_PASSWORD');
    const name = requireEnv('ADMIN_NAME');

    validateAdminInput({ email, password, name });

    await mongoose.connect(config.MONGO_URI);

    const existing = await User.findOne({ email });

    if (existing) {
        if (existing.role !== 'admin' || existing.isActive === false) {
            existing.role = 'admin';
            existing.isActive = true;
            await existing.save({ validateBeforeSave: false });
        }

        console.log('Admin user already exists; password was not changed');
    } else {
        await User.create({
            name,
            email,
            password,
            role: 'admin',
            isActive: true,
        });
        console.log('Created admin user');
    }

    await mongoose.disconnect();
}

seedAdmin().catch((error) => {
    console.error('Failed to seed admin:', error.message);
    process.exit(1);
});
