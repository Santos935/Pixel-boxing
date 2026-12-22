'use strict';
/* ================= Gym hub ================= */
const GYM_FLOOR = 146;
const STATIONS = [
  { id: 'locker', x: 24, label: 'LOCKER', sub: 'Stats & look' },
  { id: 'coach', x: 70, label: 'COACH', sub: 'Moves & combos' },
  { id: 'speed', x: 117, label: 'SPEED BAG', sub: 'Training' },
  { id: 'heavy', x: 162, label: 'HEAVY BAG', sub: 'Training' },
  { id: 'rope', x: 206, label: 'JUMP ROPE', sub: 'Training' },
  { id: 'shop', x: 251, label: 'SHOP', sub: 'Gear & coins' },
  { id: 'ring', x: 296, label: 'RING', sub: 'Fight!' },
];
let gymBg = null, trainBg = null, GY = null;
const COACH = { name: 'Coach Abe', skin: 4, hairColor: 4, style: 6, trunks: '#374151', gloves: '#d62828', stance: 'slugger', build: 'heavy',
  cos: { head: 'head_none', pattern: 'pat_plain', tattoo: 'tat_none', mouth: 'mg_white', glovefx: 'gl_basic' } };

function makeGymBg() { gymBg = buildGymBg(true); trainBg = buildGymBg(false); }
function buildGymBg(props) {
  const cnv = document.createElement('canvas'); cnv.width = W; cnv.height = H; const x = cnv.getContext('2d');
  x.fillStyle = '#6b3a2a'; x.fillRect(0, 0, W, 132);
  for (let r = 0; r < 17; r++) for (let c = -1; c < 22; c++) {
    x.fillStyle = shade('#7c4532', 0.85 + ((r * 7 + c * 13) % 5) * 0.06); x.fillRect(c * 16 + (r % 2) * 8, r * 8, 15, 7);
  }
  [[40, 14], [148, 14], [256, 14]].forEach(([wx, wy]) => {
    x.fillStyle = '#2b1d14'; x.fillRect(wx - 2, wy - 2, 34, 26); x.fillStyle = '#9fd3f0'; x.fillRect(wx, wy, 30, 22);
    x.fillStyle = '#c7e8f7'; x.fillRect(wx + 2, wy + 2, 8, 18); x.fillStyle = '#2b1d14'; x.fillRect(wx + 14, wy, 2, 22); x.fillRect(wx, wy + 10, 30, 2);
  });
  x.fillStyle = '#d62828'; x.fillRect(86, 4, 54, 12); x.fillStyle = '#f2c94c'; x.font = 'bold 7px monospace'; x.textAlign = 'center'; x.fillText('PIXEL GYM', 113, 13);
  x.fillStyle = '#1d4ed8'; x.fillRect(196, 4, 50, 12); x.fillStyle = '#fff'; x.fillText('NO PAIN', 221, 13);
  x.fillStyle = '#5a3a22'; x.fillRect(0, 132, W, H - 132);
  for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? '#6b4628' : '#5f3e24'; x.fillRect(0, 132 + i * 8, W, 8); }
  for (let i = 0; i < 30; i++) { x.fillStyle = '#4a2f1a'; x.fillRect((i * 37) % W, 132 + (i % 6) * 8, 1, 8); }
  x.fillStyle = '#3b2412'; x.fillRect(0, 130, W, 3);
  if (!props) return cnv;
  // locker
  for (let i = 0; i < 2; i++) { x.fillStyle = '#64748b'; x.fillRect(8 + i * 17, 72, 16, 60); x.fillStyle = '#475569'; x.fillRect(8 + i * 17, 72, 16, 2); x.fillRect(10 + i * 17, 80, 12, 1); x.fillRect(10 + i * 17, 82, 12, 1); x.fillStyle = '#cbd5e1'; x.fillRect(20 + i * 17, 100, 2, 6); }
  // coach chalkboard
  x.fillStyle = '#3b2412'; x.fillRect(52, 54, 40, 30); x.fillStyle = '#1f3d2b'; x.fillRect(54, 56, 36, 26);
  x.fillStyle = '#e5e7eb'; x.font = '5px monospace'; x.fillText('1-2-3', 72, 64); x.fillText('JAB>STR', 72, 71); x.fillText('>HOOK!', 72, 78);
  // speed bag platform
  x.fillStyle = '#3b2412'; x.fillRect(100, 56, 34, 5); x.fillRect(116, 40, 3, 17); x.fillStyle = '#140f1f'; x.fillRect(111, 61, 12, 14); x.fillStyle = '#d97706'; x.fillRect(112, 62, 10, 12);
  // heavy bag
  x.fillStyle = '#9ca3af'; x.fillRect(161, 26, 2, 26); x.fillStyle = '#140f1f'; x.fillRect(152, 51, 20, 62); x.fillStyle = '#b91c1c'; x.fillRect(153, 52, 18, 60);
  x.fillStyle = '#7f1d1d'; x.fillRect(153, 52, 4, 60); x.fillStyle = '#f4f1ea'; x.fillRect(153, 66, 18, 2); x.fillRect(153, 96, 18, 2);
  // jump rope on hook + mat
  x.fillStyle = '#9ca3af'; x.fillRect(205, 66, 3, 3); x.fillStyle = '#f2c94c';
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI; x.fillRect(Math.round(206 + Math.cos(a) * 8), Math.round(70 + Math.sin(a) * 20), 2, 2); }
  x.fillStyle = '#334155'; x.fillRect(190, 128, 34, 4);
  // shop counter
  x.fillStyle = '#f2c94c'; x.fillRect(234, 54, 34, 10); x.fillStyle = '#1a1328'; x.font = 'bold 7px monospace'; x.fillText('SHOP', 251, 62);
  x.fillStyle = '#3b2412'; x.fillRect(232, 96, 38, 36); x.fillStyle = '#5b3a1e'; x.fillRect(230, 94, 42, 4);
  [['#d62828', 238], ['#1d4ed8', 250], ['#f2c94c', 262]].forEach(([c, gx]) => { x.fillStyle = '#140f1f'; x.fillRect(gx - 1, 85, 9, 9); x.fillStyle = c; x.fillRect(gx, 86, 7, 7); });
  // ring corner
  x.fillStyle = '#b8b8c8'; x.fillRect(312, 70, 5, 62);
  ['#d62828', '#f4f1ea', '#1d4ed8'].forEach((c, i) => { x.fillStyle = c; x.fillRect(282, 80 + i * 14, 32, 2); });
  x.fillStyle = '#4a6f94'; x.fillRect(278, 126, 42, 6);
  return cnv;
}

function enterGym() {
  const f = save.fighter;
  if (!GY) GY = { me: mkDummy(f, 1, 160, GYM_FLOOR), coach: mkDummy(COACH, 1, 82, GYM_FLOOR), target: null, near: null, tip: pick(COACH_TIPS), tipT: 0, t: 0 };
  GY.me.data = f; GY.me.state = 'idle'; GY.me.expr = 'happy';
  GY.coach.expr = 'happy'; GY.coach.state = 'block';
  resetInput();
  setScene('gym');
  checkDaily();
}
function rivalReady() { return save.rival.stage < 3 && save.beaten >= RIVAL.unlockAt[save.rival.stage]; }

function updateGym(dt) {
  if (!GY) return;
  const me = GY.me, h = input.held; GY.t += dt; me.anim += dt; GY.coach.anim += dt;
  let mv = (h.right ? 1 : 0) - (h.left ? 1 : 0);
  if (mv) GY.target = null;
  else if (GY.target !== null) { const d = GY.target.x - me.x; if (Math.abs(d) < 2) { const st = GY.target; GY.target = null; openStation(st.id); } else mv = Math.sign(d); }
  if (mv) { me.x = clamp(me.x + mv * 80 * dt, 12, 306); me.dir = mv; me.state = 'walk'; me.anim += dt * 2; } else me.state = 'idle';
  me.yoff = mv ? Math.abs(Math.sin(me.anim * 6)) * 2 : 0;
  let near = null; for (const s of STATIONS) if (Math.abs(s.x - me.x) < 16) near = s;
  GY.near = near;
  $('bLocker').style.display = save.fighter.points ? 'flex' : 'none';
  $('bRing').style.display = rivalReady() ? 'flex' : 'none';
  GY.tipT += dt; if (GY.tipT > 7) { GY.tipT = 0; GY.tip = pick(COACH_TIPS); }
}
function renderGym() {
  if (!GY) return;
  ctx.setTransform(SC, 0, 0, SC, 0, 0); ctx.imageSmoothingEnabled = isHD();
  if (isHD()) { ensureHD(); ctx.drawImage(gymHD, 0, 0, W, H); } else { if (!gymBg) makeGymBg(); ctx.drawImage(gymBg, 0, 0); }
  const f = save.fighter, blink = Math.floor(performance.now() / 300) % 2;
  for (const s of STATIONS) {
    const on = GY.near === s;
    ctx.fillStyle = on ? 'rgba(242,201,76,.9)' : 'rgba(0,0,0,.45)'; const w = s.label.length * 4 + 6;
    ctx.fillRect(Math.round(s.x - w / 2), 40, w, 9);
    text(s.label, s.x, 47, 5, on ? '#1a1328' : '#fff', 'center');
  }
  if (f.points && blink) bubble(24, 64, '!', '#ef4444');
  if (rivalReady() && blink) bubble(296, 64, '!', '#9333ea');
  drawBoxer(ctx, GY.coach);
  if (Math.abs(GY.me.x - GY.coach.x) < 60) speech(GY.coach.x, 62, GY.tip);
  drawBoxer(ctx, GY.me);
  // HUD
  ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, W, 22);
  text(f.name, 5, 9, 7, '#fff'); text('LV ' + f.level, 5, 18, 7, '#f2c94c');
  bar(34, 14, 80, 4, f.xp / xpNeeded(f.level), '#7dd3fc'); text(f.xp + '/' + xpNeeded(f.level) + ' XP', 118, 18, 5, '#9a93b5');
  text('◉ ' + save.coins, 296, 10, 8, '#f2c94c', 'right');
  text(save.fighter.wins + 'W-' + save.fighter.losses + 'L', 296, 19, 5, '#cbd5e1', 'right');
  if (f.points) text(f.points + ' stat pts!', 200, 10, 6, '#ef4444', 'center');
}
function bubble(x, y, t, col) { ctx.fillStyle = '#140f1f'; ctx.fillRect(x - 5, y - 9, 11, 11); ctx.fillStyle = col; ctx.fillRect(x - 4, y - 8, 9, 9); text(t, x + 0.5, y - 1, 8, '#fff', 'center'); }
function speech(x, y, msg) {
  ctx.font = isHD() ? `600 5px ${FONT_HD}` : 'bold 5px "Courier New",monospace';
  const words = msg.split(' '), lines = []; let ln = '';
  for (const w of words) { if ((ln + ' ' + w).trim().length > 26) { lines.push(ln.trim()); ln = w; } else ln += ' ' + w; } lines.push(ln.trim());
  const bw = 112, bh = lines.length * 7 + 5, bx = clamp(x - 20, 2, W - bw - 2), by = y - bh;
  ctx.fillStyle = '#140f1f'; ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2); ctx.fillStyle = '#f4f1ea'; ctx.fillRect(bx, by, bw, bh);
  ctx.fillRect(x - 2, by + bh, 4, 3);
  ctx.fillStyle = '#1a1328'; ctx.textAlign = 'left'; lines.forEach((l, i) => ctx.fillText(l, bx + 3, by + 7 + i * 7));
}
function gymTap(lx) {
  let best = null; for (const s of STATIONS) if (Math.abs(s.x - lx) < 20 && (!best || Math.abs(s.x - lx) < Math.abs(best.x - lx))) best = s;
  if (best) GY.target = best;
}
function openStation(id) {
  resetInput();
  if (id === 'heavy' || id === 'speed' || id === 'rope') return startTraining(id);
  if (id === 'locker') return renderLocker();
  if (id === 'coach') return renderCoach();
  if (id === 'shop') return renderShop('head');
  if (id === 'ring') return rivalReady() ? renderRivalIntro() : renderRing();
}
