module.exports = {
  async up({ context: qi }) {
    await qi.sequelize.query(`
      CREATE TABLE readings (
        id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id    UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        date       DATE        NOT NULL,
        slot       VARCHAR(20) NOT NULL,
        value      INTEGER     NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT readings_slot_check  CHECK (slot IN ('MORNING','AFTER_BREAKFAST','AFTER_LUNCH','AFTER_DINNER')),
        CONSTRAINT readings_value_check CHECK (value BETWEEN 40 AND 600),
        -- One reading per slot per day per user. Because there are exactly four slots,
        -- this also guarantees "at most four readings per day" at the database level.
        CONSTRAINT readings_user_date_slot_unique UNIQUE (user_id, date, slot)
      );
      -- The unique index covers (user_id, date, ...) lookups; this one serves history/report scans by date.
      CREATE INDEX readings_user_date_desc_idx ON readings (user_id, date DESC);
    `);
  },
  async down({ context: qi }) {
    await qi.sequelize.query('DROP TABLE IF EXISTS readings CASCADE;');
  },
};
