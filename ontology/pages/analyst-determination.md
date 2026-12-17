---
display_name: Analyst determination
description: The decision an integrity analyst records on a flagged claimant; the only confirmation of fraud or ineligibility.
synonyms: [disposition, decision, determination, case outcome]
subdomain: detection
assets: [lakebase:analyst_dispositions]
---
## Values

`confirmed_fraud`, `ineligible` (overpayment), `refer_oig` (referred to the DOL Office of Inspector General), `cleared`.

## Definition

Analysts record determinations in the Claims Integrity app. They are stored in the Lakebase table `analyst_dispositions` with the rationale and author, and the latest one is the case outcome.

## Use

Determinations are the labels for retraining the behavioral model and the ground truth for backtesting new analyst rules. Flags, scores and agent verdicts are evidence; determinations are outcomes.
