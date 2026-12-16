/**
 * Idempotent demo seed. Safe to run any number of times:
 *  - the demo user is found-or-created (never duplicated, password never overwritten),
 *  - readings are generated deterministically from (date, slot) and inserted with
 *    ON CONFLICT DO NOTHING against the (user, date, slot) unique constraint.
 * Data covers the previous two months plus today so every report has something to show.
 */
const bcrypt = require('bcrypt');
const env = require('../config/env');
const { sequelize, User, Reading } = require('../models');
const { SLOT_VALUES } = require('../utils/slots');
const { todayInTimeZone } = require('../utils/dates');

const DEMO = { name: 'Demo User', email: 'demo@sweety.com', password: 'SweetyDemo123!' };
const DAYS_BACK = 75;

// Small deterministic hash -> [0,1) so repeated runs generate identical rows.
function rand01(seed) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 13;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

const RANGES = {
  MORNING: [82, 128],
  AFTER_BREAKFAST: [118, 182],
  AFTER_LUNCH: [112, 176],
  AFTER_DINNER: [120, 196],
};

function addDays(iso, delta) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

function buildReadings(userId, today) {
  const rows = [];
  for (let back = 0; back <= DAYS_BACK; back++) {
    const date = addDays(today, -back);
    const dayRoll = rand01(`day:${date}`);

    let slots;
    if (back === 0) slots = SLOT_VALUES.slice(0, 2); // today: two readings logged so far
    else if (dayRoll < 0.08) continue; // a few days with nothing logged
    else if (dayRoll < 0.25) slots = SLOT_VALUES.filter((s) => rand01(`skip:${date}:${s}`) > 0.4).slice(0, 3);
    else slots = [...SLOT_VALUES]; // most days: all four

    for (const slot of slots) {
      const [lo, hi] = RANGES[slot];
      let value = Math.round(lo + rand01(`val:${date}:${slot}`) * (hi - lo));
      const spike = rand01(`spike:${date}:${slot}`);
      if (spike > 0.97) value = Math.round(205 + rand01(`hi:${date}:${slot}`) * 45); // occasional high
      else if (spike < 0.02) value = Math.round(62 + rand01(`lo:${date}:${slot}`) * 7); // occasional low
      rows.push({ userId, date, slot, value });
    }
  }
  return rows;
}

async function seed() {
  let user = await User.findOne({ where: { email: DEMO.email } });
  if (!user) {
    const passwordHash = await bcrypt.hash(DEMO.password, env.bcryptRounds);
    user = await User.create({ name: DEMO.name, email: DEMO.email, passwordHash });
    console.log(`Created demo user ${DEMO.email}`);
  } else {
    console.log(`Demo user ${DEMO.email} already exists - keeping it.`);
  }

  const before = await Reading.count({ where: { userId: user.id } });
  const today = todayInTimeZone(process.env.SEED_TIMEZONE || 'UTC');
  await Reading.bulkCreate(buildReadings(user.id, today), { ignoreDuplicates: true });
  const after = await Reading.count({ where: { userId: user.id } });
  console.log(`Readings: ${before} -> ${after} (${after - before} added).`);
}

seed()
  .then(() => sequelize.close())
  .catch(async (err) => {
    console.error('Seed failed:', err);
    await sequelize.close();
    process.exit(1);
  });
