# Staging Test Data Setup

Use only placeholder identities and local/staging data. Do not use production emails, production passwords, production database records, or virtual admin behavior.

## Placeholder Accounts

Create these accounts through normal registration/admin flows or direct local staging setup scripts that preserve the real schema:

- Student A: `student.a@example.test`
- Student B: `student.b@example.test`
- Recruiter A: `recruiter.a@example.test`
- Recruiter B: `recruiter.b@example.test`
- Admin: `admin.phase6@example.test`, persisted MongoDB user with role `admin`
- Suspended student: `student.suspended@example.test`, `isActive=false`
- Suspended recruiter: `recruiter.suspended@example.test`, `isActive=false`

Use unique placeholder passwords generated for local/staging only. Do not commit them or print them in logs.

## Jobs

Create:

- Active Job A owned by Recruiter A.
- Active Job B owned by Recruiter B.
- Closed Job C owned by Recruiter A with status `CLOSED`.

Do not use production company names, production descriptions, or real salary/location data.

## Applications

Create applications needed for:

- Student A applied to Active Job A, status `applied`.
- Student B applied to Active Job B, status `applied`.
- One application progressed to `shortlisted` for invalid backward-transition testing.
- One rejected application for terminal-state testing.

Use placeholder resumes only. If Cloudinary sandbox storage is not configured, skip successful resume-upload tests and use existing local/staging resume references only if they are safe placeholders.

## Avoiding Real Email and AI Cost

- Disable real email credentials or use an approved email sandbox only.
- Do not use real inboxes.
- Do not run bulk AI scoring. Use `skipAiMatching` only where an internal test helper already supports it, or limit testing to one placeholder score request.
- Do not add fake production integrations just to make tests pass.

## Cleanup

After testing, remove only records created for this Phase 6 local/staging run. Verify the database name is a local/staging database before cleanup.

Suggested cleanup inventory:

- Placeholder users listed above.
- Placeholder jobs listed above.
- Applications tied to placeholder jobs/users.
- Notification records tied to placeholder users.

Never run cleanup against production data. Never delete shared staging data unless the owner approves.
