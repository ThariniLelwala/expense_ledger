const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const isProduction = process.env.NODE_ENV === 'production';

const poolConfig = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_URL.includes('neon.tech') || isProduction
        ? { rejectUnauthorized: false }
        : false
    }
  : {
      user: process.env.DB_USER || 'postgres',
      host: process.env.DB_HOST || 'localhost',
      database: process.env.DB_NAME || 'expense_tracker',
      password: process.env.DB_PASSWORD || '123',
      port: process.env.DB_PORT || 5432,
    };

const pool = new Pool(poolConfig);

// Auto-initialize tables
const initDb = async () => {
  try {
    const schemaSql = fs.readFileSync(path.join(__dirname, '../models/schema.sql'), 'utf-8');
    await pool.query(schemaSql);
    console.log('Database tables verified/initialized successfully');
  } catch (err) {
    console.error('Error initializing database schema:', err.message);
  }
};

pool.connect((err, client, release) => {
  if (err) {
    return console.error('Error connecting to PostgreSQL:', err.message);
  }
  console.log('Connected to PostgreSQL successfully');
  release();
  initDb();
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  getClient: () => pool.connect(),
  pool,
};
