import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ChecklistDatabase } from './db/checklist-store.js';
import { AppDatabase } from './db/app-store.js';
import { ContentDatabase } from './db/content-store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const db = new ChecklistDatabase(process.env.RECOVERA_DB_PATH || undefined);
const appDb = new AppDatabase(process.env.RECOVERA_USERS_DB_PATH || undefined);
const contentDb = new ContentDatabase(process.env.RECOVERA_CONTENT_DB_PATH || undefined);

function extractBearerToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return '';
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

function applySecurityHeaders(res, contentType) {
  res.setHeader('Content-Type', contentType);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; " +
      "script-src 'self' https://www.gstatic.com; " +
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
      "font-src 'self' https://fonts.gstatic.com; " +
      "img-src 'self' data:; " +
      "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com; " +
      "frame-ancestors 'none';"
  );
}

function sendJson(res, statusCode, payload) {
  applySecurityHeaders(res, 'application/json; charset=utf-8');
  res.writeHead(statusCode);
  res.end(JSON.stringify(payload));
}

function readJsonBody(req, maxBytes = 1024 * 64) {
  return new Promise((resolve, reject) => {
    let raw = '';
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Request body too large.'));
        req.destroy();
        return;
      }
      raw += chunk;
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON payload.'));
      }
    });
    req.on('error', reject);
  });
}

async function handleApiRequest(req, res, parsedUrl) {
  const pathname = parsedUrl.pathname;

  if (pathname === '/api/health' && req.method === 'GET') {
    sendJson(res, 200, { ok: true, service: 'recovera-api' });
    return true;
  }

  if (pathname === '/api/auth/register' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const result = appDb.register(body);
      sendJson(res, result.ok ? 201 : 400, result);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message || 'Registration failed.' });
    }
    return true;
  }

  if (pathname === '/api/auth/login' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const result = appDb.login(body);
      sendJson(res, result.ok ? 200 : result.locked ? 429 : 401, result);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message || 'Login failed.' });
    }
    return true;
  }

  if (pathname === '/api/auth/me' && req.method === 'GET') {
    const token = extractBearerToken(req);
    const user = appDb.getUserByToken(token);
    if (!user) {
      sendJson(res, 401, { ok: false, error: 'Not authenticated.' });
      return true;
    }
    sendJson(res, 200, { ok: true, user });
    return true;
  }

  if (pathname === '/api/auth/logout' && req.method === 'POST') {
    const token = extractBearerToken(req);
    appDb.logout(token);
    sendJson(res, 200, { ok: true });
    return true;
  }

  if (pathname === '/api/state' && req.method === 'GET') {
    const token = extractBearerToken(req);
    const user = appDb.getUserByToken(token);
    if (!user) {
      sendJson(res, 401, { ok: false, error: 'Authentication required.' });
      return true;
    }
    sendJson(res, 200, {
      ok: true,
      state: {
        bookmarks: user.bookmarks,
        checklist: user.checklist,
        checklistAnswers: user.checklistAnswers,
        assessment: user.assessment,
        completedFollowUps: user.completedFollowUps,
      },
    });
    return true;
  }

  if (pathname === '/api/state' && req.method === 'PUT') {
    const token = extractBearerToken(req);
    try {
      const body = await readJsonBody(req);
      const updated = appDb.updateUserState(token, body);
      if (!updated) {
        sendJson(res, 401, { ok: false, error: 'Authentication required.' });
        return true;
      }
      sendJson(res, 200, { ok: true, user: updated });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message || 'Could not update state.' });
    }
    return true;
  }

  if (pathname === '/api/content' && req.method === 'GET') {
    sendJson(res, 200, { ok: true, content: contentDb.getAll() });
    return true;
  }

  const contentMatch = pathname.match(/^\/api\/content\/(guides|faqs|education)(?:\/([^/]+))?$/);
  if (contentMatch) {
    const [, type, rawId] = contentMatch;
    const id = rawId ? decodeURIComponent(rawId) : '';
    try {
      if (req.method === 'POST' && !id) {
        const body = await readJsonBody(req);
        const item = contentDb.add(type, body);
        sendJson(res, 201, { ok: true, item });
        return true;
      }
      if (req.method === 'PUT' && id) {
        const body = await readJsonBody(req);
        const item = contentDb.update(type, id, body);
        if (!item) {
          sendJson(res, 404, { ok: false, error: 'Content item not found.' });
          return true;
        }
        sendJson(res, 200, { ok: true, item });
        return true;
      }
      if (req.method === 'DELETE' && id) {
        const deleted = contentDb.remove(type, id);
        if (!deleted) {
          sendJson(res, 404, { ok: false, error: 'Content item not found.' });
          return true;
        }
        sendJson(res, 200, { ok: true, deletedId: id });
        return true;
      }
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message || 'Content request failed.' });
      return true;
    }
  }

  if (pathname === '/api/checklists' && req.method === 'GET') {
    const email = parsedUrl.searchParams.get('email') || '';
    if (!email) {
      sendJson(res, 400, { ok: false, error: 'Email query parameter is required.' });
      return true;
    }
    sendJson(res, 200, { ok: true, checklists: db.listByEmail(email) });
    return true;
  }

  if (pathname === '/api/checklists' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const saved = db.save(body);
      sendJson(res, 201, { ok: true, checklist: saved });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message || 'Could not save checklist.' });
    }
    return true;
  }

  if (pathname.startsWith('/api/checklists/') && req.method === 'PUT') {
    const id = decodeURIComponent(pathname.slice('/api/checklists/'.length));
    try {
      const body = await readJsonBody(req);
      const email = body.email || parsedUrl.searchParams.get('email') || '';
      if (!id || !email) {
        sendJson(res, 400, { ok: false, error: 'Checklist id and email are required.' });
        return true;
      }
      const updated = db.update(id, email, body);
      if (!updated) {
        sendJson(res, 404, { ok: false, error: 'Saved checklist not found.' });
        return true;
      }
      sendJson(res, 200, { ok: true, checklist: updated });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message || 'Could not update checklist.' });
    }
    return true;
  }

  if (pathname.startsWith('/api/checklists/') && req.method === 'DELETE') {
    const id = decodeURIComponent(pathname.slice('/api/checklists/'.length));
    const email = parsedUrl.searchParams.get('email') || '';
    if (!id || !email) {
      sendJson(res, 400, { ok: false, error: 'Checklist id and email are required.' });
      return true;
    }
    const deleted = db.remove(id, email);
    if (!deleted) {
      sendJson(res, 404, { ok: false, error: 'Saved checklist not found.' });
      return true;
    }
    sendJson(res, 200, { ok: true, deletedId: id });
    return true;
  }

  return false;
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (parsedUrl.pathname.startsWith('/api/')) {
    const handled = await handleApiRequest(req, res, parsedUrl);
    if (!handled) {
      sendJson(res, 404, { ok: false, error: 'API endpoint not found.' });
    }
    return;
  }

  const urlPath = parsedUrl.pathname;
  const safePath = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, '');
  const relativePath = safePath === '/' || safePath === '\\' ? 'index.html' : safePath.replace(/^[/\\]+/, '');
  const topSegment = relativePath.split(/[/\\]/)[0].toLowerCase();

  // Block direct static access to private server/data/source directories and files
  const isAllowedStatic =
    relativePath === 'index.html' ||
    relativePath === 'manifest.json' ||
    relativePath === 'sw.js' ||
    topSegment === 'css' ||
    topSegment === 'js' ||
    topSegment === 'assets';

  if (!isAllowedStatic) {
    applySecurityHeaders(res, 'text/plain; charset=utf-8');
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  const filePath = path.resolve(__dirname, relativePath);
  const rootPrefix = __dirname.endsWith(path.sep) ? __dirname : __dirname + path.sep;

  if (!filePath.startsWith(rootPrefix)) {
    applySecurityHeaders(res, 'text/plain; charset=utf-8');
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(filePath, (err, content) => {
    if (err) {
      applySecurityHeaders(res, 'text/plain; charset=utf-8');
      res.writeHead(err.code === 'ENOENT' ? 404 : 500);
      res.end(err.code === 'ENOENT' ? 'Not Found' : 'Internal Server Error');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    applySecurityHeaders(res, MIME_TYPES[ext] || 'application/octet-stream');
    res.writeHead(200);
    res.end(content);
  });
});

server.listen(PORT, () => {
  console.log(`Recovera — Legal Awareness server running at http://localhost:${PORT}`);
});
