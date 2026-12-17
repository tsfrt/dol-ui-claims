---
display_name: Working while claiming
description: Wages reported by a different employer during weeks the claimant certified as unemployed (rule FR-03).
synonyms: [concealed earnings, NDNH hit, new hire match, FR-03]
subdomain: detection
assets: [intel_ndnh_quarterly_wages, gold_check_findings]
---
## Definition

The National Directory of New Hires (`intel_ndnh_quarterly_wages`) reports wages for the claimant's SSN hash in a quarter that overlaps their paid weeks, from an employer other than the one they separated from.

## Source

Rule **FR-03**; findings in `gold_check_findings` with `rule_id = 'FR-03'`. The evidence column names the employer, wages and quarters.

## Caveats

- NDNH is quarterly, so a hit means the quarter overlaps paid weeks, not that every paid week had earnings.
- Wages from the separating employer are expected (final pay) and excluded.
