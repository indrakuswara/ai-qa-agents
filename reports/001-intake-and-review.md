# Story 001 — Intake and QA review

Target: https://ujicatat.vercel.app (UjiCatat public surfaces)
Mode: read-only demo. No credentials, no data created or modified.
Sources: `stories/001-public-share-and-login.md`, `ORCHESTRATOR.md`,
`agents/story-intake.md`, `agents/qa-reviewer.md`, plus the read-only
`curl` checks recorded under "Observed" below. Nothing else about the
app is assumed known.

## 1. Intake summary (story-intake)

### Scope

As a visitor without an account, the public surfaces of UjiCatat should
behave predictably, so shared links and the sign-in entry point never
leak private data or dead-end the visitor.

In scope, exactly as written:

- The root URL visited while signed out.
- The login page: product presentation and a GitHub sign-in option.
- A share link carrying an invalid or revoked token.
- Public pages in general, with respect to edit controls and private
  project data.

### Acceptance criteria (restated verbatim in substance)

1. Visiting the root URL while signed out redirects to the login page.
2. The login page presents the product and a GitHub sign-in option.
3. Opening a share link with an invalid or revoked token shows a clear
   unavailable message and exposes no suite or case data.
4. No public page shows edit controls or private project data.

### Out of scope (explicit in the story)

- Signing in — no credentials in the demo cycle.
- Creating or modifying any data in production.
- Admin or owner-only pages.

Per `ORCHESTRATOR.md`, private/admin surfaces are also out of scope for
public evidence, and production access stays read-only because this
story does not authorise marked test data with cleanup.

### Observed (read-only checks, 2026-12-21)

These are observations to ground the review, not test results. A
generated or planned test is not a passing test.

- `curl -I https://ujicatat.vercel.app/` → `307 Temporary Redirect`,
  `Location: /login?next=%2F`.
- Following redirects from `/` lands on
  `https://ujicatat.vercel.app/login?next=%2F` with final status `200`
  after 1 redirect.
- `curl -I https://ujicatat.vercel.app/login` → `200 OK`,
  `Content-Type: text/html; charset=utf-8`,
  `Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate`.
- Login HTML (8,010 bytes as fetched) contains
  `<title>UjiCatat</title>`, a meta description
  ("Keep your test cases, test suites, and test runs in one place."),
  and the strings "Sign in" and "GitHub".
- No share URL was probed: the story does not state the share-link
  route or token format, and guessing one would invent facts about
  the app (see gap G1).

## 2. QA review (qa-reviewer)

Verdict: the story states the right intent (no leaks, no dead ends)
but, as written, only AC1 is close to testable. AC2 and AC3 hinge on
undefined words ("presents", "clear"), and AC4 is an unbounded
universal negative. The gaps below must either be answered by the PO
or accepted as explicit assumptions before test planning — see the
human gate 1 note at the end.

### Gaps and ambiguities

**G1 — Share-link route and token format are not stated (blocking).**
AC3 cannot be executed at all without knowing the share URL shape:
path pattern, where the token sits (path segment vs query), token
length/charset, and whether tokens are case-sensitive. The demo has
no credentials and may not create data, so a tester cannot mint a real
share link and then revoke it either. "Invalid" and "revoked" are
also lumped together: are they supposed to be indistinguishable (good
for anti-enumeration) or differently messaged? What about expired,
malformed (wrong length/charset), empty, URL-encoded, or
trailing-slash variants? Each is a different test, or explicitly not
one.

**G2 — "Clear unavailable message" is untestable as written.**
No expected copy, no status code (200 with a message? 404? 410?), no
requirement for a way forward (link home / to login — the story's own
"never dead-end me" suggests one, but no AC says so), and no language
requirement. A tester can only assert "some text exists", which would
pass even on a generic framework error page. Exact copy or at least a
required substring/role (e.g. a heading) is needed.

**G3 — Redirect contract for AC1 is unspecified.**
Observed behaviour is `307` to `/login?next=%2F`, but the story does
not say whether the status must be 307 (vs 302/308), whether the
`next` parameter is required, what its value must be, or whether
query strings on `/` are preserved, dropped, or sanitised. The
`next` parameter also raises an open-redirect question the story
never mentions: is `/login?next=https://evil.example` (or a
protocol-relative variant) rejected after sign-in? That is arguably
out of scope for a no-credentials demo, but it should be excluded
explicitly, not by silence. Redirect loops, `HEAD` vs `GET`, and
trailing-slash variants are likewise unaddressed.

**G4 — "Presents the product" (AC2) has no observable definition.**
Which elements constitute presenting the product: heading, tagline,
logo, feature list, screenshot? The fetched HTML has a title, a meta
description, "Sign in", and "GitHub" strings, but the story gives no
expected copy to assert against, so any page containing the word
"GitHub" would pass. Also unspecified: the GitHub option's accessible
name and destination (assert `href`/form action only, since actually
signing in is out of scope — clicking through to GitHub's OAuth flow
needs an explicit yes/no), whether other providers must be absent,
and what the login page shows with an auth-error query parameter.

**G5 — AC4 is an unbounded universal negative.**
"No public page" — which pages? The story names root, login, and
share links; are there others (404 page, health/status, docs,
marketing)? Without an enumerated list, coverage is whatever the
tester happens to find. "Edit controls" is undefined: buttons,
links, forms, `contenteditable`, disabled-but-visible controls, or
controls present in the DOM but hidden? "Private project data" is
worse: a tester with no account and no known private strings cannot
assert absence of data they cannot name. That needs a canary (a known
private project/suite/case name to search for) or a weaker, honest
assertion (e.g. no suite/case list markup on the enumerated pages).

**G6 — "Exposes no suite or case data" (AC3) does not say where.**
Visible text only, or also the HTML source, embedded RSC/JSON
payloads, network responses, page `<title>`, and meta/OG tags? A page
can render "unavailable" while still shipping the suite name in a
payload or `og:title` — exactly the leak this story exists to
prevent. Cache headers matter too: a share response cached as public
could outlive revocation. The story is silent on all of it.

**G7 — SEO/meta expectations are absent.**
Nothing on title, meta description, canonical, Open Graph, or
`robots`/`noindex` for login and share pages. For share links this is
a privacy question, not a marketing one: should an invalid-token page
be indexable, and should a valid share page (out of scope here, but
adjacent) carry suite data in OG tags for link unfurlers? Observed:
login has a title and description; no OG tags were seen in the
fetched HTML. Whether that is a pass or a defect is currently
unknowable.

**G8 — Viewport, device, and browser matrix are unstated.**
Mobile viewport behaviour (layout overflow, tap-target size, the
GitHub button reachable without horizontal scroll) is a classic
public-surface failure and is not mentioned. Neither are target
browsers, JavaScript-disabled behaviour, slow-network/loading states,
or accessibility basics (heading order, focus visibility, button
accessible name, contrast). Any of these may legitimately be out of
scope for the demo — but that should be a decision, not an omission.

**G9 — "Signed out" is not defined.**
Fresh browser context with no cookies is the obvious reading, but
expired-session cookies, a stale cookie for a deleted account, or
partial auth state could behave differently (e.g. a loop between `/`
and `/login`). The demo can only cover the fresh-context case; the
story should say so.

**G10 — Error and edge surfaces are missing.**
Unknown routes (404 page: does it leak anything, does it dead-end?),
malformed URLs, and server-error behaviour are unmentioned. The 404
page is a public page under AC4's plain reading, so it is either in
scope or must be excluded by name.

### Untestable claims as written

- "Clear" (AC3) and "presents the product" (AC2): subjective, no
  oracle.
- "Never leak private data or dead-end me" (story intent): "never"
  over an unenumerated page set, with no named private data to check
  for, cannot be verified — only sampled.
- "Revoked token" behaviour: untestable in this cycle by
  construction (no credentials, no data creation), unless the PO
  supplies a pre-revoked link. At best the demo covers invalid tokens
  and must say so.

### Risks

- **Privacy leak via non-visible channels** (payload, meta/OG,
  title, cache) while the visible page looks correct — the highest
  risk in this story, and the one its current wording is least able
  to catch (G6, G7).
- **Token enumeration**: distinguishable responses (status, copy,
  timing) for invalid vs revoked vs malformed tokens would let an
  attacker probe token validity. The story does not require
  indistinguishability (G1).
- **Open redirect via `next`** after sign-in (G3) — untested and
  unexcluded.
- **False confidence from AC4**: a green run over two or three pages
  being read as "no public page leaks", when the page set was never
  enumerated (G5).
- **Demo-scope creep**: probing guessed share routes or clicking
  through OAuth to "just check" would break the read-only/no-credentials
  rules. The plan must forbid both explicitly.

### Exact questions for the PO

1. What is the exact share-link URL format (path, token position,
   token length/charset, case sensitivity)? Can you provide one
   sample invalid-token URL and, if revoked must be covered, one
   pre-revoked link, since the demo cannot create or revoke shares?
2. Must invalid, revoked, expired, and malformed tokens be
   indistinguishable in status code and message? Which of those four
   cases are in scope for this cycle?
3. What is the exact unavailable message (or required substring and
   heading role), the expected HTTP status, and must the page offer a
   link to login/home so the visitor is not dead-ended?
4. For AC1, is `307` to `/login?next=%2F` the contract, or is any
   redirect to the login page acceptable? Must query strings on `/`
   be preserved in `next`? Is open-redirect protection on `next` in
   scope, or explicitly excluded from this cycle?
5. For AC2, which exact elements/copy count as "presents the
   product", what is the GitHub option's expected label, and may the
   test click it (asserting it leaves for GitHub) or only assert its
   presence/destination? Must other sign-in providers be absent?
6. Which URLs constitute "public pages" for AC4 — root, login, share
   link, and the 404 page only, or others? Please enumerate.
7. What counts as an "edit control" (visible only, or also hidden in
   DOM / disabled), and can you provide a canary private
   project/suite/case name the test may assert is absent, or should
   AC4 be weakened to "no suite/case markup on the enumerated pages"?
8. Does "exposes no suite or case data" cover HTML source, embedded
   JSON/RSC payloads, network responses, `<title>`, and meta/OG tags,
   or visible text only? Any cache-header requirement on share
   responses?
9. SEO/meta: required title/description for login? Must login and
   share pages be `noindex`? Are OG tags required, forbidden, or
   don't-care for this cycle?
10. Which viewports/browsers must pass (e.g. desktop plus a 390px
    mobile viewport, Chromium only?), and are accessibility checks
    (accessible names, heading order, focus) and JS-disabled
    behaviour in or out?
11. Is "signed out" defined as a fresh context with no cookies, with
    expired/stale-session behaviour explicitly out of scope?

## 3. Human gate 1

Status: **gaps accepted for the demo.** The PO questions above are
recorded, not answered; the cycle proceeds on the explicit
assumptions below, and the sign-off report must restate them so a
green run is never read as covering more than this.

Assumptions adopted for the demo cycle:

- A1. AC1 oracle: `GET /` in a fresh, cookie-less context redirects
  (observed `307`, `Location: /login?next=%2F`) and lands on a `200`
  login page. Exact status/`next` value asserted as observed; if the
  PO later says any redirect is fine, the assertion is relaxed, not
  silently.
- A2. AC2 oracle: login page shows the product name "UjiCatat", a
  sign-in heading, and a GitHub sign-in control. The control is
  asserted present (label/destination), never clicked through to
  complete sign-in. No claim about other providers.
- A3. AC3 is **blocked until the share URL format is known** from a
  legitimate source (PO answer or a route discoverable from the
  public pages themselves). No route will be guessed. If it stays
  unknown, AC3 is reported as not tested — not passed. Revoked-token
  behaviour is out of reach this cycle (no credentials, no data
  creation); only an invalid token can be covered, and the report
  must say so.
- A4. If AC3 becomes testable, "clear unavailable message" is
  asserted as: a visible heading/message indicating the link is
  unavailable or not found, status recorded as observed, and no
  suite/case names or list markup in visible text or page source.
  Exact copy remains a PO question.
- A5. AC4 page set for the demo: `/` (via redirect), `/login`, the
  invalid share link if A3 unblocks, and one unknown route (404).
  "Edit controls" = visible buttons/links/forms that would create,
  edit, or delete data, excluding the GitHub sign-in control. With no
  canary private string available, "no private project data" is
  asserted only as absence of suite/case/project list markup and
  names on those pages — a sampling, not proof of "never".
- A6. SEO/meta, mobile viewport, accessibility, JS-disabled, and
  open-redirect checks are **out of scope for this cycle** unless the
  test plan (human gate 2) explicitly adds them; title/meta observed
  on login are recorded as observations only.
- A7. Read-only throughout: no sign-in attempt, no data creation, no
  admin/owner pages, no guessed URLs beyond the enumerated public
  set in A5.
