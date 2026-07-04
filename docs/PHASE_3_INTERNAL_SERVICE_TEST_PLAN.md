# Phase 3 Internal Service Test Plan

Use placeholder values only. Do not send real emails, real resumes, real provider keys, or live deployment URLs.

## AI Service

Start the AI service locally with a placeholder key:

```bash
cd ai-layer
AI_SERVICE_INTERNAL_KEY=<AI_INTERNAL_KEY> DEBUG=true python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Verify missing key is rejected:

```bash
curl -i -X POST http://127.0.0.1:8000/api/v1/ai/match \
  -H 'Content-Type: application/json' \
  -d '{"resumeText":"Backend engineer with Python FastAPI APIs","jobDescription":"Python backend role building FastAPI services"}'
```

Verify invalid key is rejected:

```bash
curl -i -X POST http://127.0.0.1:8000/api/v1/ai/match \
  -H 'Content-Type: application/json' \
  -H 'X-Internal-Service-Key: wrong-key' \
  -d '{"resumeText":"Backend engineer with Python FastAPI APIs","jobDescription":"Python backend role building FastAPI services"}'
```

Verify valid key reaches normal validation or handler behavior:

```bash
curl -i -X POST http://127.0.0.1:8000/api/v1/ai/match \
  -H 'Content-Type: application/json' \
  -H 'X-Internal-Service-Key: <AI_INTERNAL_KEY>' \
  -d '{"resumeText":"Backend engineer with Python FastAPI APIs","jobDescription":"Python backend role building FastAPI services"}'
```

Verify protected diagnostics are rejected:

```bash
curl -i http://127.0.0.1:8000/api/v1/ai/models
```

Verify public health is minimal:

```bash
curl -i http://127.0.0.1:8000/api/v1/ai/health
curl -i http://127.0.0.1:8000/api/v1/health
```

## Notification Service

Start the notification-service locally with placeholder configuration and do not configure live email provider credentials:

```bash
cd Mircoservices/notification-service
NOTIFICATION_SERVICE_INTERNAL_KEY=<NOTIFICATION_INTERNAL_KEY> ./mvnw spring-boot:run
```

Verify missing key is rejected and does not call the email service:

```bash
curl -i -X POST http://127.0.0.1:8082/api/v1/notifications/email \
  -H 'Content-Type: application/json' \
  -d '{"to":"placeholder@example.test","subject":"Test","message":"Test message"}'
```

Verify invalid key is rejected:

```bash
curl -i -X POST http://127.0.0.1:8082/api/v1/notifications/email \
  -H 'Content-Type: application/json' \
  -H 'X-Internal-Service-Key: wrong-key' \
  -d '{"to":"placeholder@example.test","subject":"Test","message":"Test message"}'
```

Verify public health is minimal:

```bash
curl -i http://127.0.0.1:8082/health
```

To verify the valid-key controller path without sending real email, use the Spring test suite rather than a live curl request.

## Node Backend AI Client

Run the backend with the same placeholder AI key used by the local AI service:

```bash
cd backend
AI_SERVICE_INTERNAL_KEY=<AI_INTERNAL_KEY> npm start
```

Exercise an existing authenticated application or AI-score flow through the Node backend. Confirm the AI service accepts the backend request and that frontend responses do not include internal URLs, headers, stack traces, or service key values.

## Frontend Secret Check

```bash
rg -n "AI_SERVICE_INTERNAL_KEY|NOTIFICATION_SERVICE_INTERNAL_KEY|X-Internal-Service-Key" frontend
```

Expected result: no matches.
