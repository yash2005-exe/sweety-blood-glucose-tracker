const request = require('supertest');
const app = require('../src/app');

let counter = 0;

const validUser = (overrides = {}) => ({
  name: 'Test User',
  email: `user${++counter}@example.com`,
  password: 'Passw0rdOK',
  ...overrides,
});

/** Registers a user and returns a supertest agent that carries the auth cookie. */
async function signedInAgent(overrides = {}) {
  const agent = request.agent(app);
  const creds = validUser(overrides);
  const res = await agent.post('/api/auth/register').send(creds);
  if (res.status !== 201) throw new Error(`register failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { agent, user: res.body.data.user, creds };
}

// Pin "today" so tests are deterministic and independent of when/where they run.
const TZ = 'UTC';
const withTz = (req) => req.set('X-Timezone', TZ);

const addReading = (agent, body) => withTz(agent.post('/api/readings')).send(body);

module.exports = { request, app, validUser, signedInAgent, withTz, addReading };
