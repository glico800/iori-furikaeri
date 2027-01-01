{
// ===== ここを かえると あそびかたが かわる =====
const RARE = .14;          // スイッチ1回で「もう1個落ちてくる」確率
const MODE = .08;          // スイッチ1回で「扇風機モード」になる確率
const MODE_DROPS = 4;      // 扇風機モードで落ちてくる数（1個落ちるたびに倍）
const MAX_FANS = 64;       // 扇風機は これ以上ふえない
const TOO_MANY = 13;       // 連打の限界（小さいほど すぐ台風）
const WEATHERS = [
  { name: 'カラフルな みず',    sky: ['#5b7be8', '#c9b6ff'], cloud: '#eef0ff', rate: 32, kind: 'drop' },
  { name: 'やきにくセット',      sky: ['#ff8f5a', '#ffe0a3'], cloud: '#fff0dc', rate: 4.5, kind: 'meat' },
  { name: 'かぐに なる あめ',    sky: ['#ffb52e', '#fff0a8'], sun: true,        rate: 4, kind: 'melt' },
  { name: 'ソフトクリームの ゆき', sky: ['#7fc6ec', '#eaf8ff'], cloud: '#ffffff', rate: 5, kind: 'ice' },
  { name: 'ポップコーンの かみなり', sky: ['#56508f', '#b9a5dd'], cloud: '#8d86b8', rate: 0, kind: 'corn' },
  { name: 'キャンディの あめ',   sky: ['#ff8fc0', '#ffe3f0'], cloud: '#fff5fa', rate: 7, kind: 'candy' }
];
const FINE = ['#4fb4ec', '#d9f3fd'], STORM = ['#3d5663', '#8fa7a4'];
const FAN_COLORS = ['#27b8a8', '#ff6f61', '#ffb52e', '#7a6be0', '#ff7fb0', '#3f8ef0', '#7cc04a'];
const RAINBOW = ['#f2453d', '#ff9426', '#ffd23f', '#3fbf6a', '#3b8df0', '#9a62e6', '#ff6fae'];

const $ = id => document.getElementById(id), cv = $('cv'), g = cv.getContext('2d'), stage = $('stage');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, INK = '#33284d', TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const mix = (a, b, t) => a + (b - a) * t, lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = t => { t = lim(t); return t * t * (3 - 2 * t); };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

let W, H, S, dpr, scene;
let fans = [], falling = [], items = [], bits = [], bolts = [];
let weather = null, bag = [], skyNow = FINE.map(rgb), cloudK = 0, sunK = 0, cloudCol = '#ffffff';
let heat = 0, warned = false, storm = -1, clock = 0, spawn = 0, sinceRare = 0, sinceMode = 0, modeLeft = 0, modeWait = 0, wind = 0, sayTimer;

// ---- いろいろな形を かく道具（q は描く先。大きさは1が基準）----
const oval = (q, x, y, a, b, c, line, r = 0) => { q.beginPath(); q.ellipse(x, y, a, b, r, 0, TAU); if (c) { q.fillStyle = c; q.fill(); } if (line) q.stroke(); };
const poly = (q, c, line, ...p) => { q.beginPath(); p.forEach(([x, y]) => q.lineTo(x, y)); q.closePath(); if (c) { q.fillStyle = c; q.fill(); } if (line) q.stroke(); };
const box = (q, x, y, w, h, r, c, line) => { q.beginPath(); q.roundRect(x, y, w, h, r); if (c) { q.fillStyle = c; q.fill(); } if (line) q.stroke(); };

// ---- 景色：校舎・木・てつぼう・サッカーゴール・白線（空は べつに描く）----
function paintScene() {
  scene = document.createElement('canvas'); scene.width = W * dpr; scene.height = H * dpr;
  const q = scene.getContext('2d'); q.scale(dpr, dpr);
  const base = H * .5;
  // 遠くの山
  for (const [c, y, a, k] of [['#9fc9d8', .4, .05, .4], ['#8ecb9c', .445, .03, 2.3]]) {
    q.fillStyle = c; q.beginPath(); q.moveTo(0, H);
    for (let x = 0; x <= W + 8; x += 8) q.lineTo(x, H * (y - a * Math.sin(x / W * 4.2 + k)));
    q.lineTo(W, H); q.fill();
  }
  // 校舎
  const w = Math.min(W * .78, H * .62), h = w * .34, x0 = (W - w) / 2;
  q.fillStyle = '#fff6e3'; q.fillRect(x0, base - h, w, h);
  q.fillStyle = '#ecdcc0'; q.fillRect(x0, base - h * .06, w, h * .06);
  q.fillStyle = '#cf6a54'; q.fillRect(x0 - w * .015, base - h * 1.05, w * 1.03, h * .08);
  const n = 8, cw = w / n;
  for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) {
    if (r === 2 && (i === 3 || i === 4) || r < 2 && (i === 3 || i === 4)) continue;
    const x = x0 + i * cw + cw * .16, y = base - h * (.9 - r * .3), ww = cw * .68, hh = h * .18;
    q.fillStyle = '#86cfe4'; q.fillRect(x, y, ww, hh);
    q.fillStyle = '#c4ecf5'; q.beginPath(); q.moveTo(x, y + hh); q.lineTo(x + ww * .55, y); q.lineTo(x + ww * .8, y); q.lineTo(x + ww * .25, y + hh); q.fill();
    q.fillStyle = '#fff'; q.fillRect(x + ww * .47, y, ww * .07, hh);
  }
  const cx = W / 2, tw = cw * 2;                        // まんなかの時計とう
  q.fillStyle = '#ffeccb'; q.fillRect(cx - tw / 2, base - h * 1.42, tw, h * 1.42);
  q.fillStyle = '#cf6a54'; q.beginPath(); q.moveTo(cx - tw * .6, base - h * 1.4); q.lineTo(cx, base - h * 1.75); q.lineTo(cx + tw * .6, base - h * 1.4); q.fill();
  q.strokeStyle = INK; q.lineWidth = w * .006; oval(q, cx, base - h * 1.12, tw * .25, tw * .25, '#fff', true);
  q.lineCap = 'round'; q.beginPath(); q.moveTo(cx, base - h * 1.12 - tw * .17); q.lineTo(cx, base - h * 1.12); q.lineTo(cx + tw * .11, base - h * 1.12 + tw * .05); q.stroke();
  q.fillStyle = '#86cfe4'; q.fillRect(cx - tw * .3, base - h * .74, tw * .6, h * .18);
  q.fillStyle = '#a5563f'; q.fillRect(cx - tw * .3, base - h * .38, tw * .6, h * .38);
  q.fillStyle = '#d8f2f7'; q.fillRect(cx - tw * .25, base - h * .33, tw * .23, h * .33); q.fillRect(cx + tw * .02, base - h * .33, tw * .23, h * .33);
  // 木
  const tree = (x, s) => {
    q.fillStyle = '#8a5a3a'; q.fillRect(x - s * .08, base - s * .5, s * .16, s * .55);
    for (const [c, k] of [['#3f9c58', 0], ['#61ba6b', -.08]]) for (const [dx, dy, a] of [[-.27, -.6, .32], [.27, -.6, .32], [0, -.92, .38]]) oval(q, x + (dx + k) * s, base + (dy + k) * s, a * s * (k ? .75 : 1), a * s * (k ? .75 : 1), c);
  };
  tree(W * .05, S * .17); tree(W * .95, S * .19); if (W > H) { tree(W * .14, S * .14); tree(W * .85, S * .15); }
  // グラウンド
  const d = q.createLinearGradient(0, base, 0, H); d.addColorStop(0, '#ecc792'); d.addColorStop(1, '#d9a468');
  q.fillStyle = d; q.fillRect(0, base, W, H);
  q.fillStyle = '#7fc163'; q.fillRect(0, base - H * .004, W, H * .016);
  q.strokeStyle = 'rgba(255,255,255,.85)';               // トラックの白線
  for (let i = 0; i < 3; i++) { q.lineWidth = S * (.006 + i * .002); q.beginPath(); q.ellipse(W / 2, H * .79, W * (.4 + i * .11), H * (.13 + i * .042), 0, 0, TAU); q.stroke(); }
  const gx = W * .8, gy = H * .575, gw = S * .2, gh = S * .1;   // サッカーゴール
  q.strokeStyle = 'rgba(255,255,255,.65)'; q.lineWidth = 1; q.beginPath();
  for (let i = 1; i < 8; i++) { q.moveTo(gx - gw / 2 + gw * i / 8, gy - gh); q.lineTo(gx - gw / 2 + gw * i / 8, gy); }
  for (let i = 1; i < 5; i++) { q.moveTo(gx - gw / 2, gy - gh * i / 5); q.lineTo(gx + gw / 2, gy - gh * i / 5); } q.stroke();
  q.strokeStyle = '#fff'; q.lineWidth = S * .011; q.lineJoin = 'round'; q.beginPath(); q.moveTo(gx - gw / 2, gy); q.lineTo(gx - gw / 2, gy - gh); q.lineTo(gx + gw / 2, gy - gh); q.lineTo(gx + gw / 2, gy); q.stroke();
  const tx = W * .07;                                    // てつぼう
  q.strokeStyle = '#4f8fd0'; q.lineWidth = S * .01; q.beginPath();
  [.06, .085, .11].forEach((a, i) => { const x = tx + i * S * .075; q.moveTo(x, gy); q.lineTo(x, gy - S * a); q.lineTo(x + S * .075, gy - S * a); q.lineTo(x + S * .075, gy); }); q.stroke();
  q.fillStyle = 'rgba(150,95,50,.28)'; for (let i = 0; i < 40; i++) { q.beginPath(); q.ellipse(rnd(0, W), H * rnd(.6, 1), S * rnd(.002, .006), S * .002, 0, 0, TAU); q.fill(); }
}

function resize() {
  W = stage.clientWidth; H = stage.clientHeight; if (!W || !H) return;
  S = Math.min(Math.sqrt(W * H), W * 1.4); dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = W * dpr; cv.height = H * dpr; paintScene(); seat();
}

// ---- 扇風機。足もとが (0,0)、高さが だいたい1 ----
function drawFan(f, hot) {
  g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = .022;
  g.globalAlpha = .2; oval(g, 0, 0, .3, .05, '#5a3410'); g.globalAlpha = 1;
  oval(g, 0, -.045, .23, .06, f.c, true); oval(g, -.02, -.06, .15, .025, 'rgba(255,255,255,.4)');
  box(g, -.035, -.44, .07, .4, .02, '#fffdf5', true);
  [-.09, 0, .09].forEach((x, i) => oval(g, x, -.04, .022, .016, i === (f.on ? 1 : 0) ? '#ffe14d' : '#fff', true));
  g.save(); g.translate(0, -.66); g.rotate(Math.sin(clock * 1.6 + f.seed) * (f.on ? .07 : 0));
  oval(g, 0, 0, .34, .34, 'rgba(255,255,255,.72)', true);
  g.save(); g.rotate(f.spin);
  g.globalAlpha = f.v > 14 ? .75 : 1;
  for (let i = 0; i < 4; i++) { g.rotate(TAU / 4); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(.05, -.16, .02, -.3, .13, -.29); g.bezierCurveTo(.26, -.24, .22, -.07, 0, 0); g.fillStyle = f.c; g.fill(); }
  g.restore();
  g.lineWidth = .008; g.globalAlpha = .5; g.beginPath();
  for (let i = 0; i < 16; i++) { const a = i * TAU / 16; g.moveTo(Math.cos(a) * .12, Math.sin(a) * .12); g.lineTo(Math.cos(a + .25) * .33, Math.sin(a + .25) * .33); } g.stroke();
  g.globalAlpha = 1; g.lineWidth = .035; g.strokeStyle = INK; oval(g, 0, 0, .34, .34, null, true); g.lineWidth = .018; g.strokeStyle = f.c; oval(g, 0, 0, .34, .34, null, true);
  // 顔
  g.strokeStyle = INK; g.lineWidth = .018; oval(g, 0, 0, .135, .13, hot > .5 ? '#ff8a75' : '#fffdf5', true);
  g.lineWidth = .02; g.fillStyle = INK;
  if (hot > .5) { g.beginPath(); g.moveTo(-.08, -.055); g.lineTo(-.03, -.03); g.moveTo(.08, -.055); g.lineTo(.03, -.03); g.stroke(); oval(g, -.045, -.005, .015, .018, INK); oval(g, .045, -.005, .015, .018, INK); g.beginPath(); g.moveTo(-.05, .06); g.lineTo(-.02, .045); g.lineTo(.01, .06); g.lineTo(.045, .045); g.stroke(); }
  else if (f.on) { oval(g, -.05, -.02, .018, .025, INK); oval(g, .05, -.02, .018, .025, INK); g.beginPath(); g.arc(0, .025, .042, 0, Math.PI); g.closePath(); g.fillStyle = '#d8434f'; g.fill(); g.stroke(); }
  else { g.beginPath(); g.arc(-.05, -.02, .025, .2, Math.PI - .2); g.stroke(); g.beginPath(); g.arc(.05, -.02, .025, .2, Math.PI - .2); g.stroke(); oval(g, 0, .055, .014, .012, INK); }
  oval(g, -.095, .035, .018, .012, '#ff9db0'); oval(g, .095, .035, .018, .012, '#ff9db0');
  g.restore();
}

// ---- 落ちてくる もの（まんなかが (0,0)、大きさ1くらい）----
const tear = c => { g.beginPath(); g.moveTo(0, -.55); g.bezierCurveTo(.12, -.2, .36, 0, .36, .2); g.arc(0, .2, .36, 0, Math.PI); g.bezierCurveTo(-.36, 0, -.12, -.2, 0, -.55); g.fillStyle = c; g.fill(); g.stroke(); oval(g, -.14, .2, .06, .12, 'rgba(255,255,255,.8)'); };
const MEAT = [
  () => { oval(g, 0, 0, .5, .34, '#e0525c', true, -.2); g.strokeStyle = '#ffd9d2'; g.lineWidth = .06; g.beginPath(); g.moveTo(-.3, .02); g.quadraticCurveTo(-.1, -.16, .06, 0); g.quadraticCurveTo(.18, .1, .34, -.12); g.moveTo(-.16, .18); g.quadraticCurveTo(.02, .1, .2, .17); g.stroke(); },
  () => { box(g, -.42, -.02, .84, .42, .12, '#a4603f', true); for (const x of [-.24, 0, .24]) { g.beginPath(); g.moveTo(x - .08, 0); g.quadraticCurveTo(x - .1, -.2, x, -.34); g.quadraticCurveTo(x + .12, -.18, x + .08, 0); g.fillStyle = '#ff8a1f'; g.fill(); } box(g, -.5, -.08, 1, .12, .05, '#5b5568', true); oval(g, -.18, -.14, .16, .08, '#c4544c', true); oval(g, .2, -.14, .14, .07, '#7cc04a', true); },
  () => { oval(g, 0, -.1, .36, .24, '#fff', true); g.beginPath(); g.moveTo(-.44, -.05); g.lineTo(.44, -.05); g.quadraticCurveTo(.4, .38, 0, .4); g.quadraticCurveTo(-.4, .38, -.44, -.05); g.fillStyle = '#3f8ef0'; g.fill(); g.stroke(); },
  () => { box(g, -.5, -.18, 1, .36, .17, '#ffce3a', true); g.lineWidth = .025; g.beginPath(); for (const x of [-.3, -.15, 0, .15, .3]) { g.moveTo(x, -.17); g.lineTo(x, .17); } g.moveTo(-.46, 0); g.lineTo(.46, 0); g.stroke(); },
  () => { g.beginPath(); g.moveTo(0, -.3); g.bezierCurveTo(.5, -.44, .44, .3, .16, .4); g.quadraticCurveTo(0, .3, -.16, .4); g.bezierCurveTo(-.44, .3, -.5, -.44, 0, -.3); g.fillStyle = '#4fae45'; g.fill(); g.stroke(); g.lineWidth = .1; g.strokeStyle = '#2f7f35'; g.beginPath(); g.moveTo(0, -.3); g.lineTo(.06, -.46); g.stroke(); }
];
const HOUSE = [
  () => { box(g, -.55, -.3, 1.1, .5, .14, '#ff7f6e', true); box(g, -.42, 0, .84, .26, .08, '#ffa294', true); box(g, -.62, -.08, .22, .42, .09, '#e9604f', true); box(g, .4, -.08, .22, .42, .09, '#e9604f', true); g.beginPath(); g.moveTo(0, .02); g.lineTo(0, .25); g.stroke(); },
  () => { box(g, -.6, -.4, .12, .8, .04, '#a4603f', true); box(g, .48, -.12, .12, .52, .04, '#a4603f', true); box(g, -.5, .02, 1, .24, .06, '#fff', true); box(g, -.46, -.12, .3, .18, .07, '#ffe9a8', true); box(g, -.12, -.04, .62, .3, .07, '#5aa7f0', true); },
  () => { g.lineWidth = .1; g.beginPath(); g.moveTo(-.36, .42); g.lineTo(-.3, -.1); g.moveTo(.36, .42); g.lineTo(.3, -.1); g.stroke(); g.lineWidth = .045; box(g, -.55, -.2, 1.1, .15, .06, '#d08a4e', true); box(g, -.12, -.42, .2, .22, .05, '#7a6be0', true); oval(g, -.06, -.5, .08, .08, '#ff7fb0', true); oval(g, .07, -.52, .07, .07, '#ffd23f', true); },
  () => { box(g, -.38, -.5, .76, .9, .06, '#d9a05e', true); for (const y of [-.43, -.15, .13]) { box(g, -.31, y, .62, .22, .04, '#f0c07f', true); oval(g, 0, y + .11, .04, .04, INK); } },
  () => { g.lineWidth = .07; g.beginPath(); g.moveTo(0, .4); g.lineTo(0, -.1); g.stroke(); g.lineWidth = .045; oval(g, 0, .4, .22, .06, '#7a6be0', true); poly(g, '#ffe14d', true, [-.2, -.5], [.2, -.5], [.38, -.06], [-.38, -.06]); },
  () => { box(g, -.3, -.5, .13, .92, .04, '#c47a45', true); box(g, .2, .08, .1, .34, .03, '#c47a45', true); box(g, -.3, -.02, .62, .14, .05, '#3fbf8a', true); box(g, -.32, -.52, .16, .4, .06, '#e39a5f', true); }
];
const draws = {
  drop: i => tear(i.c),
  melt: i => tear('#ffc62e'),
  meat: i => MEAT[i.n](),
  furn: i => HOUSE[i.n](),
  ice: i => { poly(g, '#e6a85c', true, [-.24, .02], [.24, .02], [0, .56]); g.lineWidth = .022; g.beginPath(); g.moveTo(-.12, .04); g.lineTo(.1, .32); g.moveTo(.12, .04); g.lineTo(-.1, .32); g.stroke(); g.lineWidth = .045; oval(g, 0, -.02, .32, .13, i.c, true); oval(g, 0, -.18, .24, .12, i.c, true); oval(g, .01, -.32, .15, .1, i.c, true); poly(g, i.c, true, [-.08, -.38], [.09, -.38], [.05, -.54]); },
  corn: i => { for (const [x, y, r] of [[-.2, .08, .22], [.2, .1, .22], [0, -.18, .24], [.02, .1, .2]]) oval(g, x, y, r, r * .92, i.n % 3 ? '#fffbe8' : '#ffe58a', true); oval(g, .02, .06, .09, .07, '#e8a13a'); },
  candy: i => {
    if (i.n % 2) { g.lineWidth = .09; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(0, .1); g.lineTo(0, .62); g.stroke(); g.strokeStyle = INK; g.lineWidth = .045; oval(g, 0, -.12, .36, .36, i.c, true); g.strokeStyle = '#fff'; g.lineWidth = .07; g.beginPath(); for (let a = 0; a < 11; a += .4) g.lineTo(Math.cos(a) * a * .026, -.12 + Math.sin(a) * a * .026); g.stroke(); }
    else { poly(g, i.c, true, [-.24, 0], [-.58, -.22], [-.5, 0], [-.58, .22]); poly(g, i.c, true, [.24, 0], [.58, -.22], [.5, 0], [.58, .22]); oval(g, 0, 0, .32, .27, i.c, true); g.save(); g.clip(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = .08; g.beginPath(); for (const x of [-.16, .04, .24]) { g.moveTo(x, -.3); g.lineTo(x - .12, .3); } g.stroke(); g.restore(); }
  }
};
const SIZE = { drop: .05, melt: .06, meat: .12, furn: .17, ice: .115, corn: .055, candy: .085 };

function addItem(kind, x, y, more) {
  if (items.length > 170) items.shift();
  const c = kind === 'ice' ? pick(['#ffffff', '#ffc4d8', '#b98a63', '#bdeacb']) : pick(RAINBOW);
  const n = Math.random() * (kind === 'meat' ? MEAT.length : 6) | 0;
  items.push({ kind, x, y, c, n, floor: H * rnd(.6, .98), vx: rnd(-.03, .03) * S, vy: S * (kind === 'ice' ? .35 : .75), r: kind === 'drop' || kind === 'melt' ? 0 : rnd(-.5, .5), vr: rnd(-2.5, 2.5), down: 0, age: 0, pop: 1, ...more });
}
function puff(x, y, c, n = 8, p = .3) { for (let i = 0; i < n && bits.length < 220; i++) bits.push({ x, y, vx: rnd(-1, 1) * S * p, vy: -rnd(.1, 1) * S * p, c, a: 0, r: S * rnd(.006, .015) }); }

// ---- 扇風機の ならべかた ----
function seat() {
  const n = fans.length; if (!n || !W) return;
  const cols = n === 1 ? 1 : Math.ceil(Math.sqrt(n * W / H * 1.15)), rows = Math.ceil(n / cols), k = rows > 1 ? .36 : 0;
  const s = Math.min(W * .94 / cols / .74, H * .47 / (1 + (rows - 1) * k), S * .75), gap = s * .74;
  fans.forEach((f, i) => {
    const r = i / cols | 0, inRow = Math.min(cols, n - r * cols);
    f.tx = W / 2 + (i % cols - (inRow - 1) / 2) * Math.min(W * .94 / cols, gap * 1.35); f.ty = H * .94 - (rows - 1 - r) * s * k; f.ts = s;
    if (f.x === undefined) { f.x = f.tx; f.y = f.ty; f.s = 0; }
  });
}
function count() { $('num').textContent = fans.length; }
const newFan = (c, on, from) => ({ c, on, spin: rnd(0, 6), v: 0, seed: rnd(0, 6), hop: 0, x: from?.x, y: from?.y, s: 0 });
function double() {
  const add = Math.min(fans.length, MAX_FANS - fans.length);
  for (let i = 0; i < add; i++) { const a = fans[i]; a.hop = 1; fans.push(newFan(pick(FAN_COLORS.filter(c => c !== a.c)), a.on, a)); }
  seat(); count();
  if (add) say(`ばい！ ${fans.length}だい！`, 1100);
}
function dropFan() { falling.push({ ...newFan(pick(FAN_COLORS), true), x: rnd(.2, .8) * W, y: -S * .05, vy: S * .25, r: rnd(-.5, .5) }); }

function say(text, ms) {
  clearTimeout(sayTimer); $('say').innerHTML = ''; if (!text) return;
  const e = document.createElement('span'); e.textContent = text; $('say').append(e);
  if (ms) sayTimer = setTimeout(() => say(''), ms);
}
function setWeather(w) { weather = w; $('sky').textContent = w ? w.name : 'はれ'; if (w?.cloud) cloudCol = w.cloud; }

// ---- スイッチ！ ----
function tap(x, y) {
  if (storm >= 0) return;
  let hit = null, best = 1e9;
  for (const f of fans) {
    if (Math.abs(x - f.x) > f.s * .42 || y > f.y + f.s * .08 || y < f.y - f.s * 1.05) continue;
    const d = Math.hypot(x - f.x, y - (f.y - f.s * .66)); if (d < best) { best = d; hit = f; }
  }
  if (!hit) return;
  hit.on = !hit.on; hit.hop = 1; heat++;
  if (heat >= TOO_MANY) return startStorm();
  if (heat > TOO_MANY * .6) { if (!warned) say('たいふうが くるぞ…！', 1500); warned = true; return; }   // 連打中は 空を 変えない
  if (!bag.length) bag = [...WEATHERS].sort(() => Math.random() - .5);
  if (bag[bag.length - 1] === weather && bag.length > 1) bag.unshift(bag.pop());
  setWeather(bag.pop()); say(weather.name + '！', 1300); spawn = 1;
  if (modeLeft || falling.length || fans.length >= MAX_FANS) return;
  sinceRare++; sinceMode++;
  if (sinceMode > 4 && Math.random() < MODE || sinceMode >= 16) { sinceMode = 0; modeLeft = MODE_DROPS; modeWait = 1.2; say('せんぷうきモード！', 1700); }
  else if (sinceRare > 1 && Math.random() < RARE || sinceRare >= 8) { sinceRare = 0; dropFan(); say('レア！ せんぷうきが ふってきた！', 1700); }
}

function startStorm() {
  storm = 0; modeLeft = 0; heat = 0; falling = []; bolts = [];
  setWeather(null); $('sky').textContent = 'たいふう'; say('たいふうだー！！', 2600);
  for (const o of [...fans, ...items]) { o.ang = Math.atan2(o.y - H * .55, (o.x - W / 2) * 1.6); o.rad = Math.hypot(o.x - W / 2, (o.y - H * .55) * .6); o.wait = rnd(0, .9); o.turn = o.r || 0; }
}
function endStorm() {
  storm = -1; warned = false; items = []; bag = []; sinceRare = sinceMode = 0;
  fans = [newFan(pick(FAN_COLORS), false)]; seat(); fans[0].s = fans[0].ts; fans[0].y = -H * .1; fans[0].vy = 0; fans[0].drop = true;
  count(); $('sky').textContent = 'はれ'; say('1だいに もどった！', 1800);
}

function step(dt) {
  clock += dt; heat = Math.max(0, heat - dt * 2.2); if (heat < 3) warned = false;
  const goal = storm >= 0 ? STORM : weather ? weather.sky : FINE;
  goal.forEach((h, i) => rgb(h).forEach((v, j) => skyNow[i][j] += (v - skyNow[i][j]) * Math.min(1, dt * 2.6)));
  cloudK += ((weather?.cloud ? 1 : 0) - cloudK) * Math.min(1, dt * 3.5); sunK += ((weather?.sun ? 1 : 0) - sunK) * Math.min(1, dt * 3.5);
  const running = fans.filter(f => f.on).length;
  wind += ((storm < 0 && running ? .22 + .16 * running / fans.length : 0) - wind) * Math.min(1, dt * 2);

  if (storm >= 0) {                        // 台風：ぐるぐる回って 空へ飛んでいく
    storm += dt;
    for (const o of [...fans, ...items]) {
      const t = storm - .3 - o.wait; if (t < 0) continue;
      o.ang += dt * (2.5 + t * 2.4); o.rad = mix(o.rad, S * .34, Math.min(1, dt)); o.turn += dt * 5;
      o.x = W / 2 + Math.cos(o.ang) * o.rad; o.y = H * .55 + Math.sin(o.ang) * o.rad * .4 - Math.max(0, t - .7) ** 2 * H * .28;
    }
    if (storm > 4.3) endStorm();
  }
  for (const f of fans) {
    f.v += ((f.on || storm >= 0 ? 20 : 0) - f.v) * Math.min(1, dt * 2.5); f.spin += f.v * dt; f.hop = Math.max(0, f.hop - dt * 4);
    if (storm >= 0) continue;
    const k = Math.min(1, dt * 7);
    if (f.drop) { f.vy += S * 2.6 * dt; f.y += f.vy * dt; if (f.y >= f.ty) { f.y = f.ty; f.drop = false; f.hop = 1; puff(f.x, f.y, '#f7e3bd', 14); } }
    else { f.x += (f.tx - f.x) * k; f.y += (f.ty - f.y) * k; f.s += (f.ts - f.s) * k; }
  }
  // 空から来る扇風機
  if (modeLeft && storm < 0 && (modeWait -= dt) <= 0) { modeWait = 1.35; modeLeft--; dropFan(); if (fans.length >= MAX_FANS) modeLeft = 0; }
  for (const f of falling) {
    f.vy += S * 1.3 * dt; f.y += f.vy * dt; f.spin += 20 * dt; f.r *= 1 - dt;
    if (f.y > H * .86) { f.done = true; puff(f.x, f.y, '#ffe14d', 22, .55); double(); }
  }
  falling = falling.filter(f => !f.done);

  if (weather && storm < 0) {
    const many = Math.min(6, fans.length);
    if (weather.kind === 'corn') {
      spawn += dt * Math.min(2.4, .9 + many * .2);
      if (spawn >= 1) {
        spawn = 0; const x = rnd(.1, .9) * W, y = H * rnd(.62, .93), p = [[x + rnd(-.1, .1) * W, H * .17]];
        for (let i = 1; i < 6; i++) p.push([mix(p[0][0], x, i / 6) + (i % 2 ? 1 : -1) * S * .035, mix(H * .17, y, i / 6)]); p.push([x, y]);
        bolts.push({ p, a: 0 });
        for (let i = 0; i < 6 + many; i++) addItem('corn', x, y - 4, { vx: rnd(-.45, .45) * S, vy: -rnd(.5, 1.15) * S, floor: H * rnd(.6, .98) });
      }
    } else {
      spawn += dt * weather.rate * (.6 + many * .4);
      while (spawn >= 1) {
        spawn--;
        if (weather.sun) addItem('melt', W / 2 + rnd(-.14, .14) * S, H * .33, { vx: rnd(-.42, .42) * W, vy: S * .1 });
        else addItem(weather.kind, rnd(-.25, 1.05) * W, H * .1);
      }
    }
  }
  for (const i of items) {
    if (storm >= 0) continue;
    i.age += dt; i.pop = Math.min(1, i.pop + dt * 5);
    if (i.down) { i.down += dt; continue; }
    i.vy += S * (i.kind === 'ice' ? .08 : 1.1) * dt; i.x += (i.vx + wind * S * (i.kind === 'corn' ? .4 : 1)) * dt; i.y += i.vy * dt; i.r += i.vr * dt * (i.kind === 'drop' || i.kind === 'melt' ? 0 : 1);
    if (i.vy > 0 && i.y >= i.floor) {
      i.y = i.floor;
      if (i.kind === 'drop') { i.gone = true; bits.push({ ring: true, x: i.x, y: i.y, vx: 0, vy: 0, c: i.c, a: 0, r: S * .03 }); puff(i.x, i.y, i.c, 3, .15); }
      else if (i.kind === 'melt') { i.kind = 'furn'; i.pop = 0; i.r = 0; i.down = .001; puff(i.x, i.y, '#fff', 10, .22); }
      else if (i.vy > S * .55 && !i.b) { i.b = true; i.vy *= -.32; i.vr *= .5; }
      else { i.down = .001; i.r = i.kind === 'ice' ? rnd(-.25, .25) : i.r % TAU; }
    }
  }
  items = items.filter(i => !i.gone && i.down < 5 && i.x < W * 1.3);
  for (const b of bits) { b.a += dt * (b.ring ? 2 : 1.7); b.vy += S * .7 * dt * (b.ring ? 0 : 1); b.x += b.vx * dt; b.y += b.vy * dt; } bits = bits.filter(b => b.a < 1);
  for (const b of bolts) b.a += dt * 2.4; bolts = bolts.filter(b => b.a < 1);
}

function cloud(x, y, s, c) {
  for (const [col, d] of [['rgba(51,40,77,.16)', .1], [c, 0]]) for (const [dx, dy, r] of [[-1.1, .12, .5], [-.4, -.2, .72], [.45, -.1, .66], [1.15, .14, .46]]) oval(g, x + dx * s, y + (dy + d) * s, r * s, r * s * .78, col);
}
function drawItem(i) {
  const s = S * SIZE[i.kind] * (storm < 0 ? i.pop * (1 + .5 * Math.sin(i.pop * Math.PI)) * lim((5 - i.down) * 3) : 1); if (s < 1) return;
  const lift = i.kind === 'furn' ? .42 : .3;
  g.save(); g.translate(i.x, i.y);
  if (i.down) { g.globalAlpha = .18; oval(g, 0, 0, s * .5, s * .09, '#5a3410'); g.globalAlpha = 1; }
  g.scale(s, s); g.translate(0, -lift); g.rotate(storm >= 0 ? i.turn : i.r);
  g.lineJoin = g.lineCap = 'round'; g.lineWidth = .045; g.strokeStyle = INK; draws[i.kind](i); g.restore();
}

function draw() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const css = c => `rgb(${c.map(Math.round)})`, sky = g.createLinearGradient(0, 0, 0, H * .5); sky.addColorStop(0, css(skyNow[0])); sky.addColorStop(1, css(skyNow[1]));
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  const calmSky = 1 - Math.max(cloudK, sunK);
  g.globalAlpha = lim(calmSky) * .95; cloud(W * .22, H * .2, S * .07, '#fff'); cloud(W * .82, H * .15, S * .055, '#fff'); g.globalAlpha = 1;
  g.drawImage(scene, 0, 0, W, H);
  if (sunK > .02) {                        // とける おひさま
    const r = S * .15 * sunK, x = W / 2, y = H * .235;
    g.save(); g.translate(x, y); g.scale(r, r); g.fillStyle = '#ffdf5c';
    for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * TAU / 12 + clock * .3); poly(g, '#ffdf5c', false, [-.16, -1.08], [.16, -1.08], [0, -1.4]); g.restore(); }
    g.strokeStyle = INK; g.lineWidth = .05; g.lineJoin = g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, 1, Math.PI * .92, Math.PI * .08);
    for (let i = 0; i < 5; i++) { const a = .92 - i * .37, len = .75 + .35 * Math.sin(clock * 2.2 + i * 1.9); g.quadraticCurveTo(a + .02, len + .2, a - .16, len + .2); g.quadraticCurveTo(a - .32, len + .2, a - .37, .62 - Math.abs(i - 2) * .12); }
    g.closePath(); g.fillStyle = '#ffc62e'; g.fill(); g.stroke();
    oval(g, -.32, -.1, .09, .13, INK); oval(g, .32, -.1, .09, .13, INK); oval(g, -.55, .16, .13, .08, '#ff8f6b'); oval(g, .55, .16, .13, .08, '#ff8f6b'); oval(g, 0, .24, .14, .17, '#c9473d', true); g.restore();
  }
  for (const b of bolts) {
    g.globalAlpha = 1 - b.a; g.lineJoin = g.lineCap = 'round';
    for (const [c, w] of [[INK, .028], ['#ffe14d', .016]]) { g.strokeStyle = c; g.lineWidth = S * w; g.beginPath(); b.p.forEach(([x, y]) => g.lineTo(x, y)); g.stroke(); }
    g.globalAlpha = 1;
  }
  const hot = lim((heat - 3) / (TOO_MANY - 3));
  const all = [...items.map(i => ({ y: i.down || storm >= 0 ? i.y : i.floor, i })), ...fans.map(f => ({ y: f.y, f })), ...falling.map(f => ({ y: H, f, fall: true }))].sort((a, b) => a.y - b.y);
  for (const o of all) {
    if (o.i) { drawItem(o.i); continue; }
    const f = o.f, s = o.fall ? S * .5 : f.s; if (s < 1) continue;
    const shake = calm ? 0 : hot * Math.sin(clock * 55 + f.seed) * s * .025, hop = Math.sin(f.hop * Math.PI);
    g.save(); g.translate(f.x + shake, f.y);
    if (o.fall) g.rotate(f.r); else if (storm >= 0) { g.translate(0, -s * .5); g.rotate(Math.sin(f.turn || 0) * .9); g.translate(0, s * .5); }
    g.scale(s * (1 + hop * .07), s * (1 - hop * .07)); drawFan(f, storm >= 0 ? 0 : hot); g.restore();
  }
  if (cloudK > .02) for (let i = 0; i < 6; i++) cloud(W * (i / 5) + Math.sin(clock * .6 + i) * S * .012, H * (.13 + (i % 2) * .03) - (1 - cloudK) * H * .3, S * .13, cloudCol);
  if (wind > .05 && !calm) {               // 風の線
    g.strokeStyle = `rgba(255,255,255,${Math.min(.7, wind * 1.7)})`; g.lineWidth = S * .007; g.lineCap = 'round';
    for (let i = 0; i < 5; i++) { const x = (clock * S * .7 + i * W * .37) % (W * 1.6) - W * .3, y = H * (.4 + i * .1); g.beginPath(); g.moveTo(x - S * .16, y); g.lineTo(x, y); g.arc(x, y - S * .022, S * .022, Math.PI / 2, -Math.PI * .8, true); g.stroke(); }
  }
  if (storm >= 0) {                        // 台風の うずまき
    const k = ease(storm * 1.6) * ease((4.3 - storm) * 2); g.lineCap = 'round';
    for (let i = 0; i < 9; i++) { const w = S * (.09 + i * .055) * k, y = H * (.86 - i * .085); g.strokeStyle = i % 2 ? 'rgba(255,255,255,.5)' : 'rgba(205,232,232,.6)'; g.lineWidth = S * .017 * k + .1; const a = clock * 7 + i * .8; g.beginPath(); g.ellipse(W / 2 + Math.sin(clock * 3 + i * .5) * S * .03, y, w + .1, w * .24 + .1, 0, a, a + 4.4); g.stroke(); }
  }
  for (const b of bits) {
    g.globalAlpha = 1 - b.a;
    if (b.ring) { g.strokeStyle = b.c; g.lineWidth = S * .006; g.beginPath(); g.ellipse(b.x, b.y, b.r * (.4 + b.a * 1.4), b.r * (.4 + b.a * 1.4) * .35, 0, 0, TAU); g.stroke(); }
    else oval(g, b.x, b.y, b.r, b.r, b.c);
  }
  g.globalAlpha = 1;
}

stage.addEventListener('pointerdown', e => { const q = cv.getBoundingClientRect(); tap(e.clientX - q.left, e.clientY - q.top); });
addEventListener('keydown', e => { if (e.code === 'Space' && !e.repeat) { e.preventDefault(); const f = pick(fans); tap(f.x, f.y - f.s * .66); } });

let prev = 0;
function loop(now) {
  const dt = Math.min(.05, (now - prev) / 1000 || 0); prev = now;
  if (W && H) { step(dt); draw(); }
  requestAnimationFrame(loop);
}
fans = [newFan('#27b8a8', false)];
resize(); fans[0].s = fans[0].ts || 0;
const stageRO = new ResizeObserver(resize); stageRO.observe(stage);
requestAnimationFrame(loop);
}
