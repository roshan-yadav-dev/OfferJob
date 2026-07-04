# Phase 6.1 Critical/High Remediation

Release status: `NOT APPROVED FOR API FREEZE`.

This phase addresses only F-01 through F-06 from the Phase 6 re-audit. Phase 7 API versioning, OpenAPI expansion, Android work, broad refactoring, and unrelated security phases remain out of scope.

## Finding Status

- F-01 Critical, production secrets recoverable from Git history: prepared, still open pending manual provider rotation and verified history purge.
- F-02 High, registration mass assignment: remediated in code by explicit public registration allowlisting.
- F-03 High, AI dependency vulnerabilities: remediated in requirement pins and CI audit coverage, pending CI/staging verification.
- F-04 High, Multer/form-data advisories and multipart parser limits: remediated with dependency updates, bounded multipart limits, and safe Multer error handling.
- F-05 Low/Informational, generic notification email endpoint: removed because no Node or frontend caller uses it.
- F-06 Informational, FastAPI docs enabled in production: remediated with environment-aware explicit docs enablement.

## Initial Inspection

- Current tracked env files are examples only.
- Historical env paths were confirmed by name only, without displaying contents.
- Public registration supports `student` and `recruiter` roles selected by the existing signup UI.
- The frontend signup request sends `name`, `email`, `password`, and `role`.
- User profile update already uses a field allowlist.
- The generic Spring `POST /api/v1/notifications/email` endpoint is not called by the Node backend or frontend.
- FastAPI configuration uses `ENVIRONMENT`, `DEBUG`, and service-specific settings from environment variables.

## Code-Level Changes

- `backend/src/modules/auth/auth.controller.js`: registration now calls `buildRegistrationPayload(req.body)` so only `name`, `email`, `password`, and optional `role` reach the service.
- `backend/src/modules/auth/auth.service.js`: registration builds `registrationPayload`, validates role against `student` and `recruiter`, and calls `User.create()` with explicit fields plus server-controlled `isActive: true`.
- `backend/src/middleware/uploadMiddleware.js`: Multer now limits `fileSize`, `files`, `fields`, `parts`, `fieldNameSize`, and `fieldSize`.
- `backend/src/routes/upload.routes.js`: Multer parser errors are converted to safe `400` API responses.
- `Mircoservices/notification-service/.../NotificationController.java`: generic `/email` endpoint removed; `/application-status` remains.
- `Mircoservices/notification-service/.../EmailService*.java`: generic send path removed; application-status send path retained.
- `Mircoservices/notification-service/.../InternalServiceAuthFilterTest.java`: tests now cover the purpose-specific endpoint and assert the generic endpoint is not registered.
- `ai-layer/app/core/config.py`: added `ENABLE_API_DOCS` and `API_DOCS_ENABLED`.
- `ai-layer/app/main.py`: FastAPI docs, ReDoc, and OpenAPI schema URLs are disabled unless `API_DOCS_ENABLED` is true.
- `ai-layer/test_config.py` and `ai-layer/test_docs_exposure.py`: docs exposure behavior is covered.
- `.github/workflows/release-validation.yml`: AI production dependency audit and Node production audits are part of release validation.
- `backend/scripts/verifyRelease.js`: release checks cover registration allowlisting and multipart limits.

## Dependency Versions

AI production requirements:

- FastAPI: `0.104.1` to `0.139.0`.
- Starlette: transitive through FastAPI; refreshed by the FastAPI upgrade.
- Uvicorn: `0.24.0` to `0.50.0`.
- Pydantic: `2.4.2` to `2.13.4`.
- pydantic-settings: `2.0.3` to `2.14.2`.
- Motor: `3.3.2` to `3.7.1`.
- PyMongo: `4.6.0` to `4.17.0`.
- HTTPX: `0.25.1` to `0.28.1`.
- Requests: `2.31.0` to `2.34.2`.
- python-dotenv: `1.0.0` to `1.2.2`.
- python-multipart: `0.0.6` to `0.0.32`.

Node production lockfiles:

- Backend Multer: `2.1.1` to `2.2.0`.
- Backend form-data: `4.0.5` to `4.0.6`.
- Frontend form-data: `4.0.5` to `4.0.6`.

## Registration Policy

Public registration allows only:

- `name`
- `email`
- `password`
- `role`, only `student` or `recruiter`

Unknown fields are silently ignored to preserve compatibility with the existing frontend and harmless client metadata. System-managed or protected fields such as `resumeUrl`, `resumePublicId`, `isActive`, reset-token fields, `_id`, `permissions`, and `status` are not copied into the creation payload.

## Multipart Limits

The resume upload endpoint keeps the 5 MB file policy and adds:

- `files: 1`
- `fields: 5`
- `parts: 10`
- `fieldNameSize: 100`
- `fieldSize: 10 * 1024`

Authentication and the resume-upload rate limiter still execute before Multer parsing.

## Notification Endpoint Decision

The generic email endpoint was removed because repository search found no backend or frontend usage. The application-status endpoint remains purpose-specific and protected by the internal service key filter.

## AI Docs Policy

AI docs are disabled by default. They are exposed only when `ENABLE_API_DOCS=true` and `ENVIRONMENT` is not `production` or `prod`. Production disables Swagger, ReDoc, and `/api/openapi.json` even if docs are requested.

## Manual Work Remaining

- Rotate MongoDB Atlas credentials.
- Rotate the backend JWT signing secret.
- Rotate Cloudinary credentials.
- Update deployment secret stores only.
- Verify deployed services use new credentials.
- Revoke old credentials where supported.
- Rewrite Git history using the existing purge guide.
- Run all-ref secret scans after rewrite.
- Coordinate force-push and collaborator re-clone.
- Monitor provider logs where available.

## Release Gate

The platform remains `NOT APPROVED FOR API FREEZE`. F-01 remains open until both credential rotation and Git history purge are completed and verified. A later re-audit, CI verification, and safe staging verification are still required.
