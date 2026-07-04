# Phase 5 Workflow and Reliability Test Plan

Use placeholder IDs, placeholder users, and a local or staging database only. Do not use real credentials, real emails, production URLs, tokens, or production data.

Set:

```bash
API_BASE_URL=http://localhost:5000/api
BACKEND_BASE_URL=http://localhost:5000
STUDENT_TOKEN=<student-jwt>
RECRUITER_TOKEN=<recruiter-jwt>
ADMIN_TOKEN=<admin-jwt>
JOB_ID=<active-job-id>
APPLICATION_ID=<application-id-owned-by-recruiter>
```

## Valid Application Transitions

1. Create or select an application with status `applied`.
2. Send `PATCH $API_BASE_URL/recruiter/applications/$APPLICATION_ID/status` with body `{"status":"shortlisted"}` as the owning recruiter.
3. Expect `200`, `success: true`, and `statusChange.changed: true`.

## Invalid Application Transitions

1. Select an application with status `shortlisted`.
2. Send status `applied`.
3. Expect `409`, `success: false`, code `INVALID_APPLICATION_STATUS_TRANSITION`, and a `requestId`.

## Repeated Status Update Behavior

1. Send the same valid status update twice.
2. Expect the second response to be `200` with `statusChange.changed: false`.
3. Confirm only one new application-status notification/email record exists for that transition.

## Recruiter Ownership Checks

1. Use a recruiter token that does not own the application job.
2. Attempt to update the application status.
3. Expect `403` or safe not-found behavior, without exposing private application details.

## Suspended Recruiter Behavior

1. As admin, set a placeholder recruiter `isActive` to `false`.
2. Attempt to create a job, update application status, and send an interview invitation with that recruiter token.
3. Expect protected workflow actions to be rejected.

## Suspended Student Behavior

1. As admin, set a placeholder student `isActive` to `false`.
2. Attempt to apply, upload a resume, and request a pre-application AI score with that student token.
3. Expect protected workflow actions to be rejected.

## Closed or Deleted Job Application Rejection

1. As admin, set a placeholder job status to `CLOSED`.
2. Attempt to apply as an active student.
3. Expect `404` with code `JOB_NOT_ACCEPTING_APPLICATIONS`.
4. Repeat with status `DELETED`.

## Admin Search Metacharacter Handling

1. Call `$API_BASE_URL/admin/jobs?search=.*` as admin.
2. Call `$API_BASE_URL/admin/recruiters?search=(test)+[abc]` as admin.
3. Call `$API_BASE_URL/admin/students?search=a{1,100000}` as admin.
4. Expect safe `200` responses and literal search behavior, not regex-wide matching or server errors.

## Error Response Shape

1. Trigger an invalid job ID, invalid application transition, and unauthenticated request.
2. Confirm error responses include `success`, `code`, `message`, and `requestId` where a request ID is available.
3. Confirm no stack traces, database errors, provider responses, internal URLs, tokens, or secrets are returned.

## Request ID Header and Error Response

1. Send a request with `X-Request-Id: phase5-placeholder-request`.
2. Confirm the response includes `X-Request-Id: phase5-placeholder-request`.
3. Send a request with an unsafe request ID value.
4. Confirm the response contains a generated safe request ID instead.

## Liveness and Readiness

1. Call `$API_BASE_URL/health/live`.
2. Expect `200` with status `live`.
3. Call `$API_BASE_URL/health/ready`.
4. Expect `200` when MongoDB is connected or `503` when it is not connected.
5. Confirm responses do not expose hostnames, connection strings, credentials, or raw dependency errors.

## Local Verification Commands

```bash
cd backend
node --check src/app.js
node --check src/modules/recruiter/recruiter.service.js
node --check src/modules/recruiter/recruiter.controller.js
node --check src/modules/admin/admin.service.js
node --check src/routes/health.routes.js
```

```bash
git diff --check
```
