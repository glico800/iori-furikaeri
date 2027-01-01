{
// ===== ここを かえると あそびかたが かわる =====
const APPLES = 20;            // 1周で 木になる リンゴの数
const CROW_EVERY = [7, 14];   // カラスが来る間隔（秒）
const HUNT_LAP = 9;           // 何周目に うさぎがりが 来るか
const HELPERS = 5;            // ウサギの数

const $ = id => document.getElementById(id), cv = $('cv'), g = cv.getContext('2d'), stage = $('stage');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, INK = '#47302c', TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], mix = (a, b, t) => a + (b - a) * t, lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = t => { t = lim(t); return t * t * (3 - 2 * t); };

// ================= 音 =================
let ac, out, noise, mute = false;
function audioOn() { try { if (ac) { ac.resume(); return; } ac = new (window.AudioContext || window.webkitAudioContext)(); try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}   // マナーモードでも鳴るように
    out = ac.createGain(); out.gain.value = .7; out.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch (e) { ac = null; } }
function tone(type, f0, f1, len, vol, at = 0) { if (!ac || mute) return; const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v); v.connect(out); o.start(t); o.stop(t + len); }
const pi = () => tone('sine', 1500, 2100, .1, .35);
let lastHop = 0; const pyon = (v = .22) => { const n = performance.now(); if (n - lastHop < 70) return; lastHop = n; tone('sine', 330, 880, .13, v); };
function gaa(n = 2) {                       // カラスの ガーガー
  if (!ac || mute) return;
  for (let i = 0; i < n; i++) {
    const t = ac.currentTime + i * .5, o = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(), s = ac.createBufferSource(), sg = ac.createGain(), f = ac.createBiquadFilter(), f2 = ac.createBiquadFilter(), v = ac.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(330, t); o.frequency.linearRampToValueAtTime(390, t + .08); o.frequency.linearRampToValueAtTime(250, t + .4); m.type = 'square'; m.frequency.value = 62; mg.gain.value = 85; m.connect(mg); mg.connect(o.frequency);
    s.buffer = noise; sg.gain.value = .35; s.connect(sg); f.type = 'bandpass'; f.frequency.value = 1150; f.Q.value = 1.6; f2.type = 'peaking'; f2.frequency.value = 2100; f2.gain.value = 9;
    v.gain.setValueAtTime(.001, t); v.gain.linearRampToValueAtTime(.8, t + .04); v.gain.setValueAtTime(.8, t + .27); v.gain.exponentialRampToValueAtTime(.001, t + .42); o.connect(f); sg.connect(f); f.connect(f2); f2.connect(v); v.connect(out); [o, m, s].forEach(x => { x.start(t); x.stop(t + .43); });
  }
}

function drone(notes, type, cut, vol, wob) {  // のびる低い音。notes = [始まり, 長さ, 高さ1, 高さ2]
  if (!ac || mute) return;
  for (const [st, len, f0, f1] of notes) {
    const t = ac.currentTime + st, f = ac.createBiquadFilter(), v = ac.createGain(), m = ac.createOscillator(), mg = ac.createGain(); f.type = 'lowpass'; f.frequency.value = cut; m.frequency.value = wob; mg.gain.value = f0 * .05; m.connect(mg); m.start(t); m.stop(t + len);
    v.gain.setValueAtTime(.001, t); v.gain.linearRampToValueAtTime(vol, t + Math.min(.12, len * .3)); v.gain.setValueAtTime(vol, t + len * .7); v.gain.linearRampToValueAtTime(.001, t + len); f.connect(v); v.connect(out);
    for (const k of [1, 1.012, 2]) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0 * k, t); o.frequency.linearRampToValueAtTime(f1 * k, t + len); mg.connect(o.frequency); o.connect(f); o.start(t); o.stop(t + len); }
  }
}
const buun = away => drone([away ? [0, 2.2, 165, 90] : [0, 2.2, 95, 170]], 'sawtooth', 750, .22, 24);       // ブーン
const boobo = () => drone([[0, .75, 147, 150], [.95, 1.15, 147, 143]], 'sawtooth', 900, .28, 5);            // ボーボー

// ================= 形 =================
let W, H, S, dpr, tree = {}, door = {}, spots = [];
const oval = (x, y, a, b, c, line, r = 0) => { g.beginPath(); g.ellipse(x, y, Math.max(0, a), Math.max(0, b), r, 0, TAU); if (c) { g.fillStyle = c; g.fill(); } if (line) g.stroke(); };
const box = (x, y, w, h, r, c, line) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (c) { g.fillStyle = c; g.fill(); } if (line) g.stroke(); };
const poly = (c, line, ...p) => { g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); if (c) { g.fillStyle = c; g.fill(); } if (line) g.stroke(); };
const at = (x, y, s, f, rot = 0, flip = 1) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s * flip, s); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = .035; f(); g.restore(); };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), css = c => `rgb(${c.map(Math.round)})`, blend = (a, b, t) => css(rgb(a).map((v, i) => mix(v, rgb(b)[i], t)));

function apple(ripe = 1, gold) {            // まん中が (0,0)、はば1くらい
  g.lineWidth = .06; g.beginPath(); g.moveTo(0, -.32); g.bezierCurveTo(.2, -.52, .54, -.4, .5, 0); g.bezierCurveTo(.47, .36, .2, .52, 0, .42); g.bezierCurveTo(-.2, .52, -.47, .36, -.5, 0); g.bezierCurveTo(-.54, -.4, -.2, -.52, 0, -.32); g.closePath(); g.fillStyle = gold || blend('#a5cf5a', '#e23b35', ripe); g.fill(); g.stroke();
  oval(-.27, -.12, .075, .14, 'rgba(255,255,255,.6)', false, .3); g.lineWidth = .08; g.beginPath(); g.moveTo(0, -.32); g.quadraticCurveTo(.02, -.5, .1, -.6); g.stroke(); g.lineWidth = .045; g.beginPath(); g.moveTo(.06, -.48); g.quadraticCurveTo(.2, -.72, .42, -.6); g.quadraticCurveTo(.3, -.4, .06, -.48); g.fillStyle = '#6dbb52'; g.fill(); g.stroke();
}
// ウサギ。足もとが (0,0)、耳まで いれて 高さ1.3くらい
const FUR = [['#ffffff', '#ffc2cf'], ['#e9c9a4', '#f7a9a4'], ['#c9c3cf', '#ffb8c6'], ['#fff1d6', '#ffb3b0'], ['#b98d6c', '#f0a49a'], ['#ffffff', '#ffc2cf']];
function rabbit(i, p = {}) {
  const [c, pink] = FUR[i % FUR.length], { mood = 'ok', carry, hat, arms = 0, ear = 0, scarf } = p;
  oval(-.3, -.2, .1, .1, '#fff', true); oval(-.13, -.045, .14, .06, c, true); oval(.15, -.045, .14, .06, c, true);
  oval(0, -.27, .27, .27, c, true); oval(.02, -.24, .16, .18, 'rgba(255,255,255,.65)');
  for (const d of [-1, 1]) { g.save(); g.translate(d * .11, -.84); g.rotate(d * (.14 + ear)); oval(0, -.22, .085, .27, c, true); oval(0, -.21, .042, .19, pink); g.restore(); }
  oval(0, -.66, .28, .24, c, true);
  if (scarf) { box(-.22, -.5, .44, .1, .05, scarf, true); box(.06, -.46, .1, .2, .03, scarf, true); }
  for (const d of [-1, 1]) { g.save(); g.translate(d * .2, -.38); g.rotate(d * mix(.5, 2.6, carry ? 1 : arms)); oval(0, .09, .06, .12, c, true); g.restore(); }
  g.lineWidth = .03; if (mood === 'sleep') { g.beginPath(); for (const x of [-.12, .12]) { g.moveTo(x - .045, -.69); g.quadraticCurveTo(x, -.64, x + .045, -.69); } g.stroke(); }
  else if (mood === 'yum') { g.beginPath(); for (const x of [-.12, .12]) { g.moveTo(x - .045, -.67); g.quadraticCurveTo(x, -.74, x + .045, -.67); } g.stroke(); }
  else for (const x of [-.12, .12]) { oval(x, -.69, mood === 'eek' ? .055 : .036, mood === 'eek' ? .065 : .048, mood === 'eek' ? '#fff' : INK, mood === 'eek'); if (mood === 'eek') oval(x, -.69, .018, .022, INK); else oval(x + .012, -.705, .012, .014, '#fff'); }
  oval(0, -.62, .034, .024, '#f0718a'); g.beginPath(); if (mood === 'eek') oval(0, -.54, .04, .05, '#a02b3a', true); else if (mood === 'yum') oval(0, -.555, .035, .02 + .015 * sin(time * 12), '#a02b3a', true); else { g.moveTo(-.055, -.575); g.quadraticCurveTo(-.028, -.545, 0, -.58); g.quadraticCurveTo(.028, -.545, .055, -.575); g.stroke(); }
  oval(-.2, -.6, .045, .03, 'rgba(255,120,140,.5)'); oval(.2, -.6, .045, .03, 'rgba(255,120,140,.5)');
  if (hat) { poly(hat, true, [-.13, -.86], [.13, -.86], [0, -1.2]); oval(0, -1.21, .045, .045, '#fff', true); }
  if (carry) { g.save(); g.translate(0, -1.02); g.scale(.48, .48); apple(); g.restore(); }
}
function crowArt(flap, has) {               // カラス。右むき
  const c = '#3d3a52'; poly(c, true, [-.4, -.02], [-.78, -.12], [-.74, .06], [-.76, .2], [-.36, .14]);
  oval(0, 0, .44, .28, c, true, -.1); g.save(); g.translate(-.04, -.08); g.rotate(-flap); g.beginPath(); g.moveTo(.2, 0); g.quadraticCurveTo(.05, -.55, -.42, -.72); g.quadraticCurveTo(-.36, -.5, -.44, -.46); g.quadraticCurveTo(-.32, -.32, -.38, -.22); g.quadraticCurveTo(-.24, -.02, .2, 0); g.fillStyle = '#4f4b6b'; g.fill(); g.stroke(); g.restore();
  oval(.38, -.2, .23, .21, c, true); poly('#ffb52e', true, [.56, -.28], [.9, -.16 - .06 * Math.abs(sin(time * 9))], [.57, -.16]); poly('#f29a1f', true, [.56, -.15], [.84, -.06], [.54, -.06]); oval(.43, -.25, .06, .07, '#fff', true); oval(.45, -.24, .028, .035, INK);
  if (has) { g.save(); g.translate(.86, .12); g.scale(.4, .4); apple(); g.restore(); }
}
function hunter(ph, look, ride) {                 // うさぎがりの おじさん（虫あみを もっている）
  const L = (x, a, len, w, c) => { const X = x + sin(a) * len, Y = -.26 + cos(a) * len; for (const [k, q] of [[INK, w + .05], [c, w]]) { g.strokeStyle = k; g.lineWidth = q; g.beginPath(); g.moveTo(x, -.26); g.lineTo(X, Y); g.stroke(); } g.strokeStyle = INK; g.lineWidth = .03; oval(X + .03, Y + .015, .08, .045, '#6a4a3a', true); };
  if (!ride) { L(-.08, sin(ph) * .7, .22, .1, '#7a6a50'); L(.08, -sin(ph) * .7, .22, .1, '#7a6a50'); } box(-.2, -.6, .4, .38, .1, '#7f9a55', true); g.beginPath(); g.moveTo(0, -.6); g.lineTo(0, -.24); g.stroke();
  g.save(); g.translate(.17, -.48); g.rotate(-.25 + sin(ph * .5) * .1); g.lineWidth = .06; g.beginPath(); g.moveTo(-.1, .25); g.lineTo(.42, -.62); g.stroke(); g.lineWidth = .03; oval(.55, -.86, .24, .22, 'rgba(255,255,255,.7)', true); g.lineWidth = .012; g.beginPath(); for (let i = -2; i < 3; i++) { g.moveTo(.55 + i * .08, -1.05); g.lineTo(.55 + i * .08, -.67); g.moveTo(.34, -.86 + i * .07); g.lineTo(.76, -.86 + i * .07); } g.stroke(); g.lineWidth = .03; oval(.02, .04, .055, .055, '#ffd9b8', true); g.restore();
  oval(0, -.79, .21, .2, '#ffd9b8', true); oval(-.07 + look * .05, -.81, .024, .032, INK); oval(.09 + look * .05, -.81, .024, .032, INK); oval(.02 + look * .05, -.74, .05, .035, '#f2a893', true); g.beginPath(); g.moveTo(-.12, -.66); g.quadraticCurveTo(.02, -.75, .16, -.66); g.quadraticCurveTo(.02, -.62, -.12, -.66); g.fillStyle = '#6a4a3a'; g.fill(); g.stroke();
  oval(0, -.94, .34, .065, '#9a7448', true); g.beginPath(); g.moveTo(-.18, -.95); g.bezierCurveTo(-.17, -1.18, .17, -1.18, .18, -.95); g.closePath(); g.fillStyle = '#9a7448'; g.fill(); g.stroke(); g.fillStyle = '#d8362f'; g.fillRect(-.17, -1, .34, .045);
}

const HORSES = [['#a86b42', '#5a3a2c'], ['#f1e6d6', '#b89a7c'], ['#6f5148', '#33262a']];
function horse(i, ph, run, look) {          // 馬と のっている人。右むき、足もとが (0,0)
  const [c, m] = HORSES[i], b = run * Math.abs(sin(ph)) * .1; g.translate(0, -b); g.rotate(run * sin(ph) * .05);
  const leg = (x, a, col) => { const kx = x + sin(a) * .22, ky = -.5 + cos(a) * .24, fx = kx + sin(a - .5 * run) * .24, fy = ky + cos(a - .5 * run) * .24; for (const [k, w] of [[INK, .17], [col, .11]]) { g.strokeStyle = k; g.lineWidth = w; g.beginPath(); g.moveTo(x, -.5); g.lineTo(kx, ky); g.lineTo(fx, fy); g.stroke(); } g.strokeStyle = INK; g.lineWidth = .035; oval(fx + .01, fy, .07, .045, '#3a2a2a', true); }, q = sin(ph) * .85 * run;
  leg(-.3, -q * .9, m); leg(.36, q * .9, m);
  g.strokeStyle = INK; g.lineWidth = .16; g.beginPath(); g.moveTo(-.52, -.72); g.quadraticCurveTo(-.85, -.72 - .1 * run, -.86, -.35 - .3 * run); g.stroke(); g.strokeStyle = m; g.lineWidth = .1; g.stroke(); g.strokeStyle = INK; g.lineWidth = .035;
  g.beginPath(); g.moveTo(.3, -.75); g.lineTo(.62, -1.22); g.lineTo(.88, -1.06); g.lineTo(.6, -.5); g.closePath(); g.fillStyle = c; g.fill(); g.stroke(); oval(0, -.64, .6, .27, c, true);
  poly(c, false, [.3, -.72], [.64, -1.15], [.82, -1.02], [.52, -.52]); g.save(); g.translate(.83, -1.17); g.rotate(.5); oval(0, 0, .28, .15, c, true); oval(.2, .02, .11, .12, '#f3d9c4', true); oval(.23, 0, .015, .02, INK); oval(-.02, -.05, .035, .045, INK); g.restore(); poly(c, true, [.62, -1.24], [.63, -1.44], [.74, -1.27]);
  g.beginPath(); g.moveTo(.68, -1.33); g.bezierCurveTo(.44, -1.28, .4, -1, .26, -.82); g.lineTo(.4, -.8); g.bezierCurveTo(.5, -1, .62, -1.08, .7, -1.2); g.closePath(); g.fillStyle = m; g.fill(); g.stroke();
  leg(-.38, q, c); leg(.28, -q, c); box(-.24, -.93, .4, .15, .06, '#c2412f', true);
  g.save(); g.translate(-.04, -.72); hunter(0, look, true); g.restore(); for (const [k, w] of [[INK, .16], ['#7a6a50', .1]]) { g.strokeStyle = k; g.lineWidth = w; g.beginPath(); g.moveTo(-.04, -.94); g.lineTo(.1, -.74); g.lineTo(.03, -.52); g.stroke(); } g.strokeStyle = INK; g.lineWidth = .03; oval(.07, -.5, .085, .05, '#6a4a3a', true);
}

// ================= 季節と 景色 =================
// leaf=葉のふさふさ、col=葉の色、snow=雪、top/bot=空、grass=草
const SEASON = {
  spring: { leaf: 1, col: '#ffb6cc', snow: 0, top: '#8fd6f2', bot: '#fdeff2', grass: '#9bd873' },
  summer: { leaf: 1, col: '#6fbd58', snow: 0, top: '#4fb6ea', bot: '#d9f4fb', grass: '#7fcb5a' },
  autumn: { leaf: 1, col: '#86b84d', snow: 0, top: '#f5ae62', bot: '#fff0cc', grass: '#c9b653' },
  winter: { leaf: 0, col: '#d08a4a', snow: 1, top: '#8fa8cf', bot: '#e9f1fa', grass: '#b9c79a' }
};
let now = { leaf: 1, snow: 0, col: rgb('#6fbd58'), top: rgb('#4fb6ea'), bot: rgb('#d9f4fb'), grass: rgb('#7fcb5a') }, goal = SEASON.summer;
const BLOBS = [[-.62, .16, .42], [.62, .16, .42], [-.42, -.34, .46], [.42, -.34, .46], [0, -.56, .46], [-.18, .3, .46], [.26, .3, .44], [0, -.06, .55]];

function resize() {
  W = stage.clientWidth; H = stage.clientHeight; if (!W || !H) return; S = Math.min(Math.sqrt(W * H), W * 1.35); dpr = Math.min(devicePixelRatio || 1, 2); cv.width = W * dpr; cv.height = H * dpr;
  const r = Math.min(W * .47, H * .245); tree = { x: W > H ? W * .42 : W * .47, y: H * .425, r, base: H * .79 }; door = { x: W > H ? W * .78 : W * .85, y: H * .775, s: S * .3 };
  spots = [[-.14, -.8], [.2, -.74], [-.62, -.46], [-.26, -.48], [.1, -.42], [.5, -.5], [-.44, -.16], [-.08, -.1], [.28, -.14], [.66, -.18], [-.8, .06], [-.6, .36], [-.26, .2], [.1, .22], [.46, .16], [.84, .12], [-.3, .54], [.04, .56], [.36, .5], [.7, .42]].slice(0, APPLES).map(([x, y]) => [tree.x + x * r, tree.y + y * r]);
}
function drawBack() {
  const s = g.createLinearGradient(0, 0, 0, H * .7); s.addColorStop(0, css(now.top)); s.addColorStop(1, css(now.bot)); g.fillStyle = s; g.fillRect(0, 0, W, H);
  const cl = (x, y, z) => { for (const [dx, dy, r] of [[-1, .1, .5], [-.3, -.2, .7], [.5, -.1, .6], [1.1, .12, .42]]) oval(x + dx * z, y + dy * z, r * z, r * z * .75, 'rgba(255,255,255,.85)'); }; const d = calm ? 0 : sin(time * .15) * S * .03; cl(W * .16 + d, H * .2, S * .055); cl(W * .9 - d, H * .15, S * .06);
  const ground = c => css(c.map((v, i) => mix(v, [246, 250, 255][i], now.snow * .92)));
  const hill = (y, a, k, m) => { g.fillStyle = ground(now.grass.map((v, i) => mix(v, now.bot[i], m))); g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 10; x += 10) g.lineTo(x, H * (y - a * sin(x / W * 4.4 + k))); g.lineTo(W, H); g.fill(); };
  hill(.655, .04, .4, .55); hill(.69, .03, 2.6, .3);
  if (home) { g.strokeStyle = INK; g.lineWidth = S * .005; for (let x = -S * .02; x < W; x += S * .085) { poly('#fffaf0', true, [x, H * .735], [x, H * .665], [x + S * .025, H * .647], [x + S * .05, H * .665], [x + S * .05, H * .735]); } g.fillStyle = '#fffaf0'; g.fillRect(0, H * .69, W, S * .016); }   // 庭の さく
  g.fillStyle = ground(now.grass); g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 10; x += 10) g.lineTo(x, H * (.735 - .008 * sin(x / W * 5))); g.lineTo(W, H); g.fill();
  for (let i = 0; i < 34; i++) { const x = i * .618 % 1 * W, q = i * .377 % 1, y = H * (.8 + q * .19), z = S * mix(.008, .014, q); g.globalAlpha = 1 - now.snow; if (i % 4) { g.strokeStyle = css(now.grass.map(v => v * .72)); g.lineWidth = z * .5; g.lineCap = 'round'; g.beginPath(); for (const k of [-1, 0, 1]) { g.moveTo(x, y); g.lineTo(x + k * z, y - z * 1.8); } g.stroke(); } else { for (let k = 0; k < 5; k++) oval(x + cos(k * 1.257) * z, y + sin(k * 1.257) * z * .8, z * .6, z * .5, i % 8 ? '#fff' : '#ffd23f'); oval(x, y, z * .5, z * .4, '#ff9d3c'); } } g.globalAlpha = 1;
}
function drawHome() {                       // ウサギの家
  at(door.x, door.y, door.s, () => {
    g.lineWidth = .022;
    if (home) { box(-.42, -.62, .84, .64, .03, '#ffeed2', true); poly('#e0604f', true, [-.56, -.58], [0, -1.12], [.56, -.58]); for (const d of [-1, 1]) { oval(d * .13, -1.22, .06, .2, '#fff', true, d * .15); oval(d * .13, -1.21, .028, .14, '#ffb3c2', false, d * .15); } g.globalAlpha = now.snow; poly('#fff', false, [-.5, -.64], [0, -1.12], [.5, -.64], [.3, -.74], [0, -.98], [-.3, -.74]); g.globalAlpha = 1; box(.18, -.46, .17, .17, .02, '#ffe49a', true); }
    else { g.beginPath(); g.moveTo(-.68, .02); g.bezierCurveTo(-.6, -.75, .6, -.75, .68, .02); g.closePath(); g.fillStyle = css(now.grass.map((v, i) => mix(v * .9, [246, 250, 255][i], now.snow * .9))); g.fill(); g.stroke(); }
    g.beginPath(); g.moveTo(-.2, .02); g.lineTo(-.2, -.2); g.arc(0, -.2, .2, Math.PI, 0); g.lineTo(.2, .02); g.closePath(); g.fillStyle = '#5a3a2c'; g.fill(); g.lineWidth = .05; g.strokeStyle = INK; g.stroke(); g.lineWidth = .026; g.strokeStyle = '#d99a5a'; g.stroke();
  });
}
function drawTree() {
  if (grow <= 0) return; const { x, y, r, base } = tree; g.save(); g.translate(x, base); g.scale(grow, grow); g.translate(-x, -base); g.lineJoin = g.lineCap = 'round';
  g.fillStyle = 'rgba(60,60,20,.15)'; g.beginPath(); g.ellipse(x, base, r * .62, r * .08, 0, 0, TAU); g.fill();
  const limbs = [[x, y + r * .5, x - r * .5, y - r * .05, .1], [x, y + r * .45, x + r * .52, y - r * .08, .1], [x, y + r * .4, x - r * .1, y - r * .6, .12], [x - r * .28, y + r * .2, x - r * .5, y - r * .45, .06], [x + r * .28, y + r * .18, x + r * .4, y - r * .5, .06]];
  const wood = (c, q) => { g.strokeStyle = g.fillStyle = c; for (const [a, b, d, e, w] of limbs) { g.lineWidth = r * w + q; g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(mix(a, d, .35), mix(b, e, .7), d, e); g.stroke(); } g.lineWidth = q; g.beginPath(); g.moveTo(x - r * .24, base); g.quadraticCurveTo(x - r * .1, base - r * .3, x - r * .12, y + r * .3); g.lineTo(x + r * .12, y + r * .3); g.quadraticCurveTo(x + r * .1, base - r * .3, x + r * .24, base); g.closePath(); g.fill(); if (q) g.stroke(); }; wood(INK, S * .012); wood('#9a6a48', 0);
  if (now.leaf > .01) { const z = now.leaf; g.globalAlpha = Math.min(1, z * 1.6);
    const sway = calm ? 0 : sin(time * 1.3) * r * .012; for (const [bx, by, br] of BLOBS) oval(x + bx * r + sway, y + by * r, br * r * mix(.7, 1, z) + S * .006, br * r * mix(.7, 1, z) + S * .006, INK);
    g.fillStyle = css(now.col); for (const [bx, by, br] of BLOBS) oval(x + bx * r + sway, y + by * r, br * r * mix(.7, 1, z), br * r * mix(.7, 1, z), css(now.col.map(v => v * .9)));
    for (const [bx, by, br] of BLOBS) oval(x + bx * r - br * r * .14 + sway, y + by * r - br * r * .16, br * r * .74 * z, br * r * .72 * z, css(now.col.map(v => Math.min(255, v * 1.05 + 6)))); g.globalAlpha = 1; }
  if (now.snow > .05) { g.globalAlpha = now.snow; for (const [bx, by, br] of [[-.5, -.1, .15], [.52, -.13, .15], [-.1, -.65, .16], [-.5, -.5, .1], [.4, -.55, .1]]) oval(x + bx * r, y + by * r, br * r, br * r * .45, '#fff'); g.globalAlpha = 1; }
  g.restore();
}

// ================= あそびの ながれ =================
let scene = 'title', t = 0, time = 0, lap = 1, got = 0, home = false, grow = 1, stolen = false, sayTimer, cues = {}, apples = [], hop = [], crow = null, crowIn = 6, bits = [], flakes = [], waters = 0, danceHop = 0, wipe = 0, babies = 0, gift = null, giftBag = [];
const once = (k, f) => { if (!cues[k]) { cues[k] = true; f(); } };
function say(text, ms = 1600) { clearTimeout(sayTimer); $('say').innerHTML = ''; if (!text) return; const e = document.createElement('span'); e.textContent = text; $('say').append(e); if (ms) sayTimer = setTimeout(() => say(''), ms); }
function hud() { $('lap').textContent = lap; $('got').textContent = got; }
function to(s) { scene = s; t = 0; cues = {}; }
const rest = i => [W * mix(.1, .72, i / (HELPERS + babies - 1)), H * (.86 + (i % 2) * .085)];
const bunnies = inside => hop = Array.from({ length: HELPERS + babies }, (_, i) => { const [x, y] = inside ? [door.x, door.y] : rest(i); return { i, x, y, st: inside ? 'in' : 'idle', wait: i * .25, h: 0, f: 1, home: rest(i) }; });
function hang(ripe) { apples = spots.map(([x, y], i) => ({ i, fx: (x - tree.x) / tree.r, fy: (y - tree.y) / tree.r, st: 'tree', size: 0, ripe, wait: i * .06 })); }
const ax = a => a.st === 'tree' ? tree.x + a.fx * tree.r * grow : a.x, ay = a => a.st === 'tree' ? tree.base + (tree.y + a.fy * tree.r - tree.base) * grow : a.y;
function startPick() { to('pick'); goal = SEASON.summer; got = 0; stolen = false; crow = null; crowIn = rnd(...CROW_EVERY) * .7; hang(1); hud(); say('リンゴを ゆびで ピッ！', 2000); }
function drop(a, vx = 0, vy = 0) { if (a.st !== 'tree') return; const x = ax(a), y = ay(a); Object.assign(a, { x, y, st: 'fall', vx: vx || rnd(-.12, .12) * S, vy: Math.min(0, vy), r: 0, vr: rnd(-6, 6), floor: H * rnd(.84, .95), b: 0 }); pi(); puff(x, y, [css(now.col), '#fff'], 5, .2); }
function puff(x, y, cols, n, p) { for (let i = 0; i < n && bits.length < 180; i++) { const a = rnd(0, TAU); bits.push({ x, y, vx: cos(a) * rnd(.3, 1) * S * p, vy: sin(a) * rnd(.3, 1) * S * p - S * p * .5, c: pick(cols), a: 0, r: S * rnd(.006, .014), sq: false }); } }
function confetti() { danceHop = 1; pyon(.3); for (let i = 0; i < 26 && bits.length < 180; i++) bits.push({ x: rnd(0, W), y: H * .1, vx: rnd(-.1, .1) * S, vy: rnd(0, .15) * S, c: pick(['#ff5a4f', '#ffd23f', '#3b8df0', '#3fbf6a', '#ff8fb0']), a: -.8, r: S * .011, sq: true }); }
function hopTo(b, x, y, dt, sp) { const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy); if (Math.abs(dx) > 2) b.f = dx > 0 ? 1 : -1; const m = Math.min(d, sp * S * dt); if (d > 1) { b.x += dx / d * m; b.y += dy / d * m; const p = b.h; b.h += dt * 3.4; if (Math.floor(b.h) !== Math.floor(p)) pyon(.16); } else b.h = 0; return d < 3; }

function step(dt) {
  t += dt; time += dt; wipe = Math.max(0, wipe - dt * 2); danceHop = Math.max(0, danceHop - dt * 2);
  const k = Math.min(1, dt * (scene === 'title' ? 9 : 1.7)); for (const n of ['leaf', 'snow']) now[n] += (goal[n] - now[n]) * k; for (const n of ['col', 'top', 'bot', 'grass']) rgb(goal[n]).forEach((v, i) => now[n][i] += (v - now[n][i]) * k);
  for (const b of bits) { b.a += dt * (b.sq ? .6 : 1.5); b.vy += S * (b.sq ? .15 : 1) * dt; b.x += b.vx * dt + (b.petal ? sin(time * 3 + b.r) * S * .001 : 0); b.y += b.vy * dt; } bits = bits.filter(b => b.a < 1);
  const want = now.snow > .4 && (scene === 'snow' || scene === 'party' || scene === 'gift' || scene === 'sleep') ? 70 : 0; if (flakes.length < want && Math.random() < dt * 40) flakes.push({ x: rnd(0, 1), y: -.03, v: rnd(.06, .13), r: rnd(.004, .01), s: rnd(0, 6) }); for (const f of flakes) { f.y += f.v * dt; f.x += sin(time + f.s) * .0004; } flakes = flakes.filter(f => f.y < 1.03);
  for (const a of apples) {
    if (a.st === 'tree') { a.wait -= dt; if (a.wait < 0) a.size = Math.min(1, a.size + dt * 2.5); if (a.ripe < 1 && scene === 'spring' && t > 6.5) a.ripe = Math.min(1, a.ripe + dt * .6); }
    if (a.st === 'fall') { a.vy += S * 2.2 * dt; a.x += a.vx * dt; a.y += a.vy * dt; a.r += a.vr * dt; if (a.x < S * .04 || a.x > W - S * .04) { a.vx *= -.6; a.x = lim(a.x, S * .04, W - S * .04); } if (a.y >= a.floor && a.vy > 0) { a.y = a.floor; if (a.b++ < 2) { a.vy *= -.38; a.vx *= .5; a.vr *= .5; } else { a.st = 'ground'; } } }
  }
  if (scene === 'pick') pickStep(dt);
  else if (scene === 'snow') {
    if (t > 1) for (const b of hop) if (b.st !== 'in' && t > 1 + b.wait && hopTo(b, door.x, door.y, dt, .62)) b.st = 'in';
    if (t > 5 && hop.every(b => b.st === 'in')) { to('party'); wipe = 1; say('ふゆの パーティー！', 2400); confetti(); }
  } else if (scene === 'party') {
    if (Math.floor(t * 2.2) !== Math.floor((t - dt) * 2.2)) pyon(.13); if (stolen && t > 2.2) once('crow', () => { gaa(2); say('カラスも きた！', 1700); });
    if (t > 3.5 && !stolen) once('tap', () => say('タッチで ぴょーん！', 1800)); if (t > 9) startGift(); }
  else if (scene === 'gift') {
    if (t > .55) once('land', () => { tone('sine', 120, 45, .25, .6); danceHop = 1; }); if (t > 2.1) once('hint', () => { if (gift.open < 0) say('はこを タッチ！', 0); });
    if (t > 7) openGift(); if (gift.open >= 0 && (gift.open += dt) > 4) { to('sleep'); say('おやすみなさい…', 2600); }
  } else if (scene === 'sleep') { if (t > 4.6) { to('spring'); wipe = 1; goal = SEASON.spring; now.leaf = .02; now.col = rgb('#ffb6cc'); apples = []; crow = null; lap++; hud(); bunnies(true); say('はるに なった！', 2000); } }
  else if (scene === 'spring') {
    for (const b of hop) if (t > 2.4 + b.wait && b.st !== 'idle') { b.st = 'out'; if (hopTo(b, ...b.home, dt, .5)) b.st = 'idle'; } if (t > 2.6) once('up', () => say('おはよう！', 1600));
    if (t > 1.5 && t < 6 && Math.random() < dt * 9) bits.push({ x: tree.x + rnd(-1, 1) * tree.r, y: tree.y + rnd(-.5, .6) * tree.r, vx: rnd(-.12, .05) * S, vy: S * .04, c: pick(['#ffc6d8', '#fff']), a: -1, r: S * .009, sq: true, petal: true });
    if (t > 4.8) once('sum', () => { goal = SEASON.summer; }); if (t > 5.4) once('green', () => { hang(0); got = 0; hud(); say('リンゴが なってきた！', 1900); });
    if (t > 8.6) { if (lap % HUNT_LAP === 0) { to('hunt'); say('ん？ だれか くる…', 1700); } else startPick(); }
  } else if (scene === 'hunt') huntStep(dt);
  else if (scene === 'plant') plantStep(dt);
}
// ハテナの ギフトボックス。なにが 出るかは あけるまで ひみつ
const GIFTS = [
  { k: 'baby', name: '赤ちゃんウサギが うまれた！' }, { k: 'gold', name: 'きんの リンゴ！' }, { k: 'rainbow', name: 'にじが とびだした！' },
  { k: 'snowman', name: 'ゆきだるま！？' }, { k: 'rocket', name: 'にんじんロケット！' }, { k: 'crown', name: 'おうさまの かんむり！' }
];
function startGift() { if (!giftBag.length) giftBag = GIFTS.filter(x => x.k !== 'baby' || babies < 4).sort(() => Math.random() - .5); to('gift'); gift = { ...giftBag.pop(), open: -1 }; say('ハテナの プレゼント！', 1900); }
function openGift() {
  if (!gift || gift.open >= 0 || t < .9) return; gift.open = 0; danceHop = 1; if (gift.k === 'baby') babies++; say(gift.name, 3300);
  [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, .3, .3, .1 + i * .1)); if (gift.k === 'rocket') tone('sawtooth', 90, 420, 1.6, .12, 1); if (gift.k === 'baby') for (let i = 0; i < 4; i++) tone('sine', 520, 1200, .12, .22, .7 + i * .3);
  puff(W / 2, H * .72, ['#ff5a4f', '#ffd23f', '#3b8df0', '#3fbf6a', '#ff8fb0', '#fff'], 50, .9);
}
function pickStep(dt) {
  goal = got >= APPLES * .5 ? SEASON.autumn : SEASON.summer;
  for (const b of hop) {
    if (b.st === 'idle') { const a = apples.find(a => a.st === 'ground' && !a.by); if (a) { a.by = b; b.a = a; b.st = 'go'; } else { hopTo(b, ...b.home, dt, .4); if (!b.h && Math.random() < dt * .4) b.jump = 1; } }
    else if (b.st === 'go') { if (b.a.st !== 'ground') { b.st = 'idle'; b.a = null; } else if (hopTo(b, b.a.x, b.a.y, dt, .75)) { b.a.st = 'gone'; b.st = 'carry'; } }
    else if (b.st === 'carry') { if (hopTo(b, door.x, door.y, dt, .62)) { b.st = 'in'; b.w = .35; got++; hud(); tone('triangle', 780, 1170, .16, .2); } }
    else if (b.st === 'in') { if ((b.w -= dt) < 0) { b.st = 'idle'; b.a = null; } }
    b.jump = Math.max(0, (b.jump || 0) - dt * 2.4);
  }
  if (!crow && (crowIn -= dt) < 0) { const list = apples.filter(a => a.st === 'tree'); if (list.length > 1) { crow = { x: -S * .2, y: H * .22, st: 'come', a: pick(list), f: 1 }; gaa(2); say('カラスが きた！', 1500); } crowIn = rnd(...CROW_EVERY); }
  if (crow) {
    const c = crow; if (c.st === 'come') { if (c.a.st !== 'tree') { const l = apples.filter(a => a.st === 'tree'); if (l.length) c.a = l[0]; else c.st = 'away'; } const dx = ax(c.a) - S * .1 - c.x, dy = ay(c.a) - c.y, d = Math.hypot(dx, dy); c.x += dx / (d || 1) * Math.min(d, S * .27 * dt); c.y += dy / (d || 1) * Math.min(d, S * .27 * dt); if (d < 3) { c.st = 'take'; c.w = .9; } }
    else if (c.st === 'take') { if (c.a.st !== 'tree') c.st = 'come'; else if ((c.w -= dt) < 0) { c.a.st = 'gone'; c.has = true; stolen = true; c.st = 'away'; gaa(2); say('カラスに とられた！', 1500); } }
    else { c.x += S * .55 * dt; c.y -= S * .22 * dt; if (c.x > W + S * .3) crow = null; }
  }
  if (apples.length && apples.every(a => a.st === 'gone') && hop.every(b => b.st === 'idle') && !crow) { to('snow'); goal = SEASON.winter; say(`リンゴ ${got}こ あつまった！`, 2200); }
}
function huntStep(dt) {                     // うさぎがり：ウサギは みんな おうちへ にげる
  if (t > .1) once('buun', () => buun(false)); if (t > 6.8) once('bye', () => buun(true));
  if ((t < 2.2 || t > 6.8 && t < 8.8) && Math.floor(t * 4.14) !== Math.floor((t - dt) * 4.14)) { for (const [o, f] of [[0, 210], [.07, 170], [.14, 240]]) tone('triangle', f, f * .5, .06, .3, o); puff(rnd(.1, .6) * W, H * .95, ['#e9dcb4', '#fff'], 3, .18); }   // パカラッ
  if (t > 2.3) once('eek', () => { boobo(); say('うさぎがりだ！ にげろー！', 2200); });
  if (t > 2.4) for (const b of hop) if (b.st !== 'in' && hopTo(b, door.x, door.y, dt, 1.1)) b.st = 'in';
  if (t > 5.4) once('gone', () => say('うさぎは どこだ〜？', 1900)); if (t > 8.2) once('safe', () => say('にげきれた！', 1500));
  if (t > 10) { home = true; to('plant'); wipe = 1; apples = []; grow = 0; waters = 0; now.leaf = 1; bunnies(true); say('おうちの 庭で そだてよう！', 2300); }
}
function plantStep(dt) {
  for (const b of hop) if (t > .8 + b.wait && b.st !== 'idle') { b.st = 'out'; if (hopTo(b, ...b.home, dt, .5)) b.st = 'idle'; }
  if (t > 2.6) once('hint', () => { if (!waters) say('タッチで みずを あげて！', 0); }); if (t > 2.6 && waters < 6 && t - (cues.w || 0) > 4.5) water();
  grow += (waters / 6 - grow) * Math.min(1, dt * 4);
  if (waters >= 6) { cues.done = (cues.done || 0) + dt; if (cues.done > 1.2) once('ap', () => { grow = 1; hang(0); say('りっぱな 木に なった！', 1900); }); if (cues.ap) for (const a of apples) a.ripe = Math.min(1, a.ripe + dt * .55); if (cues.done > 4) { grow = 1; startPick(); } }
}
function water() { if (waters >= 6 || t < 1) return; waters++; cues.w = t; say(waters === 1 ? 'めが でた！' : waters < 6 ? 'ぐんぐん！' : 'ぐーーん！', 1000); tone('sine', 400 + waters * 90, 700 + waters * 130, .2, .3); puff(tree.x, tree.base - tree.r * grow * 1.8 - S * .08, ['#7fd0f5', '#c9f0ff'], 14, .3); hop.forEach(b => b.jump = 1); }

// ================= 描く =================
function drawBunny(b, extra) { if (b.st === 'in') return; const small = b.i >= HELPERS ? .66 : 1, j = b.h ? Math.abs(sin((b.h % 1) * Math.PI)) : 0, u = sin((b.jump || 0) * Math.PI), z = S * .17 * small; g.fillStyle = 'rgba(60,60,30,.16)'; g.beginPath(); g.ellipse(b.x, b.y, z * .3, z * .06, 0, 0, TAU); g.fill(); at(b.x, b.y - (j * .38 + u * .45) * z, z, () => rabbit(b.i, { carry: b.st === 'carry', ear: j * .25 + u * .2, arms: u, ...extra }), j * .08 * b.f, b.f); }
function drawField() {
  drawBack(); drawHome(); if (scene === 'plant' && grow < .97) oval(tree.x, tree.base, S * .09, S * .025, '#8a5a3a'); drawTree();
  if (scene === 'plant' && waters && grow < .3) at(tree.x, tree.base, S * .06, () => { for (const d of [-1, 1]) oval(d * .35, -.5, .35, .17, '#7ccb5a', true, d * -.5); });
  const z = Math.min(S * .092, tree.r * .245) * Math.min(1, .4 + grow * .6); for (const a of apples) if (a.st === 'tree' && a.size > 0) at(ax(a), ay(a), z * a.size * (1 + .4 * sin(a.size * Math.PI)), () => apple(a.ripe), calm ? 0 : sin(time * 1.8 + a.i) * .09);
  const list = hop.map(b => ({ y: b.y, f: () => drawBunny(b, scene === 'hunt' && t > 2.1 ? { mood: 'eek' } : {}) }));
  for (const a of apples) if (a.st === 'fall' || a.st === 'ground') list.push({ y: a.st === 'fall' ? H * 2 : a.y, f: () => { if (a.st === 'ground') { g.fillStyle = 'rgba(60,60,30,.16)'; g.beginPath(); g.ellipse(a.x, a.y, S * .04, S * .009, 0, 0, TAU); g.fill(); } at(a.x, a.y - S * .038, S * .092, () => apple(1), a.r); } });
  if (scene === 'hunt') {                  // 3とうの馬は なわで つながって、同じリズムで はしる
    const gap = Math.min(W * .3, S * .3), z = S * .165, y = H * .95, stop = 1 - ease((t - 2.1) * 2.2), go = ease((t - 6.8) * 2), run = Math.max(stop, go), away = Math.max(0, t - 6.9), lead = W * .74 - (1 - lim(t / 2.4)) ** 1.5 * W * 2.6 + away * away * W * 1.5, ph = time * 13;
    list.push({ y: H * .95, f: () => {
      for (let i = 2; i >= 0; i--) { const x = lead - gap * i; g.fillStyle = 'rgba(60,60,30,.16)'; g.beginPath(); g.ellipse(x, y, z * .6, z * .07, 0, 0, TAU); g.fill(); at(x, y, z, () => horse(i, ph, run, run > .5 ? 0 : sin(t * 3 + i))); }
      const bob = run * Math.abs(sin(ph)) * z * .1;   // 馬を つないでいる なわ
      for (const [c, w] of [[INK, .02], ['#ffe08a', .011]]) { g.strokeStyle = c; g.lineWidth = S * w; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 2; i++) { const a = lead - gap * i - z * .22, d = lead - gap * (i + 1) + z * .52; g.moveTo(a, y - z * .84 - bob); g.quadraticCurveTo((a + d) / 2, y - z * .5 - bob, d, y - z * .92 - bob); } g.stroke(); }
      if (t > 5.4 && t < 6.9) for (let i = 0; i < 3; i++) { g.font = `${S * .05}px "Mochiy Pop One",sans-serif`; g.textAlign = 'center'; g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = S * .012; g.lineJoin = 'round'; const qx = lead - gap * i, qy = y - z * 2.08 + sin(t * 5 + i) * S * .006; g.strokeText('？', qx, qy); g.fillText('？', qx, qy); }
    } });
    if (t > 4.4 && t < 9.4) list.push({ y: H * 2, f: () => { const dk = door.s; g.fillStyle = '#fff'; for (let i = 0; i < 3; i++) for (const d of [-1, 1]) { const ex = door.x + (i - 1) * dk * .115 + d * dk * .025, ey = door.y - dk * (.16 + (i === 1 ? .09 : 0)); oval(ex, ey, dk * .02, (t * 1.3 + i * .3) % 1 < .1 ? dk * .003 : dk * .026, '#fff'); oval(ex - dk * .006, ey, dk * .008, dk * .012, INK); } } }); }
  list.sort((a, b) => a.y - b.y).forEach(o => o.f());
  if (crow) at(crow.x, crow.y + sin(time * 5) * S * .008, S * .2, () => crowArt(sin(time * 15) * .55 + .25, crow.has), crow.st === 'away' ? -.25 : 0);
}
const TOYS = {                             // 足もとが (0,0)
  baby() { g.translate(0, -Math.abs(sin(time * 7)) * .14); rabbit(0, { arms: 1, mood: 'ok', scarf: '#ff8fb0' }); },
  gold() { g.save(); g.translate(0, -.5); g.rotate(sin(time * 2) * .12); g.scale(1.05, 1.05); apple(1, '#ffcf33'); g.restore(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + time, q = .05 + .04 * sin(time * 6 + i * 2), x = cos(a) * .76, y = -.5 + sin(a) * .62; g.lineWidth = .02; poly('#fff3a8', true, [x, y - q * 2], [x + q * .6, y - q * .6], [x + q * 2, y], [x + q * .6, y + q * .6], [x, y + q * 2], [x - q * .6, y + q * .6], [x - q * 2, y], [x - q * .6, y - q * .6]); } },
  rainbow() { const k = ease((gift.open - .2) * 1.2); g.lineCap = 'butt'; const arc = (c, w, q) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, q, Math.PI, Math.PI + Math.PI * k); g.stroke(); }; arc(INK, .56, .66); ['#f0473c', '#ff9426', '#ffd23f', '#3fbf6a', '#3b8df0', '#9a62e6'].forEach((c, i) => arc(c, .088, .87 - i * .084)); for (const d of k > .98 ? [-1, 1] : [-1]) for (const [x, y, q] of [[-.14, 0, .15], [.14, 0, .15], [0, -.08, .18]]) oval(d * .66 + x, y, q, q * .8, '#fff'); },
  snowman() { oval(0, -.3, .36, .32, '#fff', true); oval(0, -.78, .26, .24, '#fff', true); box(-.25, -.62, .5, .1, .05, '#e2574c', true); box(.08, -.58, .11, .25, .03, '#e2574c', true); oval(-.09, -.83, .03, .035, INK); oval(.09, -.83, .03, .035, INK); poly('#ff9426', true, [-.02, -.79], [.24, -.73], [-.01, -.71]); box(-.25, -1.02, .5, .06, .02, '#4a4a6a', true); box(-.16, -1.27, .32, .27, .03, '#4a4a6a', true); for (const y of [-.4, -.25]) oval(0, y, .03, .03, INK); for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * .32, -.42); g.lineTo(d * .58, -.62 + .06 * sin(time * 6 + d)); g.stroke(); } },
  rocket() { const f = Math.max(0, gift.open - 1), up = f * f * 1.2; g.translate(f > 0 && f < .3 ? sin(time * 60) * .02 : 0, -up); if (f > 0) for (const [c, q] of [['#ff6a2b', 1], ['#ffe14d', .55]]) { g.beginPath(); g.moveTo(-.17 * q, -.12); g.quadraticCurveTo(-.2 * q, .15, 0, (.45 + .1 * sin(time * 40)) * q); g.quadraticCurveTo(.2 * q, .15, .17 * q, -.12); g.closePath(); g.fillStyle = c; g.fill(); } for (const d of [-1, 0, 1]) oval(d * .1, -.08, .06, .16, '#5fbf52', true, d * -.5); g.beginPath(); g.moveTo(0, -1.3); g.bezierCurveTo(.16, -1, .3, -.6, .24, -.2); g.quadraticCurveTo(0, -.08, -.24, -.2); g.bezierCurveTo(-.3, -.6, -.16, -1, 0, -1.3); g.closePath(); g.fillStyle = '#ff8a2b'; g.fill(); g.stroke(); oval(0, -.68, .12, .12, '#c4ecf5', true); g.beginPath(); for (const [x, y] of [[-.14, -.38], [.06, -.32], [.04, -.98]]) { g.moveTo(x, y); g.lineTo(x + .1, y + .01); } g.stroke(); },
  crown() { g.translate(0, -.12 + sin(time * 3) * .03); g.beginPath(); g.moveTo(-.5, 0); g.lineTo(-.58, -.6); g.lineTo(-.27, -.34); g.lineTo(0, -.8); g.lineTo(.27, -.34); g.lineTo(.58, -.6); g.lineTo(.5, 0); g.closePath(); g.fillStyle = '#ffcf33'; g.fill(); g.stroke(); box(-.51, -.14, 1.02, .16, .04, '#ffe27a', true); for (const [x, y] of [[-.58, -.62], [0, -.84], [.58, -.62]]) { g.save(); g.translate(x, y); g.scale(.22, .22); apple(); g.restore(); } for (const [x, c] of [[-.28, '#3b8df0'], [0, '#e2434a'], [.28, '#3fbf6a']]) oval(x, -.06, .05, .05, c, true); }
};
function drawGift() {
  g.fillStyle = `rgba(40,22,20,${.42 * ease(t * 2)})`; g.fillRect(0, 0, W, H); const cx = W / 2, y0 = H * .93, s = S * .36, k = lim(t / .55), y = mix(-s, y0, k * k), o = gift.open, sq = t > .55 ? Math.max(0, 1 - (t - .55) * 3) * .16 : 0, wig = o < 0 && t > 1.2 && !calm ? sin(time * 26) * .035 * lim(sin(time * 3) * 3) : 0;
  if (o >= 0) { const e = ease(o * 2), gl = g.createRadialGradient(cx, y0 - s * 1.5, 0, cx, y0 - s * 1.5, S * .5); gl.addColorStop(0, `rgba(255,240,170,${.75 * e})`); gl.addColorStop(1, 'rgba(255,240,170,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, H); at(cx, mix(y0 - s * .3, y0 - s * .92, e) - sin(e * Math.PI) * S * .1, S * .34 * mix(.2, 1, e), TOYS[gift.k]); }
  g.fillStyle = 'rgba(40,15,10,.3)'; g.beginPath(); g.ellipse(cx, y0, s * .62 * k, s * .08 * k, 0, 0, TAU); g.fill();
  at(cx, y, s, () => { g.scale(1 + sq, 1 - sq); box(-.46, -.7, .92, .7, .04, '#9a62e6', true); g.fillStyle = 'rgba(40,10,80,.16)'; g.fillRect(.25, -.68, .195, .66); g.font = '.56px "Mochiy Pop One",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = .09; g.strokeText('？', 0, -.33); g.fillStyle = '#ffe14d'; g.fillText('？', 0, -.33); g.lineWidth = .035; g.textBaseline = 'alphabetic';
    if (o < .7) { const f = Math.max(0, o); g.translate(f * 1.6, -.7 - f * 3 + f * f * 2); g.rotate(f * 5); box(-.52, -.2, 1.04, .22, .04, '#b684f5', true); for (const d of [-1, 1]) { g.beginPath(); g.moveTo(0, -.2); g.bezierCurveTo(d * .12, -.5, d * .42, -.42, d * .3, -.25); g.quadraticCurveTo(d * .2, -.17, 0, -.2); g.fillStyle = '#ff5a4f'; g.fill(); g.stroke(); } oval(0, -.22, .06, .06, '#ff5a4f', true); } }, wig);
}
function drawParty() {
  const bed = scene === 'sleep'; g.fillStyle = '#8a5a40'; g.fillRect(0, 0, W, H); g.fillStyle = '#9c6a4c'; g.beginPath(); g.ellipse(W / 2, H * .5, W * .72, H * .47, 0, 0, TAU); g.fill();
  g.strokeStyle = '#7a4d36'; g.lineWidth = S * .014; g.lineCap = 'round'; for (const [x, y, d] of [[.06, .16, 1], [.93, .2, -1], [.03, .5, 1], [.97, .55, -1]]) { g.beginPath(); g.moveTo(x * W, y * H); g.quadraticCurveTo(x * W + d * S * .06, y * H + S * .05, x * W + d * S * .02, y * H + S * .13); g.stroke(); }
  g.fillStyle = '#c98f5e'; g.fillRect(0, H * .72, W, H); g.fillStyle = '#d8a06d'; g.beginPath(); g.ellipse(W / 2, H * .86, W * .56, H * .1, 0, 0, TAU); g.fill(); g.fillStyle = '#e2574c'; g.beginPath(); g.ellipse(W / 2, H * .86, W * .47, H * .08, 0, 0, TAU); g.fill();
  const wx = W * .5, wy = H * .34, wr = S * .17; oval(wx, wy, wr, wr, '#4d6ba8'); g.save(); g.beginPath(); g.arc(wx, wy, wr, 0, TAU); g.clip(); oval(wx + wr * .4, wy - wr * .4, wr * .2, wr * .2, '#fff3b8'); oval(wx, wy + wr * 1.1, wr * 1.3, wr * .7, '#f4f9ff'); poly('#5f8f78', false, [wx - wr * .5, wy + wr * .6], [wx - wr * .2, wy - wr * .2], [wx + wr * .1, wy + wr * .6]); for (const f of flakes) oval(wx + (f.x - .5) * wr * 2, wy + (f.y - .5) * wr * 2, wr * f.r * 5, wr * f.r * 5, '#fff'); g.restore(); g.strokeStyle = INK; g.lineWidth = S * .034; g.beginPath(); g.arc(wx, wy, wr, 0, TAU); g.stroke(); g.strokeStyle = '#d99a5a'; g.lineWidth = S * .022; g.stroke(); g.lineWidth = S * .012; g.beginPath(); g.moveTo(wx - wr, wy); g.lineTo(wx + wr, wy); g.moveTo(wx, wy - wr); g.lineTo(wx, wy + wr); g.stroke();
  g.strokeStyle = INK; g.lineWidth = S * .005; g.lineJoin = 'round'; for (let i = 0; i < 9; i++) { const u = (i + .5) / 9, fx = u * W, fy = H * .19 + sin(u * Math.PI) * H * .035, q = S * .03; poly(['#ffd23f', '#3fbf8a', '#ff8fb0', '#5aa7f0'][i % 4], true, [fx - q, fy], [fx + q, fy], [fx, fy + q * 1.7]); }
  const beat = t * 2.2 * Math.PI, posn = [[.16, .74], [.84, .74], [.33, .695], [.67, .695], [.2, .925], [.8, .925]], hats = ['#ff5a4f', '#3b8df0', '#ffd23f', '#3fbf6a', '#ff8fb0', '#9a62e6'];
  const people = i => { const x = posn[i][0] * W, y = posn[i][1] * H, z = S * .2, j = bed ? 0 : Math.abs(sin(beat + i * .5)) * .1 + sin(danceHop * Math.PI) * .55; if (bed) { at(x, y - z * .12, z, () => { g.translate(0, -.16); g.rotate(-Math.PI / 2 * (i % 2 ? -1 : 1) + .06); g.translate(0, .45); rabbit(i, { mood: 'sleep' }); }); box(x - z * (i % 2 ? .5 : .1), y - z * .38, z * .62, z * .4, z * .12, hats[i], false); const k = (time * .5 + i * .3) % 1; g.globalAlpha = 1 - k; g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `${S * (.03 + k * .025)}px "Mochiy Pop One",sans-serif`; g.fillText('Z', x + k * S * .04, y - z * .7 - k * S * .08); g.globalAlpha = 1; } else at(x, y - j * z, z, () => rabbit(i, { hat: hats[i], mood: (t * .7 + i * .4) % 2 < 1 ? 'yum' : 'ok', arms: danceHop > 0 ? 1 : .4 + .4 * sin(beat + i) }), sin(beat * .5 + i) * .07, i % 2 ? -1 : 1); };
  for (const i of [2, 3, 0, 1]) people(i);
  const tx = W / 2, ty = H * .86, tw = S * .3; g.strokeStyle = INK; g.lineWidth = S * .007; for (const d of [-1, 1]) box(tx + d * tw * .72 - S * .012, ty - S * .1, S * .024, S * .12, S * .006, '#9a6a48', true); oval(tx, ty - S * .1, tw, S * .055, '#fffaf0', true);
  at(tx, ty - S * .12, S * .2, () => { oval(0, 0, .46, .13, '#e9e4ee', true); g.beginPath(); g.ellipse(0, -.05, .38, .1, 0, 0, Math.PI); g.lineTo(-.38, -.14); g.bezierCurveTo(-.3, -.36, .3, -.36, .38, -.14); g.closePath(); g.fillStyle = '#e8a94f'; g.fill(); g.stroke(); g.lineWidth = .025; g.beginPath(); for (const x of [-.2, 0, .2]) { g.moveTo(x - .06, -.12); g.lineTo(x + .06, -.26); g.moveTo(x + .06, -.12); g.lineTo(x - .06, -.26); } g.stroke(); });
  const pile = Math.min(got, 12); for (let i = 0; i < pile; i++) { const side = i % 2 ? 1 : -1, n = i >> 1, row = n < 3 ? 0 : n < 5 ? 1 : 2, col = row === 0 ? n - 1 : row === 1 ? n - 3.5 : 0; at(tx + side * tw * .66 + col * S * .046, ty - S * .125 - row * S * .038, S * .054, () => apple()); }
  people(4); people(5);
  if (stolen && (t > 2.2 || scene !== 'party')) { const k = scene !== 'party' ? 1 : ease((t - 2.2) * 1.4); at(mix(-S * .2, W * .5, k), mix(H * .3, H * .965, k), S * .2, () => { g.translate(0, -.3); crowArt(k < 1 ? sin(time * 15) * .5 + .3 : -.9, true); }); }
  if (bed) { g.fillStyle = `rgba(28,24,60,${.5 * ease(t)})`; g.fillRect(0, 0, W, H); }
}
function draw() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0); if (scene === 'party' || scene === 'sleep') drawParty(); else if (scene === 'gift') { drawParty(); drawGift(); } else { drawField(); for (const f of flakes) oval(f.x * W, f.y * H, f.r * S, f.r * S, '#fff'); }
  for (const b of bits) { g.globalAlpha = lim(1 - b.a); if (b.sq) { g.fillStyle = b.c; g.save(); g.translate(b.x, b.y); g.rotate(time * 4 + b.x); g.fillRect(-b.r, -b.r * .6, b.r * 2, b.r * 1.2); g.restore(); } else oval(b.x, b.y, b.r, b.r, b.c); } g.globalAlpha = 1;
  if (scene === 'title') { g.fillStyle = 'rgba(40,70,50,.22)'; g.fillRect(0, 0, W, H); }
  if (wipe > 0 && !calm) { g.fillStyle = '#fffdf5'; g.beginPath(); g.rect(0, 0, W, H); g.arc(W / 2, H / 2, Math.hypot(W, H) * .52 * ease(1 - wipe), 0, TAU, true); g.fill(); }
}

// ================= ゆび =================
const spot = e => { const q = cv.getBoundingClientRect(); return [e.clientX - q.left, e.clientY - q.top]; }, hands = new Map();
function touch(x, y, x0 = x, y0 = y, vx = 0, vy = 0) {
  const dx = x - x0, dy = y - y0, l = dx * dx + dy * dy, dist = (px, py) => { const k = l ? lim(((px - x0) * dx + (py - y0) * dy) / l) : 0; return Math.hypot(px - x0 - k * dx, py - y0 - k * dy); };
  if (crow && crow.st !== 'away' && dist(crow.x + S * .04, crow.y) < S * .12) { crow.st = 'away'; gaa(1); puff(crow.x, crow.y, ['#4f4b6b', '#3d3a52'], 8, .3); say('ガー！ にげてった！', 1300); return; }
  let hit = apples.filter(a => a.st === 'tree' && a.size > .5 && dist(ax(a), ay(a)) < S * .075); if (!l && hit.length > 1) hit = [hit.sort((a, b) => dist(ax(a), ay(a)) - dist(ax(b), ay(b)))[0]];
  for (const a of hit) drop(a, lim(vx, -S * 1.1, S * 1.1), lim(vy, -S * .8, 0));
}
stage.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; const [x, y] = spot(e); hands.set(e.pointerId, [x, y, e.timeStamp]); if (scene === 'pick') touch(x, y); else if (scene === 'party') confetti(); else if (scene === 'gift') openGift(); else if (scene === 'plant') water(); });
addEventListener('pointermove', e => { const p = hands.get(e.pointerId); if (!p || scene !== 'pick') return; const [x, y] = spot(e), dt = Math.max(8, e.timeStamp - p[2]) / 1000; touch(x, y, p[0], p[1], (x - p[0]) / dt * .5, (y - p[1]) / dt * .5); hands.set(e.pointerId, [x, y, e.timeStamp]); });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => hands.delete(e.pointerId));
$('go').addEventListener('click', () => { audioOn(); $('title').hidden = true; $('hud').hidden = false; startPick(); });
// 電話やアプリの切りかえで 音が止まっても、つぎのタッチで もどす
for (const n of ['pointerdown', 'pointerup', 'touchend', 'click']) addEventListener(n, () => { if (ac && ac.state !== 'running') ac.resume().catch(() => {}); }, true);
$('mute').addEventListener('click', () => { mute = !mute; $('mute').setAttribute('aria-pressed', mute); $('mute').setAttribute('aria-label', mute ? 'おとを だす' : 'おとを けす'); if (out) out.gain.value = mute ? 0 : .7; });

let prev = 0;
function loop(n) { const dt = Math.min(.05, (n - prev) / 1000 || 0); prev = n; if (W && H) { step(dt); draw(); } requestAnimationFrame(loop); }
resize(); hang(1); bunnies(false);
const stageRO = new ResizeObserver(() => { const a = W, b = H; resize(); for (const o of [...hop, ...apples]) { if (o.x !== undefined) { o.x *= W / a; o.y *= H / b; } if (o.floor) o.floor *= H / b; } hop.forEach(o => o.home = rest(o.i)); }); stageRO.observe(stage);
requestAnimationFrame(loop);
}
