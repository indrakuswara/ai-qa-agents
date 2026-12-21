# Story 001: Public surfaces of UjiCatat

As a visitor without an account, I want the public surfaces of UjiCatat
to behave predictably, so that shared links and the sign-in entry point
never leak private data or dead-end me.

## Acceptance criteria

1. Visiting the root URL while signed out redirects to the login page.
2. The login page presents the product and a GitHub sign-in option.
3. Opening a share link with an invalid or revoked token shows a clear
   unavailable message and exposes no suite or case data.
4. No public page shows edit controls or private project data.

## Out of scope

- Signing in (no credentials in the demo cycle).
- Creating or modifying any data in production.
- Admin or owner-only pages.
