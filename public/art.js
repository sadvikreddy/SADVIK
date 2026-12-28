// Line icons (48 × 48) and the illustrated venue on the home page.
const P = {
  chair: '<path d="M15 6h18v18H15zM12 24h24v6H12zM14 30v12M34 30v12M20 6v18M28 6v18"/>',
  sofa: '<path d="M10 22v-8a4 4 0 0 1 4-4h20a4 4 0 0 1 4 4v8M6 22a4 4 0 0 1 8 0v6h20v-6a4 4 0 0 1 8 0v14H6zM11 36v4M37 36v4M24 10v18"/>',
  bench: '<path d="M4 20h40v6H4zM9 26v14M39 26v14M9 34h30"/>',
  throne: '<path d="M14 26V12l5 4 5-9 5 9 5-4v14M10 24h4v6h20v-6h4v12H10zM13 36v6M35 36v6"/>',
  tent: '<path d="M24 6 5 20h38zM5 20c0 5 6 5 6 0 0 5 7 5 7 0 0 5 12 5 12 0 0 5 7 5 7 0 0 5 6 5 6 0M8 24v18M40 24v18M24 6V2"/>',
  gate: '<path d="M8 42V18a16 13 0 0 1 32 0v24M14 42V20a10 8 0 0 1 20 0v22M4 42h14M30 42h14M24 5V2"/>',
  flower: '<circle cx="24" cy="24" r="5"/><circle cx="24" cy="12" r="6.5"/><circle cx="35.4" cy="20.3" r="6.5"/><circle cx="31" cy="33.7" r="6.5"/><circle cx="17" cy="33.7" r="6.5"/><circle cx="12.6" cy="20.3" r="6.5"/>',
  stage: '<path d="M6 32h36v8H6zM10 32V10h28v22M10 10c0 8 8 8 9 0 1 6 9 6 10 0 1 8 9 8 9 0M18 40v-8M30 40v-8"/>',
  mandap: '<path d="M6 16 24 5l18 11zM10 16v24M38 16v24M16 16v24M32 16v24M4 42h40M24 36c-4-3 0-6 0-9 3 3 4 7 0 9"/>',
  banner: '<path d="M8 10h32v20H8zM8 10V6M40 10V6M12 30v12M36 30v12M15 17h18M19 23h10"/>',
  carpet: '<path d="M8 40 18 14h20l4 26zM18 14a5 5 0 1 1 5-5v5M15 36h20M19 18h16"/>',
  round: '<ellipse cx="24" cy="16" rx="18" ry="6"/><path d="M6 16v5c0 8 36 8 36 0v-5M24 27v12M15 42l9-4 9 4"/>',
  table: '<path d="M4 16h40v5H4zM9 21v19M39 21v19M4 21l3 8M44 21l-3 8"/>',
  plate: '<circle cx="24" cy="24" r="13"/><circle cx="24" cy="24" r="7"/><path d="M5 10v10M5 20v18M43 10c-3 4-3 10 0 12v16"/>',
  pot: '<path d="M10 18h28c4 12-3 22-14 22S6 30 10 18zM8 18h32M16 18c0-6 16-6 16 0M24 13V9"/>',
  drum: '<path d="M12 8h24v32H12zM12 17h24M12 31h24M24 22c-3 4-3 6 0 6s3-2 0-6"/>',
  stove: '<path d="M6 26h36v12H6zM12 26v-4h24v4M16 22c-3-5 3-6 2-11 5 3 5 8 2 11M28 22c-3-5 3-6 2-11 5 3 5 8 2 11M15 32h.1M33 32h.1"/>',
  string: '<path d="M3 10c12 12 30 12 42 0M10 16v5M20 19v5M30 19v5M39 15v5"/><circle cx="10" cy="24" r="3"/><circle cx="20" cy="27" r="3"/><circle cx="30" cy="27" r="3"/><circle cx="39" cy="23" r="3"/>',
  flood: '<path d="M12 8h24v16H12zM18 24l6 6 6-6M24 30v12M16 42h16M18 13h12M18 18h12"/>',
  disco: '<circle cx="24" cy="27" r="14"/><path d="M24 13V4M10 27h28M13 19h22M13 35h22M24 13c-8 8-8 20 0 28M24 13c8 8 8 20 0 28"/>',
  lantern: '<path d="M16 14h16l3 22H13zM19 14c0-7 10-7 10 0M24 7V3M12 40h24M24 32c-4-4 0-7 0-11 3 4 4 8 0 11"/>',
  lamp: '<path d="M8 20c0 8 7 11 16 11s16-3 16-11zM24 31v7M14 42c0-5 20-5 20 0zM24 17c-4-4 0-7 0-11 3 4 4 8 0 11"/>',
  power: '<path d="M6 16h36v20H6zM12 36v5M36 36v5M12 16v-5h12v5M26 19l-6 8h7l-5 7M34 22v8"/>',
  plug: '<path d="M6 16h36v14H6zM14 20v5M18 20v5M30 20v5M34 20v5M24 30c0 8 10 4 10 12"/>',
  cool: '<circle cx="24" cy="18" r="13"/><path d="M24 18c-2-8 5-9 6-6s-3 5-6 6M24 18c8 2 7 8 4 8s-4-5-4-8M24 18c-6 5-11 1-9-2s6-1 9 2M24 31v11M15 42h18"/>',
  speaker: '<rect x="12" y="4" width="24" height="40" rx="2"/><circle cx="24" cy="14" r="4"/><circle cx="24" cy="30" r="8"/><circle cx="24" cy="30" r="2"/>',
  mic: '<rect x="18" y="5" width="12" height="22" rx="6"/><path d="M12 22c0 16 24 16 24 0M24 34v9M16 43h16"/>',
  music: '<path d="M8 14c0-6 32-6 32 0v20c0 6-32 6-32 0zM8 14c0 6 32 6 32 0M8 17l8 19M16 19l8 19M24 38l8-19M32 36l8-19M8 34l0 0"/>',
  screen: '<path d="M6 8h36v24H6zM24 32v6M14 42l10-5 10 5M20 15l9 5-9 5z"/>',
  camera: '<path d="M6 14h9l3-5h12l3 5h9v25H6z"/><circle cx="24" cy="26" r="8"/><circle cx="24" cy="26" r="3"/>',
  sparkle: '<path d="M24 5v12M24 27v16M5 22h12M31 22h12M11 9l8 8M37 9l-8 8M12 35l7-7M36 35l-7-7"/>',
  balloon: '<path d="M17 6c-13 2-9 22 0 22S30 8 17 6zM32 12c10 2 6 20-2 18M17 28v15M30 30c0 6-6 6-7 13"/>',
  car: '<path d="M5 34V24l6-3 5-9h17l6 9 4 3v10zM12 21h26M24 12v9"/><circle cx="14" cy="35" r="4"/><circle cx="34" cy="35" r="4"/>',
  truck: '<path d="M4 12h25v22H4zM29 20h9l6 7v7H29z"/><circle cx="13" cy="36" r="4"/><circle cx="36" cy="36" r="4"/>',
  horse: '<path d="M12 42c-2-14 2-24 14-29l1-7 5 6c6 2 8 8 11 14l-5 5-9-5c0 6 5 8 5 16M33 18h.1M22 16c-7 4-11 9-12 17"/>',
  people: '<circle cx="18" cy="14" r="7"/><path d="M5 41c0-20 26-20 26 0zM31 8c7 1 7 12 0 13M35 26c6 2 8 8 8 15"/>',
  cup: '<path d="M11 14h22v15c0 11-22 11-22 0zM33 18c9-2 9 11 0 9M8 42h28M18 9V4M26 9V4"/>',
  leaf: '<path d="M8 40C4 16 20 6 42 6c0 24-12 36-32 30M8 42 32 16"/>',
  gift: '<path d="M8 20h32v22H8zM5 13h38v7H5zM24 13v29M24 13c-14 0-10-13 0 0 10-13 14 0 0 0"/>',
  cake: '<path d="M8 28h32v14H8zM13 18h22v10H13zM24 18v-7M24 8V6M8 34c5 4 11 4 16 0 5 4 11 4 16 0"/>',
  card: '<path d="M6 11h36v27H6zM6 11l18 15 18-15M6 38l13-16M42 38 29 22"/>',
  fire: '<path d="M24 5c3 9 13 13 11 25-1 8-7 13-12 13S11 38 12 29c1-6 5-7 5-13 5 2 6 6 5 11 5-6 4-13 2-22zM8 44h32"/>',
  brush: '<path d="M30 5h8v18h-8zM29 23h10v20H29zM10 20h12v23H10zM12 20V10l8-5v15"/>',
  hand: '<path d="M14 44V30L8 22c1-4 5-3 6 0V9c0-4 5-4 5 0V5c0-3 5-3 5 0v4c0-4 5-4 5 0v5c0-4 5-4 5 0v18l-4 12z"/><circle cx="23" cy="28" r="4"/>',
  ring: '<circle cx="24" cy="29" r="13"/><circle cx="24" cy="29" r="9"/><path d="m18 5-3 5 9 8 9-8-3-5zM15 10h18"/>',
  cone: '<path d="m21 6-9 32h24L27 6zM6 38h36v4H6zM18 18h12M15 28h18"/>',
  bin: '<path d="m11 14 3 29h20l3-29zM8 14h32M18 14V8h12v6M20 21l1 15M28 21l-1 15"/>',
  barrier: '<path d="M4 14h40v12H4zM10 26v16M38 26v16M12 14l-6 12M24 14l-6 12M36 14l-6 12M44 18l-4 8"/>',
};
const CAT = { tent: 'tent', stage: 'mandap', decor: 'flower', seating: 'chair', dining: 'table', catering: 'plate', lighting: 'string',
  power: 'power', music: 'music', photo: 'camera', rituals: 'lamp', couple: 'ring', invites: 'card', transport: 'car', staff: 'people' };

export const icon = (name) => `<svg class="ico" viewBox="0 0 48 48" aria-hidden="true">${P[name] || P.gift}</svg>`;
export const catIcon = (cat) => icon(CAT[cat]);

// Cloth colours [main, second] follow the occasion.
const CLOTH = {
  wedding: ['#c01f4e', '#f6a81c'], reception: ['#5a3d8f', '#e9c46a'], engagement: ['#d1477a', '#ffe3ec'], haldi: ['#f6a81c', '#fff0c2'],
  sangeet: ['#2456a6', '#ff8a5c'], housewarming: ['#3d8a3f', '#f6a81c'], birthday: ['#e4572e', '#8fd3f4'], pooja: ['#e07b00', '#c01f4e'],
};

// The venue drawing. More guests, more chairs.
export function scene(occasion, guests) {
  const [a, b] = CLOTH[occasion] || CLOTH.wedding;
  let roof = '', valance = '';
  for (let i = 0; i < 12; i++) {
    const c = i % 2 ? b : a;
    const x = 60 + i * 50;
    roof += `<path fill="${c}" d="M360 26 ${x} 128h50z"/>`;
    valance += `<path fill="${c}" d="M${x} 127h50v15a25 22 0 0 1-50 0z"/>`;
  }
  let garland = '';
  for (let s = 0; s < 4; s++) for (let i = 0; i <= 14; i++) {
    const t = i / 14, x = 92 + s * 134 + t * 134, y = 172 + Math.sin(t * Math.PI) * 26;
    garland += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.6" fill="${i % 2 ? '#f6a81c' : '#ffcf5c'}"/>`;
  }
  let poles = '';
  for (const x of [92, 628]) {
    poles += `<rect x="${x - 5}" y="150" width="10" height="240" fill="#f7efe0"/>`;
    for (let y = 176; y < 380; y += 13) poles += `<circle cx="${x + ((y / 13) % 2 < 1 ? -4 : 4)}" cy="${y}" r="5" fill="${(y / 13) % 2 < 1 ? '#f6a81c' : a}"/>`;
  }
  const shown = Math.max(2, Math.min(40, Math.round(Math.sqrt(Math.max(1, guests)) * 1.25)));
  let chairs = '';
  const perSide = Math.ceil(shown / 2);
  for (let n = 0; n < perSide; n++) {
    const row = Math.floor(n / 5), col = n % 5, k = 0.72 + row * 0.16;
    for (const side of [-1, 1]) {
      const x = 360 + side * (62 + col * 46) * k, y = 352 + row * 34;
      chairs += `<g transform="translate(${x.toFixed(1)} ${y}) scale(${k.toFixed(2)})"><rect x="-13" y="-30" width="26" height="26" rx="4" fill="#fff"/><path d="M-13-20h26" stroke="${a}" stroke-width="6"/><path d="M-14-4h28v7h-28zM-12 3v14M12 3v14" fill="#fff" stroke="#fff" stroke-width="3"/></g>`;
    }
  }
  return `<svg viewBox="40 14 640 446" role="img" aria-hidden="true">
    <ellipse cx="360" cy="420" rx="310" ry="38" fill="#083f3a"/>
    <path d="M97 150h526v205H97z" fill="${b}" opacity=".2"/>
    <path d="M334 330h52l44 116H290z" fill="${a}"/>
    <path d="M220 300h280v32H220z" fill="#fff4dd"/><path d="M220 300h280v6H220z" fill="#f6a81c"/>
    <path d="M256 300v-88a104 62 0 0 1 208 0v88h-16v-84a88 48 0 0 0-176 0v84z" fill="${b}"/>
    <path d="M318 300v-40a10 10 0 0 1 10-10h64a10 10 0 0 1 10 10v40z" fill="${a}"/><path d="M308 274h12v14h80v-14h12v26H308z" fill="#fff4dd"/>
    ${chairs}${poles}${roof}${valance}${garland}<path d="M360 26V16" stroke="#ffcf5c" stroke-width="4"/>
  </svg>`;
}
