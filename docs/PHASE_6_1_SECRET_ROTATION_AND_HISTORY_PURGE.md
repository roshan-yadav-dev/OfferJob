# Phase 6.1 Secret Rotation and History Purge

Status: F-01 remains open until credential rotation and rewritten-history verification are both completed outside this repository.

This document is a safe operator checklist. It intentionally uses placeholders only. Do not paste real credential values into this file, issue trackers, pull requests, logs, chat, CI output, or commit history.

## Confirmed Preparation

- Current tracked environment files are examples only: `Mircoservices/notification-service/.env.example`, `ai-layer/.env.example`, `ai-layer/.env.production.example`, `backend/.env.example`, and `frontend/.env.example`.
- Historical paths requiring purge planning include `backend/.env.docker`, `frontend/.env`, and `frontend/.env.docker`.
- Secret scanning remains configured through `.gitleaks.toml` and `.github/workflows/secret-scan.yml`.
- `.env.example` files contain placeholders such as `generate_a_long_random_value`, `your_mongodb_connection_string`, and `example.test` sender or admin values.

## Manual Procedure

1. Rotate MongoDB Atlas credentials in the provider console. Create a new database password or user as appropriate; do not reuse the exposed value.
2. Rotate the backend JWT signing secret in the deployment secret store. Expect old JWTs to become invalid after restart.
3. Rotate Cloudinary credentials in the provider console.
4. Update deployment secret stores only. Do not update source files, examples, Dockerfiles, Compose files, docs, tests, or CI with real values.
5. Redeploy or restart affected services and verify they are using the new values.
6. Revoke or disable old credentials where the provider supports it.
7. Create a fresh backup clone before history rewrite, for example a mirror clone stored outside the working repo.
8. Execute the existing documented `git filter-repo` or BFG purge process from [GIT_HISTORY_SECRET_PURGE.md](GIT_HISTORY_SECRET_PURGE.md). Prefer removing affected env-file paths and any provider-confirmed secret strings via a replacements file kept outside the repo.
9. Run secret scans on all refs after the rewrite without printing secret values.
10. Force-push only after verification and release-owner approval.
11. Require collaborators to re-clone and invalidate old local clones, forks, caches, and build artifacts where possible.
12. Monitor provider access logs where available for use of old MongoDB, JWT-derived session behavior, and Cloudinary credentials.

## Post-Purge Verification Commands

These commands should not print secret values:

```bash
git ls-files | rg '(^|/)\.env($|\.)' | rg -v '\.env(\.production)?\.example$'
gitleaks detect --source . --config .gitleaks.toml --no-git
gitleaks detect --source . --config .gitleaks.toml
git log --all --full-history --name-only --pretty=format: -- '**/.env' '**/.env.*' | sort -u
```

If targeted replacement terms must be verified, search only provider-issued identifiers or placeholders approved for audit use. Do not paste raw secret values into shell history or terminal output.

## Rollback Considerations

- Keep the backup mirror clone offline and access-restricted until the rewrite is verified.
- If the rewrite removes required non-secret history, stop before force-push and restore from the backup clone.
- If a force-push has already occurred, coordinate a repository restore with the release owner and hosting provider.
- Rollback of Git history does not roll back credential rotation. Compromised credentials must remain revoked.

## Release Gate

The platform remains `NOT APPROVED FOR API FREEZE`. F-01 is not closed by code changes alone; it requires completed provider credential rotation and verified history purge.

## Final Verification Result

### Historical audit finding
A non-standard filename previously contained a diff with secrets.

### Current verified state
- Credentials rotated.
- Public GitHub history rewritten and force-pushed.
- Unsafe tag `v1.0.0` deleted.
- Obsolete agent branches are absent.
- Fresh public clone scanned with Gitleaks built-in rules: **no leaks found**.
- Known leaked environment files are absent from all reachable Git history.

### F-01 Status
**VERIFIED FIXED**

The historical credential exposure has been remediated through credential rotation and Git-history rewrite. Any old local clones, forks, CI caches, or downloaded archives created before the rewrite may still retain old history and should not be treated as trusted sources.