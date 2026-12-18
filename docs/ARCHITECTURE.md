# Website architecture and order lifecycle

[Project guide](MASTER_PROJECT.md) · [Firestore data map](DATABASE_SCHEMA.md)

## Runtime boundaries

```text
Browser
  React views -> App.tsx -> Firebase Auth
                        -> Firestore client -> named Firestore database
                        -> service artwork -> Storage or inline fallback
  Business screens -> /api/business -> Firebase Admin SDK -> Firestore
  Owner tools -> /api/close-files -> order cleanup transaction
              -> /api/archive -> generated source ZIP
WhatsApp -> /api/whatsapp-webhook -> bot logic and Firestore
```

[Vite](../vite.config.ts) builds the React and TypeScript client. [main.tsx](../src/main.tsx) starts the app. [App.tsx](../src/App.tsx) coordinates authentication, catalogue reads, screen state and order writes. [Route helpers](../src/utils/routes.ts) read query parameters. For example, `/?view=services` opens discovery. Reloading an order confirmation route opens tracking so the customer can retrieve the saved order.

[Client setup](../src/firebase.ts) resolves the Firebase project and database separately. [Server setup](../api/_firebase.js) supplies identity and database helpers for server operations. Check both when configuring an isolated environment. [Vercel configuration](../vercel.json) maps supporting files into functions and routes the Paper Studio download page.

## Follow a web order

1. **Select a service.** The customer catalogue listens to active services. The checkout handler re-reads the service and checks availability and price before generating an order number.
2. **Submit once.** The profile transaction runs separately. A Firestore batch writes the order, uploaded files, initial history and optional reuse permission. Checkout waits for acknowledgement. An order starts as `Submitted` and `Unpaid`.
3. **Resolve the fee.** An optional offer runs through the business API after commit. If it fails, the order already exists. The customer should check Track order for the final fee before paying, without placing a second order.
4. **Record payment.** The UPI flow batches the reference, optional receipt and history entry. The order moves to `Payment Verification` with payment `Pending Verification`. Staff settlement checks the current order and records payment through [business logic](../api/_business.js). A submitted receipt alone cannot establish payment.
5. **Complete the work.** Staff can request more information. A customer can reply, including a replacement document through the business API. The portal reads files and history for the selected order. Completion and delivery are separate states.
6. **Close files.** Manual cleanup on delivered or cancelled orders evaluates the customer's consent again. See [retention and backup behavior](SECURITY.md).

## Other entry points

- [Business API](../api/business.js) handles billing, rewards, operations and backup scheduling. Invoice verification returns a limited summary. It is separate from settlement.
- [WhatsApp](../api/whatsapp-webhook.js) reads the catalogue and maintains customer, session and order references. Test web and messaging flows separately when changing shared order fields.
- [Archive generation](../scripts/archive.mjs) packages selected source files at build time. The [archive endpoint](../api/archive.js) streams parts of that package to the owner. Firestore data and these docs are outside the archive's file list.

## Scaling questions

The owner views subscribe to the orders and contact message collections. Customer order reads are scoped by customer ID. Measure initial reads, data volume and refresh latency on synthetic datasets before choosing page sizes. Keep order history and inline attachments out of list queries. If moving documents to private object storage, plan for interrupted uploads, ownership checks, cleanup and rollback before switching readers.
