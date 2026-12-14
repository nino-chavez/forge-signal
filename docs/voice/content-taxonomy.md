# Signal Forge Content Taxonomy

For vendor selection, solution plans, ADRs and client recommendations, use the [shared decision document workflow](../guides/decision-documents.md) before generic mode selection. Run `forge document plan <profile>` and use the issuer’s approved template.

## Purpose

This document describes writing guidance for different reader jobs. The runtime registers four modes: `thought-leadership`, `architecture`, `advisory`, and `documentation`. Internal Strategy below is an additional writing guide, not another registered mode. Each keeps the same evidence standard while changing how the reader encounters the argument.

---

## Content Modes and Writing Guides

| Mode | Purpose | Voice | Structure | Primary Audience |
|------|---------|-------|-----------|------------------|
| **Thought Leadership** | Establish expertise, share insights, provoke thinking | Evidence-aware, reader-first, provisional where the evidence remains open (guide v1.8) | Argument shape earned by the source and reader job | Broad professional audience |
| **Solution Architecture** | Document technical decisions, enable implementation | Precise on accepted decisions; explicit about assumptions and open choices | The technical views the reader needs | Technical teams, architects |
| **Executive Advisory** | Recommend strategy, align stakeholders | Confident, with limits labeled | Decision-led structure suited to delivery | Executives, decision-makers |
| **Documentation** | Help readers learn, act, look up, or understand | Direct, with limits labeled | One primary Diátaxis job; see [the documentation guide](documentation-voice.md) | Readers performing the documented job |
| **Internal Strategy** | Drive internal decisions, align teams | Direct, factual, "we/our" | Short prose + tables + bullets | Leadership, cross-functional teams |

---

## Mode 1: Thought Leadership

### When to Use
- Blog posts and articles
- Conference presentations and keynotes
- Opinion pieces and POVs (when exploring ideas)
- Podcast scripts and speaking notes
- Personal brand content

### Voice Characteristics
Reference: `docs/voice/thought-leadership-voice.md` (pointer to the canonical Signal Dispatch guide, v1.8)

| Principle | Application |
|-----------|-------------|
| Opening | Use a defect, tension, governing answer, or scene when it serves the argument; state the controlling point within the first 150 words |
| Evidence | Re-derive a primary source and report a count when the claim depends on it; do not manufacture either |
| Scope | Include adverse evidence, correction, or an unresolved boundary only when it changes the claim's scope or confidence |
| First person | Preserve the source's subject and attribution; never relocate a general observation onto the author |
| Form | Questions, fragments, headings, and endings are available forms, never quotas or score targets |

### Structure Patterns

Choose the structure that lets the reader follow the evidence and controlling
point. Do not manufacture a question-led hook, evolution story, investigation,
or closing shape to imitate a corpus pattern.

### Anti-Patterns to Avoid
- ❌ Corporate jargon
- ❌ Academic distance
- ❌ Prescriptive authority ("You should always...")
- ❌ Humble bragging

### Output Types
- `pov` - Short-form strategy POV (800-1200 words)
- `paper` - Long-form thought leadership (3000-8000 words)
- `post` - Blog post format

---

## Mode 2: Solution Architecture

### When to Use
- Technical architecture documentation
- Solution design documents
- System integration specifications
- API documentation
- Infrastructure designs
- Technical whitepapers (implementation-focused)

### Voice Characteristics
Reference: [Solution Architecture Guide](solution-architecture-voice.md)

| Principle | Application |
|-----------|-------------|
| Lead with conclusions | State decisions first, rationale second |
| Separate decisions from uncertainty | State accepted behavior directly; label assumptions, estimates, and unresolved choices |
| Complete claims | Requirements and behavior are unambiguous; labels and lists may stay compact |
| Match form to question | Diagrams show relationships and sequence; prose explains rationale and causality |
| Reference-grade precision | Accepted behavior is implementable and open choices are easy to find |

### Structure Patterns
Use arc42 or C4 views when they answer the reader's question. The list below is a menu, not a required document layout:

```
1. Executive Summary
2. Context & Scope (C4 Level 1)
3. Solution Strategy
4. Building Blocks View (C4 Level 2-3)
5. Runtime View (Sequences)
6. Deployment View
7. Cross-Cutting Concerns
8. Risks & Mitigations
9. Implementation Roadmap
```

### Anti-Patterns to Avoid
- ❌ Narrative suspense or a story formula that delays the decision
- ❌ Unlabeled assumptions, estimates, proposed behavior, or unresolved choices
- ❌ Rhetorical questions that create tension instead of naming a real decision
- ❌ Self-interrogation as content
- ❌ Prose where diagrams would be clearer

### Output Types
- `architecture` - Full solution architecture document
- `adr` - Architecture Decision Record
- `tech-deck` - Technical architecture presentation
- `spec` - Technical specification

---

## Mode 3: Executive Advisory

### When to Use
- Strategy decks for client presentations
- Executive briefings and recommendations
- Business case documents
- Transformation roadmaps
- Stakeholder alignment materials
- Whitepapers (strategy-focused)

### Voice Characteristics
Reference: [Executive Advisory Guide](executive-advisory-voice.md)

| Principle | Application |
|-----------|-------------|
| Pattern recognition | Show source-backed cases or evidence; use first person only when the source assigns the experience to the advisor |
| Confident recommendations | "I recommend..." not "You might consider..." |
| Grounded in context | Reference actual meetings, stakeholder quotes |
| Outcome-focused | Lead with business value, not technical details |
| Structured clarity | Clear sections, scannable format |

### Structure Patterns

**Situation-Complication-Resolution (SCR)**
```
SITUATION: Where you are today
COMPLICATION: The challenge or tension
RESOLUTION: The recommended path forward
```

**Before-After-Breakthrough**
```
BEFORE: Current state and pain points
AFTER: Vision of the solved state
BREAKTHROUGH: How to bridge the gap
```

### Anti-Patterns to Avoid
- ❌ Too much technical detail for executives
- ❌ Too much narrative for action items
- ❌ Uncertainty language where confidence is needed
- ❌ Missing the "so what?" (business impact)

### Output Types
- `deck` - Strategic slide deck
- `brief` - Executive brief (1-3 pages)
- `roadmap` - Strategic roadmap document
- `whitepaper` - Strategy whitepaper

---

## Internal Strategy Writing Guide

### When to Use
- Solution plans and proposals (internal)
- CX / product strategy documents
- Sequencing arguments and priority cases
- Technical proposals with business framing
- Any internal doc that needs to drive decisions across teams

### Voice Characteristics
Reference: `docs/voice/internal-strategy-voice.md`

| Principle | Application |
|-----------|-------------|
| Scannable first | The ask and material risks are easy to locate |
| Short context, then structure | Give enough context, then use bullets or tables when comparison helps |
| "We" not "you" | Internal team voice, named people and systems |
| Options with rationale | Benefit / trade-off / risk for each option |
| Tables for structured data | Use a table when readers compare repeated fields; keep causal explanation in prose |

### Structure Patterns

The following is a common shape, not a mandatory layout:

```
1. Title + one-line subtitle
2. Overview (2-3 sentences)
3. The Problem (short prose + data table)
4. What's Changing (bullet list)
5. Options / Approach (numbered with rationale)
6. What Must Ship (priorities with scope + blockers)
7. Risks (table: ID | Risk | Impact | Mitigation | Owner)
8. Open Questions (table: # | Question | Blocks | Owner | Deadline)
9. Next Steps (table: Action | Owner | Deadline)
10. Success Metrics (table: Metric | Current | Target)
```

### Anti-Patterns to Avoid
- ❌ Narrative formulas (a sourced scenario may still explain cause or consequence)
- ❌ Blog voice ("here's where I've landed," "I used to think X")
- ❌ Dense prose with buried facts (wall of text)
- ❌ Metadata fluff (Type: POV / Mode: advisory / Status: Provisional)
- ❌ Consultant framing ("your organization," "I recommend to the client")
- ❌ Rhetorical questions

### Output Types
- `plan` - Solution plan or strategy proposal
- `report` - Internal analysis or assessment
- `proposal` - Technical or business proposal

### Workflow
Write Internal Strategy content directly. Use the selected document profile and issuer template to produce the requested formats.

```
Raw Input → Direct Format (no AI rewrite) → md-to-docs converter → Final
```

---

## Content Type Detection

Signal Forge automatically classifies content based on input signals:

### Classification Signals

| Signal | Thought Leadership | Solution Architecture | Executive Advisory | Internal Strategy |
|--------|-------------------|----------------------|-------------------|-------------------|
| **Keywords** | "explore", "reflect", "I've been thinking" | "system", "component", "data flow", "API" | "recommend", "strategy", "roadmap", "investment" | "plan", "proposal", "must ship", "blocker", "owner" |
| **Artifacts** | Notes, observations, questions | Diagrams, schemas, technical specs | Meeting notes, stakeholder concerns, business context | Research, data analysis, competitive analysis, BRDs |
| **Audience markers** | "readers", "community" | "engineers", "developers", "ops team" | "leadership", "executives", "stakeholders" | "team", "we", cross-functional names |
| **Output request** | "blog post", "article", "POV" | "architecture", "design doc", "spec" | "deck", "brief", "presentation" | "plan", "proposal", "report", "document" |

### Override Mechanism

Users can explicitly specify mode:
```bash
npm run generate --mode architecture --input context.md
npm run generate --mode advisory --input meeting-notes.md
npm run generate --mode thought-leadership --input observations.md
```

---

## Workflow by Mode

### Thought Leadership Workflow
```
Raw Input → Ghost Writer → Copywriter → Editor → Final
           (blog voice)   (polish)     (QA)
```

### Solution Architecture Workflow
```
Raw Input → Architect → Tech Reviewer → Editor → Final
           (structure)  (accuracy)      (QA)
```

### Executive Advisory Workflow
```
Raw Input → Strategist → Copywriter → Editor → Final
           (framing)    (polish)      (QA)
```

---

## Cross-Mode Considerations

### When Modes Overlap

Some deliverables require multiple modes:

| Deliverable | Primary Mode | Secondary Mode | Guidance |
|-------------|--------------|----------------|----------|
| Technical whitepaper | Solution Architecture | Executive Advisory | Lead with business context, follow with architecture |
| Architecture deck for executives | Executive Advisory | Solution Architecture | Visual architecture, minimal technical prose |
| Thought leadership on architecture patterns | Thought Leadership | Solution Architecture | Earned argument shape, accurate technical content |
| Internal solution plan with architecture | Internal Strategy | Solution Architecture | Business framing + tables, ADRs in appendix |
| Internal CX/product strategy | Internal Strategy | Executive Advisory | "We" voice, not consultant voice; tables for data |

### Hybrid Documents

For documents that span modes, use clear section breaks:

```markdown
## Executive Summary
[Executive Advisory voice - outcome-focused, recommendation-led]

## Technical Architecture
[Solution Architecture voice - precise, diagram-heavy]

## Strategic Implications
[Executive Advisory voice - pattern recognition, recommendations]
```

---

## Quality Gates by Mode

### Thought Leadership Quality Checklist
- [ ] The controlling point is clear within the first 150 words
- [ ] Claims, examples, and first-person statements preserve their source and subject
- [ ] Evidence, counts, corrections, and adverse evidence appear only when they change what the reader can assess
- [ ] Questions, fragments, headings, and the ending serve the piece rather than a quota
- [ ] Does not use a retired provisional phrase
- [ ] Conversational but deliberate tone

### Solution Architecture Quality Checklist
- [ ] Includes the architecture views needed to answer the reader's questions
- [ ] All decisions documented with rationale (ADR format)
- [ ] Requirements and claims are complete; labels and compact lists remain unambiguous
- [ ] Reference-grade precision (implementable)
- [ ] Risks documented with mitigations
- [ ] Accepted decisions are direct; assumptions, estimates, proposed behavior, and unresolved choices are labeled

### Executive Advisory Quality Checklist
- [ ] Leads with business value/outcomes
- [ ] Clear recommendations with confidence
- [ ] Pattern and experience claims are supported by supplied evidence
- [ ] Appropriate level of technical detail
- [ ] Actionable next steps
- [ ] Scannable structure with clear headers

---

## Quality Gate

All content, regardless of mode, should pass the Document Quality Audit before sharing. See `docs/voice/document-quality-audit.md` for the four-check framework.

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | 2024-11-25 | Initial taxonomy based on RAG-for-AEO learnings |
| 1.1 | 2026-03-13 | Added Internal Strategy as fourth mode. Learned from P&P deliverable iterations — blog voice and dense prose are wrong for internal strategy docs. |
| 1.2 | 2026-03-15 | Added Quality Gate reference and document-quality-audit.md |
