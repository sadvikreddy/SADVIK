import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore, todayIST, addDays } from '../lib/store.js';
import { createApp } from '../server.js';

const tmp = () => mkdtempSync(join(tmpdir(), 'lakshmi-test-'));
const fresh = () => {
  const s = openStore(tmp());
  const id = (name) => s.items(true).find((i) => i.name === name).id;
  return { s, sofa: id('Sofa set (3+1+1)'), mandap: id('Wedding mandap (floral)'), chair: id('Plastic chair') };
};
const start = addDays(todayIST(), 60);
const order = (qty, more = {}) => ({
  start, days: 2, guests: 200, occasion: 'wedding', name: 'Test Person', mobile: '+91 98765 43210',
  address: '12 Test Street, Boduppal', pincode: '500092', notes: '', qty, ...more,
});
const code = (c) => (e) => e.code === c;

test('price: per-day items multiply by days', () => {
  const { s, sofa } = fresh();
  assert.equal(s.createBooking(order({ [sofa]: 2 })).total, 800 * 2 * 2);
});

test('the same stock cannot be booked twice, including the gap day', () => {
  const { s, sofa } = fresh(); // 6 sofas
  s.createBooking(order({ [sofa]: 4 }));
  assert.throws(() => s.createBooking(order({ [sofa]: 3 })), code('not_available'));
  assert.equal(s.availability(addDays(start, 2), 1)[sofa], 2, 'day after is the gap day');
  assert.equal(s.availability(addDays(start, 3), 1)[sofa], 6);
  assert.equal(s.availability(addDays(start, -1), 1)[sofa], 2);
  assert.equal(s.availability(addDays(start, -2), 1)[sofa], 6);
});

test('two bookings on different days do not add up for a longer one', () => {
  const { s, sofa } = fresh();
  s.createBooking(order({ [sofa]: 4 }, { days: 1 }));
  s.createBooking(order({ [sofa]: 4 }, { days: 1, start: addDays(start, 3) }));
  assert.equal(s.availability(start, 5)[sofa], 2);
});

test('an expired hold frees stock and cannot be confirmed if items are gone', () => {
  const { s, sofa } = fresh();
  const a = s.createBooking(order({ [sofa]: 6 }));
  s.sendQuote(a.id, { prices: {}, transport: 0, discount: 0 });
  s.db.prepare('UPDATE bookings SET held_until = 1 WHERE id = ?').run(a.id);
  s.createBooking(order({ [sofa]: 6 }));
  const r = s.addPayment(a.id, a.total, 'cash');
  assert.equal(r.booking.status, 'quoted');
  assert.equal(r.short.length, 1);
});

test('request, quote, pay, run, complete', () => {
  const { s, sofa, mandap } = fresh();
  const b = s.createBooking(order({ [sofa]: 1, [mandap]: 1 }));
  assert.equal(b.total, 1600);
  assert.throws(() => s.addPayment(b.id, 100, 'cash'), code('quote_first'));
  assert.throws(() => s.sendQuote(b.id, { prices: {}, transport: 0, discount: 0 }), code('price_missing'));
  const q = s.sendQuote(b.id, { prices: { [mandap]: 20000 }, transport: 900, discount: 500 });
  assert.equal(q.total, 22000);
  assert.deepEqual(q.stages.map((x) => x.amount), [5500, 11000, 5500]);
  assert.equal(s.addPayment(b.id, 5000, 'upi').booking.status, 'quoted');
  assert.equal(s.addPayment(b.id, 500, 'upi').booking.status, 'confirmed');
  assert.throws(() => s.addPayment(b.id, 16501, 'cash'), code('bad_amount'));
  assert.equal(s.addPayment(b.id, 16500, 'cash').booking.balance, 0);
  assert.equal(s.setStatus(b.id, 'running').status, 'running');
  assert.equal(s.setStatus(b.id, 'completed').status, 'completed');
});

test('a declined item is not charged; demand still counts it', () => {
  const { s, sofa, mandap } = fresh();
  const b = s.createBooking(order({ [sofa]: 1, [mandap]: 1 }));
  assert.equal(s.sendQuote(b.id, { prices: { [mandap]: null }, transport: 0, discount: 0 }).total, 1600);
  assert.equal(s.demand()[0].id, mandap);
});

test('payments merge when the event is close; refund depends on notice', () => {
  const { s, sofa } = fresh();
  const soon = s.createBooking(order({ [sofa]: 1 }, { start: addDays(todayIST(), 3) }));
  assert.deepEqual(s.sendQuote(soon.id, { prices: {}, transport: 0, discount: 0 }).stages.map((x) => x.amount), [1200, 400]);
  for (const [days, refund] of [[30, 400], [29, 200], [15, 200], [14, 0]]) {
    const b = s.createBooking(order({ [sofa]: 1 }, { start: addDays(todayIST(), days) }));
    s.sendQuote(b.id, { prices: {}, transport: 0, discount: 0 });
    s.addPayment(b.id, 400, 'cash');
    assert.equal(s.customerCancel(b.ref, '9876543210').refund_due, refund, `${days} days ahead`);
  }
});

test('buying stock turns an on-request item into a priced one', () => {
  const { s, mandap } = fresh();
  const item = s.items(true).find((i) => i.id === mandap);
  assert.throws(() => s.saveItems([{ ...item, mode: 'stock', stock: 2 }]), code('bad_rate'));
  s.saveItems([{ ...item, mode: 'stock', stock: 2, rate: 15000 }]);
  assert.equal(s.availability(start, 1)[mandap], 2);
  assert.equal(s.createBooking(order({ [mandap]: 1 })).total, 15000, 'charged once, not per day');
});

test('bad input is refused', () => {
  const { s, chair } = fresh();
  const bad = (more, c, qty = { [chair]: 1 }) => assert.throws(() => s.createBooking(order(qty, more)), code(c));
  bad({ start: '2020-01-01' }, 'bad_date'); bad({ start: '2027-02-31' }, 'bad_date'); bad({ days: 1.5 }, 'bad_days');
  bad({ mobile: '12345' }, 'bad_mobile'); bad({ pincode: '5000' }, 'bad_pincode'); bad({}, 'empty', {});
  bad({}, 'bad_items', { [chair]: -5 }); bad({}, 'bad_items', { 99999: 1 });
});

test('switching a group off removes it everywhere for customers', () => {
  const { s, sofa } = fresh();
  const plate = s.items(true).find((i) => i.name === 'Vegetarian meal (per plate)').id;
  const old = s.createBooking(order({ [plate]: 100, [sofa]: 6 }));
  s.saveControl('offCats', ['catering', 'seating']);
  const c = s.catalog();
  assert.ok(!c.categories.includes('catering') && !c.items.some((i) => i.cat === 'catering'));
  assert.ok(c.packages.every((p) => p.lines.every((l) => c.items.some((i) => i.id === l.item))));
  assert.ok(!JSON.stringify(c).includes('offCats'));
  assert.throws(() => s.createBooking(order({ [plate]: 1 })), code('bad_items'));
  assert.equal(s.sendQuote(old.id, { prices: { [plate]: 200 }, transport: 0, discount: 0 }).lines.length, 2, 'old bookings stay whole');
  s.db.prepare('UPDATE bookings SET held_until = 1 WHERE id = ?').run(old.id);
  s.saveControl('offCats', []);
  s.createBooking(order({ [sofa]: 1 }));
  s.saveControl('offCats', ['seating']);
  assert.throws(() => s.setStatus(old.id, 'confirmed'), code('not_available'), 'stock is still checked when the group is off');
});

test('pause, closed days and occasions', () => {
  const { s, sofa } = fresh();
  s.saveControl('closedDates', [addDays(start, 1)]);
  assert.throws(() => s.createBooking(order({ [sofa]: 1 })), code('closed_date'));
  s.createBooking(order({ [sofa]: 1 }, { days: 1 }));
  s.createBooking(order({ [sofa]: 1 }), { byOwner: true });
  s.saveControl('accepting', false);
  assert.throws(() => s.createBooking(order({ [sofa]: 1 }, { days: 1 })), code('paused'));
  s.saveControl('accepting', true);
  s.saveControl('offOccasions', ['wedding']);
  assert.throws(() => s.createBooking(order({ [sofa]: 1 }, { days: 1 })), code('bad_occasion'));
  assert.throws(() => s.saveControl('offCats', s.catalog().categories), code('keep_one'));
  assert.throws(() => s.saveControl('password', 'x'), code('bad_request'));
  assert.throws(() => s.saveControl('packages', [{ id: 'a', name: 'A', lines: [] }]), code('empty_package'));
});

test('web: owner pages are locked, setup works once, bookings can be tracked', async (t) => {
  const { server, store } = createApp(tmp());
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  t.after(() => { server.close(); server.closeAllConnections(); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (p, data, headers = {}) => fetch(base + p, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(data) });

  assert.equal((await fetch(base + '/api/owner/data')).status, 401);
  for (const p of ['quote', 'control', 'items', 'settings', 'status', 'payment', 'signout-all', 'gallery']) assert.equal((await post('/api/owner/' + p, {})).status, 401, p);
  assert.equal((await fetch(base + '/api/owner/backup')).status, 401);
  assert.equal((await post('/api/owner/setup', { code: 'WRONG', password: 'a-test-password' })).status, 403);
  const ok = await post('/api/owner/setup', { code: store.getSetting('setupCode'), password: 'a-test-password' });
  assert.equal(ok.status, 200);
  const Cookie = ok.headers.get('set-cookie').split(';')[0];
  assert.equal((await fetch(base + '/api/owner/data', { headers: { Cookie } })).status, 200);
  assert.equal((await post('/api/owner/setup', { code: store.getSetting('setupCode'), password: 'another-pass' })).status, 409);
  assert.equal((await post('/api/owner/login', { password: 'nope' })).status, 403);

  const backup = await fetch(base + '/api/owner/backup', { headers: { Cookie } });
  assert.equal(Buffer.from(await backup.arrayBuffer()).subarray(0, 15).toString(), 'SQLite format 3');
  assert.equal((await post('/api/owner/control', { key: 'offCats', value: ['catering'] }, { Cookie })).status, 200);
  assert.ok(!(await (await fetch(base + '/api/catalog')).json()).categories.includes('catering'));
  assert.equal((await fetch(base + '/healthz')).status, 200);
  assert.equal((await post('/api/owner/signout-all', {}, { Cookie })).status, 200);
  assert.equal((await fetch(base + '/api/owner/data', { headers: { Cookie } })).status, 401);

  const booked = await (await post('/api/bookings', order({ 1: 10 }))).json();
  assert.match(booked.ref, /^LTH-/);
  assert.equal((await post('/api/track', { ref: booked.ref, mobile: '9000000000' })).status, 404);
  assert.equal((await post('/api/track', { ref: booked.ref.toLowerCase(), mobile: '98765 43210' })).status, 200);
  const again = (await post('/api/owner/login', { password: 'a-test-password' })).headers.get('set-cookie').split(';')[0];
  const photo = await fetch(base + '/api/owner/gallery', { method: 'POST', headers: { Cookie: again }, body: '<script>' });
  assert.equal(photo.status, 400);
  assert.equal((await fetch(base + '/..%2fserver.js')).status, 404);
  assert.equal((await fetch(base + '/photos/..%2f..%2fbookings.db')).status, 404);
  assert.ok(!JSON.stringify(await (await fetch(base + '/api/catalog')).json()).includes('setupCode'));
});

test('sample photos: credited, marked, replaced by the owner photo, and switchable', () => {
  const { s } = fresh();
  const credits = JSON.parse(readFileSync(new URL('../public/samples/credits.json', import.meta.url), 'utf8'));
  const ids = Object.keys(credits).map(Number);
  assert.ok(ids.length >= 40);
  for (const id of ids) {
    const c = credits[id];
    assert.equal(s.items(true).find((i) => i.id === id).name, c.item, `photo ${id} belongs to its item`);
    assert.ok(c.by && /^(CC0|CC BY|Public domain)/i.test(c.license) && c.page.startsWith('https://'), c.item);
    for (const f of [`${id}.jpg`, `${id}s.jpg`]) assert.ok(existsSync(new URL('../public/samples/' + f, import.meta.url)), f);
  }
  const get = (id) => s.catalog().items.find((i) => i.id === id);
  assert.equal(get(ids[0]).sample, true);
  s.db.prepare('UPDATE items SET photo = ? WHERE id = ?').run('own.jpg', ids[0]);
  assert.equal(get(ids[0]).sample, false);
  s.saveControl('samplePhotos', false);
  assert.ok(s.catalog().items.every((i) => !i.sample));
});
