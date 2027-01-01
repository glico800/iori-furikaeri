// ===== ここを かえると あそびかたが かわる =====
const TIME = 60;               // 朝になるまでの秒数
const SPEED = 5.6;             // 走る速さ
const DASH_NEED = 10;          // 金平糖を何個ひろうと「うおおお！」になるか
const DASH_TIME = 2.2;         // 「うおおお！」の秒数（この間は無敵）
const DASH_SPEED = 1.75;       // 「うおおお！」の速さ（何倍か）
const RIVAL_TIME = [42, 48, 55];   // ライバルがゴールする秒数のめやす
const RIVAL_OOPS = 0.3;        // ライバルが障害物で失敗する割合
const GAP = 7.5;                 // 障害物と障害物のあいだの長さ
const VISITS = 3;              // 昼に、人間が冷蔵庫を開けに来る回数
const DAY_BOOST = 5;           // 昼の特訓が満タンのとき、次のレースの最初に何秒ダッシュできるか

// レーン。seq = 出てくる障害物の順番（足したり、入れかえたりできる）
//   milk=こぼれた牛乳 mikan=転がるミカン honey=ハチミツ ice=氷の坂 ketchup=ケチャップの噴水
//   natto=納豆の橋 spoon=スプーンのシーソー wrap=ラップのトンネル fork=フォークの柵 cat=寝ぼけたネコ
const LANES = [
  { name: '冷蔵庫の棚', prize: ['gyoza'], seq: 'milk mikan honey milk mikan ice milk honey mikan honey milk ice mikan milk honey mikan ice milk mikan honey milk mikan honey ice mikan milk'.split(' ') },
  { name: 'テーブル', prize: ['takoyaki'], seq: 'ketchup spoon fork milk natto wrap mikan ketchup fork honey spoon milk wrap fork natto mikan ketchup spoon fork wrap milk'.split(' ') },
  { name: '床', prize: ['suika', 'ice'], seq: 'cat milk fork ice cat ketchup natto mikan spoon wrap cat honey fork ice mikan cat ketchup spoon milk fork cat mikan cat'.split(' ') },
];
// 障害物の名前と、よけ方（はじめて出たときに 画面に出る）
const NAMES = {
  milk: '牛乳！すべるぞ', mikan: 'ミカンが来る！', honey: 'ハチミツ！ベタベタ', ice: '氷の坂！', ketchup: 'ケチャップの噴水！',
  natto: '納豆の橋！指をフリフリ', spoon: 'スプーンに乗れ！', wrap: 'ラップのトンネル！', fork: 'フォークの柵！待て', cat: '寝ぼけたネコだ！',
};
// 選手。speed = 走る速さ、turn = 曲がる速さ、text = とくいなこと
const FOODS = {
  purin:    { name: 'プリン',     speed: 1,    turn: 1,   text: '立ち直りが早い。人間に大人気', w: .33, fy: -.36, hy: -.6, hw: .285 },
  tamago:   { name: 'たまご',     speed: 1.07, turn: .85, text: '足が速い。曲がるのは苦手', w: .33, fy: -.4, hy: -.62, hw: .3 },
  tako:     { name: 'タコさんウインナー', speed: .98, turn: 1.5, text: 'くねくね曲がるのが得意', w: .24, fy: -.5, hy: -.72, hw: .235 },
  gyoza:    { name: 'ギョウザ',   speed: 1.02, turn: 1,   text: '油でベタベタとネバネバが平気', w: .4, fy: -.28, hy: -.47, hw: .37 },
  takoyaki: { name: 'たこ焼き',   speed: 1.02, turn: 1.1, text: 'うおおお！が長くつづく', w: .37, fy: -.32, hy: -.53, hw: .33 },
  suika:    { name: 'スイカ',     speed: 1,    turn: .9,  text: 'ミカンもネコもはじき返す', w: .42, fy: -.38, hy: -.62, hw: .36 },
  ice:      { name: '3年ねむってたアイス', speed: 1.18, turn: 1.1, text: '伝説の選手。ものすごく速い', w: .27, fy: -.45, hy: -.68, hw: .265 },
  // ライバルだけ
  onigiri:  { name: 'おにぎり', w: .34, fy: -.34, hy: -.55, hw: .25 },
  ninjin:   { name: 'にんじん', w: .24, fy: -.52, hy: -.7, hw: .235 },
};
const FIRST = ['purin', 'tamago', 'tako'];          // 最初から選べる選手

// ================= 便利な道具 =================
const $ = id => document.getElementById(id);
const stage = $('stage'), cv = $('cv'), ctx = cv.getContext('2d');
let g = ctx;                // 絵をかく先（選手のボタンをかくときだけ 変える）
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const INK = '#2a2147', TAU = Math.PI * 2, { sin, cos, abs, min, max, floor, PI, sign, hypot } = Math;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[floor(Math.random() * a.length)];
const mix = (a, b, t) => a + (b - a) * t;
const lim = (v, a = 0, b = 1) => max(a, min(b, v));
const ease = t => { t = lim(t); return t * t * (3 - 2 * t); };
const rgb = h => h[0] === '#' ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : h.match(/\d+/g).map(Number);
const blend = (a, b, t) => { const p = rgb(a), q = rgb(b); return `rgb(${p.map((v, i) => Math.round(mix(v, q[i], lim(t))))})`; };

// 記録（その端末のブラウザに残る）
const KEY = 'iori-reizouko-undoukai';
const save = Object.assign({ clear: 0, best: [0, 0, 0], got: [], food: 'purin' }, (() => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } })());
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
const has = k => FIRST.includes(k) || save.got.includes(k);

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
    if (typeof VOICE !== 'undefined') for (const k in VOICE) {
      const b = Uint8Array.from(atob(VOICE[k]), c => c.charCodeAt(0));
      ac.decodeAudioData(b.buffer, a => { clips[k] = a; if (k === wanted) voice(k); }, () => {});
    }
  } catch (e) { ac = null; }
}
function voice(k) {
  if (!ac) return;
  if (!clips[k]) { wanted = k; return; }
  wanted = '';
  if (talking) try { talking.stop(); } catch (e) {}
  const s = ac.createBufferSource(); s.buffer = clips[k]; s.connect(out); s.start(); talking = s;
}
// 1つの音。f0 から f1 へ高さが変わる。at 秒あとに鳴る
function tone(type, f0, f1, len, vol, at = 0) {
  if (!ac) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(v); v.connect(out); o.start(t); o.stop(t + len);
}
function hiss(freq, len, vol, end = .35) {
  if (!ac) return;
  const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();
  s.buffer = noise; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * end, t + len);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len);
  s.connect(f); f.connect(v); v.connect(out); s.start(t); s.stop(t + len);
}
const sound = {
  step: () => tone('triangle', rnd(300, 340), 200, .04, .07),
  stop: () => tone('square', 900, 1300, .05, .08),
  star: n => tone('sine', 700 * 1.07 ** n, 760 * 1.07 ** n, .13, .22),
  boing: () => { tone('sine', 220, 620, .16, .4); tone('sine', 520, 260, .2, .3, .14); },
  slip: () => tone('sine', 1300, 500, .5, .2),
  goo: () => { hiss(420, .3, .7); tone('sine', 180, 90, .25, .3); },
  jump: () => tone('triangle', 260, 1100, .4, .35),
  fall: () => tone('sine', 900, 160, .6, .25),
  bonk: () => { tone('square', 200, 90, .09, .25); tone('triangle', 900, 700, .12, .2); },
  jet: () => hiss(700, .5, .8, 2.4),
  pop: () => { tone('sine', 300, 1400, .09, .4); hiss(2500, .1, .5); },
  dash: () => [523, 659, 784, 1047].forEach((f, i) => tone('square', f, f, .1, .12, i * .06)),
  foot: () => { tone('sine', 95, 45, .16, .9); hiss(180, .1, .5); },
  door: () => { hiss(500, .25, .6, 2); tone('triangle', 330, 660, .2, .2); },
  shut: () => { tone('sine', 140, 60, .14, .7); hiss(300, .1, .5); },
  tick: () => tone('square', 1100, 1000, .04, .08),
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone('triangle', f, f, i > 4 ? .6 : .16, .32, i * .11)),
  lose: () => [392, 370, 349, 262].forEach((f, i) => tone('triangle', f, i > 2 ? f * .8 : f, i > 2 ? .7 : .2, .3, i * .2)),
  fun: () => tone('sine', 500, 900, .1, .25),
};
// 運動会の曲：オッフェンバック「天国と地獄」（1858年）。数字はドから数えた半音、_ は休み
const _ = null;
const GALOP = [0,_,_,_, 2,5,4,2, 7,_,7,_, 7,9,4,5, 2,_,2,_, 2,5,4,2, 0,12,11,9, 7,5,4,2,
               0,_,_,_, 2,5,4,2, 7,_,7,_, 7,9,4,5, 2,_,2,_, 2,5,4,2, 0,7,2,4, 0,_,_,_];
const BASS = [0, 7, 0, 0, 7, 7, 0, 7];       // 1小節ごとの低い音
const hz = n => 523.25 * 2 ** (n / 12);
let beat = 0, beatT = 0;
function music(dt, len, soft) {
  if ((beatT -= dt) > 0) return;
  beatT += len; if (beatT < 0) beatT = len;
  const i = beat++ % GALOP.length, n = GALOP[i], b = BASS[(i >> 2) % 8];
  if (soft) { if (n !== _) tone('triangle', hz(n - 12), hz(n - 12), .09, .16); return; }     // 昼は こっそり
  if (n !== _) { tone('square', hz(n), hz(n), len * 1.1, .055); tone('triangle', hz(n), hz(n), len * 1.3, .13); }
  if (i % 4 === 0) tone('triangle', hz(b - 24), hz(b - 24), len, .24); else if (i % 2 === 0) [4, 7].forEach(c => tone('triangle', hz((b ? 2 : 0) + c - 12), hz((b ? 2 : 0) + c - 12), len * .6, .06));
}

// ================= 絵の道具 =================
let W = 0, H = 0, U = 1, dpr = 1, time = 0;
const oval = (x, y, a, b, c, line, r = 0) => { g.beginPath(); g.ellipse(x, y, max(0, a), max(0, b), r, 0, TAU); if (c) { g.fillStyle = c; g.fill(); } if (line) g.stroke(); };
const box = (x, y, w, h, r, c, line) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (c) { g.fillStyle = c; g.fill(); } if (line) g.stroke(); };
const poly = (c, line, ...p) => { g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); if (c) { g.fillStyle = c; g.fill(); } if (line) g.stroke(); };
const seg = (...p) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
// (x, y) を中心に、大きさ s ピクセルで描く。線の太さも 大きさに合わせる
const at = (x, y, s, f, rot = 0, sx = 1, sy = 1) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s * sx, s * sy); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = lim(s * .035, .7, 5) / s; f(); g.restore(); };
const words = (t, x, y, size, col, edge = INK) => { g.font = `${size}px "Mochiy Pop One","Hiragino Maru Gothic ProN",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * .24; g.strokeStyle = edge; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };

// ----- 食べ物の体。足もとが (0,0)、高さは だいたい 0.85 -----
const BODY = {
  purin(j) {
    g.beginPath(); g.moveTo(-.4, 0); g.quadraticCurveTo(-.4 + j, -.4, -.27 + j, -.72); g.quadraticCurveTo(j, -.8, .27 + j, -.72); g.quadraticCurveTo(.4 + j, -.4, .4, 0); g.quadraticCurveTo(0, .07, -.4, 0); g.closePath(); g.fillStyle = '#ffd766'; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-.27 + j, -.72); g.quadraticCurveTo(j, -.8, .27 + j, -.72); g.lineTo(.31 + j, -.6); g.quadraticCurveTo(.24, -.5, .17 + j, -.61); g.quadraticCurveTo(.08, -.53, 0 + j, -.62); g.quadraticCurveTo(-.1, -.5, -.18 + j, -.62); g.quadraticCurveTo(-.26, -.54, -.31 + j, -.6); g.closePath(); g.fillStyle = '#9c4a16'; g.fill(); g.stroke();
    oval(j, -.8, .08, .08, '#ff4f5e', true);
  },
  tamago() {
    g.beginPath(); g.moveTo(0, -.88); g.bezierCurveTo(.26, -.88, .4, -.5, .38, -.3); g.bezierCurveTo(.36, 0, .16, .02, 0, .02); g.bezierCurveTo(-.16, .02, -.36, 0, -.38, -.3); g.bezierCurveTo(-.4, -.5, -.26, -.88, 0, -.88); g.closePath(); g.fillStyle = '#fff3e2'; g.fill(); g.stroke();
    oval(-.2, -.68, .035, .08, '#fff', false, .5);
  },
  tako(j) {
    for (const d of [-1.5, -.5, .5, 1.5]) { g.beginPath(); g.moveTo(d * .13 - .08, -.26); g.quadraticCurveTo(d * .2, -.05, d * .27 - j, -.02); g.quadraticCurveTo(d * .24 + .1, -.04, d * .13 + .08, -.26); g.closePath(); g.fillStyle = '#e2503c'; g.fill(); g.stroke(); }
    g.beginPath(); g.moveTo(-.26, -.2); g.lineTo(-.25 + j, -.68); g.bezierCurveTo(-.22 + j, -.95, .22 + j, -.95, .25 + j, -.68); g.lineTo(.26, -.2); g.quadraticCurveTo(0, -.12, -.26, -.2); g.closePath(); g.fillStyle = '#f0654d'; g.fill(); g.stroke();
    oval(-.13 + j, -.8, .03, .06, '#ffc3b2', false, .6);
  },
  gyoza() {
    g.beginPath(); g.moveTo(-.48, -.03); g.quadraticCurveTo(-.46, -.42, -.32, -.5); for (let i = 0; i < 5; i++) { const x = -.32 + i * .13; g.quadraticCurveTo(x + .04, -.72 + abs(i - 2) * .04, x + .13, -.58 + abs(i - 1.5) * .02); } g.quadraticCurveTo(.47, -.4, .48, -.03); g.quadraticCurveTo(0, .06, -.48, -.03); g.closePath(); g.fillStyle = '#fbeac4'; g.fill(); g.stroke();
    for (let i = 0; i < 4; i++) seg([-.2 + i * .13, -.6], [-.23 + i * .15, -.5]);
    g.beginPath(); g.moveTo(-.47, -.1); g.quadraticCurveTo(-.2, -.16, 0, -.1); g.quadraticCurveTo(.25, -.16, .47, -.1); g.quadraticCurveTo(.48, -.05, .48, -.03); g.quadraticCurveTo(0, .06, -.48, -.03); g.closePath(); g.fillStyle = '#c47a2c'; g.fill();
  },
  takoyaki() {
    seg([.1, -.7], [.3, -1.02]); oval(0, -.37, .42, .39, '#d98a3a', true);
    g.beginPath(); g.moveTo(-.36, -.55); g.quadraticCurveTo(0, -1, .36, -.55); g.quadraticCurveTo(.28, -.47, .2, -.56); g.quadraticCurveTo(.05, -.48, -.06, -.57); g.quadraticCurveTo(-.2, -.46, -.36, -.55); g.closePath(); g.fillStyle = '#6b2c12'; g.fill(); g.stroke();
    g.save(); g.strokeStyle = '#fff6d8'; g.lineWidth = .035; seg([-.24, -.64], [-.12, -.7], [-.05, -.62], [.05, -.72], [.13, -.63], [.24, -.66]); g.restore();
    for (const [x, y] of [[-.18, -.6], [.0, -.67], [.18, -.6], [-.04, -.73]]) oval(x, y, .022, .016, '#3fa04a');
  },
  suika() {
    oval(0, -.42, .46, .44, '#49b35a', true); g.save(); g.beginPath(); g.ellipse(0, -.42, .45, .43, 0, 0, TAU); g.clip(); g.strokeStyle = '#1b5d38'; g.lineWidth = .055;
    for (const d of [-1, 1]) for (const r of [.17, .38]) { g.beginPath(); for (let i = 0; i <= 8; i++) { const a = i / 8, y = -.86 + a * .88; g.lineTo(d * r * sin(a * PI) * 1.05 + (i % 2 ? .022 : -.022), y); } g.stroke(); } g.restore();
    g.beginPath(); g.moveTo(0, -.85); g.quadraticCurveTo(.02, -.98, .13, -.95); g.stroke();
  },
  ice() {
    box(-.055, -.12, .11, .16, .04, '#e8c48c', true);
    g.beginPath(); g.moveTo(-.29, -.08); g.lineTo(-.29, -.62); g.bezierCurveTo(-.29, -.98, .29, -.98, .29, -.62); g.lineTo(.29, -.08); g.closePath(); g.fillStyle = '#8fdcff'; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-.29, -.6); g.bezierCurveTo(-.29, -.98, .29, -.98, .29, -.6); for (let i = 0; i < 6; i++) { const x = .29 - i * .097; g.lineTo(x - .045, i % 2 ? -.6 : -.66 + .16); g.lineTo(x - .097, -.68); } g.closePath(); g.fillStyle = '#fff'; g.fill(); g.stroke();
    poly('#ffd23f', true, [-.17, -.84], [-.2, -1.06], [-.09, -.96], [0, -1.1], [.09, -.96], [.2, -1.06], [.17, -.84]);
  },
  onigiri() {
    g.beginPath(); g.moveTo(-.4, -.08); g.quadraticCurveTo(-.36, -.28, -.12, -.72); g.quadraticCurveTo(0, -.86, .12, -.72); g.quadraticCurveTo(.36, -.28, .4, -.08); g.quadraticCurveTo(.4, .02, .28, .02); g.lineTo(-.28, .02); g.quadraticCurveTo(-.4, .02, -.4, -.08); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.stroke(); box(-.16, -.17, .32, .19, .02, '#22353a', true);
  },
  ninjin() {
    for (const d of [-1, 0, 1]) oval(d * .1, -.93, .055, .15, '#4cb04a', true, d * .5);
    g.beginPath(); g.moveTo(-.26, -.7); g.quadraticCurveTo(0, -.92, .26, -.7); g.quadraticCurveTo(.24, -.2, .05, .02); g.quadraticCurveTo(0, .05, -.05, .02); g.quadraticCurveTo(-.24, -.2, -.26, -.7); g.closePath(); g.fillStyle = '#ff8a2b'; g.fill(); g.stroke(); seg([-.2, -.3], [-.1, -.28]); seg([.17, -.2], [.08, -.19]);
  },
};
const redBand = { purin: '#e8433f', tamago: '#e8433f', tako: '#fff', gyoza: '#e8433f', takoyaki: '#fff', suika: '#fff', ice: '#e8433f', onigiri: '#e8433f', ninjin: '#fff' };

// 顔。mood: run / still（ただの食べ物のふり） / ouch / happy / sleep
function face(y, mood, lx = 0) {
  g.save(); g.translate(lx, y);
  for (const d of [-1, 1]) {
    const x = d * .12;
    if (mood === 'ouch') { seg([x - d * .05, -.05], [x + d * -.01 + d * .05, 0], [x - d * .05, .05]); }
    else if (mood === 'happy') { g.beginPath(); g.arc(x, .02, .05, PI * 1.05, PI * 1.95); g.stroke(); }
    else if (mood === 'sleep') { g.beginPath(); g.arc(x, -.02, .05, PI * .05, PI * .95); g.stroke(); }
    else if (mood === 'still') oval(x, 0, .024, .024, INK);
    else { oval(x, 0, .062, .078, '#fff', true); oval(x + lx * .25, -.012, .034, .045, INK); }
    if (mood !== 'still') oval(d * .21, .08, .045, .028, 'rgba(255,80,110,.5)');
  }
  if (mood === 'still') seg([-.05, .1], [.05, .1]);
  else if (mood === 'sleep') oval(0, .11, .03, .035, '#8e1f42', true);
  else if (mood === 'ouch') { g.beginPath(); g.moveTo(-.08, .13); g.quadraticCurveTo(-.04, .07, 0, .12); g.quadraticCurveTo(.04, .16, .08, .11); g.stroke(); }
  else { g.beginPath(); g.moveTo(-.085, .07); g.quadraticCurveTo(0, .1, .085, .07); g.quadraticCurveTo(.06, .2, 0, .2); g.quadraticCurveTo(-.06, .2, -.085, .07); g.closePath(); g.fillStyle = '#8e1f42'; g.fill(); g.stroke(); }
  g.restore();
}
// 選手1人。o.ph = 足の動き、o.mood = 顔、o.lx = 顔の向き、o.red = ケチャップ、o.wrap = ラップ
function food(k, o = {}) {
  const F = FOODS[k], still = o.mood === 'still', ph = o.ph || 0, up = still ? 0 : .15, hop = o.run ? abs(sin(ph)) * .06 : 0;
  if (!still) for (const d of [-1, 1]) {
    const a = o.run ? sin(ph + (d > 0 ? PI : 0)) : 0, fy = -max(0, a) * .2 - .03, fx = d * .15;
    g.save(); g.lineWidth *= 1.7; seg([d * .13, -.22 - hop], [fx, fy - .03]); g.restore(); oval(fx + d * .02, fy, .085, .05, '#fff', true);
  }
  g.save(); g.translate(0, -up - hop);
  const j = o.run ? sin(ph) * .035 : still ? 0 : sin(time * 5) * .012;
  // うで（走るときは ぶんぶん）
  if (!still) for (const d of [-1, 1]) {
    const a = o.run ? sin(ph + (d > 0 ? 0 : PI)) : o.mood === 'happy' ? -1 - sin(time * 9 + d) * .3 : o.mood === 'ouch' ? -1 : .7;
    g.save(); g.lineWidth *= 1.7; seg([d * F.w * .85, F.fy + .06], [d * (F.w + .1), F.fy + .06 + a * .04], [d * (F.w + .13), F.fy + .04 + a * .2]); g.restore(); oval(d * (F.w + .13), F.fy + .03 + a * .2, .05, .05, '#fff', true);
  }
  BODY[k](j);
  // はちまき
  if (!still) { const c = redBand[k], x = F.hw, y = F.hy; g.beginPath(); g.moveTo(-x + j, y); g.quadraticCurveTo(j, y + .07, x + j, y); g.lineTo(x + j, y + .075); g.quadraticCurveTo(j, y + .145, -x + j, y + .075); g.closePath(); g.fillStyle = c; g.fill(); g.stroke(); for (const s of [0, .07]) poly(c, true, [x + j, y + .03], [x + .2 + j, y - .06 + s * 2 + sin(ph + s * 20) * .04], [x + .17 + j, y + .04 + s * 2 + sin(ph + s * 20) * .04]); }
  if (o.red) for (const [x, y, r] of [[-.16, -.55, .1], [.14, -.2, .12], [.2, -.5, .07], [-.2, -.16, .08]]) oval(x, y, r, r * .8, '#e02a22');
  face(F.fy, o.mood || 'run', o.lx || 0);
  if (still) { oval(F.w * .8, F.fy - .12, .03, .045, '#bfeaff', true); }
  if (o.wrap) { oval(0, -.4, .47, .5, 'rgba(230,246,255,.5)', true); g.save(); g.strokeStyle = 'rgba(255,255,255,.95)'; seg([-.35, -.6], [.3, -.72]); seg([-.4, -.3], [.38, -.44]); seg([-.3, -.08], [.36, -.16]); g.restore(); }
  g.restore();
}
// 金のスプーンメダル
function medal() {
  poly('#e8433f', true, [-.16, -.95], [-.02, -.95], [.12, -.45], [-.04, -.45]); poly('#1f7fd0', true, [.16, -.95], [.02, -.95], [-.12, -.45], [.04, -.45]);
  oval(0, -.1, .4, .4, '#ffd23f', true); oval(0, -.1, .31, .31, '#ffe88a', true);
  oval(0, -.2, .1, .13, '#f0a800', true); box(-.03, -.08, .06, .24, .03, '#f0a800', true);
}
// 人間の手。(0,0) が指先、上から のびてくる。shut = にぎる
function hand(shut = 0) {
  box(-.36, -3.4, .72, 2.5, .1, '#7fb3ef', true); box(-.42, -1.14, .84, .3, .12, '#fff', true);
  for (const y of [-1.6, -2.1, -2.6]) seg([-.36, y], [.36, y]);
  g.fillStyle = '#ffd2ae'; box(-.3, -.92, .6, .62, .24, '#ffd2ae', true);
  for (let i = 0; i < 4; i++) { const x = -.225 + i * .15; box(x - .075, -.48, .15, .46 - abs(i - 1.4) * .05 - shut * .16, .075, '#ffd2ae', true); }
  g.save(); g.translate(-.3, -.6); g.rotate(.55 - shut * .5); box(-.09, 0, .17, .42, .085, '#ffd2ae', true); g.restore();
}
// 寝ぼけたネコ。左向き。足もとが (0,0)、高さ1
function cat(ph) {
  g.save(); g.lineWidth *= 3; g.strokeStyle = INK; g.beginPath(); g.moveTo(.62, -.42); g.quadraticCurveTo(.95, -.5, .85, -.85 + sin(ph) * .05); g.stroke(); g.restore();
  for (const [x, p] of [[-.35, 0], [-.18, PI], [.32, PI], [.5, 0]]) box(x - .07, -.24 - max(0, sin(ph * 1.6 + p)) * .08, .15, .24, .07, '#f2a545', true);
  oval(.1, -.42, .6, .29, '#f6b352', true); for (const x of [.1, .28, .45]) seg([x, -.68], [x + .02, -.55]);
  oval(-.45, -.62, .33, .28, '#f6b352', true); poly('#f6b352', true, [-.74, -.74], [-.75, -1], [-.55, -.86]); poly('#f6b352', true, [-.2, -.76], [-.15, -1], [-.34, -.87]);
  for (const d of [-1, 1]) { g.beginPath(); g.arc(-.47 + d * .13, -.65, .055, .05 * PI, .95 * PI); g.stroke(); oval(-.47 + d * .21, -.55, .05, .03, 'rgba(255,80,110,.5)'); }
  oval(-.47, -.57, .03, .022, '#e8433f', true); g.beginPath(); g.arc(-.5, -.54, .035, 0, PI); g.arc(-.43, -.54, .035, 0, PI); g.stroke();
  // ナイトキャップ
  g.beginPath(); g.moveTo(-.65, -.83); g.quadraticCurveTo(-.4, -1.3, -.02, -1.08); g.quadraticCurveTo(-.24, -1.05, -.25, -.83); g.closePath(); g.fillStyle = '#7a6be0'; g.fill(); g.stroke(); box(-.68, -.88, .46, .1, .05, '#fff', true); oval(0, -1.06, .07, .07, '#fff', true);
}

// ================= コースの世界（x = 左右 -1〜1、z = 前、y = 高さ） =================
let S = 1, HY = 0, camH = 1, F = 1;
const cam = { x: 0, y: 0, z: -2.1 };
const NEAR = 2.1;                                   // カメラから選手まで
let slopes = [];                                    // 氷の坂。[はじまりz, 長さ, 下がる高さ]
const ground = z => { let y = 0; for (const [a, l, d] of slopes) y -= d * ease((z - a) / l); return y; };
// 世界の場所 → 画面の場所。[x, y, 1.0 の大きさ]
const P = (x, z, y = 0) => { const d = max(.4, z - cam.z), s = F / d; return [W / 2 + (x - cam.x) * s, HY + (camH + cam.y - y - ground(z)) * s, s]; };
// 地面にはりつく形（水たまりなど）
function flat(pts, c, line) { g.beginPath(); pts.forEach(([x, z]) => { const p = P(x, z); g.lineTo(p[0], p[1]); }); g.closePath(); g.fillStyle = c; g.fill(); if (line) { g.strokeStyle = INK; g.lineJoin = 'round'; g.lineWidth = lim(P(0, pts[0][1])[2] * .02, .7, 3); g.stroke(); } }
const puddle = (x, z, rx, rz, wob = .08, n = 26) => Array.from({ length: n }, (v, i) => { const a = i / n * TAU, r = 1 + sin(a * 3 + x * 9) * wob + sin(a * 5 + z) * wob; return [x + cos(a) * rx * r, z + sin(a) * rz * r]; });

// レーンごとの色とかざり
const THEME = [
  { side: ['#a9cdec', '#9bc1e4'], lane: ['#eef8ff', '#d9ecfb'], edge: '#ffffff', wall: ['#4a6fae', '#7fa8d8'], deco: ['jam', 'cabbage', 'yogurt', 'cheese'] },
  { side: ['#b9774a', '#ad6b40'], lane: ['#fff3dc', '#ffe2bd'], edge: '#e8433f', wall: ['#35386f', '#6a5f97'], deco: ['cup', 'salt', 'apple', 'jam'] },
  { side: ['#6d7cb8', '#5f6da8'], lane: ['#efb878', '#e6a964'], edge: '#ffffff', wall: ['#2e3f63', '#5b7894'], deco: ['slipper', 'chair', 'bin', 'chair'] },
];
const DECO = {
  jam() { box(-.3, -.6, .6, .6, .12, '#d6336c', true); box(-.33, -.76, .66, .18, .05, '#fff', true); box(-.2, -.46, .4, .26, .04, '#fffaf0', true); oval(0, -.33, .08, .08, '#d6336c'); },
  cabbage() { oval(0, -.42, .5, .44, '#8fd06a', true); g.beginPath(); g.moveTo(0, -.02); g.quadraticCurveTo(-.1, -.4, 0, -.8); g.moveTo(-.05, -.3); g.quadraticCurveTo(-.25, -.4, -.33, -.6); g.moveTo(-.04, -.35); g.quadraticCurveTo(.2, -.45, .3, -.62); g.stroke(); },
  yogurt() { poly('#fff', true, [-.26, 0], [-.34, -.7], [.34, -.7], [.26, 0]); poly('#7ec8ff', true, [-.29, -.2], [-.32, -.5], [.32, -.5], [.29, -.2]); oval(0, -.7, .36, .07, '#eee', true); },
  cheese() { poly('#ffcf40', true, [-.45, 0], [-.45, -.3], [.35, -.62], [.45, -.3], [.45, 0]); oval(-.15, -.18, .08, .07, '#e8a800', true); oval(.2, -.28, .1, .09, '#e8a800', true); },
  cup() { g.save(); g.lineWidth *= 2; oval(.36, -.36, .15, .18, null, true); g.restore(); box(-.32, -.7, .64, .7, .12, '#5fc3b8', true); oval(0, -.7, .32, .08, '#3a2417', true); },
  salt() { box(-.2, -.7, .4, .7, .08, '#eaf6ff', true); box(-.2, -.4, .4, .4, .08, '#fff'); box(-.22, -.88, .44, .22, .1, '#b7bfd4', true); },
  apple() { oval(0, -.36, .4, .37, '#e8433f', true); seg([0, -.7], [.06, -.9]); oval(.17, -.84, .13, .06, '#58b04a', true, -.4); oval(-.17, -.5, .05, .09, '#ffb3a8', false, .5); },
  slipper() { box(-.42, -.2, .84, .2, .09, '#fff', true); g.beginPath(); g.moveTo(-.42, -.18); g.quadraticCurveTo(-.4, -.58, .1, -.5); g.lineTo(.16, -.18); g.closePath(); g.fillStyle = '#ff8fb0'; g.fill(); g.stroke(); },
  chair() { box(-.11, -2.9, .22, 2.9, .04, '#8a5532', true); box(-.15, -.14, .3, .14, .05, '#fff', true); },
  bin() { poly('#5aa9e6', true, [-.32, 0], [-.4, -.85], [.4, -.85], [.32, 0]); oval(0, -.85, .42, .09, '#3b7fb8', true); seg([-.2, -.7], [-.16, -.1]); seg([.2, -.7], [.16, -.1]); },
};

// ================= レースの準備 =================
let mode = 'title', modeT = 0, lane = 0, things = [], zGoal = 0, p, rivals = [], left = TIME, count = 0, seen, bits3 = [], pops = [], shake = 0, stars = 0, rank = 1, over = '', boost = 0;
const hold = { on: false, x: 0, wig: 0, last: 0 };     // 指。x は -1〜1
const say = (t, sec = 1.4, big) => { $('say').innerHTML = ''; if (t) { const s = document.createElement('span'); s.textContent = t; if (big) s.className = 'big'; $('say').append(s); } sayT = sec; };
let sayT = 0;
const pop3 = (t, c = '#ffd23f') => pops.push({ t, c, a: 0 });
const spray = (x, z, y, c, n = 10, v = 2) => { for (let i = 0; i < n; i++) bits3.push({ x, z, y, vx: rnd(-v, v), vz: rnd(-v, v), vy: rnd(1, v * 1.8), c: Array.isArray(c) ? pick(c) : c, r: rnd(.03, .08), t: rnd(.4, .8) }); };

function build() {
  things = []; slopes = []; let z = 9;
  const add = (k, z, o = {}) => { const t = { k, z, len: 0, hit: false, ph: rnd(0, 3), ...o }; things.push(t); return t; };
  const row = (x, z, n = 4) => { for (let i = 0; i < n; i++) add('star', z + i * .55, { x }); };
  LANES[lane].seq.forEach((k, i) => {
    const x = pick([-.55, 0, .55]);
    if (k === 'milk') { add(k, z, { x, rx: .5, rz: .75, safe: x > 0 ? -.6 : .6 }); row(x > 0 ? -.6 : .6, z - 1.2); if (i > 6) add(k, z + 2.4, { x: -x || .5, rx: .42, rz: .6, safe: x || -.5, more: true }); }
    if (k === 'mikan') for (let j = 0; j < 3 + (i > 7 ? 1 : 0); j++) add(k, z + j * 2.6 + 3, { x: rnd(-.8, .8), vx: rnd(-.7, .7), more: j > 0, safe: 0 });
    if (k === 'honey') { const s = pick([-1, 1]); add(k, z, { x: s * .42, w: .72, len: 1.9, safe: -s * .68 }); row(-s * .68, z - .4, 3); }
    if (k === 'ice') { add(k, z, { len: 9, safe: 0 }); slopes.push([z, 9, 1.7]); for (let j = 0; j < 3; j++) { const q = pick([-.6, 0, .6]); add('cube', z + 2.6 + j * 2.4, { x: q, safe: q ? -q : .6 }); row(q ? -q * .8 : pick([-.6, .6]), z + 2.1 + j * 2.4, 2); } z += 8; }
    if (k === 'ketchup') { add(k, z, { safe: 0 }); if (lane === 2) add(k, z + 2.2, { safe: 0, more: true, ph: 1.1 }); row(0, z + 1.2, 3); }
    if (k === 'natto') { const q = pick([-.45, 0, .45]); add(k, z, { x: q, w: .4, len: 3.6, safe: q }); z += 3; }
    if (k === 'spoon') { const q = pick([-.5, 0, .5]); add(k, z, { x: q, safe: q }); add('honey', z + 2.6, { x: 0, w: 1.2, len: 2.6, safe: 0, more: true }); row(q, z - 2.6, 4); z += 5; }
    if (k === 'wrap') { const q = pick([-.45, 0, .45]); add(k, z, { x: q, w: .46, len: 5, safe: q }); row(q, z + .7, 4); z += 4.5; }
    if (k === 'fork') { add(k, z, { safe: 0 }); if (i > 8) add(k, z + 2.6, { safe: 0, more: true, ph: 1.7 }); }
    if (k === 'cat') { add(k, z, { x: 1.3, safe: 0 }); row(pick([-.6, .6]), z + 1, 3); }
    z += GAP;
  });
  zGoal = z + 1;
}
const runner = (k, x) => ({ k, x, z: 0, y: 0, v: 0, vy: 0, st: 'run', t: 0, ph: rnd(0, 6), lean: 0, spin: 0, red: 0, wrap: 0, safe: 0, kb: 0, drift: 0 });

function race(n, plus = 0) {
  audioOn(); lane = n; build();
  p = runner(save.food, 0); boost = plus;
  const others = ['onigiri', 'ninjin', ...FIRST].filter(k => k !== save.food).sort(() => Math.random() - .5).slice(0, 3);
  rivals = others.map((k, i) => ({ ...runner(k, [-.75, .4, .8][i]), pace: zGoal / RIVAL_TIME[i], home: [-.7, .35, .72][i], done: 0 }));
  left = TIME; count = 1.5; seen = {}; bits3 = []; pops = []; stars = 0; over = ''; dashT = 0; hurried = began = false; hold.on = false; hold.x = 0;
  cam.x = 0; beat = beatT = 0; $('clock').classList.remove('hurry'); $('pre').textContent = '朝まで';
  show('race'); say('よーい', 9, true); voice('go');
}
let dashT = 0, hurried = false, began = false;
function show(m) { mode = m; modeT = 0; stage.className = m; say(''); }

// ================= レース =================
const st = (r, s, t) => { r.st = s; r.t = t; };
const strong = () => dashT > 0;
// 選手が ひどい目にあう
function stun(t, back, txt, snd, v) { const q = save.food === 'purin' ? .55 : 1; st(p, 'stun', t * q); p.v = 0; p.kb = back; shake = .25; pop3(txt); sound[snd](); if (v) voice(v); }
function dash(sec) { dashT = max(dashT, sec); say('うおおお！', 1); voice('dash'); sound.dash(); spray(p.x, p.z, .3, ['#ffd23f', '#fff', '#ff8fb0'], 16, 3); }

function stepRace(dt) {
  // よーい、どん！
  if (count > 0) { count -= dt; if (count < .55 && count + dt >= .55) say('どん！', .9, true); if (count <= 0 && boost > .4) dash(boost); if (count > .5) return; }
  if (!over) {
    left -= dt; music(dt, left < 15 ? .135 : .17);
    if (left < 15 && !hurried) { hurried = true; $('clock').classList.add('hurry'); say('もうすぐ朝だ！', 1.6); voice('last'); }
    if (left <= 0) { left = 0; morning(); }
  }
  $('sec').textContent = Math.ceil(left);
  // まだ走っていなければ、走り方を出す
  if (hold.on) began = true; else if (!began && TIME - left > .7 && !over && sayT <= .1) say('画面をおさえて走れ！', 1);
  stepMe(dt); rivals.forEach(r => stepRival(r, dt)); things.forEach(o => stepThing(o, dt));
  rank = 1 + rivals.filter(r => r.z > p.z || r.done).length;
  dashT = max(0, dashT - dt); shake = max(0, shake - dt); hold.wig = max(0, hold.wig - dt * 2.2);
  for (const b of bits3) { b.t -= dt; b.vy -= 9 * dt; b.x += b.vx * dt; b.z += b.vz * dt; b.y = max(0, b.y + b.vy * dt); } bits3 = bits3.filter(b => b.t > 0);
  pops.forEach(q => q.a += dt); pops = pops.filter(q => q.a < .9);
  cam.x += (p.x * .4 - cam.x) * min(1, dt * 6); cam.z = p.z - NEAR; cam.y = ground(p.z);
  if (!over && p.z >= zGoal) goal();
  if (over === 'goal' && modeT > 1.7) win();
  if (over === 'morning' && modeT > 4.2) lose();
}

function stepMe(dt) {
  const me = FOODS[p.k], x0 = p.x;
  p.safe -= dt; p.red = max(0, p.red - dt);
  if (over === 'morning') { p.v = 0; if (p.y > 0) p.y = max(0, p.y - dt * 4); return; }
  if (over === 'goal') { p.z += dt * 2.2 * max(0, 1 - modeT); p.ph += dt * 12; return; }
  // どの状態でも 指のほうへ少し動く
  const steer = k => { const d = (hold.on ? hold.x : p.x) - p.x; p.x += lim(d * 9, -3.4 * me.turn, 3.4 * me.turn) * dt * k; };
  if (p.st === 'run') {
    let v = SPEED * me.speed * (strong() ? DASH_SPEED : 1), grip = 1, stop = 14; p.goo = '';
    for (const o of things) if (p.z > o.z && p.z < o.z + o.len) {
      if (o.k === 'honey' && abs(p.x - o.x) < o.w && !strong() && p.k !== 'gyoza') { v *= .3; p.goo = 'honey'; if (!o.hit) { o.hit = true; pop3('ベタベタ〜', '#ffb300'); sound.goo(); voice('beta'); } }
      if (o.k === 'natto' && !strong() && p.k !== 'gyoza') { v *= .42 + min(.6, hold.wig); p.goo = 'natto'; if (!o.hit) { o.hit = true; pop3('ネバネバ〜', '#d9a86a'); sound.goo(); voice('neba'); } }
      if (o.k === 'natto' && o.fell) p.x = lim(p.x, o.x - o.w, o.x + o.w);      // 1回落ちたら、次は落ちない
      if (o.k === 'natto' && abs(p.x - o.x) > o.w + .08) { if (strong()) p.x = mix(p.x, o.x, .3); else { st(p, 'fall', .75); p.back = o; o.fell = true; sound.fall(); voice('otiru'); pop3('あーれー'); return; } }
      if (o.k === 'ice') { grip = p.k === 'ice' ? 1 : .22; v *= 1.35; stop = 1; }
      if (o.k === 'wrap') { p.x = lim(p.x, o.x - o.w + .12, o.x + o.w - .12); if (p.z > o.z + o.len - .35 && !o.hit) { o.hit = true; if (!strong()) { st(p, 'wrap', .6); voice('wrap'); sound.goo(); return; } sound.pop(); } }
    }
    const go = hold.on ? v : grip < 1 ? SPEED * .8 : 0;
    if (!hold.on && p.v > 3 && grip === 1) { sound.stop(); spray(p.x, p.z, .05, '#ffffff', 4, 1); }     // ピタッ
    p.v += (go - p.v) * min(1, dt * (go > p.v ? 6 : stop));
    if (grip < 1) { const d = (hold.on ? hold.x : p.x) - p.x; p.drift += d * 14 * dt; p.drift *= 1 - 1.8 * dt; p.x += p.drift * dt * 1.4; } else { p.drift = 0; steer(p.v > .3 || hold.on ? 1 : 0); }
    p.z += p.v * dt; const q = p.ph; p.ph += p.v * dt * 3.2; if (floor(q / PI) !== floor(p.ph / PI) && p.v > 2) sound.step();
  } else if (p.st === 'air') {
    p.vy -= 9.5 * dt; p.y += p.vy * dt; p.z += p.v * dt; steer(.6); p.spin += dt * p.sp;
    if (p.y <= 0) { p.y = 0; p.spin = 0; p.wrap = 0; st(p, 'run', 0); p.safe = .5; spray(p.x, p.z, .05, '#ffffff', 8, 1.5); sound.boing(); }
  } else if (p.st === 'slip') {
    p.t -= dt; p.x += p.drift * dt; p.z += SPEED * .8 * dt; p.spin += dt * 13; if (p.t <= 0) { p.spin = 0; p.drift = 0; stun(.4, 0, 'ドテッ', 'bonk'); }
  } else if (p.st === 'stun') { p.t -= dt; p.z += p.kb * dt; p.kb *= 1 - 5 * dt; if (p.t <= 0) { st(p, 'run', 0); p.safe = .6; } }
  else if (p.st === 'fall') { p.t -= dt; p.y -= dt * 4; p.z += p.v * .3 * dt; p.spin += dt * 9; if (p.t <= 0) { p.z = p.back.z - .7; p.x = p.back.x; p.y = 1.6; p.vy = 0; p.v = 0; p.spin = 0; p.sp = 0; st(p, 'air', 0); } }
  else if (p.st === 'wrap') { p.t -= dt; p.wrap = 1; p.z += dt * .5; if (p.t <= 0) { p.wrap = 0; p.y = .01; p.vy = 3.4; p.v = 9; p.sp = TAU / .72; st(p, 'air', 0); pop3('ポンッ！', '#fff'); sound.pop(); voice('pon'); spray(p.x, p.z, .5, '#e6f6ff', 14, 2.5); } }
  p.x = lim(p.x, -.95, .95);
  p.lean += (lim((p.x - x0) / max(dt, .001) * .09, -.3, .3) - p.lean) * min(1, dt * 12);
}

// 障害物の動きと、ぶつかったとき
function stepThing(o, dt) {
  const near = o.z - p.z;
  if (near > 24 || near < -14) return;
  o.ph += dt;
  if (NAMES[o.k] && !o.more && !seen[o.k] && near < 7.5 && near > 0 && !over) { seen[o.k] = 1; say(NAMES[o.k], 1.5); }
  const dx = p.x - o.x, on = p.st === 'run' && p.y <= 0 && !over, free = on && p.safe <= 0;
  if (o.k === 'star') { if (!o.hit && abs(dx) < .27 && abs(near) < .35 && p.y < .5 && !over) { o.hit = true; stars++; sound.star(stars % DASH_NEED); spray(o.x, o.z, .3, '#fff', 4, 1.2); if (stars % DASH_NEED === 0) dash(DASH_TIME * (p.k === 'takoyaki' ? 1.6 : 1)); } }
  if (o.k === 'milk' && !o.hit && free && hypot(dx / o.rx, near / o.rz) < 1) { o.hit = true; if (!strong()) { st(p, 'slip', .6); p.drift = pick([-1, 1]) * .9; pop3('ツルッ！', '#fff'); sound.slip(); voice('suberu'); spray(p.x, p.z, .05, '#fff', 14, 2); } }
  if (o.k === 'mikan') {
    if (o.fly) { o.x += o.vx * dt; o.y += o.fly * dt; o.fly -= 9 * dt; o.z += 6 * dt; return; }
    if (near < 13) { o.z -= 2 * dt; o.x += o.vx * dt; if (abs(o.x) > .82) { o.vx = -sign(o.x) * abs(o.vx); } }
    if (!o.hit && abs(p.x - o.x) < .4 && abs(o.z - p.z) < .32 && p.y < .4 && p.st !== 'fall' && !over) {
      if (strong() || p.k === 'suika') { o.hit = true; o.y = 0; o.fly = 5; o.vx = sign(o.x - p.x || 1) * 3; sound.boing(); pop3('ポカーン'); }
      else if (free) { o.hit = true; o.vx = sign(o.x - p.x || 1) * 1.2; stun(.55, -4, 'ボヨン！', 'boing', 'boyon'); }
    }
  }
  if (o.k === 'cube' && !o.hit && free && abs(dx) < .42 && abs(near) < .3) { o.hit = true; if (strong() || p.k === 'ice') { sound.bonk(); spray(o.x, o.z, .3, '#bfeaff', 16, 3); } else stun(.45, -3, 'ゴンッ', 'bonk', 'kotsun'); }
  if (o.k === 'ketchup') { [-.62, 0, .62].forEach((x, i) => { if (jet(o, i) > .3 && free && p.st === 'run' && abs(p.x - x) < .29 && abs(near) < .28 && !strong()) { st(p, 'air', 0); p.y = .01; p.vy = 5; p.v = 0; p.sp = TAU / 1.05; p.red = 5; pop3('ブシャー！', '#ff6a5a'); sound.jet(); voice('ketchup'); spray(p.x, p.z, .4, '#e02a22', 20, 3); } }); }
  if (o.k === 'spoon' && !o.hit && on && abs(dx) < .36 && abs(near) < .25) { o.hit = true; o.t0 = o.ph; const T = 1.02; st(p, 'air', 0); p.y = .01; p.vy = 9.5 * T / 2; p.v = 8.6; p.sp = TAU / T; pop3('ビヨーン！'); sound.jump(); voice('tobu'); }
  if (o.k === 'wrap' && !o.in && on && near < .05) { if (abs(dx) < o.w || strong()) { o.in = 1; } else if (near > -.6) { stun(.3, -3.5, 'ボイン', 'boing', 'boyon'); p.safe = 0; } else o.in = 1; }
  if (o.k === 'fork' && on && !strong() && near < .16 && near > -.3 && abs(p.x) < 1.2) { const i = p.x < -.33 ? 0 : p.x < .33 ? 1 : 2; if (prong(o, i) > .35) { p.z = o.z - .16; p.v = 0; if (!o.hit) { o.hit = true; stun(.25, -1.5, 'コツン', 'bonk', 'kotsun'); } } }
  if (o.k === 'cat') { o.x = cos(o.ph * .75) * 1.25; o.dir = sin(o.ph * .75) > 0 ? 1 : -1; if (free && abs(p.x - o.x) < .56 && abs(near) < .3) { if (strong() || p.k === 'suika') { if (!o.hit) { o.hit = true; pop3('モフッ'); sound.boing(); } } else { stun(.9, -4, 'ペロッ', 'goo', 'cat'); p.safe = 0; } } }
}
// 噴水の高さ 0〜1（3本が じゅんばんに出る）と、フォークの高さ 0〜1（どれか1本は かならず下がる）
const jet = (o, i) => { const t = (o.ph + i * .75) % 2.25; return t < 1.05 ? min(1, t * 6, (1.05 - t) * 6) : 0; };
const prong = (o, i) => { const t = (o.ph + i * .9) % 2.7; return t < 1.1 ? max(0, 1 - min(t, 1.1 - t) * 7) : 1; };

function stepRival(r, dt) {
  if (over === 'morning') { r.y = 0; return; }
  if (r.done) { r.ph += dt * 9; return; }
  if (r.st === 'stun') { r.t -= dt; r.spin += dt * 10; if (r.t <= 0) { r.st = 'run'; r.spin = 0; } return; }
  // 前の障害物を見て、よけるか 失敗するか
  let to = r.home; r.y = max(0, r.y + r.vy * dt); r.vy -= 9 * dt;
  for (const o of things) { const d = o.z - r.z; if (o.k === 'star' || d > 3 || d < -o.len - .3) continue; if (['milk', 'honey', 'natto', 'wrap', 'cube'].includes(o.k)) to = o.safe + r.home * .12;
    if (d < .2 && !(o.met ||= {})[r.k]) { o.met[r.k] = 1; if (!o.more && Math.random() < RIVAL_OOPS) { r.st = 'stun'; r.t = rnd(.5, 1); if (abs(d + r.z - p.z) < 9) { spray(r.x, r.z, .4, '#fff', 8, 2); sound.boing(); } return; } if ('ketchup fork spoon cube cat mikan'.includes(o.k)) { r.vy = o.k === 'spoon' ? 4.5 : 3; r.y = .01; } } }
  r.x += lim((to - r.x) * 5, -2, 2) * dt;
  const v = r.pace * 1.13 * (1 + lim((p.z - r.z) * .015, -.14, .16)); r.z += v * dt; r.ph += v * dt * 3.2;
  if (r.z > zGoal + .6) r.done = 1;
}

function goal() {
  over = 'goal'; modeT = 0; say('ゴール！', 1.6, true); voice('goal'); sound.win(); p.st = 'run'; p.spin = 0; p.y = 0; p.wrap = 0;
  const t = TIME - left; my = { t, rank: 1 + rivals.filter(r => r.done).length, rec: !save.best[lane] || t < save.best[lane], got: [] };
  if (my.rec) save.best[lane] = Math.round(t * 10) / 10;
  LANES[lane].prize.forEach(k => { if (!has(k)) { save.got.push(k); my.got.push(k); } });
  save.clear = max(save.clear, lane + 1); store();
  spray(p.x, p.z + 1, 1.4, ['#ffd23f', '#ff8fb0', '#7ec8ff', '#fff'], 50, 4);
}
let my = {};
function morning() { over = 'morning'; modeT = 0; p.spin = 0; p.wrap = 0; say('コケコッコー！', 1.6); voice('cock'); $('pre').textContent = '朝だ'; $('clock').classList.remove('hurry'); setTimeout(() => { if (over === 'morning' && mode === 'race') { say('ただの食べ物です', 1.4); voice('tada'); } }, 1500); }
function win() {
  show('win'); $('again').hidden = false; $('word').textContent = my.rank === 1 ? '1着！' : 'ゴール！';
  $('note').innerHTML = `${my.t.toFixed(1)}秒${my.rec ? '　新記録！' : ''}<br>` + (my.got.length ? `新しい選手 ${FOODS[my.got[0]].name}！` : '金のスプーンメダル！');
  $('next').textContent = my.got.length > 1 ? '冷凍庫から音がする…' : lane < 2 ? '次へ！昼だよ' : 'タイトルへ';
  voice(my.rank === 1 ? 'first' : 'n_' + (my.got[0] || p.k)); if (my.rank === 1 && my.got[0]) setTimeout(() => { if (mode === 'win' && my.got[0]) voice('n_' + my.got[0]); }, 1800);
  confetti = Array.from({ length: 50 }, () => ({ x: Math.random(), y: rnd(-1, 1), v: rnd(.15, .4), r: rnd(0, 6), c: pick(['#ffd23f', '#ff8fb0', '#7ec8ff', '#fff', '#e8433f']) }));
}
let confetti = [];
function lose() { show('lose'); $('again').hidden = true; $('word').textContent = '朝になった！'; $('note').innerHTML = `ゴールまで あと${max(1, Math.ceil(100 - p.z / zGoal * 100))}%<br>冷蔵庫に戻してもらえた`; $('next').textContent = 'もう1回！'; sound.lose(); }
function legend() { my.got = ['ice']; show('win'); $('again').hidden = true; $('word').textContent = '伝説の選手'; $('note').innerHTML = '冷凍庫の奥で<br>3年ねむってたアイス！'; $('next').textContent = '選手にして走る！'; voice('legend'); sound.win(); save.food = 'ice'; store(); }

// ================= レースの絵 =================
function sky(t) { return [blend(blend('#10164a', '#6b4fa0', t * 1.6), '#8fd3ff', (t - .7) / .3), blend(blend('#2b3a86', '#ff9a5a', t * 1.3), '#fff0b8', (t - .7) / .3)]; }
function windowArt(x, y, w, h, t) {
  const c = sky(t), G = g.createLinearGradient(0, y, 0, y + h); G.addColorStop(0, c[0]); G.addColorStop(1, c[1]);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = G; g.fillRect(x, y, w, h);
  for (let i = 0; i < 16; i++) oval(x + (i * .37 % 1) * w, y + (i * .61 % 1) * h * .8, 1.6, 1.6, `rgba(255,255,255,${lim(.9 - t * 1.5)})`);
  oval(x + w * .76, y + h * (.32 + t * .5), h * .17, h * .17, `rgba(255,240,180,${lim(1.2 - t * 1.6)})`);
  oval(x + w * .3, y + h * (1.35 - ease((t - .45) / .55) * .85), h * .27, h * .27, '#ff7a3c'); g.restore();
  g.strokeStyle = INK; g.lineWidth = 8; g.strokeRect(x, y, w, h); g.strokeStyle = '#fffaf0'; g.lineWidth = 4; g.strokeRect(x, y, w, h); g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.stroke();
}
const inGap = z => things.find(o => o.k === 'natto' && z >= o.z && z < o.z + o.len);
const inIce = z => things.find(o => o.k === 'ice' && z >= o.z && z < o.z + o.len);

function drawRace() {
  const T = THEME[lane], day = over === 'morning' ? 1 : lim(1 - left / TIME) ** 1.2 * .96, dark = (1 - day) * .2;
  g.save(); if (shake > 0 && !calm) g.translate(rnd(-1, 1) * shake * 22, rnd(-1, 1) * shake * 22);
  let G = g.createLinearGradient(0, 0, 0, HY * 1.2); G.addColorStop(0, T.wall[0]); G.addColorStop(1, T.wall[1]); g.fillStyle = G; g.fillRect(-30, -30, W + 60, H + 60);
  const ww = min(W * .62, H * .5), wy = H * .1; windowArt(W / 2 - ww / 2 - cam.x * S * .1, wy, ww, HY - wy - H * .015, day);
  // 地面。遠くから 手前へ
  const D = 26, step = .6, z0 = floor(cam.z / step) * step; g.lineWidth = 1;
  const quad = (a, b, x0, x1, c) => { const A = P(x0, b), B = P(x1, b), C = P(x1, a), E = P(x0, a); g.fillStyle = c; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.lineTo(C[0], C[1] + 1); g.lineTo(E[0], E[1] + 1); g.closePath(); g.fill(); };
  for (let z = z0 + floor(D / step) * step; z > cam.z + .3; z -= step) {
    const i = Math.round(z / step), e = z + step, odd = floor(i / 2) & 1, a = max(z, cam.z + .42);
    quad(a, e, -9, 9, T.side[odd]);
    if (lane === 2 && z < cam.z + 13) for (let x = -5; x < 5; x += 1.2) if ((Math.round(x / 1.2) + odd) & 1) quad(a, e, x, x + 1.2, '#7686c4');
    if (z > zGoal + 1.6) continue;
    const gap = inGap(z + .3), ice = inIce(z + .3);
    if (gap) { quad(a, e, -1.12, 1.12, '#1a1436'); continue; }
    quad(a, e, -1.12, 1.12, ice ? ['#bdeaff', '#a5def9'][odd] : T.lane[odd]);
    for (const x of [-1.12, 1.06]) quad(a, e, x, x + .06, T.edge);
    if (!ice) for (const x of [-.35, .33]) quad(a, e, x, x + .025, lane ? 'rgba(255,255,255,.8)' : 'rgba(80,130,190,.45)');
    else if (i % 3 === 0) quad(a, e, sin(i * 7) * .8, sin(i * 7) * .8 + .1, '#eefaff');
  }
  g.fillStyle = `rgba(24,24,120,${dark})`; g.fillRect(-30, HY * .9, W + 60, H);
  // 立っているもの。遠い順に かく
  const L = [], put = (z, f) => { if (z > cam.z + .5 && z < cam.z + D) L.push([z, f]); };
  for (let i = max(0, floor((cam.z - 1) / 2.6)); i < (cam.z + D) / 2.6; i++) { const z = i * 2.6 + 1, side = i & 1 ? 1 : -1, k = T.deco[i % 4]; put(z, () => { const q = P(side * (1.75 + (i * .37 % 1) * .5), z); at(q[0], q[1], q[2] * .95, DECO[k]); }); }
  for (let i = max(0, floor((cam.z - 1) / 11)); i < (cam.z + D) / 11; i++) put(i * 11 + 5, () => flags(i * 11 + 5));
  for (const o of things) thingArt(o, put);
  put(zGoal, goalArt);
  rivals.forEach((r, i) => { const z = r.done ? zGoal + 1.1 : r.z, x = r.done ? [-.7, .7, 0][i] : r.x; put(z, () => who({ ...r, x, z }, over === 'morning' ? 'still' : r.st === 'stun' ? 'ouch' : r.done ? 'happy' : 'run', !r.done && over !== 'morning')); });
  const mood = over === 'morning' || p.st === 'run' && !hold.on && p.v < 1 && count < .5 && !over ? 'still' : over === 'goal' ? 'happy' : ['stun', 'slip', 'fall'].includes(p.st) ? 'ouch' : 'run';
  put(p.z + (p.st === 'fall' ? .01 : 0), () => { if (strong()) aura(); who(p, mood, p.v > .5 || over === 'goal'); if (p.goo) strings(); });
  for (const b of bits3) put(b.z, () => { const q = P(b.x, b.z, b.y); oval(q[0], q[1], b.r * q[2], b.r * q[2], b.c); });
  L.sort((a, b) => b[0] - a[0]).forEach(l => l[1]());
  const me = P(p.x, p.z, p.y); pops.forEach((q, i) => words(q.t, lim(me[0], W * .22, W * .78), me[1] - S * (.95 + ease(q.a * 2) * .35) - i * 6, min(W * .1, 46) * lim(q.a * 9, .2, 1), q.c));
  if (strong() && !calm) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 4; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + sin(time * 40 + i) * .1, r = hypot(W, H) * .5; seg([W / 2 + cos(a) * r, H * .6 + sin(a) * r], [W / 2 + cos(a) * r * .72, H * .6 + sin(a) * r * .72]); } }
  if (over === 'morning') { g.fillStyle = `rgba(255,236,170,${.35 * lim(modeT * 2)})`; g.fillRect(-30, -30, W + 60, H + 60); if (modeT > 2.9) { if (modeT < 2.95) voice('naze'); const y = me[1] - S * .3, q = ease((modeT - 2.9) / .5), up = ease((modeT - 3.6) / .6); if (up > 0) p.y = up * 5; at(me[0], mix(-20, y, q) - (up > 0 ? up * 5 * me[2] * 0 : 0) , S * .95, () => hand(q)); } }
  g.restore();
  if (!over || over === 'goal') bar();
}
// 選手（影つき）
function who(r, mood, run) {
  const q = P(r.x, r.z), y = P(r.x, r.z, r.y || 0), s = q[2] * .66;
  if (r.st !== 'fall') oval(q[0], q[1], s * .42 * (1 - min(.6, (r.y || 0) * .25)), s * .1, 'rgba(20,15,60,.3)');
  const c = s * .42 * (r.spin ? 1 : 0);     // くるくる回るときは、体の まんなかを中心に
  g.save(); g.translate(y[0], y[1] - c); g.rotate((r.spin || 0) + (r.lean || 0)); const sq = r.st === 'wrap' ? 1 + (.6 - r.t) * .5 : 1;
  at(0, c, s, () => food(r.k, { ph: r.ph, run: run && mood !== 'ouch', mood, lx: lim((r.lean || 0) * .4, -.08, .08), red: r.red > 0, wrap: r.wrap }), 0, 1 / sq, sq); g.restore();
}
function aura() { const q = P(p.x, p.z, p.y); for (let i = 0; i < 3; i++) at(q[0], q[1] - S * .28, S * (.42 + i * .07 + sin(time * 20 + i) * .03), () => { g.globalAlpha = .35; g.beginPath(); for (let j = 0; j < 20; j++) { const a = j / 20 * TAU + time * 3 * (i % 2 ? 1 : -1), r = j % 2 ? .8 : 1.15; g.lineTo(cos(a) * r, sin(a) * r); } g.closePath(); g.fillStyle = ['#ff5a4d', '#ffd23f', '#fff'][i]; g.fill(); }); }
function strings() { const q = P(p.x, p.z), c = p.goo === 'honey' ? '#ffb300' : '#f5e3c0'; g.strokeStyle = c; g.lineWidth = S * .025; for (let i = -2; i < 3; i++) seg([q[0] + i * S * .06, q[1] - S * .12], [q[0] + i * S * .17 + sin(time * 14 + i) * 4, q[1] + S * .06]); }
function flags(z) {
  const a = P(-1.35, z), b = P(1.35, z), h = 2.35, s = a[2]; g.strokeStyle = INK; g.lineWidth = max(1, s * .05); seg([a[0], a[1]], [a[0], a[1] - h * s]); seg([b[0], b[1]], [b[0], b[1] - h * s]);
  g.lineWidth = max(.8, s * .015); const f = t => [mix(a[0], b[0], t), a[1] - h * s + sin(t * PI) * s * .3]; g.beginPath(); for (let i = 0; i <= 12; i++) g.lineTo(...f(i / 12)); g.stroke();
  for (let i = 0; i < 9; i++) { const t = (i + .5) / 9, [x, y] = f(t), w = s * .11; g.fillStyle = ['#e8433f', '#fff', '#ffd23f', '#5ac8fa', '#fff', '#5fc06a'][i % 6]; g.beginPath(); g.moveTo(x - w, y); g.lineTo(x + w, y); g.lineTo(x + sin(time * 4 + i) * w * .3, y + w * 2); g.closePath(); g.fill(); g.stroke(); }
}
function goalArt() {
  // 冷蔵庫のドアが あいて、光がもれている
  const a = P(0, zGoal + .5), s = a[2]; const G = g.createRadialGradient(a[0], a[1] - s, 0, a[0], a[1] - s, s * 3.4); G.addColorStop(0, 'rgba(255,246,190,.95)'); G.addColorStop(1, 'rgba(255,246,190,0)'); g.fillStyle = G; g.fillRect(a[0] - s * 4, a[1] - s * 5, s * 8, s * 6);
  at(a[0], a[1], s, () => { box(-1.35, -3, 2.7, 3, .15, '#e9f3fb', true); box(-1.15, -2.8, 2.3, 2.8, .08, '#fff6c8', true); for (const y of [-1.9, -2.35]) seg([-1.15, y], [1.15, y]); poly('#cfe0ee', true, [1.35, -3], [2.1, -3.25], [2.1, .22], [1.35, 0]); poly('#cfe0ee', true, [-1.35, -3], [-2.1, -3.25], [-2.1, .22], [-1.35, 0]); });
  const q = P(0, zGoal), h = q[2]; box(q[0] - h * 1.1, q[1] - h * 1.75, h * 2.2, h * .5, h * .1, '#e8433f'); words('ゴール', q[0], q[1] - h * 1.5, h * .36, '#fff');
  for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) flat([[-1.1 + i * .1375, zGoal + j * .2], [-1.1 + i * .1375 + .1375, zGoal + j * .2], [-1.1 + i * .1375 + .1375, zGoal + j * .2 + .2], [-1.1 + i * .1375, zGoal + j * .2 + .2]], (i + j) & 1 ? '#fff' : INK);
}
function bar() {   // どこまで来たか
  const x0 = W * .12, x1 = W * .88, y = 78, c = z => mix(x0, x1, lim(z / zGoal)); box(x0 - 6, y - 5, x1 - x0 + 12, 10, 5, 'rgba(42,33,71,.75)'); box(x0 - 3, y - 2.5, c(p.z) - x0 + 6, 5, 3, '#ffd23f');
  rivals.forEach(r => at(c(r.z), y + 8, 18, () => food(r.k, { mood: 'run' }))); at(c(p.z), y + 10, 30, () => food(p.k, { mood: 'run' }));
  at(x1 + 14, y + 10, 24, () => { box(-.35, -1, .7, 1, .1, '#fff', true); seg([-.35, -.6], [.35, -.6]); });
  // 金平糖のメーター
  const n = stars % DASH_NEED, w = min(W * .5, 230), y2 = H - 24; for (let i = 0; i < DASH_NEED; i++) at(W / 2 - w / 2 + (i + .5) * w / DASH_NEED, y2, w / DASH_NEED * .42, () => konpei(strong() || i < n ? ['#ffd23f', '#ff8fb0', '#7ec8ff'][i % 3] : 'rgba(42,33,71,.45)'));
  words(over ? '' : `${rank}位`, W - 38, H - 34, 34, rank === 1 ? '#ffd23f' : '#fff');
}
const konpei = c => { g.beginPath(); for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU, r = i % 2 ? .72 : 1; g.lineTo(cos(a) * r, sin(a) * r); } g.closePath(); g.fillStyle = c; g.fill(); g.lineWidth = .16; g.stroke(); };

// 障害物の絵
function thingArt(o, put) {
  const z = o.z, B = (x, zz, y, s, f, rot) => { const q = P(x, zz, y); at(q[0], q[1], q[2] * s, f, rot); };
  if (z > cam.z + 27 || z + o.len < cam.z) return;
  if (o.k === 'star' && !o.hit) put(z, () => B(o.x, z, .28 + sin(time * 4 + z) * .04, .12, () => konpei(['#ffd23f', '#ff8fb0', '#7ec8ff'][Math.round(z * 2) % 3 || 0]), time));
  if (o.k === 'milk') { put(z + o.rz, () => { flat(puddle(o.x, z, o.rx, o.rz), '#fff', true); flat(puddle(o.x - .1, z + .2, o.rx * .4, o.rz * .25), '#e4f0ff'); }); put(z + o.rz * .7, () => B(o.x + sign(o.x || 1) * .42, z + o.rz * .7, 0, .62, () => { g.rotate(-1.45 * sign(o.x || 1)); g.translate(0, .28); milkPack(); })); }
  if (o.k === 'mikan') put(z, () => { const q = P(o.x, z); if (!o.fly) oval(q[0], q[1], q[2] * .24, q[2] * .06, 'rgba(20,15,60,.3)'); B(o.x, z, .25 + (o.y || 0), .27, () => { oval(0, 0, 1, .93, '#ff9d2e', true); for (const [x, y] of [[.3, .3], [-.4, .2], [.1, -.4], [-.2, .55]]) oval(x, y, .05, .05, '#e07a10'); oval(0, -.86, .13, .09, '#58b04a', true); oval(.3, -.9, .28, .13, '#58b04a', true, -.3); for (const d of [-1, 1]) oval(d * .28, -.05, .08, .12, INK); g.beginPath(); g.arc(0, .1, .16, .1 * PI, .9 * PI); g.stroke(); }, o.fly ? time * 14 : -o.x * 3 + z * 2.5); });
  if (o.k === 'honey') put(z + o.len, () => { const pts = []; for (let i = 0; i <= 12; i++) pts.push([max(-1.1, o.x - o.w + sin(i * 2.1 + z) * .06), z + o.len * i / 12]); for (let i = 12; i >= 0; i--) pts.push([min(1.1, o.x + o.w + sin(i * 1.7 + z) * .06), z + o.len * i / 12]); flat(pts, '#ffb81f', true); for (const [x, q] of [[-.3, .3], [.25, .7], [.1, .2]]) flat(puddle(lim(o.x + x * o.w, -.9, .9), z + o.len * q, .12, .12, 0, 12), '#ffe08a'); });
  if (o.k === 'honey' && !o.more) put(z + o.len, () => B(sign(o.x) * 1.0, z + o.len, 0, .75, () => { oval(0, -.36, .36, .36, '#f2a012', true); box(-.24, -.82, .48, .16, .05, '#fff', true); box(-.24, -.5, .48, .26, .05, '#fffaf0', true); poly('#f2a012', true, [-.06, -.28], [-.1, -.42], [0, -.46], [.1, -.42], [.06, -.28]); }));
  if (o.k === 'ice') put(z + .1, () => { const q = P(0, z); words('すべる坂', q[0], q[1] - q[2] * .06, q[2] * .22, '#fff', '#3a8fc4'); });
  if (o.k === 'cube' && !(o.hit && (strong() || p.k === 'ice'))) put(z, () => B(o.x, z, 0, .6, () => { box(-.4, -.7, .8, .72, .12, '#d5f3ff', true); box(-.3, -.6, .3, .2, .06, '#fff'); oval(.12, -.25, .1, .1, 'rgba(255,255,255,.8)'); poly('#fff', true, [-.4, -.55], [-.42, -.74], [0, -.84], [.42, -.74], [.4, -.55], [.25, -.48], [.1, -.58], [-.08, -.46], [-.25, -.58]); }));
  if (o.k === 'ketchup') [-.62, 0, .62].forEach((x, i) => put(z + .01, () => {
    const h = jet(o, i), t = (o.ph + i * .75) % 2.25, soon = t > 1.85; flat(puddle(x, z, .27, .2, .05, 16), '#d3221b', true);
    B(x, z, 0, .4, () => { poly('#fff', true, [-.28, 0], [-.1, -.4], [.1, -.4], [.28, 0]); }, soon ? sin(time * 50) * .12 : 0);
    if (h > 0) { const a = P(x, z, .15), s = a[2], y = 1.5 * h * s; g.fillStyle = '#e8322a'; g.strokeStyle = INK; g.lineWidth = lim(s * .02, .7, 3); g.beginPath(); g.moveTo(a[0] - s * .05, a[1]); g.quadraticCurveTo(a[0] - s * .08, a[1] - y * .8, a[0] - s * .26, a[1] - y * .8 + sin(time * 30) * 3); for (let j = 0; j < 4; j++) { const xx = a[0] - s * .26 + s * .13 * (j + .5); g.quadraticCurveTo(xx, a[1] - y * 1.25 - sin(time * 26 + j * 2) * s * .05, a[0] - s * .26 + s * .13 * (j + 1), a[1] - y * .85); } g.quadraticCurveTo(a[0] + s * .08, a[1] - y * .8, a[0] + s * .05, a[1]); g.closePath(); g.fill(); g.stroke(); }
  }));
  if (o.k === 'natto') { put(z + o.len + .02, () => { flat([[-1.12, z], [1.12, z], [1.12, z + .14], [-1.12, z + .14]], '#0f0b26'); flat([[o.x - o.w, z - .1], [o.x + o.w, z - .1], [o.x + o.w, z + o.len + .1], [o.x - o.w, z + o.len + .1]], '#f1dcae', true);
      for (let r = 13; r >= 0; r--) for (let c = 0; c < 4; c++) { const zz = z + (r + .5) * o.len / 14, q = P(o.x + (c - 1.5) * .2 + (r & 1 ? .05 : -.05), zz); if (zz > cam.z + .5) at(q[0], q[1], q[2] * .1, () => oval(0, 0, 1, .6, ['#b9793a', '#c98a48'][(r + c) & 1], true)); }
      g.strokeStyle = 'rgba(255,250,230,.9)'; for (let i = 0; i < 7; i++) { const a = P(o.x - o.w, z + i * .5 + .2), b = P(o.x + o.w, z + i * .5 + .5); if (z + i * .5 > cam.z + .5) { g.lineWidth = max(.7, a[2] * .012); g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo((a[0] + b[0]) / 2, a[1] + sin(time * 3 + i) * 5 + a[2] * .05, b[0], b[1]); g.stroke(); } } }); }
  if (o.k === 'spoon') put(z + 1.4, () => { const t = o.t0 === undefined ? 0 : min(1, (o.ph - o.t0) * 8), a = P(o.x, z), b = P(o.x, z + 1.5, .5 * (1 - t) + .04), m = P(o.x, z + .8), n = P(o.x, z, t ? .5 * t : 0);
      at(m[0], m[1], m[2] * .3, () => poly('#e8433f', true, [-.7, 0], [0, -.9], [.7, 0])); g.lineCap = 'round'; for (const [w, c] of [[.15, INK], [.1, '#d8dfee']]) { g.strokeStyle = c; g.lineWidth = m[2] * w; seg([n[0], n[1]], [b[0], b[1]]); }
      at(n[0], n[1], n[2], () => { oval(0, 0, .34, .15, '#d8dfee', true); oval(0, .015, .24, .09, '#b3bdd4'); }); if (!o.hit) at(a[0], a[1] - S * .3 - abs(sin(time * 5)) * 10, a[2] * .2, () => poly('#ffd23f', true, [-.5, -.6], [.5, -.6], [0, .2])); });
  if (o.k === 'wrap') { for (let i = 10; i >= 0; i--) { const zz = z + i * .5; put(zz + .02, () => { const q = P(o.x, zz), s = q[2], r = o.w + .12; g.beginPath(); g.moveTo(q[0] - r * s, q[1]); g.lineTo(q[0] - r * s, q[1] - .5 * s); g.arc(q[0], q[1] - .5 * s, r * s, PI, 0); g.lineTo(q[0] + r * s, q[1]); if (i === 0) { g.strokeStyle = INK; g.lineWidth = s * .13; g.stroke(); g.strokeStyle = '#7ed0f5'; g.lineWidth = s * .08; g.stroke(); } else { g.fillStyle = 'rgba(225,245,255,.1)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = max(1, s * .025); g.stroke(); }
      if (i === 10 && !o.hit) { g.fillStyle = 'rgba(210,240,255,.65)'; g.fill(); } }); }
    put(z + .03, () => { const q = P(o.x, z); for (const d of [-1, 1]) { const a = P(d * 1.12, z), b = P(o.x + d * (o.w + .12), z), x = min(a[0], b[0]), w = abs(a[0] - b[0]); if (d * (a[0] - b[0]) > 0) { g.strokeStyle = INK; g.lineWidth = 2; box(x, a[1] - q[2] * .75, w, q[2] * .75, 6, 'rgba(190,228,250,.92)', true); } } }); }
  if (o.k === 'fork') [-.68, 0, .68].forEach((x, i) => put(z, () => { const h = prong(o, i), q = P(x, z), s = q[2]; flat([[x - .28, z - .07], [x + .28, z - .07], [x + .28, z + .07], [x - .28, z + .07]], INK); g.save(); g.beginPath(); g.rect(q[0] - s, q[1] - s * 3, s * 2, s * 3); g.clip(); at(q[0], q[1] + (1 - h) * s * 1.3, s, () => { box(-.27, -.42, .54, .6, .12, '#cfd8ea', true); for (let j = 0; j < 4; j++) box(-.27 + j * .15, -1.12, .09, .76, .045, '#dfe6f4', true); g.beginPath(); g.moveTo(-.21, -.36); g.lineTo(.21, -.36); g.lineWidth = .06; g.strokeStyle = '#cfd8ea'; g.stroke(); }); g.restore(); if (h < .3) at(q[0], q[1] - s * .35, s * .17, () => poly('#5fe07a', true, [-.5, .3], [0, -.6], [.5, .3])); }));
  if (o.k === 'cat') put(z, () => { const q = P(o.x, z); oval(q[0], q[1], q[2] * .6, q[2] * .1, 'rgba(20,15,60,.3)'); at(q[0], q[1], q[2] * .92, () => cat(time * 5), 0, o.dir, 1); words('Z', q[0] - o.dir * q[2] * .2, q[1] - q[2] * (1.2 + (time % 1) * .35), q[2] * .2, '#fff'); });
}
function milkPack() { box(-.28, -.8, .56, .8, .03, '#fff', true); box(-.28, -.5, .56, .3, 0, '#4aa3ff', true); poly('#e6eefb', true, [-.28, -.8], [-.18, -1], [.18, -1], [.28, -.8]); box(-.18, -1.1, .36, .1, .02, '#fff', true); }

// ================= 昼の冷蔵庫（ピタッと止まる、となりのうしろに隠れる） =================
// ph: train=特訓 / steps=足音 / look=人間が見てる / reach=手がのびる / grab=つかむ / shut=閉まる / end=おわり
let d;
const SPOTS = [-.36, .36];        // 隠れる場所（牛乳パックと、麦茶のうしろ）
function day() {
  audioOn(); lane = min(2, lane); d = { n: 0, ph: 'train', t: 2.6, x: 0, y: 0, g: 0, open: 0, caught: 0, tx: 0, got: false, hy: 0, moved: 0, run: 0, safe: false };
  hold.on = false; hold.x = 0; beat = beatT = 0; show('day'); say('昼の特訓！指でおさえて走れ', 2.2);
}
const hidden = () => SPOTS.some(s => abs(d.x - s) < .11);
function phase(ph, t) { d.ph = ph; d.t = t; }
function stepDay(dt) {
  d.t -= dt; shake = max(0, shake - dt); const w = d.x;
  const free = d.ph !== 'grab' || !d.got;
  if (hold.on && free && d.ph !== 'end') { d.x += lim((hold.x * .5 - d.x) * 9, -1.7, 1.7) * dt; d.run += dt * 14; d.x = lim(d.x, -.4, .4); }
  const moving = hold.on && free;
  d.open += ((['look', 'reach', 'grab'].includes(d.ph) ? 1 : 0) - d.open) * min(1, dt * 14);
  if (d.ph === 'train') {
    music(dt, .15, true);
    if (moving && abs(d.x) < .2) { d.g = min(1, d.g + dt / 6); if (Math.random() < dt * 9) sound.step(); }
    if (d.t <= 0) { phase('steps', 1); say('足音だ！指をはなせ！', 1); [0, .33, .66].forEach(a => setTimeout(() => { if (mode === 'day') { sound.foot(); shake = .12; } }, a * 1000)); }
  } else if (d.ph === 'steps') { if (d.t <= 0) { phase('look', rnd(1.3, 2.1)); d.caught = 0; d.moved = 0; say(''); sound.door(); voice('open'); } }
  else if (d.ph === 'look') {
    // 見られている間に 動いたら バレる
    if (moving && d.t < 1.15 + .2 * d.n && !d.caught) d.moved += dt; if (moving && !d.caught && d.moved > .08) { d.caught = 1; d.g = max(0, d.g - .25); d.t = 2; say('あれ？今、動いた？', 1.8); voice('are'); shake = .2; }
    if (d.t <= 0) { if (d.n > 0 || save.food === 'purin') { phase('reach', 2.1); d.got = false; d.tx = d.x; say('手が来る！どっちかに隠れろ！', 1.6); voice('dore'); } else close(); }
  } else if (d.ph === 'reach') {
    if (d.t > .7) d.tx += (d.x - d.tx) * min(1, dt * (save.food === 'purin' ? 6 : 3.5));         // 手は 選手をねらって動く（プリンは とくにねらわれる）
    d.hy = .32 * ease((2.1 - d.t) / .5); if (d.t <= 0) { phase('grab', 1.9); d.safe = hidden(); d.got = !d.safe && abs(d.x - d.tx) < .3; if (d.got) { sound.boing(); voice('yappari'); say('やっぱり、こっちにしよ', 1.7); d.g = max(0, d.g - .25); } else { sound.pop(); say('セーフ！', 1.2); d.g = min(1, d.g + .15); } }
  } else if (d.ph === 'grab') {
    const a = 1.9 - d.t; d.hy = a < .25 ? mix(.32, 1, a / .25) : d.got ? (a < .6 ? 1 - ease((a - .25) / .35) * .5 : a < 1.1 ? .5 + sin(a * 30) * .02 : mix(.5, 1, ease((a - 1.1) / .3)) - ease((a - 1.45) / .4) * 1.1) : 1 - ease((a - .35) / .4) * 1.1;
    if (d.got) { d.y = a < .25 ? 0 : a < 1.42 ? 1 - d.hy : 0; if (a < .25) d.x = mix(d.x, d.tx, .3); }
    if (d.t <= 0 || !d.got && a > .9) { d.y = 0; d.hy = -.3; close(); }
  } else if (d.ph === 'shut') { if (d.t <= 0) { if (++d.n >= VISITS) { phase('end', 1.3); say(d.g > .2 ? `特訓${Math.round(d.g * 100)}%！ダッシュできるぞ` : '夜になった！', 1.3); sound.dash(); } else phase('train', rnd(1.9, 3.2)); } }
  else if (d.ph === 'end' && d.t <= 0) race(lane + 1, d.g * DAY_BOOST);
}
function close() { phase('shut', .35); sound.shut(); if (d.caught) voice('mata'); }

function human(look, sleepy) {
  oval(0, 1.02, .95, .62, '#7fb3ef', true); for (const x of [-.5, -.18, .18, .5]) seg([x, .55], [x * 1.1, 1.4]);
  box(-.15, .3, .3, .3, .1, '#ffd2ae', true); oval(-.5, 0, .1, .13, '#ffd2ae', true); oval(.5, 0, .1, .13, '#ffd2ae', true);
  oval(0, 0, .5, .48, '#ffdcbc', true);
  g.beginPath(); g.moveTo(-.51, -.02); for (const [x, y] of [[-.66, -.2], [-.5, -.26], [-.58, -.5], [-.34, -.46], [-.28, -.68], [-.08, -.52], [.08, -.72], [.2, -.5], [.44, -.6], [.42, -.36], [.62, -.3], [.5, -.02]]) g.lineTo(x, y); g.quadraticCurveTo(.4, -.3, .15, -.24); g.quadraticCurveTo(-.2, -.18, -.3, -.26); g.quadraticCurveTo(-.45, -.2, -.51, -.02); g.closePath(); g.fillStyle = '#5b3a2a'; g.fill(); g.stroke();
  for (const s of [-1, 1]) { if (sleepy) { g.beginPath(); g.arc(s * .2, -.02, .08, .1 * PI, .9 * PI); g.stroke(); } else { oval(s * .2, 0, .1, .115, '#fff', true); oval(s * .2 + look * .045, .02, .05, .06, INK); oval(s * .2 + look * .045 + .015, 0, .016, .018, '#fff'); } oval(s * .32, .17, .07, .045, 'rgba(255,90,110,.4)'); }
  if (sleepy) oval(0, .27, .09, .1 + sin(time * 4) * .01, '#8e1f42', true); else { g.beginPath(); g.arc(0, .17, .1, .15 * PI, .85 * PI); g.stroke(); }
}
function drawDay() {
  const D = min(W * .92, H * .58), FY = H * .74, X = x => W / 2 + x * D, o = d.open, end = d.ph === 'end' ? ease((1.3 - d.t) / .9) : 0;
  g.save(); if (shake > 0 && !calm) g.translate(rnd(-1, 1) * shake * 20, rnd(-1, 1) * shake * 20);
  // ドアの外（昼の台所と 人間）
  g.fillStyle = '#ffe9b8'; g.fillRect(-20, -20, W + 40, H + 40); g.fillStyle = '#f6d58f'; for (let i = 0; i < 12; i++) if (i & 1) g.fillRect(i * W / 12, 0, W / 12, FY);
  windowArt(W * .06, H * .16, W * .26, H * .16, 1); at(W / 2 + (d.ph === 'reach' || d.ph === 'grab' ? 0 : sin(time * 1.4) * W * .04), H * .36 + (d.caught && d.ph === 'look' ? H * .03 : 0), D * (d.caught && d.ph === 'look' ? .56 : .46), () => human(sin(time * 2.2), d.ph === 'reach' || d.ph === 'grab'));
  // ドア（左がちょうつがい）
  if (o < .97) { const w = W * (1 - o); g.fillStyle = blend('#39488f', '#e6eefb', o); g.fillRect(0, -20, w, FY + 40); g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(-6, -20, w + 6, FY + 40);
    g.save(); g.beginPath(); g.rect(0, 0, w, FY); g.clip(); g.scale(1 - o, 1); for (const y of [.31, .5]) { for (let i = 0; i < 5; i++) at(W * (.14 + i * .18), H * y, D * .15, [DECO.jam, DECO.salt, DECO.yogurt][(i + (y > .4 ? 1 : 0)) % 3]); box(-5, H * y - D * .055, W + 10, D * .08, 4, '#7284cf', true); } g.restore(); }
  // たな
  const lit = o > .5; g.fillStyle = lit ? '#f4fbff' : '#8fa6e0'; g.strokeStyle = INK; g.lineWidth = 4; g.fillRect(-20, FY - D * .05, W + 40, H); box(-20, FY + D * .07, W + 40, D * .06, 0, lit ? '#c4dcf0' : '#6478c0', true); g.fillStyle = lit ? '#dcebf7' : '#4c5ca6'; g.fillRect(-20, FY + D * .13, W + 40, H);
  // 特訓マット
  oval(X(0), FY + D * .015, D * .2, D * .035, d.ph === 'train' ? '#5fd07a' : '#8fd6a0', true);
  const stop = !hold.on, tr = d.ph === 'train' || d.ph === 'end', hid = hidden();
  const me = () => { oval(X(d.x), FY + D * .012, D * .11, D * .018, 'rgba(20,15,60,.25)'); at(X(d.x), FY + D * .01 - d.y * H * .42, D * .29, () => food(save.food, { ph: d.run, run: hold.on && !d.y, mood: d.got && d.ph === 'grab' ? 'ouch' : d.ph === 'end' ? 'happy' : tr && !stop ? 'run' : stop ? 'still' : 'run' })); };
  if (d.ph === 'reach') { oval(X(d.tx), FY + D * .02, D * .15, D * .03, 'rgba(232,67,63,.5)'); }
  const arm = () => { if (d.ph === 'reach' || d.ph === 'grab') at(X(d.tx), mix(-H * .02, FY - D * .16, d.hy), D * .36, () => hand(d.ph === 'grab' && d.t < 1.65 && d.got ? 1 : 0)); };
  if (!d.got) { me(); arm(); } else { me(); arm(); }
  const glow = d.ph === 'reach' && !hid ? abs(sin(time * 9)) : 0;
  at(X(SPOTS[0]), FY + D * .045, D * .42, milkPack); at(X(SPOTS[1]), FY + D * .045, D * .4, () => { box(-.2, -.86, .4, .86, .1, '#b5712c', true); box(-.13, -1, .26, .16, .05, '#fff', true); box(-.2, -.6, .4, .3, 0, '#fff6d8', true); });
  if (glow) for (const s of SPOTS) at(X(s), FY - D * .42 - glow * 8, D * .07, () => poly('#ffd23f', true, [-.7, -.6], [.7, -.6], [0, .5]));
  // 下の段の みんなも いっしょに特訓
  ['onigiri', 'ninjin', 'tamago', 'tako'].filter(k => k !== save.food).slice(0, 3).forEach((k, i) => at(W * (.22 + i * .28), H * .955, D * .19, () => food(k, { ph: time * 13 + i, run: tr, mood: tr ? 'run' : 'still' })));
  if (!lit) { g.fillStyle = `rgba(24,20,90,${.16 * (1 - o)})`; g.fillRect(-20, -20, W + 40, H + 40); }
  if (end) { g.fillStyle = `rgba(16,18,74,${end * .7})`; g.fillRect(-20, -20, W + 40, H + 40); }
  g.restore();
  // 特訓メーター
  const x0 = W * .2, x1 = W * .8; words('特訓', W * .11, 78, 17, '#fff'); box(x0, 68, x1 - x0, 20, 10, '#2a2147'); if (d.g > .02) box(x0 + 4, 72, (x1 - x0 - 8) * d.g, 12, 6, '#ffd23f'); words(`${VISITS - d.n > 0 ? 'あと' + (VISITS - d.n) + '回' : '夜だ'}`, W * .9, 78, 14, '#fff');
}

// ================= 最初の画面と、終わりの画面の絵 =================
function room0(k = 1) {      // あいた冷蔵庫と 夜の台所
  const G = g.createLinearGradient(0, 0, 0, H); G.addColorStop(0, '#1d2357'); G.addColorStop(1, '#3d4590'); g.fillStyle = G; g.fillRect(0, 0, W, H);
}
function drawTitle() {
  const wide = W > H * 1.1, FY = wide ? H * .9 : H * .625, cx = wide ? W * .25 : W / 2, D = wide ? min(W * .4, H * .7) : min(W, H * .55); room0();
  windowArt(W * .06, H * .05, W * .2, H * .12, 0);
  g.fillStyle = '#2b3170'; g.fillRect(0, FY - D * .02, W, H); const q = g.createRadialGradient(cx, FY - D * .4, 0, cx, FY - D * .4, D * .9); q.addColorStop(0, 'rgba(255,240,170,.75)'); q.addColorStop(1, 'rgba(255,240,170,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  at(cx, FY - D * .02, D, () => { box(-.44, -.72, .88, .74, .04, '#e9f3fb', true); box(-.38, -.66, .76, .64, .02, '#fff6c8', true); seg([-.38, -.36], [.38, -.36]); poly('#cfe0ee', true, [.44, -.72], [.62, -.8], [.62, .1], [.44, .02]); });
  Object.keys(FOODS).filter(k => k !== save.food && (has(k) || k === 'onigiri' || k === 'ninjin')).slice(0, 5).forEach((k, i, a) => at(cx + (i - (a.length - 1) / 2) * D * .145, FY - D * .365 - abs(sin(time * 5 + i)) * D * .012, D * .15, () => food(k, { mood: 'happy' })));
  const y = FY + D * .05 - abs(sin(time * 6)) * D * .04; oval(cx, FY + D * .055, D * .13, D * .022, 'rgba(10,8,40,.4)'); at(cx, y, D * .36, () => food(save.food, { ph: time * 10, run: true }));
}
function drawWin() {
  const wide = W > H * 1.1, cx = wide ? W * .27 : W / 2, s = wide ? min(W * .24, H * .42) : min(W * .5, H * .3), y = H * (wide ? .72 : .6), a = my.got[0], leg = a === 'ice'; g.fillStyle = leg ? '#1b4d8a' : '#2b3a86'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 12; i++) { const r = i / 12 * TAU + (calm ? 0 : time * .15); g.fillStyle = leg ? 'rgba(190,235,255,.28)' : 'rgba(255,210,63,.25)'; g.beginPath(); g.moveTo(cx, y - s * .5); g.arc(cx, y - s * .5, W + H, r, r + TAU / 24); g.fill(); }
  const k = leg ? 'ice' : p.k; box(cx - s * .8, y, s * 1.6, H, 14, leg ? '#3f86c9' : '#e09a2e', true);
  at(cx - (a && !leg ? s * .36 : 0), y - abs(sin(time * 7)) * s * .08, s * (leg ? 1.15 : .95), () => food(k, { mood: 'happy' }));
  if (a && !leg) at(cx + s * .42, y - abs(cos(time * 7)) * s * .1, s * .95 * ease(modeT * 2.5 - .5), () => food(a, { mood: 'happy' }));
  if (!leg) at(cx - s * .8, y - s * .82 + sin(time * 3) * 5, s * .42, medal, sin(time * 3) * .12);
  for (const b of confetti) { b.y += b.v / 60; if (b.y > 1.05) b.y = -.05; g.save(); g.translate(b.x * W + sin(time * 2 + b.r) * 12, b.y * H); g.rotate(b.r + time * 3); g.fillStyle = b.c; g.fillRect(-6, -4, 12, 8); g.restore(); }
}
function drawLose() {
  const wide = W > H * 1.1, cx = wide ? W * .27 : W / 2, s = wide ? min(W * .24, H * .42) : min(W * .5, H * .3), y = H * (wide ? .72 : .6), w = wide ? W * .5 : W; g.fillStyle = '#ffd98a'; g.fillRect(0, 0, W, H); windowArt(cx - w * .4, H * .26, w * .8, H * .2, 1);
  g.fillStyle = '#c98a55'; g.fillRect(0, y - s * .1, W, H); at(cx, y, s, () => food(p.k, { mood: 'still' })); rivals.forEach((r, i) => at(cx + w * [-.36, .34, -.2][i], y - s * (.02 + i * .03), s * .5, () => food(r.k, { mood: 'still' })));
}

// ================= 画面のきりかえと ボタン =================
function title() { show('title'); menu(); }
function menu() {
  if (!has(save.food)) save.food = 'purin'; const F = FOODS[save.food]; $('who').innerHTML = `<b>${F.name}</b>${F.text}`;
  $('foods').innerHTML = [...FIRST, 'gyoza', 'takoyaki', 'suika', 'ice'].map(k => has(k) ? `<button type="button" data-k="${k}" aria-label="${FOODS[k].name}" aria-pressed="${k === save.food}"><canvas width="120" height="120"></canvas></button>` : '<button type="button" disabled aria-label="まだひみつの選手">？</button>').join('');
  $('foods').querySelectorAll('[data-k]').forEach(b => { g = b.firstChild.getContext('2d'); at(60, 112, 92, () => food(b.dataset.k, { mood: 'run' })); }); g = ctx;
  $('lanes').innerHTML = LANES.map((l, i) => `<button type="button" data-i="${i}" ${i > save.clear ? 'disabled' : ''} class="${i === min(2, save.clear) ? 'now' : ''}"><b>${l.name.replace('冷蔵庫の', '')}</b><span>${i > save.clear ? 'まだ行けない' : save.best[i] ? '金メダル ' + save.best[i].toFixed(1) + '秒' : 'スタート！'}</span></button>`).join('');
}
$('foods').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; audioOn(); save.food = b.dataset.k; store(); voice('n_' + save.food); sound.fun(); menu(); });
$('lanes').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) race(+b.dataset.i); });
$('next').addEventListener('click', () => { if (mode === 'lose') return race(lane); if (my.got.length > 1) return legend(); if (my.got[0] === 'ice') return race(2); if (lane < 2) day(); else title(); });
$('again').addEventListener('click', () => race(lane));
$('home').addEventListener('click', title); $('home2').addEventListener('click', title);
$('mute').addEventListener('click', () => { mute = !mute; if (out) out.gain.value = mute ? 0 : .7; $('mute').setAttribute('aria-pressed', mute); $('mute').setAttribute('aria-label', mute ? '音を出す' : '音を消す'); });

// 指：おさえている間は走る、左右に動かすと曲がる、はなすとピタッ
let finger = null;
const aim = e => { const r = stage.getBoundingClientRect(), x = lim(((e.clientX - r.left - W / 2) / (S * 1.0)), -1, 1); hold.wig = min(1, hold.wig + abs(x - hold.x) * .45); hold.x = x; };
stage.addEventListener('pointerdown', e => { if (!['race', 'day'].includes(mode) || e.target.closest('button')) return; finger = e.pointerId; try { stage.setPointerCapture(finger); } catch (q) {} hold.on = true; aim(e); });
stage.addEventListener('pointermove', e => { if (hold.on && e.pointerId === finger) aim(e); });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) stage.addEventListener(n, e => { if (e.pointerId === finger) { hold.on = false; finger = null; } });
// パソコンなら スペースか↑で走る、←→で曲がる
const keys = {};
addEventListener('keydown', e => { if (!['race', 'day'].includes(mode) || !['ArrowUp', ' ', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return; e.preventDefault(); keys[e.key] = 1; if (e.key === 'ArrowUp' || e.key === ' ' || mode === 'day') hold.on = true; if (!e.repeat) hold.wig = min(1, hold.wig + .35); });
addEventListener('keyup', e => { if (!keys[e.key]) return; keys[e.key] = 0; if (finger === null && !keys.ArrowUp && !keys[' '] && !(mode === 'day' && (keys.ArrowLeft || keys.ArrowRight))) hold.on = false; });
addEventListener('blur', () => { hold.on = false; for (const k in keys) keys[k] = 0; });
addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('visibilitychange', () => { hold.on = false; if (ac) document.hidden ? ac.suspend() : ac.resume(); });

function resize() {
  W = stage.clientWidth; H = stage.clientHeight; dpr = min(2, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; U = min(W, H * .6);
  S = min(W * .43, H * .3); F = S * NEAR; HY = H * .3; camH = (H * .8 - HY) / S;
}
function step(dt) {
  time += dt; modeT += dt;
  if (sayT > 0 && (sayT -= dt) <= 0) $('say').innerHTML = '';
  const k = (keys.ArrowRight || 0) - (keys.ArrowLeft || 0); if (k) hold.x = lim(hold.x + k * dt * 3.4, -1, 1);
  if (mode === 'race') stepRace(dt); else if (mode === 'day') stepDay(dt);
}
function draw() { g = ctx; g.setTransform(dpr, 0, 0, dpr, 0, 0); ({ title: drawTitle, race: drawRace, day: drawDay, win: drawWin, lose: drawLose })[mode](); }
let last = 0;
function loop(now) { const dt = min(.05, (now - last) / 1000 || 0); last = now; step(dt); draw(); requestAnimationFrame(loop); }
new ResizeObserver(resize).observe(stage); resize(); title();
if (document.fonts) document.fonts.load('20px "Mochiy Pop One"', 'ゴール').catch(() => {});
requestAnimationFrame(loop);
