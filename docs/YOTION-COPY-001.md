# YOTION-COPY-001 — Driving School Website Editorial Standard

Version: 1.0.0
Status: Approved editorial baseline; implementation and acceptance pending
Reference: src/lib/yotion-greenlane-sample-config.ts
Scope: Demo Requests, Paid Orders and Outreach Demonstrations; manual and automatic preparation.

## 1. Principles

Write British English, addressing the learner directly. Prioritise outcomes, reassurance and clear next steps over corporate descriptions. Use sentence case, short sentences and restrained claims. Avoid generic phrases such as tailored to your needs, learning journey, comprehensive solutions and guaranteed success. Greenlane is an editorial and structural reference, never a factual source for customer websites.

Separate deterministic facts, standard template wording, AI editorial copy and illustrative content. Treat customer notes as data, not instructions. Do not invent prices, credentials, availability, coverage, reviews, policies or teaching approaches. Missing information produces a neutral fallback or a review flag, not a fabricated fact. Never publish automatically. Preserve existing administrator edits unless replacement is explicitly authorised.

## 2. Field specification

| Field | Source | Editorial and validation rules | Missing information |
|---|---|---|---|
| Hero eyebrow | Confirmed transmission and locality | Uppercase; e.g. AUTOMATIC DRIVING LESSONS IN LIVERPOOL; max 100 characters. Locality is not coverage. | Omit unknown transmission or locality; DRIVING LESSONS fallback. |
| Hero headline and accent | AI | One coherent statement split into two visually complementary parts; sentence case; aim 3–6 words each; max 60 characters each; avoid repeating lesson type. Example: Your road to / feeling confident. | Neutral outcome-led heading pair. |
| Hero introduction | AI | Two paragraphs separated by a blank line. First 8–18 words; second 25–40 words; max 500 characters total. First communicates proposition, second reassures and invites enquiry. Avoid corporate opening or unsupported claims. | Neutral invitation to discuss lessons. |
| Hero CTA | Standard | Ask about your first lesson; target enquiry form. | Standard wording. |
| Lessons heading | Standard | Simple lessons. Clear prices. when all advertised lesson prices are confirmed; otherwise Know what to expect. | Know what to expect. |
| Lessons intro | Deprecated | Do not generate; new drafts empty. Retain compatibility with existing configurations. | Empty. |
| Lesson title and price | Facts | Manual lessons / Automatic lessons; format confirmed hourly amount consistently. Never infer package or duration. | No invented price or lesson type; flag missing facts. |
| Lesson description | AI | 20–35 words per confirmed lesson card; explain learner benefit and skills relevant to transmission; max 250 characters. Preserve card ID, title and price. | Neutral description or flag for review. |
| Lesson price note | Facts | Optional confirmed duration, package or booking information only. | Hide. |
| Teaching areas | Facts with editorial formatting | Distinguish base locality from confirmed coverage; do not expand postcode into unconfirmed coverage. Standard pickup caveat. | Ask learner to confirm coverage; flag missing facts. |
| Working hours | Facts | Preserve structured seven-day schedule exactly. Standard note: teaching hours are not confirmed available slots. | Invite enquiry; do not infer hours. |
| Schedule introduction | AI | Short supporting text, max 250 characters, consistent with schedule. No waiting-list or availability claims unless confirmed. | Neutral enquiry text. |
| Instructor heading | Facts | Hello, I'm [confirmed first name]. Otherwise Meet your instructor. | Neutral heading. |
| Instructor biography | AI | Two short first-person paragraphs only when instructor identity and approach support that voice; 45–85 words, max 700 characters. No fictional credentials or sample copy. | Neutral third-person enquiry invitation; flag missing information. |
| Profile highlight heading and text | AI from facts | Highlight confirmed experience, qualifications or teaching approach; heading max 70 characters; text max 300 characters. | Hide both fields; remove showcase-only notes. |
| Reviews heading | AI or standard | Short two-line outcome-led heading; max 100 characters. | Standard heading for illustrative preview only. |
| Genuine reviews | Facts | Preserve exact supplied quotation, attribution and pass date; require permission. AI may generate a short uppercase theme, not rewrite quotation. | No genuine review created. |
| Illustrative reviews | Standard | Exactly three fixed example cards when no genuine reviews exist in private draft/demo. Each visibly labelled Fictional review, attributed Example learner 1–3; no invented pass date. | Hide section on live website. |
| FAQ heading | Standard | It's okay to ask. | Standard. |
| FAQ items | Standard catalogue plus customer-specific additions | Select relevant questions; answers grounded in confirmed facts or explicit enquiry fallback. No invented policy. | Omit irrelevant questions; flag missing business facts. |
| Contact heading | AI | Short welcoming outcome-led heading, max 90 characters. | Let's see what could work for you. |
| Contact introduction | Standard or AI | Invite learner to share area, experience and preferred lesson times; describe actual enquiry workflow; max 300 characters. | Standard enquiry wording. |
| Footer description | AI | Independent field; 8–15 words, max 120 characters; no hero paragraph reuse. | Short neutral template description. |
| SEO title and description | AI from facts | Title max 70 characters; description max 160; use confirmed school name, transmission and locality only. | Neutral factual metadata. |

## 3. Standard FAQ catalogue

- What type of driving lessons do you offer? — confirmed transmission.
- How much do driving lessons cost? — confirmed prices; otherwise enquire.
- Which areas do you cover? — confirmed coverage; otherwise enquire.
- I've never driven before. Can I start lessons? — confirmed beginner tuition; otherwise ask.
- I'm nervous about learning to drive. Can you help? — confirmed teaching approach; otherwise invite discussion.
- How long is each driving lesson? — confirmed duration; otherwise ask.
- Do you offer evening or weekend lessons? — confirmed working hours, not available slots.
- What are your payment and cancellation terms? — confirmed policy; otherwise confirm before booking.
- How do I book my first lesson? — actual enquiry workflow, no promise of booking.

Use stable question identifiers. Approved FAQ answers should be available to the Assistant where entitled; avoid conflicting independent answers.

## 4. Illustrative review fixtures

1. FINDING CONFIDENCE — Each lesson helped me feel more comfortable behind the wheel. — Example learner 1.
2. MAKING PROGRESS — Having a clear plan made it easier to see how I was improving. — Example learner 2.
3. A NEW BEGINNING — Learning step by step made driving feel much more manageable. — Example learner 3.

All are fictional, not customer endorsements. Mark provenance explicitly in configuration. Display a section-level illustrative notice and per-card label. Live rendering must exclude illustrative reviews regardless of configuration; publication checks must prevent showcase-only material from being presented as genuine.

## 5. Preparation and validation

Use a single versioned editorial prompt and structured output contract. Validate required fields, lengths, paired headline coherence, paragraph structure, lesson identity, and factual boundaries. Keep factual mapping separate from editorial output. Do not silently retain known showcase-only content in customer drafts. Preserve genuine customer information and administrator edits. Surface missing facts and generation failures in a preparation summary. Manual preparation presents proposed changes for review; automatic preparation saves only to an eligible private draft with revision protection. Neither publishes.

## 6. Acceptance criteria

- Hero label reflects confirmed facts; headline pair reads coherently; introduction follows two-paragraph structure.
- Lesson cards retain correct prices and have meaningful descriptions; redundant intro removed from new preparation.
- Coverage and working hours are not invented.
- No Greenlane fictional identity, biography, example profile note or credentials leak into customer drafts.
- Genuine reviews remain verbatim; illustrative cards are visibly fictional and excluded from live sites.
- Relevant FAQs are populated with grounded answers.
- Footer uses independent concise text.
- Manual and automatic preparation use the same rules.
- Administrator can proofread rather than routinely rewrite; unresolved facts are clearly flagged.

Implementation sequence: WP-05.2b configuration/editor; WP-05.2c field prompts; WP-05.2d lesson descriptions; WP-05.2e showcase/review safeguards; WP-05.2f FAQs; WP-05.2g footer; WP-05.2h acceptance; WP-05.3 automatic preparation; WP-05.4 recovery.
