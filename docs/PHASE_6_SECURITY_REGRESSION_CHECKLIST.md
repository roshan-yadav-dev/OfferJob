# Phase 6 Security Regression Checklist

Record `Pass`, `Fail`, or `Blocked` for each item during local/staging verification. Use placeholder accounts, placeholder IDs, and local/staging URLs only.

| Phase | Test case | Preconditions | Safe request/procedure | Expected result | Evidence to record | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | No non-example `.env` files tracked | Git checkout available | `git ls-files | grep -E '(^|/)\\.env($|\\.)'` | Only `.env.example` or `.env.production.example` files appear | Command output | Pending |
| 0 | Example env values are placeholders | Repo checkout | Review `backend/.env.example`, `frontend/.env.example`, `ai-layer/.env.example`, notification `.env.example` | No real credentials, URLs, tokens, or personal emails | Review notes | Pending |
| 0 | Gitleaks config/workflow exists | Repo checkout | Check `.gitleaks.toml` and `.github/workflows/secret-scan.yml` | Files exist and scan can run | File paths / CI output | Pending |
| 1 | Removed debug/test routes return 404 | Backend running | Request old debug/test email paths with placeholder host | 404 or safe not found | HTTP status and response | Blocked until backend running |
| 1 | Recruiter A cannot view Recruiter B applicants | Recruiter A/B, jobs, applications | Recruiter A calls Recruiter B job applicants endpoint | 404/403 safe response | Request ID, status | Blocked until test data exists |
| 1 | Student cannot access recruiter endpoints | Student token | Student calls recruiter applicants endpoint | 403 | Status and response shape | Blocked until backend running |
| 1 | Non-admin cannot access admin endpoints | Student/recruiter token | Call `/api/admin/dashboard` | 403 | Status and response shape | Blocked until backend running |
| 2 | Application ignores client resume URL/path | Student with stored resume | Apply with client-supplied `resumeUrl`/`resumePath` | Server uses authenticated user resume only | Application record check | Blocked until test data exists |
| 2 | Student cannot use another student resume | Student A/B | Student A attempts payload containing Student B resume reference | Rejected or ignored; no cross-user resume use | Application record check | Blocked |
| 2 | Arbitrary/private URLs rejected | Backend running | Validate/upload flow with non-Cloudinary/private URL where applicable | Rejected safely | Status and logs | Blocked |
| 2 | Fake PDFs rejected before upload | Student token | Upload non-PDF or fake PDF bytes | 400 safe error | Status and response | Blocked |
| 3 | AI business endpoint rejects missing/invalid key | AI service/test client | POST `/api/v1/ai/match` without/wrong key | 401 | pytest or curl output | Pending `python3 -m pytest` |
| 3 | Notification endpoint rejects missing/invalid key | Notification service/test client | POST notification endpoint without/wrong key | 401 and email service not invoked | Maven test output | Pending Java/Maven test |
| 3 | Health endpoints reveal safe fields | Services running/tests | Call backend, AI, notification health endpoints | Minimal status/service fields only | Response samples | Pending |
| 3 | Frontend has no internal key | Repo checkout | `rg "INTERNAL_SERVICE_KEY|AI_SERVICE_INTERNAL_KEY|NOTIFICATION_SERVICE_INTERNAL_KEY" frontend` | No frontend source/template exposure | Command output | Pending |
| 4 | No virtual admin bypass remains | Repo checkout | `npm run verify:release` in backend | Verifier passes admin bypass scan | Command output | Pending |
| 4 | NoSQL auth payloads rejected | Backend running | Submit object/array/operator payloads to auth endpoints | 400 safe validation error | Status and response | Blocked |
| 4 | Password policy enforced | Backend running | Register/reset with weak placeholder password | 400 validation error | Status and response | Blocked |
| 4 | Rate limit returns 429 under safe threshold | Backend running | Low-volume repeated requests against limiter in local only | 429 after configured threshold | Status and request ID | Blocked |
| 4 | Admin seed fails without config | Local shell | Run seed without required admin env in local test shell | Fails without fallback credentials | Command output | Pending |
| 5 | Invalid application transition returns 409 | Application in known state | Recruiter requests invalid backward transition | 409 with safe code/message/requestId | Status and response | Blocked |
| 5 | Repeated status update does not duplicate notifications | Application in known state | Send same status twice | Second returns changed false; one notification/email record | Response and DB count | Blocked |
| 5 | Suspended users restricted | Suspended student/recruiter | Attempt apply/job/status workflows | Rejected safely | Status and response | Blocked |
| 5 | Closed/inactive jobs reject applications | Closed job | Student applies to closed/deleted job | 404 `JOB_NOT_ACCEPTING_APPLICATIONS` | Status and response | Blocked |
| 5 | Admin search treats regex literally | Admin token | Search `.*`, `(test)+[abc]`, `a{1,100}` | 200 safe literal behavior | Status and result count notes | Blocked |
| 5 | Error response includes safe code/message/requestId | Backend running | Trigger invalid ID/unauthenticated request | Safe error contract | Response sample | Blocked |
| 5 | Liveness/readiness endpoints behave correctly | Backend running | Call `/api/health/live`, `/api/health/ready` | live 200; ready 200/503 without internals | Response sample | Blocked |
