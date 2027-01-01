'use strict';
// 海と国旗のパズルの世界を旅しよう！

// ===== ここを かえると あそびかたが かわる =====
const SIZES = [[2, 2], [3, 2], [3, 3], [4, 3], [4, 4], [5, 4], [6, 5]]; // ピースの 数（よこ, たて）。右ほど むずかしい
const LAP_SIZES = [[0, 1, 2], [2, 2, 3], [3, 4, 4]]; // 1周目・2周目・3周目に つかう 数（SIZES の 何番目か）
const HINT_WAIT = 5;     // 何秒 こまっていたら 光って 教えるか
const HOLD_WAIT = 2;     // ピースを 持ったまま 何秒 まよったら 光るか
const SNAP = 0.55;       // ピースが すいつく 強さ（大きいほど かんたん）
const SAIL_TIME = 0.9;   // つぎの 場所へ うごく 秒数
const SPARKLES = 130;    // 完成した ときの キラキラの 数
// ==============================================

const $ = id => document.getElementById(id);
const cv = $('cv'), c = cv.getContext('2d');
const INK = '#12344d';
let W = 0, H = 0, D = 1;            // 画面の 大きさと こまかさ
let scene = 'title';                // title / map / play / items
let mode = 'piece';                 // piece=はめる / swap=入れかえる
let lap = 0, at = 0;                // いまの 周と 場所
let time = 0;

// ---- きろく（この 端末の 中だけに のこる） ----
const KEY = 'iori-umi-kokki';
let save = { done: {}, items: {}, lap: 0, at: 0, level: 1, mute: false };
try { save = Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* つかえなくても あそべる */ }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* なにもしない */ } };

// ---- 音（その場で つくる） ----
let ac = null;
function sound() {
  if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (A) ac = new A(); }
  if (ac && ac.state === 'suspended') ac.resume();
}
function beep(f, at0 = 0, len = .16, type = 'triangle', vol = .2, to = f) {
  if (!ac || save.mute) return;
  const t = ac.currentTime + at0, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + .03);
}
const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];
const sfx = {
  pick: () => beep(420, 0, .07, 'sine', .15, 620),
  snap: n => { const f = SCALE[n % 10]; beep(f, 0, .2); beep(f * 2, .05, .22, 'sine', .1); },
  no: () => beep(240, 0, .16, 'sine', .2, 150),
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => { beep(f, i * .08, .3); beep(f / 2, i * .08, .3, 'sine', .12); }),
  open: () => { beep(300, 0, .2, 'sawtooth', .07, 1200); [1047, 1319, 1568, 2093].forEach((f, i) => beep(f, .15 + i * .07, .35, 'sine', .15)); },
  sail: () => beep(180, 0, .8, 'sine', .14, 420),
};

// ---- 絵を よみこむ ----
const imgs = {};
function svgImg(key, make) {
  if (!imgs[key]) { const m = new Image(); m.src = 'data:image/svg+xml,' + encodeURIComponent(make()); imgs[key] = m; }
  return imgs[key];
}
const isFlag = s => s.length === 7;
const num = s => LAPS.flat().indexOf(s);
const backOf = s => isFlag(s) ? svgImg('f' + s[0], () => FLAGS[s[0]]) : svgImg('b' + s[0], () => wrapSvg(seaBg(s[5], num(s) + 1)));
const bodyOf = s => isFlag(s) ? null : svgImg('c' + s[0], () => wrapSvg(BODY[s[0]]()));
const giftSvg = k => `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 32 32">${GIFTS[k]}</svg>`;
const giftOf = k => svgImg('g' + k, () => giftSvg(k));
const ready = m => !m || (m.complete && m.naturalWidth > 0);
const picReady = s => ready(backOf(s)) && ready(bodyOf(s));

// 小さい 絵（地図の しるしに つかう）
const thumbs = {};
function thumb(s) {
  if (thumbs[s[0]]) return thumbs[s[0]];
  if (!picReady(s)) return null;
  const t = document.createElement('canvas'); t.width = 200; t.height = 150;
  const g = t.getContext('2d'); g.drawImage(backOf(s), 0, 0, 200, 150);
  if (bodyOf(s)) g.drawImage(bodyOf(s), 0, 0, 200, 150);
  return thumbs[s[0]] = t;
}

// ---- 画面の 大きさ ----
function resize() {
  W = innerWidth; H = innerHeight; D = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(W * D); cv.height = Math.round(H * D);
  if (scene === 'play' && game) layout();
  placeDone();
}
addEventListener('resize', resize);

// ===== 世界地図 =====
const land = new Path2D();
for (const r of LAND) { // 地図の はし（経度180度）を またぐ 島は、つながる ように 360度 ずらす
  let x = r[0]; land.moveTo(x, -r[1]);
  for (let i = 2; i < r.length; i += 2) { x = r[i] + Math.round((x - r[i]) / 360) * 360; land.lineTo(x, -r[i + 1]); }
  land.closePath();
}
// 日本から 西へ すすむように、経度を つなげて おく
const roads = LAPS.map(l => { let p = null; return l.map(s => { let x = s[2]; if (p !== null) { while (x > p + 100) x -= 360; while (x < p - 260) x += 360; } p = x; return { x, y: -s[3] }; }); });
const cam = { x: 0, y: 0 };
const ship = { x: 0, y: 0, from: null, to: null, t: 1, auto: false, dir: -1 };
const mapScale = () => Math.max((H - 40) / 142, W / 330, 5.4);
const nearX = (x, to) => x + Math.round((to - x) / 360) * 360; // いちばん 近い ほうの おなじ 場所

function clampCam() {
  const half = H / 2 / mapScale();
  const top = -84 + half, bottom = 62 - half;
  cam.y = top > bottom ? -11 : Math.min(bottom, Math.max(top, cam.y));
}
function openMap(sail) {
  show('map');
  $('name').textContent = '';
  const p = roads[lap][at];
  LAPS[lap].forEach(s => { backOf(s); bodyOf(s); });
  if (sail) {
    ship.from = { x: ship.x, y: ship.y }; ship.to = { x: nearX(p.x, ship.x), y: p.y }; ship.t = 0; ship.auto = true;
    ship.dir = ship.to.x > ship.from.x ? 1 : -1; sfx.sail();
  } else { ship.x = p.x; ship.y = p.y; ship.t = 1; ship.auto = false; cam.x = ship.x; cam.y = ship.y; }
  drawMapUi();
}
function drawMapUi() {
  $('laps').innerHTML = LAPS.map((l, i) => `<button type="button" data-lap="${i}" aria-pressed="${i === lap}">${i + 1}周目 ${l.filter(s => save.done[s[0]]).length}/${l.length}</button>`).join('');
  $('level').textContent = ['かんたん', 'ふつう', 'むずかしい'][save.level];
  $('start').textContent = '出発！';
  $('mapUi').style.visibility = ship.auto ? 'hidden' : 'visible';
}
$('laps').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  lap = +b.dataset.lap; at = Math.max(0, LAPS[lap].findIndex(s => !save.done[s[0]])); sfx.pick(); openMap(false);
};
$('level').onclick = () => { save.level = (save.level + 1) % 3; store(); sfx.pick(); drawMapUi(); };
$('start').onclick = () => startPuzzle();

function drawMap(dt) {
  const s = mapScale();
  if (ship.t < 1) {
    ship.t = Math.min(1, ship.t + dt / SAIL_TIME);
    const e = ship.t * ship.t * (3 - 2 * ship.t);
    ship.x = ship.from.x + (ship.to.x - ship.from.x) * e; ship.y = ship.from.y + (ship.to.y - ship.from.y) * e - Math.sin(e * Math.PI) * 5;
    cam.x += (ship.x - cam.x) * Math.min(1, dt * 9); cam.y += (ship.y - cam.y) * Math.min(1, dt * 9);
    if (ship.t >= 1 && ship.auto) { ship.auto = false; startPuzzle(); return; }
  }
  clampCam();
  const sx = x => (x - cam.x) * s + W / 2, sy = y => (y - cam.y) * s + H / 2;
  c.fillStyle = '#2bb3cf'; c.fillRect(0, 0, W, H);
  // 波
  c.strokeStyle = '#5bcbe0'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath();
  const ox = -(cam.x * s) % 120, oy = -(cam.y * s) % 90;
  for (let y = oy - 90, r = 0; y < H + 90; y += 45, r++) for (let x = ox - 120 + (r % 2) * 60; x < W + 120; x += 120) { const q = x + Math.sin(time * 1.3 + r) * 5; c.moveTo(q, y); c.quadraticCurveTo(q + 9, y - 8, q + 18, y); c.quadraticCurveTo(q + 27, y + 8, q + 36, y); }
  c.stroke();
  // 陸（地球は まるいので、よこに くりかえす）
  const k0 = Math.floor((cam.x - W / 2 / s + 180) / 360) - 1, k1 = Math.floor((cam.x + W / 2 / s + 180) / 360) + 1;
  for (let k = k0; k <= k1; k++) {
    c.save(); c.translate(sx(k * 360), sy(0)); c.scale(s, s); c.lineJoin = 'round';
    c.strokeStyle = '#8be0e6'; c.lineWidth = 11 / s; c.stroke(land); c.fillStyle = '#ffdf8c'; c.fill(land); c.strokeStyle = '#d99a3a'; c.lineWidth = 2 / s; c.stroke(land); c.restore();
  }
  // 道と しるし
  const road = roads[lap], stops = LAPS[lap];
  for (let k = k0 - 1; k <= k1 + 2; k++) {
    c.strokeStyle = '#fff'; c.lineWidth = 5; c.setLineDash([1, 12]); c.beginPath();
    road.forEach((p, i) => i ? c.lineTo(sx(p.x + k * 360), sy(p.y)) : c.moveTo(sx(p.x + k * 360), sy(p.y))); c.stroke(); c.setLineDash([]);
    road.forEach((p, i) => {
      const x = sx(p.x + k * 360), y = sy(p.y); if (x < -50 || x > W + 50) return;
      marker(stops[i], x, y, i === at && ship.t >= 1);
    });
  }
  const p = road[at];
  drawShip(sx(nearX(ship.x, cam.x)), sy(ship.y) - (ship.t < 1 ? 0 : 54 + Math.sin(time * 3) * 4), .62, ship.dir);
  if (ship.t >= 1) { // いまの 場所の 名前
    const t = stops[at][1], x = sx(nearX(p.x, cam.x)), y = sy(p.y) + 46;
    c.font = '19px "Mochiy Pop One", sans-serif'; const w = c.measureText(t).width + 26;
    box(x - w / 2, y - 14, w, 32, 16, '#fff', INK, 3); text(t, x, y + 3, INK);
  }
}
function marker(s, x, y, on) {
  const r = on ? 31 : 23, t = thumb(s);
  c.beginPath(); c.arc(x, y + 4, r + 3, 0, 7); c.fillStyle = 'rgba(10,60,90,.3)'; c.fill();
  c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = '#fff'; c.fill(); c.clip();
  if (t) c.drawImage(t, x - r * 1.36, y - r * 1.02, r * 2.72, r * 2.04); c.restore();
  c.beginPath(); c.arc(x, y, r, 0, 7); c.lineWidth = on ? 6 : 4; c.strokeStyle = on ? '#ff5b40' : save.done[s[0]] ? '#ffe14a' : '#fff'; c.stroke();
  if (save.done[s[0]]) star(x + r * .75, y - r * .75, 12, '#ffe14a', INK);
}
function drawShip(x, y, k, dir) {
  c.save(); c.translate(x, y); c.scale(k * -dir, k); c.lineWidth = 6; c.strokeStyle = INK; c.lineJoin = 'round';
  const part = (path, col) => { c.fillStyle = col; const p = new Path2D(path); c.fill(p); c.stroke(p); };
  c.save(); c.translate(76, 0); c.scale(1, Math.cos(time * 14)); part('M0 0L14-30 24-24 10 0 24 24 14 30Z', '#ff5b40'); c.restore();
  part('M-20-34V-62H18V-34Z', '#ffc531'); part('M8-60V-84H-16V-74H-4V-60Z', '#ffc531');
  part('M-78 0C-78-28-46-40 0-40S66-26 78 0C66 26 46 40 0 40S-78 28-78 0Z', '#ffe14a');
  for (const q of [-42, 0, 42]) { c.beginPath(); c.arc(q, -4, 14, 0, 7); c.fillStyle = '#9be4f5'; c.fill(); c.stroke(); }
  c.restore();
}

// ===== パズル =====
let game = null;
function startPuzzle() {
  const s = LAPS[lap][at];
  save.lap = lap; save.at = at; store(); bits = [];
  if (!picReady(s)) { setTimeout(startPuzzle, 60); return; } // 絵の よみこみを まつ
  const list = LAP_SIZES[lap], base = list[Math.floor(at / LAPS[lap].length * list.length)];
  const [cols, rows] = SIZES[Math.max(0, Math.min(SIZES.length - 1, base + save.level - 1))];
  game = { s, cols, rows, n: cols * rows, pieces: [], placed: 0, progress: time, miss: 0, force: 0, sel: -1, state: 'play', doneAt: 0, gift: null };
  // ピースの ふちの でこぼこ（1=でっぱり、-1=へこみ）
  game.v = Array.from({ length: game.n }, () => Math.random() < .5 ? 1 : -1); // 右の ふち
  game.h = Array.from({ length: game.n }, () => Math.random() < .5 ? 1 : -1); // 下の ふち
  looks(); group();
  if (mode === 'piece') {
    const seat = shuffle([...Array(game.n).keys()]);
    for (let i = 0; i < game.n; i++) game.pieces.push({ i, seat: seat[i], ok: false, x: 0, y: 0, k: 1, held: false });
  } else {
    // おなじに 見える 絵が あるので、なるべく ちがう 絵の ところへ まぜる
    let best = null, most = -1;
    for (let t = 0; t < 80 && most < game.n; t++) { const o = shuffle([...Array(game.n).keys()]), wrong = o.filter((q, i) => !same(q, i)).length; if (wrong > most) { most = wrong; best = o; } }
    best.forEach((q, slot) => game.pieces.push({ i: q, slot, ok: same(q, slot), x: 0, y: 0, k: 1, held: false }));
    game.placed = game.pieces.filter(p => p.ok).length;
  }
  show('play'); $('name').textContent = s[1]; $('name').className = s[1].length > 7 ? 'long' : ''; $('hint').hidden = false; $('done').hidden = true;
  layout();
  game.pieces.forEach(p => { const h = home(p); p.x = h.x; p.y = h.y; p.k = h.k; });
}
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// 絵の 見た目を しらべて、ほとんど おなじ ピースを 見つける（国旗の しましま など）
function looks() {
  const q = 10, w = game.cols * q, h = game.rows * q, t = document.createElement('canvas'); t.width = w; t.height = h;
  const g = t.getContext('2d', { willReadFrequently: true }); g.drawImage(backOf(game.s), 0, 0, w, h); if (bodyOf(game.s)) g.drawImage(bodyOf(game.s), 0, 0, w, h);
  let d = null; try { d = g.getImageData(0, 0, w, h).data; } catch (e) { /* しらべられない ときは ぜんぶ ちがう ことに する */ }
  game.look = Array.from({ length: game.n }, (_, i) => {
    if (!d) return null; const a = [], x0 = i % game.cols * q, y0 = Math.floor(i / game.cols) * q;
    for (let y = 0; y < q; y++) for (let x = 0; x < q; x++) { const o = ((y0 + y) * w + x0 + x) * 4; a.push(d[o], d[o + 1], d[o + 2]); } return a;
  });
}
// おなじ 絵どうしを グループに する（グループで くらべれば、かならず 完成できる）
function group() {
  const like = (p, q) => { let far = 0; for (let i = 0; i < p.length; i++) if (Math.abs(p[i] - q[i]) > 40) far++; return far < p.length * .02; };
  game.team = []; game.look.forEach((p, i) => { for (let j = 0; j < i; j++) if (game.team[j] === j && p && like(p, game.look[j])) { game.team[i] = j; return; } game.team[i] = i; });
}
const same = (a, b) => game.team[a] === game.team[b];

// 絵を おく ところ（B）と、ピースを ならべる ところ（Z）を きめる
let B = { x: 0, y: 0, w: 0, h: 0 }, Z = { x: 0, y: 0, w: 0, h: 0 };
function layout() {
  const top = 68, g = game;
  if (H > W * .95) { // たて
    const w = Math.min(W - 28, (H - top) * .5 * 4 / 3); B = { x: (W - w) / 2, y: top + 6, w, h: w * .75 };
    const y = B.y + B.h + 18; Z = { x: 0, y, w: W, h: H - y };
  } else {            // よこ
    const w = Math.min((H - top - 24) * 4 / 3, W * .66); B = { x: 16, y: top + (H - top - w * .75) / 2 - 4, w, h: w * .75 };
    const x = B.x + B.w + 18; Z = { x, y: top, w: W - x, h: H - top };
  }
  g.cw = B.w / g.cols; g.ch = B.h / g.rows; g.m = Math.min(g.cw, g.ch) * .27;
  // 完成した 絵
  g.pic = document.createElement('canvas'); g.pic.width = Math.round(B.w * D); g.pic.height = Math.round(B.h * D);
  const q = g.pic.getContext('2d'); q.drawImage(backOf(g.s), 0, 0, g.pic.width, g.pic.height); if (bodyOf(g.s)) q.drawImage(bodyOf(g.s), 0, 0, g.pic.width, g.pic.height);
  g.shapes = []; g.tiles = [];
  for (let i = 0; i < g.n; i++) { g.shapes.push(shape(i)); g.tiles.push(tile(i)); }
  // ピースおきばの ならべかた：いちばん 大きく おける れつの 数を さがす
  let best = 0; const zw = Z.w - 16, zh = Z.h - 20;
  for (let n = 1; n <= g.n; n++) { const r = Math.ceil(g.n / n), k = Math.min(1, zw / n / (g.cw + g.m * 1.5), zh / r / (g.ch + g.m * 1.5)); if (k > best) { best = k; g.tc = n; g.tr = r; } }
  g.tk = best;
  g.pieces.forEach(p => { if (!p.held) { const h = home(p); p.x = h.x; p.y = h.y; p.k = h.k; } });
}
// ピースの 形。ジグソーの ときは でこぼこ、入れかえの ときは 四角
function shape(i) {
  const g = game, p = new Path2D(), w = g.cw, h = g.ch, x = i % g.cols, y = Math.floor(i / g.cols), t = Math.min(w, h) * .23;
  if (mode === 'swap') { p.rect(-w / 2, -h / 2, w, h); return p; }
  const side = (x0, y0, x1, y1, b) => { // b: でっぱり=1、へこみ=-1、まっすぐ=0
    if (!b) return p.lineTo(x1, y1);
    const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, nx = uy * b, ny = -ux * b, m = L / 2;
    const P = (a, o) => [x0 + ux * a + nx * o, y0 + uy * a + ny * o];
    p.lineTo(...P(m - t * .42, 0));
    p.bezierCurveTo(...P(m - t * .2, t * .3), ...P(m - t * .75, t * .35), ...P(m - t * .7, t * .72));
    p.bezierCurveTo(...P(m - t * .6, t * 1.2), ...P(m + t * .6, t * 1.2), ...P(m + t * .7, t * .72));
    p.bezierCurveTo(...P(m + t * .75, t * .35), ...P(m + t * .2, t * .3), ...P(m + t * .42, 0));
    p.lineTo(x1, y1);
  };
  const a = -w / 2, b = -h / 2;
  p.moveTo(a, b);
  side(a, b, -a, b, y ? -g.h[i - g.cols] : 0);
  side(-a, b, -a, -b, x < g.cols - 1 ? g.v[i] : 0);
  side(-a, -b, a, -b, y < g.rows - 1 ? g.h[i] : 0);
  side(a, -b, a, b, x ? -g.v[i - 1] : 0);
  p.closePath(); return p;
}
// ピース 1まいの 絵を 先に つくって おく（うごかす ときに 速い）
function tile(i) {
  const g = game, w = g.cw + g.m * 2 + 8, h = g.ch + g.m * 2 + 8, t = document.createElement('canvas'); t.width = Math.ceil(w * D); t.height = Math.ceil(h * D);
  const q = t.getContext('2d'); q.scale(D, D); q.translate(w / 2, h / 2);
  q.save(); q.clip(g.shapes[i]); q.drawImage(g.pic, -(i % g.cols + .5) * g.cw, -(Math.floor(i / g.cols) + .5) * g.ch, B.w, B.h); q.restore();
  q.lineJoin = 'round'; q.strokeStyle = 'rgba(18,52,77,.75)'; q.lineWidth = 2.5; q.stroke(g.shapes[i]);
  t.w = w; t.h = h; return t;
}
const slotXY = i => ({ x: B.x + (i % game.cols + .5) * game.cw, y: B.y + (Math.floor(i / game.cols) + .5) * game.ch });
function home(p) { // その ピースが いま いる べき ところ
  if (mode === 'swap') return { ...slotXY(p.slot), k: 1 };
  if (p.ok) return { ...slotXY(p.i), k: 1 };
  const g = game, r = Math.floor(p.seat / g.tc), inRow = r === g.tr - 1 ? g.n - r * g.tc : g.tc, w = (Z.w - 16) / g.tc, h = (Z.h - 20) / g.tr;
  return { x: Z.x + Z.w / 2 + (p.seat % g.tc - (inRow - 1) / 2) * w, y: Z.y + 8 + (r + .5) * h, k: g.tk };
}
function slotAt(x, y) {
  const a = Math.floor((x - B.x) / game.cw), b = Math.floor((y - B.y) / game.ch);
  return a < 0 || b < 0 || a >= game.cols || b >= game.rows ? -1 : b * game.cols + a;
}

function good(p, slot) { // はまった！
  p.ok = true; game.placed++; game.progress = time; game.miss = 0; game.force = 0;
  sfx.snap(game.placed); const q = slotXY(slot); burst(q.x, q.y, 9);
}
function dropPiece(p) {
  const g = game; let near = -1, d0 = 1e9;
  for (let i = 0; i < g.n; i++) { const q = slotXY(i), d = Math.hypot(q.x - p.x, q.y - p.y); if (d < d0) { d0 = d; near = i; } }
  const reach = Math.max(g.cw, g.ch) * SNAP, own = slotXY(p.i);
  if (Math.hypot(own.x - p.x, own.y - p.y) < reach) near = p.i;
  const other = near >= 0 && g.pieces.find(q => q.i === near);
  if (d0 < reach && other && !other.ok && (near === p.i || same(p.i, near))) { // おなじ 絵なら どちらでも 正解
    [other.i, p.i] = [p.i, other.i]; good(p, p.i); finish();
  } else if (p.x > B.x && p.x < B.x + B.w && p.y > B.y && p.y < B.y + B.h) { g.miss++; sfx.no(); }
}
function swapSlots(a, b) {
  const p = game.pieces.find(q => q.slot === a), q = game.pieces.find(r => r.slot === b);
  if (p === q || p.ok || q.ok) return;
  [p.slot, q.slot] = [q.slot, p.slot]; let hit = false;
  for (const r of [p, q]) if (same(r.i, r.slot)) { good(r, r.slot); hit = true; }
  if (!hit) { game.miss++; sfx.pick(); }
  finish();
}
function finish() {
  if (game.placed < game.n || game.state !== 'play') return;
  game.state = 'done'; game.doneAt = time; $('hint').hidden = true; sfx.win(); shower();
  const s = game.s; save.done[s[0]] = 1;
  // プレゼントの 中身：国旗は その国の おみやげ、海は まだ もっていない 宝物
  if (isFlag(s)) game.gift = [s[5], s[6], 'k' + s[0]];
  else { const no = TREASURES.filter(t => !save.items['t' + t[0]]), t = (no.length ? no : TREASURES)[Math.floor(Math.random() * (no.length || TREASURES.length))]; game.gift = [t[0], t[1], 't' + t[0]]; }
  save.items[game.gift[2]] = (save.items[game.gift[2]] || 0) + 1; giftOf(game.gift[0]); store();
}
function openGift() {
  if (game.state !== 'done' || time - game.doneAt < .7) return;
  game.state = 'open'; game.openAt = time; sfx.open(); const q = giftXY(); burst(q.x, q.y, 34);
  const count = save.items[game.gift[2]];
  $('get').textContent = `${game.gift[1]}をゲット！${count > 1 ? `（${count}個目）` : ''}`; $('fact').textContent = `${game.s[1]}：${game.s[4]}`;
  $('done').hidden = false; placeDone();
}
function placeDone() { const d = $('done').style; d.left = Z.x + 'px'; d.top = Z.y + 'px'; d.width = Z.w + 'px'; d.height = Z.h + 'px'; }
const giftXY = () => ({ x: Z.x + Z.w / 2, y: Z.y + (Z.h - (game.state === 'open' ? 150 : 40)) / 2 });
const giftSize = () => Math.min(170, Z.w * .6, (Z.h - 150) * .8);

$('next').onclick = () => {
  sfx.pick();
  const l = LAPS[lap], from = lap; let n = -1;
  for (let i = 1; i <= l.length; i++) { const j = (at + i) % l.length; if (!save.done[l[j][0]]) { n = j; break; } }
  if (n < 0) { // この 周は ぜんぶ おわった
    const other = LAPS.findIndex(m => m.some(s => !save.done[s[0]]));
    if (at === l.length - 1 || other >= 0) toast(other < 0 ? '全部クリア！すごい！' : `${lap + 1}周目クリア！`), shower();
    if (other >= 0) { lap = other; n = LAPS[lap].findIndex(s => !save.done[s[0]]); } else { n = (at + 1) % l.length; if (!n) lap = (lap + 1) % LAPS.length; }
  }
  at = n; save.lap = lap; save.at = at; store();
  if (from !== lap) openMap(false); else openMap(true);
};
$('toMap').onclick = () => { sfx.pick(); openMap(false); };
$('hint').onclick = () => { if (game) { game.force = time + 4; sfx.pick(); } };

// こまって いる ときに 光らせる ピースと 場所
function hintNow() {
  const g = game; if (g.state !== 'play') return null;
  const held = g.pieces.find(p => p.held), idle = time - g.progress, on = g.force > time || g.miss >= 2 || idle > HINT_WAIT;
  if (mode === 'piece') {
    if (held) return on || time - held.since > HOLD_WAIT ? { slot: held.i } : null;
    if (!on) return null; const p = g.pieces.find(q => !q.ok); return p && { slot: p.i, p };
  }
  if (held) { if (!on && time - held.since < HOLD_WAIT) return null; const t = g.pieces.find(q => !q.ok && same(held.i, q.slot)); return t && { slot: t.slot }; }
  if (!on) return null;
  const p = g.pieces.find(q => q.slot === g.sel) || g.pieces.find(q => !q.ok), t = g.pieces.find(q => !q.ok && same(p.i, q.slot)); return t && { slot: t.slot, p };
}
function glow(path, x, y, k = 1) {
  const a = .45 + Math.sin(time * 6) * .3;
  c.save(); c.translate(x, y); c.scale(k, k); c.shadowColor = '#fff27a'; c.shadowBlur = 22 * D; c.fillStyle = `rgba(255,240,110,${a * .4})`; c.fill(path); c.strokeStyle = `rgba(255,225,74,${a + .25})`; c.lineWidth = 7; c.stroke(path); c.restore();
}

function drawPlay(dt) {
  const g = game, sea = !isFlag(g.s);
  c.fillStyle = sea ? '#0d7fa8' : '#e8563f'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#ffe9a8'; // ピースおきば（砂浜）
  if (Z.x > 0) c.fillRect(Z.x, 0, Z.w, H); else c.fillRect(0, Z.y, W, H);
  if (Z.x > 0) { c.fillStyle = sea ? '#0d7fa8' : '#e8563f'; c.fillRect(0, 0, W, 62); }
  box(B.x - 8, B.y - 8, B.w + 16, B.h + 16, 14, '#fff', INK, 4);
  if (g.state !== 'play') { drawAlive(g); drawGift(g); return; }

  if (mode === 'piece') { // うすい 見本と 切れ目
    c.save(); c.globalAlpha = .25; c.drawImage(g.pic, B.x, B.y, B.w, B.h); c.restore();
    c.strokeStyle = 'rgba(18,52,77,.28)'; c.lineWidth = 1.5;
    for (let i = 0; i < g.n; i++) { const q = slotXY(i); c.save(); c.translate(q.x, q.y); c.stroke(g.shapes[i]); c.restore(); }
  } else { // 完成の 見本
    const w = Math.min(Z.w * .62, (Z.h - 90) * 4 / 3, 300), x = Z.x + (Z.w - w) / 2, y = Z.y + Math.max(44, (Z.h - w * .75) / 2 - 10);
    if (w > 60) { c.font = '18px "Mochiy Pop One", sans-serif'; text('こうなったら完成', x + w / 2, y - 22, INK); box(x - 5, y - 5, w + 10, w * .75 + 10, 10, '#fff', INK, 3); c.drawImage(g.pic, x, y, w, w * .75); }
  }
  const hint = hintNow();
  const list = [...g.pieces].sort((a, b) => (b.ok - a.ok) || (a.held - b.held));
  const slotGlow = () => { if (hint) { const q = slotXY(hint.slot); glow(g.shapes[hint.slot], q.x, q.y); } };
  let shown = mode === 'swap';
  for (const p of list) {
    if (!p.held) { const h = home(p), e = 1 - Math.exp(-dt * 20); p.x += (h.x - p.x) * e; p.y += (h.y - p.y) * e; p.k += (h.k - p.k) * e; } else p.k += (1 - p.k) * Math.min(1, dt * 18);
    if (!p.ok && !shown) { slotGlow(); shown = true; }
    const t = g.tiles[p.i], k = p.k * (p.held ? 1.06 : 1);
    if (p.held) { c.save(); c.shadowColor = 'rgba(10,40,60,.45)'; c.shadowBlur = 16 * D; c.shadowOffsetY = 9 * D; }
    c.drawImage(t, p.x - t.w * k / 2, p.y - t.h * k / 2, t.w * k, t.h * k);
    if (p.held) c.restore();
    if (hint && hint.p === p) glow(g.shapes[p.i], p.x, p.y, k);
    if (mode === 'swap' && !p.held) {
      if (p.slot === g.sel) { c.strokeStyle = '#ff5b40'; c.lineWidth = 7; c.strokeRect(p.x - g.cw / 2 + 4, p.y - g.ch / 2 + 4, g.cw - 8, g.ch - 8); }
      else if (!p.ok) { c.strokeStyle = '#fff'; c.lineWidth = 4; c.strokeRect(p.x - g.cw / 2 + 2, p.y - g.ch / 2 + 2, g.cw - 4, g.ch - 4); }
    }
  }
  if (mode === 'swap') { slotGlow(); const h = list.find(p => p.held); if (h) { const t = g.tiles[h.i]; c.drawImage(t, h.x - t.w / 2, h.y - t.h / 2); } }
}
// 完成すると、国旗は はためき、生き物は およぐ
function drawAlive(g) {
  c.save(); c.beginPath(); c.rect(B.x, B.y, B.w, B.h); c.clip();
  const t = time - g.doneAt;
  if (isFlag(g.s)) {
    const n = 48, w = B.w / n, pw = g.pic.width / n, amp = B.h * .022 * Math.min(1, t * 2);
    c.fillStyle = '#9be4f5'; c.fillRect(B.x, B.y, B.w, B.h);
    for (let i = 0; i < n; i++) {
      const a = i / n * 9 - t * 5, y = Math.sin(a) * amp * (i / n * .8 + .3);
      c.drawImage(g.pic, i * pw, 0, pw, g.pic.height, B.x + i * w, B.y + amp + y, w + .8, B.h - amp * 2);
      c.fillStyle = Math.cos(a) > 0 ? `rgba(255,255,255,${Math.cos(a) * .16})` : `rgba(0,0,40,${-Math.cos(a) * .13})`; c.fillRect(B.x + i * w, B.y + amp + y, w + .8, B.h - amp * 2);
    }
  } else {
    c.drawImage(backOf(g.s), B.x, B.y, B.w, B.h);
    const e = Math.min(1, t * 2); c.translate(B.x + B.w / 2 + Math.sin(t * 1.7) * B.w * .05 * e, B.y + B.h / 2 + Math.sin(t * 3.1) * B.h * .03 * e); c.rotate(Math.sin(t * 2.6) * .07 * e);
    c.drawImage(bodyOf(g.s), -B.w / 2, -B.h / 2, B.w, B.h);
  }
  c.restore();
}
function drawGift(g) {
  const t = time - g.doneAt, q = giftXY(), z = giftSize();
  if (g.state === 'done') {
    const f = Math.min(1, t / .55), y = q.y - 18 - (1 - f * f) * (q.y + 200), b = f < 1 ? 0 : Math.abs(Math.sin((t - .55) * 5)) * 12, tilt = f < 1 ? 0 : Math.sin(t * 9) * .05;
    present(q.x, y - b, z, 0, tilt);
    if (f === 1) { c.font = `${Math.min(24, Z.w / 15)}px "Mochiy Pop One", sans-serif`; text('指でタッチして開けよう！', q.x, Math.min(H - 26, q.y + z * .62 + 22), INK); }
  } else {
    const u = Math.min(1, (time - g.openAt) / .4), pop = 1 + Math.sin(u * Math.PI) * .25, m = giftOf(g.gift[0]);
    if (u < 1) present(q.x, q.y + z * .1, z, u, 0);
    c.save(); c.translate(q.x, q.y); c.rotate(time * .5); c.globalAlpha = u * .8; c.fillStyle = '#fff';
    for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(-z * .1, -z * .75); c.lineTo(z * .1, -z * .75); c.fill(); } c.restore();
    if (ready(m)) { const s = z * .95 * u * pop; c.drawImage(m, q.x - s / 2, q.y - s / 2 + Math.sin(time * 3) * 4, s, s); }
  }
}
function present(x, y, z, open, tilt) {
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(z / 100, z / 100); c.globalAlpha = 1 - open;
  box(-40, -14, 80, 58, 7, '#7a4fd0', INK, 4); c.fillStyle = '#ffe14a'; c.fillRect(-8, -13, 16, 55);
  c.translate(0, -open * 60); c.rotate(open * .7);
  box(-47, -32, 94, 24, 6, '#9468ea', INK, 4); c.fillStyle = '#ffe14a'; c.fillRect(-8, -30, 16, 20);
  for (const k of [-1, 1]) { const p = new Path2D(`M0-32C${k * 12}-62 ${k * 44}-58 ${k * 34}-40 ${k * 28}-31 ${k * 12}-31 0-32Z`); c.fillStyle = '#ffe14a'; c.strokeStyle = INK; c.lineWidth = 4; c.lineJoin = 'round'; c.fill(p); c.stroke(p); }
  c.restore();
}

// ===== キラキラ =====
let bits = [];
const COLORS = ['#ffe14a', '#ff7aa8', '#7fe3ff', '#fff', '#b9f26b'];
function burst(x, y, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = 90 + Math.random() * 230; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: 420, r: 4 + Math.random() * 8, t: .6 + Math.random() * .4, a, c: COLORS[i % 5] }); } }
function shower() { for (let i = 0; i < SPARKLES; i++) bits.push({ x: Math.random() * W, y: -20 - Math.random() * H * .9, vx: 0, vy: 210 + Math.random() * 190, g: 0, r: 5 + Math.random() * 10, t: 5, a: Math.random() * 7, c: COLORS[i % 5] }); }
function drawBits(dt) {
  bits = bits.filter(b => (b.t -= dt) > 0 && b.y < H + 30);
  for (const b of bits) { b.vy += b.g * dt; b.x += (b.vx + (b.g ? 0 : Math.sin(time * 3 + b.a) * 40)) * dt; b.y += b.vy * dt; c.globalAlpha = Math.min(1, b.t * 3); star(b.x, b.y, b.r * (.75 + Math.sin(time * 9 + b.a) * .3), b.c); }
  c.globalAlpha = 1;
}
function star(x, y, r, fill, line) {
  c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .48 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath();
  if (line) { c.lineWidth = 5; c.strokeStyle = line; c.lineJoin = 'round'; c.stroke(); } c.fillStyle = fill; c.fill();
}
function box(x, y, w, h, r, fill, line, lw) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); c.fillStyle = fill; c.fill(); if (line) { c.strokeStyle = line; c.lineWidth = lw; c.stroke(); } }
function text(t, x, y, col) { c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(t, x, y); }

// ===== タイトルの うしろの 海 =====
const SWIM = ['orca', 'kumanomi', 'umigame', 'octopus', 'whaleshark', 'dolphin'].map((k, i) => ({ s: LAPS.flat().find(s => s[0] === k), x: [.55, .1, .75, .3, .95, .35][i], y: [.43, .55, .61, .69, .5, .37][i], z: [.52, .26, .34, .27, .45, .36][i], v: [.03, .045, .025, .015, .02, .05][i] }));
function drawTitle() {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#38c3dd'); g.addColorStop(.75, '#0a6d9c'); g.addColorStop(1, '#084a78'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,255,.1)'; for (let i = 0; i < 5; i++) { const x = W * (i * .26 - .05) + Math.sin(time * .5 + i) * 14; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + W * .1, 0); c.lineTo(x - W * .08, H); c.lineTo(x - W * .32, H); c.fill(); }
  c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 2.5; for (let i = 0; i < 16; i++) { const y = H - ((time * (24 + i * 3) + i * 137) % (H + 40)); c.beginPath(); c.arc((i * 97.3) % W + Math.sin(time + i) * 8, y, 4 + i % 5 * 2.4, 0, 7); c.stroke(); }
  const u = Math.min(W * 1.05, H * .62);
  for (const f of SWIM) {
    const m = bodyOf(f.s); if (!ready(m)) continue; const w = f.z * u, span = W + w * 1.2, x = W + w * .6 - ((time * f.v * W + (1 - f.x) * span) % span);
    c.save(); c.translate(x, f.y * H + Math.sin(time * 1.6 + f.x * 9) * 9); c.rotate(Math.sin(time * 1.9 + f.x * 5) * .06); c.drawImage(m, -w / 2, -w * .375, w, w * .75); c.restore();
  }
}

// ===== おみやげ =====
function drawItems() {
  const group = (name, list) => `<h2>${name} ${list.filter(t => save.items[t[2]]).length}/${list.length}</h2><ul>` + list.map(t => save.items[t[2]] ? `<li><img alt="" src="${giftOf(t[0]).src.replace(/"/g, '%22')}">${t[1]}${t[3] ? `<br>${t[3]}` : ''}</li>` : `<li class="no"><i>？</i>${t[3] || 'まだ'}</li>`).join('') + '</ul>';
  $('items').innerHTML = group('国のおみやげ', LAPS.flat().filter(isFlag).map(s => [s[5], s[6], 'k' + s[0], s[1]])) + group('海の宝物', TREASURES.map(t => [t[0], t[1], 't' + t[0]]));
}

// ===== 画面の きりかえ =====
function show(s) {
  scene = s; drags.clear();
  $('title').hidden = s !== 'title'; $('bar').hidden = s === 'title'; $('mapUi').hidden = s !== 'map'; $('done').hidden = true; $('items').hidden = s !== 'items'; $('hint').hidden = s !== 'play';
}
const enter = m => { sound(); mode = m; sfx.pick(); lap = Math.min(save.lap, LAPS.length - 1); at = save.at; if (save.done[LAPS[lap][at][0]]) { const n = LAPS[lap].findIndex(s => !save.done[s[0]]); if (n >= 0) at = n; } openMap(false); };
$('goPiece').onclick = () => enter('piece');
$('goSwap').onclick = () => enter('swap');
$('goItems').onclick = () => { sound(); sfx.pick(); show('items'); $('name').textContent = 'おみやげ'; drawItems(); $('items').scrollTop = 0; };
$('toTitle').onclick = () => { sfx.pick(); game = null; bits = []; show('title'); };
function muteIcon() { $('mute').innerHTML = `<svg viewBox="0 0 24 24"><path d="M3 9v6h4l6 5V4L7 9z" fill="#12344d"/><path d="${save.mute ? 'M16 9l6 6M22 9l-6 6' : 'M16 8q4 4 0 8M19 5q6 7 0 14'}" stroke="#12344d" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>`; $('mute').setAttribute('aria-label', save.mute ? '音を出す' : '音を消す'); }
$('mute').onclick = () => { save.mute = !save.mute; store(); sound(); muteIcon(); sfx.pick(); };
let toastT = 0;
function toast(t) { $('toast').textContent = t; $('toast').className = 'on'; clearTimeout(toastT); toastT = setTimeout(() => $('toast').className = '', 2000); }

// ===== 指の うごき（2本の 指で 同時に 2つ うごかせる） =====
const drags = new Map();
cv.addEventListener('pointerdown', e => {
  sound(); const x = e.clientX, y = e.clientY;
  if (scene === 'map') { if (ship.t < 1) { ship.t = .999; return; } drags.set(e.pointerId, { map: true, x, y, x0: x, y0: y }); }
  if (scene !== 'play' || !game) return;
  if (game.state === 'done') return openGift();
  if (game.state !== 'play') return;
  let p = null;
  if (mode === 'piece') { let d0 = 1e9; for (const q of game.pieces) { if (q.ok || q.held) continue; const dx = Math.abs(q.x - x) / (game.cw * q.k * .5 + 16), dy = Math.abs(q.y - y) / (game.ch * q.k * .5 + 16), d = Math.max(dx, dy); if (d < 1 && d < d0) { d0 = d; p = q; } } }
  else { const s = slotAt(x, y); p = game.pieces.find(q => q.slot === s && !q.ok && !q.held); }
  if (!p) return;
  try { cv.setPointerCapture(e.pointerId); } catch (err) { /* なくても うごく */ }
  p.held = true; p.since = time; sfx.pick();
  drags.set(e.pointerId, { p, dx: p.x - x, dy: p.y - y - (e.pointerType === 'touch' && mode === 'piece' ? 26 : 0), x0: x, y0: y, far: false });
});
cv.addEventListener('pointermove', e => {
  const d = drags.get(e.pointerId); if (!d) return; const x = e.clientX, y = e.clientY;
  if (d.map) { if (drags.size === 1) { cam.x -= (x - d.x) / mapScale(); cam.y -= (y - d.y) / mapScale(); } d.x = x; d.y = y; return; }
  if (Math.hypot(x - d.x0, y - d.y0) > 9) d.far = true;
  d.p.x = x + d.dx; d.p.y = y + d.dy;
});
function up(e) {
  const d = drags.get(e.pointerId); if (!d) return; drags.delete(e.pointerId);
  if (d.map) {
    if (e.type === 'pointerup' && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 12) tapMap(e.clientX, e.clientY); return;
  }
  d.p.held = false; if (e.type !== 'pointerup' || !game || game.state !== 'play') return;
  if (mode === 'piece') { if (d.far) dropPiece(d.p); return; }
  if (d.far) { game.sel = -1; const s = slotAt(d.p.x, d.p.y); if (s >= 0) swapSlots(d.p.slot, s); }
  else if (game.sel < 0 || game.sel === d.p.slot) game.sel = game.sel === d.p.slot ? -1 : d.p.slot;
  else { const a = game.sel; game.sel = -1; swapSlots(a, d.p.slot); }
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
// 地図の しるしを タッチ：えらぶ。もう いちど タッチで 出発
function tapMap(x, y) {
  const s = mapScale(); let best = -1, d0 = 34;
  roads[lap].forEach((p, i) => { const px = ((p.x - cam.x) % 360 + 540) % 360 - 180, d = Math.hypot(px * s + W / 2 - x, (p.y - cam.y) * s + H / 2 - y); if (d < d0) { d0 = d; best = i; } });
  if (best < 0) return; if (best === at) return startPuzzle();
  at = best; const p = roads[lap][at]; ship.x = nearX(p.x, cam.x); ship.y = p.y; sfx.pick();
}

// ===== ずっと くりかえす =====
let last = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; time += dt;
  c.setTransform(D, 0, 0, D, 0, 0);
  if (scene === 'title') drawTitle(); else if (scene === 'map') drawMap(dt); else if (scene === 'play' && game) drawPlay(dt);
  drawBits(dt);
  requestAnimationFrame(frame);
}
muteIcon(); resize(); requestAnimationFrame(frame);
