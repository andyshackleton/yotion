# Yotion — Launch Control

Baseline: 7 December 2026. Read alongside [Project Decision Register](PROJECT-DECISION-REGISTER.md).

All six gates must pass before launch. Implement only missing launch-critical functionality; manual editorial proofreading and photograph assignment are acceptable. Automated domain provisioning and connection are mandatory.

| ID | Gate | Status | Acceptance criteria |
| --- | --- | --- | --- |
| L-01 | Complete V3 customer website | In progress | Review prepared content, accept appropriate changes, correct remaining example content, assign approved photographs and confirm public contact details. |
| L-02 | Subscription entitlements | Outstanding | Verify Essential and Managed receive their agreed features, particularly AI assistant access. |
| L-03 | Automated subdomain provisioning | Requires inspection and UAT | Administrator selects and approves available subdomain; Yotion provisions correct routing, verifies HTTPS and correct public website; private previews remain private. |
| L-04 | Automated custom domain connection | Requires inspection and UAT | Customer owns domain; Yotion provides exact DNS instructions, handles necessary hosting configuration, verifies connection and HTTPS, and serves correct website. Prove end-to-end before launch. |
| L-05 | Live enquiries and customer delivery | Outstanding | Verify public website, real enquiry delivery to school, and customer access to delivered address. |
| L-06 | Final commercial journey | Outstanding | Direct purchase and demo-to-paid conversion each result in a deliverable website. |

## Evidence and current constraints

- Workflow #491 passed for commit 571cf25 (instructor example correction): https://github.com/andyshackleton/yotion/actions/runs/47886913366
- Administrator confirmed the reconciliation preview contact form was restored; instructor example content was still present before the latest correction. Latest correction has not passed administrator UAT.
- Do not treat CI success as production acceptance. V3 reconciliation acceptance has not been confirmed.
- Park further editorial automation if manual correction is sufficient. No further broad reconciliation engineering unless it prevents delivery.
- Earlier recorded payment, demo request, editor and media UAT results are not a fresh production audit.
- Next: inspect publishing workspace, hostname routing, domain mappings and Vercel integration; implement only missing L-03/L-04 capabilities and request focused UAT.
- Update this record with evidence and gate outcomes as work progresses. Do not mark a gate passed without verification.
