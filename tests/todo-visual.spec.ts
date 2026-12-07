import { test, expect } from './fixtures/todo';

test('todo list visual snapshot', async ({ todoPage, page }) => {
  // One item contains a timestamp, so its text changes on every run (dynamic content).
  await todoPage.addTodos('Buy milk', 'Write tests', `Created at ${new Date().toISOString()}`);
  await todoPage.complete('Buy milk');

  // Assert state before the screenshot, so a failure says *what* is wrong, not just "pixels differ".
  await expect(todoPage.items).toHaveCount(3);
  await expect(todoPage.count).toHaveText('2 items left');

  // Move the mouse off the list: a hovered row shows its × delete button and would make the image flaky.
  await page.mouse.move(0, 0);

  // Mask the timestamped title so the snapshot is stable between runs.
  const dynamicTitle = todoPage.titles.filter({ hasText: 'Created at' });
  await expect(page).toHaveScreenshot('todo-list.png', {
    mask: [dynamicTitle],
  });
});
