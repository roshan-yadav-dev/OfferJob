const express = require('express');
const mongoose = require('mongoose');

const { isEmailServiceConfigured } = require('../services/emailService');

const router = express.Router();

router.get('/live', (req, res) => {
    res.status(200).json({
        success: true,
        status: 'live',
        service: 'backend',
        requestId: req.requestId,
    });
});

router.get('/ready', (req, res) => {
    const databaseConnected = mongoose.connection.readyState === 1;

    res.status(databaseConnected ? 200 : 503).json({
        success: databaseConnected,
        status: databaseConnected ? 'ready' : 'not_ready',
        service: 'backend',
        requestId: req.requestId,
    });
});

router.get('/email', (req, res) => {
    const configured = isEmailServiceConfigured();

    if (!configured) {
        return res.status(503).json({
            success: false,
            service: 'email',
            status: 'not_ready',
            requestId: req.requestId,
        });
    }

    res.status(200).json({
        success: true,
        service: 'email',
        status: 'ready',
        requestId: req.requestId,
    });
});

module.exports = router;
