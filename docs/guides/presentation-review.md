# Plan and review a presentation

Apply the [request and reader checks](request-scope.md). Keep the original question and later changes in the evidence for editorial review. Withhold them during a cold read.

Start with [format selection](format-selection.md). Continue here when this is the chosen deliverable.

Use this workflow in Claude and Codex for a new presentation or a substantive revision, including an existing outline or walkthrough. Start with the meeting. A script, an example deck or output from `forge generate deck` is draft material. Keep the requested delivery format and one editable source. For an existing deck, inventory its visible copy and notes before changing slides.

## Plan content before writing slides

Write down the occasion, duration, audience, what they know, what prompted the meeting, what they should understand afterward and what they should do. Distinguish a live talk from a stand-alone read. Name the issuer's voice and visual rules. If the point is a method, use examples to explain why it exists, what changed, what was tested and what remains unknown. Let the occasion determine the sequence.

Work in a private project folder. Use a built checkout via `node /path/to/forge-signal/dist/cli/index.js` or the installed `forge` command. Adjust the counts and times to the assignment.

```sh
forge deck init plan.json --slides 6 --seconds 300
# Fill in the brief, then each slide. Prepare a separate plain-text sources.txt.
forge deck validate plan.json
forge deck prepare planning-1 --plan plan.json --evidence sources.txt
```

## Plan the exact copy

Give each slide one purpose. Fill in headline, visible copy (including chart and table labels), transition, speaker notes, source references and seconds. The transition states what question the next slide answers. On the last slide state the action or close. Describe an intentional pause or visual in the notes. Include every cover and appendix. Reserve time for discussion. Use concise source labels that resolve inside the evidence file. Mark illustrative examples, verbatim quotes and paraphrases accurately. Separate missing evidence from failure. Check that the ending answers the opening and the speaker can deliver it in time.

Keep private comments, earlier critiques, author hints and unrelated material outside the plan and evidence. Inspect both blind folders before sending. Each send transmits only the reviewed packet contents to both providers. Use only authorized providers and data. If a required provider is unavailable keep that stage pending.

## Two independent reads before design

- `planning-1/cold/blind` contains a rubric and only numbered headlines and visible copy. Two fresh readers reconstruct the point without the brief, notes, evidence, prior chat or each other's reactions. For every slide ask what stands alone, what background is missing and what it adds. Check the sequence, unsupported leaps and what the audience could try.
- `planning-1/editorial/blind` gives two different fresh sessions the plan and evidence. Check fit to the meeting, audience, narrative, authority, evidence scope, voice, pacing and what belongs in notes. Explain why any proposed change matters. A context-informed read cannot replace a cold read.

```sh
forge deck send planning-1 --approved
forge deck check planning-1
```

Read the full `claude.json` and `codex.json` for each stage. Keep an editor's record of what to keep, change or decline and why. Verify reviewer suggestions against the sources. If the readers miss the point, fix the brief or sequence first. Avoid endless polish cycles. Resolve blockers and consequential differences before design. Changed copy, notes, evidence or order need fresh planning packets in a new directory. If the user asked for the plan only, stop there.

## Review what the audience will see

Apply the issuer's voice and design system to the reviewed copy. Run its writing checks and read the finished slides yourself. Export the actual presentation to PDF in order, one page per slide without notes or handouts. For a native editor without PDF export use its actual rendered page images in a PDF. Check that no hidden, blank, duplicated, cropped or missing page has slipped in. Remove model credits, earlier feedback and confidential data from the review copy. Keep essential speaker and issuer context.

```sh
forge deck render render-1 --review planning-1 --pdf presentation.pdf
# Inspect render-1/blind including the actual page images.
forge deck send render-1 --approved
forge deck check render-1
```

Two fresh reviewers receive the images, rubric, approved evidence and plan. Each must inspect every slide, including the cover and appendix. Check readability at projection size, clipped or overlapping text, hierarchy, contrast, charts, consistency, accuracy and whether the sequence answers the brief. Check speaker notes against the approved plan in the native editor. The runner checks page count, response coverage and file identity. It cannot certify comprehension, matching notes or an unchanged live document.

A missing or invalid review stops the workflow. A revise verdict, blocker or any score below 4/5 returns exit 2. Check the reports, address the findings and repeat the affected stage. Reuse the same plan review only for layout-only edits. Re-export and review the entire changed render in a new folder. Re-running send resumes missing reports only. Check is offline. If using a fresh desktop session manually, provide only the respective blind folder and save the exact rubric JSON beside private.json under the reviewer name. Never edit a score to pass.

Record the reviewed version, both verdicts, coverage and remaining caveats. Only the accountable editor can release a presentation. A review never authorizes external distribution.

Follow [automatic Claude session cleanup](coordinated-review.md#automatic-claude-session-cleanup) after every desktop review stage. Register each stage separately.
