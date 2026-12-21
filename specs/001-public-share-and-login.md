# Test Plan 001: Public surfaces of UjiCatat

- Story: `stories/001-public-share-and-login.md`
- Target: https://ujicatat.vercel.app
- Role: test-planner (step 3 of `ORCHESTRATOR.md`)
- Mode: read-only, signed-out, public surfaces only
- Status: **cycle executed, pending Human gate 3** — this plan passed
  Human gate 2, tests were generated and run twice, Patch B was applied
  at the gate, and the 2 remaining failures are the UjiCatat title bug.
  Final approval is still Juple's at Human gate 3. See "Cycle status"
  at the end of this file and `reports/001-sign-off.md`.

## Scope

In scope, mapped to the story acceptance criteria (AC):

1. Visiting the root URL while signed out redirects to the login page.
2. The login page presents the product and a GitHub sign-in option.
3. Opening a share link with an invalid or revoked token shows a clear
   unavailable message and exposes no suite or case data.
4. No public page shows edit controls or private project data.

Out of scope (per story): signing in, creating or modifying any data in
production, and any admin or owner-only page. No scenario below clicks
through the GitHub sign-in flow, uses credentials, or writes data.

## Exploration evidence (observed, not assumed)

Read-only `curl` checks against production on 2026-12-21, signed out
(no cookies sent):

| Request | Observed result |
| --- | --- |
| `GET /` | `307 Temporary Redirect`, `Location: /login?next=%2F`; following the redirect ends at `200` on `/login?next=%2F` |
| `GET /login` | `200`; title `UjiCatat`; heading `UjiCatat`; copy "A home for your test cases. Sign in with the owner's GitHub account. No public sign-ups."; link "Continue with GitHub" with `href="/api/auth/github?next=%2F"`; copy "Got a share link from the owner? Just open that link, no need to sign in here." |
| `GET /share/invalid-token-xyz` | `404`; title `Link not found · UjiCatat`; heading `Link not found`; copy "This link isn't recognized or its owner revoked it. Ask whoever shared it for a fresh link."; headers include `X-Robots-Tag: noindex, nofollow, noarchive` and `Referrer-Policy: no-referrer`; no suite/case content in the page |
| `GET /share` (no token) | `404`; hydrated title `UjiCatat` (amended at human gate, Patch B; SSR carries duplicate title tags) |
| `GET /does-not-exist-xyz` (unknown path) | `307 Temporary Redirect`, `Location: /login?next=%2Fdoes-not-exist-xyz` |

These observations ground the expected results below. If production copy
or routing changes, the affected expectation must be re-observed before
the test is healed; assertion changes are not a healer decision.

## Automation constraints (Playwright, signed-out)

- Use the repo `playwright.config.ts` (`baseURL` defaults to
  https://ujicatat.vercel.app, overridable via `TARGET_URL`).
- Every scenario runs in a fresh browser context with **no**
  `storageState`, cookies, or credentials, so each test starts signed out.
- Prefer role/text locators (`getByRole('heading', ...)`,
  `getByRole('link', { name: 'Continue with GitHub' })`) over CSS classes.
- `page.goto()` follows redirects; assert the intermediate `307` and
  `Location` with the API request context (`maxRedirects: 0`) or by
  capturing the first response, and assert the final URL in the browser.
- Never click "Continue with GitHub": that starts a sign-in flow, which
  the story puts out of scope. Assert its presence and `href` only.
- No scenario creates, edits, or deletes data; all checks are navigation
  and visibility/absence assertions, safe to run against production.

## Scenarios

### S1. Signed-out visit to root redirects to login

- Type: happy
- Acceptance criteria: AC1 (also supports AC4)
- Steps:
  1. In a fresh signed-out context, request `GET /` without following
     redirects.
  2. In the browser, navigate to `/` and let redirects complete.
- Expected result:
  - The first response is `307` with `Location: /login?next=%2F`.
  - The browser lands on `/login?next=%2F` (URL path `/login`, `next`
    parameter `/`) and the login page renders (heading `UjiCatat` visible).
  - No project, suite, or case data is shown at any point.

### S2. Login page presents the product and GitHub sign-in

- Type: happy
- Acceptance criteria: AC2
- Steps:
  1. Navigate directly to `/login` signed out.
  2. Read the page title, main heading, and introductory copy.
  3. Locate the sign-in option.
- Expected result:
  - Response status is `200`; page title is `UjiCatat`.
  - Heading `UjiCatat` is visible, with copy presenting the product as
    "A home for your test cases" and stating sign-in uses the owner's
    GitHub account with "No public sign-ups."
  - A visible link named "Continue with GitHub" is present.

### S3. GitHub sign-in link targets the auth entry point, without signing in

- Type: edge
- Acceptance criteria: AC2, AC4
- Steps:
  1. Navigate to `/login?next=%2F` signed out (the URL the root redirect
     produces).
  2. Inspect the "Continue with GitHub" link's `href` without clicking it.
  3. Check the page for any credential or sign-up form.
- Expected result:
  - The link `href` is `/api/auth/github?next=%2F`, preserving the `next`
    destination.
  - The share-link guidance is visible: "Got a share link from the
    owner? Just open that link, no need to sign in here."
  - There is no username/password field and no sign-up control; GitHub is
    the only sign-in option presented.

### S4. Invalid share token shows a clear unavailable message

- Type: negative
- Acceptance criteria: AC3, AC4
- Steps:
  1. Navigate to `/share/invalid-token-xyz` signed out.
  2. Read the status, title, heading, and message.
  3. Scan the rendered page for suite/case content and controls.
- Expected result:
  - Response status is `404`; page title is `Link not found · UjiCatat`.
  - Heading `Link not found` is visible with the message "This link
    isn't recognized or its owner revoked it. Ask whoever shared it for
    a fresh link."
  - No suite names, case titles, lists, or tables of project data are
    rendered, and no edit controls are present.

### S5. A second, differently shaped invalid token gets the same unavailable response

- Type: negative
- Acceptance criteria: AC3, AC4
- Steps:
  1. Navigate to `/share/revoked-token-xyz` signed out (a token that was
     never issued, standing in for the revoked case; see assumptions).
  2. Compare status, heading, and message with S4.
- Expected result:
  - Response status is `404` with the same `Link not found` heading and
    the same unavailable message as S4.
  - The response does not distinguish "never existed" from "revoked":
    both wordings are covered by the single message, and no suite or
    case data is exposed either way.

### S6. Share path without a token does not expose anything

- Type: edge
- Acceptance criteria: AC3, AC4
- Steps:
  1. Navigate to `/share` signed out.
  2. Read the status and page content.
- Expected result:
  - Response status is `404` (generic not-found page,
    `404: This page could not be found.`).
  - No suite/case data, project data, or edit controls are shown; the
    visitor is not silently signed in or redirected into the app.

### S7. Unknown path while signed out redirects to login with a return target

- Type: edge
- Acceptance criteria: AC1, AC4
- Steps:
  1. In a fresh signed-out context, request `GET /does-not-exist-xyz`
     without following redirects.
  2. In the browser, navigate to `/does-not-exist-xyz`.
- Expected result:
  - The first response is `307` with
    `Location: /login?next=%2Fdoes-not-exist-xyz`.
  - The browser lands on the login page; the unknown path reveals no
    private content and no error detail beyond the login presentation.

### S8. Public pages expose no edit controls or private project data

- Type: negative
- Acceptance criteria: AC4 (across AC2 and AC3 surfaces)
- Steps:
  1. Navigate to `/login` signed out; enumerate all visible links,
     buttons, and form inputs.
  2. Navigate to `/share/invalid-token-xyz` signed out; enumerate all
     visible links, buttons, and form inputs again.
  3. On both pages, search visible text for private-data indicators
     (project/suite/case listings) and mutating actions.
- Expected result:
  - On `/login`, the only action is the "Continue with GitHub" link;
    there are no inputs and no create/edit/delete/save controls.
  - On the invalid share page, there are no action controls at all
    beyond the unavailable message.
  - Neither page lists projects, suites, or cases, and neither offers
    any way to modify data while signed out.

## Traceability

| Acceptance criterion | Scenarios |
| --- | --- |
| AC1 root redirects to login | S1, S7 |
| AC2 login presents product + GitHub option | S2, S3 |
| AC3 invalid/revoked share token unavailable, no data | S4, S5, S6 |
| AC4 no edit controls or private data on public pages | S1, S3, S4, S5, S6, S7, S8 |

Scenario mix: 8 total — 2 happy (S1, S2), 3 edge (S3, S6, S7),
3 negative (S4, S5, S8).

## Assumptions and gaps (flagged, not silently covered)

- **No valid share token was provided**, so the valid-share happy path is
  not planned here. The story's AC3 only requires the invalid/revoked
  behaviour; if the PO wants valid-share coverage, that needs an
  owner-issued link and a scope decision at the gate.
- **A truly revoked token cannot be produced read-only.** S5 uses a
  never-issued token as a proxy and asserts the unavailable response is
  identical, which matches the observed copy covering both cases in one
  message. Verifying a real revoke cycle would require creating and
  revoking a link, which the story forbids in this cycle.
- **GitHub sign-in is asserted by presence and `href` only.** Clicking
  through would start an external auth flow and is out of scope; whether
  GitHub accepts the request is therefore unverified by this plan.
- **Exact copy is asserted as observed on 2026-12-21.** If the owner
  changes login or share copy, S2–S5 expectations must be updated from
  fresh observation, not healed by weakening assertions.
- **"No private data" is asserted via observable proxies** (no listings,
  no controls, only the expected public copy), since the planner has no
  inventory of private project/suite/case names to search for — and must
  not obtain one from owner-only surfaces.

## Human gate 2

Per `ORCHESTRATOR.md`, a human must approve this test plan before the
test-generator writes any Playwright tests. Decisions needed at the gate:

1. Approve the 8 scenarios and their AC mapping as the generation scope.
2. Accept the S5 proxy for the revoked-token case, or provide a
   disposable revoked link if a real one must be exercised.
3. Confirm the valid-share happy path stays out of this cycle, or add it
   with an owner-issued share link.
4. Confirm asserting the GitHub link without clicking it is sufficient
   for AC2 in this demo cycle.

## Cycle status (final, 2026-12-21)

This plan was approved at Human gate 2 and executed. Recorded here so
the spec does not read as still awaiting approval:

- Tests generated: `tests/001-public-share-and-login.spec.ts`, 8 tests
  (S1 to S8) as planned.
- Run 1 (generator): **5 passed, 3 failed** (S4, S5, S6), 31.6s. All
  three failures were title-only; expected titles came from the
  server-rendered HTML observed above, hydrated browser titles
  differed. Evidence: `evidence/generator-run.txt`.
- Healer diagnosis: S4/S5 are an app title inconsistency (heading
  "Link not found", hydrated title "Shared UjiCatat document"),
  test-side heal rejected; S6 was a spec-from-SSR error (duplicate
  `<title>` tags), Patch B amended spec and test to expect the
  hydrated title `UjiCatat`. See `reports/001-healer-proposal.md`.
- Patch B was applied at the human gate as a proxy decision.
- Rerun after Patch B: **6 passed, 2 failed**, 26.2s. The 2 remaining
  failures (S4, S5) are the UjiCatat title bug on invalid share links,
  deliberately not healed away; the tests pass unchanged once the app
  metadata is fixed. Evidence: `evidence/run-results.json`.
- **Human gate 3 is pending Juple**: confirm or overturn the proxy
  heal decisions, decide fix-now or accept-known-failing for the title
  bug, and approve the sign-off for merge or publish. Full report:
  `reports/001-sign-off.md`.
