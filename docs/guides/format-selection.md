# Choose the format before drafting

Apply the [request and reader checks](request-scope.md). Keep the original question and later changes in the evidence for editorial review. Withhold them during a cold read.

Use this step in Claude and Codex before content planning, mode classification, style, templates or export. Choose one primary deliverable. A PDF, web page or editable file describes how the reader receives it. A meeting, transcript or prior deck describes the setting or source. Neither decides what to write.

## Establish the job

1. Read the request, meeting invitation, reader contract and relevant records. Name the observable result. What should someone understand, decide, do or contribute?
2. Identify the primary audience, what they already know and what they would miss without the prior conversation. Separate the person requesting the work from the person authorized to decide.
3. Identify how the work will be used. Check time, speaker availability, screen access, interaction, accessibility, confidentiality and later reuse. Can everyone follow the argument if the speaker leaves?
4. Respect a clear requested format, destination and any constraints. A specific edit stays in the existing format. If the user is reconsidering the medium, reassess it. Resolve genuine conflicts from the latest instruction first. Ask only when a missing answer would materially change the output and cannot reasonably be inferred. State consequential assumptions.
5. Record the choice and why in the working plan. Explain the closest alternative only if it helps the requester. Do not put routing commentary in audience copy. Do not generate extra deliverables just because several formats could work.

- Choose the narrative from the audience's task. Name how the explanation or argument unfolds.
- Choose one deliverable to prepare. Choose the medium by how people will experience the work. Keep timing (live, async or both) separate from medium.
- Record all three in the working plan with a reason. Route production by deliverable. Check the narrative for continuity and test the medium under real delivery conditions. Do not turn these choices into three outputs.

## Run the selector

For new communication work, use the local selector. For a simple reply or an explicitly scoped edit, apply the same reasoning inline. No model, network call or saved intake form is necessary. Use the built entry point `node dist/cli/index.js` from the checkout if the `forge` executable is unavailable.

```sh
forge format select examples/format/show-and-tell.json
forge format init brief.json
# Complete the brief before selecting.
forge format select brief.json
# Use stdin when no intake file is needed.
forge format select - < brief.json
```

The assistant interprets the assignment. The selector applies deterministic rules to that interpretation. Use `forge format select --help` for the accepted values.

| Field | How to set it |
| --- | --- |
| intent | Use the audience's job. Explaining how a past decision was made is explain. Use compare-vendors for an assessment and select-vendor for a supplier choice. |
| outcome, audience | Write the specific action or takeaway and identify who needs it. Carry these into the brief. |
| role, familiarity | Use team, sponsor, implementer or general. Choose new, mixed or familiar based on knowledge of this topic. |
| delivery | live means the presenter is present. async means independent reading. both requires an understandable stand-alone version. |
| visuals | Use project only when the group needs to inspect visuals together. A screen in the room does not count. Use live-demo for behavior people need to watch. Otherwise use none. |
| detail | Choose context for reasoning, examples or evidence that must stay together. Use brief when the audience needs only a concise point. A short slot can still require context. |
| narrative, medium | Set these independently when specified. Leave open choices to the selector. Use medium for how the audience receives the content and delivery for when. |
| Optional | minutes is the actual time budget. practice means participants perform a task. noSlides records a firm constraint. Set requested only for a fixed communication format. Record assumptions as text. |

Keep issuer, accessibility, confidentiality and export constraints with the working brief. Do not put confidential details into a shared example. A custom requested artifact outside the supported types remains the user's choice. Apply the reasoning manually rather than forcing it into the list.

Read `narrative` for the sequence, `deliverable` for the artifact and `medium` for the audience experience. For example, a walkthrough can use spoken speaker notes, a projected deck or a written brief. Use `plan` and `deliveryCheck` together. The legacy `primary` mirrors deliverable. Older briefs with `requested: "walkthrough"` select a written brief with that structure. For new work use `narrative` to specify structure alone. If the CLI omits any of the three choices, rebuild Forge Signal or record the choices manually.

## Follow the result

| Need | Primary output and check |
| --- | --- |
| A direct answer or status | Reply or update in the requested channel. Lead with the answer or change. |
| Independent reading | A self-contained brief. Check that readers can follow the argument without narration. |
| A recorded explanation | A script. Check narration, captions and replay. |
| A spoken example | Speaker notes. Rehearse the time and closing question. |
| Watch a behavior, discuss a question or practice | Demo, discussion guide or workshop. Include a fallback for a live demo, or expected participant output for an exercise. |
| Guide or reference | Test the steps or verify lookup accuracy. |
| Specification | Follow [functional specifications](functional-specifications.md) for product behavior. Use technical documentation for API or protocol details. |
| Choose or record a decision | Use [decision profiles](decision-documents.md) and [coordinated review](coordinated-review.md). Run `forge document plan auto --brief brief.json` with the issuer's organization settings. |
| Inspect shared visuals or an explicit slide request | Use [presentation review](presentation-review.md). Start with `forge deck init plan.json --brief brief.json --slides 5 --seconds 300` using the actual duration and slide count. |

If the selected form is a deck about a decision, carry the decision's evidence, authority, risk and trade-offs into the deck. Do not create a second document unless the task calls for one. An explicit slide request for later reading needs visible context. Do not hide essential reasoning in notes. For non-deck work use the issuer's writing checks and test the actual medium. If understanding depends on the author's explanation, revisit the format before adding more pages.
