const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');
const routes = require('./routes');
const requestIdMiddleware = require('./middleware/requestId');
const requestSanitizer = require('./middleware/requestSanitizer');
const { globalRateLimiter } = require('./middleware/rateLimiters');

const app = express();

// Render and similar deployments place one trusted reverse proxy in front of Express.
app.set('trust proxy', 1);

morgan.token('safe-url', (req) =>
    req.path.replace(
        /\/api\/auth\/reset-password\/[^/?]+/,
        '/api/auth/reset-password/[redacted]',
    ),
);
morgan.token('request-id', (req) => req.requestId || '-');

// Security Middleware
app.use(helmet());

// Request Correlation
app.use(requestIdMiddleware);

// Rate Limiting
app.use(globalRateLimiter);

// Middleware
const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:3000';
app.use(
    cors({
        origin: [corsOrigin, 'http://localhost:5173'],
        credentials: true,
    }),
);
app.use(express.json());
app.use(cookieParser());
app.use(requestSanitizer);
app.use(
    morgan(
        ':request-id :method :safe-url :status :response-time ms - :res[content-length]',
    ),
);

// Compatibility readiness route for existing deployment health checks.
app.get('/health', (req, res) => {
    const databaseConnected = mongoose.connection.readyState === 1;

    res.status(databaseConnected ? 200 : 503).json({
        success: databaseConnected,
        status: databaseConnected ? 'ready' : 'not_ready',
        service: 'backend',
        requestId: req.requestId,
    });
});

app.get('/', (req, res) => {
    res.json({
        success: true,
        message: 'Backend Server Running',
    });
});

// API Routes
app.use('/api', routes);

const errorHandler = require('./middleware/errorMiddleware');

app.use(errorHandler);

module.exports = app;
