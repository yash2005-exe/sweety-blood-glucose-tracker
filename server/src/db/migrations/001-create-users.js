module.exports = {
  async up({ context: qi }) {
    await qi.sequelize.query(`
      CREATE TABLE users (
        id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name          VARCHAR(100)  NOT NULL,
        email         VARCHAR(255)  NOT NULL,
        password_hash VARCHAR(255)  NOT NULL,
        created_at    TIMESTAMPTZ   NOT NULL DEFAULT now(),
        updated_at    TIMESTAMPTZ   NOT NULL DEFAULT now(),
        CONSTRAINT users_email_lowercase_check CHECK (email = lower(email))
      );
      CREATE UNIQUE INDEX users_email_unique ON users (email);
    `);
  },
  async down({ context: qi }) {
    await qi.sequelize.query('DROP TABLE IF EXISTS users CASCADE;');
  },
};
