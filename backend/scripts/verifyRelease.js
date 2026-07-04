const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const repoRoot = path.resolve(__dirname, '..', '..');
const backendRoot = path.resolve(__dirname, '..');

process.env.NODE_ENV = process.env.NODE_ENV || 'test';
process.env.MONGO_URI =
    process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/offerjob_release_verify';
process.env.JWT_SECRET =
    process.env.JWT_SECRET || 'release-verification-placeholder-secret';
process.env.AI_SERVICE_INTERNAL_KEY =
    process.env.AI_SERVICE_INTERNAL_KEY || 'release-verification-placeholder-key';

const checks = [];

function addCheck(name, fn) {
    checks.push({ name, fn });
}

function assert(condition, message) {
    if (!condition) {
        throw new Error(message);
    }
}

function read(relativePath) {
    return fs.readFileSync(path.join(repoRoot, relativePath), 'utf8');
}

function exists(relativePath) {
    return fs.existsSync(path.join(repoRoot, relativePath));
}

function listFiles(startDir, predicate) {
    const absoluteStart = path.join(repoRoot, startDir);
    const results = [];

    function walk(currentDir) {
        for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
            if (['node_modules', '.git', 'dist', 'build', 'target'].includes(entry.name)) {
                continue;
            }

            const absolutePath = path.join(currentDir, entry.name);
            const relativePath = path.relative(repoRoot, absolutePath);

            if (entry.isDirectory()) {
                walk(absolutePath);
            } else if (predicate(relativePath)) {
                results.push(relativePath);
            }
        }
    }

    walk(absoluteStart);
    return results;
}

function runNodeCheck(relativePath) {
    const result = spawnSync(
        process.execPath,
        ['--check', path.join(repoRoot, relativePath)],
        { encoding: 'utf8' },
    );

    assert(
        result.status === 0,
        `${relativePath} failed syntax check: ${result.stderr || result.stdout}`,
    );
}

addCheck('critical backend files parse', () => {
    [
        'backend/src/app.js',
        'backend/src/server.js',
        'backend/src/middleware/authMiddleware.js',
        'backend/src/middleware/errorMiddleware.js',
        'backend/src/middleware/requestSanitizer.js',
        'backend/src/modules/recruiter/recruiter.service.js',
        'backend/src/modules/recruiter/recruiter.controller.js',
        'backend/src/modules/applications/application.service.js',
        'backend/src/modules/applications/application.controller.js',
        'backend/src/modules/admin/admin.service.js',
        'backend/src/routes/health.routes.js',
        'backend/src/services/resumeTextExtractor.js',
        'backend/src/utils/appError.js',
        'backend/src/utils/safeSearch.js',
    ].forEach(runNodeCheck);
});

addCheck('Express app loads without starting server', () => {
    const app = require(path.join(backendRoot, 'src/app'));
    assert(typeof app === 'function', 'Express app export is not callable');
});

addCheck('unsafe debug and test routes are absent', () => {
    const source = listFiles('backend/src', (file) => file.endsWith('.js'))
        .map((file) => read(file))
        .join('\n');

    [
        '/debug',
        '/test-email',
        '/send-test-email',
        'sendDebugEmail',
    ].forEach((pattern) => {
        assert(!source.includes(pattern), `Forbidden route/debug pattern found: ${pattern}`);
    });
});

addCheck('virtual admin bypass patterns are absent', () => {
    const source = listFiles('backend/src', (file) => file.endsWith('.js'))
        .map((file) => read(file))
        .join('\n')
        .toLowerCase();

    ['virtual admin', 'virtualadmin', 'admin fallback', 'fallback admin'].forEach(
        (pattern) => {
            assert(!source.includes(pattern), `Forbidden admin bypass pattern found: ${pattern}`);
        },
    );
});

addCheck('non-example env files are not tracked in release-relevant paths', () => {
    const trackedEnvFiles = spawnSync(
        'git',
        ['ls-files'],
        { cwd: repoRoot, encoding: 'utf8' },
    )
        .stdout.split('\n')
        .filter((file) => /(^|\/)\.env($|\.)/.test(file))
        .filter((file) => !file.endsWith('.env.example') && !file.endsWith('.env.production.example'));

    assert(
        trackedEnvFiles.length === 0,
        `Tracked non-example env files found: ${trackedEnvFiles.join(', ')}`,
    );
});

addCheck('Phase 1-6 documentation exists', () => {
    [
        'docs/PHASE_1_AUTHORIZATION_TEST_PLAN.md',
        'docs/PHASE_2_RESUME_AI_SECURITY_TEST_PLAN.md',
        'docs/PHASE_3_INTERNAL_SERVICE_TEST_PLAN.md',
        'docs/PHASE_4_AUTH_RATE_LIMIT_TEST_PLAN.md',
        'docs/PHASE_5_WORKFLOW_RELIABILITY_TEST_PLAN.md',
        'docs/PHASE_6_RELEASE_VERIFICATION_MATRIX.md',
        'docs/PHASE_6_SECURITY_REGRESSION_CHECKLIST.md',
        'docs/PHASE_6_SECURITY_REAUDIT_REPORT.md',
        'docs/PHASE_6_RELEASE_GATE_DECISION.md',
    ].forEach((file) => assert(exists(file), `Missing required documentation: ${file}`));
});

addCheck('Phase 5 workflow safeguards are present', () => {
    const recruiterService = read('backend/src/modules/recruiter/recruiter.service.js');
    const adminService = read('backend/src/modules/admin/admin.service.js');
    const app = read('backend/src/app.js');

    assert(
        recruiterService.includes('APPLICATION_STATUS_TRANSITIONS'),
        'Application status state machine not found',
    );
    assert(
        recruiterService.includes('findOneAndUpdate'),
        'Atomic application status update guard not found',
    );
    assert(
        adminService.includes('createSafeSearchRegex'),
        'Safe admin search helper not used',
    );
    assert(app.includes('requestIdMiddleware'), 'Request ID middleware not registered');
});

addCheck('Phase 6.1 registration mass-assignment guard is present', () => {
    const controller = read('backend/src/modules/auth/auth.controller.js');
    const service = read('backend/src/modules/auth/auth.service.js');

    assert(
        controller.includes('buildRegistrationPayload'),
        'Registration controller must build an explicit payload',
    );
    assert(
        !controller.includes('registerUser(req.body)'),
        'Registration controller must not pass raw req.body',
    );
    assert(
        service.includes("PUBLIC_REGISTRATION_ROLES"),
        'Public registration role allowlist not found',
    );
    assert(
        service.includes("name: registrationPayload.name") &&
            service.includes("email: registrationPayload.email") &&
            service.includes("password: registrationPayload.password") &&
            service.includes("role: registrationPayload.role") &&
            service.includes("isActive: true"),
        'Registration User.create payload must be explicit and server-controlled',
    );
    assert(
        !service.includes('...userData') && !service.includes('...registrationPayload'),
        'Registration must not spread request-derived objects into User.create',
    );
});

addCheck('Phase 6.1 multipart upload limits are present', () => {
    const uploadMiddleware = read('backend/src/middleware/uploadMiddleware.js');
    const uploadRoutes = read('backend/src/routes/upload.routes.js');

    [
        'fileSize: 5 * 1024 * 1024',
        'files: 1',
        'fields: 5',
        'parts: 10',
        'fieldNameSize: 100',
        'fieldSize: 10 * 1024',
    ].forEach((pattern) => {
        assert(uploadMiddleware.includes(pattern), `Missing upload limit: ${pattern}`);
    });

    assert(
        uploadRoutes.includes('handleUploadError'),
        'Multer errors must be converted to safe API errors',
    );
});

let failures = 0;

for (const check of checks) {
    try {
        check.fn();
        console.log(`PASS ${check.name}`);
    } catch (error) {
        failures += 1;
        console.error(`FAIL ${check.name}: ${error.message}`);
    }
}

if (failures > 0) {
    process.exit(1);
}

console.log('Release verification checks completed.');
