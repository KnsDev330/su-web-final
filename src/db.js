import mysql from 'mysql2/promise';
import 'dotenv/config';

export const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  ...(process.env.DB_SSL === 'true' ? { ssl: { rejectUnauthorized: true } } : {}),
};

const pool = mysql.createPool({
  ...dbConfig,
  database: process.env.DB_NAME || 'quizbd',
  waitForConnections: true,
  connectionLimit: 10,
});

export default pool;
