# Git History Secret Purge Guide

> Warning: Do not rewrite history without coordinating with collaborators. Always clone a fresh backup before running history cleanup tools.

## Backup first
- Create a backup of the repository: `git clone --mirror <repo-url> repo-backup.git`
- Do not run history cleanup in a repository with uncommitted changes.

## Identify affected paths
- Use `git log --all --full-history -- '**/.env'` to find leaked env files.
- Use `git grep -n 'SECRET_VALUE' $(git rev-list --all)` with placeholder search terms if needed.

## Use `git filter-repo`
- Install `git-filter-repo` from your package manager.
- Example command (replace placeholders):
  ```bash
  git filter-repo --path frontend/.env --path frontend/.env.docker --invert-paths
  ```
- To remove a specific secret string from history:
  ```bash
  git filter-repo --replace-text replacements.txt
  ```
- `replacements.txt` example:
  ```text
  old-secret-value==>REMOVED
  ```

## Use BFG Repo-Cleaner
- Download BFG and run:
  ```bash
  java -jar bfg.jar --delete-files .env --delete-files .env.docker
  ```
- Then run:
  ```bash
  git reflog expire --expire=now --all
  git gc --prune=now --aggressive
  ```

## After cleanup
- Review the rewritten history: `git log --oneline --stat`
- Verify sensitive files are gone: `git grep -n 'frontend/.env' $(git rev-list --all)`
- Force-push to the remote only after approval: `git push --force origin main`

## Collaborator coordination
- Notify all contributors before force-pushing rewritten history.
- Each collaborator must re-clone or reset their local branch after the push.

## Important notes
- History cleanup does not replace credential rotation.
- Rotate any compromised secrets immediately after removing them from history.
- GitHub cached references or forks may still retain old values for a time.
