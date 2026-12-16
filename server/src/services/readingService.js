const { Op, UniqueConstraintError } = require('sequelize');
const { sequelize, User, Reading } = require('../models');
const ApiError = require('../utils/ApiError');
const { MAX_READINGS_PER_DAY, slotLabel, SLOT_ORDER_SQL } = require('../utils/slots');

const MSG = {
  future: 'Date cannot be in the future.',
  limit: `You can add only ${MAX_READINGS_PER_DAY} readings per day.`,
  notFound: 'Reading not found.',
};

const duplicateMessage = (slot) => {
  const label = slotLabel(slot);
  const article = /^[aeiou]/i.test(label) ? 'an' : 'a';
  return `You already have ${article} ${label} reading for this date.`;
};

const fail = (status, message, field) => new ApiError(status, message, field ? { [field]: message } : undefined);

/**
 * Serialise all writes for one user by locking their user row for the duration of the transaction.
 * This makes "count readings for the day, then insert" atomic per user, so concurrent requests
 * cannot slip a 5th reading in. (The unique constraint + 4-value slot CHECK are the DB-level backstop.)
 */
async function lockUser(userId, transaction) {
  const user = await User.findByPk(userId, { attributes: ['id'], transaction, lock: transaction.LOCK.UPDATE });
  if (!user) throw new ApiError(401, 'Authentication required. Please log in.');
}

const serialize = (r) => ({
  id: r.id,
  userId: r.userId,
  date: r.date,
  slot: r.slot,
  slotLabel: slotLabel(r.slot),
  value: r.value,
  createdAt: r.createdAt,
  updatedAt: r.updatedAt,
});

async function create(userId, { date, slot, value }, today) {
  if (date > today) throw fail(422, MSG.future, 'date');

  try {
    return await sequelize.transaction(async (transaction) => {
      await lockUser(userId, transaction);

      const count = await Reading.count({ where: { userId, date }, transaction });
      if (count >= MAX_READINGS_PER_DAY) throw fail(409, MSG.limit, 'date');

      const existing = await Reading.findOne({ where: { userId, date, slot }, transaction });
      if (existing) throw fail(409, duplicateMessage(slot), 'slot');

      return serialize(await Reading.create({ userId, date, slot, value }, { transaction }));
    });
  } catch (err) {
    if (err instanceof UniqueConstraintError) throw fail(409, duplicateMessage(slot), 'slot');
    throw err;
  }
}

async function update(userId, id, { date, slot, value }, today) {
  if (date > today) throw fail(422, MSG.future, 'date');

  try {
    return await sequelize.transaction(async (transaction) => {
      await lockUser(userId, transaction);

      // Ownership is part of the WHERE clause: other users' ids simply look like "not found".
      const reading = await Reading.findOne({ where: { id, userId }, transaction });
      if (!reading) throw fail(404, MSG.notFound);

      // Moving to a different day: that day must have room.
      if (date !== reading.date) {
        const count = await Reading.count({ where: { userId, date }, transaction });
        if (count >= MAX_READINGS_PER_DAY) throw fail(409, MSG.limit, 'date');
      }

      // Duplicate check excludes the reading being edited, so saving it unchanged is fine.
      const clash = await Reading.findOne({
        where: { userId, date, slot, id: { [Op.ne]: id } },
        transaction,
      });
      if (clash) throw fail(409, duplicateMessage(slot), 'slot');

      await reading.update({ date, slot, value }, { transaction });
      return serialize(reading);
    });
  } catch (err) {
    if (err instanceof UniqueConstraintError) throw fail(409, duplicateMessage(slot), 'slot');
    throw err;
  }
}

async function getOne(userId, id) {
  const reading = await Reading.findOne({ where: { id, userId } });
  if (!reading) throw fail(404, MSG.notFound);
  return serialize(reading);
}

async function remove(userId, id) {
  const deleted = await Reading.destroy({ where: { id, userId } });
  if (!deleted) throw fail(404, MSG.notFound);
}

async function list(userId, { page, limit, from, to, slot }) {
  const where = { userId };
  if (from || to) where.date = { ...(from && { [Op.gte]: from }), ...(to && { [Op.lte]: to }) };
  if (slot) where.slot = slot;

  const { rows, count } = await Reading.findAndCountAll({
    where,
    order: [['date', 'DESC'], [sequelize.literal(SLOT_ORDER_SQL), 'ASC']],
    limit,
    offset: (page - 1) * limit,
  });

  return {
    readings: rows.map(serialize),
    pagination: { page, limit, total: count, totalPages: Math.max(1, Math.ceil(count / limit)) },
  };
}

module.exports = { create, update, getOne, remove, list, serialize };
