# Coordinated review for decision documents

Apply the [depth and density checks](request-scope.md#set-depth-before-drafting) and [reviewer calibration](request-scope.md#calibrate-reviewers-before-comparing). Keep the original question and later changes in the evidence for editorial review. Withhold them during a cold read.

Choose the review before drafting. Record the decision, audience, stakes, writer, trigger and accountable editor in the project. The editor owns the final call. Use Codex as a starting writer when no one has started. Keep a Claude draft in progress and reverse the handoff. Revisit defaults using actual revision time and material misses across projects.

| Situation | Route | Work |
|---|---|---|
| Routine internal reference or reversible copy change with no decision impact | solo | One writer, source checks and full visual inspection |
| Internal decision or client advice | cross (default) | One writer, then a fresh reviewer from the other model family |
| Any trigger below | bakeoff | Two independent drafts, two blind reviewers, one editor, then two new reviews of the merged render |

Escalate when one of these conditions applies. Select the leading trigger and record any others.

- `commitment` covers a material purchase, hard-to-reverse migration or launch commitment. Ask the decision owner what counts as material.
- `conflict` applies when a commercial relationship could influence an endorsement.
- `dispute` applies when credible interpretations of the same evidence change the recommendation or an unresolved reviewer disagreement would change the decision.
- `repeat` applies when the same material error survives a revision and review.
- `requested` applies when the sponsor requests independent drafts or a calibration exercise.

Missing facts stay open. Obtain them from the source owner. A long document, minor layout criticism or a preference for different phrasing alone does not justify two drafts.

## Run from the engagement folder

Build Forge Signal with npm run build. Use the installed forge command or substitute node "$FORGE_SIGNAL_ROOT/dist/cli/index.js". Preparation requires Poppler's pdfinfo and pdftoppm on PATH. Send requires the selected signed-in CLIs and permission to share the packet with those providers. Check claude auth status and codex login status. Provider usage may incur costs.

```sh
forge document review route --writer codex
forge document review prepare round-1 --writer codex --pdf decision.pdf --evidence facts.txt
# Inspect round-1/blind before authorizing dispatch.
forge document review send round-1 --approved
forge document review check round-1
```

For routine work use `route --scope routine`. For a bakeoff freeze the same task, audience, evidence cutoff, source extracts, issuer kit and constraints. Give each writer that packet in a fresh session with no access to the other draft. Run the source audit, document checks and issuer checks on each candidate.

```sh
forge document review route --trigger conflict
forge document review prepare pair --trigger conflict --writer claude --pdf first.pdf --other second.pdf --evidence facts.txt
forge document review send pair --approved
# Editor reconciles findings and renders the single authoritative source.
forge document review prepare merged --trigger conflict --final --pdf decision.pdf --evidence facts.txt
forge document review send merged --approved
forge document review check merged
```

The writer flag identifies the first PDF. The other draft must come from the other family. Separate sessions and identical inputs are the editor's responsibility. Preparation randomizes A/B, renders every page in order and keeps paths, author key and hashes outside blind/. Only share the contents of blind/. Check visible bylines, identifying filenames in prose, earlier feedback, comments, secrets and evidence text yourself. Keep issuer, audience and necessary attribution. Store all rounds privately with the engagement, outside version control. Use only trusted local jobs.

Send starts a separate nonpersistent CLI process per missing review with a temporary working directory. It supplies the images and evidence without the source PDFs or earlier verdicts. Local settings, managed policies and provider retention still apply. Blind review limits attribution cues and cannot guarantee anonymity. If automation fails, open a fresh approved session per assigned reviewer, supply only blind/ and save the returned JSON beside private.json as claude.json or codex.json. Run check. Verify provenance independently. Never count a self-review or a mock result.

## Decide what changes

Read both reports before opening private.json. For each consequential disagreement, record the page, source, decision to keep, merge or remove, rationale and owner. Check supplier neutrality, decision outcomes and authority. Evidence takes precedence over votes. Protect the client copy from internal review notes.

Check compares input and packet hashes, round ID, exact page coverage, scores and verdicts. Scores appear in voice, structure, reasoning, visuals order. A blocker, revise verdict or score below four calls for revision. Exit 2 means revision or consolidation remains. Invalid, missing or stale reviews stop the run. A comparison always needs a new final round. After any change use a fresh directory and review every page again. Owner review still requires reading the findings, verifying claims, inspecting the actual render and recording approval. A green check never sends or approves a document.

## Automatic Claude session cleanup

Use the shared CLI by default. It starts Claude with `--no-session-persistence` and Codex with `--ephemeral` and removes the temporary working directory even on provider errors. Keep the packet, review reports and editorial record. Local cleanup does not change provider retention.

When an approved review needs Claude Desktop, the coordinating assistant handles cleanup automatically in the same task. The CLI validates the handoff and tracks status. Only the coordinator with UI access performs and verifies the Archive action. Never use Delete. Never target a pre-existing conversation, a shared work session or a session identified only by its title.

1. Open a dedicated fresh review. Capture its exact local session ID from the active session URL. Register it immediately with `forge document review desktop "$packet" "$session"`. Use the specific directory containing private.json, including cold, editorial or rendered review packets. Keep the private session record outside blind/.
2. Once Claude finishes and saves claude.json, repeat the registration command. It checks the packet hashes, review ID and page coverage even if another reviewer is still working. On `await report`, a failed check or an active conversation, wait or recover the report. Do not archive a needed session.
3. On `archive`, independently match the active session ID to the one you opened and confirm the review is complete and there is no new user work. Use Claude Desktop’s session menu to archive it. Verify the UI confirmation, then run `forge document review desktop "$packet" "$session" --archived`. That flag records the observation. It cannot operate the app. Repeat for every round, including a revise verdict. Archive dedicated print helpers only after checking their output and finishing all rerenders.
4. Run the normal check again. Pending archival is separate from the editorial verdict. Exit 3 signals pending cleanup on an otherwise successful check. Exit 2 still takes priority for revision or consolidation. A missing UI, uncertain identity or failed archive must be reported as pending. Never fabricate a receipt or let a cleanup issue trigger another paid review.
