'use strict';
/* ================= Pixel Boxing — data =================
   Every fighter here is an original character. Technique names are
   real-world boxing terms. */

const VERSION = '0.3.0';
const SAVE_KEY = 'pixelboxing_save_v1';
const W = 320, H = 180, GROUND = 158, ROUND_TIME = 60, ROUNDS = 3, GAP = 34;
const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const SKINS = ['#ffdbac', '#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#5c3a1e'];
const HAIRS = ['#1a1a1a', '#5a3825', '#c9a15a', '#b03a2e', '#e8e8e8', '#2e4fa8'];
const STYLES = ['Short', 'Spiky', 'Afro', 'Mohawk', 'Bald', 'Long', 'Buzz'];
const COLORS = ['#d62828', '#1d4ed8', '#f2c94c', '#16a34a', '#111111', '#ffffff', '#9333ea', '#f97316'];

const STANCES = {
  peekaboo: { name: 'Peekaboo', desc: 'Tight high guard, bobs and weaves. Hits harder up close.', special: 'Dempsey Roll',
    block: 0.85, weaveDur: 300, closeBonus: 1.2, range: 0, jabBonus: 1, moveMul: 1, counterMul: 1.5, powMul: 1, pref: 39,
    techs: [{ lvl: 4, id: 'shovel' }, { lvl: 8, id: 'pivot' }] },
  outboxer: { name: 'Out-Boxer', desc: 'Long reach and quick feet. Jabs and straights hit harder.', special: 'Flicker Barrage',
    block: 0.7, weaveDur: 340, closeBonus: 1, range: 10, jabBonus: 1.25, moveMul: 1.2, counterMul: 1.5, powMul: 1, pref: 63,
    techs: [{ lvl: 4, id: 'doublejab' }, { lvl: 8, id: 'checkhook' }] },
  counter: { name: 'Counter-Puncher', desc: 'Shoulder-roll defense. Counters hit twice as hard.', special: 'Cross Counter',
    block: 0.75, weaveDur: 320, closeBonus: 1, range: 3, jabBonus: 1, moveMul: 1, counterMul: 2.0, powMul: 1, pref: 51,
    techs: [{ lvl: 4, id: 'roll' }, { lvl: 8, id: 'pull' }] },
  slugger: { name: 'Slugger', desc: 'Raw power and a sturdy guard. Every punch hits harder.', special: 'Gazelle Punch',
    block: 0.75, weaveDur: 380, closeBonus: 1.05, range: 0, jabBonus: 1, moveMul: 0.9, counterMul: 1.5, powMul: 1.2, pref: 41,
    techs: [{ lvl: 4, id: 'overhand' }, { lvl: 8, id: 'crusher' }] },
};
const SPECIAL_DESC = {
  'Dempsey Roll': 'Rush in weaving side to side and unload 8 hooks. Head punches can\'t touch you while it rolls.',
  'Flicker Barrage': 'Six snapping long-range jabs from the hip. Keeps anyone at bay.',
  'Cross Counter': 'Wait in a trap stance. If they throw at your head, you slip it and land a huge counter.',
  'Gazelle Punch': 'Crouch, spring forward and launch a guard-breaking uppercut.',
};
const BUILDS = {
  light: { name: 'Lightweight', desc: 'Fast hands and feet.', stats: { pow: 3, spd: 7, sta: 6, chn: 3, def: 4 }, scale: 0.88 },
  middle: { name: 'Middleweight', desc: 'Balanced in every way.', stats: { pow: 5, spd: 5, sta: 5, chn: 4, def: 4 }, scale: 1 },
  heavy: { name: 'Heavyweight', desc: 'Huge power, granite chin, slower.', stats: { pow: 7, spd: 3, sta: 4, chn: 6, def: 3 }, scale: 1.14 },
};
const STAT_NAMES = { pow: 'Power', spd: 'Speed', sta: 'Stamina', chn: 'Chin', def: 'Defense' };
const STAT_CAP = 40, START_POINTS = 5, POINTS_PER_LEVEL = 3;
const xpNeeded = lvl => 60 + 40 * lvl;

const PUNCHES = {
  jab:      { id: 'jab', name: 'Jab', dmg: 4, range: 66, start: 90, active: 70, rec: 130, cost: 5, target: 'head' },
  straight: { id: 'straight', name: 'Straight', dmg: 9, range: 63, start: 170, active: 80, rec: 220, cost: 10, target: 'head' },
  hook:     { id: 'hook', name: 'Hook', dmg: 11, range: 49, start: 190, active: 90, rec: 250, cost: 12, target: 'head' },
  upper:    { id: 'upper', name: 'Uppercut', dmg: 13, range: 42, start: 210, active: 90, rec: 300, cost: 14, target: 'head' },
  body:     { id: 'body', name: 'Liver Blow', dmg: 10, range: 49, start: 180, active: 90, rec: 250, cost: 11, target: 'body' },
};
const JAB2 = Object.assign({}, PUNCHES.jab, { id: 'jab2', start: 60, dmg: 5, cost: 3, anim: 'jab' });

const TECHS = {
  shovel: { name: 'Shovel Hook', short: 'SHOVEL', desc: 'Half hook, half uppercut from close range. Cuts through the guard.', kind: 'punch', cd: 4,
    def: { id: 'shovel', dmg: 15, range: 44, start: 170, active: 90, rec: 260, cost: 14, target: 'head', anim: 'upper', guardBreak: true } },
  pivot: { name: 'Pivot Hook', short: 'PIVOT', desc: 'Step in at an angle and crack a hook from the side.', kind: 'punch', cd: 5,
    def: { id: 'pivot', dmg: 14, range: 52, start: 160, active: 90, rec: 260, cost: 14, target: 'head', anim: 'hook', dash: 20 } },
  doublejab: { name: 'Double Jab Step', short: '2x JAB', desc: 'Two snapping jabs, then step back out of range.', kind: 'punch', cd: 3,
    def: Object.assign({}, PUNCHES.jab, { id: 'djab', start: 70, dmg: 5, anim: 'jab' }), queue: ['jab2', 'backstep'] },
  checkhook: { name: 'Check Hook', short: 'CHECK', desc: 'Pivot away and hook. Counts as a counter if they were rushing or punching.', kind: 'punch', cd: 4,
    def: { id: 'check', dmg: 12, range: 54, start: 140, active: 90, rec: 240, cost: 12, target: 'head', anim: 'hook', checkHook: true }, queue: ['backstep'] },
  roll: { name: 'Shoulder Roll', short: 'ROLL', desc: 'Roll every punch off your shoulder for a moment, then counter.', kind: 'parry', cd: 5, dur: 750 },
  pull: { name: 'Pull Counter', short: 'PULL', desc: 'Lean away from a head punch and fire back a straight as a counter.', kind: 'pull', cd: 5, dur: 650 },
  overhand: { name: 'Overhand Right', short: 'OVERHAND', desc: 'Slow looping bomb over the top. Huge damage.', kind: 'punch', cd: 6,
    def: { id: 'overhand', dmg: 21, range: 56, start: 330, active: 100, rec: 340, cost: 20, target: 'head', anim: 'overhand', guardBreak: true } },
  crusher: { name: 'Body Crusher', short: 'CRUSH', desc: 'Heavy shot to the ribs that drains a big chunk of stamina.', kind: 'punch', cd: 5,
    def: { id: 'crusher', dmg: 15, range: 46, start: 230, active: 90, rec: 300, cost: 16, target: 'body', anim: 'body', guardBreak: true, staDrain: 30 } },
};

const COMBOS = [
  { name: 'FULL HOUSE', seq: ['jab', 'straight', 'hook', 'upper'], mul: 1.8, guardBreak: true },
  { name: 'TRIPLE THREAT', seq: ['jab', 'straight', 'hook'], mul: 1.5 },
  { name: 'DOUBLE-UP', seq: ['jab', 'jab', 'straight'], mul: 1.4 },
  { name: 'RISING FINISH', seq: ['hook', 'upper'], mul: 1.5, guardBreak: true },
  { name: 'BODY-HEAD', seq: ['body', 'hook'], mul: 1.4 },
  { name: 'ONE-TWO', seq: ['jab', 'straight'], mul: 1.3 },
];
const BTN_NAME = { jab: 'JAB', straight: 'STRAIGHT', hook: 'HOOK', upper: 'UPPER', body: 'BODY' };

const OPPONENTS = [
  { id: 'tito', name: 'Tito "Brick" Morales', lvl: 1, stance: 'slugger', build: 'heavy', skin: 3, hairColor: 0, style: 6, trunks: '#16a34a', gloves: '#d62828',
    cos: { head: 'head_none', pattern: 'pat_stripe', tattoo: 'tat_arm', mouth: 'mg_white', glovefx: 'gl_basic' },
    ai: { react: 0.15, aggr: 0.35, weave: 0.15 }, tag: 'Swings big and slow. A good first test.' },
  { id: 'kenji', name: 'Kenji Arata', lvl: 3, stance: 'outboxer', build: 'light', skin: 1, hairColor: 0, style: 1, trunks: '#ffffff', gloves: '#1d4ed8',
    cos: { head: 'band_blue', pattern: 'pat_plain', tattoo: 'tat_none', mouth: 'mg_blue', glovefx: 'gl_basic' },
    ai: { react: 0.3, aggr: 0.45, weave: 0.3 }, tag: 'Keeps you at the end of his jab.' },
  { id: 'duke', name: 'Big Duke Harmon', lvl: 5, stance: 'slugger', build: 'heavy', skin: 4, hairColor: 0, style: 4, trunks: '#111111', gloves: '#f2c94c',
    cos: { head: 'head_none', pattern: 'pat_stars', tattoo: 'tat_chest', mouth: 'mg_gold', glovefx: 'gl_basic' },
    ai: { react: 0.33, aggr: 0.7, weave: 0.1 }, tag: 'One clean shot from him can end it.' },
  { id: 'viktor', name: 'Viktor Sokol', lvl: 7, stance: 'counter', build: 'middle', skin: 0, hairColor: 2, style: 0, trunks: '#9333ea', gloves: '#ffffff',
    cos: { head: 'head_none', pattern: 'pat_checker', tattoo: 'tat_none', mouth: 'mg_black', glovefx: 'gl_chrome' },
    ai: { react: 0.48, aggr: 0.35, weave: 0.4 }, tag: 'Waits for you to miss, then punishes.' },
  { id: 'marcus', name: 'Marcus "Hurricane" Reyes', lvl: 9, stance: 'peekaboo', build: 'middle', skin: 2, hairColor: 0, style: 3, trunks: '#f97316', gloves: '#111111',
    cos: { head: 'bandana', pattern: 'pat_flames', tattoo: 'tat_sleeve', mouth: 'mg_red', glovefx: 'gl_basic' },
    ai: { react: 0.5, aggr: 0.75, weave: 0.6 }, tag: 'Relentless pressure, head always moving.' },
  { id: 'ryo', name: 'Ryo Kanzaki', lvl: 12, stance: 'counter', build: 'middle', skin: 1, hairColor: 0, style: 5, trunks: '#d62828', gloves: '#d62828',
    cos: { head: 'band_gold', pattern: 'pat_stripe', tattoo: 'tat_none', mouth: 'mg_gold', glovefx: 'gl_gold' },
    ai: { react: 0.6, aggr: 0.55, weave: 0.5 }, tag: 'The champion. Fast, smart, and dangerous.', champ: true },
];
const STANCE_WEIGHTS = { slugger: ['pow', 'pow', 'chn', 'sta', 'pow', 'chn'], outboxer: ['spd', 'spd', 'def', 'sta', 'spd', 'pow'],
  counter: ['def', 'spd', 'pow', 'def', 'spd', 'chn'], peekaboo: ['pow', 'spd', 'chn', 'sta', 'pow', 'def'] };

/* Rival: an original recurring character who picks the stance that beats yours. */
const RIVAL = {
  name: 'Jett Navarro', skin: 2, hairColor: 0, style: 1, trunks: '#111111', gloves: '#9333ea', build: 'middle',
  cos: { head: 'band_purple', pattern: 'pat_flames', tattoo: 'tat_arm', mouth: 'mg_purple', glovefx: 'gl_basic' },
  unlockAt: [1, 3, 5], levels: [3, 7, 11],
  ai: [{ react: 0.3, aggr: 0.55, weave: 0.35 }, { react: 0.45, aggr: 0.6, weave: 0.45 }, { react: 0.58, aggr: 0.65, weave: 0.55 }],
  counterStance: { peekaboo: 'outboxer', outboxer: 'peekaboo', counter: 'slugger', slugger: 'counter' },
  intro: [
    'So you\'re the new face everyone at the gym keeps talking about? Let\'s see if you\'re worth the hype.',
    'That last fight was luck. I\'ve been training twice a day since. Ready for round two?',
    'This is it. Whoever walks out of this ring gets a shot at the champ. No more luck.',
  ],
  win: ['...Not bad. Don\'t get comfortable, though.', 'Tch. You got better. So will I.', 'You earned it. Go take that belt. Keep my headband, I\'ll want it back someday.'],
  lose: ['Told you. Come back when you\'re ready.', 'Still not enough. Train harder.', 'Not yet. The champ would eat you alive.'],
};

const COACH_TIPS = [
  'Punch right after a WEAVE for a counter. Big damage!',
  'Jab then Straight is a ONE-TWO. Chain punches for combos!',
  'Liver Blows drain stamina. Tired fighters hit like pillows.',
  'Getting knocked down? Put a few points into Chin.',
  'You can reset your stat points for free at the locker.',
  'Training on the bags is a quick way to earn XP and coins.',
  'New techniques unlock at level 4 and level 8.',
  'Jab, Straight, Hook, Upper in a row is a FULL HOUSE!',
];

const SHOP = [
  { id: 'head_none', type: 'head', name: 'Nothing', price: 0 },
  { id: 'band_white', type: 'head', name: 'White Headband', price: 0, col: '#f4f1ea' },
  { id: 'band_red', type: 'head', name: 'Red Headband', price: 80, col: '#d62828' },
  { id: 'band_blue', type: 'head', name: 'Blue Headband', price: 80, col: '#1d4ed8' },
  { id: 'bandana', type: 'head', name: 'Bandana', price: 150, col: '#1d4ed8', style: 'bandana' },
  { id: 'headgear', type: 'head', name: 'Sparring Headgear', price: 200, col: '#d62828', style: 'gear' },
  { id: 'band_gold', type: 'head', name: 'Gold Headband', price: 300, col: '#f2c94c' },
  { id: 'band_purple', type: 'head', name: 'Rival\'s Headband', price: -1, col: '#9333ea' },
  { id: 'pat_plain', type: 'pattern', name: 'Plain Trunks', price: 0 },
  { id: 'pat_stripe', type: 'pattern', name: 'Side Stripe', price: 0 },
  { id: 'pat_stars', type: 'pattern', name: 'Stars', price: 120 },
  { id: 'pat_checker', type: 'pattern', name: 'Checkered', price: 150 },
  { id: 'pat_flames', type: 'pattern', name: 'Flames', price: 250 },
  { id: 'tat_none', type: 'tattoo', name: 'No Tattoo', price: 0 },
  { id: 'tat_arm', type: 'tattoo', name: 'Arm Bands', price: 100 },
  { id: 'tat_chest', type: 'tattoo', name: 'Chest Star', price: 150 },
  { id: 'tat_sleeve', type: 'tattoo', name: 'Full Sleeve', price: 250 },
  { id: 'mg_white', type: 'mouth', name: 'White Mouthguard', price: 0, col: '#f4f1ea' },
  { id: 'mg_red', type: 'mouth', name: 'Red Mouthguard', price: 40, col: '#d62828' },
  { id: 'mg_blue', type: 'mouth', name: 'Blue Mouthguard', price: 40, col: '#1d4ed8' },
  { id: 'mg_black', type: 'mouth', name: 'Black Mouthguard', price: 40, col: '#222222' },
  { id: 'mg_gold', type: 'mouth', name: 'Gold Mouthguard', price: 120, col: '#f2c94c' },
  { id: 'mg_purple', type: 'mouth', name: 'Purple Mouthguard', price: 40, col: '#9333ea' },
  { id: 'gl_basic', type: 'glovefx', name: 'Classic Gloves', price: 0 },
  { id: 'gl_chrome', type: 'glovefx', name: 'Chrome Gloves', price: 400, col: '#cbd5e1', shine: true },
  { id: 'gl_gold', type: 'glovefx', name: 'Golden Gloves', price: 500, col: '#f2c94c', shine: true },
  { id: 'gl_flame', type: 'glovefx', name: 'Flame Gloves', price: 600, col: '#f97316', flame: true },
  { id: 'ent_none', type: 'entrance', name: 'Walk In', price: 0 },
  { id: 'ent_spot', type: 'entrance', name: 'Spotlight', price: 150 },
  { id: 'ent_smoke', type: 'entrance', name: 'Smoke Machine', price: 250 },
  { id: 'ent_fire', type: 'entrance', name: 'Fireworks', price: 400 },
];
const SHOP_BY_ID = Object.fromEntries(SHOP.map(i => [i.id, i]));
const SHOP_TABS = { head: 'Headwear', pattern: 'Trunks', tattoo: 'Tattoos', mouth: 'Mouthguards', glovefx: 'Gloves', entrance: 'Entrances' };
const DEFAULT_COS = { head: 'head_none', pattern: 'pat_plain', tattoo: 'tat_none', mouth: 'mg_white', glovefx: 'gl_basic', entrance: 'ent_none' };
const FREE_ITEMS = SHOP.filter(i => i.price === 0).map(i => i.id);
