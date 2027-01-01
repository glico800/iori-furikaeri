// 育つ 子たちの 絵と、図鑑の データ。ぜんぶ オリジナルの キャラ
// f: うさぎ usagi / ヘビ hebi / 鳥 tori / 怪獣 kaiju
// w,h: 体の 横と 高さ  c: 体の 色  b: おなかの 色  p: もようの 色
// eye: big きらきら / wide 元気 / calm おっとり / nemu ねむそう   hat, ex: 身につける もの
const FAMILY = {
  usagi: { name: 'うさぎ', egg: '#ffd3df', dot: '#f0688f' }, hebi: { name: 'ヘビ', egg: '#cdeb9a', dot: '#4d9a3c' },
  tori: { name: '鳥', egg: '#ffe98a', dot: '#f08a2c' }, kaiju: { name: '怪獣', egg: '#a9dcf2', dot: '#3b72c4' },
};
const FORMS = {
  usagi1: { n: 'ぴょこ', w: 84, h: 70, c: '#fff', b: '#fff', eye: 'big' },
  usagi2: { n: 'うさぽん', w: 112, h: 98, c: '#fff6f2', b: '#fff', eye: 'big' },
  usagiA: { n: 'ぴょんひめ', w: 128, h: 118, c: '#ffc9da', b: '#fff3f6', eye: 'big', hat: 'crown', ex: ['ribbon'] },
  usagiB: { n: 'ジャンプうさ', w: 124, h: 116, c: '#ffb45e', b: '#fff0d6', eye: 'wide', hat: 'band', ex: ['kutsu'] },
  usagiC: { n: 'めがねうさ', w: 122, h: 122, c: '#b9cdea', b: '#f3f8ff', eye: 'calm', ex: ['megane', 'hon'] },
  usagiD: { n: 'ねむうさ', w: 146, h: 104, c: '#cdb8ec', b: '#f3ebff', eye: 'nemu', ear: 'down', hat: 'night' },
  hebi1: { n: 'にょろ', w: 78, h: 62, c: '#b7e07a', b: '#f7ffd8', p: '#6db04a', eye: 'big' },
  hebi2: { n: 'にょろり', w: 94, h: 76, c: '#8fd06a', b: '#f7ffd8', p: '#3f9447', eye: 'big' },
  hebiA: { n: 'にょろキング', w: 104, h: 84, c: '#43bd8b', b: '#fff6c4', p: '#ffd23f', eye: 'big', hat: 'crown', ex: ['hige'] },
  hebiB: { n: 'ロックにょろ', w: 104, h: 84, c: '#e8503f', b: '#ffe6b0', p: '#3a2a2e', eye: 'wide', hat: 'mohawk', ex: ['guitar'] },
  hebiC: { n: 'はかせにょろ', w: 104, h: 86, c: '#7aa7e0', b: '#eef6ff', p: '#35539c', eye: 'calm', hat: 'hakase', ex: ['megane'] },
  hebiD: { n: 'うどんにょろ', w: 104, h: 80, c: '#fff7e6', b: '#fff', p: '#eadcbc', eye: 'nemu', hat: 'negi', ex: ['donburi'] },
  tori1: { n: 'ぴよ', w: 80, h: 68, c: '#ffe25a', b: '#fff6c0', eye: 'big' },
  tori2: { n: 'ぴよた', w: 106, h: 98, c: '#ffd23f', b: '#fff6c0', eye: 'big' },
  toriA: { n: 'おとどけバード', w: 120, h: 120, c: '#58b6ea', b: '#f2fbff', eye: 'big', hat: 'post', ex: ['kaban'] },
  toriB: { n: 'とさかロケット', w: 118, h: 122, c: '#fff', b: '#fff', eye: 'wide', hat: 'tosaka', ex: ['rocket'] },
  toriC: { n: 'ペンギン部長', w: 122, h: 126, c: '#3f4a70', b: '#fff', eye: 'calm', hat: 'none', ex: ['necktie'] },
  toriD: { n: 'まんまるどり', w: 168, h: 122, c: '#c79a6b', b: '#fff0d8', eye: 'nemu', hat: 'mage' },
  kaiju1: { n: 'がお', w: 84, h: 72, c: '#8fd3f0', b: '#e9faff', p: '#3b72c4', eye: 'big' },
  kaiju2: { n: 'がおすけ', w: 112, h: 102, c: '#6cbfe8', b: '#e9faff', p: '#ffb52e', eye: 'big' },
  kaijuA: { n: 'つばさ竜', w: 122, h: 120, c: '#5a78e0', b: '#e6ecff', p: '#ffd23f', eye: 'big', ex: ['tsubasa', 'mant'] },
  kaijuB: { n: 'どかどかザウルス', w: 134, h: 118, c: '#ff8a3d', b: '#ffe9c4', p: '#c22f2f', eye: 'wide', ex: ['kiba'] },
  kaijuC: { n: 'こうら先生', w: 126, h: 112, c: '#9cc85a', b: '#f7f3cf', p: '#8a5a33', eye: 'calm', ex: ['koura', 'hige', 'megane'] },
  kaijuD: { n: 'もじゃもじゃ', w: 156, h: 124, c: '#54a878', b: '#d9f5de', p: '#2f7a58', eye: 'nemu', ex: ['moja'] },
  usagiE: { n: 'うさ大将', w: 126, h: 116, c: '#fff', b: '#fff', eye: 'big', hat: 'chef', ex: ['maekake'] },
  hebiE: { n: 'へび大将', w: 104, h: 84, c: '#a7d957', b: '#f7ffd8', p: '#e8503f', eye: 'big', hat: 'chef' },
  toriE: { n: 'とり大将', w: 122, h: 118, c: '#ffcf4a', b: '#fff6c0', eye: 'big', hat: 'chef', ex: ['maekake'] },
  kaijuE: { n: '怪獣大将', w: 132, h: 118, c: '#e86a8a', b: '#ffe6ec', p: '#ffd23f', eye: 'big', hat: 'chef', ex: ['maekake'] },
};
for (const k in FORMS) { FORMS[k].f = k.slice(0, -1); FORMS[k].st = k.slice(-1); }
// 大人の わかれかた（図鑑の ヒント）
const HINT = { 1: '卵から生まれる', 2: '赤ちゃんが育つ', A: 'お世話◎ しつけ◎', B: 'お世話◎ しつけ△', C: 'お世話△ しつけ◎', D: 'お世話△ しつけ△', E: '全部の寿司とワサビ' };

// 体の まるい 形（足もとが 0、上が マイナス）
function blob(w, h) { const a = w / 2; g.beginPath(); g.moveTo(-a, -h * .4); g.bezierCurveTo(-a, -h * .86, -a * .62, -h, 0, -h); g.bezierCurveTo(a * .62, -h, a, -h * .86, a, -h * .4); g.bezierCurveTo(a, -h * .04, a * .7, 0, 0, 0); g.bezierCurveTo(-a * .7, 0, -a, -h * .04, -a, -h * .4); g.closePath(); }

// 顔。m: 口（smile open chew sad o hot sleep）、e: 目の かわり（happy sleep cross cry）
function face(F, w, h, o) {
  const ex = w * .23, ey = -h * .55, big = F.st < 3, r = (big ? w * .125 : w * .108) * (F.w > 140 ? .82 : 1), lx = (o.lx || 0) * r * .22, ly = (o.ly || 0) * r * .22;
  for (const d of [-1, 1]) oval(d * w * .355, ey + h * .19, w * .075, h * .05, '#ff8f9f99', 0);
  for (const d of [-1, 1]) {
    const x = d * ex;
    if (o.e === 'happy') curve(x - r, ey + r * .4, x, ey - r * 1.3, x + r, ey + r * .4, 4.5);
    else if (o.e === 'sleep') curve(x - r, ey, x, ey + r * 1.1, x + r, ey, 4.5);
    else if (o.e === 'cross') { line([[x - d * r * .7, ey - r * .7], [x + d * r * -.0 + d * r * .5, ey], [x - d * r * .7, ey + r * .7]].map(([a, b]) => [2 * x - a, b]), 4.5); }
    else {
      const k = F.eye === 'wide' ? .92 : F.eye === 'big' ? 1.18 : 1;
      if (F.eye === 'wide') { oval(x, ey, r * 1.12, r * 1.25, '#fff', 3.5); oval(x + lx, ey + ly, r * .62, r * .74, INK, 0); oval(x + lx - r * .2, ey + ly - r * .3, r * .22, r * .24, '#fff', 0); line([[x - d * r * 1.1, ey - r * 1.55], [x + d * r * .9, ey - r * 1.95]], 5); }
      else {
        oval(x + lx, ey + ly, r * k * .95, r * k * 1.12, INK, 0);
        if (F.eye === 'big') { g.save(); g.beginPath(); g.ellipse(x + lx, ey + ly, r * k * .82, r * k * .98, 0, 0, 7); g.clip(); oval(x + lx, ey + ly + r * .95, r * .95, r * .68, F.f === 'usagi' ? '#e0507e' : F.f === 'hebi' ? '#3f9a5a' : F.f === 'tori' ? '#c46a1c' : '#3c74cc', 0); g.restore(); }
        oval(x + lx - r * .32 * k, ey + ly - r * .42 * k, r * .36 * k, r * .4 * k, '#fff', 0); oval(x + lx + r * .36 * k, ey + ly + r * .34 * k, r * .17 * k, r * .18 * k, '#fff', 0);
        if (F.eye === 'nemu') { g.save(); g.beginPath(); g.rect(x - r * 1.5, ey - r * 1.6, r * 3, r * 1.5); g.clip(); oval(x, ey, r * 1.25, r * 1.4, F.c, 0); g.restore(); line([[x - r * 1.15, ey - r * .1], [x + r * 1.15, ey - r * .1]], 4); }
        if (F.eye === 'big' && F.f === 'usagi') { for (const q of [0, 1]) line([[x + d * r * (1.0 - q * .1), ey - r * (.55 + q * .42)], [x + d * r * (1.55 - q * .18), ey - r * (.85 + q * .55)]], 3.5); }
      }
    }
    if (o.e === 'cry') { oval(x + d * r * .5, ey + r * (1.4 + (o.t * 1.6 % 1) * 1.4), r * .3, r * .42, '#6fc4f2', 2.5); }
  }
  const my = ey + h * .2, m = o.m || 'smile', q = w * .07;
  if (F.f === 'tori') {                                         // くちばし
    const op = m === 'open' ? 1 : m === 'chew' ? .5 + .5 * Math.sin(o.t * 26) : m === 'hot' || m === 'o' ? .6 : 0, by = my - h * .05;
    if (op > .05) oval(0, by + q * (.8 + op * .8), q * 1.2, q * (.5 + op * .9), '#c33f3f', 3.5);
    poly([[-q * 1.7, by], [0, by - q * 1.05], [q * 1.7, by], [0, by + q * (op > .05 ? .7 : 1.25)]], '#ff9a2e', 4); if (op <= .05) line([[-q * 1.6, by], [q * 1.6, by]], 3);
  } else if (m === 'open') { oval(0, my + q * .9, q * 1.6, q * 1.75, '#a92f43'); oval(0, my + q * 1.7, q * .95, q * .7, '#ff8fa0', 0); }
  else if (m === 'chew') { const s = Math.sin(o.t * 26); oval(0, my + q * .5, q * (1 + s * .35), q * (.55 - s * .3), '#a92f43'); for (const d of [-1, 1]) curve(d * q * 2.4, my - q * .4, d * q * (3.3 + s * .4), my + q * .6, d * q * 2.3, my + q * 1.3, 3); }
  else if (m === 'sad') curve(-q * 1.2, my + q * 1.1, 0, my - q * .5, q * 1.2, my + q * 1.1);
  else if (m === 'o' || m === 'sleep') oval(0, my + q * .5, q * .55, q * .7, '#a92f43', 3.5);
  else if (m === 'hot') { box(-q * 1.7, my - q * .2, q * 3.4, q * 1.8, 5, '#fff'); line([[-q * 1.7, my + q * .7], [q * 1.7, my + q * .7]], 3); }
  else if (F.f === 'usagi') { oval(0, my - q * .5, q * .5, q * .36, '#f0688f', 0); curve(-q * 1.5, my + q * .1, -q * .8, my + q * 1.5, 0, my + q * .1); curve(0, my + q * .1, q * .8, my + q * 1.5, q * 1.5, my + q * .1); }
  else { curve(-q * 1.5, my, 0, my + q * 1.9, q * 1.5, my); if (F.f === 'kaiju') poly([[q * .35, my + q * .85], [q * 1.05, my + q * .55], [q * .85, my + q * 1.6]], '#fff', 3); }
  if (F.f === 'hebi' && !o.m && (o.t % 2.4) < .5) { const L = q * 1.7; line([[0, my + q], [0, my + q + L]], 3.5, '#e0405a'); line([[-q * .5, my + q * 1.6 + L], [0, my + q + L], [q * .5, my + q * 1.6 + L]], 3.5, '#e0405a'); }
}

function hat(k, w, h) {
  at(0, -h, 1, 0, () => {
    if (k === 'crown') { poly([[-24, 6], [-29, -24], [-13, -10], [0, -32], [13, -10], [29, -24], [24, 6]], '#ffd23f'); oval(0, -4, 5, 5, '#e8503f', 2.5); }
    if (k === 'band') { g.beginPath(); g.moveTo(-w * .41, h * .24); g.quadraticCurveTo(0, h * .02, w * .41, h * .24); shape(0, 17); g.beginPath(); g.moveTo(-w * .41, h * .24); g.quadraticCurveTo(0, h * .02, w * .41, h * .24); shape(0, 9, '#e8503f'); }
    if (k === 'night') { g.beginPath(); g.moveTo(-42, 14); g.bezierCurveTo(-30, -40, 20, -52, 62, -8); g.bezierCurveTo(44, -12, 40, 0, 40, 14); g.closePath(); shape('#6f7fd6'); box(-48, 5, 94, 17, 8, '#fff'); oval(64, -2, 11, 11, '#fff'); }
    if (k === 'mohawk') poly([[-26, 10], [-40, -20], [-20, -12], [-20, -38], [-4, -18], [6, -46], [14, -18], [32, -34], [26, -10], [42, -14], [28, 10]], '#ffd23f');
    if (k === 'hakase') { box(-22, -8, 44, 18, 6, '#3f4a70'); poly([[-48, -10], [0, -30], [48, -10], [0, 7]], '#3f4a70'); line([[0, -12], [40, -6], [42, 12]], 3.5, '#ffd23f'); oval(42, 15, 5, 7, '#ffd23f', 2.5); }
    if (k === 'negi') for (const [a, b, r] of [[-16, 2, -.2], [2, -6, .1], [18, 3, .3]]) { oval(a, b, 12, 7, '#8fd06a', 3.5, r); oval(a, b, 5, 2.6, '#f4ffe0', 0, r); }
    if (k === 'post') { g.beginPath(); g.moveTo(-36, 8); g.bezierCurveTo(-44, -34, 44, -34, 36, 8); g.closePath(); shape('#e8503f'); g.beginPath(); g.moveTo(-36, 6); g.quadraticCurveTo(0, 22, 50, 14); g.quadraticCurveTo(44, 2, 34, 0); g.quadraticCurveTo(0, 8, -36, 6); shape('#a82f2a'); box(-9, -19, 18, 13, 2, '#fff', 3); }
    if (k === 'tosaka') { g.beginPath(); g.moveTo(-28, 12); g.bezierCurveTo(-52, -22, -22, -34, -14, -16); g.bezierCurveTo(-16, -48, 16, -48, 12, -16); g.bezierCurveTo(26, -36, 48, -14, 26, 12); g.closePath(); shape('#e8503f'); }
    if (k === 'mage') { oval(0, -14, 13, 11, '#4a3230'); box(-5, -8, 10, 12, 3, '#e8503f', 3); }
    if (k === 'tori') for (const [a, r] of [[-9, -.5], [0, 0], [9, .5]]) oval(a, -9, 5, 13, '#ff9a2e', 3.5, r);
    if (k === 'chef') { g.beginPath(); g.moveTo(-34, 6); g.lineTo(-38, -28); g.quadraticCurveTo(0, -42, 38, -28); g.lineTo(34, 6); g.closePath(); shape('#fff'); box(-39, -4, 78, 17, 7, '#3b5fb8'); for (const a of [-22, 0, 22]) oval(a, 4.5, 4, 4, '#fff', 0); }
  });
}

// 1ぴき かく。k: FORMS の 名前、(x,y) 足もと、s 大きさ、o: {t, m, e, sx, sy, lx, ly, dirt, r}
function chara(k, x, y, s, o = {}) {
  const F = FORMS[k], w = F.w, h = F.h, t = o.t = o.t || 0, ex = F.ex || [], has = n => ex.includes(n), kid = F.st === '2', baby = F.st === '1';
  g.save(); g.translate(x, y); g.rotate(o.r || 0); g.scale(s * (o.sx || 1), s * (o.sy || 1));
  const sway = Math.sin(t * 2.4), a = w / 2; let up = 0;
  // ---- うしろに ある もの ----
  if (has('mant')) { g.beginPath(); g.moveTo(-34, -h * .5); g.quadraticCurveTo(-a - 30, -20, -a - 20 + sway * 4, 0); g.lineTo(a + 20 + sway * 4, 0); g.quadraticCurveTo(a + 30, -20, 34, -h * .5); g.closePath(); shape('#e8503f'); }
  if (has('tsubasa')) for (const d of [-1, 1]) { g.save(); g.scale(d, 1); g.translate(a - 12, -h * .52); g.rotate(sway * .1 - .1); poly([[0, 0], [24, -50], [66, -56], [56, -28], [66, -10], [44, -6], [40, 14], [18, 8]], '#ffd23f'); g.restore(); }
  if (has('rocket')) for (const d of [-1, 1]) { box(d * (a + 7) - 13, -78, 26, 56, 12, '#e8503f'); poly([[d * (a + 7) - 9, -20], [d * (a + 7), 2 + Math.sin(t * 30) * 7], [d * (a + 7) + 9, -20]], '#ffb52e'); }
  if (has('koura')) { oval(0, -h * .45, a + 24, h * .54, F.p); for (const d of [-1, 1]) { line([[d * (a + 1), -h * .75], [d * (a + 20), -h * .82]], 4); line([[d * (a + 1), -h * .3], [d * (a + 22), -h * .28]], 4); } }
  if (F.f === 'kaiju') {                                        // しっぽと せなかの とげ
    g.beginPath(); g.moveTo(a * .4, -4); g.quadraticCurveTo(a + 34, 2, a + (baby ? 24 : 46), -30 + sway * 5); g.quadraticCurveTo(a + 14, -30, a * .8, -h * .42); g.closePath(); shape(F.c);
    const n = baby ? 1 : 3; for (let i = 0; i < n; i++) { const q = baby ? 0 : (i - 1) * .62; at(Math.sin(q) * a * .93, -h * .52 - Math.cos(q) * h * .47, 1, q, () => poly([[-14, 8], [0, i === 1 || baby ? -27 : -22], [14, 8]], F.p)); }
  }
  if (F.f === 'usagi') {
    const L = baby ? 40 : kid ? 66 : 78, W = baby ? 12 : 17;
    for (const d of [-1, 1]) at(d * a * .42, F.ear === 'down' ? -h * .86 : -h * .88, 1, F.ear === 'down' ? d * (2.25 + sway * .04) : d * (.16 + sway * .05) + (o.ear || 0) * d, () => { oval(0, -L * .55, W, L * .62, F.c); oval(0, -L * .52, W * .48, L * .42, '#ff9fb8', 0); });
    oval(a * .9, -h * .2, 13, 13, '#fff');
  }
  if (F.f === 'hebi') {                                         // とぐろ
    const n = baby ? 1 : 2, bw = baby ? 54 : kid ? 70 : 78, ch = baby ? 24 : 30;
    if (!has('donburi')) { g.beginPath(); g.moveTo(bw * .5, -10); g.quadraticCurveTo(bw + 34, -2, bw + 24, -34 - sway * 6); g.quadraticCurveTo(bw + 12, -26, bw * .7, -24); g.closePath(); shape(F.c); }
    for (let i = 0; i < n; i++) { const W = bw - i * 15, yy = -ch * .62 - i * ch * .82; oval(Math.sin(t * 2 + i) * 2, yy, W, ch * .64, F.c); for (const q of [-.6, -.2, .2, .6]) oval(q * W * 1.15, yy + ch * .12 - Math.abs(q) * 5, 7, 5, F.p, 0); }
    up = n * ch * .82 + (baby ? 0 : 8) + sway * 2;
    if (has('donburi')) { g.beginPath(); g.moveTo(-96, -46); g.quadraticCurveTo(-88, 0, -40, 2); g.lineTo(40, 2); g.quadraticCurveTo(88, 0, 96, -46); g.closePath(); shape('#3b5fb8'); line([[-84, -28], [84, -28]], 6, '#fff'); g.beginPath(); g.ellipse(0, -46, 96, 13, 0, 0, 7); shape('#e9a24a'); for (const d of [-54, 50]) curve(d - 26, -46, d, -58, d + 26, -45, 8, '#fff7e6'); up = 44; }
    g.translate(sway * 3, -up);
  }
  // ---- 足 ----
  if (F.f === 'tori') for (const d of [-1, 1]) oval(d * a * .4, 0, 17, 8, '#ff9a2e');
  else if (F.f !== 'hebi') for (const d of [-1, 1]) oval(d * a * .48, -3, baby ? 12 : 20, baby ? 7 : 11, has('kutsu') ? '#e8503f' : F.c);
  // ---- 体 ----
  if (has('moja')) { g.beginPath(); for (let i = 0; i <= 44; i++) { const q = i / 44 * Math.PI * 2, R = i % 2 ? 1.1 : .97; g.lineTo(Math.cos(q) * a * R + sway, -h * .5 + Math.sin(q) * h * .5 * R); } g.closePath(); shape(F.c); }
  else { blob(w, h); shape(F.c); }
  g.save(); blob(w, h); g.clip();
  if (F.f === 'hebi') oval(0, 0, a * .72, h * .4, F.b, 0); else if (F.n === 'ペンギン部長') { oval(-a * .42, -h * .5, a * .55, h * .32, F.b, 0); oval(a * .42, -h * .5, a * .55, h * .32, F.b, 0); oval(0, -h * .18, a * .82, h * .42, F.b, 0); } else if (F.b !== F.c) oval(0, -h * .06, a * .66, h * .34, F.b, 0);
  if (has('maekake')) { g.beginPath(); g.rect(-a, -h * .24, w, h * .3); shape('#3b5fb8'); }
  if (o.dirt) { g.globalAlpha = o.dirt; for (const [q, v, r] of [[-.36, -.24, 13], [.34, -.8, 11], [.3, -.2, 9], [-.3, -.86, 8]]) oval(q * w, v * h, r, r * .7, '#8a6a4a', 0, q); g.globalAlpha = 1; }
  if (o.red) { g.globalAlpha = o.red; g.fillStyle = '#ff3b2e'; g.fillRect(-w, -h * 1.2, w * 2, h * 1.4); g.globalAlpha = 1; }
  g.restore(); if (!has('moja')) { blob(w, h); shape(0); }
  // ---- 手 ----
  if (F.f !== 'hebi' && !baby) for (const d of [-1, 1]) at(d * a * .93, -h * .3, 1, d * -(.5 + (o.arm || 0) + sway * .08), () => oval(d * 4, 6, F.f === 'tori' ? 13 : 11, F.f === 'tori' ? 24 : 17, F.c));
  face(F, w, h, o);
  // ---- 身につける もの ----
  if (has('hige')) { const y = -h * .55 + h * .2; if (F.f === 'kaiju') { g.beginPath(); g.moveTo(-26, y + 8); g.quadraticCurveTo(-24, y + 44, 0, y + 48); g.quadraticCurveTo(24, y + 44, 26, y + 8); g.quadraticCurveTo(0, y + 20, -26, y + 8); shape('#fff'); } else for (const d of [-1, 1]) curve(d * 2, y - 2, d * 11, y - 9, d * 17, y - 1, 5); }
  if (has('megane')) { const r = w * .165; for (const d of [-1, 1]) { g.beginPath(); g.ellipse(d * w * .23, -h * .55, r, r, 0, 0, 7); shape('#ffffff33', 4.5); } line([[-w * .07, -h * .57], [w * .07, -h * .57]], 4.5); }
  if (has('ribbon')) at(0, -h * .13, 1, 0, () => { poly([[0, 0], [-24, -13], [-24, 13]], '#e8456f'); poly([[0, 0], [24, -13], [24, 13]], '#e8456f'); oval(0, 0, 7, 8, '#e8456f'); });
  if (has('necktie')) { poly([[-9, -h * .27], [9, -h * .27], [5, -h * .19], [-5, -h * .19]], '#e8503f', 3.5); poly([[-5, -h * .19], [5, -h * .19], [11, -h * .03], [0, 2], [-11, -h * .03]], '#e8503f', 3.5); }
  if (has('hon')) at(-a * .9, -h * .16, 1, -.2, () => { box(-20, -17, 40, 30, 4, '#e8503f'); line([[-10, -7], [10, -7]], 4, '#fff'); });
  if (has('kaban')) { line([[-a * .8, -h * .34], [a * .5, -h * .12]], 6, '#8a5a33'); box(a * .28, -h * .2, 38, 28, 6, '#b9793f'); poly([[a * .28, -h * .2], [a * .28 + 38, -h * .2], [a * .28 + 19, -h * .2 + 15]], '#d99a5c', 3.5); }
  if (has('guitar')) at(4, 6, 1, -.5, () => { box(16, -9, 62, 9, 3, '#8a5a33'); oval(-14, -4, 19, 17, '#ffd23f'); oval(10, -4, 14, 13, '#ffd23f'); oval(-4, -4, 6, 6, INK, 0); });
  if (has('kiba')) for (const d of [-1, 1]) at(d * a * .5, -h * .97, 1, d * .3, () => poly([[-10, 8], [d * 6, -26], [11, 8]], '#fff6dc'));
  hat(F.hat || (F.f === 'tori' ? 'tori' : ''), w, h);
  g.restore();
  return (h + up) * s;
}
// 卵。ひび crack は 0〜5
function egg(f, x, y, s, r = 0, crack = 0) {
  const E = FAMILY[f]; at(x, y, s, r, () => {
    const p = () => { g.beginPath(); g.moveTo(0, -142); g.bezierCurveTo(40, -142, 60, -80, 60, -52); g.bezierCurveTo(60, -16, 34, 0, 0, 0); g.bezierCurveTo(-34, 0, -60, -16, -60, -52); g.bezierCurveTo(-60, -80, -40, -142, 0, -142); g.closePath(); };
    p(); shape(E.egg, 5); g.save(); p(); g.clip();
    if (f === 'usagi') for (const [a, b] of [[-30, -100], [22, -118], [36, -62], [-8, -62], [-44, -34], [14, -18]]) { oval(a - 6, b - 4, 8, 8, E.dot, 0); oval(a + 6, b - 4, 8, 8, E.dot, 0); poly([[a - 13, b - 1], [a + 13, b - 1], [a, b + 14]], E.dot, 0); }
    if (f === 'hebi') for (const b of [-104, -66, -28]) line([-70, -46, -23, 0, 23, 46, 70].map((a, i) => [a, b + (i % 2 ? 9 : -9)]), 13, E.dot);
    if (f === 'tori') for (const [a, b] of [[-26, -104], [18, -122], [32, -78], [-6, -70], [-42, -50], [8, -30], [42, -36], [-22, -14]]) oval(a, b, 10, 10, E.dot, 0);
    if (f === 'kaiju') for (const b of [-88, -44, 0]) for (const a of [-45, -15, 15, 45]) poly([[a - 13, b], [a, b - 28], [a + 13, b]], E.dot, 0);
    curve(-40, -66, -38, -100, -20, -120, 9, '#ffffffaa'); g.restore(); p(); shape(0, 5);
    if (crack) line([[-58, -70], [-34, -84], [-18, -62], [4, -88], [22, -64], [40, -84], [58, -70]].slice(0, 2 + crack), 5);
  });
}
