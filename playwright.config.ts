import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  // seed.spec.ts is an empty starting point for the Playwright planner/generator agents.
  // It asserts nothing, so it is excluded from normal and CI runs. The agents' MCP server
  // sets PW_AGENTS=1 (see .mcp.json) so they can still use it.
  testIgnore: process.env.PW_AGENTS ? [] : ['**/seed.spec.ts'],
  fullyParallel: true,
  // Fail the build on CI if test.only is left in the source.
  forbidOnly: !!process.env.CI,
  // No retries anywhere: a retry would hide flakiness, which is exactly what this repo is meant to catch.
  retries: 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  // Snapshots are stored per platform: *-darwin.png locally, *-linux.png for CI.
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
