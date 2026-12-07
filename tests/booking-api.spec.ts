import { test, expect } from '@playwright/test';

const BASE = 'https://restful-booker.herokuapp.com';
const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };

test.describe('Restful Booker API', () => {
  test('create a booking and read it back', async ({ request }) => {
    const booking = {
      firstname: 'Ada',
      lastname: 'Lovelace',
      totalprice: 123,
      depositpaid: true,
      bookingdates: { checkin: '2027-01-10', checkout: '2027-01-15' },
      additionalneeds: 'Breakfast',
    };

    const createRes = await request.post(`${BASE}/booking`, { headers, data: booking });
    expect(createRes.ok()).toBeTruthy();
    const created = await createRes.json();
    expect(created.bookingid).toBeDefined();

    const getRes = await request.get(`${BASE}/booking/${created.bookingid}`, { headers });
    expect(getRes.status()).toBe(200);
    const fetched = await getRes.json();
    expect(fetched.firstname).toBe(booking.firstname);
    expect(fetched.lastname).toBe(booking.lastname);
  });

  test('returns 404 for a booking that does not exist', async ({ request }) => {
    const res = await request.get(`${BASE}/booking/999999999`, { headers });
    expect(res.status()).toBe(404);
    expect(await res.text()).toBe('Not Found');
  });
});
