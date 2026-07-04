# Security Setup

## Environment files
- Copy the relevant `.env.example` file into a local `.env` file for each service.
- Never commit `.env`, `.env.local`, `.env.production`, `.env.docker`, or other secret-containing files.
- Keep only `.env.example` or `.env.template` in version control.

## Service environment templates
- `frontend/.env.example` contains frontend-only public runtime values.
- `backend/.env.example` contains backend runtime secrets and service integration values.
- `ai-layer/.env.example` contains AI service runtime keys and database connection values.
- `ai-layer/.env.production.example` contains production-ready placeholders for the AI service.
- `Mircoservices/notification-service/.env.example` contains notification service secrets for email and MongoDB.

## Deployment secrets
- Configure secrets in Vercel, Render, or cloud provider dashboards instead of checking them in.
- Use the same variable names as the templates for the service deployments.
- Ensure `JWT_SECRET`, `MONGO_URI`, `BREVO_API_KEY`, `MAIL_FROM`, and Cloudinary values are set only in the deployment secret store.

## Local secret scanning
- Install Gitleaks locally: `curl -sSfL https://github.com/zricethezav/gitleaks/releases/latest/download/gitleaks-linux-amd64 -o /usr/local/bin/gitleaks && chmod +x /usr/local/bin/gitleaks`
- Run a local scan before committing:
  - `gitleaks detect --source . --config .gitleaks.toml`
- To scan staged files only before commit:
  - `gitleaks protect --staged`

## If a secret is accidentally committed
1. Rotate the exposed credential immediately.
2. Remove the secret from tracked files and update `.env.example` placeholders.
3. Purge the secret from Git history using an approved history-cleanup procedure.
4. Coordinate with collaborators before force-pushing.
5. Revoke sessions or access tokens if `JWT_SECRET` or other auth secrets were exposed.
