{
// ===== ここを かえると あそびかたが かわる =====
const ROUND = 5;          // 1回は なん問か
const CHOICES = 2;        // なん個の 中から 国を えらぶか
const COLORS = 4;         // 色ぬりで、なん色の 中から えらぶか
const PAINT_IN = 1;       // 1回の 中に、色ぬりを なん問 まぜるか
const GIFT_EVERY = 10;    // なん問 正解したら プレゼントか
const NEXT_WAIT = 1.1;    // 正解してから つぎの 問題まで 何秒か
const EASY_LEVEL = 3;     // この レベルまでは、にていない 国旗と くらべる
const TWIN_LEVEL = 10;    // この レベルからは、にている 国旗が よく 出る
const TWIN = .7;          // にている 国旗が 出る わりあい（1で いつも）
const KIRA = 70;          // 正解した とき ふってくる キラキラの 数
const WAVE = 1;           // 旗の ゆれかた（0で とまる）
const SKY = [             // 空の 色（上、下、雲）。レベル5つごとに かわる
  ['#6fc3ec', '#c9ecf8', '#ffffff'], ['#4fb0e8', '#ffe7a8', '#ffffff'],
  ['#f58b6c', '#ffd9a0', '#ffe9cf'], ['#26356e', '#6a6fb5', '#8d92cf'],
];
// 色ぬりの 絵の具（名前、色、文字の 色）
const INK = {
  赤: ['#e8252f', '#fff'], えんじ: ['#8a1c3a', '#fff'], オレンジ: ['#ff8a1f', '#1d2b4f'], 黄: ['#ffd21f', '#1d2b4f'], 金: ['#e6b422', '#1d2b4f'],
  緑: ['#0f8f4a', '#fff'], 水色: ['#6cc5f2', '#1d2b4f'], 青: ['#1546ad', '#fff'], 白: ['#ffffff', '#1d2b4f'], 黒: ['#161616', '#fff'],
};
// まぎらわしい 色。いっしょには 出さない
const CLOSE = { 赤: 'えんじ', えんじ: '赤オレンジ', オレンジ: '金えんじ', 黄: '金', 金: '黄オレンジ', 水色: '青', 青: '水色' };
// プレゼントの 中身（絵、名前、どこの 国か）。ふやしても いいよ
const GIFTS = `🦘 カンガルー オーストラリア|🐨 コアラ オーストラリア|🐼 パンダ 中国|🗼 東京タワー 日本|🍣 すし 日本|🚅 新幹線 日本|🍕 ピザ イタリア|🍝 スパゲッティ イタリア|🥐 クロワッサン フランス|🗽 自由の女神 アメリカ|🍔 ハンバーガー アメリカ|🚀 ロケット アメリカ|🌮 タコス メキシコ|🌵 サボテン メキシコ|🐫 ラクダ エジプト|🐘 ゾウ タイ|🛺 トゥクトゥク タイ|🍛 カレー インド|🐅 トラ インド|🦚 クジャク インド|🥨 プレッツェル ドイツ|🏰 お城 ドイツ|🚌 2階建てバス イギリス|💂 近衛兵 イギリス|🧀 チーズ スイス|🏔️ アルプスの山 スイス|🚠 ロープウェイ スイス|🪆 マトリョーシカ ロシア|🎈 気球 トルコ|🥙 ケバブ トルコ|🦁 ライオン ケニア|🦒 キリン ケニア|🦓 シマウマ ボツワナ|🦛 カバ ザンビア|🦍 ゴリラ ルワンダ|🐧 ペンギン 南アフリカ|🍫 チョコ ベルギー|🧇 ワッフル ベルギー|🌷 チューリップ オランダ|🚲 自転車 デンマーク|🎅 サンタさん フィンランド|🦌 トナカイ ノルウェー|🌋 火山 アイスランド|🥞 パンケーキ カナダ|🦫 ビーバー カナダ|🏒 アイスホッケー カナダ|⚽ サッカーボール ブラジル|🦜 オウム ブラジル|🦥 ナマケモノ コスタリカ|🦙 リャマ ペルー|🐢 ゾウガメ エクアドル|🥝 キウイ ニュージーランド|🐑 ヒツジ ニュージーランド|🥭 マンゴー フィリピン|🦧 オランウータン インドネシア|🍜 フォー ベトナム|🐎 馬 モンゴル|🏺 つぼ ギリシャ|🥘 パエリア スペイン|🐠 熱帯魚 モルディブ`.split('|').map(s => s.split(' '));
// =============================================

const $ = id => document.getElementById(id);
const rnd = n => Math.floor(Math.random() * n);
const pick = a => a[rnd(a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ALL = LEVELS.flat();
const LV = {}; LEVELS.forEach((l, i) => l.forEach(k => LV[k] = i));
const uri = s => s.startsWith('data:') ? s : 'data:image/svg+xml,' + encodeURIComponent(s);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ----- きろく（この ブラウザの 中にだけ のこる） -----
const KEY = 'iori-kokki-quiz';
let save = { got: {}, right: 0, opened: 0, gifts: {}, last: [], mute: false };
try { save = Object.assign(save, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
const cleared = i => LEVELS[i].every(k => save.got[k]);
// いま いる レベル（まだ ぜんぶ 集めていない、さいしょの レベル）。ぜんぶ 集めたら -1
const nowLevel = () => LEVELS.findIndex((l, i) => !cleared(i));
const openMax = () => { const n = nowLevel(); return n < 0 ? LEVELS.length - 1 : n; };

// ----- 音 -----
let ac, out, talking, speaker;
const clips = {};
function wake() {
  if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.connect(ac.destination); out.gain.value = save.mute ? 0 : 1; }
  if (ac.state !== 'running') ac.resume();
}
// 声を 出す。まえの 声が のこっていたら とめる
async function say(name, delay = 0) {
  if (!ac || !VOICE[name]) return;
  const my = talking = {};
  if (!clips[name]) clips[name] = ac.decodeAudioData(Uint8Array.from(atob(VOICE[name]), c => c.charCodeAt(0)).buffer);
  const buf = await clips[name];
  if (talking !== my) return;
  if (speaker) speaker.stop();
  speaker = ac.createBufferSource(); speaker.buffer = buf; speaker.connect(out); speaker.start(ac.currentTime + delay);
}
const sayOne = (key, delay) => { const l = Object.keys(VOICE).filter(k => k.replace(/\d+$/, '') === key && k !== key); say(pick(l), delay); };
// 音を 1つ ならす（高さ、いつ、長さ、かたち、大きさ、さいごの 高さ）
function tone(f, at = 0, len = .15, type = 'triangle', vol = .2, to = f) {
  if (!ac) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + .02);
}
const sfx = {
  tap() { tone(620, 0, .06, 'triangle', .15); },
  up() { tone(300, 0, .28, 'sine', .12, 760); },
  ok() { tone(988, 0, .12, 'triangle', .22); tone(1319, .1, .35, 'triangle', .22); for (let i = 0; i < 6; i++) tone(1800 + rnd(1600), .15 + i * .07, .16, 'sine', .05); },
  ng() { tone(210, 0, .16, 'square', .07, 170); tone(160, .14, .24, 'square', .07, 120); },
  splat() { tone(520, 0, .14, 'sine', .28, 130); tone(900, .06, .1, 'triangle', .12, 1300); },
  fanfare() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => { tone(f, i * .11, i === 5 ? .6 : .14, 'triangle', .2); tone(f / 2, i * .11, .16, 'square', .04); }); },
  drum() { for (let i = 0; i < 9; i++) tone(170, i * .05, .06, 'square', .06, 110); },
};

// ----- 画面の きりかえ -----
let scr = 'title';
function show(name) {
  scr = name;
  for (const s of document.querySelectorAll('section')) s.hidden = s.id !== name;
  $('mute').hidden = false;
}
function meter(el) {
  const left = save.right - save.opened * GIFT_EVERY;
  el.className = 'meter';
  el.innerHTML = Array.from({ length: GIFT_EVERY }, (_, i) => `<i class="${i < left ? 'on' : ''}"></i>`).join('') + '<b>🎁</b>';
  el.setAttribute('aria-label', `プレゼントまで あと${Math.max(0, GIFT_EVERY - left)}問`);
}
const giftReady = () => save.right >= (save.opened + 1) * GIFT_EVERY;

function home() {
  const n = nowLevel(), count = ALL.filter(k => save.got[k]).length;
  $('start').innerHTML = `スタート<small>${n < 0 ? 'ぜんぶの国から出るよ' : 'レベル' + (n + 1)}</small>`;
  $('toGifts').textContent = `プレゼント ${Object.keys(save.gifts).length}/${GIFTS.length}`;
  meter($('meter'));
  // 万国旗：集めた 国旗が ひもに ならぶ
  const rope = ks => `<div class="rope"><svg viewBox="0 0 100 36" preserveAspectRatio="none"><path d="M0 4Q50 40 100 4" fill="none" stroke="#1d2b4f" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>` +
    ks.map((k, i) => { const x = (i + .5) / 5, y = 4 + 72 * x * (1 - x); return save.got[k] ? `<button type="button" data-k="${k}" aria-label="${FLAGS[k].name}" style="top:${y}px"><img alt="" src="${uri(FLAGS[k].src).replace(/"/g, '&quot;')}"></button>` : `<button type="button" tabindex="-1" aria-label="まだ" style="top:${y}px"><i>？</i></button>`; }).join('') + '</div>';
  $('ropes').innerHTML = `<p style="text-align:center;font-size:22px;margin-bottom:10px">集めた国旗 ${count}/${ALL.length}</p>` + LEVELS.map((l, i) => {
    const got = l.filter(k => save.got[k]).length, open = i <= openMax();
    return `<div class="lv ${cleared(i) ? 'done' : ''} ${open ? '' : 'lock'}"><header>${open ? `<button type="button" data-lv="${i}">レベル${i + 1} ▶</button>` : `<b>🔒 レベル${i + 1}</b>`}<span>${cleared(i) ? 'クリア！' : got + '/' + l.length}</span></header><div class="rows">${rope(l.slice(0, 5))}${rope(l.slice(5))}</div></div>`;
  }).join('');
  skyNow = Math.floor(openMax() / 5); flag = null;
  show('home');
  // いまの レベルと、1つ まえの レベルが 見える ところまで うごかす
  const el = $('ropes').querySelectorAll('.lv')[Math.max(0, openMax() - 1)];
  $('ropes').scrollTop = openMax() > 1 ? el.offsetTop - $('ropes').offsetTop - 14 : 0;
}

// ----- 問題を つくる -----
let run = 0;               // あそぶたびに ふえる 番号。やめた あとの タイマーを 無視するため
let mode, level, qs, at, results, lock, timer;
// さっき 出た 国は あとまわしに して、毎回 ちがう 問題に する
const fresh = ks => { const s = shuffle(ks); return [...s.filter(k => !save.last.includes(k)), ...s.filter(k => save.last.includes(k))]; };
function makeRound() {
  let ks;
  if (mode === 'paint') {
    ks = fresh(ALL.filter(k => FLAGS[k].paint && LV[k] <= openMax())).slice(0, ROUND);
    return ks.map(k => ({ k, paint: true }));
  }
  const pool = level < 0 ? ALL : LEVELS[level];
  // まだ 集めていない 国が さき
  ks = [...fresh(pool.filter(k => !save.got[k])), ...fresh(pool.filter(k => save.got[k]))].slice(0, ROUND);
  const list = shuffle(ks).map(k => ({ k }));
  // いくつかを 色ぬりに かえる（1問目は いつも 国あて）
  shuffle(list.slice(1).filter(q => FLAGS[q.k].paint)).slice(0, PAINT_IN).forEach(q => q.paint = true);
  for (const q of list) if (!q.paint) q.opts = shuffle([q.k, ...others(q.k)]);
  return list;
}
// まちがいの こたえを えらぶ
function others(k) {
  const lv = level < 0 ? 19 : level, f = FLAGS[k], res = [];
  // 見わけが つかない くみあわせは 出さない
  const twins = { ro: 'td', td: 'ro', id: 'mc', mc: 'id', lu: 'nl', nl: 'lu' };
  const okay = x => x !== k && x !== twins[k] && !res.includes(x);
  while (res.length < CHOICES - 1) {
    let c;
    if (lv + 1 >= TWIN_LEVEL && Math.random() < TWIN) c = f.near.filter(okay);
    else if (lv + 1 <= EASY_LEVEL) c = LEVELS.slice(0, EASY_LEVEL).flat().filter(x => okay(x) && !f.near.includes(x));
    else c = LEVELS.slice(0, lv + 2).flat().filter(okay);
    if (!c.length) c = ALL.filter(okay);
    res.push(pick(c));
  }
  return res;
}

// ----- 絵を よういする -----
const loadImg = src => new Promise(done => { const i = new Image; i.onload = () => done(i); i.onerror = () => done(null); i.src = src; });
// 旗の 絵を canvas に うつしておく（ゆらす ときに 軽くなる）
async function ready(src, h) {
  const i = await loadImg(uri(src)), c = document.createElement('canvas');
  c.width = 900; c.height = Math.round(900 * h / 600);
  if (i) c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
  return c;
}
const GRAY = ['#9aa6b9', '#c3ccd9', '#aeb9c9', '#d5dce6', '#8794a8'];
// 色ぬりの 絵：step まで ぬってあって、つぎの ばしょだけ now の 色
const paintSvg = (p, step, now) => p.svg.replace(/\{(\d)\}/g, (_, i) => +i < step ? p.cols[i][1] : +i === step ? now : GRAY[i]);
async function prepare(q) {
  const f = FLAGS[q.k];
  q.h = f.h; q.full = await ready(f.src, f.h);
  if (q.paint) q.steps = await Promise.all(f.paint.cols.map((_, i) => Promise.all([ready(paintSvg(f.paint, i, '#56637d'), f.h), ready(paintSvg(f.paint, i, '#e9eef6'), f.h)])));
}

// ----- クイズ -----
async function begin(m, lv) {
  const my = ++run; clearTimeout(timer);
  mode = m; level = lv; results = []; at = -1;
  qs = makeRound(); save.last = qs.map(q => q.k); store();
  qs.forEach(q => q.ready = prepare(q));
  skyNow = Math.floor((level < 0 || m === 'paint' ? openMax() : level) / 5);
  $('ask').textContent = ''; $('ans').innerHTML = ''; $('dunno').hidden = true; $('fact').hidden = true; flag = null;
  show('play'); say('go');
  ask(my);
}
async function ask(my) {
  at++;
  dots();
  const q = qs[at]; lock = true;
  await q.ready;
  if (my !== run) return;
  q.step = 0; q.miss = false;
  flag = { q, t: 0, a: q.paint ? q.steps[0][0] : q.full, b: q.paint ? q.steps[0][1] : null, h: q.h };
  sfx.up();
  $('fact').hidden = true; $('dunno').hidden = false; $('dunno').style.visibility = ''; $('ans').hidden = $('ask').hidden = false;
  if (q.paint) { say('c_' + q.k, .1); paintAsk(q); }
  else {
    $('ask').textContent = 'どこの国？';
    $('ans').className = ''; $('ans').innerHTML = ''; $('ans').style.pointerEvents = '';
    for (const k of q.opts) {
      const b = document.createElement('button'), n = FLAGS[k].name; b.type = 'button';
      b.innerHTML = n.replace('・', '・<wbr>'); b.dataset.k = k;
      if (n.length > 9) b.style.setProperty('--fs', n.length > 13 ? '20px' : '24px');
      b.onclick = () => answer(k, b);
      $('ans').append(b);
    }
  }
  setTimeout(() => { if (my === run) lock = false; }, 150);     // つづけて さわった ときの まちがいを ふせぐ
}
function dots() { $('dots').innerHTML = qs.map((q, i) => `<i class="${i < results.length ? (results[i] ? 'ok' : 'ng') : i === at ? 'now' : ''}"></i>`).join(''); }
function answer(k, b) {
  if (lock) return; lock = true;
  const q = qs[at];
  if (k === q.k) { b.classList.add('ok'); right(q); }
  else { b.classList.add('off'); wrong(q); }
}
function right(q) {
  results.push(true); save.right++; q.isNew = !save.got[q.k]; save.got[q.k] = 1; store(); dots();
  sfx.ok(); say('c_' + q.k, .12); kira(KIRA); bird.jump = 1;
  $('dunno').style.visibility = 'hidden';                      // 場所は のこして、ボタンが うごかないように
  if (q.paint) { $('ans').style.pointerEvents = 'none'; $('ask').textContent = 'できた！ ' + FLAGS[q.k].name; }
  later(NEXT_WAIT);
}
function wrong(q, skip) {
  results.push(false); dots();
  if (skip) sfx.tap(); else { sfx.ng(); shake(); bird.dizzy = 1; }
  // こたえと 豆知識を 見せる
  flag.a = q.full; flag.b = null;
  $('ans').hidden = $('dunno').hidden = $('ask').hidden = true;
  $('factName').textContent = FLAGS[q.k].name; $('factText').textContent = FLAGS[q.k].fact;
  $('fact').hidden = false; lock = false;
  say('c_' + q.k, .35);
}
function shake() { const p = $('play'); p.classList.remove('shake'); void p.offsetWidth; p.classList.add('shake'); }
function later(sec) { const my = run; timer = setTimeout(() => my === run && go(my), sec * 1000); }
function go(my) { if (at + 1 < qs.length) ask(my); else finish(); }

// 色ぬり：ピカピカしている ばしょの 色を えらぶ
function paintAsk(q) {
  const cols = FLAGS[q.k].paint.cols, name = cols[q.step][0];
  $('ask').textContent = `${FLAGS[q.k].name} ここは何色？`;
  const bad = shuffle(Object.keys(INK).filter(c => c !== name && c !== '金' && !(CLOSE[name] || '').includes(c))), use = [name];
  // その 国旗の ほかの 色を さきに まぜる（ほんとうに 知らないと まよう）
  for (const c of [...shuffle(cols.map(c => c[0])), ...bad]) if (use.length < COLORS && !use.includes(c) && !use.some(u => (CLOSE[u] || '').includes(c) || (CLOSE[c] || '').includes(u))) use.push(c);
  $('ans').className = 'paint'; $('ans').innerHTML = ''; $('ans').style.pointerEvents = '';
  for (const c of shuffle(use)) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = c; b.dataset.c = c;
    b.style.setProperty('--c', INK[c][0]); b.style.setProperty('--t', INK[c][1]);
    b.onclick = () => {
      if (lock) return;
      if (c !== name) { q.miss = true; b.classList.add('off'); sfx.ng(); shake(); bird.dizzy = 1; return; }
      sfx.splat(); q.step++;
      if (q.step < cols.length) { [flag.a, flag.b] = q.steps[q.step]; paintAsk(q); }
      else { lock = true; flag.a = q.full; flag.b = null; q.miss ? wrong(q, true) : right(q); }
    };
    $('ans').append(b);
  }
}

// ----- けっか -----
function finish() {
  const n = results.filter(Boolean).length, up = mode === 'quiz' && level >= 0 && cleared(level) && qs.some((q, i) => results[i] && q.isNew);
  flag = null; show('result');
  const all = nowLevel() < 0;
  $('resHead').textContent = up ? (all ? '全部 集めた！' : `レベル${level + 1} クリア！`) : n === ROUND ? '全問正解！' : n ? `${n}問 正解！` : 'もう一回やってみよう！';
  $('resFlags').innerHTML = '';
  qs.forEach((q, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = results[i] ? '' : 'ng';
    b.innerHTML = `<img alt="">${results[i] ? '<i></i>' : ''}<span>${FLAGS[q.k].name.replace('・', '・<wbr>')}</span>`;
    b.firstChild.src = uri(FLAGS[q.k].src); b.onclick = () => card(q.k); $('resFlags').append(b);
  });
  meter($('resMeter'));
  const next = up && !all;
  $('again').textContent = next ? `レベル${level + 2}へ！` : 'もう一回！';
  $('again').onclick = () => { sfx.tap(); next ? begin('quiz', level + 1) : begin(mode, mode === 'quiz' && level >= 0 && all ? -1 : level); };
  if (giftReady()) { const my = run; $('resBtns').style.visibility = 'hidden'; timer = setTimeout(() => { $('resBtns').style.visibility = ''; if (my === run && scr === 'result') gift(); }, up ? 1900 : 1000); }
  if (up) { sfx.fanfare(); kira(KIRA * 2); say(all ? 'allclear' : 'lvup', .3); }
  else if (n === ROUND) { sfx.fanfare(); kira(KIRA * 2); say('all5', .5); }
  else if (n) sayOne('good', .1);
}

// ----- プレゼント -----
function gift() {
  show('gift'); $('mute').hidden = false;
  $('giftHead').innerHTML = `${(save.opened + 1) * GIFT_EVERY}問 正解！<br>開けてみて！`;
  $('box').className = ''; $('box').hidden = false; $('item').hidden = $('giftOk').hidden = true;
  sfx.drum(); say('gift', .3);
}
$('box').onclick = () => {
  if ($('box').className) return;
  $('box').className = 'open';
  // まだ もっていない ものが さき
  const no = GIFTS.map((_, i) => i).filter(i => !save.gifts[i]), i = no.length ? pick(no) : rnd(GIFTS.length), [e, name, from] = GIFTS[i];
  save.gifts[i] = (save.gifts[i] || 0) + 1; save.opened++; store();
  sfx.fanfare(); kira(KIRA * 2); say('got', .2);
  setTimeout(() => {
    $('box').hidden = true; $('giftHead').textContent = 'プレゼント！';
    $('item').innerHTML = `<b>${e}</b><span>${name}</span><small>${from}から</small>`; $('item').hidden = $('giftOk').hidden = false;
  }, 380);
};
$('giftOk').onclick = () => { sfx.tap(); show('result'); meter($('resMeter')); };
$('toGifts').onclick = () => {
  sfx.tap();
  $('giftGrid').innerHTML = GIFTS.map(([e, n, from], i) => save.gifts[i] ? `<div><b>${e}</b>${n}<br>${from}${save.gifts[i] > 1 ? ' ×' + save.gifts[i] : ''}</div>` : '<div class="no"><b>？</b>まだ</div>').join('');
  show('gifts');
};

// ----- 国旗の カード -----
function card(k) {
  const f = FLAGS[k]; sfx.tap(); say('c_' + k);
  $('cardImg').src = uri(f.src); $('cardName').textContent = f.name; $('cardArea').textContent = f.area; $('cardText').textContent = f.fact;
  $('card').hidden = false;
}
$('card').onclick = e => { if (e.target.id === 'card' || e.target.id === 'cardOk') { $('card').hidden = true; sfx.tap(); } };

// ----- ボタン -----
$('go').onclick = () => { wake(); sfx.tap(); home(); };
$('start').onclick = () => { sfx.tap(); begin('quiz', nowLevel()); };
$('toPaint').onclick = () => { sfx.tap(); begin('paint', -1); };
$('ropes').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.lv) { sfx.tap(); begin('quiz', +b.dataset.lv); } else if (b.dataset.k) card(b.dataset.k);
};
$('dunno').onclick = () => { if (!lock) { lock = true; wrong(qs[at], true); } };
$('next').onclick = () => { if (lock) return; lock = true; sfx.tap(); go(run); };
$('quit').onclick = $('toHome').onclick = document.querySelector('.back').onclick = () => { run++; clearTimeout(timer); sfx.tap(); home(); };
const muteLook = () => $('mute').setAttribute('aria-pressed', save.mute);
$('mute').onclick = () => { save.mute = !save.mute; store(); muteLook(); wake(); out.gain.value = save.mute ? 0 : 1; };
muteLook();
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
document.addEventListener('pointerdown', () => { if (ac && ac.state !== 'running') ac.resume(); });

// ----- 絵を かく -----
const cv = $('cv'), g = cv.getContext('2d');
let W, H, skyNow = 0, flag = null, bits = [];
const bird = { jump: 0, dizzy: 0 };
function size() { const d = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); }
addEventListener('resize', size); size();

// キラキラを ふらせる
function kira(n) {
  if (calm) n = Math.round(n / 5);
  for (let i = 0; i < n; i++) bits.push({ x: Math.random() * W, y: -20 - Math.random() * H * .5, v: H * (.55 + Math.random() * .6), s: 7 + Math.random() * 13, r: Math.random() * 6, w: 2 + Math.random() * 5, c: pick(['#ffcf33', '#fff3b0', '#ffffff', '#ffcf33', '#ff8fb1', '#8ff0d0']) });
}
function star(x, y, r, a) { g.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * .32 : r, t = a + i * Math.PI / 4; g.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q); } g.closePath(); }
function cloud(x, y, s) { g.beginPath(); g.arc(x, y, s, 0, 7); g.arc(x + s * 1.1, y - s * .45, s * 1.15, 0, 7); g.arc(x + s * 2.3, y, s * .95, 0, 7); g.rect(x, y, s * 2.3, s * .98); g.fill(); }

// ポールの 上の 鳥
function drawBird(x, y, s, t) {
  const j = Math.sin(Math.min(1, bird.jump) * Math.PI) * s * 1.5, d = bird.dizzy;
  g.save(); g.translate(x, y - j); g.rotate(d > 0 ? Math.sin(d * 14) * .35 : 0);
  g.lineWidth = Math.max(2, s * .13); g.strokeStyle = '#1d2b4f'; g.lineJoin = g.lineCap = 'round';
  g.beginPath(); g.moveTo(-s * .25, 0); g.lineTo(-s * .25, -s * .3); g.moveTo(s * .25, 0); g.lineTo(s * .25, -s * .3); g.stroke();
  g.fillStyle = '#ff5a5f'; g.beginPath(); g.moveTo(-s * .8, -s * .9); g.lineTo(-s * 1.4, -s * 1.15); g.lineTo(-s * 1.3, -s * .7); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(0, -s, s * .95, s * .82, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#ffcf33'; g.beginPath(); g.moveTo(s * .85, -s * 1.3); g.lineTo(s * 1.4, -s * 1.02); g.lineTo(s * .85, -s * .82); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-s * .25, -s * .85, s * .42, s * .28, j ? -1 + Math.sin(t * 40) : .3, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#1d2b4f';
  if (d > 0) { g.beginPath(); g.moveTo(s * .3, -s * 1.38); g.lineTo(s * .58, -s * 1.1); g.moveTo(s * .58, -s * 1.38); g.lineTo(s * .3, -s * 1.1); g.stroke(); }
  else { g.beginPath(); g.arc(s * .44, -s * 1.24, s * .13, 0, 7); g.fill(); }
  g.restore();
}
// 旗を ほそく きって、なみの 形に ずらして かく
function drawFlag(img, x, y, w, h, t) {
  const n = Math.min(120, Math.ceil(w / 3)), sw = img.width / n, dw = w / n, amp = calm ? 0 : h * .035 * WAVE;
  for (let i = 0; i < n; i++) {
    const u = i / n, p = u * 7 - t * 5, dy = Math.sin(p) * amp * Math.min(1, u * 2.5);
    g.drawImage(img, i * sw, 0, sw, img.height, x + i * dw, y + dy, dw + .6, h);
  }
}
// 色ぬりの ピカピカ：2まいの 絵を まぜた 1まいを 作る
const mix = document.createElement('canvas');
function blend(a, b, k) {
  mix.width = a.width; mix.height = a.height;
  const m = mix.getContext('2d'); m.drawImage(a, 0, 0); m.globalAlpha = k; m.drawImage(b, 0, 0);
  return mix;
}
let before = 0;
function frame(now) {
  const dt = Math.min(.05, (now - before) / 1000 || 0), t = now / 1000; before = now;
  if (W !== cv.clientWidth || H !== cv.clientHeight) size();
  const [c1, c2, c3] = SKY[Math.min(SKY.length - 1, skyNow)], sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, c1); sky.addColorStop(1, c2); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  if (skyNow >= 3) { g.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { const r = 1 + (i % 3) * .6; g.globalAlpha = .5 + .5 * Math.sin(t * 2 + i); g.fillRect((i * 137.5) % W, (i * 89.3) % (H * .6), r * 2, r * 2); } g.globalAlpha = 1; }
  g.fillStyle = c3; g.globalAlpha = .85;
  const cs = Math.min(W, H) * .055;
  for (let i = 0; i < 4; i++) cloud(((i * .31 * W + t * 9 * (1 + i % 2)) % (W + cs * 8)) - cs * 4, H * (.1 + .13 * ((i * 3) % 4)) + 30, cs * (.7 + (i % 3) * .25));
  g.globalAlpha = 1;
  // 地面
  const land = scr === 'title' ? H * .7 : H * .93;
  g.fillStyle = '#7cc46a'; g.beginPath(); g.moveTo(0, H); g.lineTo(0, land); g.quadraticCurveTo(W * .5, land - H * .05, W, land); g.lineTo(W, H); g.fill();

  // クイズの とき：ポールと 旗。さいしょの 画面では 日本の 旗などが かわるがわる 出る
  let f = flag, box;
  if (scr === 'play') { const r = $('scene').getBoundingClientRect(), o = cv.getBoundingClientRect(); box = [r.left - o.left, r.top - o.top, r.width, r.height]; }
  if (scr === 'title' && demo.length) { f = demo[Math.floor(t / 1.8) % demo.length]; if (f !== showing) { showing = f; f.t = 0; } const top = $('title').children[0].getBoundingClientRect().bottom, bot = $('go').getBoundingClientRect().top; box = [0, top, W, bot - top - 20]; }
  if (box) {
    const [bx, by, bw, bh] = box, s = Math.min(26, bh * .075), room = bh - s * 2.6 - 22;
    // ポールと 旗の 場所。旗が いつも 同じくらいの 大きさに 見えるように
    const mw = Math.min(bw * .77, 640), R = f ? f.h / 600 : .66, fw = Math.min(mw, room / R), fh = fw * R, px = bx + (bw - fw) / 2 + 8, top = by + s * 2.5 + 8;
    g.fillStyle = '#fff'; g.strokeStyle = '#1d2b4f'; g.lineWidth = 3;
    const poleW = Math.max(9, s * .5); g.beginPath(); g.rect(px - poleW, top, poleW, H * 1.1 - top); g.fill(); g.stroke();
    g.fillStyle = '#ffcf33'; g.beginPath(); g.ellipse(px - poleW / 2, top, poleW, poleW * .7, 0, 0, 7); g.fill(); g.stroke();
    if (f) {
      f.t = Math.min(1, f.t + dt * 3.6); const e = 1 - (1 - f.t) ** 3, y = top + 14 + (1 - e) * (bh * .6), fy = y + Math.max(0, (room - fh) * .3);
      g.save(); g.beginPath(); g.rect(0, 0, W, by + bh + 6); g.clip();
      drawFlag(f.b ? blend(f.a, f.b, .5 + .5 * Math.sin(t * 9)) : f.a, px, fy, fw, fh, t);
      g.restore();
    }
    drawBird(px - poleW / 2, top - poleW * .5, s, t);
  }
  bird.jump = Math.max(0, bird.jump - dt * 1.6); bird.dizzy = Math.max(0, bird.dizzy - dt * 1.1);
  // キラキラ
  bits = bits.filter(b => b.y < H + 30);
  for (const b of bits) { b.y += b.v * dt; b.r += b.w * dt; b.x += Math.sin(b.r) * 30 * dt; if (b.y < -20) continue; g.fillStyle = b.c; star(b.x, b.y, b.s * (.75 + .25 * Math.sin(b.r * 3)), b.r * .4); g.fill(); g.strokeStyle = '#1d2b4f55'; g.lineWidth = 1; g.stroke(); }
  requestAnimationFrame(frame);
}
const demo = []; let showing;
Promise.all(['jp', 'br', 'za', 'bt', 'ke', 'np'].map(async k => ({ a: await ready(FLAGS[k].src, FLAGS[k].h), h: FLAGS[k].h, t: 0 }))).then(d => demo.push(...d));
requestAnimationFrame(frame);
}
