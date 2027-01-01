{
// ===== ここを かえると あそびかたが かわる =====
const NEED = [5, 9, 46];     // 育つのに いる ポイント（卵を たたく 回数、赤ちゃん→子ども、子ども→大人）
const PT = { sushi: 1, wish: 3, shitsuke: 2, play: 3, bath: 2, sleep: 2 };   // お世話で もらえる ポイント
const DOWN = { belly: .9, mood: .4, clean: .4, gen: .35 };   // 1秒に へる りょう（さいごは 0〜100）
const AWAY = 9;              // 閉じている 間に 1時間で へる りょう（15より 下には ならない）
const BELLY = 13;            // お寿司 1こで ふえる おなか
const UNCHI = 5;             // お寿司 何こで うんちが 出るか
const WASABI = .14;          // ワサビ入りの お寿司の わりあい（0〜1）
const BELT = 66;             // お寿司が 流れる はやさ
const EVENT = [6, 10];       // 何秒ごとに おねがいや いたずらを するか
const WISH_SEC = 24, BAD_SEC = 13;     // おねがいと いたずらが つづく 秒数
const GOOD_CARE = 1;         // お世話 ◎ に なる、すっぽかしの 数（これ以下）
const GOOD_SHITSUKE = 4;     // しつけ ◎ に なる、しつけの 数（これ以上。さいごは 5）
const PLAY_SEC = 15, SLEEP_SEC = 6;    // お寿司キャッチと ねる 秒数

const $ = i => document.getElementById(i), cv = $('cv'), main = cv.getContext('2d'), stage = $('stage'); g = main;
const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const FONT = '"Mochiy Pop One","Hiragino Maru Gothic ProN",sans-serif';

// ================= 記録（この ブラウザの 中だけ） =================
// pet: {id, f:種類, st:0卵 1赤ちゃん 2子ども 3大人, form:大人の 記号, name, gr:ポイント, eat:{食べた 数}, wasabi, belly, mood, clean, gen, poo, gut, sh:しつけ, miss:すっぽかし}
const KEY = 'iori-tamago'; let save = { pets: [], cur: 0, id: 1, found: {}, best: 0, plates: 0, t: Date.now() };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.pets)) save = { ...save, ...s, pets: s.pets.filter(p => FAMILY[p.f]) }; } catch (e) {}
const keep = () => { save.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
let P = save.pets.find(p => p.id === save.cur) || save.pets[0] || null;
const formOf = p => p.f + (p.st === 3 ? p.form : p.st || 1);
// 閉じていた 間の ぶん
function away() { const h = (Date.now() - save.t) / 36e5; if (!P || P.st === 0 || !(h > .02)) return; for (const k of ['belly', 'mood', 'clean', 'gen']) P[k] = Math.max(Math.min(P[k], 15), P[k] - h * AWAY); if (h > 1) P.poo = Math.min(3, P.poo + Math.ceil(h / 3)); }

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
function hiss(type, f0, f1, len, vol, wait = 0) { if (!ac || mute) return; const t = ac.currentTime + wait, s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = noise; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f); f.connect(v); v.connect(out); s.start(t, Math.random() * .3, len); }
const tune = (type, list, gap, len, vol) => list.forEach((f, i) => f && tone(type, f, f, len, vol, i * gap));
const VOICE = { usagi: [900, 1300], hebi: [500, 760], tori: [1400, 2100], kaiju: [260, 400] };       // 鳴き声の 高さ
const SND = {
  pop: () => tone('sine', 420, 980, .1, .5), ok: () => tune('sine', [880, 1320], .09, .2, .35), whoosh: () => hiss('bandpass', 500, 2400, .2, .5),
  mogu: () => { for (const w of [0, .16, .32]) { hiss('bandpass', 1500, 500, .07, .6, w); tone('triangle', 240, 150, .07, .4, w); } },
  voice: () => { const [a, b] = VOICE[P ? P.f : 'usagi']; tone('triangle', a, b, .11, .4); tone('triangle', b, a * 1.1, .16, .35, .12); },
  puu: () => { tone('sawtooth', 130, 70, .32, .35); tone('sine', 500, 180, .12, .4, .34); }, hot: () => { tone('sawtooth', 400, 1500, .5, .2); hiss('lowpass', 900, 3000, .7, .5, .1); },
  no: () => { tone('square', 300, 190, .16, .25); tone('square', 300, 170, .24, .25, .18); }, bad: () => tune('square', [660, 622, 660, 622], .08, .07, .16), sad: () => tune('triangle', [392, 349, 311, 262], .16, .3, .35),
  wash: () => hiss('highpass', 2500, 4500, .09, .2), water: () => { hiss('bandpass', 1200, 2600, .9, .6); for (let i = 0; i < 5; i++) tone('sine', 500 + i * 90, 1100 + i * 90, .1, .2, i * .13); },
  catch: () => tone('sine', 700, 1400, .09, .45), crack: () => { hiss('highpass', 1500, 4000, .07, .7); tone('square', 320, 160, .05, .3); }, wish: () => tune('sine', [784, 988], .1, .16, .3),
  sleep: () => tune('sine', [523, 440, 392, 440, 349, 0, 392, 349, 330, 294, 262], .4, .6, .28), up: () => { for (let i = 0; i < 12; i++) tone('triangle', 300 + i * 70, 330 + i * 70, .1, .3, i * .1); },
  fan: () => [523, 659, 784, 1047, 1319].forEach((f, i) => { tone('triangle', f, f, .35, .4, i * .1); tone('sine', f * 1.5, f * 1.5, .3, .13, i * .1); }),
}; const last = {}; const snd = n => { const t = performance.now(); if (t - (last[n] || 0) < 60) return; last[n] = t; SND[n](); };

// ================= 画面の 大きさ =================
let W = 1, H = 1, VW = 1, dpr = 1, wide = false, BH = 1, beltY = 1, floorY = 1, U = 1, scene = 'title', time = 0;
function size() {
  W = stage.clientWidth || 1; H = stage.clientHeight || 1; dpr = Math.min(2, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; wide = W > H * 1.05; stage.classList.toggle('wide', wide);
  const a = wide ? 88 : lim(H * .118, 74, 96), out = scene === 'room'; stage.style.setProperty('--acts', a + 'px');
  VW = wide && out ? W - a : W; BH = lim(H * .16, 74, 140); beltY = (wide || !out ? H : H - a) - BH; if (scene === 'title') beltY = H - Math.max(BH, wide ? 100 : H * .19);
  if (scene === 'bath' || scene === 'play') beltY = H + 20; floorY = Math.min(beltY - 26, H - Math.max(36, H * .1)); const hud = scene === 'title' ? (wide ? H * .36 : H * .42) : wide ? 62 : 118;
  U = lim(Math.min((floorY - hud) / 262, VW / 300), .45, 1.9);
}
const PX = () => VW / 2 + pose.x * U, stepY = () => floorY;

// ================= いまの ようす =================
let act = null;              // していること: {k:'sleep'|'evo', t}
let ev = null, evWait = 5;   // おねがい {k:'wish', w, t} / いたずら {k:'bad', n, t}
let lastEv = 'bad', chew = 0, hot = 0, joy = 0, down = 0, shy = 0, queue = [], held = null, say = '', sayT = 0, mark = [], flash = 0;
const pose = { x: 0, to: 0, hop: 0, vy: 0, face: 0, wait: 2 };
const parts = []; const puff = (k, x, y, n, c) => { for (let i = 0; i < n; i++) parts.push({ k, x: x + rnd(-20, 20), y: y + rnd(-14, 14), vx: rnd(-90, 90), vy: rnd(-190, -40), t: 0, life: rnd(.6, 1.3), r: rnd(6, 13), c: c || pick(['#ffd23f', '#e8503f', '#58b6ea', '#8fd06a', '#ff9fb8']), a: rnd(0, 6) }); if (parts.length > 260) parts.splice(0, parts.length - 260); };
const talk = (s, t = 1.8) => { say = s; sayT = t; };
const jump = v => { if (!pose.hop) pose.vy = v; };
let toastT; const toast = (s, ms = 2200) => { $('toast').textContent = s; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, ms); };
const headY = () => floorY - (P && P.st ? (FORMS[formOf(P)].h + (P.f === 'hebi' ? 50 : 0)) * U : 130 * U);
const add = (k, n) => P[k] = lim(P[k] + n, 0, 100);
const grow = n => { if (P.st && P.st < 3) P.gr += n; };

// ================= 回転寿司 =================
const belt = [], PLATE = ['#e8503f', '#3b72c4', '#ffd23f', '#54a878', '#fff'];
const gap = () => 112 * beltS(), beltS = () => lim(BH / 120, .72, 1.25);
function dish(x) { const w = ev && ev.k === 'wish' && NETA[ev.w]; return { k: w && Math.random() < .45 ? ev.w : pick(NKEYS), w: !(w) && Math.random() < WASABI, x, c: pick(PLATE), gone: false }; }
function rollBelt(dt) { for (const d of belt) d.x -= BELT * dt; while (belt.length && belt[0].x < -80) belt.shift(); let x = belt.length ? belt[belt.length - 1].x : -20; while (x < W + 60) { x += gap(); belt.push(dish(x)); } }
const dishY = () => beltY + BH * .62;

// 口に 入った
function eat(k, w) {
  if (!P) return;
  if (ev && ev.k === 'bad' && ev.n === 'nage') { snd('whoosh'); mark.push({ k, x: rnd(.15, .85), y: rnd(.35, .65), r: rnd(-.8, .8) }); talk('ポイッ！', 1); add('mood', 1); return; }      // いたずら中は 投げる
  if (ev && ev.k === 'bad' && ev.n === 'pui') { snd('no'); talk('プイッ！', 1); shy = .8; fall(k); return; }
  if (P.belly >= 100) { snd('no'); shy = .8; talk('お腹いっぱい！', 1.2); fall(k); return; }
  chew = .75; snd('mogu'); add('belly', BELLY); add('mood', 3); P.eat[k] = (P.eat[k] || 0) + 1; save.plates++; grow(PT.sushi); puff('rice', PX(), headY() + 60 * U, 6, '#fffdf4');
  if (w) { P.wasabi = (P.wasabi || 0) + 1; hot = 3.2; setTimeout(() => { if (hot > 0) { snd('hot'); jump(520); talk('ツーーン！！', 1.5); } }, 380); }
  else if (ev && ev.k === 'wish' && ev.w === k) wishDone(); else if (Math.random() < .25) talk(pick(['おいしい！', 'もぐもぐ', 'うまっ！', 'もっと！']), 1);
  if (++P.gut >= UNCHI) { P.gut = 0; const p = P; setTimeout(() => p === P && unchi(), 1100); }
}
const fly = [], fall = k => fly.push({ k, x: PX(), y: headY() + 60 * U, vx: rnd(-200, 200), vy: -330, r: 0, drop: true });
function unchi() { if (!P || !P.st || scene !== 'room') { if (P) P.gut = UNCHI - 1; return; } if (P.poo < 5) P.poo++; add('belly', -26); snd('puu'); jump(230); talk('ブリッ！', 1); }

// ================= おねがいと いたずら =================
const WISH = { bath: 'おふろ！', play: '遊んで！', sleep: '眠い…', pet: 'なでて！' }, BAD = { rakugaki: 'らくがき〜！', nage: 'ポイポイ〜！', pui: 'プイッ！', usonaki: 'えーん（うそ泣き）' };
function newEvent() {
  if (P.st === 1 || (lastEv === 'bad' || (P.st === 3 && Math.random() < .5))) {
    lastEv = 'wish'; const low = [['clean', 'bath'], ['mood', 'play'], ['gen', 'sleep']].filter(([k]) => P[k] < 45).sort((a, b) => P[a[0]] - P[b[0]])[0];
    ev = { k: 'wish', w: low && Math.random() < .7 ? low[1] : Math.random() < .7 ? pick(NKEYS) : pick(['pet', 'play', 'pet']), t: WISH_SEC }; snd('wish');
  } else { lastEv = 'bad'; ev = { k: 'bad', n: pick(Object.keys(BAD)), t: BAD_SEC }; snd('bad'); if (ev.n === 'rakugaki') ev.d = 0; }
}
function wishDone() { ev = null; evWait = rnd(...EVENT); joy = 1.6; grow(PT.wish); add('mood', 15); puff('heart', PX(), headY(), 10, '#ff5f86'); setTimeout(() => { snd('ok'); snd('voice'); talk('やったー！', 1.4); jump(420); }, 300); }
const wishIs = w => ev && ev.k === 'wish' && ev.w === w && (wishDone(), true);
function evEnd() { if (ev.k === 'wish') { missed(); talk('もういいもん…', 1.6); snd('sad'); } else { talk('ニヒヒ！', 1.4); } ev = null; evWait = rnd(...EVENT); }
function missed() { P.miss++; add('mood', -12); }
// しつけ ボタン
function scold() {
  if (!ready()) return; flash = .5;
  if (ev && ev.k === 'bad') { ev = null; evWait = rnd(...EVENT); P.sh = Math.min(5, P.sh + 1); grow(PT.shitsuke); down = 1.6; mark = []; snd('no'); talk('ごめんなさい！', 1.6); setTimeout(() => { snd('ok'); if (P.sh === 5) toast('しつけ満点！'); }, 500); puff('star', PX(), headY(), 8, '#ffd23f'); }
  else { snd('sad'); down = 1.8; add('mood', -10); talk('何もしてないのに〜', 1.8); }
  hud();
}
const ready = () => scene === 'room' && P && P.st > 0 && !act;

// ================= 育つ =================
function evolve() { act = { k: 'evo', t: 0 }; ev = null; snd('up'); }
function changed() {
  P.st++; P.gr = 0; if (P.st === 2) { P.sh = 0; P.miss = 0; }
  if (P.st === 3) { const all = NKEYS.every(k => P.eat[k]) && P.wasabi, a = P.miss <= GOOD_CARE, b = P.sh >= GOOD_SHITSUKE; P.form = all ? 'E' : a ? b ? 'A' : 'B' : b ? 'C' : 'D'; }
  const k = formOf(P); save.found[k] = 1; snd('fan'); puff('conf', PX(), headY(), 60); joy = 2.5;
  toast(P.st === 1 ? '生まれた！' : FORMS[k].n + 'になった！', 3200); evWait = 7; keep(); hud();
}
function hatchTap() { P.gr++; snd('crack'); pose.wob = .5; puff('rice', PX(), floorY - 90 * U, 5, FAMILY[P.f].egg); if (P.gr >= NEED[0]) { act = { k: 'evo', t: .9 }; snd('up'); } else hud(); }
function naming() { $('nm').value = FORMS[P.f + '1'].n; $('naming').hidden = false; }
$('nform').addEventListener('submit', e => { e.preventDefault(); P.name = $('nm').value.trim() || FORMS[P.f + '1'].n; $('nm').blur(); $('naming').hidden = true; snd('ok'); talk('お腹すいた！', 2.5); keep(); hud(); });
function newPet(f) { P = { id: save.id++, f, st: 0, form: '', name: '', gr: 0, eat: {}, wasabi: 0, belly: 35, mood: 70, clean: 85, gen: 85, poo: 0, gut: 0, sh: 0, miss: 0 }; save.pets.push(P); enter(); toast('卵をたたいて！', 2600); }
function enter() { save.cur = P.id; ev = null; evWait = 5; act = null; mark = []; chew = hot = joy = down = shy = sayT = 0; queue = []; pose.x = pose.to = 0; go('room'); keep(); if (P.st && !P.name) naming(); }

// ================= お寿司キャッチ と おふろ と ねる =================
let G = null, B = null;
function startPlay() { if (!ready()) return; if (ev && ev.k === 'bad') { talk('やだよ〜だ！', 1.2); snd('bad'); return; } go('play'); G = { t: PLAY_SEC, n: 0, x: 0, tx: 0, list: [], next: 0, dizzy: 0, end: 0 }; toast('指で動かしてキャッチ！', 1500); }
function endPlay() { const n = G.n, best = n > save.best; if (best) save.best = n; G.end = 1.8; snd('fan'); toast(n + 'こキャッチ！' + (best ? ' 新記録！' : ''), 2200); puff('conf', W / 2, H * .4, 40); }
function startBath() { if (!ready()) return; go('bath'); B = { p: 0, dots: [], rinse: 0, lx: 0, ly: 0 }; toast('指でゴシゴシ！', 1500); }
function startSleep() { if (!ready()) return; act = { k: 'sleep', t: 0 }; say = ''; sayT = 0; snd('sleep'); if (ev && ev.k === 'bad') ev = null; }
function rub(x, y) {
  if (!B || B.rinse) return; const d = Math.hypot(x - B.lx, y - B.ly); B.lx = x; B.ly = y; const h = headY(); if (Math.abs(x - W / 2) > 120 * U || y < h - 50 * U || y > floorY) return;
  B.p += Math.min(d, 40) / (1100 * Math.sqrt(U)); B.acc = (B.acc || 0) + d; if (B.acc > 14) { B.acc = 0; snd('wash'); B.dots.push({ x: x + rnd(-14, 14), y: y + rnd(-14, 14), r: rnd(8, 20) * U }); if (B.dots.length > 130) B.dots.shift(); }
  if (B.p >= 1) { B.rinse = .01; snd('water'); }
}

// ================= 1コマ すすめる =================
function step(dt) {
  time += dt; const S = scene; for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.k === 'bub' ? -40 : p.k === 'heart' ? 60 : 420) * dt; } for (let i = parts.length; i--;) if (parts[i].t > parts[i].life) parts.splice(i, 1);
  if (S === 'title' || S === 'room') rollBelt(act && act.k === 'sleep' ? dt * .3 : dt);
  pose.hop += pose.vy * dt; pose.vy -= 1700 * dt; if (pose.hop <= 0) { pose.hop = 0; pose.vy = 0; } pose.wob = Math.max(0, (pose.wob || 0) - dt);
  chew = Math.max(0, chew - dt); hot = Math.max(0, hot - dt); joy = Math.max(0, joy - dt); down = Math.max(0, down - dt); shy = Math.max(0, shy - dt); sayT = Math.max(0, sayT - dt); flash = Math.max(0, flash - dt);
  for (let i = fly.length; i--;) { const f = fly[i]; if (f.drop) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 1100 * dt; f.r += dt * 6; if (f.y > H + 60) fly.splice(i, 1); } else { f.t += dt * 3.6; if (f.t >= 1) { fly.splice(i, 1); eat(f.k, f.w); } } }
  if (!P || !P.st) { if (act && act.k === 'evo') { act.t += dt; if (act.t > 1.5) { act = null; changed(); naming(); } } return; }
  if (S === 'room' && $('naming').hidden) {
    if (act) {
      act.t += dt;
      if (act.k === 'sleep') { add('gen', 100 / SLEEP_SEC * dt); if (act.t > SLEEP_SEC) { act = null; P.gen = 100; grow(PT.sleep); snd('voice'); talk('スッキリ！', 1.5); jump(380); wishIs('sleep'); evWait = Math.max(evWait, 4); } }
      else if (act.t > 1.5) { act = null; changed(); }
    } else {
      for (const k in DOWN) { const b = P[k]; add(k, -DOWN[k] * dt * (k === 'clean' ? 1 + P.poo * .6 : k === 'mood' && P.poo > 2 ? 1.8 : 1)); if (b > 0 && P[k] === 0) { missed(); talk({ belly: 'お腹すいた〜', mood: 'つまんない〜', clean: 'かゆい〜', gen: 'ねむい〜' }[k], 2); snd('sad'); } }
      if (ev) { ev.t -= dt; if (ev.n === 'rakugaki') { ev.d += dt; if (ev.d > .7 && mark.length < 12) { ev.d = 0; mark.push({ s: Math.random() * 5 | 0, x: rnd(.08, .92), y: rnd(.12, .8), c: pick(['#e8503f', '#3b72c4', '#ff9f2e', '#7a4fc0']), r: rnd(-.4, .4) }); } } if (ev.t <= 0) evEnd(); }
      else if ((evWait -= dt) <= 0) newEvent();
      if (P.st < 3 && P.gr >= NEED[P.st] && !chew && !hot && !fly.length && !held && !pose.hop) evolve();
      pose.wait -= dt; if (pose.wait < 0) { pose.wait = rnd(1.5, 4); pose.to = rnd(-1, 1) * Math.min(70, VW / U / 2 - 110); if (Math.random() < .3) jump(260); } const m = lim(pose.to - pose.x, -50 * dt, 50 * dt); if (!held && !chew && !fly.length && !down) pose.x += m; pose.go = Math.abs(m) > .1 && !held && !chew && !down;
    }
  }
  if (S === 'play' && G) {
    if (G.end) { G.end -= dt; if (G.end <= 0) { G = null; go('room'); add('mood', 60); add('belly', -12); add('gen', -10); grow(PT.play); wishIs('play') || talk('楽しかった！', 1.6); } }
    else {
      G.t -= dt; G.dizzy = Math.max(0, G.dizzy - dt); if (!G.dizzy) { const m = (G.tx - G.x) * Math.min(1, dt * 14); G.v = m / dt; G.x += m; } else G.v = 0;
      if ((G.next -= dt) <= 0) { G.next = rnd(.32, .55); G.list.push({ k: Math.random() < .17 ? 'wasabi' : pick(NKEYS), x: rnd(-.42, .42) * Math.min(W, 640), y: -40, v: rnd(230, 330) * lim(H / 700, .6, 1.4), r: 0 }); }
      const top = headY(); for (let i = G.list.length; i--;) { const s = G.list[i]; s.y += s.v * dt; s.r = Math.sin(time * 3 + i) * .2; if (s.y > top - 6 && s.y < floorY - 20 && Math.abs(s.x - G.x) < 70 * U) { G.list.splice(i, 1); if (s.k === 'wasabi') { G.dizzy = 1; snd('hot'); G.n = Math.max(0, G.n - 1); } else { G.n++; snd('catch'); puff('star', W / 2 + s.x, s.y, 4, '#ffd23f'); } } else if (s.y > H + 50) G.list.splice(i, 1); }
      if (G.t <= 0) endPlay();
    }
  }
  if (S === 'bath' && B && B.rinse) { B.rinse += dt; if (B.dots.length) B.dots.splice(0, Math.ceil(B.dots.length * dt * 5)); if (B.rinse > 1.6) { B = null; go('room'); P.clean = 100; grow(PT.bath); wishIs('bath') || talk('ピカピカ！', 1.6); puff('star', PX(), headY() + 40, 14, '#fff6b0'); joy = 1.4; } }
}

// ================= かく =================
const txt = (s, x, y, px, c = INK, line = 0, al = 'center') => { g.font = `${px}px ${FONT}`; g.textAlign = al; g.textBaseline = 'middle'; if (line) { g.lineJoin = 'round'; g.strokeStyle = line; g.lineWidth = px * .28; g.strokeText(s, x, y); } g.fillStyle = c; g.fillText(s, x, y); };
const heart = (x, y, r, c) => { g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 2, y - r * .3, x - r * .8, y - r * 1.4, x, y - r * .4); g.bezierCurveTo(x + r * .8, y - r * 1.4, x + r * 2, y - r * .3, x, y + r); shape(c, 3); };
const star = (x, y, r, c, a = 0) => poly([...Array(10)].map((_, i) => [x + Math.cos(a + i * .628) * (i % 2 ? r * .5 : r), y + Math.sin(a + i * .628) * (i % 2 ? r * .5 : r)]), c, 3);
const wasabiBall = (x, y, s, r) => at(x, y, s, r, () => { oval(0, 0, 26, 23, '#9ad24a'); poly([[-9, -20], [2, -38], [10, -19]], '#9ad24a'); line([[-13, -8], [-4, -3]], 3.5); line([[13, -8], [4, -3]], 3.5); oval(-7, 1, 2.8, 3.4, INK, 0); oval(7, 1, 2.8, 3.4, INK, 0); curve(-7, 11, 0, 5, 7, 11, 3.5); });
function room() {
  const bath = scene === 'bath', wallY = floorY - 44 * U; g.fillStyle = bath ? '#bfe6f4' : '#a5dac9'; g.fillRect(0, 0, W, H);
  if (bath) { g.strokeStyle = '#96cfe4'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x < W; x += 54) { g.moveTo(x, 0); g.lineTo(x, wallY); } for (let y = wallY; y > 0; y -= 54) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke(); }
  else { g.strokeStyle = '#8accb8'; g.lineWidth = 3; const R = 30; for (let j = 0, y = wallY; y > -R; y -= R * .62, j++) for (let x = (j % 2) * R; x < W + R; x += R * 2) for (const q of [1, .55]) { g.beginPath(); g.arc(x, y, R * q, Math.PI, 0); g.stroke(); } }
  g.fillStyle = bath ? '#8fbfd2' : '#dea564'; g.fillRect(0, wallY, W, H); if (!bath) { g.strokeStyle = '#c98b4b'; g.lineWidth = 3; for (let i = 1, y = wallY; i < 9; i++) { y += 8 + i * 7 * U; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } }
  g.fillStyle = INK; g.fillRect(0, wallY - 7, W, 7); if (bath) return;
  // のれん
  const n = W > H ? 6 : 4, nw = W / n, top = scene === 'title' ? 0 : wide ? 0 : 0, nh = scene === 'title' ? (wide ? H * .16 : 82) : wide ? 82 : 150; for (let i = 0; i < n; i++) { const q = Math.sin(time * 1.3 + i) * 3; g.beginPath(); g.moveTo(i * nw + 2, top - 6); g.lineTo((i + 1) * nw - 2, top - 6); g.lineTo((i + 1) * nw - 4 + q, nh); g.quadraticCurveTo((i + .5) * nw + q, nh + 9, i * nw + 4 + q, nh); g.closePath(); shape('#d9443a'); }
}
function scribble(m) {
  const x = m.x * VW, y0 = wide ? 90 : 165, y = y0 + m.y * (floorY - 60 * U - y0); if (m.k) { sushi(m.k, x, y, .62, false, m.r); return; }
  at(x, y, .8 + U * .3, m.r, () => { if (m.s === 0) { g.beginPath(); for (let i = 0; i < 26; i++) g.lineTo(Math.cos(i * .6) * i * 1.1, Math.sin(i * .6) * i * 1.1); shape(0, 5, m.c); } else if (m.s === 1) { oval(0, 0, 21, 21, 0, 5); g.strokeStyle = m.c; g.stroke(); oval(-7, -5, 3, 3, m.c, 0); oval(7, -5, 3, 3, m.c, 0); curve(-10, 6, 0, 15, 10, 6, 4, m.c); } else if (m.s === 2) line([[-28, 8], [-16, -12], [-4, 8], [8, -12], [20, 8], [30, -10]], 5, m.c); else if (m.s === 3) { for (let i = 0; i < 4; i++) line([[Math.cos(i * .785) * 20, Math.sin(i * .785) * 20], [-Math.cos(i * .785) * 20, -Math.sin(i * .785) * 20]], 5, m.c); } else txt('へへ', 0, 0, 27, m.c); });
}
function poo(x, y, s, i) { at(x, y, s, 0, () => { oval(0, -9, 26, 11, '#8a5a33'); oval(0, -22, 19, 9.5, '#8a5a33'); g.beginPath(); g.moveTo(-12, -29); g.quadraticCurveTo(-4, -42, 5, -48); g.quadraticCurveTo(15, -36, 11, -29); g.quadraticCurveTo(0, -23, -12, -29); shape('#8a5a33'); oval(-7, -16, 3, 3.6, '#fff', 0); oval(7, -16, 3, 3.6, '#fff', 0); curve(-6, -9, 0, -4, 6, -9, 3, '#fff'); for (const d of [-1, 1]) { const q = Math.sin(time * 4 + i + d) * 3; curve(d * 24 + q, -40, d * 30 - q, -48, d * 24 + q, -57, 3, '#7a9a3a'); } }); }
const pooAt = i => { const side = i % 2 ? 1 : -1, k = i >> 1; return [VW / 2 + side * Math.min(VW * .4, 175 * U + 20) - side * k * 34 * U, floorY + 12 + k * 6 - (i >> 1) * 4]; };
function balloon(x, y, s, icon, bad) {
  g.font = `19px ${FONT}`; const tw = s ? g.measureText(s).width : 0, w = Math.max(tw + 30, icon ? 96 : 0), h = icon ? 64 : 42; x = lim(x, w / 2 + 8, VW - w / 2 - 8); y = Math.max(y, (wide ? 70 : 122) + h);
  poly([[x - 9, y - 4], [x + 9, y - 4], [x, y + 13]], bad ? '#ffd23f' : '#fff'); box(x - w / 2, y - h, w, h, 18, bad ? '#ffd23f' : '#fff'); g.fillStyle = bad ? '#ffd23f' : '#fff'; g.fillRect(x - 7, y - 7, 14, 6);
  if (icon) sushi(icon, x, y - 8 + Math.sin(time * 6) * 2, .86); else txt(s, x, y - h / 2 + 1, 19);
}
function drawPet() {
  const px = scene === 'play' && G ? W / 2 + G.x : PX(), up = pose.hop * U; g.globalAlpha = .22; oval(px, floorY + 4, 72 * U * (1 - Math.min(.5, pose.hop / 300)), 11 * U, '#000', 0); g.globalAlpha = 1;
  if (!P.st) { const s = 1.25 * U, w = pose.wob ? Math.sin(pose.wob * 50) * .2 * pose.wob * 2 : Math.sin(time * 2) * .03; if (act && act.t > 1.2) { g.globalAlpha = lim((1.5 - act.t) / .3); } egg(P.f, px, floorY, s, act ? Math.sin(time * 60) * .06 : w, P.gr); g.globalAlpha = 1; if (!act && $('naming').hidden) txt('たたいて！', px, floorY + 44 * U, 24 + Math.sin(time * 6) * 1.5, '#fff', INK); return; }
  const o = { t: time, dirt: lim((45 - P.clean) / 45) * .85, sx: 1, sy: 1 }, sleeping = act && act.k === 'sleep', bad = ev && ev.k === 'bad'; let r = 0;
  const br = Math.sin(time * (sleeping ? 2 : 4)) * .018; o.sx = 1 - br; o.sy = 1 + br; if (pose.go && scene === 'room' && !act) r = Math.sin(time * 12) * .05; if (pose.vy > 50) { o.sx = .93; o.sy = 1.08; }
  if (scene === 'play' && G) { r = lim((G.v || 0) / 4000, -.2, .2); o.m = 'open'; if (G.dizzy) { o.e = 'cross'; o.m = 'hot'; r = Math.sin(time * 30) * .12; o.red = .3; } o.arm = 1.5; }
  else if (sleeping) { o.e = 'sleep'; o.m = 'sleep'; } else if (scene === 'bath') { o.e = B && B.rinse ? 'happy' : B && B.p > .02 ? 'happy' : 0; o.m = B && B.rinse ? 'open' : 0; }
  else if (hot && !chew) { o.e = 'cross'; o.m = 'hot'; o.red = .55; r = Math.sin(time * 40) * .05; if (Math.random() < .4) parts.push({ k: 'fire', x: px, y: headY() - 8, vx: rnd(-60, 60), vy: rnd(-160, -60), t: 0, life: .5, r: rnd(8, 15), c: pick(['#ff7a2e', '#ffd23f']), a: 0 }); }
  else if (held || fly.some(f => !f.drop)) { o.m = 'open'; const f = held || fly.find(f => !f.drop); o.lx = lim(((f.px || f.x) - px) / 100, -1, 1); o.ly = lim(((f.py || f.y) - headY()) / 200, -1, 1); }
  else if (chew) { o.m = 'chew'; o.e = 'happy'; o.sx = 1 + Math.sin(time * 26) * .025; } else if (shy) { o.e = 'cross'; r = Math.sin(time * 26) * .09; o.m = 'sad'; } else if (down) { o.e = 'cry'; o.m = 'sad'; o.sy *= .94; } else if (joy) { o.e = 'happy'; o.m = 'open'; o.arm = 1.6; }
  else if (bad) { if (ev.n === 'usonaki') { o.e = 'cry'; o.m = 'open'; } else { o.e = ev.n === 'pui' ? 'sleep' : 'happy'; o.m = ev.n === 'pui' ? 'sad' : 'open'; o.arm = ev.n === 'pui' ? 0 : 1 + Math.sin(time * 14) * .6; r = Math.sin(time * 9) * .06; } } else if (Math.min(P.belly, P.mood, P.clean, P.gen) < 12) o.m = 'sad';
  if (!o.e && time % 3.4 < .13) o.e = 'sleep'; if (!o.lx && scene === 'room') o.lx = Math.sin(time * .7);
  let k = formOf(P), s = U * (P.st === 1 ? 1.15 : 1.12); if (act && act.k === 'evo') { r = Math.sin(time * 50) * .05; s *= 1 + act.t * .1; }
  o.r = r; const y = floorY - up + (scene === 'bath' ? -14 * U : 0); chara(k, px, y, s, o);
  if (act && act.k === 'evo') { g.globalAlpha = lim(act.t); for (let i = 0; i < 12; i++) { const a = i * .524 + time * 2; star(px + Math.cos(a) * (130 - act.t * 60) * U, floorY - 60 * U + Math.sin(a) * (120 - act.t * 60) * U, 12 * U, '#fff', time * 4); } g.globalAlpha = lim((act.t - .7) * 1.3); g.fillStyle = '#fff'; g.beginPath(); g.arc(px, floorY - 60 * U, 170 * U * lim(act.t), 0, 7); g.fill(); g.globalAlpha = 1; }
}
function tub() { at(W / 2, floorY + 14, U, 0, () => { g.beginPath(); g.moveTo(-122, -58); g.lineTo(-104, 12); g.quadraticCurveTo(0, 26, 104, 12); g.lineTo(122, -58); g.quadraticCurveTo(0, -36, -122, -58); g.closePath(); shape('#e6b878', 5); for (const x of [-76, -38, 0, 38, 76]) line([[x * 1.1, -48], [x, 14]], 3, '#b9854a'); g.beginPath(); g.moveTo(-114, -28); g.quadraticCurveTo(0, -6, 114, -28); shape(0, 13); g.beginPath(); g.moveTo(-114, -28); g.quadraticCurveTo(0, -6, 114, -28); shape(0, 6, '#ffd23f'); }); }
function drawBelt() {
  g.fillStyle = '#5b4a52'; g.fillRect(0, beltY, W, BH + 200); g.fillStyle = '#7d6a72'; g.fillRect(0, beltY + BH * .16, W, BH * .62); g.strokeStyle = '#695760'; g.lineWidth = 3; const o = (time * BELT) % 46; for (let x = -o; x < W + 46; x += 46) { g.beginPath(); g.moveTo(x, beltY + BH * .16); g.quadraticCurveTo(x + 14, beltY + BH * .47, x, beltY + BH * .78); g.stroke(); }
  g.fillStyle = INK; g.fillRect(0, beltY - 4, W, 5); g.fillRect(0, beltY + BH * .14, W, 4); g.fillRect(0, beltY + BH * .77, W, 4);
  const s = beltS(), y = dishY(); for (const d of belt) { if (d.x < -70 || d.x > W + 70) continue; oval(d.x, y + 5 * s, 47 * s, 13 * s, d.c); oval(d.x, y + 2 * s, 36 * s, 8 * s, '#ffffffcc', 0); if (!d.gone) sushi(d.k, d.x, y + 3 * s, s * .92, d.w); }
}
function draw() {
  if (scene === 'book' || scene === 'eggs') return; g = main; g.setTransform(dpr, 0, 0, dpr, 0, 0); room(); const T = scene === 'title';
  if (T) { const a = P && P.st ? formOf(P) : 'usagi2', n = wide ? 5 : 3, list = ['hebi2', a, 'tori2', 'kaiju2', 'usagiA'].slice(0, n); if (n === 5) [list[1], list[2]] = [list[2], list[1]]; list.forEach((k, i) => { const m = (n - 1) / 2, c = i === m, x = W / 2 + (i - m) * Math.min(W / n * .95, 190 * U); chara(k, x, floorY - (c ? 0 : 22 * U) - Math.abs(Math.sin(time * 3 + i)) * 12 * U, U * (c ? 1.05 : .78), { t: time + i, e: time % 3 < .15 ? 'sleep' : 0, m: i % 2 && time % 4 > 3 ? 'open' : 0 }); }); drawBelt(); return; }
  if (!P) return;
  if (scene === 'room') {
    mark.forEach(scribble);
    save.pets.filter(p => p !== P && p.st === 3).slice(-4).forEach((p, i) => { const sd = i % 2 ? 1 : -1; chara(formOf(p), VW / 2 + sd * VW * (i < 2 ? .4 : .27), floorY - 46 * U - Math.abs(Math.sin(time * 2 + i * 2)) * 5, U * .4, { t: time + i * 3, e: time % (3 + i) < .15 ? 'sleep' : 0 }); });
    const n = Math.min(12, save.plates); for (let i = 0; i < n; i++) oval(VW - 34 * U - 6, floorY + 10 - i * 6 * U, 25 * U, 7 * U, PLATE[i % 5], 3); if (n) txt(save.plates + '皿', VW - 34 * U - 6, floorY - n * 6 * U - 8, 15, '#fff', INK);
  }
  if (scene === 'play' && G) { for (const s of G.list) s.k === 'wasabi' ? wasabiBall(W / 2 + s.x, s.y, 1.05, s.r) : sushi(s.k, W / 2 + s.x, s.y + 20, .95, false, s.r); }
  drawPet();
  if (scene === 'bath' && B) { tub(); for (const d of B.dots) { oval(d.x, d.y, d.r, d.r, '#ffffffe6', 2.5, 0); oval(d.x - d.r * .3, d.y - d.r * .35, d.r * .22, d.r * .2, '#bfe6f4', 0); } if (B.rinse) for (let i = 0; i < 26; i++) { const x = W / 2 + (i / 25 - .5) * 230 * U, y = (time * 900 + i * 137) % (floorY); line([[x, y], [x, y + 34]], 5, '#58b6ea'); } const w = Math.min(280, W - 40); box(W / 2 - w / 2, 66, w, 26, 13, '#fffaf0'); if (B.p > .06) box(W / 2 - w / 2, 66, w * Math.min(1, B.p), 26, 13, '#6fc4f2'); }
  if (scene === 'play' && G && !G.end) { txt(G.n + 'こ', W / 2, 84, 46, '#ffd23f', INK); txt('あと' + Math.ceil(G.t), 16, 34, 26, '#fff', INK, 'left'); }
  if (scene === 'room' && P.st) {
    for (let i = 0; i < P.poo; i++) { const [x, y] = pooAt(i); poo(x, y, .85 * U + .15, i); }
    if (!act && !flash && $('naming').hidden) { const y = headY() - (P.f === 'usagi' ? 66 : 38) * U - pose.hop * U; if (sayT) balloon(PX(), y, say); else if (ev) ev.k === 'bad' ? balloon(PX(), y, BAD[ev.n], 0, true) : balloon(PX(), y, WISH[ev.w] || '', NETA[ev.w] && ev.w); }
  }
  if (scene === 'room') drawBelt();
  for (const f of fly) { if (f.drop) sushi(f.k, f.x, f.y, .8, false, f.r); else { const q = f.t, x = f.x + (PX() - f.x) * q, y = f.y + (headY() + 70 * U - f.y) * q - Math.sin(q * Math.PI) * 60; sushi(f.k, x, y, (1.1 - q * .45) * beltS(), f.w, q * .4); } }
  if (held) sushi(held.k, held.x, held.y + 6, 1.25 * beltS(), held.w, Math.sin(time * 8) * .05);
  for (const p of parts) { g.globalAlpha = lim((p.life - p.t) * 3); if (p.k === 'heart') heart(p.x, p.y, p.r, p.c); else if (p.k === 'star') star(p.x, p.y, p.r, p.c, p.a + p.t * 4); else if (p.k === 'conf') at(p.x, p.y, 1, p.a + p.t * 8, () => { g.fillStyle = p.c; g.fillRect(-6, -4, 12, 8); }); else oval(p.x, p.y, p.r * .5, p.r * (p.k === 'fire' ? .8 : .36), p.c, p.k === 'fire' ? 0 : 2); g.globalAlpha = 1; }
  if (act && act.k === 'sleep') { const n = lim(Math.min(act.t * 2, (SLEEP_SEC - act.t) * 3)); g.globalAlpha = n * .62; g.fillStyle = '#1b2350'; g.fillRect(0, 0, W, H); g.globalAlpha = n; for (let i = 0; i < 3; i++) { const q = (time * .45 + i / 3) % 1; txt('Z', PX() + (50 + q * 60) * U, headY() + 10 - q * 90 * U, 18 + q * 22, '#fff', INK); } const y = Math.max(headY() - 62 * U, (wide ? 78 : 130) + 40), x = PX() - 60 * U; oval(x, y, 58, 36, '#ffffffee', 3); oval(x + 40, y + 40, 8, 7, '#ffffffee', 3); sushi(NKEYS[(act.t / 1.5 | 0) % 10], x, y + 20, .85); g.globalAlpha = 1; }
  if (flash) { g.globalAlpha = lim(flash * 3); txt('こらっ！', VW / 2, floorY - 190 * U < 170 ? 190 : floorY - 190 * U, 54 * lim(U, .7, 1.2), '#e8503f', '#fff'); g.globalAlpha = 1; }
}

// ================= 上の 表示 =================
const BARS = [['belly', 'お腹', '#ff8a4c'], ['mood', 'ごきげん', '#ff6f94'], ['clean', 'きれい', '#58b6ea'], ['gen', '元気', '#f2b91f'], ['sh', 'しつけ', '#8a63d2']];
$('bars').innerHTML = BARS.map(([k, n, c]) => `<div id="b_${k}">${n}<s><i style="--c:${c}"></i></s></div>`).join('');
let hudKey = '';
function hud() {
  if (!P) return; const v = BARS.map(([k]) => k === 'sh' ? P.sh * 20 : Math.round(P[k])), key = [P.id, P.st, P.gr, P.name, v, ev && ev.k, ev && ev.w, act && act.k].join(); if (key === hudKey) return; hudKey = key;
  BARS.forEach(([k], i) => { const e = $('b_' + k); e.classList.toggle('low', k !== 'sh' && v[i] < 15 && P.st > 0); e.querySelector('i').style.width = v[i] + '%'; });
  $('bars').style.visibility = P.st ? '' : 'hidden'; $('name').textContent = P.st ? P.name : FAMILY[P.f].name + 'の卵'; $('stagename').textContent = P.st === 3 ? FORMS[formOf(P)].n : ['卵', '赤ちゃん', '子ども'][P.st]; $('grow').firstChild.style.width = P.st === 3 ? '100%' : lim(P.gr / NEED[P.st]) * 100 + '%';
  const w = ev && ev.k === 'wish' && ev.w; $('bNo').classList.toggle('call', !!(ev && ev.k === 'bad')); $('bPlay').classList.toggle('call', w === 'play'); $('bBath').classList.toggle('call', w === 'bath'); $('bSleep').classList.toggle('call', w === 'sleep');
  $('fresh').hidden = !(P.st === 3 && !save.pets.some(p => p.st < 3));
}

// ================= 画面の きりかえ と 図鑑 =================
function go(s) { scene = s; stage.dataset.scene = s; $('book').hidden = s !== 'book'; $('eggs').hidden = s !== 'eggs'; held = null; fly.length = 0; $('toast').hidden = true; size(); if (s === 'room') { hudKey = ''; hud(); } }
function thumb(f, w = 220, h = 200) { const c = document.createElement('canvas'); c.width = w; c.height = h; g = c.getContext('2d'); f(w, h); g = main; return c; }
const cell = (tag, c, ...lines) => { const e = document.createElement(tag); e.className = 'cell'; if (tag === 'button') e.type = 'button'; e.append(c); lines.forEach((s, i) => { const t = document.createElement(i ? 'small' : 'span'); t.textContent = s; e.append(t); }); return e; };
const portrait = (k, dark) => thumb((w, h) => { chara(k, k === 'kaijuA' ? w / 2 : w / 2 - (/hebi[^D]|kaiju/.test(k) ? 9 : 0), h - 14, k.slice(0, 5) === 'usagi' || k === 'kaijuA' ? .84 : .92, { t: .1 }); if (dark) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#b9a58c'; g.fillRect(0, 0, w, h); } });
function openEggs() { go('eggs'); $('eBack').hidden = !P; $('eggBox').replaceChildren(...Object.keys(FAMILY).map(f => { const e = cell('button', thumb((w, h) => egg(f, w / 2, h - 12, 1.2)), FAMILY[f].name); e.addEventListener('click', () => { audioOn(); snd('pop'); newPet(f); }); return e; })); }
function openBook() {
  if (act) return; snd('pop'); keep(); go('book'); $('book').scrollTop = 0; const all = Object.keys(FORMS), n = all.filter(k => save.found[k]).length; $('count').textContent = n + ' / ' + all.length;
  const list = save.pets.map(p => { const e = cell('button', p.st ? portrait(formOf(p)) : thumb((w, h) => egg(p.f, w / 2, h - 12, 1.2)), p.name || '卵'); if (p === P) e.classList.add('now'); e.addEventListener('click', () => { snd('voice'); P = p; enter(); }); return e; });
  if (!save.pets.some(p => p.st < 3)) { const e = cell('button', thumb((w, h) => { egg('tori', w / 2, h - 12, 1.2); }), '新しい卵'); e.addEventListener('click', openEggs); list.push(e); } $('pets').replaceChildren(...list);
  $('forms').replaceChildren(...Object.keys(FAMILY).flatMap(f => { const h = document.createElement('h3'); h.textContent = FAMILY[f].name; return [h, ...['1', '2', 'A', 'B', 'C', 'D', 'E'].map(s => cell('div', portrait(f + s, !save.found[f + s]), save.found[f + s] ? FORMS[f + s].n : '？？？', HINT[s]))]; }));
}

// ================= さわる =================
const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('pointerdown', e => {
  audioOn(); const [x, y] = pos(e); try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  if (scene === 'play' && G) { G.tx = lim(x - W / 2, -W / 2 + 40, W / 2 - 40); return; } if (scene === 'bath' && B) { B.lx = x; B.ly = y; B.on = 1; return; }
  if (scene !== 'room' || !P) return; if (!P.st) { if (!act && Math.abs(x - PX()) < 130 * U && y < beltY) hatchTap(); else if (y > beltY) toast('先に卵をたたいて！', 1200); return; }
  if (act && act.k === 'sleep') { if (act.t > .6 && Math.abs(x - PX()) < 100 * U && y < beltY) talk('むにゃ…'); return; } if (act) return;
  if (y > beltY) { const d = belt.filter(d => !d.gone && Math.abs(d.x - x) < gap() * .5).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]; if (d) { d.gone = true; held = { k: d.k, w: d.w, x: x, y: y, x0: x, y0: y, d, id: e.pointerId }; snd('pop'); } return; }
  for (let i = P.poo; i--;) { const [a, b] = pooAt(i); if (Math.hypot(x - a, y - b + 24 * U) < 44) { P.poo--; add('clean', 8); snd('whoosh'); puff('star', a, b - 20, 8, '#fff'); grow(.5); return; } }
  if (Math.abs(x - PX()) < 85 * U && y > headY() - 60 * U && y < floorY + 10) { if (ev && ev.k === 'bad') { snd('bad'); jump(260); return; } snd('voice'); joy = .9; jump(300); add('mood', 2); puff('heart', x, y - 20, 2, '#ff5f86'); wishIs('pet'); }
});
cv.addEventListener('pointermove', e => { const [x, y] = pos(e); if (scene === 'play' && G) G.tx = lim(x - W / 2, -W / 2 + 40, W / 2 - 40); else if (scene === 'bath' && B && (B.on || e.pointerType === 'mouse' && e.buttons)) rub(x, y); else if (held && held.id === e.pointerId) { held.x = x; held.y = y - 14; } });
const drop = e => { if (B) B.on = 0; if (!held || held.id !== e.pointerId) return; const h = held; held = null; const tap = Math.hypot(h.x - h.x0, h.y - h.y0) < 26; if (e.type === 'pointercancel' || (!tap && h.y > beltY + 10)) { h.d.gone = false; return; } fly.push({ k: h.k, w: h.w, x: h.x, y: h.y, t: Math.abs(h.x - PX()) < 90 * U && h.y < floorY ? .8 : 0 }); };
cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
const tap = (id, f) => $(id).addEventListener('click', () => { audioOn(); f(); });
tap('go', () => { snd('ok'); away(); if (P) enter(); else openEggs(); }); tap('bPlay', startPlay); tap('bBath', startBath); tap('bSleep', startSleep); tap('bNo', scold); tap('bBook', openBook); tap('fresh', openEggs); tap('back', () => { snd('pop'); go('room'); }); tap('eBack', () => { snd('pop'); go('room'); });
tap('mute', () => { mute = !mute; $('mute').setAttribute('aria-pressed', mute); });
addEventListener('keydown', e => { if (scene === 'play' && G) { if (e.key === 'ArrowLeft') G.tx = Math.max(-W / 2 + 40, G.tx - 60); if (e.key === 'ArrowRight') G.tx = Math.min(W / 2 - 40, G.tx + 60); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); else { if (scene !== 'title') away(); save.t = Date.now(); } if (ac) document.hidden ? ac.suspend() : ac.resume(); });
addEventListener('pagehide', keep); setInterval(() => { if (!document.hidden && scene !== 'title') keep(); }, 5000);

// iPhoneの ダブルタップ拡大や 長おしメニューを 出さない
addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault());
new ResizeObserver(() => { size(); draw(); }).observe(stage); go('title');
let prev = 0; const loop = n => { const dt = Math.min(.05, (n - prev) / 1000 || 0); prev = n; step(dt); draw(); if (scene === 'room') hud(); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
}
