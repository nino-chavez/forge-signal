<!-- forge-document: vendor-selection -->
# Which archive service should we pilot?

The archive team needs to choose a recovery service. A slow restore could leave 20 editors without access to their files.

## Recommendation

We recommend a replay test before we choose a supplier. The two fictional quotes differ by $240 a year, but we still need to verify the recovery time.

## What would change the choice

Both quotes cover 20 editors, 12 months and the same storage limit. If both pass the recovery test, use the lower year-one cost. If only one passes, confirm its total cost fits the budget before proceeding.

## Next steps

Ask the service owner to confirm the recovery target before the pilot. The owner and timing below are proposals.

---

# Compare both offers

These training figures come from fictional records. The example.org links demonstrate citation placement and do not verify real products.

| Criterion | Cedar | Bay |
|---|---|---|
| Annual price | [$1,440 per year](https://example.org/cedar-quote) | [$1,680 per year](https://example.org/bay-quote) |
| Export | [CSV included](https://example.org/cedar-spec) | Open. Ask Bay for a sample export. |
| Recovery time | Open. Test a 100-file restore. | Open. Test a 100-file restore. |

## Questions for the vendors

Which plan includes recovery support? Can the operator restore an archive without vendor assistance?

## Year-one cost

Cedar quotes $120 per month for 12 months. Bay quotes $1,680 for the year. The difference is $1,680 minus $1,440, or $240 before onboarding.

---

# Test a restore

Use the same synthetic archive and account permissions for each pilot.

## Acceptance checks

Restore all 100 files, verify their checksums and record elapsed time. Retain the logs. Keep missing results open and request the logs.

## Risks

| Risk | Impact | Mitigation | Proposed owner | Checkpoint |
|---|---|---|---|---|
| If restore access requires an admin | Editors wait for support | Run the test as an editor | Service lead | Before pilot approval |

## How to decide

Agree on a time limit before the test. A measured miss requires an expected value, an observed value and a log. If neither qualifies, defer the purchase.
