# Phase 6.1 Critical/High Test Plan

Use local or staging credentials only. Do not use production secrets or production services.

## F-01 Secret History

- Run `git ls-files | rg '(^|/)\.env($|\.)' | rg -v '\.env(\.production)?\.example$'` and expect no output.
- Run `gitleaks detect --source . --config .gitleaks.toml --no-git`.
- After manual history rewrite, run `gitleaks detect --source . --config .gitleaks.toml` against all refs.

## F-02 Registration Mass Assignment

- Register a normal student with `name`, `email`, `password`, and `role=student`; expect success.
- Register a normal recruiter with `role=recruiter`; expect success.
- Register with `role=admin`; expect `400` validation or invalid-role response.
- Register with extra `resumeUrl`, `resumePublicId`, `isActive=false`, `resetPasswordToken`, `resetPasswordExpire`, `_id`, `permissions`, or `status`; expect those fields to be ignored and not persisted.
- Confirm the registration response shape still contains `success`, `message`, `token`, and `user`.

## F-03 AI Dependencies

- From `ai-layer`, run `python -m pip install -r requirements.txt` in Python 3.12 where possible.
- Run `python -m pytest`.
- Run `python -m pip install pip-audit` and `python -m pip_audit -r requirements-prod.txt`.
- If local Python is not compatible, use CI Python 3.12 and record the local blocker.

## F-04 Multipart Upload

- Upload one valid PDF in the `resume` field; expect success.
- Submit two file parts; expect `400` with a safe message.
- Submit more than five text fields; expect `400` with a safe message.
- Submit more than ten multipart parts; expect `400` with a safe message.
- Submit a field name longer than 100 bytes; expect `400` with a safe message.
- Submit a non-PDF MIME type, non-`.pdf` extension, or invalid PDF magic bytes; expect rejection.
- Run `npm audit --omit=dev --audit-level=high` in both `backend` and `frontend`.

## F-05 Notification Endpoint

- Confirm `POST /api/v1/notifications/email` returns `404` even with the internal key.
- Confirm `POST /api/v1/notifications/application-status` still requires `X-Internal-Service-Key`.
- Run notification service tests with Java 17: `./mvnw test`.

## F-06 AI Documentation

- With `ENVIRONMENT=production` and `ENABLE_API_DOCS=true`, expect `/api/docs`, `/api/redoc`, and `/api/openapi.json` to return `404`.
- With `ENVIRONMENT=development` and `ENABLE_API_DOCS=false`, expect the same documentation routes to return `404`.
- With `ENVIRONMENT=development` and `ENABLE_API_DOCS=true`, expect documentation routes to be available.

## Release Gate

Do not approve API freeze from these tests alone. F-01 remains open until manual credential rotation and history purge are complete and independently verified.
