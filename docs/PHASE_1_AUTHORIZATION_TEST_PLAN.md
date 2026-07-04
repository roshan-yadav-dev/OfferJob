# Phase 1 Authorization Test Plan

This document provides exact API verification steps for the Phase 1 critical authorization fixes.

## Assumptions
- Backend is running locally at `http://localhost:5000`.
- Auth tokens are available for:
  - Recruiter A
  - Recruiter B
  - Student
  - Admin
- Use `Authorization: Bearer <token>` header.

## 1. Confirm removed routes return 404

1. `GET http://localhost:5000/api/debug/email`
   - Expected: `404 Not Found`
2. `GET http://localhost:5000/api/debug/smtp`
   - Expected: `404 Not Found`
3. `POST http://localhost:5000/api/test/email`
   - Expected: `404 Not Found`

## 2. Confirm recruiter ownership enforcement

1. Recruiter A requests their own job applicants:
   - `GET http://localhost:5000/api/recruiter/jobs/<RecruiterAJobId>/applications`
   - Expected: `200 OK`
   - Response should contain application records for that job only.

2. Recruiter B requests Recruiter A’s job applicants:
   - `GET http://localhost:5000/api/recruiter/jobs/<RecruiterAJobId>/applications`
   - Expected: `403 Forbidden` or `404 Not Found`
   - Response must not expose applicant names, emails, or resume URLs.

3. Student attempts recruiter applicant endpoint:
   - `GET http://localhost:5000/api/recruiter/jobs/<RecruiterAJobId>/applications`
   - Expected: `403 Forbidden`

4. Unauthenticated request:
   - `GET http://localhost:5000/api/recruiter/jobs/<RecruiterAJobId>/applications`
   - Expected: `401 Unauthorized`

## 3. Confirm safe recruiter route behavior remains intact

1. Recruiter A with owning job should continue to fetch applicants:
   - `GET http://localhost:5000/api/recruiter/jobs/<RecruiterAJobId>/applications`
   - Expected: `200 OK`

2. Recruiter B should remain denied for non-owned job:
   - `GET http://localhost:5000/api/recruiter/jobs/<RecruiterAJobId>/applications`
   - Expected: `403 Forbidden` or `404 Not Found`

## 4. Admin endpoint authorization sanity check

1. Admin user requests an admin endpoint:
   - `GET http://localhost:5000/api/admin/dashboard`
   - Expected: `200 OK`

2. Recruiter requests the same admin endpoint:
   - `GET http://localhost:5000/api/admin/dashboard`
   - Expected: `403 Forbidden`

3. Student requests the same admin endpoint:
   - `GET http://localhost:5000/api/admin/dashboard`
   - Expected: `403 Forbidden`

## Notes
- If the backend returns `404` for unauthorized access to recruiter-owned jobs, that is acceptable and preferred over exposing ownership details.
- Use safe test data and do not modify production data.
