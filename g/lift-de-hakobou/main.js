{
// ===== ここを かえると あそびかたが かわる =====
const SEATS = 3;            // リフトに乗れる数
const WAITING = 5;          // 下で待っている数
const TRACK = 6;            // 滝池までの長さ（大きいほど遠い）
const HOLD_SPEED = 3;       // 長押しの速さ
const TAP_BOOST = 0.84;     // 連打1回で速くなる量
const MAX_SPEED = 6.4;      // いちばん速いとき
const ROPES = 6;            // まわりで勝手に動くリフトの、ロープの数（0〜6）
const LIFTS = 4;            // ロープ1本に、リフトが何台あるか（6×4で24台）
const LIFTS_SPEED = 1.1;    // ほかのリフトの速さ
const LIFTS_MONEY = 10;     // ほかのリフトのお客さん1人がくれるお金（円）
const HEAVY = 0.13;         // 重い荷物で、どれくらい遅くなるか
const BACK_TIME = 0.45;     // 下に戻ってくる時間（秒）
const FAST_TIME = 1.6;      // この秒数より速く着くと、特急ボーナス
const FAST_BONUS = 100;     // 特急ボーナス（円）
const GIFT_LAP = 10;        // 何周で1日が終わるか（最後の周に、頭がプレゼントの人が来る）
const GIFT_MONEY = 1000;    // 頭がプレゼントの人がくれるお金（円）
const BREAK_RATE = 0.4;     // リフトが壊れる割合（0なら壊れない、1なら毎回）
const FIX_TAPS = 5;         // 何回たたくと直るか
const SLEEP_TIME = 2.2;     // 寝ている時間（秒）

// 乗るもの。yen = もらえるお金、kg = 重さ（0〜3）
const GUESTS = [
  { k: 'kid',      yen: 100, kg: 0 },   // ぼうしの子
  { k: 'granny',   yen: 150, kg: 0 },   // おばあさん
  { k: 'chef',     yen: 150, kg: 1 },   // コックさん
  { k: 'sumo',     yen: 300, kg: 3 },   // おすもうさん
  { k: 'space',    yen: 200, kg: 1 },   // 宇宙飛行士
  { k: 'bag',      yen: 100, kg: 1 },   // 旅行かばん
  { k: 'melon',    yen: 150, kg: 1 },   // スイカ
  { k: 'onigiri',  yen: 200, kg: 1 },   // でっかいおにぎり
  { k: 'fridge',   yen: 250, kg: 2 },   // 冷蔵庫
  { k: 'piano',    yen: 300, kg: 3 },   // ピアノ
];
// お店で売っているもの
const HOUSES = [
  { name: 'テント',     yen: 0 },       // 最初のお家
  { name: '木のお家',   yen: 5000 },
  { name: '大きなお家', yen: 15000 },
  { name: 'お城',       yen: 40000 },
];
const FURNITURE = [
  { k: 'rug',    name: 'ラグ',       yen: 500 },
  { k: 'lamp',   name: 'ランプ',     yen: 800 },
  { k: 'hang',   name: 'つるす植物', yen: 1000 },
  { k: 'table',  name: 'テーブル',   yen: 1200 },
  { k: 'bed',    name: 'ベッド',     yen: 2000 },
  { k: 'books',  name: '本棚',       yen: 2500 },
  { k: 'fish',   name: '水そう',     yen: 3000 },
  { k: 'tv',     name: 'テレビ',     yen: 4000 },
];
// 頭がプレゼントの人が くれるもの（お店では買えない）
const TOYS = [
  { k: 'bear', name: 'くまのぬいぐるみ' }, { k: 'rocket', name: 'ロケット' }, { k: 'cat', name: 'まねきねこ' },
  { k: 'dino', name: '恐竜' }, { k: 'snow', name: 'スノードーム' }, { k: 'crown', name: '王冠' },
];
const CHEERS = ['わーい！', 'やったー！', '最高！', '気持ちいい！', 'ひゃっほー！'];   // 池に着いた人のセリフ
const PEOPLE = ['kid', 'granny', 'chef', 'sumo', 'space'];

// ================= 便利な道具 =================
const $ = id => document.getElementById(id);
const stage = $('stage'), cv = $('cv'), ctx = cv.getContext('2d');
let g = ctx;                // 絵をかく先（お店の小さい絵をかくときだけ 変える）
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const INK = '#47302c', TAU = Math.PI * 2, { sin, cos, abs, min, max, floor, PI } = Math;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[floor(Math.random() * a.length)];
const mix = (a, b, t) => a + (b - a) * t;
const lim = (v, a = 0, b = 1) => max(a, min(b, v));
const ease = t => { t = lim(t); return t * t * (3 - 2 * t); };
const rgb = h => h[0] !== '#' ? h.match(/\d+/g).map(Number) : [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const blend = (a, b, t) => { const p = rgb(a), q = rgb(b); return `rgb(${p.map((v, i) => Math.round(mix(v, q[i], lim(t))))})`; };

// ================= 音（ぜんぶ その場で合成） =================
let ac, out, noise, mute = false;
function audioOn() {
  try {
    if (ac) { ac.resume(); return; }
    ac = new (window.AudioContext || window.webkitAudioContext)();
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}  // マナーモードでも鳴るように
    out = ac.createGain(); out.gain.value = mute ? 0 : .6; out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch (e) { ac = null; }
}
// 1つの音。f0 から f1 へ高さが変わる。at 秒あとに鳴る
function tone(type, f0, f1, len, vol, at = 0) {
  if (!ac || mute) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(v); v.connect(out); o.start(t); o.stop(t + len);
}
// ザーという音（水しぶき、風）
function hiss(freq, len, vol) {
  if (!ac || mute) return;
  const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();
  s.buffer = noise; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * .35, t + len);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len);
  s.connect(f); f.connect(v); v.connect(out); s.start(t); s.stop(t + len);
}
const pyon = () => tone('sine', 330, 880, .13, .3);
const gata = () => tone('square', 120, 80, .04, .06);
const chalin = () => { tone('sine', 1320, 1320, .08, .16); tone('sine', 1980, 1980, .22, .16, .06); };
const kan = () => { tone('square', 900, 700, .07, .12); tone('triangle', 2100, 1700, .12, .2); };
const gashan = () => { hiss(700, .35, .8); tone('sawtooth', 220, 60, .45, .25); tone('square', 480, 200, .15, .1, .12); };
const splash = () => { hiss(1800, .4, .7); tone('sine', 500, 130, .2, .25); };
const fanfare = () => [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, i > 2 ? .5 : .16, .35, i * .1));
const henteko = () => [220, 233, 220, 311, 294, 185].forEach((f, i) => tone('square', f, f * 1.06, .2, .11, i * .19));

// ================= 絵の道具 =================
let W = 0, H = 0, S = 1, dpr = 1, time = 0;
const oval = (x, y, a, b, c, line, r = 0) => { g.beginPath(); g.ellipse(x, y, max(0, a), max(0, b), r, 0, TAU); if (c) { g.fillStyle = c; g.fill(); } if (line) g.stroke(); };
const box = (x, y, w, h, r, c, line) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (c) { g.fillStyle = c; g.fill(); } if (line) g.stroke(); };
const poly = (c, line, ...p) => { g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); if (c) { g.fillStyle = c; g.fill(); } if (line) g.stroke(); };
const seg = (...p) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
const at = (x, y, s, f, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = .04; f(); g.restore(); };

// ----- 顔。mood: ok / wow / fun -----
function face(y, mood) {
  for (const d of [-1, 1]) {
    if (mood === 'fun') { g.beginPath(); g.arc(d * .11, y + .02, .045, PI, 0); g.stroke(); }
    else oval(d * .11, y, mood === 'wow' ? .045 : .03, mood === 'wow' ? .055 : .042, INK);
    oval(d * .2, y + .09, .05, .032, 'rgba(255,110,120,.45)');
  }
  if (mood === 'ok') { g.beginPath(); g.arc(0, y + .07, .055, .2, PI - .2); g.stroke(); }
  else oval(0, y + .12, .055, .06, '#a5333c', true);
}

// ----- 人。足もとが (0,0)、高さ約1 -----
function person(k, mood = 'ok', arms = 0, ph = 0) {
  const skin = k === 'sumo' ? '#f7c9a0' : '#fbd9b8', fat = k === 'sumo';
  const cloth = { kid: '#3b8df0', granny: '#9a6bc0', chef: '#fffdf5', sumo: skin, space: '#f4f4f8' }[k];
  const sway = sin(ph * 6) * .05;
  // 足
  for (const d of [-1, 1]) oval(d * (fat ? .19 : .1), -.05, fat ? .13 : .09, .06, { kid: '#d8362f', sumo: skin, space: '#d7d7e2' }[k] || '#6b4a3a', true);
  // うで
  for (const d of [-1, 1]) { g.save(); g.translate(d * (fat ? .3 : .17), -.38); g.rotate(-d * mix(.5, 2.5, arms) + sway); oval(0, .12, fat ? .085 : .06, .15, cloth, true); oval(0, .25, .055, .055, skin, true); g.restore(); }
  // 体
  if (fat) { oval(0, -.3, .36, .27, cloth, true); box(-.33, -.24, .66, .11, .05, '#2f4a9e', true); box(-.08, -.2, .16, .17, .03, '#2f4a9e', true); oval(0, -.31, .018, .018, INK); }
  else box(-.2, -.48, .4, .42, .13, cloth, true);
  if (k === 'kid') { box(-.2, -.2, .4, .12, .03, '#ffd84a', true); }
  if (k === 'chef') { for (const y of [-.38, -.27, -.16]) oval(0, y, .02, .02, INK); poly('#d8362f', true, [-.1, -.5], [.1, -.5], [0, -.4]); }
  if (k === 'granny') { box(-.2, -.3, .4, .09, .02, '#ffd3e0', true); }
  if (k === 'space') { box(-.1, -.36, .2, .15, .03, '#8fd3f0', true); oval(-.04, -.285, .02, .02, '#d8362f'); oval(.04, -.285, .02, .02, '#ffd84a'); }
  // 頭
  if (k === 'space') { oval(0, -.7, .32, .3, '#f4f4f8', true); oval(0, -.68, .25, .22, skin, true); face(-.71, mood); return; }
  if (k === 'granny') oval(0, -1.0, .12, .11, '#d9d6de', true);
  oval(0, -.7, .27, .25, skin, true);
  if (k === 'kid') { g.beginPath(); g.arc(0, -.74, .275, PI, 0); g.closePath(); g.fillStyle = '#d8362f'; g.fill(); g.stroke(); box(-.02, -.8, .4, .075, .035, '#d8362f', true); }
  if (k === 'granny') { g.beginPath(); g.moveTo(-.27, -.66); g.bezierCurveTo(-.32, -1.02, .32, -1.02, .27, -.66); g.quadraticCurveTo(.16, -.88, 0, -.86); g.quadraticCurveTo(-.16, -.88, -.27, -.66); g.fillStyle = '#d9d6de'; g.fill(); g.stroke(); }
  if (k === 'chef') { g.beginPath(); g.moveTo(-.2, -.86); g.lineTo(-.22, -1.0); g.bezierCurveTo(-.4, -1.12, -.2, -1.3, -.08, -1.2); g.bezierCurveTo(0, -1.32, .14, -1.28, .12, -1.2); g.bezierCurveTo(.28, -1.28, .38, -1.08, .22, -1.0); g.lineTo(.2, -.86); g.closePath(); g.fillStyle = '#fffdf5'; g.fill(); g.stroke(); }
  if (k === 'sumo') { g.beginPath(); g.arc(0, -.76, .25, PI, 0); g.quadraticCurveTo(0, -.9, -.25, -.76); g.fillStyle = '#3a2b33'; g.fill(); g.stroke(); oval(0, -1.02, .1, .055, '#3a2b33', true); }
  face(-.68, mood);
  if (k === 'granny') { g.lineWidth = .025; for (const d of [-1, 1]) oval(d * .11, -.68, .078, .075, 'rgba(255,255,255,.25)', true); seg([-.03, -.68], [.03, -.68]); }
}

// ----- 荷物。下のまん中が (0,0) -----
function cargo(k) {
  if (k === 'bag') { box(-.12, -.82, .24, .2, .05, null, true); box(-.32, -.66, .64, .62, .08, '#e08a3c', true); box(-.22, -.66, .08, .62, 0, '#a85a24', true); box(.14, -.66, .08, .62, 0, '#a85a24', true); oval(0, -.36, .09, .09, '#8fd3f0', true); for (const d of [-1, 1]) oval(d * .2, -.03, .05, .04, INK); }
  if (k === 'melon') {
    oval(0, -.36, .38, .36, '#4fae4e', true); g.save(); g.beginPath(); g.ellipse(0, -.36, .37, .35, 0, 0, TAU); g.clip(); g.strokeStyle = '#1f5e34'; g.lineWidth = .06;
    for (const x of [-.26, -.09, .09, .26]) { g.beginPath(); g.moveTo(x * .3, -.75); for (let i = 1; i <= 8; i++) g.lineTo(x * (1 + .4 * sin(i / 8 * PI)) + (i % 2 ? .025 : -.025), -.75 + i * .1); g.stroke(); }
    g.restore(); g.beginPath(); g.moveTo(0, -.72); g.quadraticCurveTo(.02, -.86, .13, -.84); g.stroke();
  }
  if (k === 'onigiri') { g.beginPath(); g.moveTo(-.1, -.8); g.quadraticCurveTo(0, -.92, .1, -.8); g.lineTo(.4, -.16); g.quadraticCurveTo(.44, 0, .28, 0); g.lineTo(-.28, 0); g.quadraticCurveTo(-.44, 0, -.4, -.16); g.closePath(); g.fillStyle = '#fffdf5'; g.fill(); g.stroke(); box(-.16, -.32, .32, .32, .02, '#2c3b34', true); for (const [x, y] of [[-.13, -.52], [.1, -.6], [.2, -.4], [0, -.72], [-.24, -.3]]) oval(x, y, .022, .012, '#d9cfbd', false, x * 9); }
  if (k === 'fridge') { box(-.28, -1.02, .56, 1, .06, '#bfe6dd', true); seg([-.28, -.66], [.28, -.66]); box(-.2, -.92, .05, .17, .02, '#fffdf5', true); box(-.2, -.55, .05, .24, .02, '#fffdf5', true); box(.04, -.9, .13, .11, .01, '#ffd84a', true); }
  if (k === 'piano') { for (const d of [-1, 1]) box(d * .34 - .04, -.3, .08, .3, .01, '#33293a', true); box(-.42, -.86, .84, .5, .04, '#453950', true); box(-.46, -.4, .92, .14, .02, '#fffdf5', true); for (let i = 1; i < 9; i++) { const x = -.46 + i * .102; g.lineWidth = .015; seg([x, -.4], [x, -.26]); if (i % 4) { g.fillStyle = INK; g.fillRect(x - .025, -.4, .05, .08); } } g.lineWidth = .04; box(-.14, -.76, .28, .22, .01, '#fffdf5', true); oval(-.04, -.62, .03, .022, INK); seg([-.012, -.62], [-.012, -.71]); }
}

// ----- 頭がプレゼントの、ヘンテコな人。lid: 0〜1で ふたが開く -----
function giftMan(ph, dance = 0, lid = 0) {
  const b = sin(ph * 7) * (.04 + dance * .07);
  // くねくねの長い足
  g.lineWidth = .1; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * .09, -.45); g.quadraticCurveTo(d * (.24 + b * 2 * d), -.24, d * .13, -.05); g.strokeStyle = INK; g.stroke(); g.lineWidth = .1; oval(d * .19, -.04, .13, .055, '#ffd84a'); }
  g.lineWidth = .04; for (const d of [-1, 1]) oval(d * .19, -.04, .13, .055, '#ffd84a', true);
  // うで
  for (const d of [-1, 1]) { g.save(); g.translate(d * .17, -.72); g.rotate(-d * (1.1 + dance * 1.1) + sin(ph * 9 + d) * (.25 + dance * .4)); box(-.05, 0, .1, .32, .05, '#37b6a4', true); oval(0, .35, .065, .065, '#fffdf5', true); g.restore(); }
  // みどりのスーツと、ちょうネクタイ
  box(-.2, -.82, .4, .44, .1, '#37b6a4', true); for (const y of [-.62, -.5]) oval(0, y, .025, .025, '#ffd84a', true);
  // プレゼントの頭
  g.save(); g.translate(0, -.84); g.rotate(b * 1.4);
  if (lid > 0) for (let i = 0; i < 7; i++) { g.save(); g.translate(0, -.5); g.rotate((i - 3) * .28); box(-.02, -.55 * lid, .04, .5 * lid, .02, ['#ffd84a', '#ff8fb0', '#8fd3f0'][i % 3]); g.restore(); }
  box(-.34, -.56, .68, .56, .05, '#e84f7d', true); box(-.07, -.56, .14, .56, 0, '#ffe27a', true);
  for (const d of [-1, 1]) { oval(d * .19, -.32, .09, .1, '#fff', true); oval(d * .19 + cos(ph * 4) * .03, -.32 + sin(ph * 4) * .03, .035, .04, INK); }
  g.beginPath(); g.arc(0, -.2, .15, .15, PI - .15); g.closePath(); g.fillStyle = '#8c2238'; g.fill(); g.stroke(); box(-.045, -.18, .09, .06, .01, '#fff', true);
  // ふたと リボン
  g.save(); g.translate(-.38 * lid, -.56 - lid * .18); g.rotate(-lid * .9);
  box(-.39, -.13, .78, .15, .03, '#f77ba0', true); box(-.07, -.13, .14, .15, 0, '#ffe27a', true);
  for (const d of [-1, 1]) oval(d * .15, -.23, .16, .085, '#ffe27a', true, d * -.45); oval(0, -.18, .065, .06, '#ffe27a', true);
  g.restore(); g.restore();
  poly('#d8362f', true, [0, -.77], [-.13, -.84], [-.13, -.7]); poly('#d8362f', true, [0, -.77], [.13, -.84], [.13, -.7]);
}
function drawGuest(o, mood, arms) {
  if (o.k === 'gift') giftMan(time, o.st === 'seat' ? .6 : arms, o.lid || 0);
  else if (PEOPLE.includes(o.k)) person(o.k, mood, arms, time + o.id);
  else cargo(o.k);
}

// ================= 世界の形 =================
// world の y は、下の駅のロープが 0。上に行くほど マイナス
const PYLONS = 5;
const pylon = i => ({ x: W / 2 + (i === 0 || i === PYLONS ? 0 : (i % 2 ? -1 : 1) * min(.27 * S, W * .2)), y: -TRACK * S * i / PYLONS });
function cable(p) {                       // p: 0（下）〜1（上）のロープの場所
  const u = lim(p) * PYLONS, i = min(PYLONS - 1, floor(u)), t = u - i, a = pylon(i), b = pylon(i + 1);
  return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) + sin(t * PI) * S * .06 };
}
const HANG = .37, GROUND = .68;           // リフトの底までの長さ、待っている場所の深さ
const pondY = () => -TRACK * S + S * 1.22;   // 滝池の水面
// カメラ。lookT が 0ならリフト、1なら滝池を見る
function camY() {
  const top = min(H * .27, H * .86 - S * 1.22);
  const follow = cable(pos).y - mix(H * .42, top, ease((pos - .75) / .25));
  return mix(follow, pondY() - H * .7, ease(lookT));
}
// 滝池の中の いる場所（x, 水面からのずれ, 大きさ）。奥から順番
const SPOTS = [[-.24, -.07, .66], [-.07, -.07, .66], [.1, -.07, .66], [.27, -.07, .66], [-.18, -.035, .82], [.03, -.035, .82], [.22, -.035, .82], [-.28, 0, 1], [-.09, 0, 1], [.11, 0, 1], [.3, 0, 1]];
const slot = i => W / 2 + (i - (WAITING - 1) / 2) * min(.192 * S, W / (WAITING + .2));
const seatX = i => (i - (SEATS - 1) / 2) * .185;

// ================= ゲームの中身 =================
let phase = 'title', t = 0, pos = 0, v = 0, hold = false, swing = 0, swingV = 0, rideTime = 0;
let queue = [], riders = [], pond = [], coins = [], bits = [], pops = [];
let look = 0, lookT = 0;                  // どこを見ているか（0 リフト、1 滝池）
let broken = 0, breakAt = 2, spotNo = 5;  // broken: 直すのに あと何回たたくか。breakAt: 壊れる場所
let house = 0, items = [], toys = [], toy = null, evening = false, newItem = null, newT = 1;
let day = 1, lap = 1, money = 0, shown = 0, nextId = 1, tick = 0, shake = 0, sayTimer;

// 記録は この端末の中にだけ残る
const KEY = 'iori-lift';
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY)); if (!d) return;
    const num = (v, lo, hi) => lim(floor(+v) || 0, lo, hi);
    day = num(d.day, 1, 1e6); lap = num(d.lap, 1, GIFT_LAP + 1); money = shown = num(d.money, 0, 1e12); house = num(d.house, 0, HOUSES.length - 1);
    items = FURNITURE.map(o => o.k).filter(k => (d.items || []).includes(k)); toys = TOYS.map(o => o.k).filter(k => (d.toys || []).includes(k));
  } catch (e) {}
}
load();
// lap が GIFT_LAP より大きいときは「夜で、これから寝るところ」
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ day, lap, money, house, items, toys })); } catch (e) {} };

const to = p => { phase = p; t = 0; };
const isGiftLap = () => lap === GIFT_LAP;
function say(text, ms = 1300) {
  clearTimeout(sayTimer); $('say').textContent = ''; if (!text) return;
  const e = document.createElement('span'); e.textContent = text; $('say').append(e);
  sayTimer = setTimeout(() => say(''), ms);
}
function hud() {
  $('day').textContent = day; $('lap').textContent = min(lap, GIFT_LAP); $('money').textContent = Math.round(shown).toLocaleString('ja-JP');
  const home = phase === 'home', out = ['load', 'ride', 'arrive', 'back'].includes(phase);
  $('home').hidden = !home; stage.classList.toggle('athome', home); $('nav').hidden = !out; $('visit').hidden = phase !== 'load';
  $('see').textContent = look ? 'リフトを見に行く' : '池を見に行く';
  $('leave').textContent = evening ? '寝る' : 'リフトに戻る'; $('leave').classList.toggle('day', !evening);
  $('fix').hidden = !broken; $('fix').textContent = broken ? '直そう！ ' + broken : '';
  const b = $('up'); b.hidden = !!broken || !(phase === 'ride' || (phase === 'load' && (!look || riders.length)));
  b.disabled = phase === 'load' && !riders.length;
  b.textContent = b.disabled ? 'タッチで乗せる' : phase === 'ride' ? '連打で速い！' : 'のぼる';
  b.classList.toggle('full', phase === 'load' && riders.length > 0 && (riders.length >= SEATS || riders[0].k === 'gift'));
  b.classList.toggle('on', hold);
}

// 待っている列を いっぱいにする
function fillQueue() {
  if (isGiftLap()) {                      // 10周目：みんな よけて、ヘンテコな人が来る
    queue.forEach(o => { o.leave = true; });
    queue.push({ id: nextId++, k: 'gift', yen: GIFT_MONEY, kg: 1, st: 'wait', slot: (WAITING - 1) / 2, x: W / 2 + W * .5 + S * .3 });
    return;
  }
  for (let i = 0; i < WAITING; i++) {
    if (queue.some(o => o.slot === i && !o.leave)) continue;
    const here = queue.map(o => o.k), people = here.filter(k => PEOPLE.includes(k)).length;
    // 人と荷物が、だいたい半分ずつになるように えらぶ
    const wantPerson = people <= (here.length - people);
    const list = GUESTS.filter(o => !here.includes(o.k) && PEOPLE.includes(o.k) === wantPerson);
    queue.push({ ...pick(list.length ? list : GUESTS), id: nextId++, st: 'wait', slot: i, x: W / 2 + W * .5 + S * (.2 + i * .12) });
  }
}
function startLoad() {
  to('load'); pos = 0; v = 0; hold = false; riders = [];
  // この周で、どこで壊れるか（2 なら壊れない）。最初の日の2周目は必ず壊れる
  breakAt = !isGiftLap() && ((day === 1 && lap === 2) || Math.random() < BREAK_RATE) ? rnd(.25, .7) : 2;
  if (isGiftLap()) { say('ヘンテコな人が来た！', 2200); henteko(); }
  hud();
}
function board(o) {                       // 乗せる
  if (phase !== 'load' || o.leave || riders.length >= SEATS) return;
  if (riders[0] && riders[0].k === 'gift') return;
  const c = cable(0);
  o.seat = o.k === 'gift' ? (SEATS - 1) / 2 : [...Array(SEATS).keys()].find(i => !riders.some(r => r.seat === i));
  o.fx = o.x - c.x; o.fy = GROUND * S; o.st = 'hop'; o.a = 0;
  queue = queue.filter(q => q !== o); riders.push(o); pyon(); swingV += (o.seat - (SEATS - 1) / 2) * .25 + .15; hud();
}
function press() {                        // ボタンを押した（連打すると速い）
  if (phase === 'load' && riders.length) { to('ride'); rideTime = 0; }
  if (phase !== 'ride' || broken) return;
  hold = true; v = min(MAX_SPEED, v + TAP_BOOST); hud();
}
// 壊れる → 「直そう！」を何回か たたくと直る
function crash() {
  breakAt = 2; broken = FIX_TAPS; v = 0; hold = false; fingers.clear(); look = 0; swingV = 2.2; gashan(); say('リフトが壊れた！', 1800);
  const c = cable(pos); burst(c.x, c.y - camY(), ['#8a8391', '#c9c3cf', '#ffd84a'], 26, .8); hud();
}
function fix() {
  if (!broken) return;
  broken--; kan(); shake = 1; swingV += rnd(-.8, .8); const c = cable(pos); burst(c.x, c.y - camY(), ['#ffd84a', '#fff'], 8, .6);
  if (!broken) { fanfare(); say('直った！'); v = HOLD_SPEED; }
  hud();
}
function release() { if (hold) { hold = false; hud(); } }

function burst(x, y, cols, n, p) { for (let i = 0; i < n && bits.length < 220; i++) { const a = rnd(0, TAU); bits.push({ x, y, vx: cos(a) * rnd(.2, 1) * S * p, vy: -abs(sin(a)) * rnd(.4, 1.3) * S * p, c: pick(cols), a: 0, r: S * rnd(.008, .018) }); } }
function pay(yen, x, y, n) {              // コインが飛んで、お金になる
  for (let i = 0; i < n; i++) coins.push({ x, y, vx: rnd(-.5, .5) * S, vy: -rnd(.5, 1.1) * S, a: -i * (n > 9 ? .035 : .05), yen: i ? floor(yen / n) : yen - floor(yen / n) * (n - 1) });
  pops.push({ x, y: y - S * .15, a: 0, c: '#ffd84a', text: '+' + yen.toLocaleString('ja-JP') + '円' }); money += yen;
}
function arrive() {
  pos = 1; v = 0; hold = false; swingV += .5; look = 0; to('arrive'); tone('triangle', 880, 880, .3, .3); tone('triangle', 1175, 1175, .4, .3, .12);
  if (rideTime < FAST_TIME) { say('特急ボーナス！'); const c = cable(1); pay(FAST_BONUS, c.x, c.y - camY() + S * .2, 3); } else say('滝池に到着！');
  hud();
}

// 池に着いた人が よろこぶ
function cheer(x, y) { pops.push({ x, y: y - S * .3, a: -.35, c: '#fff', text: pick(CHEERS) }); }
// 頭のふたが開いて、プレゼントが出てくる
function openGift(o, y) {
  o.lid = .01; fanfare(); burst(o.tx, y - S * .3, ['#ffd84a', '#ff8fb0', '#8fd3f0', '#fff'], 60, 1.5); pay(GIFT_MONEY, o.tx, y - S * .55, 12);
  const rest = TOYS.filter(q => !toys.includes(q.k));
  toy = rest.length ? pick(rest) : null;
  if (toy) { toys.push(toy.k); say(toy.name + 'をもらった！', 2500); } else { pay(GIFT_MONEY * 2, o.tx, y - S * .3, 18); say('お金をいっぱいもらった！', 2500); }
}

// ================= お家 =================
function goHome(night) {
  evening = night; look = 0; lookT = 0; riders = []; divers = []; broken = 0; toy = null; coins = []; shown = money; to('home'); hud(); shop();
  say(night ? '1日おつかれさま！' : 'お家だよ', 1500);
}
function leaveHome() {
  if (phase !== 'home') return;
  if (evening) { to('sleep'); say(''); [523, 440, 349, 262].forEach((f, i) => tone('sine', f, f, .5, .25, i * .28)); }
  else { startLoad(); }
  hud();
}
function morning() { day++; lap = 1; evening = false; pond = []; queue = []; save(); fillQueue(); startLoad(); say(day + '日目の朝！', 1600); [660, 880, 990, 880].forEach((f, i) => tone('triangle', f, f, .16, .3, i * .12)); }

// お店のカードを ならべる
function shop() {
  const list = []; if (house < HOUSES.length - 1) list.push({ ...HOUSES[house + 1], k: 'house' });
  list.push(...FURNITURE.filter(o => !items.includes(o.k)), ...FURNITURE.filter(o => items.includes(o.k)));
  $('shop').replaceChildren(...list.map(o => {
    const b = document.createElement('button'), img = new Image(), name = document.createElement('span'), yen = document.createElement('b'), got = items.includes(o.k);
    b.type = 'button'; img.alt = ''; img.src = icon(o.k); name.textContent = o.name; yen.textContent = got ? 'ある！' : o.yen.toLocaleString('ja-JP') + '円';
    b.className = got ? 'got' : money < o.yen ? 'poor' : ''; b.disabled = got; b.append(img, name, yen); b.addEventListener('click', () => buy(o)); return b;
  }));
}
function buy(o) {
  if (phase !== 'home' || items.includes(o.k)) return;
  if (money < o.yen) { say('あと' + (o.yen - money).toLocaleString('ja-JP') + '円！'); tone('square', 200, 150, .15, .1); return; }
  money -= o.yen; shown = money; if (o.k === 'house') house++; else items.push(o.k);
  newItem = o.k; newT = 0; save(); fanfare(); chalin(); say(o.name + 'を買った！'); const r = room(); burst(r.x, r.y - r.z * .3, ['#ffd84a', '#ff8fb0', '#8fd3f0', '#fff'], 45, 1.2); hud(); shop();
}
// お店の小さい絵。ゲームと同じ絵を、小さい canvas にかく
const icons = {};
function icon(k) {
  const id = k === 'house' ? k + (house + 1) : k; if (icons[id]) return icons[id];
  const c = document.createElement('canvas'); c.width = c.height = 144; const old = g; g = c.getContext('2d');
  if (k === 'house') at(72, 108, 92, () => { g.lineWidth = .02; houseShell(house + 1, '#a9e0ef'); });
  else { const [w, h] = SIZE[k], s = 126 / max(w, h); at(72, 72 + (k === 'rug' ? 0 : k === 'hang' ? -h * s / 2 : h * s / 2), s, () => { g.lineWidth = 3.4 / s; furniture(k); }); }
  g = old; return icons[id] = c.toDataURL();
}

function step(dt) {
  time += dt; t += dt; shake = max(0, shake - dt * 6); newT = min(1, newT + dt * 3); lookT = lim(lookT + (look ? dt : -dt) * 2.4);
  if (phase === 'sleep' && t > SLEEP_TIME) morning();
  // --- 待っている人たち ---
  for (const o of queue) {
    const goal = o.leave ? -S * .4 : slot(o.slot), d = goal - o.x, sp = (o.k === 'gift' ? 1.1 : 2.6) * S;
    o.move = abs(d) > 2; o.x += lim(d, -sp * dt, sp * dt);
  }
  queue = queue.filter(o => !(o.leave && o.x < -S * .3));
  for (const o of riders) if (o.st === 'hop') { o.a += dt / .26; if (o.a >= 1) { o.st = 'seat'; gata(); } }

  stepOthers(dt);
  // --- リフトの動き ---
  const x0 = cable(pos).x;
  if (phase === 'ride' && broken) {
    if (Math.random() < dt * 9) bits.push({ x: cable(pos).x + rnd(-.04, .04) * S, y: cable(pos).y - camY(), vx: rnd(-.1, .1) * S, vy: -S * 1.1, c: '#8a8391', a: 0, r: S * rnd(.02, .04) });   // けむり
  } else if (phase === 'ride') {
    rideTime += dt;
    const kg = riders.reduce((s, o) => s + o.kg, 0), slow = 1 / (1 + kg * HEAVY), goal = hold ? HOLD_SPEED : 0;
    v += (goal - v) * min(1, dt * (v > goal ? (hold ? 1.1 : 2.4) : 7));
    pos += v * slow * dt / TRACK;
    tick += v * slow * dt; if (tick > .26) { tick = 0; gata(); }
    if (pos >= 1) arrive(); else if (pos > breakAt) crash();
  } else if (phase === 'arrive') {
    // ひとりずつ、滝池へ ジャンプ
    const gap = .2, next = riders.find(o => o.st !== 'dive');
    if (next && t > .15 + gap * riders.filter(o => o.st === 'dive').length) { next.st = 'dive'; next.a = 0; next.st0 = seatX(next.seat) * S; next.spot = next.k === 'gift' ? GIFT_SPOT : freeSpot(); next.tx = W / 2 + SPOTS[next.spot][0] * S; pyon(); }
    for (const o of riders) if (o.st === 'dive' && !o.done) {
      o.a += dt / (o.k === 'gift' ? .8 : .5);
      if (o.a >= 1) {
        o.done = true; splash(); const y = pondY() - camY();
        burst(o.tx, y, ['#fff', '#a8e6f5', '#5cc3e0'], 16, .8);
        if (o.k === 'gift') openGift(o, y);
        else { chalin(); pay(o.yen, o.tx, y - S * .1, 3); if (PEOPLE.includes(o.k)) cheer(o.tx, y - o.seat * S * .08); }
        pond = pond.filter(p => p.spot !== o.spot && !(o.k === 'gift' && abs(p.spot - GIFT_SPOT) === 1));
        pond.push({ ...o, st: 'pond', x: (o.tx - W / 2) / S, a: 0 }); pond.sort((p, q) => p.spot - q.spot);
      }
    }
    const gift = riders[0] && riders[0].k === 'gift', done = riders.every(o => o.done);
    if (done && !o_wait) o_wait = t;
    if (done && t > o_wait + (gift ? 2.6 : .5)) {
      o_wait = 0; riders = []; lap++; save();
      if (gift) goHome(true); else { fillQueue(); to('back'); hiss(900, .7, .25); hud(); }
    }
  } else if (phase === 'back') {
    pos = 1 - ease(t / BACK_TIME); if (t >= BACK_TIME) startLoad();
  }

  // --- ゆれ ---
  swingV += (-swing * 40 - swingV * 2.6) * dt - lim((cable(pos).x - x0) / S, -.05, .05) * 2.2;
  swing = lim(swing + swingV * dt, -.35, .35);
  for (const o of pond) { o.a += dt; o.j = max(0, (o.j || 0) - dt * 2); if (o.lid) o.lid = min(1, o.lid + dt * 3); }

  // --- コイン、しぶき、文字 ---
  const r = $('purse').getBoundingClientRect(), s = stage.getBoundingClientRect(), px = r.left - s.left + r.width / 2, py = r.top - s.top + r.height / 2;
  for (const c of coins) {
    c.a += dt; if (c.a < 0) continue;
    if (c.a < .35) { c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 2.6 * S * dt; }
    else { const k = min(1, dt * (5 + (c.a - .35) * 30)); c.x = mix(c.x, px, k); c.y = mix(c.y, py, k); if (Math.hypot(c.x - px, c.y - py) < 14) { c.end = true; shown += c.yen; tone('sine', 1500, 1900, .07, .1); hud(); } }
  }
  coins = coins.filter(c => !c.end);
  if (!coins.length && shown !== money) { shown = money; hud(); }
  for (const b of bits) { b.a += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 2.4 * S * dt; }
  bits = bits.filter(b => b.a < 1.2);
  for (const p of pops) p.a += dt; pops = pops.filter(p => p.a < 1);
}
let o_wait = 0;                           // みんな飛びこんだ時刻

// ================= 背景 =================
const cloud = (x, y, s, c = '#fff') => { g.fillStyle = c; g.beginPath(); for (const [a, b, r] of [[-.5, 0, .24], [-.18, -.14, .34], [.2, -.08, .3], [.52, .02, .2]]) { g.moveTo((x + a * s) + r * s, y + b * s); g.arc(x + a * s, y + b * s, r * s, 0, TAU); } g.rect(x - .55 * s, y, 1.1 * s, .22 * s); g.fill(); };
function tree(x, y, s, c) { at(x, y, s, () => { box(-.07, -.35, .14, .37, .03, '#9a6a45', true); poly(c, true, [-.36, -.28], [.36, -.28], [0, -.85]); poly(c, true, [-.27, -.6], [.27, -.6], [0, -1.1]); }); }
// 柱が立っている、空に浮かぶ島
function island(x, y, i) {
  at(x, y, S * .34, () => {
    g.beginPath(); g.moveTo(-.8, 0); g.quadraticCurveTo(-.5, .5, -.1, .68); g.quadraticCurveTo(.1, .8, .22, .6); g.quadraticCurveTo(.6, .4, .8, 0); g.closePath(); g.fillStyle = '#b98a62'; g.fill(); g.stroke();
    oval(0, 0, .82, .17, '#7cc46a', true);
  });
  if (i % 2) tree(x - S * .19, y + S * .02, S * .2, '#4b9e5f'); else { tree(x + S * .2, y + S * .02, S * .17, '#5cb06b'); }
}
function drawBack(cy) {
  const h = lim(-(cy + H * .4) / (TRACK * S));        // 高さ 0〜1
  const sky = g.createLinearGradient(0, 0, 0, H);
  const late = lim((lap - 4) / (GIFT_LAP - 4)) * .75;  // 夕方に近づくと、空が赤くなる
  sky.addColorStop(0, blend(blend('#7fcdea', '#e58a86', late), '#ef8f78', h)); sky.addColorStop(1, blend(blend('#d8f3f5', '#ffdca6', late), '#ffd9a0', h));
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  // 遠くの雲（ゆっくり動くので、遠くに見える）
  for (let i = 0; i < 14; i++) { const y = -cy * .55 - i * S * .42 + H * .4, x = ((i * .618) % 1) * W * 1.2 - W * .1 + sin(time * .15 + i) * S * .04; if (y > -S * .4 && y < H + S * .4) cloud(x, y, S * (.26 + (i % 3) * .09), 'rgba(255,255,255,.62)'); }
  // 下の野原と山
  const gy = GROUND * S - cy;
  if (gy - S * 1.4 < H) {
    const hill = (c, y, a, n) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, H + 5); for (let x = 0; x <= W + 8; x += 8) g.lineTo(x, y - (sin(x / S * n + n) * .5 + .5) * a); g.lineTo(W + 8, H + 5); g.closePath(); g.fill(); };
    if (gy < H + S) { hill('#a6d9b4', gy - S * .1, S * .5, 2.1); hill('#86c98b', gy - S * .02, S * .24, 3.4); }
    if (gy < H + 50) {
      const n = Math.ceil(W / (S * .3)); for (let i = 0; i <= n; i++) if (i % 3 !== 1) tree(i * S * .3 + S * .05, gy - S * .03, S * (.2 + (i % 2) * .05), i % 2 ? '#4b9e5f' : '#3f8d58');
      g.fillStyle = '#72bd62'; g.fillRect(0, gy - S * .05, W, H - gy + S * .1 + 5);
      // 木の乗り場
      g.strokeStyle = INK; g.lineWidth = S * .008; g.fillStyle = '#e3b57c'; g.fillRect(-5, gy - S * .03, W + 10, S * .09); g.strokeRect(-5, gy - S * .03, W + 10, S * .09);
      for (let x = (W / 2) % (S * .16) - S * .16; x < W; x += S * .16) seg([x, gy - S * .03], [x, gy + S * .06]);
      for (let i = 0; i < 9; i++) { const x = ((i * .618 + .1) % 1) * W, y = gy + S * (.16 + (i % 4) * .11); oval(x, y, S * .013, S * .013, ['#fff', '#ffd84a', '#ff9db5'][i % 3]); }
    }
  }
}

// テラリウム（ガラスの大きな入れ物の中に、滝と池）
function jarPath() { g.beginPath(); g.moveTo(-.4, -.62); g.bezierCurveTo(-.66, -.35, -.62, .42, -.34, .5); g.lineTo(.34, .5); g.bezierCurveTo(.62, .42, .66, -.35, .4, -.62); g.closePath(); }
function drawJar(cy) {
  const x = W / 2, y = pondY() - cy - S * .16, s = S * min(.86, W / S * .86);
  if (y - S > H || y + S < 0) return;
  for (const d of [-1, 0, 1]) cloud(x + d * S * .42, y + s * .56, S * .55, '#fff');
  const by = y + s * .56 + S * .115, mist = g.createLinearGradient(0, by, 0, by + S * .5); mist.addColorStop(0, '#fff'); mist.addColorStop(1, 'rgba(255,255,255,0)');   // 雲の下のもや
  g.fillStyle = mist; g.fillRect(x - S * .7, by, S * 1.4, S * .5);
  at(x, y, s, () => {
    jarPath(); g.fillStyle = 'rgba(214,245,240,.72)'; g.fill(); g.save(); jarPath(); g.clip();
    // 奥の葉っぱ
    for (let i = 0; i < 9; i++) oval(-.52 + i * .13, -.02 - (i % 3) * .07, .12, .2, i % 2 ? '#6fbf73' : '#8fd08a');
    // 岩と、こけ
    g.lineWidth = .014;
    poly('#8d8791', true, [-.5, .2], [-.44, -.22], [-.3, -.4], [-.12, -.42], [.02, -.26], [.08, -.02], [.16, .2]);
    poly('#a49eaa', false, [-.4, .2], [-.36, -.16], [-.27, -.3], [-.27, .2]);
    g.fillStyle = '#5fb35a'; g.beginPath(); g.moveTo(-.46, -.2); g.quadraticCurveTo(-.38, -.45, -.2, -.47); g.quadraticCurveTo(-.02, -.46, .06, -.2); g.quadraticCurveTo(0, -.26, -.06, -.33); g.quadraticCurveTo(-.2, -.28, -.3, -.33); g.quadraticCurveTo(-.36, -.18, -.46, -.2); g.fill(); g.stroke();
    // 池
    const wy = .186;
    g.fillStyle = '#3fb4d4'; g.fillRect(-.7, wy, 1.4, .3); g.fillStyle = '#2b93b8'; g.fillRect(-.7, wy + .13, 1.4, .2);
    // 滝
    g.fillStyle = '#d9f6fc'; g.beginPath(); g.moveTo(-.2, -.38); g.lineTo(-.06, -.36); g.quadraticCurveTo(0, -.1, .02, wy + .02); g.lineTo(-.24, wy + .02); g.quadraticCurveTo(-.23, -.1, -.2, -.38); g.fill();
    g.strokeStyle = '#7fd0e6'; g.lineWidth = .016; for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const u = ((time * 1.5 + j / 3 + i * .23) % 1), px = -.19 + i * .04 - u * .015 * (2 - i); seg([px, -.34 + u * .45], [px, -.28 + u * .45]); }
    for (let i = 0; i < 6; i++) oval(-.24 + i * .054, wy + .01 + sin(time * 9 + i * 2) * .008, .04, .028, '#fff');
    // 波
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = .012; for (let i = 0; i < 6; i++) { const px = -.4 + i * .17 + sin(time * 1.4 + i) * .02; seg([px, wy + .05 + (i % 3) * .035], [px + .07, wy + .05 + (i % 3) * .035]); }
    g.restore();
  });
  // 池で遊んでいる人と荷物（半分 水の中）
  const wy0 = pondY() - cy;
  for (const o of pond) {
    const [, dy, big] = SPOTS[o.spot], wy = wy0 + dy * S, px = x + o.x * S, bob = sin(time * 3 + o.id) * S * .008 - sin((o.j || 0) * PI) * S * .16, z = S * .2 * big;
    g.save(); g.beginPath(); g.rect(px - S * .4, wy - S * .9, S * .8, S * .9 + S * .045 + max(0, -bob)); g.clip();
    at(px, wy + S * (o.k === 'gift' ? .1 : .085) + bob, z, () => drawGuest(o, 'fun', .5 + sin(time * 6 + o.id) * .4), sin(time * 2 + o.id) * .08); g.restore();
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = S * .007; g.beginPath(); g.ellipse(px, wy + S * .045, S * .085 * big, S * .014, 0, 0, TAU); g.stroke();
    // 頭から出てきたプレゼント
    if (o.k === 'gift' && toy) at(px, wy - S * (.3 + ease(o.a * 1.6) * .16), S * 2.3 * ease(o.a * 2.5), () => { g.lineWidth = .004; oval(0, -.045, .075, .075, 'rgba(255,253,245,.9)', true); toyArt(toy.k); }, sin(time * 4) * .08);
  }
  // 手前：砂利、葉っぱ、ガラスの光
  at(x, y, s, () => {
    g.save(); jarPath(); g.clip(); g.lineWidth = .012; g.fillStyle = '#c99e6c'; g.beginPath(); g.moveTo(-.7, .4); g.quadraticCurveTo(0, .3, .7, .38); g.lineTo(.7, .6); g.lineTo(-.7, .6); g.fill(); g.stroke();
    for (let i = 0; i < 12; i++) oval(-.42 + i * .077, .43 + (i % 2) * .035, .034, .024, ['#efe0c4', '#a8a2ad', '#dcb98a'][i % 3], true);
    for (const [a, d] of [[-.43, 1], [.44, -1]]) for (let i = 0; i < 5; i++) { g.save(); g.translate(a, .42); g.rotate((i - 2) * .38 + sin(time + i) * .03); oval(0, -.13, .03, .14, i % 2 ? '#4aa257' : '#6fc36a', true); g.restore(); }
    g.restore();
    g.lineWidth = .02; jarPath(); g.stroke(); box(-.44, -.68, .88, .08, .04, 'rgba(235,252,250,.95)', true);
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = .035; g.beginPath(); g.moveTo(.45, -.34); g.quadraticCurveTo(.53, -.05, .47, .2); g.stroke();
  });
}

// ================= まわりを走る、ほかのリフト =================
const GIFT_SPOT = 9;                      // 頭がプレゼントの人が いる場所（SPOTS の番号）
const freeSpot = () => { do spotNo = (spotNo + 2) % SPOTS.length; while (isGiftLap() && abs(spotNo - GIFT_SPOT) < 2); return spotNo; };
const LANES = [[-.44, -.3, .06], [.44, .3, .06], [-.3, -.17, .28], [.3, .17, .28], [-.15, -.3, .5], [.15, .3, .5]];   // 下の横の場所、上の横の場所、上の高さ
const COLORS = ['#3b8df0', '#4fae5e', '#ff9a3c', '#9a6bc0', '#f0719a', '#2fb3a6'];
const small = .44;                        // ほかのリフトの大きさ
const others = LANES.slice(0, ROPES).flatMap((lane, i) => [...Array(LIFTS).keys()].map(n => ({ lane, c: COLORS[(i + n * 2) % COLORS.length], p: (n / LIFTS + i * .13) % 1, sp: 1 + (i % 3) * .12, who: pick(GUESTS).k })));
let divers = [];                          // ほかのリフトから 飛びこんでいる人たち
// リフト o のロープの場所（まん中からの横、world の縦。S が 1）
function lane(o, p) { const [a, b, up] = o.lane; return { x: mix(a * (W > S * 1.3 ? 1.7 : 1), b, p), y: mix(.36, -TRACK - up, p) + sin(p * PI) * .1 }; }
function stepOthers(dt) {
  if (phase === 'home' || phase === 'sleep') return;
  const see = pondY() - camY() < H + S * .1;          // 滝池が画面に見えているか
  for (const o of others) {
    o.p += dt * LIFTS_SPEED * o.sp / TRACK; if (o.p < 1) continue;
    // 上に着いた：お客さんが飛びこんで、リフトは雲の中へ。下から次のお客さんが来る
    const c = lane(o, 1); if (phase !== 'title') divers.push({ k: o.who, id: nextId++, a: 0, x: c.x, y: c.y + HANG * small, spot: freeSpot() });
    o.p -= 1; o.who = pick(GUESTS).k;
  }
  for (const o of divers) {
    o.a += dt / .55; if (o.a < 1) continue;
    const x = W / 2 + SPOTS[o.spot][0] * S, y = pondY() - camY();
    if (!pond.some(p => p.spot === o.spot && p.k === 'gift')) pond = pond.filter(p => p.spot !== o.spot).concat({ k: o.k, id: o.id, spot: o.spot, st: 'pond', x: SPOTS[o.spot][0], a: 0 }).sort((p, q) => p.spot - q.spot);
    if (see) { coins.push({ x, y: y - S * .08, vx: rnd(-.3, .3) * S, vy: -.8 * S, a: 0, yen: LIFTS_MONEY }); money += LIFTS_MONEY; burst(x, y, ['#fff', '#a8e6f5'], 6, .5); hiss(1900, .18, .14); if (PEOPLE.includes(o.k) && Math.random() < .2) cheer(x, y); }
    else money += LIFTS_MONEY;            // 見ていないときも、お金は入る
  }
  divers = divers.filter(o => o.a < 1);
}
function drawOthers(cy) {
  const ropes = others.filter((o, i) => i % LIFTS === 0);
  for (const o of ropes) {                // ロープと柱
    const a = lane(o, 0), b = lane(o, 1), X = W / 2;
    g.strokeStyle = 'rgba(71,48,44,.55)'; g.lineWidth = S * .006; g.beginPath(); for (let i = 0; i <= 30; i++) { const c = lane(o, i / 30); g.lineTo(X + c.x * S, c.y * S - cy); } g.stroke();
    if (a.y * S - cy < H + S) for (const [c, w] of [[INK, .026], ['#d9a86c', .014]]) { g.strokeStyle = c; g.lineWidth = S * w; g.lineCap = 'round'; seg([X + a.x * S, a.y * S - cy], [X + a.x * S, GROUND * S - cy]); }
  }
  for (const o of others) {               // リフトと お客さん
    const c = lane(o, o.p), y = c.y * S - cy; if (y > H + S * .1 || y < -S * .3) continue;
    at(W / 2 + c.x * S, y, S * small, () => {
      g.lineWidth = .022; seg([0, 0], [0, .07]); seg([-.19, HANG], [-.19, .1], [0, .07], [.19, .1], [.19, HANG]);
      g.save(); g.translate(0, HANG - .02); g.scale(.24, .24); g.lineWidth = .05; drawGuest({ k: o.who, id: o.sp * 9, st: 'seat' }, 'ok', 0); g.restore();
      box(-.22, HANG - .085, .44, .12, .03, o.c, true); oval(0, 0, .035, .035, o.c, true);
    }, sin(time * 5 + o.p * 9) * .07);
  }
  for (const o of ropes) { const b = lane(o, 1), y = b.y * S - cy; if (y < H && y > -S * .4) cloud(W / 2 + b.x * S, y + S * .06, S * .26); }   // 上のはしの雲
}
function drawDivers(cy) {
  for (const o of divers) if (o.a > 0) { const a = lim(o.a), [tx, dy, big] = SPOTS[o.spot]; at(W / 2 + mix(o.x, tx, a) * S, mix(o.y * S, pondY() + (dy + .08) * S, a * a) - cy - sin(a * PI) * S * .12, S * .2 * mix(.55, big, a), () => drawGuest(o, 'wow', 1), a * TAU * (o.spot % 2 ? 1 : -1)); }
}

// ================= リフト =================
function drawRope(cy) {
  for (let i = 0; i <= PYLONS; i++) {
    const p = pylon(i), y = p.y - cy; if (y > H + S * .3 || y < -S * 1.2) continue;
    const foot = i === 0 ? GROUND * S : i === PYLONS ? 0 : S * .72, side = i % 2 ? -1 : 1, fx = p.x + (i === 0 ? -S * .4 : side * S * .16);
    if (i && i < PYLONS) island(fx, y + foot, i);
    g.strokeStyle = INK; g.lineCap = 'round';
    if (i < PYLONS) for (const [c, w] of [[INK, .055], ['#ffd84a', .036]]) { g.strokeStyle = c; g.lineWidth = S * w; seg([fx, y + foot], [fx, y - S * .06], [p.x, y - S * .06]); }
    else { const e = min(S * .47, W * .46); for (const [c, w] of [[INK, .055], ['#ffd84a', .036]]) { g.strokeStyle = c; g.lineWidth = S * w; seg([p.x + e, y + S * 1.5], [p.x + e, y - S * .06], [p.x, y - S * .06]); } }
  }
  g.strokeStyle = INK; g.lineWidth = S * .013; g.beginPath(); for (let i = 0; i <= 80; i++) { const c = cable(i / 80); g.lineTo(c.x, c.y - cy); } g.stroke();
  for (let i = 0; i <= PYLONS; i++) { const p = pylon(i); at(p.x, p.y - cy, S * .05, () => { g.lineWidth = .16; oval(0, 0, .8, .8, '#fffdf5', true); seg([-.5, 0], [.5, 0]); seg([0, -.5], [0, .5]); }, pos * 60); }
}
function drawLift(cy) {
  const c = cable(pos), x = c.x, y = c.y - cy;
  g.save(); g.translate(x, y); if (broken) g.translate(sin(time * 60) * shake * S * .015, S * .03); g.rotate(swing + (broken ? .2 : 0));
  // つり下げる棒
  g.strokeStyle = INK; g.lineCap = g.lineJoin = 'round';
  for (const [col, w] of [[INK, .04], ['#d8362f', .022]]) { g.strokeStyle = col; g.lineWidth = S * w; seg([0, 0], [0, S * .07]); seg([-S * .29, HANG * S], [-S * .29, S * .1], [0, S * .07], [S * .29, S * .1], [S * .29, HANG * S]); }
  const scared = broken || v > 3.4;
  // 乗っている人と荷物
  for (const o of riders) if (o.st === 'seat') at(seatX(o.seat) * S, (HANG - .02) * S - abs(sin(time * 9 + o.id)) * v * S * .004, S * (o.k === 'gift' ? .2 : .19), () => drawGuest(o, phase === 'ride' && scared ? 'wow' : 'ok', phase === 'ride' && scared ? 1 : 0));
  // かご
  g.strokeStyle = INK; g.lineWidth = S * .01; box(-S * .32, S * (HANG - .085), S * .64, S * .12, S * .03, '#d8362f', true); box(-S * .32, S * (HANG - .085), S * .64, S * .03, S * .015, '#ffd84a', true);
  for (let i = 0; i < SEATS; i++) if (!riders.some(o => o.seat === i || o.k === 'gift') && phase === 'load') { g.setLineDash([S * .014, S * .014]); g.strokeStyle = 'rgba(71,48,44,.45)'; g.lineWidth = S * .007; g.beginPath(); g.roundRect((seatX(i) - .07) * S, (HANG - .24) * S, S * .14, S * .14, S * .03); g.stroke(); g.setLineDash([]); }
  oval(0, 0, S * .03, S * .03, '#d8362f', true);
  g.restore();
  if (broken) at(x + S * .1, y - S * .08, S * .2, () => { g.lineWidth = .05; box(-.09, -.05, .18, .62, .06, '#c9d3de', true); g.beginPath(); g.arc(0, -.16, .21, -PI / 2 + .55, PI * 1.5 - .55); g.lineTo(-.07, -.16); g.lineTo(.07, -.16); g.closePath(); g.fillStyle = '#c9d3de'; g.fill(); g.stroke(); }, .6 - shake * .9);   // スパナ
  // 乗るとちゅう / 飛びこむとちゅう
  for (const o of riders) {
    if (o.st === 'hop') { const a = lim(o.a); at(x + mix(o.fx, seatX(o.seat) * S, a), y + mix(o.fy, (HANG - .02) * S, a) - sin(a * PI) * S * .24, S * .19, () => drawGuest(o, 'fun', 1), sin(a * PI) * .3); }
    if (o.st === 'dive' && !o.done) { const a = lim(o.a); at(mix(x + o.st0, o.tx, a), mix(y + HANG * S, pondY() - cy + S * .08, a * a) - sin(a * PI) * S * .22, S * .2, () => drawGuest(o, 'wow', 1), a * TAU * (o.seat % 2 ? 1 : -1)); }
  }
}
function drawQueue(cy) {
  const y = GROUND * S - cy; if (y - S * .5 > H) return;
  const cell = min(.192 * S, W / (WAITING + .2)), full = riders.length >= SEATS;
  for (const o of queue) {
    const j = o.move ? abs(sin(time * 13 + o.id)) * S * .04 : 0, z = cell * (o.k === 'gift' ? 1.25 : .96), wig = phase === 'load' && !full && !o.move && !calm ? sin(time * 4 + o.id * 2) * .035 : 0;
    oval(o.x, y, cell * .36, cell * .06, 'rgba(71,48,44,.25)');
    at(o.x, y - j, z, () => drawGuest(o, 'ok', o.move ? .6 : 0), wig);
    if (o.move || o.leave || phase !== 'load') continue;
    // 値段の札（足もと）
    g.font = `${cell * .24}px "Mochiy Pop One",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeStyle = INK; g.lineWidth = S * .007;
    const text = o.k === 'gift' ? '？？？円' : o.yen + '円', w = max(cell * .86, g.measureText(text).width + cell * .16);
    box(o.x - w / 2, y + cell * .12, w, cell * .36, cell * .1, '#fffdf5', true); g.fillStyle = INK; g.fillText(text, o.x, y + cell * .31);
  }
}
// 右はしの、滝池までの道のり
function drawMap() {
  if (phase === 'title') return;
  const x = W - max(16, S * .045), a = H * .62, b = H * .26;
  g.lineCap = 'round'; for (const [c, w] of [[INK, 12], ['#fffdf5', 6]]) { g.strokeStyle = c; g.lineWidth = w; seg([x, a], [x, b]); }
  g.strokeStyle = '#ffd84a'; g.lineWidth = 6; seg([x, a], [x, mix(a, b, pos)]);
  g.strokeStyle = INK; g.lineWidth = 2.5; oval(x, b - 4, 11, 12, '#5cc3e0', true); oval(x, b - 7, 6, 5, '#6fbf73');
  box(x - 9, mix(a, b, pos) - 7, 18, 14, 4, '#d8362f', true);
}

// ================= お家の絵 =================
// 部屋の はばが 1。床の奥が y=0、天井が y=-.62
const SIZE = { rug: [.5, .16], lamp: [.16, .36], hang: [.18, .3], table: [.26, .2], bed: [.36, .26], books: [.22, .38], fish: [.2, .32], tv: [.24, .3] };
const PLACE = { hang: [-.13, -.62], bed: [-.31, 0], lamp: [-.1, 0], books: [.04, 0], fish: [.21, 0], tv: [.38, 0], rug: [.03, .07], table: [.16, .1] };
function furniture(k) {
  if (k === 'rug') { oval(0, 0, .24, .055, '#ff9db5', true); oval(0, 0, .17, .036, '#fffdf5', true); oval(0, 0, .09, .018, '#ff9db5', true); }
  if (k === 'lamp') { oval(0, -.01, .055, .015, '#7a5a48', true); box(-.007, -.26, .014, .25, .005, '#7a5a48', true); poly('#ffd84a', true, [-.045, -.35], [.045, -.35], [.075, -.23], [-.075, -.23]); }
  if (k === 'hang') { seg([-.05, .15], [0, .01], [.05, .15]); box(-.06, .14, .12, .07, .02, '#e08a3c', true); for (let i = 0; i < 5; i++) { const x = (i - 2) * .03; oval(x * 1.3, .15 + (i % 2) * .05, .022, .05, i % 2 ? '#4b9e5f' : '#6fc36a', true, -x * 6); oval(x * 1.8, .22 + (i % 2) * .03, .018, .03, '#6fc36a', true); } }
  if (k === 'table') { for (const d of [-1, 1]) box(d * .09 - .01, -.11, .02, .11, .005, '#a8703f', true); box(-.125, -.13, .25, .03, .012, '#d99a5b', true); box(-.03, -.17, .035, .04, .008, '#fffdf5', true); oval(.05, -.15, .022, .02, '#e84f4f', true); }
  if (k === 'bed') { box(-.175, -.24, .03, .24, .01, '#a8703f', true); box(.145, -.15, .03, .15, .01, '#a8703f', true); box(-.15, -.1, .3, .06, .01, '#d99a5b', true); box(-.15, -.15, .3, .06, .02, '#fffdf5', true); box(-.14, -.185, .09, .045, .02, '#fff', true); }
  if (k === 'books') { box(-.1, -.37, .2, .37, .01, '#a8703f', true); for (let r = 0; r < 3; r++) { box(-.085, -.355 + r * .118, .17, .1, .003, '#6b4a3a', true); for (let i = 0; i < 6; i++) box(-.08 + i * .027, -.33 + r * .118 + (i % 3) * .008, .024, .074 - (i % 3) * .008, .002, ['#d8362f', '#ffd84a', '#3b8df0', '#6fc36a', '#ff9db5'][(i + r * 2) % 5], true); } }
  if (k === 'fish') { box(-.08, -.13, .16, .13, .01, '#a8703f', true); box(-.09, -.29, .18, .16, .012, '#8fdcf0', true); box(-.085, -.15, .17, .018, .004, '#e8d3a2'); const x = sin(time * 1.3) * .045, d = cos(time * 1.3) > 0 ? -1 : 1; oval(x, -.215, .024, .016, '#ff8a3c', true); poly('#ff8a3c', true, [x + d * .02, -.215], [x + d * .045, -.232], [x + d * .045, -.198]); oval(-x * .8, -.18, .016, .011, '#ffd84a', true); oval(.055, -.17, .01, .03, '#4b9e5f', true); }
  if (k === 'tv') { box(-.1, -.09, .2, .09, .01, '#d99a5b', true); seg([-.02, -.27], [-.05, -.3]); seg([.02, -.27], [.05, -.3]); box(-.105, -.27, .21, .17, .02, '#453950', true); box(-.09, -.255, .18, .14, .012, '#8fd3f0', true); oval(sin(time * 2) * .05, -.17, .03, .03, '#ffd84a', true); g.fillStyle = '#6fc36a'; g.fillRect(-.088, -.145, .176, .028); }
}
// プレゼントのおもちゃ。高さ 約.09
function toyArt(k) {
  const eyes = (y, d = .012) => { for (const s of [-1, 1]) oval(s * d, y, .004, .005, INK); };
  if (k === 'bear') { for (const d of [-1, 1]) { oval(d * .02, -.085, .01, .01, '#b98d6c', true); oval(d * .022, -.008, .012, .009, '#b98d6c', true); oval(d * .026, -.032, .008, .014, '#b98d6c', true, d * -.5); } oval(0, -.025, .023, .023, '#b98d6c', true); oval(0, -.065, .026, .023, '#b98d6c', true); oval(0, -.058, .01, .008, '#fff1d6'); eyes(-.068); }
  if (k === 'rocket') { poly('#ff8a3c', false, [-.009, -.014], [.009, -.014], [0, .002]); for (const d of [-1, 1]) poly('#3b8df0', true, [d * .014, -.045], [d * .032, -.014], [d * .014, -.02]); g.beginPath(); g.moveTo(0, -.1); g.quadraticCurveTo(.03, -.06, .016, -.016); g.lineTo(-.016, -.016); g.quadraticCurveTo(-.03, -.06, 0, -.1); g.fillStyle = '#fffdf5'; g.fill(); g.stroke(); oval(0, -.055, .009, .009, '#8fd3f0', true); }
  if (k === 'cat') { for (const d of [-1, 1]) poly('#fff', true, [d * .024, -.075], [d * .021, -.1], [d * .006, -.087]); oval(0, -.024, .025, .024, '#fff', true); oval(0, -.066, .027, .022, '#fff', true); oval(.032, -.07, .008, .018, '#fff', true, .2); box(-.02, -.049, .04, .007, .003, '#d8362f', true); oval(0, -.027, .01, .013, '#ffd84a', true); eyes(-.069); }
  if (k === 'dino') { g.beginPath(); g.moveTo(-.045, -.02); g.quadraticCurveTo(-.015, -.03, -.008, -.065); g.quadraticCurveTo(-.01, -.095, .018, -.094); g.quadraticCurveTo(.042, -.09, .038, -.07); g.lineTo(.018, -.064); g.quadraticCurveTo(.03, -.02, .02, 0); g.lineTo(-.015, 0); g.quadraticCurveTo(-.03, -.012, -.045, -.02); g.fillStyle = '#6fc36a'; g.fill(); g.stroke(); oval(.013, -.08, .004, .005, INK); seg([.018, -.042], [.029, -.04]); }
  if (k === 'snow') { box(-.028, -.018, .056, .018, .005, '#d8362f', true); oval(0, -.05, .034, .034, '#cdeef7', true); poly('#4b9e5f', true, [-.015, -.028], [.015, -.028], [0, -.07]); for (let i = 0; i < 5; i++) oval(sin(i * 2.4) * .022, -.075 + ((time * .02 + i * .011) % .05), .003, .003, '#fff'); }
  if (k === 'crown') { poly('#ffd84a', true, [-.034, 0], [-.04, -.05], [-.018, -.028], [0, -.066], [.018, -.028], [.04, -.05], [.034, 0]); for (const [x, c] of [[-.018, '#d8362f'], [0, '#3b8df0'], [.018, '#d8362f']]) oval(x, -.012, .005, .005, c, true); }
}
// お家の外がわ。n: 0 テント、1 木のお家、2 大きなお家、3 お城
function houseShell(n, sky) {
  const [wall, roof] = [['#ffe9c4', '#ff9d5c'], ['#f3d3a2', '#c4553f'], ['#d5ecf0', '#3f78c4'], ['#f1e4f4', '#8a62b8']][n];
  if (n === 0) { seg([0, -.62], [0, -1.02]); poly('#ffd84a', true, [0, -1.02], [.13, -.97], [0, -.92]); poly(roof, true, [-.62, .14], [-.5, -.6], [0, -.9], [.5, -.6], [.62, .14]); poly('#fff3dc', true, [-.13, -.822], [0, -.9], [.13, -.822], [.17, -.6], [-.17, -.6]); }
  if (n === 1) { box(.24, -.98, .11, .3, .01, '#a86a52', true); poly(roof, true, [-.6, -.6], [0, -.95], [.6, -.6]); oval(0, -.74, .055, .055, '#ffe9a0', true); }
  if (n === 2) { box(-.4, -.95, .8, .36, .01, wall, true); for (const x of [-.24, 0, .24]) { box(x - .06, -.83, .12, .14, .01, '#ffe9a0', true); seg([x, -.83], [x, -.69]); } poly(roof, true, [-.5, -.92], [-.32, -1.13], [.32, -1.13], [.5, -.92]); poly(roof, true, [-.57, -.6], [-.5, -.67], [.5, -.67], [.57, -.6]); }
  if (n === 3) {
    for (const d of [-1, 1]) { box(d * .47 - .1, -.92, .2, 1.05, .01, wall, true); poly(roof, true, [d * .47 - .13, -.9], [d * .47, -1.16], [d * .47 + .13, -.9]); box(d * .47 - .03, -.82, .06, .1, .03, '#ffe9a0', true); }
    box(-.2, -.98, .4, .38, .01, wall, true); poly(roof, true, [-.24, -.95], [0, -1.2], [.24, -.95]); oval(0, -.8, .065, .065, '#ffe9a0', true);
    for (let i = 0; i < 6; i++) box(-.36 + i * .125, -.68, .08, .09, .005, wall, true);
  }
  // 部屋の中
  box(-.5, -.62, 1, .76, .01, wall, true);
  if (n === 1) { g.save(); g.lineWidth *= .4; for (let i = 1; i < 5; i++) seg([-.5, -.62 + i * .124], [.5, -.62 + i * .124]); g.restore(); }
  if (n === 3) for (let i = 0; i < 24; i++) oval(-.44 + (i % 8) * .125, -.54 + floor(i / 8) * .19, .012, .012, '#dcc3e6');
  g.fillStyle = ['#d6b98a', '#c98d57', '#d9a86c', '#c4557a'][n]; g.fillRect(-.5, 0, 1, .14); seg([-.5, 0], [.5, 0]); box(-.5, -.62, 1, .76, .01, null, true);
  box(-.41, -.52, .19, .2, n === 3 ? .09 : .01, sky, true); seg([-.315, -.52], [-.315, -.32]); seg([-.41, -.42], [-.22, -.42]);
}
function room() {                         // お家の場所と大きさ
  const wide = W > H * 1.1, w = wide ? W * .5 : W, bottom = wide ? H * .92 : H * .555, z = min(w * .8, (bottom - 78) / 1.36);
  return { x: w / 2, y: bottom - z * .15, z };
}
function drawHome() {
  const { x, y, z } = room(), sleep = phase === 'sleep', dark = sleep ? ease(t / .7) : 0;
  const top = evening ? blend('#5b5fae', '#1d2350', dark) : '#7fcdea', low = evening ? blend('#ffb48c', '#3b4488', dark) : '#d8f3f5';
  const sky = g.createLinearGradient(0, 0, 0, y); sky.addColorStop(0, top); sky.addColorStop(1, low); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  if (evening) for (let i = 0; i < 40; i++) oval(((i * .618) % 1) * W, ((i * .381) % 1) * y, 1.6, 1.6, `rgba(255,250,210,${.35 + .6 * dark})`);
  else { cloud(W * .12, y - z * .9, z * .3); cloud(W * .9, y - z * .7, z * .26); }
  const gy = y + z * .1; g.fillStyle = evening ? blend('#5d9c62', '#2f5a5a', dark) : '#72bd62'; g.fillRect(0, gy, W, H - gy);
  tree(x - z * .68, gy + z * .05, z * .4, '#4b9e5f'); tree(x + z * .7, gy + z * .05, z * .34, '#5cb06b');
  const grow = k => newItem === k ? 1 + sin(newT * PI) * .25 : 1;   // 買ったばかりの物は、ぽんっと大きくなる
  at(x, y, z * (newItem === 'house' ? 1 + sin(newT * PI) * .06 : 1), () => {
    g.lineWidth = .01; houseShell(house, evening ? blend('#ff9d7c', '#1d2350', dark) : '#a9e0ef');
    // もらったおもちゃの たな
    if (toys.length) { box(-.04, -.445, .5, .018, .004, '#a8703f', true); TOYS.forEach((o, i) => { if (toys.includes(o.k)) { g.save(); g.translate(.005 + i * .082, -.446); g.lineWidth = .005; toyArt(o.k); g.restore(); } }); }
    for (const k of Object.keys(PLACE)) if (items.includes(k)) { const [a, b] = PLACE[k]; g.save(); g.translate(a, b); g.scale(grow(k), grow(k)); g.lineWidth = .007; furniture(k); g.restore(); }
    const bed = items.includes('bed');
    if (sleep) {                          // 寝る。ベッドがないときは、ねぶくろ
      g.save(); g.translate(bed ? -.31 : -.29, bed ? -.16 : .03); g.save(); g.translate(.11, -.012); g.rotate(-PI / 2); g.scale(.22, .22); g.lineWidth = .04; person('kid', 'fun', 0, 0); g.restore();
      box(-.03, -.052, .17, .09, .03, bed ? '#8fb7f0' : '#e08a3c', true); g.restore();
    } else { g.save(); g.translate(-.13, .1); g.scale(.25, .25); g.lineWidth = .04; person('kid', newT < 1 ? 'fun' : 'ok', newT < 1 ? 1 : .2 + sin(time * 3) * .15, time); g.restore(); }
  });
  if (dark) {
    g.fillStyle = `rgba(20,24,70,${.45 * dark})`; g.fillRect(0, 0, W, H);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fffdf5'; for (let i = 0; i < 3; i++) { const u = (time * .5 + i / 3) % 1; g.globalAlpha = sin(u * PI) * dark; g.font = `${z * (.06 + u * .06)}px "Mochiy Pop One",sans-serif`; g.fillText('Z', x - z * (.34 - u * .16), y - z * (.25 + u * .4)); } g.globalAlpha = 1;
  }
}

function draw() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0); const cy = camY();
  if (phase === 'home' || phase === 'sleep') drawHome();
  else {
    drawBack(cy); drawOthers(cy); drawRope(cy); drawJar(cy); drawDivers(cy);
    const gift = queue.some(o => o.k === 'gift');                // 大きい人は、リフトの手前にかく
    if (gift) { drawLift(cy); drawQueue(cy); } else { drawQueue(cy); drawLift(cy); }
    drawMap();
  }
  // 速いときの風
  if (phase === 'ride' && !lookT && v > 3.6 && !calm) { g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; for (let i = 0; i < 9; i++) { const x = ((i * .618) % 1) * W, y = ((time * 2.2 + i * .37) % 1.3) * H - H * .15; seg([x, y], [x, y + S * .16]); } }
  for (const b of bits) { g.globalAlpha = lim(2.4 - b.a * 2); oval(b.x, b.y, b.r, b.r, b.c); } g.globalAlpha = 1;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  for (const c of coins) if (c.a >= 0) { g.strokeStyle = INK; g.lineWidth = 2.5; const r = S * .033; oval(c.x, c.y, r * (.35 + .65 * abs(cos(c.a * 9))), r, '#ffd84a', true); }
  for (const p of pops) if (p.a >= 0) { g.globalAlpha = lim(3 - p.a * 3); g.font = `${S * .075}px "Mochiy Pop One",sans-serif`; g.strokeStyle = INK; g.lineWidth = S * .022; const y = p.y - ease(p.a * 2) * S * .13, half = g.measureText(p.text).width / 2 + 8; p.x = max(half, min(W - half, p.x)); g.strokeText(p.text, p.x, y); g.fillStyle = p.c; g.fillText(p.text, p.x, y); } g.globalAlpha = 1;
}

// ================= さわる =================
const fingers = new Set();                // 両手で連打しても、おかしくならないように
stage.addEventListener('pointerdown', e => {
  if (e.target.closest('#fix')) { fix(); return; }
  if (e.target.closest('button:not(#up),#home')) return;
  if (phase === 'sleep') { if (t > .6) morning(); return; }              // 早く起きたいとき
  if (e.target.closest('#up')) { fingers.add(e.pointerId); press(); return; }
  if (look) {                                                              // 池の人をタッチすると、よろこんで跳ねる
    const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, wy = pondY() - camY();
    const o = pond.filter(o => abs(W / 2 + o.x * S - x) < S * .11 && y > wy - S * .3 && y < wy + S * .1).pop();
    if (o && !o.j) { o.j = 1; pyon(); splash(); burst(W / 2 + o.x * S, wy, ['#fff', '#a8e6f5'], 10, .6); if (o.k === 'gift' || PEOPLE.includes(o.k)) cheer(W / 2 + o.x * S, wy); }
    return;
  }
  if (phase === 'ride') { fingers.add(e.pointerId); press(); return; }     // のぼっている間は、どこを押してもOK
  if (phase !== 'load') return;
  const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, gy = GROUND * S - camY(), cell = min(.192 * S, W / (WAITING + .2));
  if (y < gy - cell * 1.5 || y > gy + cell * .8) return;
  const near = queue.filter(o => !o.leave).sort((a, b) => abs(a.x - x) - abs(b.x - x))[0];
  if (near && abs(near.x - x) < cell * .7) board(near);
});
const lift = e => { fingers.delete(e.pointerId); if (!fingers.size) release(); };
addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
addEventListener('blur', () => { fingers.clear(); release(); });
addEventListener('contextmenu', e => e.preventDefault());
// キーボード：1〜5で乗せる、スペースか上矢印で のぼる
addEventListener('keydown', e => {
  if (e.repeat || phase === 'title') return;
  if (e.key === ' ' || e.key === 'ArrowUp' || (e.key === 'Enter' && e.target.id === 'up')) { if (phase === 'home' || (e.target.closest && e.target.closest('button:not(#up,#fix)'))) return; e.preventDefault(); if (broken) fix(); else press(); }
  const n = +e.key; if (phase === 'load' && !look && n >= 1 && n <= WAITING) { const o = queue.find(q => q.slot === n - 1 || q.k === 'gift'); if (o) board(o); }
});
addEventListener('keyup', e => { if ([' ', 'ArrowUp', 'Enter'].includes(e.key)) release(); });

function begin() {
  audioOn(); $('title').hidden = true; $('hud').hidden = false; queue = []; pond = []; riders = []; pos = 0; fanfare(); fillQueue();
  if (lap > GIFT_LAP) { queue = []; goHome(true); return; }              // 夜の続きから
  startLoad(); if (!isGiftLap()) say('乗せたいものを タッチ！', 2200);
}
$('go').addEventListener('click', begin);
$('reset').hidden = day === 1 && lap === 1 && !money && !items.length;
$('reset').addEventListener('click', () => {                              // まちがえて消さないように、2回押す
  if (!$('reset').dataset.sure) { $('reset').dataset.sure = 1; $('reset').textContent = '本当に？ 全部消えるよ'; return; }
  day = lap = 1; money = shown = house = 0; items = []; toys = []; save(); begin();
});
$('see').addEventListener('click', () => { look = look ? 0 : 1; pyon(); hud(); });
$('visit').addEventListener('click', () => { if (phase !== 'load') return; queue = [...queue, ...riders.map(o => ({ ...o, st: 'wait' }))]; goHome(false); });
$('leave').addEventListener('click', leaveHome);
$('mute').addEventListener('click', () => { mute = !mute; $('mute').setAttribute('aria-pressed', mute); $('mute').setAttribute('aria-label', mute ? '音を出す' : '音を消す'); if (out) out.gain.value = mute ? 0 : .6; });

// ================= 画面の大きさと、くり返し =================
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight, k = W ? w / W : 1; if (!w || !h) return;
  queue.forEach(o => o.x *= k); W = w; H = h; S = min(W, H * .55); dpr = min(2, devicePixelRatio || 1);
  cv.width = W * dpr; cv.height = H * dpr;
}
const watch = new ResizeObserver(resize); watch.observe(stage); resize();
// 最初の画面。リフトに もう乗っているところ
queue = ['granny', 'melon', 'space', 'piano', 'chef'].map((k, i) => ({ k, id: i, st: 'wait', slot: i, x: slot(i) }));
riders = ['kid', 'onigiri', 'sumo'].map((k, i) => ({ k, id: i + 9, st: 'seat', seat: i, kg: 0 }));
let prev = 0;
const loop = n => { const dt = min(.05, (n - prev) / 1000 || 0); prev = n; if (W && H) { step(dt); draw(); } requestAnimationFrame(loop); };
requestAnimationFrame(loop);
}
