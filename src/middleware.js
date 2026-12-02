import 'dotenv/config';
import jwt from 'jsonwebtoken';
import db from './db.js';
import { parsePositiveInt } from './validate.js';

const PLACEHOLDER_SECRETS = new Set(['change_this_secret', 'dev_secret', 'secret', 'changeme']);

export const SECRET = process.env.JWT_SECRET;

if (!SECRET || SECRET.length < 32 || PLACEHOLDER_SECRETS.has(SECRET)) {
  throw new Error('JWT_SECRET must be set to a strong random string of at least 32 characters');
}

export const JWT_OPTIONS = { algorithm: 'HS256', expiresIn: '24h' };

export const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: 24 * 60 * 60 * 1000,
};

function extractToken(req) {
  if (req.cookies?.token && typeof req.cookies.token === 'string') {
    return req.cookies.token;
  }
  const header = req.headers.authorization;
  if (typeof header === 'string' && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return null;
}

export async function auth(req, res, next) {
  const token = extractToken(req);
  if (!token) return res.status(401).json({ error: 'Please login first' });

  let payload;
  try {
    payload = jwt.verify(token, SECRET, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ error: 'Please login first' });
  }

  const userId = parsePositiveInt(payload?.id);
  if (!userId) return res.status(401).json({ error: 'Please login first' });

  // Re-verify user existence and current role in DB so deletions/demotions take effect immediately
  const [rows] = await db.execute('SELECT id, name, email, role FROM users WHERE id = ?', [userId]);
  if (!rows[0]) {
    res.clearCookie('token', { ...COOKIE_OPTIONS, maxAge: undefined });
    return res.status(401).json({ error: 'Please login first' });
  }

  req.user = rows[0];
  next();
}

export function admin(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Admins only' });
  next();
}

// Same-origin CSRF defense for cookie-authenticated state-changing requests
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function csrfCheck(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  const host = req.get('host');
  const origin = req.get('origin');
  const referer = req.get('referer');

  if (origin) {
    try {
      if (new URL(origin).host !== host) {
        return res.status(403).json({ error: 'Cross-origin request blocked' });
      }
    } catch {
      return res.status(403).json({ error: 'Invalid request origin' });
    }
    return next();
  }

  if (referer) {
    try {
      if (new URL(referer).host !== host) {
        return res.status(403).json({ error: 'Cross-origin request blocked' });
      }
    } catch {
      return res.status(403).json({ error: 'Invalid request referer' });
    }
    return next();
  }

  // If neither Origin nor Referer is sent while authenticating via cookie, reject
  if (req.cookies?.token) {
    return res.status(403).json({ error: 'Missing request origin' });
  }

  next();
}
