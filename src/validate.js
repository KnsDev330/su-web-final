// Lightweight input validation helpers used across Express routes

export function isPlainObject(val) {
  return val !== null && typeof val === 'object' && !Array.isArray(val);
}

export function parsePositiveInt(val) {
  if (typeof val === 'number') {
    return Number.isSafeInteger(val) && val > 0 ? val : null;
  }
  if (typeof val !== 'string' || !/^\d+$/.test(val)) return null;
  const n = Number(val);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

export function cleanString(val, { min = 1, max = 255 } = {}) {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (trimmed.length < min || trimmed.length > max) return null;
  return trimmed;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function cleanEmail(val) {
  if (typeof val !== 'string') return null;
  const normalized = val.trim().toLowerCase();
  if (normalized.length < 3 || normalized.length > 150) return null;
  if (!EMAIL_RE.test(normalized)) return null;
  return normalized;
}

export function validatePassword(val) {
  if (typeof val !== 'string') return 'Password must be a string';
  if (val.length < 8) return 'Password must be at least 8 characters';
  if (Buffer.byteLength(val, 'utf8') > 72) return 'Password must be at most 72 bytes';
  return null;
}

const VALID_OPTIONS = new Set(['a', 'b', 'c', 'd']);

export function isValidOption(val) {
  return typeof val === 'string' && VALID_OPTIONS.has(val);
}
