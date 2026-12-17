---
display_name: State data entitlement
description: Which states' claims and which PII a user or agent may see, enforced by Unity Catalog ABAC policies.
synonyms: [entitlement, state scope, PII clearance, data access, row filter]
subdomain: governance
assets: [ref_data_entitlements]
---
## Definition

`ref_data_entitlements` lists each principal's `state_scope` (states it may see, `*` for all) and `pii_cleared`. Schema-level ABAC policies read it:

- Row filters on columns tagged `state` or `geo_region_filter` return only in-scope states.
- Column masks on governed PII tags (`class.name`, `class.us_ssn`, `class.date_of_birth`, `pii_class`, `pii_field`) mask values unless `pii_cleared` is true.

## Use

Agents query as the calling user or service principal, so answers are already scoped. A state analyst asking about national totals gets their state's totals, which is correct.

## Caveats

Never infer masked values or work around a filter; say the data is outside the caller's entitlement.
