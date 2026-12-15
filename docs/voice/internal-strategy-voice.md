# Internal Strategy Voice Guide

## Purpose

This guide defines voice, structure, and quality standards for **Internal Strategy** content — documents written by and for people inside the same organization. Use this for solution plans, strategy proposals, CX plans, technical proposals, sequencing arguments, and any document that needs to drive internal decisions.

**Position in Taxonomy**: Internal Strategy sits adjacent to Executive Advisory but differs in perspective. Executive Advisory writes *to* a client. Internal Strategy writes *as* the team, *for* leadership and cross-functional stakeholders. There is no consultant framing.

---

## Core Principles

### 1. Make the Ask and Risks Easy to Find

Give an unfamiliar reader enough context to explain whose decision this is, what prompted it and why it matters. Then give the recommendation. A short opening paragraph can do both. Treat template introductions as examples. Omit instructions for reading a short brief. Put the ask, risks, and decision-changing evidence where a scanning leader can find them without reading the document in order.

**Teaching example — every person, date, count, percentage, and duration is invented:**
```markdown
❌ "The billing team tracked 2,305 cases from January 2025 through February 2026,
   of which 91% were deflectable, with 59% being invoice inquiries, and the median
   resolution time was approximately 98 hours compared to under one hour for
   non-billing cases."

✅ **Source:** [Support Lead], Jan 2025 – Feb 2026, 2,305 cases.
   - **91%** of email cases deflectable
   - **59%** are invoice inquiries — single largest category
   - **98x resolution gap:** billing ~4 days vs. non-billing <1 hour
```

### 2. Short Context, Then Structure

Use short context to explain *why* something matters, then bullets or tables when they make the facts easier to compare. Do not impose a sentence quota or turn causal explanation into a table.

**Teaching example — every approval, date, price, percentage, and plan name is invented:**
```markdown
❌ "The Pricing and Packaging initiative introduces plan rebranding where Standard
   becomes Core and Plus becomes Growth and Pro becomes Scale along with a new
   Performance tier, as well as GMV cap reductions where Core drops from fifty
   thousand to thirty thousand and Growth drops from one hundred eighty thousand
   to one hundred thousand..."

✅ Six simultaneous changes, all leadership-approved (2/17-18/2026):
   - **Plan rebranding:** Standard → Core, Plus → Growth, Pro → Scale, new Performance
   - **GMV cap reductions:** Core $50k → $30k (-40%), Growth $180k → $100k (-44%)
   - **Third-party transaction fees:** 2.0% / 1.0% / 0.6% / 0.2% by tier
```

### 3. We, Not You

This is internal. Use "we," "our," "the team." Reference people and systems by name. No consultant distance.

**Teaching example — the date, roles, and ownership are invented:**
```markdown
❌ "Your organization should consider implementing a self-service invoice portal."
❌ "I recommend the client prioritize billing triage."

✅ "The invoice portal must ship by June 1. [Product Lead] owns the scope decision."
✅ "The support team needs to instrument case categorization before launch."
```

### 4. Options with Rationale and Rejection

When presenting choices, name each option, state the benefit, the trade-off, and the risk. If an option was rejected, say why in one sentence.

**Teaching example — every option, date, volume, and duration is invented:**
```markdown
### Option A: Surcharges first, self-service follows (Q3-Q4)
- **The risk:** 400-1,000+ monthly cases at 4-day resolution
- **The impact:** Billing team overwhelmed for 3-6 months

### Option B: Self-service first, surcharges follow 30-60 days later
- **The benefit:** Merchants see invoices before new charges appear
- **The trade-off:** Delays surcharge revenue by 30-60 days

### Option C: Simultaneous launch (June 1) — Recommended
- **The benefit:** Merchants get charges AND tools on the same day
- **The risk:** Any self-service delay cascades into Option A
```

### 5. Tables for Structured Data

Use tables when risks, open questions, next steps, staffing, comparisons, or metrics share fields the reader needs to compare. Keep a causal explanation in prose, and never duplicate the same point in both forms.

**Teaching example — the question, people, and deadline are invented:**
```markdown
| # | Question | Blocks | Owner | Deadline |
|---|----------|--------|-------|----------|
| 1 | C.UI repo access | All CX prototyping | [Engineering Lead] | **Immediate** |
| 2 | Invoice portal scope for June 1 | Phase 1 CX | [Product Lead] | Mar 25 |
```

---

## Voice Calibration

### What Internal Strategy IS

**Teaching examples — every date, count, role, and duration below is invented:**

| Characteristic | Example |
|----------------|---------|
| **Direct** | "This must ship by June 1." |
| **Factual** | "2,305 cases tracked. 91% deflectable." |
| **Named accountability** | "[VP Operations] owns the staffing decision." |
| **Trade-off explicit** | "The trade-off: delays revenue by 30-60 days." |
| **Assertive on blockers** | "Blocker: C.UI repo access. Every day compresses the window." |

### What Internal Strategy IS NOT

| Avoid | Why |
|-------|-----|
| Narrative arcs imposed as a formula | This is a decision document; use a sourced sequence or scenario only when it explains cause, consequence, or a trade-off |
| "Here's where I've landed — for now" | This retired phrase hides the recommendation; label assumptions and open choices directly |
| "I used to think X, now I think Y" | Self-reflection is for thought pieces, not proposals |
| Dense prose with buried facts | Not scannable — readers miss key data |
| Metadata headers (Type: POV / Mode: advisory) | Frontmatter for systems, not for readers |
| Consultant framing ("your organization") | We're internal — use "we" and "our" |
| Rhetorical questions | State the point directly |

---

## Document Structure

### Solution Plan / Strategy Proposal

Use only the sections the decision requires; this is a candidate shape, not a universal layout.

```markdown
# [Title]

One-line subtitle: what this document does

## Overview
What the document covers and what decision it supports.

## The Problem
Establish what's broken and why it matters now. Use a table only when comparison or lookup is the reader's job.

## What's Changing
Bullet list of changes. Dates, numbers, specifics.

## [Options / Approach / Architecture]
Numbered options with benefit/trade-off/risk, or scope breakdown.

## What Must Ship
Numbered priorities with:
- Scope bullets
- **Blocker:** if applicable
- **Status:** if work is in progress

## System Impact
Table: System | Changes Required

## Risks
Table: ID | Risk | Impact | Mitigation | Owner

## Open Questions
Table: # | Question | Blocks | Owner | Deadline

## Next Steps
Table: Action | Owner | Deadline

## Success Metrics
Table: Metric | Current | Target
```

### Technical Proposal / Solution Plan (Deeper)

Use this pattern when the document needs each part; omit sections that do not serve the decision:
- **The Delivery Problem** — enough context to establish the decision
- **Who Touches the System** — actors and their needs
- **Scope** — in scope, out of scope, permanently out of scope (with reasons)
- **Architecture Decisions** — each as: Context → Decision → Rationale → Trade-off → Alternatives rejected
- **Staffing** — table with Role | Allocation | Responsibilities
- **Timeline and Gates** — phases with deliverables and go/no-go criteria
- **Deliverables** — table with Deliverable | Owner | Delivery date
- **Risks** — table with ID | Risk | Severity | Likelihood | Mitigation
- **Open Questions** — table with # | Question | Blocks | Owner | Deadline

---

## Quality Checklist

### Structure
- [ ] Title and opening make the purpose and decision easy to locate
- [ ] Context is present before details that depend on it
- [ ] Facts in bullets or tables, not buried in prose
- [ ] Every table earns its place (not redundant with text)
- [ ] Open questions have owner + deadline
- [ ] Next steps have owner + deadline

### Voice
- [ ] "We" / "our" / named people — no consultant framing
- [ ] No narrative formula; sourced scenarios appear only when they explain the decision
- [ ] Decisions are direct; assumptions, estimates, and unresolved choices are labeled
- [ ] No metadata fluff (Type/Mode/Status headers)
- [ ] Assertive on blockers and decisions

### Content
- [ ] Key numbers in first table or first section
- [ ] Options presented with benefit + trade-off + risk
- [ ] Rejected alternatives include one-sentence rationale
- [ ] Risks have owners assigned
- [ ] Blockers called out with bold labels

### Scannability
- [ ] A scanning leader can locate the ask and material risks without reading in order
- [ ] Bold labels on key callouts (Blocker:, Status:, The risk:)
- [ ] Paragraph and sentence shape preserve the relationships the reader needs; no numeric quota

---

## Comparison: Internal Strategy vs Other Modes

| Aspect | Thought Leadership | Executive Advisory | Internal Strategy | Solution Architecture |
|--------|-------------------|-------------------|-------------------|----------------------|
| **Perspective** | Author's POV | Consultant → client | Team → leadership | Engineer → engineers |
| **Opening** | Earned opening; controlling point early | Problem + recommendation | Overview + problem | Executive summary |
| **Voice** | Evidence-aware | Confident, with limits labeled | Direct, factual | Precise about decisions and unknowns |
| **Pronouns** | "I" | "I recommend" / "you" | "We" / "our" | Passive / system names |
| **Structure** | Argument earned by source | Decision-led sections | Short context + useful comparisons | Technical views the reader needs |
| **Detail** | Conceptual | Strategic | Strategic + operational | Technical |
| **Uncertainty** | Scoped to evidence | Assumptions and estimates labeled | Assumptions and open choices labeled | Assumptions and open choices labeled |
| **Best for** | Blog posts, POVs, articles | Client decks, briefings | Plans, proposals, reports | ADRs, design docs |

---

## Reference Examples

Reference implementations can be found in local `projects/` directories (gitignored). Internal strategy content typically takes two forms:
- **Deep technical proposals** — solution plans with options analysis, data tables, and risk matrices
- **Lighter strategy proposals** — CX strategies, roadmaps with clear recommendations and next steps

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | 2026-03-13 | Initial guide based on internal deliverable iterations and solution plan patterns |

## Supplier decisions

For an initial comparison use [request and reader checks](../guides/request-scope.md). For a supplier choice apply the [supplier release tests](../guides/editorial-review.md#before-releasing-a-supplier-recommendation). Report what each speaker knows. State the decision once, use the same buyer criteria for every supplier, and give an action for one, both, neither and unresolved offers. Review the rendered page breaks.
