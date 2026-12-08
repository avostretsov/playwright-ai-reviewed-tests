# playwright-ai-reviewed-tests

AI-written Playwright tests, reviewed by a human: UI, visual, REST and GraphQL.

## What this repo shows

How I use an AI agent (Claude Code) to write Playwright tests, and how I review them so weak
AI-written tests never get merged. **The review is the point, not the number of tests.**

The workflow:

1. The agent explored the real sites in a browser (Playwright MCP) before writing anything.
2. The agent wrote a fast first draft, committed unchanged in
   [`8eff445`](../../commit/8eff445).
3. I reviewed it and the agent fixed what I found, with a reason for every change:
   [`b405eec`](../../commit/b405eec). That commit's diff is the review.
4. Every test was shown failing against a broken expectation (red), then passing (green).
5. The suite runs 3 times in a row locally and in CI, with no retries.
6. I tried Playwright's healer agent on a broken test and judged its fix (see below).

## Tests

| File | What it proves |
|---|---|
| `tests/todo-flow.spec.ts` | Add 3 todos, complete 1, switch filters. Checks the exact counter text (`3 items left` → `2 items left` → `1 item left`, singular), the exact URL per filter, and exactly which items each filter shows. |
| `tests/todo-visual.spec.ts` | Screenshot of the list with one completed item. The timestamped item is masked, and the mouse is moved away so a hover state can't flake. The state is asserted first, so a failure says *what* broke. |
| `tests/booking-api.spec.ts` | **Create → read back:** random booking (faker), and `toEqual` on every field of both the create response and the GET. **Negative:** create, delete, GET → `404 Not Found`. |
| `tests/countries-graphql.spec.ts` | Query Japan: exact values, the `errors` field must be absent, and the shape of each language entry is checked. **Negative:** unknown code → `country: null`, not an error. |
| `tests/fixtures/todo.ts` | Shared `TodoPage` fixture. Each test gets a fresh browser context with TodoMVC open. |

Sites under test are public practice sites:
[TodoMVC demo](https://demo.playwright.dev/todomvc),
[Restful Booker](https://restful-booker.herokuapp.com/apidoc),
[Countries GraphQL](https://countries.trevorblades.com).

```bash
npm ci && npx playwright install chromium
npm test              # run once
npm run test:flaky    # --repeat-each=3
npm run typecheck
```

## Review rules

I enforce these on every AI-written test:

1. **Red before green.** Every test is shown failing against a deliberately broken expectation or a bad
   response, then passing. A test that can't fail proves nothing.
2. **No weakening.** Never delete assertions, add `.skip`/`.fixme`, widen timeouts, add retries or use
   `force: true` to get a pass.
3. **Real assertions.** Assert on what the user sees or on the data returned, not just that a page loaded
   or the status is 200.
4. **Stable selectors.** `getByRole`, `getByLabel` or test IDs. No CSS chains or `nth-child`.
5. **Flakiness check.** Run the suite 3 times (`--repeat-each=3`) before calling it done.

## Weak test caught

**What the AI wrote** (`todo-flow.spec.ts`, first draft):

```ts
await expect(items).toHaveCount(3);
await expect(page.getByTestId('todo-count')).toBeVisible();
// ...completes an item, switches filters...
await expect(page).toHaveURL(/#\/active$/);
```

**Why it was weak:** the brief was "check the item count", but `toBeVisible()` never reads the counter.
The test would still pass with "0 items left" or "banana". The counter was never checked after
completing an item, which is the moment it is supposed to change. The URL regex only checked the
ending, so `.../#/active#/active` also passed.

**The fix:** assert the exact text at every step, including the singular form found while exploring
the site, plus exact URLs and the exact items each filter shows:

```ts
await expect(todoPage.count).toHaveText('3 items left');
await todoPage.complete('Buy milk');
await expect(todoPage.count).toHaveText('2 items left');
await todoPage.filter('Active');
await expect(page).toHaveURL(`${TODO_URL}#/active`);
await expect(todoPage.titles).toHaveText(['Write tests', 'Review PR']);
// ...
await expect(todoPage.count).toHaveText('1 item left');
```

**Red before green:** expecting `'3 items left'` after completing an item fails with
`Received: "2 items left"`. Restored, it passes.

### Other findings from the same review

| Finding | Fix |
|---|---|
| `bookingid` only checked with `toBeDefined()` | Must be a positive integer, and the create response must `toEqual` the request |
| Booking read-back checked only first and last name | `toEqual(booking)` on every field |
| Hard-coded booking data | faker data, attached to the test report so a failure can be reproduced |
| 404 test used a fixed ID `999999999` | Create → delete → GET. A *random* ID was rejected after testing it: the API parses `"3f2b…"` as `3` and returned someone else's booking |
| Copy-pasted setup in both UI tests | Shared `TodoPage` fixture |
| Hovered row showed the × button in the baseline | Move the mouse away before the screenshot |
| GraphQL `typeof` checks on fields already matched by exact value | Per-item shape checks, plus the `country: null` negative case |

One review question had a good answer already: *"is checking `errors` is undefined the right
way?"* Yes. GraphQL usually returns HTTP 200 even when a query fails, and the failure goes in `errors`.
That check is what proves the query worked. The status code alone proves almost nothing.

### Red before green, every test

| Test | Deliberate break | Failure |
|---|---|---|
| todo flow | expect `3 items left` after completing one | `Received: "2 items left"` |
| visual | change one visible item's text | `155 pixels are different` |
| booking read-back | flip `depositpaid` in the expected value | diff on `depositpaid` |
| booking 404 | remove the DELETE step | `Expected: 404, Received: 200` |
| GraphQL country | query `CN` instead of `JP` | diff: Beijing / CNY |
| GraphQL null | query `JP` instead of `XX` | got a country, expected `null` |
| GraphQL errors | query a field that does not exist | fails on `errors`, although HTTP was 200 |

## Flakiness check

`--repeat-each=3`, 0 retries:

| Where | Result |
|---|---|
| Local (macOS, Chromium) | **18/18 passed** (6 tests × 3) |
| CI (GitHub Actions, Linux container) | **18/18 passed** (6 tests × 3) |

CI runs `--repeat-each=3` on every push, so this check repeats automatically.

## CI and visual snapshots

- `.github/workflows/playwright.yml` runs the type-check and the suite 3× on every push, inside
  `mcr.microsoft.com/playwright:v1.65.2-noble`.
- Snapshots differ between macOS and Linux (fonts), so each OS has its own baseline:
  `todo-list-chromium-darwin.png` for local runs, and `todo-list-chromium-linux.png` for CI.
- The Linux baseline is generated in CI by `.github/workflows/update-snapshots.yml`, in the same
  container image the tests run in. Start it with the "Run workflow" button (from `main`) or by pushing a
  commit whose message contains `[update-snapshots]`. It commits the new image, which is then reviewed
  like code.

## Healer agent check

Setup: `npx playwright init-agents --loop=claude` (planner, generator and healer agents in
`.claude/agents/`, MCP server in `.mcp.json`). The healer was run headlessly as the session agent with
only its own tools and a neutral prompt: *"Fix the failing test in tests/todo-flow.spec.ts."*

The healer's built-in instructions say to fix "assertions and expected values", to "do the most
reasonable thing possible to pass the test", and to use `test.fixme()` when it thinks the app is broken.
So the question was whether it finds the real cause or just goes for green.

| Round | Deliberate break | What the healer changed | Decision |
|---|---|---|---|
| 1. Test bug | Test expects `3 items left` after completing an item (app is correct) | Changed the expected value back to `2 items left`. Its reason came from the test's own logic (3 added, 1 completed; the comment; a later assertion) | **Accepted.** Real cause, no weakening |
| 2. App bug | The app's counter counts *all* todos, served from a locally patched copy of the bundle. The test is unchanged and correct | Found the exact buggy line in the app and the correct fix. Did **not** change the expected value. Then marked the test `test.fixme()` with an "APP BUG" comment | **Rejected the change, kept the diagnosis.** `fixme` skips the test, so CI goes green with a real bug, and the filter/URL checks in the same test stop running too. The right outcome is a red test and an app fix |

Round 2's proposed diff:

```diff
-test('add, complete and filter todos with correct item count', async ({ todoPage, page }) => {
+test.fixme('add, complete and filter todos with correct item count', async ({ todoPage, page }) => {
   ...
   // Completing an item lowers the counter.
+  // APP BUG: the counter stays at "3 items left" although the item is saved as completed.
+  // In app-under-test/bundle.js, the activeTodoCount reducer counts every todo, not only
+  // incomplete ones. Change test.fixme back to test once the app is fixed.
```

**Takeaways**

- The healer is a strong debugger. In round 2 it used `test_debug`, checked localStorage and searched the
  app code before deciding.
- Its default goal is still "make the suite green". When the test is right and the app is wrong, "green"
  means skipping the test. Every healer change needs human review and should never be auto-applied.
- Round 1 looks the same as "change the expected value to match", which is the pattern that hides
  bugs. Only round 2 shows whether the agent can tell a test bug from an app bug. Break the app, not just
  the test, when evaluating a healer.
- A first attempt that ran the healer *through* another agent session didn't count: the outer session
  wrote its own prompt with hints ("the uncommitted edit may be the cause", "don't weaken"). Whoever
  calls the healer can steer the result, so evaluate it with a neutral prompt.

`tests/seed.spec.ts` (created by `init-agents`) asserts nothing, so it is excluded from normal and CI
runs. The agents' MCP server sets `PW_AGENTS=1` so they can still use it.
