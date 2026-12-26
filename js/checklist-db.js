/**
 * Client-side adapter for saving/loading personal recovery checklists.
 * Uses the server database API (/api/checklists) and falls back cleanly
 * to localStorage if the backend server is unavailable (offline mode).
 */

import { isFirebaseConfigured } from './firebase-config.js';
import {
  firebaseDeleteChecklist,
  firebaseListChecklists,
  firebaseSaveChecklist,
  firebaseUpdateChecklist,
} from './firebase-service.js';

const LOCAL_FALLBACK_KEY = 'recovera_saved_checklists_v1';

function readLocal() {
  try {
    const raw = window.localStorage.getItem(LOCAL_FALLBACK_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocal(list) {
  window.localStorage.setItem(LOCAL_FALLBACK_KEY, JSON.stringify(list));
}

export async function listSavedChecklists(email, uid = '') {
  if (isFirebaseConfigured() && uid) {
    try {
      const checklists = await firebaseListChecklists(uid);
      return { source: 'firebase', checklists };
    } catch {
      // Fall through to server API / local backup
    }
  }
  const normalized = String(email || '').trim().toLowerCase();
  try {
    const res = await fetch(`/api/checklists?email=${encodeURIComponent(normalized)}`);
    if (!res.ok) throw new Error('API error');
    const data = await res.json();
    return { source: 'database', checklists: data.checklists || [] };
  } catch {
    const local = readLocal()
      .filter((item) => item.email === normalized)
      .sort((a, b) => String(b.savedAt).localeCompare(String(a.savedAt)));
    return { source: 'local', checklists: local };
  }
}

export async function savePersonalChecklist(payload) {
  if (isFirebaseConfigured() && payload.uid) {
    try {
      const checklist = await firebaseSaveChecklist(payload.uid, payload);
      return { source: 'firebase', checklist };
    } catch {
      // Fall through to server API / local backup
    }
  }
  try {
    const res = await fetch('/api/checklists', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || 'Failed to save checklist.');
    return { source: 'database', checklist: data.checklist };
  } catch {
    const normalized = String(payload.email || '').trim().toLowerCase();
    const record = {
      id: `local_${Date.now()}`,
      email: normalized,
      title: String(payload.title || '').trim() || `Recovery Checklist — ${new Date().toLocaleDateString()}`,
      notes: String(payload.notes || '').trim(),
      readinessScore: Number(payload.readinessScore) || 0,
      scoreTier: String(payload.scoreTier || 'Needs Review'),
      completedCount: Number(payload.completedCount) || 0,
      totalCount: Number(payload.totalCount) || 0,
      checklistAnswers: { ...(payload.checklistAnswers || {}) },
      assessment: { ...(payload.assessment || {}) },
      completedFollowUps: [...(payload.completedFollowUps || [])],
      savedAt: new Date().toISOString(),
    };
    const all = readLocal();
    all.push(record);
    writeLocal(all);
    return { source: 'local', checklist: record };
  }
}

export async function updateSavedChecklist(id, payload) {
  if (isFirebaseConfigured() && payload.uid) {
    try {
      const checklist = await firebaseUpdateChecklist(payload.uid, id, payload);
      return { source: 'firebase', checklist };
    } catch {
      // Fall through to server API / local backup
    }
  }
  const normalized = String(payload.email || '').trim().toLowerCase();
  try {
    const res = await fetch(
      `/api/checklists/${encodeURIComponent(id)}?email=${encodeURIComponent(normalized)}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || 'Failed to update checklist.');
    return { source: 'database', checklist: data.checklist };
  } catch {
    const all = readLocal();
    const index = all.findIndex((item) => item.id === id && item.email === normalized);
    if (index === -1) {
      throw new Error('Saved checklist not found.');
    }
    const existing = all[index];
    const nextTitle = payload.title !== undefined ? String(payload.title || '').trim() : existing.title;
    if (!nextTitle) throw new Error('Checklist title cannot be empty.');
    const updated = {
      ...existing,
      title: nextTitle,
      notes: payload.notes !== undefined ? String(payload.notes || '').trim() : existing.notes,
      readinessScore: payload.readinessScore !== undefined ? Number(payload.readinessScore) : existing.readinessScore,
      scoreTier: payload.scoreTier !== undefined ? String(payload.scoreTier) : existing.scoreTier,
      completedCount: payload.completedCount !== undefined ? Number(payload.completedCount) : existing.completedCount,
      totalCount: payload.totalCount !== undefined ? Number(payload.totalCount) : existing.totalCount,
      checklistAnswers: payload.checklistAnswers ? { ...payload.checklistAnswers } : existing.checklistAnswers,
      assessment: payload.assessment ? { ...payload.assessment } : existing.assessment,
      completedFollowUps: Array.isArray(payload.completedFollowUps)
        ? [...payload.completedFollowUps]
        : existing.completedFollowUps,
      updatedAt: new Date().toISOString(),
    };
    all[index] = updated;
    writeLocal(all);
    return { source: 'local', checklist: updated };
  }
}

export async function deleteSavedChecklist(id, email, uid = '') {
  if (isFirebaseConfigured() && uid) {
    try {
      await firebaseDeleteChecklist(uid, id);
      return { source: 'firebase', ok: true };
    } catch {
      // Fall through to server API / local backup
    }
  }
  const normalized = String(email || '').trim().toLowerCase();
  try {
    const res = await fetch(
      `/api/checklists/${encodeURIComponent(id)}?email=${encodeURIComponent(normalized)}`,
      { method: 'DELETE' }
    );
    if (!res.ok) throw new Error('Delete failed');
    return { source: 'database', ok: true };
  } catch {
    const filtered = readLocal().filter((item) => !(item.id === id && item.email === normalized));
    writeLocal(filtered);
    return { source: 'local', ok: true };
  }
}
