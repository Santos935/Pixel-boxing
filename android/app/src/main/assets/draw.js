'use strict';
/* ================= Blocky boxer renderer ================= */

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  r = clamp(Math.round(r * amt), 0, 255); g = clamp(Math.round(g * amt), 0, 255); b = clamp(Math.round(b * amt), 0, 255);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}
function resolveCos(d) {
  const c = Object.assign({}, DEFAULT_COS, d.cos || {});
  const gl = SHOP_BY_ID[c.glovefx] || {};
  return { head: SHOP_BY_ID[c.head] || SHOP_BY_ID.head_none, pattern: c.pattern, tattoo: c.tattoo,
    mouth: (SHOP_BY_ID[c.mouth] || {}).col || '#f4f1ea', gloves: gl.col || d.gloves, shine: !!gl.shine, flame: !!gl.flame, entrance: c.entrance };
}
function mkDummy(data, dir, x, gy) {
  return { data, S: STANCES[data.stance], dir, x, gy, state: 'idle', anim: Math.random() * 6, t: 0, flash: 0, hp: 1, maxHp: 1 };
}

function guardPose(stance) {
  switch (stance) {
    case 'peekaboo': return { lead: [13, -63], rear: [9, -61] };
    case 'outboxer': return { lead: [20, -44], rear: [10, -60] };
    case 'counter': return { lead: [16, -42], rear: [9, -62] };
    default: return { lead: [17, -60], rear: [10, -57] };
  }
}
function punchExt(f) {
  const P = f.punch, t = f.t;
  if (t < P.s) return -0.25 * (t / P.s);
  if (t < P.s + P.a) return 1;
  return Math.max(0, 1 - (t - P.s - P.a) / P.r);
}
function pose(f) {
  const g = guardPose(f.data.stance);
  let lead = g.lead.slice(), rear = g.rear.slice(), lx = 0, cy = 0, down = false;
  if (f.state === 'idle' || f.state === 'walk') cy += Math.round(Math.sin(f.anim * 5) * 1);
  switch (f.state) {
    case 'block': lead = [17, -64]; rear = [13, -60]; cy += 1; break;
    case 'weave': { const p = clamp(f.t / f.S.weaveDur, 0, 1), s = Math.sin(p * Math.PI); cy += Math.round(s * 11); lx -= Math.round(s * 5); break; }
    case 'stun': lx -= 5; cy -= 1; lead = [11, -50]; rear = [6, -48]; break;
    case 'down': down = true; break;
    case 'parry': lead = [15, -52]; rear = [11, -64]; lx -= 2; break;
    case 'pull': { const p = clamp(f.t / 200, 0, 1); lx -= Math.round(8 * p); rear = [6, -58]; lead = [12, -50]; break; }
    case 'punch': {
      const e = punchExt(f), ep = Math.max(0, e), an = f.punch.def.anim || f.punch.def.id;
      if (an === 'jab') lead = [17 + 36 * e, -61];
      else if (an === 'straight') { rear = [10 + 40 * e, -60]; lx += Math.round(3 * ep); }
      else if (an === 'hook') { lead = [17 + 28 * e, -62 - Math.round(5 * Math.sin(Math.PI * ep))]; lx += Math.round(3 * ep); }
      else if (an === 'upper') { rear = [11 + 20 * ep, -44 - 24 * ep]; cy += Math.round(5 * (1 - ep)); }
      else if (an === 'body') { lead = [17 + 26 * e, -44]; cy += Math.round(5 * ep); lx += Math.round(2 * ep); }
      else if (an === 'overhand') { rear = [10 + 38 * e, -72 + 12 * ep]; lx += Math.round(4 * ep); }
      break;
    }
    case 'special': {
      const sp = f.special; if (!sp) break;
      if (sp.type === 'dempsey') {
        const ph = sp.t / 1000 * 14; lx += Math.round(Math.sin(ph) * 6); cy += 6 + Math.round(Math.abs(Math.cos(ph)) * 4);
        if (sp.stage === 1) { const e = Math.max(0, 1 - sp.t / sp.iv); if (sp.n % 2) lead = [17 + 28 * e, -58]; else rear = [11 + 30 * e, -57]; }
      } else if (sp.type === 'flicker') { const e = sp.stage === 1 ? Math.max(0, 1 - sp.t / sp.iv) : 0; lead = [17 + 42 * e, -46 + 10 * e]; }
      else if (sp.type === 'cross') { rear = [3, -62]; lead = [13, -46]; lx -= 2; }
      else if (sp.type === 'gazelle') {
        if (sp.stage === 0) { cy += 10; rear = [5, -44]; }
        else if (sp.stage === 1) { cy += 7; rear = [7, -44]; lx += 4; }
        else { const e = Math.min(1, sp.t / 120); rear = [10 + 22 * e, -46 - 28 * e]; cy -= 2; lx += 5; }
      }
      break;
    }
  }
  if (f.pose) { if (f.pose.lead) lead = f.pose.lead; if (f.pose.rear) rear = f.pose.rear; }
  return { lead, rear, lx, cy, down };
}
function expression(f) {
  if (f.expr) return f.expr;
  switch (f.state) {
    case 'punch': case 'special': return 'angry';
    case 'stun': return 'hurt';
    case 'down': return 'ko';
    case 'block': case 'weave': case 'parry': case 'pull': return 'focus';
  }
  return f.hp / f.maxHp < 0.3 ? 'tired' : 'normal';
}

function drawBoxerPixel(ctx, f) {
  const d = f.data, pz = pose(f), sc = BUILDS[d.build].scale, cos = resolveCos(d);
  const fl = f.flash > 0, OL = fl ? '#ffffff' : '#140f1f';
  const C = c => fl ? '#ffffff' : c;
  const skin = SKINS[d.skin], skinD = shade(skin, 0.8), hair = HAIRS[d.hairColor], trunks = d.trunks, gloves = cos.gloves, ink = '#1e3a5f';
  ctx.save(); ctx.translate(Math.round(f.x), Math.round((f.gy || GROUND) - (f.yoff || 0))); ctx.scale(f.dir, 1);
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const B = (x, y, w, h, c) => { R(x - 1, y - 1, w + 2, h + 2, OL); R(x, y, w, h, c); };
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(-16, -1 + Math.round(f.yoff || 0), 34, 3);

  if (pz.down) {
    B(-54, -7, 18, 7, C(skinD)); B(-60, -8, 7, 8, C('#222'));
    B(-36, -11, 12, 11, C(trunks)); B(-25, -12, 22, 12, C(skin));
    B(-2, -15, 15, 15, C(skin));
    R(6, -11, 1, 1, '#111'); R(8, -11, 1, 1, '#111'); R(7, -10, 1, 1, '#111'); R(6, -9, 1, 1, '#111'); R(8, -9, 1, 1, '#111');
    R(8, -5, 4, 2, '#3a0d0d');
    if (d.style !== 4) R(-3, -16, 5, 14, C(hair));
    B(-18, -19, 10, 9, C(gloves)); B(14, -9, 10, 9, C(gloves));
    ctx.restore(); return;
  }

  const lx = pz.lx, cy = pz.cy;
  const legH = 19 - Math.max(0, Math.round(cy * 0.6)), top = -legH - 3, yo = top + 22 + Math.min(0, cy);
  // legs
  B(-12, top, 7, legH, C(skinD)); B(-14, -4, 10, 4, C('#2a2a2a'));
  B(4, top, 7, legH, C(skin)); B(4, -4, 11, 4, C('#2a2a2a')); R(4, -4, 11, 1, C('#e8e8e8'));
  // torso geometry
  const tw = Math.round(22 * sc), tx = Math.round(-tw / 2 + lx * 0.4);
  const bw = Math.round(20 * sc), bh = sc > 1.05 ? 22 : 20, bx = Math.round(-bw / 2 + lx * 0.7), by = top - 11 - bh;
  const shL = [bx + bw - 4, by + 5], shR = [bx + 4, by + 5];
  const gp = p => [p[0] + lx, p[1] + yo];
  const lead = gp(pz.lead), rear = gp(pz.rear);
  const arm = (a, b, col, tat) => {
    const n = 10, pts = [];
    for (let i = 0; i <= n; i++) pts.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
    for (const p of pts) R(p[0] - 3, p[1] - 3, 7, 7, OL);
    for (const p of pts) R(p[0] - 2, p[1] - 2, 5, 5, col);
    if (!fl && tat === 'tat_arm') { for (const i of [3, 5]) R(pts[i][0] - 2, pts[i][1] - 2, 5, 1, ink); }
    if (!fl && tat === 'tat_sleeve') { for (let i = 1; i < 8; i += 2) R(pts[i][0] - 1, pts[i][1] - 1, 2, 2, ink); }
  };
  const glove = (p, col) => {
    B(p[0] - 5, p[1] - 4, 10, 9, C(col)); R(p[0] - 4, p[1] - 3, 3, 2, C(shade(col, 1.4))); R(p[0] - 6, p[1] - 3, 2, 7, C('#f4f1ea'));
    if (!fl && cos.shine && Math.floor((f.anim || 0) * 3) % 4 === 0) R(p[0] + 1, p[1] - 2, 2, 2, '#ffffff');
    if (!fl && cos.flame) for (let i = 0; i < 3; i++) R(p[0] - 4 + Math.random() * 8, p[1] - 6 - Math.random() * 5, 2, 2, Math.random() < 0.5 ? '#f97316' : '#f2c94c');
  };
  // rear arm
  arm(shR, rear, C(skinD), cos.tattoo); glove(rear, shade(gloves, 0.8));
  // trunks
  B(tx, top - 11, tw, 12, C(trunks)); R(tx, top - 11, tw, 2, C('#f4f1ea'));
  if (!fl) {
    const p = cos.pattern;
    if (p === 'pat_stripe') R(tx + tw - 5, top - 9, 2, 10, '#f4f1ea');
    else if (p === 'pat_stars') [[3, 7], [9, 3], [15, 8], [6, 2], [18, 4]].forEach(([a, b]) => { if (a < tw - 1) { R(tx + a, top - b, 1, 1, '#fff'); R(tx + a - 1, top - b + 1, 3, 1, '#fff'); R(tx + a, top - b + 2, 1, 1, '#fff'); } });
    else if (p === 'pat_checker') for (let i = 0; i < tw; i += 2) for (let j = 0; j < 9; j += 2) if (((i + j) / 2) % 2 === 0) R(tx + i, top - 9 + j, 2, 2, shade(trunks, trunks === '#111111' ? 3 : 0.7));
    else if (p === 'pat_flames') for (let i = 0; i < tw; i += 4) { const hh = (i / 4) % 2 ? 6 : 3; R(tx + i, top + 1 - hh, 3, hh, '#f97316'); R(tx + i + 1, top + 1 - hh + 2, 1, hh - 2, '#f2c94c'); }
  }
  // torso
  B(bx, by, bw, bh, C(skin)); R(bx, by, 3, bh, C(skinD)); R(bx + bw - 9, by + 8, 7, 1, C(skinD)); R(bx + bw - 6, by + 11, 1, 6, C(skinD));
  if (!fl && cos.tattoo === 'tat_chest') { const sx = bx + bw - 7, sy = by + 4; R(sx, sy, 1, 3, ink); R(sx - 1, sy + 1, 3, 1, ink); }
  if (!fl && f.hp / f.maxHp < 0.25 && f.state !== 'down') R(bx + bw - 6, by + 4, 2, 2, '#9b4d6e');
  // head
  const hx = bx + Math.round(bw / 2) - 7 + Math.round(lx * 0.3), hy = by - 15;
  B(hx + 5, by - 3, 6, 4, C(skinD));
  B(hx, hy, 15, 15, C(skin)); R(hx + 15, hy + 7, 1, 2, C(skin)); R(hx + 4, hy + 6, 2, 3, C(skinD));
  const hc = C(hair);
  switch (d.style) {
    case 0: R(hx - 1, hy - 2, 16, 4, hc); R(hx - 1, hy, 5, 8, hc); break;
    case 1: R(hx - 1, hy - 2, 16, 4, hc); R(hx - 1, hy, 5, 8, hc); R(hx, hy - 5, 3, 3, hc); R(hx + 4, hy - 6, 3, 4, hc); R(hx + 8, hy - 5, 3, 3, hc); R(hx - 3, hy - 3, 3, 3, hc); break;
    case 2: R(hx - 4, hy - 7, 22, 10, hc); R(hx - 4, hy, 7, 10, hc); break;
    case 3: R(hx + 3, hy - 6, 9, 6, hc); R(hx, hy + 1, 3, 4, C(skinD)); break;
    case 4: R(hx + 3, hy + 1, 3, 1, C(shade(skin, 1.2))); break;
    case 5: R(hx - 1, hy - 2, 16, 4, hc); R(hx - 4, hy, 5, 17, hc); break;
    case 6: R(hx - 1, hy - 1, 16, 2, hc); R(hx - 1, hy, 4, 6, hc); break;
  }
  const hw = cos.head;
  if (hw && hw.col && !fl) {
    const col = hw.col, wav = Math.round(Math.sin((f.anim || 0) * 8));
    if (hw.style === 'bandana') { R(hx - 1, hy - 2, 16, 6, col); R(hx + 3, hy, 1, 1, '#fff'); R(hx + 9, hy + 1, 1, 1, '#fff'); R(hx - 5, hy + 2, 5, 3, col); R(hx - 7, hy + 4 + wav, 3, 2, col); }
    else if (hw.style === 'gear') { R(hx - 2, hy - 3, 19, 4, col); R(hx - 2, hy - 3, 5, 15, col); R(hx + 9, hy + 8, 5, 6, col); R(hx - 2, hy - 3, 19, 1, shade(col, 1.3)); }
    else { R(hx - 1, hy + 2, 16, 3, col); R(hx - 5, hy + 3, 4, 2, col); R(hx - 7, hy + 5 + wav, 3, 2, col); }
  }
  // face
  if (!fl) drawFace(R, hx, hy, expression(f), cos.mouth, d.style === 4 ? skinD : shade(hair, 0.9), f);
  // lead arm in front
  arm(shL, lead, C(skin), cos.tattoo); glove(lead, gloves);
  if (f.state === 'block' || f.state === 'parry') glove(rear, gloves);
  ctx.restore();
}

function drawFace(R, hx, hy, ex, mg, brow, f) {
  const dark = '#3a0d0d', W_ = '#ffffff', K = '#111111';
  switch (ex) {
    case 'angry':
      R(hx + 9, hy + 3, 2, 1, brow); R(hx + 11, hy + 4, 3, 1, brow);
      R(hx + 10, hy + 5, 3, 2, W_); R(hx + 12, hy + 5, 1, 2, K);
      R(hx + 10, hy + 10, 5, 3, dark); R(hx + 10, hy + 10, 5, 1, mg); break;
    case 'hurt':
      R(hx + 9, hy + 2, 4, 1, brow); R(hx + 10, hy + 6, 3, 1, K);
      R(hx + 11, hy + 10, 3, 3, dark); R(hx + 2, hy + 2, 2, 3, '#7dd3fc'); break;
    case 'ko':
      R(hx + 10, hy + 5, 1, 1, K); R(hx + 12, hy + 5, 1, 1, K); R(hx + 11, hy + 6, 1, 1, K); R(hx + 10, hy + 7, 1, 1, K); R(hx + 12, hy + 7, 1, 1, K);
      R(hx + 10, hy + 10, 4, 3, dark); break;
    case 'happy':
      R(hx + 10, hy + 6, 1, 1, K); R(hx + 11, hy + 5, 1, 1, K); R(hx + 12, hy + 6, 1, 1, K);
      R(hx + 10, hy + 10, 1, 1, dark); R(hx + 11, hy + 11, 3, 1, dark); R(hx + 14, hy + 10, 1, 1, dark); break;
    case 'focus':
      R(hx + 9, hy + 4, 4, 1, brow); R(hx + 10, hy + 5, 3, 2, W_); R(hx + 12, hy + 5, 1, 2, K);
      R(hx + 11, hy + 11, 3, 1, mg); break;
    case 'tired':
      R(hx + 9, hy + 3, 4, 1, brow); R(hx + 10, hy + 6, 3, 2, W_); R(hx + 12, hy + 6, 1, 2, K);
      R(hx + 11, hy + 10, 3, 2, dark); R(hx + 2, hy + 3, 2, 3, '#7dd3fc'); R(hx + 9, hy + 8, 3, 1, '#9b4d6e'); break;
    default:
      R(hx + 9, hy + 3, 4, 1, brow); R(hx + 10, hy + 5, 3, 3, W_); R(hx + 12, hy + 6, 1, 2, K);
      R(hx + 11, hy + 11, 3, 1, dark);
  }
}

function drawTitle() {
  const c = $('titleCv'), x = prepCanvas(c, 240, 100);
  if (isHD()) {
    const g = x.createLinearGradient(0, 0, 0, 100); g.addColorStop(0, '#060818'); g.addColorStop(1, '#1a1f3d'); x.fillStyle = g; x.fillRect(0, 0, 240, 100);
    for (let i = 0; i < 5; i++) { const wx = 12 + i * 48, wg = x.createLinearGradient(0, 6, 0, 60); wg.addColorStop(0, '#1e3a8a'); wg.addColorStop(1, '#60a5fa'); x.fillStyle = wg; arch(x, wx, 6, 20, 52); x.fill(); }
    const fg = x.createLinearGradient(0, 78, 0, 100); fg.addColorStop(0, '#4a1018'); fg.addColorStop(1, '#2a070c'); x.fillStyle = fg; x.fillRect(0, 78, 240, 22);
    x.fillStyle = '#d4a63a'; x.fillRect(0, 78, 240, 0.8);
  } else {
  x.fillStyle = '#120f1d'; x.fillRect(0, 0, 240, 100);
  x.fillStyle = '#2a2342'; x.fillRect(0, 78, 240, 22);
  ['#d62828', '#f4f1ea', '#1d4ed8'].forEach((col, i) => { x.fillStyle = col; x.fillRect(0, 34 + i * 12, 240, 2); });
  }
  const a = mkDummy({ skin: 2, hairColor: 0, style: 1, trunks: '#d62828', gloves: '#f2c94c', stance: 'peekaboo', build: 'middle', cos: { head: 'band_white', pattern: 'pat_flames' } }, 1, 92, 96);
  const b = mkDummy({ skin: 1, hairColor: 2, style: 0, trunks: '#1d4ed8', gloves: '#ffffff', stance: 'outboxer', build: 'middle', cos: { pattern: 'pat_stripe' } }, -1, 150, 96);
  b.state = 'punch'; b.punch = { def: PUNCHES.jab, s: 10, a: 10, r: 10 }; b.t = 12;
  a.expr = 'focus'; a.state = 'block';
  drawBoxer(x, a); drawBoxer(x, b);
}
