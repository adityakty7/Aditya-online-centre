# Firestore data map

[Project guide](MASTER_PROJECT.md) · [Security and privacy](SECURITY.md)

This is a source inventory. It does not enumerate production records, deployed indexes or live permissions. Check [types](../src/types.ts), [client reads and writes](../src/App.tsx), [Firestore rules](../firestore.rules) and [server operations](../api/_business.js) together. The TypeScript view models use strings for several dates that the client writes as server timestamps. Billing objects also use numeric times.

## Customer and catalogue records

| Path | Meaning and key relationships |
|---|---|
| `users/{uid}` | Firebase identity, contact details, location, language and timestamps. Orders also carry a customer snapshot. |
| `admins/{uid}` | Membership used by the admin predicate. Some operations require the designated owner. |
| `services/{serviceId}` | Bilingual titles, descriptions, fee, timing, category, requirements, form configuration, appearance and active flag. |
| `categories/{categoryId}` | Catalogue groups referenced by service category. |
| `document_library/{docId}` | Catalogue of document requirements. Customer uploads live under orders. |
| `settings/{settingId}` | Client references include payment_config, exam_radar and a checkout_v1 read. |
| `contact_messages/{messageId}` | Enquiry, contact information, optional order context, language, creation time and reply status. |

## Orders

Web checkout uses the generated order number as the document ID. For a synthetic order, follow the same ID across these paths.

| Path | Fields to follow |
|---|---|
| `orders/{orderId}` | orderNumber, customerId, serviceId, customer and service snapshots, priceInr, status, paymentStatus, paymentUtr, missingInfoRequest, customerInfoReply, uploadedFileCount, hasDeliverable and optional voiceNoteDataUrl |
| `orders/{orderId}/files/{fileId}` | orderId, customerId, uploadedByRole, fileCategory, fileName, mimeType, sizeBytes, dataUrl and optional requirement metadata |
| `orders/{orderId}/history/{historyId}` | orderId, customerId, actorUid, actorRole, actorName, status, note and createdAt. Consent events also use this path. |

**Order states** include `Submitted`, `Under Review`, `Awaiting Payment`, `Payment Verification`, `In Progress`, `Needs Customer Information`, `Completed`, `Delivered` and `Cancelled`.

**Payment states** are `Unpaid`, `Pending Verification`, `Verified` and `Rejected`. These lists describe allowed values. Consult the [workflow helpers](../src/utils/rules.ts) and the relevant write handler before changing transitions.

## Server-managed records

| Domain | Collections and purpose |
|---|---|
| Invoicing | `counterInvoices`, `onlineInvoices`, `billLinks` and `counters` hold bills, verification links and numbering. |
| Settlement | `counterPayments`, `onlinePayments` and `verifiedReferences` record collections and payment reference claims. |
| Operations | `expenses`, `businessRequests`, `deskEvents` and `orderCases` support expense records, repeat request handling, activity and case tracking. |
| Rewards | `businessSettings/referrals`, `invites`, `inviteCodes`, `inviteClaims`, `offers` and `walletLocks` connect accounts, claims and order benefits. |
| WhatsApp | [Webhook](../api/whatsapp-webhook.js) uses `whatsappCustomers`, `whatsappSessions` and `whatsappOrders` alongside `orders`. |

## Before changing the model

Trace both the client batch and server transactions. Test old records with missing optional fields and new records with a synthetic order, receipt and history event. Check compatibility with WhatsApp order creation. Compare the web and Android database targets before assuming that matching collection names refer to the same data. Any migration needs its own review and recovery plan.
