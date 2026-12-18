# Aditya Online Centre · Website project guide

Aditya Online Centre helps customers in Kateya, Bihar discover services, submit applications, pay and collect completed work. The web client supports Hindi and English. Nationwide coverage is a product goal. Service availability, staffing, pricing and turnaround outside the current service area still need business decisions.

This guide describes the website source at [42b1122](https://github.com/adityakty7/Aditya-online-centre/tree/42b1122ace5f735f81f898e490f6f54f2f39daeb). It does not establish which features are enabled in production. Phase 1 covers documentation only. The original brief still needs to be reconciled with this draft.

## Where to start

| If you need to… | Read |
|---|---|
| Understand an order from submission to delivery | [Architecture and workflows](ARCHITECTURE.md) |
| Change a field or add a query | [Firestore data map](DATABASE_SCHEMA.md) |
| Review access, retention or recovery | [Security and privacy](SECURITY.md) |
| Prepare a branch and select tests | [Development workflow](DEVELOPMENT_RULES.md) |
| Decide what comes next | [Roadmap](ROADMAP.md) and [open work](PENDING_TASKS.md) |
| Pick up the previous account's work | [Account handover](AI_HANDOVER.md) and [change history](CHANGELOG.md) |

## What the website does

| Area | Customer or staff task | Code to inspect |
|---|---|---|
| Discovery | Search services and review fees, instructions and required documents | [Catalogue](../src/components/CatalogViews.tsx), [search](../src/utils/serviceSearch.ts), [initial catalogue](../src/data/initialCatalog.ts) |
| Applications | Enter details, upload files, submit and follow up | [Order views](../src/components/OrderFlowViews.tsx), [customer portal](../src/components/CustomerPortalViews.tsx) |
| Utilities | Prepare smaller files and find exam information | [File reduction](../src/components/ReduceFile.tsx), [Exam Radar](../src/components/ExamRadarSection.tsx) |
| Operations | Review orders, handle missing information and deliver results | [Admin desk](../src/components/AdminDesk.tsx), [application controller](../src/App.tsx) |
| Accounts | Manage bills, payments, expenses and offers | [Business desk](../src/components/BusinessDesk.tsx), [business logic](../api/_business.js) |
| Messaging | Serve the catalogue and handle order enquiries through WhatsApp | [Webhook](../api/whatsapp-webhook.js), [bot logic](../api/_botcore.js) |

The catalogue includes examples such as CV preparation and scholarship assistance. Use the active service record for current fees and availability. The [design guide](../DESIGN.md) describes visual direction.

## Scope and decisions

- The website is the subject of this guide. The [Android project](https://github.com/adityakty7/Aditya-online-centre-app) has its own repository and database configuration.
- The project owner decides business policy and production releases. Account A and Account B coordinate through the same issue or PR and record the reviewed commit.
- Keep customer details, credentials and private account conversations out of this public repository. Use synthetic examples in reviews.
