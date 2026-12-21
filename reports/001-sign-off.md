# Story 001: Sign-off report

- Story: `stories/001-public-share-and-login.md` (public surfaces of UjiCatat)
- Target: https://ujicatat.vercel.app, signed out, read-only
- Date of runs: 2026-12-21
- Role: sign-off-reporter (step 6 of `ORCHESTRATOR.md`)
- Status: **pending Human gate 3.** Juple's final approval is still
  required before merge or publish. This report is not a final sign-off.

## Verdict in one paragraph

The cycle ran end to end: intake and QA review, test plan, generated
Playwright tests executed against production, healer diagnosis of the
failures, one accepted heal, one rejected heal, and a rerun. The rerun
result is **6 passed, 2 failed** out of 8 tests. The 2 remaining failures
(S4, S5) are a real, low-severity app title inconsistency on invalid
share links, deliberately not healed away in the tests. Everything else
in scope passed. Nothing was signed into, created, modified, or deleted
in production at any point.

## Who produced what

| Agent | Output | What it contains |
| --- | --- | --- |
| story-intake + qa-reviewer | `reports/001-intake-and-review.md` | Restated scope and the 4 acceptance criteria; 10 gaps (G1 to G10), 11 exact questions for the PO, risks, and the Human gate 1 record: gaps accepted for the demo under explicit assumptions A1 to A7, questions recorded rather than answered. Read-only `curl` observations grounded the review (root `307` to `/login?next=%2F`, login `200`). |
| test-planner | `specs/001-public-share-and-login.md` | 8 scenarios (S1 to S8: 2 happy, 3 edge, 3 negative) mapped to AC1 to AC4, grounded in read-only exploration of `/`, `/login`, `/share/invalid-token-xyz`, `/share`, and an unknown path. Assumptions and gaps flagged in the plan itself (no valid share token, revoked case proxied, GitHub link asserted but never clicked). |
| test-generator | `tests/001-public-share-and-login.spec.ts`, `evidence/generator-run.txt`, `evidence/login-page.png` | Playwright tests generated from the spec and executed signed out against production. Run 1 result below. Assertions were not changed to match observed titles; the mismatch was handed to the healer and the human gate instead. |
| test-healer | `reports/001-healer-proposal.md` | Diagnosis of the 3 failures (all title-only, no locator drift), re-verification against production (SSR HTML via `curl` plus hydrated browser title), Patch A and Patch B proposals with exact diffs, a bug report draft (severity Low), and a separate deliberate locator-healing demonstration. No test file was modified by the healer. |
| orchestrator (human gate, proxy decision) | Patch B applied to the test and spec; rerun executed; `evidence/run-results.json` | Accepted Patch B, rejected the test-side heal for S4/S5, applied Patch B, and reran the suite. This was a proxy decision at the gate; Juple's final approval is still pending at Human gate 3. |
| sign-off-reporter | this report, `docs/demo-cycle.md` | Cycle summary with real numbers, heal outcomes, evidence links, and limitations. |

## Results (real numbers, from the runs)

### Run 1 (generator)

- **5 passed, 3 failed** (S4, S5, S6), Playwright duration **31.6s**,
  wall time 33s, 1 worker, Chromium headless shell.
- Passed: S1 (root redirects to login), S2 (login presents product and
  GitHub sign-in), S3 (GitHub link `href` targets the auth entry point,
  not clicked), S7 (unknown path redirects to login with return target),
  S8 (no edit controls or private project data on the public pages
  checked).
- Failed, all on title assertions only; status, heading, and message
  were correct in each case:
  - S4 `/share/invalid-token-xyz`: expected title
    `Link not found · UjiCatat`, hydrated browser title
    `Shared UjiCatat document`.
  - S5 `/share/revoked-token-xyz`: same expected and received titles.
  - S6 `/share`: expected title `404: This page could not be found.`,
    hydrated browser title `UjiCatat`.
- Evidence: [evidence/generator-run.txt](../evidence/generator-run.txt),
  [evidence/login-page.png](../evidence/login-page.png) (signed-out login
  page, captured by S2),
  [evidence/invalid-share-link.png](../evidence/invalid-share-link.png)
  (invalid share link page: "Link not found" heading and unavailable
  message, no data exposed; captured read-only, signed out, status
  `404`, hydrated title `Shared UjiCatat document`, the S4/S5 bug).

### Heal decisions

- **S4/S5 test-side heal: rejected.** Changing the expected title to
  `Shared UjiCatat document` would bless a contradiction: the page
  heading says "Link not found" with a clear unavailable message and
  status `404`, while the hydrated document title claims a shared
  document loaded. The SSR HTML already carries the correct title
  (`Link not found · UjiCatat`); the title changes after hydration.
  This is classified as an app title inconsistency, bug draft severity
  **Low** (no data exposed, on-page message clear; impact is a
  misleading tab, history, and screen-reader title). The tests stay
  unchanged and will pass as-is once the app metadata is fixed; that
  rerun is the proof. Full draft:
  [reports/001-healer-proposal.md](001-healer-proposal.md).
- **S6 Patch B spec amendment: accepted and applied.** The SSR HTML for
  `/share` carries two `<title>` tags (the generic
  `404: This page could not be found.` and the app title `UjiCatat`);
  the hydrated browser title is `UjiCatat`, which does not contradict
  the 404 page content. Spec and test were amended to expect the
  hydrated title `UjiCatat`. The duplicate title tags remain an app
  hygiene note, separate from this decision.
- Decision provenance: the orchestrator applied Patch B at the human
  gate as a **proxy decision**. Juple's final approval is pending at
  Human gate 3, so both heal outcomes above are recorded but not yet
  finally approved by him.

### Rerun (after Patch B)

- **6 passed, 2 failed** (S4 and S5, the title bug above), duration
  **26.2s** (`evidence/run-results.json` records 26210.862 ms, 6
  expected passes, 2 unexpected failures, 0 skipped, 0 flaky).
- S6 now passes with the amended expectation. S4 and S5 still fail on
  the same title assertion, as intended: the bug is in the app, not
  the tests, and it remains open.
- Evidence: [evidence/run-results.json](../evidence/run-results.json).

### Locator healing demonstration (separate from the real failures)

None of S4 to S6 involved locator drift, so the healer demonstrated
locator healing separately on the production login page, read-only:

- Deliberately broken locator
  `page.getByRole("button", { name: "Continue with GitHub" })`:
  `count=0`, waiting for visibility timed out (3000ms timeout set for
  the demo). The control is a link, not a button.
- Healed locator
  `page.getByRole("link", { name: "Continue with GitHub" })`:
  `count=1`, visible, `href=/api/auth/github?next=%2F`, matching what
  S3 asserts.
- This was a demonstration with a deliberately broken locator, not a
  failure that occurred in the suite. No suite locator needed healing
  in this cycle.

## Acceptance criteria coverage

| Criterion | Scenarios | Outcome |
| --- | --- | --- |
| AC1 root redirects to login while signed out | S1, S7 | Passed in both runs |
| AC2 login presents the product and a GitHub sign-in option | S2, S3 | Passed in both runs (link asserted by presence and `href`, never clicked) |
| AC3 invalid or revoked share token shows a clear unavailable message, no suite or case data | S4, S5, S6 | S6 passed after Patch B. S4/S5: status `404`, heading, and message correct, no data exposed, but the hydrated title contradicts the page, so both tests fail until the app title is fixed |
| AC4 no public page shows edit controls or private project data | S1, S3, S4, S5, S6, S7, S8 | Passed on the enumerated public pages checked (see limitations: this is a sampling, not proof over every possible page) |

## Limitations (honest scope of this cycle)

- **Read-only and signed out only.** No sign-in was attempted, no
  credentials were used, and no data was created, modified, or deleted
  in production. Signed-in behaviour is entirely untested here.
- **No valid share link was tested.** No owner-issued share token was
  provided, so the valid-share happy path is out of this cycle.
- **The revoked-token case is a proxy.** S5 uses a never-issued token
  (`/share/revoked-token-xyz`) and asserts the unavailable response is
  identical to S4. A real create-then-revoke cycle was not exercised,
  because that would require creating data, which the story forbids in
  this cycle.
- **"No private data" is asserted via observable proxies.** The tests
  check for absence of project, suite, and case listings and of
  mutating controls on the enumerated public pages (`/`, `/login`,
  invalid share link, `/share`, one unknown path). There was no canary
  private name to search for, and the page set was enumerated by the
  plan, not proven exhaustive. A green run must not be read as "no
  public page can ever leak".
- **Gate 1 questions were accepted as assumptions, not answered.** The
  11 PO questions in the intake report (exact share format contract,
  redirect contract, copy oracles, viewport and accessibility scope,
  and others) remain open; the cycle proceeded under assumptions A1 to
  A7 recorded there.
- **Exact copy is asserted as observed on 2026-12-21.** If production
  copy changes, the affected expectations must be re-observed at a
  human gate, not healed by weakening assertions.
- **The GitHub sign-in flow itself is unverified.** Only the link's
  presence, label, and `href` were asserted; whether GitHub accepts
  the request was not tested.
- **One browser engine, one run each.** Both runs used Chromium
  headless shell with 1 worker against production. No other browser,
  viewport, or network condition was measured in this cycle, and no
  timing figure here should be read as a performance benchmark: the
  durations include production network time and, for failing tests,
  assertion timeouts.
- **The S4/S5 bug is still open.** Until the app metadata fix lands,
  the suite result for this story is 6 passed, 2 failed, not green.

## Human gate 3 (pending)

Juple's final approval is required before merge or publish. Decisions
for the gate:

1. Confirm or overturn the proxy heal decisions: reject the S4/S5
   test-side heal (file the Low-severity title bug instead) and accept
   the Patch B spec amendment for S6.
2. Decide whether the title bug gets fixed in the app now, with S4/S5
   rerun unchanged as proof, or is accepted as known-failing for now.
3. Approve this sign-off report and `docs/demo-cycle.md` for merge or
   publish, or request changes.

Until then: status is **pending gate 3**, suite result stands at
6 passed, 2 failed, and no claim of a green cycle is made.
