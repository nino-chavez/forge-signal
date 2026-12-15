# Forge Signal
> Voice-aware content generation CLI with multi-format export

## Advisory work and review cleanup

For initial comparisons that ask for judgment, follow the Solutions advisory in `docs/guides/request-scope.md`. Explain what the requester can relay, what the end reader can do and what would change the advice.
After every review round follow automatic Claude session cleanup in `docs/guides/coordinated-review.md`. The coordinator must register dedicated Desktop reviews, archive each completed session after validating its report and verify the exact session before recording cleanup. Preserve reports and unrelated sessions. Report pending cleanup.

## Choose the format first

For every new draft or revision, both assistants follow `docs/guides/request-scope.md`. Plan editorial depth, inspect source and rendered density, and calibrate independent reviewers against the same evidence. Preserve the original ask and later changes. Verify constraints, use concrete names and check the full result without the conversation. Use `vendor-comparison` for initial feedback and reserve internal `vendor-selection` for a request to choose.

For new deliverables or a change of medium, both Claude and Codex must follow [format selection](docs/guides/format-selection.md) before content planning, classification, templates or generation. Infer the intended outcome, reader and prior knowledge, delivery setting, time, visual needs and later use. Run `forge format select` (or `node dist/cli/index.js format select` in a built checkout) on the brief. Record the narrative structure, one deliverable and the delivery medium separately. Explain how each fits the audience and outcome. Respect explicit requests and preserve the existing format for scoped edits. Use the same reasoning inline for simple replies. A meeting does not imply slides.

## Functional specifications

For functional specifications, both Claude and Codex follow `docs/guides/functional-specifications.md`. Use intent `specify` and profile `functional-specification` for observable behavior. Plan, audit and check with the same profile. Verify status, source and acceptance examples for each rule.

Before drafting disputed rules or changes to access, stored data or migration, run the private case preflight in the functional specification guide. Reuse the case file with `--cases` during audit and check. Review uncovered rules and verify the source and competing outcomes by hand.

## Plan and review the chosen format

For presentations and deck revisions, follow [presentation planning and review](docs/guides/presentation-review.md) before choosing a layout. Use `forge deck` (or `node dist/cli/index.js deck` in a built checkout) for the content brief, per-slide copy, isolated cold and editorial reads, and two fresh reviews of the complete render.

Before drafting a decision document, follow [coordinated review](docs/guides/coordinated-review.md). Run `document review route` with the actual writer and any escalation trigger. Use the other family for decision reviews and both for a bakeoff and its consolidated final.

For vendor comparisons, vendor selection, solution plans, ADRs and client recommendations, use the [shared decision document workflow](docs/guides/decision-documents.md) before generic mode selection. Run `forge document plan <profile>` and use the issuer’s approved template. Apply the [editorial review](docs/guides/editorial-review.md) to the source before handoff.

## Docs Index

### AI SDKs
- [Anthropic SDK](https://docs.anthropic.com/en/api): Claude models for content generation
- [OpenAI SDK](https://platform.openai.com/docs/api-reference): GPT models, vision

### Document Generation
- [PptxGenJS](https://github.com/gitbrent/PptxGenJS): PowerPoint generation
- [Unified/Remark](https://unifiedjs.com/): Markdown processing

### Libraries
- [Commander.js](https://github.com/tj/commander.js): CLI framework

## Project Index

### Entry Points
- `src/index.ts`: CLI entry point
- `src/generators/`: Document generators by type

### Key Directories
- `src/generators/`: Presentation, document generators
- `templates/`: PPTX templates, brand specs
- `brand-specs/`: Brand configuration files
- `output/`: Generated documents

### Document packages
- `docs/guides/cross-document-check.md`: check a SOW, plan and other documents agree as a set (facts, terms, links), plus a brief for a judged review from another model family

### Examples
- `examples/`: Sample inputs and outputs

## Quick Commands
```bash
npm run build              # Build TypeScript
npm start -- [command]     # Run CLI
npm test                   # Run tests
npm run docs:cross-check -- --set=<document-set.json>  # Check a document package agrees as a set
```

## Boundaries
- `.env` - API keys (never commit)
- `brand-specs/` - Brand configurations

## Stack Notes
- TypeScript with strict mode
- Supports multiple AI providers (Anthropic, OpenAI)
- PPTX generation via PptxGenJS
- Brand-aware document generation
