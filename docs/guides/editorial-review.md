# Editorial review for decision documents

Apply the [depth and density checks](request-scope.md#set-depth-before-drafting) and [reviewer calibration](request-scope.md#calibrate-reviewers-before-comparing). Keep the original question and later changes in the evidence for editorial review. Withhold them during a cold read.

Before drafting, follow [coordinated review](coordinated-review.md). Run `document review route` with the actual writer and any escalation trigger. Use the other family for decision reviews and both for a bakeoff and its consolidated final.

Use the same source and review rules in Claude Code and Codex. Record one of three outcomes for the draft. **Revise** means a required field or writing check failed. **Review** means a person must inspect a claim. **Pass** means the automated checks found no issues. The outcome applies to the writing. A supplier can only fail a test when the evidence shows a mismatch.

## Start with the question

For initial feedback use `vendor-comparison`. Keep the comparison table and evidence checks. Skip purchasing outcomes, acceptance criteria and a risk register unless the request calls for them. For an actual decision follow the steps below.

Name the reader, the action requested, the recommendation and the condition that would change it. Keep proposals separate from approved decisions. Identify commercial relationships and use identical criteria for each supplier.

## Trace each consequential claim

| Evidence state | What belongs in the brief |
|---|---|
| Documented | Name the publisher and scope. Link the relevant section and record its date for changing terms. |
| Observed | Give the environment, test date and record. For a failure, state the expected result and the actual result. |
| Inferred or illustrative | Label the assumption, show the calculation and say what would change the conclusion. |
| Open | State the missing answer, the action to verify it and who needs it by which decision point. |

A missing listing gives us a question. A retired component tells us about that release. Before ruling out a product, verify the current alternative. If sources disagree, preserve both dates and ask for a scoped answer. Check that each source supports the wording, even when the link resolves.

## Compare suppliers on the same basis

Use one Criterion column and one column for each named supplier. Include acceptance tests and costs only when relevant and supported. Keep the period, currency, volume, service tier and tax assumptions consistent. Show the arithmetic. Give each supplier cell its own named web link, a numbered reference such as [1] to a linked item in a single ordered Sources list, or an action such as “Open. Ask for a dated quote.” A reference list alone cannot establish which source supports a claim.

## Make each risk actionable

Use one row per risk with five fields. Start with an “If” or “When” condition. Describe its impact, the mitigation, a proposed or confirmed owner and a checkpoint. An observed incident needs a linked record. A proposed role is useful when staffing is open. Avoid invented assignments and calendar dates.

## Review the actual source

After installation, run these commands from the repository root. The first input is intentionally flawed. Expect a nonzero exit.

```sh
node dist/cli/index.js document audit examples/decision-review/practice.md --profile vendor-selection --strict --json
node dist/cli/index.js document check examples/decision-review/brief.md --strict
```

Use audit for standalone Markdown or HTML without a layout. Use check with the document profile and issuer for the complete structural check. Render generic briefs from the checked Markdown. For an organization, run its writing scanner and print workflow as well. Strict mode stops on review prompts too. Keep the report with the source revision and resolve false positives by inspection. A nonzero exit requires inspection even when a malformed input produces no JSON.

The checker reads headings, paragraphs, lists and table cells. It catches incomplete comparisons, broken source numbering, missing risk fields, placeholders, broad negative claims, some promotional terms and punctuation. It skips marked code and quotations in prose checks. Explicit evidence and table checks still apply. It never fetches sources. Human reviewers verify accuracy, attribution, commercial equivalence, meaning, voice and the rendered output. The rules target English briefs.

## Run a team exercise

Run `npm run build:review` to produce `output/decision-review.html`. Open it locally. Share that single file for a workshop with no repository access, credentials or installation. It bundles the same editorial checks, a fictional draft, a worked example and software notices. Use approved inputs only. Downloaded findings can include excerpts.

Have two reviewers assess the practice case separately. Ask which supplier they would choose, which claims they would defer and what new evidence would change the recommendation. Compare the findings and agree on one verification action with an owner and checkpoint. Record disagreements before changing the standard. This exercise measures agreement on one sample, not adoption or business impact.

## Read the complete document

Open with the request, problem, stakes and decision. Use the cover if present. Put the recommendation after that context. Remove reading instructions and standalone contents unless the reader actually needs navigation or the issuer requires it. Link descriptive source names in prose. Reserve numbered references for dense tables with a clearly identified key. The checker flags common patterns. A reader judges whether the context explains the trade-off.

For a blind review give each independent reviewer all rendered pages in order, including the cover, navigation, tables, notes and sources. Remove draft lineage and author metadata, preserve the issuer and source labels, and withhold the previous critique. Ask the reviewer to reconstruct the decision from the opening, then check every page for evidence, flow and legibility. Require a page count, page-specific findings and a verdict. Resolve material findings and review the complete new render before release. Label any text-only exercise as partial.

## Before releasing a supplier recommendation

1. Check each decision-changing sentence against its actual source. Match the speaker, population, date, product version and scope. A colleague's experience belongs to that person. An account lead's prediction does not establish buyer preference. Silence about an agreement leaves it unconfirmed. Link the source beside the claim and separate observations, proposals and unknowns. Read the claim and the source together even if all links pass.
2. Disclose commercial ties. Remove the names and exchange suppliers. The same requirement and ranking must still apply. Give partner status zero weight. A verified benefit for the buyer can enter the same cost or service comparison for either offer. Record the contract term and count it once. Use a tie rule only if the decision calls for one and the buyer confirms it.
3. Write the action for each outcome, one sentence or table row per case. Only one qualifies, both qualify, neither qualifies, or required evidence remains unresolved. Specify who obtains missing proof and when. A missing answer cannot count as a failed test. Distinguish the proposed rule from an accepted buying policy.
4. Budget space by reader task. Give the answer on the first body page after the context. Combine related tasks under useful subheadings. State each point once. Use links that travel with the handoff. Check the printed pages for split rows, orphaned headings and sparse continuation pages. Reflow or combine the material without shrinking type. Keep a longer section only for a concrete reader need.

Strict mode raises review prompts for common attribution mistakes, relationship preferences, missing outcome language, repeated long paragraphs and possible excess length (more than six top-level headings including the title or over 1,800 words). These English-language cues can miss errors or flag valid wording. They never verify facts. Inspect the cited passages, resolve the findings and record any justified exceptions separately. Never rewrite a supported fact just to pass a pattern. State any outstanding strict flag at handoff.

When the packet omits results, write “The materials we reviewed contain no pilot results.” A statement that nobody has ever run a pilot requires separate evidence. Apply this distinction on the cover, in captions and in proposed client replies. Check the named approver against the decision record. A person who asks for advice may have no purchasing authority.
