# Working together on the website

[Project guide](MASTER_PROJECT.md) · [Handover](AI_HANDOVER.md)

## Pick up a task

1. Read the latest handover and check open PRs. Record the base SHA, task ID, expected outcome and files in scope. If another account is editing the same workflow, agree on ownership before starting overlapping work.
2. Work on a topic branch. For a handoff on an existing PR, fetch its head and verify the SHA before editing. Preserve the other account's commits.
3. Keep runtime, schema and documentation changes independently reviewable. Share sanitized examples only. Document decisions and remaining questions in the PR.

## Check a documentation change

From the repository root with the proposed changes committed and the remote base fetched, run these read-only checks.

```sh
git status --short
git diff --check origin/main...HEAD
git diff --name-status origin/main...HEAD
git diff --stat origin/main...HEAD
```

For this Phase 1 draft, expect only additions under docs/ with a .md extension. Open each relative link on the proposed branch. Compare field names to [types](../src/types.ts), [rules](../firestore.rules) and actual writes. Mark unverified operational claims as open questions. No application build is needed for these Markdown files.

## Select tests for future code changes

The repository tracks [bun.lock](../bun.lock). Use a disposable checkout with compatible Bun and Node versions. Install with `bun install --frozen-lockfile`. Review [package scripts](../package.json) before running them.

| Command | What to report |
|---|---|
| `bun run lint` | TypeScript checks via tsc --noEmit. Report lint tooling separately if used. |
| `bun run test` | [Client tests](../src/utils/rules.test.ts), [business tests](../scripts/business.test.mjs) and [admin tests](../scripts/admin.test.mjs). Record skipped cases. |
| `FIRESTORE_EMULATOR_HOST=127.0.0.1:8787 bun run test` | Run after starting an isolated Firestore emulator at that address. Business and admin suites gate their integration sections on this setting. The explicitly skipped live test stays skipped. |

Before running the UI or server against test data, verify [browser configuration](../src/firebase.ts) and [server targets](../api/_firebase.js) independently. A local dev server can still connect to remote services. Use synthetic data and isolated accounts.

The build runs [sitemap generation](../scripts/sitemap.mjs), which can query a remote catalogue and rewrite public files, then [archive generation](../scripts/archive.mjs) and Vite. Check the configured target first. Review generated changes separately.

## Return the work

Include the branch, commit, checks run, checks skipped, unresolved decisions and next owner. Keep review separate from deployment. For this documentation task, leave main, Firebase, Vercel settings and production data unchanged.
