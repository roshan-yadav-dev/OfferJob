# Phase 6 Security Re-Audit Report

## Findings Summary

| Severity | Fixed | Mitigated | Open | Accepted Risk | Cannot Verify |
| --- | ---: | ---: | ---: | ---: | ---: |
| Critical | 0 | 0 | 0 | 0 | 0 |
| High | 5 | 1 | 1 | 0 | 3 |
| Medium | 6 | 3 | 0 | 2 | 5 |
| Low | 2 | 1 | 0 | 0 | 2 |
| Informational | 3 | 0 | 0 | 0 | 1 |

No Critical finding is marked Open from static review. One High dependency finding is Open, and several High-impact controls remain `Cannot Verify` until local/staging workflow tests run with placeholder accounts.

## Comparison Against Phase 0 Baseline

The original baseline risks around tracked secrets, unsafe debug routes, recruiter applicant authorization, resume trust/SSRF, internal service exposure, virtual admin auth, weak auth validation, and workflow instability now have code or documentation evidence of remediation. Phase 6 does not approve release until the `Cannot Verify` items are proven in local/staging.

## Findings

Finding ID: P6-AUTH-001  
Title: Persisted admin model replaces virtual admin bypass  
Severity: High  
Status: Fixed  
Affected component: Backend auth/admin  
Evidence: `backend/scripts/seedAdmin.js`, admin middleware, absence of virtual admin patterns in release verifier.  
Impact: Prevents environment-only admin bypass.  
Verification performed: Static review and backend verifier coverage added.  
Recommended next action: Run `cd backend && npm run verify:release`.  
Release gate effect: Requires command evidence.

Finding ID: P6-AUTHZ-002  
Title: Recruiter applicant ownership enforced  
Severity: High  
Status: Cannot Verify  
Affected component: Recruiter APIs  
Evidence: Recruiter service checks job ownership before listing applicants/status updates.  
Impact: Prevents cross-recruiter applicant access.  
Verification performed: Static review only.  
Recommended next action: Run Recruiter A/B manual staging test.  
Release gate effect: Blocks full approval until staging evidence exists.

Finding ID: P6-RESUME-003  
Title: Resume ownership is server-derived  
Severity: High  
Status: Fixed  
Affected component: Application/resume workflow  
Evidence: Apply controller derives `resumeReference` from `req.user.resumeUrl`; upload validates PDF content.  
Impact: Prevents client-supplied resume substitution.  
Verification performed: Static review.  
Recommended next action: Run Phase 2 regression checklist with placeholder data.  
Release gate effect: Conditional until manual verification.

Finding ID: P6-SSRF-004  
Title: Resume URL validation and PDF checks remain present  
Severity: High  
Status: Mitigated  
Affected component: Resume extraction/upload  
Evidence: `resumeTextExtractor` trusted-reference validation and upload PDF magic/footer checks.  
Impact: Reduces SSRF and malicious upload risk.  
Verification performed: Static review.  
Recommended next action: Run fake PDF and untrusted URL checks locally.  
Release gate effect: Conditional.

Finding ID: P6-INTERNAL-005  
Title: AI internal service key protection exists  
Severity: High  
Status: Fixed  
Affected component: AI service  
Evidence: `require_internal_service_key`; `test_internal_service_auth.py`.  
Impact: Prevents public business endpoint use.  
Verification performed: Static review of tests.  
Recommended next action: Run `cd ai-layer && python3 -m pytest`.  
Release gate effect: Requires pytest evidence.

Finding ID: P6-INTERNAL-006  
Title: Notification internal service key protection exists  
Severity: High  
Status: Fixed  
Affected component: Notification service  
Evidence: `InternalServiceAuthFilter`; `InternalServiceAuthFilterTest`.  
Impact: Prevents unauthorized notification sends.  
Verification performed: Static review of filter/tests.  
Recommended next action: Run `./mvnw test` with Java 17.  
Release gate effect: Requires Maven evidence.

Finding ID: P6-CONFIG-007  
Title: Example env files use placeholders  
Severity: Medium  
Status: Fixed  
Affected component: Config/templates  
Evidence: `.env.example` files contain placeholder values.  
Impact: Reduces accidental secret commit risk.  
Verification performed: Static review and `git ls-files` check.  
Recommended next action: Run gitleaks in CI.  
Release gate effect: Requires secret scan evidence.

Finding ID: P6-RATE-008  
Title: Rate limiting is present but runtime behavior unverified  
Severity: Medium  
Status: Cannot Verify  
Affected component: Backend middleware  
Evidence: `backend/src/middleware/rateLimiters.js`.  
Impact: Reduces brute force and abuse risk.  
Verification performed: Static review.  
Recommended next action: Safe local low-volume limiter test.  
Release gate effect: Conditional.

Finding ID: P6-WORKFLOW-009  
Title: Application status state machine is server enforced  
Severity: Medium  
Status: Fixed  
Affected component: Recruiter application workflow  
Evidence: `APPLICATION_STATUS_TRANSITIONS` and guarded `findOneAndUpdate`.  
Impact: Prevents contradictory/backward status changes and duplicate side effects.  
Verification performed: Static review plus Node export check.  
Recommended next action: Run Phase 5 manual transition tests.  
Release gate effect: Conditional.

Finding ID: P6-LOGGING-010  
Title: Request IDs and safer request logging are present  
Severity: Medium  
Status: Fixed  
Affected component: Backend logging/errors  
Evidence: `requestIdMiddleware`; Morgan path-only safe URL token; error middleware includes `requestId`.  
Impact: Improves supportability without exposing query payloads.  
Verification performed: Static review.  
Recommended next action: Runtime curl check for `X-Request-Id`.  
Release gate effect: Conditional.

Finding ID: P6-HEALTH-011  
Title: Health endpoints are minimized  
Severity: Medium  
Status: Mitigated  
Affected component: Backend, AI, notification service  
Evidence: Backend `/api/health/live` and `/api/health/ready`; AI and notification health return minimal fields.  
Impact: Reduces diagnostic information exposure.  
Verification performed: Static review.  
Recommended next action: Runtime health response capture.  
Release gate effect: Conditional.

Finding ID: P6-EMAIL-012  
Title: No transactional outbox for email side effects  
Severity: Medium  
Status: Accepted Risk  
Affected component: Backend notification/email workflow  
Evidence: Phase 5 documentation; background email dispatch.  
Impact: Status update can commit while email delivery later fails.  
Verification performed: Static review.  
Recommended next action: Consider outbox/queue in a later phase.  
Release gate effect: Does not block API freeze if documented.

Finding ID: P6-TEST-013  
Title: Backend lacks full automated integration tests  
Severity: Medium  
Status: Accepted Risk  
Affected component: Backend QA  
Evidence: No backend test runner; Phase 6 adds lightweight release verifier only.  
Impact: Authorization/workflow regressions rely partly on manual staging tests.  
Verification performed: package script inspection.  
Recommended next action: Add integration test architecture after API freeze planning.  
Release gate effect: Conditional on manual staging evidence.

Finding ID: P6-CI-014  
Title: Release validation workflow added but not yet run  
Severity: Low  
Status: Cannot Verify  
Affected component: CI  
Evidence: `.github/workflows/release-validation.yml`.  
Impact: CI gate is unavailable until first run completes.  
Verification performed: Static review.  
Recommended next action: Run workflow on a pull request or manually.  
Release gate effect: Blocks full approval.

Finding ID: P6-DEBUG-015  
Title: Unused debug email helper removed  
Severity: Low  
Status: Fixed  
Affected component: Backend email service  
Evidence: `sendDebugEmail` export removed.  
Impact: Reduces risk of debug email path reintroduction.  
Verification performed: Static scan.  
Recommended next action: Run backend verifier.  
Release gate effect: Supports release confidence.

Finding ID: P6-DEPS-016  
Title: Frontend dependency audit reports high vulnerabilities  
Severity: High  
Status: Open  
Affected component: Frontend dependencies  
Evidence: `cd frontend && npm audit --audit-level=high` reports high advisories for `form-data` and `vite`, plus a low advisory for `@babel/core`.  
Impact: Dependency vulnerabilities may affect build/dev tooling and any transitive runtime use.  
Verification performed: Local npm audit with network access.  
Recommended next action: Review and apply safe dependency updates, then rerun `npm run build`, `npm run lint --if-present`, and `npm audit --audit-level=high`.  
Release gate effect: Blocks API-freeze approval until fixed or explicitly accepted with rationale.

## Residual Risks and Deferred Work

- Refresh-token/session architecture.
- Cookie-based browser token storage.
- MFA.
- Transactional outbox/message queue.
- Full automated backend integration tests.
- Full observability/monitoring.
- Dependency vulnerability scanning beyond secret scanning.
- API versioning.
- Android-specific mobile security.
