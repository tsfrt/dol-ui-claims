---
display_name: Payments at risk
description: Benefit dollars paid on flagged claims; the integrity program's estimate of potential improper payments.
synonyms: [at risk, dollars at risk, improper payments, exposure, amount_at_risk]
subdomain: detection
assets: [mv_ui_claims_integrity, gold_check_findings]
---
## Definition

For each state claim, payments at risk is the larger of:

- the highest `amount_at_risk` any rule assigned to that claim, and
- the claim's full `total_paid`, when the claimant is flagged by the model or has a `FRAUD` or `INELIGIBLE` agent verdict.

Claim amounts are summed per claimant and across claimants.

## Calculation

Use the **Payments at risk** measure in `mv_ui_claims_integrity`. Summing `amount_at_risk` from the findings tables double counts claims with several findings and misses model-only cases.

## Caveats

- This is exposure, not a confirmed overpayment. Confirmed amounts come from analyst determinations.
- Rule EL-04 counts only weeks paid after exhaustion, not the whole claim.
