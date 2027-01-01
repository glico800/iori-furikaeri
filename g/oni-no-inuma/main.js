// ===== ここを かえると あそびかたが かわる =====
// レベル。[最初, 最後] の数字は、3周のあいだに 最初 → 最後 に近づく
//   make = うんこ1個が出るまでの秒数
//   sign = 「鬼だ！」が出てから、鬼が見るまでの秒数（この間に指を離す。短いほど難しい）
//   look = 鬼が見ている秒数
//   gap  = 鬼がいない秒数の [いちばん短い, いちばん長い]
//   back = 途中で離したうんこが、引っこむ速さ（大きいほど難しい）
//   again = 帰ったふりをして、すぐまた来る割合    fake = 鬼じゃなくて、うさぎが来る割合
const LEVELS = {
  easy:   { name: '優しい', make: .62, sign: [1.3, 1.05], look: [1.0, 1.4], gap: [2.4, 4.2], back: .3, again: 0,   fake: 0 },
  normal: { name: '普通',   make: .68, sign: [.88, .7],   look: [1.0, 1.7], gap: [1.7, 3.8], back: .8, again: .1,  fake: .1 },
  hard:   { name: '難しい', make: .7,  sign: [.62, .5],   look: [.9, 1.9],  gap: [1.2, 3.4], back: 1.6, again: .2, fake: .18 },
  oni:    { name: '鬼',     make: .72, sign: [.42, .34],  look: [.6, 2.2],  gap: [.9, 3.0],  back: 3,  again: .3,  fake: .22 },
};
const GOAL = 10;               // 1周で出す うんこの数
const LAPS = 3;                // 何周でクリアか
const HEARTS = 3;              // 何回 鬼の前でうんこをしたら ゲームオーバーか
const GYA_TIME = 1.9;          // 鬼が「ギャー！」と逃げていく秒数
const LAP_TIME = 1.3;          // 次の周が始まるまでの秒数

// 1周ごとの景色と、鬼の色
const SCENES = [
  { sky: ['#6fd0ee', '#d9f5f2'], far: '#7fb8a4', hill: '#5bae52', land: '#93d05c', dot: '#7dbb48', oni: '#ea4335' },   // 昼。赤鬼
  { sky: ['#f58a4b', '#ffe09a'], far: '#c97a62', hill: '#8f8a3c', land: '#d9b04c', dot: '#c09438', oni: '#3a7fe0' },   // 夕方。青鬼
  { sky: ['#20265e', '#5a5aa8'], far: '#3d4585', hill: '#2f6a62', land: '#4b9270', dot: '#3c7a5e', oni: '#b05ad0' },   // 夜。紫鬼
];

// ================= 便利な道具 =================
const $ = id => document.getElementById(id);
const stage = $('stage'), cv = $('cv'), g = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const INK = '#3a2016', TAU = Math.PI * 2, { sin, cos, abs, min, max, floor, PI } = Math;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[floor(Math.random() * a.length)];
const mix = (a, b, t) => a + (b - a) * t;
const lim = (v, a = 0, b = 1) => max(a, min(b, v));
const ease = t => { t = lim(t); return t * t * (3 - 2 * t); };
const boing = t => { t = lim(t); return t >= 1 ? 1 : 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2; };   // ちょっと行きすぎて戻る

// ================= 音（声のほかは、ぜんぶその場で合成） =================
let ac, out, noise, mute = false, talking, wanted = '';
const clips = {};
function audioOn() {
  try {
    if (ac) { ac.resume(); return; }
    ac = new (window.AudioContext || window.webkitAudioContext)();
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}  // マナーモードでも鳴るように
    out = ac.createGain(); out.gain.value = mute ? 0 : .7; out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // 声（MP3）を 読みこんでおく
    if (typeof VOICE !== 'undefined') for (const k in VOICE) {
      const b = Uint8Array.from(atob(VOICE[k]), c => c.charCodeAt(0));
      ac.decodeAudioData(b.buffer, a => { clips[k] = a; if (k === wanted) voice(k); }, () => {});
    }
  } catch (e) { ac = null; }
}
const hush = () => { wanted = ''; if (talking) try { talking.stop(); } catch (e) {} };
function voice(k) {
  if (!ac) return;
  if (!clips[k]) { wanted = k; return; }      // まだ読みこみ中。読みこめたら しゃべる
  hush(); const s = ac.createBufferSource(); s.buffer = clips[k]; s.connect(out); s.start(); talking = s;
}
// 1つの音。f0 から f1 へ高さが変わる。at 秒あとに鳴る
function tone(type, f0, f1, len, vol, at = 0) {
  if (!ac) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(v); v.connect(out); o.start(t); o.stop(t + len);
}
// ザーという音
function hiss(freq, len, vol) {
  if (!ac) return;
  const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();
  s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq;
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len);
  s.connect(f); f.connect(v); v.connect(out); s.start(t); s.stop(t + len);
}
const sound = {
  buri: () => { const f = rnd(70, 105) + poo * 45; tone('sawtooth', f, f * .8, .07, .22); hiss(rnd(250, 420), .05, .35); },   // ブリブリ（押している間）
  pon: () => { tone('sine', 300, 90, .13, .55); tone('triangle', 620 + made * 60, 900 + made * 60, .1, .22, .04); },        // うんこが1個できた
  oni: () => { tone('square', 988, 988, .06, .2); tone('square', 740, 740, .12, .2, .07); tone('sine', 110, 45, .25, .7); },
  gasa: () => [0, .09, .18].forEach(() => hiss(rnd(2500, 4000), .16, .3)),
  hop: () => tone('sine', 420, 880, .13, .3),
  safe: () => { tone('triangle', 880, 880, .07, .2); tone('triangle', 1320, 1320, .16, .2, .06); },
  hit: () => { hiss(500, .2, 1); tone('sine', 280, 60, .18, .5); },
  run: () => { for (let i = 0; i < 9; i++) tone('square', i % 2 ? 300 : 240, 180, .05, .12, i * .11); },
  lap: () => [659, 880, 1175].forEach((f, i) => tone('triangle', f, f, .2, .3, i * .08)),
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone('triangle', f, f, i > 4 ? .6 : .16, .32, i * .11)),
  lose: () => [392, 370, 349, 262].forEach((f, i) => tone('triangle', f, i > 2 ? f * .8 : f, i > 2 ? .7 : .2, .32, i * .2)),
};
// のんきな音楽。鬼が来ると止まる（音だけでも 鬼が来たのが分かる）
const TUNE = [392, 0, 330, 392, 440, 0, 392, 0, 330, 0, 294, 330, 262, 0, 0, 0];
let beat = 0, beatT = 0;
function music(dt) {
  if (o.st !== 'away' && o.st !== 'fake') return;
  if ((beatT -= dt) > 0) return;
  beatT = [.2, .18, .16][lap]; const f = TUNE[beat++ % TUNE.length]; if (f) tone('triangle', f, f * .99, .13, .1); if (beat % 4 === 1) tone('sine', 131, 100, .12, .2);
}

// ================= 絵の道具 =================
let W = 0, H = 0, U = 1, dpr = 1, time = 0, R = {};
const fill = (c, line) => { if (c) { g.fillStyle = c; g.fill(); } if (line) g.stroke(); };
const oval = (x, y, a, b, c, line, r = 0) => { g.beginPath(); g.ellipse(x, y, max(0, a), max(0, b), r, 0, TAU); fill(c, line); };
const box = (x, y, w, h, r, c, line) => { g.beginPath(); g.roundRect(x, y, w, h, r); fill(c, line); };
const poly = (c, line, ...p) => { g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); fill(c, line); };
const seg = (...p) => { g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.stroke(); };
// (x, y) を中心に、大きさ s で描く。線の太さは いつも同じくらい
const at = (x, y, s, f, rot = 0, sx = 1, sy = 1) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s * sx, s * sy); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = U * .0125 / s; f(); g.restore(); };
// 太い線（ふちどりつき）。腕や足に使う
const limb = (w, c, ...p) => { const l = g.lineWidth; g.lineWidth = w + l * 2; seg(...p); g.strokeStyle = c; g.lineWidth = w; seg(...p); g.strokeStyle = INK; g.lineWidth = l; };
const words = (t, x, y, size, col, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.font = `${size}px "Mochiy Pop One","Hiragino Maru Gothic ProN",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * .24; g.strokeStyle = INK; g.strokeText(t, 0, 0); g.fillStyle = col; g.fillText(t, 0, 0); g.restore(); };

// ----- うんこ。底の真ん中が (0,0)、高さ1 -----
function unko(face = true, gold = false) {
  const c = gold ? '#ffc928' : '#a8622a', d = gold ? '#e09a12' : '#8a4a1a';
  g.beginPath(); g.moveTo(.06, -1); g.quadraticCurveTo(.3, -.84, .22, -.68); g.quadraticCurveTo(.46, -.6, .36, -.4); g.quadraticCurveTo(.64, -.32, .56, -.12); g.quadraticCurveTo(.5, 0, .3, 0);
  g.lineTo(-.3, 0); g.quadraticCurveTo(-.5, 0, -.56, -.12); g.quadraticCurveTo(-.64, -.32, -.36, -.4); g.quadraticCurveTo(-.46, -.6, -.22, -.68); g.quadraticCurveTo(-.2, -.82, .06, -1); g.closePath(); fill(c, true);
  g.save(); g.strokeStyle = d; g.beginPath(); g.moveTo(-.3, -.38); g.quadraticCurveTo(.05, -.28, .32, -.4); g.moveTo(-.17, -.67); g.quadraticCurveTo(.04, -.6, .18, -.68); g.stroke(); g.restore();
  oval(-.36, -.24, .07, .04, 'rgba(255,255,255,.55)', false, -.5); oval(-.2, -.54, .05, .03, 'rgba(255,255,255,.55)', false, -.5);
  if (face) { for (const s of [-1, 1]) oval(s * .15, -.24, .05, .07, '#fff', false), oval(s * .15, -.23, .028, .045, INK); g.beginPath(); g.arc(0, -.17, .06, .1 * PI, .9 * PI); g.stroke(); }
}

// ----- サル。足もとが (0,0)、高さ1。お尻は右側。mood: calm / push / oops / joy -----
function monkey(mood, ph = 0) {
  const fur = '#b9713a', skin = '#ffd9ae', red = '#f2705c', push = mood === 'push', joy = mood === 'joy', j = push && !calm ? sin(ph * 60) * .008 : 0;
  // しっぽ
  g.save(); g.beginPath(); g.moveTo(.24, -.2); g.bezierCurveTo(.5, -.3, .3, -.62, .52 + sin(ph * 4) * .03, -.62); const l = g.lineWidth; g.lineWidth = .06 + l * 2; g.stroke(); g.strokeStyle = fur; g.lineWidth = .06; g.stroke(); g.restore();
  // 足と、赤いお尻
  oval(.2, -.13, .15, .13, red, true);
  if (joy) { limb(.09, fur, [-.12, -.18], [-.16, -.03]); limb(.09, fur, [.08, -.18], [.12, -.03]); }
  oval(-.24, -.045, .13, .05, skin, true); oval(.02, -.045, .13, .05, skin, true);
  // 体と、青いはっぴ
  oval(j, -.28, .27, .25, fur, true);
  g.beginPath(); g.moveTo(-.2, -.45); g.lineTo(.2, -.45); g.quadraticCurveTo(.3, -.28, .22, -.17); g.lineTo(-.26, -.17); g.quadraticCurveTo(-.31, -.3, -.2, -.45); g.closePath(); fill('#2f8fd8', true);
  poly('#fff', true, [-.1, -.45], [.03, -.45], [-.04, -.17], [-.11, -.17]);
  // 腕
  if (joy) for (const s of [-1, 1]) { const w = sin(ph * 9 + s) * .05; limb(.08, '#2f8fd8', [s * .2, -.38], [s * .36, -.55 + w]); oval(s * .4, -.62 + w, .06, .06, skin, true); }
  else if (push) for (const x of [-.27, .13]) { limb(.08, '#2f8fd8', [x, -.38], [x - .04, -.24]); oval(x - .05, -.18, .06, .055, skin, true); }
  else if (mood === 'oops') for (const s of [-1, 1]) { limb(.08, '#2f8fd8', [s * .22, -.38], [s * .32, -.47]); oval(s * .28, -.55, .06, .06, skin, true); }
  else { limb(.08, '#2f8fd8', [-.2, -.36], [-.32, -.25], [-.22, -.2]); limb(.08, '#2f8fd8', [.2, -.36], [.3, -.26], [.16, -.2]); }
  // 頭
  const hy = -.7 + (push ? .02 : 0) + j;
  for (const s of [-1, 1]) { oval(s * .31, hy, .085, .095, fur, true); oval(s * .31, hy, .045, .055, skin); }
  oval(0, hy, .29, .265, fur, true);
  const f = push ? '#ff9a80' : skin; g.beginPath(); g.ellipse(-.095, hy - .01, .14, .13, 0, 0, TAU); g.ellipse(.095, hy - .01, .14, .13, 0, 0, TAU); g.fillStyle = f; g.fill(); oval(0, hy + .1, .19, .13, f);
  // 日の丸のはちまき（桃のもよう）
  g.beginPath(); g.moveTo(-.265, hy - .11); g.quadraticCurveTo(0, hy - .22, .265, hy - .11); g.lineTo(.24, hy - .185); g.quadraticCurveTo(0, hy - .29, -.24, hy - .185); g.closePath(); fill('#fff', true);
  poly('#fff', true, [.25, hy - .15], [.4, hy - .24 + sin(ph * 7) * .02], [.42, hy - .13]); oval(0, hy - .205, .035, .032, '#ff7f9c');
  // 顔
  for (const s of [-1, 1]) {
    const x = s * .1, y = hy;
    if (push) { seg([x - s * .045, y - .045], [x + s * .03 - s * .05, y - .005], [x - s * .045 + 0, y + .035]); g.beginPath(); }
    else if (joy) { g.beginPath(); g.arc(x, y + .01, .042, PI, 0); g.stroke(); }
    else { const w = mood === 'oops'; oval(x, y, w ? .062 : .045, w ? .075 : .06, '#fff', true); oval(x + (w ? 0 : .012), y - (w ? 0 : .012), .024, .032, INK); }
  }
  oval(-.02, hy + .065, .01, .012, INK); oval(.02, hy + .065, .01, .012, INK);
  if (push) { g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo(-.075 + i * .025, hy + .13 + (i % 2 ? .014 : -.014)); g.stroke(); for (const s of [-1, 1]) { const q = (ph * 2.4 + (s > 0 ? .5 : 0)) % 1; oval(s * (.3 + q * .16), hy - .16 - q * .1, .022, .032, '#8fe0ff', true, s * .7); } }
  else if (joy) { g.beginPath(); g.arc(0, hy + .1, .075, 0, PI); g.closePath(); fill('#a8323c', true); }
  else if (mood === 'oops') oval(0, hy + .14, .045, .05, '#a8323c', true);
  else oval(0, hy + .135, .028, .03, '#a8323c', true);     // 口笛
}

// ----- 鬼。足もとが (0,0)、高さ1。mood: look / hm / gya。hat = 頭にうんこ -----
function oni(c, mood, ph = 0, hat = 0) {
  const gya = mood === 'gya', run = gya ? sin(ph * 26) : 0;
  // 足
  for (const s of [-1, 1]) { const up = gya ? max(0, run * s) * .13 : 0; limb(.11, c, [s * .13, -.2], [s * .15 + (gya ? up * .5 : 0), -.05 - up]); oval(s * .17 + (gya ? up * .5 : 0), -.035 - up, .1, .045, c, true); }
  // 金棒
  if (!gya) { g.save(); g.translate(.4, -.28); g.rotate(.22 + sin(ph * 3) * .04); g.beginPath(); g.moveTo(-.03, .16); g.lineTo(-.09, -.42); g.quadraticCurveTo(0, -.52, .09, -.42); g.lineTo(.03, .16); g.closePath(); fill('#6d6f80', true); for (const [x, y] of [[-.035, -.36], [.04, -.36], [0, -.25], [-.03, -.13], [.03, -.13]]) oval(x, y, .018, .018, '#e8e9f2'); g.restore(); }
  // 体と、トラのパンツ
  oval(0, -.31, .26, .21, c, true);
  g.save(); g.beginPath(); g.moveTo(-.255, -.27); g.lineTo(.255, -.27); g.quadraticCurveTo(.25, -.12, .19, -.12); g.lineTo(.07, -.13); g.lineTo(0, -.18); g.lineTo(-.07, -.13); g.lineTo(-.19, -.12); g.quadraticCurveTo(-.25, -.12, -.255, -.27); g.closePath(); fill('#ffcf33', true); g.clip();
  for (const x of [-.18, -.06, .08, .19]) poly(INK, false, [x - .025, -.28], [x + .025, -.28], [x + .005, -.19]); g.restore();
  oval(0, -.34, .012, .012, INK);
  // 腕
  for (const s of [-1, 1]) {
    if (gya) { const w = sin(ph * 22 + s) * .06; limb(.09, c, [s * .22, -.38], [s * .4, -.52], [s * .36 + w, -.72]); oval(s * .36 + w, -.75, .06, .06, c, true); }
    else { limb(.09, c, [s * .22, -.38], [s * .38, -.28]); oval(s * .39, -.27, .06, .055, c, true); }
  }
  // もじゃもじゃの髪、つの
  const hy = -.66; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * .07, hy - .22); g.quadraticCurveTo(s * .12, hy - .42, s * .25, hy - .44); g.quadraticCurveTo(s * .25, hy - .28, s * .23, hy - .14); g.closePath(); fill('#fff0b0', true); seg([s * .12, hy - .31], [s * .235, hy - .31]); }
  for (const s of [-1, 1]) poly(c, true, [s * .27, hy - .07], [s * .42, hy - .06], [s * .29, hy + .08]);
  oval(0, hy, .31, .255, c, true);
  g.beginPath(); for (let i = 0; i < 7; i++) { const a = PI * (1.07 + i * .143); g.moveTo(cos(a) * .27 + .075, hy + sin(a) * .22); g.arc(cos(a) * .27, hy + sin(a) * .22, .075, 0, TAU); } fill('#4a2a1c', true);
  // 顔
  for (const s of [-1, 1]) {
    const x = s * .115, y = hy - .015;
    if (gya) { oval(x, y, .08, .09, '#fff', true); oval(x, y, .018, .022, INK); const q = (ph * 3 + (s > 0 ? .5 : 0)) % 1; oval(s * (.27 + q * .2), y + q * .1, .026, .04, '#8fe0ff', true, s * -.6); }
    else { const e = mood === 'look' ? sin(ph * 5) * .03 : 0; oval(x, y, .068, .066, '#fff', true); oval(x + e, y + .012, .028, .034, INK); g.lineWidth *= 2.6; seg([x + s * .085, y - .115], [x - s * .06, y - .062]); g.lineWidth /= 2.6; }
  }
  oval(0, hy + .065, .05, .035, 'rgba(255,255,255,.3)', true);
  if (gya) { g.beginPath(); g.ellipse(0, hy + .165, .12, .085, 0, 0, TAU); fill('#7a1c22', true); oval(0, hy + .21, .06, .032, '#ff8a8a'); }
  else { g.beginPath(); g.moveTo(-.13, hy + .15); g.quadraticCurveTo(0, hy + (mood === 'hm' ? .1 : .19), .13, hy + .15); g.stroke(); }
  for (const s of [-1, 1]) poly('#fff', true, [s * .11, hy + .15 - (gya ? .04 : 0)], [s * .055, hy + .16 - (gya ? .05 : 0)], [s * .085, hy + .09 - (gya ? .05 : 0)]);
  if (hat) at2(0, hy - .16, .44, () => { oval(0, 0, .72, .13, '#a8622a', true); unko(true); }, run * .1);
}
// at と同じ。もう大きさを変えたあとの、小さい部品用
const at2 = (x, y, s, f, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.lineWidth /= s; f(); g.restore(); };

// ----- うさぎ（鬼だと思ったら、うさぎ） -----
function usagi(ph) {
  oval(0, -.22, .25, .22, '#fff', true);
  for (const s of [-1, 1]) { g.save(); g.translate(s * .11, -.72); g.rotate(s * .16 + sin(ph * 8) * .06); oval(0, -.17, .07, .2, '#fff', true); oval(0, -.16, .032, .14, '#ffb0c0'); g.restore(); }
  oval(0, -.55, .27, .22, '#fff', true);
  for (const s of [-1, 1]) { oval(s * .1, -.57, .028, .042, INK); oval(s * .18, -.48, .045, .028, '#ffb0c0'); }
  oval(0, -.51, .022, .016, '#ff7f9c'); g.beginPath(); g.arc(-.03, -.485, .03, 0, PI); g.moveTo(.06, -.485); g.arc(.03, -.485, .03, 0, PI); g.stroke();
}

// ================= 景色 =================
function resize() {
  dpr = min(2, window.devicePixelRatio || 1); W = stage.clientWidth; H = stage.clientHeight; cv.width = W * dpr; cv.height = H * dpr;
  const wide = W > H * 1.1; U = min(W, H * (wide ? .72 : .52));
  // hy = 山の線、gy = サルと うんこの足もと、cx = 真ん中
  R = { wide, cx: W * (wide ? .47 : .5), hy: H * (wide ? .56 : .475), gy: wide ? H * .9 : min(H * .765, H - 178) };
}
const spot = () => ({ x: R.cx - U * .23, y: R.gy - U * .13 });            // サルがすわる場所（切り株の上）
const butt = () => { const s = spot(); return { x: s.x + U * .115, y: s.y - U * .055 }; };   // うんこが出る場所
// 10個を 4・3・2・1 のピラミッドに積む
const heap = i => { let r = 0, n = i; while (n >= 4 - r) n -= 4 - r++; return { x: R.cx + U * (.12 + (n + r / 2) * .108), y: R.gy - r * U * .083 }; };

function scene(k) {
  const s = SCENES[k], { cx, hy, gy } = R, sky = g.createLinearGradient(0, 0, 0, hy); sky.addColorStop(0, s.sky[0]); sky.addColorStop(1, s.sky[1]); g.fillStyle = sky; g.fillRect(0, 0, W, hy + 2);
  g.strokeStyle = INK; g.lineWidth = U * .0125; g.lineJoin = g.lineCap = 'round';
  // 太陽か月、雲か星
  oval(cx + min(W * .33, U * .7), hy * .42, U * .075, U * .075, k === 2 ? '#fff3b8' : k ? '#ff5d3a' : '#fff06a', true);
  if (k === 2) for (let i = 0; i < 22; i++) oval((i * 137 % 100) / 100 * W, (i * 61 % 83) / 100 * hy, U * (i % 3 ? .005 : .009), U * (i % 3 ? .005 : .009), '#fff');
  else for (const [x, y, z, v] of [[.12, .3, 1, .008], [.55, .5, .75, .012], [.9, .72, .9, .006]]) at(((x + time * v) % 1.3 - .15) * W, hy * y, U * .11 * z, () => { g.beginPath(); g.arc(-.6, 0, .4, 0, TAU); g.arc(0, -.25, .55, 0, TAU); g.arc(.65, 0, .4, 0, TAU); g.rect(-.6, 0, 1.25, .4); g.fillStyle = k ? '#ffe9c4' : '#fff'; g.fill(); });
  // 遠くの、とがった山
  g.beginPath(); g.moveTo(-9, hy + 9); const n = max(4, floor(W / U * 5)); for (let i = 0; i <= n; i++) g.lineTo(i / n * W, hy - U * (i % 2 ? .2 : .07) * (1 + .3 * sin(i * 5))); g.lineTo(W + 9, hy + 9); g.closePath(); fill(s.far);
}
// 鬼が出てくる丘と、手前の地面
function land(k) {
  const s = SCENES[k], { cx, hy, gy } = R; g.strokeStyle = INK; g.lineWidth = U * .0125;
  g.beginPath(); g.moveTo(-9, H + 9); g.lineTo(-9, hy + U * .05); g.quadraticCurveTo(cx, hy - U * .07, W + 9, hy + U * .05); g.lineTo(W + 9, H + 9); g.closePath(); fill(s.hill, true);
  for (const [x, z] of [[-.46, 1], [.45, 1.15], [-.85, .8], [.95, .9], [-1.2, 1.1], [1.35, .8]]) at(cx + x * U, hy + U * .07, U * .13 * z, () => { g.beginPath(); g.arc(-.6, -.25, .4, PI * .7, PI * 1.6); g.arc(0, -.5, .5, PI * 1.1, PI * 1.9); g.arc(.6, -.25, .4, PI * 1.4, PI * .3); g.closePath(); fill(s.dot, true); });
  g.beginPath(); g.moveTo(-9, H + 9); g.lineTo(-9, gy - U * .17); g.quadraticCurveTo(cx, gy - U * .27, W + 9, gy - U * .17); g.lineTo(W + 9, H + 9); g.closePath(); fill(s.land, true);
  g.strokeStyle = s.dot; g.lineWidth = U * .014; for (let i = 0; i < 26; i++) { const x = (i * 71 % 100) / 100 * W, y = gy - U * .1 + (i * 37 % 100) / 100 * (H - gy + U * .1); seg([x - U * .015, y - U * .025], [x, y], [x + U * .017, y - U * .028]); }
}
// 切り株とサル。poo = 出かけているうんこの大きさ 0〜1
function hero(mood, p = 0, jump = 0) {
  const s = spot();
  at(s.x - U * .02, R.gy, U * .13, () => { g.beginPath(); g.moveTo(-1.1, .1); g.lineTo(-.95, -1); g.lineTo(1, -1); g.lineTo(1.15, .1); g.quadraticCurveTo(0, .35, -1.1, .1); g.closePath(); fill('#8f5a33', true); oval(.02, -1, .98, .2, '#efc78e', true); oval(.02, -1, .55, .1, null, true); seg([-.55, -.5], [-.6, -.1]); seg([.45, -.6], [.5, -.05]); });
  if (p > 0) { const b = butt(); at(b.x, b.y + U * .135 * p, U * .135 * p, () => unko(p > .5), mood === 'push' && !calm ? sin(time * 50) * .06 : 0); }
  at(s.x, s.y - jump, U * .48, () => monkey(mood, time), 0, 1, mood === 'push' ? .97 : 1);
}

// ================= 記録（この端末だけに残る） =================
const KEY = 'iori-oni-no-inuma';
let data = { best: {}, oni: 0 };          // best = クリアした一番早い時間（秒）、oni = 鬼レベルが出たか
try { data = Object.assign(data, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} };
const mmss = s => `${floor(s / 60)}分${String(floor(s % 60)).padStart(2, '0')}秒`;

// ================= ゲーム =================
// o = 鬼。st: away いない / sign 「鬼だ！」 / look 見ている / leave 帰る / gya 逃げる / lap 周の切りかわり / fake うさぎ
let mode = 'title', level = 'easy', L = LEVELS.easy, lap = 0, made = 0, poo = 0, hearts = HEARTS, el = 0, modeT = 0, sayT = 0, buriT = 0;
let o = { st: 'away', t: 0, len: 2 }, holding = false, drops = [], bits = [], seen = 0;
const now = a => mix(a[0], a[1], (lap * GOAL + made) / (LAPS * GOAL));

function show(m) { mode = m; modeT = 0; stage.className = m; say(''); }
function say(t, sec = 1, cls = '') { $('say').innerHTML = t ? `<span class="${cls}">${t}</span>` : ''; sayT = sec; }
function go(st, len, more) { o = { ...o, ...more, st, t: 0, len }; const danger = st === 'sign' || st === 'look'; $('push').classList.toggle('no', danger); $('push').textContent = danger ? '離せ！' : 'うんこ'; }
function hud() {
  $('lap').textContent = `${lap + 1}周目`; $('num').textContent = `${made}/${GOAL}`;
  $('hearts').innerHTML = Array.from({ length: HEARTS }, (_, i) => `<svg viewBox="0 0 24 24"${i < hearts ? '' : ' class="gone"'}><path d="M12 21C4 15 2 11 2 7.6 2 4.4 4.4 2.6 7 2.6c2.2 0 4 1.2 5 3.2 1-2 2.8-3.2 5-3.2 2.6 0 5 1.8 5 5C22 11 20 15 12 21z"/></svg>`).join('');
  $('hearts').setAttribute('aria-label', `ハート${hearts}個`);
}
function drawLevels() {
  $('levels').innerHTML = Object.keys(LEVELS).map(k => { const lock = k === 'oni' && !data.oni, b = data.best[k]; return `<button type="button" data-lv="${k}" class="${k}"${lock ? ' disabled' : ''}><b>${LEVELS[k].name}</b><span>${lock ? '難しいクリアで出る' : b ? `最速 ${mmss(b)}` : 'まだクリアしてない'}</span></button>`; }).join('');
}
function title() { hush(); release(); lap = 0; drawLevels(); show('title'); }
function start(k) {
  audioOn(); level = k; L = LEVELS[k]; lap = made = poo = el = seen = 0; hearts = HEARTS; drops = []; release();
  show('play'); hud(); go('away', rnd(1.8, 2.6)); say('よーい、うんこ！', .9); voice('go');
}

// ----- うんこボタン。押している間だけ holding -----
function press() { if (mode !== 'play') return; audioOn(); holding = true; $('push').classList.add('on'); }
function release() { holding = false; $('push').classList.remove('on'); }

// 次に来るのは、鬼か うさぎか
function come() {
  if (!o.again && seen > 0 && Math.random() < L.fake) { go('fake', 1.15, { again: false }); sound.gasa(); return; }
  seen++; go('sign', now(L.sign), { again: false }); say('鬼だ！<br>うんこをするな！', 9, 'oni'); sound.oni(); voice('oni' + seen % 2);
}
function stepPlay(dt) {
  o.t += dt; const busy = o.st === 'gya' || o.st === 'lap'; if (!busy) el += dt;
  // ----- 鬼に見られた！ -----
  if (o.st === 'look' && holding) return caught();
  // ----- うんこが出る。離すと、ちょっとずつ引っこむ -----
  if (holding && !busy) {
    poo += dt / L.make; if ((buriT -= dt) <= 0) { buriT = .075; sound.buri(); }
    if (poo >= 1) { poo = 0; const b = butt(); drops.push({ i: made, x: b.x / U, y: (b.y + U * .135) / U, t: 0 }); made++; sound.pon(); hud(); if (made >= GOAL) return lapEnd(); }
  } else poo = max(0, poo - dt * L.back);
  if (o.st === 'fake' && o.t > .35 && !o.told) { o.told = 1; say('うさぎだった！', .8); sound.hop(); voice('usagi'); }
  if (o.t < o.len) return;
  if (o.st === 'away') come();
  else if (o.st === 'fake') go('away', rnd(L.gap[0], L.gap[1]) * .7, { told: 0 });
  else if (o.st === 'sign') { go('look', rnd(L.look[0], L.look[1])); say(''); if (!holding) voice('hm' + floor(rnd(0, 3))); }
  else if (o.st === 'look') { go('leave', .25); say('セーフ！', .6); sound.safe(); }
  else if (o.st === 'leave') { const a = Math.random() < L.again; go('away', a ? rnd(.35, .6) : rnd(L.gap[0], L.gap[1]), { again: a }); }
  else if (o.st === 'gya') { if (hearts <= 0) return lose(); go('away', rnd(L.gap[0], L.gap[1]) + .4); }
  else if (o.st === 'lap') { lap++; made = 0; drops = []; hud(); go('away', rnd(L.gap[0], L.gap[1]) + .3); }
}
// 鬼の頭に、うんこが乗る。ボタンは一度離さないと、また押せない
function caught() { hearts--; poo = 0; release(); hud(); say(''); go('gya', GYA_TIME); sound.hit(); sound.run(); voice('gya' + (hearts === 1 ? 1 : 0)); }
function lapEnd() {
  release(); poo = 0; if (lap + 1 >= LAPS) return win();
  go('lap', LAP_TIME); say(`${lap + 1}周クリア！`, LAP_TIME); sound.lap(); voice('r' + (lap + 2));
}

// ----- 終わり -----
function win() {
  const old = data.best[level], rec = !old || el < old; if (rec) data.best[level] = el;
  const open = level === 'hard' && !data.oni; if (open) data.oni = 1; keep();
  show('win'); $('word').textContent = 'クリア！'; $('note').textContent = open ? '鬼レベルが出た！' : level === 'oni' ? 'うんこキング！' : '';
  $('result').textContent = mmss(el) + (old && rec ? ' 新記録！' : ''); sound.win(); voice(open ? 'open' : level === 'oni' ? 'oniwin' : 'win');
  // キラキラ
  bits = Array.from({ length: level === 'oni' ? 130 : 80 }, () => ({ x: rnd(0, 1), y: rnd(-1.1, 0), v: rnd(.2, .5), r: rnd(0, 6), s: rnd(.02, .055), c: pick(['#ffd23f', '#fff', '#ff8fb8', '#8fe8ff', '#fff3a0']) }));
}
function lose() {
  show('lose'); $('word').textContent = 'ゲームオーバー'; $('note').textContent = ''; const n = lap * GOAL + made; $('result').textContent = n < LAPS * GOAL - 5 ? `うんこ ${n}個` : `あと ${LAPS * GOAL - n}個だった！`; sound.lose(); voice('over');
}

// ================= 画面を描く =================
const stack = () => drops.forEach(d => { const h = heap(d.i), p = lim(d.t / .28), x = mix(d.x * U, h.x, p), y = mix(d.y * U, h.y, p) - sin(p * PI) * U * .16, q = d.t > .28 ? max(0, 1 - (d.t - .28) / .2) : 0; at(x, y, U * .125, () => unko(true, d.i === GOAL - 1), 0, 1 + q * .25, 1 - q * .3); });
const TALL = .5;     // 鬼の大きさ
function drawPlay() {
  scene(lap); const c = SCENES[lap].oni, { cx, hy, gy } = R, ox = cx + U * .12, base = hy + U * .06, s = U * TALL;
  // 丘の向こうの鬼
  let up = 0; if (o.st === 'sign') up = .42 * boing(o.t / .16); if (o.st === 'look') up = mix(.42, 1, boing(o.t / .12)); if (o.st === 'leave') up = 1 - ease(o.t / o.len);
  if (up > 0) at(ox, base + s * (1 - up) * .95, s, () => oni(c, o.st === 'leave' ? 'hm' : 'look', time), o.st === 'sign' && !calm ? sin(time * 40) * .02 : 0);
  if (o.st === 'fake') { const p = o.t < .35 ? .3 * boing(o.t / .15) : o.t > o.len - .2 ? (o.len - o.t) / .2 : 1; at(ox, base + U * .3 * (1 - p) - abs(sin(o.t * 9)) * U * .03 * (o.t > .35), U * .3, () => usagi(time)); }
  land(lap);
  if (o.st === 'look' && o.t > .1) at(ox - U * .36, hy - U * .3, 1, () => words('？', 0, sin(time * 8) * 4, U * .13, '#ffd23f'));
  // 「ギャー！」と逃げる鬼。丘を飛びこえて、走っていく
  const run = o.st === 'gya' ? lim((o.t - .55) / (o.len - .55)) : -1;
  if (run >= 0) {
    const t = o.t, x = mix(ox, W + s, run * run), y = mix(base, gy - U * .16, ease(run * 3)) - abs(sin(t * 13)) * U * .04, k = s * mix(1, 1.15, ease(run * 3));
    at(x, y, k, () => oni(c, 'gya', time, t > .32), run > 0 ? .12 : 0);
    if (t < .32) { const b = butt(), p = t / .32; at(mix(b.x, x, p), mix(b.y, y - k * .8, p) - sin(p * PI) * U * .12, U * mix(.13, .22, p), () => unko(), p * TAU); }
    else words('ギャー！', R.wide ? W * .2 : W / 2, hy * (R.wide ? .6 : .42) + (calm ? 0 : sin(time * 50) * U * .008), U * .19 * boing((t - .32) / .15), '#fff', -.06);
  }
  stack();
  const j = o.st === 'lap' ? abs(sin(o.t * 9)) * U * .07 : 0;
  hero(o.st === 'lap' ? 'joy' : o.st === 'gya' ? 'oops' : holding ? 'push' : 'calm', poo, j);
  // 口笛でごまかす
  if (!holding && o.st === 'look') { const q = spot(); for (const i of [0, 1]) { const p = (o.t * 1.3 + i * .5) % 1; g.globalAlpha = 1 - p; words('♪', q.x - U * (.2 + p * .06 + sin(p * 9) * .015), q.y - U * (.32 + p * .16), U * .075, '#fff'); g.globalAlpha = 1; } }
}
function drawTitle() {
  const keepR = R; R = { ...R, cx: W * (R.wide ? .82 : .5), hy: H * (R.wide ? .56 : .45), gy: H * (R.wide ? .62 : .575) };   // ボタンにかくれないように、上に寄せる
  scene(0); const t = time % 5, { cx, hy } = R, up = t > 2.6 ? t > 4.4 ? 1 - ease((t - 4.4) / .3) : boing((t - 2.6) / .2) : 0, s = U * .42;
  if (up > 0) at(cx + U * .28, hy + U * .06 + s * (1 - up), s, () => oni(SCENES[0].oni, 'look', time));
  land(0); for (const i of [0, 1, 2, 4]) { const h = heap(i); at(h.x, h.y, U * .125, () => unko()); }
  hero(t > 2.5 && t < 4.6 ? 'calm' : 'push', t < 2.5 ? (t * .8) % 1 : 0); R = keepR;
}
function drawWin() {
  scene(0); land(0); const cx = W * (R.wide ? .79 : .5), y = H * (R.wide ? .74 : .7);
  // 鬼たちも、頭にうんこを乗せて おどる
  SCENES.forEach((q, i) => at(cx + [-.34, .34, R.wide ? -.64 : 9][i] * U, y - U * .06 - abs(sin(time * 5 + i)) * U * .03, U * .34, () => oni(q.oni, 'hm', time, 1), sin(time * 5 + i) * .06));
  at(cx, y + U * .05, U * .3, () => unko(true, true), 0, 1.35, 1); at(cx, y - U * .22 - abs(sin(time * 7)) * U * .06, U * .44, () => monkey('joy', time));
  for (const b of bits) at(b.x * W + sin(time * 2 + b.r) * 14, b.y * H, U * b.s * (.65 + .35 * sin(time * 7 + b.r)), () => { g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? .32 : 1, a = i * PI / 4; g.lineTo(cos(a) * r, sin(a) * r); } g.closePath(); fill(b.c); }, b.r + time);
}
function drawLose() {
  scene(lap); land(lap); const { cx } = R, gy = H * (R.wide ? .74 : .7);
  // うんこを乗せた鬼が、サルのまわりを走りまわる
  const ring = SCENES.map((q, i) => ({ c: q.oni, a: time * 2.6 + i * TAU / 3 })), one = r => at(cx + cos(r.a) * U * .36, gy + sin(r.a) * U * .1 - U * .06, U * .36, () => oni(r.c, 'gya', time + r.a, 1));
  ring.filter(r => sin(r.a) < 0).forEach(one); at(cx, gy, U * .42, () => monkey('oops', time)); ring.filter(r => sin(r.a) >= 0).forEach(one);
}

function step(dt) {
  time += dt; modeT += dt; if (sayT > 0 && (sayT -= dt) <= 0) $('say').innerHTML = '';
  for (const d of drops) d.t += dt; for (const b of bits) if ((b.y += b.v * dt) > 1.05) b.y = -.05;
  if (mode === 'play') { stepPlay(dt); if (mode === 'play') music(dt); }
}
function draw() { g.setTransform(dpr, 0, 0, dpr, 0, 0); ({ title: drawTitle, play: drawPlay, lose: drawLose, win: drawWin })[mode](); }
let last = 0;
function loop(t) { const dt = min(.05, (t - last) / 1000 || 0); last = t; step(dt); draw(); requestAnimationFrame(loop); }

// ================= ボタン =================
// 指がボタンの外にずれても、離すまでは押したまま
$('push').addEventListener('pointerdown', e => { try { $('push').setPointerCapture(e.pointerId); } catch (x) {} press(); });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) $('push').addEventListener(n, release);
$('push').addEventListener('touchstart', e => e.preventDefault(), { passive: false });   // 長押しの虫めがねを 出さない
const SPACE = ['Space', 'Enter'];                                                        // パソコンなら、スペースキーでも
addEventListener('keydown', e => { if (mode === 'play' && SPACE.includes(e.code) && !['home', 'mute'].includes(e.target.id)) { e.preventDefault(); if (!e.repeat) press(); } });
addEventListener('keyup', e => { if (SPACE.includes(e.code)) release(); });
addEventListener('blur', release);
$('levels').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) start(b.dataset.lv); });
$('again').addEventListener('click', () => start(level)); $('home').addEventListener('click', title); $('home2').addEventListener('click', title);
$('mute').addEventListener('click', () => { mute = !mute; if (out) out.gain.value = mute ? 0 : .7; $('mute').setAttribute('aria-pressed', mute); $('mute').setAttribute('aria-label', mute ? '音を出す' : '音を消す'); });
addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('visibilitychange', () => { release(); if (ac) document.hidden ? ac.suspend() : ac.resume(); });
new ResizeObserver(resize).observe(stage); resize(); hud(); title();
if (document.fonts) document.fonts.load('20px "Mochiy Pop One"', 'ギャー！').catch(() => {});
requestAnimationFrame(loop);
