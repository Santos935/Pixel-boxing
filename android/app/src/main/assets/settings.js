'use strict';
/* ================= Settings, music, trophies, daily bonus ================= */
const SETTINGS_KEY = 'pixelboxing_settings';
const SETTINGS_DEFAULT = { art: 'hd', controls: 'simple', size: 'large', difficulty: 'normal', autoGuard: true, music: true, sound: true, vibe: true };
let settings = Object.assign({}, SETTINGS_DEFAULT);
try { Object.assign(settings, JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}); } catch (e) {}
function saveSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) {} applySettings(); }

const DIFF = {
  easy: { name: 'Easy', react: 0.55, aggr: 0.8, taken: 0.7, getup: 0.5, reward: 1, autoBlock: 0.85, desc: 'Opponents are slower to react and hit softer. Getting up is easier.' },
  normal: { name: 'Normal', react: 1, aggr: 1, taken: 1, getup: 1, reward: 1, autoBlock: 0.6, desc: 'The way the game is meant to be played.' },
  hard: { name: 'Hard', react: 1.3, aggr: 1.1, taken: 1.25, getup: 1.3, reward: 1.25, autoBlock: 0.4, desc: 'Sharper opponents who hit harder. +25% XP and coins.' },
};
const D = () => DIFF[settings.difficulty] || DIFF.normal;
const SIZES = { normal: [58, 80], large: [68, 96], huge: [80, 112] };

function applySettings() {
  document.body.classList.toggle('hd', isHD());
  hdSC = 0; if (typeof styleButtons === 'function') styleButtons();
  if (scene === 'fight' || scene === 'gym' || scene === 'train') resize();
  if (scene === 'title') drawTitle();
  const [s, S] = SIZES[settings.size] || SIZES.large;
  document.documentElement.style.setProperty('--s', s + 'px');
  document.documentElement.style.setProperty('--S', S + 'px');
  const simple = settings.controls === 'simple';
  const sc = $('simpleCtl'), cc = $('classicCtl');
  if (sc) { sc.style.display = simple ? 'block' : 'none'; cc.style.display = simple ? 'none' : 'block'; }
  document.querySelectorAll('.guardSimple').forEach(b => b.style.display = settings.autoGuard ? 'none' : 'flex');
  if (!settings.music) Music.stop(); else Music.play(Music.want);
}

/* ---------- Toasts ---------- */
const toastQ = [];
let toastBusy = false;
function toast(html) { toastQ.push(html); if (!toastBusy) nextToast(); }
function nextToast() {
  if (scene === 'fight' && G && G.phase !== 'end') { toastBusy = true; setTimeout(nextToast, 800); return; }
  const html = toastQ.shift(); if (!html) { toastBusy = false; return; }
  toastBusy = true; const el = $('toast'); el.innerHTML = html; el.classList.add('on');
  setTimeout(() => { el.classList.remove('on'); setTimeout(nextToast, 350); }, 2600);
}

/* ---------- Trophies ---------- */
const ACHIEVEMENTS = [
  { id: 'tutorial', name: 'Student', desc: 'Finish Coach Abe\'s tutorial', coins: 50 },
  { id: 'first_win', name: 'First Victory', desc: 'Win a fight', coins: 50 },
  { id: 'first_ko', name: 'Knockout Artist', desc: 'Win by KO', coins: 75 },
  { id: 'combo', name: 'Combo Starter', desc: 'Land any combo', coins: 30 },
  { id: 'fullhouse', name: 'Full House', desc: 'Land the FULL HOUSE combo', coins: 100 },
  { id: 'counter5', name: 'Counter King', desc: 'Land 5 counters in one fight', coins: 100 },
  { id: 'special', name: 'Signature Move', desc: 'Land your special', coins: 40 },
  { id: 'shopper', name: 'Fresh Fit', desc: 'Buy something in the shop', coins: 30 },
  { id: 'rope20', name: 'Light Feet', desc: 'Do 20 jumps on the jump rope', coins: 60 },
  { id: 'heavy30', name: 'Heavy Hands', desc: 'Score 30+ on the heavy bag', coins: 60 },
  { id: 'lvl5', name: 'Rising Star', desc: 'Reach level 5', coins: 75 },
  { id: 'lvl10', name: 'Contender', desc: 'Reach level 10', coins: 150 },
  { id: 'rival1', name: 'Rivalry Begins', desc: 'Beat your rival', coins: 100 },
  { id: 'champ', name: 'Champion', desc: 'Beat the champion', coins: 500 },
];
function unlockAch(id) {
  if (!save || !save.ach || save.ach[id]) return;
  const a = ACHIEVEMENTS.find(x => x.id === id); if (!a) return;
  save.ach[id] = Date.now(); save.coins += a.coins; writeSave();
  sfx('coin'); toast(`🏆 <b>${a.name}</b><br><small>${a.desc} · +${a.coins} ◉</small>`);
}

/* ---------- Daily bonus ---------- */
function checkDaily() {
  if (!save) return;
  const today = new Date().toDateString(), y = new Date(Date.now() - 864e5).toDateString();
  const dl = save.daily || { last: null, streak: 0 };
  if (dl.last === today) return;
  dl.streak = dl.last === y ? Math.min(7, dl.streak + 1) : 1; dl.last = today; save.daily = dl;
  const coins = 50 + 25 * dl.streak; save.coins += coins; writeSave();
  setTimeout(() => { sfx('coin'); toast(`📅 <b>Daily bonus — day ${dl.streak}</b><br><small>+${coins} ◉ coins · come back tomorrow for more!</small>`); }, 500);
}

/* ---------- Music (original chiptune loops) ---------- */
const Music = {
  want: null, cur: null, timer: null, step: 0, next: 0,
  songs: {
    gym: { bpm: 108, bass: [48, 0, 48, 0, 55, 0, 48, 0, 45, 0, 45, 0, 52, 0, 43, 0],
      lead: [72, 0, 76, 0, 79, 0, 76, 0, 74, 0, 72, 0, 69, 0, 0, 0, 72, 0, 76, 0, 79, 0, 81, 0, 79, 0, 76, 0, 74, 0, 0, 0], kick: false },
    fight: { bpm: 150, bass: [45, 45, 57, 45, 45, 45, 57, 45, 43, 43, 55, 43, 41, 41, 53, 41],
      lead: [69, 0, 72, 0, 76, 0, 74, 72, 69, 0, 0, 0, 67, 0, 69, 0, 69, 0, 72, 0, 76, 0, 79, 77, 76, 0, 74, 0, 72, 0, 71, 0], kick: true },
  },
  play(name) {
    this.want = name;
    if (!settings.music || !AC || !name) { this.stop(); return; }
    if (this.cur === name) return;
    this.stop(); this.cur = name; this.step = 0; this.next = AC.currentTime + 0.05;
    this.timer = setInterval(() => this.tick(), 60);
  },
  stop() { if (this.timer) clearInterval(this.timer); this.timer = null; this.cur = null; },
  tick() {
    const s = this.songs[this.cur]; if (!s || !AC) return;
    const spb = 60 / s.bpm / 2;
    while (this.next < AC.currentTime + 0.25) {
      const b = s.bass[this.step % s.bass.length], l = s.lead[this.step % s.lead.length];
      tone(b, 'triangle', 0.07, spb * 0.9, this.next);
      tone(l, 'square', 0.022, spb * 0.85, this.next);
      if (s.kick && this.step % 2 === 0) kick(this.next);
      this.next += spb; this.step++;
    }
  },
};
function tone(m, type, vol, dur, t) {
  if (!m) return;
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = 440 * Math.pow(2, (m - 69) / 12);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.02);
}
function kick(t) {
  const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
  g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + 0.16);
}

/* ---------- Settings screen ---------- */
let settingsBack = null;
function renderSettings(back) {
  if (back) settingsBack = back;
  const seg = (key, opts) => `<div class="opts">${opts.map(([v, l]) => `<button class="opt seg ${settings[key] === v ? 'sel' : ''}" data-s="${key}" data-v="${v}">${l}</button>`).join('')}</div>`;
  const el = $('panel');
  el.innerHTML = `<div class="row" style="justify-content:space-between;align-items:center;margin-bottom:8px"><h1>⚙ SETTINGS</h1><button class="btn gold" id="setDone">DONE</button></div>
  <div class="row">
    <div class="col">
      <div class="card"><h2>ART STYLE</h2>${seg('art', [['hd', '<b>Cinematic</b>Realistic fighters, grand arena, moving camera'], ['pixel', '<b>Pixel</b>The classic blocky look']])}</div>
      <div class="card"><h2>CONTROLS</h2>${seg('controls', [['simple', '<b>Simple</b>Big PUNCH & POWER buttons that pick the right punch and chain combos for you'], ['classic', '<b>Classic</b>A button for every punch']])}</div>
      <div class="card"><h2>BUTTON SIZE</h2>${seg('size', [['normal', 'Normal'], ['large', 'Large'], ['huge', 'Huge']])}</div>
      <div class="card"><h2>AUTO-GUARD</h2>${seg('autoGuard', [[true, '<b>On</b>Your fighter blocks by itself when you\'re not attacking'], [false, '<b>Off</b>Block with the GUARD button']])}</div>
    </div>
    <div class="col">
      <div class="card"><h2>DIFFICULTY</h2>${seg('difficulty', Object.entries(DIFF).map(([k, d]) => [k, `<b>${d.name}</b>${d.desc}`]))}</div>
      <div class="card"><h2>SOUND</h2>${seg('music', [[true, 'Music on'], [false, 'Music off']])}${seg('sound', [[true, 'Sound FX on'], [false, 'Sound FX off']])}${seg('vibe', [[true, 'Vibration on'], [false, 'Vibration off']])}</div>
    </div>
  </div>`;
  el.querySelectorAll('[data-s]').forEach(b => b.onclick = () => {
    const k = b.dataset.s, v = b.dataset.v; settings[k] = v === 'true' ? true : v === 'false' ? false : v; audio(); saveSettings();
    const s = el.scrollTop; renderSettings(); el.scrollTop = s;
  });
  $('setDone').onclick = () => { const b = settingsBack; settingsBack = null; if (b) b(); };
  setScene('panel');
}
