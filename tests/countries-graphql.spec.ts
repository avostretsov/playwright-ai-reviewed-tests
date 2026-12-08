import { test, expect, type APIRequestContext } from '@playwright/test';

const ENDPOINT = 'https://countries.trevorblades.com/';

async function gql(request: APIRequestContext, query: string) {
  const res = await request.post(ENDPOINT, { data: { query } });
  expect(res.status()).toBe(200);
  const body = await res.json();
  // GraphQL usually returns HTTP 200 even when a query fails; the failure is in `errors`.
  // So this check, not the status code, is what proves the query actually worked.
  expect(body.errors, JSON.stringify(body.errors)).toBeUndefined();
  return body.data;
}

test.describe('Countries GraphQL API', () => {
  test('query a country and check fields and types', async ({ request }) => {
    const data = await gql(
      request,
      `{ country(code: "JP") { code name capital currency languages { code name } continent { code name } } }`,
    );

    // Exact values for stable reference data (an exact string is also a type check).
    expect(data.country).toMatchObject({
      code: 'JP',
      name: 'Japan',
      capital: 'Tokyo',
      currency: 'JPY',
      continent: { code: 'AS', name: 'Asia' },
    });

    // Types/shape for the list, where exact contents could grow over time.
    expect(data.country.languages).toEqual(expect.any(Array));
    expect(data.country.languages.length).toBeGreaterThan(0);
    for (const lang of data.country.languages) {
      expect(lang).toEqual({ code: expect.stringMatching(/^[a-z]{2,3}$/), name: expect.any(String) });
    }
    expect(data.country.languages).toContainEqual({ code: 'ja', name: 'Japanese' });
  });

  test('unknown country code returns null, not an error', async ({ request }) => {
    const data = await gql(request, `{ country(code: "XX") { code name } }`);
    expect(data).toEqual({ country: null });
  });
});
