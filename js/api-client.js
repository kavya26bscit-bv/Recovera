/**
 * Recovera — Frontend Backend API Client
 * Connects authentication, assessment answers, checklist state, and
 * saved checklists to the Node.js REST API (/api/*).
 */

const TOKEN_STORAGE_KEY = 'recovera_api_token_v1';

export function getStoredToken() {
  return window.sessionStorage.getItem(TOKEN_STORAGE_KEY) || window.localStorage.getItem(TOKEN_STORAGE_KEY) || '';
}

export function setStoredToken(token, remember = true) {
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  if (!token) return;
  const target = remember ? window.localStorage : window.sessionStorage;
  target.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearStoredToken() {
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
}

function authHeaders(extra = {}) {
  const token = getStoredToken();
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}

export async function apiRegister(payload) {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (data.ok && data.token) {
    setStoredToken(data.token, true);
  }
  return data;
}

export async function apiLogin(payload) {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (data.ok && data.token) {
    setStoredToken(data.token, payload.remember !== false);
  }
  return data;
}

export async function apiGetMe() {
  const token = getStoredToken();
  if (!token) return { ok: false, offline: false };
  const res = await fetch('/api/auth/me', { headers: authHeaders() });
  if (res.status === 401) {
    clearStoredToken();
    return { ok: false, unauthorized: true };
  }
  return res.json();
}

export async function apiLogout() {
  const token = getStoredToken();
  try {
    if (token) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: authHeaders(),
      });
    }
  } finally {
    clearStoredToken();
  }
}

export async function apiUpdateState(patch) {
  const token = getStoredToken();
  if (!token) return null;
  const res = await fetch('/api/state', {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(patch),
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.ok ? data.user : null;
}

export async function apiHealthCheck() {
  try {
    const res = await fetch('/api/health');
    return res.ok;
  } catch {
    return false;
  }
}
