---
name: forge-document
description: Use Forge Signal to write, revise or render internal vendor comparisons, selection briefs, solution proposals, architecture decision records (ADRs), and client decision recommendations. Apply before choosing a template or visual style. Excludes general research replies, decks and implementation manuals.
---

# Decision documents

Apply [format selection](../../docs/guides/format-selection.md) first. When the format is open, follow the selected workflow before drafting.

Before drafting, follow [coordinated review](../../docs/guides/coordinated-review.md). Run `document review route` with the actual writer and any escalation trigger. Use the other family for decision reviews and both for a bakeoff and its consolidated final.

Read applicable workspace AGENTS.md instructions first. Keep one editable source and identify rendered snapshots. Locate Forge Signal from this SKILL.md's real path (two directories above its folder), FORGE_SIGNAL_ROOT, or the current Forge Signal checkout. Read docs/guides/decision-documents.md there. Use absolute source and output paths in the user's project. Keep sensitive material out of Forge Signal.

Choose the profile by who needs to decide what. Apply [request and reader checks](../../docs/guides/request-scope.md). Use vendor-comparison for an initial assessment and vendor-selection for an internal supplier choice. A proposal to an internal team uses solution-plan. An architecture decision record uses adr. Advice written directly for a client sponsor uses client-recommendation. Preserve explicit user choices.

Run node "$root/dist/cli/index.js" document plan <profile> --context "<project-directory>" from the user's project. If a named organization appears in configured, repeat with --organization "<name>". Read the returned voice, editorial and audit files under the repo root. Honor the reader, job, approved kit and status. A native editing surface can hold a draft. Deliver the requested formats using the plan's rendering path.

For organization-html, follow the returned delivery instructions, read the returned skill and use its actual HTML template and stylesheet. Check the HTML with document check <file.html> --strict --profile <profile> --organization "<name>" using the planned section IDs. Follow the kit's print instructions. For decision-brief/v1, fill the template and run document check and document render with --strict on that source. Inspect all pages. Distinguish open questions from observed failures and report any unavailable checks. Never substitute an unapproved style when a kit is missing.


Apply the same evidence and writing checks to both paths. Compare each vendor on the same basis with a source or an explicit open action per cell. Describe risks with condition, impact, mitigation, role and checkpoint. Run the issuer writing check on visible prose. In standalone review use document audit <source> --profile <profile> --strict --json. Keep editorial findings separate from supplier pass or failure. Never label a document ready based on automated checks alone.

For both rendering paths frame the decision before the recommendation. Identify the requester, problem and stakes in the opening. Use descriptive links in prose. Treat template copy as illustrative. Skip reading instructions and standalone contents unless navigation or issuer rules require them. Apply the complete-document review in docs/guides/editorial-review.md. Blind reviewers receive every rendered page, including the cover and references, without authorship clues or prior critique.

For vendor selection use the four release tests in docs/guides/editorial-review.md. Verify each claim at the source's scope. Score only documented buyer value. Cover all four outcomes including unresolved evidence. Put context and advice together on the first body page. Use subheadings for related tasks, remove repetition and review every printed continuation. Automated findings require judgment.

## Advisory and closeout

For judgment calls use the [Solutions advisory](../../docs/guides/request-scope.md#solutions-advisory). After each round perform [automatic Claude session cleanup](../../docs/guides/coordinated-review.md#automatic-claude-session-cleanup), including when revision is required.
