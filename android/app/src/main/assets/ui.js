'use strict';
/* ================= Save, screens, input, loop ================= */
let save = null, scene = 'title', draft = null, editing = false;

function loadSave() {
  try { save = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { save = null; }
  if (!save || !save.fighter) { save = null; return; }
  // migrate older saves
  const f = save.fighter;
  f.cos = Object.assign({}, DEFAULT_COS, f.cos || {});
  f.spent = f.spent || {}; f.wins = f.wins || 0; f.losses = f.losses || 0;
  if (save.coins === undefined) save.coins = 50; save.beaten = save.beaten || 0;
  save.owned = Array.from(new Set([...(save.owned || []), ...FREE_ITEMS]));
  save.rival = save.rival || { stage: 0, wins: 0, losses: 0 };
  save.best = save.best || {}; save.ach = save.ach || {};
}
function writeSave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }
function grantRewards(xp, coins) {
  const f = save.fighter, start = f.level;
  f.xp += xp; save.coins += coins;
  while (f.xp >= xpNeeded(f.level)) { f.xp -= xpNeeded(f.level); f.level++; f.points += POINTS_PER_LEVEL; }
  writeSave();
  if (f.level >= 5) unlockAch('lvl5'); if (f.level >= 10) unlockAch('lvl10');
  return f.level - start;
}

/* ---------- Audio ---------- */
let AC = null;
function audio() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
function sfx(type) {
  const ac = AC; if (!ac || !settings.sound) return;
  const t = ac.currentTime, g = ac.createGain(); g.connect(ac.destination);
  if (type === 'bell') {
    [0, 0.35].forEach(d => { const o = ac.createOscillator(), gg = ac.createGain(); o.type = 'triangle'; o.frequency.value = 1320; o.connect(gg); gg.connect(ac.destination);
      gg.gain.setValueAtTime(0.25, t + d); gg.gain.exponentialRampToValueAtTime(0.001, t + d + 0.9); o.start(t + d); o.stop(t + d + 0.9); });
    return;
  }
  if (type === 'coin') {
    const o = ac.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(988, t); o.frequency.setValueAtTime(1319, t + 0.07);
    o.connect(g); g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25); o.start(t); o.stop(t + 0.25); return;
  }
  const len = type === 'heavy' ? 0.18 : type === 'block' ? 0.05 : 0.09;
  const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * len), ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
  const src = ac.createBufferSource(); src.buffer = buf;
  const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = type === 'heavy' ? 600 : type === 'block' ? 2500 : 1200;
  src.connect(fl); fl.connect(g); g.gain.value = type === 'heavy' ? 0.9 : 0.5; src.start(t);
}
function buzz(ms) { if (!settings.vibe) return; try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} }

/* ---------- Scenes ---------- */
function setScene(s) {
  scene = s;
  for (const id of ['title', 'create', 'panel']) $(id).classList.toggle('on', id === s);
  const canvasScene = s === 'fight' || s === 'gym' || s === 'train';
  $('stage').classList.toggle('on', canvasScene);
  $('ctlFight').style.display = s === 'fight' ? 'block' : 'none';
  $('ctlGym').style.display = s === 'gym' ? 'block' : 'none';
  $('ctlTrainWrap').style.display = s === 'train' ? 'block' : 'none';
  if (canvasScene) resize();
  window.scrollTo(0, 0);
  Music.play(s === 'fight' ? 'fight' : 'gym');
}
function panelHeader(title, extra) {
  return `<div class="row" style="justify-content:space-between;align-items:center;margin-bottom:8px">
    <h1>${title}</h1><div class="row" style="align-items:center">${extra || ''}<button class="btn" id="backGym">✕ Gym</button></div></div>`;
}
function bindBack() { $('backGym').onclick = () => enterGym(); }
function preview(id, data, w, h, gy, expr) {
  const c = $(id); if (!c) return; const x = prepCanvas(c, w, h);
  const d = mkDummy(data, 1, Math.round(w / 2) - 2, gy || h - 4); d.expr = expr || 'happy'; drawBoxer(x, d);
}

/* ---------- Create / edit ---------- */
function newFighterDraft() { return { name: '', skin: 1, hairColor: 0, style: 0, trunks: COLORS[0], gloves: COLORS[0], stance: 'peekaboo', build: 'middle', cos: Object.assign({}, DEFAULT_COS, { head: 'band_white' }) }; }
function renderCreate() {
  const d = draft, el = $('create');
  const isCol = k => k === 'trunks' || k === 'gloves';
  const sw = (key, arr, val) => arr.map((c, i) => `<button class="sw ${(isCol(key) ? c === val : i === val) ? 'sel' : ''}" style="background:${c}" data-set="${key}" data-v="${isCol(key) ? c : i}"></button>`).join('');
  el.innerHTML = `
  <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:6px">
    <h1>${editing ? 'EDIT YOUR LOOK' : 'CREATE YOUR FIGHTER'}</h1>
    <div class="row">${editing ? '<button class="btn" id="createCancel">Cancel</button>' : ''}<button class="btn gold" id="createDone">${editing ? 'SAVE' : 'DONE ▶'}</button></div>
  </div>
  <div class="row">
    <div style="width:150px;text-align:center">
      <div class="card"><canvas id="prevCv" class="px" width="72" height="88" style="width:126px;height:154px"></canvas></div>
      <label>Name</label><input type="text" id="nameIn" maxlength="16" placeholder="Your name" value="${esc(d.name)}">
    </div>
    <div class="col">
      <div class="card">
        <label>Skin</label><div class="swatches">${sw('skin', SKINS, d.skin)}</div>
        <label>Hair style</label><div class="opts">${STYLES.map((s, i) => `<button class="opt ${i === d.style ? 'sel' : ''}" data-set="style" data-v="${i}">${s}</button>`).join('')}</div>
        <label>Hair color</label><div class="swatches">${sw('hairColor', HAIRS, d.hairColor)}</div>
        <label>Trunks</label><div class="swatches">${sw('trunks', COLORS, d.trunks)}</div>
        <label>Gloves</label><div class="swatches">${sw('gloves', COLORS, d.gloves)}</div>
        <div class="muted">More gear (headbands, tattoos, special gloves) is in the gym shop.</div>
      </div>
      ${editing ? '' : `
      <div class="card"><h2>STANCE</h2><div class="opts">${Object.entries(STANCES).map(([k, s]) => `<button class="opt ${k === d.stance ? 'sel' : ''}" data-set="stance" data-v="${k}" style="width:48%"><b>${s.name}</b>${s.desc}<br><span style="color:#7dd3fc">Special: ${s.special}</span><br><span style="color:#c4b5fd">Unlocks: ${s.techs.map(t => TECHS[t.id].name + ' (Lv' + t.lvl + ')').join(', ')}</span></button>`).join('')}</div></div>
      <div class="card"><h2>PHYSIQUE</h2><div class="opts">${Object.entries(BUILDS).map(([k, b]) => `<button class="opt ${k === d.build ? 'sel' : ''}" data-set="build" data-v="${k}" style="width:31%"><b>${b.name}</b>${b.desc}<br>${Object.entries(b.stats).map(([s, v]) => STAT_NAMES[s].slice(0, 3) + ' ' + v).join(' · ')}</button>`).join('')}</div>
        <div class="muted">You also get ${START_POINTS} free stat points to spend at your locker.</div></div>`}
    </div>
  </div>`;
  preview('prevCv', d, 72, 88, 84, 'happy');
  el.querySelectorAll('[data-set]').forEach(b => b.onclick = () => {
    const k = b.dataset.set, v = b.dataset.v;
    d[k] = (k === 'stance' || k === 'build' || isCol(k)) ? v : +v;
    const sTop = el.scrollTop; renderCreate(); el.scrollTop = sTop;
  });
  $('nameIn').oninput = e => d.name = e.target.value;
  if ($('createCancel')) $('createCancel').onclick = () => renderLocker();
  $('createDone').onclick = () => {
    d.name = (d.name || '').trim() || 'Rookie';
    if (editing) { Object.assign(save.fighter, { name: d.name, skin: d.skin, style: d.style, hairColor: d.hairColor, trunks: d.trunks, gloves: d.gloves }); writeSave(); renderLocker(); }
    else {
      save = { fighter: Object.assign({}, d, { level: 1, xp: 0, points: START_POINTS, spent: {}, wins: 0, losses: 0 }), beaten: 0, coins: 50,
        owned: FREE_ITEMS.slice(), rival: { stage: 0, wins: 0, losses: 0 }, best: {}, ach: {} };
      writeSave(); GY = null; enterGym();
      setTimeout(() => {
        const m = document.createElement('div'); m.className = 'modal';
        m.innerHTML = `<div class="card" style="max-width:520px;font-size:14px"><h2>WELCOME TO THE GYM, ${esc(d.name).toUpperCase()}!</h2>
          <p>Tap the buttons at the bottom to go anywhere: <b>Locker</b> (stats), <b>Coach</b> (moves), <b>bags & rope</b> (training), <b>Shop</b>, <b>Ring</b> (fights).</p>
          <p>Here are 50 coins to start. Want Coach Abe to show you the basics first? (1 minute, you can't get hurt)</p>
          <div class="row" style="justify-content:flex-end"><button class="btn" data-n>Skip</button><button class="btn gold" data-y>Start tutorial</button></div></div>`;
        m.querySelector('[data-n]').onclick = () => m.remove(); m.querySelector('[data-y]').onclick = () => { m.remove(); startPractice(); };
        document.body.appendChild(m);
      }, 300);
    }
  };
}

/* ---------- Locker (stats) ---------- */
function renderLocker() {
  const f = save.fighter, st = fighterStats(f), S = STANCES[f.stance], need = xpNeeded(f.level), el = $('panel');
  el.innerHTML = panelHeader('LOCKER') + `
  <div class="row">
    <div style="width:170px">
      <div class="card" style="text-align:center">
        <canvas id="lockCv" class="px" width="72" height="88" style="width:118px;height:144px"></canvas>
        <div style="font-weight:bold;font-size:15px">${esc(f.name)}</div>
        <div class="muted">${S.name} · ${BUILDS[f.build].name}</div>
        <div style="margin-top:4px">LEVEL <b style="color:#f2c94c;font-size:18px">${f.level}</b></div>
        <div class="bar"><i style="width:${Math.round(100 * f.xp / need)}%;background:#7dd3fc"></i></div>
        <div class="muted">${f.xp} / ${need} XP · ◉ ${save.coins}</div>
        <div class="muted">Record ${f.wins}W - ${f.losses}L</div>
        <button class="btn small" id="editBtn" style="margin-top:6px">Edit look</button>
      </div>
    </div>
    <div class="col">
      <div class="card">
        <h2>STATS ${f.points ? `<span class="pill">${f.points} POINTS TO SPEND</span>` : ''}</h2>
        ${Object.keys(STAT_NAMES).map(k => `<div class="stat"><span>${STAT_NAMES[k]}</span><div class="bar"><i style="width:${100 * st[k] / STAT_CAP}%"></i></div>
          <b style="width:22px;text-align:right">${st[k]}</b><button class="btn small" data-plus="${k}" ${f.points && st[k] < STAT_CAP ? '' : 'disabled'}>+</button></div>`).join('')}
        <div class="row" style="justify-content:space-between;align-items:center;margin-top:6px">
          <span class="muted">+${POINTS_PER_LEVEL} points every level up</span>
          <button class="btn small" id="respecBtn">Reset points (free)</button>
        </div>
      </div>
      <div class="card muted">Power = punch damage · Speed = hand & foot speed · Stamina = energy & recovery · Chin = health & getting up · Defense = damage reduction</div>
      <div class="card"><h2>🏆 TROPHIES (${Object.keys(save.ach).length}/${ACHIEVEMENTS.length})</h2>
        ${ACHIEVEMENTS.map(a => `<div style="font-size:12px;margin:3px 0;${save.ach[a.id] ? '' : 'opacity:.5'}">${save.ach[a.id] ? '✅' : '⬜'} <b>${a.name}</b> — ${a.desc} <span style="color:#f2c94c">+${a.coins}◉</span></div>`).join('')}</div>
      <div class="row" style="justify-content:flex-end"><button class="btn small red" id="resetSave">Delete fighter</button></div>
    </div>
  </div>`;
  bindBack(); preview('lockCv', f, 72, 88, 84);
  el.querySelectorAll('[data-plus]').forEach(b => b.onclick = () => {
    const k = b.dataset.plus; if (!f.points) return; f.spent[k] = (f.spent[k] || 0) + 1; f.points--; writeSave();
    const s = el.scrollTop; renderLocker(); el.scrollTop = s;
  });
  $('respecBtn').onclick = () => { let t = 0; for (const k in f.spent) t += f.spent[k]; f.points += t; f.spent = {}; writeSave(); renderLocker(); };
  $('editBtn').onclick = () => { editing = true; draft = Object.assign({}, f); renderCreate(); setScene('create'); };
  $('resetSave').onclick = () => confirmBox('Delete your fighter and all progress? This can\'t be undone.', () => {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {} save = null; GY = null; editing = false; draft = newFighterDraft(); renderCreate(); setScene('create');
  });
  setScene('panel');
}

/* ---------- Coach (moves) ---------- */
function renderCoach() {
  const f = save.fighter, S = STANCES[f.stance], el = $('panel');
  el.innerHTML = panelHeader('COACH ABE\'S BOARD') + `
  <div class="row">
    <div class="col">
      <div class="card"><h2>BASIC MOVES</h2>
        <div class="muted" style="color:#ddd">Jab (fast, long) · Straight (strong, long) · Hook (close, strong) · Uppercut (close, strongest) · Liver Blow (body, drains stamina)</div>
        <div class="muted" style="margin-top:4px">GUARD blocks head shots. WEAVE slips head shots — punch right after for a COUNTER.</div>
      </div>
      <div class="card"><h2>SPECIAL (fills by landing punches)</h2>
        <b style="color:#7dd3fc">${S.special}</b> <span class="muted">— ${SPECIAL_DESC[S.special]}</span></div>
      <div class="card"><h2>TECHNIQUES</h2>
        ${S.techs.map(t => { const T = TECHS[t.id], open = f.level >= t.lvl;
          return `<div style="margin:4px 0;${open ? '' : 'opacity:.5'}"><b style="color:#c4b5fd">${T.name}</b> ${open ? '<span style="color:#4ade80">✓ unlocked</span>' : `<span class="pill">Lv ${t.lvl}</span>`}<br><span class="muted">${T.desc} (${T.cd}s cooldown)</span></div>`; }).join('')}
      </div>
    </div>
    <div class="col">
      <div class="card"><h2>COMBOS</h2><div class="muted">Throw these in order, quickly, for bonus damage. The last punch gets the bonus.</div>
        ${COMBOS.slice().reverse().map(c => `<div class="combo"><b>${c.name}</b><span>${c.seq.map(s => `<i>${BTN_NAME[s]}</i>`).join('›')}</span><em>x${c.mul}${c.guardBreak ? ' · breaks guard' : ''}</em></div>`).join('')}
      </div>
    </div>
  </div>`;
  bindBack(); setScene('panel');
}

/* ---------- Ring (ladder) ---------- */
function renderRing() {
  const el = $('panel'), r = save.rival;
  const rivalCard = rivalReady() ? `<div class="card" style="border-color:#9333ea"><div class="row" style="align-items:center;justify-content:space-between">
      <div><b style="color:#c4b5fd">⚡ RIVAL CHALLENGE</b><br><span class="muted">${RIVAL.name} wants a fight (round ${r.stage + 1} of 3)</span></div>
      <button class="btn small" id="rivalBtn" style="background:#9333ea">Face rival</button></div></div>` :
    (r.stage >= 3 ? `<div class="card muted">⚡ You beat your rival ${RIVAL.name} for good. Record vs rival: ${r.wins}W-${r.losses}L</div>` :
      `<div class="card muted">⚡ Your rival will show up after more ladder wins…</div>`);
  const practiceCard = `<div class="card"><div class="row" style="align-items:center;justify-content:space-between">
      <div><b>🥊 PRACTICE WITH COACH ABE</b><br><span class="muted">${save.tutorialDone ? 'Free sparring. You can\'t get hurt.' : 'Learn the basics in 1 minute.'}</span></div>
      <button class="btn small" id="practiceBtn">${save.tutorialDone ? 'Spar' : 'Tutorial'}</button></div></div>`;
  el.innerHTML = panelHeader('THE RING') + practiceCard + rivalCard + `<div class="card" style="padding:4px 6px"><h2 style="margin:4px 2px">FIGHT LADDER</h2>
    <div class="ladder">${OPPONENTS.map((o, i) => {
      const open = i <= save.beaten, done = i < save.beaten;
      return `<div class="opp" style="${open ? '' : 'opacity:.45'}"><canvas class="px" width="40" height="44" id="opp${i}" style="width:40px;height:44px"></canvas>
        <div class="nm"><b>${o.champ ? '👑 ' : ''}${esc(o.name)}</b><br>Lv ${o.lvl} · ${STANCES[o.stance].name}<br><span class="muted">${o.tag}</span></div>
        ${done ? '<span style="color:#4ade80">✓</span>' : ''}
        <button class="btn small ${open && !done ? 'gold' : ''}" data-fight="${i}" ${open ? '' : 'disabled'}>${done ? 'Rematch' : open ? 'FIGHT' : '🔒'}</button></div>`;
    }).join('')}</div></div>`;
  bindBack();
  OPPONENTS.forEach((o, i) => { const c = prepCanvas($('opp' + i), 40, 44); const d = mkDummy(oppData(o), 1, 18, 84); d.expr = 'focus'; c.save(); c.scale(0.5, 0.5); drawBoxer(c, d); c.restore(); });
  el.querySelectorAll('[data-fight]').forEach(b => b.onclick = () => startFight(+b.dataset.fight));
  if ($('rivalBtn')) $('rivalBtn').onclick = renderRivalIntro;
  $('practiceBtn').onclick = startPractice;
  setScene('panel');
}
function renderRivalIntro() {
  const r = save.rival, opp = rivalOpp(), el = $('panel');
  el.innerHTML = `<div style="text-align:center;padding-top:3vh">
    <h1 style="color:#c4b5fd">⚡ RIVAL CHALLENGE ⚡</h1>
    <div class="row" style="justify-content:center;align-items:center;gap:16px;margin-top:8px">
      <canvas id="rivCv" class="px" width="72" height="88" style="width:118px;height:144px"></canvas>
      <div class="card" style="max-width:360px;text-align:left">
        <b>${RIVAL.name}</b> <span class="muted">Lv ${opp.lvl} · ${STANCES[opp.stance].name}</span>
        <p style="font-size:14px">"${RIVAL.intro[r.stage]}"</p>
        <div class="muted">He switched to ${STANCES[opp.stance].name} to beat your ${STANCES[save.fighter.stance].name}. Win for double coins${r.stage === 2 ? ' and his headband' : ''}.</div>
      </div>
    </div>
    <div style="margin-top:12px;display:flex;gap:10px;justify-content:center">
      <button class="btn" id="laterBtn">Not now</button><button class="btn" style="background:#9333ea" id="goRival">FIGHT!</button>
    </div></div>`;
  const d = mkDummy(oppData(opp), -1, 36, 84); d.expr = 'angry'; d.state = 'block';
  const c = prepCanvas($('rivCv'), 72, 88); drawBoxer(c, d);
  $('laterBtn').onclick = renderRing;
  $('goRival').onclick = () => startFight(-1, true);
  setScene('panel');
}

/* ---------- Shop ---------- */
let shopTry = null;
function renderShop(tab) {
  const f = save.fighter, el = $('panel');
  if (!shopTry || shopTry.tab !== tab) shopTry = { tab, id: f.cos[tab] };
  const items = SHOP.filter(i => i.type === tab && (i.price >= 0 || save.owned.includes(i.id)));
  el.innerHTML = panelHeader('SHOP', `<b style="color:#f2c94c;margin-right:8px">◉ ${save.coins}</b>`) + `
  <div class="opts">${Object.entries(SHOP_TABS).map(([k, n]) => `<button class="opt ${k === tab ? 'sel' : ''}" data-tab="${k}">${n}</button>`).join('')}</div>
  <div class="row">
    <div style="width:150px" class="card" ><canvas id="shopCv" class="px" width="72" height="88" style="width:126px;height:154px"></canvas>
      <div class="muted" style="text-align:center">${tab === 'entrance' ? 'Plays when you enter the ring' : 'Tap an item to try it on'}</div></div>
    <div class="col">${items.map(it => {
      const own = save.owned.includes(it.id), eq = f.cos[tab] === it.id, sel = shopTry.id === it.id;
      return `<div class="opp shopitem ${sel ? 'sel' : ''}" data-try="${it.id}">
        ${it.col ? `<span class="sw" style="background:${it.col};display:inline-block"></span>` : ''}
        <div class="nm"><b>${it.name}</b>${it.price < 0 ? '<br><span class="muted">Special reward</span>' : ''}</div>
        ${eq ? '<span style="color:#4ade80">EQUIPPED</span>' : own ? `<button class="btn small" data-equip="${it.id}">Equip</button>` :
          `<button class="btn small gold" data-buy="${it.id}" ${save.coins >= it.price ? '' : 'disabled'}>◉ ${it.price}</button>`}</div>`;
    }).join('')}</div>
  </div>`;
  bindBack();
  const tryData = Object.assign({}, f, { cos: Object.assign({}, f.cos, { [tab]: shopTry.id }) });
  preview('shopCv', tryData, 72, 88, 84, tab === 'mouth' ? 'angry' : 'happy');
  el.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => renderShop(b.dataset.tab));
  el.querySelectorAll('[data-try]').forEach(b => b.onclick = e => { if (e.target.tagName === 'BUTTON') return; shopTry.id = b.dataset.try; const s = el.scrollTop; renderShop(tab); el.scrollTop = s; });
  el.querySelectorAll('[data-equip]').forEach(b => b.onclick = () => { f.cos[tab] = b.dataset.equip; shopTry.id = b.dataset.equip; writeSave(); renderShop(tab); });
  el.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => {
    const it = SHOP_BY_ID[b.dataset.buy];
    confirmBox(`Buy <b>${it.name}</b> for ◉ ${it.price} coins?`, () => {
      if (save.coins < it.price) return; save.coins -= it.price; save.owned.push(it.id); f.cos[tab] = it.id; shopTry.id = it.id; writeSave(); sfx('coin'); unlockAch('shopper'); renderShop(tab);
    });
  });
  setScene('panel');
}

/* ---------- Fight results ---------- */
function showResult() {
  const r = G.result, f = save.fighter, o = G.opp, isRival = G.rival;
  let xp = Math.round((50 + 25 * o.lvl) * (r.win ? 1 : 0.4)) + (r.win && r.method !== 'Decision' ? 25 : 0);
  if (o.lvl > f.level) xp = Math.round(xp * (1 + 0.1 * Math.min(5, o.lvl - f.level)));
  let coins = r.win ? 40 + 10 * o.lvl : 15; if (isRival && r.win) coins *= 2;
  xp = Math.round(xp * D().reward); coins = Math.round(coins * D().reward);
  if (r.win) { unlockAch('first_win'); if (r.method !== 'Decision') unlockAch('first_ko'); if (isRival) unlockAch('rival1'); if (o.champ) unlockAch('champ'); }
  let extra = '';
  if (r.win) { f.wins++; if (!isRival && G.oppIndex === save.beaten) save.beaten++; } else f.losses++;
  let line = '';
  if (isRival) {
    const st = save.rival.stage;
    if (r.win) { line = RIVAL.win[st]; save.rival.wins++; save.rival.stage++; if (st === 2 && !save.owned.includes('band_purple')) { save.owned.push('band_purple'); extra = '<div style="color:#c4b5fd">You got the <b>Rival\'s Headband</b>! Equip it in the shop.</div>'; } }
    else { line = RIVAL.lose[st]; save.rival.losses++; }
  }
  const lv = grantRewards(xp, coins);
  const champ = r.win && o.champ, p = G.p;
  $('panel').innerHTML = `<div style="text-align:center;padding-top:3vh">
    <h1 style="font-size:30px;color:${r.win ? '#f2c94c' : '#ef4444'}">${champ ? '👑 NEW CHAMPION! 👑' : r.win ? 'YOU WIN!' : 'YOU LOST'}</h1>
    <div style="margin:6px 0 10px">${r.win ? 'by ' : ''}${r.method}${r.method === 'Decision' ? '' : ' in round ' + G.round} vs ${esc(o.name)}</div>
    ${line ? `<div class="card" style="display:inline-block;max-width:420px;border-color:#9333ea"><b style="color:#c4b5fd">${RIVAL.name}:</b> "${line}"</div><br>` : ''}
    <div class="card" style="display:inline-block;min-width:280px;text-align:left">
      <div>Punches landed: <b>${p.landed}</b> / ${p.thrown} · Best streak: <b>${p.bestCombo}</b> · Combos: <b>${p.combosLanded}</b></div>
      <div>XP earned: <b style="color:#7dd3fc">+${xp}</b> · Coins: <b style="color:#f2c94c">+${coins} ◉</b></div>
      ${lv ? `<div style="color:#f2c94c;font-weight:bold;margin-top:4px">LEVEL UP! Now level ${f.level} · +${lv * POINTS_PER_LEVEL} stat points</div>` : ''}
      ${lv && STANCES[f.stance].techs.some(t => t.lvl > f.level - lv && t.lvl <= f.level) ? `<div style="color:#c4b5fd;font-weight:bold">NEW TECHNIQUE UNLOCKED! Check the Coach's board.</div>` : ''}
      ${extra}
      ${!r.win ? '<div class="muted" style="margin-top:4px">Tip: spend your points, train on the bags, or try weaving and countering.</div>' : ''}
    </div>
    <div style="margin-top:12px;display:flex;gap:10px;justify-content:center">
      ${isRival ? '' : '<button class="btn" id="rematchBtn">Rematch</button>'}<button class="btn gold" id="contBtn">Back to gym ▶</button>
    </div></div>`;
  const idx = G.oppIndex; G = null;
  $('contBtn').onclick = () => enterGym();
  if ($('rematchBtn')) $('rematchBtn').onclick = () => startFight(idx);
  setScene('panel');
}

/* ---------- Dialogs ---------- */
function alertBox(html) {
  const d = document.createElement('div'); d.className = 'modal';
  d.innerHTML = `<div class="card" style="max-width:560px;max-height:90vh;overflow:auto;font-size:13px">${html}<div style="text-align:right"><button class="btn gold">OK</button></div></div>`;
  d.querySelector('button').onclick = () => d.remove(); document.body.appendChild(d);
}
function confirmBox(html, yes) {
  const d = document.createElement('div'); d.className = 'modal';
  d.innerHTML = `<div class="card" style="max-width:420px;font-size:14px"><p>${html}</p><div class="row" style="justify-content:flex-end"><button class="btn" data-n>Cancel</button><button class="btn gold" data-y>Yes</button></div></div>`;
  d.querySelector('[data-n]').onclick = () => d.remove(); d.querySelector('[data-y]').onclick = () => { d.remove(); yes(); };
  document.body.appendChild(d);
}

/* ---------- Input ---------- */
const input = { held: { left: false, right: false, guard: false }, buffer: null };
function resetInput() { input.buffer = null; for (const k in input.held) input.held[k] = false; document.querySelectorAll('.tb.down').forEach(b => b.classList.remove('down')); }
function press(k) {
  audio();
  if (k in input.held) { input.held[k] = true; return; }
  if (scene === 'fight' && G && G.phase !== 'end') input.buffer = { k, t: performance.now() };
}
function release(k) { if (k in input.held) input.held[k] = false; }

/* ---------- Layout / loop ---------- */
function resize() {
  const s = Math.min(window.innerWidth / W, window.innerHeight / H), cw = Math.floor(W * s), ch = Math.floor(H * s);
  cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5), k = isHD() ? Math.max(2, Math.min(6, (cw * dpr) / W)) : 3;
  const nw = Math.round(W * k), nh = Math.round(H * k);
  if (cv.width !== nw || cv.height !== nh) { cv.width = nw; cv.height = nh; }
  SC = cv.width / W;
}
window.addEventListener('resize', resize);
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  requestAnimationFrame(loop);
  try {
    if (scene === 'fight') { updateFight(dt); renderFight(); }
    else if (scene === 'gym') { updateGym(dt); renderGym(); }
    else if (scene === 'train') { updateTrain(dt); renderTrain(); }
  } catch (e) { console.error(e); }
}
function setPaused(v) { if (!G) return; G.paused = v; $('pauseMenu').style.display = v ? 'flex' : 'none'; }
window.onAppPause = () => { Music.stop(); if (scene === 'fight' && G && G.phase !== 'end') setPaused(true); };
window.onAppResume = () => { Music.play(scene === 'fight' ? 'fight' : 'gym'); };
window.onAndroidBack = () => {
  const m = document.querySelector('.modal'); if (m) { m.remove(); return true; }
  if (scene === 'fight') { if (G && G.phase !== 'end') setPaused(!G.paused); return true; }
  if (scene === 'train') { T = null; enterGym(); return true; }
  if (scene === 'panel' && settingsBack) { $('setDone').click(); return true; }
  if (scene === 'panel' || (scene === 'create' && save)) { enterGym(); return true; }
  return false;
};

function init() {
  loadSave(); setupJoystick(); applySettings();
  $('verTxt').textContent = 'v' + VERSION;
  $('titleSettings').onclick = () => renderSettings(() => setScene('title'));
  $('gearBtn').onclick = () => renderSettings(() => enterGym());
  $('pauseSettings').onclick = () => renderSettings(() => { setScene('fight'); applySettings(); });
  document.querySelectorAll('#gymNav [data-st]').forEach(b => b.addEventListener('click', () => { audio(); const st = STATIONS.find(s => s.id === b.dataset.st); if (GY) GY.me.x = st.x; openStation(st.id); }));
  drawTitle();
  $('startBtn').onclick = () => { audio(); if (save) enterGym(); else { editing = false; draft = newFighterDraft(); renderCreate(); setScene('create'); } };
  document.querySelectorAll('.tb[data-k]').forEach(b => {
    const k = b.dataset.k;
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('down'); try { b.setPointerCapture(e.pointerId); } catch (_) {} press(k); });
    const up = () => { b.classList.remove('down'); release(k); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
  });
  $('getup').addEventListener('pointerdown', e => {
    e.preventDefault(); if (!G || !G.count || !G.count.who.isPlayer) return;
    G.count.taps++; buzz(10); if (G.count.taps >= G.count.need) standUp(G.p);
  });
  cv.addEventListener('pointerdown', e => {
    if (scene !== 'gym') return; const r = cv.getBoundingClientRect(); gymTap((e.clientX - r.left) / r.width * W);
  });
  $('pauseBtn').onclick = () => setPaused(true);
  $('resumeBtn').onclick = () => setPaused(false);
  $('quitBtn').onclick = () => { if (G && G.practice) return quitPractice(false); G = null; setPaused(false); enterGym(); };
  $('trainQuit').onclick = () => { T = null; enterGym(); };
  const keys = { a: 'left', d: 'right', s: 'guard', w: 'weave', j: 'jab', k: 'straight', l: 'hook', i: 'upper', u: 'body', ' ': 'special', q: 'tech1', e: 'tech2', p: 'punch', o: 'power' };
  window.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (scene === 'train' && !e.repeat) { const m = { ' ': T && T.type === 'rope' ? 'jump' : 'punch', j: 'L', k: 'R' }[e.key.toLowerCase()]; if (m) { trainPress(m); e.preventDefault(); } return; }
    const k = keys[e.key.toLowerCase()]; if (k && !e.repeat) { press(k); e.preventDefault(); }
    if (scene === 'gym' && e.key === 'Enter' && GY && GY.near) openStation(GY.near.id);
  });
  window.addEventListener('keyup', e => { const k = keys[e.key.toLowerCase()]; if (k) release(k); });
  setScene('title');
  requestAnimationFrame(loop);
}
init();
