// server/index.js
const express = require('express');
const mysql = require('mysql2/promise');

const app = express();
const port = 3000;

const DB_HOST = process.env.DB_HOST || 'db-router';
const DB_PORT = Number(process.env.DB_PORT) || 3306;
const DB_USER = process.env.DB_USER || 'app_user';
const DB_PASSWORD = process.env.DB_PASSWORD || 'app_pass';
const DB_DATABASE = process.env.DB_DATABASE || 'demo';

console.log('DB connection config:', {
  host: DB_HOST,
  port: DB_PORT,
  user: DB_USER,
  database: DB_DATABASE,
});

// Using a pool is more realistic
const pool = mysql.createPool({
  host: DB_HOST,
  port: DB_PORT,
  user: DB_USER,
  password: DB_PASSWORD,
  database: DB_DATABASE,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

app.get('/', (req, res) => {
  res.send('Server up. Try GET /users');
});

app.get('/users', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM users');
    res.json({
      ok: true,
      via: 'db-router',
      data: rows,
    });
  } catch (err) {
    console.error('DB error via router:', err.message);
    res.status(500).json({
      ok: false,
      error: 'Database error via router',
      details: err.message,
    });
  }
});

app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});
