import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  CYBER_EDUCATION_TOPICS,
  LEGAL_GUIDES,
  RECOVERY_FAQS,
} from '../js/legal-data.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_CONTENT_DB_PATH = path.join(__dirname, '..', 'data', 'recovera-content-db.json');

const ALLOWED_TYPES = new Set(['guides', 'faqs', 'education']);

/**
 * File-backed CMS store for managing Legal Awareness Guides, FAQs,
 * and Educational Resources. Seeds defaults on first access.
 */
export class ContentDatabase {
  constructor(dbPath = DEFAULT_CONTENT_DB_PATH) {
    this.dbPath = dbPath;
  }

  _defaultSeed() {
    return {
      guides: LEGAL_GUIDES.map((g) => ({ ...g, rights: [...g.rights], steps: [...g.steps] })),
      faqs: RECOVERY_FAQS.map((f) => ({ ...f })),
      education: CYBER_EDUCATION_TOPICS.map((e) => ({
        ...e,
        warningSigns: [...e.warningSigns],
        bestPractices: [...e.bestPractices],
      })),
    };
  }

  _readAll() {
    try {
      if (!fs.existsSync(this.dbPath)) {
        return this._defaultSeed();
      }
      const raw = fs.readFileSync(this.dbPath, 'utf-8');
      const parsed = JSON.parse(raw);
      return {
        guides: Array.isArray(parsed?.guides) ? parsed.guides : this._defaultSeed().guides,
        faqs: Array.isArray(parsed?.faqs) ? parsed.faqs : this._defaultSeed().faqs,
        education: Array.isArray(parsed?.education) ? parsed.education : this._defaultSeed().education,
      };
    } catch {
      return this._defaultSeed();
    }
  }

  _writeAll(data) {
    fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });
    const tmp = `${this.dbPath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tmp, this.dbPath);
  }

  _assertType(type) {
    if (!ALLOWED_TYPES.has(type)) {
      throw new Error(`Invalid content type: ${type}. Must be guides, faqs, or education.`);
    }
  }

  _normalizeList(value) {
    if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean);
    return String(value || '')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
  }

  getAll() {
    return this._readAll();
  }

  add(type, payload = {}) {
    this._assertType(type);
    const data = this._readAll();
    const id = `${type.slice(0, 3)}_${crypto.randomBytes(5).toString('hex')}`;
    let record;

    if (type === 'guides') {
      const title = String(payload.title || '').trim();
      const category = String(payload.category || 'Consumer Rights').trim();
      const summary = String(payload.summary || '').trim();
      if (!title || !summary) throw new Error('Guide title and summary are required.');
      record = {
        id,
        category,
        title,
        summary,
        rights: this._normalizeList(payload.rights),
        steps: this._normalizeList(payload.steps),
        updatedAt: new Date().toISOString(),
      };
    } else if (type === 'faqs') {
      const question = String(payload.question || '').trim();
      const answer = String(payload.answer || '').trim();
      if (!question || !answer) throw new Error('FAQ question and answer are required.');
      record = {
        id,
        question,
        answer,
        updatedAt: new Date().toISOString(),
      };
    } else {
      const topic = String(payload.topic || 'Cyber Safety').trim();
      const title = String(payload.title || '').trim();
      const summary = String(payload.summary || '').trim();
      if (!title || !summary) throw new Error('Resource title and summary are required.');
      record = {
        id,
        topic,
        title,
        summary,
        warningSigns: this._normalizeList(payload.warningSigns),
        bestPractices: this._normalizeList(payload.bestPractices),
        updatedAt: new Date().toISOString(),
      };
    }

    data[type].unshift(record);
    this._writeAll(data);
    return record;
  }

  update(type, id, payload = {}) {
    this._assertType(type);
    const data = this._readAll();
    const index = data[type].findIndex((item) => item.id === id);
    if (index === -1) return null;

    const existing = data[type][index];
    let updated;

    if (type === 'guides') {
      const title = payload.title !== undefined ? String(payload.title).trim() : existing.title;
      const summary = payload.summary !== undefined ? String(payload.summary).trim() : existing.summary;
      if (!title || !summary) throw new Error('Guide title and summary cannot be empty.');
      updated = {
        ...existing,
        category: payload.category !== undefined ? String(payload.category).trim() : existing.category,
        title,
        summary,
        rights: payload.rights !== undefined ? this._normalizeList(payload.rights) : existing.rights,
        steps: payload.steps !== undefined ? this._normalizeList(payload.steps) : existing.steps,
        updatedAt: new Date().toISOString(),
      };
    } else if (type === 'faqs') {
      const question = payload.question !== undefined ? String(payload.question).trim() : existing.question;
      const answer = payload.answer !== undefined ? String(payload.answer).trim() : existing.answer;
      if (!question || !answer) throw new Error('FAQ question and answer cannot be empty.');
      updated = {
        ...existing,
        question,
        answer,
        updatedAt: new Date().toISOString(),
      };
    } else {
      const title = payload.title !== undefined ? String(payload.title).trim() : existing.title;
      const summary = payload.summary !== undefined ? String(payload.summary).trim() : existing.summary;
      if (!title || !summary) throw new Error('Resource title and summary cannot be empty.');
      updated = {
        ...existing,
        topic: payload.topic !== undefined ? String(payload.topic).trim() : existing.topic,
        title,
        summary,
        warningSigns: payload.warningSigns !== undefined ? this._normalizeList(payload.warningSigns) : existing.warningSigns,
        bestPractices: payload.bestPractices !== undefined ? this._normalizeList(payload.bestPractices) : existing.bestPractices,
        updatedAt: new Date().toISOString(),
      };
    }

    data[type][index] = updated;
    this._writeAll(data);
    return updated;
  }

  remove(type, id) {
    this._assertType(type);
    const data = this._readAll();
    const index = data[type].findIndex((item) => item.id === id);
    if (index === -1) return false;
    data[type].splice(index, 1);
    this._writeAll(data);
    return true;
  }
}
