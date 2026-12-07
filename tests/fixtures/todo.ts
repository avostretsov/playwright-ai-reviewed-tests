import { test as base, type Locator, type Page } from '@playwright/test';

export const TODO_URL = 'https://demo.playwright.dev/todomvc/';

/** Thin page object for TodoMVC; every locator is role- or test-id based. */
export class TodoPage {
  readonly newTodo: Locator;
  readonly items: Locator;
  readonly titles: Locator;
  readonly count: Locator;

  constructor(readonly page: Page) {
    this.newTodo = page.getByRole('textbox', { name: 'What needs to be done?' });
    this.items = page.getByTestId('todo-item');
    this.titles = page.getByTestId('todo-title');
    this.count = page.getByTestId('todo-count');
  }

  async goto() {
    await this.page.goto(TODO_URL);
  }

  async addTodos(...titles: string[]) {
    for (const title of titles) {
      await this.newTodo.fill(title);
      await this.newTodo.press('Enter');
    }
  }

  async complete(title: string) {
    await this.items.filter({ hasText: title }).getByRole('checkbox', { name: 'Toggle Todo' }).check();
  }

  async filter(name: 'All' | 'Active' | 'Completed') {
    await this.page.getByRole('link', { name }).click();
  }
}

/** Each test gets a fresh browser context (empty localStorage) with TodoMVC already open. */
export const test = base.extend<{ todoPage: TodoPage }>({
  todoPage: async ({ page }, use) => {
    const todoPage = new TodoPage(page);
    await todoPage.goto();
    await use(todoPage);
  },
});

export { expect } from '@playwright/test';
