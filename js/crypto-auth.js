/**
 * Recovera — Secure Email & Password Authentication Module
 * Uses Web Crypto API (PBKDF2-SHA256, 100,000 iterations, 16-byte random salt).
 * Works identically in modern browsers and Node.js (v20+).
 */

const PBKDF2_ITERATIONS = 100_000;
const SALT_BYTES = 16;
const HASH_BITS = 256;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 30_000;

const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;

function getCrypto() {
  if (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.subtle) {
    return globalThis.crypto;
  }
  throw new Error('Web Crypto API is not available in this environment.');
}

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

/**
 * Constant-time string comparison for hex hashes.
 */
function constantTimeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function validateEmail(email) {
  const normalized = normalizeEmail(email);
  if (!normalized) {
    return { valid: false, error: 'Email address is required.' };
  }
  if (!EMAIL_REGEX.test(normalized)) {
    return { valid: false, error: 'Please enter a valid email address.' };
  }
  return { valid: true, email: normalized };
}

/**
 * Evaluates password policy and returns strength score (0-4) and rule flags.
 */
export function evaluatePasswordStrength(password) {
  const value = String(password || '');
  const rules = {
    length: value.length >= 8,
    upper: /[A-Z]/.test(value),
    lower: /[a-z]/.test(value),
    number: /[0-9]/.test(value),
    special: /[^A-Za-z0-9]/.test(value),
  };

  const metCount = Object.values(rules).filter(Boolean).length;
  let score = 0;
  let label = 'Too weak';

  if (value.length === 0) {
    score = 0;
    label = 'Enter a password';
  } else if (metCount <= 2) {
    score = 1;
    label = 'Weak';
  } else if (metCount === 3) {
    score = 2;
    label = 'Fair';
  } else if (metCount === 4) {
    score = 3;
    label = 'Good';
  } else {
    score = 4;
    label = 'Strong';
  }

  const valid = rules.length && rules.upper && rules.lower && rules.number && rules.special;
  return { valid, score, label, rules };
}

/**
 * Derives a PBKDF2-SHA256 hash using a random or provided 16-byte salt.
 */
export async function hashPassword(password, existingSaltHex = null) {
  const cryptoApi = getCrypto();
  const salt = existingSaltHex
    ? hexToBytes(existingSaltHex)
    : cryptoApi.getRandomValues(new Uint8Array(SALT_BYTES));

  const encoder = new TextEncoder();
  const keyMaterial = await cryptoApi.subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );

  const derivedBits = await cryptoApi.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    HASH_BITS
  );

  return {
    salt: bytesToHex(salt),
    hash: bytesToHex(new Uint8Array(derivedBits)),
  };
}

export async function verifyPassword(password, storedSalt, storedHash) {
  const { hash } = await hashPassword(password, storedSalt);
  return constantTimeEqual(hash, storedHash);
}

export function generateSessionToken() {
  const cryptoApi = getCrypto();
  const bytes = cryptoApi.getRandomValues(new Uint8Array(24));
  return bytesToHex(bytes);
}

/**
 * Creates a memory-backed storage adapter (used in tests or when localStorage is absent).
 */
export function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, val) => map.set(key, String(val)),
    removeItem: (key) => map.delete(key),
  };
}

/**
 * AuthService manages user registration, login, lockout protection, bookmarks, and sessions.
 */
export class AuthService {
  constructor({ persistentStorage, sessionStorage } = {}) {
    this.storage = persistentStorage || createMemoryStorage();
    this.sessionStorage = sessionStorage || this.storage;
    this.USERS_KEY = 'recovera_users_v1';
    this.SESSION_KEY = 'recovera_session_v1';
    this.ATTEMPTS_KEY = 'recovera_login_attempts_v1';
  }

  _readJson(store, key, fallback) {
    try {
      const raw = store.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  _writeJson(store, key, value) {
    store.setItem(key, JSON.stringify(value));
  }

  _getUsers() {
    return this._readJson(this.storage, this.USERS_KEY, {});
  }

  _saveUsers(users) {
    this._writeJson(this.storage, this.USERS_KEY, users);
  }

  _getAttempts() {
    return this._readJson(this.storage, this.ATTEMPTS_KEY, {});
  }

  _saveAttempts(attempts) {
    this._writeJson(this.storage, this.ATTEMPTS_KEY, attempts);
  }

  async register({ fullName, email, password, confirmPassword }) {
    const cleanName = String(fullName || '').trim();
    if (cleanName.length < 2) {
      return { ok: false, field: 'name', error: 'Please enter your full name (at least 2 characters).' };
    }

    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) {
      return { ok: false, field: 'email', error: emailCheck.error };
    }

    const strength = evaluatePasswordStrength(password);
    if (!strength.valid) {
      return {
        ok: false,
        field: 'password',
        error: 'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.',
      };
    }

    if (password !== confirmPassword) {
      return { ok: false, field: 'confirm', error: 'Passwords do not match.' };
    }

    const users = this._getUsers();
    if (users[emailCheck.email]) {
      return { ok: false, field: 'email', error: 'An account with this email already exists.' };
    }

    const { salt, hash } = await hashPassword(password);
    const userRecord = {
      id: generateSessionToken().slice(0, 16),
      fullName: cleanName,
      email: emailCheck.email,
      salt,
      passwordHash: hash,
      bookmarks: [],
      checklist: [],
      checklistAnswers: {},
      assessment: {},
      completedFollowUps: [],
      createdAt: new Date().toISOString(),
    };

    users[emailCheck.email] = userRecord;
    this._saveUsers(users);

    const session = this._createSession(userRecord, true);
    return {
      ok: true,
      user: this._sanitizeUser(userRecord),
      session,
    };
  }

  async login({ email, password, remember = true, now = Date.now() }) {
    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) {
      return { ok: false, field: 'email', error: emailCheck.error };
    }

    if (!password) {
      return { ok: false, field: 'password', error: 'Password is required.' };
    }

    const normalizedEmail = emailCheck.email;
    const attempts = this._getAttempts();
    const record = attempts[normalizedEmail] || { count: 0, lockedUntil: 0 };

    if (record.lockedUntil && now < record.lockedUntil) {
      const remainingSec = Math.ceil((record.lockedUntil - now) / 1000);
      return {
        ok: false,
        locked: true,
        error: `Too many failed attempts. Please wait ${remainingSec}s before trying again.`,
      };
    }

    const users = this._getUsers();
    const user = users[normalizedEmail];
    const valid = user ? await verifyPassword(password, user.salt, user.passwordHash) : false;

    if (!valid) {
      const nextCount = (record.lockedUntil && now >= record.lockedUntil ? 0 : record.count) + 1;
      const lockedUntil = nextCount >= MAX_FAILED_ATTEMPTS ? now + LOCKOUT_DURATION_MS : 0;
      attempts[normalizedEmail] = { count: nextCount, lockedUntil };
      this._saveAttempts(attempts);

      if (lockedUntil) {
        return {
          ok: false,
          locked: true,
          error: 'Too many failed attempts. Account temporarily locked for 30 seconds.',
        };
      }
      return { ok: false, error: 'Invalid email or password.' };
    }

    // Clear failed attempts on successful login
    if (attempts[normalizedEmail]) {
      delete attempts[normalizedEmail];
      this._saveAttempts(attempts);
    }

    const session = this._createSession(user, remember);
    return {
      ok: true,
      user: this._sanitizeUser(user),
      session,
    };
  }

  _createSession(user, remember) {
    const session = {
      token: generateSessionToken(),
      email: user.email,
      issuedAt: new Date().toISOString(),
    };
    this.storage.removeItem(this.SESSION_KEY);
    this.sessionStorage.removeItem(this.SESSION_KEY);
    const targetStore = remember ? this.storage : this.sessionStorage;
    this._writeJson(targetStore, this.SESSION_KEY, session);
    return session;
  }

  getActiveSession() {
    const session =
      this._readJson(this.sessionStorage, this.SESSION_KEY, null) ||
      this._readJson(this.storage, this.SESSION_KEY, null);
    if (!session || !session.email || !session.token) return null;

    const users = this._getUsers();
    const user = users[session.email];
    if (!user) return null;

    return {
      session,
      user: this._sanitizeUser(user),
    };
  }

  logout() {
    this.storage.removeItem(this.SESSION_KEY);
    this.sessionStorage.removeItem(this.SESSION_KEY);
  }

  toggleBookmark(email, guideId) {
    const users = this._getUsers();
    const user = users[normalizeEmail(email)];
    if (!user) return [];

    const set = new Set(user.bookmarks || []);
    if (set.has(guideId)) {
      set.delete(guideId);
    } else {
      set.add(guideId);
    }
    user.bookmarks = Array.from(set);
    users[user.email] = user;
    this._saveUsers(users);
    return user.bookmarks;
  }

  toggleChecklistItem(email, itemId) {
    const users = this._getUsers();
    const user = users[normalizeEmail(email)];
    if (!user) return [];

    const set = new Set(user.checklist || []);
    if (set.has(itemId)) {
      set.delete(itemId);
    } else {
      set.add(itemId);
    }
    user.checklist = Array.from(set);
    users[user.email] = user;
    this._saveUsers(users);
    return user.checklist;
  }

  setChecklistAnswer(email, itemId, answer) {
    const users = this._getUsers();
    const user = users[normalizeEmail(email)];
    if (!user) return { checklist: [], checklistAnswers: {} };

    const answers = { ...(user.checklistAnswers || {}), [itemId]: answer };
    const set = new Set(user.checklist || []);
    if (answer === 'yes') {
      set.add(itemId);
    } else {
      set.delete(itemId);
    }

    user.checklistAnswers = answers;
    user.checklist = Array.from(set);
    users[user.email] = user;
    this._saveUsers(users);
    return { checklist: user.checklist, checklistAnswers: { ...answers } };
  }

  saveAssessmentAnswer(email, questionId, answer) {
    const users = this._getUsers();
    const user = users[normalizeEmail(email)];
    if (!user) return {};

    user.assessment = {
      ...(user.assessment || {}),
      [questionId]: answer,
    };
    users[user.email] = user;
    this._saveUsers(users);
    return { ...user.assessment };
  }

  setFollowUpStatus(email, actionId, completed) {
    const users = this._getUsers();
    const user = users[normalizeEmail(email)];
    if (!user) return [];

    const set = new Set(user.completedFollowUps || []);
    if (completed) {
      set.add(actionId);
    } else {
      set.delete(actionId);
    }
    user.completedFollowUps = Array.from(set);
    users[user.email] = user;
    this._saveUsers(users);
    return [...user.completedFollowUps];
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
}
