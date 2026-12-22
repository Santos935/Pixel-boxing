'use strict';
/* ================= Training mini-games ================= */
let T = null;
const TRAIN_INFO = {
  heavy: { name: 'HEAVY BAG', how: 'Tap PUNCH when the marker is in the green. Gold = perfect.', btns: [['punch', 'PUNCH']] },
  speed: { name: 'SPEED BAG', how: 'Tap LEFT or RIGHT when a note reaches the line.', btns: [['L', 'LEFT'], ['R', 'RIGHT']] },
  rope: { name: 'JUMP ROPE', how: 'Tap JUMP as the rope swings under your feet. 3 trips and you\'re done.', btns: [['jump', 'JUMP']] },
};

function startTraining(type) {
  audio();
  const me = mkDummy(save.fighter, 1, type === 'rope' ? 160 : 132, 166); me.data = save.fighter;
  T = { type, t: 0, phase: 'ready', phaseT: 0, score: 0, combo: 0, maxCombo: 0, popups: [], me, hits: 0, misses: 0 };
  if (type === 'heavy') Object.assign(T, { swings: 0, total: 12, speed: 3.2, cur: 0, bagA: 0, bagV: 0, punchSide: 0 });
  if (type === 'speed') Object.assign(T, { notes: [], spawnT: 0, interval: 0.6, dur: 22, bagW: 0, side: 0 });
  if (type === 'rope') Object.assign(T, { theta: 0, rate: 4.2, jumps: 0, jumpT: -1, trip: 0, maxJumps: 40 });
  const ctl = $('ctlTrain');
  ctl.innerHTML = TRAIN_INFO[type].btns.map(([k, l]) => `<button class="tb big" data-train="${k}">${l}</button>`).join('');
  ctl.querySelectorAll('[data-train]').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('down'); trainPress(b.dataset.train); setTimeout(() => b.classList.remove('down'), 90); }));
  setScene('train');
}
function tPopup(text, col, x, y) { T.popups.push({ text, col, x: x || 160, y: y || 70, t: 0 }); }

function trainPress(k) {
  if (!T || T.phase !== 'play') return;
  const me = T.me;
  if (T.type === 'heavy' && k === 'punch') {
    const off = Math.abs(T.cur - 0.5);
    let pts = 0, txt = 'MISS', col = '#ef4444';
    if (off < 0.045) { pts = 3; txt = 'PERFECT!'; col = '#f2c94c'; } else if (off < 0.13) { pts = 1; txt = 'GOOD'; col = '#4ade80'; }
    T.combo = pts ? T.combo + 1 : 0; T.maxCombo = Math.max(T.maxCombo, T.combo);
    T.score += pts; T.swings++; T.speed += 0.28;
    T.punchSide ^= 1;
    me.state = 'punch'; me.punch = { def: T.punchSide ? PUNCHES.straight : PUNCHES.hook, s: 50, a: 90, r: 160 }; me.t = 0; me.expr = 'angry';
    T.bagV += pts === 3 ? 3.2 : pts ? 2 : 0.8; sfx(pts === 3 ? 'heavy' : 'hit'); if (pts === 3) buzz(30);
    tPopup(txt, col, 230, 76);
    if (T.swings >= T.total) finishTraining();
  }
  if (T.type === 'speed' && (k === 'L' || k === 'R')) {
    let best = null;
    for (const n of T.notes) if (!n.done && n.lane === k) { const dt = Math.abs(n.time - T.t); if (dt < 0.16 && (!best || dt < best.dt)) best = { n, dt }; }
    T.side ^= 1; me.pose = T.side ? { lead: [24, -72] } : { rear: [20, -72] }; me.poseT = 0.12; T.bagW = 1;
    if (best) {
      best.n.done = true; const perfect = best.dt < 0.06; T.combo++; T.maxCombo = Math.max(T.maxCombo, T.combo);
      T.score += (perfect ? 2 : 1) + Math.floor(T.combo / 10); T.hits++; sfx('block');
      tPopup(perfect ? 'PERFECT' : 'GOOD', perfect ? '#f2c94c' : '#4ade80', 70, 70);
    } else { T.combo = 0; T.misses++; tPopup('MISS', '#ef4444', 70, 70); }
  }
  if (T.type === 'rope' && k === 'jump' && T.jumpT < 0 && T.trip <= 0) { T.jumpT = 0; }
}
function finishTraining() {
  T.phase = 'done'; T.phaseT = 0;
  const f = save.fighter, sc = 1 + 0.12 * (f.level - 1);
  let xp, coins, label;
  if (T.type === 'heavy') { xp = (10 + T.score * 1.4) * sc; coins = 5 + T.score * 0.8; label = `${T.score} / ${T.total * 3} points`; }
  if (T.type === 'speed') { xp = (10 + T.score * 0.7) * sc; coins = 5 + T.score * 0.45; label = `${T.score} points · ${T.hits} hits`; }
  if (T.type === 'rope') { xp = (10 + T.jumps * 1.3) * sc; coins = 5 + T.jumps * 0.9; label = `${T.jumps} jumps`; }
  xp = Math.round(xp); coins = Math.round(coins);
  const best = save.best[T.type] || 0, val = T.type === 'rope' ? T.jumps : T.score, isBest = val > best;
  if (isBest) save.best[T.type] = val;
  if (T.type === 'rope' && T.jumps >= 20) unlockAch('rope20');
  if (T.type === 'heavy' && T.score >= 30) unlockAch('heavy30');
  const lv = grantRewards(xp, coins);
  T.result = { xp, coins, label, isBest, lv };
  setTimeout(showTrainResult, 900);
}
function showTrainResult() {
  if (!T) return;
  const r = T.result, type = T.type, f = save.fighter;
  $('panel').innerHTML = `<div style="text-align:center;padding-top:5vh">
    <h1 style="color:#f2c94c">${TRAIN_INFO[type].name} DONE!</h1>
    <div style="margin:8px 0 12px;font-size:16px">${r.label}${r.isBest ? ' <span class="pill">NEW BEST</span>' : ''}</div>
    <div class="card" style="display:inline-block;min-width:260px;text-align:left">
      <div>XP: <b style="color:#7dd3fc">+${r.xp}</b></div>
      <div>Coins: <b style="color:#f2c94c">+${r.coins} ◉</b></div>
      ${T.maxCombo >= 3 ? `<div>Best streak: <b>${T.maxCombo}</b></div>` : ''}
      ${r.lv ? `<div style="color:#f2c94c;font-weight:bold;margin-top:4px">LEVEL UP! Now level ${f.level} · +${r.lv * POINTS_PER_LEVEL} stat points</div>` : ''}
    </div>
    <div style="margin-top:14px;display:flex;gap:10px;justify-content:center">
      <button class="btn" id="againBtn">Again</button><button class="btn gold" id="gymBtn">Back to gym ▶</button>
    </div></div>`;
  $('againBtn').onclick = () => startTraining(type);
  $('gymBtn').onclick = () => { T = null; enterGym(); };
  setScene('panel');
}

function updateTrain(dt) {
  if (!T) return;
  T.phaseT += dt; const me = T.me; me.anim += dt;
  for (const p of T.popups) p.t += dt; T.popups = T.popups.filter(p => p.t < 0.8);
  if (me.state === 'punch') { me.t += dt * 1000; if (me.t > me.punch.s + me.punch.a + me.punch.r) { me.state = 'idle'; me.expr = 'focus'; } }
  if (me.poseT !== undefined) { me.poseT -= dt; if (me.poseT <= 0) { me.pose = null; me.poseT = undefined; } }
  if (T.phase === 'ready') { if (T.phaseT > 2.2) { T.phase = 'play'; T.phaseT = 0; sfx('bell'); me.expr = 'focus'; } return; }
  if (T.phase !== 'play') return;
  T.t += dt;
  if (T.type === 'heavy') {
    T.cur = 0.5 + 0.5 * Math.sin(T.t * T.speed);
    T.bagV += (-T.bagA * 18 - T.bagV * 2.2) * dt; T.bagA += T.bagV * dt;
  }
  if (T.type === 'speed') {
    T.bagW = Math.max(0, T.bagW - dt * 5);
    T.spawnT -= dt;
    if (T.spawnT <= 0 && T.t < T.dur - 1.5) { T.notes.push({ lane: Math.random() < 0.5 ? 'L' : 'R', time: T.t + 1.5, done: false }); T.interval = Math.max(0.32, T.interval - 0.012); T.spawnT = T.interval; }
    for (const n of T.notes) if (!n.done && T.t - n.time > 0.16) { n.done = true; n.missed = true; T.combo = 0; T.misses++; }
    T.notes = T.notes.filter(n => T.t - n.time < 0.5);
    if (T.t >= T.dur) finishTraining();
  }
  if (T.type === 'rope') {
    if (T.jumpT >= 0) { T.jumpT += dt; const p = T.jumpT / 0.42; me.yoff = p < 1 ? Math.sin(p * Math.PI) * 14 : 0; if (p >= 1) { T.jumpT = -1; me.yoff = 0; } }
    if (T.trip > 0) { T.trip -= dt; return; }
    const prev = T.theta % (Math.PI * 2);
    T.theta += T.rate * dt;
    const now = T.theta % (Math.PI * 2);
    if (prev < Math.PI && now >= Math.PI) {
      if ((me.yoff || 0) >= 4) {
        T.jumps++; T.combo++; T.maxCombo = Math.max(T.maxCombo, T.combo); sfx('block');
        if (T.jumps % 5 === 0) { T.rate += 0.5; tPopup('FASTER!', '#7dd3fc', 160, 50); }
        if (T.jumps >= T.maxJumps) finishTraining();
      } else {
        T.misses++; T.combo = 0; T.trip = 0.7; T.theta = 0; sfx('hit'); buzz(40); tPopup('TRIPPED!', '#ef4444', 160, 50);
        me.expr = 'hurt'; setTimeout(() => { if (T) me.expr = 'focus'; }, 600);
        if (T.misses >= 3) finishTraining();
      }
    }
  }
}

function renderTrain() {
  if (!T) return;
  ctx.setTransform(SC, 0, 0, SC, 0, 0); ctx.imageSmoothingEnabled = isHD();
  if (isHD()) { ensureHD(); ctx.drawImage(trainHD, 0, 0, W, H); } else { if (!trainBg) makeGymBg(); ctx.drawImage(trainBg, 0, 0); }
  ctx.fillStyle = 'rgba(10,8,20,.45)'; ctx.fillRect(0, 0, W, H);
  const me = T.me, info = TRAIN_INFO[T.type];
  if (T.type === 'heavy') {
    const bx = 182, top = 34, ang = T.bagA * 0.25;
    if (isHD()) drawHeavyBagHD(ctx, bx, top, ang); else {
    ctx.save(); ctx.translate(bx, top); ctx.rotate(ang);
    ctx.fillStyle = '#9ca3af'; ctx.fillRect(-1, 0, 2, 26);
    ctx.fillStyle = '#140f1f'; ctx.fillRect(-10, 25, 20, 62); ctx.fillStyle = '#b91c1c'; ctx.fillRect(-9, 26, 18, 60);
    ctx.fillStyle = '#7f1d1d'; ctx.fillRect(-9, 26, 4, 60); ctx.fillStyle = '#f4f1ea'; ctx.fillRect(-9, 40, 18, 2); ctx.fillRect(-9, 70, 18, 2);
    ctx.restore(); }
    drawBoxer(ctx, me);
    const bx0 = 80, bw = 160, by = 26;
    ctx.fillStyle = '#000'; ctx.fillRect(bx0 - 2, by - 2, bw + 4, 12); ctx.fillStyle = '#3a1020'; ctx.fillRect(bx0, by, bw, 8);
    ctx.fillStyle = '#16a34a'; ctx.fillRect(bx0 + bw * 0.37, by, bw * 0.26, 8); ctx.fillStyle = '#f2c94c'; ctx.fillRect(bx0 + bw * 0.455, by, bw * 0.09, 8);
    if (T.phase === 'play') { ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(bx0 + bw * T.cur) - 1, by - 4, 3, 16); }
    text(`Swing ${Math.min(T.swings + 1, T.total)}/${T.total}`, 160, 50, 7, '#fff', 'center');
  }
  if (T.type === 'speed') {
    const sx = 170, sy = 82;
    if (!isHD()) { ctx.fillStyle = '#5b3a1e'; ctx.fillRect(sx - 18, sy - 22, 36, 5); ctx.fillStyle = '#3b2412'; ctx.fillRect(sx - 2, sy - 40, 4, 18); }
    const wob = Math.sin(T.t * 40) * 5 * T.bagW;
    if (isHD()) drawSpeedBagHD(ctx, sx, sy, wob); else {
    ctx.fillStyle = '#140f1f'; ctx.fillRect(sx - 6 + wob, sy - 18, 12, 15); ctx.fillStyle = '#d97706'; ctx.fillRect(sx - 5 + wob, sy - 17, 10, 13); }
    drawBoxer(ctx, me);
    const tx = 40, tw = 240, hitX = 70;
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(tx, 18, tw, 30);
    ctx.fillStyle = '#334155'; ctx.fillRect(tx, 32, tw, 1);
    ctx.fillStyle = '#f2c94c'; ctx.fillRect(hitX - 1, 16, 3, 34);
    text('L', tx - 8, 28, 7, '#7dd3fc', 'center'); text('R', tx - 8, 44, 7, '#f472b6', 'center');
    for (const n of T.notes) {
      if (n.done && !n.missed) continue;
      const x = hitX + (n.time - T.t) * 110; if (x > tx + tw || x < tx) continue;
      const y = n.lane === 'L' ? 21 : 36;
      ctx.fillStyle = n.missed ? '#555' : (n.lane === 'L' ? '#38bdf8' : '#f472b6'); ctx.fillRect(Math.round(x) - 4, y, 9, 9);
    }
    text(Math.max(0, Math.ceil(T.dur - T.t)) + 's', 300, 60, 8, '#fff', 'right');
  }
  if (T.type === 'rope') {
    const th = T.theta, front = Math.sin(th) > 0, hy = 166 - (me.yoff || 0) - 44;
    const drawRope = () => {
      const ax = me.x - 13, bx = me.x + 15, midY = -39 + -41 * Math.cos(th) + 166 - 2;
      const cy2 = 2 * midY - hy;
      if (isHD()) { ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(ax, hy); ctx.quadraticCurveTo(me.x, cy2, bx, hy); ctx.stroke(); return; }
      ctx.fillStyle = '#f2c94c';
      for (let i = 0; i <= 24; i++) { const u = i / 24, x = (1 - u) * (1 - u) * ax + 2 * u * (1 - u) * me.x + u * u * bx, y = (1 - u) * (1 - u) * hy + 2 * u * (1 - u) * cy2 + u * u * hy; ctx.fillRect(Math.round(x), Math.round(y), 2, 2); }
    };
    me.pose = { lead: [14, -44], rear: [-12, -44] };
    if (!front) drawRope();
    drawBoxer(ctx, me);
    if (front) drawRope();
    text(`Jumps ${T.jumps}`, 160, 30, 10, '#fff', 'center');
    for (let i = 0; i < 3; i++) { ctx.fillStyle = i < 3 - T.misses ? '#ef4444' : '#3a1020'; ctx.fillRect(140 + i * 14, 36, 10, 8); }
  }
  text(info.name, 6, 10, 8, '#f2c94c');
  text(T.type === 'rope' ? '' : 'Score ' + T.score, 314, 10, 8, '#fff', 'right');
  if (T.combo >= 3) text(T.combo + ' streak', 314, 20, 7, '#fb923c', 'right');
  for (const p of T.popups) { ctx.globalAlpha = clamp((0.8 - p.t) * 2, 0, 1); text(p.text, p.x, p.y - p.t * 16, 8, p.col, 'center'); ctx.globalAlpha = 1; }
  if (T.phase === 'ready') {
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(30, 60, 260, 50);
    text(info.how, 160, 78, 6, '#fff', 'center');
    text(T.phaseT < 2 ? String(3 - Math.floor(T.phaseT / 0.7)) : 'GO!', 160, 100, 14, '#f2c94c', 'center');
  }
}
