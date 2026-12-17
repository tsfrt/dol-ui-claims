---
display_name: Canonical claim status
description: The common claim status vocabulary every state's own codes are mapped to.
synonyms: [claim status, status, current_status, canonical status]
subdomain: claims
assets: [silver_claim_events, silver_claim_history, gold_claims, gold_state_summary]
---
## Values

`filed`, `pending`, `paid`, `denied`, `appealed`, `exhausted`.

## Definition

Each of the 14 states sends its own status codes and field names. The pipeline maps them to these six values in `silver_claim_events.status`; `gold_claims.current_status` is the latest canonical status and `current_raw_status` keeps the state's original code.

## Use

- Filter and group on `current_status`, never the raw code.
- `gold_state_summary` shows each state's raw vocabulary and how it maps.
- `silver_claim_history` keeps every status interval (SCD Type 2).
