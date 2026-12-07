import { test, expect, type APIRequestContext } from '@playwright/test';
import { faker } from '@faker-js/faker';

const BASE = 'https://restful-booker.herokuapp.com';
const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };

type Booking = {
  firstname: string;
  lastname: string;
  totalprice: number;
  depositpaid: boolean;
  bookingdates: { checkin: string; checkout: string };
  additionalneeds: string;
};

const isoDate = (d: Date) => d.toISOString().slice(0, 10);

function randomBooking(): Booking {
  const checkin = faker.date.soon({ days: 365 });
  const checkout = new Date(checkin.getTime() + faker.number.int({ min: 1, max: 14 }) * 86_400_000);
  return {
    firstname: faker.person.firstName(),
    lastname: faker.person.lastName(),
    totalprice: faker.number.int({ min: 50, max: 5000 }),
    depositpaid: faker.datatype.boolean(),
    bookingdates: { checkin: isoDate(checkin), checkout: isoDate(checkout) },
    additionalneeds: faker.helpers.arrayElement(['Breakfast', 'Late checkout', 'Airport transfer']),
  };
}

async function createBooking(request: APIRequestContext, booking: Booking): Promise<number> {
  // Attach the random data so a failing run can be reproduced from the report.
  await test.info().attach('booking-request', { body: JSON.stringify(booking, null, 2), contentType: 'application/json' });

  const res = await request.post(`${BASE}/booking`, { headers, data: booking });
  expect(res.status()).toBe(200); // this API answers 200 (not 201) on create
  const body = await res.json();
  expect(Number.isInteger(body.bookingid) && body.bookingid > 0, `bookingid=${body.bookingid}`).toBe(true);
  expect(body.booking).toEqual(booking); // the create response echoes exactly what we sent
  return body.bookingid;
}

test.describe('Restful Booker API', () => {
  test('create a booking and read it back', async ({ request }) => {
    const booking = randomBooking();
    const id = await createBooking(request, booking);

    const getRes = await request.get(`${BASE}/booking/${id}`, { headers });
    expect(getRes.status()).toBe(200);
    expect(await getRes.json()).toEqual(booking); // every field, not just names
  });

  test('returns 404 for a booking that was deleted', async ({ request }) => {
    // A random ID is unreliable here: IDs are small and reused, and the API parses
    // "3f2b..." as 3, so a random UUID can return someone else's booking.
    // Instead: create a booking, delete it, then prove it is gone.
    const id = await createBooking(request, randomBooking());

    // Public demo credentials published in the API docs (/apidoc).
    const authRes = await request.post(`${BASE}/auth`, {
      headers,
      data: { username: 'admin', password: 'password123' },
    });
    expect(authRes.status()).toBe(200);
    const { token } = await authRes.json();
    expect(token, 'auth token').toEqual(expect.any(String));

    const delRes = await request.delete(`${BASE}/booking/${id}`, { headers: { Cookie: `token=${token}` } });
    expect(delRes.status()).toBe(201); // this API answers 201 "Created" on delete

    const getRes = await request.get(`${BASE}/booking/${id}`, { headers });
    expect(getRes.status()).toBe(404);
    expect(await getRes.text()).toBe('Not Found');
  });
});
