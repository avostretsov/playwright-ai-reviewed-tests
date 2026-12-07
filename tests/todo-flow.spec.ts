import { test, expect, TODO_URL } from './fixtures/todo';

test('add, complete and filter todos with correct item count', async ({ todoPage, page }) => {
  await todoPage.addTodos('Buy milk', 'Write tests', 'Review PR');

  await expect(todoPage.titles).toHaveText(['Buy milk', 'Write tests', 'Review PR']);
  await expect(todoPage.count).toHaveText('3 items left');

  // Completing an item lowers the counter.
  await todoPage.complete('Buy milk');
  await expect(todoPage.count).toHaveText('2 items left');

  // Active: exact URL and exactly the incomplete items, in order.
  await todoPage.filter('Active');
  await expect(page).toHaveURL(`${TODO_URL}#/active`);
  await expect(todoPage.titles).toHaveText(['Write tests', 'Review PR']);

  // Completed: exact URL and only the completed item. Counter still counts active items.
  await todoPage.filter('Completed');
  await expect(page).toHaveURL(`${TODO_URL}#/completed`);
  await expect(todoPage.titles).toHaveText(['Buy milk']);
  await expect(todoPage.count).toHaveText('2 items left');

  // All: everything is back. Completing one more switches the counter to singular.
  await todoPage.filter('All');
  await expect(page).toHaveURL(`${TODO_URL}#/`);
  await expect(todoPage.titles).toHaveText(['Buy milk', 'Write tests', 'Review PR']);
  await todoPage.complete('Write tests');
  await expect(todoPage.count).toHaveText('1 item left');
});
