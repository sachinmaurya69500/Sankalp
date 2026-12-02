const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://sankalp_user:sankalp_secure_password@localhost:5432/sankalp_db',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle PostgreSQL client:', err);
});

async function query(text, params) {
  const start = Date.now();
  const res = await pool.query(text, params);
  const duration = Date.now() - start;
  // debug log if query takes > 100ms
  if (duration > 100) {
    console.log('Executed query', { text, duration, rows: res.rowCount });
  }
  return res;
}

async function waitForDatabase(retries = 15, delayMs = 2000) {
  for (let i = 1; i <= retries; i++) {
    try {
      const res = await pool.query('SELECT NOW() AS now, current_database() AS db;');
      console.log(`[Database] Connected successfully to "${res.rows[0].db}" at ${res.rows[0].now}`);
      return true;
    } catch (err) {
      console.warn(`[Database] Connection attempt ${i}/${retries} failed: ${err.message}. Retrying in ${delayMs / 1000}s...`);
      if (i === retries) {
        throw new Error(`Failed to connect to database after ${retries} attempts: ${err.message}`);
      }
      await new Promise(res => setTimeout(res, delayMs));
    }
  }
}

module.exports = {
  pool,
  query,
  waitForDatabase
};
