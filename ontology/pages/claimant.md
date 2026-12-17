---
display_name: Claimant
description: A person who filed for unemployment insurance in any state, resolved across states on SSN hash.
synonyms: [applicant, claimant key, applicant_key, beneficiary]
subdomain: claims
assets: [gold_applicant_profile, gold_claims]
---
## Definition

A claimant is one person, not one claim. The same person can hold claims in several states; `applicant_key` joins them using a SHA-256 hash of the full SSN.

## Use

- Count claimants with the **Claimants** measure in `mv_ui_claims_integrity`, or `COUNT(DISTINCT applicant_key)`.
- `gold_applicant_profile` has one row per claimant with lifetime claims, weeks and dollars paid across states.
- `gold_claims` has one row per state claim.

## Caveats

- Full SSNs never leave the pipeline. Join on `ssn_hash`; show at most `ssn_last4`.
- Names, dates of birth and SSN digits are masked for callers without PII clearance.
