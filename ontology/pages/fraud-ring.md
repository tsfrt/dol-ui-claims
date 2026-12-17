---
display_name: Behavioral fraud ring
description: A group of claimants linked by shared bank accounts, devices or IP subnets, found by the behavioral model rather than a rule.
synonyms: [fraud ring, organized fraud, synthetic identity ring, ML-01, ring]
subdomain: detection
assets: [gold_identity_links, gold_ml_scores, gold_ml_findings]
---
## Definition

Claimants who look clean claim by claim but share infrastructure: the same payment account, filing device or IP subnet, often citing the same employer with thin wage histories.

## Source

- `gold_identity_links` lists each bank token, device and subnet used by more than one claimant.
- The behavioral model (`gold_ml_scores.ml_score`) uses those signals; `gold_ml_findings` holds claimants at or above the evaluated threshold (rule id **ML-01**).
- `drivers` explains which features raised each score.

## Caveats

- The model never sees intel matches or rule results, which is why it finds cases no rule catches.
- Shared addresses or devices can be legitimate (households, libraries); a ring needs several signals.
