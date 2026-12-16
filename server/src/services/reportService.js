const { QueryTypes } = require('sequelize');
const { sequelize } = require('../models');
const { firstOfMonth, previousMonthRange } = require('../utils/dates');
const { SLOT_ORDER_SQL } = require('../utils/slots');
const { serialize } = require('./readingService');

/** Aggregate stats computed in PostgreSQL for one user over an inclusive date range. */
async function rangeStats(userId, from, to) {
  const [row] = await sequelize.query(
    `SELECT COUNT(*)::int                       AS count,
            MAX(value)                          AS highest,
            MIN(value)                          AS lowest,
            ROUND(AVG(value)::numeric, 1)       AS average
       FROM readings
      WHERE user_id = :userId AND date BETWEEN :from AND :to`,
    { replacements: { userId, from, to }, type: QueryTypes.SELECT }
  );
  return {
    count: row.count,
    highest: row.highest === null ? null : Number(row.highest),
    lowest: row.lowest === null ? null : Number(row.lowest),
    average: row.average === null ? null : Number(row.average),
  };
}

async function rangeReport(userId, from, to) {
  const summary = await rangeStats(userId, from, to);
  return { range: { from, to }, summary, isEmpty: summary.count === 0 };
}

async function daily(userId, date) {
  const report = await rangeReport(userId, date, date);
  const rows = await sequelize.query(
    `SELECT id, user_id AS "userId", date, slot, value, created_at AS "createdAt", updated_at AS "updatedAt"
       FROM readings
      WHERE user_id = :userId AND date = :date
      ORDER BY ${SLOT_ORDER_SQL}`,
    { replacements: { userId, date }, type: QueryTypes.SELECT }
  );
  return { date, ...report, readings: rows.map(serialize) };
}

async function monthToDate(userId, date) {
  return { date, ...(await rangeReport(userId, firstOfMonth(date), date)) };
}

async function previousMonth(userId, date) {
  const { from, to } = previousMonthRange(date);
  return { date, ...(await rangeReport(userId, from, to)) };
}

/** Dashboard payload: all-time stats, latest reading, today's progress and recent readings. */
async function summary(userId, date) {
  const [overall, todayStats, recentRows] = await Promise.all([
    sequelize
      .query(
        `SELECT COUNT(*)::int AS count, MAX(value) AS highest, MIN(value) AS lowest,
                ROUND(AVG(value)::numeric, 1) AS average
           FROM readings WHERE user_id = :userId`,
        { replacements: { userId }, type: QueryTypes.SELECT }
      )
      .then(([r]) => ({
        count: r.count,
        highest: r.highest === null ? null : Number(r.highest),
        lowest: r.lowest === null ? null : Number(r.lowest),
        average: r.average === null ? null : Number(r.average),
      })),
    daily(userId, date),
    sequelize.query(
      `SELECT id, user_id AS "userId", date, slot, value, created_at AS "createdAt", updated_at AS "updatedAt"
         FROM readings WHERE user_id = :userId
        ORDER BY date DESC, ${SLOT_ORDER_SQL} DESC LIMIT 5`,
      { replacements: { userId }, type: QueryTypes.SELECT }
    ),
  ]);

  const recent = recentRows.map(serialize);
  return {
    date,
    overall,
    latest: recent[0] || null,
    today: { count: todayStats.summary.count, readings: todayStats.readings },
    recent,
  };
}

module.exports = { daily, monthToDate, previousMonth, summary };
