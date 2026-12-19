---
name: forge-functional-specification
description: Write, revise or audit functional specifications for observable product behavior, source decisions, exceptions and acceptance tests.
---

Follow the [functional specification workflow](../../docs/guides/functional-specifications.md). Use the shared profile for generation and audit. Preserve existing drafts during audit-only work. Report automated findings separately from source verification.

Before drafting disputed rules or changes to access, stored data or migration, run the private case preflight in the functional specification guide. Reuse the case file with `--cases` during audit and check. Review uncovered rules and verify the source and competing outcomes by hand.

Compare each confirmed decision’s condition with the actual test trigger. Include import details for every migration. Check both positive and negative controls for isolation and duplicate results. Verify who approved each commitment and when.
