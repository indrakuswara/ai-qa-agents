# ai-qa-agents

A human-gated multi-agent QA workflow: one orchestrator, six specialist
agents defined as portable Markdown playbooks, taking a story from intake
to a signed-off test report.

Designed and run with Muse as the orchestrator brain. The playbooks are
plain Markdown, so the same workflow can be run with free runtimes such
as OpenCode plus a free model. Zero paid services: Playwright, GitHub,
and the target app are all free tiers.

First demo target: [UjiCatat](https://ujicatat.vercel.app), my own live
test case recording app. The demo cycle is read-only against production.

## What this is not

Not 100% automated. Not zero-human. A human approves at three gates:
after QA review, after the test plan, and before merge. The healer
proposes patches; it never merges them, and it may never change an
assertion. See [docs/claims-and-limits.md](docs/claims-and-limits.md).

## Agents

| Agent | Playbook | Role |
|---|---|---|
| Story intake | `agents/story-intake.md` | Pulls the story, restates scope |
| QA reviewer | `agents/qa-reviewer.md` | Flags gaps, lists questions for the PO |
| Test planner | `agents/test-planner.md` | Explores the app, writes the test plan spec |
| Test generator | `agents/test-generator.md` | Turns the spec into Playwright tests |
| Test healer | `agents/test-healer.md` | Diagnoses failures, proposes locator patches |
| Sign-off reporter | `agents/sign-off-reporter.md` | Writes the cycle report with evidence |

Planner, generator, and healer playbooks are adapted from the official
Playwright Test Agents definitions (`npx playwright init-agents
--loop=opencode`, Playwright by Microsoft, Apache-2.0), rewritten to be
runtime-neutral and human-gated.

## Docs

- [Architecture](docs/architecture.md)
- [Playbooks](docs/playbooks.md)
- [Demo cycle](docs/demo-cycle.md)
- [Getting started](docs/getting-started.md)
- [Claims and limits](docs/claims-and-limits.md)

## Layout

```
agents/     playbooks (.md)
stories/    story files (GitHub Issue substitute until public)
specs/      test plan specs from the planner
tests/      generated Playwright tests
reports/    sign-off reports per cycle
evidence/   screenshots and run artifacts
docs/       documentation (Indonesian)
```
