# Phase 4: Authentication And Rate Limiting

## Virtual Admin Removal

The previous environment-based admin shortcut was removed. Admin login now uses the same persisted MongoDB `User` document flow as student and recruiter login.

- No plaintext comparison with `ADMIN_PASSWORD` occurs during login.
- No synthetic `{ _id: "admin", role: "admin" }` identity is created.
- JWTs continue to contain `{ id: user._id }`, where `user._id` is a real persisted MongoDB user ID.
- `protect` always resolves the JWT subject through `User.findById()` and rejects missing or inactive users.
- Admin authorization remains role-based through `role === "admin"`.

## Admin Seed Requirements

`backend/scripts/seedAdmin.js` requires all of the following variables when the script is run:

- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`
- `ADMIN_NAME`

The script validates email, name, and password policy before connecting to MongoDB. It does not print the admin email, password, hash, JWT, or MongoDB URI.

If the configured admin email already exists, the script ensures the account has `role: "admin"` and `isActive: true`, but it does not overwrite the existing password. If no user exists, it creates a normal `User` document and relies on the existing model hook to bcrypt-hash the password.

## Password Policy

Registration and reset-password enforce:

- password must be a string
- minimum length: 10 characters
- maximum length: 128 characters

Login accepts a string password up to 128 characters and returns generic invalid-credential errors.

## Auth Validation Rules

Registration:

- `name` must be a trimmed string between 2 and 80 characters.
- `email` must be a string, trimmed, normalized, valid, and at most 254 characters.
- `password` must meet the shared password policy.
- `role` may only be `student` or `recruiter`; self-registration as `admin` is rejected.

Login:

- `email` must be a string, normalized, and valid.
- `password` must be a string within length bounds.
- object, array, null, and boolean payloads are rejected before database lookup.
- invalid credentials use a generic `401`.

Forgot password:

- `email` must be a string, normalized, and valid.
- response remains generic whether or not an account exists.

Reset password:

- `token` must be a 64-character hexadecimal string.
- `password` must meet the shared password policy.
- invalid or expired tokens return a safe `400`.

Profile update:

- optional `name` and `email` are validated when present.
- `password` and `role` cannot be updated through the profile endpoint.

## NoSQL Injection Protections

A request sanitizer runs after JSON parsing and before API routes. It rejects request body, query, or params containing keys that start with `$` or contain `.`.

Explicit validators also enforce primitive types on auth fields, so payloads such as object-valued or array-valued emails cannot reach `User.findOne()`.

## Endpoint-Specific Rate Limits

The global limiter remains as a baseline: 100 requests per 15 minutes.

Additional sensitive endpoint limits:

- `POST /api/auth/login`: 8 requests per 15 minutes per client IP.
- `POST /api/auth/register`: 5 requests per hour per client IP.
- `POST /api/auth/forgot-password`: 5 requests per hour per client IP.
- `POST /api/auth/reset-password/:token`: 8 requests per hour per client IP.
- `POST /api/upload/resume`: 10 requests per hour using authenticated user plus IP where available.
- `POST /api/applications/pre-application-score`: 20 requests per 15 minutes using authenticated user plus IP where available.

Rate-limit responses return `429 Too Many Requests` with a generic retry message. Limiter logs do not include client IPs, request bodies, passwords, reset tokens, or email addresses.

## Reverse Proxy Trust

Express is configured with:

```js
app.set('trust proxy', 1);
```

This is the minimal setting for deployments behind one trusted reverse proxy hop, such as Render-style ingress, and allows rate limiting to use the correct client IP without trusting arbitrary proxy chains.

## Expected Response Codes

- validation failure: `400`
- invalid login credentials: `401`
- inactive account login: `403`
- invalid or expired reset token: `400`
- rate limit exceeded: `429`
- unexpected server error: `500` with a generic message

## Security-Event Logging Policy

The backend logs minimal structured events for:

- login success
- admin login success
- login failure
- rate-limit exceeded
- password reset requested
- password reset completed

Logs do not include passwords, JWTs, reset tokens, password hashes, raw request bodies, MongoDB URIs, API keys, or raw email addresses. Password-reset URLs are redacted from HTTP request logs.

## Local And Staging Verification

Use only local or staging accounts and placeholder values. Do not run high-volume rate-limit tests against production.

Verify:

- old virtual admin JWTs using `"id": "admin"` are rejected.
- seeded admins log in through the normal `/api/auth/login` flow.
- malformed auth payloads return `400`.
- invalid credentials return a generic `401`.
- sensitive endpoints return `429` after their threshold.
- upload and AI-score limiters run before upload parsing, resume extraction, or AI matching.

## Deployment Actions Required

1. Create or confirm a persisted MongoDB admin user using `node scripts/seedAdmin.js`.
2. Set `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_NAME` only when running the seed script.
3. Remove any production reliance on `ADMIN_EMAIL` and `ADMIN_PASSWORD` for login.
4. Confirm the deployment has one trusted reverse proxy hop; adjust `trust proxy` only if the deployment topology is different.
5. Restart the backend after deploying the changes.

## Deferred Work

Cookie-based token storage, refresh-token architecture, MFA, and broader session management are deferred to a later phase.
