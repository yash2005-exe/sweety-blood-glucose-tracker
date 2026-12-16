const { signedInAgent, addReading } = require('./helpers');
const { Reading } = require('../src/models');
const { previousMonthRange, firstOfMonth, todayInTimeZone, parseISODate } = require('../src/utils/dates');

const seedReadings = (userId, rows) => Reading.bulkCreate(rows.map(([date, slot, value]) => ({ userId, date, slot, value })));

describe('GET /api/reports/daily', () => {
  test('computes highest, lowest, average (1 decimal), count and lists readings in slot order', async () => {
    const { agent } = await signedInAgent();
    await addReading(agent, { date: '2026-10-15', slot: 'AFTER_LUNCH', value: 151 });
    await addReading(agent, { date: '2026-10-15', slot: 'MORNING', value: 90 });
    await addReading(agent, { date: '2026-10-15', slot: 'AFTER_BREAKFAST', value: 120 });
    await addReading(agent, { date: '2026-10-14', slot: 'MORNING', value: 300 }); // different day: excluded

    const res = await agent.get('/api/reports/daily?date=2026-10-15');
    expect(res.status).toBe(200);
    const { summary, readings, isEmpty, range } = res.body.data;
    expect(summary).toEqual({ count: 3, highest: 151, lowest: 90, average: 120.3 }); // (90+120+151)/3 = 120.33
    expect(isEmpty).toBe(false);
    expect(range).toEqual({ from: '2026-10-15', to: '2026-10-15' });
    expect(readings.map((r) => [r.slot, r.value])).toEqual([
      ['MORNING', 90],
      ['AFTER_BREAKFAST', 120],
      ['AFTER_LUNCH', 151],
    ]);
  });

  test('rounds the average to one decimal place', async () => {
    const { agent } = await signedInAgent();
    await addReading(agent, { date: '2026-10-15', slot: 'MORNING', value: 100 });
    await addReading(agent, { date: '2026-10-15', slot: 'AFTER_BREAKFAST', value: 101 });
    const res = await agent.get('/api/reports/daily?date=2026-10-15');
    expect(res.body.data.summary.average).toBe(100.5);
  });

  test('empty day returns a friendly empty payload, not an error', async () => {
    const { agent } = await signedInAgent();
    const res = await agent.get('/api/reports/daily?date=2026-10-15');
    expect(res.status).toBe(200);
    expect(res.body.data.isEmpty).toBe(true);
    expect(res.body.data.summary).toEqual({ count: 0, highest: null, lowest: null, average: null });
    expect(res.body.data.readings).toEqual([]);
  });

  test('rejects missing or invalid date', async () => {
    const { agent } = await signedInAgent();
    expect((await agent.get('/api/reports/daily')).status).toBe(422);
    expect((await agent.get('/api/reports/daily?date=15-10-2026')).status).toBe(422);
    expect((await agent.get('/api/reports/daily?date=2026-02-30')).status).toBe(422);
  });
});

describe('GET /api/reports/month-to-date', () => {
  test('covers the 1st of the selected month through the selected date, inclusive', async () => {
    const { user, agent } = await signedInAgent();
    await seedReadings(user.id, [
      ['2026-09-30', 'MORNING', 500], // previous month: excluded
      ['2026-10-01', 'MORNING', 100], // first day: included
      ['2026-10-10', 'MORNING', 140],
      ['2026-10-15', 'MORNING', 180], // selected date: included
      ['2026-10-16', 'MORNING', 400], // after selected date: excluded
    ]);
    const res = await agent.get('/api/reports/month-to-date?date=2026-10-15');
    expect(res.status).toBe(200);
    expect(res.body.data.range).toEqual({ from: '2026-10-01', to: '2026-10-15' });
    expect(res.body.data.summary).toEqual({ count: 3, highest: 180, lowest: 100, average: 140 });
  });

  test('works on the 1st of a month (single-day range)', async () => {
    const { user, agent } = await signedInAgent();
    await seedReadings(user.id, [['2026-11-01', 'MORNING', 111], ['2026-10-31', 'MORNING', 999 - 400]]);
    const res = await agent.get('/api/reports/month-to-date?date=2026-11-01');
    expect(res.body.data.range).toEqual({ from: '2026-11-01', to: '2026-11-01' });
    expect(res.body.data.summary.count).toBe(1);
  });

  test('empty range', async () => {
    const { agent } = await signedInAgent();
    const res = await agent.get('/api/reports/month-to-date?date=2026-10-15');
    expect(res.body.data.isEmpty).toBe(true);
    expect(res.body.data.summary.average).toBeNull();
  });
});

describe('GET /api/reports/previous-month', () => {
  test('covers the entire previous calendar month (1-30 September for a mid-October date)', async () => {
    const { user, agent } = await signedInAgent();
    await seedReadings(user.id, [
      ['2026-08-31', 'MORNING', 400], // excluded
      ['2026-09-01', 'MORNING', 80], // included
      ['2026-09-15', 'AFTER_LUNCH', 160],
      ['2026-09-30', 'AFTER_DINNER', 120], // included
      ['2026-10-01', 'MORNING', 300], // excluded
    ]);
    const res = await agent.get('/api/reports/previous-month?date=2026-10-15');
    expect(res.status).toBe(200);
    expect(res.body.data.range).toEqual({ from: '2026-09-01', to: '2026-09-30' });
    expect(res.body.data.summary).toEqual({ count: 3, highest: 160, lowest: 80, average: 120 });
  });

  test('January -> December of the previous year (year boundary)', async () => {
    const { user, agent } = await signedInAgent();
    await seedReadings(user.id, [['2025-12-31', 'MORNING', 99], ['2026-01-01', 'MORNING', 500]]);
    const res = await agent.get('/api/reports/previous-month?date=2026-01-20');
    expect(res.body.data.range).toEqual({ from: '2025-12-01', to: '2025-12-31' });
    expect(res.body.data.summary).toMatchObject({ count: 1, highest: 99 });
  });

  test('March of a leap year includes 29 February; non-leap years end on the 28th', async () => {
    const { user, agent } = await signedInAgent();
    await seedReadings(user.id, [['2024-02-29', 'MORNING', 123], ['2024-03-01', 'MORNING', 500]]);
    const leap = await agent.get('/api/reports/previous-month?date=2024-03-10');
    expect(leap.body.data.range).toEqual({ from: '2024-02-01', to: '2024-02-29' });
    expect(leap.body.data.summary).toMatchObject({ count: 1, highest: 123 });

    const common = await agent.get('/api/reports/previous-month?date=2026-03-10');
    expect(common.body.data.range).toEqual({ from: '2026-02-01', to: '2026-02-28' });
  });

  test('empty previous month', async () => {
    const { agent } = await signedInAgent();
    const res = await agent.get('/api/reports/previous-month?date=2026-10-15');
    expect(res.status).toBe(200);
    expect(res.body.data.isEmpty).toBe(true);
  });
});

describe('report isolation and summary', () => {
  test('reports only include the authenticated user\'s data', async () => {
    const alice = await signedInAgent();
    const bob = await signedInAgent();
    await addReading(alice.agent, { date: '2026-10-15', slot: 'MORNING', value: 100 });
    await addReading(bob.agent, { date: '2026-10-15', slot: 'MORNING', value: 500 });

    const res = await alice.agent.get('/api/reports/daily?date=2026-10-15');
    expect(res.body.data.summary).toMatchObject({ count: 1, highest: 100, lowest: 100, average: 100 });
    const mtd = await bob.agent.get('/api/reports/month-to-date?date=2026-10-15');
    expect(mtd.body.data.summary).toMatchObject({ count: 1, highest: 500 });
  });

  test('summary returns overall stats, latest reading and today\'s progress', async () => {
    const { agent } = await signedInAgent();
    const today = todayInTimeZone('UTC');
    await addReading(agent, { date: '2026-01-05', slot: 'MORNING', value: 200 });
    await addReading(agent, { date: today, slot: 'MORNING', value: 100 });
    await addReading(agent, { date: today, slot: 'AFTER_BREAKFAST', value: 140 });

    const res = await agent.get('/api/reports/summary').set('X-Timezone', 'UTC');
    expect(res.status).toBe(200);
    const d = res.body.data;
    expect(d.overall).toEqual({ count: 3, highest: 200, lowest: 100, average: 146.7 });
    expect(d.today.count).toBe(2);
    expect(d.latest).toMatchObject({ date: today, slot: 'AFTER_BREAKFAST', value: 140 });
    expect(d.recent).toHaveLength(3);
  });

  test('summary for a brand-new user is empty, not an error', async () => {
    const { agent } = await signedInAgent();
    const res = await agent.get('/api/reports/summary');
    expect(res.status).toBe(200);
    expect(res.body.data.latest).toBeNull();
    expect(res.body.data.overall.count).toBe(0);
  });
});

describe('date utilities', () => {
  test.each([
    ['2026-10-15', { from: '2026-09-01', to: '2026-09-30' }],
    ['2026-01-01', { from: '2025-12-01', to: '2025-12-31' }],
    ['2024-03-31', { from: '2024-02-01', to: '2024-02-29' }],
    ['2100-03-01', { from: '2100-02-01', to: '2100-02-28' }], // 2100 is not a leap year
    ['2000-03-01', { from: '2000-02-01', to: '2000-02-29' }], // 2000 is a leap year
    ['2026-03-31', { from: '2026-02-01', to: '2026-02-28' }],
    ['2026-05-31', { from: '2026-04-01', to: '2026-04-30' }],
  ])('previousMonthRange(%s)', (input, expected) => {
    expect(previousMonthRange(input)).toEqual(expected);
  });

  test('firstOfMonth and parseISODate', () => {
    expect(firstOfMonth('2026-10-15')).toBe('2026-10-01');
    expect(parseISODate('2024-02-29')).toEqual({ y: 2024, m: 2, d: 29 });
    expect(parseISODate('2026-02-29')).toBeNull();
    expect(parseISODate('2026-13-01')).toBeNull();
    expect(parseISODate('26-1-1')).toBeNull();
  });
});
