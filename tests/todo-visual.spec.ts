import { test, expect } from '@playwright/test';

test('todo list visual snapshot', async ({ page }) => {
  await page.goto('https://demo.playwright.dev/todomvc');
  const newTodo = page.getByRole('textbox', { name: 'What needs to be done?' });

  // One item contains a timestamp, so its text changes on every run (dynamic content).
  const items = ['Buy milk', 'Write tests', `Created at ${new Date().toISOString()}`];
  for (const title of items) {
    await newTodo.fill(title);
    await newTodo.press('Enter');
  }
  await page
    .getByTestId('todo-item')
    .filter({ hasText: 'Buy milk' })
    .getByRole('checkbox', { name: 'Toggle Todo' })
    .check();

  await expect(page.getByTestId('todo-item')).toHaveCount(3);

  // Mask the timestamped title so the snapshot is stable between runs.
  const dynamicTitle = page.getByTestId('todo-title').filter({ hasText: 'Created at' });
  await expect(page.locator('.todoapp')).toHaveScreenshot('todo-list.png', {
    mask: [dynamicTitle],
  });
});
