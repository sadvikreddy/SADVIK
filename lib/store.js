// Database and booking rules. No web code here, so the rules are easy to test.
//
// A booking moves: requested -> quoted -> confirmed -> running -> completed (or cancelled).
import { DatabaseSync } from 'node:sqlite';
import { randomInt } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { ITEMS, CATEGORIES, OCCASIONS, SETTINGS } from './seed.js';

// Sample photos and their credits, by item id. An item's own photo always replaces its sample.
const SAMPLES = JSON.parse(readFileSync(new URL('../public/samples/credits.json', import.meta.url), 'utf8'));

const HOUR = 3600_000;
const REF_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const TERMS = ['reservePercent', 'secondPercent', 'secondDays', 'fullRefundDays', 'halfRefundDays'];

export class UserError extends Error {
  constructor(code, status = 400, extra = {}) { super(code); this.code = code; this.status = status; this.extra = extra; }
}

const istDate = (ms) => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
export const todayIST = () => istDate(Date.now());
export const addDays = (ymd, n) => {
  const d = new Date(ymd + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / (24 * HOUR));
const isDate = (s) => typeof s === 'string' && /^20\d{2}-\d{2}-\d{2}$/.test(s)
  && !Number.isNaN(Date.parse(s + 'T00:00:00Z')) && addDays(s, 0) === s;
const isInt = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const cleanMobile = (v) => text(v, 20).replace(/[\s-]/g, '').replace(/^(\+91|91|0)(?=\d{10}$)/, '');
const lineTotal = (l, days) => l.rate * l.qty * (l.per === 'day' ? days : 1);

export function openStore(dir) {
  mkdirSync(join(dir, 'photos'), { recursive: true });
  const db = new DatabaseSync(join(dir, 'bookings.db'));
  // items.mode: 'stock' = we have it, 'request' = priced for each booking, 'hidden' = not shown.
  // booking_items.state: 'priced', 'pending' (waiting for the owner's price) or 'declined'.
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL, name_te TEXT NOT NULL DEFAULT '', cat TEXT NOT NULL,
      rate INTEGER NOT NULL, stock INTEGER NOT NULL, icon TEXT NOT NULL DEFAULT 'gift',
      per TEXT NOT NULL, mode TEXT NOT NULL, photo TEXT);
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY, ref TEXT UNIQUE NOT NULL, created_at INTEGER NOT NULL, held_until INTEGER NOT NULL,
      occasion TEXT NOT NULL, guests INTEGER NOT NULL, start TEXT NOT NULL, end TEXT NOT NULL, days INTEGER NOT NULL,
      name TEXT NOT NULL, mobile TEXT NOT NULL, address TEXT NOT NULL, pincode TEXT NOT NULL, notes TEXT NOT NULL,
      status TEXT NOT NULL, transport INTEGER NOT NULL DEFAULT 0, discount INTEGER NOT NULL DEFAULT 0,
      total INTEGER NOT NULL, terms TEXT NOT NULL, quoted_at INTEGER,
      cancelled_by TEXT, refund_due INTEGER NOT NULL DEFAULT 0, refunded INTEGER NOT NULL DEFAULT 0);
    CREATE INDEX IF NOT EXISTS bookings_dates ON bookings (start, end);
    CREATE TABLE IF NOT EXISTS booking_items (
      booking_id INTEGER NOT NULL REFERENCES bookings(id), item_id INTEGER NOT NULL REFERENCES items(id),
      name TEXT NOT NULL, name_te TEXT NOT NULL, rate INTEGER NOT NULL, per TEXT NOT NULL, qty INTEGER NOT NULL,
      asked INTEGER NOT NULL, state TEXT NOT NULL, PRIMARY KEY (booking_id, item_id));
    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY, booking_id INTEGER NOT NULL REFERENCES bookings(id),
      amount INTEGER NOT NULL, method TEXT NOT NULL, at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS gallery (id INTEGER PRIMARY KEY, file TEXT NOT NULL, caption TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS log (id INTEGER PRIMARY KEY, at INTEGER NOT NULL, action TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, expires INTEGER NOT NULL);
  `);

  const tx = (fn) => {
    db.exec('BEGIN IMMEDIATE');
    try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
  };

  if (!db.prepare('SELECT 1 FROM items LIMIT 1').get()) {
    const add = db.prepare('INSERT INTO items (name, name_te, cat, rate, stock, icon, per, mode) VALUES (?,?,?,?,?,?,?,?)');
    tx(() => ITEMS.forEach((i) => add.run(i.name, i.name_te, i.cat, i.rate, i.stock, i.icon, i.per, i.mode)));
  }

  const getSetting = (key) => {
    const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
    return row ? JSON.parse(row.value) : SETTINGS[key];
  };
  const setSetting = (key, value) => db
    .prepare('INSERT INTO settings VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value')
    .run(key, JSON.stringify(value));
  const settings = () => Object.fromEntries(Object.keys(SETTINGS).map((k) => [k, getSetting(k)]));
  const holdUntil = () => Date.now() + getSetting('holdHours') * HOUR;

  // items(true) is everything; items() is only what customers may see.
  const items = (all = false) => {
    const off = getSetting('offCats'), samples = getSetting('samplePhotos');
    return db.prepare('SELECT * FROM items ORDER BY id').all().filter((i) => all || (i.mode !== 'hidden' && !off.includes(i.cat)))
      .map((i) => ({ ...i, sample: samples && !i.photo && Object.hasOwn(SAMPLES, i.id) }));
  };

  function checkDates(start, days) {
    if (!isDate(start) || start < todayIST() || start > addDays(todayIST(), 730)) throw new UserError('bad_date');
    if (!isInt(days, 1, 30)) throw new UserError('bad_days');
  }

  // Free count for each in-stock item = stock minus the busiest day in the range.
  // Every booking also blocks `gapDays` after it, so items can be collected and moved.
  function freeCounts(start, days, exceptId = 0) {
    const gap = getSetting('gapDays');
    const end = addDays(start, days - 1 + gap);
    const rows = db.prepare(`
      SELECT b.start, b.end, i.item_id, i.qty FROM bookings b JOIN booking_items i ON i.booking_id = b.id
      WHERE b.start <= ? AND b.end >= ? AND b.id <> ? AND i.state <> 'declined'
        AND (b.status IN ('confirmed','running','completed') OR (b.status IN ('requested','quoted') AND b.held_until > ?))
    `).all(end, addDays(start, -gap), exceptId, Date.now()).map((r) => ({ ...r, end: addDays(r.end, gap) }));
    const peak = {};
    for (let day = start; day <= end; day = addDays(day, 1)) {
      const used = {};
      for (const r of rows) if (r.start <= day && r.end >= day) used[r.item_id] = (used[r.item_id] || 0) + r.qty;
      for (const id in used) peak[id] = Math.max(peak[id] || 0, used[id]);
    }
    return Object.fromEntries(items(true).filter((i) => i.mode !== 'request').map((i) => [i.id, Math.max(0, i.stock - (peak[i.id] || 0))]));
  }
  function availability(start, days) {
    const free = freeCounts(start, days);
    return Object.fromEntries(items().filter((i) => i.mode === 'stock').map((i) => [i.id, free[i.id]]));
  }

  // Three payments. When the quote is sent too close to the event, the first two are due together.
  function schedule(b, terms, paid) {
    const first = Math.ceil((b.total * terms.reservePercent) / 100);
    const second = Math.min(b.total - first, Math.ceil((b.total * terms.secondPercent) / 100));
    const secondDate = addDays(b.start, -terms.secondDays);
    const stages = istDate(b.quoted_at || Date.now()) >= secondDate
      ? [{ key: 'reserve', amount: first + second, due: null }]
      : [{ key: 'reserve', amount: first, due: null }, { key: 'second', amount: second, due: secondDate }];
    stages.push({ key: 'event', amount: b.total - first - second, due: b.start });
    let left = paid;
    return stages.filter((s) => s.amount > 0).map((s) => {
      const got = Math.min(left, s.amount);
      left -= got;
      return { ...s, left: s.amount - got };
    });
  }

  function refundPercent(b, terms) {
    const ahead = daysBetween(todayIST(), b.start);
    return ahead >= terms.fullRefundDays ? 100 : ahead >= terms.halfRefundDays ? 50 : 0;
  }

  function view(b) {
    if (!b) return null;
    const lines = db.prepare('SELECT item_id, name, name_te, rate, per, qty, asked, state FROM booking_items WHERE booking_id = ? ORDER BY item_id')
      .all(b.id).map((l) => ({ ...l, total: lineTotal(l, b.days) }));
    const payments = db.prepare('SELECT id, amount, method, at FROM payments WHERE booking_id = ? ORDER BY id').all(b.id);
    const paid = payments.reduce((s, p) => s + p.amount, 0);
    const terms = JSON.parse(b.terms);
    const open = ['requested', 'quoted'].includes(b.status);
    return {
      ...b, terms, lines, payments, paid, balance: b.total - paid,
      stages: b.quoted_at ? schedule(b, terms, paid) : [],
      canCancel: (open || b.status === 'confirmed') && todayIST() < b.start,
      refundPercent: refundPercent(b, terms),
      holdEnded: open && Date.now() > b.held_until,
    };
  }
  const byId = (id) => {
    const b = Number.isInteger(id) && view(db.prepare('SELECT * FROM bookings WHERE id = ?').get(id));
    if (!b) throw new UserError('not_found', 404);
    return b;
  };

  // Pausing and closed days stop online requests; the signed-in owner can still enter phone bookings.
  function createBooking(input, { byOwner = false } = {}) {
    const { start, days, guests, occasion } = input;
    checkDates(start, days);
    if (!OCCASIONS.includes(occasion) || getSetting('offOccasions').includes(occasion)) throw new UserError('bad_occasion');
    if (!byOwner) {
      if (!getSetting('accepting')) throw new UserError('paused', 409);
      if (getSetting('closedDates').some((d) => d >= start && d <= addDays(start, days - 1))) throw new UserError('closed_date', 409);
    }
    if (!isInt(guests, 1, 5000)) throw new UserError('bad_guests');
    const name = text(input.name, 80);
    const mobile = cleanMobile(input.mobile);
    const address = text(input.address, 400);
    const pincode = text(input.pincode, 10).replace(/\s/g, '');
    if (name.length < 2) throw new UserError('bad_name');
    if (!/^[6-9]\d{9}$/.test(mobile)) throw new UserError('bad_mobile');
    if (address.length < 8) throw new UserError('bad_address');
    if (!/^[1-9]\d{5}$/.test(pincode)) throw new UserError('bad_pincode');
    const wanted = Object.entries(input.qty && typeof input.qty === 'object' ? input.qty : {})
      .map(([id, qty]) => ({ id: Number(id), qty })).filter((w) => w.qty !== 0);
    if (!wanted.length) throw new UserError('empty');

    return tx(() => {
      const catalog = new Map(items().map((i) => [i.id, i]));
      const free = availability(start, days);
      const short = [];
      let total = 0;
      for (const w of wanted) {
        const item = catalog.get(w.id);
        if (!item || !isInt(w.qty, 1, 100_000)) throw new UserError('bad_items');
        if (item.mode !== 'stock') continue;
        if (w.qty > free[w.id]) short.push({ id: w.id, available: free[w.id] });
        total += lineTotal({ ...item, qty: w.qty }, days);
      }
      if (short.length) throw new UserError('not_available', 409, { short });
      const terms = Object.fromEntries(TERMS.map((k) => [k, getSetting(k)]));
      const ref = 'LTH-' + Array.from({ length: 6 }, () => REF_CHARS[randomInt(REF_CHARS.length)]).join('');
      const id = Number(db.prepare(`INSERT INTO bookings
        (ref, created_at, held_until, occasion, guests, start, end, days, name, mobile, address, pincode, notes, status, total, terms)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'requested',?,?)`)
        .run(ref, Date.now(), holdUntil(), occasion, guests, start, addDays(start, days - 1), days, name, mobile, address,
          pincode, text(input.notes, 600), total, JSON.stringify(terms)).lastInsertRowid);
      const add = db.prepare('INSERT INTO booking_items VALUES (?,?,?,?,?,?,?,?,?)');
      for (const w of wanted) {
        const i = catalog.get(w.id);
        const have = i.mode === 'stock';
        add.run(id, i.id, i.name, i.name_te, have ? i.rate : 0, i.per, w.qty, have ? 0 : 1, have ? 'priced' : 'pending');
      }
      return byId(id);
    });
  }

  function find(ref, mobile) {
    const b = db.prepare('SELECT * FROM bookings WHERE ref = ? AND mobile = ?').get(text(ref, 20).toUpperCase(), cleanMobile(mobile));
    if (!b) throw new UserError('not_found', 404);
    return view(b);
  }

  function cancel(b, by) {
    const refund = by === 'owner' ? b.paid : Math.floor((b.paid * b.refundPercent) / 100);
    db.prepare("UPDATE bookings SET status = 'cancelled', cancelled_by = ?, refund_due = ? WHERE id = ?").run(by, refund, b.id);
    return byId(b.id);
  }
  const customerCancel = (ref, mobile) => tx(() => {
    const b = find(ref, mobile);
    if (!b.canCancel) throw new UserError('too_late', 409);
    return cancel(b, 'customer');
  });

  function shortages(b) {
    const free = freeCounts(b.start, b.days, b.id);
    return b.lines.filter((l) => !l.asked && l.item_id in free && l.qty > free[l.item_id])
      .map((l) => ({ id: l.item_id, name: l.name, needed: l.qty, available: free[l.item_id] }));
  }

  // The owner reviews every request and sends one final price.
  // `prices` maps each "on request" item id to a rate, or null for "cannot provide".
  function sendQuote(id, { prices, transport, discount }) {
    return tx(() => {
      const b = byId(id);
      if (!['requested', 'quoted'].includes(b.status) || b.paid > 0) throw new UserError('bad_status', 409);
      if (!isInt(transport, 0, 10_000_000)) throw new UserError('bad_transport');
      const update = db.prepare('UPDATE booking_items SET rate = ?, state = ? WHERE booking_id = ? AND item_id = ?');
      for (const l of b.lines.filter((x) => x.asked)) {
        const rate = prices?.[l.item_id];
        if (rate !== null && !isInt(rate, 1, 10_000_000)) throw new UserError('price_missing', 400, { item: l.name });
        update.run(rate ?? 0, rate === null ? 'declined' : 'priced', id, l.item_id);
      }
      const short = shortages(b);
      if (short.length) throw new UserError('not_available', 409, { short });
      const sum = byId(id).lines.reduce((s, l) => s + (l.state === 'priced' ? l.total : 0), 0);
      if (!sum) throw new UserError('nothing_priced');
      if (!isInt(discount, 0, sum + transport - 1)) throw new UserError('bad_discount');
      db.prepare("UPDATE bookings SET status='quoted', transport=?, discount=?, total=?, quoted_at=?, held_until=? WHERE id=?")
        .run(transport, discount, sum + transport - discount, Date.now(), holdUntil(), id);
      return byId(id);
    });
  }

  const NEXT = { requested: ['cancelled'], quoted: ['confirmed', 'cancelled'], confirmed: ['running', 'cancelled'], running: ['completed'] };
  function setStatus(id, status) {
    return tx(() => {
      const b = byId(id);
      if (!NEXT[b.status]?.includes(status)) throw new UserError('bad_status', 409);
      if (status === 'cancelled') return cancel(b, 'owner');
      if (status === 'confirmed') {
        const short = shortages(b);
        if (short.length) throw new UserError('not_available', 409, { short });
      }
      db.prepare('UPDATE bookings SET status = ? WHERE id = ?').run(status, id);
      return byId(id);
    });
  }

  // Recording the full first payment confirms the booking, if the items are still free.
  function addPayment(id, amount, method) {
    return tx(() => {
      const b = byId(id);
      if (!['quoted', 'confirmed', 'running', 'completed'].includes(b.status)) throw new UserError('quote_first', 409);
      if (!isInt(amount, 1, b.balance)) throw new UserError('bad_amount');
      if (!['cash', 'upi', 'bank'].includes(method)) throw new UserError('bad_method');
      db.prepare('INSERT INTO payments (booking_id, amount, method, at) VALUES (?,?,?,?)').run(id, amount, method, Date.now());
      let short = [];
      if (b.status === 'quoted' && b.paid + amount >= b.stages[0].amount) {
        short = shortages(b);
        if (!short.length) db.prepare("UPDATE bookings SET status = 'confirmed' WHERE id = ?").run(id);
      }
      return { booking: byId(id), short };
    });
  }
  function removePayment(id, paymentId) {
    if (byId(id).status === 'cancelled') throw new UserError('bad_status', 409);
    db.prepare('DELETE FROM payments WHERE id = ? AND booking_id = ?').run(Number(paymentId), id);
    return byId(id);
  }
  function markRefunded(id) {
    const b = byId(id);
    if (b.status !== 'cancelled' || !b.refund_due) throw new UserError('bad_status', 409);
    db.prepare('UPDATE bookings SET refunded = 1 WHERE id = ?').run(id);
    return byId(id);
  }

  // Saves several items together: either all of them are stored or none.
  function saveItems(list) {
    if (!Array.isArray(list) || !list.length || list.length > 1000) throw new UserError('bad_items');
    return tx(() => list.map((input) => {
      const name = text(input?.name, 80);
      const fail = (code) => { throw new UserError(code, 400, { item: name }); };
      if (!name) fail('bad_name');
      if (!CATEGORIES.includes(input.cat)) fail('bad_category');
      if (!['day', 'event'].includes(input.per)) fail('bad_per');
      if (!['stock', 'request', 'hidden'].includes(input.mode)) fail('bad_mode');
      if (!isInt(input.rate, 0, 10_000_000) || (input.mode === 'stock' && !input.rate)) fail('bad_rate');
      if (!isInt(input.stock, 0, 100_000)) fail('bad_stock');
      const values = [name, text(input.name_te, 120), input.cat, input.rate, input.stock, input.per, input.mode];
      if (input.id) {
        const r = db.prepare('UPDATE items SET name=?, name_te=?, cat=?, rate=?, stock=?, per=?, mode=? WHERE id=?').run(...values, Number(input.id));
        if (!r.changes) throw new UserError('not_found', 404);
        return input.id;
      }
      return Number(db.prepare('INSERT INTO items (name, name_te, cat, rate, stock, per, mode) VALUES (?,?,?,?,?,?,?)').run(...values).lastInsertRowid);
    }));
  }

  // What customers asked for that the shop does not stock: a guide to what to buy next.
  const demand = () => db.prepare(`
    SELECT i.item_id AS id, it.name, COUNT(*) AS bookings, SUM(i.qty) AS qty
    FROM booking_items i JOIN items it ON it.id = i.item_id
    WHERE i.asked = 1 AND it.mode <> 'stock' GROUP BY i.item_id ORDER BY bookings DESC, qty DESC LIMIT 12`).all();

  // One owner control at a time, so a switch takes effect the moment it is pressed.
  function saveControl(key, value) {
    const listOf = (all, keepOne) => {
      if (!Array.isArray(value) || value.some((v) => !all.includes(v))) throw new UserError('bad_request');
      const list = [...new Set(value)];
      if (keepOne && list.length >= all.length) throw new UserError('keep_one', 409);
      return list;
    };
    const need = (v, max) => { const s = text(v, max); if (!s) throw new UserError('bad_name'); return s; };
    const rules = {
      accepting: () => value === true,
      published: () => value === true,
      samplePhotos: () => value === true,
      notice: () => ({ en: text(value?.en, 200), te: text(value?.te, 200) }),
      offCats: () => listOf(CATEGORIES, true),
      offOccasions: () => listOf(OCCASIONS, true),
      offPackages: () => listOf(getSetting('packages').map((p) => p.id)),
      closedDates: () => {
        if (!Array.isArray(value) || value.length > 500 || !value.every(isDate)) throw new UserError('bad_date');
        return [...new Set(value)].filter((d) => d >= todayIST()).sort();
      },
      business: () => ({ name: need(value?.name, 60), parent: need(value?.parent, 60), owner: need(value?.owner, 60), address: need(value?.address, 200) }),
      packages: () => {
        if (!Array.isArray(value) || value.length > 8) throw new UserError('bad_request');
        const known = new Set(items(true).map((i) => i.id));
        return value.map((p) => {
          const lines = Array.isArray(p?.lines) ? p.lines : [];
          if (!/^[a-z0-9]{1,20}$/.test(p?.id) || !lines.length || lines.length > 200) throw new UserError('empty_package');
          return {
            id: p.id, name: need(p.name, 40), name_te: text(p.name_te, 60), desc: text(p.desc, 160), desc_te: text(p.desc_te, 200),
            lines: lines.map((l) => {
              if (!known.has(l.item)) throw new UserError('bad_items');
              const only = Array.isArray(l.only) ? l.only.filter((o) => OCCASIONS.includes(o)) : [];
              if (l.per !== undefined ? !(l.per > 0 && l.per <= 5000) : !isInt(l.qty, 1, 100_000)) throw new UserError('bad_amount');
              return { item: l.item, ...(l.per !== undefined ? { per: l.per } : { qty: l.qty }), ...(only.length ? { only } : {}) };
            }),
          };
        });
      },
    };
    if (!Object.hasOwn(rules, key)) throw new UserError('bad_request');
    setSetting(key, rules[key]());
  }

  // Exactly what a customer may see. Anything switched off is left out, not just hidden on screen.
  function catalog() {
    const { offCats, offOccasions, offPackages, packages, ...rest } = settings();
    const shown = items();
    const ids = new Set(shown.map((i) => i.id));
    return {
      settings: rest,
      categories: CATEGORIES.filter((c) => shown.some((i) => i.cat === c)),
      occasions: OCCASIONS.filter((o) => !offOccasions.includes(o)),
      packages: packages.filter((p) => !offPackages.includes(p.id))
        .map((p) => ({ ...p, lines: p.lines.filter((l) => ids.has(l.item)) })).filter((p) => p.lines.length),
      items: shown.map(({ stock, ...i }) => i),
      gallery: gallery(),
    };
  }
  const gallery = () => db.prepare('SELECT * FROM gallery ORDER BY id DESC').all();

  const log = (action) => {
    db.prepare('INSERT INTO log (at, action) VALUES (?, ?)').run(Date.now(), action.slice(0, 200));
    db.exec('DELETE FROM log WHERE id <= (SELECT MAX(id) FROM log) - 1000');
  };

  // A complete, consistent copy of the database, without anyone's sign-in.
  function copyTo(file) {
    rmSync(file, { force: true });
    db.prepare('VACUUM INTO ?').run(file);
    const copy = new DatabaseSync(file);
    copy.exec('DELETE FROM sessions');
    copy.close();
  }
  function dailyBackup() {
    const folder = join(dir, 'backups');
    mkdirSync(folder, { recursive: true });
    const file = join(folder, `bookings-${todayIST()}.db`);
    if (!existsSync(file)) copyTo(file);
    readdirSync(folder).filter((f) => /^bookings-[\d-]+\.db$/.test(f)).sort().slice(0, -14).forEach((f) => rmSync(join(folder, f)));
  }

  function saveSettings(input) {
    const upiId = text(input.upiId, 100);
    if (typeof input.phone !== 'string' || !/^\d{10}$/.test(input.phone)) throw new UserError('bad_mobile');
    if (upiId && !/^[\w.-]+@[\w.-]+$/.test(upiId)) throw new UserError('bad_upi');
    const range = { reservePercent: [1, 100], secondPercent: [0, 99], secondDays: [1, 60], fullRefundDays: [0, 365], halfRefundDays: [0, 365], holdHours: [1, 336], gapDays: [0, 7] };
    for (const [k, [min, max]] of Object.entries(range)) if (!isInt(input[k], min, max)) throw new UserError('bad_terms');
    if (input.reservePercent + input.secondPercent > 100 || input.halfRefundDays > input.fullRefundDays) throw new UserError('bad_terms');
    tx(() => ['phone', ...Object.keys(range)].forEach((k) => setSetting(k, input[k])));
    setSetting('upiId', upiId);
  }

  return {
    db, getSetting, setSetting, settings, items, checkDates, availability, createBooking, find, customerCancel,
    sendQuote, setStatus, addPayment, removePayment, markRefunded, saveItems, saveSettings, demand,
    bookings: () => db.prepare('SELECT * FROM bookings ORDER BY start, id').all().map(view),
    saveControl, catalog, gallery, log, copyTo, dailyBackup,
    logs: () => db.prepare('SELECT at, action FROM log ORDER BY id DESC LIMIT 100').all(),
  };
}
