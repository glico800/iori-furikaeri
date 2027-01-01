{
// ===== ここを かえると あそびかたが かわる =====
const FILL = 240;        // だいたい何個で画面がいっぱいになるか（画面の形で少し変わる）
const PER_HIT = 2;       // 壁に当たった1個が何個になるか
const CROSS = 1.45;      // 端から端まで飛ぶ秒数
const SPEEDS = [1, 1.7, 2.8, 4.5];   // 「はやく する」を押すたびに この倍の速さになる
const SHRINK = .85;      // 全部切るたびに、次のボールの大きさを何倍にするか
const SMALLEST = .35;    // これより小さくはしない（最初の大きさの約3分の1）
const COLORS = ['#f2453d','#2b7de9','#ff6fae','#12b5a6','#ff9426','#8a5be0','#ffc61a'];
const WALLS = [          // 上・右・下・左（2色ずつ交互）
  ['#12b5a6','#0e9d90'], ['#2b7de9','#1f69cc'], ['#ff6fae','#ec5698'], ['#f2453d','#d93630']
];

const $ = id => document.getElementById(id);
const cv = $('cv'), g = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const TOP = 0, RIGHT = 1, BOTTOM = 2, LEFT = 3;

let W, H, T, R, cols, rows, gapY, dpr;     // 画面の寸法
let sprites = {}, blocks = [];
let balls = [], rings = [], halves = [], trail = [];
const hands = new Map();                   // いま画面に触れている指
let state = 'summon', clock = 0, lastDir = -1, small = 1, gear = 0;   // small：いまのボールの大きさ（1が最初）

// ---- 位置：0〜1 の割合で持ち、描くときに画面サイズへ直す ----
const wallPoint = (side, u) => side === TOP ? [u, 0] : side === RIGHT ? [1, u] : side === BOTTOM ? [u, 1] : [0, u];
const toPx = ([x, y]) => [T + R + x * (W - 2 * T - 2 * R), T + R + y * (H - 2 * T - 2 * R)];
const fold = u => { u = Math.abs(u); return u > 1 ? 2 - u : u; };   // 0〜1 からはみ出たら折り返す
const slotPx = i => {
  const r = i / cols | 0, c = i % cols;
  return [T + R + c * 2 * R + (r % 2 ? R : 0), T + R + r * gapY];
};

function resize() {
  const s = $('stage');
  W = s.clientWidth; H = s.clientHeight;
  if (!W || !H) return;
  dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = W * dpr; cv.height = H * dpr;
  T = Math.max(16, Math.min(30, Math.min(W, H) * .055));
  const w = W - 2 * T, h = H - 2 * T;
  const want = Math.sqrt(w * h / (FILL * 3.46)) * small;
  cols = Math.max(4, Math.round((w / want - 1) / 2));
  R = w / (2 * cols + 1);
  rows = Math.max(2, Math.floor((h - 2 * R) / (1.732 * R)) + 1);
  gapY = (h - 2 * R) / (rows - 1);
  for (const c of COLORS) sprites[c] = [face(c, false), face(c, true)];
  blocks = WALLS.map((_, side) => {
    const len = side % 2 ? H - 2 * T : W;
    return Array(Math.max(4, Math.round(len / (T * 2.6)))).fill(0);
  });
  if (state === 'full') {                 // いっぱいの最中に画面の形が変わったら詰め直す
    const n = cols * rows;
    balls.length = Math.min(balls.length, n);
    while (balls.length < n) balls.push({ c: pick(COLORS), from: [.5, .5], hit: 0, size: 1 });
    balls.forEach((b, i) => b.slot = i);
    count();
  }
}

// ---- ボールの絵（色と表情ごとに1回だけ描いて使い回す）----
function face(color, ouch) {
  const c = document.createElement('canvas'), q = c.getContext('2d'), r = R * dpr;
  c.width = c.height = Math.ceil(r * 2);
  q.translate(c.width / 2, c.height / 2); q.scale(r, r);
  const dot = (x, y, rx, ry = rx) => { q.beginPath(); q.ellipse(x, y, rx, ry, 0, 0, 7); q.fill(); };
  q.fillStyle = color; dot(0, 0, .97);
  q.save(); q.clip();
  q.fillStyle = 'rgba(43,16,61,.2)';
  q.beginPath(); q.arc(0, 0, 1.1, 0, 7); q.arc(-.22, -.26, .98, 0, 7, true); q.fill('evenodd');
  q.restore();
  q.fillStyle = 'rgba(255,255,255,.75)';
  q.save(); q.rotate(-.75); dot(0, -.74, .26, .1); q.restore();
  q.fillStyle = q.strokeStyle = '#2b1a3d'; q.lineWidth = .11; q.lineCap = q.lineJoin = 'round';
  if (ouch) {
    q.beginPath();
    q.moveTo(-.46, -.24); q.lineTo(-.2, -.08); q.lineTo(-.46, .08);
    q.moveTo(.46, -.24); q.lineTo(.2, -.08); q.lineTo(.46, .08); q.stroke();
    dot(0, .36, .14, .17);
  } else {
    dot(-.31, -.08, .14, .19); dot(.31, -.08, .14, .19);
    q.beginPath(); q.arc(0, .18, .26, .35, Math.PI - .35); q.stroke();
    q.fillStyle = '#fff'; dot(-.27, -.15, .055); dot(.35, -.15, .055);
  }
  return c;
}

const count = () => { $('num').textContent = balls.length; };

// ---- あそびの ながれ ----
function start() {
  state = 'summon'; clock = 0; balls = []; rings = [];
  resize();
  $('full').hidden = true; $('msg').hidden = false;
  count();
}

function launch() {                        // 召喚されたボールを 下・左・右 のどれかへ
  const dir = pick([BOTTOM, LEFT, RIGHT].filter(d => d !== lastDir));
  lastDir = dir;
  const u = rnd(.38, .62);
  Object.assign(balls[0], { side: dir, u, from: [.5, .5], to: wallPoint(dir, u), p: 0, time: CROSS * .6 });
  state = 'play';
}

function send(b, u) {                      // 当たった壁の反対側へ飛ばす
  b.from = wallPoint(b.side, b.u);
  b.side = (b.side + 2) % 4;
  b.u = u;
  b.to = wallPoint(b.side, u);
  b.p = 0;
  b.time = CROSS * rnd(.88, 1.14);
}

function hitWall(b, born) {
  const { side, u } = b, arr = blocks[side];
  const [x, y] = toPx(b.to);
  const k = side % 2 ? (y - T) / (H - 2 * T) : x / W;
  arr[Math.min(arr.length - 1, Math.max(0, k * arr.length | 0))] = 1;
  if (rings.length < 60) rings.push({ x, y, c: b.c, a: 0 });
  b.hit = 1;
  const room = cols * rows - balls.length - born.length;
  for (let i = 1; i < PER_HIT && i <= room; i++) {
    const kid = { c: pick(COLORS), side, u, hit: 1, size: 0 };
    send(kid, fold(u + rnd(.1, .55)));
    born.push(kid);
  }
  send(b, fold(u - rnd(.1, .55)));
}

// ---- 剣：指が通った線に触れたボールを切る ----
function slash(x0, y0, x1, y1) {
  if (state === 'clear' || state === 'empty') return;
  const dx = x1 - x0, dy = y1 - y0, len2 = dx * dx + dy * dy, reach = Math.max(R * 1.2, 20);
  const before = balls.length;
  balls = balls.filter(b => {
    if (b.x === undefined) return true;
    const k = len2 ? Math.max(0, Math.min(1, ((b.x - x0) * dx + (b.y - y0) * dy) / len2)) : 0;
    if (Math.hypot(b.x - x0 - k * dx, b.y - y0 - k * dy) > reach) return true;
    const ang = len2 > 4 ? Math.atan2(dy, dx) : -.8;
    for (const m of [-1, 1]) if (halves.length < 160) halves.push({
      x: b.x, y: b.y, c: b.c, m, ang, turn: 0, a: 0,
      vx: -Math.sin(ang) * m * 130 + rnd(-30, 30), vy: Math.cos(ang) * m * 130 - 120
    });
    return false;
  });
  if (balls.length === before) return;
  count();
  if (state === 'full') $('msg').hidden = true;
  if (!balls.length) { state = 'empty'; clock = 0; $('full').hidden = true; }
}

const spot = e => { const q = cv.getBoundingClientRect(); return [e.clientX - q.left, e.clientY - q.top]; };
$('stage').addEventListener('pointerdown', e => {
  if (e.target.closest('#again')) return;
  const [x, y] = spot(e);
  hands.set(e.pointerId, [x, y]);
  slash(x, y, x, y);
});
addEventListener('pointermove', e => {
  const p = hands.get(e.pointerId);
  if (!p) return;
  const [x, y] = spot(e);
  trail.push({ x0: p[0], y0: p[1], x1: x, y1: y, a: 0 });
  slash(p[0], p[1], x, y);
  hands.set(e.pointerId, [x, y]);
});
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => hands.delete(e.pointerId));

function drawSlash() {
  for (const h of halves) {
    g.save(); g.translate(h.x, h.y); g.rotate(h.ang + h.turn); g.scale(1 - h.a * .8, 1 - h.a * .8); g.globalAlpha = Math.min(1, (1 - h.a) * 2);
    g.beginPath(); g.rect(-R, h.m < 0 ? -R : 0, 2 * R, R); g.clip();
    g.rotate(-h.ang); g.drawImage(sprites[h.c][1], -R, -R, 2 * R, 2 * R); g.rotate(h.ang);
    g.fillStyle = '#fff'; g.fillRect(-R * .95, -R * .09, R * 1.9, R * .18);
    g.restore();
  }
  g.lineCap = 'round';
  for (const [color, w] of [['#8a5be0', 15], ['#7fe3ff', 10], ['#fff', 5]]) {
    g.strokeStyle = color;
    for (const t of trail) { g.lineWidth = w * (1 - t.a); g.beginPath(); g.moveTo(t.x0, t.y0); g.lineTo(t.x1, t.y1); g.stroke(); }
  }
}

function fillUp() {                        // いっぱい！ 近い場所から順に きれいに詰める
  state = 'full'; clock = 0;
  for (const b of balls) b.from = place(b);
  balls.sort((a, b) => a.from[1] - b.from[1]);
  const sorted = [];
  for (let r = 0; r < rows; r++) sorted.push(...balls.slice(r * cols, (r + 1) * cols).sort((a, b) => a.from[0] - b.from[0]));
  balls = sorted;
  balls.forEach((b, i) => b.slot = i);
}

const place = b => [b.from[0] + (b.to[0] - b.from[0]) * b.p, b.from[1] + (b.to[1] - b.from[1]) * b.p];

function step(dt) {
  clock += dt;
  for (const arr of blocks) for (let i = 0; i < arr.length; i++) arr[i] = Math.max(0, arr[i] - dt * 4);
  for (const r of rings) r.a += dt * 2.6;
  rings = rings.filter(r => r.a < 1);
  for (const b of balls) { b.hit = Math.max(0, b.hit - dt * 3.6); b.size = Math.min(1, b.size + dt * 7); }

  for (const t of trail) t.a += dt * 5;
  trail = trail.filter(t => t.a < 1);
  for (const h of halves) { h.a += dt * 1.3; h.vy += 900 * dt; h.x += h.vx * dt; h.y += h.vy * dt; if (!calm) h.turn += h.m * dt * 4; }
  halves = halves.filter(h => h.a < 1);

  if (state === 'summon') {
    if (clock > .9 && !balls.length) { balls.push({ c: pick(COLORS), from: [.5, .5], to: [.5, .5], p: 0, hit: 0, size: 0 }); count(); }
    if (clock > 1.6) launch();
  } else if (state === 'play') {
    const born = [];
    for (const b of balls) if ((b.p += dt * SPEEDS[gear] / b.time) >= 1) hitWall(b, born);
    if (born.length) { balls.push(...born); count(); }
    if (balls.length >= cols * rows) fillUp();
  } else if (state === 'full') {
    if (clock > 1.1 && $('full').hidden) $('full').hidden = false;
  } else if (state === 'clear' && clock > .5) { small = 1; start(); }   // ボタンなら元の大きさから
  else if (state === 'empty' && clock > .8) { small = Math.max(SMALLEST, small * SHRINK); start(); }   // 全部切ったら また召喚
  for (const [x, y] of hands.values()) slash(x, y, x, y);
}

// ---- 描く ----
function drawWalls() {
  WALLS.forEach((tone, side) => {
    const arr = blocks[side], vert = side % 2, len = (vert ? H - 2 * T : W) / arr.length;
    arr.forEach((v, i) => {
      const push = v * T * .35, at = (vert ? T : 0) + i * len;
      let x = vert ? (side === RIGHT ? W - T + push : -push) : at;
      let y = vert ? at : (side === BOTTOM ? H - T + push : -push);
      const w = vert ? T : len, h = vert ? len : T;
      g.fillStyle = tone[i % 2]; g.fillRect(x, y, w + .5, h + .5);
      g.fillStyle = 'rgba(255,255,255,.35)';
      if (vert) g.fillRect(side === RIGHT ? x : x + T * .82, y, T * .18, h + .5);
      else g.fillRect(x, side === BOTTOM ? y : y + T * .82, w + .5, T * .18);
      if (v) { g.globalAlpha = v * .7; g.fillStyle = '#fff'; g.fillRect(x, y, w + .5, h + .5); g.globalAlpha = 1; }
    });
  });
}

function drawSummon() {                    // 召喚の まほうじん
  const k = Math.min(1, clock / .5), out = Math.max(0, (clock - 1.2) / .5);
  if (out >= 1) return;
  const [x, y] = toPx([.5, .5]), rad = Math.min(W, H) * .26 * (1 - (1 - k) ** 3) * (1 + out * .3);
  g.save(); g.translate(x, y); g.globalAlpha = 1 - out;
  if (!calm) g.rotate(clock * 2.2);
  g.strokeStyle = '#8a5be0'; g.lineWidth = Math.max(4, rad * .06); g.lineJoin = 'round';
  g.beginPath(); g.arc(0, 0, rad, 0, 7); g.stroke();
  g.lineWidth *= .6; g.beginPath(); g.arc(0, 0, rad * .8, 0, 7); g.stroke();
  g.beginPath();
  for (let i = 0; i < 5; i++) { const a = i * 4 * Math.PI / 5 - Math.PI / 2; g.lineTo(Math.cos(a) * rad * .8, Math.sin(a) * rad * .8); }
  g.closePath(); g.stroke();
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * 2 * Math.PI;
    g.fillStyle = COLORS[i]; g.beginPath(); g.arc(Math.cos(a) * rad, Math.sin(a) * rad, rad * .1, 0, 7); g.fill();
  }
  g.restore();
}

function drawBall(b, i) {
  let x, y, s = b.size, sx = 1, sy = 1;
  if (state === 'full' || state === 'clear') {
    const [ax, ay] = toPx(b.from), [bx, by] = slotPx(b.slot), row = b.slot / cols | 0;
    const t = state === 'clear' ? 1 : Math.max(0, Math.min(1, (clock - (rows - row) / rows * .25) / .6)), e = 1 - (1 - t) ** 3;
    x = ax + (bx - ax) * e; y = ay + (by - ay) * e;
    if (state === 'clear') s = Math.max(0, 1 - Math.max(0, clock - row / rows * .25) * 5);
    else if (t === 1 && !calm) s = 1 - .07 * (1 + Math.sin(clock * 5 - (b.slot % cols + row) * .45)) / 2;
  } else {
    [x, y] = toPx(place(b));
    if (s < 1) s *= 1 + .5 * Math.sin(s * Math.PI);
    if (!calm && b.side !== undefined) {   // 当たった直後は ぺちゃっと つぶれる
      const q = .32 * b.hit * Math.cos((1 - b.hit) * 7);
      if (b.side % 2) { sx = 1 - q; sy = 1 + q; } else { sx = 1 + q; sy = 1 - q; }
    }
  }
  b.x = x; b.y = y;
  const w = R * 2 * s * sx, h = R * 2 * s * sy;
  if (w > .5) g.drawImage(sprites[b.c][b.hit > .35 ? 1 : 0], x - w / 2, y - h / 2, w, h);
}

function draw() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, W, H);
  if (state === 'summon' || (state === 'play' && balls.length === 1 && clock < 1.75)) drawSummon();
  for (const r of rings) {
    g.globalAlpha = 1 - r.a; g.strokeStyle = r.c; g.lineWidth = 5 * (1 - r.a) + 1;
    g.beginPath(); g.arc(r.x, r.y, R * (.8 + r.a * 1.8), 0, 7); g.stroke();
  }
  g.globalAlpha = 1;
  balls.forEach(drawBall);
  drawWalls();
  drawSlash();
}

let prev = 0;
function loop(now) {
  const dt = Math.min(.05, (now - prev) / 1000 || 0);
  prev = now;
  if (W && H) { step(dt); draw(); }
  requestAnimationFrame(loop);
}

$('again').addEventListener('click', () => {
  if (state !== 'full') return;
  $('full').hidden = true; state = 'clear'; clock = 0;
});

$('fast').addEventListener('click', () => {
  gear = (gear + 1) % SPEEDS.length;
  $('fastText').textContent = gear === SPEEDS.length - 1 ? 'もとに もどす' : 'はやく する';
  document.querySelectorAll('#fast i').forEach((e, i) => e.classList.toggle('on', i < gear));
});

resize();
const stageRO = new ResizeObserver(resize);
stageRO.observe($('stage'));
start();
requestAnimationFrame(loop);
}
