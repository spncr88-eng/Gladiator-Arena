# CI gates for `playtest/live`

## What runs

GitHub Actions workflow [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) job **`validate`**:

1. `npm ci`
2. `npm run lint` (oxlint)
3. `npm test` (vitest)
4. `npm run build` (`tsc -b` + Vite)

Triggers: pull requests into `playtest/live` (also `main` / `codex/master-design-lab`), and pushes to `playtest/live`.

## Spencer one-time GitHub setup (auto-merge without routine approval)

1. **Settings → General → Pull Requests** → enable **Allow auto-merge**.
2. **Settings → Branches → Add branch protection rule** for `playtest/live`:
   - Require a pull request before merging
   - Require status checks to pass: select **`validate`** (workflow `ci`)
   - Require branches to be up to date before merging (recommended)
   - **Do not** require approvals for routine lane PRs (Spencer can still review shared-path / risky PRs)
   - Restrict direct pushes to admins if desired
3. Optional labels: `automerge`, `lane:cards`, `lane:gameplay`, `lane:arena`, `lane:mp`, `needs-spencer`.

Agents enable auto-merge on green PRs (`gh pr merge --auto --squash` or the PR Auto-merge button). PRs labeled `needs-spencer` must wait for an explicit OK — agents must not auto-merge those.

## Local preflight (every lane)

```bash
git fetch origin
git merge-base --is-ancestor origin/playtest/live HEAD || git rebase origin/playtest/live
npm test && npm run lint && npm run build
```

See Project Context `docs/multi-agent-workflow.md` for lane ownership and deploy rules.
