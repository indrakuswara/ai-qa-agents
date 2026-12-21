# Healer Proposal 001: Public share and login (S4, S5, S6)

- Role: test-healer (step 5 of `ORCHESTRATOR.md`)
- Input: `evidence/generator-run.txt` (5 passed, 3 failed),
  `tests/001-public-share-and-login.spec.ts`,
  `specs/001-public-share-and-login.md`
- Target: https://ujicatat.vercel.app, signed out, read-only
- Status: **proposals only, awaiting human gate.** No test file was
  modified by the healer. Per `agents/test-healer.md`, the healer may
  never change an assertion; every patch below needs a human to accept
  or reject it, and the outcome should be recorded either way.

## Summary

All three failures are title-only. No locator drifted: the role/text
locators in S4-S6 were never the problem (in S4/S5 the title assertion
runs before the heading assertion, and S8 passed against the same
invalid-share surface; the healer re-verified the headings/message live,
see "Re-verification" below). The common root cause is that the spec's
expected titles came from the planner's `curl` observation of the
server-rendered (SSR) HTML, while the browser title after hydration is
different. What differs per failure is whether that hydrated title is
merely different (S6) or actively contradicts the page content (S4, S5).

| Test | Expected title (spec, from SSR) | Hydrated browser title | Classification | Healer recommendation |
| --- | --- | --- | --- | --- |
| S4 `/share/invalid-token-xyz` | `Link not found · UjiCatat` | `Shared UjiCatat document` | App inconsistency (surfaced via spec-from-SSR) | Do **not** heal the test. Fix app metadata; test stays as-is. Bug report draft below. |
| S5 `/share/revoked-token-xyz` | `Link not found · UjiCatat` | `Shared UjiCatat document` | App inconsistency (surfaced via spec-from-SSR) | Same as S4. Note: S5's title assertion was a generator extrapolation; the spec text for S5 does not name a title. |
| S6 `/share` | `404: This page could not be found.` | `UjiCatat` | Spec-from-SSR (duplicate `<title>` tags in SSR HTML) | Amend spec + test title to `UjiCatat` (human gate), or fix the duplicate title in the app and keep the test. |

## Re-verification by the healer (2026-12-21)

Read-only, signed out, against production:

- SSR HTML via `curl`:
  - `GET /share/invalid-token-xyz` carries one title tag:
    `<title>Link not found · UjiCatat</title>` — this is what the
    planner observed and what the spec asserts.
  - `GET /share` carries **two** title tags:
    `<title>404: This page could not be found.</title>` followed by
    `<title>UjiCatat</title>`. The planner recorded the first one.
- Hydrated browser (headless Chromium, same runner setup as the
  generator run, including the local no-auth CONNECT forwarder for the
  sandbox proxy; scratch script kept outside the repo):
  - `/share/invalid-token-xyz`: status `404`, `document.title` =
    `Shared UjiCatat document`, heading `Link not found`, unavailable
    message visible.
  - `/share`: status `404`, `document.title` = `UjiCatat`, headings
    `404` and `This page could not be found.`

So the generator-run results reproduce exactly, and in every case the
status, heading, and message are correct; only the hydrated title
diverges from the SSR-derived expectation.

## Diagnosis per failure

### S4 — invalid share token (`tests/...spec.ts:131`)

```text
Expected: "Link not found · UjiCatat"
Received: "Shared UjiCatat document"
```

- **Classification: app inconsistency**, exposed by a spec-from-SSR
  expectation. Not locator drift (no locator involved; heading and
  message verified live).
- The SSR HTML already says `Link not found · UjiCatat`, i.e. the
  server knows the link is invalid and titles it correctly. After
  hydration the title becomes `Shared UjiCatat document` — the title a
  *valid* shared document would carry — while the heading on the same
  page says `Link not found`. Title and content contradict each other.
- Healing the test to expect `Shared UjiCatat document` would bless
  that contradiction and delete the only check that would catch it.
  AC3 asks for a "clear unavailable message"; a browser tab / history /
  screen-reader announcement saying "Shared UjiCatat document" works
  against that. This is an app metadata bug, not a test bug.

### S5 — second invalid token (`tests/...spec.ts:149`)

Identical failure and classification to S4; same surface, same hydrated
title, same correct heading/message. One extra note for the gate: the
spec's S5 expected result names status, heading, and message but **not**
a title — the generator copied S4's title assertion into S5. That
extrapolation is reasonable (S5 asserts the response is the same as S4),
but it is still an assertion the spec did not literally state, which is
another reason the human, not the healer, decides its fate. If the app
metadata is fixed (S4 recommendation), S5 passes unchanged either way.

### S6 — share path without token (`tests/...spec.ts:165`)

```text
Expected: "404: This page could not be found."
Received: "UjiCatat"
```

- **Classification: spec-from-SSR.** The SSR HTML for `/share` contains
  two `<title>` tags (generic Next.js 404 title, then the app title
  `UjiCatat`); after hydration the browser title is `UjiCatat`. The
  planner's curl recorded the first tag, the browser ends up with the
  second.
- Unlike S4/S5, the hydrated title does not contradict the page: status
  is `404`, headings are `404` / `This page could not be found.`, and
  `UjiCatat` is a neutral app title. Nothing about AC3/AC4 (no data, no
  controls, no silent sign-in) depends on the generic framework 404
  title. The duplicate `<title>` tags are an app hygiene issue worth a
  note, but they do not mislead the visitor.
- Either resolution is defensible; the healer recommends amending the
  spec/test to the observed hydrated title (Patch B), because the
  generic framework title is not part of the acceptance criteria. If
  the human prefers the app to emit a single correct 404 title, Patch B
  is rejected and the test stays as the regression check for that fix.

## Proposed patches (exact diffs, none applied)

### Patch A (S4 + S5) — preferred: no test change, fix app metadata

The test file is left exactly as generated. The fix belongs in the app:
the share route's metadata must resolve to the not-found title when the
token is invalid/revoked, so the hydrated title matches the SSR title
(`Link not found · UjiCatat`) instead of falling back to the valid-share
title (`Shared UjiCatat document`). The healer does not patch app code
in this workflow; the bug report draft below is the hand-off. After the
app fix, S4 and S5 should pass unchanged — that rerun is the proof.

For completeness, the test-side alternative the healer recommends
**against** (only valid if the human explicitly accepts
`Shared UjiCatat document` as the intended title for invalid links and
amends the spec's S4 expected result accordingly):

```diff
--- a/tests/001-public-share-and-login.spec.ts
+++ b/tests/001-public-share-and-login.spec.ts
@@ -128,7 +128,7 @@ test.describe("001 public share and login (signed out, read-only)", () => {
   }) => {
     const response = await page.goto("/share/invalid-token-xyz");
     expect(response?.status()).toBe(404);
-    await expect(page).toHaveTitle("Link not found · UjiCatat");
+    await expect(page).toHaveTitle("Shared UjiCatat document");
     await expect(
       page.getByRole("heading", { name: "Link not found" }),
     ).toBeVisible();
@@ -146,7 +146,7 @@ test.describe("001 public share and login (signed out, read-only)", () => {
     // the response must not distinguish "never existed" from "revoked".
     const response = await page.goto("/share/revoked-token-xyz");
     expect(response?.status()).toBe(404);
-    await expect(page).toHaveTitle("Link not found · UjiCatat");
+    await expect(page).toHaveTitle("Shared UjiCatat document");
     await expect(
       page.getByRole("heading", { name: "Link not found" }),
     ).toBeVisible();
```

Healer verdict on this diff: **reject.** It converts a real
title/content inconsistency into expected behaviour.

### Patch B (S6) — amend spec + test to the hydrated title

Test diff (assertion change, human gate decides):

```diff
--- a/tests/001-public-share-and-login.spec.ts
+++ b/tests/001-public-share-and-login.spec.ts
@@ -162,7 +162,7 @@ test.describe("001 public share and login (signed out, read-only)", () => {
   }) => {
     const response = await page.goto("/share");
     expect(response?.status()).toBe(404);
-    await expect(page).toHaveTitle("404: This page could not be found.");
+    await expect(page).toHaveTitle("UjiCatat");
     await expect(
       page.getByRole("heading", { name: "This page could not be found." }),
     ).toBeVisible();
```

Matching spec amendment in `specs/001-public-share-and-login.md`, S6
expected result (so spec and test stay in sync):

```diff
 - Expected result:
-  - Response status is `404` (generic not-found page,
-    `404: This page could not be found.`).
+  - Response status is `404` (generic not-found page; hydrated browser
+    title `UjiCatat` — the SSR HTML carries both the generic
+    `404: This page could not be found.` title tag and the app title,
+    and the browser ends up with the app title).
```

Alternative if the human rejects Patch B: keep the test as-is and fix
the app to emit a single `<title>` for `/share` (the generic 404 title),
then rerun S6 unchanged as proof. Either way, the duplicate title tags
should be cleaned up in the app when convenient; that cleanup is
independent of which way the gate decides Patch B, but if the cleanup
changes the hydrated title, S6's expectation must be re-observed at a
gate, not silently healed.

## Bug report draft: share-link title inconsistency

**Title:** Invalid/revoked share link page is titled "Shared UjiCatat
document" while the page says "Link not found"

**Environment:** Production https://ujicatat.vercel.app, signed out,
observed 2026-12-21 in headless Chromium (Playwright) and via `curl`
for the SSR HTML. Affects any invalid share token, e.g.
`/share/invalid-token-xyz` and `/share/revoked-token-xyz`.

**Steps to reproduce:**

1. Sign out (or use a fresh browser profile).
2. Open `https://ujicatat.vercel.app/share/invalid-token-xyz`.
3. Read the page heading and the browser tab title.

**Expected:** Heading "Link not found" with the message "This link
isn't recognized or its owner revoked it…", and a matching document
title — the SSR HTML already sends `Link not found · UjiCatat`.

**Actual:** Heading and message are correct and the response status is
`404`, but after hydration the document title is
`Shared UjiCatat document`, as if a valid shared document had loaded.
The tab, browser history, and assistive-technology page announcement
therefore claim a shared document exists on a page that says the link
is not found.

**Severity:** Low. No data is exposed and the on-page message is clear;
the impact is a misleading tab/history/screen-reader title on an error
page. Worth fixing with the share route's metadata so the invalid-token
title survives hydration; the existing S4/S5 tests already assert the
correct title and will pass unchanged once fixed.

Related minor note (same metadata area, separate from this bug):
`GET /share` SSR HTML contains two `<title>` tags
(`404: This page could not be found.` and `UjiCatat`); the hydrated
title is `UjiCatat`. Harmless to visitors, but the duplicate should be
removed.

## Locator healing demonstration

None of S4-S6 involved locator drift, so this demo is separate: it
takes a passing locator from S2/S3, breaks it deliberately, and shows
the healed form matching the live page. Run read-only against
production `/login` on 2026-12-21 (headless Chromium, scratch script
outside the repo; the test file was not touched).

- Original (passing in S2/S3):
  `page.getByRole("link", { name: "Continue with GitHub" })`
- Deliberately broken variant (wrong role — the control is a link, not
  a button):
  `page.getByRole("button", { name: "Continue with GitHub" })`
  - Observed failure: `count=0`; waiting for it to become visible
    fails with `locator.waitFor: Timeout 3000ms exceeded.` (3s timeout
    set for the demo; in the suite this surfaces as a `toBeVisible()`
    timeout failure, the classic locator-drift signature: element
    exists on the page, locator matches nothing).
- Proposed healed locator:
  `page.getByRole("link", { name: "Continue with GitHub" })`
  - Live-page check: **matches** — `count=1`, visible, and
    `href=/api/auth/github?next=%2F`, exactly as S3 asserts.

Diagnosis pattern this demonstrates: when a locator matches zero
elements but the control is visibly present, suspect role/name drift in
the locator before suspecting the app; heal by re-observing the live
accessibility role/name, then propose — a human still accepts the
patch. In this cycle no such heal was needed for the real failures.

## What the human gate must decide

1. S4/S5: accept Patch A (app metadata fix, tests unchanged, bug report
   above filed) — healer recommendation — or explicitly accept
   `Shared UjiCatat document` as intended and take the rejected diff.
2. S6: accept Patch B (spec + test title becomes `UjiCatat`) — healer
   recommendation — or keep the generic-404 title assertion and fix
   the duplicate `<title>` in the app instead.
3. After whichever fixes land, rerun the full S1-S8 suite; the healer
   proposals are only proven by a green rerun, not by this document.
