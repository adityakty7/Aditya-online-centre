# Open work and acceptance criteria

[Project guide](MASTER_PROJECT.md) · [Roadmap](ROADMAP.md) · [Handover](AI_HANDOVER.md)

These are proposed tasks based on the source review. An open item means evidence or a decision is still needed. It does not establish a production defect.

## Phase 1 review

| ID | Next action | Done when |
|---|---|---|
| DOC-01 | Account A or the project owner supplies the original Phase 1 brief privately. Account B compares every requirement to this branch. | The PR includes a checklist of required paths, content and verification results, with gaps resolved. |
| DOC-02 | Account A reviews the customer flow, role distinctions and priority order. | Corrections or agreement are recorded against the reviewed commit. |

## Proposed follow-up work

| ID | Task | Acceptance evidence |
|---|---|---|
| QA-01 | Prepare a repeatable emulator setup. | A clean checkout runs the business and admin integration sections with synthetic records. The test report identifies skipped checks separately. |
| DATA-01 | Define retention and withdrawal handling for uploads, receipts, voice notes, order snapshots and backups. | An approved matrix names the purpose, retention period, deletion trigger and owner for each category. |
| OPS-01 | Establish recovery objectives and run an isolated restore exercise. | A private report records backup age, restore duration, order and attachment checks and outstanding gaps. |
| PAY-01 | Document settlement and support procedures. | Examples cover approved, rejected, cash and repeated payment submissions with matching receipts and order history. |
| PERF-01 | Measure owner list reads and load times. | A repeatable dataset and device profile show read counts, bytes and latency at several order volumes. |
| APP-01 | Compare web and Android data contracts. | A field map covers identity, order status, payments and files. The owner records a decision on synchronization. |
| UX-01 | Review the bilingual mobile journey. | A checklist covers form labels, fees, document limits, loading, failed offers and tracking after refresh in both languages. |

When starting work, link the issue or PR, record the assignee and agree on the acceptance evidence. Close tasks against evidence from the reviewed revision.
