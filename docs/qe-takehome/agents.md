# Agent Guide for Actual Budget E2E Work

## Purpose

This file gives AI agents instructions for working on the Actual Budget E2E deliverables. It does not replace the upstream Actual Budget `AGENTS.md`; read and follow the upstream guide before making changes.

## Working Rules

- Work from the repository root.
- Preserve the upstream root `AGENTS.md`.
- Keep changes scoped to the E2E deliverables.
- Do not modify application behavior.
- Do not add a new E2E framework.
- Do not add commits, pushes, or pull request steps unless explicitly requested.
- Document any deviation from the test plan before making the change.

## Files to Inspect Before Implementation

Before writing tests, read these files:

- `packages/desktop-client/playwright.config.ts`
- `packages/desktop-client/e2e/fixtures.ts`
- `packages/desktop-client/e2e/accounts.test.ts`
- `packages/desktop-client/e2e/budget.test.ts`
- `packages/desktop-client/e2e/page-models/account-page.ts`
- `packages/desktop-client/e2e/page-models/budget-page.ts`
- `packages/desktop-client/e2e/page-models/configuration-page.ts`
- `packages/desktop-client/e2e/page-models/navigation.ts`

Use the existing patterns from those files unless there is a clear reason not to.

## Planned Implementation Scope

Use one Playwright test file:

```text
packages/desktop-client/e2e/qe-takehome.test.ts
```

Keep the suite limited to these tests:

- `TC-01`: Create a local account, verify starting balance, add a manual debit, and verify account balance.
- `TC-02`: Add categorized spending and verify the Budget page reflects it.
- `TC-03`: Import the provided CSV twice and verify the second import is blocked with `Import 0 transactions`.

Do not implement bank sync, broad report, schedule, or rule coverage unless the scope is explicitly changed.

## Playwright Guidance

- Import `test` and `expect` from `./fixtures`.
- Use `ConfigurationPage.createTestFile()` to start from a clean local budget file.
- Use `Navigation`, `AccountPage`, and `BudgetPage` where possible.
- Prefer accessible role locators and existing `data-testid` selectors.
- Use explicit assertions for transaction fields, balances, and budget changes.
- Avoid screenshot assertions and VRT snapshots.
- Avoid arbitrary sleeps. If waiting is required, wait for a visible locator or a specific state.
- Keep test data unique and readable, using `QE` prefixes.

## Documentation Guidance

If AI assistance is used during implementation, maintain:

```text
docs/qe-takehome/ai-agent-prompts.md
```

Record:

- The prompt or task given to the agent.
- The expected output from the prompt.
- Any execution or review constraints the agent must follow.

Do not invent transcript history. Keep this file as a practical prompt artifact.

## Suggested Verification

Run the targeted test first:

```bash
yarn workspace @actual-app/web run playwright test e2e/qe-takehome.test.ts --browser=chromium
```

If Node and Yarn are not available locally, use Docker after the app is running on `http://localhost:3001`:

```bash
docker run --rm --network host -e E2E_START_URL=http://127.0.0.1:3001 -v "$PWD:/work" -w /work mcr.microsoft.com/playwright:v1.59.1-jammy bash -lc "corepack enable && yarn workspace @actual-app/web run playwright test e2e/qe-takehome.test.ts --browser=chromium"
```

Broaden verification only after the targeted tests pass.

## Final Checklist for Agents

Before handing work back:

- Confirm only planned files were changed.
- Confirm the targeted Playwright command was run, or clearly state why it was not.
- Summarize any deviations from `docs/qe-takehome/test-plan.md`.
- Leave commit, push, and PR decisions out of scope unless explicitly requested.
