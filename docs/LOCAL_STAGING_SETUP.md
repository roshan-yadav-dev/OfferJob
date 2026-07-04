# Local Staging Setup

Use this workflow only with placeholder/local values. Never use production credentials, production database URIs, real email addresses, real student data, or production Cloudinary storage.

## Prerequisites

- Node.js 22.x and npm 10.x.
- Python 3.12 or a supported project-compatible Python with `venv`.
- Java 17 for the notification service.
- Docker Engine and Docker Compose.
- Optional: local MongoDB, or a dedicated non-production MongoDB database.

Observed on this machine: Node `v22.22.2`, npm `10.9.7`, Python `3.14.6`, Java `25.0.3`, Docker `29.6.0`, Docker Compose `5.1.4`; `mvn` is not installed, so use `./mvnw` or install Maven. Java 17 remains the required notification-service target.

## Safe Environment Files

Copy examples to local ignored env files:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
cp ai-layer/.env.example ai-layer/.env
cp Mircoservices/notification-service/.env.example Mircoservices/notification-service/.env
```

Use only placeholder/local values:

- `MONGO_URI=mongodb://mongo:27017/offerjob_local_staging` for Docker or `mongodb://127.0.0.1:27017/offerjob_local_staging` outside Docker.
- `JWT_SECRET=<local-random-placeholder>`.
- `AI_SERVICE_INTERNAL_KEY=<local-random-placeholder>`.
- `NOTIFICATION_SERVICE_INTERNAL_KEY=<local-random-placeholder>`.
- `BREVO_API_KEY=<placeholder-disabled>` and `MAIL_FROM=noreply@example.test` unless testing email with an approved sandbox.
- Cloudinary values should be sandbox/test-only. If unavailable, skip real upload tests and use the documented fake-PDF rejection checks.

## Docker Compose Startup

Validate configuration first:

```bash
docker compose config
```

Start local staging:

```bash
docker compose up --build
```

The compose file starts AI before backend and frontend after backend health. The backend expects MongoDB via `MONGO_URI`; ensure the URI points to a safe local/staging database.

## Non-Docker Startup Order

1. Start local MongoDB or confirm the dedicated staging MongoDB URI.
2. Start AI service with placeholder internal key.
3. Start backend with matching `AI_SERVICE_INTERNAL_KEY`.
4. Start notification service with `NOTIFICATION_SERVICE_INTERNAL_KEY`.
5. Start frontend with `VITE_API_URL=http://localhost:5000/api`.

## Health Checks

```bash
curl http://localhost:5000/api/health/live
curl http://localhost:5000/api/health/ready
curl http://localhost:5000/health
curl http://localhost:8000/api/v1/ai/health
curl http://localhost:8082/health
```

Readiness may return `503` until MongoDB is connected. Health responses must not expose connection strings, credentials, hostnames, stack traces, or provider errors.

## Test Accounts

Use `docs/STAGING_TEST_DATA_SETUP.md`. Create only placeholder accounts and jobs. Do not use virtual admin behavior. Do not reuse production email addresses or passwords.

## Email, Cloudinary, and AI Cost Controls

- Do not send real email during local staging. Keep email credentials disabled or use a sandbox approved for testing.
- If Cloudinary sandbox credentials are unavailable, skip successful upload tests and run only local validation rejection tests for invalid PDFs.
- Keep AI tests to unit tests and one placeholder smoke request at most; do not run bulk scoring.

## Safe Stop and Cleanup

```bash
docker compose down
```

Only remove local staging data after confirming the database name is not production:

```bash
# Example only; verify the DB name is offerjob_local_staging before cleanup.
mongosh mongodb://127.0.0.1:27017/offerjob_local_staging
```

Do not delete production databases, production Cloudinary assets, or production notification logs.
