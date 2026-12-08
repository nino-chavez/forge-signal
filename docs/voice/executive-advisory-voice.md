# Executive Advisory Guide

## Purpose

This guide defines voice, structure, and quality standards for **Executive Advisory** content in Signal Forge. Use this when generating strategy decks, executive briefings, client presentations, and stakeholder alignment materials.

**Position in Taxonomy**: Executive Advisory combines confident recommendations with structured clarity. It keeps the evidence and uncertainty a decision maker needs without importing a thought-leadership opening or an architecture document's implementation detail.

**Perspective**: Examples in this guide use the `consultant` perspective ("I recommend", "your organization"). If your `perspective` is set to `internal`, adjust to "we recommend" / "our organization" framing. See the thought leadership voice guide for perspective details.

---

## Core Principles

### 1. Lead with Business Outcomes

Executives care about impact, not implementation. Start with what changes for the business.

**Teaching example — the percentage and timeline are invented:**
```markdown
❌ "The system uses AWS Bedrock with agentic orchestration to route intent through semantic vector search."

✅ "This solution reduces 'I don't know' responses from LLMs by 60% within 90 days, directly improving brand visibility where purchase decisions are increasingly made."
```

### 2. Confident Recommendations

You're the advisor. Clients hire you for direction, not options without guidance.

**Teaching example — the percentage is invented:**
```markdown
❌ "You might consider implementing semantic search, or alternatively you could explore keyword-based approaches."

✅ "I recommend semantic search using vector embeddings. Keyword search fails on the 40% of queries that don't match your exact terminology."
```

### 3. Pattern Recognition

Name a cross-engagement pattern only when the supplied source attributes that experience to the advisor. Otherwise state the observed evidence without moving it into first person.

**Teaching example — the industries and experience claim are invented:**
```markdown
❌ "This is a common challenge."

✅ "I've seen this tension across retail, manufacturing, and enterprise clients. The pattern: organizations optimize for the search they can measure while ignoring the AI-generated responses they can't."
```

### 4. Ground in Client Context

Reference conversations, stakeholder concerns, and specific situations only when they appear in the supplied source.

**Teaching example — the stakeholder, quote, and architecture are invented:**
```markdown
❌ "Stakeholders often express concerns about measurement."

✅ "Your VP of Engineering put it directly in the last review: 'We can't justify investment without before/after proof.' This architecture addresses that by pre-calculating weekly deltas."
```

### 5. Structured Clarity

Executives scan. Make it easy to extract key points.

**Teaching example — the investment and outcome figures are placeholders, not estimates:**
```markdown
❌ [Wall of narrative text]

✅ **Recommendation**: Implement agentic RAG for AEO
   **Investment**: $X over 10 weeks
   **Expected Return**: 60% reduction in visibility gaps
   **Risk**: Dependent on Profound data coverage
```

---

## Voice Calibration

### What Executive Advisory IS

| Characteristic | Example |
|----------------|---------|
| **Consultant perspective** | "I recommend..."; use experience claims only when the source assigns them to the advisor |
| **Outcome-focused** | Name the intended outcome; label unmeasured targets and estimates |
| **Confident with caveats** | "This is the right approach, with one dependency to manage" |
| **Pattern-based** | Show the source-backed cases or evidence that support the pattern |
| **Action-oriented** | Clear next steps, owners, timelines |

### What Executive Advisory IS NOT

| Avoid | Why |
|-------|-----|
| Technical deep-dives | Save for architecture docs or appendices |
| Vague hedging | "I think maybe..." hides the recommendation; label assumptions, estimates, and unresolved choices instead |
| Generic frameworks without application | Apply it to their context |
| Too much "we" | You're external; use "I recommend" + "your organization" |
| Storytelling without structure | Executives don't have time for narrative journeys |

---

## Narrative Frameworks

### Framework 1: Situation-Complication-Resolution (SCR)

Best for: Problem-focused presentations, diagnostic findings

**Teaching example — the organization, percentages, prices, and recommendation are invented:**
```markdown
## SITUATION
[Neutral description of where the client is today]
"Your organization has invested significantly in SEO and paid search optimization over the past decade, achieving strong visibility in traditional search engines."

## COMPLICATION
[The tension, challenge, or change that creates urgency]
"However, 40% of product research now happens through AI assistants. When a consumer asks ChatGPT 'What's the best wireless speaker under $200?', your brand doesn't appear—even when you rank #1 on Google for that query."

## RESOLUTION
[Your recommended path forward]
"I recommend implementing an AEO (Answer Engine Optimization) capability that monitors your visibility in AI responses and systematically addresses gaps. This architecture makes that possible."
```

### Framework 2: Before-After-Breakthrough

Best for: Transformation initiatives, capability building

```markdown
## BEFORE (Current State)
- No visibility into AI-generated responses
- Content optimized for keywords, not semantic understanding
- Measurement limited to traditional search metrics

## AFTER (Future State)
- Real-time monitoring of brand mentions in LLM responses
- Content optimized for how AI systems understand your products
- Before/after measurement proving optimization ROI

## BREAKTHROUGH (How We Get There)
- Phase 1: Establish data foundation with Profound integration
- Phase 2: Build agentic analysis and optimization tools
- Phase 3: Implement measurement loop for continuous improvement
```

### Framework 3: The Recommendation Stack

Best for: Decision documents, investment cases

```markdown
## THE RECOMMENDATION
[Clear, unambiguous statement of what you're recommending]

## WHY NOW
[Urgency drivers, market timing, competitive pressure]

## WHAT IT TAKES
[Investment, timeline, resources, dependencies]

## WHAT YOU GET
[Outcomes, metrics, business value]

## WHAT COULD GO WRONG
[Risks with mitigations—show you've thought it through]

## NEXT STEPS
[Immediate actions with owners]
```

---

## Document Structures

### Strategy Deck Structure

Choose the deck's density and sequence from how it will be read. There is no universal slide count.

| Delivery | What each slide must carry |
|----------|----------------------------|
| **Live presentation** | One main message readable at viewing distance. Speaker notes or speech may supply supporting context, but the displayed claim, status, and material qualification must remain accurate on their own. |
| **Self-reading decision deck** | The recommendation, evidence, source, assumptions, material risks, and requested decision needed to stand alone without a speaker. Keep each qualification with the claim it changes. |

Both forms normally establish the recommendation early, show the reasons and evidence, name material risks and unresolved choices, and end with the requested decision or next action. Use only the slides this argument needs. If the selected template or export cannot carry speaker notes, keep them in a companion script; the slide must still retain its claim and material qualification.

### Executive Brief Structure (common self-reading shape)

```markdown
# [Title]: Executive Brief

## Summary
[Problem + Recommendation + Expected outcome, in the space the reader needs]

## Sources & Confidence (REQUIRED — no advisory doc ships without it)
[Every factual claim in this document belongs to one of these tiers. State which, per claim or per claim-group:]
- **Fetched at source**: [claims verified by reading the source page/API/doc in-session — the only tier allowed to carry "verified/confirmed" language]
- **Search-derived**: [claims from search results or summaries — label them so the reader knows to confirm before committing; if a source blocks direct reads (G2, Trustpilot), say so]
- **Internal knowledge**: [what the author knows firsthand]
- **Assumption**: [flagged inline; each needs a validation path]
[Vendor and competitor content are marketing, not evidence — cite who owns the domain when a comparison is load-bearing.]

## Context
[Why this matters now—market forces, competitive pressure, client-specific drivers]

## Recommendation
[Clear statement of what you're recommending]

### Key Components
- [Component 1]: [One line description]
- [Component 2]: [One line description]
- [Component 3]: [One line description]

## Investment & Timeline
| Phase | Duration | Investment | Outcome |
|-------|----------|------------|---------|
| 1 | X weeks | $X | [Deliverable] |
| 2 | X weeks | $X | [Deliverable] |

## Expected Outcomes
- [Metric 1]: [Target]
- [Metric 2]: [Target]
- [Metric 3]: [Target]

## Risks & Mitigations
| Risk | Likelihood | Mitigation |
|------|------------|------------|
| [Risk] | [H/M/L] | [How we address it] |

## Next Steps
1. [Action] — [Owner] — [Date]
2. [Action] — [Owner] — [Date]
```

### Roadmap Document Structure

```markdown
# [Initiative]: Strategic Roadmap

## Vision
[Where we're headed in 2-3 sentences]

## Current State
[Where we are today—honest assessment]

## Phase Overview

### Phase 1: [Name] (Weeks X-Y)
**Objective**: [What we're trying to achieve]
**Key Activities**:
- [Activity 1]
- [Activity 2]
**Success Criteria**: [How we know we're done]
**Dependencies**: [What needs to be true]

### Phase 2: [Name] (Weeks X-Y)
[Same structure]

## Resource Requirements
| Role | Phase 1 | Phase 2 | Phase 3 |
|------|---------|---------|---------|
| [Role] | X FTE | X FTE | X FTE |

## Decision Points
| Date | Decision | Options | Recommendation |
|------|----------|---------|----------------|
| [Date] | [Decision needed] | [A, B, C] | [Your recommendation] |

## Success Metrics
| Metric | Baseline | Target | Timeline |
|--------|----------|--------|----------|
| [Metric] | [Current] | [Goal] | [When] |
```

---

## Client Reference Patterns

### Natural Consultant Voice

**DO**:
- "For your organization..." / "In your context..."
- "I recommend..."; use "Based on what I've seen..." only when the source assigns that experience to the advisor
- "You" / "your team" / "your org"
- Client name only when necessary for clarity

**DON'T**:
- Repeated client name when "you" works better
- "We recommend" (implies internal team)
- "The organization should" (too distant)
- "[Client] must implement" (too formal)

### Grounding in Actual Context

Reference real conversations and stakeholders. The samples below are invented teaching copy; replace them only with source-backed names and words:

```markdown
✅ "Your CMO raised this in our last session: 'We're optimizing for metrics we can see while ignoring the channel we can't measure.' This architecture gives you that measurement."

✅ "The concern Ram expressed—'How do we know it worked?'—is addressed by the pre-calculated reporting layer."

✅ "Your team mentioned integration with the existing CMS is critical. The architecture supports both push (API) and pull (export) patterns."
```

---

## Technical Content in Executive Documents

### When to Include Technical Detail

| Include | Exclude |
|---------|---------|
| High-level architecture diagram | Component specifications |
| Technology choices with business rationale | Implementation details |
| Data flow at conceptual level | API contracts |
| Security approach summary | Security configuration |
| Integration touchpoints | Integration specifications |

### How to Present Technical Content

**Use the clearest form**: Lead with a diagram when the relationship or sequence is the point. Use prose when the reader needs the recommendation, causal explanation, or decision boundary first.

**Business Lens**: Explain technology in terms of what it enables.

**Teaching example — the products and matching behavior are invented:**
```markdown
❌ "OpenSearch provides kNN vector search with HNSW algorithm."

✅ "The system can find relevant content even when customers use different words than your product descriptions—'eco-friendly' matches your 'sustainable' products automatically."
```

**Appendix Strategy**: Put technical detail in appendices for interested stakeholders.

---

## Quality Checklist

### Structure
- [ ] Clear recommendation stated in first page/slide
- [ ] Structure fits the decision and delivery format; no framework or slide count is mandatory
- [ ] Scannable with clear headers and bullets
- [ ] Investment and timeline clearly stated
- [ ] Next steps with owners and dates

### Voice
- [ ] Consultant perspective ("I recommend")
- [ ] Confident without arrogant
- [ ] Pattern claims are supported by supplied cases or evidence
- [ ] Client context and conversations are referenced only when supplied
- [ ] Outcome-focused language

### Content
- [ ] Business value leads, technical detail follows
- [ ] Risks acknowledged with mitigations
- [ ] Appropriate level of detail for audience
- [ ] Diagrams and visuals where appropriate
- [ ] No jargon without explanation

### Evidence (enforced by the FactAuditor pipeline role — src/pipeline/roles/fact-auditor.ts)
- [ ] Sources & Confidence section present, all claims tiered
- [ ] No "verified/confirmed/checked directly" language without a fetched-at-source ledger entry
- [ ] Sources that block direct reads named as such, their numbers downgraded to search-derived
- [ ] No vendor or competitor marketing cited as if it were review-platform or first-party data
- [ ] Reference exemplar: output/bigcommerce-enterprise-for-smb-strategy.html (its Sources & Confidence section and drawer annotations came out of a "how do you know this?" audit pass — that pass is now this checklist)

### Client Alignment
- [ ] Addresses known stakeholder concerns
- [ ] References actual discussions where relevant
- [ ] Realistic about constraints and dependencies
- [ ] Clear on what success looks like

---

## Comparison: Three Modes

| Aspect | Thought Leadership | Executive Advisory | Solution Architecture |
|--------|-------------------|-------------------|----------------------|
| **Opening** | Earned opening + early point | Problem + recommendation | System/decision/status |
| **Voice** | Evidence-aware | Confident, with uncertainty labeled | Precise about decisions and unknowns |
| **Structure** | Argument earned by source | Decision-led and delivery-aware | Technical views the reader needs |
| **Detail level** | Conceptual | Strategic | Technical |
| **Uncertainty** | Scoped to evidence | Assumptions, estimates, and open choices labeled | Assumptions, estimates, and open choices labeled |
| **Diagrams** | Optional | Supporting | Primary |
| **Length** | Variable | Constrained | Comprehensive |

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | 2024-11-25 | Initial guide based on content taxonomy analysis |
