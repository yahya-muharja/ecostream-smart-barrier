import 'dotenv/config';
import pg from 'pg';

// numeric PostgreSQL dikirim sebagai string; ubah ke number agar sesuai kontrak OpenAPI.
pg.types.setTypeParser(1700, v => (v === null ? null : parseFloat(v)));

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres@localhost:5433/ecostream',
  max: 5,
  idleTimeoutMillis: 30000,
});

export const query = (text, params) => pool.query(text, params);
