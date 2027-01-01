{
// ===== ここを かえると あそびかたが かわる =====
const KABI_HOURS = 48;      // 住みはじめてから カビが 出るまで（本物の 時間。48 = 2日）
const BORO_HOURS = 48;      // カビが 出てから ボロボロに なるまで（本物の 時間。48 = 2日）
const CLEAN_HOURS = 1;      // アルコールの そうじが おわるまで（本物の 時間）
const BUY_FROM = 5;         // 家具を いくつ 置いたら 買いに 来るか
const MAX_KAI = 10;         // いちばん 高くて 何階建てか
const MAX_ITEMS = 220;      // 1けんに 置ける 家具の 数
const MAX_HOMES = 30;       // 「街」に のこす 家の 数
const WALK = 120;           // 人の あるく はやさ
// 来る 人の わりあい（0〜1）。hito.js で つかう
globalThis.SINGLE = .45; globalThis.KID_SINGLE = .2; globalThis.KID_COUPLE = .45;

const $ = id => document.getElementById(id), cv = $('cv'), main = cv.getContext('2d'), stage = $('stage'); g = main;
const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
const RW = 200, RH = 150, G = 8, HW = RW * 2 + G * 3, FOOT = 7;       // へやの 横、高さ、かべの あつさ、家の 横、床の 絵の 手前

// ================= 記録（この ブラウザの 中だけ） =================
// 家: {id, kind:'house'|'buil', n:何階, roof, items, wall:{}, floor:{}, state, people, soldAt:住みはじめた とき, clean:そうじを はじめた とき, scar:のこっている 穴}
//   state: 'empty'（空き家）→ 'look'（見に 来ている）→ 'sold'（住んでいる）→ 'old'（ボロボロで 引っ越した）
const KEY = 'iori-room'; let save = { homes: [], cur: 0, id: 1, night: false, moving: null };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.homes)) { save = { ...save, ...s }; for (const h of save.homes) h.items = h.items.filter(i => ITEMS[i.k]); } } catch (e) {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
const newHome = (kind = 'house', n = 2, roof = ROOFS[save.homes.length % ROOFS.length]) => ({ id: save.id++, kind, n, roof, items: [], wall: {}, floor: {}, state: 'empty', people: null, soldAt: 0, clean: 0, scar: 0 });
let H = save.homes.find(h => h.id === save.cur) || null;              // いま 見ている 家
globalThis.isNight = save.night;

// ================= 音 =================
let ac, out, noise, mute = false;
function audioOn() {
  try {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    ac = new (window.AudioContext || window.webkitAudioContext)(); try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}   // マナーモードでも 鳴るように
    out = ac.createGain(); out.gain.value = .6; out.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch (e) { ac = null; }
}
// tone: 音の 高さが f0 から f1 へ / hiss: ザーッという 音
function tone(type, f0, f1, len, vol, wait = 0) { if (!ac || mute) return; const t = ac.currentTime + wait, o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v); v.connect(out); o.start(t); o.stop(t + len); }
function hiss(type, f0, f1, len, vol, wait = 0, q = 1) { if (!ac || mute) return; const t = ac.currentTime + wait, s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f); f.connect(v); v.connect(out); s.start(t, Math.random() * .3, len); }
const tune = (type, list, gap, len, vol) => list.forEach((f, i) => tone(type, f, f, len, vol, i * gap));
const SND = {
  pop: () => tone('sine', 420, 980, .1, .5), ok: () => tune('sine', [880, 1320], .09, .2, .35), tick: () => tone('square', 1500, 900, .03, .2), up: () => tone('sine', 300, 700, .08, .4),
  don: () => { tone('triangle', 190, 70, .16, .9); hiss('lowpass', 900, 200, .1, .5); }, pon: () => { tone('triangle', 340, 170, .1, .7); }, whoosh: () => hiss('bandpass', 500, 2400, .2, .5),
  boing: () => { tone('sine', 160, 520, .16, .5); tone('sine', 480, 190, .2, .35, .15); }, motor: () => { for (let i = 0; i < 6; i++) tone('sawtooth', 120, 135, .09, .15, i * .08); }, drawer: () => { hiss('bandpass', 700, 1500, .16, .6); tone('triangle', 260, 150, .08, .5, .14); },
  water: () => { hiss('bandpass', 1200, 2200, .5, .5); tone('sine', 500, 900, .1, .2, .1); tone('sine', 600, 1100, .1, .2, .28); }, flush: () => { hiss('lowpass', 2400, 250, .9, .9); tone('sine', 300, 90, .8, .15); }, fire: () => { hiss('lowpass', 900, 400, .5, .7); tone('square', 1200, 800, .02, .2); },
  rin: () => { tone('sine', 2637, 2630, 1, .3); tone('sine', 3951, 3945, .6, .14); }, clang: () => { for (const [f, v] of [[1180, .3], [1770, .2], [2930, .14]]) tone('sine', f, f * .99, .5, v); }, knock: () => { tone('triangle', 420, 140, .1, .7); tone('triangle', 420, 140, .1, .7, .15); },
  glass: () => tune('sine', [2100, 2600, 3300], .06, .2, .16), pops: () => { for (let i = 0; i < 6; i++) tone('sine', 400 + i * 90, 900 + i * 80, .06, .35, i * .06); }, shave: () => { hiss('highpass', 2500, 5500, .15, .3); hiss('highpass', 2500, 5500, .15, .3, .18); }, game: () => tune('square', [523, 659, 784, 1047], .07, .1, .14),
  horn: () => { tone('square', 440, 440, .12, .2); tone('square', 440, 440, .25, .2, .17); }, train: () => { for (let i = 0; i < 4; i++) tone('triangle', 130, 90, .08, .7, i * .13 + (i % 2) * -.04); }, fly: () => { hiss('bandpass', 400, 3000, .6, .6); tone('sine', 200, 1200, .6, .25); }, slide: () => tone('sine', 1100, 250, .5, .35),
  creak: () => { tone('sawtooth', 300, 420, .18, .1); tone('sawtooth', 420, 300, .2, .1, .25); }, horse: () => { for (let i = 0; i < 4; i++) tone('triangle', i % 2 ? 700 : 900, 400, .06, .5, i * .11); }, piano: () => tune('triangle', pick([[523, 659, 784], [440, 523, 659], [392, 494, 587], [349, 440, 523]]), .11, .6, .4), guitar: () => tune('sawtooth', [196, 247, 294, 392], .05, .7, .13),
  marimba: () => tune('sine', [523, 587, 659, 784, 880, 1047], .07, .2, .4), drum: () => { tone('sine', 160, 60, .2, .9); hiss('highpass', 1500, 3000, .1, .4, .16); tone('sine', 160, 60, .2, .9, .3); }, cuckoo: () => { tone('sine', 784, 780, .16, .4); tone('sine', 622, 618, .28, .4, .22); },
  nya: () => { tone('sawtooth', 620, 950, .12, .12); tone('sawtooth', 950, 520, .25, .12, .12); }, wan: () => { tone('sawtooth', 420, 180, .1, .3); tone('sawtooth', 420, 180, .1, .3, .18); }, quack: () => { tone('sawtooth', 520, 330, .09, .2); tone('sawtooth', 520, 330, .09, .2, .14); }, frog: () => { for (let i = 0; i < 5; i++) tone('square', 170, 220, .04, .2, i * .05); },
  roar: () => { tone('sawtooth', 160, 70, .5, .3); hiss('lowpass', 900, 300, .5, .5); }, puu: () => { tone('sawtooth', 120, 75, .35, .35); }, chomp: () => { hiss('bandpass', 1800, 500, .06, .6); hiss('bandpass', 1800, 500, .06, .6, .13); }, fan: () => [523, 659, 784, 1047, 1319].forEach((f, i) => { tone('triangle', f, f, .35, .4, i * .1); tone('sine', f * 1.5, f * 1.5, .3, .13, i * .1); }),
  bell: () => { tone('sine', 1047, 1040, .5, .5); tone('sine', 784, 780, .9, .5, .35); }, hop: () => tone('sine', 300, 620, .14, .3), sad: () => tune('triangle', [392, 349, 311, 262], .18, .3, .35), paper: () => hiss('highpass', 1800, 4200, .2, .4),
}; const last = {}; const snd = n => { const t = performance.now(); if (t - (last[n] || 0) < 60) return; last[n] = t; (SND[n] || SND.pop)(); };

// ================= 画面の 大きさと カメラ =================
// へやの 番号 r: 下の 階から 0,1（1階）、2,3（2階）…。家の 中は 横 0〜HW、上が マイナス、地面が 0
let W = 1, HH = 1, dpr = 1, VW = 1, VH = 1, S = 1, wide = false, scroll = 0, vel = 0, full = false, camX = 0, camY = 0;
const TOP = () => scene === 'plan' ? 62 : 46;
const roofH = h => h.kind === 'house' ? 66 : 46;
const tall = h => h.n * (RH + G) + G;
const roomX = r => G + (r % 2) * (RW + G), roomY = r => -(G + (r >> 1) * (RH + G)) - FOOT;       // へやの 左はしと、足もとの 高さ
function size() {
  W = stage.clientWidth; HH = stage.clientHeight; dpr = Math.min(2, devicePixelRatio || 1); cv.width = W * dpr; cv.height = HH * dpr; wide = W > HH * 1.05; stage.classList.toggle('wide', wide);
  const s = wide ? lim(W * .36, 300, 400) : lim(HH * .245, 172, 196); stage.style.setProperty('--shelf', s + 'px'); VW = W; VH = HH;
  if (scene === 'play') wide ? VW = W - s : VH = HH - s; else if (scene === 'plan') wide ? VW = W / 2 : VH = HH - 262; cam();
}
function cam() {
  const h = H || demo, all = tall(h) + roofH(h), fit = Math.min((VW - 14) / (HW + 24), (VH - TOP() - 18) / all); let s = fit; vel = scene === 'play' ? vel : 0;
  if (scene === 'play' && !full) { const big = Math.min((VW - 14) / (HW + 24), wide ? VH / (RH * 1.55) : 9); s = fit > big * .74 ? fit : big; }
  S = s; $('zoom').hidden = !(scene === 'play' && (full || all * S > VH - TOP())); $('zoom').textContent = full ? '近くで' : '全体';
  scroll = lim(scroll, 0, maxScroll()); camX = (VW - HW * S) / 2;
}
const maxScroll = () => Math.max(0, (tall(H || demo) + roofH(H || demo)) * S - (VH - TOP() - 18));
const baseY = () => VH - 16 + scroll;
const toWorld = (x, y) => [(x - camX) / S, (y - baseY()) / S];
const see = r => { const y = baseY() + roomY(r) * S, t = y - RH * S; if (t < TOP() + 40) scroll += TOP() + 40 - t; if (y > VH - 10) scroll -= y - VH + 10; scroll = lim(scroll, 0, maxScroll()); };

// ================= 家具を 置く しくみ =================
// 置いた 家具: {i:番号, k:名前, r:へや, x, y:足もと, c:色, f:向き, on, p:のっている 家具の 番号}
let hold = null, sel = null, lastRoom = 0, backs = [];
const byId = i => H.items.find(q => q.i === i);
const kids = it => { const a = []; const go = p => { for (const q of H.items) if (q.p === p.i && !a.includes(q)) { a.push(q); go(q); } }; go(it); return a; };       // 上に のっている もの ぜんぶ
const color = it => it.c === undefined || it.c === null ? ITEMS[it.k].c : PAL[it.c];
const remember = () => { backs.push(JSON.stringify([H.items, H.wall, H.floor])); if (backs.length > 30) backs.shift(); $('undo').disabled = false; };
// (wx, wy) に 足もとが あるとき、どこに 落ちつくか
function settle(k, wx, wy, skip = []) {
  const I = ITEMS[k], cy = wy - I.h / 2, f = lim(Math.floor(-(cy + G / 2) / (RH + G)), 0, H.n - 1), r = f * 2 + (wx > HW / 2 ? 1 : 0), half = Math.min(I.w / 2, RW / 2 - 1);
  const x = lim(wx - roomX(r), half, RW - half), y = wy - roomY(r), top = -(RH - FOOT) + 2;
  if (I.k === 'C') return { r, x, y: top + I.h, p: 0 };
  if (I.k === 'W') return { r, x, y: lim(y, top + I.h, -12), p: 0 };
  let best = { r, x, y: I.k === 'R' ? 1 : 0, p: 0 };
  if (I.k !== 'R') for (const q of H.items) { const Q = ITEMS[q.k]; if (q.r !== r || skip.includes(q) || !Q.top || Q.k === 'R' || Q.k === 'C' || (Q.k === 'W' && !Q.shelf)) continue; const sy = q.y - Q.top; if (Math.abs(x - q.x) < Q.w * .47 && sy >= y - 16 && sy - I.h >= top - 6 && I.w <= Q.w * 2.2 && sy < best.y) best = { r, x, y: sy, p: q.i }; }
  return best;
}
function put(it, wx, wy, group = []) {                  // it と、上に のっている group を いっしょに 置く
  const s = settle(it.k, wx, wy, [it, ...group]), dx = s.x - it.x, dy = s.y - it.y, r = s.r; it.fall = wy - (roomY(r) + s.y); it.v = 0; it.r = r; it.x = s.x; it.y = s.y; it.p = s.p;
  for (const q of group) { const h = Math.min(ITEMS[q.k].w / 2, RW / 2 - 1); q.r = r; q.x = lim(q.x + dx, h, RW - h); q.y += dy; }
  H.items.push(it, ...group); lastRoom = r; placed(it); keep();
}
const nextId = () => H.items.reduce((m, q) => Math.max(m, q.i), hold && hold.it ? Math.max(hold.it.i, ...hold.group.map(q => q.i)) : 0) + 1;
const make = k => ({ i: nextId(), k, r: 0, x: 0, y: 0, f: 0, on: ITEMS[k].on || 0, p: 0 });
const isFull = () => { if (H.items.length < MAX_ITEMS) return false; toast('もういっぱい！'); return true; };
function quick(k, from) {                               // カードを タッチだけで 置く。あいている 場所を さがす
  if (isFull()) return; remember(); const I = ITEMS[k], it = make(k), r = lim(lastRoom, 0, H.n * 2 - 1); if (from) Object.assign(it, { c: from.c, f: from.f, on: from.on }); let best = null;
  for (let n = 0; n < 24; n++) { const x = rnd(Math.min(I.w / 2, 99), Math.max(RW - I.w / 2, 101)), wy = I.k === 'W' ? -rnd(28, 60) : I.w < 50 && n % 3 === 0 ? -RH + 12 + I.h : 0, s = settle(k, roomX(r) + x, roomY(r) + wy); let bad = s.p ? 6 : 0; for (const q of H.items) if (q.r === r && q.i !== s.p) { const Q = ITEMS[q.k]; if ((Q.k === 'R') !== (I.k === 'R')) continue; bad += Math.max(0, Math.min(s.x + I.w / 2, q.x + Q.w / 2) - Math.max(s.x - I.w / 2, q.x - Q.w / 2)) * Math.max(0, Math.min(s.y, q.y) - Math.max(s.y - I.h, q.y - Q.h)) / 100; } if (!best || bad < best.bad) best = { bad, s }; }
  const s = best.s; see(r); it.r = s.r; it.x = s.x; it.y = s.y; it.p = s.p; it.fall = I.k === 'W' || I.k === 'C' ? 0 : Math.max(-60, -(RH - 10) - s.y + I.h); it.pop = 1; it.v = 0; H.items.push(it); placed(it); keep();
}
function placed(it) {
  if (!(it.fall < -3)) land(it);
  if (H.state === 'empty') { if (H.items.length >= BUY_FROM && !comeT) comeT = 1.2; else if (H.items.length < BUY_FROM) toast(`あと${BUY_FROM - H.items.length}こで、だれかが買いに来るよ`, 1.4); }
  react(it); deal();
}
function land(it) { it.fall = 0; it.sq = 1; const I = ITEMS[it.k]; snd(I.w * I.h > 3200 ? 'don' : 'pon'); const x = roomX(it.r) + it.x, y = roomY(it.r) + it.y; if (I.k === 'F') for (let i = 0; i < 6; i++) bits.push({ x: x + rnd(-.5, .5) * I.w, y, vx: rnd(-50, 50), vy: rnd(-45, -10), c: '#fff', a: .4, r: rnd(2, 4), s: 0, dust: 1 }); }

// ================= 買いに 来る 人 =================
// st: hop（ジャンプで うつる）/ walk / idle / use（家具を つかう）/ gone
let men = [], comeT = 0, askT = 0, leaveT = 0, bits = [], time = 0, cheer = 0;
const SAY = { すわる: ['ふかふか！', '楽ちん〜'], ねる: ['ぐうぐう…', 'おやすみ〜'], つくえ: ['ここで勉強だ', '広いね！'], しまう: ['いっぱい入る！'], 台所: ['ごはん作ろう！'], 食べ物: ['おいしそう！', 'いただきます！'], おふろ: ['いい湯だな〜', 'あわあわ！'], トイレ: ['スッキリ！', 'もれる〜！'], 電気: ['ピカピカ！', '便利だね'], かべ: ['おしゃれ！', 'かっこいい！'], 天井: ['明るいね！', 'きれい！'], しく: ['もふもふ〜'], 植物: ['いいにおい！'], テラリウム: ['すごい、中に森が！', 'ずっと見ちゃう'], おもちゃ: ['遊ぼう！', 'やったー！'], 音楽: ['♪ラララ〜'], 和風: ['おちつくなぁ'], おもしろ: ['なにこれ！？', 'おもしろい！'] };
const usable = I => I.sit || I.lie || I.in || I.ride;
const slots = I => I.sit2 ? 2 : 1;
const wpos = m => { if (m.st === 'hop') { const k = m.t; return [mix(m.x0, m.x1, k), mix(m.y0, m.y1, k) - sin(k * Math.PI) * 60]; } return [roomX(m.r) + m.x, roomY(m.r)]; };
const say = (m, s, sec = 1.6) => { m.say = s; m.sayT = sec; };
function hop(m, r, x, then) { const [x0, y0] = wpos(m); Object.assign(m, { st: 'hop', x0, y0, x1: roomX(r) + x, y1: roomY(r), r, x, t: 0, then, it: null }); snd('hop'); }
function spawn(outside) {                               // 家族を 家の 中へ。outside なら 外から とんで来る
  men = (H.people || []).map((p, i) => ({ p, r: Math.min(i % 2, H.n * 2 - 1), x: 60 + i * 24, st: outside ? 'wait' : 'idle', t: outside ? i * .28 : rnd(0, .8), say: '', sayT: 0, joy: 0, face: 1, on: 0 }));
}
const goto = (m, it) => { const go = () => { m.st = 'walk'; m.goal = it; m.tx = it.x; }; it.r === m.r && m.st !== 'hop' ? go() : hop(m, it.r, lim(it.x + rnd(-40, 40), 14, RW - 14), go); };
const taken = it => men.filter(m => m.it === it || m.goal === it).length;
function think(m) {                                     // 次に なにを するか
  const use = H.items.filter(i => { const I = ITEMS[i.k]; return usable(I) && taken(i) < slots(I) && i !== m.prev; }), look = H.items.filter(i => i !== m.prev);
  if (use.length && Math.random() < .68) { const near = use.filter(i => i.r === m.r); goto(m, pick(near.length && Math.random() < .5 ? near : use)); }
  else if (look.length && Math.random() < .75) goto(m, pick(look)); else { m.st = 'walk'; m.goal = null; m.tx = rnd(16, RW - 16); }
}
function react(it) {                                    // 新しい 家具が 来たら、だれかが すぐ 見に 行く
  const free = men.filter(m => ['idle', 'walk', 'use'].includes(m.st)); if (!free.length || askT > 90) return; const near = free.filter(m => m.r === it.r), m = pick(near.length ? near : free); unuse(m); goto(m, it); say(m, 'わーい！', .8); m.joy = .8;
}
function unuse(m) { if (m.it) { m.prev = m.it; m.r = m.it.r; m.x = lim(m.it.x, 12, RW - 12); m.it = null; } m.goal = null; m.st = 'idle'; m.t = rnd(.1, .5); }
function stepMan(m, dt) {
  m.sayT -= dt; m.joy -= dt; m.on += dt;
  if (m.st === 'wait') { if ((m.t -= dt) < 0) { m.r = 0; m.x = -90; m.st = 'idle'; const n = men.indexOf(m); hop(m, n % 2, 40 + n * 32 % 130, null); say(m, 'こんにちは！'); } return; }
  if (m.st === 'hop') { if ((m.t += dt / .5) >= 1) { m.t = rnd(.1, .5); m.st = m.then === 'gone' ? 'gone' : 'idle'; const f = m.then; m.then = null; if (typeof f === 'function') f(); } return; }
  if (m.goal && !H.items.includes(m.goal)) { m.goal = null; if (m.st === 'walk') m.st = 'idle'; }
  if (m.it && !H.items.includes(m.it) && !(hold && (hold.it === m.it || hold.group.includes(m.it)))) unuse(m);        // しまわれた
  if (m.st === 'walk') {
    if (m.goal && m.goal.r !== m.r) return goto(m, m.goal); if (m.goal) m.tx = m.goal.x; const d = m.tx - m.x, v = WALK * dt; if (Math.abs(d) > v) { m.x += Math.sign(d) * v; return; } m.x = m.tx; const it = m.goal; m.goal = null;
    if (!it) { m.st = 'idle'; m.t = rnd(.3, 1.2); return; } const I = ITEMS[it.k]; if (Math.random() < .8) say(m, pick(SAY[I.tab] || ['いいね！'])); m.joy = 1;
    if (usable(I) && men.filter(q => q.it === it).length < slots(I)) { m.slot = men.some(q => q.it === it && !q.slot) ? 1 : 0; m.it = it; m.st = 'use'; m.on = 0; m.t = rnd(3.5, 7); if (I.tab === 'トイレ') snd(I.s); } else { m.prev = it; m.st = 'idle'; m.t = rnd(.8, 1.6); }
  } else if ((m.t -= dt) < 0) { if (m.st === 'use') unuse(m); else think(m); }
}
// 家具を つかっている 人。家具の 絵の 中（足もとが 0,0）に かく
function drawUser(m, it, I) {
  const t = time, o = { joy: m.joy > 0 }; let x, y;
  if (I.lie) return at(-I.w / 2 + 26, -I.lie, () => hito(m.p, 'lie', t, { sleep: 1 }));
  if (I.in) return at(I.in[0], -I.in[1], () => hito(m.p, 'in', t, o));
  if (I.ride) return at(0, -I.ride - Math.abs(sin(t * 5)) * (I.ride > 12 ? 38 : 3), () => hito(m.p, 'stand', t, { joy: 1 }));
  if (I.slide) { const k = (m.on * .7) % 1.5; [x, y] = k < .4 ? [-34, -60] : k < 1 ? [mix(-24, 46, (k - .4) / .6), mix(-52, -14, Math.pow((k - .4) / .6, .7))] : [50, -14]; return at(x, y, () => hito(m.p, 'sit', t, { joy: 1 })); }
  if (I.swing) return at(0, -100, () => at(0, 73, () => hito(m.p, 'sit', t, { joy: 1 })), it.on ? sin(it.a * 2.6) * .22 : 0);
  [x, y] = m.slot && I.sit2 ? I.sit2 : I.sit; at(x, -y, () => hito(m.p, 'sit', t, o));
}

// ---- 買いに 来る → 売る → 住む → カビ → ボロボロ → 引っ越し ----
const HOUR = 36e5, moldAge = h => h.state === 'old' ? 1 : h.state === 'sold' ? (((h.clean || Date.now()) - h.soldAt) / HOUR - KABI_HOURS) / BORO_HOURS : -1;      // 0で カビが 出て、1で ボロボロ
// アルコールで そうじ。1時間 たつと カビが 消えて、また 2日後に 出る。穴は なおらない
const cleanLeft = h => h.clean ? CLEAN_HOURS - (Date.now() - h.clean) / HOUR : 0;
function tend(h) { if (!h.clean || cleanLeft(h) > 0) return false; h.scar = Math.max(h.scar || 0, moldAge(h)); h.soldAt = h.clean + CLEAN_HOURS * HOUR; h.clean = 0; return true; }
const boro = h => h.state === 'sold' && moldAge(h) >= 1;
function come() { comeT = 0; H.state = 'look'; if (save.moving) { H.people = save.moving; H.again = 1; save.moving = null; } else H.people = newFamily(); snd('bell'); toast(H.again ? `ピンポーン！ 引っ越した${famName(H.people)}が買いに来た！` : `ピンポーン！ ${famName(H.people)}が買いに来た！`, 2.6); spawn(true); askT = 3.2; keep(); }
function sell() {
  H.state = 'sold'; H.soldAt = Date.now(); snd('fan'); cheer = 2.6; for (const m of men) { if (m.st !== 'hop' && m.st !== 'wait') unuse(m); m.t = 2; m.joy = 2.4; say(m, pick(['やったー！', 'ここに決めた！', '住むぞー！']), 2.2); }
  for (let i = 0; i < 90; i++) bits.push({ x: HW / 2 + rnd(-1, 1) * 180, y: -(VH - 20 + scroll) / S * rnd(.4, 1), vx: rnd(-90, 90), vy: rnd(-160, 40), c: pick(PAL), a: -rnd(0, .8), r: rnd(3, 7), s: rnd(0, 6) }); toast(`${famName(H.people)}が住むよ！`, 2.8); keep(); deal();
}
function moveOut() { leaveT = .01; snd('sad'); men.forEach(m => { if (m.st !== 'hop') unuse(m); m.t = 99; m.sad = 1; say(m, pick(['ボロボロだ〜！', 'カビだらけ！', '穴があいてる！']), 1.8); }); toast('家がボロボロ！ 引っ越しだ！', 2.6); }
function deal() {                                       // 屋根の ところの ボタン
  const b = $('deal'), s = H ? H.state : ''; b.hidden = scene !== 'play' || s === 'empty' || (s === 'look' && askT > 0) || cheer > 0 || leaveT > 0 || (s === 'sold' && boro(H)); b.classList.toggle('calm', s === 'sold'); b.textContent = s === 'look' ? '住んでもらう！' : s === 'old' ? '新しい家へ！' : '次の家を作る';
  $('clean').hidden = b.hidden || s !== 'sold' || !!H.clean || moldAge(H) <= 0;
}
$('clean').onclick = () => { audioOn(); H.clean = Date.now(); SND.shave(); SND.water(); for (const m of men) { if (m.st !== 'hop') unuse(m); m.joy = 2; say(m, pick(['ゴシゴシ！', 'シュッシュッ！']), 2); } toast(`アルコールでそうじ開始！ ${CLEAN_HOURS}時間かかるよ`, 3); for (let i = 0; i < 40; i++) bits.push({ x: rnd(0, HW), y: -rnd(10, tall(H)), vx: rnd(-20, 20), vy: rnd(-60, 0), c: '#fff', a: 0, r: rnd(4, 9), s: 0, dust: 1 }); keep(); deal(); };
$('deal').onclick = () => { audioOn(); if (H.state === 'look') sell(); else startPlan(); };

// ================= ゆび =================
let ptr = null, press = null, cand = null;
const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const overShelf = (x, y) => wide ? x > VW + 16 : y > VH + 16;
function hit(wx, wy) {                                  // さわった 家具を さがす（手前から）
  const order = i => { const k = ITEMS[i.k].k; return k === 'F' ? 2 : k === 'R' ? 1 : 0; }, list = H.items.map((i, n) => [order(i), n, i]).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
  for (const pad of [0, 7]) for (const [, , i] of list) { const I = ITEMS[i.k], x = wx - roomX(i.r), y = wy - roomY(i.r); if (Math.abs(x - i.x) < I.w / 2 + pad && y < i.y + 4 + pad && y > i.y - I.h - pad) return i; } return null;
}
const roomAt = (wx, wy) => wx < 0 || wx > HW || wy > 0 || wy < -tall(H) ? -1 : lim(Math.floor(-(wy + G / 2) / (RH + G)), 0, H.n - 1) * 2 + (wx > HW / 2 ? 1 : 0);
function grab(it, x, y) {                               // 置いてある 家具を 持つ
  remember(); const group = kids(it), all = [it, ...group], [wx, wy] = toWorld(x, y); H.items = H.items.filter(q => !all.includes(q)); hold = { it, group, x, y, gx: roomX(it.r) + it.x - wx, gy: roomY(it.r) + it.y - wy }; it.p = 0; it.fall = 0; snd('up'); holding(1);
}
const holding = b => stage.classList.toggle('holding', !!b);
cv.addEventListener('pointerdown', e => {
  if (scene !== 'play' || ptr !== null) return; ptr = e.pointerId; audioOn(); try { cv.setPointerCapture(ptr); } catch (err) {} const [x, y] = pos(e), [wx, wy] = toWorld(x, y); vel = 0;
  press = { x, y, y0: scroll, t: performance.now(), it: leaveT ? null : hit(wx, wy), room: roomAt(wx, wy), man: men.find(m => m.st !== 'hop' && m.st !== 'use' && m.st !== 'gone' && Math.hypot(wpos(m)[0] - wx, wpos(m)[1] - 28 - wy) < 24), moved: false, ly: y, lt: performance.now() };
});
cv.addEventListener('pointermove', e => {
  if (e.pointerId !== ptr || !press) return; const [x, y] = pos(e); if (hold) { hold.x = x; hold.y = y; return; }
  if (!press.moved && Math.hypot(x - press.x, y - press.y) > 7) { press.moved = true; if (press.it && H.items.includes(press.it)) { closePanel(); grab(press.it, press.x, press.y); hold.x = x; hold.y = y; return; } }
  if (press.moved) { scroll = lim(press.y0 + y - press.y, 0, maxScroll()); const n = performance.now(); if (n - press.lt > 12) { vel = (y - press.ly) / (n - press.lt) * 1000; press.ly = y; press.lt = n; } }
});
const up = e => {
  if (e.pointerId !== ptr) return; ptr = null; const p = press; press = null; if (hold) return drop(); if (!p || p.moved || e.type === 'pointercancel') { if (p && performance.now() - p.lt > 90) vel = 0; return; }
  if (p.man) { p.man.joy = 1.2; say(p.man, pick(H.state === 'look' ? ['この家いいな！', 'もっと家具を置いて！', '住みたい！'] : moldAge(H) > 0 ? ['カビくさい…', 'かべがムズムズする'] : ['楽しいよ！', 'いい家だ！', 'ありがとう！'])); return snd('pop'); }
  if (p.it) { const it = p.it; it.on = it.on ? 0 : 1; it.hit = 1; it.a = 0; snd(ITEMS[it.k].s); lastRoom = it.r; openPanel(it); return; }
  closePanel(); if (p.room >= 0) { lastRoom = p.room; flash = 1; snd('tick'); tab('壁と床'); }                 // かべを さわると、その へやの かべと 床を えらべる
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
function drop() {
  const h = hold, [wx, wy] = toWorld(h.x, h.y); holding(0);
  if (h.paint) { hold = null; const r = roomAt(wx, wy); if (r >= 0 && !overShelf(h.x, h.y)) dress(h.paint, h.name, r); return; }
  if (overShelf(h.x, h.y)) { hold = null; if (h.fresh) { backs.pop(); $('undo').disabled = !backs.length; } snd('paper'); keep(); deal(); return; }                                  // たなに もどすと かたづく
  hold = null; put(h.it, wx + h.gx, wy + h.gy, h.group);
}

// ---- 家具だな ----
let flash = 0, curTab = '';
const pics = {};
function picture(k) {                                   // カードの 絵
  if (pics[k]) return pics[k]; const c = document.createElement('canvas'), I = ITEMS[k]; c.width = 176; c.height = 136; const old = g; g = c.getContext('2d'); pen(); const s = Math.min(160 / (I.w + 8), 122 / (I.h + 8), 3); g.translate(88, 68 + (I.h + (I.k === 'R' ? -6 : 0)) * s / 2); g.scale(s, s); I.draw(I.c, I.on || 0, 1); I.front && I.front(I.c, I.on || 0, 1); g = old; return pics[k] = c.toDataURL();
}
function paintPic(kind, n) { const key = kind + n; if (pics[key]) return pics[key]; const c = document.createElement('canvas'); c.width = 160; c.height = 124; const old = g; g = c.getContext('2d'); pen(); g.beginPath(); g.roundRect(3, 3, 154, 118, 14); g.save(); g.clip(); g.scale(1.6, 1.6); kind === 'wall' ? drawWall(n, 100, 78) : drawFloor(n, 100, 78); g.restore(); g.lineWidth = 5; g.beginPath(); g.roundRect(3, 3, 154, 118, 14); g.stroke(); g = old; return pics[key] = c.toDataURL(); }
const card = (img, name, cls = '') => { const b = document.createElement('button'); b.type = 'button'; b.className = 'card ' + cls; if (img) { const i = document.createElement('img'); i.src = img; i.alt = ''; i.draggable = false; b.append(i); } const s = document.createElement('span'); s.textContent = name; if (/^[ァ-ー]{8}/.test(name)) s.className = 'long'; b.append(s); return b; };
const pull = (b, start) => b.addEventListener('pointerdown', e => { if (ptr === null && !cand) cand = { id: e.pointerId, x: e.clientX, y: e.clientY, mouse: e.pointerType === 'mouse', start, b }; });
function tab(name) {
  closePanel(); if (curTab === name) return; curTab = name; for (const b of $('tabs').children) { const on = b.textContent === name; b.setAttribute('aria-selected', on); if (on) b.scrollIntoView({ block: 'nearest', inline: 'center' }); } const tray = $('tray'); tray.textContent = ''; tray.scrollLeft = tray.scrollTop = 0;
  if (name === '壁と床') {
    for (const [kind, list] of [['wall', WALLS], ['floor', FLOORS]]) for (const n in list) { const b = card(paintPic(kind, n), n); pull(b, () => ({ paint: kind, name: n })); b.onclick = () => dress(kind, n, lim(lastRoom, 0, H.n * 2 - 1), 1); tray.append(b); }
    const u = card('', '1階ふやす', 'act'); u.onclick = () => { if (H.n >= MAX_KAI) return toast(`${MAX_KAI}階が一番高いよ`); H.n++; snd('don'); cam(); scroll = maxScroll(); lastRoom = H.n * 2 - 2; flash = 1; keep(); }; tray.append(u);
    const z = card('', '家具を全部しまう', 'act'); z.onclick = () => { if (!H.items.length) return; remember(); H.items = []; snd('whoosh'); toast('「戻す」で元に戻るよ'); keep(); }; tray.append(z); return;
  }
  for (const k in ITEMS) if (ITEMS[k].tab === name) { const b = card(picture(k), k); pull(b, () => isFull() ? null : (remember(), { it: make(k), group: [], fresh: 1, gx: 0, gy: 0 })); b.onclick = () => { audioOn(); quick(k); }; tray.append(b); }
}
function dress(kind, n, r, show) { audioOn(); remember(); H[kind][r] = n; lastRoom = r; if (show) see(r); flash = 1; snd('paper'); keep(); if (men.length) { const m = pick(men); if (m.st === 'use' || m.st === 'idle') say(m, 'いい色！'); } }
addEventListener('pointermove', e => {
  if (!cand || e.pointerId !== cand.id) return; const dx = e.clientX - cand.x, dy = e.clientY - cand.y;
  if (!cand.go) { const out = wide ? -dx > 8 && -dx > Math.abs(dy) * .8 : -dy > 8 && -dy > Math.abs(dx) * .8; if (!out && !(cand.mouse && Math.hypot(dx, dy) > 8)) return; const h = cand.start(); if (!h) { cand = null; return; } audioOn(); hold = h; cand.go = 1; cand.b.dataset.drag = 1; snd('up'); holding(1); }
  const [x, y] = pos(e); hold.x = x; hold.y = y; if (hold.it) hold.gy = e.pointerType === 'mouse' ? ITEMS[hold.it.k].h / 2 : 4 / S;          // 指で かくれないように 少し 上に 出す
});
const candUp = e => { if (!cand || e.pointerId !== cand.id) return; const c = cand; cand = null; if (!c.go) return; setTimeout(() => delete c.b.dataset.drag, 60); drop(); };
addEventListener('pointerup', candUp); addEventListener('pointercancel', candUp);
$('tray').addEventListener('click', e => { const b = e.target.closest('.card'); if (b && b.dataset.drag) { e.stopPropagation(); e.preventDefault(); } }, true);
for (const id of ['tray', 'tabs']) $(id).addEventListener('wheel', e => { if (!wide && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { $(id).scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
cv.addEventListener('wheel', e => { if (scene === 'play') { scroll = lim(scroll - e.deltaY, 0, maxScroll()); e.preventDefault(); } }, { passive: false });
for (const n of [...TABS.slice(0, 1), '壁と床', ...TABS.slice(1)]) { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.textContent = n; b.onclick = () => { snd('tick'); closePanel(); tab(n); }; $('tabs').append(b); }

// ---- 色と 向き ----
PAL.forEach((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'iro'; b.style.background = c; b.setAttribute('aria-label', `色${i + 1}`); b.onclick = () => { if (!sel) return; remember(); sel.c = i; sel.hit = 1; snd('pop'); marks(); keep(); }; $('iro').append(b); });
const marks = () => [...$('iro').children].forEach((b, i) => b.classList.toggle('sel', color(sel) === PAL[i]));
function openPanel(it) { sel = it; $('panel').hidden = false; $('tray').hidden = true; marks(); }
function closePanel() { sel = null; $('panel').hidden = true; $('tray').hidden = false; }
$('shut').onclick = () => { snd('ok'); closePanel(); };
$('flip').onclick = () => { if (!sel) return; remember(); sel.f = sel.f ? 0 : 1; sel.hit = 1; snd('whoosh'); keep(); };
$('copy').onclick = () => { if (sel) { lastRoom = sel.r; quick(sel.k, sel); } };
$('stow').onclick = () => { if (!sel) return; remember(); const a = [sel, ...kids(sel)]; H.items = H.items.filter(q => !a.includes(q)); snd('paper'); closePanel(); keep(); };
$('undo').onclick = () => { if (!backs.length || hold) return; closePanel(); const [i, w, f] = JSON.parse(backs.pop()); H.items = i; H.wall = w; H.floor = f; for (const m of men) if (m.it || m.goal) { m.it = m.goal = null; if (m.st !== 'hop') { m.st = 'idle'; m.t = .3; } } $('undo').disabled = !backs.length; snd('whoosh'); keep(); };

// ================= 画面の きりかえ =================
let scene = 'title', toastT = 0;
const demo = { ...newHome('house', 2, RED), id: 7 }; save.id--;
function toast(s, sec = 1.8) { $('toast').textContent = s; $('toast').hidden = false; toastT = sec; }
function show(n) { scene = n; stage.dataset.scene = n; for (const id of ['title', 'play', 'plan', 'town']) $(id).hidden = id !== n; $('shelf').hidden = n !== 'play'; $('toast').hidden = true; size(); }
function enter(h) {                                     // 家に 入る
  const shiny = tend(h); H = h; save.cur = h.id; backs = []; $('undo').disabled = true; bits = []; men = []; comeT = askT = leaveT = cheer = 0; scroll = 0; full = false; lastRoom = 0; hold = null; show('play'); closePanel(); if (!curTab) tab(TABS[0]); nightText();
  if (h.state === 'look' || h.state === 'sold') spawn(false); if (h.state === 'empty' && h.items.length >= BUY_FROM) comeT = 1.5; if (boro(h)) setTimeout(() => { if (H === h && scene === 'play') moveOut(); }, 1200); else if (shiny) { toast('カビが取れて、ピカピカになった！', 3); snd('rin'); } else if (h.clean) toast('アルコールでそうじ中！', 2); else if (h.state === 'sold' && moldAge(h) > 0) toast('カビが出てきた！', 2.4); deal(); keep();
  if (h.state === 'empty' && !h.items.length) toast(wide ? '家具を左に引っぱって、家に置こう' : '家具を上に引っぱって、家に置こう', 3.5);
}
let planHome = null;
function startPlan() { const h = save.homes.find(q => q.state === 'empty' || q.state === 'look'); if (h && h !== H) return enter(h); planHome = newHome(); H = planHome; men = []; bits = []; scroll = 0; show('plan'); planMarks(); }
function planMarks() { $('kHouse').classList.toggle('on', H.kind === 'house'); $('kBuil').classList.toggle('on', H.kind === 'buil'); $('kai').textContent = `${H.n}階建て`; $('less').disabled = H.n <= 1; $('more').disabled = H.n >= MAX_KAI; [...$('roofs').children].forEach((b, i) => b.classList.toggle('sel', ROOFS[i] === H.roof)); cam(); }
$('kHouse').onclick = () => { H.kind = 'house'; if (H.n > 3) H.n = 2; snd('pon'); planMarks(); }; $('kBuil').onclick = () => { H.kind = 'buil'; if (H.n < 4) H.n = 5; snd('don'); planMarks(); };
$('less').onclick = () => { H.n = Math.max(1, H.n - 1); snd('pon'); planMarks(); }; $('more').onclick = () => { H.n = Math.min(MAX_KAI, H.n + 1); snd('don'); planMarks(); };
ROOFS.forEach((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'iro'; b.style.background = c; b.setAttribute('aria-label', `屋根の色${i + 1}`); b.onclick = () => { H.roof = c; snd('pop'); planMarks(); }; $('roofs').append(b); });
$('build').onclick = () => { snd('fan'); save.homes.push(H); while (save.homes.length > MAX_HOMES) save.homes.shift(); enter(H); };
$('go').onclick = () => { audioOn(); snd('ok'); const b = save.homes.find(boro); if (b) return enter(b); H = save.homes.find(h => h.id === save.cur); H ? enter(H) : startPlan(); };
const nightText = () => { globalThis.isNight = save.night; $('night').textContent = save.night ? '昼' : '夜'; };
$('night').onclick = () => { save.night = !save.night; nightText(); snd('ok'); keep(); };
$('zoom').onclick = () => { full = !full; scroll = 0; snd('tick'); cam(); };
$('mute').onclick = () => { mute = !mute; $('mute').setAttribute('aria-pressed', mute); if (out) out.gain.value = mute ? 0 : .6; };
const status = h => h.state === 'empty' ? '空き家' : h.state === 'look' ? '買いに来てるよ' : h.state === 'old' ? '引っ越した' : boro(h) ? 'ボロボロ！' : h.clean ? 'そうじ中' : moldAge(h) > 0 ? 'カビが出た！' : '住んでるよ';
$('toTown').onclick = () => { snd('ok'); save.homes.forEach(tend); closePanel(); show('town'); const box = $('townBox'); box.textContent = ''; for (const h of save.homes) { const b = document.createElement('button'), c = document.createElement('canvas'), n = document.createElement('span'), s = document.createElement('small'); b.type = 'button'; b.className = 'home'; c.width = c.height = 320; const old = g; g = c.getContext('2d'); pen(); const k = Math.min(306 / (HW + 24), 306 / (tall(h) + roofH(h) + 6)); g.translate(160 - HW * k / 2, 314); g.scale(k, k); drawHome(h); g = old; n.textContent = h.people ? `${famName(h.people)}の家` : `${h.n}階建ての${h.kind === 'house' ? '家' : 'ビル'}`; if (h.state === 'look') n.textContent = `${h.n}階建ての${h.kind === 'house' ? '家' : 'ビル'}`; s.textContent = status(h); b.append(c, n, s); b.onclick = () => { snd('pop'); enter(h); }; box.append(b); } };
$('back').onclick = () => { snd('pop'); enter(H); };
document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); if (ac) document.hidden ? ac.suspend() : ac.resume(); });

// ================= うごかす =================
function step(dt) {
  time += dt; if (toastT > 0 && (toastT -= dt) <= 0) $('toast').hidden = true; flash = Math.max(0, flash - dt * 1.6);
  for (const b of bits) { b.a += dt * (b.dust ? 1.8 : .45); if (b.a > 0 || b.dust) { b.x += b.vx * dt; b.y += b.vy * dt; if (!b.dust) b.vy += 160 * dt; } } bits = bits.filter(b => b.a < 1); if (!H || scene !== 'play') return;
  if (!press && !hold && Math.abs(vel) > 5) { scroll = lim(scroll + vel * dt, 0, maxScroll()); vel *= Math.pow(.02, dt); }
  if (hold && !overShelf(hold.x, hold.y)) { if (hold.y < TOP() + 44) scroll = lim(scroll + 420 * dt, 0, maxScroll()); else if (hold.y > VH - 26) scroll = lim(scroll - 420 * dt, 0, maxScroll()); }          // はしに 持っていくと 上や 下の 階へ
  for (const i of H.items) { i.a = (i.a || 0) + dt; if (i.hit) i.hit = Math.max(0, i.hit - dt * 2.6); if (i.sq) i.sq = Math.max(0, i.sq - dt * 3.4); if (i.pop) i.pop = Math.max(0, i.pop - dt * 6); if (i.fall) { i.v = (i.v || 0) + 1500 * dt; i.fall += i.v * dt; if (i.fall >= 0 && i.v > 0) { const down = 1; land(i); } else if (i.fall > 0) i.fall = Math.max(0, i.fall - 400 * dt); } }
  if (comeT && !hold && (comeT -= dt) <= 0) come(); if (H.state === 'look' && askT > 0 && (askT -= dt) <= 0) { if (men[0]) say(men[0], 'この家、買いたい！', 2.6); deal(); }
  if (cheer > 0 && (cheer -= dt) <= 0) { cheer = 0; deal(); }
  for (const m of men) stepMan(m, dt);
  if (leaveT) { const b = leaveT; leaveT += dt; if (b < 1.8 && leaveT >= 1.8) men.forEach((m, i) => { say(m, i ? 'バイバイ！' : '新しい家に引っ越そう！', 2); m.sad = 0; }); men.forEach((m, i) => { const t = 3.4 + i * .3; if (b < t && leaveT >= t) { hop(m, 0, 0, 'gone'); m.x1 = HW + 120; m.y1 = -7; } }); if (leaveT > 4.4 + men.length * .3) { leaveT = 0; men = []; save.moving = H.people; H.state = 'old'; toast('新しい家に家具を置こう！', 3); keep(); deal(); } }
  if (H.clean && tend(H)) { toast('カビが取れて、ピカピカになった！', 3); snd('rin'); keep(); deal(); } if (H.state === 'sold' && time % 5 < dt) deal();
  // 見ている あいだに ボロボロに なったとき
  if (H.state === 'sold' && !leaveT && men.length && time % 5 < dt && boro(H)) moveOut();
}

// ================= かく =================
const pen = () => { g.lineWidth = 2.5; g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; };
const seed = n => { let s = n * 9301 + 49297; return () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; };
function drawItem(it, dy = 0) {
  const I = ITEMS[it.k], c = color(it), a = time + it.i, q = it.sq ? sin(it.sq * Math.PI * 2.5) * it.sq * .16 : 0, h = it.hit ? sin(it.hit * 18) * it.hit * .09 : 0, k = it.pop ? 1 - it.pop * .5 : 1;
  g.save(); g.translate(it.x, it.y + dy); g.rotate(h); g.scale(k * (1 + q), k * (1 - q)); if (it.f) g.scale(-1, 1); I.draw(c, it.on, it.a ?? a);
  for (const m of men) if (m.st === 'use' && m.it === it) { g.save(); if (it.f) g.scale(-1, 1), g.scale(-1, 1); drawUser(m, it, I); g.restore(); } I.front && I.front(c, it.on, it.a ?? a); g.restore();
}
const drop0 = (it, h) => { let d = it.fall || 0, p = it.p, n = 0; while (p && n++ < 20) { const q = h.items.find(z => z.i === p); if (!q) break; d += q.fall || 0; p = q.p; } return Math.min(d, 20); };
function wear(h, r, age, hole) {                              // カビと 穴。age: 0で 出はじめ、1で ボロボロ
  const R = seed(h.id * 97 + r * 13), wall = RH - FOOT; if (age <= 0 && hole <= 0) return;
  const holes = Math.floor(lim((hole - .35) / .65) * 3.4), n = age > 0 ? 1 + Math.floor(age * 7) : 0;
  for (let i = 0; i < 9; i++) { const x = 14 + R() * 172, y = -14 - R() * 112, s = 6 + R() * 9; if (i >= n) continue; const q = s * lim(age * 8 - i + .5, .4, 1.25); for (let k = 0; k < 6; k++) O(x + cos(k * 1.1) * q * .8, y + sin(k * 1.1) * q * .7, q * .55, q * .5, k % 2 ? '#5d7a4e' : '#7c9a5e', 0); O(x, y, q * .8, q * .7, '#6b8a55', 0); if (q > 8) { O(x - 3, y - 1, 1.4, 1.8, INK, 0); O(x + 3, y - 1, 1.4, 1.8, INK, 0); O(x, y + 3, 1.6, 1.2, INK, 0); } }
  for (let i = 0; i < 3; i++) { const x = 30 + R() * 140, y = -30 - R() * 80, s = 13 + R() * 9; if (i >= holes) continue; g.beginPath(); for (let k = 0; k < 11; k++) { const a = k * TAU / 11, q = s * (k % 2 ? .68 : 1.1); g.lineTo(x + cos(a) * q, y + sin(a) * q * .9); } g.closePath(); paint(isNight ? '#1c2348' : '#8fd0ee'); L(INK, 2, x + s, y, x + s + 9, y + 5, x + s + 14, y - 3); L(INK, 2, x - s, y, x - s - 8, y - 6, x - s - 15, y); if (i === 0) { const w = sin(time * 1.5 + r) * 3; O(x - 6, y + 2 + w, 4, 4, GR); O(x + 6, y + 2 + w, 4, 4, GR); O(x, y + 7 + w, 8, 7, GR); O(x - 3, y + 6 + w, 1.2, 1.6, INK, 0); O(x + 3, y + 6 + w, 1.2, 1.6, INK, 0); O(x, y + 9 + w, 1.6, 1.2, PK, 0); } }
}
function drawHome(h, live) {
  const T = tall(h), age = moldAge(h), old = age > 0 ? lim(age) : 0, shell = h.kind === 'house' ? '#f3e3c2' : '#c4ccd3';
  // 屋根
  if (h.kind === 'house') { B(HW - 42, -T - 58, 24, 50, '#c8694e', 2); B(HW - 46, -T - 65, 32, 9, WT, 2); P(h.roof, -12, -T + 4, 52, -T - 62, HW - 52, -T - 62, HW + 12, -T + 4); for (const k of [.33, .66]) L(dk(h.roof), 2.5, -12 + 64 * k + 5, -T + 4 - 66 * k, HW + 12 - 64 * k - 5, -T + 4 - 66 * k); }
  else { B(HW - 110, -T - 44, 62, 34, GR, 3); L(INK, 3, HW - 79, -T - 44, HW - 79, -T - 58); B(-6, -T - 16, HW + 12, 18, h.roof, 3); for (const x of [30, 58]) L(INK, 3, x, -T - 16, x, -T - 32); L(INK, 3, 22, -T - 32, 66, -T - 32); }
  if (old > .5) for (let i = 0; i < 3; i++) { const x = 90 + i * 92; P('#5a4a40', x, -T - 20, x + 13, -T - 30, x + 24, -T - 18, x + 16, -T - 6, x + 5, -T - 9); }
  // かんばん
  const left = (1 - age) * BORO_HOURS, sign = h.state === 'empty' ? '空き家' : h.state === 'look' ? '見学中' : h.state === 'old' ? '引っ越しました' : age >= 1 ? 'ボロボロ！' : h.clean ? `そうじ中 あと${Math.max(1, Math.ceil(cleanLeft(h) * 60))}分` : age > 0 ? (left > 24 ? `あと${Math.ceil(left / 24)}日でボロボロ` : `あと${Math.ceil(left)}時間でボロボロ`) : '住んでるよ'; if (live) { const w = sign.length * 17 + 26; B(HW / 2 - w / 2, -T - (h.kind === 'house' ? 48 : 40), w, 32, WT, 6); tx(sign, HW / 2, -T - (h.kind === 'house' ? 26 : 18), 16, h.state === 'empty' ? INK : RED); }
  B(0, -T, HW, T, shell, 2);
  for (let r = 0; r < h.n * 2; r++) {
    const x = roomX(r), y = roomY(r); if (live && scene === 'play') { const sy = baseY() + y * S; if (sy < -10 || sy - RH * S > VH + 10) continue; }
    g.save(); g.translate(x, y); g.save(); g.beginPath(); g.rect(0, -RH + FOOT, RW, RH); g.clip(); g.translate(0, -RH + FOOT); drawWall(h.wall[r] || '白', RW, RH - 16); g.translate(0, RH - 16); drawFloor(h.floor[r] || '木の床', RW, 18); g.restore(); wear(h, r, h.clean ? age * lim(cleanLeft(h) / CLEAN_HOURS, .15) : age, Math.max(age, h.scar || 0));
    const list = h.items.filter(i => i.r === r), kind = k => list.filter(i => ITEMS[i.k].k === k); for (const k of ['W', 'R', 'C', 'F']) for (const i of kind(k)) drawItem(i, drop0(i, h));
    // 夜。電気が ついている へやは 明るい
    if (isNight) { const lamps = list.filter(i => i.on && ITEMS[i.k].lit); g.save(); g.beginPath(); g.rect(0, -RH + FOOT, RW, RH); g.clip(); g.fillStyle = `rgba(20,24,70,${Math.max(.1, .56 - lamps.length * .2)})`; g.fillRect(0, -RH + FOOT, RW, RH); g.globalCompositeOperation = 'lighter'; for (const i of lamps.slice(0, 6)) { const [lx, ly] = ITEMS[i.k].lit, X = i.x + lx * (i.f ? -1 : 1), Y = i.y + ly, d = g.createRadialGradient(X, Y, 2, X, Y, 80); d.addColorStop(0, ITEMS[i.k].party ? `hsla(${time * 160 % 360},90%,60%,.6)` : 'rgba(255,205,110,.5)'); d.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = d; g.fillRect(0, -RH + FOOT, RW, RH); } g.restore(); }
    g.beginPath(); g.rect(0, -RH + FOOT, RW, RH); g.stroke(); if (live && flash && r === lastRoom) { g.save(); g.globalAlpha = Math.min(1, flash * 1.5); g.strokeStyle = YE; g.lineWidth = 7; g.strokeRect(3, -RH + FOOT + 3, RW - 6, RH - 6); g.restore(); } g.restore();
  }
}
function balloon(s, x, y) { g.save(); g.font = '15px "Mochiy Pop One",sans-serif'; const w = g.measureText(s).width + 20; x = lim(x, w / 2 + 4, VW - w / 2 - 4); y = Math.max(y, 122); g.lineWidth = 2.5; B(x - w / 2, y - 30, w, 28, WT, 12); P(WT, x - 5, y - 3.5, x + 5, y - 3.5, x, y + 5); g.fillStyle = WT; g.fillRect(x - 4, y - 6, 8, 3.6); tx(s, x, y - 11, 15); g.restore(); }
function drawSky() {
  g.fillStyle = isNight ? '#26305e' : '#8fd0ee'; g.fillRect(0, 0, W, HH); const y = baseY();
  if (isNight) { for (let i = 0; i < 40; i++) star((i * 137 + 20) % W, (i * 71) % Math.max(200, HH), 1.5 + (i % 3) + sin(time * 2 + i) * .6, YE, 0); O(W - 54, 116, 22, 22, '#ffe9a3', 0); } else for (let i = 0; i < 6; i++) { const x = (i * 170 + time * 6) % (W + 160) - 80, v = 60 + i * 83 % (HH * .6); O(x, v, 38, 13, '#fff', 0); O(x + 9, v - 11, 19, 15, '#fff', 0); }
  const c = isNight ? '#38456e' : '#aadbe8'; for (let i = 0; i < 9; i++) { const w = W / 7, h = 50 + i * 47 % 90; g.fillStyle = c; g.fillRect(i * w - 30, y - h, w * .8, h); }
  g.fillStyle = isNight ? '#35603f' : '#79b14e'; g.fillRect(0, y - 2, W, HH); L(INK, 3, 0, y - 2, W, y - 2);
}
function draw() {
  g = main; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, HH); pen(); const h = scene === 'title' ? demo : H; if (!h || scene === 'town') return;
  drawSky(); g.save(); g.translate(camX, baseY()); g.scale(S, S); pen(); drawHome(h, true);
  for (const m of men) if (!['use', 'gone', 'wait'].includes(m.st)) { const [x, y] = wpos(m), jump = m.joy > 0 && m.st === 'idle' ? Math.abs(sin(time * 9)) * 9 : 0; at(x, y + 2 - jump, () => hito(m.p, 'stand', time, { walk: m.st === 'walk', joy: m.joy > 0 || m.st === 'hop', sad: m.sad })); }
  for (const b of bits) if (b.a > 0) { g.save(); g.globalAlpha = 1 - b.a; g.translate(b.x, b.y); g.rotate(b.s + b.a * 6); g.fillStyle = b.c; b.dust ? (g.beginPath(), g.arc(0, 0, b.r * (1 + b.a), 0, TAU), g.fill()) : g.fillRect(-b.r, -b.r * .6, b.r * 2, b.r * 1.2); g.restore(); }
  if (hold) {                                           // 持っている 家具と、落ちる 場所の かげ
    const [wx, wy] = toWorld(hold.x, hold.y), out = overShelf(hold.x, hold.y);
    if (hold.paint) { const r = roomAt(wx, wy); if (r >= 0 && !out) { g.save(); g.lineWidth = 7; g.strokeStyle = YE; g.strokeRect(roomX(r) + 3, roomY(r) - RH + FOOT + 3, RW - 6, RH - 6); g.restore(); } at(wx, wy - 34, () => { g.save(); g.beginPath(); g.roundRect(-34, -26, 68, 52, 8); g.clip(); g.translate(-34, -26); hold.paint === 'wall' ? drawWall(hold.name, 68, 52) : drawFloor(hold.name, 68, 52); g.restore(); B(-34, -26, 68, 52, null, 8); }); }
    else { const it = hold.it, I = ITEMS[it.k], X = wx + hold.gx, Y = wy + hold.gy; if (!out) { const s = settle(it.k, X, Y, [it, ...hold.group]); g.save(); g.globalAlpha = .3; g.fillStyle = INK; if (I.k === 'F' || I.k === 'R') { g.beginPath(); g.ellipse(roomX(s.r) + s.x, roomY(s.r) + s.y, I.w / 2, 5, 0, 0, TAU); g.fill(); } else { g.beginPath(); g.roundRect(roomX(s.r) + s.x - I.w / 2, roomY(s.r) + s.y - I.h, I.w, I.h, 6); g.fill(); } g.restore(); } const ox = it.x, oy = it.y; g.save(); g.translate(X, Y); g.rotate(sin(time * 9) * .025); g.scale(1.05, 1.05); g.translate(-ox, -oy); drawItem(it); for (const q of hold.group) drawItem(q); g.restore(); }
  }
  g.restore();
  if (scene === 'play') { let n = 0; for (const m of men) if (m.sayT > 0 && m.st !== 'gone' && m.st !== 'wait') { let [x, y] = wpos(m); if (m.st === 'use') { const it = m.it, I = ITEMS[it.k]; if (hold && hold.it === it) continue; x = roomX(it.r) + it.x; y = roomY(it.r) + it.y - (I.sit ? I.sit[1] - 12 : 0); } balloon(m.say, camX + x * S, baseY() + (y - (m.p.kid ? 48 : 70)) * S - (n++ % 2) * 6); } }
}

// ---- さいしょの 画面の 家（見本） ----
[['ベッド', 2, 60, 0, 0], ['まど', 2, 140, -50, 0], ['クマのぬいぐるみ', 2, 150, 0, 0], ['すべり台', 3, 78, 0, 0], ['恐竜のおもちゃ', 3, 166, 0, 0], ['風船', 3, 160, -81, 0], ['ソファ', 0, 62, 0, 0], ['熱帯魚の水そう', 0, 146, 0, 0], ['シャンデリア', 0, 80, -85, 0], ['うんちのトイレ', 1, 42, 0, 0], ['おふろ', 1, 130, 0, 0], ['丸いまど', 1, 110, -70, 0]].forEach(([k, r, x, y], i) => demo.items.push({ i: i + 1, k, r, x, y, f: 0, on: 1, p: 0 }));
demo.wall = { 0: '黄色', 1: '水玉', 2: '星空', 3: '若草' }; demo.floor = { 1: 'タイル', 3: '芝生' };

// iPhoneの ダブルタップ拡大や 長おしメニューを 出さない
addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault());
new ResizeObserver(() => { size(); draw(); }).observe(stage); show('title');
let prev = 0; const loop = n => { const dt = Math.min(.05, (n - prev) / 1000 || 0); prev = n; step(dt); draw(); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
}
