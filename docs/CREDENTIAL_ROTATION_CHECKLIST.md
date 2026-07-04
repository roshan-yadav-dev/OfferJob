# Credential Rotation Checklist

## MongoDB Atlas
- Rotate the MongoDB connection string and database user password.
- Update `MONGO_URI` in Render, Vercel, and any AI or notification service environment settings.
- Redeploy all services that depend on the database.
- Verify the old connection string no longer connects.

## JWT secret
- Generate a new `JWT_SECRET`.
- Update the secret in the backend deployment environment store.
- Restart the backend service.
- Verify existing tokens are rejected and newly issued tokens work.

## Admin credentials
- Rotate `ADMIN_EMAIL` and `ADMIN_PASSWORD` if they were exposed.
- Update any admin onboarding or seed scripts with non-default placeholder values.
- Redeploy or restart services if credentials are loaded from environment values.
- Verify login using the updated admin credentials.

## Gmail/SMTP credentials
- Rotate any Gmail SMTP app password or SMTP credentials.
- Update the deployment secret store used by the backend or notification service.
- Restart the email-sending service or backend.
- Verify email delivery with a test message and ensure old credentials fail.

## Brevo or Resend API keys
- Revoke the current API key from the provider dashboard.
- Create a new key and update `BREVO_API_KEY` or `RESEND_API_KEY` in the environment store.
- Restart the email/notification service.
- Verify email requests succeed and old keys are invalid.

## Cloudinary credentials
- Rotate `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET`.
- Update `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in the backend deployment environment.
- Restart the backend service or any worker using Cloudinary.
- Verify file upload and delete operations work and old credentials no longer work.

## AI-to-backend internal service key
- If the AI service uses a private token or internal key, rotate it.
- Update `AI_SERVICE_URL`, `AI_SERVICE_TIMEOUT`, and any internal key variables in both backend and AI deployment settings.
- Restart the backend and AI services.
- Verify AI matching requests succeed with the new key and fail with the old key.

## Backend-to-notification internal service key
- Rotate any notification service integration secret.
- Update the notification service environment variables in deployment.
- Restart the notification service.
- Verify notification delivery and that old keys fail.

## Vercel environment variables
- Reconfigure all application secrets in Vercel’s Environment Variables settings.
- Ensure production, preview, and development environments are set correctly.
- Redeploy the frontend and any serverless functions.
- Confirm the app uses the new values after deployment.

## Render environment variables
- Reconfigure all secrets in Render’s Environment section.
- Ensure backend and AI service environments are updated.
- Redeploy or restart affected Render services.
- Verify deployments connect successfully and old values are rejected.

## Session invalidation after JWT rotation
- After rotating `JWT_SECRET`, restart the backend service.
- Invalidate current tokens or force logout existing sessions if possible.
- Verify new logins issue tokens signed with the new secret.

## Verification after rotation
- Test user login and API authentication.
- Test database connectivity from each service.
- Test email sending and notification delivery.
- Confirm no production secrets remain in source control.
