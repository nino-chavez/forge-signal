# Functional specifications

Use this workflow for behavior that product, engineering and QA need to agree on and test. Use a technical specification for protocol details and an ADR for an architecture choice. Preserve an explicitly requested medium.

## Start with a real case

Run `forge format select brief.json` with intent `specify`. Use `forge document plan auto --brief brief.json`. For an issuer with a kit, supply `--organization` and follow its HTML template and print instructions. For standalone Markdown run `forge document plan functional-specification --template` and fill the skeleton. Keep one editable source. Group related rules under meaningful headings. The two-page starter suits a small feature. Use the issuer workflow for a longer document.

Read the original request, latest changes, applicable decisions and ticket comments. Explain who does what, under which conditions, what changes and what remains outside scope. Define unfamiliar terms where they first appear. Separate existing behavior from the requested change. A ticket comment reporting a trial does not establish acceptance.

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
