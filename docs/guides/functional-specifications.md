# Functional specifications

Use this workflow for behavior that product, engineering and QA need to agree on and test. Use a technical specification for protocol details and an ADR for an architecture choice. Preserve an explicitly requested medium.

## Start with a real case

Run `forge format select brief.json` with intent `specify`. Use `forge document plan auto --brief brief.json`. For an issuer with a kit, supply `--organization` and follow its HTML template and print instructions. For standalone Markdown run `forge document plan functional-specification --template` and fill the skeleton. Keep one editable source. Group related rules under meaningful headings. The two-page starter suits a small feature. Use the issuer workflow for a longer document.

Read the original request, latest changes, applicable decisions and ticket comments. Explain who does what, under which conditions, what changes and what remains outside scope. Define unfamiliar terms where they first appear. Separate existing behavior from the requested change. A ticket comment reporting a trial does not establish acceptance.

## Check competing outcomes before drafting

For each disputed rule or rule that affects access, stored data or migration, name two plausible implementations. Start with an eligible user. For example, two branches each have the same title. A blocked reader sees zero entries whether search merges titles or keeps both. Remove only the block. One result versus two now distinguishes the implementations. Keep the proposed outcome conditional until the decision is recorded.

Work in the private engagement directory. Create the example once, replace its contents and run these checks. Keep the file out of the deliverable and review packet.

```sh
forge document preflight --template > example.json
# Adapt the example into cases.json before proceeding.
forge document preflight cases.json
forge document audit source.html --cases cases.json --strict --json
forge document check source.html --cases cases.json --strict --json
```

- Match the visible rule ID and lowercase status. For each source record its kind, dated reference and exact claim. Use `decision` for approval, `ticket` for requested behavior, `draft` for proposed wording, `guide` for instructions, `observation` for observed behavior and `sample` with `limits` for a trial. When sources disagree, set `conflict` to true, cite both and record a `resolution` or the evidence needed to settle it. Mark unresolved choices open and record the question. Open rules may omit cases.
- Record the competing approach in `alternative`. Give each case the same named inputs, change one value per step and predict what the reader would observe under each approach. Use comparable result labels. Separate permission grants from list membership, omission from denial and failed lookups from empty results. For precedence, hold position fixed while changing scope, then check ties and fallback.
- Where relevant, name the actor, account and session beside each outcome. Compare direct access with delegated access. Verify the write, isolation from another account and subsequent user view separately. Distinguish the request identifier from the stored key.
- For imports include an `import` object with `defaultMode`, `selectedMode`, `access`, `loadedRecord` and `visibleResult`. Trace a source row through storage to the user. State unknown settings explicitly and identify what still needs testing. Request a rehearsal when needed. Cite any required deadline or approver.

Read `caseReview.outsideCaseFile` for uncovered rules. Legacy audits can run without a case file. Report coverage limits. The checker compares literal input values, result labels, IDs and statuses. A reviewer still needs to read the named sources, compare the draft to the examples and independently try to pass each test with a different implementation.

## Check the decision against the test

For each confirmed rule, read the cited decision before looking at the example. Write the fact that activates the decision in `condition` on its governing `decision` source. Independently derive `testCondition` on the rule from the example. Use the same short wording for the same fact. For example, a loan policy for an expired card cannot establish the response to a reserved item. If the conditions differ, test the approved case and keep the other outcome proposed or open. Split rules with different triggers. Never copy a label just to clear a warning.

For any import or migration set `importRule` to true and supply the complete `import` object. Describe what was loaded and what the user sees independently. The checker also looks for import language in source claims, questions and visible rules or tests. With a case file, uncovered confirmed and import rules fail the audit. A matching label cannot establish that a source governs a scenario.

Before handoff, change only an item assigned solely to the target when testing isolation. Verify the target gained the item, comparison groups did not, and a shared item remained unchanged. When testing duplicates, verify each active list reaches the same user. Expect one item before exclusion and zero after it. Check approval, owner, due date and deployment claims at their sources. Keep requests for verification separate from observed results. Have the reviewer try a different implementation against the same examples.

## Write a rule that two teams can test the same way

Give each definition a stable ID such as FR-1 or C1. Use the middle dot and status at the start of a paragraph. Keep each record in a separate paragraph. Put its named durable source on the same line as a confirmed rule. Keep examples illustrative. Here is a fictional library proposal.

> FR-1 · Proposed. A member may reserve the final available copy.
>
> Test FR-1. If approved, given one copy, when a member reserves it, then the available count falls to zero.
>
> Exception FR-1. If approved, given zero copies, when a member requests a reservation, then the library offers the waiting list.
>
> Decision FR-1. May a member reserve the last copy? Ask circulation staff whether to hold one copy for walk-ins. If so, the first test should show the waiting list instead.

Use plain paragraphs in the source, without quotation markup. Use Confirmed only for agreed behavior with a named source link. Proposed requires a conditional test and decision. Open records a question and its effect in a Decision paragraph. Leave the expected result unsettled or mark any example conditional. Split any rule that mixes these states. Do not assign an owner, launch date or implementation choice without evidence.

Change one fact in the case. Include role and account boundaries, denials, missing data, failures, repeated actions or migration reconciliation where they affect behavior. Trace changes through the outputs a user actually sees. Explain exceptions where the affected rule appears. Keep related decisions together when the same question changes several tests.

## Audit the source and the result

Run `forge document audit source.md --profile functional-specification --strict --json`. Then run `forge document check source.md --strict` and `forge document render source.md --strict` for standalone Markdown. For issuer HTML use the same audit on the HTML and check with the profile and organization. Review the full render, including tables and page breaks.

Inspect the JSON trace by ID. Errors include duplicate definitions, orphan checks, confirmed rules without named links and unconditional tests of unsettled proposals. Review prompts cover unmarked prose, missing boundary cases and scenarios without an explicit initial state, action and result. Strict mode stops on either. For existing prose, map narrative tests and tables manually before suggesting edits. Zero recognized tests means the parser could not link a test record. It says nothing about execution.

Open each cited record and verify its authority, date and scope. Compare a realistic alternative implementation against the same tests. If both pass and produce different user outcomes, record the missing decision. Include the original ask, evidence, draft status and approval boundaries in the blind review packet. Follow [coordinated review](coordinated-review.md). A passing audit cannot grant business approval.
