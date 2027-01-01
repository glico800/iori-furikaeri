// ================= ここを かえると あそびかたが かわる =================
// アイロン。amp: カールの大きさ  turn: まき方の細かさ  puff: 髪がふくらむ量  up: 髪がちぢむ量  bar: アイロンの太さ
const IRONS = [
  { name: 'ゆるふわ', style: 'ゆるふわパーマ', amp: 15, turn: .075, puff: 10, up: .2,  bar: 30, icon: 'M5 12c17 0 17 18 34 18S56 12 73 12' },
  { name: 'くるくる', style: 'くるくるパーマ', amp: 15, turn: .17,  puff: 16, up: .36, bar: 20, icon: 'M4 29c22 0 24-23 12-23S9 31 29 30 47 6 38 6 30 31 50 30 68 6 59 6 53 29 74 29' },
  { name: 'モコモコ', style: 'モコモコアフロ', amp: 9,  turn: .3,   puff: 46, up: .6,  bar: 11, icon: 'M12 33C1 29 4 17 14 18 13 5 29 2 34 10 42 1 57 5 56 16 70 12 77 28 65 33Z' },
];
const HEAT = 2.6;      // 当てているだけで かかる速さ
const RUB = .008;      // 動かしたぶんだけ かかる速さ
const REACH = 50;      // アイロンが とどく広さ
const FINISH = .95;    // どれだけ かかったら 完成か（残りは自動で仕上がる）

const NOSE = [95, 205];  // 鼻ビヨーン。[ちょうどいい長さ, ここをこえると長すぎ]
const SPLASH = 3;       // ハゲのおじさんは、何回 水をかけると帰るか
const WALK = 2.6;       // おじさんが 1人のところへ行くまでの秒数（小さいほど いそがしい）

// 町の人（この順に来る）。hair: 髪の色 [明るいところ, ふつう, うしろ, ふち]  cut: 髪の形  nose: 鼻の色
const PEOPLE = [
  { id: 'hana',  cut: 'long',  hair: ['#c98a55', '#9a5a30', '#6d3b20', '#3e1f14'], skin: '#ffd9bd', nose: '#ffbf9e', cape: '#f58fb0', wall: ['#a5dfd2', '#8fd2c4'] },   // 花屋さん
  { id: 'mayor', cut: 'beard', hair: ['#7c7f92', '#4d5064', '#343648', '#1d1e2b'], skin: '#f6c49c', nose: '#ee9f7b', cape: '#6fb1ea', wall: ['#ffdf9c', '#f8d087'] },   // 町長さん
  { id: 'dog',   cut: 'dog',   hair: ['#fffdf6', '#f1e4cf', '#d3bd9d', '#6b4f3b'], skin: '#fff3e0', nose: '#40263a', cape: '#ff9f5e', wall: ['#d8c4f1', '#c9b2e8'] },   // ワンちゃん
  { id: 'cop',   cut: 'hat',   hair: ['#5c6ea8', '#36457c', '#242f5a', '#141b38'], skin: '#efb98f', nose: '#e39a72', cape: '#ffd35c', wall: ['#a9d8f5', '#93cbee'] },   // おまわりさん
  { id: 'baaba', cut: 'long',  hair: ['#ffffff', '#ddd3ee', '#b8a8d2', '#5d4b78'], skin: '#ffdcc4', nose: '#f7b196', cape: '#8fcf8a', wall: ['#ffc9cf', '#fbb6bf'] },   // おばあちゃん
  { id: 'baker', cut: 'hat',   hair: ['#ffe58f', '#f3c13f', '#cf9420', '#74480f'], skin: '#ffd2b0', nose: '#f59f80', cape: '#f0705a', wall: ['#a5dfd2', '#8fd2c4'] },   // パン屋さん
  { id: 'teach', cut: 'bob',   hair: ['#6d6480', '#3d3650', '#292338', '#14101e'], skin: '#ffd9bd', nose: '#ffbf9e', cape: '#59bfc9', wall: ['#ffdf9c', '#f8d087'] },   // 先生
  { id: 'lion',  cut: 'lion',  hair: ['#f2914a', '#d4641f', '#a34412', '#5a2309'], skin: '#ffc855', nose: '#8c4327', cape: '#7ccf83', wall: ['#a9d8f5', '#93cbee'] },   // ライオン
];

// ================= 準備 =================
const $ = id => document.getElementById(id);
const stage = $('stage'), cv = $('cv'), ctx = cv.getContext('2d');
let g = ctx;                                   // 今かいている紙
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const { sin, cos, abs, min, max, floor, PI, hypot, random } = Math, TAU = PI * 2, INK = '#40263a';
const rnd = (a, b) => a + random() * (b - a), mix = (a, b, t) => a + (b - a) * t, lim = (v, a = 0, b = 1) => max(a, min(b, v));

// 記録（その端末のブラウザに残る）。i: 何人目か  styles: できた髪型  ask: 鼻を頼む人  clear: 最後まで行ったか
const KEY = 'iori-kurukuru-perm';
let save = { i: 0, styles: [], ask: [], clear: false };
try { save = Object.assign(save, JSON.parse(localStorage.getItem(KEY))); } catch (e) {}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };

// ================= 音（声のほかは、ぜんぶその場で合成） =================
let ac, out, noise, mute = false, talking, wanted = '', siz;         // siz: アイロンの「ジュー」
const clips = {};
function audioOn() {
  try {
    if (ac) { ac.resume(); return; }
    ac = new (window.AudioContext || window.webkitAudioContext)();
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}  // マナーモードでも鳴るように
    out = ac.createGain(); out.gain.value = mute ? 0 : .7; out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(); siz = ac.createGain();
    s.buffer = noise; s.loop = true; f.type = 'highpass'; f.frequency.value = 3800; siz.gain.value = 0;
    s.connect(f); f.connect(siz); siz.connect(out); s.start();
    if (typeof VOICE !== 'undefined') for (const k in VOICE) {
      const b = Uint8Array.from(atob(VOICE[k]), c => c.charCodeAt(0));
      ac.decodeAudioData(b.buffer, a => { clips[k] = a; if (k === wanted) voice(k); }, () => {});
    }
  } catch (e) { ac = null; }
}
function voice(k) {
  if (!ac) return;
  if (!clips[k]) { wanted = k; return; }
  wanted = ''; if (talking) try { talking.stop(); } catch (e) {}
  const s = ac.createBufferSource(), v = ac.createGain(); v.gain.value = 1.3; s.buffer = clips[k]; s.connect(v); v.connect(out); s.start(); talking = s;
}
function hiss(freq, len, vol, end = .35, at = 0) {
  if (!ac) return;
  const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();
  s.buffer = noise; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * end, t + len);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len);
  s.connect(f); f.connect(v); v.connect(out); s.start(t); s.stop(t + len);
}
// 1つの音。f0 から f1 へ高さが変わる。at 秒あとに鳴る
function tone(type, f0, f1, len, vol, at = 0) {
  if (!ac) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(v); v.connect(out); o.start(t); o.stop(t + len);
}
const SCALE = [0, 2, 4, 7, 9];
const sound = {
  curl: n => { const f = 330 * 2 ** ((SCALE[n % 5] + 12 * (floor(n / 5) % 2)) / 12); tone('sine', f, f * 1.9, .13, .3); tone('triangle', f * 2, f * 2, .12, .12, .05); },
  pick: () => { tone('square', 660, 880, .07, .12); },
  hello: () => [523, 784].forEach((f, i) => tone('triangle', f, f, .18, .3, i * .12)),
  biyo: k => tone('triangle', 180 + k * 420, 220 + k * 520, .09, .2),
  boing: () => { tone('sine', 700, 140, .28, .4); tone('sine', 300, 520, .2, .3, .2); },
  snip: () => { hiss(5200, .06, 1.2, .6); hiss(6500, .09, 1.6, .5, .1); },
  moo: () => { tone('sawtooth', 150, 185, .3, .16); tone('sawtooth', 185, 120, .5, .16, .28); },
  munch: () => [0, .16, .32].forEach(t => hiss(1500, .08, .9, .5, t)),
  coin: () => { tone('square', 1319, 1319, .07, .1); tone('square', 1760, 1760, .3, .1, .07); },
  buzz: () => { tone('sawtooth', 110, 125, .75, .22); hiss(3000, .7, .4, .8); },
  water: () => { hiss(1800, .55, 1.8, .25); hiss(700, .4, 1.2, .4, .06); },
  stomp: () => tone('sine', 120, 50, .12, .6),
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => { tone('triangle', f, f, i > 4 ? .6 : .16, .32, i * .11); tone('square', f / 2, f / 2, .12, .06, i * .11); }),
};

// ================= 髪の毛 =================
// 1本の束は、まっすぐなときの通り道（ベジェ曲線）と、N こ の点でできている
const N = 15;
let locks = [], who = PEOPLE[0];
function lock(p, w, back) {
  const at = t => { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; return [a * p[0] + b * p[2] + c * p[4] + d * p[6], a * p[1] + b * p[3] + c * p[5] + d * p[7]]; };
  const path = [[...at(0), 0]];                // 通り道を、長さで引けるようにしておく
  for (let i = 1; i <= 40; i++) { const q = at(i / 40), o = path[i - 1]; path.push([...q, o[2] + hypot(q[0] - o[0], q[1] - o[1])]); }
  // c: パーマのかかり具合 0〜1  amp など: かけたアイロンの形  dx,dy: ゆれ
  const pts = Array.from({ length: N }, () => ({ c: 0, amp: 0, turn: 0, puff: 0, up: 0, iron: 0, dx: 0, dy: 0, vx: 0, vy: 0, x: 0, y: 0 }));
  return { path, len: path[40][2], w, back, pts, rung: false, flip: random() < .5 ? 0 : PI };
}
function along(k, d) {                         // 根もとから d だけ進んだ場所
  const a = k.path; let i = 1; while (i < 40 && a[i][2] < d) i++;
  const p = a[i - 1], q = a[i], t = (d - p[2]) / (q[2] - p[2] || 1); return [mix(p[0], q[0], t), mix(p[1], q[1], t)];
}
function grow(id) {
  const L = [], both = (p, w, b) => { L.push(lock(p, w, b)); L.push(lock(p.map((v, i) => i % 2 ? v : -v), w, b)); };
  if (id === 'long' || id === 'bob') {
    const y = v => id === 'bob' ? 92 + (v - 92) * .42 : v;   // bob は短め
    for (const x of [30, 62, 94]) both([8, -108, x * 1.2 + 10, -100, x + 28, 40, x + 6, y(232 - x * .25)], 30, true);
    both([4, -120, 96, -128, 122, -20, 112, y(200)], 28); both([4, -121, 74, -124, 112, -30, 90, y(212)], 27);
    both([26, -112, 60, -104, 82, -76, 80, -34], 23); both([8, -116, 44, -104, 56, -78, 50, -40], 23);
    L.push(lock([0, -118, 8, -100, 16, -80, 14, -44], 22), lock([-4, -118, -12, -100, -20, -80, -18, -42], 22));
  } else if (id === 'beard') {
    // 頭のてっぺんに3本だけ。横の髪とひげは もじゃもじゃ
    L.push(lock([0, -106, 0, -150, 4, -180, 40, -178], 11), lock([-10, -105, -14, -146, -34, -168, -64, -156], 11), lock([10, -105, 22, -140, 60, -150, 84, -128], 11));
    both([92, -28, 116, -26, 122, 10, 116, 62], 22); both([88, -44, 122, -52, 138, -8, 134, 40], 20);
    both([80, 34, 88, 70, 74, 130, 62, 190], 26); both([56, 62, 58, 100, 48, 160, 40, 216], 26);
    L.push(lock([22, 74, 24, 110, 18, 180, 16, 232], 26), lock([-22, 74, -24, 110, -18, 180, -16, 232], 26), lock([0, 76, 0, 120, 2, 190, 0, 240], 26));
    both([4, 34, 24, 28, 50, 36, 74, 60], 17);
  } else if (id === 'hat') {
    // ぼうしの下から出ている髪と、大きな口ひげ
    both([88, -52, 132, -60, 150, 10, 138, 78], 27, true); both([78, -58, 116, -60, 126, 10, 114, 96], 27);
    both([84, -56, 146, -76, 176, -20, 166, 46], 26, true); both([60, -62, 92, -56, 102, -10, 100, 56], 22);
    both([4, 40, 34, 32, 66, 40, 96, 72], 20);
  } else if (id === 'lion') {
    for (let r = 0; r < 2; r++) for (let i = 0; i < 18; i++) {
      const a = (i + r / 2) / 18 * TAU - PI / 2, c = cos(a), s = sin(a), R = r ? 86 : 78, far = r ? 158 : 192, dn = r ? 26 : 44;
      L.push(lock([c * R, s * R * 1.02, c * (R + 40), s * (R + 36) - 8, c * far * .92, s * far * .86, c * far, s * far * .86 + dn], 29, !r));
    }
    L.push(lock([0, -92, 4, -80, 8, -66, 4, -46], 20)); both([12, -92, 26, -82, 32, -66, 28, -50], 20);
  } else {
    both([58, -74, 100, -92, 122, 10, 114, 120], 29); both([66, -62, 88, -66, 104, 20, 92, 138], 28); both([50, -84, 112, -112, 146, -20, 140, 92], 28);
    for (const x of [12, 34, 56]) both([x * .4, -92, x * .9, -116, x * 1.35, -108, x * 1.25, -58], 25);
    L.push(lock([0, -94, 0, -114, 8, -96, 4, -52], 24)); both([14, 46, 26, 64, 40, 84, 36, 112], 19); 
  }
  return L;
}
function sit(p) { who = p; locks = grow(p.cut); face = { x: 0, y: 0, joy: 0, blink: 2, ouch: 0 }; nose = newNose(); settle(0); }

// 髪の点の場所を決める。sway: 完成したときのダンス
function settle(dt) {
  const dance = mode === 'end' && !calm && !eat ? sin(time * 7) * 9 : 0;
  for (const k of locks) {
    let d = 0; const seg = k.len / (N - 1);
    k.pts.forEach((p, j) => {
      if (j) { const e = lim(p.c); d += seg * (1 - p.up * e * (k.len < 135 ? .45 : 1)); }   // 前髪は あまりちぢまない
      const s = j / (N - 1), [bx, by] = along(k, d), ox = bx, oy = by + 14, h = hypot(ox, oy) || 1, pf = p.puff * p.c * min(1, s * 3 + .35) * (k.w < 15 || k.len < 135 ? .25 : 1);
      if (dt) {                                // ばねで もどる
        p.vx += (-p.dx * 120 - p.vx * 7) * dt; p.vy += (-p.dy * 120 - p.vy * 7) * dt; p.dx += p.vx * dt; p.dy += p.vy * dt;
      }
      const breeze = calm ? 0 : sin(time * 1.6 + bx * .02 + s * 2) * 2.2 * s;
      p.x = bx + ox / h * pf + p.dx * s + breeze + dance * s; p.y = by + oy / h * pf * (oy < 0 ? 1 : .45) + p.dy * s - abs(dance) * .5 * s;
    });
  }
}

// アイロンを (x,y) に当てる。amount: かかる量
let hits = 0, chimes = 0;
function press(x, y, amount, mx, my) {
  const I = IRONS[iron]; let touch = 0;
  for (const k of locks) {
    let ready = true;
    k.pts.forEach((p, j) => {
      const d = hypot(p.x - x, p.y - y);
      if (d < REACH) {
        touch++;
        const a = amount * (1.25 - d / REACH), t = lim(a * 2.2);
        if (!p.c) { p.amp = I.amp; p.turn = I.turn; p.puff = I.puff; p.up = I.up; }
        else { p.amp = mix(p.amp, I.amp, t); p.turn = mix(p.turn, I.turn, t); p.puff = mix(p.puff, I.puff, t); p.up = mix(p.up, I.up, t); }
        if (t > .02) p.iron = iron;
        p.c = min(1, p.c + a);
        p.vx += mx * 1.6; p.vy += my * 1.6;    // 髪がアイロンに ひっぱられる
      }
      if (p.c < .8) ready = false;
    });
    if (ready && !k.rung) {                    // 1本できた！ ぽよん
      k.rung = true; sound.curl(chimes++);
      const e = k.pts[N - 1]; k.pts.forEach(p => { p.vy -= 260; p.vx += rnd(-90, 90); });
      for (let i = 0; i < 5; i++) spark(e.x, e.y);
    }
  }
  return touch;
}
const progress = () => { let a = 0; for (const k of locks) for (const p of k.pts) a += p.c; return a / (locks.length * N); };

// 束を1本かく。くるっと回って うしろに行ったところは 暗い色で先にかく
function drawLock(k) {
  const H = who.hair, P = k.pts, q = [], M = 9; let th = k.flip;
  for (let j = 0; j < N - 1; j++) {
    const a = P[max(0, j - 1)], b = P[j], c = P[j + 1], d = P[min(N - 1, j + 2)];
    for (let i = 0; i < M; i++) {
      const t = i / M, t2 = t * t, t3 = t2 * t;   // 点と点を なめらかにつなぐ
      const f = v => .5 * (2 * b[v] + (c[v] - a[v]) * t + (2 * a[v] - 5 * b[v] + 4 * c[v] - d[v]) * t2 + (3 * b[v] - a[v] - 3 * c[v] + d[v]) * t3);
      const s = (j + t) / (N - 1), e = mix(b.c, c.c, t);
      th += mix(b.turn, c.turn, t) * e * k.len / (N - 1) / M;
      q.push({ x: f('x'), y: f('y'), e, A: mix(b.amp, c.amp, t) * e * min(1, s * 5 + .15) * (k.w < 20 ? .72 : 1), th, s });
    }
  }
  const run = []; let cur;
  q.forEach((p, i) => {
    const a = q[max(0, i - 1)], b = q[min(q.length - 1, i + 1)], h = hypot(b.x - a.x, b.y - a.y) || 1, tx = (b.x - a.x) / h, ty = (b.y - a.y) / h;
    const S = sin(p.th - k.flip) * p.A, C = cos(p.th - k.flip), front = C * p.e > -.22;
    const pt = [p.x - ty * S + tx * C * p.A * .3, p.y + tx * S + ty * C * p.A * .3];
    if (!cur || cur.front !== front) { const last = cur && cur.pt[cur.pt.length - 1]; cur = { front, pt: last ? [last] : [], e: 0, s: 0 }; run.push(cur); }
    cur.pt.push(pt); cur.e += p.e; cur.s += p.s;
  });
  const line = (r, w, c, x = 0, y = 0) => { g.beginPath(); r.pt.forEach((p, i) => i ? g.lineTo(p[0] + x, p[1] + y) : g.moveTo(p[0] + x, p[1] + y)); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  g.lineCap = g.lineJoin = 'round';
  // うしろ側は まとめて1回でかく（速くするため）
  const rear = run.filter(r => !r.front);
  if (rear.length) {
    g.beginPath(); for (const r of rear) r.pt.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
    g.lineWidth = k.w * .54 + 5; g.strokeStyle = H[3]; g.stroke(); g.lineWidth = k.w * .54; g.strokeStyle = H[2]; g.stroke();
  }
  for (const r of run) if (r.front) {
    const n = r.pt.length, w = k.w * (1 - .42 * r.e / n) * (1 - .3 * max(0, r.s / n - .6));
    line(r, w + 5, H[3]); line(r, w, k.back ? H[2] : H[1]);
    if (n > 3) line(r, w * .2, k.back ? H[1] : H[0], -w * .16, -w * .1);
  }
}

// ================= 絵の道具と お客さんの顔 =================
const oval = (x, y, a, b, c, w = 0, r = 0) => { g.beginPath(); g.ellipse(x, y, max(0, a), max(0, b), r, 0, TAU); if (c) { g.fillStyle = c; g.fill(); } if (w) { g.lineWidth = w; g.strokeStyle = INK; g.stroke(); } };
const box = (x, y, w, h, r, c, l = 0) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (c) { g.fillStyle = c; g.fill(); } if (l) { g.lineWidth = l; g.strokeStyle = INK; g.stroke(); } };
const curve = (d, w, c, fill) => { const p = new Path2D(d); g.lineCap = g.lineJoin = 'round'; if (fill) { g.fillStyle = fill; g.fill(p); } if (w) { g.lineWidth = w; g.strokeStyle = c || INK; g.stroke(p); } };
let face = { x: 0, y: 0, joy: 0, blink: 2, ouch: 0 };

function eye(x, y, r) {
  if (face.ouch > 0) { const s = x < 0 ? 1 : -1; curve(`M${x - s * r} ${y - r * .8}L${x + s * r * .7} ${y}L${x - s * r} ${y + r * .8}`, 6); return; }   // ＞＜
  if (face.joy > .5) { curve(`M${x - r} ${y + 4}Q${x} ${y - r * 1.3} ${x + r} ${y + 4}`, 6); return; }   // にっこり
  if (face.blink < .12) { curve(`M${x - r} ${y}Q${x} ${y + 5} ${x + r} ${y}`, 5); return; }
  oval(x, y, r, r * 1.2, '#fff', 4); oval(x + face.x * r * .34, y + face.y * r * .4, r * .6, r * .72, INK); oval(x + face.x * r * .34 - r * .2, y + face.y * r * .4 - r * .28, r * .2, r * .22, '#fff');
}
function body(mini) {
  curve('M-24 80V160H24V80Z', 5, INK, who.skin); curve('M-22 96Q0 116 22 96V84H-22Z', 0, 0, 'rgba(150,60,40,.22)');
  if (mini) { oval(-48, 316, 34, 17, '#fff', 5); oval(48, 316, 34, 17, '#fff', 5); curve('M-30 134C-90 146-128 170-134 236L-140 300Q0 326 140 300L134 236C128 170 90 146 30 134Q0 162-30 134Z', 5, INK, who.cape); return; }
  curve('M-30 134C-90 150-142 166-156 236L-176 470H176L156 236C142 166 90 150 30 134Q0 162-30 134Z', 5, INK, who.cape);
  curve('M-92 196Q-104 300-112 460M92 196Q104 300 112 460M-34 210Q-38 320-40 460M34 210Q38 320 40 460', 5, 'rgba(255,255,255,.4)');
  curve('M-34 130Q0 160 34 130L40 144Q0 178-40 144Z', 4, INK, '#fff');
}
function head() {
  const joy = face.joy > .5, id = who.id, sk = who.skin;
  if (id !== 'lion' && id !== 'dog') {
    oval(-93, 6, 15, 21, sk, 5); oval(93, 6, 15, 21, sk, 5);
    curve('M-94-20C-94-84-56-114 0-114S94-84 94-20C94 50 50 98 0 98S-94 50-94-20Z', 5, INK, sk);
    oval(-58, 34, 18, 11, 'rgba(255,110,110,.38)'); oval(58, 34, 18, 11, 'rgba(255,110,110,.38)');
    eye(-37, 4, 13); eye(37, 4, 13);
    if (id !== 'mayor') {
      if (!joy && id !== 'cop' && id !== 'baker') curve('M-51-6L-59-13M51-6L59-13', 5);
      if (id === 'cop' || id === 'baker') curve('M-52-26Q-38-34-24-28M52-26Q38-34 24-28', 8, who.hair[3]);
      if (id === 'baaba') { oval(-37, 4, 24, 24, 0, 5); oval(37, 4, 24, 24, 0, 5); curve('M-13 2Q0-5 13 2', 5); curve('M-66 46Q-60 54-62 62M66 46Q60 54 62 62', 4, '#d99a80'); }
      if (id === 'teach') { box(-63, -18, 50, 42, 10, 0, 6); box(13, -18, 50, 42, 10, 0, 6); curve('M-13 0H13', 6); }
      if (id === 'cop' || id === 'baker') oval(0, 27, 14, 11, who.nose, 4); else curve('M-4 26Q0 31 5 26', 4);
      if (id === 'cop' || id === 'baker') curve(joy ? 'M-20 58Q0 62 20 58Q16 84 0 84T-20 58Z' : 'M-10 64Q0 72 10 64', 5, INK, joy ? '#d8405f' : null); else curve(joy ? 'M-22 46Q0 52 22 46Q18 76 0 76T-22 46Z' : 'M-13 52Q0 64 13 52', 5, INK, joy ? '#d8405f' : null);
    } else {
      curve(joy ? 'M-54-32Q-38-46-22-34M54-32Q38-46 22-34' : 'M-54-24Q-38-34-22-26M54-24Q38-34 22-26', 9, who.hair[3]);
      oval(0, 24, 15, 12, '#ee9f7b', 4); if (joy) curve('M-20 56Q0 60 20 56Q16 80 0 80T-20 56Z', 4, INK, '#d8405f'); else curve('M-10 60Q0 68 10 60', 5);
      curve('M-44-78Q-26-94-4-96', 8, 'rgba(255,255,255,.65)');
    }
  } else if (id === 'lion') {
    for (const s of [-1, 1]) { oval(s * 74, -74, 24, 24, sk, 5); oval(s * 74, -72, 12, 12, '#f0907a'); }
    oval(0, 0, 97, 94, sk, 5);
    eye(-38, -12, 13); eye(38, -12, 13); oval(-19, 40, 27, 22, '#fff1d2', 4); oval(19, 40, 27, 22, '#fff1d2', 4);
    if (joy) curve('M-18 58Q0 64 18 58Q14 84 0 84T-18 58Z', 4, INK, '#d8405f'); else oval(0, 62, 10, 7, '#d8405f', 4);
    curve('M-17 14H17Q14 30 0 34Q-14 30-17 14Z', 4, INK, '#8c4327'); for (const s of [-1, 1]) for (const y of [36, 45]) oval(s * 26, y, 2.5, 2.5, INK);
  } else {
    oval(0, 0, 90, 92, sk, 5); oval(40, -8, 27, 31, '#d9a878');
    eye(-36, -6, 13); eye(36, -6, 13); oval(0, 38, 37, 28, '#fff', 4);
    curve('M0 34V44M-16 44Q-8 56 0 44Q8 56 16 44', 5); curve(joy ? 'M-11 52Q0 60 11 52V72Q0 86-11 72Z' : 'M-7 53Q0 58 7 53V62Q0 70-7 62Z', 4, INK, '#ff7f93');
    oval(0, 24, 16, 11, INK); oval(-5, 20, 5, 3, '#fff');
  }
}
const HUMAN = p => p.cut === 'long' || p.cut === 'bob';
function hat() {                               // 髪の上にのるもの
  if (who.id === 'cop') { curve('M-104-52C-140-120-90-172 0-172S140-120 104-52Q0-84-104-52Z', 5, INK, '#3c62b8'); curve('M-104-54Q0-86 104-54L98-34Q0-66-98-34Z', 5, INK, '#24356e'); curve('M-78-42Q0-68 78-42Q66-20 0-26T-78-42Z', 5, INK, '#1c2647'); curve('M0-146L7-131 23-129 11-118 14-102 0-110-14-102-11-118-23-129-7-131Z', 4, INK, '#ffd84a'); }
  if (who.id === 'baker') { curve('M-84-84C-140-92-134-168-78-160C-62-204 62-204 78-160C134-168 140-92 84-84Z', 5, INK, '#fff'); curve('M-36-150Q-30-130-32-104M36-150Q30-130 32-104', 4, '#d8d2e2'); curve('M-92-92Q0-118 92-92L94-46Q0-76-94-46Z', 5, INK, '#fff'); }
  if (who.id === 'hana') { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - .3; oval(66 + cos(a) * 15, -98 + sin(a) * 15, 11, 11, '#fff', 4); } oval(66, -98, 10, 10, '#ffd84a', 4); }
  if (who.id === 'mayor') { curve('M-2 146L-40 126V170ZM2 146L40 126V170Z', 5, INK, '#e84a4a'); oval(0, 147, 10, 11, '#ffd84a', 4); }
}
// mini: 町に立っている小さい人  bald: ハゲにされた人
function person(mini, bald) {
  const bob = mode === 'end' && !calm && !eat ? abs(sin(time * 7)) * -9 : 0, girl = HUMAN(who) && !bald, v = girl ? progress() : 0;
  g.save();
  g.translate(0, bob);
  // 髪のうしろの地の色（すきまが見えないように）
  if (girl) { const y = mix(who.cut === 'bob' ? 84 : 140, 62, v); curve(`M-88-40C-90-130 90-130 88-40L90 ${y - 24}Q88 ${y} 62 ${y}H-62Q-88 ${y}-90 ${y - 24}Z`, 5, who.hair[3], who.hair[2]); }
  if (!bald) for (const k of locks) if (k.back) drawLock(k);
  g.translate(0, -bob); body(mini); g.translate(0, bob); head();
  if (girl) curve('M-94-24C-98-90-58-121 0-121S98-90 94-24C84-52 66-70 30-78Q0-82-30-78C-66-70-84-52-94-24Z', 5, who.hair[3], who.hair[2]);
  if (!bald) for (const k of locks) if (!k.back) drawLock(k);
  if (bald) curve('M-52-70Q-34-94-8-98', 9, 'rgba(255,255,255,.75)'); else hat();
  drawNose();
  g.restore();
}

// ================= 鼻ビヨーン =================
// x,y: 鼻の先がどれだけ のびたか  hx,hy: そこで落ち着く場所
let nose, eat = 0;
const newNose = () => ({ x: 0, y: 0, vx: 0, vy: 0, hx: 0, hy: 0, on: false, cut: false, fur: false, snip: 0, fly: 0 });
const noseAt = () => [0, who.id === 'lion' ? 22 : 26];
function furBall(x, y, r) {                    // 牛のモコモコ
  for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; oval(x + cos(a) * r * .72, y + sin(a) * r * .72, r * .42, r * .42, k ? '#fff' : INK, k ? 0 : 6); }
  oval(x, y, r * .8, r * .8, '#fff'); const m = '#3b3440';   // 牛のもよう
  oval(x - r * .52, y - r * .5, r * .42, r * .3, m, 0, -.7); oval(x - r * .3, y - r * .3, r * .24, r * .2, m); oval(x + r * .62, y + r * .34, r * .25, r * .36, m, 0, .5); oval(x + r * .3, y - r * .62, r * .13, r * .1, m); oval(x - r * .2, y + r * .62, r * .2, r * .13, m);
}
function tube(x0, y0, x1, y1, c) {
  const l = hypot(x1 - x0, y1 - y0), w = max(15, 27 - l * .045), p = `M${x0} ${y0}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 + l * .13} ${x1} ${y1}`;
  curve(p, w + 9); oval(x1, y1, 19, 17, c, 5); curve(p, w, c); oval(x1, y1, 16.5, 14.5, c); curve(p, w * .18, 'rgba(255,255,255,.5)'); oval(x1 - 5, y1 - 6, 5, 4, 'rgba(255,255,255,.75)');
}
function drawNose() {
  const n = nose, [ax, ay] = noseAt(); if (!n.on) return;
  tube(ax, ay, ax + n.x, ay + n.y, who.nose);
  if (n.cut) { g.save(); g.translate(ax + n.x * .3, ay + n.y * .3 - 2); g.rotate(-.35); box(-19, -7, 38, 14, 6, '#ffe2a8', 4); box(-6, -5, 12, 10, 2, '#fff'); g.restore(); }   // ばんそうこう
  if (n.fur) furBall(ax + n.x, ay + n.y, 30);
}
function scissors(x, y, a, open) {
  g.save(); g.translate(x, y); g.rotate(a); 
  for (const s of [-1, 1]) { g.save(); g.rotate(s * open); g.scale(1, s); curve('M-14-8L96-3Q106 3 94 7L-14 9Z', 5, INK, '#e3eaf2'); oval(-52, 14, 30, 21, 0, 21); g.lineWidth = 11; g.strokeStyle = '#e8467c'; g.stroke(); g.restore(); }
  oval(0, 0, 6, 6, '#ffd84a', 4); g.restore();
}
function noseStep(dt) {
  const n = nose; if (!n.on) return;
  if (n.pull) { n.x = n.px + ptr.x - n.sx; n.y = n.py + ptr.y - n.sy; n.vx = n.vy = 0; }
  else { n.vx += ((n.hx - n.x) * 190 - n.vx * 7) * dt; n.vy += ((n.hy - n.y) * 190 - n.vy * 7) * dt; n.x += n.vx * dt; n.y += n.vy * dt; }
  const l = hypot(n.x, n.y);
  if (mode === 'nose') {
    if (n.pull && abs(l - (n.beep || 0)) > 14) { n.beep = l; sound.biyo(lim(l / 220)); }
    if (n.pull) say(l < 25 ? '鼻を引っぱって！' : l < NOSE[0] ? 'もっとビヨーン！' : 'ちょうどいい！');
    if (n.pull && l > NOSE[1]) { n.pull = false; ptr.on = false; n.hx = n.x; n.hy = n.y; say('長すぎ〜！'); voice('nagai'); act('ハサミで切る'); show('cut'); }
  }
  if (n.snip) {                                // チョキン
    const o = n.snip; n.snip += dt;
    if (o < .42 && n.snip >= .42) {
      const [ax, ay] = noseAt(); sound.snip(); face.ouch = 1.1;
      bits.push({ k: 'n', x: ax + n.x * .65, y: ay + n.y * .65, vx: n.x < 0 ? -140 : 140, vy: -330, t: 0, life: 1.6, r: l * .3, c: who.nose, a: Math.atan2(n.y, n.x) });
      const q = 40 / l; n.x *= q; n.y *= q; n.hx = n.x; n.hy = n.y; n.vx = n.vy = 0; n.cut = true; say('いてっ！'); voice('ita');
    }
    if (n.snip > 1.5) { n.snip = 0; furTime(); }
  }
  if (n.fly) { n.fly += dt; if (n.fly > .45 && !n.fur) { n.fur = true; n.vy = 260; say('モコモコ〜！'); sound.moo(); setTimeout(() => voice('moko'), 350); for (let i = 0; i < 9; i++) spark(n.x, n.y + 26); } if (n.fly > 1.9) { n.fly = 0; finale(); } }
}
function furTime() { say('鼻の先に、牛のモコモコをつけて！'); act('モコモコをつける'); show('fur'); }

// ================= パン屋さんコーナー（ちょっとだけ） =================
const PAN = ['メロンパン', 'あんパン', 'クロワッサン'];
function bread(i, x, y, z) {
  g.save(); g.translate(x, y); g.scale(z, z);
  if (i === 0) { oval(0, 0, 42, 34, '#f8dc7c', 5); curve('M-24-24L10 30M-4-31L30 20M24-24L-10 30M4-31L-30 20', 4, '#d9a63c'); }
  if (i === 1) { oval(0, 0, 42, 32, '#d98a3e', 5); oval(-10, -11, 20, 9, '#eeb068', 0, -.3); for (const p of [[-6, 2], [4, -4], [8, 5], [0, 10]]) oval(p[0], p[1], 2.6, 2, '#fff0c9'); }
  if (i === 2) { curve('M-46 18Q-40-32 0-32T46 18Q30 24 24 8Q0-10-24 8Q-30 24-46 18Z', 5, INK, '#eda84a'); curve('M-26-20Q-22-4-24 6M-9-31Q-7-14-9-3M9-31Q7-14 9-3M26-20Q22-4 24 6', 4, '#b8691f'); }
  g.restore();
}

// ================= 部屋（大きさが変わったときだけ かく） =================
let W = 0, H = 0, dpr = 1, S = 1, CX = 0, CY = 0, time = 0, mode = 'title', iron = 1;
const room = document.createElement('canvas');
function drawRoom() {
  if (inTown()) return drawStreet();
  room.width = cv.width; room.height = cv.height; const o = g; g = room.getContext('2d'); g.scale(dpr, dpr);
  g.fillStyle = who.wall[0]; g.fillRect(0, 0, W, H); g.fillStyle = who.wall[1]; for (let x = CX % 68 - 68; x < W; x += 68) g.fillRect(x, 0, 34, H);
  g.translate(CX, CY); g.scale(S, S);
  // 台とびん
  const low = 262, end = max(W, H) / S; box(-end, low, end * 2, 24, 0, '#f3b877', 5); g.fillStyle = '#b9743f'; g.fillRect(-end, low + 26, end * 2, end);
  const bottle = (x, w, h, c, t) => { box(x - w * .2, low - h - 18, w * .4, 22, 4, '#fff', 4); box(x - w / 2, low - h, w, h - 2, 10, c, 5); box(x - w / 2 + 5, low - h * .7, w - 10, h * .36, 3, t); };
  bottle(-224, 44, 92, '#ff8fa8', '#fff'); bottle(-276, 38, 70, '#ffd84a', '#fff'); bottle(230, 46, 82, '#63b7ec', '#fff'); bottle(284, 40, 104, '#8bd17c', '#fff');
  // 鏡と電球
  oval(0, 6, 203, 226, '#e8467c', 5); oval(0, 6, 180, 203, '#eafaff', 5);
  g.save(); g.beginPath(); g.ellipse(0, 6, 177, 200, 0, 0, TAU); g.clip(); g.fillStyle = '#d2f0fb'; g.beginPath(); g.moveTo(-190, 80); g.lineTo(60, -220); g.lineTo(130, -220); g.lineTo(-190, 170); g.fill(); g.restore();
  for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + .17; oval(cos(a) * 191.5, 6 + sin(a) * 214.5, 9, 9, '#fff3a8', 3); }
  g = o;
}
function size() {
  dpr = min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr;
  const wide = W / H > 1.1, top = mode === 'title' && !wide ? min(16 * W / 100, 9.5 * H / 100, 104) * 2.2 + H * .05 : 62, bot = wide ? 0 : mode === 'title' ? 190 : mode === 'end' ? 190 : 112;
  S = min(W / 410, (H - top - bot) / (mode === 'title' || mode === 'end' ? 430 : 460), 2.2); CX = W / 2; CY = top + (H - top - bot) * .47; drawRoom();
}

// ================= 湯気、キラキラ、アイロン =================
let bits = [];
const spark = (x, y, big) => bits.push({ k: 's', x, y, vx: rnd(-120, 120) * (big ? 2.2 : 1), vy: rnd(-190, 20) * (big ? 1.8 : 1), t: 0, life: rnd(.5, .9) * (big ? 1.9 : 1), r: rnd(6, 13), c: ['#ffd84a', '#fff', '#ff8fb3', '#7fdcff'][floor(random() * 4)] });
const steam = (x, y) => bits.push({ k: 'm', x: x + rnd(-24, 24), y: y - 20, vx: rnd(-16, 16), vy: rnd(-110, -60), t: 0, life: rnd(.5, .9), r: rnd(9, 17) });
function drawBits(dt) {
  bits = bits.filter(b => (b.t += dt) < b.life).slice(-160);
  for (const b of bits) {
    b.x += b.vx * dt; b.y += b.vy * dt; const u = b.t / b.life;
    if (b.k === 'm') { g.globalAlpha = .75 * (1 - u); oval(b.x, b.y, b.r * (.6 + u), b.r * (.6 + u), '#fff'); }
    else if (b.k === 'n') { b.vy += 700 * dt; g.save(); g.translate(b.x, b.y); g.rotate(b.a + b.t * 9); tube(-b.r, 0, b.r, 0, b.c); g.restore(); }
    else if (b.k === 'w') { b.vy += 900 * dt; g.globalAlpha = lim((1 - u) * 2); oval(b.x, b.y, b.r * .8, b.r, '#5cc4f5', 3); }
    else { b.vy += 330 * dt; g.globalAlpha = lim((1 - u) * 3); const r = b.r * (1 - u * .4), q = r * .28; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4 + b.t * 3, l = i % 2 ? q : r; g.lineTo(b.x + cos(a) * l, b.y + sin(a) * l); } g.closePath(); g.lineWidth = 4; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(); g.fillStyle = b.c; g.fill(); }
  }
  g.globalAlpha = 1;
}
function drawIron(x, y, hot) {
  const b = IRONS[iron].bar; g.save(); g.translate(x, y); g.rotate(-.3); if (hot && !calm) g.translate(rnd(-1, 1), rnd(-1, 1));
  curve('M0 150C10 210 60 210 70 420', 11, INK); curve('M0 150C10 210 60 210 70 420', 5, '#7b6c86');       // コード
  box(-6, -56, 12, 14, 5, '#40263a', 4);
  box(-b / 2, -46, b, 92, 7, hot ? '#ffb08a' : '#dfe6ee', 5); box(-b / 2 + 4, -40, max(2, b * .2), 80, 3, '#fff');  // 熱いところ
  box(b / 2 - 3, -38, 9, 82, 4, '#aab5c4', 4);                                                                     // はさむところ
  box(-17, 44, 34, 110, 15, '#e8467c', 5); box(-10, 52, 6, 80, 3, '#ff9dbd'); oval(6, 70, 5, 5, hot ? '#ffd84a' : '#fff', 3);
  g.restore();
}

// ================= すすめる =================
const ptr = { on: false, x: 0, y: 60, px: 0, py: 60 };
const spot = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left - CX) / S - 6, (e.clientY - r.top - CY) / S - 26]; };   // 指でかくれないように 少し上
let full = false, last = 0, puffT = 0, shown = -1, snack = null;
const roomLike = () => mode !== 'title' && !inTown();
function say(t) { const e = $('say'); if (e.textContent !== t) e.textContent = t; e.hidden = !t; }
function act(t) { $('act').textContent = t; }
function frame(now) {
  const dt = min(.04, (now - last) / 1000 || 0); last = now; time += dt;
  if (inTown()) { townStep(dt); drawTown(dt); requestAnimationFrame(frame); return; }
  let touch = 0;
  if (mode === 'play' && ptr.on) {
    // 速くなでても とびとびにならないように、通った道を細かく分けて当てる
    const mx = ptr.x - ptr.px, my = ptr.y - ptr.py, d = hypot(mx, my), n = min(12, 1 + floor(d / 20));
    for (let i = 1; i <= n; i++) touch += press(mix(ptr.px, ptr.x, i / n), mix(ptr.py, ptr.y, i / n), dt * HEAT / n + d / n * RUB, mx / n, my / n);
    if (touch && (puffT -= dt) < 0) { puffT = .045; steam(ptr.x, ptr.y); }
  }
  ptr.px = ptr.x; ptr.py = ptr.y;
  if (siz) siz.gain.setTargetAtTime(touch ? .16 : 0, ac.currentTime, .04);
  // 完成したら、残りも するっと仕上げる
  if (roomLike() && mode !== 'play') for (const k of locks) k.pts.forEach(p => { if (p.c < 1) { if (!p.c) shape(p, k.pts.find(v => v.c > .5) || IRONS[iron]); p.c = min(1, p.c + dt * 2); } });
  settle(dt); noseStep(dt);
  if (snack) { snack.t += dt; if (snack.t > .4 && !eat) { eat = .75; sound.munch(); } if (eat && (eat -= dt) <= 0) { eat = 0; snack = null; voice('pan'); for (let i = 0; i < 8; i++) spark(rnd(-30, 30), 60); } }
  const v = progress(), pc = min(100, floor(v / FINISH * 100));
  if (mode === 'play') {
    if (pc !== shown) { shown = pc; $('meter').firstElementChild.style.transform = `scaleX(${pc / 100})`; $('meter').lastElementChild.textContent = `${save.i + 1}人目 ${pc}%`; }
    if (v >= FINISH && !full) finish();
  }
  // 顔：目がアイロンを追いかける
  if ((face.blink -= dt) < 0) face.blink = rnd(1.5, 4); face.ouch -= dt;
  const look = mode === 'play' && ptr.on ? [ptr.x / 120, ptr.y / 120] : nose.on ? [nose.x / 90, nose.y / 90] : [sin(time * .8) * .5, 0];
  face.x += (lim(look[0], -1, 1) - face.x) * min(1, dt * 10); face.y += (lim(look[1], -1, 1) - face.y) * min(1, dt * 10); face.joy = mode === 'end' || (mode === 'fur' && nose.fur) ? 1 : 0;
  if (mode === 'end' && random() < dt * 9) spark(rnd(-170, 170), rnd(-190, 60));

  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(room, 0, 0);
  g.setTransform(S * dpr, 0, 0, S * dpr, CX * dpr, CY * dpr);
  person();
  const [ax, ay] = noseAt();
  if (mode === 'cut') { const n = nose, t = n.snip, a = Math.atan2(n.y, n.x), side = n.x < 0 ? 1 : -1, k = n.cut ? 40 : 60, px = ax + cos(a) * k, py = ay + sin(a) * k, q = a + side * PI / 2, o = t ? (t < .42 ? .55 * (1 - t / .42) : .1) : .5 + sin(time * 9) * .07; if (t < .9) scissors(px - cos(q) * 62, py - sin(q) * 62, q, o); }
  if (mode === 'nose' && !nose.pull && !calm) { const u = time * 1.1 % 1; g.globalAlpha = 1 - u * u; curve(`M${26 + u * 70} ${ay}h34m-13-13l14 13-14 13`, 17); curve(`M${26 + u * 70} ${ay}h34m-13-13l14 13-14 13`, 8, '#ffd84a'); g.globalAlpha = 1; }
  if (mode === 'fur' && !nose.fur) { const u = nose.fly ? lim(nose.fly / .45) : 0; furBall(mix(120, ax + nose.x, u), mix(215 + sin(time * 5) * 6, ay + nose.y, u) - sin(u * PI) * 60, 34); }
  if (snack) { const u = lim(snack.t / .4), bite = eat ? eat / .75 : 1; bread(snack.i, mix(0, 0, u), mix(330, 62, u) - sin(u * PI) * 50, max(.05, bite) * .95); }
  drawBits(dt);
  if (mode === 'play') drawIron(ptr.x, ptr.y, touch > 0);
  requestAnimationFrame(frame);
}
function show(m) { mode = m; stage.className = m; ptr.on = false; size(); }
const shape = (p, I) => { p.amp = I.amp; p.turn = I.turn; p.puff = I.puff; p.up = I.up; };
// save.i 人目のお客さんが すわる
function start() {
  audioOn();
  if (!save.i) { save.styles = []; save.ask = [floor(rnd(0, 2)), floor(rnd(2, 5)), floor(rnd(5, 8))]; }   // 鼻を頼む人は 8人のうち3人
  store(); sit(PEOPLE[save.i]); full = false; shown = -1; chimes = 0; bits = []; snack = null; eat = 0; $('done').hidden = true; say('');
  ptr.x = ptr.px = 110; ptr.y = ptr.py = 120; show('play'); sound.hello();
}
function styleNow() { const n = [0, 0, 0]; for (const k of locks) for (const p of k.pts) n[p.iron]++; const t = n.indexOf(max(...n)); return n[t] / (n[0] + n[1] + n[2]) > .75 ? t : 3; }
function finish() {                            // 髪ができた
  full = true; $('done').hidden = false; sound.win(); save.styles[save.i] = styleNow(); store();
  for (let i = 0; i < 50; i++) spark(rnd(-60, 60), rnd(-120, 40), true);
  for (const k of locks) for (const p of k.pts) { p.vy -= rnd(200, 420); p.vx += rnd(-160, 160); }
  if (save.ask.includes(save.i) && !nose.on) { nose.on = true; say('鼻をビヨーンってしてください！'); show('nose'); setTimeout(() => voice('hana'), 350); }
  else finale();
}
function finale() {                            // できあがりの画面。パンも買える
  const k = save.styles[save.i]; say(''); $('word').textContent = k < 3 ? IRONS[k].style : 'ミックスパーマ';
  for (const b of $('pan').children) b.disabled = false;
  $('more').textContent = 'もっとやる'; $('next').textContent = save.i < PEOPLE.length - 1 ? '次のお客さん' : '町へ行く'; show('end'); setTimeout(() => mode === 'end' && voice('s' + k), nose.on ? 100 : 500);
}
function home() {
  sit(PEOPLE[0]); bits = []; say(''); snack = null; eat = 0;
  for (const k of locks) if (k.path[40][0] > 0) k.pts.forEach(p => { shape(p, IRONS[1]); p.c = 1; });   // タイトルでは、半分だけパーマ
  $('go').textContent = save.i ? `つづきから（${save.i + 1}人目）` : 'はじめる'; $('reset').hidden = !save.i; $('boss').hidden = !save.clear; show('title');
}

// ================= 町。ハゲのおじさんが来る =================
let town = null;
function inTown() { return mode === 'town' || mode === 'win'; }
// 町に立つ小さい絵を、パーマとハゲの2まいずつ作る
function portrait(p, k, bald) {
  const c = document.createElement('canvas'), z = 1.1; c.width = 410 * z; c.height = 580 * z; const o = g; g = c.getContext('2d'); g.scale(z, z); g.translate(205, 238);
  sit(p); locks.forEach((l, i) => l.pts.forEach(q => { shape(q, IRONS[k < 3 ? k : i % 3]); q.c = 1; })); settle(0); face.joy = bald ? 0 : 1; person(true, bald); g = o; return c;
}
function goTown(again) {                       // again: タイトルから、おじさんだけ もう1回
 
  audioOn(); bits = []; say('町のみんなが、パーマになった！'); show('town'); sound.win(); voice('all');
  town = { again, ph: 'cheer', t: 0, hits: 0, x: 0, y: 0, pour: 0, aim: 0, hold: 0, bald: [], pop: [], ppl: PEOPLE.map((p, i) => { const k = save.styles[i] ?? i % 3; return [portrait(p, k, false), portrait(p, k, true)]; }) };
  [town.x, town.y] = gate(); $('act').textContent = '水をぶっかける！'; $('act').disabled = true;
}
const wideT = () => W / H > 1.1, gate = () => [W + 90, H * (wideT() ? .92 : .8)];
function place(i) {                            // i 番目の人の [まん中x, 足もとy, はば]
  const n = wideT() ? 8 : 4, w = min(W / n, H * .3), r = floor(i / n), c = i % n;
  return [W / 2 + (c - (n - 1) / 2) * w, wideT() ? H * .74 : H * (.44 + r * .225), w * 1.22];
}
const bossZ = () => min(H * .3, W * .55) / 330;
function drawStreet() {
  room.width = cv.width; room.height = cv.height; const o = g; g = room.getContext('2d'); g.scale(dpr, dpr);
  const y = wideT() ? H * .5 : H * .33, u = min(W / 390, 1.6) * (wideT() ? .8 : 1); g.fillStyle = '#8fd8f7'; g.fillRect(0, 0, W, H);
  for (const [x, h] of [[.14, .1], [.8, .15], [.5, .06]]) { for (const q of [-24, 0, 24]) oval(W * x + q * u, H * h + 40, 24 * u, (q ? 14 : 20) * u, '#fff'); }
  const C = ['#ff9f8a', '#ffd36b', '#9ad9a0', '#c7aef0', '#7cc4ef'], hw = 92 * u, n = Math.ceil(W / hw) + 1;
  for (let i = 0; i < n; i++) { const x = W / 2 + (i - n / 2) * hw, h = (96 + i * 37 % 40) * u; box(x + 3, y - h, hw - 6, h + 9, 4, C[i % 5], 4); curve(`M${x - 4} ${y - h}L${x + hw / 2} ${y - h - 34 * u}L${x + hw + 4} ${y - h}Z`, 4, INK, i % 2 ? '#e8467c' : '#4a78c8'); for (const q of [.27, .73]) box(x + hw * q - 11 * u, y - h + 16 * u, 22 * u, 24 * u, 4, '#e9fbff', 4); }
  g.fillStyle = '#8bd07a'; g.fillRect(0, y, W, H); g.fillStyle = INK; g.fillRect(0, y - 2, W, 4);
  const p = wideT() ? H * .8 : H * .72; g.fillStyle = '#f3ddb0'; g.fillRect(0, p, W, H); g.fillStyle = '#d9bd86'; g.fillRect(0, p, W, 5);
  g = o;
}
function boss(b) {                             // ハゲのおじさん。(0,0) が足もと
  const mad = b.ph === 'angry' || b.ph === 'leave', cold = b.ph === 'cold', walk = b.ph === 'come' || b.ph === 'leave' ? sin(b.t * 13) : 0, skin = mad ? '#ff9a83' : cold ? '#bfdcf5' : '#ffcfa6', sh = cold && !calm ? sin(b.t * 70) * 4 : 0;
  g.save(); if (b.ph === 'leave') g.scale(-1, 1); g.translate(sh, -abs(walk) * 9);
  for (const s of [-1, 1]) { const l = s * walk * 13; curve(`M${s * 30} -70L${s * 32 + l} -14`, 38); curve(`M${s * 30} -70L${s * 32 + l} -14`, 28, '#5a78b8'); oval(s * 32 + l - 8, -8, 28, 13, '#8a4b2a', 5); }
  curve('M44-150Q86-130 78-86', 34); curve('M44-150Q86-130 78-86', 24, '#fff'); oval(77, -80, 15, 15, skin, 5);
  curve('M-58-170Q-84-60-52-56H52Q84-60 58-170Z', 5, INK, '#fff'); curve('M-72-112Q0-96 72-112L70-74Q0-60-70-74Z', 5, INK, '#e8a23c');   // はらまき
  const bz = b.ph === 'shave' && !calm ? sin(b.t * 60) * 3 : 0, up = b.ph === 'shave' || b.ph === 'come' ? -40 : 0;                         // バリカンの手
  curve(`M-46-150Q-90-140-100 ${-120 + up}`, 34); curve(`M-46-150Q-90-140-100 ${-120 + up}`, 24, '#fff');
  g.save(); g.translate(-106 + bz, -122 + up); g.rotate(-.3); box(-13, -54, 26, 66, 9, '#3f4a63', 5); box(-17, -68, 34, 18, 4, '#dfe6ee', 5); curve('M-10-68v-7M-3-68v-7M4-68v-7M11-68v-7', 4); g.restore(); oval(-104, -112 + up, 15, 14, skin, 5);
  // 顔
  oval(-70, -226, 13, 18, skin, 5); oval(70, -226, 13, 18, skin, 5); curve('M-70-232C-72-300-42-332 0-332S72-300 70-232C70-176 40-158 0-158S-70-176-70-232Z', 5, INK, skin);
  if (!cold) curve('M-40-292Q-26-316-4-318', 10, 'rgba(255,255,255,.9)'); else oval(0, -330, 52, 13, '#5cc4f5', 4);
  if (cold) { for (const s of [-1, 1]) curve(`M${s * 38}-250L${s * 18}-240L${s * 38}-230`, 6); oval(0, -182, 20, 13, '#7b2b3c', 5); curve('M-16-186h32', 5, '#fff'); }
  else { for (const s of [-1, 1]) { oval(s * 27, -236, 11, 13, '#fff', 4); oval(s * 24 - 2, -234, 5, 7, INK); } curve('M-46-266L-12-250M46-266L12-250', 11); if (mad) curve('M-22-172Q0-194 22-172', 6); else curve('M-24-184H24Q18-162 0-162T-24-184Z', 5, INK, '#fff'); }
  oval(0, -216, 15, 12, mad ? '#ff6f61' : '#f3a27e', 4); curve('M0-203Q-22-212-40-194Q-20-190 0-197Q20-190 40-194Q22-212 0-203Z', 4, INK, '#4a4152');
  if (mad) curve('M46-306l0 12 12 0M64-312l0 12-12 0M46-280l0-10M66-294l0 12', 5, '#d8203a');
  g.restore();
}
function bucket(x, y, a) {
  g.save(); g.translate(x, y); g.rotate(a); curve('M-34-28Q0-74 34-28', 5); curve('M-36-28H36L27 34H-27Z', 5, INK, '#4f8fe0'); oval(0, -28, 36, 9, '#a5e3ff', 5); g.restore();
}
function splash() {                            // 水をぶっかける
  const b = town; if (!b || mode !== 'town' || b.pour || !['come', 'shave'].includes(b.ph) || b.x > W - 10) return;
  b.pour = .001; $('act').disabled = true;
}
function townStep(dt) {
  const b = town, go = p => { b.ph = p; b.t = 0; }; b.t += dt; b.pop = b.pop.map(v => max(0, v - dt * 3));
  if (mode === 'win') { if (random() < dt * 9) spark(rnd(0, W), rnd(60, H * .6)); return; }
  const z = bossZ();
  if (b.pour) {                                // バケツがかたむいて ザバー
    const o = b.pour; b.pour += dt;
    if (o < .22 && b.pour >= .22) { sound.water(); for (let i = 0; i < 34; i++) bits.push({ k: 'w', x: b.x + rnd(-40, 40) * z, y: b.y - 420 * z + rnd(-50, 10) * z, vx: rnd(-50, 50), vy: rnd(120, 420), t: 0, life: rnd(.5, .9), r: rnd(4, 9) }); }
    if (o < .42 && b.pour >= .42) {
      b.hits++; go('cold'); say('つめてっ！'); voice('tsume');
      for (let i = 0; i < 26; i++) bits.push({ k: 'w', x: b.x, y: b.y - 330 * z, vx: rnd(-240, 240), vy: rnd(-300, 20), t: 0, life: rnd(.4, .8), r: rnd(3, 8) });
    }
    if (b.pour > .8) b.pour = 0;
  }
  if (b.ph === 'cheer' && b.t > 2.4) { say('みんなハゲにしてやる〜！'); voice('kuru'); aim(); go('come'); }
  else if (b.ph === 'come') {
    const [tx, ty, w] = place(b.aim), gx = min(W - 60 * z, tx + w * .5 + 60 * z), gy = min(H * .86, ty + 12), left = max(dt, WALK - b.t); 
    b.x += (gx - b.x) * dt / left; b.y += (gy - b.y) * dt / left; if (!b.pour) $('act').disabled = b.x > W - 10;
    if (b.t >= WALK && !b.pour) { go('shave'); say('ジョリジョリ〜！'); sound.buzz(); voice('jori'); }
  } else if (b.ph === 'shave' && b.t > .95) { b.bald[b.aim] = true; b.pop[b.aim] = 1; if (aim()) say('次はだれだ〜！'); else say('全員ハゲだ〜！'); go('come'); }
  else if (b.ph === 'cold') { const [ex] = gate(); b.x += (min(ex - 150 * z, b.x + 200) - b.x) * min(1, dt * 1.5); if (b.t > 1.15) { if (b.hits >= SPLASH) { go('angry'); say('もう怒った！プンプン！'); voice('pun'); } else { say(['まだまだ〜！', 'まけないぞ〜！'][b.hits - 1] || 'まだまだ〜！'); aim(); go('come'); } } }
  else if (b.ph === 'angry') { if (random() < dt * 14) bits.push({ k: 'm', x: b.x + rnd(-50, 50) * z, y: b.y - 340 * z, vx: rnd(-60, 60), vy: -90, t: 0, life: .6, r: 9 }); if (b.t > 2) { go('leave'); b.step = 0; say('プンプン！'); } }
  else if (b.ph === 'leave') {
    b.x += dt * W * .3; if ((b.step -= dt) < 0) { b.step = .24; sound.stomp(); bits.push({ k: 'm', x: b.x, y: b.y - 330 * z, vx: -40, vy: -80, t: 0, life: .7, r: 11 }); }
    if (b.x > W + 100) {                       // 帰った。ハゲにされた人も 髪がポンッともどる
      b.bald.forEach((v, i) => { if (v) { b.pop[i] = 1; const q = place(i); for (let j = 0; j < 8; j++) { spark(q[0], q[1] - q[2]); } } }); b.bald = [];
      if (!b.again) save.i = 0; save.clear = true; store(); say(''); $('word').textContent = 'パーマを守った！'; $('next').textContent = 'もう1回'; $('more').textContent = 'タイトルに戻る'; show('win'); sound.win(); voice('win');
    }
  }
}
function aim() { const b = town, l = PEOPLE.map((_, i) => i).filter(i => !b.bald[i]); if (l.length) b.aim = l[floor(random() * l.length)]; return l.length; }
function drawTown(dt) {
  const b = town; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(room, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const party = b.ph === 'cheer' || mode === 'win';
  b.ppl.forEach((c, i) => {
    const [x, y, w] = place(i), h = w * 580 / 410, near = !party && b.aim === i && (b.ph === 'come' && b.t > WALK * .5 || b.ph === 'shave'), p = b.pop[i] || 0;
    const jump = calm ? 0 : party ? abs(sin(time * 6 + i)) * 9 : 0, shake = near && !calm ? sin(time * 50) * 2.5 : 0;
    g.fillStyle = 'rgba(40,60,30,.25)'; g.beginPath(); g.ellipse(x, y, w * .34, w * .07, 0, 0, TAU); g.fill();
    g.save(); g.translate(x + shake, y - jump); g.scale(1 + p * .12, 1 - p * .12 + sin(p * PI) * .2); g.drawImage(c[b.bald[i] ? 1 : 0], -w / 2, -h * .985, w, h); g.restore();
  });
  if (mode !== 'win' && b.ph !== 'cheer') {
    const z = bossZ(); g.save(); g.translate(b.x, b.y); g.fillStyle = 'rgba(40,60,30,.25)'; g.beginPath(); g.ellipse(0, 0, 80 * z, 15 * z, 0, 0, TAU); g.fill(); g.scale(z, z); boss(b); g.restore();
    if (b.pour) { g.save(); g.translate(b.x, b.y - 430 * z); g.scale(z * 1.5, z * 1.5); bucket(0, 0, b.pour < .22 ? b.pour / .22 * 2.5 : 2.5); g.restore(); }
  }
  drawBits(dt);
}

// ================= そうさ =================
function act2() {                              // 下の大きいボタン（ハサミ、モコモコ、水）
  if (mode === 'cut' && !nose.snip && !nose.cut) { nose.snip = .001; say('チョキン！'); }
  else if (mode === 'fur' && !nose.fly) { nose.fly = .001; sound.pick(); }
  else splash();
}
cv.addEventListener('pointerdown', e => {
  if (mode === 'cut' || mode === 'fur' || mode === 'town') { act2(); return; }   // 画面のどこをタップしてもOK
  if (mode !== 'play' && mode !== 'nose' || ptr.on) return;
  e.preventDefault(); audioOn(); ptr.on = true; ptr.id = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  [ptr.x, ptr.y] = [ptr.px, ptr.py] = spot(e);
  if (mode === 'nose') Object.assign(nose, { pull: true, sx: ptr.x, sy: ptr.y, px: nose.x, py: nose.y });
});
cv.addEventListener('pointermove', e => { if (mode === 'play' && !ptr.on && e.pointerType === 'mouse' || ptr.on && e.pointerId === ptr.id) [ptr.x, ptr.y] = spot(e); });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(n, e => {
  if (e.pointerId !== ptr.id) return; ptr.on = false;
  if (mode === 'nose' && nose.pull) {          // はなした。長さがちょうどよければOK、短いと元にもどる
    nose.pull = false;
    if (hypot(nose.x, nose.y) >= NOSE[0]) { nose.hx = nose.x * .92; nose.hy = nose.y * .92; sound.boing(); voice('ii'); furTime(); }
    else { sound.boing(); say('もっとビヨーン！'); }
  }
});
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) { ptr.on = false; ac.suspend(); } else ac.resume(); });

IRONS.forEach((I, i) => {
  const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', i === iron);
  b.innerHTML = `<svg viewBox="0 0 78 38" aria-hidden="true"><path d="${I.icon}"/></svg>${I.name}`;
  b.onclick = () => { iron = i; sound.pick(); [...$('irons').children].forEach((c, j) => c.setAttribute('aria-pressed', j === i)); };
  $('irons').append(b);
});
PAN.forEach((n, i) => {                        // 売っているパン。1人に1個ずつ
  const b = document.createElement('button'), c = document.createElement('canvas'); b.type = 'button'; b.setAttribute('aria-label', n); c.width = c.height = 150; c.height = 120;
  g = c.getContext('2d'); g.translate(75, 60); bread(i, 0, 0, 1.45); g = ctx; b.append(c);
  b.onclick = () => { if (snack) return; b.disabled = true; snack = { i, t: 0 }; sound.coin(); }; $('pan').append(b);
});
$('home').onclick = () => { sound.pick(); home(); };
$('go').onclick = () => { start(); };
$('reset').onclick = () => { save.i = 0; start(); };
$('boss').onclick = () => goTown(true);
$('next').onclick = () => { if (mode === 'win') { start(); return; } save.i++; if (save.i < PEOPLE.length) start(); else { save.i = PEOPLE.length - 1; goTown(false); } };
$('more').onclick = () => { sound.pick(); if (mode === 'win') { home(); return; } snack = null; eat = 0; shown = -1; show('play'); };
$('done').onclick = () => { save.styles[save.i] = styleNow(); store(); sound.win(); finale(); };
$('act').onclick = act2;
$('mute').onclick = () => { mute = !mute; $('mute').setAttribute('aria-pressed', mute); if (out) out.gain.value = mute ? 0 : .7; };
new ResizeObserver(size).observe(cv);
home(); requestAnimationFrame(frame);
