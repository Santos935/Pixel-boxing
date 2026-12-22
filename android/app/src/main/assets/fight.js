'use strict';
/* ================= Fight ================= */
const cv = $('cv'), ctx = cv.getContext('2d');
let SC = 3;
let G = null;

function fighterStats(f) {
  const b = BUILDS[f.build].stats, s = {};
  for (const k in b) s[k] = b[k] + ((f.spent || {})[k] || 0);
  return s;
}
function statsForLevel(build, stance, lvl) {
  const stats = Object.assign({}, BUILDS[build].stats);
  const pts = START_POINTS + POINTS_PER_LEVEL * (lvl - 1), w = STANCE_WEIGHTS[stance];
  for (let i = 0; i < pts; i++) stats[w[i % w.length]]++;
  return stats;
}
function oppData(o) {
  return { name: o.name, skin: o.skin, hairColor: o.hairColor, style: o.style, trunks: o.trunks, gloves: o.gloves, stance: o.stance, build: o.build,
    cos: o.cos, stats: statsForLevel(o.build, o.stance, o.lvl), level: o.lvl };
}
function rivalOpp() {
  const st = save.rival.stage, stance = RIVAL.counterStance[save.fighter.stance];
  return Object.assign({}, RIVAL, { id: 'rival', lvl: RIVAL.levels[st], stance, ai: RIVAL.ai[st], rival: true, tag: '' });
}
function techFor(f, slot) {
  const t = f.S.techs[slot]; return t && (f.data.level || 1) >= t.lvl ? t.id : null;
}

function makeFighter(data, isPlayer) {
  const st = data.stats, S = STANCES[data.stance];
  const maxHp = 80 + st.chn * 5, maxSta = 100 + st.sta * 8;
  return { data, S, isPlayer, x: isPlayer ? 118 : 202, dir: isPlayer ? 1 : -1, maxHp, hp: maxHp, maxSta, sta: maxSta,
    staRegen: 16 + st.sta * 1.6, dmgMul: (1 + st.pow * 0.06) * S.powMul, spdMul: 1 + st.spd * 0.035, defMul: 1 / (1 + st.def * 0.045),
    moveSpd: (52 + st.spd * 3) * S.moveMul, chin: st.chn, state: 'idle', t: 0, punch: null, hitDone: false, special: null, queue: [],
    meter: 0, counterWin: 0, stunDur: 0, blockT: 0, kd: 0, kdRound: 0, score: 0, landed: 0, thrown: 0, flash: 0, anim: Math.random() * 6,
    cd: [0, 0], chain: [], lastEnd: -9, hits: 0, lastHit: -9, bestCombo: 0, combosLanded: 0 };
}
function startPractice() {
  startFight(-1, false, true);
}
function startFight(i, isRival, practice) {
  audio();
  const f = save.fighter, pdata = Object.assign({}, f, { stats: fighterStats(f) });
  const opp = practice ? Object.assign({}, COACH, { id: 'coach', name: COACH.name, lvl: 1, ai: { react: 0.1, aggr: 0.3, weave: 0 }, tag: '' }) : isRival ? rivalOpp() : OPPONENTS[i];
  const cos = resolveCos(f);
  G = { oppIndex: i, rival: !!isRival, opp, p: makeFighter(pdata, true), c: makeFighter(oppData(opp), false), round: 1, time: ROUND_TIME, clock: 0,
    phase: 'intro', phaseT: 0, introLen: cos.entrance === 'ent_none' ? 1.6 : 2.8, entrance: cos.entrance,
    popups: [], sparks: [], fx: [], shake: 0, count: null, banner: 'ROUND 1', paused: false,
    ai: { timer: 0.8, move: 0, moveT: 0, reacted: false }, slow: 0, zoom: null, whiteT: 0 };
  if (practice) {
    G.practice = true; G.time = Infinity; G.c.maxHp = G.c.hp = 1e6; G.introLen = 1.2;
    G.tut = save.tutorialDone ? null : { step: 0, power: 0, slips: 0, counters: 0, special: 0, t: 0 };
    G.banner = G.tut ? 'TUTORIAL' : 'SPARRING';
  }
  resetInput();
  $('pauseMenu').style.display = 'none'; $('getup').style.display = 'none';
  setupTechButtons();
  setScene('fight'); sfx('bell');
}
function setupTechButtons() {
  [0, 1].forEach(s => {
    const id = techFor(G.p, s);
    document.querySelectorAll('[data-k=tech' + (s + 1) + ']').forEach(b => { b.style.display = id ? 'flex' : 'none'; if (id) { b.dataset.label = TECHS[id].short; b.textContent = TECHS[id].short; } });
  });
}
const other = f => f === G.p ? G.c : G.p;
const dist = () => Math.abs(G.c.x - G.p.x);

function popup(f, text, color, big) {
  const n = G.popups.filter(q => q.t < 0.6).length;
  G.popups.push({ x: clamp(f.x, 50, 270), y: GROUND - 84 - n * 10, text, color: color || '#fff', t: 0, big });
}
function sparks(x, y, n, col) { for (let i = 0; i < n; i++) G.sparks.push({ x, y, vx: rand(-70, 70), vy: rand(-90, 10), t: 0, col }); }

function moveFighter(f, dx) {
  f.x += dx;
  const p = G.p, c = G.c;
  if (c.x - p.x < GAP) { if (f === p) p.x = c.x - GAP; else c.x = p.x + GAP; }
  p.x = clamp(p.x, 26, 294 - GAP); c.x = clamp(c.x, 26 + GAP, 294);
  if (c.x - p.x < GAP) { if (f === p) p.x = c.x - GAP; else c.x = p.x + GAP; }
}
function canAct(f) { return f.state === 'idle' || f.state === 'block'; }

function startPunch(f, P) {
  const tired = f.sta < 15 ? 1.35 : 1, sc = tired / f.spdMul;
  let combo = null;
  if (PUNCHES[P.id]) {
    if (G.clock - f.lastEnd > 0.7) f.chain = [];
    f.chain.push(P.id); if (f.chain.length > 4) f.chain.shift();
    for (const c of COMBOS) {
      const n = c.seq.length; if (f.chain.length < n) continue;
      if (c.seq.every((id, k) => f.chain[f.chain.length - n + k] === id)) { combo = c; break; }
    }
  } else f.chain = [];
  const reach = P.range + f.S.range, d = dist();
  if (d > reach && d < reach + 14) moveFighter(f, f.dir * Math.min(10, d - reach + 2));
  f.punch = { def: P, s: P.start * sc, a: P.active, r: P.rec * sc, combo };
  f.state = 'punch'; f.t = 0; f.hitDone = false; f.sta = Math.max(0, f.sta - P.cost); f.thrown++;
}
const NEXT_IN_CHAIN = { jab: 'straight', straight: 'hook', hook: 'upper', upper: 'jab', body: 'hook' };
function smartPunch(f) {
  const d = dist(), last = f.chain[f.chain.length - 1], fresh = G.clock - f.lastEnd < 0.7 && last;
  if (f.counterWin > 0) return d <= PUNCHES.hook.range + f.S.range + 10 ? 'hook' : 'straight';
  let n = fresh ? (NEXT_IN_CHAIN[last] || 'jab') : 'jab';
  if ((n === 'hook' || n === 'upper') && d > PUNCHES[n].range + f.S.range + 12) n = 'straight';
  return n;
}
function smartPower(f) {
  const d = dist(), o = other(f), r = f.S.range;
  if (f.counterWin > 0) return d <= PUNCHES.upper.range + r + 10 ? 'upper' : 'straight';
  if (o.state === 'block') return 'body';
  if (d <= PUNCHES.upper.range + r + 4) return 'upper';
  if (d <= PUNCHES.hook.range + r + 8) return Math.random() < 0.5 ? 'hook' : 'body';
  return 'straight';
}
function doAction(f, a) {
  if (a === 'punch') { a = smartPunch(f); }
  else if (a === 'power') { a = smartPower(f); f.powerShot = true; }
  if (a === 'weave') { f.state = 'weave'; f.t = 0; f.sta -= 4; f.chain = []; return true; }
  if (a === 'special') { if (f.meter >= 100) { startSpecial(f); return true; } return false; }
  if (a === 'tech1' || a === 'tech2') return useTech(f, a === 'tech1' ? 0 : 1);
  if (a === 'jab2') { startPunch(f, JAB2); return true; }
  if (a === 'backstep') { moveFighter(f, -f.dir * 22); f.state = 'idle'; return true; }
  const P = PUNCHES[a]; if (!P) return false;
  startPunch(f, P); if (f.powerShot) { f.punch.power = true; f.powerShot = false; } return true;
}
function useTech(f, slot) {
  const id = techFor(f, slot); if (!id || f.cd[slot] > 0) return false;
  const T = TECHS[id]; f.cd[slot] = T.cd;
  popup(f, T.name.toUpperCase(), '#c4b5fd');
  if (T.kind === 'punch') { if (T.def.dash) moveFighter(f, f.dir * T.def.dash); startPunch(f, T.def); f.queue = (T.queue || []).slice(); }
  else { f.state = T.kind; f.t = 0; f.parryDur = T.dur; }
  return true;
}
function startSpecial(f) {
  const type = { 'Dempsey Roll': 'dempsey', 'Flicker Barrage': 'flicker', 'Cross Counter': 'cross', 'Gazelle Punch': 'gazelle' }[f.S.special];
  f.meter = 0; f.state = 'special'; f.t = 0; f.chain = [];
  f.special = { type, stage: 0, t: 0, n: 0, iv: type === 'dempsey' ? 175 / Math.sqrt(f.spdMul) : 125 / Math.sqrt(f.spdMul) };
  popup(f, f.S.special.toUpperCase() + '!', '#7dd3fc', true);
  if (f.isPlayer) buzz(30);
}
function endSpecial(f) { f.special = null; f.state = 'idle'; f.t = 0; }
function updateSpecial(f, dt) {
  const sp = f.special, o = other(f); sp.t += dt * 1000;
  if (sp.type === 'dempsey') {
    if (sp.stage === 0) { if (dist() > 42 && sp.t < 700) moveFighter(f, f.dir * 180 * dt); else { sp.stage = 1; sp.t = 0; } }
    else if (sp.t >= sp.iv) { sp.t -= sp.iv; sp.n++; resolveHit(f, o, { id: 'droll', dmg: 7, range: 54, target: 'head', guardBreak: true, cost: 0 }); moveFighter(f, f.dir * 2); if (sp.n >= 8 && f.special) endSpecial(f); }
  } else if (sp.type === 'flicker') {
    if (sp.stage === 0) { if (sp.t > 120) { sp.stage = 1; sp.t = 0; } }
    else if (sp.t >= sp.iv) { sp.t -= sp.iv; sp.n++; resolveHit(f, o, { id: 'flicker', dmg: 5.5, range: 88, target: 'head', cost: 0 }); if (sp.n >= 6 && f.special) endSpecial(f); }
  } else if (sp.type === 'cross') {
    if (sp.t > 1500) endSpecial(f);
  } else if (sp.type === 'gazelle') {
    if (sp.stage === 0 && sp.t > 230) { sp.stage = 1; sp.t = 0; }
    else if (sp.stage === 1) { if (dist() > 40 && sp.t < 400) moveFighter(f, f.dir * 210 * dt); else { sp.stage = 2; sp.t = 0; resolveHit(f, o, { id: 'gazelle', dmg: 24, range: 52, target: 'head', guardBreak: true, cost: 0 }); } }
    else if (sp.stage === 2 && sp.t > 380 && f.special) endSpecial(f);
  }
}

function resolveHit(att, def, pd, combo) {
  if (G.phase !== 'fight' || def.state === 'down') return;
  const d = dist(), range = pd.range + att.S.range;
  if (d > range + 2) return;
  if (def.state === 'special' && def.special && def.special.type === 'cross' && pd.target === 'head') {
    endSpecial(def); popup(def, 'CROSS COUNTER!', '#7dd3fc', true); if (def.isPlayer) { unlockAch('special'); if (G.tut) G.tut.special++; }
    if (att.state === 'special') att.special = null;
    applyDamage(def, att, 13 * def.dmgMul * def.S.counterMul * att.defMul, { heavy: true, stun: 520 });
    return;
  }
  if (def.state === 'parry') { popup(def, 'ROLLED!', '#c4b5fd'); def.counterWin = 0.8; def.meter = Math.min(100, def.meter + 8); att.sta = Math.max(0, att.sta - 5); sfx('block'); return; }
  if (def.state === 'pull' && pd.target === 'head') { popup(def, 'PULL!', '#c4b5fd'); def.state = 'idle'; def.counterWin = 0.8; def.queue = ['straight']; return; }
  const slipping = (def.state === 'weave' && def.t > 30 && def.t < def.S.weaveDur - 40) ||
    (def.state === 'special' && def.special && def.special.type === 'dempsey');
  if (slipping && pd.target === 'head') {
    popup(def, 'SLIP!', '#a7f3d0'); if (def.state === 'weave') { def.counterWin = 0.7 * (settings.difficulty === 'easy' ? 1.4 : 1); def.meter = Math.min(100, def.meter + 6); }
    if (def.isPlayer && G.tut) G.tut.slips++;
    return;
  }
  let dmg = pd.dmg * att.dmgMul, guardBreak = pd.guardBreak;
  if (['jab', 'straight', 'flicker', 'jab2', 'djab'].includes(pd.id)) dmg *= att.S.jabBonus;
  if (d < 46) dmg *= att.S.closeBonus;
  if (att.sta < 15) dmg *= 0.6;
  if (combo) { dmg *= combo.mul; if (combo.guardBreak) guardBreak = true; }
  const counter = (def.state === 'punch' && def.t < def.punch.s) || att.counterWin > 0 || (pd.checkHook && (def.state === 'punch' || def.state === 'special'));
  if (def.state === 'block') {
    let b = pd.target === 'body' ? def.S.block * 0.4 : def.S.block; if (guardBreak) b *= 0.5;
    dmg *= (1 - b) * def.defMul; def.sta = Math.max(0, def.sta - (pd.cost || 6) * 0.5); def.meter = Math.min(100, def.meter + 3);
    if (def.isPlayer) dmg *= G.practice ? 0 : D().taken;
    def.hp -= dmg; att.score += dmg; sfx('block'); sparks(def.x - def.dir * 2, GROUND - 60, 3, '#fff');
    if (def.isPlayer) popup(def, 'BLOCK', '#cbd5e1');
    if (combo) popup(att, combo.name + ' (blocked)', '#f2c94c');
    if (def.hp <= 0) knockdown(def, att);
    return;
  }
  if (counter) { dmg *= att.S.counterMul; att.counterWin = 0; popup(att, 'COUNTER!', '#f2c94c', true); att.meter = Math.min(100, att.meter + 10);
    if (att.isPlayer) { att.counters = (att.counters || 0) + 1; if (G.tut) G.tut.counters++; if (att.counters >= 5 && !G.practice) unlockAch('counter5'); } }
  if (combo) { popup(att, combo.name + '!', '#fb923c', true); att.meter = Math.min(100, att.meter + 6); att.combosLanded++;
    if (att.isPlayer) { unlockAch('combo'); if (combo.name === 'FULL HOUSE') unlockAch('fullhouse'); } }
  if (att.isPlayer) {
    if (att.punch && att.punch.power && G.tut) G.tut.power++;
    if (['droll', 'flicker', 'gazelle'].includes(pd.id)) { unlockAch('special'); if (G.tut) G.tut.special++; }
  }
  if (pd.staDrain) def.sta = Math.max(0, def.sta - pd.staDrain);
  applyDamage(att, def, dmg * def.defMul, { heavy: counter || !!combo || pd.dmg >= 11, body: pd.target === 'body', stun: counter ? 340 : 190 });
}
function applyDamage(att, def, dmg, o) {
  if (def.isPlayer) dmg *= G.practice ? 0 : D().taken;
  def.hp -= dmg; att.score += dmg; att.landed++; att.meter = Math.min(100, att.meter + 7);
  att.hits = G.clock - att.lastHit < 1.1 ? att.hits + 1 : 1; att.lastHit = G.clock; att.bestCombo = Math.max(att.bestCombo, att.hits);
  if (o.body) def.sta = Math.max(0, def.sta - 12);
  def.flash = 0.1; sfx(o.heavy ? 'heavy' : 'hit');
  sparks(def.x - def.dir * 6, GROUND - (o.body ? 42 : 60), o.heavy ? 12 : 6, o.heavy ? '#f2c94c' : '#fff');
  if (o.heavy) G.shake = 0.18;
  if (def.isPlayer) buzz(o.heavy ? 60 : 25);
  if (!(def.state === 'special' && def.special && def.special.type === 'dempsey')) {
    def.special = null; def.punch = null; def.queue = []; def.state = 'stun'; def.t = 0; def.stunDur = o.stun; def.chain = [];
  }
  moveFighter(def, def.dir * -(o.heavy ? 4 : 1));
  if (def.hp <= 0) knockdown(def, att);
}
function knockdown(f, att) {
  f.hp = 0; f.state = 'down'; f.kd++; f.kdRound++; f.special = null; f.punch = null; f.queue = [];
  att.state = 'idle'; att.special = null; att.punch = null; att.queue = []; att.kdGiven = (att.kdGiven || 0) + 1;
  G.phase = 'count'; G.phaseT = 0; G.shake = 0.3; G.slow = 1.0; G.whiteT = 0.12; G.zoom = { x: (f.x + att.x) / 2, y: GROUND - 30 }; f.flash = 0;
  G.count = { who: f, n: 0, t: -0.6, taps: 0 };
  popup(f, 'DOWN!', '#ef4444', true); sfx('heavy'); if (f.isPlayer) buzz(150);
  if (f.kdRound >= 3) { G.count.tko = true; return; }
  if (f.isPlayer) { G.count.need = Math.max(4, Math.round((10 + (f.kd - 1) * 7 - f.chin * 0.25) * D().getup)); $('getup').style.display = 'block'; }
  else { const ch = clamp(0.9 + f.chin * 0.01 - (f.kd - 1) * 0.28, 0.05, 0.97); G.count.upAt = Math.random() < ch ? Math.floor(rand(3, 9)) : 99; }
}
function standUp(f) {
  f.hp = f.maxHp * Math.max(0.2, 0.5 - 0.1 * (f.kd - 1)); f.sta = Math.max(f.sta, f.maxSta * 0.5);
  f.state = 'idle'; f.t = 0; G.phase = 'fight'; G.count = null; $('getup').style.display = 'none';
  popup(f, 'BACK UP!', '#a7f3d0');
}
function updateCount(dt) {
  const C = G.count, f = C.who, o = other(f);
  const target = f.isPlayer ? f.x + 80 : f.x - 80;
  if (Math.abs(o.x - target) > 2) moveFighter(o, Math.sign(target - o.x) * 60 * dt);
  C.t += dt;
  if (C.tko) { if (C.t > 1.5) endFight(!f.isPlayer, 'TKO'); return; }
  if (C.t >= 0.85) {
    C.t -= 0.85; C.n++; sfx('block');
    if (C.n >= 10) { $('getup').style.display = 'none'; endFight(!f.isPlayer, 'KO'); return; }
    if (!f.isPlayer && C.n >= C.upAt) standUp(f);
  }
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
  G.round++; G.time = ROUND_TIME; G.phase = 'intro'; G.phaseT = 0; G.introLen = 1.6; G.banner = 'ROUND ' + G.round; sfx('bell');
  for (const f of [G.p, G.c]) Object.assign(f, { hp: Math.min(f.maxHp, f.hp + f.maxHp * 0.25), sta: f.maxSta, kdRound: 0, state: 'idle', special: null, punch: null, counterWin: 0, queue: [], chain: [] });
  G.p.x = 118; G.c.x = 202;
}
function endFight(win, method) {
  if (G.phase === 'end') return;
  G.phase = 'end'; G.phaseT = 0; G.result = { win, method };
  G.banner = method === 'Decision' ? (win ? 'WIN BY DECISION' : 'LOSS BY DECISION') : (method === 'KO' ? 'K.O.!' : 'T.K.O.!');
  G.p.expr = win ? 'happy' : null; G.c.expr = win ? null : 'happy';
  $('getup').style.display = 'none';
}

/* ---------- AI ---------- */
function aiUpdate(dt) {
  const c = G.c, p = G.p, A = G.ai, d = dist(), base = G.opp.ai, dm = D();
  const prof = G.practice ? base : { react: Math.min(0.85, base.react * dm.react), aggr: Math.min(0.9, base.aggr * dm.aggr), weave: base.weave };
  if (G.tut) { tutAi(dt); return; }
  if (p.state === 'punch' && p.t < p.punch.s) {
    if (!A.reacted && d < p.punch.def.range + p.S.range + 12 && canAct(c)) {
      A.reacted = true;
      if (Math.random() < prof.react) {
        const t2 = techFor(c, 1), t1 = techFor(c, 0);
        if ((t1 === 'roll' || t2 === 'roll' || t2 === 'pull') && Math.random() < 0.3) { if (useTech(c, t2 === 'pull' && Math.random() < 0.5 ? 1 : 0)) return; }
        if (p.punch.def.target === 'head' && Math.random() < prof.weave) { c.state = 'weave'; c.t = 0; }
        else { c.state = 'block'; c.blockT = 0.45; }
      }
    }
  } else A.reacted = false;
  if (c.state === 'block') { c.blockT -= dt; if (c.blockT <= 0) c.state = 'idle'; }
  if (A.moveT > 0 && c.state === 'idle') { A.moveT -= dt; moveFighter(c, A.move * c.moveSpd * dt); }
  A.timer -= dt; if (A.timer > 0 || !canAct(c)) return;
  A.timer = rand(0.15, 0.4) * (1.3 - prof.aggr * 0.5);
  const pref = c.S.pref;
  if (c.counterWin > 0) { doAction(c, d < 46 ? 'hook' : 'straight'); return; }
  if (c.meter >= 100 && Math.random() < 0.45 && d < (c.S.special === 'Flicker Barrage' ? 88 : 116)) { c.state = 'idle'; startSpecial(c); return; }
  if (c.sta < 20) { A.move = 1; A.moveT = 0.3; if (Math.random() < 0.5) { c.state = 'block'; c.blockT = 0.5; } return; }
  if (d > pref + 10) { A.move = -1; A.moveT = rand(0.15, 0.35); if (Math.random() > prof.aggr) return; }
  else if (d < pref - 12 && c.data.stance === 'outboxer') { A.move = 1; A.moveT = 0.25; }
  if (Math.random() < prof.aggr) {
    c.state = 'idle';
    for (const s of [0, 1]) { const id = techFor(c, s); if (id && TECHS[id].kind === 'punch' && c.cd[s] <= 0 && TECHS[id].def.range + c.S.range >= d && Math.random() < 0.18) { useTech(c, s); return; } }
    const opts = Object.values(PUNCHES).filter(P => P.range + c.S.range >= d);
    if (!opts.length) return;
    let pk = pick(opts);
    const last = c.chain[c.chain.length - 1];
    if (G.clock - c.lastEnd < 0.6 && last === 'jab' && opts.includes(PUNCHES.straight) && Math.random() < 0.6) pk = PUNCHES.straight;
    else if (c.data.stance === 'outboxer' && opts.includes(PUNCHES.jab) && Math.random() < 0.5) pk = PUNCHES.jab;
    else if (c.data.stance === 'slugger' && Math.random() < 0.4) pk = opts.find(P => P.id === 'hook' || P.id === 'upper') || pk;
    doAction(c, pk.id);
  } else if (Math.random() < 0.35) { c.state = 'block'; c.blockT = rand(0.3, 0.7); }
}

/* ---------- Player ---------- */
function playerUpdate(dt) {
  const p = G.p, h = input.held, c = G.c;
  p.autoBlockT = Math.max(0, (p.autoBlockT || 0) - dt);
  if (settings.autoGuard && canAct(p) && !h.guard && !input.buffer) {
    const threat = (c.state === 'punch' && c.t < c.punch.s) || (c.state === 'special' && c.special && c.special.stage === 0);
    if (threat && !G.agDecided) { G.agDecided = true; if (Math.random() < D().autoBlock) p.autoBlockT = 0.45; }
    if (!threat) G.agDecided = false;
  }
  if (!canAct(p)) return;
  p.state = (h.guard || p.autoBlockT > 0) ? 'block' : 'idle';
  if (input.buffer && performance.now() - input.buffer.t < 260) {
    const k = input.buffer.k; input.buffer = null;
    if (doAction(p, k)) return;
  } else input.buffer = null;
  const mv = (h.right ? 1 : 0) - (h.left ? 1 : 0);
  if (mv) moveFighter(p, mv * p.moveSpd * (p.state === 'block' ? 0.5 : 1) * dt);
  else if (settings.controls === 'simple' && dist() > p.S.pref + 18 && p.state === 'idle') moveFighter(p, p.moveSpd * 0.6 * dt);
}
function updateFighter(f, dt) {
  const ms = dt * 1000; f.anim += dt; f.flash -= dt; f.counterWin = Math.max(0, f.counterWin - dt);
  f.cd[0] = Math.max(0, f.cd[0] - dt); f.cd[1] = Math.max(0, f.cd[1] - dt);
  if (f.state === 'down') return;
  if (f.state === 'idle' || f.state === 'block') f.sta = Math.min(f.maxSta, f.sta + f.staRegen * (f.state === 'block' ? 0.6 : 1) * dt);
  switch (f.state) {
    case 'punch': {
      f.t += ms; const P = f.punch;
      if (!f.hitDone && f.t >= P.s) { f.hitDone = true; resolveHit(f, other(f), P.def, P.combo); }
      if (f.state === 'punch' && f.t >= P.s + P.a + P.r) { f.state = 'idle'; f.punch = null; f.lastEnd = G.clock; }
      break;
    }
    case 'weave': f.t += ms; if (f.t >= f.S.weaveDur) f.state = 'idle'; break;
    case 'stun': f.t += ms; if (f.t >= f.stunDur) f.state = 'idle'; break;
    case 'parry': case 'pull': f.t += ms; if (f.t >= f.parryDur) f.state = 'idle'; break;
    case 'special': f.t += ms; updateSpecial(f, dt); break;
  }
  if (f.state === 'idle' && f.queue.length && G.phase === 'fight') doAction(f, f.queue.shift());
}
function updateFight(dt) {
  if (!G || G.paused) return;
  G.whiteT = Math.max(0, G.whiteT - dt);
  if (G.slow > 0) { G.slow -= dt; dt *= 0.3; }
  G.phaseT += dt; G.shake = Math.max(0, G.shake - dt);
  for (const pp of G.popups) pp.t += dt; G.popups = G.popups.filter(pp => pp.t < 1);
  for (const s of G.sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 220 * dt; } G.sparks = G.sparks.filter(s => s.t < 0.45);
  for (const s of G.fx) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += (s.g || 0) * dt; } G.fx = G.fx.filter(s => s.t < s.life);
  G.p.anim += dt; G.c.anim += dt;
  switch (G.phase) {
    case 'intro':
      if (G.round === 1) entranceFx(dt);
      if (G.phaseT > G.introLen) { G.phase = 'fight'; G.banner = null; }
      break;
    case 'fight':
      G.time -= dt; G.clock += dt;
      if (G.tut) { tutUpdate(dt); if (!G) return; }
      playerUpdate(dt); aiUpdate(dt);
      updateFighter(G.p, dt); if (G.phase === 'fight') updateFighter(G.c, dt);
      if (G.phase === 'fight' && G.time <= 0) { G.time = 0; endRound(); }
      break;
    case 'count': G.p.flash -= dt; G.c.flash -= dt; updateCount(dt); break;
    case 'break': if (G.phaseT > 3) nextRound(); break;
    case 'end': if (G.phaseT > 2.6) showResult(); break;
  }
}
function entranceFx(dt) {
  const e = G.entrance, x = G.p.x;
  if (e === 'ent_smoke' && Math.random() < 0.7) G.fx.push({ x: x + rand(-30, 30), y: GROUND - 2, vx: rand(-10, 10), vy: rand(-18, -6), t: 0, life: 1.6, col: 'rgba(220,220,230,.35)', s: Math.floor(rand(4, 9)) });
  if (e === 'ent_fire' && Math.random() < 0.08) {
    const cx = x + rand(-50, 50), cy = rand(30, 70), col = pick(['#f2c94c', '#ef4444', '#38bdf8', '#a3e635', '#f472b6']); sfx('block');
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; G.fx.push({ x: cx, y: cy, vx: Math.cos(a) * 45, vy: Math.sin(a) * 45, g: 40, t: 0, life: 0.9, col, s: 2 }); }
  }
}

/* ---------- Render ---------- */
let ringBg = null;
function makeRingBg() {
  ringBg = document.createElement('canvas'); ringBg.width = W; ringBg.height = H; const x = ringBg.getContext('2d');
  x.fillStyle = '#140f22'; x.fillRect(0, 0, W, H);
  for (let r = 0; r < 5; r++) for (let i = 0; i < 48; i++) {
    const hx = i * 6.8 + (r % 2) * 3 + rand(-1, 1), hy = 10 + r * 13 + rand(-1, 1), lum = 0.22 + r * 0.06;
    x.fillStyle = shade(pick(SKINS), lum); x.fillRect(Math.round(hx), Math.round(hy), 5, 5);
    x.fillStyle = shade(pick(COLORS), lum * 0.8); x.fillRect(Math.round(hx) - 1, Math.round(hy) + 5, 7, 6);
  }
  const grad = x.createRadialGradient(160, 40, 10, 160, 60, 170); grad.addColorStop(0, 'rgba(255,240,200,.10)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = grad; x.fillRect(0, 0, W, H);
  x.fillStyle = '#7a1414'; x.fillRect(0, 104, W, 16); x.fillStyle = '#5c0f0f'; x.fillRect(0, 118, W, 2);
  x.fillStyle = '#f2c94c'; x.font = 'bold 8px monospace'; x.textAlign = 'center'; x.fillText('★ PIXEL BOXING ★', 160, 115);
  x.fillStyle = '#4a6f94'; x.fillRect(0, 120, W, H - 120); x.fillStyle = '#56809f'; x.fillRect(30, 126, 260, 44);
  for (let i = 0; i < 12; i++) { x.fillStyle = 'rgba(0,0,0,.06)'; x.fillRect(0, 120 + i * 5, W, 1); }
  x.fillStyle = '#b8b8c8'; x.fillRect(8, 52, 6, 70); x.fillRect(306, 52, 6, 70);
  ['#d62828', '#f4f1ea', '#1d4ed8'].forEach((c, i) => { x.fillStyle = c; x.fillRect(14, 62 + i * 14, 292, 2); x.fillRect(6, 60 + i * 14, 10, 6); x.fillRect(304, 60 + i * 14, 10, 6); });
}
function bar(x, y, w, h, v, col, right) {
  ctx.fillStyle = '#000'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2); ctx.fillStyle = '#3a1020'; ctx.fillRect(x, y, w, h);
  const vw = Math.round(w * clamp(v, 0, 1)); ctx.fillStyle = col; ctx.fillRect(right ? x + w - vw : x, y, vw, h);
}
function text(t, x, y, size, col, align) { if (isHD()) return textHD(t, x, y, size, col, align); ctx.font = `bold ${size}px "Courier New",monospace`; ctx.textAlign = align || 'left'; ctx.fillStyle = '#000'; ctx.fillText(t, x + 0.7, y + 0.7); ctx.fillStyle = col; ctx.fillText(t, x, y); }
function renderFight() {
  if (!G) return;
  if (isHD()) return renderFightHD();
  renderFightPixel();
}
function renderFightPixel() {
  ctx.setTransform(SC, 0, 0, SC, 0, 0); ctx.imageSmoothingEnabled = false;
  if (G.slow > 0 && G.zoom) { const z = 1 + 0.22 * Math.min(1, G.slow * 2); ctx.setTransform(SC * z, 0, 0, SC * z, SC * G.zoom.x * (1 - z), SC * G.zoom.y * (1 - z)); }
  if (G.shake > 0) ctx.translate(Math.round(rand(-2, 2)), Math.round(rand(-2, 2)));
  if (!ringBg) makeRingBg(); ctx.drawImage(ringBg, 0, 0);
  const intro = G.phase === 'intro' && G.round === 1;
  if (intro && G.entrance === 'ent_spot') {
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,245,200,.18)'; ctx.beginPath(); ctx.moveTo(G.p.x - 8, 0); ctx.lineTo(G.p.x + 8, 0); ctx.lineTo(G.p.x + 34, GROUND); ctx.lineTo(G.p.x - 34, GROUND); ctx.fill();
  }
  const order = (G.c.state === 'punch' || G.c.state === 'special') ? [G.p, G.c] : [G.c, G.p];
  for (const f of order) drawBoxer(ctx, f);
  for (const s of G.fx) { ctx.fillStyle = s.col; ctx.fillRect(Math.round(s.x), Math.round(s.y), s.s, s.s); }
  for (const s of G.sparks) { ctx.fillStyle = s.col; ctx.fillRect(Math.round(s.x), Math.round(s.y), 2, 2); }
  ctx.fillStyle = 'rgba(214,40,40,.85)'; ctx.fillRect(0, 170, W, 2);
  ctx.setTransform(SC, 0, 0, SC, 0, 0);
  if (G.whiteT > 0) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(0, 0, W, H); }
  if (G.slow > 0) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(0, 0, W, 8); ctx.fillRect(0, H - 8, W, 8); }
  const p = G.p, c = G.c;
  text(p.data.name, 6, 9, 7, '#fff'); text((G.rival ? '⚡ ' : '') + c.data.name, 314, 9, 7, G.rival ? '#c4b5fd' : '#fff', 'right');
  bar(6, 12, 120, 6, p.hp / p.maxHp, p.hp / p.maxHp > 0.3 ? '#4ade80' : '#ef4444');
  bar(194, 12, 120, 6, c.hp / c.maxHp, c.hp / c.maxHp > 0.3 ? '#4ade80' : '#ef4444', true);
  bar(6, 21, 90, 3, p.sta / p.maxSta, '#f2c94c'); bar(224, 21, 90, 3, c.sta / c.maxSta, '#f2c94c', true);
  const blink = Math.floor(performance.now() / 150) % 2;
  bar(6, 27, 60, 3, p.meter / 100, p.meter >= 100 && blink ? '#fff' : '#38bdf8'); bar(254, 27, 60, 3, c.meter / 100, '#38bdf8', true);
  text('SP', 68, 31, 5, '#7dd3fc'); text('SP', 252, 31, 5, '#7dd3fc', 'right');
  for (let i = 0; i < p.kdRound; i++) { ctx.fillStyle = '#ef4444'; ctx.fillRect(100 + i * 6, 20, 4, 4); }
  if (p.hits >= 3 && G.clock - p.lastHit < 1.1) text(p.hits + ' HITS!', 6, 42, 8, '#fb923c');
  const tm = Math.ceil(Math.max(0, G.time));
  text(G.practice ? 'PRACTICE' : 'R' + G.round, 160, 9, 7, '#f2c94c', 'center'); text(G.practice ? '∞' : tm + '', 160, 20, 10, tm <= 10 ? '#ef4444' : '#fff', 'center');
  if (G.phase === 'fight') {
    const bl = Math.floor(performance.now() / 220) % 2, simple = settings.controls === 'simple';
    if (p.counterWin > 0) text('COUNTER NOW! → ' + (simple ? 'PUNCH' : 'PUNCH'), p.x, GROUND - 96, 8, bl ? '#f2c94c' : '#fff', 'center');
    else if (p.meter >= 100 && !G.tut) text('SPECIAL READY!', 160, 40, 8, bl ? '#38bdf8' : '#fff', 'center');
    else if (p.sta < 20) text('TIRED — step back to rest', 160, 40, 6, '#fbbf24', 'center');
  }
  if (G.tut) renderTut();
  for (const pp of G.popups) { ctx.globalAlpha = clamp((1 - pp.t) * 1.5, 0, 1); text(pp.text, pp.x, pp.y - pp.t * 18, pp.big ? 9 : 7, pp.color, 'center'); ctx.globalAlpha = 1; }
  if (G.count && G.count.n > 0 && !G.count.tko) text(String(G.count.n), 160, 74, 30, '#fff', 'center');
  if (G.count && G.count.who.isPlayer && !G.count.tko) bar(110, 86, 100, 6, G.count.taps / G.count.need, '#4ade80');
  if (G.banner) text(G.banner, 160, 66, G.banner.length > 12 ? 13 : 22, '#f2c94c', 'center');
  if (G.phase === 'intro' && G.phaseT > G.introLen - 0.7) text('FIGHT!', 160, 90, 18, '#fff', 'center');
  updateFightButtons(p);
}
function updateFightButtons(p) {
  document.querySelectorAll('.tb.sp').forEach(b => b.classList.toggle('ready', p.meter >= 100));
  [0, 1].forEach(s => document.querySelectorAll('[data-k=tech' + (s + 1) + ']').forEach(b => { if (b.style.display === 'none') return; const cd = p.cd[s];
    b.classList.toggle('cool', cd > 0); const t = cd > 0 ? Math.ceil(cd) + 's' : b.dataset.label; if (b.textContent !== t) b.textContent = t; }));
}

/* ---------- Tutorial with Coach Abe ---------- */
function tutSteps() {
  const s = settings.controls === 'simple';
  return [
    { msg: s ? 'Tap PUNCH a few times — it chains combos for you!' : 'Tap JAB, then STRAIGHT, then HOOK for a combo!', done: t => G.p.combosLanded >= 1 || G.p.landed >= 4 },
    { msg: s ? 'Nice! Now tap POWER for a heavy shot.' : 'Nice! Try an UPPER or a BODY shot.', done: t => t.power >= 1 || (!s && G.p.landed >= 6) },
    { msg: 'Coach will swing at you. Tap DODGE right before it lands!', done: t => t.slips >= 1 },
    { msg: 'After a dodge, PUNCH right away for a COUNTER!', done: t => t.counters >= 1 },
    { msg: 'Your SPECIAL meter is full. Tap SPECIAL!', enter: () => { G.p.meter = 100; }, done: t => t.special >= 1 || (G.p.state === 'special') },
    { msg: 'That\'s the basics! You\'re ready to fight.', done: t => t.t > 2.5 },
  ];
}
function tutUpdate(dt) {
  const t = G.tut, steps = tutSteps(), st = steps[t.step]; t.t += dt;
  G.c.hp = G.c.maxHp; G.p.hp = G.p.maxHp;
  if (st.done(t)) {
    t.step++; t.t = 0; sfx('coin');
    if (t.step >= steps.length) { G.tut = null; save.tutorialDone = true; writeSave(); unlockAch('tutorial'); G.result = null; quitPractice(true); return; }
    if (steps[t.step].enter) steps[t.step].enter();
    if (t.step === 3) { t.counters = 0; }
  }
}
function tutAi(dt) {
  const c = G.c, d = dist(), step = G.tut.step;
  if (c.state === 'block') { c.blockT -= dt; if (c.blockT <= 0) c.state = 'idle'; }
  if (d > 48 && c.state === 'idle') moveFighter(c, -c.moveSpd * 0.6 * dt);
  G.ai.timer -= dt;
  if ((step === 2 || step === 3) && G.ai.timer <= 0 && canAct(c) && G.p.counterWin <= 0) {
    G.ai.timer = 2.2; c.state = 'idle';
    const P = Object.assign({}, PUNCHES.jab, { start: 520, dmg: 0 }); startPunch(c, P); popup(c, 'HERE IT COMES!', '#fbbf24');
  }
}
function renderTut() {
  const steps = tutSteps(), st = steps[G.tut.step]; if (!st) return;
  ctx.fillStyle = 'rgba(10,8,20,.8)'; ctx.fillRect(40, 34, 240, 18);
  ctx.fillStyle = '#f2c94c'; ctx.fillRect(40, 34, 240 * (G.tut.step / steps.length), 2);
  text('COACH: ' + st.msg, 160, 46, 6, '#fff', 'center');
}
function quitPractice(finished) {
  G = null; setPaused(false);
  if (finished) {
    $('panel').innerHTML = `<div style="text-align:center;padding-top:8vh"><h1 style="color:#f2c94c">TUTORIAL COMPLETE!</h1>
      <p>Coach Abe: "Not bad, kid. Now go win some real fights."</p>
      <p class="muted">Practice with Coach anytime from the Ring — you can't get hurt there.</p>
      <button class="btn gold" id="tutDone">Back to gym ▶</button></div>`;
    $('tutDone').onclick = () => enterGym(); setScene('panel');
  } else enterGym();
}
