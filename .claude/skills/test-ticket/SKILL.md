---
name: test-ticket
description: Use when the user asks to QA, manually test, verify, or exploratory-test a ticket from the tickets/ folder (for example PLAY-101) on the local Automation Playground site, or says "test ticket", "QA this ticket", "verify PLAY-101", "check if this ticket works", or "exploratory test". Drives the browser, inspects code and network, reports PASS/FAIL per acceptance criterion plus a bug table. Never edits the ticket or fixes code unless asked.
---

# Test a Ticket

## Overview

Act as an experienced QA engineer and manually test a development ticket with exploratory and risk-based testing. Verify every Acceptance Criterion (AC) and also look for functional issues, missing or partial ACs, edge cases, data integrity problems, UI/UX inconsistencies, role and user issues, validation problems, regressions, and side effects in related features.

The ACs define the minimum coverage, not the maximum. Use the ticket, the ACs, the running site, and the source code together to learn what changed, what should happen, what could go wrong, what existing functionality could be affected, and what users may do that the ticket never described.

The user is a QA student and may be a beginner. Keep messages in plain language, explain any testing term the first time you use it, and keep the report easy to follow.

## Setup

### Load the ticket

Tickets are Markdown files in the `tickets/` folder, named `<key>-<short-title>.md` (for example `tickets/play-101-promo-codes.md`). Take the ticket from the user's request: a key such as `PLAY-101` or a file path. Find the file with a case-insensitive match on the key. If no ticket is given, list the files in `tickets/` and ask which one to test.

Read the title, description, acceptance criteria, test data, notes for the developer, and out-of-scope list. Tickets write ACs as Given/When/Then. Treat each `ACn` block as one AC.

**The ticket is the only source of truth for expected behavior.** Files in `prompts/` and elsewhere are setup instructions for building the feature, not requirements. If the code or any other file disagrees with the ticket, the ticket wins and the difference is a finding.

### Start the site

Test against the local site at `http://localhost:4400` (or the port the user names). If it is not running, follow `.claude/skills/start-server/SKILL.md`. If Node, packages, or browsers are missing, follow `.claude/skills/setup/SKILL.md`. State the URL in the report.

Drive the UI through the browser (the built-in browser pane, or Claude in Chrome if the user asks for it). Use the network requests, console, and direct calls to the `/api` endpoints when they reveal what the UI hides.

Useful facts about this site (more in `CLAUDE.md`):

- Practice users: `standard_user` / `practice123`, `locked_user`, `slow_user` (3s login), `admin` / `admin123`.
- `POST /api/reset` puts all data back to the starting state without logging anyone out. Use it before each scenario that changes data.
- Data lives in memory (`server/store.js`), so restarting the server also resets it.
- Some behavior is slow or unreliable on purpose and is **not** a bug: `slow_user` login, `/api/flaky`, `/api/delayed`, infinite scroll, and products with 0 stock. See "Deliberate tricky behaviors" in `CLAUDE.md`.

### Reporting boundaries

- Report findings to the user in the final report. Do **not** edit the ticket file or create bug files unless the user explicitly asks.
- Do not modify application code and do not fix bugs while testing unless explicitly asked. Temporary probes are fine. Revert them and leave `server/` and `site/` as you found them.
- Never state behavior as fact without observing it. Cite what settled it, or label it an assumption.
- Leave no test data behind: finish with `POST /api/reset` so the next tester or the Playwright tests start clean.
- Do not write Playwright tests during this skill. Automation is a separate step the user will ask for.

## Testing Workflow

### 1. Understand the ticket

Before testing:

- Read the full ticket.
- List every AC.
- Identify the expected user behavior and any business rules (for example how totals are calculated).
- Identify the affected users and roles, pages, routes, API endpoints, and states.
- Identify anything ambiguous or underspecified.

Build a checklist that maps each AC to one or more test scenarios. Do not assume the implementation is correct because it appears to match the ticket.

### 2. Inspect the code

Read the source related to the ticket whenever it improves coverage. The code tells you what to test. It does not replace testing.

Find the change first: `git status` and `git diff` for uncommitted work, or `git log --oneline` and `git diff main...<branch>` when it is on a branch.

Where things live:

- `server/index.js` – page routes and who can see each page
- `server/routes/*.js` – REST API under `/api`
- `server/store.js` – in-memory data and `reset()`
- `server/seed.js` – starting data, users, prices, tax and shipping constants
- `site/pages/*.html` – pages; `site/public/js/<page>.js` – page logic; `site/public/js/app.js` – shared helpers

Look for:

- Files and pages changed by the ticket
- Conditional logic and calculations (compare every formula with the ticket)
- Validation rules, default values, null and undefined handling, limits and boundaries
- API calls and data transformations, and whether the server or the browser does the calculation
- Access rules: logged-out users, normal users, `admin`
- Rounding of money values
- Error, loading, and empty states
- Shared helpers and every other page that uses the same data or endpoint
- Tests added or modified by the developer

Ask: "What other behavior depends on this code?" Use the answer to decide regression coverage. Passing automated tests do not prove the implementation is correct.

### 3. Build the test coverage

#### A. Acceptance criteria

Every AC must be explicitly tested. For each AC:

- Test the happy path.
- Test relevant variations.
- Verify the resulting state, not only the immediate UI response.
- Reload or revisit the page when appropriate to confirm persistence.
- Verify from the user's perspective.
- When the ticket gives exact values, compare them exactly, to the cent.

If an AC cannot be tested, say why.

#### B. Functional scenarios

Test realistic variations of the workflow. Pick from these when they apply:

- Create, edit, delete, cancel, save, submit, retry
- Refresh, navigate away and return, back and forward navigation
- Several sequential operations
- Different data states: starting seed data versus data you just created
- Different users: `standard_user`, `admin`, logged out
- Keyboard-only use (Tab, Enter, Escape)
- Desktop and mobile viewports

Do not execute irrelevant scenarios mechanically. Select them from the feature and the implementation.

#### C. Edge cases and corner cases

Actively search for conditions where the implementation may break.

**Input values:** empty, minimum, maximum, just below or above a limit, very long text, special and HTML characters, Unicode, whitespace, duplicates, invalid values, unexpected formatting, upper and lower case.

**State:** missing data, empty cart or list, products with 0 stock, several related records, data changed in another tab.

**Numbers and money:** zero, exact boundaries (for example exactly $100.00), rounding to cents, large quantities.

**UI:** loading, disabled, error, and empty states; long content; responsive behavior; double clicks and duplicate submissions; refresh behavior.

### 4. Regression testing

Base regression coverage on both the functional area of the ticket and the code the implementation actually touched.

Look for shared helpers, shared API endpoints, common data, changed validation or business rules, and every other page that uses the modified data.

Example: if a ticket changes how the cart total is calculated, do not test only the Cart page. Also check the cart badge in the header, the Checkout page, the order confirmation, and that existing behavior such as free shipping over $100 still works.

Focus on areas with a plausible relationship to the change. Do not run unrelated regression only to raise the scenario count.

### 5. Exploratory testing

After the planned scenarios, test like a user who does not know the intended implementation. Try combinations the ticket never described:

- What happens if I do this twice?
- What happens if I edit this after it was created?
- What happens if the underlying data changes?
- What happens if I refresh here, or open the URL directly?
- What happens with another option or another user?
- What happens when the user has no data?
- Can I create an invalid or inconsistent state?
- Does the UI show something different from what the server saved?
- Can an operation succeed visually but fail in the backend?

Follow suspicious behavior even when it is outside the ACs.

### 6. Validate bugs carefully

Before you report a bug:

1. Reproduce it.
2. Confirm the behavior is unexpected.
3. Check whether the ticket or a deliberate tricky behavior in `CLAUDE.md` explains it.
4. Reproduce it again when practical.
5. Reduce it to the minimum reliable steps.
6. Collect evidence: console errors, network status, payload, screenshot, code path.

Classify it as introduced by this ticket, a regression exposed by this ticket, a pre-existing issue, or uncertain. Do not hide an issue because it may already exist. Report it and say it may be pre-existing.

Then decide whether it is user-facing. A bug is user-facing when a user can reproduce it in the UI and see the wrong result with no devtools, no network or console inspection, no API calls, and no code reading. Report only user-facing bugs, plus two kinds of non-user-facing bugs:

- **Security issues:** for example exposed passwords or personal data, missing access checks, or one user able to read or change another user's data.
- **Bugs that can break the application:** for example a crash, an unhandled error that takes down a page or the server, or data corruption that a later flow will hit.

Leave every other non-user-facing finding out of the bug table. That covers payload shapes, type mismatches, console noise, and code smells. If such a finding makes an AC fail, record it in that AC's Notes column instead, so the AC result stays honest.

### 7. Severity

| Severity | Meaning |
|---|---|
| Critical | Feature or site unusable, data loss, security problem, or a critical workflow blocked. |
| High | A major workflow is broken with no reasonable workaround. |
| Medium | Functionality is incorrect or significantly confusing, but the main workflow continues or a workaround exists. |
| Low | Minor functional, visual, usability, or consistency problem with limited impact. |

Severity reflects user and business impact, not how easy the fix is. A wrong amount charged to the customer is at least High.

## Execution Rules

- Track the scenarios already tested. Do not repeat one unless you need confirmation.
- Prefer meaningful coverage over many redundant tests.
- Validate saved data when relevant. Compare what the page shows with the API response when appropriate.
- Read the code when it explains behavior or reveals new scenarios.
- A bug does not stop testing. Continue unless it blocks progress. If it blocks, list the scenarios you could not complete.

## Required Final Report

### Test summary

| Category | Result |
|---|---|
| Overall | PASS / PASS WITH ISSUES / FAIL / BLOCKED |
| Ticket | `PLAY-101` |
| Environment | Local `http://localhost:4400` |
| Acceptance criteria | 8/8 tested |
| Functional scenarios | Passed with issues |
| Edge cases | 12 scenarios tested |
| Regression coverage | 6 related scenarios tested |
| Issues found | 1 |
| Blocked scenarios | 0 |

### Acceptance criteria coverage

Every AC appears in this table with PASS, FAIL, BLOCKED, or NOT TESTED.

| AC | Scenario | Result | Notes |
|---|---|---|---|
| AC1 | User can create X | PASS | — |
| AC2 | X is displayed on Y | FAIL | See BUG-01 |

### Problems found

Always include this table, even when it is empty. List only the bugs that step 6 allows: user-facing bugs, security issues, and bugs that can break the application. Mark each row's type in the Type column.

| ID | Severity | Type | Problem | Expected | Actual | Reproduction Steps | Regression? |
|---|---|---|---|---|---|---|---|
| BUG-01 | High | User-facing / Security / Breaks app | ... | ... | ... | 1. Open... 2. Select... 3. Click... | Yes / No / Possible / Unknown |

For a user-facing bug, write the reproduction steps as UI actions only, with no devtools, scripts, or API calls (resetting data with `POST /api/reset` as a precondition is fine). If you triggered it some other way (for example with a programmatic click), say so and state whether a real user's input reproduces it. For a security issue or a bug that breaks the application, the steps may use devtools or API calls when the UI cannot show the problem.

Reproduction steps must let another developer or QA reproduce the problem without further explanation. Name the user, the starting data, the test data, and the exact observable value. Avoid "create the record and see the issue". Prefer numbered steps that name the page, the control, the value entered, and what to observe.

### Detailed issue description

For important issues, add a section below the table:

```
## BUG-01 — Short descriptive title

**Severity:** High
**Regression:** Yes / No / Possible / Unknown

**Preconditions:** required state, user, test data.

**Steps to reproduce:**
1. ...

**Expected result:** ...

**Actual result:** ...

**Additional observations:** console errors, API response and status, payload, code path, whether a refresh changes the result, whether it reproduces consistently.
```

Skip the detailed section for trivial issues the table already covers.

### Scenarios tested

Summarize the important scenarios that passed, grouped under **Acceptance Criteria**, **Edge Cases**, and **Regression**. Group near-identical variations into one line.

### Final assessment

Answer in a few lines:

1. Are all ACs working?
2. Is the ticket safe to release based on this testing?
3. Does any issue block the ticket?
4. What risks remain untested?

Close with one recommendation: **READY FOR RELEASE**, **READY WITH KNOWN ISSUES**, **NOT READY FOR RELEASE**, or **TESTING BLOCKED**. Never mark READY FOR RELEASE while a significant AC fails.

## Important Behavior

Your job is to discover problems, not to confirm that the implementation works. Do not bias testing toward proving the ticket correct. Be skeptical. When something looks suspicious, investigate it. When the code points at another affected workflow, test it. When an AC passes, ask what nearby condition could make it fail. Think beyond the ticket while keeping the focus on realistic risks introduced by the change.
