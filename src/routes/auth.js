import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import db from '../db.js';
import { SECRET, JWT_OPTIONS, COOKIE_OPTIONS, auth } from '../middleware.js';
import { isPlainObject, cleanString, cleanEmail, validatePassword } from '../validate.js';

const router = Router();

// Precomputed valid bcrypt hash used to equalize timing when a login email is not found
const DUMMY_HASH = await bcrypt.hash('dummy-timing-guard-password', 10);

function makeToken(u) {
  return jwt.sign({ id: u.id, role: u.role }, SECRET, JWT_OPTIONS);
}

router.post('/register', async (req, res) => {
  if (!isPlainObject(req.body)) return res.status(400).json({ error: 'Invalid request body' });

  const name = cleanString(req.body.name, { min: 1, max: 100 });
  const email = cleanEmail(req.body.email);
  const pwErr = validatePassword(req.body.password);

  if (!name) return res.status(400).json({ error: 'Name must be between 1 and 100 characters' });
  if (!email) return res.status(400).json({ error: 'Please provide a valid email address' });
  if (pwErr) return res.status(400).json({ error: pwErr });

  const [exists] = await db.execute('SELECT id FROM users WHERE email = ?', [email]);
  if (exists.length) return res.status(409).json({ error: 'Email already registered' });

  const hash = await bcrypt.hash(req.body.password, 10);
  let r;
  try {
    [r] = await db.execute('INSERT INTO users (name, email, password) VALUES (?, ?, ?)', [name, email, hash]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Email already registered' });
    throw err;
  }

  const user = { id: r.insertId, name, role: 'user' };
  res.cookie('token', makeToken(user), COOKIE_OPTIONS);
  res.status(201).json({ user });
});

router.post('/login', async (req, res) => {
  if (!isPlainObject(req.body)) return res.status(400).json({ error: 'Invalid request body' });

  const email = cleanEmail(req.body.email);
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (!email || !password) return res.status(401).json({ error: 'Wrong email or password' });

  const [rows] = await db.execute('SELECT id, name, email, password, role FROM users WHERE email = ?', [email]);
  const u = rows[0];
  const hashToCheck = u ? u.password : DUMMY_HASH;
  const match = await bcrypt.compare(password, hashToCheck);

  if (!u || !match) return res.status(401).json({ error: 'Wrong email or password' });

  const user = { id: u.id, name: u.name, role: u.role };
  res.cookie('token', makeToken(user), COOKIE_OPTIONS);
  res.json({ user });
});

router.post('/logout', (req, res) => {
  res.clearCookie('token', { ...COOKIE_OPTIONS, maxAge: undefined });
  res.json({ ok: true });
});

router.get('/me', auth, (req, res) => {
  res.json(req.user);
});

export default router;
