import { icon, catIcon } from './art.js';
import { WORDS } from './words.js';

const W = WORDS.en;
const $ = (s, el = document) => el.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const rupees = (n) => '₹' + n.toLocaleString('en-IN');
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
const day = (ymd, opt = { day: 'numeric', month: 'short' }) => new Date(ymd + 'T00:00:00').toLocaleDateString('en-IN', opt);
const STATUS = { requested: 'New: set price', quoted: 'Waiting for payment', confirmed: 'Confirmed', running: 'Event running', completed: 'Completed', cancelled: 'Cancelled' };
const ERR = {
  sign_in: 'Please sign in again.', bad_code: 'That setup code is not right. It is shown in the black server window.', bad_password: 'Wrong password.', weak_password: 'Use at least 10 characters.', keep_one: 'At least one must stay on. To stop all bookings, switch off "Accept online requests".', empty_package: 'A package needs at least one item.', bad_date: 'Choose a date from today onwards.', bad_items: 'One of these items no longer exists.', already_set: 'A password is already set. Sign in instead.',
  too_many: 'Too many tries. Wait 15 minutes.', price_missing: 'Enter a price for {item}, or tick "Cannot provide".', nothing_priced: 'At least one item must be provided.', bad_discount: 'The discount is larger than the price.', bad_transport: 'Enter transport as a whole number of rupees.',
  bad_amount: 'Enter an amount up to the balance.', quote_first: 'Send the final price first.', bad_rate: '{item}: enter a price above zero, or choose "On request".', bad_stock: '{item}: enter how many you have.', bad_name: 'Enter a name.', bad_mobile: 'Enter a 10-digit phone number.', bad_upi: 'That UPI ID does not look right. Example: name@bank',
  bad_terms: 'Check the numbers: payments cannot pass 100%, and the half-refund days cannot be more than the full-refund days.', bad_photo: 'Use a JPG, PNG or WebP photo.', bad_status: 'This booking has changed. The page has been refreshed.', offline: 'No connection to the server.',
};
const errorText = (e) => {
  if (e.error === 'not_available') return 'Not enough stock on these dates: ' + e.short.map((s) => `${s.name} (needs ${s.needed}, ${s.available} free)`).join(', ');
  return (ERR[e.error] || 'Something went wrong. Please try again.').replace('{item}', e.item || 'an item');
};

let D, tab = location.hash.slice(1) || 'bookings', filter = 'todo', find = '', month = today().slice(0, 7);
let stockCat = 'tent', stockMode = 'all', stockFind = '';
const open = new Set();
const edits = new Map(); // unsaved stock changes: item id -> changed fields

async function api(path, data, raw) {
  let res;
  try {
    res = await fetch('/api/owner/' + path, data === undefined ? {} : { method: 'POST', headers: raw ? {} : { 'Content-Type': 'application/json' }, body: raw ? data : JSON.stringify(data) });
  } catch { throw { error: 'offline' }; }
  const out = await res.json().catch(() => ({ error: 'server' }));
  if (!res.ok) { if (out.error === 'sign_in') start(); throw out; }
  return out;
}
function toast(msg) {
  $('#toast').textContent = msg;
  $('#toast').classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => $('#toast').classList.remove('show'), 6000);
}
async function refresh() { D = await api('data'); draw(); }
async function run(fn, done) {
  try { await fn(); if (done) toast(done); await refresh(); } catch (e) { toast(errorText(e)); if (e.error === 'bad_status') await refresh().catch(() => {}); }
}

// A form in a dialog. `submit` may throw a server error, which is shown in place.
function dialog(title, inner, button, submit, { danger, wide } = {}) {
  const d = $('#dialog');
  d.className = wide ? 'wide' : '';
  d.innerHTML = `<h2>${title}</h2><form>${inner}<p class="err" role="alert"></p><div class="row"><button class="btn ${danger ? 'danger ghost' : ''}">${button}</button><button type="button" class="btn ghost" data-do="close">Go back</button></div></form>`;
  $('form', d).onsubmit = async (e) => {
    e.preventDefault();
    const b = $('button.btn', d);
    b.disabled = true;
    try { await submit(new FormData(e.target)); d.close(); await refresh(); } catch (x) { $('.err', d).textContent = errorText(x); b.disabled = false; }
  };
  d.showModal();
}

const needsAction = (b) => ['requested', 'quoted'].includes(b.status) || (b.status === 'cancelled' && b.refund_due > 0 && !b.refunded);
const FILTERS = {
  todo: ['To do', needsAction],
  upcoming: ['Upcoming', (b) => ['confirmed', 'running'].includes(b.status)],
  closed: ['Closed', (b) => ['completed', 'cancelled'].includes(b.status)],
  all: ['All', () => true],
};
const TABS = { bookings: 'Bookings', calendar: 'Calendar', stock: 'Stock', control: 'Control', settings: 'Settings' };

function bookingCard(b) {
  const next = b.stages.find((s) => s.left > 0);
  const wa = { quoted: `Hello ${b.name}, your final price for booking ${b.ref} is ${rupees(b.total)}. Pay ${rupees(b.stages[0]?.left || 0)} to reserve your date. Open the booking in our app to see the details.`,
    confirmed: `Hello ${b.name}, your booking ${b.ref} for ${day(b.start)} is confirmed. Thank you!` }[b.status] || `Hello ${b.name}, this is about your booking ${b.ref}.`;
  const a = [];
  if (['requested', 'quoted'].includes(b.status) && !b.paid) a.push(`<button class="btn" data-do="quote" data-id="${b.id}">${b.status === 'quoted' ? 'Change price' : 'Set final price'}</button>`);
  if (b.balance > 0 && ['quoted', 'confirmed', 'running', 'completed'].includes(b.status)) a.push(`<button class="btn" data-do="pay" data-id="${b.id}">Record payment</button>`);
  if (b.status === 'quoted') a.push(`<button class="btn ghost" data-do="status" data-s="confirmed" data-id="${b.id}">Confirm without payment</button>`);
  if (b.status === 'confirmed') a.push(`<button class="btn ghost" data-do="status" data-s="running" data-id="${b.id}">Items delivered</button>`);
  if (b.status === 'running') a.push(`<button class="btn ghost" data-do="status" data-s="completed" data-id="${b.id}">Items collected, complete</button>`);
  if (b.status === 'cancelled' && b.refund_due && !b.refunded) a.push(`<button class="btn" data-do="refunded" data-id="${b.id}">Refund of ${rupees(b.refund_due)} paid</button>`);
  a.push(`<a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/91${b.mobile}?text=${encodeURIComponent(wa)}">WhatsApp</a><a class="btn ghost" href="tel:+91${b.mobile}">Call</a>`);
  if (['requested', 'quoted', 'confirmed'].includes(b.status)) a.push(`<button class="btn ghost danger" data-do="status" data-s="cancelled" data-id="${b.id}">Cancel booking</button>`);
  return `<details class="bk" data-id="${b.id}" ${open.has(b.id) ? 'open' : ''}><summary>
    <span class="when">${day(b.start)}<small>${b.start.slice(0, 4)}, ${b.days} day${b.days > 1 ? 's' : ''}</small></span>
    <span><b>${esc(b.name)}</b><br><span class="muted">${W['o_' + b.occasion]}, ${b.guests} guests, ${esc(b.ref)}</span></span>
    <span class="money"><b>${rupees(b.total)}</b><br><span class="muted">${b.status === 'cancelled' ? (b.refund_due ? (b.refunded ? 'Refunded' : `Refund due ${rupees(b.refund_due)}`) : 'No refund due') : b.paid ? `${rupees(b.balance)} left` : b.quoted_at ? 'Nothing paid' : 'Estimate'}</span></span>
    <span class="tag ${b.status}">${STATUS[b.status]}</span></summary>
    <div class="body"><div><h3>Items</h3><table class="bill"><tbody>${b.lines.map((l) => `<tr class="${l.state}"><td>${esc(l.name)} × ${l.qty}</td><td>${l.state === 'priced' ? rupees(l.total) : l.state === 'pending' ? 'Needs a price' : 'Not provided'}</td></tr>`).join('')}
      ${b.transport ? `<tr><td>Transport</td><td>${rupees(b.transport)}</td></tr>` : ''}${b.discount ? `<tr><td>Discount</td><td>−${rupees(b.discount)}</td></tr>` : ''}</tbody><tfoot><tr><th>${b.quoted_at ? 'Total' : 'Estimate'}</th><th>${rupees(b.total)}</th></tr></tfoot></table></div>
    <div><section><h3>Customer</h3><p>${esc(b.name)}, <a href="tel:+91${b.mobile}">${b.mobile}</a></p><p>${esc(b.address)}, ${b.pincode}</p><p>${day(b.start)} to ${day(b.end)}</p>${b.notes ? `<p>Note: ${esc(b.notes)}</p>` : ''}</section>
      ${b.stages.length ? `<section><h3>Payments</h3><ul class="stages">${b.stages.map((s) => `<li class="${s.left ? '' : 'paid'}"><span>${W['st_' + s.key].replace('your', 'the')}${s.due ? `, due ${day(s.due)}` : ''}</span><b>${rupees(s.amount)}</b><small>${s.left ? (s.left < s.amount ? rupees(s.left) + ' left' : '') : 'Paid'}</small></li>`).join('')}</ul>
      ${b.payments.map((p) => `<p class="muted">Received ${rupees(p.amount)} by ${p.method === 'upi' ? 'UPI' : p.method}, ${new Date(p.at).toLocaleDateString('en-IN')}${b.status === 'cancelled' ? '' : ` <button class="link" data-do="unpay" data-id="${b.id}" data-p="${p.id}">Remove</button>`}</p>`).join('')}</section>` : ''}
      ${['requested', 'quoted'].includes(b.status) ? `<p class="${b.holdEnded ? 'err' : 'muted'}">${b.holdEnded ? 'The hold has ended. Other customers can now book these items.' : `Items held until ${new Date(b.held_until).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}`}</p>` : ''}</div>
    <div class="row foot">${a.join('')}</div></div></details>`;
}

const value = (i, k) => edits.get(i.id)?.[k] ?? i[k];
function stockRow(i) {
  const mode = value(i, 'mode'), off = mode === 'stock' ? '' : 'off';
  return `<tr class="${edits.has(i.id) ? 'dirty' : ''}" data-row="${i.id}">
    <td><button class="thumb" data-do="photo" data-id="${i.id}" aria-label="Change photo of ${esc(i.name)}" title="Change photo">${i.photo || i.sample ? `<img class="thumb" src="${i.photo ? `/photos/${esc(i.photo)}` : `/samples/${i.id}s.jpg`}" alt="" loading="lazy">` : icon(i.icon)}</button></td>
    <td><b>${esc(i.name)}</b><small>${W['c_' + i.cat]}${D.settings.offCats.includes(i.cat) ? ' <b>(group is off)</b>' : ''} <button class="link" style="padding:0" data-do="rename" data-id="${i.id}">Edit</button></small></td>
    <td><span class="seg">${[['stock', 'We have it'], ['request', 'On request'], ['hidden', 'Hidden']].map(([m, l]) => `<button data-do="mode" data-id="${i.id}" data-m="${m}" aria-pressed="${m === mode}">${l}</button>`).join('')}</span></td>
    <td><input class="num ${off}" type="number" min="0" data-edit="stock" data-id="${i.id}" value="${value(i, 'stock')}" aria-label="How many: ${esc(i.name)}"></td>
    <td><input class="num ${off}" type="number" min="0" data-edit="rate" data-id="${i.id}" value="${value(i, 'rate')}" aria-label="Price of ${esc(i.name)}"></td>
    <td><select class="per ${off}" data-edit="per" data-id="${i.id}" aria-label="Charged: ${esc(i.name)}"><option value="day" ${value(i, 'per') === 'day' ? 'selected' : ''}>per day</option><option value="event" ${value(i, 'per') === 'event' ? 'selected' : ''}>once</option></select></td></tr>`;
}

const screens = {
  bookings: () => {
    const q = find.trim().toLowerCase();
    const list = D.bookings.filter(q ? (b) => `${b.name} ${b.mobile} ${b.ref}`.toLowerCase().includes(q) : FILTERS[filter][1]);
    if (!q && filter === 'closed') list.reverse();
    const up = D.bookings.filter(FILTERS.upcoming[1]);
    return `<div class="bar"><h1>Bookings</h1><input type="search" data-find="find" placeholder="Name, mobile or number" aria-label="Search bookings" value="${esc(find)}">
      <a class="btn ghost" href="/#/plan" target="_blank">New booking</a><button class="btn ghost" data-do="csv">Download for Excel</button></div>
      ${notice()}
      <div class="stats"><div><b>${D.bookings.filter((b) => b.status === 'requested').length}</b>need a price</div><div><b>${D.bookings.filter((b) => b.status === 'quoted').length}</b>waiting for payment</div>
        <div><b>${up.length}</b>upcoming events</div><div><b>${rupees(up.reduce((s, b) => s + b.balance, 0))}</b>still to collect</div></div>
      <div><span class="seg">${Object.entries(FILTERS).map(([k, [l, f]]) => `<button data-do="filter" data-f="${k}" aria-pressed="${!q && k === filter}">${l} (${D.bookings.filter(f).length})</button>`).join('')}</span></div>
      <div>${list.map(bookingCard).join('') || `<p class="muted">${q ? 'No booking matches.' : filter === 'todo' ? 'Nothing to do right now. New requests appear here on their own.' : 'No bookings here yet.'}</p>`}</div>`;
  },
  calendar: () => {
    const [y, m] = month.split('-').map(Number);
    const first = (new Date(y, m - 1, 1).getDay() + 6) % 7, count = new Date(y, m, 0).getDate();
    const cells = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<div class="h">${d}</div>`);
    for (let i = 0; i < first; i++) cells.push('<div></div>');
    for (let d = 1; d <= count; d++) {
      const ymd = `${month}-${String(d).padStart(2, '0')}`;
      cells.push(`<div class="${ymd === today() ? 'today' : ''}">${d}${D.bookings.filter((b) => b.status !== 'cancelled' && !b.holdEnded && b.start <= ymd && b.end >= ymd)
        .map((b) => `<button class="tag ${b.status}" data-do="show" data-id="${b.id}">${esc(b.name)}</button>`).join('')}</div>`);
    }
    while ((cells.length) % 7) cells.push('<div></div>');
    return `<div class="bar"><h1>${new Date(y, m - 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</h1><button class="btn ghost" data-do="month" data-n="-1">Previous</button><button class="btn ghost" data-do="month" data-n="1">Next</button></div><div class="cal">${cells.join('')}</div>`;
  },
  stock: () => `<div class="bar"><h1>Stock and prices</h1><button class="btn" data-do="add">Add new item</button></div>${notice()}
    <p class="lead" style="margin:0"><b>We have it</b>: customers see the price and book it. <b>On request</b>: customers can ask, and you set a price for each booking. <b>Hidden</b>: customers do not see it. When you buy something new, change it to "We have it" and enter how many.</p>
    ${D.demand.length ? `<details class="pack-box" open><summary>What customers ask for that you do not stock</summary><ol class="ask-list">${D.demand.map((d) => `<li>${esc(d.name)}: ${d.bookings} booking${d.bookings > 1 ? 's' : ''}, ${d.qty} in total</li>`).join('')}</ol></details>` : ''}
    <div class="bar"><input type="search" data-find="stock" placeholder="Search all items" aria-label="Search items" value="${esc(stockFind)}">
      <select data-stockcat aria-label="Group">${['all', ...D.categories].map((c) => `<option value="${c}" ${c === stockCat ? 'selected' : ''}>${c === 'all' ? 'All groups' : W['c_' + c]}</option>`).join('')}</select>
      <span class="seg">${[['all', 'All'], ['stock', 'We have'], ['request', 'On request'], ['hidden', 'Hidden']].map(([k, l]) => `<button data-do="stockmode" data-m="${k}" aria-pressed="${k === stockMode}">${l} (${D.items.filter((i) => k === 'all' || i.mode === k).length})</button>`).join('')}</span></div>
    <table class="stock"><thead><tr><th></th><th>Item</th><th>Status</th><th>How many</th><th>Price ₹</th><th>Charged</th></tr></thead><tbody>${stockList().map(stockRow).join('')}</tbody></table>
    ${stockList().length ? '' : '<p class="muted">No items match.</p>'}<div id="savebar"></div>`,
  photos: () => `<div class="bar"><h1>Event photos</h1><a class="btn ghost" href="#control">Back to Control</a></div><p class="lead" style="margin:0">Photos of your own past events. They appear on the customer home page.</p>
    <form data-form="gallery" class="setform"><label>Photo<input type="file" name="photo" accept="image/*" required></label><label>Caption (optional)<input name="caption" maxlength="120" placeholder="Reception, Uppal"></label><button class="btn">Add photo</button></form>
    <div class="photos">${D.gallery.map((g) => `<figure><img src="/photos/${esc(g.file)}" alt="${esc(g.caption)}"><figcaption>${esc(g.caption)} <button class="link" data-do="unphoto" data-id="${g.id}">Delete</button></figcaption></figure>`).join('')}</div>`,
  control: () => {
    const s = D.settings, count = (c) => D.items.filter((i) => i.cat === c && i.mode !== 'hidden').length;
    const sw = (key, id, on, name, sub, art = '', extra = '') => `<div class="sw ${on ? '' : 'off'}">${art}<span>${name}<small>${sub}</small></span>${extra}<button class="toggle" role="switch" aria-checked="${on}" aria-label="${name}" data-do="toggle" data-key="${key}" data-id="${id}" data-name="${name}"></button></div>`;
    return `<div class="bar"><h1>App control</h1><a class="btn ghost" href="#photos">Event photos</a><a class="btn ghost" href="/" target="_blank">See customer app</a></div>
    <p class="lead" style="margin:0">Only you can change these. A switch works the moment you press it. Bookings already made are not affected.</p>
    <div class="control">
    <section><h2>Online bookings</h2><div class="switches">${sw('accepting', '', s.accepting, 'Accept online requests', s.accepting ? 'Customers can send requests' : 'Paused: customers are asked to call you')}
      ${sw('published', '', s.published, 'Prices are final', s.published ? 'No preview notice' : 'Customers see "sample prices"')}
      ${sw('samplePhotos', '', s.samplePhotos, 'Show sample photos', s.samplePhotos ? 'Items without your own photo show a marked sample' : 'Items without your own photo show a drawing')}</div>
      <form class="inline" data-form="notice"><label>Message at the top of the app<input name="en" maxlength="200" value="${esc(s.notice.en)}" placeholder="Leave empty for none"></label><label>Same message in Telugu<input name="te" maxlength="200" value="${esc(s.notice.te)}"></label><button class="btn ghost">Save message</button></form></section>
    <section><h2>Services you provide</h2><p class="muted">Switch off a group you do not provide. Its items disappear from the menu, search and packages, and cannot be booked. For single items, use Stock.</p>
      <div class="switches">${D.categories.map((c) => { const on = !s.offCats.includes(c), n = count(c); return sw('offCats', c, on, W['c_' + c], on ? (n ? `${n} items shown` : 'No items shown: all are hidden') : 'Hidden from customers', catIcon(c)); }).join('')}</div></section>
    <section><h2>Occasions</h2><div class="switches">${D.occasions.map((o) => { const on = !s.offOccasions.includes(o); return sw('offOccasions', o, on, W['o_' + o], on ? 'Customers can choose it' : 'Hidden from customers'); }).join('')}</div></section>
    <section><div class="bar"><h2 style="margin-right:auto">Packages</h2><button class="btn ghost" data-do="package" data-id="">Add package</button></div>
      <div class="switches">${s.packages.map((p) => { const on = !s.offPackages.includes(p.id); return sw('offPackages', p.id, on, esc(p.name), `${p.lines.length} items${on ? '' : ', hidden from customers'}`, '', `<button class="btn ghost small" data-do="package" data-id="${p.id}">Edit</button>`); }).join('') || '<p class="muted">No packages. Customers choose single items.</p>'}</div></section>
    <section><h2>Closed days</h2><p class="muted">Customers cannot send a request that includes these days. You still can, for phone bookings.</p>
      <form class="inline" data-form="closed"><label>First day<input type="date" name="from" min="${today()}" required></label><label>Last day (optional)<input type="date" name="to" min="${today()}"></label><button class="btn ghost">Close these days</button></form>
      <div class="chips">${s.closedDates.filter((d) => d >= today()).map((d) => `<span>${day(d, { day: 'numeric', month: 'short', year: 'numeric' })}<button data-do="reopen" data-id="${d}" aria-label="Open ${day(d)} again">×</button></span>`).join('') || '<p class="muted">No closed days.</p>'}</div></section>
    <section><h2>Business details</h2><form class="setform" data-form="business"><div class="fields"><label>App name<input name="name" maxlength="60" value="${esc(s.business.name)}" required></label><label>Shop name<input name="parent" maxlength="60" value="${esc(s.business.parent)}" required></label><label>Owner<input name="owner" maxlength="60" value="${esc(s.business.owner)}" required></label><label>Address<input name="address" maxlength="200" value="${esc(s.business.address)}" required></label></div><button class="btn ghost">Save details</button></form></section>
    <section><h2>Safety</h2><div class="row"><a class="btn ghost" href="/api/owner/backup" download>Download backup</a><button class="btn ghost" data-do="signoutall">Sign out all other devices</button></div>
      <p class="muted">The backup holds all bookings, stock and settings, including customer phone numbers. Keep it private. Photos are not inside it. Change your password in Settings.</p></section>
    <section><h2>Activity</h2><ul class="log">${D.log.map((l) => `<li><time>${new Date(l.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</time><span>${esc(l.action)}</span></li>`).join('') || '<li>Changes will be listed here.</li>'}</ul></section></div>`;
  },
  settings: () => {
    const s = D.settings, num = (k, l) => `<label>${l}<input type="number" name="${k}" value="${s[k]}" min="0" required></label>`;
    return `<div class="bar"><h1>Settings</h1><button class="btn ghost" data-do="logout">Sign out</button></div>
    <form data-form="settings" class="setform"><h2>Contact and payment</h2><div class="fields"><label>Phone and WhatsApp number<input name="phone" value="${s.phone}" inputmode="numeric" maxlength="10" required></label><label>UPI ID (optional)<input name="upiId" value="${esc(s.upiId)}" placeholder="name@bank"></label></div>
      <h2>Payment terms</h2><div class="fields">${num('reservePercent', 'To reserve the date (%)')}${num('secondPercent', 'Second payment (%)')}${num('secondDays', 'Second payment due, days before')}</div><p class="muted">The rest is due on the first event day.</p>
      <h2>Cancellation by the customer</h2><div class="fields">${num('fullRefundDays', 'Full refund, days before')}${num('halfRefundDays', 'Half refund, days before')}</div>
      <h2>Stock</h2><div class="fields">${num('holdHours', 'Hold unpaid requests for (hours)')}${num('gapDays', 'Days needed between two events')}</div><p class="muted">New terms apply to new bookings only.</p><button class="btn">Save settings</button></form>
    <form data-form="password" class="setform"><h2>Change password</h2><div class="fields"><label>Current password<input type="password" name="current" autocomplete="current-password" required></label><label>New password (10 or more characters)<input type="password" name="password" autocomplete="new-password" minlength="10" required></label></div><button class="btn ghost">Change password</button></form>`;
  },
};
const notice = () => (D.settings.published ? '' : `<div class="warn"><span>Prices and stock counts are samples. Correct them in Stock and check the terms in Settings. Customers see a preview notice until then.</span><button class="btn small" data-do="publish">Everything is correct</button></div>`);
function stockList() {
  const q = stockFind.trim().toLowerCase();
  return D.items.filter((i) => (q ? (i.name + i.name_te).toLowerCase().includes(q) : stockCat === 'all' || i.cat === stockCat) && (stockMode === 'all' || i.mode === stockMode || edits.has(i.id)));
}
function saveBar() {
  if ($('#savebar')) $('#savebar').innerHTML = edits.size ? `<div class="savebar"><span>${edits.size} item${edits.size > 1 ? 's' : ''} changed</span><button class="btn" data-do="savestock">Save changes</button><button class="btn ghost" data-do="dropstock">Discard</button></div>` : '';
}

function draw() {
  const a = document.activeElement, key = a?.dataset?.find, caret = a?.selectionStart;
  if (!screens[tab]) tab = 'bookings';
  const todo = D.bookings.filter(needsAction).length;
  document.title = `${todo ? `(${todo}) ` : ''}Owner dashboard`;
  $('#nav').innerHTML = Object.entries(TABS).map(([k, l]) => `<a href="#${k}" ${k === tab || (k === 'control' && tab === 'photos') ? 'aria-current="page"' : ''}>${l}${k === 'bookings' && todo ? ` <b>${todo}</b>` : ''}</a>`).join('');
  $('#main').innerHTML = screens[tab]();
  saveBar();
  if (key) { const el = $(`[data-find="${key}"]`); el?.focus(); el?.setSelectionRange(caret, caret); }
}

const control = (key, value, note) => run(() => api('control', { key, value, note }), note + '.');
const booking = (d) => D.bookings.find((b) => b.id === Number(d.id));
const edit = (id, k, v) => {
  const item = D.items.find((i) => i.id === Number(id));
  const e = { ...edits.get(item.id), [k]: v };
  if (e[k] === item[k]) delete e[k];
  if (Object.keys(e).length) edits.set(item.id, e); else edits.delete(item.id);
  return item;
};
const itemForm = (i) => `<label>Name<input name="name" value="${esc(i.name)}" maxlength="80" required></label><label>Telugu name (optional)<input name="name_te" value="${esc(i.name_te)}" maxlength="120"></label>
  <label>Group<select name="cat">${D.categories.map((c) => `<option value="${c}" ${c === i.cat ? 'selected' : ''}>${W['c_' + c]}</option>`).join('')}</select></label>`;

async function shrink(file) {
  let bmp;
  try { bmp = await createImageBitmap(file); } catch { throw { error: 'bad_photo' }; }
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85));
}

const actions = {
  close: () => $('#dialog').close(),
  filter: (d) => { filter = d.f; find = ''; draw(); },
  month: (d) => { const [y, m] = month.split('-').map(Number); const n = new Date(Date.UTC(y, m - 1 + Number(d.n), 1)); month = n.toISOString().slice(0, 7); draw(); },
  show: (d) => { open.add(Number(d.id)); filter = 'all'; find = booking(d).ref; location.hash = 'bookings'; },
  quote: (d) => {
    const b = booking(d), asked = b.lines.filter((l) => l.asked), known = b.lines.filter((l) => !l.asked).reduce((s, l) => s + l.total, 0);
    dialog(`Final price for ${esc(b.name)}`, `<p style="margin:0">Items with fixed prices: <b>${rupees(known)}</b></p>
      ${asked.length ? `<div class="scroll">${asked.map((l) => `<div class="line"><span><b>${esc(l.name)}</b><br><span class="muted">${l.qty} × ${l.per === 'day' ? `${b.days} day${b.days > 1 ? 's' : ''}` : 'once'}</span><label style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" name="no${l.item_id}" style="width:20px;min-height:20px" ${l.state === 'declined' ? 'checked' : ''}>Cannot provide</label></span>
        <label>Price for one${l.per === 'day' ? ', per day' : ''}<input type="number" min="1" name="p${l.item_id}" value="${l.rate || ''}"></label></div>`).join('')}</div>` : ''}
      <div class="fields" style="grid-template-columns:1fr 1fr"><label style="grid-column:auto">Transport ₹<input type="number" min="0" name="transport" value="${b.transport}"></label><label>Discount ₹<input type="number" min="0" name="discount" value="${b.discount}"></label></div>
      <p style="margin:0">Final price: <b id="live"></b></p>`, 'Save final price', async (f) => {
      const prices = Object.fromEntries(asked.map((l) => [l.item_id, f.has('no' + l.item_id) ? null : Number(f.get('p' + l.item_id))]));
      await api('quote', { id: b.id, prices, transport: Number(f.get('transport')), discount: Number(f.get('discount')) });
      open.add(b.id);
      toast('Final price saved. Send it to the customer on WhatsApp.');
    }, { wide: true });
    const form = $('#dialog form');
    const live = () => {
      const f = new FormData(form);
      const sum = asked.reduce((s, l) => s + (f.has('no' + l.item_id) ? 0 : Number(f.get('p' + l.item_id)) * l.qty * (l.per === 'day' ? b.days : 1)), known);
      $('#live').textContent = rupees(sum + Number(f.get('transport')) - Number(f.get('discount')));
    };
    form.oninput = live; live();
  },
  pay: (d) => {
    const b = booking(d), next = b.stages.find((s) => s.left > 0);
    dialog(`Payment from ${esc(b.name)}`, `<label>Amount received ₹<input type="number" name="amount" min="1" max="${b.balance}" value="${next.left}" required></label>
      <label>How<select name="method"><option value="upi">UPI</option><option value="cash">Cash</option><option value="bank">Bank transfer</option></select></label>`, 'Record payment', async (f) => {
      const r = await api('payment', { id: b.id, amount: Number(f.get('amount')), method: f.get('method') });
      toast(r.short.length ? 'Payment recorded, but NOT confirmed. ' + errorText({ error: 'not_available', short: r.short }) : r.booking.status === 'confirmed' && b.status === 'quoted' ? 'Payment recorded. The booking is confirmed.' : 'Payment recorded.');
    });
  },
  unpay: (d) => dialog('Remove this payment?', '<p style="margin:0">Only do this if it was entered by mistake. The booking keeps its current status.</p>', 'Remove payment', () => api('payment/remove', { id: Number(d.id), paymentId: Number(d.p) }), { danger: true }),
  status: (d) => {
    const b = booking(d), go = () => api('status', { id: b.id, status: d.s });
    if (d.s === 'cancelled') return dialog(`Cancel ${esc(b.name)}'s booking?`, `<p style="margin:0">${b.paid ? `You are cancelling, so the full ${rupees(b.paid)} is due back to the customer. ` : ''}This cannot be undone.</p>`, 'Cancel booking', go, { danger: true });
    if (d.s === 'confirmed') return dialog('Confirm without payment?', '<p style="margin:0">The items will be locked for this customer before any payment is recorded.</p>', 'Confirm booking', go);
    if (d.s === 'completed' && b.balance > 0) return dialog('Balance still due', `<p style="margin:0">${rupees(b.balance)} has not been recorded. You can still record it after completing.</p>`, 'Complete anyway', go);
    return run(go, 'Booking updated.');
  },
  refunded: (d) => run(() => api('refunded', { id: Number(d.id) }), 'Refund recorded.'),
  stockmode: (d) => { stockMode = d.m; draw(); },
  mode: (d) => {
    const i = edit(d.id, 'mode', d.m);
    const row = $(`[data-row="${i.id}"]`);
    row.outerHTML = stockRow(i); saveBar();
    if (d.m === 'stock') $(`[data-row="${i.id}"] [data-edit=${value(i, 'stock') ? 'rate' : 'stock'}]`).select();
    else $(`[data-row="${i.id}"] [data-m=${d.m}]`).focus();
  },
  savestock: () => run(async () => { await api('items', { items: [...edits].map(([id, e]) => ({ ...D.items.find((i) => i.id === id), ...e })) }); edits.clear(); }, 'Stock saved. Customers see it now.'),
  dropstock: () => { edits.clear(); draw(); },
  add: () => dialog('Add new item', itemForm({ name: '', name_te: '', cat: stockCat === 'all' ? 'tent' : stockCat }), 'Add item', async (f) => {
    await api('items', { items: [{ ...Object.fromEntries(f), per: 'day', mode: 'request', rate: 0, stock: 0 }] });
    stockCat = f.get('cat'); stockMode = 'all'; stockFind = f.get('name');
    toast('Added as "On request". Set its status, count and price in the list.');
  }),
  rename: (d) => { const i = D.items.find((x) => x.id === Number(d.id)); dialog('Edit item', itemForm(i), 'Save', (f) => api('items', { items: [{ ...i, ...Object.fromEntries(f) }] })); },
  photo: (d) => {
    const input = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*' });
    input.onchange = () => run(async () => api('item-photo?id=' + d.id, await shrink(input.files[0]), true), 'Photo saved.');
    input.click();
  },
  unphoto: (d) => dialog('Delete this photo?', '<p style="margin:0">It will be removed from the customer page and cannot be restored.</p>', 'Delete photo', () => api('gallery/remove', { id: Number(d.id) }), { danger: true }),
  toggle: (d) => {
    const s = D.settings;
    const name = d.name;
    if (d.key === 'published' && !s.published) return actions.publish();
    if (!d.id) return control(d.key, !s[d.key], `${name}: switched ${s[d.key] ? 'off' : 'on'}`);
    const on = !s[d.key].includes(d.id);
    return control(d.key, on ? [...s[d.key], d.id] : s[d.key].filter((x) => x !== d.id), `${name}: switched ${on ? 'off' : 'on'}`);
  },
  reopen: (d) => control('closedDates', D.settings.closedDates.filter((x) => x !== d.id), `${day(d.id)}: open again`),
  signoutall: () => run(() => api('signout-all', {}), 'All other devices are signed out.'),
  package: (d) => {
    const old = D.settings.packages.find((p) => p.id === d.id);
    const p = old ? structuredClone(old) : { id: 'p' + Date.now().toString(36), name: '', name_te: '', desc: '', desc_te: '', lines: [] };
    const nameOf = (id) => D.items.find((i) => i.id === id)?.name ?? 'Removed item';
    const input = (k, l, max) => `<label>${l}<input name="${k}" value="${esc(p[k])}" maxlength="${max}" ${k === 'name' ? 'required' : ''}></label>`;
    dialog(old ? `Edit ${esc(p.name)}` : 'Add package', `<div class="fields" style="grid-template-columns:1fr 1fr"><div style="display:contents">${input('name', 'Name', 40)}${input('name_te', 'Name in Telugu', 60)}${input('desc', 'Description', 160)}${input('desc_te', 'Description in Telugu', 200)}</div></div>
      <div class="scroll" id="plines"></div>
      <label>Add an item<select id="padd"><option value="">Choose…</option>${D.categories.map((c) => `<optgroup label="${W['c_' + c]}">${D.items.filter((i) => i.cat === c && i.mode !== 'hidden').map((i) => `<option value="${i.id}">${esc(i.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>
      ${old ? '<button type="button" class="link" id="pdel">Delete this package</button>' : ''}`, 'Save package', async (f) => {
      for (const k of ['name', 'name_te', 'desc', 'desc_te']) p[k] = f.get(k);
      const list = D.settings.packages;
      await api('control', { key: 'packages', value: old ? list.map((x) => (x.id === p.id ? p : x)) : [...list, p], note: `Package saved: ${p.name}` });
      toast('Package saved.');
    });
    const box = $('#dialog');
    box.className = 'big';
    const show = () => {
      $('#plines').innerHTML = p.lines.map((l, n) => `<div class="pline"><span><b>${esc(nameOf(l.item))}</b>${l.only ? `<br><small class="muted">Only for: ${l.only.map((o) => W['o_' + o]).join(', ')}</small>` : ''}</span>
        <input type="number" min="0" step="any" value="${l.per ?? l.qty}" data-n="${n}" aria-label="Amount of ${esc(nameOf(l.item))}"><select data-n="${n}" aria-label="How it is counted"><option value="qty" ${l.per ? '' : 'selected'}>in total</option><option value="per" ${l.per ? 'selected' : ''}>guests share one</option></select>
        <button type="button" data-n="${n}" aria-label="Remove ${esc(nameOf(l.item))}">×</button></div>`).join('') || '<p class="muted" style="margin:0">Add items below. "10 in total" means ten. "50 guests share one" means one for every 50 guests.</p>';
    };
    show();
    $('#plines').oninput = (e) => {
      const row = e.target.closest('.pline'), v = Number($('input', row).value), l = p.lines[e.target.dataset.n];
      delete l.per; delete l.qty; l[$('select', row).value] = v;
    };
    $('#plines').onclick = (e) => { if (e.target.tagName === 'BUTTON') { p.lines.splice(e.target.dataset.n, 1); show(); } };
    $('#padd').onchange = (e) => {
      const id = Number(e.target.value);
      if (id && !p.lines.some((l) => l.item === id)) { p.lines.push({ item: id, qty: 1 }); show(); $('#plines').scrollTop = 1e6; }
      e.target.value = '';
    };
    if (old) $('#pdel').onclick = () => { box.close(); dialog(`Delete ${esc(old.name)}?`, '<p style="margin:0">Customers will no longer see it, and it cannot be restored. To hide it for a while, use its switch instead.</p>', 'Delete package', () => api('control', { key: 'packages', value: D.settings.packages.filter((x) => x.id !== old.id), note: `Package deleted: ${old.name}` }), { danger: true }); };
  },
  publish: () => dialog('Are the prices and terms correct?', '<p style="margin:0">This removes the preview notice, so customers will treat the prices as real.</p>', 'Yes, remove the notice', () => api('control', { key: 'published', value: true, note: 'Prices marked as final' })),
  logout: async () => { await api('logout', {}).catch(() => {}); start(); },
  csv: () => {
    const cell = (v) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
    const rows = [['Booking', 'Status', 'Occasion', 'Start', 'End', 'Days', 'Guests', 'Name', 'Mobile', 'Address', 'Pincode', 'Items', 'Total', 'Paid', 'Balance', 'Refund due', 'Refunded', 'Notes'],
      ...D.bookings.map((b) => [b.ref, STATUS[b.status], W['o_' + b.occasion], b.start, b.end, b.days, b.guests, b.name, b.mobile, b.address, b.pincode, b.lines.filter((l) => l.state !== 'declined').map((l) => `${l.name} x ${l.qty}`).join('; '), b.total, b.paid, b.status === 'cancelled' ? 0 : b.balance, b.refund_due, b.refunded ? 'Yes' : '', b.notes])];
    const url = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }));
    Object.assign(document.createElement('a'), { href: url, download: `bookings-${today()}.csv` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  },
};

document.addEventListener('click', (e) => { const el = e.target.closest('[data-do]'); if (el) actions[el.dataset.do]?.(el.dataset); });
document.addEventListener('toggle', (e) => { if (e.target.matches?.('.bk')) open[e.target.open ? 'add' : 'delete'](Number(e.target.dataset.id)); }, true);
document.addEventListener('input', (e) => {
  const d = e.target.dataset;
  if (d.find === 'find') { find = e.target.value; draw(); }
  if (d.find === 'stock') { stockFind = e.target.value; draw(); }
  if (d.edit) {
    const i = edit(d.id, d.edit, d.edit === 'per' ? e.target.value : e.target.value === '' ? null : Number(e.target.value));
    $(`[data-row="${i.id}"]`).classList.toggle('dirty', edits.has(i.id)); saveBar();
  }
  if ('stockcat' in d) { stockCat = e.target.value; stockFind = ''; draw(); }
});
document.addEventListener('submit', async (e) => {
  const kind = e.target.dataset.form;
  if (!kind) return;
  e.preventDefault();
  const f = new FormData(e.target), data = Object.fromEntries(f);
  if (kind === 'setup' || kind === 'login') {
    try { await api(kind, data); await start(); } catch (x) { $('.err', e.target).textContent = errorText(x); }
  } else if (kind === 'settings') {
    for (const k in data) if (!['phone', 'upiId'].includes(k)) data[k] = Number(data[k]);
    try { await api('settings', data); toast('Settings saved.'); await refresh(); } catch (x) { toast(errorText(x)); }
  } else if (kind === 'notice') control('notice', data, data.en || data.te ? 'Top message changed' : 'Top message removed');
  else if (kind === 'business') control('business', data, 'Business details changed');
  else if (kind === 'closed') {
    const days = [], last = data.to || data.from;
    for (let d = new Date(data.from + 'T00:00:00Z'); d.toISOString().slice(0, 10) <= last && days.length < 366; d.setUTCDate(d.getUTCDate() + 1)) days.push(d.toISOString().slice(0, 10));
    if (!days.length) return toast('The last day is before the first day.');
    const busy = D.bookings.filter((b) => ['confirmed', 'running'].includes(b.status) && b.start <= last && b.end >= data.from).length;
    control('closedDates', [...D.settings.closedDates, ...days], `Closed: ${day(data.from)}${last === data.from ? '' : ` to ${day(last)}`}${busy ? `. You already have ${busy} confirmed booking${busy > 1 ? 's' : ''} then` : ''}`);
  } else if (kind === 'password') {
    try { await api('password', data); e.target.reset(); toast('Password changed.'); } catch (x) { toast(errorText(x)); }
  } else run(async () => api('gallery?caption=' + encodeURIComponent(data.caption), await shrink(data.photo), true), 'Photo added.');
});
addEventListener('hashchange', () => { tab = location.hash.slice(1); if (D) { draw(); scrollTo(0, 0); } });
addEventListener('beforeunload', (e) => { if (edits.size) e.preventDefault(); });

// New requests show up without reloading, but never while the owner is typing.
setInterval(() => {
  if (D && !document.hidden && ['bookings', 'calendar'].includes(tab) && !$('#dialog').open && !['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) refresh().catch(() => {});
}, 30000);

async function start() {
  D = null;
  $('#nav').innerHTML = '';
  $('#actions').innerHTML = '<a class="btn small" href="/" target="_blank">Customer app</a>';
  let s;
  try { s = await (await fetch('/api/owner/state')).json(); } catch { $('#main').textContent = ERR.offline; return; }
  if (s.signedIn) return refresh();
  $('#main').innerHTML = s.needsSetup
    ? `<form class="door" data-form="setup"><h1>Set up your dashboard</h1><p>Enter the setup code from the server window or hosting log, then choose a password only you know.</p><label>Setup code<input name="code" autocomplete="off" required></label><label>New password (10 or more characters)<input type="password" name="password" autocomplete="new-password" minlength="10" required></label><p class="err" role="alert"></p><button class="btn big">Create password</button></form>`
    : `<form class="door" data-form="login"><h1>Owner sign in</h1><label>Password<input type="password" name="password" autocomplete="current-password" required></label><p class="err" role="alert"></p><button class="btn big">Sign in</button></form>`;
}
start();
