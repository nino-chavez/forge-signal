# Decision documents across agents

Start with [format selection](format-selection.md). Continue here when this is the chosen deliverable.

Before drafting, follow [coordinated review](coordinated-review.md). Run `document review route` with the actual writer and any escalation trigger. Use the other family for decision reviews and both for a bakeoff and its consolidated final.

Choose the reader's decision before choosing the voice or output format. Use the same profile and source for every agent. The CLI runs without a model or API key. Run npm ci and npm run build in Forge Signal after installation or a source change.

| Reader job | Profile | Writing guide | Default page sequence |
|---|---|---|---|
| A reader wants a first comparison | vendor-comparison | Internal Strategy | Request, assessment, evidence |
| An internal team chooses a supplier | vendor-selection | Internal Strategy | Decision, comparison, validation |
| An internal team chooses an approach | solution-plan | Internal Strategy | Proposal, delivery |
| Engineers record a technical choice | adr | Solution Architecture | Decision, implementation |
| A client sponsor receives advice | client-recommendation | Executive Advisory | Recommendation, evidence |

A technical detail does not turn a buying decision into an ADR. A proposed architecture decision can still be an ADR. State its status explicitly. Use an engineering appendix for technical checks that support a business choice. The four generation modes remain unchanged. These profiles guide direct authoring and bypass the generic writing pipeline.

## Plan before drafting

Run from the project where the document belongs. Set FORGE_SIGNAL_ROOT to the absolute checkout path. The plan returns the reader, job, voice guide, audit, template and layout. Read both guides. Preserve user instructions, relevant project reader contracts and existing approvals.

```sh
forgeDocument() { node "$FORGE_SIGNAL_ROOT/dist/cli/index.js" document "$@"; }
forgeDocument plan vendor-selection --context "$PWD"
```

If the issuer appears in configured, select it explicitly with --organization "Name" even outside its project. An organization template controls page structure and visuals. The selected profile still determines the reader and argument. Follow an explicit user template or delivery requirement first. If the issuer requires a kit that is unavailable, retain the draft and flag the missing asset before labeling it ready for release.

## Render an unbranded brief

```sh
forgeDocument plan vendor-selection --template > selection.md
# Fill in the draft before running these commands.
forgeDocument check selection.md --strict
forgeDocument render selection.md --strict --out review
```

Preserve the profile comment and section names. Change page titles to fit the decision. Each page starts with a title and takeaway. Use blank lines between paragraphs, **bold** labels, named absolute web links and tables with two to five columns. Put a horizontal rule on its own line between pages. Replace [Comparison] with a Markdown table.

Replace [Risk register] with the five fields in [editorial review](editorial-review.md). The comparison needs a criterion, at least two vendors and linked evidence. The format intentionally rejects raw HTML, lists, images, nested headings and oversized pages. Use a different approved template for a long report. Render replaces same-named HTML and PDF outputs.

The decision-brief/v1 layout repeats the profile, page role and folio. Compare options in aligned columns and reserve the final section for the decision rule. This applies Forge Design's distinction between a recurring visual signature and composition. Its website playbook supplies design principles, not a print stylesheet. The responsive HTML and US Letter PDF share a block model, type scale, colors, fonts and column ratios. The PDF fixes pagination. Browser line wrapping can vary.

## Select the issuer's design

1. An approved organization kit owns the cover, running headers, print size, brand, sections and delivery process. Keep the kit and project paths local. The HTML check verifies the organization name, configured CSS classes, ordered section IDs for the supplied profile and linked local stylesheet against the original bytes. Print with the kit's workflow.
2. For a brief using only Forge Brand tokens, pass the same --kit path to check and render. The renderer reads colors.primary.hex and typography.display.family and typography.body.family. Place licensed WOFF files in fonts/ beside the JSON, named Family-400.woff for each family and Family-700.woff for body bold. Primary text needs 4.5:1 contrast on white. No silent substitution.
3. With no issuer or kit, the built-in layout uses Source Serif 4 and Source Sans 3. It makes no claim to represent an organization. Avoid personal presets on company documents.

### Local organization routing

Create .forge/documents.json at the checkout root. Git ignores it. Use absolute paths. A path segment that is exactly `*` stands for an installed version folder, such as a plugin cache that keeps one folder per release; it resolves to the highest version that contains the rest of the path, so an update does not break the rule. A rule matches a project directory or descendant, an explicit organization name, or the issuer name in the document. Multiple matches require an explicit choice. Example using fictional paths and names:

```json
[{
  "name": "Example Studio",
  "root": "/projects/studio",
  "skill": "/kits/studio/SKILL.md",
  "template": "/kits/studio/template.html",
  "stylesheet": "/kits/studio/print.css",
  "anchors": ["cover"],
  "sectionIds": {"vendor-selection": ["summary", "evidence"]},
  "delivery": "Keep source and PDF in the project folder.",
  "sections": {"vendor-selection": ["Overview", "Comparison", "Checks", "Sources"]}
}]
```

Run forgeDocument plan vendor-selection --organization "Example Studio". Use the returned source template, copy its stylesheet beside the HTML and run forgeDocument check draft.html --strict --profile vendor-selection --organization "Example Studio". Review the reported stylesheet fingerprint when updating a kit. The generic renderer refuses to restyle routed documents.

## Review and handoff

Introduce the requester, problem, consequence and decision before the recommendation. Keep the ask visible in the opening. Lead later sections with the takeaway. Explain what changes the recommendation. Attribute claims, date time-sensitive evidence, distinguish examples from actual prices and label proposed roles. An undocumented result stays open. Only a demonstrated mismatch against an agreed criterion fails. In a vendor evaluation, disclose relationships, compare the same workload and specify the acceptance evidence.

Run the four checks in [the quality audit](../voice/document-quality-audit.md). Verify the takeaway, arithmetic, reasoning and scan order. Check links, fonts, tables, page breaks and grayscale output. Inspect narrow screens for HTML. The CLI flags some broad capability claims for review in both HTML and Markdown. A warning asks for evidence and does not establish a defect. Automated checks cannot establish factual accuracy or enforce judgment. For repeatable handoffs keep the source, profile, issuer, kit version and render command together.

## Agent setup

Both agents read [the same skill](../../skills/forge-document/SKILL.md). For cross-project discovery link its folder into ~/.claude/skills/forge-document and ~/.agents/skills/forge-document. Keep a single checkout as the source. Reopen the agent session after installation. For an explicit run, invoke forge-document and state the intended reader, issuer and decision.
