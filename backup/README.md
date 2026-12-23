# AOC private Drive backups

This is an application-level copy of explicitly listed Firestore collections, independent of Blaze managed backups. Setup does not export anything until the private script runs.

1. Sign in as the owner at https://adityaonlinecentre.dpdns.org/?view=admin and open Settings → Encrypted Drive backup → Check backup / set up.
2. Download the recovery JSON. Store two protected offline copies outside the backup account. Selecting the file again checks the bytes locally. Never send it to a support agent or place it in Apps Script. Keep older keys after re-pairing.
3. Leave files unchecked unless customer permissions and retention allow copying the entire order file set, including receipts and WhatsApp attachments. Individual document consent is not evaluated by the job. Confirm with Google. Save the private Code.gs and appsscript.json shown once. Treat Code.gs as a credential. Only the public RSA key and pairing digest go to the server.
4. Using the same owner account create a private standalone project at https://script.google.com/home/projects/create. Under Project Settings enable Show appsscript.json. Replace the manifest and Code.gs using the two admin copies. Save. Do not share, publish or deploy the script. Use the default Apps Script Cloud project with Advanced Drive v3. Review drive.file, external requests to the fixed website, timer and owner email scopes.
5. Run install once. This installs a daily 02:00–03:00 India trigger and runs a first copy. Inspect Executions and Triggers, set failure notifications to immediate. For manual backups run backupNow. Failed runs throw for Google trigger notifications. No custom mail service. A manual failure is shown in Executions. Check for missing executions independently.
6. In My Drive check AOC Private Backups is private. Look for the matching complete marker and all parts. Refresh the admin status and compare the latest final SHA-256 hashes with an offline verification. Store a separate trusted copy of hashes. Server state is a script acknowledgement, not proof of continuing Drive availability. No success should be inferred from pairing.

## Coverage and limits

See api/_vault.js for the exact allowlist. One pinned Firestore read time, REST field types, AES-256-GCM per part, RSA-OAEP/SHA-256 wrapping. Records include customer data and financial references. Order files and waPrivate are a separate opt-in set. The weekly records can contain form answers, personal information and references to expired files. Excludes voiceNoteDataUrl, admin grants, Auth, Storage, secrets, temporary sessions, webhook queues, access logs, index definitions and security rules. File names disclose run time, group and part number. Do not rely on these copies as a complete project image.

Each successful script run prunes only tagged backup files in its own folder. Daily files expire after 7 days. Keep one records set from each of up to four calendar weeks, younger than 28 days. After 7 days the optional file group may be absent even when its marker remains. Failed or disabled jobs can delay cleanup. Review old folders manually when stopping or re-pairing. Stop with removeTimer in Apps Script and Disconnect in Admin. Existing copies remain.

Two starts per India day, at least 20 minutes apart. 5000 documents per group with extra reads for pagination, empty queries and bookkeeping. A part over the transport limit, timeout, storage limit, or quota failure stops the run. Reads count against Firestore usage. No billing change. Check actual quotas and Vercel commercial use eligibility before launch.

## Recovery

Download a complete marker and corresponding same-run parts. Keep original names. Use verify.html in a trusted local browser with networking off, or Node 22+ offline. Compare hashes with the independently recorded values. The offline viewer only verifies. To recover the data, run:

    node recover.mjs /safe/key.json /safe/date-complete-run.aoc records
    node recover.mjs /safe/key.json /safe/date-complete-run.aoc records /safe/new-records.json

Use files as the third argument for optional attachments. Output is plaintext Firestore REST documents in rows with path and fields. Keep it on encrypted storage and remove it after use. Never upload plaintext to chat. No live restore button. Use a fresh isolated database for a reviewed import, validate paths and counts, check revoked consents, expired documents, payments and order references before any approved production cutover. Do not replay payments or messages. See scripts/vault.test.mjs for an emulator-only REST write and readback exercise.
