---
display_name: Flagged claimant
description: A claimant with at least one rule finding, a behavioral model flag, or a fraud or ineligible Genie agent verdict.
synonyms: [flagged, case, suspicious claimant, hit]
subdomain: detection
assets: [mv_ui_claims_integrity, gold_check_findings, gold_custom_rule_findings, gold_ml_findings, gold_agent_findings]
---
## Definition

A claimant is flagged when any of these is true:

1. A Python rule (`gold_check_findings`) or a promoted analyst rule (`gold_custom_rule_findings`) fired on one of their claims.
2. The behavioral model scored them at or above its evaluated threshold (`gold_ml_findings`).
3. A completed Genie agent review returned `FRAUD` or `INELIGIBLE` (`gold_agent_findings`).

## Calculation

Use the **Flagged claimants** measure in `mv_ui_claims_integrity`. Do not count rows in findings tables: one claimant can have many findings.

## Caveats

- Flagged is not a determination. Only an analyst determination confirms fraud or ineligibility.
- An `ELIGIBLE` or `NEEDS_REVIEW` agent verdict does not flag a claimant on its own.
