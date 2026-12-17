---
display_name: Concurrent interstate claim
description: The same person paid by two or more states for overlapping benefit weeks (rule FR-04).
synonyms: [interstate overlap, dual state claim, multi-state payment, ICON match, FR-04]
subdomain: detection
assets: [gold_interstate_pairs, gold_check_findings, gold_claims]
---
## Definition

Two paid claims for the same `applicant_key` in different states whose paid week ranges overlap: each claim's `first_week` is on or before the other's `last_paid_week`.

## Source

Rule **FR-04**, modeled on the Interstate Connection Network (ICON). Findings are in `gold_check_findings` with `rule_id = 'FR-04'`; `gold_interstate_pairs` aggregates claimants and dollars by state pair.

## Caveats

- Claims in two states that don't overlap in time are legitimate moves, not fraud.
- A multi-state claimant (`state_count > 1`) is not automatically a concurrent claimant.
