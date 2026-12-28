import { icon, catIcon, scene } from './art.js';
import { WORDS } from './words.js';

const $ = (s, el = document) => el.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const rupees = (n) => '₹' + n.toLocaleString('en-IN');
const load = (k, d) => { try { return { ...d, ...JSON.parse(localStorage.getItem(k)) }; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

let lang = load('lang', { v: 'en' }).v;
const t = (key, vars = {}) => (WORDS[lang][key] ?? WORDS.en[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
const te = () => lang === 'te';
const nameOf = (i) => esc((te() && i.name_te) || i.name);
const dayWord = (n) => (n === 1 ? t('day1') : t('dayN', { n }));
const date = (ymd) => new Date(ymd + 'T00:00:00').toLocaleDateString(te() ? 'te-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const dates = (b) => (b.start === b.end ? date(b.start) : t('eventOn', { a: date(b.start), b: date(b.end) }));

let C; // catalogue from the server
let free = null; // free counts for the chosen dates
let freeFor = '';
let cat = 'tent';
let query = '';
let draft = { name: '', mobile: '', address: '', pincode: '', notes: '' };
let mine = load('mine', { list: [] }).list;
const plan = load('plan', { occasion: 'wedding', start: '', days: 1, guests: 200, qty: {} });
const keep = () => save('plan', plan);

async function api(path, data) {
  let res;
  try {
    res = await fetch('/api/' + path, data && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  } catch { throw { error: 'offline' }; }
  const out = await res.json().catch(() => ({ error: 'default' }));
  if (!res.ok) throw out;
  return out;
}
const errorText = (e) => (WORDS.en['e_' + e?.error] ? t('e_' + e.error) : t('e_default'));

function toast(msg, undo) {
  const el = $('#toast');
  el.innerHTML = `<span>${esc(msg)}</span>${undo ? `<button data-do="undo">${t('undo')}</button>` : ''}`;
  el.classList.add('show');
  toast.undo = undo;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), undo ? 7000 : 4000);
}

// ---- Plan maths -------------------------------------------------------------
const item = (id) => C.items.find((i) => i.id === Number(id));
const chosen = () => Object.entries(plan.qty).map(([id, qty]) => ({ ...item(id), qty })).filter((l) => l.id);
const priced = (l) => l.mode === 'stock';
const amount = (l) => l.rate * l.qty * (l.per === 'day' ? plan.days : 1);
const isOver = (l) => priced(l) && free && l.qty > (free[l.id] ?? 0);
function totals(lines) {
  return { sum: lines.filter(priced).reduce((s, l) => s + amount(l), 0), ask: lines.filter((l) => !priced(l)).length };
}
function recipe(p) {
  return p.lines.filter((l) => !l.only || l.only.includes(plan.occasion))
    .map((l) => ({ ...item(l.item), qty: l.per ? Math.ceil(plan.guests / l.per) : l.qty })).filter((l) => l.id);
}
function setQty(id, n) {
  n = Math.max(0, Math.min(100000, Math.floor(n) || 0));
  if (n) plan.qty[id] = n; else delete plan.qty[id];
  keep();
}
async function refreshFree() {
  const key = plan.start && plan.start >= today() ? `${plan.start}|${plan.days}` : '';
  if (!key) { free = null; freeFor = ''; return; }
  try {
    const got = await api(`availability?start=${plan.start}&days=${plan.days}`);
    if (key === `${plan.start}|${plan.days}`) { free = got; freeFor = key; }
  } catch (e) { free = null; toast(errorText(e)); }
}

// ---- Screens ----------------------------------------------------------------
const steps = (id, n) => `<div class="stepper"><button data-do="step" data-id="${id}" data-n="-1" data-k="l${id}" aria-label="${t('less', { i: nameOf(item(id)) })}">−</button>
  <input type="number" inputmode="numeric" min="0" value="${n}" data-qty="${id}" data-k="q${id}" aria-label="${t('count', { i: nameOf(item(id)) })}">
  <button data-do="step" data-id="${id}" data-n="1" data-k="m${id}" aria-label="${t('more', { i: nameOf(item(id)) })}">+</button></div>`;

const eventFields = () => `
  <label>${t('start')}<input type="date" data-plan="start" data-k="start" min="${today()}" value="${esc(plan.start)}"></label>
  <label>${t('days')}<input type="number" inputmode="numeric" data-plan="days" data-k="days" min="1" max="30" value="${plan.days}"></label>
  <label>${t('guests')}<input type="number" inputmode="numeric" data-plan="guests" data-k="guests" min="1" max="5000" value="${plan.guests}"></label>`;

const occasionPicker = () => `<div class="occasions" role="group" aria-label="${t('occasion')}">${C.occasions.map((o) =>
  `<button data-do="occasion" data-o="${o}" data-k="o${o}" aria-pressed="${o === plan.occasion}">${t('o_' + o)}</button>`).join('')}</div>`;

const label = (o) => esc((te() && o.name_te) || o.name);
const packageCards = () => `<div class="packages">${C.packages.map((p, n) => {
  const lines = recipe(p), { sum, ask } = totals(lines);
  return `<article class="pack cloth-${n % 3}"><h3>${label(p)}</h3><p>${esc((te() && p.desc_te) || p.desc)}</p>
    <p class="price">${rupees(sum)} <small>${t('perDays', { d: dayWord(plan.days) })}</small></p>
    <p class="muted">${t('packItems', { n: lines.length - ask })}${ask ? ` ${t('packQuote', { n: ask })}` : ''}</p>
    <button class="btn" data-do="package" data-p="${p.id}">${t('use')}</button></article>`;
}).join('')}</div>`;

const waLink = (msg) => `https://wa.me/91${C.settings.phone}?text=${encodeURIComponent(msg)}`;

function termsList() {
  const s = C.settings;
  const rows = [t('t1', { a: s.reservePercent }), s.secondPercent && t('t2', { b: s.secondPercent, d: s.secondDays }),
    s.reservePercent + s.secondPercent < 100 && t('t3', { c: 100 - s.reservePercent - s.secondPercent }),
    t('t4', { f: s.fullRefundDays }), s.halfRefundDays < s.fullRefundDays && t('t5', { h: s.halfRefundDays, g: s.fullRefundDays - 1 }), t('t6'), t('t7')];
  return `<ul class="terms">${rows.filter(Boolean).map((r) => `<li>${r}</li>`).join('')}</ul>`;
}

// The welcome line names only groups that are switched on.
function heroText() {
  const list = ['stage', 'decor', 'catering', 'photo', 'tent', 'music', 'lighting'].filter((c) => C.categories.includes(c)).slice(0, 4)
    .map((c, i) => (i ? t('c_' + c).toLowerCase() : t('c_' + c))).join(', ');
  return t('heroText', { list: list || t('c_' + C.categories[0]) });
}
const closedDay = () => {
  if (!plan.start || C.isOwner) return '';
  const last = new Date(plan.start + 'T00:00:00Z');
  last.setUTCDate(last.getUTCDate() + plan.days - 1);
  return C.settings.closedDates.find((d) => d >= plan.start && d <= last.toISOString().slice(0, 10)) || '';
};
const dateAlert = () => (closedDay() ? `<p class="err" role="alert">${t('closed', { d: date(closedDay()) })}</p>` : '');
const pausedText = () => t('paused', { p: `<a href="tel:+91${C.settings.phone}">${C.settings.phone}</a>` });
const isPaused = () => !C.settings.accepting && !C.isOwner;

const screens = {
  home: () => `
    <section class="hero"><div class="wrap hero-in">
      <div class="hero-text"><h1>${t(C.occasions.includes('wedding') ? 'hero' : 'heroEvent')}</h1><p>${heroText()}</p></div>
      <div class="scene" id="scene">${scene(plan.occasion, plan.guests)}</div>
      <form class="planner" data-form="start"><h2>${t('occasion')}</h2>${occasionPicker()}
        <div class="fields">${eventFields()}</div>${dateAlert()}<button class="btn big">${t('build')}</button></form>
    </div></section>
    <section class="wrap band"><h2>${t('services')}</h2><p class="lead">${t('servicesText', { n: C.items.length, c: C.categories.length })}</p>
      <div class="cats-grid">${C.categories.map((c) => `<button data-do="cat" data-c="${c}">${catIcon(c)}<span>${t('c_' + c)}</span></button>`).join('')}</div></section>
    ${C.packages.length ? `<section class="tint"><div class="wrap band"><h2>${t('packages')}</h2><p class="lead">${t('packagesText', { g: plan.guests })}</p>${packageCards()}</div></section>` : ''}
    ${C.gallery.length ? `<section class="wrap band"><h2>${t('gallery')}</h2><div class="gallery">${C.gallery.map((g) =>
      `<figure><img src="/photos/${esc(g.file)}" alt="${esc(g.caption)}" loading="lazy">${g.caption ? `<figcaption>${esc(g.caption)}</figcaption>` : ''}</figure>`).join('')}</div></section>` : ''}
    <section class="wrap band"><h2>${t('how')}</h2><ol class="how">${[1, 2, 3, 4].map((n) =>
      `<li><h3>${t('how' + n)}</h3><p>${t(`how${n}d`, { p: C.settings.reservePercent })}</p></li>`).join('')}</ol></section>
    <section class="contact"><div class="wrap band"><div><h2>${t('contact')}</h2>
      <dl><dt>${t('owner')}</dt><dd>${esc(C.settings.business.owner)}</dd><dt>${t('phone')}</dt><dd><a href="tel:+91${C.settings.phone}">${C.settings.phone}</a></dd>
      <dt>${t('address')}</dt><dd>${esc(C.settings.business.parent)}, ${esc(C.settings.business.address)}</dd></dl></div>
      <div><h3>${t('terms')}</h3>${termsList()}</div></div></section>`,

  plan: () => {
    const q = query.trim().toLowerCase();
    const list = C.items.filter((i) => (q ? (i.name + ' ' + i.name_te).toLowerCase().includes(q) : i.cat === cat))
      .sort((a, b) => priced(b) - priced(a));
    const has = chosen().length;
    return `<div class="wrap plan-page">
      <div class="event-bar">${occasionPicker()}<div class="fields">${eventFields()}</div></div>${dateAlert()}
      ${C.packages.length ? `<details class="pack-box" ${has ? '' : 'open'}><summary>${t('packages')}</summary><p class="muted">${t('packagesText', { g: plan.guests })}</p>${packageCards()}</details>` : ''}
      <div class="cols">
        <nav class="cats" data-scroll aria-label="${t('services')}">${C.categories.map((c) => {
          const n = chosen().filter((l) => l.cat === c).length;
          return `<button data-do="cat" data-c="${c}" data-k="c${c}" ${!q && c === cat ? 'aria-current="true"' : ''}>${catIcon(c)}<span>${t('c_' + c)}</span>${n ? `<b>${n}</b>` : ''}</button>`;
        }).join('')}</nav>
        <section class="list"><input type="search" id="search" data-k="search" placeholder="${t('search')}" aria-label="${t('search')}" value="${esc(query)}">
          <h2>${q ? esc(query) : t('c_' + cat)}</h2>
          ${free ? '' : `<p class="muted">${t('pickDate')}</p>`}
          <div class="items">${list.map(itemCard).join('') || `<p>${t('noResults', { q: esc(query) })}</p>`}</div></section>
        <aside class="summary">${summary()}</aside>
      </div></div>${has ? `<div class="plan-bar"><div>${sumText()}</div><a class="btn" href="#/review">${t('review')}</a></div>` : ''}`;
  },

  review: () => {
    const lines = chosen();
    if (!lines.length) return `<div class="wrap narrow band"><h1>${t('detailsTitle')}</h1><p>${t('emptyPlan')}</p><a class="btn" href="#/plan">${t('build')}</a></div>`;
    const field = (k, extra) => `<label>${t(k === 'address' ? 'venue' : k)}${k === 'address' || k === 'notes'
      ? `<textarea name="${k}" data-k="f${k}" rows="3" ${extra}>${esc(draft[k])}</textarea>`
      : `<input name="${k}" data-k="f${k}" value="${esc(draft[k])}" ${extra}>`}<span class="err" id="err-${k}"></span></label>`;
    return `<div class="wrap band review"><h1>${t('detailsTitle')}</h1><div class="two">
      <form data-form="book" novalidate>
        <h2>${t('o_' + plan.occasion)}</h2><div class="fields">${eventFields()}</div>${dateAlert()}<span class="err" id="err-start"></span>
        <h2>${t('yourDetails')}</h2>
        ${field('name', 'autocomplete="name" maxlength="80"')}${field('mobile', 'type="tel" inputmode="numeric" autocomplete="tel" maxlength="16"')}
        ${field('address', 'autocomplete="street-address" maxlength="400"')}${field('pincode', 'inputmode="numeric" autocomplete="postal-code" maxlength="7"')}
        ${field('notes', 'maxlength="600"')}
        <h2>${t('terms')}</h2>${termsList()}
        <p class="err" id="err-form" role="alert"></p>
        ${isPaused() ? `<p class="state bad">${pausedText()}</p>` : `<button class="btn big" ${closedDay() ? 'disabled' : ''}>${t('send')}</button><p class="muted">${t('sendNote')}</p>`}
      </form>
      <aside class="summary">${summary(true)}</aside></div></div>`;
  },

  track: () => `<div class="wrap narrow band"><h1>${t('trackTitle')}</h1><p>${t('trackText')}</p>
    <form data-form="track"><label>${t('ref')}<input name="ref" autocapitalize="characters" placeholder="LTH-XXXXXX" required></label>
      <label>${t('mobile')}<input name="mobile" type="tel" inputmode="numeric" required></label>
      <p class="err" id="err-form" role="alert"></p><button class="btn big">${t('find')}</button></form>
    ${mine.length ? `<h2>${t('recent')}</h2><div class="recent">${mine.map((m) => `<a href="#/booking/${esc(m.ref)}">${esc(m.ref)}</a>`).join('')}</div>` : ''}</div>`,

  booking: () => {
    if (!booking) return `<div class="wrap narrow band"><p>…</p></div>`;
    const b = booking, order = ['requested', 'quoted', 'confirmed', 'running', 'completed'], at = order.indexOf(b.status);
    const next = b.stages.find((s) => s.left > 0);
    const canPay = next && ['quoted', 'confirmed', 'running', 'completed'].includes(b.status) && !b.holdEnded;
    const upi = C.settings.upiId && canPay ? `upi://pay?pa=${encodeURIComponent(C.settings.upiId)}&pn=${encodeURIComponent(C.settings.business.parent)}&am=${next.left}&cu=INR&tn=${b.ref}` : '';
    const wa = t('waBooking', { r: b.ref, o: t('o_' + b.occasion), d: date(b.start), g: b.guests });
    return `<div class="wrap narrow band ticket">
      ${justSent ? `<div class="sent"><h1>${t('sent')}</h1><p>${t('sentText', { m: esc(b.mobile) })}</p></div>` : ''}
      <header><p class="ref">${esc(b.ref)}</p><h2>${t('o_' + b.occasion)}</h2><p>${dates(b)}, ${t('guests').toLowerCase()}: ${b.guests}</p></header>
      ${b.status === 'cancelled' ? `<p class="state bad">${t('s_cancelled')}${b.refund_due ? `. ${t(b.refunded ? 'refundDone' : 'refundDue', { r: rupees(b.refund_due) })}` : ''}</p>`
        : `<ol class="track">${order.map((s, i) => `<li class="${i < at ? 'done' : i === at ? 'now' : ''}" ${i === at ? 'aria-current="step"' : ''}>${t('s_' + s)}</li>`).join('')}</ol>`}
      ${['requested', 'quoted'].includes(b.status) ? `<p class="${b.holdEnded ? 'state bad' : 'muted'}">${b.holdEnded ? t('holdEnded') : t('hold', { t: new Date(b.held_until).toLocaleString(te() ? 'te-IN' : 'en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) })}</p>` : ''}
      <table class="bill"><tbody>${b.lines.map((l) => `<tr class="${l.state}"><td>${nameOf(l)} × ${l.qty}</td><td>${l.state === 'priced' ? rupees(l.total) : t(l.state === 'pending' ? 'waiting' : 'declined')}</td></tr>`).join('')}
        ${b.transport ? `<tr><td>${t('transport')}</td><td>${rupees(b.transport)}</td></tr>` : ''}${b.discount ? `<tr><td>${t('discount')}</td><td>−${rupees(b.discount)}</td></tr>` : ''}</tbody>
        <tfoot><tr><th>${t(b.quoted_at ? 'total' : 'estimate')}</th><th>${rupees(b.total)}</th></tr></tfoot></table>
      ${b.stages.length && b.status !== 'cancelled' ? `<h3>${t('payments')}</h3><ul class="stages">${b.stages.map((s) =>
        `<li class="${s.left ? '' : 'paid'}"><span>${t('st_' + s.key)}${s.due ? `, ${t('due', { d: date(s.due) })}` : ''}</span><b>${rupees(s.amount)}</b><small>${s.left ? (s.left < s.amount ? t('left', { a: rupees(s.left) }) : '') : t('paid')}</small></li>`).join('')}</ul>` : ''}
      ${canPay ? `${upi ? `<a class="btn big" href="${esc(upi)}">${t('payUpi', { a: rupees(next.left) })}</a>` : `<p>${t('payCall', { p: `<a href="tel:+91${C.settings.phone}">${C.settings.phone}</a>` })}</p>`}<p class="muted">${t('payNote')}</p>` : ''}
      <div class="row"><a class="btn wa" target="_blank" rel="noopener" href="${esc(waLink(wa))}">${t('sendWa')}</a><a class="btn ghost" href="tel:+91${C.settings.phone}">${t('call')}</a>
      ${b.canCancel ? `<button class="btn ghost danger" data-do="cancel">${t('cancel')}</button>` : ''}</div></div>`;
  },
};

function itemCard(i) {
  const n = plan.qty[i.id] || 0, left = free?.[i.id];
  const over = isOver({ ...i, qty: n });
  const none = priced(i) && free && !left && !n;
  return `<article class="item ${n ? 'on' : ''} ${over ? 'over' : ''}">
    ${i.photo || i.sample ? `<button class="pic" data-do="view" data-id="${i.id}" data-k="v${i.id}" aria-label="${t('viewPhoto', { i: nameOf(i) })}"><img src="${i.photo ? `/photos/${esc(i.photo)}` : `/samples/${i.id}s.jpg`}" alt="" loading="lazy">${i.sample ? `<small>${t('sample')}</small>` : ''}</button>` : `<div class="pic">${icon(i.icon)}</div>`}
    <div class="what"><h3>${nameOf(i)}</h3><p>${priced(i) ? `<b>${rupees(i.rate)}</b> ${t(i.per === 'day' ? 'perDay' : 'perEvent')}` : `<span class="ask">${t('onRequest')}</span>`}</p>
    ${priced(i) && free ? `<p class="left">${left ? t('free', { n: left }) : t('none')}</p>` : ''}</div>
    ${n ? steps(i.id, n) : `<button class="btn small" data-do="step" data-id="${i.id}" data-n="1" data-k="m${i.id}" aria-label="${t('add')}: ${nameOf(i)}" ${none ? 'disabled' : ''}>${t('add')}</button>`}</article>`;
}
function sumText() {
  const { sum, ask } = totals(chosen());
  return `<span class="muted">${t('estimate')}, ${dayWord(plan.days)}</span><strong>${rupees(sum)}</strong>${ask ? `<span class="muted">${t('plusQuote', { n: ask })}</span>` : ''}`;
}
function summary(full) {
  const lines = chosen();
  if (!lines.length) return `<h2>${t('yourPlan')}</h2><p class="muted">${t('emptyPlan')}</p>`;
  return `<h2>${t('yourPlan')}</h2><ul class="lines" data-scroll>${lines.map((l) => `<li class="${isOver(l) ? 'over' : ''}"><span>${nameOf(l)} × ${l.qty}${isOver(l) ? `<small>${free[l.id] ? t('free', { n: free[l.id] }) : t('none')}</small>` : ''}</span>
    <span>${priced(l) ? rupees(amount(l)) : t('onRequest')}</span>${full ? `<button data-do="remove" data-id="${l.id}" aria-label="${t('remove')}: ${nameOf(l)}">×</button>` : ''}</li>`).join('')}</ul>
    ${lines.some(isOver) ? `<p class="err">${t('overBooked')}</p>` : ''}<div class="sum">${sumText()}</div>
    ${full ? `<a class="btn ghost" href="#/plan">${t('change')}</a>` : `<a class="btn" href="#/review">${t('review')}</a><button class="link" data-do="clear">${t('clear')}</button>`}`;
}

// ---- Drawing and moving between screens -------------------------------------
let booking = null, justSent = false, route = 'home';

function draw() {
  const active = document.activeElement?.dataset?.k;
  const caret = active === 'search' ? document.activeElement.selectionStart : null;
  const scrolls = [...document.querySelectorAll('[data-scroll]')].map((e) => [e.scrollLeft, e.scrollTop]);
  const packOpen = $('.pack-box')?.open;
  document.documentElement.lang = lang;
  document.title = C.settings.business.name;
  $('#brand').innerHTML = `<b>${esc(C.settings.business.name)}</b><small>${t('tagline', { p: esc(C.settings.business.parent) })}</small>`;
  const own = (te() && C.settings.notice.te) || C.settings.notice.en;
  const notes = [C.isOwner && t('ownerMode'), !C.settings.published && t('preview'), isPaused() && pausedText(), own && esc(own)].filter(Boolean);
  $('#notice').hidden = !notes.length;
  $('#notice').innerHTML = notes.map((n) => `<span>${n}</span>`).join('');
  const count = chosen().length;
  $('#nav').innerHTML = [['home', 'home'], ['plan', 'plan'], ['track', 'mine']].map(([r, k]) =>
    `<a href="#/${r}" ${r === route || (r === 'plan' && route === 'review') || (r === 'track' && route === 'booking') ? 'aria-current="page"' : ''}>${t(k)}${r === 'plan' && count ? ` <b>${count}</b>` : ''}</a>`).join('');
  $('#actions').innerHTML = `<button data-do="lang" data-k="lang" lang="${te() ? 'en' : 'te'}">${t('other')}</button><a class="btn small" href="tel:+91${C.settings.phone}">${t('call')}</a>`;
  $('#main').innerHTML = screens[route]();
  document.querySelectorAll('[data-scroll]').forEach((e, i) => { if (scrolls[i]) [e.scrollLeft, e.scrollTop] = scrolls[i]; });
  if (packOpen !== undefined && $('.pack-box')) $('.pack-box').open = packOpen;
  if (active) {
    const el = $(`[data-k="${active}"]`);
    el?.focus({ preventScroll: true });
    if (caret !== null && el) el.setSelectionRange(caret, caret);
  }
}

// On phones the groups scroll sideways: bring the chosen one into view.
function showCat() {
  const box = $('.cats'), now = $('.cats [aria-current]');
  if (now) box.scrollLeft = now.offsetLeft - box.offsetLeft - 16;
}

async function go() {
  const [name, ref] = location.hash.replace(/^#\/?/, '').split('/');
  const before = route;
  route = screens[name] ? name : 'home';
  if (route === 'booking') {
    const known = mine.find((m) => m.ref === ref);
    if (!known) { location.hash = '#/track'; return; }
    if (booking?.ref !== ref) { booking = null; justSent = false; }
    draw();
    try { booking = await api('track', known); } catch (e) { toast(errorText(e)); if (e.error === 'not_found') { mine = mine.filter((m) => m !== known); save('mine', { list: mine }); location.hash = '#/track'; return; } }
    if (route !== 'booking') return;
  } else justSent = false;
  draw();
  if (route === 'plan') showCat();
  if (before !== route) { scrollTo(0, 0); $('#main').focus({ preventScroll: true }); }
  if (['plan', 'review'].includes(route) && `${plan.start}|${plan.days}` !== freeFor) { await refreshFree(); draw(); }
}
const remember = (b) => { mine = [{ ref: b.ref, mobile: b.mobile }, ...mine.filter((m) => m.ref !== b.ref)].slice(0, 10); save('mine', { list: mine }); };

const actions = {
  lang() { lang = te() ? 'en' : 'te'; save('lang', { v: lang }); draw(); },
  occasion(d) { plan.occasion = d.o; keep(); draw(); },
  cat(d) { cat = d.c; query = ''; if (route === 'plan') { draw(); showCat(); } else location.hash = '#/plan'; },
  step(d) { setQty(d.id, (plan.qty[d.id] || 0) + Number(d.n)); draw(); },
  remove(d) { setQty(d.id, 0); draw(); },
  undo() { toast.undo?.(); $('#toast').classList.remove('show'); draw(); },
  clear() { swapPlan({}, t('cleared')); },
  async package(d) {
    if (plan.start && !free) await refreshFree();
    let cut = false;
    const qty = {};
    const pack = C.packages.find((p) => p.id === d.p);
    if (!pack) return;
    for (const l of recipe(pack)) {
      const n = priced(l) && free ? Math.min(l.qty, free[l.id] ?? 0) : l.qty;
      if (n < l.qty) cut = true;
      if (n) qty[l.id] = n;
    }
    swapPlan(qty, t(cut ? 'clipped' : 'applied', { p: (te() && pack.name_te) || pack.name }));
    if (route === 'plan') { $('.pack-box').open = false; } else location.hash = '#/plan';
  },
  async view(d) {
    const i = C.items.find((x) => x.id === Number(d.id)), dlg = $('#dialog');
    if (!i) return;
    dlg.innerHTML = `<img class="full" src="${i.photo ? `/photos/${esc(i.photo)}` : `/samples/${i.id}.jpg`}" alt="${nameOf(i)}"><h2>${nameOf(i)}</h2>${i.sample ? `<p>${t('sampleNote')}<br><small class="muted" id="credit"></small></p>` : ''}
      <form method="dialog"><button class="btn">${t('close')}</button></form>`;
    dlg.onclose = null;
    dlg.showModal();
    if (!i.sample) return;
    try {
      const c = (await (await fetch('/samples/credits.json')).json())[i.id], el = $('#credit');
      const link = (url, words) => (/^https:\/\//.test(url) ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(words)}</a>` : esc(words));
      if (el) el.innerHTML = `${link(c.page, t('photoBy', { b: c.by }))}, ${link(c.licenseUrl, c.license)}`;
    } catch { /* the photo still shows without its credit line */ }
  },
  async cancel() {
    const b = booking, dlg = $('#dialog');
    const refund = Math.floor((b.paid * b.refundPercent) / 100);
    dlg.innerHTML = `<h2>${t('cancelAsk')}</h2><p>${b.paid ? t('cancelRefund', { p: rupees(b.paid), r: rupees(refund) }) + ' ' : ''}${t('cancelText')}</p>
      <form method="dialog" class="row"><button class="btn" value="no">${t('keep')}</button><button class="btn ghost danger" value="yes">${t('cancel')}</button></form>`;
    dlg.returnValue = '';
    dlg.showModal();
    dlg.onclose = async () => {
      if (dlg.returnValue !== 'yes') return;
      try { booking = await api('cancel', { ref: b.ref, mobile: b.mobile }); draw(); } catch (e) { toast(errorText(e)); }
    };
  },
};
function swapPlan(qty, msg) {
  const old = plan.qty;
  plan.qty = qty;
  keep(); draw();
  toast(msg, Object.keys(old).length ? () => { plan.qty = old; keep(); } : null);
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-do]');
  if (el && actions[el.dataset.do]) actions[el.dataset.do](el.dataset);
});
// Leaving a box by pressing a button must not redraw that button before its click lands.
let pressed = false;
addEventListener('pointerdown', () => { pressed = true; }, true);
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => setTimeout(() => { pressed = false; }, 30), true);
const settled = async () => { while (pressed) await new Promise((r) => setTimeout(r, 40)); };

document.addEventListener('change', async (e) => {
  const d = e.target.dataset;
  if (d.qty) { setQty(d.qty, Number(e.target.value)); await settled(); draw(); }
  if (d.plan) {
    const v = e.target.value;
    if (d.plan === 'start') plan.start = v;
    else plan[d.plan] = Math.max(1, Math.min(d.plan === 'days' ? 30 : 5000, Math.floor(Number(v)) || 1));
    keep(); await settled(); draw();
    if (d.plan !== 'guests') { await refreshFree(); draw(); }
  }
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'search') { query = e.target.value; draw(); }
  if (e.target.name in draft && e.target.closest('[data-form=book]')) draft[e.target.name] = e.target.value;
  if (e.target.dataset.plan === 'guests' && $('#scene')) $('#scene').innerHTML = scene(plan.occasion, Number(e.target.value) || 1);
});

document.addEventListener('submit', async (e) => {
  const form = e.target, kind = form.dataset.form;
  if (!kind) return;
  e.preventDefault();
  if (kind === 'start') { location.hash = '#/plan'; return; }
  const btn = $('button.btn', form);
  if (btn.disabled) return;
  const showErr = (id, msg) => { const el = $('#err-' + id); if (el) el.textContent = msg; };
  form.querySelectorAll('.err').forEach((el) => { el.textContent = ''; });
  btn.disabled = true;
  try {
    if (kind === 'track') {
      booking = await api('track', Object.fromEntries(new FormData(form)));
      remember(booking);
      location.hash = '#/booking/' + booking.ref;
    } else {
      btn.textContent = t('sending');
      const { occasion, start, days, guests } = plan;
      const qty = Object.fromEntries(chosen().map((l) => [l.id, l.qty]));
      booking = await api('bookings', { ...draft, occasion, start, days, guests, qty });
      remember(booking);
      justSent = true;
      plan.qty = {}; keep(); draft.notes = ''; freeFor = '';
      location.hash = '#/booking/' + booking.ref;
    }
  } catch (err) {
    if (err.error === 'not_available') { await refreshFree(); draw(); }
    if (['bad_items', 'bad_occasion', 'paused', 'closed_date'].includes(err.error)) { await loadCatalog().catch(() => {}); draw(); }
    const where = { bad_date: 'start', bad_name: 'name', bad_mobile: 'mobile', bad_address: 'address', bad_pincode: 'pincode' }[err.error];
    showErr(kind === 'book' && where ? where : 'form', errorText(err));
    if (kind === 'book' && where) $(where === 'start' ? '[data-form=book] [data-plan=start]' : `[name=${where}]`)?.focus();
    const again = $(`[data-form=${kind}] button.btn`);
    if (again) { again.disabled = false; again.textContent = t(kind === 'book' ? 'send' : 'find'); }
  }
});

// Fetches what the owner currently offers and drops anything he has switched off.
async function loadCatalog() {
  C = await api('catalog');
  loadCatalog.at = Date.now();
  for (const id in plan.qty) if (!item(id)) delete plan.qty[id];
  if (!C.occasions.includes(plan.occasion)) plan.occasion = C.occasions[0];
  if (!C.categories.includes(cat)) cat = C.categories[0];
  keep();
}
// Someone returning to an open page sees the owner's latest changes.
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || !C || Date.now() - loadCatalog.at < 60000) return;
  try { await loadCatalog(); freeFor = ''; draw(); if (route !== 'booking') { await refreshFree(); draw(); } } catch { /* keep the page as it is */ }
});

addEventListener('hashchange', go);
(async () => {
  try { await loadCatalog(); } catch (e) { $('#main').innerHTML = `<div class="wrap band"><p>${errorText(e)}</p></div>`; return; }
  if (plan.start < today()) plan.start = '';
  go();
})();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
