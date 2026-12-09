# Yotion — Launch Control

Baseline: 7 December 2026. Read alongside [Project Decision Register](PROJECT-DECISION-REGISTER.md).

While Yotion is pre-launch, approved implementation may be committed or merged directly to `main` (DEC-009). A preview deployment is optional.

All six gates must pass before launch. Implement only missing launch-critical functionality; manual editorial proofreading and photograph assignment are acceptable. Automated domain provisioning and connection are mandatory.

| ID | Gate | Status | Acceptance criteria |
| --- | --- | --- | --- |
| L-01 | Complete V3 customer website | Essential customer website accepted in administrator UAT | Review prepared content, accept appropriate changes, correct remaining example content, assign approved photographs and confirm public contact details. |
| L-02 | Subscription entitlements | Essential verified — Managed UAT outstanding | Verify Essential and Managed receive their agreed features, particularly AI assistant access. |
| L-03 | Automated subdomain provisioning | Passed — administrator UAT | Administrator selects and approves available subdomain; Yotion provisions correct routing, verifies HTTPS and correct public website; private previews remain private. |
| L-04 | Automated custom domain connection | Passed — administrator UAT | Customer owns the domain and invites Yotion to manage DNS. Yotion applies the DNS records, handles hosting configuration, verifies DNS and HTTPS for the main and www addresses, and checks redirects. Prove end-to-end before launch. |
| L-05 | Live enquiries and customer delivery | Passed — administrator UAT | Verify public website, real enquiry delivery to school, and customer access to delivered address. |
| L-06 | Final commercial journey | Direct Essential purchase passed — outreach-to-paid outstanding | Direct purchase and demo-to-paid conversion each result in a deliverable website. |

## Evidence and current constraints

- Workflow #491 passed for commit 571cf25 (instructor example correction): https://github.com/andyshackleton/yotion/actions/runs/47886913366
- Administrator confirmed the reconciliation preview contact form was restored; instructor example content was still present before the latest correction. Latest correction has not passed administrator UAT.
- Do not treat CI success as production acceptance. V3 reconciliation acceptance has not been confirmed.
- Park further editorial automation if manual correction is sufficient. No further broad reconciliation engineering unless it prevents delivery.
- Earlier recorded payment, demo request, editor and media UAT results are not a fresh production audit.
- L-03: reservation RPC and workspace approval committed in 4cb8662 and 4391caa; HTTPS verification RPC and routing probe committed in d633d31 and d9394cc. Both SQL changes applied successfully. Reserved hostname, nonexistent website/domain and anonymous execution rejection checks passed. CI #497 and regression #78 pending at inspection. Production HTTPS and public website identity not yet verified. Publication remains disabled pending subscription and final content review checks; do not bypass them.
- Next: focused administrator UAT of reservation and HTTPS after successful deployment; complete L-01/L-02 publication prerequisites before public routing acceptance. L-04 remains outstanding.
- Update this record with evidence and gate outcomes as work progresses. Do not mark a gate passed without verification.

- L-03 administrator UAT: yotion-som.yotion.co.uk approved and reported verified / Primary on 7 December 2026 after hostname regex correction 9c6ebca. DEC-013 permits test-order provisioning; public routing remains subject to live order and readiness safeguards. Final public website identity acceptance outstanding.

- L-04 evidence (8 December 2026): Green Lane Driving School website 5cab0804-4d72-4991-8962-8b4d6dfb6788 has verified Yotion subdomain and verified greenlanedriving.co.uk custom domain. Administrator confirmed GoDaddy delegated access and DNS changes. www.greenlanedriving.co.uk is pending in database; Vercel reports DNS configured without conflicts. Website is draft, linked to Essential Stripe test order; DEC-013 prevents public resolution. Public website acceptance requires live order and readiness checks. Implementation commits 0f71abf0, 70d56eb, 5018be9, 8c12f8d.

- 8 December: administrator visually accepted Publishing workspace revision 04c24ed. All three Green Lane domains verified; apex primary. Canonical routing implemented in dacfa67 and e2f8cbb using permanent HTTP 308 homepage redirects, preserving query parameters. Draft resolution remains null for all three addresses. Production redirect acceptance outstanding. Approved next: optional general website announcement and complete demonstration content through standard configuration.

- Green Lane draft populated through normal configuration on 8 December: announcement, fictional instructor, three illustrative lesson packages, six FAQs, approved shared hero and portrait, example coverage and hours, assistant enabled, enquiry destination hello@yotion.co.uk, footer and SEO. No fabricated testimonials; existing publication safeguards retained. Administrator content and publication UAT outstanding.

- Administrator UAT (8 December): configurable assistant display name accepted; greenlanedriving.co.uk serves the website and greenlanedriving.yotion.co.uk redirects successfully to the primary address. www redirect and live enquiry delivery remain to be confirmed. L-03 public routing accepted by administrator; L-04 apex accepted, www redirect acceptance outstanding.

- Administrator confirmed www.greenlanedriving.co.uk redirect works on 8 December 2026. L-03 and L-04 accepted end-to-end for Green Lane: verified primary website and both alternative redirects. Next gate: L-05 live enquiry delivery.

- L-05 administrator UAT: form returned success but email not received at hello@yotion.co.uk. Runtime log search returned no matching records. Provider acceptance message ID logging added in a85f2e4; accessible confirmation state added in b2dbe34. Resend delivery event and mailbox receipt remain unverified; no learner data persistence introduced.

- Administrator confirmed receipt of live Green Lane enquiry with all submitted fields. Branded HTML email and plain-text fallback implemented in 0fc2fe0; recipient and reply-to unchanged. Final presentation and reply-to acceptance outstanding.

- Administrator confirmed redesigned HTML enquiry email received with formatting applied. Email delivery and presentation accepted. Standard Reply action, reply button and revised website confirmation have not been explicitly accepted.

- Administrator confirmed revised submission confirmation works and standard Outlook Reply successfully reaches the learner on 8 December 2026. L-05 accepted. Dedicated mailto button was not separately tested; standard reply pathway accepted. Remaining gates L-01, L-02 and L-06.

- DEC-015: no automatic suspension for nonpayment. Manual Stripe monitoring, cancellation handling and administrator unpublish initially. See [Post-launch backlog](POST-LAUNCH-BACKLOG.md). General reviewed paid publication implemented in 6609da6 and 18f4f41. Database migration applied; test order, unknown website, stale configuration and anonymous execution rejected. Positive live paid publication and plan entitlement UAT outstanding. Green Lane remains unchanged. Administrator also accepted dedicated enquiry reply button.

- 9 December: Administrator completed the Essential direct purchase for Mersey Mile Driving and received the welcome email. Setup acceptance is still open. The subsequent fixes cover welcome email presentation, confirmation typography, save-and-continue, photograph permissions, media loading states, working hours onboarding, and clearer price and enquiry email validation. Resume the same order to finish setup and continue publication UAT.

- 9 December: Administrator accepted the Mersey Mile Essential journey after setup submission, draft review and publication. The public site loaded, a test enquiry was received, and the AI assistant was absent. Next acceptance run: North Loop Driving, Managed Presence, from outreach demo through paid setup, publication and assistant verification.

- 9 December: approved the paid-order domain handoff. Once published for review, the customer submits the purchased domain and DNS provider and marks the access invitation as sent. Publishing and the Orders queue track the handoff until the custom domain is verified. Administrator UAT is required for the new customer-to-admin handoff.

- 9 December: Administrator confirmed that **Connect both addresses** set up the main and www hostnames in one action for Mersey Mile Driving (0eaa13d). The customer-to-admin handoff reached Ready for Yotion. Both custom hostnames are pending verification, and Vercel detects no matching DNS records. The Yotion review address remains verified and primary. Mersey Mile custom-domain launch acceptance is pending DNS setup, HTTPS verification, primary address selection and both redirect checks.

- 9 December: Administrator reconfirmed Green Lane as the end-to-end DNS, HTTPS and redirect evidence for L-04. Mersey Mile provides acceptance for the paid-order handoff and the single action that connects both hostnames in hosting. Its extra DNS and redirect run is closed for launch acceptance. North Loop Driving is prepared as a private outreach demo for the Managed Presence conversion UAT (L-02 and L-06).
