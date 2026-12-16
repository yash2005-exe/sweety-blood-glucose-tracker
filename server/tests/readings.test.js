const { signedInAgent, withTz, addReading, request, app } = require('./helpers');
const { Reading } = require('../src/models');
const { todayInTimeZone } = require('../src/utils/dates');

const DATE = '2026-03-10';
const reading = (over = {}) => ({ date: DATE, slot: 'MORNING', value: 110, ...over });

describe('creating readings', () => {
  test('creates a reading and returns it', async () => {
    const { agent, user } = await signedInAgent();
    const res = await addReading(agent, reading());

    expect(res.status).toBe(201);
    expect(res.body.data.reading).toMatchObject({ userId: user.id, date: DATE, slot: 'MORNING', value: 110 });
    expect(res.body.data.reading.id).toBeDefined();
    expect(res.body.data.reading.createdAt).toBeDefined();
    expect(res.body.data.reading.updatedAt).toBeDefined();
  });

  test('stores the date exactly as sent (no timezone shift)', async () => {
    const { agent } = await signedInAgent();
    const res = await agent
      .post('/api/readings')
      .set('X-Timezone', 'Pacific/Kiritimati')
      .send(reading({ date: '2026-01-01' }));
    expect(res.status).toBe(201);
    expect(res.body.data.reading.date).toBe('2026-01-01');
    const row = await Reading.findByPk(res.body.data.reading.id);
    expect(row.date).toBe('2026-01-01');
  });

  test('missing value -> "Please enter a glucose value."', async () => {
    const { agent } = await signedInAgent();
    const res = await addReading(agent, { date: DATE, slot: 'MORNING' });
    expect(res.status).toBe(422);
    expect(res.body.errors.value).toBe('Please enter a glucose value.');
  });

  test.each([[''], [null]])('blank value %p is treated as missing', async (blank) => {
    const { agent } = await signedInAgent();
    const res = await addReading(agent, reading({ value: blank }));
    expect(res.status).toBe(422);
    expect(res.body.errors.value).toBe('Please enter a glucose value.');
  });

  test.each([[39], [0], [-5], [601], [100000]])('value %p is out of range', async (value) => {
    const { agent } = await signedInAgent();
    const res = await addReading(agent, reading({ value }));
    expect(res.status).toBe(422);
    expect(res.body.errors.value).toBe('Value must be between 40 and 600 mg/dl.');
  });

  test.each([[40], [600]])('boundary value %p is accepted', async (value) => {
    const { agent } = await signedInAgent();
    expect((await addReading(agent, reading({ value }))).status).toBe(201);
  });

  test.each([[100.5], ['100.5'], ['abc']])('non-whole value %p is rejected', async (value) => {
    const { agent } = await signedInAgent();
    const res = await addReading(agent, reading({ value }));
    expect(res.status).toBe(422);
    expect(res.body.errors.value).toBe('Value must be a whole number.');
  });

  test('rejects an invalid slot and an impossible calendar date', async () => {
    const { agent } = await signedInAgent();
    const badSlot = await addReading(agent, reading({ slot: 'MIDNIGHT' }));
    expect(badSlot.status).toBe(422);
    expect(badSlot.body.errors.slot).toBeDefined();

    const badDate = await addReading(agent, reading({ date: '2026-02-30' }));
    expect(badDate.status).toBe(422);
    expect(badDate.body.errors.date).toBeDefined();
  });

  test('rejects a future date', async () => {
    const { agent } = await signedInAgent();
    const res = await addReading(agent, reading({ date: '2999-01-01' }));
    expect(res.status).toBe(422);
    expect(res.body.errors.date).toBe('Date cannot be in the future.');
  });

  test('rejects tomorrow but accepts today (in the caller timezone)', async () => {
    const { agent } = await signedInAgent();
    const today = todayInTimeZone('UTC');
    const [y, m, d] = today.split('-').map(Number);
    const tomorrow = new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);

    expect((await addReading(agent, reading({ date: tomorrow }))).status).toBe(422);
    expect((await addReading(agent, reading({ date: today }))).status).toBe(201);
  });

  test('duplicate slot on the same day -> 409 with a friendly message', async () => {
    const { agent } = await signedInAgent();
    await addReading(agent, reading({ slot: 'AFTER_LUNCH' }));
    const res = await addReading(agent, reading({ slot: 'AFTER_LUNCH', value: 150 }));

    expect(res.status).toBe(409);
    expect(res.body.message).toBe('You already have an After lunch reading for this date.');
    expect(res.body.errors.slot).toBeDefined();
  });

  test('the same slot is fine on a different day', async () => {
    const { agent } = await signedInAgent();
    await addReading(agent, reading());
    expect((await addReading(agent, reading({ date: '2026-03-11' }))).status).toBe(201);
  });

  test('a fifth reading on one day is refused with the max-4 message', async () => {
    const { agent } = await signedInAgent();
    for (const slot of ['MORNING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER']) {
      expect((await addReading(agent, reading({ slot }))).status).toBe(201);
    }
    const res = await addReading(agent, reading({ slot: 'MORNING', value: 99 }));
    expect(res.status).toBe(409);
    expect(res.body.message).toBe('You can add only 4 readings per day.');
    expect(await Reading.count()).toBe(4);
  });

  test('concurrent requests cannot exceed one reading per slot or four per day', async () => {
    const { agent } = await signedInAgent();
    const slots = ['MORNING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER'];
    // 12 simultaneous requests: each slot is attempted 3 times.
    const results = await Promise.all(
      Array.from({ length: 12 }, (_, i) => addReading(agent, reading({ slot: slots[i % 4], value: 100 + i })))
    );
    const created = results.filter((r) => r.status === 201).length;
    expect(created).toBe(4);
    expect(results.filter((r) => r.status === 409).length).toBe(8);
    expect(await Reading.count()).toBe(4);
  });

  test('database constraints are a backstop even if the service is bypassed', async () => {
    const { user } = await signedInAgent();
    await Reading.create({ userId: user.id, date: DATE, slot: 'MORNING', value: 100 });
    await expect(Reading.create({ userId: user.id, date: DATE, slot: 'MORNING', value: 101 })).rejects.toThrow();
    await expect(Reading.create({ userId: user.id, date: DATE, slot: 'AFTER_LUNCH', value: 10 }, { validate: false })).rejects.toThrow();
  });
});

describe('reading, listing, editing and deleting', () => {
  test('GET /api/readings lists newest date first with slots in daily order, with pagination', async () => {
    const { agent } = await signedInAgent();
    await addReading(agent, reading({ date: '2026-03-09', slot: 'AFTER_DINNER', value: 140 }));
    await addReading(agent, reading({ date: '2026-03-10', slot: 'AFTER_LUNCH', value: 130 }));
    await addReading(agent, reading({ date: '2026-03-10', slot: 'MORNING', value: 95 }));

    const res = await agent.get('/api/readings');
    expect(res.status).toBe(200);
    expect(res.body.data.readings.map((r) => [r.date, r.slot])).toEqual([
      ['2026-03-10', 'MORNING'],
      ['2026-03-10', 'AFTER_LUNCH'],
      ['2026-03-09', 'AFTER_DINNER'],
    ]);
    expect(res.body.data.pagination).toEqual({ page: 1, limit: 20, total: 3, totalPages: 1 });

    const page2 = await agent.get('/api/readings?limit=2&page=2');
    expect(page2.body.data.readings).toHaveLength(1);
    expect(page2.body.data.pagination).toMatchObject({ page: 2, limit: 2, total: 3, totalPages: 2 });

    const filtered = await agent.get('/api/readings?from=2026-03-10&to=2026-03-10&slot=MORNING');
    expect(filtered.body.data.readings).toHaveLength(1);
  });

  test('GET /api/readings/:id returns one reading', async () => {
    const { agent } = await signedInAgent();
    const { body } = await addReading(agent, reading());
    const res = await agent.get(`/api/readings/${body.data.reading.id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.reading.value).toBe(110);
  });

  test('edits a reading and bumps updatedAt', async () => {
    const { agent } = await signedInAgent();
    const created = (await addReading(agent, reading())).body.data.reading;
    await new Promise((r) => setTimeout(r, 15));

    const res = await withTz(agent.put(`/api/readings/${created.id}`)).send(reading({ value: 180, slot: 'AFTER_BREAKFAST' }));
    expect(res.status).toBe(200);
    expect(res.body.data.reading).toMatchObject({ id: created.id, value: 180, slot: 'AFTER_BREAKFAST' });
    expect(new Date(res.body.data.reading.updatedAt).getTime()).toBeGreaterThan(new Date(created.updatedAt).getTime());
    expect(res.body.data.reading.createdAt).toBe(created.createdAt);
  });

  test('saving a reading without changing its slot does not clash with itself', async () => {
    const { agent } = await signedInAgent();
    const created = (await addReading(agent, reading())).body.data.reading;
    const res = await withTz(agent.put(`/api/readings/${created.id}`)).send(reading({ value: 120 }));
    expect(res.status).toBe(200);
    expect(res.body.data.reading.value).toBe(120);
  });

  test('editing into a slot that is already taken is a 409; into another day is checked too', async () => {
    const { agent } = await signedInAgent();
    const a = (await addReading(agent, reading({ slot: 'MORNING' }))).body.data.reading;
    await addReading(agent, reading({ slot: 'AFTER_LUNCH' }));

    const clash = await withTz(agent.put(`/api/readings/${a.id}`)).send(reading({ slot: 'AFTER_LUNCH' }));
    expect(clash.status).toBe(409);
    expect(clash.body.message).toMatch(/already have an After lunch reading/);

    for (const slot of ['MORNING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER']) {
      await addReading(agent, reading({ date: '2026-03-12', slot }));
    }
    const full = await withTz(agent.put(`/api/readings/${a.id}`)).send(reading({ date: '2026-03-12' }));
    expect(full.status).toBe(409);
    expect(full.body.message).toBe('You can add only 4 readings per day.');
  });

  test('edit validates value and future date', async () => {
    const { agent } = await signedInAgent();
    const a = (await addReading(agent, reading())).body.data.reading;
    const low = await withTz(agent.put(`/api/readings/${a.id}`)).send(reading({ value: 10 }));
    expect(low.status).toBe(422);
    const future = await withTz(agent.put(`/api/readings/${a.id}`)).send(reading({ date: '2999-01-01' }));
    expect(future.status).toBe(422);
  });

  test('deletes a reading (and it is gone afterwards)', async () => {
    const { agent } = await signedInAgent();
    const a = (await addReading(agent, reading())).body.data.reading;
    const res = await agent.delete(`/api/readings/${a.id}`);
    expect(res.status).toBe(200);
    expect((await agent.get(`/api/readings/${a.id}`)).status).toBe(404);
    expect(await Reading.count()).toBe(0);
  });

  test('unknown and malformed ids return 404', async () => {
    const { agent } = await signedInAgent();
    expect((await agent.get('/api/readings/00000000-0000-4000-8000-000000000000')).status).toBe(404);
    expect((await agent.get('/api/readings/not-a-uuid')).status).toBe(404);
    expect((await agent.delete('/api/readings/not-a-uuid')).status).toBe(404);
  });
});

describe('ownership protection', () => {
  test('a user can never read, edit or delete another user\'s reading, nor see it in lists', async () => {
    const alice = await signedInAgent({ email: 'alice@example.com' });
    const bob = await signedInAgent({ email: 'bob@example.com' });
    const secret = (await addReading(alice.agent, reading({ value: 222 }))).body.data.reading;

    expect((await bob.agent.get(`/api/readings/${secret.id}`)).status).toBe(404);
    expect((await withTz(bob.agent.put(`/api/readings/${secret.id}`)).send(reading({ value: 50 }))).status).toBe(404);
    expect((await bob.agent.delete(`/api/readings/${secret.id}`)).status).toBe(404);

    const bobList = await bob.agent.get('/api/readings');
    expect(bobList.body.data.readings).toHaveLength(0);

    // Alice's reading is untouched.
    const still = await alice.agent.get(`/api/readings/${secret.id}`);
    expect(still.body.data.reading.value).toBe(222);
  });

  test('two users can log the same slot on the same day independently', async () => {
    const alice = await signedInAgent();
    const bob = await signedInAgent();
    expect((await addReading(alice.agent, reading())).status).toBe(201);
    expect((await addReading(bob.agent, reading())).status).toBe(201);
  });
});

test('unknown API routes return a JSON 404', async () => {
  const res = await request(app).get('/api/nope');
  expect(res.status).toBe(404);
  expect(res.body.success).toBe(false);
});
