# Cross-document check

A statement of work and a delivery plan can each read well on their own and
still disagree: a different fee, a phase with other weeks, a phase renamed in
one file only. The cross-document check reads a package of documents as one set
and reports where they disagree. It runs offline and calls no model.

## What it checks

You declare what must agree in a `document-set.json`. The check then looks for:

- **Facts** (`XD-FACT`, blocks): a declared fact with more than one value
  across the set, a value that differs from the declared one, or a fact missing
  from a document that must state it. A keyed fact, such as each phase's weeks,
  warns when one document states a key that another omits.
- **Terms** (`XD-TERM`, warns): a retired or banned variant of a declared term.
- **Links** (`XD-LINK`, blocks): a relative link to a file or heading in the
  set that does not exist.

A fact whose pattern matches nothing warns, so a broken pattern cannot pass
silently. The output lists how many times each fact matched.

## Declare the set

Keep the set file beside the documents. Client work stays out of git.

```json
{
  "documents": ["sow.md", "delivery-plan.md"],
  "facts": [
    {
      "name": "total fee",
      "pattern": "(?:\\|\\s*\\*\\*Total\\*\\*\\s*\\|.*|[Tt]otal estimated fee of )\\*{0,2}\\$(?<value>\\d{3},\\d{3})",
      "required_in": ["sow.md", "delivery-plan.md"]
    },
    {
      "name": "phase weeks",
      "pattern": "(?<key>Foundation|Build|Pilot)\\W+(?<value>Weeks \\d+-\\d+)"
    }
  ],
  "terms": [{ "use": "Integration & Testing", "not": ["Measurement & Integration"] }]
}
```

- `pattern` is a JavaScript regular expression. The `value` group is the fact;
  an optional `key` group splits one pattern into several facts.
- Anchor each pattern to its label. A bare `\$\d{3},\d{3}` also matches every
  role subtotal and line item, and the check will report them as disagreements.
- `expected` pins the value. For a keyed fact, use an object keyed as the
  document writes the key, such as `{"Foundation": "Weeks 1-2"}`. A pinned
  key that no document states warns.
- `log` names the decision log. It defaults to `cross-document-review.md`
  beside the set file.

## Run it

```bash
npm run docs:cross-check -- --set=projects/<client>/document-set.json
```

- `--json` prints the result as JSON.
- `--strict` exits 1 on warnings as well as blocks.
- `--brief` prints the prompt for the judged review, described below.

## The judged half

The mechanical pass cannot see a commitment with no owner, an assumption one
document rules out, or two names for one thing. `--brief` prints a prompt for
that review. It lists the documents and the findings already raised. Give the
prompt to a model from a different family than the one that drafted the
documents, where you can; a reviewer from the same family tends to share the
drafter's blind spots.

## Decide every finding

Record each finding in the log as a table row:

```markdown
| Finding | State | Rationale |
|---|---|---|
| XD-FACT total fee = 120,000 / 125,000 | scoped-in | Plan table corrected to the SOW figure |
| XD-JUDGED fee-basis | open | SOW says time and materials; plan says fixed fee |
```

- A fact finding's key names the values in conflict. A decision covers that
  conflict only: if a third value appears later, it is a new finding.
- `deferred` or `wontfix` with a rationale lowers the finding to INFO.
- `scoped-in` means fixed. If the finding is still present, it keeps its
  severity and says so.
- An `open` judged finding blocks.

The log uses the same states as Blueprint's `cross-document-reviewer`.

## Self-test

```bash
node tools/lib/cross-document-check.mjs --selftest
```
