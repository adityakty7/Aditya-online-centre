# Security, privacy and recovery

[Project guide](MASTER_PROJECT.md) · [Data map](DATABASE_SCHEMA.md)

This guide describes repository behavior. Live access settings, rule versions, backup status and recovery time require separate operational evidence. Use synthetic data when testing. Keep incident details and customer records out of public PRs.

## Which control applies?

| Operation | Source of authority | Review point |
|---|---|---|
| Customer order reads | [Firestore rules](../firestore.rules) | The signed-in customer's UID scopes order reads. The designated owner can read across customers. |
| Web order creation | [Firestore rules](../firestore.rules) and [client batch](../src/App.tsx) | Verified identity, matching customer, active service, price and initial states belong together. |
| Catalogue maintenance | [Firestore rules](../firestore.rules) | The admin predicate includes verified admin membership. It differs from the owner predicate used for all-order reads. |
| Billing and operations | [API handler](../api/business.js) and [business logic](../api/_business.js) | Server code checks the actor and action. Invoice verification exposes a summary. Settlement and verification have different purposes. |
| File cleanup and source download | [Cleanup](../api/close-files.js) and [archive](../api/archive.js) | Owner-only operations. Review identity checks in [server setup](../api/_firebase.js). |

Firebase Admin SDK operations depend on server authorization and cloud permissions. UI visibility alone cannot establish access. [firebase.json](../firebase.json) points to firestore.rules. Treat [security notes](../security_spec.md) as design context and confirm behavior in the active code. A local rules file alone does not prove deployment.

## Documents and consent

Customer uploads and payment receipts contain inline data in order file documents. Treat file data, customer snapshots, voice notes, payment references, invoice links and WhatsApp identifiers as sensitive. Use fabricated fixtures in support and testing.

[Retention logic](../api/_retention.js) checks the customer's own history entries. The grant and withdrawal notes are matched as exact text. A withdrawal wins for that order. Preserve historical meanings when editing wording or translating screens.

| At manual cleanup | Current behavior |
|---|---|
| Order is still open | Cleanup cannot proceed. |
| Delivered or cancelled, no permission or permission withdrawn | Matching customer documents and final deliverables are selected for removal. |
| Delivered or cancelled, permission retained | Reusable supporting files stay. Additional supporting files marked `doc-additional-supporting` and final deliverables are selected for removal. |
| Receipt, voice note and history | Payment receipts are outside the removal list. The cleanup transaction clears a voice note when present and logs the cleanup when it changes data. |

The owner confirms the order and completion. The transaction rechecks the retention choice. Removing selected files does not erase profiles, payment records, all order fields or historical backups. Agree on retention periods and customer request handling before publishing deletion promises.

## Recovery evidence

[Backup scheduling](../api/_backups.js) reads any existing daily schedule. When enabled without one, it requests seven days of retention. An existing schedule may differ. The [source archive](../scripts/archive.mjs) contains selected project files only.

For a future recovery exercise, record the target database, last successful backup, retention and responsible operator privately. Restore into an isolated destination, compare sample orders with files and history, reconcile totals and record recovery time. Verify separate coverage for Storage objects and configuration. Keep the public report limited to outcome and follow-up tasks.
