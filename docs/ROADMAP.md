# Proposed roadmap

[Project guide](MASTER_PROJECT.md) · [Actionable backlog](PENDING_TASKS.md)

The current scope is Phase 1 documentation. Later stages are proposals for the project owner to prioritize. They do not authorize production work.

| Stage | Decision or work | Evidence for moving forward |
|---|---|---|
| 1. Shared baseline | Reconcile the brief, map the current system and record the account handoff. | Each requested document maps to a reviewed file. The PR changes documentation only. |
| 2. Data protection and recovery | Agree on roles, consent, retention and recovery objectives. Establish an isolated test environment. | Role and lifecycle tests run on synthetic data. A recovery exercise records elapsed time and reconciled records. |
| 3. Reliability and cost | Measure owner list reads, attachment sizes and checkout latency. Compare pagination and private file storage options. | Reproducible before and after measurements, a cost estimate and a rollback plan support a decision. |
| 4. Customer experience | Review Hindi and English copy, keyboard access, small screens, low bandwidth and error recovery. | A user can locate a service, submit once, confirm the fee, answer a request and retrieve the result on mobile. |
| 5. Operational readiness | Reconcile online and counter payments, define dispute handling and decide how web and Android identities should relate. | Approved data contract and reconciliation examples cover retries, refunds and support ownership. |
| 6. Regional expansion | Pilot one additional service area with verified eligibility, language, fees, capacity and escalation routes. | The owner reviews completion times, failed applications, complaints, cost per order and support load before widening coverage. |

## Decisions that affect more than one stage

- **Web and Android** — compare identity, order IDs, payment states and consent records before deciding whether to share a backend or synchronize selected data.
- **Customer files** — settle retention policy before designing migration or restore behavior.
- **National coverage** — publish only services that the centre can deliver in each region. Distinguish centre assistance charges from government fees.
