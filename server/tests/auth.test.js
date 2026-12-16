const bcrypt = require('bcrypt');
const { request, app, validUser, signedInAgent } = require('./helpers');
const { User } = require('../src/models');

describe('POST /api/auth/register', () => {
  test('registers a user, returns it without secrets and sets an HttpOnly cookie', async () => {
    const body = validUser();
    const res = await request(app).post('/api/auth/register').send(body);

    expect(res.status).toBe(201);
    expect(res.body.data.user).toMatchObject({ name: body.name, email: body.email });
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.user.password).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toMatch(/\$2[aby]\$/);
    const cookie = res.headers['set-cookie'].join(';');
    expect(cookie).toMatch(/sweety_token=/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
  });

  test('stores a bcrypt hash, never the plain-text password', async () => {
    const body = validUser();
    await request(app).post('/api/auth/register').send(body);
    const stored = await User.findOne({ where: { email: body.email } });

    expect(stored.passwordHash).not.toBe(body.password);
    expect(stored.passwordHash).toMatch(/^\$2[aby]\$/);
    expect(await bcrypt.compare(body.password, stored.passwordHash)).toBe(true);
  });

  test('rejects a duplicate email (case-insensitive) with 409', async () => {
    const body = validUser({ email: 'dup@example.com' });
    await request(app).post('/api/auth/register').send(body);
    const res = await request(app).post('/api/auth/register').send({ ...body, email: 'DUP@Example.com' });

    expect(res.status).toBe(409);
    expect(res.body.errors.email).toMatch(/already exists/i);
  });

  test.each([
    ['invalid email', { email: 'not-an-email' }, 'email'],
    ['short password', { password: 'Ab1' }, 'password'],
    ['password without a number', { password: 'NoNumbersHere' }, 'password'],
    ['password without an uppercase letter', { password: 'alllower123' }, 'password'],
    ['missing name', { name: '' }, 'name'],
  ])('rejects %s with 422', async (_label, override, field) => {
    const res = await request(app).post('/api/auth/register').send(validUser(override));
    expect(res.status).toBe(422);
    expect(res.body.errors[field]).toBeDefined();
  });
});

describe('POST /api/auth/login', () => {
  test('logs in with correct credentials', async () => {
    const creds = validUser({ email: 'login@example.com' });
    await request(app).post('/api/auth/register').send(creds);

    const res = await request(app).post('/api/auth/login').send({ email: 'LOGIN@example.com', password: creds.password });
    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe('login@example.com');
    expect(res.headers['set-cookie'].join(';')).toMatch(/sweety_token=/);
  });

  test('rejects a wrong password and an unknown email with the same 401 message', async () => {
    const creds = validUser();
    await request(app).post('/api/auth/register').send(creds);

    const wrongPw = await request(app).post('/api/auth/login').send({ email: creds.email, password: 'WrongPass123' });
    const unknown = await request(app).post('/api/auth/login').send({ email: 'nobody@example.com', password: 'WrongPass123' });

    expect(wrongPw.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrongPw.body.message).toBe('Invalid email or password.');
    expect(unknown.body.message).toBe(wrongPw.body.message);
  });
});

describe('session handling', () => {
  test('GET /api/auth/me returns the current user when logged in', async () => {
    const { agent, user } = await signedInAgent();
    const res = await agent.get('/api/auth/me');
    expect(res.status).toBe(200);
    expect(res.body.data.user.id).toBe(user.id);
  });

  test('logout clears the cookie and /me then returns 401', async () => {
    const { agent } = await signedInAgent();
    const out = await agent.post('/api/auth/logout');
    expect(out.status).toBe(200);
    expect(out.headers['set-cookie'].join(';')).toMatch(/sweety_token=;/);

    const res = await agent.get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  test('protected routes return 401 without a token', async () => {
    const calls = [
      request(app).get('/api/auth/me'),
      request(app).get('/api/readings'),
      request(app).post('/api/readings').send({}),
      request(app).get('/api/readings/00000000-0000-4000-8000-000000000000'),
      request(app).get('/api/reports/daily?date=2026-01-01'),
    ];
    for (const res of await Promise.all(calls)) expect(res.status).toBe(401);
  });

  test('rejects a tampered token', async () => {
    const res = await request(app).get('/api/auth/me').set('Cookie', 'sweety_token=abc.def.ghi');
    expect(res.status).toBe(401);
  });
});
