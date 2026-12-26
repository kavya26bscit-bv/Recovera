/**
 * Client-side adapter for managing Legal Awareness Guides, FAQs, and
 * Educational Resources via /api/content/* with localStorage fallback.
 */

const LOCAL_CONTENT_KEY = 'recovera_cms_content_v1';

function readLocal(defaults) {
  try {
    const raw = window.localStorage.getItem(LOCAL_CONTENT_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      guides: Array.isArray(parsed?.guides) ? parsed.guides : defaults.guides,
      faqs: Array.isArray(parsed?.faqs) ? parsed.faqs : defaults.faqs,
      education: Array.isArray(parsed?.education) ? parsed.education : defaults.education,
    };
  } catch {
    return defaults;
  }
}

function writeLocal(data) {
  window.localStorage.setItem(LOCAL_CONTENT_KEY, JSON.stringify(data));
}

export async function loadManagedContent(defaults) {
  try {
    const res = await fetch('/api/content');
    if (!res.ok) throw new Error('API error');
    const data = await res.json();
    if (!data.ok || !data.content) throw new Error('Bad payload');
    return { source: 'server', content: data.content };
  } catch {
    return { source: 'local', content: readLocal(defaults) };
  }
}

export async function createContentItem(type, payload, currentCache) {
  try {
    const res = await fetch(`/api/content/${encodeURIComponent(type)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || 'Create failed');
    return { source: 'server', item: data.item };
  } catch {
    const item = { id: `local_${type}_${Date.now()}`, ...payload, updatedAt: new Date().toISOString() };
    const next = { ...currentCache, [type]: [item, ...(currentCache[type] || [])] };
    writeLocal(next);
    return { source: 'local', item };
  }
}

export async function updateContentItem(type, id, payload, currentCache) {
  try {
    const res = await fetch(`/api/content/${encodeURIComponent(type)}/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || 'Update failed');
    return { source: 'server', item: data.item };
  } catch {
    const list = [...(currentCache[type] || [])];
    const idx = list.findIndex((x) => x.id === id);
    if (idx === -1) throw new Error('Item not found.');
    list[idx] = { ...list[idx], ...payload, updatedAt: new Date().toISOString() };
    writeLocal({ ...currentCache, [type]: list });
    return { source: 'local', item: list[idx] };
  }
}

export async function deleteContentItem(type, id, currentCache) {
  try {
    const res = await fetch(`/api/content/${encodeURIComponent(type)}/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Delete failed');
    return { source: 'server', ok: true };
  } catch {
    const list = (currentCache[type] || []).filter((x) => x.id !== id);
    writeLocal({ ...currentCache, [type]: list });
    return { source: 'local', ok: true };
  }
}
