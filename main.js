{
// ===== ここを かえると あそびかたが かわる =====
const MAX_MIX = 3;          // 何本まで 合体できるか（2〜。ふやすと 絵と 名前に まざる ゲームも ふえる）
const TOGETHER = 230;       // 指を はなしてから、ほかの 指を 待つ 時間（ミリ秒）
const INTRO_SEC = 1.5;      // 合体の 変身を 見せる 秒数（タッチで とばせる）
const MIX_EVERY = [3.2, 5]; // まざった ゲームの キャラが、何秒ごとに 出てくるか
const EGG_TAPS = 4;         // ごほうびの 卵が、何回で 割れるか（3本 合体のとき）
const GAME_URL = s => `g/${s}/index.html`;   // 本物の ゲームの 場所

const $ = i => document.getElementById(i), cv = $('cv'), ctx = cv.getContext('2d'), stage = $('stage');
const idx = s => GAMES.findIndex(o => o.slug === s);

// ================= 記録（この ブラウザの 中だけ） =================
// f: { '1-11': 秒 } 遊んで クリアした 合体（作った 順番に たまる）
const KEY = 'iori-furikaeri'; let save = { f: {} };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.f) save = s; } catch (e) {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };

// ================= 音（ぜんぶ その場で 作る） =================
let ac, out, noise, mute = false;
function audioOn() {
  try {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    ac = new (window.AudioContext || window.webkitAudioContext)(); try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}   // マナーモードでも 鳴るように
    out = ac.createGain(); out.gain.value = .55; out.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch (e) { ac = null; }
}
function tone(type, f0, f1, len, vol, wait = 0) { if (!ac || mute) return; const t = ac.currentTime + wait, o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v); v.connect(out); o.start(t); o.stop(t + len); }
function hiss(type, f0, f1, len, vol, wait = 0) { if (!ac || mute) return; const t = ac.currentTime + wait, s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = noise; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f); f.connect(v); v.connect(out); s.start(t, Math.random() * .3, Math.min(len, .9)); }
const tune = (type, list, gap, len, vol) => list.forEach((f, i) => f && tone(type, f, f, len, vol, i * gap));
const SND = {
  pop: () => tone('sine', 420, 980, .1, .45), cut: () => { hiss('highpass', 3000, 7000, .09, .5); tone('triangle', 900, 300, .1, .35); }, step: () => tone('triangle', 240, 130, .06, .5), wind: () => hiss('bandpass', 400, 2200, .5, .7),
  up: () => { for (let i = 0; i < 8; i++) tone('triangle', 330 + i * 90, 360 + i * 90, .09, .3, i * .05); }, jump: () => tone('sine', 280, 1100, .22, .45), splash: () => { hiss('lowpass', 3000, 400, .5, .7); tone('sine', 700, 200, .2, .3); },
  puu: () => { tone('sawtooth', 130, 68, .3, .34); tone('square', 90, 60, .22, .16, .05); }, flush: () => { hiss('bandpass', 2400, 300, .9, .9); tone('sine', 500, 90, .9, .3); }, horn: () => { tone('square', 440, 440, .13, .16); tone('square', 554, 554, .28, .16, .15); },
  rail: () => tone('square', 190, 150, .04, .16), hit: () => { hiss('highpass', 1800, 4000, .06, .6); tone('square', 520, 240, .07, .28); }, ng: () => { tone('square', 200, 180, .13, .22); tone('square', 160, 140, .22, .22, .15); }, ok: () => tune('sine', [880, 1320], .08, .2, .4),
  ghost: () => { tone('sine', 500, 900, .28, .35); tone('sine', 900, 420, .4, .3, .26); }, coin: () => tune('square', [988, 1319], .06, .12, .13), tick: () => tone('square', 1500, 1200, .03, .2), curl: () => { for (let i = 0; i < 4; i++) tone('sine', 600 + i * 150, 900 + i * 150, .08, .3, i * .05); },
  pen: () => { hiss('bandpass', 1600, 700, .07, 1); tone('triangle', 330, 160, .08, .5); }, mogu: () => { for (const w of [0, .11]) { hiss('bandpass', 1500, 500, .07, .6, w); tone('triangle', 240, 150, .07, .4, w); } },
  boom: () => { hiss('lowpass', 1800, 90, .7, 1.3); tone('sine', 170, 34, .55, .9); }, fuse: () => { tone('sawtooth', 120, 900, .5, .16); hiss('bandpass', 300, 5000, .55, .5); [523, 784, 1047].forEach((f, i) => tone('square', f, f, .3, .13, .55 + i * .03)); },
  fan: () => [523, 659, 784, 1047, 1319].forEach((f, i) => { tone('triangle', f, f, .35, .4, i * .09); tone('sine', f * 1.5, f * 1.5, .3, .13, i * .09); }),
}; const last = {}; const snd = n => { const t = performance.now(); if (t - (last[n] || 0) < 55) return; last[n] = t; SND[n] && SND[n](); };
// 曲：すすむほど はやくなる
const SONG = [[0, 4, 7, 9, 7, 4, 2, 4], [0, 3, 7, 10, 7, 3, 5, 7], [0, 5, 9, 12, 9, 5, 7, 4]]; let beat = 0, beatT = 0;
function music(dt) { if (!ac || mute || scene !== 'play') return; beatT -= dt; if (beatT > 0) return; beatT += .21 - .06 * G.p; const s = SONG[G.b % 3], n = s[beat % 8], base = 196 * 2 ** ((G.a % 5) / 12); tone('square', base * 2 ** (n / 12) * 2, base * 2 ** (n / 12) * 2, .1, .045); if (beat % 2 === 0) tone('triangle', base * (beat % 8 < 4 ? .5 : .667), base * (beat % 8 < 4 ? .5 : .667), .17, .22); else hiss('highpass', 7000, 9000, .03, .1); beat++; }

// ================= 場面 =================
let scene = 'shelf', time = 0;
function show(s) { scene = s; stage.dataset.scene = s; $('shelf').hidden = s !== 'shelf'; $('real').hidden = s !== 'real'; $('book').hidden = s !== 'book'; $('fuse').hidden = !['intro', 'play', 'end', 'result'].includes(s); $('result').hidden = s !== 'result'; size(); }
function home() { $('realBox').textContent = ''; held.clear(); chosen = []; paintHeld(); $('cnt').textContent = Object.keys(save.f).length; show('shelf'); }

// ================= 棚 =================
$('grid').innerHTML = GAMES.map((o, i) => `<button class="case" type="button" data-i="${i}" aria-label="${o.name}"><i style="background-image:url(covers/${o.slug}.jpg)"></i><span>${o.tag}</span></button>`).join('') + '<div class="case next" aria-hidden="true"><i>？</i><span>次は？</span></div>';
const cases = [...document.querySelectorAll('button.case')];
const held = new Map();      // いま さわっている 指 → ゲームの 番号
let chosen = [], pickMode = false, wait = 0;   // chosen: こんかい さわった ゲーム
const TIP = () => pickMode ? '合体したい箱を さわってね' : 'タッチで遊ぶ。2本か3本 同時に押すと合体！';
function paintHeld() {
  cases.forEach((c, i) => c.classList.toggle('on', chosen.includes(i))); const n = chosen.length, t = $('tip'); t.classList.toggle('hot', n > 1);
  t.textContent = n > 1 ? roles(chosen).name + '！' : n ? (pickMode ? 'もう1本 さわってね' : GAMES[chosen[0]].name) : TIP(); $('pick').textContent = pickMode ? (n > 1 ? '合体！' : 'やめる') : '1本指で合体'; $('pick').setAttribute('aria-pressed', pickMode);
}
// 指を はなした：1本なら 本物、2本からは 合体
function letGo() { clearTimeout(wait); wait = setTimeout(() => { if (scene !== 'shelf' || !chosen.length) return; const c = chosen; held.clear(); if (c.length > 1) fuse(roles(c)); else if (!held.size) openReal(c[0]); }, TOGETHER); }
$('grid').addEventListener('pointerdown', e => {
  const c = e.target.closest('button.case'); if (!c || (e.pointerType === 'mouse' && e.button)) return; e.preventDefault(); const i = +c.dataset.i;
  if (pickMode) { if (chosen.includes(i)) chosen = chosen.filter(v => v !== i); else if (chosen.length < MAX_MIX) chosen = [...chosen, i]; snd('pop'); paintHeld(); if (chosen.length === MAX_MIX) { const all = chosen; setTimeout(() => { if (scene === 'shelf' && chosen === all) fuse(roles(all)); }, 450); } return; }
  held.set(e.pointerId, i); if (!chosen.includes(i) && chosen.length < MAX_MIX) { chosen.push(i); snd(chosen.length > 1 ? 'up' : 'pop'); paintHeld(); }
});
const release = e => { audioOn(); if (scene !== 'shelf' || !held.has(e.pointerId)) return; held.delete(e.pointerId); if (e.type === 'pointercancel' && chosen.length < 2) { chosen = [...held.values()]; paintHeld(); return; } letGo(); };   // タブレットの 指ジェスチャーに とられても、2本 さわっていれば 合体
addEventListener('pointerup', release); addEventListener('pointercancel', release);
$('grid').addEventListener('touchstart', e => e.preventDefault(), { passive: false });   // 拡大や 長押しメニューを 止める
$('grid').addEventListener('contextmenu', e => e.preventDefault());
$('grid').addEventListener('click', e => { const c = e.target.closest('button.case'); if (c && e.detail === 0) openReal(+c.dataset.i); });   // キーボード
$('pick').onclick = () => { audioOn(); if (pickMode && chosen.length > 1) { fuse(roles(chosen)); return; } pickMode = !pickMode; chosen = []; paintHeld(); };
// 本物の ゲームを ひらく
function openReal(i) { snd('ok'); $('realName').textContent = GAMES[i].name; const f = document.createElement('iframe'); f.src = GAME_URL(GAMES[i].slug); f.title = GAMES[i].name; f.allow = 'autoplay; fullscreen'; $('realBox').replaceChildren(f); f.onload = () => f.focus(); show('real'); }
$('realBack').onclick = home;

// ================= 合体を 決める =================
// list の 1ばん目＝だれが（顔、もよう）、2ばん目＝何に なって 何をする、3ばん目から＝まざる
function make(l) {
  const sp = SPECIAL.find(s => s.games.length === l.length && s.games.every((v, i) => idx(v) === l[i])) || {}, o = l.map(i => GAMES[i]);
  return { l, a: l[0], b: l[1], c: l.length > 2 ? l[2] : -1, sp, name: sp.name || o[0].a + o.slice(2).map(v => v.m).join('') + o[1].b, key: [...l].sort((a, b) => a - b).join('-') };
}
function roles(list) { const s = [...list].sort((a, b) => a - b), sp = SPECIAL.find(v => v.games.length === s.length && v.games.every(k => s.includes(idx(k)))); return make(sp ? sp.games.map(idx) : s); }   // ふつうは 作った 順番

// ================= 合体ゲーム =================
let R = null, play = null, goal = 1, done = 0, secs = 0, parts = [], pops = [], mixers = [], mixT = 3, mixN = 0, shakeT = 0, introT = 0, endT = 0, taps = 0, flash = 0, sayT = [], sayMain = '', sayMainT = 0, confT = 0;
const G = { W: 1, H: 1, top: 64, u: 1, t: 0, p: 0, a: 0, b: 0, big: 1, sp: {}, snd,
  // 合体した キャラ。とくべつの forms が あると、すすむたびに 形が かわる
  hero(x, y, h, o = {}) { const f = G.sp.forms; const b = f ? idx(f[Math.min(f.length - 1, Math.floor(G.p * f.length))]) : R.b; put(sprite(R.a, b, R.c, o.m ? 1 : 0, G.sp.carry ? idx(G.sp.carry) : -1), x, y, h, o); },
  add(n) { if (scene !== 'play') return; const b = G.p; done = Math.min(goal, done + n); G.p = done / goal; if (G.sp.forms && Math.floor(b * G.sp.forms.length) !== Math.floor(G.p * G.sp.forms.length) && G.p < 1) { flash = .25; snd('up'); } $('bar').firstElementChild.style.width = G.p * 100 + '%'; if (done >= goal - .001) { scene = 'end'; endT = 0; taps = 0; mixers = []; finish(); } },
  puff(x, y, n, c) { for (let i = 0; i < n; i++) parts.push({ x, y, vx: rnd(-230, 230), vy: rnd(-330, 40), t: 0, l: rnd(.4, .8), r: rnd(5, 11) * G.u, c: c || pick(['#ffd23f', '#e8503f', '#58b6ea', '#8fd06a', '#ff9fb8']) }); if (parts.length > 260) parts.splice(0, parts.length - 260); },
  boom(x, y, s = 1) { snd('boom'); G.shake(16 * s); parts.push({ boom: 1, x, y, t: 0, l: .38, r: 125 * G.u * s }); G.puff(x, y, 22, '#ffb02e'); },
  shake(n) { shakeT = Math.max(shakeT, n); }, say(s, d = .9) { sayMain = s; sayMainT = d; G.sd = d; }, cry() { G.say(GAMES[R.a].cry); }, tell(s) { tellS = s; tellT = 2.2; },
}; let tellS = '', tellT = 0;
function size() { const w = stage.clientWidth || 1, h = stage.clientHeight || 1, dpr = Math.min(2, devicePixelRatio || 1), ch = Math.abs(G.W - w) > 2 || Math.abs(G.H - h) > 90; G.W = w; G.H = h; G.u = lim(Math.min(w / 390, (h - 64) / 640), .5, 1.9); cv.width = w * dpr; cv.height = h * dpr; G.dpr = dpr;
  const c = w > h * 1.1 ? 8 : w > 620 ? 6 : 4, r = Math.ceil(24 / c), g0 = $('grid'); g0.style.setProperty('--c', c); g0.style.setProperty('--r', r); if (g0.clientHeight) g0.style.setProperty('--s', Math.floor(Math.min((g0.clientWidth - 28) / c - 15, g0.clientHeight / r - 33, 190)) + 'px');
  if (ch && scene === 'play') begin(); }   // 画面の 向きが かわったら その 遊びを さいしょから
function fuse(r) { R = r; G.a = r.a; G.b = r.b; G.sp = r.sp; G.big = r.sp.big || 1; pickMode = false; chosen = []; paintHeld(); const n = [...r.name].length; $('barName').textContent = r.name; $('barName').style.setProperty('--fs', lim((Math.min(stage.clientWidth, 900) - 150) / n, 10, 19) + 'px'); G.p = 0; $('bar').firstElementChild.style.width = 0; parts = []; mixers = []; sayMainT = 0; introT = 0; show('intro'); snd('fuse'); setTimeout(() => { if (scene === 'intro') G.say(r.sp.cry || GAMES[r.a].cry, 1.2); }, 620); }
function begin() { G.calm = false; done = 0; secs = 0; G.p = 0; $('bar').firstElementChild.style.width = 0; parts = []; mixers = []; sayMainT = 0; shakeT = 0; play = PLAYS[R.b](G); goal = play.n; mixT = 3; mixN = 0; beatT = 0; G.tell(play.say); if (scene !== 'play') show('play'); }
function finish() { snd('fan'); G.shake(10); confT = 1.6; if (!save.f[R.key] || secs < save.f[R.key]) save.f[R.key] = Math.round(secs * 10) / 10; keep(); }

// ---- まざった ゲームの キャラが 出てくる。さわると お助け ----
// dt ごとに 場所を かえる。o.t: 出てからの 秒、o.i: 何びき目
const MOVES = {
  run: o => { o.x = -80 + (o.t - o.i * .28) * 260 * G.u; o.y = o.y0 - Math.abs(Math.sin(o.t * 11 + o.i)) * 16; return o.x > G.W + 90; },
  hop: o => { o.x = G.W + 70 - (o.t - o.i * .4) * 190 * G.u; o.y = o.y0 - Math.abs(Math.sin(o.t * 5 + o.i)) * 80; return o.x < -90; },
  fly: o => { o.x = -80 + (o.t - o.i * .5) * 180 * G.u; o.y = o.y0 - 60 + Math.sin(o.t * 3 + o.i) * 60; o.r = Math.sin(o.t * 6) * .3; return o.x > G.W + 90; },
  rise: o => { o.x = G.W * (.18 + o.i * .32) + Math.sin(o.t * 3 + o.i) * 14; o.y = G.H + 70 - (o.t - o.i * .3) * 230 * G.u; return o.y < -90; },
  fall: o => { o.x = G.W * (.2 + o.i * .3) + Math.sin(o.i * 9) * 20; o.y = -80 + (o.t - o.i * .3) * 260 * G.u; o.r = o.t * 2; return o.y > G.H + 90; },
  bounce: o => { o.x = G.W / 2 + Math.sin(o.t * 1.7 + o.i * 2) * G.W * .44; o.y = G.H * .8 - Math.abs(Math.sin(o.t * 3.4 + o.i)) * G.H * .5; o.r = o.t * 4; return o.t > 4; },
  peek: o => { const k = Math.sin(lim((o.t - o.i * .6) / 2.2) * Math.PI), l = o.i % 2; o.x = l ? G.W + 60 * G.u - k * 95 * G.u : -60 * G.u + k * 95 * G.u; o.y = o.y0 - o.i * 120; o.r = l ? -.3 : .3; return o.t > 3.6; },
  bomb: o => { o.x = G.W * (.22 + o.i * .28); o.y = -80 + (o.t - o.i * .35) * 300 * G.u; o.r = o.t * 5; if (o.y > G.H * (.5 + o.i * .1)) { G.boom(o.x, o.y, .6); return true; } return false; },
};
function mixIn() { const l = [R.a, ...R.l.slice(2)], k = l[mixN++ % l.length], m = GAMES[k].mix, y0 = rnd(.45, .75) * G.H; for (let i = 0; i < (m === 'bounce' || m === 'peek' ? 2 : 3); i++) mixers.push({ k, m, i, t: 0, x: -200, y: -200, y0, cry: i === 0 }); }
const mixHit = (x, y) => { const o = mixers.find(o => near(o, x, y, 42 * G.u)); if (!o) return false; mixers.splice(mixers.indexOf(o), 1); G.puff(o.x, o.y, 14); snd('up'); G.say(GAMES[o.k].cry); play.help && play.help(); return true; };

// ---- さわる ----
let finger = null; const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('pointerdown', e => { e.preventDefault(); audioOn(); const [x, y] = pos(e);
  if (scene === 'intro') { if (introT > .35) introT = 99; return; } if (scene === 'end') { if (R.c >= 0 && endT > .5) crackEgg(); return; } if (scene !== 'play') return;
  if (mixHit(x, y)) return; if (finger !== null) { play.up && play.up(); } finger = e.pointerId; try { cv.setPointerCapture(finger); } catch (q) {} play.down && play.down(x, y); });
cv.addEventListener('pointermove', e => { if (e.pointerId === finger && scene === 'play') { const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const q of l.length ? l : [e]) play.move && scene === 'play' && play.move(...pos(q)); } });
const lift = e => { if (e.pointerId !== finger) return; finger = null; if (scene === 'play') play.up && play.up(); }; cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
cv.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('pointerup', audioOn); addEventListener('keydown', e => { if (e.key === ' ' && scene === 'play' && !e.repeat && e.target.tagName !== 'BUTTON') { e.preventDefault(); play.down && play.down(G.W / 2, G.H / 2); } }); addEventListener('keyup', e => { if (e.key === ' ' && scene === 'play') play.up && play.up(); });
function crackEgg() { if (taps >= EGG_TAPS) return; taps++; eggW = .3; snd('hit'); G.shake(5); G.puff(G.W / 2, G.H * .42, 8, '#fff'); if (taps === EGG_TAPS) { endT = 0; flash = .3; snd('fan'); G.boom(G.W / 2, G.H * .42, 1.2); confT = 2; } } let eggW = 0;

// ---- 金の 像（3本 合体の ごほうび） ----
const golds = new Map(); function golden(r) { if (golds.has(r.key)) return golds.get(r.key); const s = sprite(r.a, r.b, r.c, 1, r.sp.carry ? idx(r.sp.carry) : -1), c = document.createElement('canvas'); c.width = s.width; c.height = s.height; const x = c.getContext('2d'); x.drawImage(s, 0, 0); const q = x.createLinearGradient(0, 0, c.width, c.height); q.addColorStop(0, '#ffdf5a'); q.addColorStop(1, '#ffab00'); x.fillStyle = q; x.globalCompositeOperation = 'color'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'soft-light'; x.fillStyle = '#ffc400'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(s, 0, 0); golds.set(r.key, c); return c; }

// ================= 毎コマ =================
function rays(c1, c2) { box(0, 0, G.W, G.H, c1); g.save(); g.translate(G.W / 2, G.H * .44); g.rotate(time * .25); for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); fill(p => poly(p, [0, 0, -G.H * .13, -G.H * 1.2, G.H * .13, -G.H * 1.2]), c2); } g.restore(); }
// 長い ことばは 画面に 入る 大きさに
const fit = (s, x, y, z, c, w = G.W * .94) => text(s, x, y, Math.min(z, w / ([...s].length + .6)), c);
function drawIntro() {
  rays('#e2503f', '#f47a4c'); const k = lim(introT / .5), cx = G.W / 2, cy = G.H * .45;
  if (k < 1) { const n = R.l.length; R.l.forEach((v, i) => { const a = -Math.PI / 2 + i * TAU / n + (n === 2 ? Math.PI / 2 : 0) + k * k * 5, d = (1 - k * k) * Math.min(G.W, G.H) * .34; self(v, cx + Math.cos(a) * d, cy + Math.sin(a) * d, 125 * G.u); }); }
  else { const q = lim((introT - .5) * 5), s = 230 * G.u * (1 + Math.sin(q * Math.PI) * .3) * q; G.hero(cx, cy, s, { m: 1, r: Math.sin(introT * 14) * .07 }); fit(R.name, cx, cy + 190 * G.u, 46 * G.u, '#ffd23f'); fit(R.l.map(v => GAMES[v].tag).join(' × '), cx, cy + 236 * G.u, 20 * G.u, '#fff'); if (introT < .62) { g.globalAlpha = 1 - (introT - .5) / .12; box(0, 0, G.W, G.H, '#fff'); g.globalAlpha = 1; } }
}
function drawEnd() {
  const cx = G.W / 2, cy = G.H * .42, won = scene === 'result' || (R.c >= 0 && taps >= EGG_TAPS);
  if (R.c >= 0 && !won) { rays('#4aa3e8', '#6cbcf5'); fit('クリア！', cx, G.top + 60 * G.u, 58 * G.u, '#ffd23f'); const y = cy + 20 * G.u - (1 - ease(lim(endT * 2.2))) * G.H * .8, s = 260 * G.u, w = Math.sin(time * 34) * .13 * lim(eggW * 5) + Math.sin(time * 6) * .03;   // まざった ゲームの 卵が ふってくる
    g.save(); g.translate(cx, y); g.rotate(w); g.scale(s / 100, s / 100); const e = ink(p => { p.moveTo(0, -56); p.bezierCurveTo(32, -56, 47, -4, 47, 14); p.bezierCurveTo(47, 42, 27, 56, 0, 56); p.bezierCurveTo(-27, 56, -47, 42, -47, 14); p.bezierCurveTo(-47, -4, -32, -56, 0, -56); }, SKIN[R.c].c, 3); g.save(); g.clip(e); g.save(); SKIN[R.c].pat(); g.restore(); g.restore(); face(SKIN[R.c], 0, 4, 1, taps > 0); for (let i = 0; i < taps; i++) line(['M-44 -14l12 9l7 -13l11 14l9 -12', 'M46 -10l-12 8l-6 -13l-10 13', 'M-4 -55l7 14l-11 8l10 12', 'M-40 30l14 -8l8 12l14 -11l12 12l16 -9'][i % 4], INK, 3); g.restore(); fit('連打で 割れ！', cx, cy + 210 * G.u, 36 * G.u, '#fff'); return; }
  if (R.c >= 0) rays('#8a3fb0', '#a45bcc'); else rays('#ffb02e', '#ffcb45'); const q = ease(lim(endT * 3)), hy = cy - Math.abs(Math.sin(time * 5)) * 24;
  if (R.c >= 0) { put(golden(R), cx, cy + (R.sp.carry ? 46 * G.u : 0), (R.sp.carry ? 185 : 235) * G.u * q, { r: Math.sin(time * 3) * .05 }); for (let i = 0; i < 6; i++) { const a = i * 1.7 + 1, k = (time * .9 + i * .37) % 1; g.save(); g.translate(cx + Math.cos(a) * 120 * G.u, cy + Math.sin(a) * 110 * G.u); g.scale(Math.sin(k * Math.PI), Math.sin(k * Math.PI)); fill(p => poly(p, [0, -20, 5, -5, 20, 0, 5, 5, 0, 20, -5, 5, -20, 0, -5, -5]), '#fff'); g.restore(); } if (scene === 'end') for (const s of [-1, 1]) { g.save(); g.translate(cx + s * endT * 420 * G.u, cy + endT * endT * 700 * G.u); g.rotate(s * endT * 5); ink(p => poly(p, [-60, -50, -30, -20, -6, -46, 20, -18, 58, -48, 50, 30, 0, 62, -50, 30]), SKIN[R.c].c, 4); g.restore(); }   // 割れた からが とんでいく
    fit('ご褒美！', cx, G.top + 46 * G.u, 56 * G.u, '#ffd23f'); fit('金の' + R.name, cx, cy + 160 * G.u, 36 * G.u, '#fff'); }
  else { G.hero(cx, hy, 230 * G.u * q, { m: 1, r: Math.sin(time * 5) * .08 }); fit('できた！', cx, G.top + 52 * G.u, 60 * G.u, '#ffd23f'); fit(R.name, cx, cy + 160 * G.u, 36 * G.u, '#fff'); }
  fit(secs.toFixed(1) + '秒' + (save.f[R.key] >= Math.round(secs * 10) / 10 ? ' 最速！' : `（最速 ${save.f[R.key]}秒）`), cx, cy + 200 * G.u, 22 * G.u, '#fff');
}
function frame(dt) {
  time += dt; G.t = time; if (!['intro', 'play', 'end', 'result'].includes(scene)) return; music(dt);
  if (scene === 'intro') { introT += dt; if (introT > .5 + INTRO_SEC) begin(); }
  if (scene === 'play') { secs += dt; play.tick(dt); if (!G.calm) mixT -= dt; if (mixT < 0) { mixT = rnd(...MIX_EVERY); mixIn(); } for (const o of [...mixers]) { o.t += dt; const out = MOVES[o.m](o); if (out && mixers.includes(o)) mixers.splice(mixers.indexOf(o), 1); } }
  if (scene === 'end') { endT += dt; if (R.c < 0 ? endT > .1 : taps >= EGG_TAPS && endT > .7) { endT = 0; show('result'); } } else if (scene === 'result') endT += dt;
  for (const p of parts) { p.t += dt; if (!p.boom) { p.vy += 800 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } } parts = parts.filter(p => p.t < p.l); shakeT = Math.max(0, shakeT - dt * 40); flash -= dt; sayMainT -= dt; tellT -= dt; eggW -= dt; if (confT > 0 && (scene === 'end' || scene === 'result')) { confT -= dt; G.puff(rnd(0, G.W), rnd(0, G.H * .5), 3); }
  g = ctx; g.setTransform(G.dpr, 0, 0, G.dpr, 0, 0); g.globalAlpha = 1; g.save(); if (shakeT > 0) g.translate(rnd(-shakeT, shakeT) * .5, rnd(-shakeT, shakeT) * .5);
  if (scene === 'intro') drawIntro(); else if (scene === 'play') { play.draw(); for (const o of mixers) { self(o.k, o.x, o.y, 72 * G.u, { r: o.r, f: o.m === 'hop', m: 1 }); if (o.cry && o.x > 0 && o.x < G.W && o.t < 2.5) text(GAMES[o.k].cry, lim(o.x, 70, G.W - 70), o.y - 66 * G.u, 19 * G.u); } } else drawEnd();
  for (const p of parts) { const k = p.t / p.l; if (p.boom) { g.globalAlpha = 1 - k * k; const r = p.r * (.5 + ease(k) * .7); ink(q => { for (let i = 0; i < 24; i++) { const a = i * TAU / 24 + p.x, d = i % 2 ? r * .66 : r; q[i ? 'lineTo' : 'moveTo'](p.x + Math.cos(a) * d, p.y + Math.sin(a) * d); } q.closePath(); }, '#ffb02e', 4); fill(q => el(q, p.x, p.y, r * .48), '#fff6c8'); g.globalAlpha = 1; } else fill(q => el(q, p.x, p.y, p.r * (1 - k)), p.c); }
  if (sayMainT > 0 && scene !== 'result') { const k = lim((G.sd - sayMainT) * 9); fit(sayMain, G.W / 2, scene === 'intro' ? G.H * .16 : G.H * .3, 58 * G.u * (.6 + k * .4), '#fff'); }
  if (scene === 'play' && tellT > 0) { const z = Math.min(34 * G.u, G.W * .9 / ([...tellS].length + 1)), w = z * ([...tellS].length + 1.2), y = G.H * .47; g.globalAlpha = lim(tellT * 4); ink(p => rr(p, G.W / 2 - w / 2, y - z, w, z * 2, z * .7), '#ffd23f', 4); text(tellS, G.W / 2, y, z, INK, null); g.globalAlpha = 1; }
  g.restore(); if (flash > 0) { g.globalAlpha = lim(flash * 4); box(0, 0, G.W, G.H, '#fff'); g.globalAlpha = 1; }
}
$('again').onclick = () => { audioOn(); G.p = 0; begin(); };
$('swap').onclick = () => { audioOn(); fuse(make([...R.l.slice(1), R.l[0]])); };   // だれが と 何をする を いれかえる
$('home').onclick = $('back').onclick = home;
$('mute').onclick = () => { mute = !mute; $('mute').setAttribute('aria-pressed', mute); };

// ================= 合体図鑑 =================
const TOTAL = (() => { let t = 0; for (let k = 2; k <= MAX_MIX; k++) { let c = 1; for (let i = 0; i < k; i++) c = c * (GAMES.length - i) / (i + 1); t += c; } return Math.round(t); })();
$('toBook').onclick = () => { const l = Object.keys(save.f); $('bookCnt').textContent = `${l.length} / ${TOTAL}`; const bx = $('bookBox'); bx.replaceChildren(); if (!l.length) { const p = document.createElement('p'); p.textContent = '合体ゲームをクリアすると、ここに増えるよ'; bx.append(p); }
  for (const k of l) { const r = roles(k.split('-').map(Number)); if (r.l.some(i => !GAMES[i])) continue; const b = document.createElement('button'), c = document.createElement('canvas'); b.type = 'button'; c.width = 190; c.height = 220; const x = c.getContext('2d'); x.drawImage(r.c >= 0 ? golden(r) : sprite(r.a, r.b, r.c, 0, -1), 5, -20, 180, 180 * SHH / SW); if (r.c >= 0) b.className = 'gold'; b.append(c, r.name); b.onclick = () => { audioOn(); fuse(r); }; bx.append(b); }
  show('book'); };
$('bookBack').onclick = home;

addEventListener('resize', size); let before = 0; const loop = t => { const dt = Math.min(.05, (t - before) / 1000 || 0); before = t; frame(dt); requestAnimationFrame(loop); };
home(); requestAnimationFrame(loop); document.fonts && document.fonts.load('20px "Mochiy Pop One"', '合体クリア').catch(() => {});
}
