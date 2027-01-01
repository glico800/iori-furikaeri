{
// ===== ここを かえると あそびかたが かわる =====
const LAPS = 10;        // 何周目に かならず 下痢になるか
const TOO_MANY = 12;    // 1周で これだけ タッチしすぎると 下痢になる
const WAIT = 1.5;       // さいごの うんちから、ながすまでの秒数
const GOLD = .06;       // きんの うんちが 出る確率

const $ = id => document.getElementById(id), cv = $('cv'), g = cv.getContext('2d'), stage = $('stage');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, INK = '#43313b', TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], mix = (a, b, t) => a + (b - a) * t, lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = t => { t = lim(t); return t * t * (3 - 2 * t); };

// ================= 音 =================
let ac, out, mute = false; const buf = {};
function audioOn() {
  try {
    if (ac) { ac.resume(); return; } ac = new (window.AudioContext || window.webkitAudioContext)();
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}   // マナーモードでも鳴るように
    out = ac.createDynamicsCompressor(); const v = out.master = ac.createGain(); v.gain.value = .8; out.connect(v); v.connect(ac.destination);
    for (const k in VOICE) ac.decodeAudioData(Uint8Array.from(atob(VOICE[k]), c => c.charCodeAt(0)).buffer, d => buf[k] = d, () => {});
    const n = buf.noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch (e) { ac = null; }
}
function play(name, rate = 1, vol = .8, at = 0) { if (!ac || mute || !buf[name]) return; const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = buf[name]; s.playbackRate.value = rate; v.gain.value = vol; s.connect(v); v.connect(out); s.start(ac.currentTime + at); }
function hiss(type, f0, f1, len, vol, at = 0) { if (!ac || mute) return; const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = buf.noise; s.loop = true; f.type = type; f.Q.value = .8; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); v.gain.setValueAtTime(.001, t); v.gain.linearRampToValueAtTime(vol, t + Math.min(.08, len * .3)); v.gain.setValueAtTime(vol, t + len * .6); v.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f); f.connect(v); v.connect(out); s.start(t, Math.random() * .5); s.stop(t + len); }
function tone(type, f0, f1, len, vol, at = 0) { if (!ac || mute) return; const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v); v.connect(out); o.start(t); o.stop(t + len); }
function buri(n = 2, wet = 0) {             // ブリブリッ
  if (!ac || mute) return; const p = rnd(.8, 1.3);
  for (let i = 0; i < n; i++) {
    const len = wet ? .2 : rnd(.15, .24), t = ac.currentTime + i * (wet ? .15 : .21), o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), am = ac.createGain(), ag = ac.createGain(), f = ac.createBiquadFilter(), v = ac.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(rnd(100, 135) * p, t); o.frequency.linearRampToValueAtTime(rnd(62, 85) * p, t + len); l.type = 'square'; l.frequency.setValueAtTime(rnd(34, 46), t); l.frequency.linearRampToValueAtTime(rnd(20, 28), t + len); lg.gain.value = 30 * p; l.connect(lg); lg.connect(o.frequency); am.gain.value = .55; ag.gain.value = .45; l.connect(ag); ag.connect(am.gain);
    f.type = 'lowpass'; f.frequency.value = wet ? 1500 : 1050; f.Q.value = 4; v.gain.setValueAtTime(.001, t); v.gain.linearRampToValueAtTime(.75, t + .015); v.gain.setValueAtTime(.75, t + len * .7); v.gain.linearRampToValueAtTime(.001, t + len); o.connect(f); f.connect(am); am.connect(v); v.connect(out); o.start(t); l.start(t); o.stop(t + len); l.stop(t + len);
  }
}
const plop = () => { tone('sine', 520, 150, .16, .45); hiss('bandpass', 900, 2200, .16, .15); };
const jaa = () => { hiss('bandpass', 700, 2400, .5, .55); hiss('lowpass', 2600, 380, 1.7, .6, .3); for (let i = 0; i < 6; i++) tone('sine', 260 - i * 20, 120, .12, .2, 1.3 + i * .1); };

// ================= 形 =================
let W, H, S, dpr, B = {};
const oval = (x, y, a, b, c, line, r = 0) => { g.beginPath(); g.ellipse(x, y, Math.max(0, a), Math.max(0, b), r, 0, TAU); if (c) { g.fillStyle = c; g.fill(); } if (line) g.stroke(); };
const box = (x, y, w, h, r, c, line) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (c) { g.fillStyle = c; g.fill(); } if (line) g.stroke(); };
const at = (x, y, s, f, rot = 0, flip = 1) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s * flip, s); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = .035; f(); g.restore(); };
function poo(face, gold, i = 0) {           // うんち。まんなかが (0,0)
  const c = gold ? '#ffcf33' : '#a8703f', hi = gold ? '#fff0a0' : '#c48a55'; g.lineWidth = .05;
  oval(0, .32, .5, .2, c, true); oval(0, .06, .38, .19, c, true); oval(0, -.18, .26, .16, c, true); g.beginPath(); g.moveTo(-.16, -.25); g.quadraticCurveTo(-.02, -.38, .06, -.58); g.quadraticCurveTo(.22, -.4, .16, -.24); g.closePath(); g.fillStyle = c; g.fill(); g.stroke(); oval(-.24, .28, .1, .05, hi, false, -.2); oval(-.18, .02, .07, .045, hi, false, -.3);
  if (face === 'gya') { for (const d of [-1, 1]) { oval(d * .13, -.02, .1, .12, '#fff', true); oval(d * .13, -.02, .03, .035, INK); } oval(0, .24, .11, .13, '#8c1f33', true); }
  else { const bl = (time * .5 + i * .37) % 1 < .06; for (const d of [-1, 1]) { oval(d * .13, .02, .075, bl ? .012 : .095, '#fff', true); if (!bl) oval(d * .13 + .01, .03, .035, .05, INK); } const m = face === 'halo' ? .09 : .045; g.beginPath(); g.moveTo(-.11, .17); g.quadraticCurveTo(0, .17 + m * 2.6, .11, .17); g.closePath(); g.fillStyle = '#8c1f33'; g.fill(); g.stroke(); }
  oval(-.27, .14, .06, .035, 'rgba(255,120,130,.65)'); oval(.27, .14, .06, .035, 'rgba(255,120,130,.65)');
  if (face) { g.lineWidth = .06; for (const d of [-1, 1]) { const w = face === 'gya' ? sin(time * 30 + d) * .12 : d > 0 ? sin(time * 12) * .16 : 0; g.beginPath(); g.moveTo(d * .42, .16); g.quadraticCurveTo(d * .62, .1, d * .68, -.12 + w); g.stroke(); } }
}
function butt(sq, push) {                   // ただの おしり
  g.scale(1 + sq * .12, 1 - sq * .14); const c = '#ffd2b0', d = '#f3b08f';
  const shape = () => { g.beginPath(); g.moveTo(0, -.6); g.bezierCurveTo(.4, -.74, .96, -.5, .96, .02); g.bezierCurveTo(.96, .5, .42, .62, 0, .42); g.bezierCurveTo(-.42, .62, -.96, .5, -.96, .02); g.bezierCurveTo(-.96, -.5, -.4, -.74, 0, -.6); g.closePath(); };
  shape(); g.fillStyle = d; g.fill(); g.save(); g.clip(); oval(-.45, -.12, .53, .52, c); oval(.45, -.12, .53, .52, c); oval(-.6, -.28, .13, .075, 'rgba(255,255,255,.7)', false, -.6); oval(.3, -.32, .1, .06, 'rgba(255,255,255,.7)', false, -.6); oval(-.56, .1, .15, .09, 'rgba(255,120,120,.4)'); oval(.56, .1, .15, .09, 'rgba(255,120,120,.4)'); g.restore(); g.lineWidth = .04; shape(); g.stroke();
  g.beginPath(); g.moveTo(0, .42); g.quadraticCurveTo(-.03 - sq * .05, .05, .02, -.24); g.stroke(); if (push) { g.lineWidth = .03; for (const e of [-1, 1]) for (const k of [0, 1]) { g.beginPath(); g.moveTo(e * (1.06 + k * .06), -.2 + k * .34); g.lineTo(e * (1.2 + k * .06), -.28 + k * .4); g.stroke(); } }
}
function man(p) {                           // すっきりして 立ちあがった人（ふくを きている）
  const { aL = -.3, aR = .3, walk = 0, mood = 'ok', prop } = p, sk = '#ffd9b8', limb = (x, y, a, l, w, c) => { const X = x + sin(a) * l, Y = y + cos(a) * l; for (const [k, q] of [[INK, w + .05], [c, w]]) { g.strokeStyle = k; g.lineWidth = q; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); } g.strokeStyle = INK; g.lineWidth = .03; return [X, Y]; };
  for (const d of [-1, 1]) { const [X, Y] = limb(d * .08, -.27, sin(walk) * d * .7, .22, .11, '#3f6fb5'); oval(X + .02, Y + .02, .085, .045, '#ff8fb0', true); }
  const h1 = limb(-.15, -.52, aL, .27, .09, '#ffce3a'); oval(...h1, .055, .055, sk, true); box(-.2, -.61, .4, .39, .11, '#ffce3a', true); oval(0, -.42, .07, .07, '#fff', true);
  oval(-.21, -.78, .045, .05, sk, true); oval(.21, -.78, .045, .05, sk, true); oval(0, -.8, .215, .2, sk, true); g.save(); g.beginPath(); g.ellipse(0, -.8, .21, .195, 0, 0, TAU); g.clip(); oval(-.02, -1, .3, .14, '#4a342c', false, .1); g.restore(); g.beginPath(); g.moveTo(0, -.99); g.quadraticCurveTo(.02, -1.09, .1, -1.08); g.stroke();
  if (mood === 'ahh') { g.beginPath(); for (const d of [-.09, .09]) { g.moveTo(d - .035, -.79); g.quadraticCurveTo(d, -.85, d + .035, -.79); } g.stroke(); } else for (const d of [-.09, .09]) oval(d, -.8, .024, .034, INK);
  if (mood === 'talk') oval(0, -.69, .04, .02 + .025 * Math.abs(sin(time * 14)), '#a02b3a', true); else { g.beginPath(); g.arc(0, -.73, .05, .25, Math.PI - .25); g.stroke(); } oval(-.145, -.72, .032, .02, 'rgba(255,110,110,.5)'); oval(.145, -.72, .032, .02, 'rgba(255,110,110,.5)');
  const h2 = limb(.15, -.52, aR, .27, .09, '#ffce3a'); if (prop) { g.save(); g.translate(...h2); prop(); g.restore(); } oval(...h2, .055, .055, sk, true);
}
function bubble(text, x, y, px, spiky, k = 1) {
  g.save(); g.font = `${px}px "Mochiy Pop One",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const lines = text.split('\n'), w = Math.max(...lines.map(l => g.measureText(l).width)) / 2 + px * .8, h = px * (lines.length * .62 + (spiky ? .55 : .4)), m = w * (spiky ? 1.22 : 1) + 8, cx = lim(x, m, Math.max(m, W - m));
  g.translate(x, y); g.scale(k, k); g.translate(cx - x, -h - px * .7); const tail = lim(x - cx, -w * .6, w * .6), shape = () => { g.beginPath(); if (spiky) for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, q = i % 2 ? 1 : 1.22; g.lineTo(cos(a) * w * q, sin(a) * h * q); } else g.ellipse(0, 0, w, h, 0, 0, TAU); g.closePath(); g.moveTo(tail + px * .4, h * .7); g.lineTo(x - cx, h + px * .7); g.lineTo(tail - px * .4, h * .7); g.closePath(); };
  g.strokeStyle = INK; g.lineWidth = px * .22; shape(); g.stroke(); shape(); g.fillStyle = '#fff'; g.fill(); g.fillStyle = spiky ? '#d3202f' : INK; lines.forEach((l, i) => g.fillText(l, 0, (i - (lines.length - 1) / 2) * px * 1.2 + px * .04)); g.restore();
}

// ================= トイレ =================
function resize() {
  W = stage.clientWidth; H = stage.clientHeight; if (!W || !H) return; S = Math.min(Math.sqrt(W * H), W * 1.35); dpr = Math.min(devicePixelRatio || 1, 2); cv.width = W * dpr; cv.height = H * dpr;
  const w = Math.min(W * .84, H * .56); B = { x: W / 2, w, seat: H * .47, water: H * .665, bot: H * .84, floor: H * .8 };
}
const bowl = k => { const { x, w, seat, bot } = B, a = w * .5 * k, o = (1 - k) * w * .5; g.beginPath(); g.moveTo(x - a, seat); g.bezierCurveTo(x - a, seat + (bot - seat) * .62, x - a * .62, bot - o, x - a * .3, bot - o); g.lineTo(x + a * .3, bot - o); g.bezierCurveTo(x + a * .62, bot - o, x + a, seat + (bot - seat) * .62, x + a, seat); g.closePath(); };
function room() {
  g.fillStyle = '#8fdcd6'; g.fillRect(0, 0, W, H); const q = S * .11; g.strokeStyle = '#a9e6e1'; g.lineWidth = S * .008; g.beginPath(); for (let x = W / 2 % q; x < W; x += q) { g.moveTo(x, 0); g.lineTo(x, B.floor); } for (let y = 0; y < B.floor; y += q) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke();
  g.fillStyle = '#ffd98f'; g.fillRect(0, B.floor, W, H); g.fillStyle = '#f5c36c'; for (let r = 0; r < 4; r++) for (let i = -1; i < 9; i++) if ((r + i) % 2) g.fillRect(i * W / 7, B.floor + r * (H - B.floor) / 4, W / 7, (H - B.floor) / 4); g.fillStyle = '#fffdf5'; g.fillRect(0, B.floor - S * .02, W, S * .022);
  oval(B.x, B.bot + S * .02, B.w * .62, S * .06, '#ff9db5'); oval(B.x, B.bot + S * .012, B.w * .54, S * .045, '#ffb9cb');           // マット
  g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = S * .008; const { x, w, seat } = B; box(x - w * .38, seat - H * .27, w * .76, H * .3, S * .03, '#fff', true); box(x - w * .42, seat - H * .295, w * .84, H * .045, S * .02, '#fff', true); const lv = lever; g.save(); g.translate(x + w * .39, seat - H * .2); g.rotate(lv * .8); box(-S * .012, -S * .012, S * .1, S * .024, S * .012, '#b9c6cc', true); g.restore(); oval(x + w * .39, seat - H * .2, S * .02, S * .02, '#dfe7ea', true);
  if (paperOn) at(S * .085, H * .3, S * .15, () => { box(-.4, -.42, .8, .1, .04, '#b9c6cc', true); box(-.3, -.3, .6, .5, .07, '#fff', true); box(-.3, .1, .6, .34, .01, '#fff', true); g.setLineDash([.05, .05]); g.lineWidth = .02; g.beginPath(); g.moveTo(-.3, .28); g.lineTo(.3, .28); g.stroke(); g.setLineDash([]); });
}
let lever = 0, paperOn = true;

// ================= あそびの ながれ =================
let scene = 'title', t = 0, time = 0, laps = 0, total = 0, geri = 0, poos = [], tapsNow = 0, quiet = 0, squash = 0, sayTimer, cues = {}, bits = [], spin = 0, brown = 0, last = false;
const once = (k, f) => { if (!cues[k]) { cues[k] = true; f(); } }, to = s => { scene = s; t = 0; cues = {}; };
function say(text, ms = 1500) { clearTimeout(sayTimer); $('say').innerHTML = ''; if (!text) return; const e = document.createElement('span'); e.textContent = text; $('say').append(e); if (ms) sayTimer = setTimeout(() => say(''), ms); }
function hud() { $('lap').textContent = laps; $('num').textContent = total; }
function puff(x, y, cols, n, p) { for (let i = 0; i < n && bits.length < 160; i++) { const a = rnd(0, TAU); bits.push({ x, y, vx: cos(a) * rnd(.2, 1) * S * p, vy: sin(a) * rnd(.2, 1) * S * p - S * p * .6, c: pick(cols), a: 0, r: S * rnd(.006, .015) }); } }
function sit() { to('sit'); poos = []; tapsNow = 0; quiet = 0; spin = 0; brown = 0; lever = 0; last = laps === LAPS - 1; say(last ? 'おなかが… ギュルルル' : 'おしりを タッチ！', last ? 0 : 1800); if (last) { tone('sawtooth', 90, 60, .5, .2, .2); tone('sawtooth', 70, 110, .6, .2, .8); } }
function startGeri() { to('geri'); geri++; total++; hud(); say('げりだー！！', 1500); buri(9, 1); hiss('bandpass', 500, 900, 1.6, .35); }
function tap() {
  if (scene !== 'sit' || t < .3) return; squash = 1; tapsNow++; if (last || tapsNow >= TOO_MANY) return startGeri();
  const gold = Math.random() < GOLD, i = poos.length, slot = [0, -.155, .155, -.29, .29][i % 5] + rnd(-.03, .03); buri(2 + (Math.random() < .3)); total++; hud(); quiet = 0; if (tapsNow === 1) say('ブリブリッ！', 900); if (gold) { say('きんの うんち！！', 1500);[784, 988, 1319].forEach((f, k) => tone('triangle', f, f, .25, .25, .2 + k * .09)); } else if (tapsNow === TOO_MANY - 3) say('おなかが いたくなってきた…', 1500);
  poos.push({ x: 0, y: B.seat, vy: S * .25, tx: slot * B.w, st: 'fall', age: 0, gold, i, s: S * rnd(.13, .165), r: rnd(-.4, .4), row: Math.floor(i / 5) });
}
function flush() { lever = 1; jaa(); spin = .01; }
function step(dt) {
  t += dt; time += dt; squash = Math.max(0, squash - dt * 5); lever = Math.max(0, lever - dt * 1.2); for (const b of bits) { b.a += dt * 1.7; b.vy += S * 1.3 * dt; b.x += b.vx * dt; b.y += b.vy * dt; } bits = bits.filter(b => b.a < 1);
  for (const p of poos) { p.age += dt; if (p.st === 'fall') { p.vy += S * 2.6 * dt; p.y += p.vy * dt; p.x = lim(p.age * 3) * p.tx; if (p.y >= B.water) { p.st = 'float'; p.age = 0; plop(); puff(B.x + p.x, B.water, ['#d8f6ff', '#8fd8f2'], 8, .3); if (poos.filter(o => o.halo && o.age < .5).length < 2) { p.halo = true; play('halo', p.gold ? 1.25 : rnd(.92, 1.15), .85, .12); } } } }
  if (scene === 'sit') { if (poos.length && poos.every(p => p.st === 'float') && (quiet += dt) > WAIT) { to('gya'); say('ギャー！！', 1500); poos.slice(0, 5).forEach((_, i) => play('gya', rnd(.9, 1.25), poos.length > 1 ? .5 : .85, i * .08)); } }
  else if (scene === 'gya') { if (t > .75) once('f', () => { flush(); say('ジャーーー', 1500); }); if (spin) spin += dt; if (t > 2.9) { laps++; hud(); sit(); if (!last) say(`${laps}しゅう！`, 1000); } }
  else if (scene === 'geri') { brown = ease((t - .5) / 1.1); squash = t < 1.7 ? .5 + .5 * sin(time * 40) : squash; if (t < 1.8 && Math.random() < dt * 40) puff(B.x + rnd(-.1, .1) * B.w, B.water, ['#a8703f', '#8f5a30', '#c48a55'], 2, .35); if (t > 2.1) once('h', () => play('geri', 1, 1)); if (t > 4) to('stand'); }
  else if (scene === 'stand') {
    if (t > .1) once('up', () => { tone('sine', 300, 800, .25, .25); say('スッキリ！', 1300); }); if (t > 2.3) once('fl', () => { flush(); say('ジャーーー', 1600); play('gya', .7, .8, .1); }); if (spin) { spin += dt; brown = 1 - ease((spin - .3) / 1.5); }
    if (t > 4.6) once('wipe', () => say('トイレットペーパーで ふきふき', 2000)); if (t > 4.7 && t < 6.6 && Math.floor(t * 5) !== Math.floor((t - dt) * 5)) hiss('bandpass', 3800, 2600, .1, .22);
    if (t > 7) once('mama', () => { say(''); play('mama', 1, 1); }); if (t > 9.3) once('hai', () => play('hai', 1, .9)); if (t > 10) once('memo', () => { tone('triangle', 880, 1320, .2, .25, .5); tone('triangle', 880, 1320, .2, .25, 1); });
    if (t > 12.6) once('back', () => say('また うんこ してくる！', 1500)); if (t > 14.4) { laps = last ? 0 : laps + 1; hud(); squash = 1; tone('sine', 110, 45, .2, .5); sit(); }
  }
}

// ================= 描く =================
function draw() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0); const st = scene === 'stand'; paperOn = !(st && t > 4.4 && t < 7); room();
  const { x, w, seat, water, bot } = B, up = st ? ease(t * 1.4) - ease((t - 13.7) * 1.6) : 0;
  g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = S * .009; bowl(1); g.fillStyle = '#fff'; g.fill(); g.stroke(); box(x - w * .23, bot - S * .02, w * .46, H * .06, S * .025, '#fff', true); g.fillStyle = 'rgba(80,110,140,.14)'; g.save(); bowl(1); g.clip(); g.fillRect(x + w * .3, seat, w * .3, bot); g.restore();
  g.save(); bowl(.86); g.fillStyle = '#dff3f8'; g.fill(); g.stroke(); g.clip();               // なかが 見える べんき
  const k = spin ? lim(spin / 1.7) : 0, wy = water + (spin ? sin(k * Math.PI) * (bot - water) * .55 : 0), wave = a => sin(a * 9 + time * 3) * S * .006 * (spin ? 3 : 1); const wc = (a, b) => { const A = [[95, 200, 236], [165, 112, 62]], B2 = [[58, 160, 214], [130, 82, 42]]; return `rgb(${[0, 1, 2].map(i => Math.round(mix((a ? B2 : A)[0][i], (a ? B2 : A)[1][i], b)))})`; };
  g.fillStyle = wc(0, brown); g.beginPath(); g.moveTo(x - w, H); for (let i = 0; i <= 20; i++) { const u = i / 20; g.lineTo(x - w * .5 + u * w, wy + wave(u) + (spin ? Math.abs(u - .5) * -S * .1 * sin(k * Math.PI) : 0)); } g.lineTo(x + w, H); g.fill(); g.fillStyle = wc(1, brown); g.fillRect(x - w, wy + S * .1, w * 2, H);
  if (scene === 'geri' && t < 2) { const e = ease(t * 5), off = ease((t - 1.6) * 4), sw = w * .15; for (const [c, q] of [[INK, sw + S * .016], ['#a8703f', sw], ['#c48a55', sw * .4]]) { g.strokeStyle = c; g.lineWidth = q; g.beginPath(); for (let i = 0; i <= 14; i++) { const u = mix(off, e, i / 14); g.lineTo(x + sin(u * 9 - time * 26) * w * .03 * u, mix(seat - S * .02, water + S * .03, u)); } g.stroke(); } g.strokeStyle = INK; }
  if (!(spin && k > .96)) for (const p of poos) { const fl = p.st === 'float', sw = spin ? (1 - k) : 1, a = spin * spin * 8 + p.i; let px = x + p.x * sw, py = fl ? wy - S * .035 - p.row * S * .1 + sin(time * 3 + p.i * 1.4) * S * .008 : p.y; if (spin && fl) { px = x + (p.x + 0) * cos(spin * spin * 7) * sw + sin(a) * S * .05 * sw; py += k * k * (bot - water) * 1.5; } const z = p.s * (spin ? Math.max(0, 1 - k * .75) : 1) * (fl ? 1 : lim(.5 + p.age * 3)); at(px, py, z, () => poo(scene === 'gya' ? 'gya' : fl && p.age < 1.3 ? 'halo' : fl ? 'ok' : '', p.gold, p.i), spin ? a * 1.4 : p.r * (fl ? .3 * sin(time * 2 + p.i) : 1)); }
  if (brown > .5 && (scene === 'geri' && t > 1.7 || st)) { const q = S * .3 * (st && spin ? 1 - k : ease((t - (st ? -9 : 1.7)) * 4)), gy = st && spin; at(x, wy + S * .02 + sin(time * 4) * S * .006, q, () => { if (gy) g.rotate(spin * spin * 9); g.lineWidth = .025; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, r = 1 + .06 * sin(a * 5 + time * 6); g.lineTo(cos(a) * .62 * r, sin(a) * .24 * r); } g.closePath(); g.fillStyle = '#b97f4a'; g.fill(); g.stroke(); for (const d of [-1, 1]) { oval(d * .17, -.06, .08, .085, '#fff', true); oval(d * .17 + (gy ? 0 : .02 * sin(time * 3)), -.05, .035, .04, INK); } oval(0, .09, .1, gy ? .1 : .03 + .05 * Math.abs(sin(time * 8)), '#7a1f2e', true); }); }
  if (spin && k < 1) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = S * .01; for (let i = 0; i < 4; i++) { const r = w * (.4 - i * .085) * (1 - k * .5), a = time * 11 + i; g.beginPath(); g.ellipse(x, wy + S * .015 + i * S * .035, r, r * .2, 0, a, a + 3.6); g.stroke(); } }
  g.restore();
  const b = w * .43, by = seat - b * .33 - up * (H * .5 + b); g.strokeStyle = INK; g.lineWidth = S * .009; box(x - w * .55, seat - S * .035, w * 1.1, S * .06, S * .03, '#ffb3c6', true); if (up < 1) at(x + (scene === 'geri' && t < 1.7 && !calm ? sin(time * 50) * S * .006 : 0), by, b, () => butt(squash, squash > .4)); box(x - w * .55, seat - S * .004, w * 1.1, S * .032, S * .016, '#ff9db5', true);
  for (const p of poos) if (p.st === 'float' && p.halo && scene === 'sit' && p.age > .08 && p.age < 1.15) bubble('ハロー！', x + p.x, wy - S * .13 - p.row * S * .1, S * .046, false, Math.min(1, p.age * 9));
  if (scene === 'geri' && t > 2 && t < 3.9) bubble('ハロォ〜〜', x, wy - S * .08, S * .055, false, lim((t - 2) * 6));
  if (st) {
    const inn = ease((t - .8) / 1), outt = ease((t - 12.8) / 1.1), z = S * .52, mx = mix(W + z * .4, W * .76, inn) + outt * W * .6, my = H * .955, walk = inn < 1 || outt > 0 ? time * 13 : 0, wipe = t > 4.6 && t < 6.8, talk = t > 7 && t < 9.2, pull = t > 1.9 && t < 2.9;
    at(mx, my - Math.abs(sin(walk)) * S * .012, z, () => man({ walk, mood: wipe || t > 3 && t < 4.6 ? 'ahh' : talk ? 'talk' : 'ok', aL: pull ? -2.5 : talk ? -2.3 : -.35, aR: wipe ? 1 + .5 * sin(time * 16) : .35, prop: wipe ? () => { g.lineWidth = .025; g.beginPath(); g.moveTo(-.04, 0); g.bezierCurveTo(.1, .16, -.06 + .06 * sin(time * 16), .26, .06, .44); g.lineTo(.17, .4); g.bezierCurveTo(.06, .24, .22, .14, .08, -.04); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.stroke(); box(-.09, -.09, .2, .16, .04, '#fff', true); oval(.01, -.01, .04, .04, '#c9a678', true); } : null }), 0, wipe ? -1 : 1);
    if (t > 7 && t < 9.3) bubble('ママ！ トイレメモ\nしといて！', mx - z * .05, my - z * 1.06, S * .052, false, lim((t - 7) * 6)); if (t > 9.3 && t < 12.4) bubble('はーい！', S * .02, H * .36, S * .055, false, lim((t - 9.3) * 6));
    if (t > 9.9 && t < 12.9) { const e = ease((t - 9.9) * 3) * (1 - ease((t - 12.5) * 3)); at(W * .33, mix(H * 1.35, H * .62, e), S * .5, () => { box(-.46, -.52, .92, 1.04, .05, '#ffce3a', true); box(-.4, -.4, .8, .88, .03, '#fffdf5', true); g.lineWidth = .02; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * .12, -.58); g.lineTo(i * .12, -.44); g.stroke(); } g.fillStyle = INK; g.textAlign = 'center'; g.font = '.115px "Mochiy Pop One",sans-serif'; g.fillText('トイレメモ', 0, -.24); g.strokeStyle = '#e6d9c0'; g.lineWidth = .012; for (const y of [-.17, .1, .37]) { g.beginPath(); g.moveTo(-.34, y); g.lineTo(.34, y); g.stroke(); } g.strokeStyle = INK; g.textAlign = 'left'; g.font = '.1px "Mochiy Pop One",sans-serif'; if (t > 10.5) g.fillText(`うんち ${total - geri}こ`, -.32, .03); if (t > 11) { g.fillStyle = '#c0392b'; g.fillText(`げり ${geri}かい`, -.32, .3); } }, -.05); }
  }
  for (const q of bits) { g.globalAlpha = 1 - q.a; oval(q.x, q.y, q.r, q.r, q.c); } g.globalAlpha = 1; if (scene === 'title') { g.fillStyle = 'rgba(30,90,90,.22)'; g.fillRect(0, 0, W, H); }
}

stage.addEventListener('pointerdown', e => { if (!e.target.closest('button')) tap(); });
addEventListener('keydown', e => { if (e.code === 'Space' && !e.repeat && scene !== 'title') { e.preventDefault(); tap(); } });
$('go').addEventListener('click', () => { audioOn(); $('title').hidden = true; $('hud').hidden = false; sit(); });
for (const n of ['pointerdown', 'pointerup', 'touchend', 'click']) addEventListener(n, () => { if (ac && ac.state !== 'running') ac.resume().catch(() => {}); }, true);   // 音が止まっても つぎのタッチで もどす
$('mute').addEventListener('click', () => { mute = !mute; $('mute').setAttribute('aria-pressed', mute); $('mute').setAttribute('aria-label', mute ? 'おとを だす' : 'おとを けす'); if (out) out.master.gain.value = mute ? 0 : .8; });
let prev = 0;
function loop(n) { const dt = Math.min(.05, (n - prev) / 1000 || 0); prev = n; if (W && H) { step(dt); draw(); } requestAnimationFrame(loop); }
resize(); const stageRO = new ResizeObserver(resize); stageRO.observe(stage); requestAnimationFrame(loop);
}
