# CI gates for `playtest/live` (rapid playtest)

**Priority:** ship finished lane work fast. GitHub does **not** require status checks or human approvals on `playtest/live`. Agents still validate locally and keep history for rollback.

## GitHub protection (Spencer-configured)

| Setting | Value |
| --- | --- |
| Allow auto-merge | Enabled |
| Protected branch | `playtest/live` |
| Require pull request | Enabled |
| Require human approvals | Disabled |
| Require status checks | **Disabled** |
| Require branches up to date | Disabled |
| Allow force pushes | **Disabled** — never force-push |

## Advisory GitHub Actions

Workflow [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) job **`validate`** may still run (`npm ci` / lint / test / build). Treat results as **signal only** — do not block auto-merge on them for routine playtest PRs.

## Required: local validation (every lane)

Before merge:

```bash
git fetch origin
git merge-base --is-ancestor origin/playtest/live HEAD || git rebase origin/playtest/live
npm test
npm run lint
# npm run build  # when TS/Vite entrypoints or compile risk
```

Do not merge known-broken or unfinished work. Draft / `needs-spencer` PRs stay unmerged.

## Agent merge (no Spencer click)

```bash
gh pr merge --auto --squash     # preferred under branch protection
# or, after local validate (checks not required):
gh pr merge --squash
```

Then the live host pulls `playtest/live` (`tools/playtest/pull-live.sh`). Never force-push the tip; roll back with `git revert` + PR.

See Project Context / repo `docs/multi-agent-workflow.md` for lane ownership and standing orders.
