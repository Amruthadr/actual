import { join } from 'path';

import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';
import { AccountPage } from './page-models/account-page';
import type { BudgetPage } from './page-models/budget-page';
import { ConfigurationPage } from './page-models/configuration-page';
import { Navigation } from './page-models/navigation';

function parseCurrencyCents(value: string | null): number {
  if (!value) {
    throw new Error('Expected a currency value, but received empty text.');
  }

  const normalized = value.replace(/[$,\s]/g, '');
  const amount = Number.parseFloat(normalized);

  if (Number.isNaN(amount)) {
    throw new Error(`Unable to parse currency value: ${value}`);
  }

  return Math.round(amount * 100);
}

function getBudgetCategoryRow(budgetPage: BudgetPage, categoryName: string) {
  return budgetPage.budgetTable.getByTestId('row').filter({
    has: budgetPage.page
      .getByTestId('category-name')
      .filter({ hasText: categoryName }),
  });
}

async function getCategoryBalanceCents(
  budgetPage: BudgetPage,
  categoryName: string,
) {
  const row = getBudgetCategoryRow(budgetPage, categoryName);
  const rowCount = await row.count();
  if (rowCount !== 1) {
    throw new Error(
      `Expected one budget row for "${categoryName}", found ${rowCount}.`,
    );
  }

  return parseCurrencyCents(await row.getByTestId('balance').textContent());
}

test.describe('Actual Budget core finance workflows', () => {
  let page: Page;
  let navigation: Navigation;
  let configurationPage: ConfigurationPage;

  test.beforeEach(async ({ browser }) => {
    page = await browser.newPage();
    navigation = new Navigation(page);
    configurationPage = new ConfigurationPage(page);

    await page.goto('/');
    await configurationPage.createTestFile();
  });

  test.afterEach(async () => {
    await page?.close();
  });

  test.describe('Account transactions and CSV import integrity', () => {
    test('TC-01 manual transaction updates the account ledger and balance', async () => {
      const accountPage = await test.step(
        'Create local account and verify starting balance',
        async () => {
          const accountPage = await navigation.createAccount({
            name: 'QE Checking',
            offBudget: false,
            balance: 500,
          });

          const startingBalance = accountPage.getNthTransaction(0);
          await expect(startingBalance.payee).toHaveText('Starting Balance');
          await expect(startingBalance.category).toHaveText(
            'Starting Balances',
          );
          await expect(startingBalance.debit).toHaveText('');
          await expect(startingBalance.credit).toHaveText('500.00');

          return accountPage;
        },
      );

      await test.step('Add manual debit transaction', async () => {
        await accountPage.createSingleTransaction({
          payee: 'QE Coffee',
          category: 'Food',
          notes: 'qe-manual-expense',
          debit: '12.34',
        });
      });

      await test.step('Verify ledger row and updated account balance', async () => {
        const transaction = accountPage.getNthTransaction(0);
        await expect(transaction.payee).toHaveText('QE Coffee');
        await expect(transaction.category).toHaveText('Food');
        await expect(transaction.notes).toHaveText('qe-manual-expense');
        await expect(transaction.debit).toHaveText('12.34');
        await expect(transaction.credit).toHaveText('');

        await expect(accountPage.accountBalance).toHaveText('487.66');
        expect(
          parseCurrencyCents(await accountPage.accountBalance.textContent()),
        ).toBe(48766);
      });
    });

    test('TC-03 duplicate CSV import is blocked', async () => {
      const accountPage = await test.step(
        'Create local account for CSV import',
        async () => {
          const accountPage = await navigation.createAccount({
            name: 'QE CSV Import',
            offBudget: false,
            balance: 0,
          });
          await accountPage.waitFor();

          return accountPage;
        },
      );

      await test.step('Import CSV file once', async () => {
        await importCsv(accountPage);
        await expect(
          accountPage.transactionTableRow.filter({ hasText: 'test 1' }),
        ).toBeVisible();
      });

      await test.step('Import same CSV again and verify duplicates are blocked', async () => {
        const fileChooserPromise = page.waitForEvent('filechooser');
        await accountPage.page.getByRole('button', { name: 'Import' }).click();

        const fileChooser = await fileChooserPromise;
        await fileChooser.setFiles(join(__dirname, 'data/test.csv'));

        const importButton = accountPage.page.getByRole('button', {
          name: /Import \d+ transactions/,
        });

        await importButton.waitFor({ state: 'visible' });
        await expect(importButton).toBeDisabled();
        await expect(importButton).toHaveText(/Import 0 transactions/);

        await accountPage.page.getByRole('button', { name: 'Close' }).click();
        await expect(importButton).not.toBeVisible();
      });
    });
  });

  test.describe('Budget impact from categorized spending', () => {
    test('TC-02 categorized spending is reflected in the budget and drill-down', async () => {
      const { categoryName, startingCategoryBalance } = await test.step(
        'Capture budget category baseline',
        async () => {
          const budgetPage = await navigation.goToBudgetPage();
          const budgetRowIndex = 1;
          const categoryName =
            await budgetPage.getCategoryNameForRow(budgetRowIndex);
          if (!categoryName) {
            throw new Error(
              `No category found at budget row ${budgetRowIndex}.`,
            );
          }

          const startingCategoryBalance = await getCategoryBalanceCents(
            budgetPage,
            categoryName,
          );

          return { categoryName, startingCategoryBalance };
        },
      );

      await test.step('Add categorized spending transaction', async () => {
        const accountPage = await navigation.goToAccountPage('HSBC');
        await accountPage.waitFor();

        await accountPage.createSingleTransaction({
          payee: 'QE Grocery',
          category: categoryName,
          notes: 'qe-budget-impact',
          debit: '25.00',
        });
      });

      await test.step('Verify budget impact and transaction drill-down', async () => {
        const budgetPage = await navigation.goToBudgetPage();

        await expect
          .poll(() => getCategoryBalanceCents(budgetPage, categoryName))
          .toBe(startingCategoryBalance - 2500);

        const budgetRow = getBudgetCategoryRow(budgetPage, categoryName);
        await budgetRow.getByTestId('category-month-spent').click();
        const drillDownPage = new AccountPage(page);

        await expect(page).toHaveURL(/\/accounts/);
        await expect(
          drillDownPage.transactionTableRow.filter({
            hasText: 'qe-budget-impact',
          }),
        ).toBeVisible();
      });
    });
  });

  async function importCsv(accountPage: AccountPage) {
    const fileChooserPromise = page.waitForEvent('filechooser');
    await accountPage.page.getByRole('button', { name: 'Import' }).click();

    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles(join(__dirname, 'data/test.csv'));

    const importButton = accountPage.page.getByRole('button', {
      name: /Import \d+ transactions/,
    });

    await importButton.waitFor({ state: 'visible' });
    await importButton.click();
    await expect(importButton).not.toBeVisible();
  }
});
