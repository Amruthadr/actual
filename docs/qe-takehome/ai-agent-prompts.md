# AI-Assisted Workflow Notes

This file documents how AI was used to complete the Actual Budget E2E exercise. The AI agent was used for targeted exploration, planning, implementation support, and validation. The work was kept bounded to the existing Playwright E2E framework.

## 1. Repo Orientation

**Goal:** Understand the existing test structure before choosing coverage.

**Prompt used:**

```text
I need to add Playwright E2E coverage to Actual Budget. Do not scan the whole repo broadly.

First find:
- the package scripts for running E2E tests,
- the Playwright config,
- existing E2E tests for accounts, budget, and imports,
- shared fixtures or page models used by those tests.

After locating those files, inspect only the relevant ones and summarize what patterns I should follow.

Summarize:
1. how E2E tests are run,
2. how test data is created,
3. which page models are reusable,
4. what patterns should be followed.
```

**How this helped:** The agent first located the E2E entry points, then narrowed the review to the Playwright config, existing account/budget tests, fixtures, and page models. This confirmed that the tests should reuse `fixtures.ts`, `ConfigurationPage`, `Navigation`, `AccountPage`, and `BudgetPage`.

## 2. Feature Selection

**Goal:** Pick one or two main features based on product risk and local test stability.

**Prompt used:**

```text
Based on the E2E structure and available test data, compare possible feature areas for this exercise:
- account transactions and balances
- budget impact from categorized spending
- CSV import duplicate prevention
- bank sync
- reports
- schedules/rules

Recommend one or two main feature areas. For each, explain why it is suitable for local Playwright E2E testing and why the others should be out of scope.
```

**How this helped:** The agent helped compare options against clear criteria: core user value, deterministic data, no external services, and reasonable implementation size. The selected areas were:

- Account transactions and CSV import integrity.
- Budget impact from categorized spending.

## 3. Test Plan Drafting

**Goal:** Convert selected features into test cases before implementation.

**Prompt used:**

```text
Create a concise E2E test plan for these selected areas:
1. Account transactions and CSV import integrity.
2. Budget impact from categorized spending.

Include:
- feature rationale
- test cases
- preconditions
- steps
- expected results
- execution command
- out-of-scope areas

Write it as an engineering test plan, not as a sales pitch.
```

**How this helped:** The agent produced the initial structure for `docs/qe-takehome/test-plan.md`. The plan was then reviewed and edited to keep the wording concrete and aligned with the assignment.

## 4. Test Implementation

**Goal:** Implement the planned tests without changing application code or creating a new framework.

**Prompt used:**

```text
Implement only:
packages/desktop-client/e2e/qe-takehome.test.ts

Use the existing E2E framework:
- import test and expect from ./fixtures
- use ConfigurationPage.createTestFile()
- use Navigation for account and budget navigation
- use AccountPage for account ledger assertions
- use BudgetPage for budget assertions

Implement:
- TC-01: create local account, verify starting balance, add manual debit, verify account balance
- TC-02: add categorized spending, return to Budget, verify budget impact and drill-down
- TC-03: import the existing CSV fixture twice, verify second import is blocked with "Import 0 transactions"

Constraints:
- no app code changes
- no new framework
- no screenshot or VRT assertions
- use deterministic QE-prefixed test data
- prefer role and data-testid locators
```

**How this helped:** The agent produced a focused Playwright spec using existing page models and fixture patterns. The implementation stayed in one file and avoided unrelated app changes.

## 5. Review and Validation

**Goal:** Verify the work against the original assignment and run the targeted tests.

**Prompt used:**

```text
Review the final work against the assignment:
1. identify one or two main features,
2. create a test plan with test cases,
3. implement Playwright tests,
4. include markdown used to interact with AI agents.

Check only the relevant files:
- docs/qe-takehome/test-plan.md
- docs/qe-takehome/ai-agent-prompts.md
- packages/desktop-client/e2e/qe-takehome.test.ts

Run the targeted Playwright test and report the result.
```

**How this helped:** The agent performed a requirement check and ran the focused Playwright command. The targeted suite passed with all three tests.

## 6. CI Verification

**Goal:** Make the focused E2E test reproducible in the fork and easy to share.

**Prompt used:**

```text
Use my fork remote and configure a minimal GitHub Actions workflow for the QE take-home test.

The workflow should:
- run only packages/desktop-client/e2e/qe-takehome.test.ts,
- use the existing project setup where possible,
- run in a Playwright container,
- avoid Actual's private CI runners,
- support manual workflow dispatch,
- upload the Playwright report so the result can be shared.
```

**How this helped:** The agent added a fork-compatible workflow at `.github/workflows/qe-takehome.yml`. It uses the existing setup action, builds the browser bundle, runs only the take-home spec, and uploads the Playwright report.

## Final Validation Command

```bash
docker run --rm --network host -e E2E_START_URL=http://127.0.0.1:3001 -v "$PWD:/work" -w /work mcr.microsoft.com/playwright:v1.59.1-jammy bash -lc "corepack enable && yarn workspace @actual-app/web run playwright test e2e/qe-takehome.test.ts --browser=chromium"
```

**Result:** `3 passed`.
