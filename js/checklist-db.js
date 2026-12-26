/**
 * Client-side adapter for saving/loading personal recovery checklists.
 * Uses the server database API (/api/checklists) and falls back cleanly
 * to localStorage if the backend server is unavailable (offline mode).
 */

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

export async function listSavedChecklists(email) {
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

export async function deleteSavedChecklist(id, email) {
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
