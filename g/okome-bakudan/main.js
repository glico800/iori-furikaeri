{
// ===== ここを かえると あそびかたが かわる =====
// ---- お米 ----
const WASH = 3600;            // どれだけ 研げば ★3つに なるか（小さいほど かんたん）
const WASH_SEC = 6;           // 研げる 時間（秒）
const WATER_SPEED = .8;       // 水が たまる 速さ
const WATER_OK = [.66, .84];  // この あいだで 止めると ぴったり
const FAN = .2;               // 1回 タッチすると 火が どれだけ 強く なるか
const FIRE_DOWN = .42;        // 火が 弱く なる 速さ
const COOK_SEC = 2.6;         // 火が 強いとき、何秒で 炊けるか
// ---- 爆弾 ----
const FUSE = .3;              // くっついてから 爆発するまで 何秒か
const CLEAR = .3;             // 壁が のこり どれだけに なったら クリアか（.3 = 3わり）
const MONEY = 10;             // 1枚目の 壁の お金。2枚目は 2ばい、3枚目は 3ばい…
// 壁の かたさ。左から 1枚目、2枚目…。数を ふやすと 壁も ふえる
const HARD = [1, 3, 3, 8, 9, 16, 18, 20, 30, 34, 38, 52, 56, 60, 64, 90, 95, 100, 105, 110, 200, 230, 260, 300, 340, 380, 430, 480, 540, 600];
// 爆弾。[名前, ねだん, 強さ, 爆発の 大きさ, 色]。下に いくほど 強い
const BOMBS = [
  ['お米爆弾', 0, 1, 78, '#fffdf4'],
  ['銅のお米爆弾', 10, 2, 82, '#e2894a'],
  ['鉄のお米爆弾', 40, 4, 87, '#bcc8cf'],
  ['金のお米爆弾', 100, 7, 92, '#ffcf33'],
  ['エメラルドお米爆弾', 200, 12, 97, '#36c772'],
  ['ルビーお米爆弾', 350, 20, 103, '#f2465f'],
  ['ダイヤお米爆弾', 550, 34, 110, '#92ecfa'],
  ['ジャークレインボーソード爆弾', 800, 9999, 0, '#2d1a3d'],   // これだけは とくべつ。横 ぜんぶ、SWORD段を いっきに 壊す
];
const SWORD = 5;
// 壁の ざいりょう [しゅるい, 色]。奥に いくほど 右に すすむ
const STUFF = [['wood', '#d9924a'], ['brick', '#c9573a'], ['stone', '#9aa3a6'], ['metal', '#6f8fa8'], ['metal', '#d9a92e'], ['gem', '#57509a'], ['gem', '#33303f']];
// 最後の ギフトボックスの 中身
const GIFTS = ['温泉旅行券', '高級なお肉', 'マッサージチェア', '有給休暇 30日', 'お掃除ロボ', '肩たたき券 100年分'];
const ROWS = 8, COLS = 6, BW = 58, BH = 44, FLOOR = 170;   // 壁の 形

const $ = id => document.getElementById(id), cv = $('cv'), g = cv.getContext('2d'), stage = $('stage');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const { sin, cos, PI, hypot, random, min, max } = Math, TAU = PI * 2;
const rnd = (a, b) => a + random() * (b - a), pick = a => a[random() * a.length | 0], lim = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const INK = '#33241f', RICE = '#fffdf4';

// ================= 音（その場で 作る） =================
let ac, out, noise, mute = false;
function audioOn() {
  try {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    ac = new (window.AudioContext || window.webkitAudioContext)();
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}   // マナーモードでも 鳴るように
    out = ac.createGain(); out.gain.value = .7; out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1;
    loadVoice();
  } catch (e) { ac = null; }
}
function env(node, len, vol, t) { const v = ac.createGain(); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); node.connect(v); v.connect(out); }
function tone(type, f0, f1, len, vol, wait = 0) { if (!ac || mute) return; const t = ac.currentTime + wait, o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); env(o, len, vol, t); o.start(t); o.stop(t + len); }
function hiss(type, f0, f1, len, vol, wait = 0) { if (!ac || mute) return; const t = ac.currentTime + wait, s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = noise; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); s.connect(f); env(f, len, vol, t); s.start(t, random() * .3, len); }
const SND = {   // 名前: [つぎに 鳴らすまでの 時間, 鳴らしかた]
  shaka: [.13, () => hiss('highpass', 2600, 5200, .12, .35)],
  water: [.09, () => { hiss('bandpass', 700, 1300, .13, .4); tone('sine', rnd(380, 700), rnd(700, 1100), .07, .1); }],
  fan: [0, () => hiss('lowpass', 500, 1500, .2, .8)],
  bubble: [.12, () => tone('sine', rnd(200, 330), rnd(400, 600), .08, .2)],
  open: [0, () => { hiss('highpass', 1500, 5000, .7, .5); [784, 988, 1175, 1568].forEach((f, i) => tone('triangle', f, f, .35, .35, i * .08)); }],
  ok: [0, () => { tone('sine', 880, 890, .12, .35); tone('sine', 1320, 1330, .25, .35, .09); }],
  pop: [.03, () => tone('sine', 420, 980, .1, .5)],
  throw: [0, () => tone('triangle', 300, 900, .22, .35)],
  stick: [0, () => { tone('sine', 260, 90, .1, .7); hiss('lowpass', 900, 300, .08, .5); }],
  boom: [0, () => { hiss('lowpass', 2400, 70, .75, 1); tone('sine', 170, 34, .6, 1); tone('square', 90, 30, .2, .25); }],
  coin: [0, () => { tone('square', 988, 988, .08, .16); tone('square', 1319, 1319, .3, .16, .08); }],
  buy: [0, () => [440, 554, 659, 880, 1109].forEach((f, i) => tone('square', f, f * 1.01, .16, .14, i * .055))],
  no: [0, () => tone('square', 190, 150, .16, .15)],
  slash: [0, () => { hiss('highpass', 1200, 8000, .3, .8); tone('sawtooth', 1500, 240, .35, .3); }],
  bite: [0, () => { hiss('bandpass', 1400, 700, .1, .7); tone('triangle', 220, 120, .08, .4); }],
  crash: [.1, () => { hiss('lowpass', 1300, 300, .3, .7); tone('triangle', 190, 70, .16, .5); }],
  win: [0, () => [523, 659, 784, 1047, 1319].forEach((f, i) => { tone('triangle', f, f, .35, .4, i * .1); tone('sine', f * 1.5, f * 1.5, .3, .13, i * .1); })],
};
const last = {}; function snd(n) { const now = performance.now() / 1000; if (now - (last[n] || 0) < SND[n][0]) return; last[n] = now; SND[n][1](); }

// 声（voice.js の MP3）。はじめて さわったときに よみこむ
const voices = {};
function loadVoice() { for (const k in VOICE) { const s = atob(VOICE[k]), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); ac.decodeAudioData(a.buffer, b => voices[k] = b, () => {}); } }
function speak(k) { if (!ac || mute || !voices[k]) return; const s = ac.createBufferSource(), v = ac.createGain(); v.gain.value = 1.4; s.buffer = voices[k]; s.connect(v); v.connect(out); s.start(); }

// ================= 画面の 大きさ。まんなかが (0,0) =================
let W = 1, H = 1, S = 1, dpr = 1;
function size() { W = stage.clientWidth; H = stage.clientHeight; dpr = min(2, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; S = min(W / 380, H / 700, 1.6); stage.style.setProperty('--s', S); }

// ================= あそびの ながれ =================
let scene = 'title', time = 0, stars = 1, shake = 0, flash = 0, bits = [], words = [];
let cook = null, wall = null, gift = null;
// 記録（この ブラウザの 中だけ）: lv=いま 何枚目の 壁か、money=お金、bomb=爆弾、bowls=食べた お米
const KEY = 'iori-okome-bakudan'; let save = { lv: 0, money: 0, bomb: 0, bowls: 0 };
try { const s = JSON.parse(localStorage.getItem(KEY)); for (const k in save) if (Number.isFinite(s[k])) save[k] = s[k]; save.lv = lim(save.lv | 0, 0, HARD.length); save.bomb = lim(save.bomb | 0, 0, BOMBS.length - 1); } catch (e) {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
function ask(t) { const e = $('ask'); e.hidden = !t; e.textContent = t; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }
function button(t, f) { const b = $('next'); b.hidden = !t; b.textContent = t || ''; b.onclick = f || null; }
function go(name) { scene = name; stage.dataset.scene = name; $('title').hidden = name !== 'title'; $('home').hidden = name === 'title'; $('buy').hidden = $('money').hidden = name !== 'wall'; button(); touch = null; bits = []; words = []; shake = flash = 0; }
function say(s, x, y, big = 34, c = '#fff') { words.push({ s, x, y, big, c, a: 0 }); }
function burst(x, y, kind, n, v, c) { for (let i = 0; i < n && bits.length < 420; i++) { const a = rnd(0, TAU), k = rnd(.25, 1) * v; bits.push({ x, y, vx: cos(a) * k, vy: sin(a) * k - v * .35, kind, c, a: 0, life: rnd(.6, 1.2), r: rnd(0, TAU), s: rnd(-8, 8), size: rnd(.7, 1.3) }); } }

// タイトルへ もどる
function home() { go('title'); ask(''); }

// ---- お米を 炊く ----
const STEPS = { wash: 'お米をゴシゴシ研ごう！', water: '押して水を入れて、線で止めて！', fire: '連打で火を強くして！', open: 'ふたをタッチ！', eat: 'いただきまーす！' };
function startCook() { go('cook'); cook = { step: '', p: 0, water: 0, heat: .25, lid: 0, swirl: 0, blow: 0, end: 0, sec: WASH_SEC, bites: 0, said: false }; cookStep('wash'); }
function cookStep(s) { cook.step = s; cook.p = 0; cook.end = 0; if (STEPS[s]) ask(STEPS[s]); }
function stepDone(next, word) { if (cook.end) return; cook.end = .45; cook.next = next; snd('ok'); say(word, 0, -120, 44, '#ffd84a'); touch = null; }
function cookDown() {
  if (cook.end) return;
  if (cook.step === 'fire') { cook.heat = min(1.1, cook.heat + FAN); cook.blow = 1; snd('fan'); burst(0, 235, 'spark', 5, 170); }
  if (cook.step === 'open' && !cook.lid) { cook.lid = .01; snd('open'); flash = .5; burst(0, -20, 'steam', 26, 260); burst(0, -20, 'star', stars * 7, 330); say(['', 'ふっくら！', 'ツヤツヤ！', 'ピッカピカ！'][stars], 0, -170, 50, '#ffd84a'); cook.end = 1; cook.next = 'eat'; }
}
function cookMove(d) { if (cook.step === 'wash' && !cook.end) { cook.p += d / WASH; cook.swirl += d * .012; snd('shaka'); if (random() < .3) burst(touch.x, max(-20, min(40, touch.y)), 'drop', 1, 130); if (cook.p >= 1) washed(); } }
// 研いだ ぶんだけ おいしく なる
function washed() { stars = cook.p >= 1 ? 3 : cook.p >= .5 ? 2 : 1; stepDone('water', ['', 'まあまあ！', 'キレイ！', '研ぎ名人！'][stars]); }
function cookUp() {   // 水は 指を はなした ところで きまる。足りなければ もう一度 入れられる
  if (cook.step !== 'water' || cook.end || cook.water < WATER_OK[0] - .1) return;
  const ok = cook.water >= WATER_OK[0] && cook.water <= WATER_OK[1]; stepDone('fire', ok ? 'ぴったり！' : cook.water > WATER_OK[1] ? 'タプタプ〜' : 'カタめ！');
}
function cookTick(dt) {
  const c = cook; c.blow = max(0, c.blow - dt * 5); if (c.lid) c.lid = min(1, c.lid + dt * 2.2);
  if (c.end) { if ((c.end -= dt) <= 0) cookStep(c.next); return; }
  if (c.step === 'wash' && (c.p > 0 || touch) && (c.sec -= dt) <= 0) washed();
  if (c.step === 'water' && touch) { c.water = min(1, c.water + dt * WATER_SPEED); snd('water'); if (c.water >= 1) cookUp(); }
  if (c.step === 'fire') {
    c.heat = max(.12, c.heat - FIRE_DOWN * dt); c.p += dt / COOK_SEC * lim((c.heat - .1) / .6); if (c.heat > .4) snd('bubble');
    if (random() < dt * 14 * c.heat) burst(rnd(-90, 90), -45, 'steam', 1, 70);
    if (c.p >= 1) { stepDone('open', '炊けた！'); }
  }
  if (c.step === 'eat') {   // 3口 食べて「うまい！」
    c.p += dt; if (c.bites < 3 && c.p > .55 + c.bites * .5) { c.bites++; snd('bite'); burst(0, -40, 'rice', 6, 150); }
    if (!c.said && c.p > 2) { c.said = true; save.bowls++; keep(); speak('umai' + stars); snd('win'); shake = stars / 3; say(['', 'うまい！', 'うまーい！！', 'うんまーい！！！'][stars], 0, -205, 44 + stars * 4, '#ffd84a'); burst(0, -30, 'star', stars * 14, 460); burst(0, -30, 'rice', stars * 14, 460); ask('★'.repeat(stars) + '☆'.repeat(3 - stars) + ' ' + save.bowls + '杯目！'); }
    if (c.said && c.p > 2.7 && $('next').hidden) button('もう一回炊く！', startCook);
  }
}

// ---- 壁を 壊す ----
const stuffAt = n => min(STUFF.length - 1, Math.floor(n * STUFF.length / HARD.length));
function makeWall(n) {   // n枚目（0から）の 壁
  const m = stuffAt(n), b = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) b.push({ r, c, m, hp: HARD[n], max: HARD[n], x: (c - COLS / 2 + .5) * BW, y: FLOOR - (r + .5) * BH, hit: 0 }); return b;
}
function startWall() {
  if (save.lv >= HARD.length) return startGift();
  go('wall'); wall = { b: makeWall(save.lv), back: null, fly: [], stuck: [], fall: [], coins: [], done: false, walk: 0, wait: 0, slash: 0, slashY: 0 }; nextBack(); label(); shop();
}
const nextBack = () => wall.back = save.lv + 1 < HARD.length ? makeWall(save.lv + 1) : null;   // 奥に 見えている つぎの 壁
const label = () => ask(save.lv + 1 < HARD.length ? 'ゴールまで ' + (HARD.length - save.lv) + '枚' : '最後の壁だ！');
function shop() {   // 下の「買う」ボタンと お金
  $('money').textContent = save.money + '円'; const n = BOMBS[save.bomb + 1], b = $('buy'); b.disabled = !n;
  b.classList.toggle('can', !!n && save.money >= n[1]); $('buyName').textContent = n ? n[0] : BOMBS[save.bomb][0]; $('buyCost').textContent = n ? n[1] + '円で買う' : '最強！！'; b.style.setProperty('--full', n ? lim(save.money / n[1]) * 100 + '%' : '100%');
}
function buy() {
  audioOn(); const n = BOMBS[save.bomb + 1]; if (!n) return; if (save.money < n[1]) { snd('no'); $('buy').classList.remove('shake'); void $('buy').offsetWidth; $('buy').classList.add('shake'); return; }
  save.money -= n[1]; save.bomb++; keep(); shop(); words = []; snd('buy'); flash = .4; burst(-140, 255, 'star', 24, 420);
  if (save.bomb === BOMBS.length - 1) { speak('jark'); shake = 1; say('ジャーク', 0, -120, 54, '#c58bff'); say('レインボー', 0, -50, 54, '#ffd84a'); say('ソード爆弾！', 0, 20, 50, '#ff6b6b'); for (const w of words) w.life = 2.4; }
  else { say(n[0], 0, -60, n[0].length > 7 ? 34 : 42, n[4]); }
}
function wallDown(x, y) {
  if (wall.done || wall.fly.length + wall.stuck.length > 5) return; snd('throw');
  wall.fly.push({ x0: -140, y0: 262, x: lim(x, -BW * COLS / 2, BW * COLS / 2), y: lim(y, FLOOR - ROWS * BH, FLOOR - 10), t: 0, k: save.bomb });
}
function explode(b) {
  const B = BOMBS[b.k], sword = b.k === BOMBS.length - 1, R = B[3], hitRow = Math.floor((FLOOR - b.y) / BH), low = lim(hitRow - (SWORD - 1) / 2, 0, ROWS - SWORD); let n = 0;
  snd('boom'); shake = sword ? 1.3 : .75 + b.k * .05; flash = sword ? .55 : .28; burst(b.x, b.y, 'rice', 22, 520); burst(b.x, b.y, 'gem', b.k ? 14 : 0, 460, B[4]); burst(b.x, b.y, 'smoke', 8, 200);
  if (sword) { snd('slash'); wall.slash = 1; wall.slashY = FLOOR - (low + SWORD / 2) * BH; }
  words = words.filter(w => w.life); say(sword ? 'ジャキーン！！' : pick(['ドカーン！', 'ボッカーン！', 'ドッゴーン！', '米ーーッ！']), b.x * .6, b.y - 40, sword ? 48 : 40, sword ? '#e0a6ff' : '#ffd84a');
  for (const k of wall.b) {
    const d = hypot(k.x - b.x, k.y - b.y); if (sword ? k.r < low || k.r >= low + SWORD : d > R) continue;
    k.hp -= sword || d < R * .62 ? B[2] : Math.ceil(B[2] / 2); k.hit = 1; if (k.hp <= 0) { n++; drop(k, (k.x - b.x) * 5, (k.y - b.y) * 4 - 190); }
  }
  wall.b = wall.b.filter(k => k.hp > 0);
  // 下から つながって いない ブロックは、くずれて おちる
  const at = new Map(wall.b.map(k => [k.r * 10 + k.c, k])), ok = new Set(), todo = wall.b.filter(k => k.r === 0);
  while (todo.length) { const k = todo.pop(); if (ok.has(k)) continue; ok.add(k); for (const [r, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const o = k.c + c >= 0 && k.c + c < COLS && at.get((k.r + r) * 10 + k.c + c); if (o) todo.push(o); } }
  const loose = wall.b.filter(k => !ok.has(k)); for (const k of loose) drop(k, rnd(-70, 70), rnd(-60, 20)); wall.b = [...ok];
  if (n + loose.length) snd('crash'); if (loose.length > 5) say('ガラガラ〜！', 0, 60, 36);
  if (wall.b.length <= ROWS * COLS * CLEAR) win();
}
const drop = (k, vx, vy) => wall.fall.push({ ...k, hit: 0, vx, vy, a: 0, s: rnd(-6, 6) });
function win() {
  const yen = MONEY * (save.lv + 1); wall.done = true; wall.wait = .55; for (const k of wall.b) drop(k, rnd(-260, 260), rnd(-380, -80)); wall.b = []; wall.stuck = []; wall.fly = [];
  save.lv++; save.money += yen; keep(); shop(); words = []; snd('coin'); say('+' + yen + '円', 0, -140, 56, '#ffd84a'); burst(0, -20, 'coin', min(40, 8 + save.lv * 2), 480);
}
function wallTick(dt) {
  const w = wall; w.slash = max(0, w.slash - dt * 2.4);
  for (const f of w.fly) if ((f.t += dt * 3.6) >= 1 && !w.done) { snd('stick'); w.stuck.push({ x: f.x, y: f.y, t: 0, k: f.k }); } w.fly = w.fly.filter(f => f.t < 1);
  for (const s of w.stuck) s.t += dt; for (const s of w.stuck.filter(s => s.t >= FUSE)) if (!w.done) { w.stuck = w.stuck.filter(o => o !== s); explode(s); }
  for (const k of w.b) k.hit = max(0, k.hit - dt * 5);
  for (const f of w.fall) { f.vy += 1100 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.a += f.s * dt; } w.fall = w.fall.filter(f => f.y < H / S);
  if (w.done && (w.wait -= dt) <= 0) {   // つぎの 壁へ すすむ
    w.walk += dt * 1.9; if (w.walk >= 1) { if (save.lv >= HARD.length) return startGift(); w.b = w.back; w.walk = 0; w.done = false; nextBack(); label(); }
  }
}

// ---- いちばん 奥の ギフトボックス ----
function startGift() { go('gift'); gift = { n: -1, t: 0 }; ask('ギフトボックスだ！ タッチして開けよう！'); snd('win'); burst(0, 0, 'star', 40, 460); }
function giftDown() {   // 1回 タッチすると 1つ 出てくる
  if (gift.n >= 0 && gift.t < .45 || gift.n >= GIFTS.length - 1) return;
  gift.n++; gift.t = 0; snd(gift.n ? 'open' : 'win'); if (!gift.n) { speak('yatta'); flash = .6; shake = .8; } burst(0, 60, 'star', 22, 480); burst(0, 60, 'coin', 10, 420); ask(GIFTS[gift.n] + '！');
  if (gift.n === GIFTS.length - 1) button('最初から遊ぶ', () => { Object.assign(save, { lv: 0, money: 0, bomb: 0 }); keep(); startWall(); });
}

// ================= 指 =================
let touch = null;
const where = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left - W / 2) / S, (e.clientY - r.top - H / 2) / S]; };
cv.addEventListener('pointerdown', e => { audioOn(); const [x, y] = where(e); touch = { x, y, id: e.pointerId }; try { cv.setPointerCapture(e.pointerId); } catch (_) {} if (scene === 'cook') cookDown(); if (scene === 'wall') wallDown(x, y); if (scene === 'gift') giftDown(); });
cv.addEventListener('pointermove', e => { if (!touch || touch.id !== e.pointerId) return; const [x, y] = where(e), d = hypot(x - touch.x, y - touch.y); touch.x = x; touch.y = y; if (scene === 'cook') cookMove(d); });
const up = e => { if (!touch || touch.id !== e.pointerId) return; touch = null; if (scene === 'cook') cookUp(); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
$('goRice').onclick = () => { audioOn(); snd('ok'); startCook(); };
$('goBomb').onclick = () => { audioOn(); snd('ok'); startWall(); };
$('home').onclick = () => { snd('pop'); home(); };
$('buy').onclick = buy;
$('mute').onclick = e => { mute = !mute; if (out) out.gain.value = mute ? 0 : .7; e.currentTarget.setAttribute('aria-pressed', mute); if (!mute) audioOn(); };

// ================= 絵 =================
const path = (f, fill, line = 4.5) => { g.beginPath(); f(); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.lineWidth = line; g.strokeStyle = INK; g.stroke(); } };
const oval = (x, y, a, b, fill, line) => path(() => g.ellipse(x, y, a, b, 0, 0, TAU), fill, line);
const box = (x, y, w, h, r, fill, line) => path(() => g.roundRect(x, y, w, h, r), fill, line);
const at = (x, y, r, s, f) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); f(); g.restore(); };
const grain = (x, y, r, s = 1, c = RICE) => at(x, y, r, s, () => oval(0, 0, 4.2, 8, c, 1.6));
function face(x, y, s, mood) {   // かお。mood: 0=ニコニコ 1=びっくり
  at(x, y, 0, s, () => { g.fillStyle = INK; for (const d of [-11, 11]) { g.beginPath(); g.ellipse(d, 0, mood ? 4.5 : 3.4, mood ? 5.5 : 4.4, 0, 0, TAU); g.fill(); } path(() => mood ? g.ellipse(0, 11, 4, 5, 0, 0, TAU) : g.arc(0, 5, 6, .2, PI - .2), mood ? '#a83226' : null, 2.6); g.fillStyle = 'rgba(232,96,80,.5)'; for (const d of [-20, 20]) { g.beginPath(); g.ellipse(d, 7, 5, 3.4, 0, 0, TAU); g.fill(); } });
}
const RAIN = ['#ff4b4b', '#ff9a2e', '#ffe14a', '#4fd86a', '#48b4ff', '#a06bff'];
const body = () => { g.moveTo(-10, -34); g.quadraticCurveTo(0, -42, 10, -34); g.lineTo(38, 14); g.quadraticCurveTo(42, 30, 26, 31); g.lineTo(-26, 31); g.quadraticCurveTo(-42, 30, -38, 14); g.closePath(); };
function bomb(x, y, s, r = 0, mood = 0, lit = 0, k = 0) {   // おにぎり爆弾。k = BOMBS の 何番目か
  const jark = k === BOMBS.length - 1;
  at(x, y, r, s, () => {
    if (jark) {   // やみの オーラと、ささった 剣と、つの
      at(0, 0, time * 1.5, 1 + sin(time * 12) * .05, () => path(() => { for (let i = 0; i < 24; i++) { const a = i * PI / 12, q = i % 2 ? 46 : 66; g.lineTo(cos(a) * q, sin(a) * q); } g.closePath(); }, '#7a2fc0', 3));
      at(6, -6, .7, 1, () => { path(() => { g.moveTo(-8, -20); g.lineTo(-8, -92); g.lineTo(0, -108); g.lineTo(8, -92); g.lineTo(8, -20); g.closePath(); }, RAIN[(time * 9 | 0) % 6], 4); path(() => { g.moveTo(0, -30); g.lineTo(0, -88); }, null, 2.5); path(() => { g.moveTo(-8, 40); g.lineTo(-8, 62); g.lineTo(8, 62); g.lineTo(8, 40); }, '#6b3fa0', 4); box(-24, 34, 48, 11, 5, '#ffcf33', 4); });
      for (const d of [-1, 1]) path(() => { g.moveTo(d * 12, -30); g.quadraticCurveTo(d * 36, -34, d * 34, -58); g.quadraticCurveTo(d * 50, -26, d * 23, -10); g.closePath(); }, '#d8314a', 4);
    } else {
      path(() => { g.moveTo(4, -34); g.quadraticCurveTo(10, -52, 24, -48); }, null, 5);
      if (lit) for (let i = 0; i < 6; i++) { const a = i * PI / 3 + time * 9; path(() => { g.moveTo(24 + cos(a) * 4, -48 + sin(a) * 4); g.lineTo(24 + cos(a) * 13, -48 + sin(a) * 13); }, null, 0); g.strokeStyle = i % 2 ? '#ffd84a' : '#ff7a2a'; g.lineWidth = 4; g.stroke(); }
    }
    path(body, BOMBS[k][4]);
    if (k) {   // 鉱石の カットと ひかり
      g.save(); g.beginPath(); body(); g.clip();
      if (jark) RAIN.forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(-60 + i * 9, 40); g.lineTo(-10 + i * 9, -50); g.lineTo(-1 + i * 9, -50); g.lineTo(-51 + i * 9, 40); g.fill(); });
      else { g.fillStyle = 'rgba(255,255,255,.42)'; g.beginPath(); g.moveTo(-10, -44); g.lineTo(8, -44); g.lineTo(-24, 36); g.lineTo(-46, 36); g.fill(); g.fillStyle = 'rgba(40,20,40,.16)'; g.beginPath(); g.moveTo(12, -40); g.lineTo(50, 34); g.lineTo(20, 34); g.fill(); const q = (time * 90 + x) % 260 - 130; g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.moveTo(q, -50); g.lineTo(q + 9, -50); g.lineTo(q - 21, 40); g.lineTo(q - 30, 40); g.fill(); }
      g.restore(); path(body, null);
    }
    path(() => { g.moveTo(-17, 31); g.lineTo(-17, 13); g.lineTo(17, 13); g.lineTo(17, 31); g.closePath(); }, '#24382f', 3.5);
    if (jark) { for (const d of [-1, 1]) path(() => { g.moveTo(d * 5, -6); g.lineTo(d * 21, -15); g.quadraticCurveTo(d * 20, 0, d * 10, 0); g.closePath(); }, '#fff24a', 2.5); path(() => { g.moveTo(-11, 5); g.lineTo(-5, 10); g.lineTo(0, 5); g.lineTo(5, 10); g.lineTo(11, 5); }, null, 3); }
    else face(0, -7, .9, mood);
  });
}
function brick(k) {
  const x = -BW / 2, y = -BH / 2, [kind, col] = STUFF[k.m]; box(x + 1, y + 1, BW - 2, BH - 2, kind === 'gem' ? 3 : 7, k.hit > .4 ? '#fff' : col, 3.5);
  g.fillStyle = 'rgba(255,255,255,.32)';
  if (kind === 'gem') { for (const p of [[x + 5, y + 5, 4, y + 5, -9, 2], [6, 17, 22, 17, 22, -4]]) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.lineTo(p[4], p[5]); g.fill(); } }
  else g.fillRect(x + 7, y + 6, BW - 14, 5);
  if (kind === 'wood') path(() => { g.moveTo(x + 9, 2); g.lineTo(-x - 16, 2); g.moveTo(x + 18, 11); g.lineTo(-x - 8, 11); }, null, 2.2);
  if (kind === 'metal') { g.fillStyle = INK; for (const a of [-21, 21]) for (const b of [-12, 13]) { g.beginPath(); g.arc(a, b, 2.6, 0, TAU); g.fill(); } }
  const h = k.hp / k.max; if (h < 1) path(() => { g.moveTo(-6, y + 4); g.lineTo(4, -5); g.lineTo(-7, 5); g.lineTo(5, -y - 4); if (h < .6) { g.moveTo(4, -5); g.lineTo(22, -11); g.moveTo(-7, 5); g.lineTo(-23, 12); } }, null, 3);
}
const wide = () => W / S / 2 + 20, tall = () => H / S / 2 + 20;
function kitchen() {   // 土間の 台所
  const w = wide(), h = tall(); g.fillStyle = '#e9a13b'; g.fillRect(-w, -h, w * 2, h * 2); g.fillStyle = '#d98a2b'; for (let x = -Math.ceil(w / 76) * 76; x < w; x += 76) g.fillRect(x, -h, 38, h + 130);
  box(-w - 9, -h + 86, w * 2 + 18, 26, 0, '#8a4a28');  // はり
  for (const [x, c] of [[-155, '#d8432b'], [155, '#6d8b3c']]) { path(() => { g.moveTo(x, -h + 112); g.lineTo(x, -h + 136); }, null, 3); c === '#6d8b3c' ? oval(x, -h + 152, 13, 18, c, 3.5) : box(x - 15, -h + 134, 30, 42, 8, c, 3.5); }
  g.fillStyle = '#7a4630'; g.fillRect(-w, 130, w * 2, h); path(() => { g.moveTo(-w, 130); g.lineTo(w, 130); }, null, 5);
}
function fire(x, y, k) { for (const [s, c] of [[1, '#e8452a'], [.68, '#ff9a2e'], [.36, '#ffe36b']]) { const h = (34 + 92 * k) * s, w = (26 + 24 * k) * s, a = sin(time * 13 + x) * 8 * s; path(() => { g.moveTo(x - w, y); g.quadraticCurveTo(x - w * 1.15, y - h * .55, x + a, y - h); g.quadraticCurveTo(x + w * 1.15, y - h * .5, x + w, y); g.closePath(); }, c, s === 1 ? 4 : 0); } }
function pot(c) {   // かまど と お釜
  const cooking = c.step === 'fire', jig = cooking && c.heat > .5 ? sin(time * 42) * 2.5 * c.heat : 0;
  box(-165, 96, 330, 220, 26, '#a33d28', 5); box(-165, 96, 330, 30, 14, '#c4553a', 5);
  path(() => { g.moveTo(-68, 270); g.lineTo(-68, 210); g.arc(0, 210, 68, PI, 0); g.lineTo(68, 270); g.closePath(); }, '#2a1a17', 5);
  if (c.step === 'fire' || c.step === 'open') { g.save(); g.beginPath(); g.rect(-66, 130, 132, 140); g.clip(); const k = c.step === 'open' ? .1 : c.heat; fire(-34, 270, k * .75); fire(34, 270, k * .75); fire(0, 270, k); g.restore(); }
  at(0, 262, 0, 1, () => { for (const [x, r] of [[-22, .15], [22, -.15]]) at(x, 8, r, 1, () => box(-40, -8, 80, 16, 8, '#8a5a34', 4)); });
  g.save(); g.translate(jig, 0);
  // お釜（まえが 半分 すけて いて、中が 見える）
  path(() => { g.moveTo(-126, 0); g.quadraticCurveTo(-130, 128, -56, 134); g.lineTo(56, 134); g.quadraticCurveTo(130, 128, 126, 0); g.closePath(); }, '#4a4f54', 5);
  const inner = () => { g.moveTo(-110, 0); g.quadraticCurveTo(-112, 112, -50, 118); g.lineTo(50, 118); g.quadraticCurveTo(112, 112, 110, 0); g.closePath(); };
  path(inner, '#20262a', 0); g.save(); g.beginPath(); inner(); g.clip();
  const done = c.step === 'open', top = done ? 20 : 62;
  g.fillStyle = done ? RICE : '#efe3c4'; g.beginPath(); g.moveTo(-120, 130); g.lineTo(-120, top + 8); for (let x = -120; x <= 120; x += 12) g.lineTo(x, top + 4 + sin(x * .09 + c.swirl * 3) * 4 - cos(x / 80) * 6); g.lineTo(120, 130); g.fill();
  for (let i = 0; i < 46; i++) { const a = i * 2.4 + c.swirl, r = 12 + i * 2.1; grain(cos(a) * r, top + 32 + sin(a) * r * .3 + (i % 3) * 7, i * 1.7 + c.swirl, 1, done ? '#fff' : '#fff6dc'); }
  const wy = c.step === 'wash' ? 50 : 104 - c.water * 96;
  if (!done && (c.step === 'wash' || c.water)) { g.fillStyle = c.step === 'wash' ? `rgba(225,232,230,${.75 - c.p * .4})` : 'rgba(110,190,225,.5)'; g.beginPath(); g.moveTo(-120, 130); for (let x = -120; x <= 120; x += 10) g.lineTo(x, wy + sin(x * .07 + time * 6) * (cooking ? 2 + c.heat * 5 : 2.5)); g.lineTo(120, 130); g.fill(); }
  if (cooking) for (let i = 0; i < 9; i++) { const q = (time * (.6 + c.heat) + i * .37) % 1; oval((i * 47) % 190 - 95, mix(110, wy, q), 3 + i % 3 * 2, 3 + i % 3 * 2, 'rgba(255,255,255,.75)', 0); }
  g.restore(); path(inner, null, 4);
  if (c.step === 'water') { const a = 104 - WATER_OK[1] * 96, b = 104 - WATER_OK[0] * 96; g.fillStyle = 'rgba(255,216,74,.75)'; g.fillRect(-108, a, 216, b - a); path(() => { g.moveTo(-108, (a + b) / 2); g.lineTo(108, (a + b) / 2); }, null, 0); g.strokeStyle = '#d8432b'; g.lineWidth = 4; g.setLineDash([12, 8]); g.stroke(); g.setLineDash([]); }
  box(-152, 72, 304, 22, 11, '#5d646a', 5);          // つば
  if (done) { path(() => { g.moveTo(-108, 4); g.quadraticCurveTo(0, -74, 108, 4); g.closePath(); }, RICE); for (let i = 0; i < 26; i++) { const x = (i * 53) % 176 - 88, m = 1 - (x / 108) ** 2; grain(x, -4 - (i % 4) * 8.5 * m, i * 1.9); } }
  if (done || cooking) { const u = c.lid ? 1 - (1 - c.lid) ** 3 : 0, hop = cooking ? max(0, sin(time * 30)) * 7 * lim(c.heat - .3) : sin(time * 9) * 2; at(u * 330, -4 - hop - sin(u * PI) * 190 - u * 40, u * 2.4 + jig * .01, 1, () => { box(-128, -20, 256, 24, 8, '#c98b4c', 5); for (const x of [-68, 44]) box(x, -42, 24, 26, 5, '#a86c35', 4.5); }); }
  g.restore();
  if (c.step === 'water') { const p = touch && !c.end; at(112, -132, p ? -.75 : -.1, 1, () => { path(() => { g.moveTo(-32, -34); g.lineTo(32, -34); g.lineTo(26, 38); g.lineTo(-26, 38); g.closePath(); }, '#d9a05c'); path(() => { g.moveTo(-31, -14); g.lineTo(31, -14); g.moveTo(-28, 20); g.lineTo(28, 20); }, null, 3.5); }); if (p) { path(() => { g.moveTo(58, -132); g.quadraticCurveTo(34, -110, 30, wy); g.lineTo(52, wy); g.quadraticCurveTo(54, -96, 76, -122); g.closePath(); }, '#7cc7e6', 4); } }
  if (c.step === 'wash') { const x = touch ? lim(touch.x, -84, 84) : sin(time * 4) * 60, y = touch ? lim(touch.y, 0, 46) : 22; at(x, y, sin(c.swirl) * .15, 1, () => { box(-17, -150, 34, 120, 14, '#fffaf0'); for (let i = 0; i < 4; i++) box(-25 + i * 12.5, -16, 13, 40, 6.5, '#f3bd90', 3.5); box(-26, -44, 52, 44, 18, '#f3bd90'); }); }
  if (cooking) at(118 - c.blow * 22, 232, -.3 - c.blow * .5, 1, () => { box(-5, 14, 10, 54, 5, '#c98b4c', 4); path(() => { g.arc(0, 0, 40, .75 * PI, 2.25 * PI); g.closePath(); }, '#f6d469'); g.fillStyle = '#d8432b'; g.beginPath(); g.arc(0, -8, 14, 0, TAU); g.fill(); });
  if (['wash', 'fire'].includes(c.step)) { box(-120, -232, 240, 28, 14, '#fffaf0', 4); if (c.step === 'wash') { const n = Math.ceil(c.sec); at(0, -178, 0, 1, () => { g.font = '40px "Mochiy Pop One",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 9; g.strokeStyle = INK; g.strokeText(n, 0, 0); g.fillStyle = n < 3 ? '#ff6b5a' : '#fff'; g.fillText(n, 0, 0); }); } if (c.p > .02) box(-116, -228, 232 * lim(c.p, .09), 20, 10, c.step === 'wash' ? '#5db7dc' : '#f0a02c', 0); if (c.step === 'wash') for (const [x, q] of [[0, .5], [112, 1]]) star(x, -218, 1.25, c.p >= q ? '#ffd84a' : '#d8cdbb'); }
}
function star(x, y, s, c) { at(x, y, 0, s, () => path(() => { for (let i = 0; i < 10; i++) { const a = i * PI / 5, r = i % 2 ? 6 : 14; g.lineTo(sin(a) * r, -cos(a) * r); } g.closePath(); }, c, 2.5)); }
function rays(y, c1, c2, sp = .12) { const w = wide(), h = tall(); g.fillStyle = c1; g.fillRect(-w, -h, w * 2, h * 2); at(0, y, calm ? 0 : time * sp, 1, () => { g.fillStyle = c2; for (let i = 0; i < 16; i++) { g.rotate(TAU / 16); g.beginPath(); g.moveTo(0, 0); g.lineTo(-90, -1200); g.lineTo(90, -1200); g.fill(); } }); }
function eater(c) {   // くいしんぼうの クマさん
  rays(-20, stars === 3 ? '#ffb52e' : '#f2a65a', stars === 3 ? '#ffd561' : '#f6bb7a', c.said ? .5 : .1); const w = wide(), h = tall();
  const q = c.p > .3 && c.bites < 3 ? (c.p - .05) % .5 / .5 : 1, open = c.said ? 1 : c.bites < 3 ? lim(1 - q * 1.5) : 0, jump = c.said ? Math.abs(sin(time * 9)) * 9 * stars : 0, chew = !c.said && c.bites ? sin(time * 26) * 3 : 0;
  g.fillStyle = '#b5432c'; g.fillRect(-w, 200, w * 2, h); path(() => { g.moveTo(-w, 200); g.lineTo(w, 200); }, null, 5);
  g.save(); g.translate(0, -jump);
  box(-92, 60, 184, 150, 60, '#9a6238', 5); oval(0, 150, 56, 52, '#e9c796', 0);
  for (const d of [-1, 1]) { oval(d * 88, -132, 30, 30, '#9a6238', 5); oval(d * 88, -132, 14, 14, '#e9a08a', 0); }
  oval(0, -46, 128, 112, '#9a6238', 5); oval(0, 0 + chew * .4, 66, 48, '#f0d3a4', 4.5);
  for (const d of [-1, 1]) { if (c.said) { if (stars > 1) star(d * 52, -72, 1.7, '#ffe36b'); else path(() => g.arc(d * 50, -66, 13, PI, 0), null, 6); } else { g.fillStyle = INK; g.beginPath(); g.ellipse(d * 48, -70, 9, 12, 0, 0, TAU); g.fill(); } g.fillStyle = 'rgba(232,96,80,.55)'; g.beginPath(); g.ellipse(d * 92, -28, 18, 13, 0, 0, TAU); g.fill(); }
  oval(0, -28, 17, 11, INK, 0);
  if (open > .1) { oval(0, 14, 26 + open * 12, 5 + open * 25, '#8e2430', 4.5); g.save(); g.beginPath(); g.ellipse(0, 14, 26 + open * 12, 5 + open * 25, 0, 0, TAU); g.clip(); oval(0, 38, 24, 14, '#f0798a', 0); g.restore(); } else path(() => { g.moveTo(-24, 8); g.quadraticCurveTo(-12, 22 + chew, 0, 8); g.quadraticCurveTo(12, 22 + chew, 24, 8); }, null, 5);
  if (c.bites && !c.said) for (const d of [-1, 1]) grain(d * 40, 24, d, 1.4);
  // おちゃわん
  const left = 1 - c.bites * .3; at(-34, 128, c.said ? -.15 : 0, 1, () => { path(() => { g.moveTo(-52, 0); g.quadraticCurveTo(-46, -78 * left, 0, -78 * left); g.quadraticCurveTo(46, -78 * left, 52, 0); g.closePath(); }, RICE); for (let i = 0; i < 12; i++) { const x = (i * 29) % 72 - 36; grain(x, -8 - (i % 3) * 14 * left, i * 2); } if (stars > 1) for (let i = 0; i < stars; i++) star(-30 + i * 30, -56 * left - 10 + sin(time * 6 + i) * 4, .7, '#ffe36b'); path(() => { g.moveTo(-64, -4); g.quadraticCurveTo(-54, 56, -22, 60); g.lineTo(22, 60); g.quadraticCurveTo(54, 56, 64, -4); g.closePath(); }, '#2f6fa3'); });
  oval(-100, 146, 26, 24, '#9a6238', 5);
  const lift = c.said ? 0 : 1 - Math.abs(q * 2 - 1), hx = mix(76, 40, lift), hy = mix(c.said ? 40 : 120, 40, lift);   // はし
  for (const d of [-5, 5]) path(() => { g.moveTo(hx + 22, hy + 34 + d); g.lineTo(hx - 46, hy - 14 + d); }, null, 9), path(() => { g.moveTo(hx + 22, hy + 34 + d); g.lineTo(hx - 46, hy - 14 + d); }, null, 0), g.strokeStyle = '#d8432b', g.lineWidth = 4, g.stroke();
  if (!c.said && c.bites < 3 && lift > .15) { oval(hx - 48, hy - 20, 19, 15, RICE, 4); grain(hx - 52, hy - 22, 1); grain(hx - 42, hy - 18, 2); }
  oval(hx + 26, hy + 36, 27, 25, '#9a6238', 5);
  g.restore();
}
const CAVE = ['#8d5a3c', '#8a4638', '#6d6f7c', '#4f6b85', '#94703a', '#5b4b8f', '#4a2f5e'];
function cave(n) {   // 奥に つづく トンネル
  const w = wide(), h = tall(), c = CAVE[stuffAt(min(n, HARD.length - 1))]; g.fillStyle = c; g.fillRect(-w, -h, w * 2, h * 2);
  g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.moveTo(-w, -h); g.lineTo(-125, -122); g.lineTo(125, -122); g.lineTo(w, -h); g.fill();
  g.fillStyle = 'rgba(255,240,210,.14)'; g.beginPath(); g.moveTo(-w, h); g.lineTo(-125, 112); g.lineTo(125, 112); g.lineTo(w, h); g.fill();
  g.fillStyle = 'rgba(20,8,20,.62)'; g.fillRect(-125, -122, 250, 234);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) path(() => { g.moveTo(a * w, b * h); g.lineTo(a * 125, b < 0 ? -122 : 112); }, null, 4);
}
function present(open) {   // ギフトボックス
  box(-104, -40, 208, 150, 10, '#d8304a', 5); g.fillStyle = '#ffd23f'; g.fillRect(-20, -40, 40, 148); path(() => { g.moveTo(-20, -38); g.lineTo(-20, 108); g.moveTo(20, -38); g.lineTo(20, 108); }, null, 4);
  at(open ? 150 : 0, open ? 60 : -62, open ? .9 : 0, 1, () => { for (const d of [-1, 1]) path(() => { g.moveTo(0, -22); g.quadraticCurveTo(d * 30, -84, d * 72, -58); g.quadraticCurveTo(d * 78, -20, 0, -22); g.closePath(); }, '#ffd23f', 5); box(-118, -24, 236, 48, 10, '#f04a62', 5); box(-22, -24, 44, 48, 0, '#ffd23f', 4); oval(0, -24, 17, 14, '#ffd23f', 5); });
}
function wallScene() {
  const w = wall, z = w.walk * w.walk * (3 - 2 * w.walk), far = .66; cave(save.lv - (w.done ? 1 : 0));
  // 奥に 見えている つぎの 壁（なければ ギフトボックス）。すすむと 大きく なる
  at(0, FLOOR - (FLOOR + 5) * (1 - z) * (1 - far) * .97, 0, mix(far, 1, z), () => { g.translate(0, -FLOOR); if (w.back) for (const k of w.back) at(k.x, k.y, 0, 1, () => brick(k)); else at(0, 58, 0, 1.1, () => present(false)); });
  if (w.back && z < 1) { g.globalAlpha = .38 * (1 - z); g.fillStyle = '#1a0a14'; const q = mix(far, 1, z), fy = FLOOR - (FLOOR + 5) * (1 - z) * (1 - far) * .97; g.fillRect(-175 * q, fy - ROWS * BH * q, 350 * q, ROWS * BH * q); g.globalAlpha = 1; }
  for (const k of w.b) at(k.x + (k.hit ? sin(time * 60) * 3 * k.hit : 0), k.y, 0, 1, () => brick(k));
  for (const s of w.stuck) bomb(s.x, s.y, .72 + (s.t / FUSE) * .3 + sin(time * 50) * .04, 0, 1, 1, s.k);
  for (const f of w.fall) at(f.x, f.y, f.a, 1, () => brick(f));
  if (w.slash) { const q = 1 - w.slash; RAIN.forEach((c, i) => { g.globalAlpha = w.slash; g.fillStyle = c; const y = w.slashY + (i - 2.5) * 34, l = wide(); g.beginPath(); g.moveTo(-l, y + 40); g.lineTo(mix(-l, l * 1.6, lim(q * 3)), y - 30); g.lineTo(-l, y + 62); g.fill(); }); g.globalAlpha = 1; }
  for (const f of w.fly) bomb(mix(f.x0, f.x, f.t), mix(f.y0, f.y, f.t) - sin(f.t * PI) * 90, mix(1, .72, f.t), f.t * TAU, 0, 1, f.k);
  bomb(-140, 262 + sin(time * 5) * 3, save.bomb === BOMBS.length - 1 ? .62 : 1, sin(time * 3) * .06, 0, 1, save.bomb);   // いまの 爆弾
}
// 大人が よろこぶ もの
function treasure(i) {
  const ticket = (c, a, b) => { box(-118, -56, 236, 112, 10, c, 5); box(-106, -44, 212, 88, 6, '#fffaf0', 3); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '32px "Mochiy Pop One",sans-serif'; g.fillText(a, 0, -14); g.font = '20px "Mochiy Pop One",sans-serif'; g.fillStyle = '#c23a25'; g.fillText(b, 0, 24); };
  if (i === 0) { ticket('#2f8fb5', '温泉旅行券', '泊まりほうだい'); for (const d of [-20, 0, 20]) path(() => { g.moveTo(d, -66); g.quadraticCurveTo(d - 13, -80, d, -92); g.quadraticCurveTo(d + 13, -104, d, -118); }, null, 6); }
  if (i === 1) { box(-120, 18, 240, 34, 14, '#5a3a28', 5); path(() => { g.moveTo(-94, -4); g.bezierCurveTo(-108, -84, -10, -92, 40, -74); g.bezierCurveTo(112, -62, 112, 18, 50, 28); g.bezierCurveTo(-10, 38, -82, 40, -94, -4); g.closePath(); }, '#fff0dc'); path(() => { g.moveTo(-74, -8); g.bezierCurveTo(-82, -66, -8, -72, 36, -56); g.bezierCurveTo(86, -46, 88, 6, 42, 12); g.bezierCurveTo(-8, 20, -66, 20, -74, -8); g.closePath(); }, '#d8374a', 3); path(() => { for (const [a, b] of [[-50, -26], [-14, -44], [22, -30], [50, -22], [-24, -4], [16, -2]]) { g.moveTo(a - 13, b + 6); g.quadraticCurveTo(a, b - 8, a + 14, b + 3); } }, null, 0); g.strokeStyle = '#ffe3dc'; g.lineWidth = 5; g.stroke(); }
  if (i === 2) {   // 前から 見た いす
    box(-58, -118, 116, 140, 34, '#6b3f2a', 5); box(-38, -106, 76, 38, 18, '#f3e3c8', 4); for (const d of [-1, 1]) oval(d * 20, -36, 13, 13, '#c98b5c', 4);
    box(-60, 2, 120, 38, 14, '#8a5638', 5); box(-46, 40, 92, 42, 14, '#6b3f2a', 5); for (const d of [-1, 1]) box(d * 73 - 19, -26, 38, 84, 17, '#4a2a1c', 5);
    const b = sin(time * 40) * 3; for (const d of [-1, 1]) for (const y of [-104, -66]) path(() => { g.moveTo(d * 76 + b, y); g.lineTo(d * 88 + b, y + 8); g.lineTo(d * 76 + b, y + 16); g.lineTo(d * 88 + b, y + 24); }, null, 5);
  }
  if (i === 3) ticket('#4a9a55', '有給休暇', '30日ぶん！');
  if (i === 4) { oval(0, 22, 108, 40, '#4b545c', 5); oval(0, 6, 108, 40, '#e8edf0', 5); oval(0, -2, 34, 12, '#48b4ff', 4); face(0, 26, 1.1, 0); star(-104, -44, 1.1, '#fff'); star(96, -52, .8, '#fff'); star(122, -18, .6, '#fff'); }
  if (i === 5) ticket('#d8803a', '肩たたき券', '100年ぶん！');
}
function giftScene() {
  const q = gift; rays(40, '#f08a24', '#ffc83d', .25); at(0, 150 - (q.n < 0 ? Math.abs(sin(time * 6)) * 14 : 0), q.n < 0 ? sin(time * 24) * .025 : 0, 1.15, () => present(q.n >= 0));
  if (q.n >= 0) { const p = lim(q.t * 3.2), e = 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2; for (let i = 0; i < q.n; i++) at((i - (GIFTS.length - 2) / 2) * 68, -232 + sin(time * 3 + i) * 3, 0, .25, () => treasure(i)); at(0, mix(90, -76 + sin(time * 3) * 6, e), sin(time * 2) * .04, max(.01, e) * 1.2, () => treasure(q.n)); }
}
function parts(dt) {
  for (const b of bits) { b.a += dt / b.life; b.vy += (b.kind === 'steam' || b.kind === 'smoke' ? -120 : 780) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.s * dt; } bits = bits.filter(b => b.a < 1);
  for (const b of bits) {
    if (b.kind === 'rice') grain(b.x, b.y, b.r, b.size * 1.25);
    else if (b.kind === 'steam' || b.kind === 'smoke') { g.globalAlpha = (1 - b.a) * .75; oval(b.x, b.y, 14 + b.a * 30, 14 + b.a * 30, b.kind === 'steam' ? '#fff' : '#f6d9a8', 0); g.globalAlpha = 1; }
    else if (b.kind === 'star') star(b.x, b.y, b.size * (1 - b.a * .5), '#ffd84a');
    else if (b.kind === 'coin') at(b.x, b.y, 0, b.size, () => { oval(0, 0, 13 * Math.abs(cos(b.r)) + 2, 14, '#ffcf33', 3); });
    else if (b.kind === 'gem') at(b.x, b.y, b.r, b.size, () => path(() => { g.moveTo(0, -11); g.lineTo(8, 0); g.lineTo(0, 11); g.lineTo(-8, 0); g.closePath(); }, b.c === '#2d1a3d' ? RAIN[b.size * 50 % 6 | 0] : b.c, 2.5));
    else oval(b.x, b.y, 4 * b.size, 4 * b.size, b.kind === 'drop' ? '#bfe5f2' : '#ffb02e', 1.5);
  }
  for (const w of words) w.a += dt * 1.15 / (w.life || 1); words = words.filter(w => w.a < 1);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  for (const w of words) at(lim(w.x, -40, 40), w.y - w.a * 34, -.05, min(1, w.a * 9) * (1 + max(0, .2 - w.a)), () => { g.globalAlpha = min(1, (1 - w.a) * 4); g.font = `${min(w.big, 330 / w.s.length)}px "Mochiy Pop One",sans-serif`; g.lineWidth = 11; g.strokeStyle = INK; g.strokeText(w.s, 0, 0); g.fillStyle = w.c; g.fillText(w.s, 0, 0); g.globalAlpha = 1; });
}
function titleScene() {
  rays(20, '#e8562f', '#f5a92f'); for (let i = 0; i < 34; i++) { const a = i * 2.4, r = 130 + (i * 37) % 210; grain(cos(a) * r, 20 + sin(a) * r, a * 2 + time * .4, 1.7); }
  for (const [x, y, r, m] of [[-132, 80, -.25, 1], [136, 86, .3, 0], [-142, -50, .5, 2], [146, -40, -.4, 5]]) at(x, y, r, 1, () => brick({ m, hp: 1, max: 1, hit: 0 }));
  bomb(0, 20 + (calm ? 0 : sin(time * 4) * 8), 2.3, sin(time * 3) * .05, 0, 1);
}
let before = 0;
function frame(now) {
  const dt = min(.04, (now - before) / 1000 || 0); before = now; time += dt; if (scene === 'cook') cookTick(dt); if (scene === 'wall') wallTick(dt); if (scene === 'gift') gift.t += dt;
  shake = max(0, shake - dt * 3.2); flash = max(0, flash - dt * 2); const q = calm ? 0 : shake * shake * 13;
  g.setTransform(dpr * S, 0, 0, dpr * S, dpr * (W / 2 + rnd(-q, q)), dpr * (H / 2 + rnd(-q, q))); g.lineJoin = g.lineCap = 'round';
  if (scene === 'title') titleScene(); else if (scene === 'cook') { if (cook.step === 'eat') eater(cook); else { kitchen(); pot(cook); } } else if (scene === 'gift') giftScene(); else wallScene();
  parts(dt); if (flash && !calm) { g.globalAlpha = flash; g.fillStyle = '#fff8dc'; g.fillRect(-wide(), -tall(), wide() * 2, tall() * 2); g.globalAlpha = 1; }
  requestAnimationFrame(frame);
}
new ResizeObserver(size).observe(stage); size(); requestAnimationFrame(frame);
}
