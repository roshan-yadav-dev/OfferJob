# Phase 4 Auth And Rate Limit Test Plan

Use placeholder values only. Do not use production credentials, production URLs, real reset tokens, or high-volume requests against production.

Set a local base URL:

```bash
BASE_URL=http://127.0.0.1:5000
```

## Virtual Admin Removal

Attempt to use a JWT whose payload contains a synthetic admin ID:

```bash
curl -i "$BASE_URL/api/admin/dashboard" \
  -H "Authorization: Bearer <JWT_WITH_ID_ADMIN>"
```

Expected: `401`, because `"admin"` is not a persisted MongoDB user ID.

## Admin Seed

Missing seed variables should fail:

```bash
cd backend
node scripts/seedAdmin.js
```

Expected: clear failure that required admin environment variables are missing.

Create or update a local admin with placeholders:

```bash
cd backend
ADMIN_EMAIL=admin@example.test \
ADMIN_PASSWORD=<LONG_RANDOM_ADMIN_PASSWORD> \
ADMIN_NAME="Platform Admin" \
node scripts/seedAdmin.js
```

Expected: creates a normal admin user or reports that the admin already exists without changing the password. Output must not include password, hash, JWT, or MongoDB URI.

## Auth Validation

Object-valued email should be rejected before database lookup:

```bash
curl -i -X POST "$BASE_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":{"$ne":null},"password":"placeholder-password"}'
```

Array-valued email should be rejected:

```bash
curl -i -X POST "$BASE_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":["x"],"password":"placeholder-password"}'
```

Null email and object password should be rejected:

```bash
curl -i -X POST "$BASE_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":null,"password":{}}'
```

Short registration password should be rejected:

```bash
curl -i -X POST "$BASE_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"student@example.test","password":"short","role":"student"}'
```

Admin self-registration should be rejected:

```bash
curl -i -X POST "$BASE_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"name":"Admin User","email":"admin2@example.test","password":"<LONG_RANDOM_PASSWORD>","role":"admin"}'
```

Malformed reset token should be rejected:

```bash
curl -i -X POST "$BASE_URL/api/auth/reset-password/not-a-token" \
  -H "Content-Type: application/json" \
  -d '{"password":"<LONG_RANDOM_PASSWORD>"}'
```

## NoSQL Injection

Dotted keys should be rejected:

```bash
curl -i -X POST "$BASE_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email.test":"student@example.test","password":"placeholder-password"}'
```

Query operators should be rejected:

```bash
curl -i "$BASE_URL/api/auth/me?profile[$ne]=null" \
  -H "Authorization: Bearer <VALID_LOCAL_TOKEN>"
```

Expected: `400 Invalid request payload` for operator or dotted-key payloads.

## Rate Limiting

Login limiter:

```bash
for i in 1 2 3 4 5 6 7 8 9; do
  curl -i -X POST "$BASE_URL/api/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"email":"missing@example.test","password":"placeholder-password"}'
done
```

Expected: requests over the threshold return `429`.

Forgot-password limiter:

```bash
for i in 1 2 3 4 5 6; do
  curl -i -X POST "$BASE_URL/api/auth/forgot-password" \
    -H "Content-Type: application/json" \
    -d '{"email":"missing@example.test"}'
done
```

Expected: requests over the threshold return `429`, and all non-limited responses remain generic.

AI-score limiter:

```bash
for i in $(seq 1 21); do
  curl -i -X POST "$BASE_URL/api/applications/pre-application-score" \
    -H "Authorization: Bearer <VALID_STUDENT_TOKEN>" \
    -H "Content-Type: application/json" \
    -d '{"jobId":"<VALID_JOB_ID>"}'
done
```

Expected: requests over the threshold return `429`; expensive resume extraction and AI calls should not run for limited requests.

Resume-upload limiter:

```bash
for i in $(seq 1 11); do
  curl -i -X POST "$BASE_URL/api/upload/resume" \
    -H "Authorization: Bearer <VALID_STUDENT_TOKEN>" \
    -F "resume=@/path/to/local-placeholder.pdf"
done
```

Expected: requests over the threshold return `429`; multipart parsing should not run for limited requests.

## Proxy Trust

In local development, confirm the backend starts successfully and rate-limit headers are present on sensitive endpoint responses:

```bash
curl -i -X POST "$BASE_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"missing@example.test","password":"placeholder-password"}'
```

Expected: rate-limit headers are present; API responses do not expose client IP details.
