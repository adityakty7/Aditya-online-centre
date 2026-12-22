# AOC Saathi rollout

Start on a separate Meta test number and Firebase test project. The signed webhook is still /api/whatsapp-webhook. Test with fake customer data. The production baseline is cfd2f63. No new client database permissions are required.

## Customer journey

Send Hi, Language, a phrase like “hamra niwas banwawe ke ba”, Menu, Status, a full AOC reference, Invoice, Refer or Suggest. Choose a listed service, review the price, then start. Services needing an estimate use human assistance. Contact details use chat unless a Flow is configured. EDIT PROFILE edits the saved name. Cancel discards the draft, not an order. Use Undo to remove the last file before Done. Drafts can be resumed for 24 hours from selection, subject to Meta media availability. This is an application timeout, not a database TTL. Done creates the order and an unpaid bill verification link. This is not a GST invoice or proof of payment. Website login remains necessary for referral codes and rewards. No automatic linking of phone numbers and Google accounts.

Help pauses automation. Owner dashboard → WhatsApp inbox → Refresh → reply or resume. BOT returns to self-service. The owner can pause by international digits. The last 12 short support messages and active service context are visible to the owner. Closing the ticket clears the chat from that session. Keep sensitive details out of support messages. Configure retention and monitor the existing whatsappEvents TTL separately. Ratings are recorded under whatsappRatings after completion. Admin status saves and payment decisions request an update in the active window. No approved templates are sent outside the window. An accepted API request does not imply delivery. Check Meta before retrying any unknown send.

## Optional switches

- Publish contact-flow.json in WhatsApp Manager after validating it there. Configure WA_FLOW_ID on the webhook deployment only. Validate the signed nfm_reply, confirmation and chat fallback with a test phone. This is a contact form. Service-specific government forms stay with staff.
- Configure a strong server-only CRON_SECRET on one production project for opt-in reminders. Daily 06:00 UTC check, up to 30 due records, only once within the open window. No scheduling guarantee. The GET endpoint denies unauthenticated calls. Disable the schedule on duplicate projects.
- Default AI is off. Only after privacy review, provider approval and billing approval, set SAATHI_AI_KEY server-side. Set SAATHI_AI_MAX_DAILY (default 10 total attempts per UTC day across customers, 0 stops usage). This limits calls, not spend. Set provider budget controls too. AI, Voice and Check photo ask for single-use consent. Voice accepts short OGG audio up to 1 MB. A JPEG category check can send a full processed image to OpenAI, not a redacted copy. Do not use for identity documents. No OCR identity verification or government eligibility decisions. AI OFF cancels pending consent. Match suggestions still need customer selection. A failed classifier falls back to human review.
- Existing Meta credentials and named Firebase configuration stay server-side. Never paste tokens or private files into a report. Existing verified owner access controls /api/saathi. No live test is implied by emulator success.

## Verification

Run npm run build and bash scripts/security-emulator.sh with the pinned Firestore emulator. Validate real image headers, price changes, support replies, opt-in, receipt, closure and a low-risk order on staging before promotion. For rollback restore the previous deployment on both domains, disable scheduled sends and check open handovers before directing traffic back. Never restore old database data over new orders.
