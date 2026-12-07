import { test, expect } from '@playwright/test';

test('GraphQL: query a country and check fields and types', async ({ request }) => {
  const res = await request.post('https://countries.trevorblades.com/', {
    data: {
      query: `{ country(code: "JP") { code name capital currency languages { code name } continent { name } } }`,
    },
  });
  expect(res.status()).toBe(200);

  const body = await res.json();
  expect(body.errors).toBeUndefined();
  const country = body.data.country;

  expect(country).toMatchObject({
    code: 'JP',
    name: 'Japan',
    capital: 'Tokyo',
    currency: 'JPY',
    continent: { name: 'Asia' },
  });
  expect(typeof country.code).toBe('string');
  expect(typeof country.name).toBe('string');
  expect(Array.isArray(country.languages)).toBe(true);
  expect(country.languages).toContainEqual({ code: 'ja', name: 'Japanese' });
});
