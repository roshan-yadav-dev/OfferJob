# Phase 5 Workflow and Reliability Stabilization

## Application Status State Machine

The current `Application` schema allows these status values:

- `applied`
- `shortlisted`
- `rejected`

Recruiter status updates are enforced server-side with this transition policy:

| Current status | Allowed next status |
| --- | --- |
| `applied` | `shortlisted`, `rejected` |
| `shortlisted` | `rejected` |
| `rejected` | none |

Invalid transitions return `409 Conflict` with a safe error response. Invalid status values return `400 Bad Request`. Repeating the current status is idempotent: the API returns success with `statusChange.changed: false` and does not send another status email or create another notification record.

Recruiters can update only applications for jobs they own. Students cannot update recruiter-controlled application status.

## Notification and Idempotency Behavior

Application status emails are dispatched only when the database status actually changes. Repeated same-status requests and concurrent duplicate requests do not send duplicate status-change emails from the status update controller.

Interview invitations are idempotent for the same application and identical interview fields. A repeated request with unchanged interview details returns success with `interviewInvitation.changed: false` and does not dispatch another email.

Email delivery remains background-dispatched. If email delivery fails after a successful database update, the application status is not rolled back. The notification record is marked `FAILED` and a safe operational log is emitted. This phase does not add a message queue, transactional outbox, or tight-loop retry behavior.

## Job and Account Consistency Rules

Students can apply only to jobs that exist and are accepting applications. Jobs with `CLOSED` or `DELETED` status are rejected. Missing legacy job status is still treated as active for compatibility with existing records.

Recruiter job creation keeps the existing inactive-account guard. Global authentication also rejects inactive users, so suspended recruiters cannot create jobs, update application status, or send interview invitations. Suspended students cannot apply, upload resumes, or request AI scores because protected student workflows reject inactive users.

Admin moderation and account activation/suspension routes remain available to authenticated admin users.

## Admin Search Safety

Admin job, recruiter, and student searches use a shared safe search helper. Search text is:

- required to be a string,
- trimmed,
- capped at 80 characters,
- regex-escaped before a case-insensitive MongoDB regex is built.

This preserves literal case-insensitive search while preventing regex metacharacters from changing query behavior.

## Error Response Contract

Changed Phase 5 paths and global error middleware use this safe response shape:

```json
{
  "success": false,
  "code": "MACHINE_READABLE_ERROR_CODE",
  "message": "Safe user-facing message",
  "requestId": "request-id-if-available"
}
```

Existing frontend compatibility is preserved by keeping `message`. Stack traces, raw database errors, provider responses, internal URLs, secrets, and tokens are not returned.

## Request ID Behavior

Every backend request receives a request ID. The backend accepts an incoming `X-Request-Id` only if it matches a safe format; otherwise it generates a UUID. The request ID is attached to `req.requestId`, returned in the `X-Request-Id` response header, included in standardized error responses, and added to Morgan request logs.

Request IDs are not stored in JWTs and are not treated as user data or secrets.

## Liveness and Readiness

Use `/api/health/live` for process liveness. It does not check MongoDB or external dependencies.

Use `/api/health/ready` for readiness. It checks MongoDB connection state and returns `503` when the backend should not receive traffic.

The legacy `/health` endpoint remains for Docker compatibility and behaves as a readiness check. Health responses do not expose connection strings, hostnames, credentials, stack traces, or raw dependency errors.

The `/api/health/email` endpoint reports whether email configuration is ready without sending email.

## Staging and Deployment Verification

Before staging deployment:

- Confirm `MONGO_URI`, `JWT_SECRET`, internal service keys, and email configuration are provided only by the environment.
- Point hosting-platform readiness checks at `/api/health/ready` where configurable.
- Keep Docker health checks using `/health` unless the deployment descriptor is updated.
- Verify AI and notification services remain internal-only according to Phase 3 controls.
- Do not use production data for workflow testing.

## Known Limitations

- No queue or transactional outbox is implemented in Phase 5.
- Background email delivery failures do not change the already-committed application status.
- Existing historical notification records are not deduplicated.
- No full API versioning or release-gate test architecture is introduced in this phase.
