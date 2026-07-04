# Phase 2 Resume and AI Security Test Plan

## Preconditions
- Start with a valid student account and valid recruiter/admin accounts.
- Ensure the backend is running locally with a valid `.env` file.
- Ensure the student has uploaded a resume via the profile upload endpoint.

## Test cases

### 1. Application resume ownership
- Request: `POST /api/applications/apply`
- Payload: `{ "jobId": "<JOB_ID>", "resumeUrl": "https://malicious.example.com/resume.pdf" }`
- Expected: application is created using the student's stored resume only. The client-supplied `resumeUrl` is ignored.

- Request: `POST /api/applications/apply`
- Payload: `{ "jobId": "<JOB_ID>" }`
- Expected: if the student has no uploaded resume, response is `400` with message `Resume not uploaded...`.

### 2. AI score uses authenticated student resume
- Request: `POST /api/applications/pre-application-score`
- Payload: `{ "jobId": "<JOB_ID>" }`
- Expected: success when the student has a stored resume.
- Confirm the backend does not accept or use any extra resume URL field.

### 3. SSRF and URL validation
- Attempt to call resume extraction manually using an untrusted URL in a test where the code path is exercised (for example, with a mock or stub of `req.user.resumeUrl` if available).
- Validate that `https:` URLs are required and that `http:`, `file:`, `ftp:`, `data:`, and `javascript:` are rejected.
- Confirm that localhost and private IP addresses are rejected by the resume URL validator.
- Confirm that redirects to an untrusted host are blocked.

### 4. Upload validation
- Upload a valid PDF through `POST /api/upload/resume`.
  - Expected: `200` and a `resumeUrl` in response.
- Upload an HTML file renamed to `.pdf`.
  - Expected: `400` with `Uploaded file is not a valid PDF`.
- Upload a binary file that is not PDF but declared `application/pdf`.
  - Expected: `400` with `Uploaded file is not a valid PDF`.
- Upload a file with no `.pdf` extension.
  - Expected: `400` with `Uploaded file must use a .pdf extension`.
- Unauthenticated upload.
  - Expected: `401`.

### 5. Response shape compatibility
- Confirm `frontend/src/api/applicationApi.js` still posts only `{ jobId }` on score requests.
- Confirm `frontend/src/pages/student/StudentJobs.jsx` still works when `applyToJob(jobId)` sends no explicit resume URL.
- Confirm profile upload still returns `resumeUrl` and `resumePublicId`.

## Manual test payload templates
- Upload resume: `FormData` with field `resume` set to the PDF file.
- Apply request: `{ "jobId": "<JOB_ID>" }`
- Score request: `{ "jobId": "<JOB_ID>" }`

## Deployment verification steps
- Verify `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` are set in production secrets.
- Confirm backend logs identify trusted resume URLs only.
- Confirm no client-provided resume references are present in application documents.
