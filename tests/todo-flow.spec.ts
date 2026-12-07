import { test, expect } from '@playwright/test';

test.describe('TodoMVC end-to-end flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('https://demo.playwright.dev/todomvc');
  });

  test('add, complete and filter todos with correct item count', async ({ page }) => {
    const newTodo = page.getByRole('textbox', { name: 'What needs to be done?' });

    // Add three todos
    for (const title of ['Buy milk', 'Write tests', 'Review PR']) {
      await newTodo.fill(title);
      await newTodo.press('Enter');
    }

    const items = page.getByTestId('todo-item');
    await expect(items).toHaveCount(3);
    await expect(page.getByTestId('todo-count')).toBeVisible();

    // Complete one todo
    await items.filter({ hasText: 'Buy milk' }).getByRole('checkbox', { name: 'Toggle Todo' }).check();

    // Filter: Active
    await page.getByRole('link', { name: 'Active' }).click();
    await expect(page).toHaveURL(/#\/active$/);
    await expect(items).toHaveCount(2);

    // Filter: Completed
    await page.getByRole('link', { name: 'Completed' }).click();
    await expect(page).toHaveURL(/#\/completed$/);
    await expect(items).toHaveCount(1);

    // Filter: All
    await page.getByRole('link', { name: 'All' }).click();
    await expect(items).toHaveCount(3);
  });
});
