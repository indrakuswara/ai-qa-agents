# Orchestrator rules

Runtime-neutral. The orchestrator is the main session (Muse in the
reference run; any agent runtime that can spawn subagents or run steps
sequentially can fill this role).

## Order

1. story-intake: read the story file, restate scope and acceptance.
2. qa-reviewer: gaps, ambiguities, questions for the PO.
   **Human gate 1**: human answers or accepts the gaps.
3. test-planner: explore the target app read-only, write spec.
   **Human gate 2**: human approves the test plan.
4. test-generator: write Playwright tests from the spec, run them.
5. test-healer: only if a test fails. Diagnose, propose a patch.
   Assertion changes are forbidden. Heal events are recorded.
6. sign-off-reporter: report with real results and evidence.
   **Human gate 3**: human approves before merge or publish.

## Rules

- Read-only against production unless the story explicitly allows
  uniquely marked test data with guaranteed cleanup.
- Never invent numbers. Every figure in a report comes from a run.
- A generated test is not a passing test. Execution evidence decides.
- Healer patches are proposals. A human accepts or rejects each one,
  and the outcome is recorded either way.
- Private or admin surfaces of the target app are out of scope for
  public evidence.
