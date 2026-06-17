# Actual Budget E2E Test Plan

## Product Context

Actual Budget is a local-first personal finance tool. Users manage accounts, record or import transactions, categorize spending, and use those categorized transactions to track budget balances.

## Scope

This plan covers local Playwright E2E tests for Actual Budget using the existing test framework under `packages/desktop-client/e2e`.

Implementation file:

```text
packages/desktop-client/e2e/qe-takehome.test.ts
```

## Features Selected

### 1. Account Transactions and CSV Import Integrity

Why selected:

- Account balances and transaction entry are core finance workflows.
- CSV duplicate handling protects account-ledger integrity by preventing duplicate imported transactions.
- These flows can be tested locally without bank-provider dependencies.

Covered by:

- `TC-01`: Manual transaction updates account ledger and balance.
- `TC-03`: Duplicate CSV import is blocked.

### 2. Budget Impact from Categorized Spending

Why selected:

- Budget values depend on categorized transactions.
- This validates data flow across Account and Budget views.
- Existing test data provides stable accounts and categories.

Covered by:

- `TC-02`: Categorized spending updates Budget and transaction drill-down.

## Out of Scope

- Bank sync: depends on provider/network assumptions.
- Broad reports coverage: better suited to a separate reporting or visual suite.
- Schedules/rules: valuable, but larger setup than needed for this pass.

## Test Cases

### TC-01: Manual Transaction Updates Account Balance

Steps:

1. Create a fresh test file.
2. Create local account `QE Checking` with opening balance `500.00`.
3. Verify the starting balance transaction.
4. Add debit transaction `QE Coffee` for `12.34`.
5. Verify the ledger row and account balance `487.66`.

Expected result:

- The transaction is saved with the expected payee, category, notes, and amount.
- The account balance reflects the debit.

### TC-02: Categorized Spending Updates Budget

Steps:

1. Create a fresh test file.
2. Capture the current balance for a budget category.
3. Add account transaction `QE Grocery` for `25.00` using that category.
4. Return to Budget.
5. Verify the category balance changes by `25.00`.
6. Open the category spent drill-down and verify the transaction is present.

Expected result:

- Budget values reflect the categorized spending.
- The category drill-down includes the new transaction.

### TC-03: Duplicate CSV Import Is Blocked

Steps:

1. Create a fresh test file.
2. Create local account `QE CSV Import`.
3. Import `packages/desktop-client/e2e/data/test.csv`.
4. Import the same CSV again.
5. Verify the second import is disabled with `Import 0 transactions`.

Expected result:

- First import succeeds.
- Second import detects duplicates and does not import additional transactions.

## Execution

Local app smoke check:

```bash
docker compose up --build
```

Open:

```text
http://localhost:3001
```

Targeted run:

```bash
yarn workspace @actual-app/web run playwright test e2e/qe-takehome.test.ts --browser=chromium
```

Docker run against the local app:

```bash
docker run --rm --network host -e E2E_START_URL=http://127.0.0.1:3001 -v "$PWD:/work" -w /work mcr.microsoft.com/playwright:v1.59.1-jammy bash -lc "corepack enable && yarn workspace @actual-app/web run playwright test e2e/qe-takehome.test.ts --browser=chromium"
```

CI run:

- `.github/workflows/qe-takehome.yml` runs this spec on push, pull request, or manual workflow dispatch.
- The GitHub Actions run URL can be shared as validation evidence.

## Test Design Notes

- Reuses existing fixtures and page models.
- Uses a fresh test file per test.
- Uses role and `data-testid` locators.
- Avoids fixed sleeps, screenshots, and VRT assertions.
- Keeps all three cases in one spec file, grouped by feature area.
