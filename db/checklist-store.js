import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_DB_PATH = path.join(__dirname, '..', 'data', 'recovera-db.json');

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

/**
 * Zero-dependency JSON file database store for personal recovery checklists.
 * Uses atomic writes (write to temp file + rename) to prevent corruption.
 */
export class ChecklistDatabase {
  constructor(dbPath = DEFAULT_DB_PATH) {
    this.dbPath = dbPath;
  }

  _ensureDir() {
    fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });
  }

  _readAll() {
    try {
      if (!fs.existsSync(this.dbPath)) {
        return { checklists: [] };
      }
      const raw = fs.readFileSync(this.dbPath, 'utf-8');
      const parsed = JSON.parse(raw);
      return {
        checklists: Array.isArray(parsed?.checklists) ? parsed.checklists : [],
      };
    } catch {
      return { checklists: [] };
    }
  }

  _writeAll(data) {
    this._ensureDir();
    const tmpPath = `${this.dbPath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tmpPath, this.dbPath);
  }

  listByEmail(email) {
    const owner = normalizeEmail(email);
    if (!owner) return [];
    const data = this._readAll();
    return data.checklists
      .filter((item) => item.email === owner)
      .sort((a, b) => String(b.savedAt).localeCompare(String(a.savedAt)));
  }

  save(payload = {}) {
    const email = normalizeEmail(payload.email);
    if (!email || !email.includes('@')) {
      throw new Error('A valid user email is required to save a checklist.');
    }

    const title = String(payload.title || '').trim() || `Recovery Checklist — ${new Date().toLocaleDateString()}`;
    const record = {
      id: `chk_${crypto.randomBytes(6).toString('hex')}`,
      email,
      title: title.slice(0, 120),
      notes: String(payload.notes || '').trim().slice(0, 500),
      readinessScore: Number.isFinite(Number(payload.readinessScore))
        ? Math.max(0, Math.min(100, Math.round(Number(payload.readinessScore))))
        : 0,
      scoreTier: String(payload.scoreTier || 'Needs Review').slice(0, 40),
      completedCount: Math.max(0, Math.round(Number(payload.completedCount) || 0)),
      totalCount: Math.max(0, Math.round(Number(payload.totalCount) || 0)),
      checklistAnswers:
        payload.checklistAnswers && typeof payload.checklistAnswers === 'object'
          ? { ...payload.checklistAnswers }
          : {},
      assessment:
        payload.assessment && typeof payload.assessment === 'object'
          ? { ...payload.assessment }
          : {},
      completedFollowUps: Array.isArray(payload.completedFollowUps)
        ? payload.completedFollowUps.map(String)
        : [],
      savedAt: new Date().toISOString(),
    };

    const data = this._readAll();
    data.checklists.push(record);
    this._writeAll(data);
    return record;
  }

  update(id, email, updates = {}) {
    const owner = normalizeEmail(email);
    const targetId = String(id || '').trim();
    if (!owner || !targetId) {
      throw new Error('Checklist id and user email are required.');
    }

    const data = this._readAll();
    const index = data.checklists.findIndex((item) => item.id === targetId && item.email === owner);
    if (index === -1) return null;

    const existing = data.checklists[index];
    const nextTitle =
      updates.title !== undefined
        ? String(updates.title || '').trim()
        : existing.title;
    if (!nextTitle) {
      throw new Error('Checklist title cannot be empty.');
    }

    const updated = {
      ...existing,
      title: nextTitle.slice(0, 120),
      notes:
        updates.notes !== undefined
          ? String(updates.notes || '').trim().slice(0, 500)
          : existing.notes,
      readinessScore:
        updates.readinessScore !== undefined && Number.isFinite(Number(updates.readinessScore))
          ? Math.max(0, Math.min(100, Math.round(Number(updates.readinessScore))))
          : existing.readinessScore,
      scoreTier:
        updates.scoreTier !== undefined
          ? String(updates.scoreTier || 'Needs Review').slice(0, 40)
          : existing.scoreTier,
      completedCount:
        updates.completedCount !== undefined
          ? Math.max(0, Math.round(Number(updates.completedCount) || 0))
          : existing.completedCount,
      totalCount:
        updates.totalCount !== undefined
          ? Math.max(0, Math.round(Number(updates.totalCount) || 0))
          : existing.totalCount,
      checklistAnswers:
        updates.checklistAnswers && typeof updates.checklistAnswers === 'object'
          ? { ...updates.checklistAnswers }
          : existing.checklistAnswers,
      assessment:
        updates.assessment && typeof updates.assessment === 'object'
          ? { ...updates.assessment }
          : existing.assessment,
      completedFollowUps: Array.isArray(updates.completedFollowUps)
        ? updates.completedFollowUps.map(String)
        : existing.completedFollowUps,
      updatedAt: new Date().toISOString(),
    };

    data.checklists[index] = updated;
    this._writeAll(data);
    return updated;
  }

  remove(id, email) {
    const owner = normalizeEmail(email);
    const targetId = String(id || '').trim();
    if (!owner || !targetId) return false;

    const data = this._readAll();
    const index = data.checklists.findIndex((item) => item.id === targetId && item.email === owner);
    if (index === -1) return false;

    data.checklists.splice(index, 1);
    this._writeAll(data);
    return true;
  }
}
