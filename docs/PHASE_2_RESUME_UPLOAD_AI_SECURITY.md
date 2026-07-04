# Phase 2: Resume Upload and AI Security

## Goals
- Prevent client-supplied arbitrary resume references in application and AI score flows.
- Enforce authenticated student resume ownership.
- Harden resume upload validation by checking actual PDF content.
- Prevent SSRF and unsafe outbound resume fetching.
- Preserve valid student application and pre-application scoring flows.

## Threats addressed
- Arbitrary `resumeUrl` or `resumePath` values from the frontend.
- SSRF via client-supplied resume URLs.
- Spoofed uploads with non-PDF content using `application/pdf` mime type.
- Resume references pointing to another student or external/internal resource.

## Backend behavior before changes
- `POST /api/applications/apply` accepted `resumeUrl` or `resumePath` from the request body.
- `POST /api/applications/pre-application-score` read `resumeUrl` from the student record but resume upload validation relied on MIME type.
- Resume extraction fetched arbitrary URLs with Axios and parsed PDFs without host validation.

## Backend behavior after changes
- `POST /api/applications/apply` now derives the resume reference exclusively from `req.user.resumeUrl`.
- Client-provided `resumeUrl` / `resumePath` fields are ignored during application submission.
- `POST /api/applications/pre-application-score` derives the resume from the authenticated student profile only.
- Resume upload is validated on the backend using PDF magic bytes (`%PDF-` header and `%%EOF` footer checks) before Cloudinary upload.
- Cloudinary resume URLs are validated against a trusted host allow-list and `https:` scheme.
- Resume extraction only fetches trusted Cloudinary URLs and rejects untrusted or malformed resume links.

## Request fields ignored or rejected
- `resumeUrl` in `/applications/apply` is ignored.
- `resumePath` in `/applications/apply` is ignored.
- Any client-supplied resume URL in `/applications/pre-application-score` is not used.
- Uploads that do not contain valid PDF magic bytes are rejected.

## Trusted storage URL rules
- Only `https:` URLs are allowed.
- Hostnames must match the configured Cloudinary delivery host(s).
- The URL path must include the configured Cloudinary `cloud_name` segment.
- URLs with credentials, plain HTTP, or redirected external hosts are rejected.

## PDF validation approach
- Existing Multer memory upload continues to be used.
- Server checks the original filename extension is `.pdf`.
- Server inspects the uploaded buffer for `%PDF-` at the start and `%%EOF` at the end.
- Cloudinary upload only happens after these checks pass.

## Expected response codes
- `400` when the student has no stored resume.
- `400` when an uploaded file is not a valid PDF.
- `404` when the targeted job is not found or not accepting applications.
- `201` for successful application submission.
- `200` for successful resume upload.
- `200` for successful score retrieval.
- `503` when AI scoring is temporarily unavailable.

## Test coverage and verification
- Review `docs/PHASE_2_RESUME_AI_SECURITY_TEST_PLAN.md` for manual verification steps.
- Confirm application creation does not store arbitrary client resume references.
- Confirm pre-application scoring uses `req.user.resumeUrl` only.
- Verify upload rejects invalid PDF content before Cloudinary upload.

## Known limitations deferred to Phase 3
- AI service authentication and service-to-service API keys.
- Network isolation or private service networking for outbound resume fetches.
- Centralized secret rotation policies.
