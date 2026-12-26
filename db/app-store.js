import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_APP_DB_PATH = path.join(__dirname, '..', 'data', 'recovera-users-db.json');

const PBKDF2_ITERATIONS = 100_000;
const HASH_KEYLEN = 32;
const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 30_000;

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function hashPasswordSync(password, existingSaltHex = null) {
  const salt = existingSaltHex ? Buffer.from(existingSaltHex, 'hex') : crypto.randomBytes(16);
  const derived = crypto.pbkdf2Sync(String(password), salt, PBKDF2_ITERATIONS, HASH_KEYLEN, 'sha256');
  return {
    salt: salt.toString('hex'),
    hash: derived.toString('hex'),
  };
}

function verifyPasswordSync(password, saltHex, storedHashHex) {
  const { hash } = hashPasswordSync(password, saltHex);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(storedHashHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function isStrongPassword(password) {
  const val = String(password || '');
  return (
    val.length >= 8 &&
    /[A-Z]/.test(val) &&
    /[a-z]/.test(val) &&
    /[0-9]/.test(val) &&
    /[^A-Za-z0-9]/.test(val)
  );
}

/**
 * File-backed backend store for authentication, sessions, assessment answers,
 * and checklist state. Uses atomic writes and salted PBKDF2-SHA256 hashing.
 */
export class AppDatabase {
  constructor(dbPath = DEFAULT_APP_DB_PATH) {
    this.dbPath = dbPath;
  }

  _readAll() {
    try {
      if (!fs.existsSync(this.dbPath)) {
        return { users: {}, sessions: {}, attempts: {} };
      }
      const raw = fs.readFileSync(this.dbPath, 'utf-8');
      const parsed = JSON.parse(raw);
      return {
        users: parsed?.users && typeof parsed.users === 'object' ? parsed.users : {},
        sessions: parsed?.sessions && typeof parsed.sessions === 'object' ? parsed.sessions : {},
        attempts: parsed?.attempts && typeof parsed.attempts === 'object' ? parsed.attempts : {},
      };
    } catch {
      return { users: {}, sessions: {}, attempts: {} };
    }
  }

  _writeAll(data) {
    fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });
    const tmp = `${this.dbPath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tmp, this.dbPath);
  }

  _sanitizeUser(user) {
    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      bookmarks: [...(user.bookmarks || [])],
      checklist: [...(user.checklist || [])],
      checklistAnswers: { ...(user.checklistAnswers || {}) },
      assessment: { ...(user.assessment || {}) },
      completedFollowUps: [...(user.completedFollowUps || [])],
      createdAt: user.createdAt,
    };
  }

  register({ fullName, email, password, confirmPassword }) {
    const cleanName = String(fullName || '').trim();
    if (cleanName.length < 2) {
      return { ok: false, field: 'name', error: 'Please enter your full name (at least 2 characters).' };
    }
    const cleanEmail = normalizeEmail(email);
    if (!EMAIL_REGEX.test(cleanEmail)) {
      return { ok: false, field: 'email', error: 'Please enter a valid email address.' };
    }
    if (!isStrongPassword(password)) {
      return {
        ok: false,
        field: 'password',
        error: 'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.',
      };
    }
    if (password !== confirmPassword) {
      return { ok: false, field: 'confirm', error: 'Passwords do not match.' };
    }

    const data = this._readAll();
    if (data.users[cleanEmail]) {
      return { ok: false, field: 'email', error: 'An account with this email already exists.' };
    }

    const { salt, hash } = hashPasswordSync(password);
    const user = {
      id: `usr_${crypto.randomBytes(6).toString('hex')}`,
      fullName: cleanName,
      email: cleanEmail,
      salt,
      passwordHash: hash,
      bookmarks: [],
      checklist: [],
      checklistAnswers: {},
      assessment: {},
      completedFollowUps: [],
      createdAt: new Date().toISOString(),
    };

    const token = crypto.randomBytes(24).toString('hex');
    data.users[cleanEmail] = user;
    data.sessions[token] = { email: cleanEmail, issuedAt: new Date().toISOString() };
    this._writeAll(data);

    return { ok: true, token, user: this._sanitizeUser(user) };
  }

  login({ email, password, now = Date.now() }) {
    const cleanEmail = normalizeEmail(email);
    if (!EMAIL_REGEX.test(cleanEmail)) {
      return { ok: false, field: 'email', error: 'Please enter a valid email address.' };
    }
    if (!password) {
      return { ok: false, field: 'password', error: 'Password is required.' };
    }

    const data = this._readAll();
    const attempt = data.attempts[cleanEmail] || { count: 0, lockedUntil: 0 };
    if (attempt.lockedUntil && now < attempt.lockedUntil) {
      const waitSec = Math.ceil((attempt.lockedUntil - now) / 1000);
      return {
        ok: false,
        locked: true,
        error: `Too many failed attempts. Please wait ${waitSec}s before trying again.`,
      };
    }

    const user = data.users[cleanEmail];
    const valid = user ? verifyPasswordSync(password, user.salt, user.passwordHash) : false;
    if (!valid) {
      const nextCount = (attempt.lockedUntil && now >= attempt.lockedUntil ? 0 : attempt.count) + 1;
      const lockedUntil = nextCount >= MAX_FAILED_ATTEMPTS ? now + LOCKOUT_MS : 0;
      data.attempts[cleanEmail] = { count: nextCount, lockedUntil };
      this._writeAll(data);
      return {
        ok: false,
        locked: Boolean(lockedUntil),
        error: lockedUntil
          ? 'Too many failed attempts. Account temporarily locked for 30 seconds.'
          : 'Invalid email or password.',
      };
    }

    delete data.attempts[cleanEmail];
    const token = crypto.randomBytes(24).toString('hex');
    data.sessions[token] = { email: cleanEmail, issuedAt: new Date().toISOString() };
    this._writeAll(data);

    return { ok: true, token, user: this._sanitizeUser(user) };
  }

  getUserByToken(token) {
    if (!token) return null;
    const data = this._readAll();
    const session = data.sessions[token];
    if (!session) return null;
    const user = data.users[session.email];
    return user ? this._sanitizeUser(user) : null;
  }

  logout(token) {
    if (!token) return false;
    const data = this._readAll();
    if (!data.sessions[token]) return false;
    delete data.sessions[token];
    this._writeAll(data);
    return true;
  }

  updateUserState(token, patch = {}) {
    const data = this._readAll();
    const session = data.sessions[token];
    if (!session) return null;
    const user = data.users[session.email];
    if (!user) return null;

    if (Array.isArray(patch.bookmarks)) {
      user.bookmarks = Array.from(new Set(patch.bookmarks.map(String)));
    }
    if (patch.checklistAnswers && typeof patch.checklistAnswers === 'object') {
      user.checklistAnswers = { ...patch.checklistAnswers };
      user.checklist = Object.entries(user.checklistAnswers)
        .filter(([, v]) => v === 'yes')
        .map(([k]) => k);
    } else if (Array.isArray(patch.checklist)) {
      user.checklist = Array.from(new Set(patch.checklist.map(String)));
    }
    if (patch.assessment && typeof patch.assessment === 'object') {
      user.assessment = { ...patch.assessment };
    }
    if (Array.isArray(patch.completedFollowUps)) {
      user.completedFollowUps = Array.from(new Set(patch.completedFollowUps.map(String)));
    }

    data.users[session.email] = user;
    this._writeAll(data);
    return this._sanitizeUser(user);
  }
}
