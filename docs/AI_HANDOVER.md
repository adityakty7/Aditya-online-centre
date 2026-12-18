# Account B → Account A · Phase 1 handover

**Status** — Documentation draft for review. The original Phase 1 brief was unavailable during drafting. The nine files follow the proposed outline. Keep the PR in draft until DOC-01 is resolved.

**Repository** — [Aditya Online Centre website](https://github.com/adityakty7/Aditya-online-centre). The branch is `docs/phase-1-account-b` and the source baseline is `42b1122`. Use the PR head SHA for the exact documentation revision.

## Read first

Start with the [project guide](MASTER_PROJECT.md). Follow a customer order in [architecture](ARCHITECTURE.md), then compare the [data map](DATABASE_SCHEMA.md) and [privacy notes](SECURITY.md). The [development guide](DEVELOPMENT_RULES.md) explains the test scope. The [roadmap](ROADMAP.md), [backlog](PENDING_TASKS.md) and [changelog](CHANGELOG.md) separate proposed work from this change.

## Review questions for Account A

1. Does the original Phase 1 brief call for other filenames, languages, sections or checks? Supply the brief privately so Account B can update this same branch.
2. Does the business intend to keep receipts after file cleanup? The current removal plan leaves them in place. Record the desired retention period separately.
3. Should web and Android share customer history? Their checked-in Firestore database names differ. No migration decision has been made.
4. Which service area and service type should be used for a future pilot? Confirm operational coverage before marketing wider availability.

## Check before continuing

Use the PR diff and verification notes to confirm the file list and reviewed revision. No live database inspection, application test run, production release or Android changes are part of this documentation draft. Keep customer data and the private brief out of the public review.

**Next action** — Resolve DOC-01, then record Account A's review under DOC-02. Continue on the existing PR to preserve the review trail.
