# Yotion — Project Decision Register

Baseline: 7 December 2026. Approved by the project owner in the launch-control conversation. Consult this record before implementation. Do not reopen approved decisions without a material reason; record subsequent approved amendments here.

| ID | Approved decision |
| --- | --- |
| DEC-001 | Yotion is a managed online presence service, not a self-service website builder. |
| DEC-002 | Customers purchase, own and renew their own domains. Yotion does not purchase domains on their behalf. |
| DEC-003 | Customers submit their purchased domain and DNS provider and invite hello@yotion.co.uk to manage DNS. Yotion changes the website DNS records using delegated access, configures hosting and verifies the connection. |
| DEC-004 | Automate customer subdomain approval and provisioning through Yotion before launch. |
| DEC-005 | Automated hosting connection and verification must be proven before launch. Publication to the Yotion review address and launch on the customer-owned domain are separate milestones. |
| DEC-006 | Essential Presence costs £199/year. |
| DEC-007 | Managed Presence costs £39.99/month. |
| DEC-008 | Neither subscription has a setup fee. |
| DEC-009 | Pre-launch implementation may be committed directly to main. |
| DEC-010 | Prioritise launch blockers; park nonessential engineering. |
| DEC-011 | Implement and validate approved work directly; request administrator UAT when needed, not repeated implementation approval. |
| DEC-012 | Do not reopen previously approved decisions without a material reason. |
| DEC-013 | Administrators may reserve and verify Yotion subdomains for linked Stripe test orders; public customer hostname resolution requires a live paid order and existing publication safeguards. |
| DEC-014 | Approved internal launch acceptance exception: Green Lane website 5cab0804-4d72-4991-8962-8b4d6dfb6788 may receive Managed entitlements and public publication after readiness checks without live Stripe payment. Preserve actual payment history; no general test-order publication exception. |
| DEC-015 | Prioritise service continuity. Failed renewal payments must not automatically suspend websites or subscribed tools. Flag accounts for suspension review; suspension requires explicit administrator approval, allowing customer-specific time to resolve payment. Intentional cancellation ends service at the paid period expiry. Automated arrears management and suspension-review workflow are not launch blockers; manual administration is acceptable initially. |

| DEC-016 | Prospect Finder redesign: maintain a persistent business repository independently of outreach, populated through manual and agentic discovery and enrichment. Search the repository rather than requiring live internet research for daily outreach. Retain businesses without email addresses; maintain source evidence, identity resolution and cross-channel contact history. |
| DEC-017 | Daily outreach recommendations should support configurable volume and geographic distribution, exclude prior invitations and objections, and require channel-specific eligibility. Invite must reuse the existing outreach workflow and automate routine demonstration preparation. Administrator approves delivery. |
| DEC-018 | Postal outreach is a first-class channel. Approved workflow: Invite → Review postcard → Approve & post. Generate personalised artwork, a non-enumerable short demonstration URL and matching print-quality QR code; validate destination, artwork, appropriate business correspondence address, eligibility, duplicate prevention and cost before dispatch. Stannp is the preferred candidate subject to free-plan API, actual pricing and test-artwork validation; no live spend authorised by this decision. Preserve existing email outreach. |

| DEC-019 | Prospects is a standalone administration section with direct access to business workspaces and research. Prioritise a locally installed Chrome extension for administrator-led discovery over unattended geographic discovery; use authenticated Yotion ingestion, permitted source data and the existing business repository. Retain AI enrichment and separate Outreach delivery. |

See [Launch Control](LAUNCH-CONTROL.md) for launch gates. This initial register is not an exhaustive reconstruction of historical decisions; preserve existing approved requirements and extend the register as they are verified.
