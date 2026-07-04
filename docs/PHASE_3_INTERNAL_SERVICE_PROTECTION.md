# Phase 3: Internal Service Protection

## Architecture Before

- The React frontend called the Node/Express backend.
- The Node backend called the FastAPI AI service at `AI_SERVICE_URL`.
- The Node backend sends emails through its own Brevo email client. No Node-to-Spring notification-service client was found.
- The FastAPI AI business endpoints accepted direct requests without an internal service key.
- The Spring notification-service email endpoints accepted direct requests without an internal service key.
- Docker Compose published the AI service on host port `8000`; the notification-service compose published host port `8082`.

## Architecture After

- The frontend still calls only the Node backend.
- The Node backend attaches `X-Internal-Service-Key` only on requests sent through the AI-service Axios client.
- The FastAPI AI service validates `AI_SERVICE_INTERNAL_KEY` before protected route handlers run.
- The Spring notification-service validates `NOTIFICATION_SERVICE_INTERNAL_KEY` with a centralized filter before protected controller methods run.
- AI and notification Docker Compose files use internal container exposure for service-to-service networking instead of host port publishing.
- Phase 3 does not replace network isolation. Production deployments must still keep AI and notification business endpoints off public ingress.

## Protected Endpoints

AI service:

- `POST /api/v1/ai/match`
- `GET /api/v1/ai/models`

Notification service:

- `POST /api/v1/notifications/email`
- `POST /api/v1/notifications/application-status`

## Header Contract

- Header name: `X-Internal-Service-Key`
- The Node backend uses `AI_SERVICE_INTERNAL_KEY` for AI-service calls.
- The notification-service uses `NOTIFICATION_SERVICE_INTERNAL_KEY` for notification endpoints.
- The two keys are separate trust boundaries and must not reuse JWT, MongoDB, email-provider, or Cloudinary credentials.

## Health Endpoint Policy

Public health endpoints return only minimal status information.

AI service:

- `GET /api/v1/health`
- `GET /api/v1/health/live`
- `GET /api/v1/health/ready`
- `GET /api/v1/health/startup`
- `GET /api/v1/ai/health`

Notification service:

- `GET /health`

Health responses must not include model paths, environment values, provider diagnostics, MongoDB details, internal hostnames, request headers, or secrets.

## Deployment And Network Requirements

- Set `AI_SERVICE_INTERNAL_KEY` in both the backend and AI-service runtime environments.
- Set `NOTIFICATION_SERVICE_INTERNAL_KEY` in the notification-service runtime environment.
- Do not expose AI or notification business endpoints directly to the public internet.
- Allow the Node backend to reach the AI service over private platform networking.
- Keep health checks on internal platform networking where possible.
- If local host access is needed for development, add a local-only compose override with host `ports` mappings and do not use that override for production.

## Local Development Setup

Use generated local placeholder values in `.env` files:

```env
AI_SERVICE_INTERNAL_KEY=generate_a_long_random_value
NOTIFICATION_SERVICE_INTERNAL_KEY=generate_a_long_random_value
```

Use matching AI key values in `backend/.env` and `ai-layer/.env` for local backend-to-AI testing. The backend does not currently call the Spring notification-service, so no backend notification key is required by the current code.

## Failure Behavior

- Missing, blank, or invalid internal service keys return a generic `401 Unauthorized`.
- Protected AI requests are rejected before matching/model work starts.
- Protected notification requests are rejected before email service methods run.
- In production, the backend fails startup if `AI_SERVICE_INTERNAL_KEY` is missing.
- In production, the AI service fails startup if `AI_SERVICE_INTERNAL_KEY` is missing.
- With the `production` or `prod` Spring profile, the notification-service fails startup if `NOTIFICATION_SERVICE_INTERNAL_KEY` is missing.

## Manual Deployment Steps

1. Generate separate long random values for `AI_SERVICE_INTERNAL_KEY` and `NOTIFICATION_SERVICE_INTERNAL_KEY`.
2. Store them only in the deployment secret store or environment configuration.
3. Configure the backend and AI service with the same AI key.
4. Configure the notification-service with the notification key.
5. Remove public ingress to AI and notification business endpoints.
6. Restart services.
7. Verify unauthorized direct requests fail and backend-to-AI requests still succeed.

## Verification Steps

- Call `POST /api/v1/ai/match` without the header and confirm `401`.
- Call `POST /api/v1/ai/match` with an invalid header and confirm `401`.
- Call `GET /api/v1/ai/models` without the header and confirm `401`.
- Call `GET /api/v1/ai/health` and confirm minimal public status only.
- Call `POST /api/v1/notifications/email` without the header and confirm `401`.
- Call `POST /api/v1/notifications/email` with an invalid header and confirm `401`.
- Call `GET /health` on the notification-service and confirm minimal public status only.
- Confirm frontend files contain no `AI_SERVICE_INTERNAL_KEY`, `NOTIFICATION_SERVICE_INTERNAL_KEY`, or direct internal-service key usage.
