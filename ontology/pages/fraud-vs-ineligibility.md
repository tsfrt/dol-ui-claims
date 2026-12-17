---
display_name: Fraud versus ineligibility
description: Fraud is deliberate misrepresentation; ineligibility is a payment the law did not allow. They have different remedies.
synonyms: [fraud, ineligible, eligibility finding, overpayment type]
subdomain: detection
assets: [gold_check_findings, gold_rule_catalog]
---
## Definition

- **Fraud** (`category = 'fraud'`, rules FR-01 to FR-06 and ML-01): identity theft, deceased or incarcerated claimants, concealed earnings, concurrent interstate claims, Do Not Pay matches, organized rings.
- **Ineligibility** (`category = 'eligibility'`, rules EL-01 to EL-04): monetary ineligibility, disqualifying separation, work search noncompliance, payment beyond entitlement.

## Use

Report the two separately. Fraud cases can go to the DOL Office of Inspector General; ineligibility leads to an overpayment determination and recovery.

## Caveats

A claimant can have both kinds of finding. Count them in each category, not once overall.
