import { test, expect, type Page } from "@playwright/test";
import path from "node:path";

/**
 * Test plan 001: Public surfaces of UjiCatat (specs/001-public-share-and-login.md)
 * Scenarios S1-S8, approved at Human gate 2 for this demo.
 *
 * Read-only and signed out: every test runs in Playwright's fresh browser
 * context with an explicitly empty storage state (no cookies, no origins,
 * no credentials). Nothing here signs in, clicks through the GitHub flow,
 * or creates/edits/deletes data.
 */
// In proxied environments (CI/sandbox), Chromium and the API request
// context do not pick up HTTPS_PROXY on their own, and the credentials
// embedded in that URL must be passed separately. No-op when unset.
const proxyEnv = process.env.HTTPS_PROXY ?? process.env.https_proxy;
const proxy = proxyEnv
  ? (() => {
      const url = new URL(proxyEnv);
      return {
        server: `${url.protocol}//${url.host}`,
        username: decodeURIComponent(url.username) || undefined,
        password: decodeURIComponent(url.password) || undefined,
        bypass: process.env.NO_PROXY ?? process.env.no_proxy,
      };
    })()
  : undefined;

test.use({ storageState: { cookies: [], origins: [] }, proxy });

const LOGIN_COPY =
  "A home for your test cases. Sign in with the owner's GitHub account. No public sign-ups.";
const SHARE_GUIDANCE =
  "Got a share link from the owner? Just open that link, no need to sign in here.";
const SHARE_UNAVAILABLE =
  "This link isn't recognized or its owner revoked it. Ask whoever shared it for a fresh link.";

/** No create/edit/delete/save/sign-up controls, and no form fields at all. */
async function expectNoEditControls(page: Page) {
  await expect(
    page.getByRole("button", { name: /create|edit|delete|save|sign up/i }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: /create|edit|delete|save|sign up/i }),
  ).toHaveCount(0);
  await expect(page.locator("input, textarea, select")).toHaveCount(0);
}

/** No suite/case/project listings rendered (observable proxy per the spec). */
async function expectNoDataListings(page: Page) {
  await expect(page.locator("table, ul, ol")).toHaveCount(0);
}

test.describe("001 public share and login (signed out, read-only)", () => {
  test("S1: signed-out visit to root redirects to login", async ({
    page,
    request,
  }) => {
    const first = await request.get("/", { maxRedirects: 0 });
    expect(first.status()).toBe(307);
    expect(first.headers()["location"]).toBe("/login?next=%2F");

    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    await expect(page).toHaveURL(/\/login\?next=%2F$/);
    const url = new URL(page.url());
    expect(url.pathname).toBe("/login");
    expect(url.searchParams.get("next")).toBe("/");
    await expect(
      page.getByRole("heading", { name: "UjiCatat" }),
    ).toBeVisible();
    await expectNoDataListings(page);
    await expectNoEditControls(page);
  });

  test("S2: login page presents the product and GitHub sign-in", async ({
    page,
  }, testInfo) => {
    const response = await page.goto("/login");
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle("UjiCatat");
    await expect(
      page.getByRole("heading", { name: "UjiCatat" }),
    ).toBeVisible();
    await expect(page.getByText(LOGIN_COPY)).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Continue with GitHub" }),
    ).toBeVisible();

    const screenshotPath = path.resolve(
      __dirname,
      "../evidence/login-page.png",
    );
    await page.screenshot({ path: screenshotPath, fullPage: true });
    await testInfo.attach("login-page", {
      path: screenshotPath,
      contentType: "image/png",
    });
  });

  test("S3: GitHub sign-in link targets the auth entry point, without signing in", async ({
    page,
  }) => {
    const response = await page.goto("/login?next=%2F");
    expect(response?.status()).toBe(200);

    // Assert presence and href only; never click through the sign-in flow.
    const githubLink = page.getByRole("link", {
      name: "Continue with GitHub",
    });
    await expect(githubLink).toBeVisible();
    await expect(githubLink).toHaveAttribute(
      "href",
      "/api/auth/github?next=%2F",
    );

    await expect(page.getByText(SHARE_GUIDANCE)).toBeVisible();

    // No credential or sign-up form; GitHub is the only sign-in option.
    await expect(page.locator("input, textarea, select")).toHaveCount(0);
    await expect(page.getByRole("button")).toHaveCount(0);
    await expect(page.getByRole("link")).toHaveCount(1);
    await expectNoEditControls(page);
  });

  test("S4: invalid share token shows a clear unavailable message", async ({
    page,
  }) => {
    const response = await page.goto("/share/invalid-token-xyz");
    expect(response?.status()).toBe(404);
    await expect(page).toHaveTitle("Link not found · UjiCatat");
    await expect(
      page.getByRole("heading", { name: "Link not found" }),
    ).toBeVisible();
    await expect(page.getByText(SHARE_UNAVAILABLE)).toBeVisible();
    await expectNoDataListings(page);
    await expectNoEditControls(page);
    await expect(page.getByRole("link")).toHaveCount(0);
    await expect(page.getByRole("button")).toHaveCount(0);
  });

  test("S5: a second, differently shaped invalid token gets the same unavailable response", async ({
    page,
  }) => {
    // Never-issued token standing in for the revoked case (spec assumption):
    // the response must not distinguish "never existed" from "revoked".
    const response = await page.goto("/share/revoked-token-xyz");
    expect(response?.status()).toBe(404);
    await expect(page).toHaveTitle("Link not found · UjiCatat");
    await expect(
      page.getByRole("heading", { name: "Link not found" }),
    ).toBeVisible();
    await expect(page.getByText(SHARE_UNAVAILABLE)).toBeVisible();
    await expectNoDataListings(page);
    await expectNoEditControls(page);
    await expect(page.getByRole("link")).toHaveCount(0);
    await expect(page.getByRole("button")).toHaveCount(0);
  });

  test("S6: share path without a token does not expose anything", async ({
    page,
  }) => {
    const response = await page.goto("/share");
    expect(response?.status()).toBe(404);
    await expect(page).toHaveTitle("UjiCatat"); // amended at human gate: hydrated title, see reports/001-healer-proposal.md Patch B
    await expect(
      page.getByRole("heading", { name: "This page could not be found." }),
    ).toBeVisible();
    // Not silently signed in or redirected into the app.
    expect(new URL(page.url()).pathname).toBe("/share");
    await expectNoDataListings(page);
    await expectNoEditControls(page);
  });

  test("S7: unknown path while signed out redirects to login with a return target", async ({
    page,
    request,
  }) => {
    const first = await request.get("/does-not-exist-xyz", {
      maxRedirects: 0,
    });
    expect(first.status()).toBe(307);
    expect(first.headers()["location"]).toBe(
      "/login?next=%2Fdoes-not-exist-xyz",
    );

    const response = await page.goto("/does-not-exist-xyz");
    expect(response?.status()).toBe(200);
    await expect(page).toHaveURL(/\/login\?next=%2Fdoes-not-exist-xyz$/);
    await expect(
      page.getByRole("heading", { name: "UjiCatat" }),
    ).toBeVisible();
    await expectNoDataListings(page);
    await expectNoEditControls(page);
  });

  test("S8: public pages expose no edit controls or private project data", async ({
    page,
  }) => {
    await page.goto("/login");
    // The only action on /login is the GitHub sign-in link.
    expect(
      (await page.getByRole("link").allInnerTexts()).map((t) => t.trim()),
    ).toEqual(["Continue with GitHub"]);
    expect(await page.getByRole("button").allInnerTexts()).toEqual([]);
    await expect(page.locator("input, textarea, select")).toHaveCount(0);
    await expectNoEditControls(page);
    await expectNoDataListings(page);

    await page.goto("/share/invalid-token-xyz");
    // No action controls at all beyond the unavailable message.
    expect(await page.getByRole("link").allInnerTexts()).toEqual([]);
    expect(await page.getByRole("button").allInnerTexts()).toEqual([]);
    await expect(page.locator("input, textarea, select")).toHaveCount(0);
    await expect(page.getByText(SHARE_UNAVAILABLE)).toBeVisible();
    await expectNoEditControls(page);
    await expectNoDataListings(page);
  });
});
