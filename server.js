// Web server: customer API, owner API and static files. Uses only what ships with Node.
import http from 'node:http';
import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { readFile, rm, unlink, writeFile } from 'node:fs/promises';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openStore, UserError } from './lib/store.js';
import { CATEGORIES, OCCASIONS } from './lib/seed.js';

const ROOT = dirname(fileURLToPath(import.meta.url));
const PUBLIC = join(ROOT, 'public');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.txt': 'text/plain; charset=utf-8',
};
const HEADERS = {
  'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-cache',
};
const SESSION_DAYS = 14;
const sha = (s) => createHash('sha256').update(s).digest('hex');
const same = (a, b) => timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)));

function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  return salt + ':' + scryptSync(password, salt, 32).toString('hex');
}

export function createApp(dataDir, { trustProxy = false, ipHeader = '', resetOwner = false } = {}) {
  const store = openStore(dataDir);
  const photos = join(dataDir, 'photos');

  if (resetOwner && store.getSetting('password')) {
    store.setSetting('password', null);
    store.setSetting('setupCode', null);
    store.db.exec('DELETE FROM sessions');
    store.log('Owner password reset from the server');
  }
  // Until the owner sets a password, /owner asks for this one-time code from the server window.
  if (!store.getSetting('password') && !store.getSetting('setupCode')) {
    store.setSetting('setupCode', randomBytes(4).toString('hex').toUpperCase());
  }

  const hits = new Map();
  setInterval(() => { for (const [k, v] of hits) if (v.until < Date.now()) hits.delete(k); }, 60_000).unref();
  function limit(req, name, max, minutes) {
    const ip = (ipHeader && req.headers[ipHeader]) || req.socket.remoteAddress;
    const key = name + ip;
    let h = hits.get(key);
    if (!h || h.until < Date.now()) hits.set(key, h = { n: 0, until: Date.now() + minutes * 60_000 });
    if (++h.n > max) throw new UserError('too_many', 429);
  }

  async function body(req, max) {
    const chunks = [];
    let size = 0;
    for await (const c of req) {
      size += c.length;
      if (size > max) throw new UserError('too_big', 413);
      chunks.push(c);
    }
    return Buffer.concat(chunks);
  }
  async function json(req) {
    // Requiring JSON also stops other websites from posting forms here.
    if (!String(req.headers['content-type']).startsWith('application/json')) throw new UserError('bad_request');
    try {
      const v = JSON.parse((await body(req, 500_000)).toString('utf8'));
      if (v && typeof v === 'object') return v;
    } catch (e) { if (e instanceof UserError) throw e; }
    throw new UserError('bad_request');
  }

  const cookie = (req) => /(?:^|;\s*)owner=([a-f0-9]{64})/.exec(req.headers.cookie || '')?.[1];
  const isOwner = (req) => {
    const token = cookie(req);
    return !!token && !!store.db.prepare('SELECT 1 FROM sessions WHERE token_hash = ? AND expires > ?').get(sha(token), Date.now());
  };
  function setCookie(req, res, token, age) {
    const secure = trustProxy && req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
    res.setHeader('Set-Cookie', `owner=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}${secure}`);
  }
  function login(req, res) {
    const token = randomBytes(32).toString('hex');
    store.db.prepare('DELETE FROM sessions WHERE expires < ?').run(Date.now());
    store.db.prepare('INSERT INTO sessions VALUES (?, ?)').run(sha(token), Date.now() + SESSION_DAYS * 86400_000);
    setCookie(req, res, token, SESSION_DAYS * 86400);
    return {};
  }
  function checkPassword(p) {
    const saved = store.getSetting('password');
    return !!saved && typeof p === 'string' && p.length <= 200 && same(hashPassword(p, saved.split(':')[0]), saved);
  }
  function newPassword(p) {
    if (typeof p !== 'string' || p.length < 10 || p.length > 200) throw new UserError('weak_password');
    store.setSetting('password', hashPassword(p));
    store.db.exec('DELETE FROM sessions');
  }

  async function savePhoto(req) {
    const data = await body(req, 6_000_000);
    const ext = data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) ? '.jpg'
      : data.subarray(1, 4).toString() === 'PNG' ? '.png'
      : data.subarray(8, 12).toString() === 'WEBP' ? '.webp' : null;
    if (!ext) throw new UserError('bad_photo');
    const file = randomUUID() + ext;
    await writeFile(join(photos, file), data);
    return file;
  }
  const dropPhoto = (file) => file && unlink(join(photos, file)).catch(() => {});

  // Customers do not see the shop's internal record ids or payment methods.
  const publicView = ({ id, payments, ...b }) => b;

  const routes = {
    'GET /healthz': () => { store.db.prepare('SELECT 1').get(); return { ok: true }; },
    'GET /api/catalog': (req) => ({ ...store.catalog(), isOwner: isOwner(req) }),
    'GET /api/availability': (req, res, q) => {
      const days = Number(q.get('days'));
      store.checkDates(q.get('start'), days);
      return store.availability(q.get('start'), days);
    },
    'POST /api/bookings': async (req) => {
      const byOwner = isOwner(req);
      if (!byOwner) limit(req, 'book', 10, 60);
      return publicView(store.createBooking(await json(req), { byOwner }));
    },
    'POST /api/track': async (req) => {
      limit(req, 'track', 40, 10);
      const b = await json(req);
      return publicView(store.find(b.ref, b.mobile));
    },
    'POST /api/cancel': async (req) => {
      limit(req, 'track', 40, 10);
      const b = await json(req);
      return publicView(store.customerCancel(b.ref, b.mobile));
    },
    'GET /api/owner/state': (req) => ({ needsSetup: !store.getSetting('password'), signedIn: isOwner(req) }),
    'POST /api/owner/setup': async (req, res) => {
      limit(req, 'login', 10, 15);
      const b = await json(req);
      if (store.getSetting('password')) throw new UserError('already_set', 409);
      if (typeof b.code !== 'string' || !same(b.code.trim().toUpperCase(), store.getSetting('setupCode'))) throw new UserError('bad_code', 403);
      newPassword(b.password);
      store.log('Owner password created');
      return login(req, res);
    },
    'POST /api/owner/login': async (req, res) => {
      limit(req, 'login', 10, 15);
      if (!checkPassword((await json(req)).password)) {
        store.log('Sign-in refused: wrong password');
        throw new UserError('bad_password', 403);
      }
      store.log('Owner signed in');
      return login(req, res);
    },
  };

  const ownerRoutes = {
    'POST /api/owner/logout': (req, res) => {
      store.db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(cookie(req)));
      setCookie(req, res, '', 0);
      return {};
    },
    'GET /api/owner/data': () => ({
      bookings: store.bookings(), items: store.items(true), settings: store.settings(), gallery: store.gallery(),
      demand: store.demand(), categories: CATEGORIES, occasions: OCCASIONS, log: store.logs(),
    }),
    'POST /api/owner/quote': async (req) => { const b = await json(req); const r = store.sendQuote(b.id, b); store.log(`${r.ref}: final price set to ₹${r.total}`); return r; },
    'POST /api/owner/status': async (req) => { const b = await json(req); const r = store.setStatus(b.id, b.status); store.log(`${r.ref}: changed to ${r.status}`); return r; },
    'POST /api/owner/payment': async (req) => { const b = await json(req); const r = store.addPayment(b.id, b.amount, b.method); store.log(`${r.booking.ref}: payment of ₹${b.amount} recorded (${b.method})`); return r; },
    'POST /api/owner/payment/remove': async (req) => { const b = await json(req); const r = store.removePayment(b.id, b.paymentId); store.log(`${r.ref}: a payment was removed`); return r; },
    'POST /api/owner/refunded': async (req) => { const r = store.markRefunded((await json(req)).id); store.log(`${r.ref}: refund of ₹${r.refund_due} recorded`); return r; },
    'POST /api/owner/items': async (req) => {
      const { items } = await json(req);
      const ids = store.saveItems(items);
      store.log('Stock saved: ' + items.map((i) => i.name).join(', '));
      return ids;
    },
    // `note` is the dashboard's plain description of the change, kept in the activity list.
    'POST /api/owner/control': async (req) => {
      const { key, value, note } = await json(req);
      store.saveControl(key, value);
      store.log(typeof note === 'string' && note ? note : `Changed: ${key}`);
      return {};
    },
    'POST /api/owner/settings': async (req) => { store.saveSettings(await json(req)); store.log('Contact, payment or cancellation settings saved'); return {}; },
    'POST /api/owner/signout-all': (req, res) => {
      store.db.exec('DELETE FROM sessions');
      store.log('All other devices signed out');
      return login(req, res);
    },
    'GET /api/owner/backup': async (req, res) => {
      const file = join(dataDir, `download-${randomUUID()}.db`);
      try {
        store.copyTo(file);
        const data = await readFile(file);
        store.log('Backup downloaded');
        res.writeHead(200, { ...HEADERS, 'Content-Type': 'application/octet-stream', 'Cache-Control': 'no-store', 'Content-Disposition': 'attachment; filename="bookings-backup.db"' });
        res.end(data);
      } finally { await rm(file, { force: true }); }
    },
    'POST /api/owner/password': async (req, res) => {
      limit(req, 'login', 10, 15);
      const b = await json(req);
      if (!checkPassword(b.current)) throw new UserError('bad_password', 403);
      newPassword(b.password);
      store.log('Owner password changed');
      return login(req, res);
    },
    'POST /api/owner/item-photo': async (req, res, q) => {
      const item = store.db.prepare('SELECT * FROM items WHERE id = ?').get(Number(q.get('id')));
      if (!item) throw new UserError('not_found', 404);
      const photo = await savePhoto(req);
      store.db.prepare('UPDATE items SET photo = ? WHERE id = ?').run(photo, item.id);
      await dropPhoto(item.photo);
      return { photo };
    },
    'POST /api/owner/gallery': async (req, res, q) => {
      const file = await savePhoto(req);
      store.db.prepare('INSERT INTO gallery (file, caption) VALUES (?, ?)').run(file, (q.get('caption') || '').slice(0, 120));
      return {};
    },
    'POST /api/owner/gallery/remove': async (req) => {
      const row = store.db.prepare('SELECT * FROM gallery WHERE id = ?').get(Number((await json(req)).id));
      if (!row) throw new UserError('not_found', 404);
      store.db.prepare('DELETE FROM gallery WHERE id = ?').run(row.id);
      await dropPhoto(row.file);
      return {};
    },
  };

  function send(res, status, data) {
    res.writeHead(status, { ...HEADERS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(data));
  }

  async function serveFile(res, path) {
    let base = PUBLIC, rel = path;
    if (path === '/') rel = '/index.html';
    else if (path === '/owner') rel = '/owner.html';
    else if (path.startsWith('/photos/')) { base = photos; rel = path.slice(7); }
    const file = normalize(join(base, rel));
    const type = TYPES[extname(file)];
    if (!file.startsWith(base + sep) || !type) throw new UserError('not_found', 404);
    let data;
    try { data = await readFile(file); } catch { throw new UserError('not_found', 404); }
    res.writeHead(200, { ...HEADERS, 'Content-Type': type, ...(path.startsWith('/samples/') && type === 'image/jpeg' ? { 'Cache-Control': 'public, max-age=86400' } : {}) });
    res.end(data);
  }

  const server = http.createServer(async (req, res) => {
    try {
      if (trustProxy && req.headers['x-forwarded-proto'] === 'https') res.setHeader('Strict-Transport-Security', 'max-age=31536000');
      const url = new URL(req.url, 'http://x');
      const key = `${req.method} ${url.pathname}`;
      if (Object.hasOwn(routes, key)) return send(res, 200, await routes[key](req, res, url.searchParams));
      if (Object.hasOwn(ownerRoutes, key)) {
        if (!isOwner(req)) throw new UserError('sign_in', 401);
        const out = await ownerRoutes[key](req, res, url.searchParams);
        return res.headersSent ? undefined : send(res, 200, out);
      }
      if (req.method !== 'GET' || url.pathname.startsWith('/api/')) throw new UserError('not_found', 404);
      await serveFile(res, decodeURIComponent(url.pathname));
    } catch (e) {
      if (e instanceof UserError) return send(res, e.status, { error: e.code, ...e.extra });
      if (e instanceof URIError || e.code === 'ERR_INVALID_URL') return send(res, 400, { error: 'bad_request' });
      console.error(e);
      if (!res.headersSent) send(res, 500, { error: 'server' }); else res.end();
    }
  });
  return { server, store };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const env = process.env;
  const onRailway = !!env.RAILWAY_ENVIRONMENT_ID;
  const dataDir = env.DATA_DIR || env.RAILWAY_VOLUME_MOUNT_PATH || (onRailway ? '' : join(ROOT, 'data'));
  if (!dataDir) {
    console.error('STOPPED: no permanent storage. Add a volume to this service with the mount path /data, then redeploy.\nWithout it, every booking would be lost at the next restart.');
    process.exit(1);
  }
  const port = Number(env.PORT) || 3000;
  const { server, store } = createApp(normalize(dataDir), {
    trustProxy: onRailway || env.TRUST_PROXY === '1',
    ipHeader: (env.IP_HEADER || (onRailway ? 'x-real-ip' : '')).toLowerCase(),
    resetOwner: env.OWNER_RESET === '1',
  });
  const backup = () => { try { store.dailyBackup(); } catch (e) { console.error('Backup failed:', e.message); } };
  backup();
  setInterval(backup, 3600_000).unref();
  server.on('error', (e) => {
    console.error(e.code === 'EADDRINUSE' ? `Port ${port} is already in use. The app may already be running.` : e);
    process.exit(1);
  });
  server.listen(port, env.HOST || (onRailway ? '::' : '127.0.0.1'), () => {
    console.log(`\n  Lakshmi Weddings & Events is running on port ${port}`);
    if (!onRailway) console.log(`\n  Customers:  http://localhost:${port}\n  Owner:      http://localhost:${port}/owner`);
    if (!store.getSetting('password')) console.log(`\n  Owner setup code: ${store.getSetting('setupCode')}  (needed once at /owner, to choose the owner password)`);
    if (!onRailway) console.log('\n  Keep this window open. Press Ctrl+C to stop.\n');
  });
  const stop = () => { server.close(() => { store.db.close(); process.exit(0); }); server.closeIdleConnections(); setTimeout(() => process.exit(0), 5000).unref(); };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}
