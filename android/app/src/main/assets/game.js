'use strict';
/* ================= Pixel Boxing — v0.1 =================
   All fighters are original. Techniques (Dempsey roll, peekaboo,
   flicker jab, cross counter, gazelle punch) are real boxing terms. */

const VERSION = '0.1.0';
const SAVE_KEY = 'pixelboxing_save_v1';
const W = 320, H = 180, GROUND = 152, ROUND_TIME = 60, ROUNDS = 3;
const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- Data ---------- */
const SKINS = ['#ffdbac', '#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#5c3a1e'];
const HAIRS = ['#1a1a1a', '#5a3825', '#c9a15a', '#b03a2e', '#e8e8e8', '#2e4fa8'];
const STYLES = ['Short', 'Spiky', 'Afro', 'Mohawk', 'Bald', 'Long'];
const COLORS = ['#d62828', '#1d4ed8', '#f2c94c', '#16a34a', '#111111', '#ffffff', '#9333ea', '#f97316'];

const STANCES = {
  peekaboo: { name: 'Peekaboo', desc: 'Tight high guard, bobs and weaves. Hits harder up close.', special: 'Dempsey Roll',
    block: 0.85, weaveDur: 300, closeBonus: 1.2, range: 0, jabBonus: 1, moveMul: 1, counterMul: 1.5, powMul: 1, pref: 28 },
  outboxer: { name: 'Out-Boxer', desc: 'Long reach and quick feet. Jabs and straights hit harder.', special: 'Flicker Barrage',
    block: 0.7, weaveDur: 340, closeBonus: 1, range: 8, jabBonus: 1.25, moveMul: 1.2, counterMul: 1.5, powMul: 1, pref: 46 },
  counter: { name: 'Counter-Puncher', desc: 'Shoulder-roll defense. Counters hit twice as hard.', special: 'Cross Counter',
    block: 0.75, weaveDur: 320, closeBonus: 1, range: 2, jabBonus: 1, moveMul: 1, counterMul: 2.0, powMul: 1, pref: 38 },
  slugger: { name: 'Slugger', desc: 'Raw power and a sturdy guard. Every punch hits harder.', special: 'Gazelle Punch',
    block: 0.75, weaveDur: 380, closeBonus: 1.05, range: 0, jabBonus: 1, moveMul: 0.9, counterMul: 1.5, powMul: 1.2, pref: 30 },
};
const SPECIAL_DESC = {
  'Dempsey Roll': 'Rush in weaving side to side and unload 8 hooks. Head punches can\'t touch you while it rolls.',
  'Flicker Barrage': 'Six snapping long-range jabs from the hip. Keeps anyone at bay.',
  'Cross Counter': 'Wait in a trap stance. If they throw at your head, you slip it and land a huge counter.',
  'Gazelle Punch': 'Crouch, spring forward and launch a guard-breaking uppercut.',
};
const BUILDS = {
  light: { name: 'Lightweight', desc: 'Fast hands and feet.', stats: { pow: 3, spd: 7, sta: 6, chn: 3, def: 4 }, scale: 0.9 },
  middle: { name: 'Middleweight', desc: 'Balanced in every way.', stats: { pow: 5, spd: 5, sta: 5, chn: 4, def: 4 }, scale: 1 },
  heavy: { name: 'Heavyweight', desc: 'Huge power, granite chin, slower.', stats: { pow: 7, spd: 3, sta: 4, chn: 6, def: 3 }, scale: 1.12 },
};
const STAT_NAMES = { pow: 'Power', spd: 'Speed', sta: 'Stamina', chn: 'Chin', def: 'Defense' };
const STAT_HELP = { pow: 'punch damage', spd: 'hand & foot speed', sta: 'energy & recovery', chn: 'health & getting up', def: 'damage reduction' };
const STAT_CAP = 40, START_POINTS = 5, POINTS_PER_LEVEL = 3;

const PUNCHES = {
  jab:      { id: 'jab', name: 'Jab', dmg: 4, range: 48, start: 90, active: 70, rec: 130, cost: 5, target: 'head', hand: 'lead' },
  straight: { id: 'straight', name: 'Straight', dmg: 9, range: 46, start: 170, active: 80, rec: 220, cost: 10, target: 'head', hand: 'rear' },
  hook:     { id: 'hook', name: 'Hook', dmg: 11, range: 34, start: 190, active: 90, rec: 250, cost: 12, target: 'head', hand: 'lead' },
  upper:    { id: 'upper', name: 'Uppercut', dmg: 13, range: 28, start: 210, active: 90, rec: 300, cost: 14, target: 'head', hand: 'rear' },
  body:     { id: 'body', name: 'Liver Blow', dmg: 10, range: 34, start: 180, active: 90, rec: 250, cost: 11, target: 'body', hand: 'lead' },
};

const OPPONENTS = [
  { id: 'tito', name: 'Tito "Brick" Morales', lvl: 1, stance: 'slugger', build: 'heavy', skin: 3, hair: 0, style: 0, trunks: '#16a34a', gloves: '#d62828',
    ai: { react: 0.15, aggr: 0.35, weave: 0.15 }, tag: 'Swings big and slow. A good first test.' },
  { id: 'kenji', name: 'Kenji Arata', lvl: 3, stance: 'outboxer', build: 'light', skin: 1, hair: 0, style: 1, trunks: '#ffffff', gloves: '#1d4ed8',
    ai: { react: 0.3, aggr: 0.45, weave: 0.3 }, tag: 'Keeps you at the end of his jab.' },
  { id: 'duke', name: 'Big Duke Harmon', lvl: 5, stance: 'slugger', build: 'heavy', skin: 4, hair: 0, style: 4, trunks: '#111111', gloves: '#f2c94c',
    ai: { react: 0.33, aggr: 0.7, weave: 0.1 }, tag: 'One clean shot from him can end it.' },
  { id: 'viktor', name: 'Viktor Sokol', lvl: 7, stance: 'counter', build: 'middle', skin: 0, hair: 2, style: 0, trunks: '#9333ea', gloves: '#ffffff',
    ai: { react: 0.48, aggr: 0.35, weave: 0.4 }, tag: 'Waits for you to miss, then punishes.' },
  { id: 'marcus', name: 'Marcus "Hurricane" Reyes', lvl: 9, stance: 'peekaboo', build: 'middle', skin: 2, hair: 0, style: 3, trunks: '#f97316', gloves: '#111111',
    ai: { react: 0.5, aggr: 0.75, weave: 0.6 }, tag: 'Relentless pressure, head always moving.' },
  { id: 'ryo', name: 'Ryo Kanzaki', lvl: 12, stance: 'counter', build: 'middle', skin: 1, hair: 0, style: 5, trunks: '#d62828', gloves: '#d62828',
    ai: { react: 0.6, aggr: 0.55, weave: 0.5 }, tag: 'The champion. Fast, smart, and dangerous.', champ: true },
];
const STANCE_WEIGHTS = { slugger: ['pow', 'pow', 'chn', 'sta', 'pow', 'chn'], outboxer: ['spd', 'spd', 'def', 'sta', 'spd', 'pow'],
  counter: ['def', 'spd', 'pow', 'def', 'spd', 'chn'], peekaboo: ['pow', 'spd', 'chn', 'sta', 'pow', 'def'] };

const xpNeeded = lvl => 60 + 40 * lvl;

/* ---------- Save ---------- */
let save = null;
function loadSave() {
  try { save = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { save = null; }
  if (save && !save.fighter) save = null;
}
function writeSave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }

function newFighterDraft() {
  return { name: '', skin: 1, hair: 0, style: 0, hairColor: 0, trunks: COLORS[0], gloves: COLORS[0], stance: 'peekaboo', build: 'middle' };
}
function fighterStats(f) {
  const b = BUILDS[f.build].stats, s = {};
  for (const k in b) s[k] = b[k] + (f.spent[k] || 0);
  return s;
}
function oppData(o) {
  const stats = Object.assign({}, BUILDS[o.build].stats);
  const pts = START_POINTS + POINTS_PER_LEVEL * (o.lvl - 1), w = STANCE_WEIGHTS[o.stance];
  for (let i = 0; i < pts; i++) stats[w[i % w.length]]++;
  return { name: o.name, skin: o.skin, hairColor: o.hair, style: o.style, trunks: o.trunks, gloves: o.gloves, stance: o.stance, build: o.build, stats, lvl: o.lvl };
}

/* ---------- Audio ---------- */
let AC = null;
function audio() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
function sfx(type) {
  const ac = AC; if (!ac) return;
  const t = ac.currentTime, g = ac.createGain(); g.connect(ac.destination);
  if (type === 'bell') {
    [0, 0.35].forEach(d => { const o = ac.createOscillator(), gg = ac.createGain(); o.type = 'triangle'; o.frequency.value = 1320; o.connect(gg); gg.connect(ac.destination);
      gg.gain.setValueAtTime(0.25, t + d); gg.gain.exponentialRampToValueAtTime(0.001, t + d + 0.9); o.start(t + d); o.stop(t + d + 0.9); });
    return;
  }
  const len = type === 'heavy' ? 0.18 : type === 'block' ? 0.05 : 0.09;
  const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * len), ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
  const src = ac.createBufferSource(); src.buffer = buf;
  const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = type === 'heavy' ? 600 : type === 'block' ? 2500 : 1200;
  src.connect(f); f.connect(g); g.gain.value = type === 'heavy' ? 0.9 : 0.5; src.start(t);
}
function buzz(ms) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} }

/* ---------- Drawing a boxer ---------- */
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  r = clamp(Math.round(r * amt), 0, 255); g = clamp(Math.round(g * amt), 0, 255); b = clamp(Math.round(b * amt), 0, 255);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}
function guardPose(stance) {
  switch (stance) {
    case 'peekaboo': return { lead: [9, -53], rear: [6, -51] };
    case 'outboxer': return { lead: [14, -38], rear: [7, -50] };
    case 'counter': return { lead: [11, -36], rear: [6, -52] };
    default: return { lead: [12, -48], rear: [6, -46] };
  }
}
function punchExt(f) {
  const P = f.punch, t = f.t;
  if (t < P.s) return -0.25 * (t / P.s);
  if (t < P.s + P.a) return 1;
  return 1 - (t - P.s - P.a) / P.r;
}
function pose(f) {
  const d = f.data, g = guardPose(d.stance);
  let lead = g.lead.slice(), rear = g.rear.slice(), lx = 0, cy = 0, down = false;
  const bob = f.state === 'idle' ? Math.round(Math.sin(f.anim * 5) * 1) : 0;
  cy += bob;
  if (f.state === 'block') { lead = [12, -54]; rear = [9, -51]; cy += 1; }
  else if (f.state === 'weave') { const p = clamp(f.t / f.S.weaveDur, 0, 1); cy += Math.round(Math.sin(p * Math.PI) * 9); lx -= Math.round(Math.sin(p * Math.PI) * 4); }
  else if (f.state === 'stun') { lx -= 4; cy -= 1; lead = [8, -44]; rear = [4, -42]; }
  else if (f.state === 'down') down = true;
  else if (f.state === 'punch') {
    const e = punchExt(f), ep = Math.max(0, e), id = f.punch.def.id;
    if (id === 'jab') lead = [12 + 30 * e, -50];
    else if (id === 'straight') { rear = [7 + 33 * e, -49]; lx += Math.round(3 * ep); }
    else if (id === 'hook') { lead = [12 + 22 * e, -51 - Math.round(4 * Math.sin(Math.PI * ep))]; lx += Math.round(3 * ep); }
    else if (id === 'upper') { rear = [8 + 16 * ep, -38 - 18 * ep]; cy += Math.round(4 * (1 - ep)); }
    else if (id === 'body') { lead = [12 + 20 * e, -36]; cy += Math.round(4 * ep); lx += Math.round(2 * ep); }
  } else if (f.state === 'special' && f.special) {
    const sp = f.special, ty = sp.type;
    if (ty === 'dempsey') {
      const ph = sp.t / 1000 * 14; lx += Math.round(Math.sin(ph) * 5); cy += 5 + Math.round(Math.abs(Math.cos(ph)) * 3);
      if (sp.stage === 1) { const side = sp.n % 2, e = Math.max(0, 1 - sp.t / sp.iv); if (side) lead = [12 + 22 * e, -48]; else rear = [8 + 24 * e, -47]; }
    } else if (ty === 'flicker') {
      const e = sp.stage === 1 ? Math.max(0, 1 - sp.t / sp.iv) : 0; lead = [12 + 34 * e, -40 + 8 * e];
    } else if (ty === 'cross') { rear = [2, -50]; lead = [10, -40]; lx -= 2; }
    else if (ty === 'gazelle') {
      if (sp.stage === 0) { cy += 8; rear = [4, -36]; }
      else if (sp.stage === 1) { cy += 6; rear = [6, -36]; lx += 3; }
      else { const e = Math.min(1, sp.t / 120); rear = [8 + 18 * e, -38 - 22 * e]; cy -= 2; lx += 4; }
    }
  }
  return { lead, rear, lx, cy, down };
}
function drawBoxer(ctx, f) {
  const d = f.data, pz = pose(f), sc = BUILDS[d.build].scale;
  const fl = f.flash > 0;
  const C = col => fl ? '#ffffff' : col;
  const skin = SKINS[d.skin], skinD = shade(skin, 0.8), hair = HAIRS[d.hairColor], trunks = d.trunks, gloves = d.gloves;
  ctx.save(); ctx.translate(Math.round(f.x), f.gy || GROUND); ctx.scale(f.dir, 1);
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(-14, -1, 30, 3);
  if (pz.down) {
    R(-22, -7, 20, 6, C(skin)); R(-30, -6, 9, 5, C(trunks)); R(-40, -5, 11, 4, C(skinD)); R(-44, -6, 5, 5, C('#222'));
    R(-1, -10, 10, 9, C(skin)); if (d.style !== 4) R(-1, -11, 4, 9, C(hair));
    R(-14, -12, 7, 6, C(gloves)); R(10, -5, 7, 6, C(gloves));
    ctx.restore(); return;
  }
  const lx = pz.lx, cy = pz.cy, tw = Math.round(14 * sc), th = Math.round(18 * sc);
  const legH = 17 - Math.max(0, Math.round(cy * 0.6));
  // legs + shoes
  R(-9, -legH - 2, 5, legH, C(skinD)); R(-11, -3, 7, 3, C('#222'));
  R(4, -legH - 2, 5, legH, C(skin)); R(4, -3, 8, 3, C('#222')); R(4, -4, 8, 1, C('#eee'));
  const top = -legH - 2;
  // trunks
  const tx = Math.round(-tw / 2 + lx * 0.4);
  R(tx - 1, top - 9, tw + 2, 10, C(trunks)); R(tx - 1, top - 10, tw + 2, 2, C('#f4f1ea'));
  R(tx + tw - 4, top - 8, 2, 8, C(shade(trunks, 0.75)));
  // torso
  const bx = tx + lx * 0.6, by = top - 10 - th;
  const shR = [bx + 3, by + 3], shL = [bx + tw - 2, by + 3];
  const off = [lx, cy];
  const lead = [pz.lead[0] + off[0], pz.lead[1] + off[1] + (top + 19)], rear = [pz.rear[0] + off[0], pz.rear[1] + off[1] + (top + 19)];
  const arm = (a, b, col) => { const n = 8; for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, y = a[1] + (b[1] - a[1]) * i / n; R(x - 1, y - 1, 3, 3, col); } };
  const glove = (p, col) => { R(p[0] - 3, p[1] - 3, 7, 6, C(col)); R(p[0] - 2, p[1] - 3, 2, 1, C(shade(col, 1.4))); R(p[0] - 4, p[1] - 2, 1, 4, C('#f4f1ea')); };
  // rear arm behind body
  arm(shR, rear, C(skinD)); glove(rear, shade(gloves, 0.8));
  R(bx, by, tw, th, C(skin)); R(bx, by, 2, th, C(skinD)); R(bx + 2, by + th - 6, tw - 3, 1, C(skinD));
  // head
  const hx = bx + Math.round(tw / 2) - 5 + Math.round(lx * 0.3), hy = by - 12;
  R(hx + 3, by - 2, 4, 3, C(skinD));
  R(hx, hy, 10, 11, C(skin)); R(hx + 10, hy + 5, 1, 2, C(skin));
  R(hx + 7, hy + 4, 1, 2, C('#111')); R(hx + 6, hy + 3, 3, 1, C(d.style === 4 ? skinD : hair)); R(hx + 7, hy + 8, 3, 1, C(skinD));
  const hc = C(hair);
  switch (d.style) {
    case 0: R(hx - 1, hy - 1, 11, 3, hc); R(hx - 1, hy, 3, 6, hc); break;
    case 1: R(hx - 1, hy - 1, 11, 3, hc); R(hx - 1, hy, 3, 6, hc); R(hx, hy - 3, 2, 2, hc); R(hx + 3, hy - 4, 2, 3, hc); R(hx + 6, hy - 3, 2, 2, hc); R(hx - 2, hy - 2, 2, 2, hc); break;
    case 2: R(hx - 3, hy - 5, 14, 7, hc); R(hx - 3, hy, 5, 7, hc); break;
    case 3: R(hx + 1, hy - 4, 7, 4, hc); R(hx - 1, hy, 1, 4, C(skinD)); break;
    case 4: R(hx + 2, hy + 1, 2, 1, C(shade(skin, 1.2))); break;
    case 5: R(hx - 1, hy - 1, 11, 3, hc); R(hx - 3, hy, 4, 13, hc); break;
  }
  // lead arm in front
  arm(shL, lead, C(skin)); glove(lead, gloves);
  if (f.state === 'block') glove(rear, gloves);
  ctx.restore();
}

/* ---------- Title art ---------- */
function drawTitle() {
  const c = $('titleCv'), x = c.getContext('2d');
  x.fillStyle = '#120f1d'; x.fillRect(0, 0, 240, 96);
  x.fillStyle = '#2a2342'; x.fillRect(0, 70, 240, 26);
  for (let i = 0; i < 3; i++) { x.fillStyle = ['#d62828', '#f4f1ea', '#1d4ed8'][i]; x.fillRect(0, 40 + i * 9, 240, 2); }
  const a = mkDummy({ name: '', skin: 2, hairColor: 0, style: 1, trunks: '#d62828', gloves: '#f2c94c', stance: 'peekaboo', build: 'middle' }, 1, 90, 88);
  const b = mkDummy({ name: '', skin: 1, hairColor: 2, style: 0, trunks: '#1d4ed8', gloves: '#ffffff', stance: 'outboxer', build: 'middle' }, -1, 150, 88);
  b.state = 'punch'; b.punch = { def: PUNCHES.jab, s: 10, a: 10, r: 10 }; b.t = 12;
  drawBoxer(x, a); drawBoxer(x, b);
}
function mkDummy(data, dir, x, gy) {
  return { data, S: STANCES[data.stance], dir, x, gy, state: 'idle', anim: 0, t: 0, flash: 0 };
}

/* ---------- Screens ---------- */
function show(id) {
  for (const s of ['title', 'create', 'hub', 'result']) $(s).classList.toggle('on', s === id);
  $('fight').classList.toggle('on', id === 'fight');
  current = id;
}
let current = 'title', draft = null, editing = false;

function renderCreate() {
  const d = draft, el = $('create');
  const sw = (key, arr, val) => arr.map((c, i) => `<button class="sw ${(key === 'trunks' || key === 'gloves' ? c === val : i === val) ? 'sel' : ''}" style="background:${c}" data-set="${key}" data-v="${key === 'trunks' || key === 'gloves' ? c : i}"></button>`).join('');
  el.innerHTML = `
  <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:6px">
    <h1>${editing ? 'EDIT YOUR LOOK' : 'CREATE YOUR FIGHTER'}</h1>
    <button class="btn gold" id="createDone">${editing ? 'SAVE' : 'DONE ▶'}</button>
  </div>
  <div class="row">
    <div style="width:150px;text-align:center">
      <div class="card"><canvas id="prevCv" class="px" width="64" height="80" style="width:128px;height:160px"></canvas></div>
      <label>Name</label><input type="text" id="nameIn" maxlength="16" placeholder="Your name" value="${d.name.replace(/"/g, '&quot;')}">
    </div>
    <div class="col">
      <div class="card">
        <label>Skin</label><div class="swatches">${sw('skin', SKINS, d.skin)}</div>
        <label>Hair style</label><div class="opts">${STYLES.map((s, i) => `<button class="opt ${i === d.style ? 'sel' : ''}" data-set="style" data-v="${i}">${s}</button>`).join('')}</div>
        <label>Hair color</label><div class="swatches">${sw('hairColor', HAIRS, d.hairColor)}</div>
        <label>Trunks</label><div class="swatches">${sw('trunks', COLORS, d.trunks)}</div>
        <label>Gloves</label><div class="swatches">${sw('gloves', COLORS, d.gloves)}</div>
      </div>
      ${editing ? '' : `
      <div class="card"><h2>STANCE</h2><div class="opts">${Object.entries(STANCES).map(([k, s]) => `<button class="opt ${k === d.stance ? 'sel' : ''}" data-set="stance" data-v="${k}" style="width:48%"><b>${s.name}</b>${s.desc}<br><span style="color:#7dd3fc">Special: ${s.special}</span></button>`).join('')}</div></div>
      <div class="card"><h2>PHYSIQUE</h2><div class="opts">${Object.entries(BUILDS).map(([k, b]) => `<button class="opt ${k === d.build ? 'sel' : ''}" data-set="build" data-v="${k}" style="width:31%"><b>${b.name}</b>${b.desc}<br>${Object.entries(b.stats).map(([s, v]) => STAT_NAMES[s].slice(0, 3) + ' ' + v).join(' · ')}</button>`).join('')}</div>
        <div class="muted">You also get ${START_POINTS} free stat points to spend after this.</div></div>`}
    </div>
  </div>`;
  const pc = $('prevCv').getContext('2d');
  const dummy = mkDummy(d, 1, 30, 76);
  pc.clearRect(0, 0, 64, 80); drawBoxer(pc, dummy);
  el.querySelectorAll('[data-set]').forEach(b => b.onclick = () => {
    const k = b.dataset.set, v = b.dataset.v;
    d[k] = (k === 'stance' || k === 'build' || k === 'trunks' || k === 'gloves') ? v : +v;
    const sTop = el.scrollTop; renderCreate(); el.scrollTop = sTop;
  });
  $('nameIn').oninput = e => d.name = e.target.value;
  $('createDone').onclick = () => {
    d.name = (d.name || '').trim() || 'Rookie';
    if (editing) Object.assign(save.fighter, { name: d.name, skin: d.skin, style: d.style, hairColor: d.hairColor, trunks: d.trunks, gloves: d.gloves });
    else save = { fighter: Object.assign({}, d, { level: 1, xp: 0, points: START_POINTS, spent: {}, wins: 0, losses: 0 }), beaten: 0, record: {} };
    writeSave(); renderHub(); show('hub');
  };
}

function renderHub() {
  const f = save.fighter, st = fighterStats(f), S = STANCES[f.stance], el = $('hub');
  const need = xpNeeded(f.level);
  el.innerHTML = `
  <div class="row">
    <div style="width:170px">
      <div class="card" style="text-align:center">
        <canvas id="hubCv" class="px" width="64" height="80" style="width:112px;height:140px"></canvas>
        <div style="font-weight:bold;font-size:15px">${esc(f.name)}</div>
        <div class="muted">${S.name} · ${BUILDS[f.build].name}</div>
        <div style="margin-top:4px">LEVEL <b style="color:#f2c94c;font-size:18px">${f.level}</b></div>
        <div class="bar"><i style="width:${Math.round(100 * f.xp / need)}%;background:#7dd3fc"></i></div>
        <div class="muted">${f.xp} / ${need} XP</div>
        <div class="muted">Record ${f.wins}W - ${f.losses}L</div>
        <button class="btn small" id="editBtn" style="margin-top:6px">Edit look</button>
      </div>
    </div>
    <div class="col">
      <div class="card">
        <h2>STATS ${f.points ? `<span class="pill">${f.points} POINTS TO SPEND</span>` : ''}</h2>
        ${Object.keys(STAT_NAMES).map(k => `<div class="stat"><span>${STAT_NAMES[k]}</span><div class="bar"><i style="width:${100 * st[k] / STAT_CAP}%"></i></div>
          <b style="width:22px;text-align:right">${st[k]}</b><button class="btn small" data-plus="${k}" ${f.points && st[k] < STAT_CAP ? '' : 'disabled'}>+</button></div>`).join('')}
        <div class="row" style="justify-content:space-between;align-items:center;margin-top:4px">
          <span class="muted">+${POINTS_PER_LEVEL} points every level up</span>
          <button class="btn small" id="respecBtn">Reset points (free)</button>
        </div>
      </div>
      <div class="card">
        <h2>MOVES</h2>
        <div class="muted" style="color:#ddd">Jab · Straight · Hook · Uppercut · Liver Blow · Weave · Guard</div>
        <div style="margin-top:4px"><b style="color:#7dd3fc">${S.special}</b> <span class="muted">— ${SPECIAL_DESC[S.special]}</span></div>
      </div>
    </div>
    <div class="col">
      <div class="card" style="padding:4px 6px">
        <h2 style="margin:4px 2px">FIGHT LADDER</h2>
        ${OPPONENTS.map((o, i) => {
          const open = i <= save.beaten, done = i < save.beaten;
          return `<div class="opp" style="${open ? '' : 'opacity:.45'}"><div class="nm"><b>${o.champ ? '👑 ' : ''}${esc(o.name)}</b><br>Lv ${o.lvl} · ${STANCES[o.stance].name}<br><span class="muted">${o.tag}</span></div>
            ${done ? '<span style="color:#4ade80">✓</span>' : ''}
            <button class="btn small ${open && !done ? 'gold' : ''}" data-fight="${i}" ${open ? '' : 'disabled'}>${done ? 'Rematch' : open ? 'FIGHT' : '🔒'}</button></div>`;
        }).join('')}
      </div>
      <div class="row" style="justify-content:flex-end"><button class="btn small" id="helpBtn">How to play</button></div>
    </div>
  </div>`;
  const hc = $('hubCv').getContext('2d'); hc.clearRect(0, 0, 64, 80); drawBoxer(hc, mkDummy(f, 1, 30, 76));
  el.querySelectorAll('[data-plus]').forEach(b => b.onclick = () => {
    const k = b.dataset.plus; if (!f.points) return; f.spent[k] = (f.spent[k] || 0) + 1; f.points--; writeSave();
    const s = el.scrollTop; renderHub(); el.scrollTop = s;
  });
  $('respecBtn').onclick = () => { let t = 0; for (const k in f.spent) t += f.spent[k]; f.points += t; f.spent = {}; writeSave(); renderHub(); };
  $('editBtn').onclick = () => { editing = true; draft = Object.assign({}, f); renderCreate(); show('create'); };
  $('helpBtn').onclick = () => alertBox(`<h2>HOW TO PLAY</h2>
    <p><b>Move</b> with ◀ ▶. Hold <b>GUARD</b> to block head shots (body shots partly get through).</p>
    <p><b>WEAVE</b> slips head punches. Punch right after a slip for a <b>COUNTER</b> (bonus damage). Hitting someone while they wind up is also a counter.</p>
    <p>Landing punches fills your <b>SPECIAL</b> meter. When it glows, tap SPECIAL.</p>
    <p>Punching drains stamina (yellow bar). When you're tired, punches get slow and weak. <b>Liver Blows</b> drain the opponent's stamina.</p>
    <p>Knocked down? Tap <b>GET UP</b> fast before the count hits 10. 3 knockdowns in one round is a TKO.</p>
    <p>You earn XP even when you lose, and you can reset your stat points for free anytime.</p>`);
  el.querySelectorAll('[data-fight]').forEach(b => b.onclick = () => startFight(+b.dataset.fight));
}
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function alertBox(html) {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.75);display:flex;align-items:center;justify-content:center;z-index:9;padding:16px';
  d.innerHTML = `<div class="card" style="max-width:560px;max-height:90vh;overflow:auto;font-size:13px">${html}<div style="text-align:right"><button class="btn gold">OK</button></div></div>`;
  d.querySelector('button').onclick = () => d.remove();
  document.body.appendChild(d);
}

/* ---------- Fight ---------- */
let G = null;
function makeFighter(data, isPlayer) {
  const st = data.stats, S = STANCES[data.stance];
  const maxHp = 80 + st.chn * 5, maxSta = 100 + st.sta * 8;
  return { data, S, isPlayer, x: isPlayer ? 120 : 200, dir: isPlayer ? 1 : -1, maxHp, hp: maxHp, maxSta, sta: maxSta,
    staRegen: 16 + st.sta * 1.6, dmgMul: (1 + st.pow * 0.06) * S.powMul, spdMul: 1 + st.spd * 0.035, defMul: 1 / (1 + st.def * 0.045),
    moveSpd: (42 + st.spd * 2.5) * S.moveMul, chin: st.chn, state: 'idle', t: 0, punch: null, hitDone: false, special: null,
    meter: 0, counterWin: 0, stunDur: 0, blockT: 0, kd: 0, kdRound: 0, score: 0, landed: 0, thrown: 0, flash: 0, anim: Math.random() * 6 };
}
function startFight(i) {
  audio();
  const f = save.fighter, pdata = Object.assign({}, f, { stats: fighterStats(f) });
  G = { oppIndex: i, opp: OPPONENTS[i], p: makeFighter(pdata, true), c: makeFighter(oppData(OPPONENTS[i]), false), round: 1, time: ROUND_TIME,
    phase: 'intro', phaseT: 0, popups: [], sparks: [], shake: 0, count: null, banner: 'ROUND 1', paused: false,
    ai: { timer: 0.8, move: 0, moveT: 0, reacted: false } };
  input.buffer = null; for (const k in input.held) input.held[k] = false;
  $('pauseMenu').style.display = 'none'; $('getup').style.display = 'none';
  show('fight'); resize(); sfx('bell');
}
const other = f => f === G.p ? G.c : G.p;
const dist = () => Math.abs(G.c.x - G.p.x);

function popup(f, text, color, big) {
  const n = G.popups.filter(q => q.t < 0.6).length;
  G.popups.push({ x: clamp(f.x, 50, 270), y: GROUND - 70 - n * 10, text, color: color || '#fff', t: 0, big });
}
function sparks(x, y, n, col) { for (let i = 0; i < n; i++) G.sparks.push({ x, y, vx: rand(-60, 60), vy: rand(-80, 10), t: 0, col }); }

function moveFighter(f, dx) {
  f.x += dx;
  const p = G.p, c = G.c, gap = 22;
  if (c.x - p.x < gap) { if (f === p) p.x = c.x - gap; else c.x = p.x + gap; }
  p.x = clamp(p.x, 24, 296 - gap); c.x = clamp(c.x, 24 + gap, 296);
  if (c.x - p.x < gap) { if (f === p) p.x = c.x - gap; else c.x = p.x + gap; }
}

function canAct(f) { return f.state === 'idle' || f.state === 'block'; }
function doAction(f, a) {
  if (a === 'weave') { f.state = 'weave'; f.t = 0; f.sta -= 4; return true; }
  if (a === 'special') { if (f.meter >= 100) { startSpecial(f); return true; } return false; }
  const P = PUNCHES[a]; if (!P) return false;
  const tired = f.sta < 15 ? 1.35 : 1, sc = tired / f.spdMul;
  f.punch = { def: P, s: P.start * sc, a: P.active, r: P.rec * sc };
  f.state = 'punch'; f.t = 0; f.hitDone = false; f.sta = Math.max(0, f.sta - P.cost); f.thrown++;
  return true;
}
function startSpecial(f) {
  const type = { 'Dempsey Roll': 'dempsey', 'Flicker Barrage': 'flicker', 'Cross Counter': 'cross', 'Gazelle Punch': 'gazelle' }[f.S.special];
  f.meter = 0; f.state = 'special'; f.t = 0;
  f.special = { type, stage: 0, t: 0, n: 0, iv: type === 'dempsey' ? 175 / Math.sqrt(f.spdMul) : 125 / Math.sqrt(f.spdMul) };
  popup(f, f.S.special.toUpperCase() + '!', '#7dd3fc', true);
  if (f.isPlayer) buzz(30);
}
function endSpecial(f) { f.special = null; f.state = 'idle'; f.t = 0; }
function updateSpecial(f, dt) {
  const sp = f.special, o = other(f); sp.t += dt * 1000;
  if (sp.type === 'dempsey') {
    if (sp.stage === 0) { if (dist() > 30 && sp.t < 700) moveFighter(f, f.dir * 160 * dt); else { sp.stage = 1; sp.t = 0; } }
    else if (sp.t >= sp.iv) { sp.t -= sp.iv; sp.n++; resolveHit(f, o, { id: 'droll', dmg: 7, range: 38, target: 'head', guardBreak: true, cost: 0 }); moveFighter(f, f.dir * 2); if (sp.n >= 8 && f.special) endSpecial(f); }
  } else if (sp.type === 'flicker') {
    if (sp.stage === 0) { if (sp.t > 120) { sp.stage = 1; sp.t = 0; } }
    else if (sp.t >= sp.iv) { sp.t -= sp.iv; sp.n++; resolveHit(f, o, { id: 'flicker', dmg: 5.5, range: 66, target: 'head', cost: 0 }); if (sp.n >= 6 && f.special) endSpecial(f); }
  } else if (sp.type === 'cross') {
    if (sp.t > 1500) endSpecial(f);
  } else if (sp.type === 'gazelle') {
    if (sp.stage === 0 && sp.t > 230) { sp.stage = 1; sp.t = 0; }
    else if (sp.stage === 1) { if (dist() > 28 && sp.t < 400) moveFighter(f, f.dir * 190 * dt); else { sp.stage = 2; sp.t = 0; resolveHit(f, o, { id: 'gazelle', dmg: 24, range: 36, target: 'head', guardBreak: true, cost: 0 }); } }
    else if (sp.stage === 2 && sp.t > 380 && f.special) endSpecial(f);
  }
}

function resolveHit(att, def, pd, mul) {
  if (G.phase !== 'fight' || def.state === 'down') return;
  const d = dist(), range = pd.range + att.S.range;
  if (d > range + 2) return;
  // Cross Counter trap
  if (def.state === 'special' && def.special && def.special.type === 'cross' && pd.target === 'head') {
    endSpecial(def); popup(def, 'CROSS COUNTER!', '#7dd3fc', true);
    if (att.state === 'special') att.special = null;
    applyDamage(def, att, 13 * def.dmgMul * def.S.counterMul * att.defMul, { heavy: true, stun: 520 });
    return;
  }
  const slipping = (def.state === 'weave' && def.t > 30 && def.t < def.S.weaveDur - 40) ||
    (def.state === 'special' && def.special && def.special.type === 'dempsey');
  if (slipping && pd.target === 'head') {
    popup(def, 'SLIP!', '#a7f3d0'); if (def.state === 'weave') { def.counterWin = 0.7; def.meter = Math.min(100, def.meter + 6); }
    return;
  }
  let dmg = pd.dmg * att.dmgMul * (mul || 1);
  if (pd.id === 'jab' || pd.id === 'straight' || pd.id === 'flicker') dmg *= att.S.jabBonus;
  if (d < 34) dmg *= att.S.closeBonus;
  if (att.sta < 15) dmg *= 0.6;
  const counter = (def.state === 'punch' && def.t < def.punch.s) || att.counterWin > 0;
  if (def.state === 'block') {
    let b = pd.target === 'body' ? def.S.block * 0.4 : def.S.block; if (pd.guardBreak) b *= 0.5;
    dmg *= (1 - b) * def.defMul; def.sta = Math.max(0, def.sta - (pd.cost || 6) * 0.5); def.meter = Math.min(100, def.meter + 3);
    def.hp -= dmg; att.score += dmg; sfx('block'); sparks(def.x - def.dir * 2, GROUND - 50, 3, '#fff');
    if (def.isPlayer) popup(def, 'BLOCK', '#cbd5e1');
    if (def.hp <= 0) knockdown(def, att);
    return;
  }
  if (counter) { dmg *= att.S.counterMul; att.counterWin = 0; popup(att, 'COUNTER!', '#f2c94c', true); att.meter = Math.min(100, att.meter + 10); }
  applyDamage(att, def, dmg * def.defMul, { heavy: counter || pd.dmg >= 11, body: pd.target === 'body', stun: counter ? 340 : 190 });
}
function applyDamage(att, def, dmg, o) {
  def.hp -= dmg; att.score += dmg; att.landed++; att.meter = Math.min(100, att.meter + 7);
  if (o.body) def.sta = Math.max(0, def.sta - 12);
  def.flash = 0.1; sfx(o.heavy ? 'heavy' : 'hit');
  sparks(def.x - def.dir * 4, GROUND - (o.body ? 34 : 50), o.heavy ? 10 : 5, o.heavy ? '#f2c94c' : '#fff');
  if (o.heavy) G.shake = 0.18;
  if (def.isPlayer) buzz(o.heavy ? 60 : 25);
  if (def.state !== 'special' || !(def.special && def.special.type === 'dempsey')) {
    def.special = null; def.punch = null; def.state = 'stun'; def.t = 0; def.stunDur = o.stun;
  }
  moveFighter(def, def.dir * -3);
  if (def.hp <= 0) knockdown(def, att);
}
function knockdown(f, att) {
  f.hp = 0; f.state = 'down'; f.kd++; f.kdRound++; f.special = null; f.punch = null;
  att.state = 'idle'; att.special = null; att.punch = null; att.kdGiven = (att.kdGiven || 0) + 1;
  G.phase = 'count'; G.phaseT = 0; G.shake = 0.3;
  G.count = { who: f, n: 0, t: -0.6, taps: 0 };
  popup(f, 'DOWN!', '#ef4444', true); sfx('heavy'); if (f.isPlayer) buzz(150);
  if (f.kdRound >= 3) { G.count.tko = true; return; }
  if (f.isPlayer) { G.count.need = Math.max(6, Math.round(10 + (f.kd - 1) * 7 - f.chin * 0.25)); $('getup').style.display = 'block'; }
  else { const ch = clamp(0.9 + f.chin * 0.01 - (f.kd - 1) * 0.28, 0.05, 0.97); G.count.upAt = Math.random() < ch ? Math.floor(rand(3, 9)) : 99; }
}
function standUp(f) {
  f.hp = f.maxHp * Math.max(0.2, 0.5 - 0.1 * (f.kd - 1)); f.sta = Math.max(f.sta, f.maxSta * 0.5);
  f.state = 'idle'; f.t = 0; G.phase = 'fight'; G.count = null; $('getup').style.display = 'none';
  popup(f, 'BACK UP!', '#a7f3d0');
}
function updateCount(dt) {
  const C = G.count, f = C.who, o = other(f);
  // standing fighter walks to neutral distance
  const target = f.isPlayer ? f.x + 70 : f.x - 70;
  if (Math.abs(o.x - target) > 2) moveFighter(o, Math.sign(target - o.x) * 50 * dt);
  C.t += dt;
  if (C.tko) { if (C.t > 1.5) endFight(!f.isPlayer, 'TKO'); return; }
  if (C.t >= 0.85) { C.t -= 0.85; C.n++; sfx('block'); if (C.n >= 10) { $('getup').style.display = 'none'; endFight(!f.isPlayer, 'KO'); return; }
    if (!f.isPlayer && C.n >= C.upAt) standUp(f); }
}

function endRound() {
  sfx('bell');
  if (G.round >= ROUNDS) {
    const ps = G.p.score + (G.p.kdGiven || 0) * 15, cs = G.c.score + (G.c.kdGiven || 0) * 15;
    endFight(ps >= cs, 'Decision'); return;
  }
  G.phase = 'break'; G.phaseT = 0; G.banner = 'END OF ROUND ' + G.round;
}
function nextRound() {
  G.round++; G.time = ROUND_TIME; G.phase = 'intro'; G.phaseT = 0; G.banner = 'ROUND ' + G.round; sfx('bell');
  for (const f of [G.p, G.c]) { f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.25); f.sta = f.maxSta; f.kdRound = 0; f.state = 'idle'; f.special = null; f.punch = null; f.counterWin = 0; }
  G.p.x = 120; G.c.x = 200;
}
function endFight(win, method) {
  if (G.phase === 'end') return;
  G.phase = 'end'; G.phaseT = 0; G.result = { win, method };
  G.banner = method === 'Decision' ? (win ? 'YOU WIN BY DECISION' : 'YOU LOSE BY DECISION') : (method === 'KO' ? 'K.O.!' : 'T.K.O.!');
  $('getup').style.display = 'none';
}

/* ---------- AI ---------- */
function aiUpdate(dt) {
  const c = G.c, p = G.p, A = G.ai, prof = G.opp.ai, d = dist();
  // reactions to the player's wind-up
  if (p.state === 'punch' && p.t < p.punch.s) {
    if (!A.reacted && d < p.punch.def.range + p.S.range + 10 && canAct(c)) {
      A.reacted = true;
      if (Math.random() < prof.react) {
        if (p.punch.def.target === 'head' && Math.random() < prof.weave) { c.state = 'weave'; c.t = 0; }
        else { c.state = 'block'; c.blockT = 0.45; }
      }
    }
  } else A.reacted = false;
  if (c.state === 'block') { c.blockT -= dt; if (c.blockT <= 0) c.state = 'idle'; }
  if (A.moveT > 0 && canAct(c) && c.state !== 'block') { A.moveT -= dt; moveFighter(c, A.move * c.moveSpd * dt); }
  A.timer -= dt; if (A.timer > 0 || !canAct(c)) return;
  A.timer = rand(0.15, 0.4) * (1.3 - prof.aggr * 0.5);
  const pref = c.S.pref;
  if (c.counterWin > 0) { doAction(c, d < 30 ? 'hook' : 'straight'); return; }
  if (c.meter >= 100 && Math.random() < 0.45 && d < (c.S.special === 'Flicker Barrage' ? 66 : 90)) { if (c.state === 'block') c.state = 'idle'; startSpecial(c); return; }
  if (c.sta < 20) { A.move = 1; A.moveT = 0.3; if (Math.random() < 0.5) { c.state = 'block'; c.blockT = 0.5; } return; }
  if (d > pref + 8) { A.move = -1; A.moveT = rand(0.15, 0.35); if (Math.random() > prof.aggr) return; }
  else if (d < pref - 10 && c.data.stance === 'outboxer') { A.move = 1; A.moveT = 0.25; }
  if (Math.random() < prof.aggr) {
    const opts = Object.values(PUNCHES).filter(P => P.range + c.S.range >= d);
    if (!opts.length) return;
    let pick = opts[Math.floor(Math.random() * opts.length)];
    if (c.data.stance === 'outboxer' && opts.includes(PUNCHES.jab) && Math.random() < 0.5) pick = PUNCHES.jab;
    if (c.data.stance === 'slugger' && Math.random() < 0.4) pick = opts.find(P => P.id === 'hook' || P.id === 'upper') || pick;
    if (c.state === 'block') c.state = 'idle';
    doAction(c, pick.id);
  } else if (Math.random() < 0.35) { c.state = 'block'; c.blockT = rand(0.3, 0.7); }
}

/* ---------- Input ---------- */
const input = { held: { left: false, right: false, guard: false }, buffer: null };
function press(k) {
  audio();
  if (!G || G.phase === 'end') return;
  if (k in input.held) { input.held[k] = true; return; }
  input.buffer = { k, t: performance.now() };
}
function release(k) { if (k in input.held) input.held[k] = false; }
function playerUpdate(dt) {
  const p = G.p, h = input.held;
  if (!canAct(p)) return;
  p.state = h.guard ? 'block' : 'idle';
  if (input.buffer && performance.now() - input.buffer.t < 260) {
    const k = input.buffer.k; input.buffer = null;
    if (doAction(p, k)) return;
  } else input.buffer = null;
  const mv = (h.right ? 1 : 0) - (h.left ? 1 : 0);
  if (mv) moveFighter(p, mv * p.moveSpd * (p.state === 'block' ? 0.5 : 1) * dt);
}

/* ---------- Update ---------- */
function updateFighter(f, dt) {
  const ms = dt * 1000; f.anim += dt; f.flash -= dt; f.counterWin = Math.max(0, f.counterWin - dt);
  if (f.state === 'down') return;
  if (f.state === 'idle' || f.state === 'block') f.sta = Math.min(f.maxSta, f.sta + f.staRegen * (f.state === 'block' ? 0.6 : 1) * dt);
  switch (f.state) {
    case 'punch': {
      f.t += ms; const P = f.punch;
      if (!f.hitDone && f.t >= P.s) { f.hitDone = true; resolveHit(f, other(f), P.def); }
      if (f.state === 'punch' && f.t >= P.s + P.a + P.r) { f.state = 'idle'; f.punch = null; }
      break;
    }
    case 'weave': f.t += ms; if (f.t >= f.S.weaveDur) f.state = 'idle'; break;
    case 'stun': f.t += ms; if (f.t >= f.stunDur) f.state = 'idle'; break;
    case 'special': f.t += ms; updateSpecial(f, dt); break;
  }
}
function update(dt) {
  if (!G || G.paused) return;
  G.phaseT += dt; G.shake = Math.max(0, G.shake - dt);
  for (const pp of G.popups) pp.t += dt; G.popups = G.popups.filter(pp => pp.t < 1);
  for (const s of G.sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 200 * dt; } G.sparks = G.sparks.filter(s => s.t < 0.4);
  G.p.anim += dt; G.c.anim += dt;
  switch (G.phase) {
    case 'intro': if (G.phaseT > 1.6) { G.phase = 'fight'; G.banner = null; } break;
    case 'fight':
      G.time -= dt;
      playerUpdate(dt); aiUpdate(dt);
      updateFighter(G.p, dt); if (G.phase === 'fight') updateFighter(G.c, dt);
      if (G.phase === 'fight' && G.time <= 0) { G.time = 0; endRound(); }
      break;
    case 'count': G.p.flash -= dt; G.c.flash -= dt; updateCount(dt); break;
    case 'break': if (G.phaseT > 3) nextRound(); break;
    case 'end': if (G.phaseT > 2.6) showResult(); break;
  }
}

/* ---------- Render ---------- */
const cv = $('cv'), ctx = cv.getContext('2d');
let bg = null;
function makeBg() {
  bg = document.createElement('canvas'); bg.width = W; bg.height = H; const x = bg.getContext('2d');
  x.fillStyle = '#140f22'; x.fillRect(0, 0, W, H);
  for (let r = 0; r < 6; r++) for (let i = 0; i < 70; i++) {
    const hx = i * 4.6 + (r % 2) * 2 + rand(-1, 1), hy = 18 + r * 9 + rand(-1, 1);
    x.fillStyle = shade(SKINS[Math.floor(Math.random() * 6)], 0.25 + r * 0.05); x.fillRect(Math.round(hx), Math.round(hy), 3, 3);
    x.fillStyle = shade(COLORS[Math.floor(Math.random() * 8)], 0.2 + r * 0.04); x.fillRect(Math.round(hx) - 1, Math.round(hy) + 3, 5, 4);
  }
  const grad = x.createRadialGradient(160, 40, 10, 160, 60, 170); grad.addColorStop(0, 'rgba(255,240,200,.10)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = grad; x.fillRect(0, 0, W, H);
  x.fillStyle = '#7a1414'; x.fillRect(0, 108, W, 14); x.fillStyle = '#5c0f0f'; x.fillRect(0, 120, W, 2);
  x.fillStyle = '#f2c94c'; x.font = 'bold 8px monospace'; x.textAlign = 'center'; x.fillText('★ PIXEL BOXING ★', 160, 118);
  x.fillStyle = '#4a6f94'; x.fillRect(0, 122, W, H - 122); x.fillStyle = '#56809f'; x.fillRect(30, 126, 260, 40);
  for (let i = 0; i < 12; i++) { x.fillStyle = 'rgba(0,0,0,.06)'; x.fillRect(0, 122 + i * 5, W, 1); }
  x.fillStyle = '#b8b8c8'; x.fillRect(8, 60, 5, 64); x.fillRect(307, 60, 5, 64);
  ['#d62828', '#f4f1ea', '#1d4ed8'].forEach((c, i) => { x.fillStyle = c; x.fillRect(13, 70 + i * 13, 294, 2); x.fillRect(6, 68 + i * 13, 9, 6); x.fillRect(305, 68 + i * 13, 9, 6); });
}
function bar(x, y, w, h, v, col, right) {
  ctx.fillStyle = '#000'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2); ctx.fillStyle = '#3a1020'; ctx.fillRect(x, y, w, h);
  const vw = Math.round(w * clamp(v, 0, 1)); ctx.fillStyle = col; ctx.fillRect(right ? x + w - vw : x, y, vw, h);
}
function text(t, x, y, size, col, align) { ctx.font = `bold ${size}px "Courier New",monospace`; ctx.textAlign = align || 'left'; ctx.fillStyle = '#000'; ctx.fillText(t, x + 0.7, y + 0.7); ctx.fillStyle = col; ctx.fillText(t, x, y); }
function render() {
  if (!G) return;
  ctx.setTransform(3, 0, 0, 3, 0, 0); ctx.imageSmoothingEnabled = false;
  if (G.shake > 0) ctx.translate(Math.round(rand(-2, 2)), Math.round(rand(-2, 2)));
  if (!bg) makeBg(); ctx.drawImage(bg, 0, 0);
  // draw the attacker in front
  const order = G.c.state === 'punch' || G.c.state === 'special' ? [G.p, G.c] : [G.c, G.p];
  for (const f of order) drawBoxer(ctx, f);
  for (const s of G.sparks) { ctx.fillStyle = s.col; ctx.fillRect(Math.round(s.x), Math.round(s.y), 2, 2); }
  // front rope
  ctx.fillStyle = 'rgba(214,40,40,.85)'; ctx.fillRect(0, 168, W, 2);
  ctx.setTransform(3, 0, 0, 3, 0, 0);
  // HUD
  const p = G.p, c = G.c;
  text(p.data.name, 6, 9, 7, '#fff'); text(c.data.name, 314, 9, 7, '#fff', 'right');
  bar(6, 12, 120, 6, p.hp / p.maxHp, p.hp / p.maxHp > 0.3 ? '#4ade80' : '#ef4444');
  bar(194, 12, 120, 6, c.hp / c.maxHp, c.hp / c.maxHp > 0.3 ? '#4ade80' : '#ef4444', true);
  bar(6, 21, 90, 3, p.sta / p.maxSta, '#f2c94c'); bar(224, 21, 90, 3, c.sta / c.maxSta, '#f2c94c', true);
  const blink = Math.floor(performance.now() / 150) % 2;
  bar(6, 27, 60, 3, p.meter / 100, p.meter >= 100 && blink ? '#fff' : '#38bdf8'); bar(254, 27, 60, 3, c.meter / 100, '#38bdf8', true);
  text('SP', 68, 31, 5, '#7dd3fc'); text('SP', 252, 31, 5, '#7dd3fc', 'right');
  for (let i = 0; i < p.kdRound; i++) { ctx.fillStyle = '#ef4444'; ctx.fillRect(100 + i * 6, 20, 4, 4); }
  const tm = Math.ceil(Math.max(0, G.time));
  text('R' + G.round, 160, 9, 7, '#f2c94c', 'center'); text(tm + '', 160, 20, 10, tm <= 10 ? '#ef4444' : '#fff', 'center');
  for (const pp of G.popups) { const a = 1 - pp.t; ctx.globalAlpha = clamp(a * 1.5, 0, 1); text(pp.text, pp.x, pp.y - pp.t * 18, pp.big ? 9 : 7, pp.color, 'center'); ctx.globalAlpha = 1; }
  if (G.count && G.count.n > 0 && !G.count.tko) text(String(G.count.n), 160, 78, 30, '#fff', 'center');
  if (G.count && G.count.who.isPlayer && !G.count.tko) {
    const need = G.count.need, got = G.count.taps; bar(110, 90, 100, 6, got / need, '#4ade80');
  }
  if (G.banner) text(G.banner, 160, 72, G.banner.length > 12 ? 13 : 22, '#f2c94c', 'center');
  if (G.phase === 'intro' && G.phaseT > 0.9) text('FIGHT!', 160, 96, 18, '#fff', 'center');
  // special button state
  $('spBtn').classList.toggle('ready', p.meter >= 100);
}

/* ---------- Results ---------- */
function showResult() {
  const r = G.result, f = save.fighter, o = G.opp;
  let xp = Math.round((50 + 25 * o.lvl) * (r.win ? 1 : 0.4)) + (r.win && r.method !== 'Decision' ? 25 : 0);
  if (o.lvl > f.level) xp = Math.round(xp * (1 + 0.1 * Math.min(5, o.lvl - f.level)));
  const startLvl = f.level; f.xp += xp;
  while (f.xp >= xpNeeded(f.level)) { f.xp -= xpNeeded(f.level); f.level++; f.points += POINTS_PER_LEVEL; }
  if (r.win) { f.wins++; if (G.oppIndex === save.beaten) save.beaten++; } else f.losses++;
  writeSave();
  const lv = f.level - startLvl, champ = r.win && o.champ;
  $('result').innerHTML = `<div style="text-align:center;padding-top:4vh">
    <h1 style="font-size:30px;color:${r.win ? '#f2c94c' : '#ef4444'}">${champ ? '👑 NEW CHAMPION! 👑' : r.win ? 'YOU WIN!' : 'YOU LOST'}</h1>
    <div style="margin:6px 0 12px">${r.win ? 'by ' : ''}${r.method}${r.method === 'Decision' ? '' : ' in round ' + G.round} vs ${esc(o.name)}</div>
    <div class="card" style="display:inline-block;min-width:280px;text-align:left">
      <div>Punches landed: <b>${G.p.landed}</b> / ${G.p.thrown}</div>
      <div>XP earned: <b style="color:#7dd3fc">+${xp}</b></div>
      ${lv ? `<div style="color:#f2c94c;font-weight:bold;margin-top:4px">LEVEL UP! Now level ${f.level} · +${lv * POINTS_PER_LEVEL} stat points</div>` : ''}
      ${!r.win ? '<div class="muted" style="margin-top:4px">Tip: spend your points, or try weaving and countering.</div>' : ''}
    </div>
    <div style="margin-top:14px;display:flex;gap:10px;justify-content:center">
      <button class="btn" id="rematchBtn">Rematch</button><button class="btn gold" id="contBtn">Continue ▶</button>
    </div></div>`;
  const idx = G.oppIndex; G = null;
  $('contBtn').onclick = () => { renderHub(); show('hub'); };
  $('rematchBtn').onclick = () => startFight(idx);
  show('result');
}

/* ---------- Layout / loop ---------- */
function resize() {
  const vw = window.innerWidth, vh = window.innerHeight, s = Math.min(vw / W, vh / H);
  cv.style.width = Math.floor(W * s) + 'px'; cv.style.height = Math.floor(H * s) + 'px';
}
window.addEventListener('resize', resize);
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (current === 'fight') { update(dt); render(); }
  requestAnimationFrame(loop);
}

function setPaused(v) { if (!G) return; G.paused = v; $('pauseMenu').style.display = v ? 'flex' : 'none'; }
window.onAppPause = () => { if (current === 'fight' && G && G.phase !== 'end') setPaused(true); };
window.onAndroidBack = () => {
  if (current === 'fight') { if (G && G.phase !== 'end') setPaused(!G.paused); return true; }
  if (current === 'create' && save) { renderHub(); show('hub'); return true; }
  if (current === 'result') { renderHub(); show('hub'); return true; }
  return false;
};

function init() {
  loadSave();
  $('verTxt').textContent = 'v' + VERSION;
  drawTitle();
  $('startBtn').onclick = () => {
    audio();
    if (save) { renderHub(); show('hub'); }
    else { editing = false; draft = newFighterDraft(); renderCreate(); show('create'); }
  };
  document.querySelectorAll('.tb').forEach(b => {
    const k = b.dataset.k;
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('down'); try { b.setPointerCapture(e.pointerId); } catch (_) {} press(k); });
    const up = e => { b.classList.remove('down'); release(k); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
  });
  $('getup').addEventListener('pointerdown', e => {
    e.preventDefault(); if (!G || !G.count || !G.count.who.isPlayer) return;
    G.count.taps++; buzz(10); if (G.count.taps >= G.count.need) standUp(G.p);
  });
  $('pauseBtn').onclick = () => setPaused(true);
  $('resumeBtn').onclick = () => setPaused(false);
  $('quitBtn').onclick = () => { G = null; setPaused(false); renderHub(); show('hub'); };
  const keys = { a: 'left', d: 'right', s: 'guard', w: 'weave', j: 'jab', k: 'straight', l: 'hook', i: 'upper', u: 'body', ' ': 'special' };
  window.addEventListener('keydown', e => { const k = keys[e.key.toLowerCase()]; if (k && current === 'fight' && !e.repeat) { press(k); e.preventDefault(); } });
  window.addEventListener('keyup', e => { const k = keys[e.key.toLowerCase()]; if (k) release(k); });
  show('title');
  requestAnimationFrame(loop);
}
init();
