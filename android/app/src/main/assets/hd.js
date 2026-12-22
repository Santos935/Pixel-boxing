'use strict';
/* ================= Cinematic art style =================
   Original arena, gym, fighter renderer, HUD and icons. */
const FONT_HD = '"Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
function isHD() { return settings.art !== 'pixel'; }
function drawBoxer(c, f) { if (isHD()) drawBoxerHD(c, f); else drawBoxerPixel(c, f); }
function prepCanvas(cnv, w, h) {
  const k = isHD() ? 3 : 1; cnv.width = w * k; cnv.height = h * k; cnv.classList.toggle('px', !isHD());
  const x = cnv.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); x.imageSmoothingEnabled = isHD(); return x;
}

/* ---------- geometry helpers ---------- */
function ikPick(a, b, l1, l2, prefer) {
  let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy);
  const maxd = l1 + l2 - 0.05;
  if (d > maxd) { const k = maxd / d; b = [a[0] + dx * k, a[1] + dy * k]; dx *= k; dy *= k; d = maxd; }
  d = Math.max(d, Math.abs(l1 - l2) + 0.05);
  const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), base = Math.atan2(dy, dx);
  const e1 = [a[0] + Math.cos(base + A) * l1, a[1] + Math.sin(base + A) * l1], e2 = [a[0] + Math.cos(base - A) * l1, a[1] + Math.sin(base - A) * l1];
  return [prefer(e1, e2) ? e1 : e2, b];
}
function limb(c, a, b, r1, r2, base, light, dark) {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), nx = -Math.sin(ang), ny = Math.cos(ang);
  const g = c.createLinearGradient(a[0] - nx * r1, a[1] - ny * r1, a[0] + nx * r1, a[1] + ny * r1);
  g.addColorStop(0, light); g.addColorStop(0.45, base); g.addColorStop(1, dark);
  c.fillStyle = g; c.beginPath();
  c.moveTo(a[0] + nx * r1, a[1] + ny * r1); c.lineTo(b[0] + nx * r2, b[1] + ny * r2); c.lineTo(b[0] - nx * r2, b[1] - ny * r2); c.lineTo(a[0] - nx * r1, a[1] - ny * r1); c.closePath(); c.fill();
  c.beginPath(); c.arc(a[0], a[1], r1, 0, 7); c.fill(); c.beginPath(); c.arc(b[0], b[1], r2, 0, 7); c.fill();
}
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/* ---------- Fighter ---------- */
function drawBoxerHD(c, f) {
  const d = f.data, pz = pose(f), sc = BUILDS[d.build].scale, cos = resolveCos(d);
  const skin = SKINS[d.skin], sL = shade(skin, 1.16), sD = shade(skin, 0.66), sD2 = shade(skin, 0.55);
  const hair = HAIRS[d.hairColor], tr = d.trunks, gl = cos.gloves;
  c.save();
  c.translate(f.x, (f.gy || GROUND));
  const air = f.yoff || 0;
  const sg = c.createRadialGradient(0, 0, 1, 0, 0, 22); sg.addColorStop(0, 'rgba(0,0,0,.55)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = sg; c.beginPath(); c.ellipse(0, 0.5, pz.down ? 34 : 21 - Math.min(8, air), 3.6, 0, 0, 7); c.fill();
  c.translate(0, -air);
  c.scale(f.dir, 1);
  if (f.flash > 0) c.filter = 'brightness(2.3)';
  let lead = pz.lead, rear = pz.rear;
  if (pz.down) { c.translate(-4, -9); c.rotate(-Math.PI / 2); lead = [10, -50]; rear = [3, -46]; }
  c.scale(1.08, 1.08);

  const lx = pz.lx, cy = pz.cy, cr = Math.max(0, cy);
  const hipY = -36 + cr * 0.9 + Math.min(0, cy) * 0.5, hipX = lx * 0.35;
  const G = p => [p[0] * 1.02 + lx, p[1] * 1.08 + cy * 0.85 + 2];
  const tL = G(lead), tR = G(rear);
  let shY = hipY - 23 * (sc > 1.05 ? 1.04 : 1), shX = hipX + lx * 0.6 + 1.5;
  const sw = 10.5 * sc, ww = 7 * sc;
  const reach = 24;
  const needL = Math.hypot(tL[0] - (shX + sw * 0.55), tL[1] - (shY + 2)), needR = Math.hypot(tR[0] - (shX - sw * 0.55), tR[1] - (shY + 2.5));
  const lean = clamp((Math.max(needL, needR) - reach) * 0.55, 0, 11);
  shX += lean; shY += lean * 0.15;
  const shLead = [shX + sw * 0.55, shY + 2], shRear = [shX - sw * 0.55, shY + 2.5];
  const wx = hipX + lean * 0.25, wy = hipY - 3;
  const hipLead = [hipX + 3.5, hipY], hipRear = [hipX - 3.5, hipY - 0.5];
  const footL = [11, -2.4], footR = [-12, -2.4];
  const [kL, aL] = ikPick(hipLead, footL, 18, 18.6, (a, b) => a[0] > b[0]);
  const [kR, aR] = ikPick(hipRear, footR, 18, 18.6, (a, b) => a[0] > b[0]);
  const arm = (sh, t) => { const need = Math.hypot(t[0] - sh[0], t[1] - sh[1]), st = clamp(need / reach, 1, 1.45); return ikPick(sh, t, 12.2 * st, 11.8 * st, (a, b) => a[1] > b[1]); };
  const [eR, wR] = arm(shRear, tR), [eL, wL] = arm(shLead, tL);

  const boot = (a, dark) => {
    const g = c.createLinearGradient(a[0], a[1] - 6, a[0], a[1] + 2.4); g.addColorStop(0, dark ? '#111827' : '#1f2937'); g.addColorStop(1, '#0b0f17');
    c.fillStyle = g; c.beginPath(); c.moveTo(a[0] - 3, a[1] - 6); c.lineTo(a[0] + 3, a[1] - 6); c.lineTo(a[0] + 3.4, a[1] - 0.4);
    c.quadraticCurveTo(a[0] + 9.5, a[1] - 0.2, a[0] + 9, a[1] + 2.4); c.lineTo(a[0] - 3.6, a[1] + 2.4); c.closePath(); c.fill();
    c.fillStyle = '#e5e7eb'; c.fillRect(a[0] - 3.6, a[1] + 1.6, 12.6, 0.9);
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 0.4; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(a[0] + 0.5, a[1] - 5 + i * 1.6); c.lineTo(a[0] + 2.6, a[1] - 4.4 + i * 1.6); c.stroke(); }
  };
  const glove = (p, from, col, back) => {
    const ang = Math.atan2(p[1] - from[1], p[0] - from[0]);
    c.save(); c.translate(p[0], p[1]); c.rotate(ang);
    const base = back ? shade(col, 0.75) : col;
    c.fillStyle = shade(base, 0.85); c.beginPath(); c.roundRect(-4.2, -3.3, 3.2, 6.6, 1.2); c.fill();
    c.fillStyle = '#f4f1ea'; c.fillRect(-3.3, -3.3, 0.8, 6.6);
    const g = c.createRadialGradient(2.6, -2.2, 0.4, 1.5, 0, 6.2); g.addColorStop(0, shade(base, 1.55)); g.addColorStop(0.45, base); g.addColorStop(1, shade(base, 0.5));
    c.fillStyle = g; c.beginPath(); c.ellipse(1.6, 0, 5, 4.4, 0, 0, 7); c.fill();
    c.beginPath(); c.ellipse(0.2, -3.4, 2.2, 1.5, -0.3, 0, 7); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 0.4; c.beginPath(); c.arc(1.6, 0, 3.4, -1, 1); c.stroke();
    if (!back && cos.shine && Math.floor((f.anim || 0) * 3) % 4 === 0) { c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.ellipse(3, -2, 1.2, 0.7, 0.5, 0, 7); c.fill(); }
    c.restore();
    if (!back && cos.flame) { c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { c.fillStyle = Math.random() < 0.5 ? 'rgba(249,115,22,.7)' : 'rgba(250,204,21,.7)'; c.beginPath(); c.arc(p[0] + rand(-4, 4), p[1] - rand(3, 9), rand(0.8, 1.8), 0, 7); c.fill(); } c.restore(); }
  };
  const armDraw = (sh, e, w, back) => {
    const b = back ? sD : skin, L = back ? skin : sL, Dk = back ? sD2 : sD;
    limb(c, sh, e, 3.8 * sc, 3.0 * sc, b, L, Dk); limb(c, e, w, 3.0 * sc, 2.3, b, L, Dk);
    const dg = c.createRadialGradient(sh[0] + 1, sh[1] - 1.5, 0.5, sh[0], sh[1], 4.8 * sc); dg.addColorStop(0, L); dg.addColorStop(1, Dk);
    c.fillStyle = dg; c.beginPath(); c.arc(sh[0], sh[1], 4.3 * sc, 0, 7); c.fill();
    if (cos.tattoo === 'tat_arm' || cos.tattoo === 'tat_sleeve') {
      c.strokeStyle = 'rgba(15,30,60,.6)'; c.lineWidth = 0.7;
      if (cos.tattoo === 'tat_arm') [0.45, 0.6].forEach(t => { const m = lerp2(sh, e, t), an = Math.atan2(e[1] - sh[1], e[0] - sh[0]) + Math.PI / 2; c.beginPath(); c.moveTo(m[0] + Math.cos(an) * 3.2, m[1] + Math.sin(an) * 3.2); c.lineTo(m[0] - Math.cos(an) * 3.2, m[1] - Math.sin(an) * 3.2); c.stroke(); });
      else { c.beginPath(); for (let i = 0; i <= 8; i++) { const m = i < 5 ? lerp2(sh, e, i / 5) : lerp2(e, w, (i - 5) / 4); c.lineTo(m[0] + (i % 2 ? 1.4 : -1.4), m[1] + (i % 2 ? -1 : 1)); } c.stroke(); }
    }
  };
  const legDraw = (h, k, a, back) => {
    const b = back ? sD : skin, L = back ? skin : sL, Dk = back ? sD2 : sD;
    limb(c, h, k, 4.7 * sc, 3.6 * sc, b, L, Dk); limb(c, k, a, 3.6 * sc, 2.4, b, L, Dk);
    boot(a, back);
  };

  // back layer
  armDraw(shRear, eR, wR, true); glove(wR, eR, gl, true);
  legDraw(hipRear, kR, aR, true);
  legDraw(hipLead, kL, aL, false);
  // trunks
  const mL = lerp2(hipLead, kL, 0.5), mR = lerp2(hipRear, kR, 0.5);
  c.save();
  c.beginPath(); c.moveTo(wx - ww - 1.6, wy - 1.2); c.lineTo(wx + ww + 1.8, wy - 1.2);
  c.lineTo(mL[0] + 5.4, mL[1]); c.lineTo(mL[0] - 4.6, mL[1] + 1.4); c.lineTo(hipX, hipY + 3); c.lineTo(mR[0] + 4.6, mR[1] + 1.4); c.lineTo(mR[0] - 5.4, mR[1]); c.closePath();
  const tg = c.createLinearGradient(wx - ww, 0, wx + ww + 4, 0); tg.addColorStop(0, shade(tr, 0.55)); tg.addColorStop(0.55, tr); tg.addColorStop(1, shade(tr, 1.25));
  c.fillStyle = tg; c.fill(); c.clip();
  const p = cos.pattern;
  if (p === 'pat_stripe') { c.fillStyle = '#f4f1ea'; c.beginPath(); c.moveTo(wx - ww + 1, wy); c.lineTo(wx - ww + 3, wy); c.lineTo(mR[0] - 1, mR[1] + 2); c.lineTo(mR[0] - 3.4, mR[1] + 2); c.fill(); }
  else if (p === 'pat_stars') { c.fillStyle = '#fff'; [[-4, 3], [3, 5], [7, 2], [-1, 8], [5, 10]].forEach(([a, b]) => star(c, wx + a, wy + b, 1.3)); }
  else if (p === 'pat_checker') { c.fillStyle = shade(tr, tr === '#111111' ? 3.5 : 0.65); for (let i = -12; i < 14; i += 2.4) for (let j = 0; j < 22; j += 2.4) if ((Math.round(i / 2.4) + Math.round(j / 2.4)) % 2 === 0) c.fillRect(wx + i, wy + j, 2.4, 2.4); }
  else if (p === 'pat_flames') { for (let i = -14; i < 16; i += 3.2) { const hh = 6 + ((i * 7) % 5); c.fillStyle = '#f97316'; c.beginPath(); c.moveTo(wx + i, wy + 22); c.quadraticCurveTo(wx + i + 0.6, wy + 22 - hh, wx + i + 1.6, wy + 22 - hh - 2); c.quadraticCurveTo(wx + i + 3, wy + 22 - hh * 0.5, wx + i + 3.2, wy + 22); c.fill(); c.fillStyle = '#facc15'; c.beginPath(); c.moveTo(wx + i + 0.9, wy + 22); c.quadraticCurveTo(wx + i + 1.4, wy + 22 - hh * 0.5, wx + i + 1.8, wy + 22 - hh * 0.6); c.quadraticCurveTo(wx + i + 2.4, wy + 22 - hh * 0.3, wx + i + 2.5, wy + 22); c.fill(); } }
  c.restore();
  c.fillStyle = '#f4f1ea'; c.beginPath(); c.moveTo(wx - ww - 1.6, wy - 1.6); c.lineTo(wx + ww + 1.8, wy - 1.6); c.lineTo(wx + ww + 1.9, wy + 1.4); c.lineTo(wx - ww - 1.7, wy + 1.4); c.fill();
  c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(wx - ww - 1.7, wy + 0.8, ww * 2 + 3.6, 0.6);
  // torso
  c.beginPath();
  c.moveTo(shX - sw, shY);
  c.quadraticCurveTo(shX - sw - 1.2, shY + 10, wx - ww, wy);
  c.lineTo(wx + ww, wy);
  c.quadraticCurveTo(shX + sw + 3, shY + 9, shX + sw, shY + 0.5);
  c.quadraticCurveTo(shX, shY - 3.5, shX - sw, shY);
  const bg = c.createLinearGradient(shX - sw, 0, shX + sw + 2, 0); bg.addColorStop(0, sD2); bg.addColorStop(0.35, sD); bg.addColorStop(0.7, skin); bg.addColorStop(1, sL);
  c.fillStyle = bg; c.fill();
  c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 0.6;
  c.beginPath(); c.moveTo(shX + 1, shY + 7.5); c.quadraticCurveTo(shX + 6, shY + 10.5, shX + sw + 1, shY + 6); c.stroke();
  c.beginPath(); c.moveTo(shX + 4.5, shY + 11); c.lineTo(wx + 4, wy - 2); c.stroke();
  for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(shX + 2.5 + i * 0.4, shY + 13.2 + i * 3); c.lineTo(shX + 7.5 - i * 0.3, shY + 13.4 + i * 3); c.stroke(); }
  c.strokeStyle = 'rgba(125,211,252,.4)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(shX - sw + 0.3, shY + 1); c.quadraticCurveTo(shX - sw - 0.8, shY + 10, wx - ww + 0.4, wy); c.stroke();
  if (cos.tattoo === 'tat_chest') { c.fillStyle = 'rgba(15,30,60,.65)'; star(c, shX + 5, shY + 6, 2.2); }
  if (f.hp / f.maxHp < 0.25 && !pz.down) { c.fillStyle = 'rgba(155,77,110,.5)'; c.beginPath(); c.ellipse(shX + 5, shY + 9, 2, 1.4, 0, 0, 7); c.fill(); }
  // neck + head
  limb(c, [shX + 0.8, shY + 1], [shX + 2, shY - 4.5], 3.3, 3, skin, sL, sD);
  const hx = shX + 2.6 + lx * 0.12, hy = shY - 10;
  drawHeadHD(c, f, d, cos, hx, hy, skin, sL, sD, hair, pz.down ? 'ko' : expression(f));
  // front arm
  armDraw(shLead, eL, wL, false); glove(wL, eL, gl, false);
  if (f.state === 'block' || f.state === 'parry') glove(wR, eR, gl, false);
  c.restore(); c.filter = 'none';
}
function star(c, x, y, r) {
  c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill();
}
function drawHeadHD(c, f, d, cos, hx, hy, skin, sL, sD, hair, ex) {
  const hg = c.createRadialGradient(hx + 2.5, hy - 2.5, 0.8, hx, hy, 8.5); hg.addColorStop(0, sL); hg.addColorStop(0.55, skin); hg.addColorStop(1, sD);
  c.fillStyle = hg;
  c.beginPath(); c.ellipse(hx, hy - 0.6, 5.6, 6.6, 0, 0, 7); c.fill();
  c.beginPath(); c.moveTo(hx - 3.2, hy + 2.6); c.quadraticCurveTo(hx + 0.8, hy + 7.6, hx + 5.3, hy + 4.4); c.lineTo(hx + 5.7, hy + 0.6); c.lineTo(hx - 3.6, hy + 0.6); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(hx + 5.1, hy - 1); c.lineTo(hx + 7.1, hy + 1.9); c.lineTo(hx + 5.3, hy + 2.3); c.fill();
  c.fillStyle = sD; c.beginPath(); c.ellipse(hx - 1.4, hy + 0.6, 1.3, 1.9, 0, 0, 7); c.fill();
  // hair
  const hc = hair, st = d.style;
  const hgr = c.createLinearGradient(hx, hy - 8, hx, hy + 2); hgr.addColorStop(0, shade(hc, 1.5)); hgr.addColorStop(1, shade(hc, 0.8)); c.fillStyle = hgr;
  const cap = () => { c.beginPath(); c.moveTo(hx - 5.9, hy + 1.5); c.quadraticCurveTo(hx - 6.8, hy - 7.8, hx + 0.5, hy - 7.6); c.quadraticCurveTo(hx + 5.6, hy - 7.2, hx + 5.8, hy - 2.6); c.quadraticCurveTo(hx + 2, hy - 4.6, hx - 2.6, hy - 3.2); c.quadraticCurveTo(hx - 3.6, hy - 0.5, hx - 3.4, hy + 2); c.closePath(); c.fill(); };
  if (st === 0) cap();
  else if (st === 1) { cap(); for (let i = 0; i < 5; i++) { const bx = hx - 5 + i * 2.4; c.beginPath(); c.moveTo(bx - 1.4, hy - 6.4); c.lineTo(bx - 0.8 - (i < 2 ? 1.5 : 0), hy - 10 + (i % 2)); c.lineTo(bx + 1.3, hy - 6.8); c.fill(); } }
  else if (st === 2) { c.beginPath(); c.arc(hx - 0.6, hy - 4, 8.4, 0, 7); c.fill(); c.beginPath(); c.ellipse(hx - 3.5, hy + 0.5, 4, 5, 0, 0, 7); c.fill(); c.fillStyle = skin; c.beginPath(); c.ellipse(hx + 1.8, hy + 0.6, 3.9, 4.6, 0, 0, 7); c.fill(); }
  else if (st === 3) { c.beginPath(); c.moveTo(hx - 5, hy - 3); for (let i = 0; i <= 5; i++) c.lineTo(hx - 4.5 + i * 2, hy - 9.6 + (i % 2) * 1.6); c.lineTo(hx + 5.2, hy - 4.6); c.quadraticCurveTo(hx, hy - 6.6, hx - 5, hy - 3); c.fill(); c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.ellipse(hx - 2, hy - 2, 3, 2.4, 0, 0, 7); c.fill(); }
  else if (st === 4) { c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(hx + 1, hy - 5, 2.2, 0.9, -0.3, 0, 7); c.fill(); }
  else if (st === 5) { cap(); c.beginPath(); c.moveTo(hx - 5.8, hy - 2); c.quadraticCurveTo(hx - 9, hy + 6, hx - 6.5, hy + 13); c.lineTo(hx - 3.4, hy + 11); c.quadraticCurveTo(hx - 4.8, hy + 4, hx - 3.4, hy - 1); c.fill(); }
  else if (st === 6) { c.globalAlpha = 0.75; cap(); c.globalAlpha = 1; }
  // headwear
  const hw = cos.head;
  if (hw && hw.col) {
    const col = hw.col, wav = Math.sin((f.anim || 0) * 8) * 0.8;
    c.fillStyle = col;
    if (hw.style === 'bandana') { c.beginPath(); c.moveTo(hx - 6, hy - 1); c.quadraticCurveTo(hx - 5.8, hy - 8.4, hx + 0.6, hy - 8); c.quadraticCurveTo(hx + 5.8, hy - 7.4, hx + 5.9, hy - 2.2); c.closePath(); c.fill(); c.fillStyle = '#fff'; [[-2, -5], [2, -6], [-4, -2.5]].forEach(([a, b]) => { c.beginPath(); c.arc(hx + a, hy + b, 0.45, 0, 7); c.fill(); }); c.fillStyle = col; c.beginPath(); c.moveTo(hx - 5.6, hy - 2); c.lineTo(hx - 10, hy - 1 + wav); c.lineTo(hx - 9, hy + 2 + wav); c.closePath(); c.fill(); }
    else if (hw.style === 'gear') { c.strokeStyle = col; c.lineWidth = 2.6; c.beginPath(); c.arc(hx - 0.4, hy - 1.2, 6.6, Math.PI * 0.62, Math.PI * 1.88); c.stroke(); c.beginPath(); c.roundRect(hx + 1.6, hy + 0.6, 3.6, 5.2, 1.4); c.fill(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 0.5; c.beginPath(); c.arc(hx - 0.4, hy - 1.2, 7.6, Math.PI * 1.1, Math.PI * 1.7); c.stroke(); }
    else { c.beginPath(); c.moveTo(hx - 6, hy - 3.6); c.quadraticCurveTo(hx, hy - 6.2, hx + 5.9, hy - 3.6); c.lineTo(hx + 5.9, hy - 1.8); c.quadraticCurveTo(hx, hy - 4.4, hx - 6, hy - 1.6); c.fill(); c.beginPath(); c.moveTo(hx - 5.6, hy - 2.8); c.lineTo(hx - 10.5, hy - 3 + wav); c.lineTo(hx - 10, hy - 1.4 + wav); c.lineTo(hx - 5.6, hy - 1.6); c.fill(); c.beginPath(); c.moveTo(hx - 5.6, hy - 2.4); c.lineTo(hx - 9.5, hy + 0.6 + wav); c.lineTo(hx - 8.6, hy + 1.4 + wav); c.closePath(); c.fill(); }
  }
  // face
  const brow = d.style === 4 ? shade(skin, 0.55) : shade(hair, 0.9), mg = cos.mouth;
  c.lineCap = 'round'; c.lineWidth = 0.8;
  const eyeOpen = (yy) => { c.fillStyle = '#f8fafc'; c.beginPath(); c.ellipse(hx + 3.4, hy - 0.6 + (yy || 0), 1.3, 0.95, 0, 0, 7); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(hx + 4, hy - 0.5 + (yy || 0), 0.6, 0, 7); c.fill(); };
  const line = (x1, y1, x2, y2, col, w) => { c.strokeStyle = col; c.lineWidth = w || 0.8; c.beginPath(); c.moveTo(hx + x1, hy + y1); c.lineTo(hx + x2, hy + y2); c.stroke(); };
  switch (ex) {
    case 'angry': eyeOpen(0.2); line(2, -2.8, 5, -1.6, brow, 0.9); c.fillStyle = '#3a0d0d'; c.beginPath(); c.ellipse(hx + 3.7, hy + 4, 1.6, 1.1, 0, 0, 7); c.fill(); c.fillStyle = mg; c.fillRect(hx + 2.2, hy + 3.2, 3, 0.7); break;
    case 'hurt': line(2.6, -0.6, 4.8, -0.4, '#111', 0.7); line(2, -3, 4.6, -3.4, brow, 0.8); c.fillStyle = '#3a0d0d'; c.beginPath(); c.ellipse(hx + 3.8, hy + 4.2, 1.2, 1.4, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(125,211,252,.85)'; c.beginPath(); c.ellipse(hx - 3.6, hy - 3.2, 0.6, 1, 0, 0, 7); c.fill(); break;
    case 'ko': line(2.6, -1.6, 4.6, 0.4, '#111', 0.6); line(2.6, 0.4, 4.6, -1.6, '#111', 0.6); c.fillStyle = '#3a0d0d'; c.beginPath(); c.ellipse(hx + 3.6, hy + 4.2, 1.4, 1, 0, 0, 7); c.fill(); break;
    case 'happy': c.strokeStyle = '#111'; c.lineWidth = 0.6; c.beginPath(); c.arc(hx + 3.5, hy - 0.2, 1.1, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); line(2.2, -2.6, 4.8, -2.8, brow); c.strokeStyle = '#3a0d0d'; c.lineWidth = 0.7; c.beginPath(); c.arc(hx + 3.6, hy + 2.8, 1.6, 0.3, 2.6); c.stroke(); break;
    case 'focus': eyeOpen(0.1); line(2.2, -2, 5, -1.9, brow, 0.9); line(2.6, 3.9, 4.8, 3.9, mg, 0.8); break;
    case 'tired': eyeOpen(0.4); line(2.2, -2.4, 4.8, -2.8, brow); c.fillStyle = '#3a0d0d'; c.beginPath(); c.ellipse(hx + 3.6, hy + 4, 1.2, 0.9, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(155,77,110,.55)'; c.beginPath(); c.ellipse(hx + 3.4, hy + 1.3, 1.4, 0.6, 0, 0, 7); c.fill(); break;
    default: eyeOpen(0); line(2.2, -2.3, 4.9, -2.3, brow, 0.9); line(2.8, 3.9, 4.8, 3.8, '#5a2a2a', 0.6);
  }
}

/* ---------- Backgrounds ---------- */
let arenaHD = null, gymHD = null, trainHD = null, hdSC = 0;
const AW = 360;
function hdCanvas(w, h) { const cnv = document.createElement('canvas'); cnv.width = Math.round(w * SC); cnv.height = Math.round(h * SC); const x = cnv.getContext('2d'); x.scale(SC, SC); return [cnv, x]; }
function ensureHD() { if (hdSC !== SC || !arenaHD) { hdSC = SC; arenaHD = makeArenaHD(); gymHD = makeGymHD(true); trainHD = makeGymHD(false); } }
function arch(x, x0, y0, w, h) { x.beginPath(); x.moveTo(x0, y0 + h); x.lineTo(x0, y0 + w / 2); x.arc(x0 + w / 2, y0 + w / 2, w / 2, Math.PI, 0); x.lineTo(x0 + w, y0 + h); x.closePath(); }
function makeArenaHD() {
  const [cnv, x] = hdCanvas(AW, H);
  let g = x.createLinearGradient(0, 0, 0, 120); g.addColorStop(0, '#060818'); g.addColorStop(1, '#141a36'); x.fillStyle = g; x.fillRect(0, 0, AW, H);
  for (let i = 0; i < 7; i++) {
    const wx = 18 + i * 50, wy = 10, ww = 26, wh = 62;
    x.fillStyle = '#0a0e22'; arch(x, wx - 2.5, wy - 2.5, ww + 5, wh + 5); x.fill();
    const wg = x.createLinearGradient(0, wy, 0, wy + wh); wg.addColorStop(0, '#1e3a8a'); wg.addColorStop(0.55, '#2563eb'); wg.addColorStop(1, '#7cb4fb'); x.fillStyle = wg; arch(x, wx, wy, ww, wh); x.fill();
    x.strokeStyle = 'rgba(6,10,28,.9)'; x.lineWidth = 1.1;
    for (let j = 1; j < 4; j++) { x.beginPath(); x.moveTo(wx + ww * j / 4, wy + 4); x.lineTo(wx + ww * j / 4, wy + wh); x.stroke(); }
    for (let j = 1; j < 6; j++) { x.beginPath(); x.moveTo(wx, wy + 8 + (wh - 8) * j / 6); x.lineTo(wx + ww, wy + 8 + (wh - 8) * j / 6); x.stroke(); }
    const gg = x.createRadialGradient(wx + ww / 2, wy + wh * 0.6, 4, wx + ww / 2, wy + wh * 0.6, 44); gg.addColorStop(0, 'rgba(96,165,250,.22)'); gg.addColorStop(1, 'rgba(96,165,250,0)'); x.fillStyle = gg; x.fillRect(wx - 34, wy - 20, ww + 68, wh + 60);
  }
  for (let i = 0; i < 8; i++) {
    const px = i * 50 - 1;
    const pg = x.createLinearGradient(px, 0, px + 14, 0); pg.addColorStop(0, '#140a06'); pg.addColorStop(0.5, '#3b2416'); pg.addColorStop(1, '#100805'); x.fillStyle = pg; x.fillRect(px, 0, 14, 112);
    x.fillStyle = '#b88a2e'; x.fillRect(px, 16, 14, 1.2); x.fillRect(px, 98, 14, 1.2); x.fillStyle = 'rgba(212,166,58,.5)'; x.fillRect(px + 1.2, 0, 0.7, 112);
    const lxp = px + 7, ly = 38;
    x.strokeStyle = '#5b4630'; x.lineWidth = 0.6; x.beginPath(); x.moveTo(lxp, 17); x.lineTo(lxp, ly - 5); x.stroke();
    const lg = x.createRadialGradient(lxp, ly, 1, lxp, ly, 24); lg.addColorStop(0, 'rgba(255,190,90,.6)'); lg.addColorStop(1, 'rgba(255,140,40,0)'); x.fillStyle = lg; x.fillRect(lxp - 26, ly - 26, 52, 52);
    x.fillStyle = '#c2410c'; x.beginPath(); x.ellipse(lxp, ly, 3, 4.4, 0, 0, 7); x.fill(); x.fillStyle = '#fde68a'; x.beginPath(); x.ellipse(lxp, ly, 1.4, 2.6, 0, 0, 7); x.fill();
    x.fillStyle = '#3b2416'; x.fillRect(lxp - 2, ly - 5, 4, 1); x.fillRect(lxp - 2, ly + 4, 4, 1);
  }
  x.fillStyle = '#080b18'; x.fillRect(0, 78, AW, 30);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 72; i++) {
    const cx = i * 5.1 + (row % 2) * 2.5 + rand(-1, 1), cy = 83 + row * 6 + rand(0, 2);
    x.fillStyle = `rgb(${14 + row * 6 + (Math.random() * 14 | 0)},${18 + row * 6 + (Math.random() * 14 | 0)},${34 + row * 8 + (Math.random() * 20 | 0)})`;
    x.beginPath(); x.arc(cx, cy, 2.1, 0, 7); x.fill(); x.beginPath(); x.roundRect(cx - 3, cy + 2, 6, 12, 2); x.fill();
    x.fillStyle = 'rgba(125,211,252,.22)'; x.fillRect(cx - 2.1, cy - 1.4, 0.6, 2.4);
  }
  g = x.createLinearGradient(0, 104, 0, 118); g.addColorStop(0, '#2a1410'); g.addColorStop(1, '#0f0608'); x.fillStyle = g; x.fillRect(0, 104, AW, 14);
  x.fillStyle = '#d4a63a'; x.fillRect(0, 104, AW, 1.2); x.fillRect(0, 116.6, AW, 0.8);
  x.font = `700 4.6px ${FONT_HD}`; x.textAlign = 'center'; x.fillStyle = 'rgba(251,191,36,.75)';
  for (let i = 0; i < 4; i++) x.fillText('P I X E L   B O X I N G', 45 + i * 90, 112.6);
  g = x.createLinearGradient(0, 118, 0, H); g.addColorStop(0, '#3e0d15'); g.addColorStop(0.4, '#661521'); g.addColorStop(1, '#320a10'); x.fillStyle = g; x.fillRect(0, 118, AW, H - 118);
  x.strokeStyle = 'rgba(0,0,0,.2)'; x.lineWidth = 0.5;
  for (let i = -12; i <= 12; i++) { x.beginPath(); x.moveTo(AW / 2 + i * 15, 118); x.lineTo(AW / 2 + i * 42, H); x.stroke(); }
  for (let j = 1; j < 7; j++) { const yy = 118 + Math.pow(j / 7, 1.6) * 62; x.beginPath(); x.moveTo(0, yy); x.lineTo(AW, yy); x.stroke(); }
  x.strokeStyle = 'rgba(251,191,36,.22)'; x.lineWidth = 1; x.beginPath(); x.ellipse(AW / 2, 150, 64, 12.5, 0, 0, 7); x.stroke(); x.beginPath(); x.ellipse(AW / 2, 150, 46, 8.8, 0, 0, 7); x.stroke();
  for (let i = 0; i < 7; i++) { const rg = x.createLinearGradient(0, 120, 0, 172); rg.addColorStop(0, 'rgba(96,165,250,.13)'); rg.addColorStop(1, 'rgba(96,165,250,0)'); x.fillStyle = rg; x.fillRect(20 + i * 50, 120, 22, 52); }
  [94, 100, 106].forEach((y, i) => { x.strokeStyle = ['#b91c1c', '#e5e7eb', '#1d4ed8'][i]; x.globalAlpha = 0.5; x.lineWidth = 0.9; x.beginPath(); x.moveTo(0, y); x.lineTo(AW, y); x.stroke(); }); x.globalAlpha = 1;
  for (let i = 0; i < 7; i++) { x.fillStyle = 'rgba(147,197,253,.04)'; x.beginPath(); x.moveTo(20 + i * 50, 20); x.lineTo(44 + i * 50, 20); x.lineTo(76 + i * 50, 172); x.lineTo(34 + i * 50, 172); x.closePath(); x.fill(); }
  const vg = x.createRadialGradient(AW / 2, 100, 60, AW / 2, 100, 230); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)'); x.fillStyle = vg; x.fillRect(0, 0, AW, H);
  return cnv;
}
function makeGymHD(props) {
  const [cnv, x] = hdCanvas(W, H);
  let g = x.createLinearGradient(0, 0, 0, 132); g.addColorStop(0, '#111827'); g.addColorStop(1, '#1f2a3d'); x.fillStyle = g; x.fillRect(0, 0, W, 132);
  for (let i = 0; i < 3; i++) {
    const wx = 36 + i * 108, wy = 12, ww = 40, wh = 34;
    x.fillStyle = '#0b0f19'; x.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
    const wg = x.createLinearGradient(0, wy, 0, wy + wh); wg.addColorStop(0, '#4c1d95'); wg.addColorStop(0.6, '#c2410c'); wg.addColorStop(1, '#f59e0b'); x.fillStyle = wg; x.fillRect(wx, wy, ww, wh);
    x.fillStyle = 'rgba(17,24,39,.85)'; x.fillRect(wx + ww / 2 - 0.6, wy, 1.2, wh); x.fillRect(wx, wy + wh / 2 - 0.6, ww, 1.2);
    const gg = x.createRadialGradient(wx + ww / 2, wy + wh, 2, wx + ww / 2, wy + wh, 60); gg.addColorStop(0, 'rgba(251,146,60,.18)'); gg.addColorStop(1, 'rgba(251,146,60,0)'); x.fillStyle = gg; x.fillRect(wx - 40, wy, ww + 80, 120);
  }
  g = x.createLinearGradient(0, 86, 0, 132); g.addColorStop(0, '#3b2a1e'); g.addColorStop(1, '#22170f'); x.fillStyle = g; x.fillRect(0, 86, W, 46);
  x.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < W; i += 16) x.fillRect(i, 86, 0.6, 46);
  x.fillStyle = '#b88a2e'; x.fillRect(0, 86, W, 0.8);
  [[70, 4, '#b91c1c', 'PIXEL GYM'], [196, 4, '#1d4ed8', 'NO PAIN · NO GAIN']].forEach(([bx, by, col, t]) => { x.fillStyle = col; x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + 60, by); x.lineTo(bx + 60, by + 9); x.lineTo(bx + 30, by + 12); x.lineTo(bx, by + 9); x.fill(); x.fillStyle = '#fde68a'; x.font = `800 4.4px ${FONT_HD}`; x.textAlign = 'center'; x.fillText(t, bx + 30, by + 7); });
  for (let i = 0; i < 4; i++) { const lxp = 20 + i * 92; x.strokeStyle = '#374151'; x.lineWidth = 0.5; x.beginPath(); x.moveTo(lxp, 0); x.lineTo(lxp, 8); x.stroke(); x.fillStyle = '#374151'; x.beginPath(); x.moveTo(lxp - 4, 11); x.lineTo(lxp + 4, 11); x.lineTo(lxp + 2, 8); x.lineTo(lxp - 2, 8); x.fill(); const cg = x.createLinearGradient(0, 11, 0, 132); cg.addColorStop(0, 'rgba(254,243,199,.12)'); cg.addColorStop(1, 'rgba(254,243,199,0)'); x.fillStyle = cg; x.beginPath(); x.moveTo(lxp - 4, 11); x.lineTo(lxp + 4, 11); x.lineTo(lxp + 26, 132); x.lineTo(lxp - 26, 132); x.fill(); }
  g = x.createLinearGradient(0, 132, 0, H); g.addColorStop(0, '#5b3a22'); g.addColorStop(1, '#2e1d11'); x.fillStyle = g; x.fillRect(0, 132, W, H - 132);
  x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 0.5; for (let j = 0; j < 6; j++) { const yy = 132 + Math.pow(j / 6, 1.4) * 48; x.beginPath(); x.moveTo(0, yy); x.lineTo(W, yy); x.stroke(); }
  for (let i = -10; i < 12; i++) { x.beginPath(); x.moveTo(160 + i * 18, 132); x.lineTo(160 + i * 34, H); x.stroke(); }
  x.fillStyle = 'rgba(255,255,255,.04)'; x.fillRect(0, 132, W, 4);
  x.fillStyle = '#1a120b'; x.fillRect(0, 130.5, W, 2);
  if (props) {
    for (let i = 0; i < 2; i++) { const lx0 = 8 + i * 17; const lg2 = x.createLinearGradient(lx0, 0, lx0 + 16, 0); lg2.addColorStop(0, '#334155'); lg2.addColorStop(0.5, '#64748b'); lg2.addColorStop(1, '#1e293b'); x.fillStyle = lg2; x.fillRect(lx0, 70, 16, 62); x.fillStyle = 'rgba(0,0,0,.35)'; for (let v = 0; v < 4; v++) x.fillRect(lx0 + 3, 76 + v * 2, 10, 0.8); x.fillStyle = '#cbd5e1'; x.fillRect(lx0 + 12, 100, 1.4, 6); }
    x.fillStyle = '#3b2412'; x.fillRect(52, 52, 40, 32); x.fillStyle = '#163024'; x.fillRect(54, 54, 36, 28); x.fillStyle = 'rgba(229,231,235,.85)'; x.font = `600 4.6px ${FONT_HD}`; x.textAlign = 'center'; x.fillText('1 · 2 · 3', 72, 62); x.fillText('JAB > STR', 72, 69); x.fillText('> HOOK !', 72, 76);
    drawSpeedBagHD(x, 117, 74, 0);
    drawHeavyBagHD(x, 162, 26, 0);
    x.fillStyle = '#9ca3af'; x.beginPath(); x.arc(206, 68, 1.6, 0, 7); x.fill(); x.strokeStyle = '#fbbf24'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(204, 69); x.bezierCurveTo(196, 92, 216, 92, 208, 69); x.stroke(); x.fillStyle = '#7c2d12'; x.fillRect(201, 84, 2, 6); x.fillRect(209, 84, 2, 6);
    x.fillStyle = '#0f172a'; x.fillRect(190, 128, 34, 3);
    const sg = x.createLinearGradient(0, 94, 0, 132); sg.addColorStop(0, '#5b3a1e'); sg.addColorStop(1, '#2b1a0c'); x.fillStyle = sg; x.fillRect(232, 96, 38, 36); x.fillStyle = '#7c5a32'; x.fillRect(230, 94, 42, 3);
    x.fillStyle = '#f59e0b'; x.beginPath(); x.roundRect(234, 52, 34, 11, 2); x.fill(); x.fillStyle = '#1a1328'; x.font = `800 6px ${FONT_HD}`; x.fillText('SHOP', 251, 60);
    [['#dc2626', 241], ['#2563eb', 251], ['#f59e0b', 261]].forEach(([col, gx]) => { const gg = x.createRadialGradient(gx - 1, 86, 0.5, gx, 87, 4); gg.addColorStop(0, shade(col, 1.5)); gg.addColorStop(1, shade(col, 0.6)); x.fillStyle = gg; x.beginPath(); x.ellipse(gx, 88, 3.6, 3.2, 0, 0, 7); x.fill(); });
    const pg = x.createLinearGradient(310, 0, 318, 0); pg.addColorStop(0, '#9ca3af'); pg.addColorStop(1, '#4b5563'); x.fillStyle = pg; x.fillRect(311, 68, 6, 64);
    ['#b91c1c', '#e5e7eb', '#1d4ed8'].forEach((col, i) => { x.strokeStyle = col; x.lineWidth = 1.2; x.beginPath(); x.moveTo(282, 80 + i * 14); x.lineTo(311, 80 + i * 14); x.stroke(); });
    x.fillStyle = '#334a68'; x.fillRect(278, 126, 42, 6);
  }
  const vg = x.createRadialGradient(160, 100, 70, 160, 100, 220); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.5)'); x.fillStyle = vg; x.fillRect(0, 0, W, H);
  return cnv;
}
function drawHeavyBagHD(x, cx, top, ang) {
  x.save(); x.translate(cx, top); x.rotate(ang || 0);
  x.strokeStyle = '#9ca3af'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(0, 0); x.lineTo(-4, 24); x.moveTo(0, 0); x.lineTo(4, 24); x.stroke();
  const g = x.createLinearGradient(-10, 0, 10, 0); g.addColorStop(0, '#3f0a0a'); g.addColorStop(0.35, '#b91c1c'); g.addColorStop(0.55, '#dc2626'); g.addColorStop(1, '#450a0a');
  x.fillStyle = g; x.beginPath(); x.roundRect(-10, 24, 20, 62, 5); x.fill();
  x.fillStyle = '#1f0707'; x.fillRect(-10, 28, 20, 2); x.fillRect(-10, 80, 20, 2);
  x.fillStyle = 'rgba(244,241,234,.85)'; x.fillRect(-10, 50, 20, 4); x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(-10, 53, 20, 1);
  x.restore();
}
function drawSpeedBagHD(x, sx, sy, wob) {
  const g = x.createLinearGradient(0, sy - 20, 0, sy - 16); g.addColorStop(0, '#7c5a32'); g.addColorStop(1, '#3b2412'); x.fillStyle = g; x.beginPath(); x.ellipse(sx, sy - 18, 19, 3, 0, 0, 7); x.fill();
  x.fillStyle = '#3b2412'; x.fillRect(sx - 1.5, sy - 40, 3, 20);
  const bx = sx + wob, bg = x.createRadialGradient(bx - 2, sy - 10, 0.6, bx, sy - 8, 8); bg.addColorStop(0, '#fbbf24'); bg.addColorStop(0.5, '#b45309'); bg.addColorStop(1, '#5a2a06');
  x.fillStyle = bg; x.beginPath(); x.moveTo(bx, sy - 16); x.bezierCurveTo(bx + 7, sy - 14, bx + 6, sy - 2, bx, sy); x.bezierCurveTo(bx - 6, sy - 2, bx - 7, sy - 14, bx, sy - 16); x.fill();
}

/* ---------- Fight rendering (cinematic) ---------- */
function textHD(t, x, y, size, col, align, weight, italic) {
  ctx.font = `${italic ? 'italic ' : ''}${weight || 700} ${size}px ${FONT_HD}`; ctx.textAlign = align || 'left'; ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = Math.max(0.8, size * 0.2); ctx.strokeText(t, x, y); ctx.fillStyle = col; ctx.fillText(t, x, y);
}
function para(x, y, w, h, slant) { ctx.beginPath(); ctx.moveTo(x + slant, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath(); }
function hudBar(f, right) {
  f.ghost = f.ghost == null ? f.hp : (f.hp < f.ghost ? f.ghost - Math.max(0.15, (f.ghost - f.hp) * 0.04) : f.hp);
  const r = clamp(f.hp / f.maxHp, 0, 1), gr = clamp(f.ghost / f.maxHp, 0, 1), sr = clamp(f.sta / f.maxSta, 0, 1);
  ctx.save(); if (right) { ctx.translate(W, 0); ctx.scale(-1, 1); }
  const x0 = 150, len = 116, y = 14, h = 3.4;
  ctx.fillStyle = 'rgba(0,0,0,.55)'; para(x0 - len - 3, y - 1, len + 3, h + 2, 3); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.75)'; para(x0 - len * gr, y, len * gr, h, 2.4); ctx.fill();
  const g = ctx.createLinearGradient(x0 - len, 0, x0, 0); g.addColorStop(0, r > 0.3 ? '#f59e0b' : '#dc2626'); g.addColorStop(1, r > 0.3 ? '#fde047' : '#f87171');
  ctx.fillStyle = g; para(x0 - len * r, y, len * r, h, 2.4); ctx.fill();
  ctx.fillStyle = '#22d3ee'; ctx.fillRect(x0 - len * 0.82 * sr, y + h + 1.3, len * 0.82 * sr, 1.1);
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 0.4; ctx.beginPath(); ctx.moveTo(x0 - len - 10, y + h + 4.2); ctx.lineTo(x0 - len * 0.35, y + h + 4.2); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.moveTo(x0 - len - 6, 5); ctx.lineTo(x0 - len + 5, 5); ctx.lineTo(x0 - len + 2, 7.6); ctx.lineTo(x0 - len - 9, 7.6); ctx.fill();
  for (let i = 0; i < 4; i++) {
    const on = f.meter >= (i + 1) * 25, cx = x0 - len + 8 + i * 6.5, cy = 26;
    ctx.fillStyle = on ? (f.meter >= 100 && Math.floor(performance.now() / 160) % 2 ? '#ffffff' : '#38bdf8') : 'rgba(56,189,248,.18)';
    ctx.beginPath(); ctx.moveTo(cx, cy - 2.2); ctx.lineTo(cx + 2.2, cy); ctx.lineTo(cx, cy + 2.2); ctx.lineTo(cx - 2.2, cy); ctx.fill();
  }
  for (let i = 0; i < f.kdRound; i++) { ctx.fillStyle = '#ef4444'; ctx.fillRect(x0 - len + 38 + i * 5, 24.6, 3, 3); }
  ctx.restore();
}
let dust = null;
function renderFightHD() {
  ensureHD();
  const p = G.p, c = G.c;
  const mid = (p.x + c.x) / 2, dd = Math.abs(c.x - p.x);
  let zt = clamp(1.2 - (dd - 34) / 260, 1.0, 1.2); if (G.slow > 0 && G.zoom) zt += 0.18;
  G.cam = G.cam || { x: mid, z: zt };
  G.cam.x += ((G.slow > 0 && G.zoom ? G.zoom.x : mid) - G.cam.x) * 0.1; G.cam.z += (zt - G.cam.z) * 0.08;
  const z = G.cam.z, vw = W / z, cx = clamp(G.cam.x, vw / 2, W - vw / 2);
  ctx.setTransform(SC, 0, 0, SC, 0, 0); ctx.imageSmoothingEnabled = true;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const bz = 1 + (z - 1) * 0.55;
  ctx.save(); ctx.translate(160, GROUND); ctx.scale(bz, bz); ctx.translate(-(160 + (cx - 160) * 0.5), -GROUND);
  ctx.drawImage(arenaHD, -20, 0, AW, H); ctx.restore();
  ctx.save(); ctx.translate(160, GROUND); ctx.scale(z, z); ctx.translate(-cx, -GROUND);
  if (G.shake > 0) ctx.translate(rand(-1.6, 1.6), rand(-1.6, 1.6));
  if (G.phase === 'intro' && G.round === 1 && G.entrance === 'ent_spot') {
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(-40, 0, W + 80, H);
    const sg = ctx.createLinearGradient(0, 0, 0, GROUND); sg.addColorStop(0, 'rgba(255,245,200,.05)'); sg.addColorStop(1, 'rgba(255,245,200,.28)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(p.x - 8, 0); ctx.lineTo(p.x + 8, 0); ctx.lineTo(p.x + 36, GROUND); ctx.lineTo(p.x - 36, GROUND); ctx.fill();
  }
  if (!dust) dust = Array.from({ length: 40 }, () => ({ x: rand(0, W), y: rand(20, 150), v: rand(2, 6), s: rand(0.3, 0.9) }));
  for (const m of dust) { m.y -= m.v * 0.016; m.x += Math.sin(m.y * 0.1) * 0.05; if (m.y < 10) { m.y = 160; m.x = rand(0, W); } ctx.fillStyle = 'rgba(255,230,180,.35)'; ctx.beginPath(); ctx.arc(m.x, m.y, m.s, 0, 7); ctx.fill(); }
  const order = (c.state === 'punch' || c.state === 'special') ? [p, c] : [c, p];
  for (const f of order) drawBoxerHD(ctx, f);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const s of G.fx) { ctx.fillStyle = s.col; ctx.beginPath(); ctx.arc(s.x, s.y, s.s * 0.6, 0, 7); ctx.fill(); }
  for (const s of G.sparks) { const a = 1 - s.t / 0.45; ctx.strokeStyle = s.col; ctx.globalAlpha = a; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(185,28,28,.65)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-40, 172); ctx.lineTo(W + 40, 172); ctx.stroke();
  for (const pp of G.popups) { ctx.globalAlpha = clamp((1 - pp.t) * 1.5, 0, 1); textHD(pp.text, pp.x, pp.y - pp.t * 16, pp.big ? 8.5 : 6.5, pp.color, 'center', 800, true); ctx.globalAlpha = 1; }
  if (G.phase === 'fight') {
    const bl = Math.floor(performance.now() / 220) % 2;
    if (p.counterWin > 0) textHD('COUNTER NOW!', p.x, GROUND - 98, 7, bl ? '#fde047' : '#fff', 'center', 800, true);
  }
  ctx.restore();
  // HUD
  ctx.setTransform(SC, 0, 0, SC, 0, 0);
  if (G.whiteT > 0) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(0, 0, W, H); }
  if (G.slow > 0) { ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, W, 10); ctx.fillRect(0, H - 10, W, 10); }
  const tg = ctx.createLinearGradient(0, 0, 0, 34); tg.addColorStop(0, 'rgba(0,0,0,.55)'); tg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = tg; ctx.fillRect(0, 0, W, 34);
  hudBar(p, false); hudBar(c, true);
  textHD(p.data.name.toUpperCase(), 48, 8, 5.2, '#fff', 'left', 600);
  textHD((G.rival ? '⚡ ' : '') + c.data.name.toUpperCase(), 272, 8, 5.2, G.rival ? '#c4b5fd' : '#fff', 'right', 600);
  textHD(Math.ceil(Math.max(0, p.hp) * 10) + ' / ' + p.maxHp * 10, 146, 11.6, 4, '#fcd34d', 'right', 600);
  textHD(Math.ceil(Math.max(0, c.hp) * 10) + ' / ' + c.maxHp * 10, 174, 11.6, 4, '#fcd34d', 'left', 600);
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 0.7;
  ctx.beginPath(); ctx.moveTo(152, 11); ctx.lineTo(152, 24); ctx.moveTo(168, 11); ctx.lineTo(168, 24); ctx.stroke();
  const tm = Math.ceil(Math.max(0, G.time));
  textHD(G.practice ? '∞' : String(tm), 160, 21.5, 9, tm <= 10 && !G.practice ? '#f87171' : '#fff', 'center', 500);
  textHD(G.practice ? 'PRACTICE' : 'ROUND ' + G.round, 160, 7.5, 3.8, '#cbd5e1', 'center', 600);
  if (p.hits >= 3 && G.clock - p.lastHit < 1.1) textHD(p.hits + ' HITS', 18, 44, 9, '#fb923c', 'left', 900, true);
  if (G.phase === 'fight') {
    const bl = Math.floor(performance.now() / 220) % 2;
    if (p.meter >= 100 && !G.tut) textHD('SPECIAL READY', 160, 40, 6.5, bl ? '#38bdf8' : '#fff', 'center', 800, true);
    else if (p.sta < 20) textHD('TIRED — step back to rest', 160, 40, 5, '#fbbf24', 'center', 600);
  }
  if (G.tut) renderTut();
  if (G.count && G.count.n > 0 && !G.count.tko) textHD(String(G.count.n), 160, 80, 30, '#fff', 'center', 300);
  if (G.count && G.count.who.isPlayer && !G.count.tko) {
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(110, 88, 100, 4); ctx.fillStyle = '#4ade80'; ctx.fillRect(110, 88, 100 * G.count.taps / G.count.need, 4);
  }
  if (G.banner) {
    const big = G.banner.length <= 12, sz = big ? 20 : 12;
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 70 - sz, W, sz + 8);
    ctx.fillStyle = '#fbbf24'; ctx.fillRect(40, 70 - sz, 240, 0.6); ctx.fillRect(40, 78, 240, 0.6);
    textHD(G.banner, 160, 74, sz, '#fff', 'center', 300);
  }
  if (G.phase === 'intro' && G.phaseT > G.introLen - 0.7) textHD('FIGHT', 160, 100, 18, '#fbbf24', 'center', 900, true);
  updateFightButtons(p);
}

/* ---------- Icons for buttons ---------- */
const ICONS = {
  glove: '<path d="M6.5 10.5a5 5 0 0 1 5-5h3.2a4.3 4.3 0 0 1 4.3 4.3v3a5.2 5.2 0 0 1-5.2 5.2H10l-.8 2.5H6.6l-.8-3.6z"/><path d="M6 14.5h5.5M14 5.5v3.5"/>',
  power: '<path d="M5.5 11.5a5 5 0 0 1 5-5h3a4 4 0 0 1 4 4v2.6a4.9 4.9 0 0 1-4.9 4.9H9.2l-.7 2.4H5.9l-.7-3.4z"/><path d="M20 4.5l2-1.8M21 9h2M18 2.2l.6-1.8M2.5 6l2 1.2"/>',
  dodge: '<path d="M18.5 14a7 7 0 1 1-2.6-8.6"/><path d="M16.5 2.2l-.6 3.3 3.3.6"/><path d="M8 12h7"/>',
  special: '<path d="M12 2.5l2.4 6.3 6.6.3-5.2 4.1 1.8 6.4L12 15.9 6.4 19.6l1.8-6.4L3 9.1l6.6-.3z"/>',
  shield: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>',
  bolt: '<path d="M13 2L4.5 13.5h6.5L10 22l9-12h-6.6z"/>',
  left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>',
};
const BTN_ICON = { punch: 'glove', power: 'power', weave: 'dodge', special: 'special', guard: 'shield', jab: 'glove', straight: 'glove', hook: 'glove', upper: 'glove', body: 'glove', left: 'left', right: 'right' };
function styleButtons() {
  document.querySelectorAll('.tb[data-k]').forEach(b => {
    const k = b.dataset.k; if (k === 'tech1' || k === 'tech2') return;
    if (!b.dataset.lbl) b.dataset.lbl = b.textContent.trim();
    if (isHD() && BTN_ICON[k]) b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONS[BTN_ICON[k]]}</svg><small>${b.dataset.lbl === '◀' || b.dataset.lbl === '▶' ? '' : b.dataset.lbl}</small>`;
    else b.textContent = b.dataset.lbl;
  });
}

/* ---------- Joystick ---------- */
function setupJoystick() {
  const base = $('joy'), knob = $('joyKnob'); let id = null, cx = 0, cy = 0, R = 1, flicked = false;
  const set = (dx, dy) => {
    const m = Math.hypot(dx, dy); if (m > R) { dx *= R / m; dy *= R / m; }
    knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    const nx = dx / R, ny = dy / R;
    input.held.left = nx < -0.3; input.held.right = nx > 0.3; input.held.guard = ny > 0.55 && Math.abs(nx) < 0.8;
    if (ny < -0.65 && !flicked) { flicked = true; press('weave'); }
    if (ny > -0.35) flicked = false;
  };
  base.addEventListener('pointerdown', e => { e.preventDefault(); audio(); id = e.pointerId; try { base.setPointerCapture(id); } catch (_) {} const r = base.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; R = r.width * 0.34; set(e.clientX - cx, e.clientY - cy); });
  base.addEventListener('pointermove', e => { if (e.pointerId === id) set(e.clientX - cx, e.clientY - cy); });
  const end = e => { if (e.pointerId !== id) return; id = null; knob.style.transform = ''; input.held.left = input.held.right = input.held.guard = false; flicked = false; };
  base.addEventListener('pointerup', end); base.addEventListener('pointercancel', end); base.addEventListener('lostpointercapture', end);
}
