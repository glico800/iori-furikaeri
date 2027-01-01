// ================= キャラの 絵 =================
// 合体の しくみ： SKIN（顔、色、もよう、頭に つく もの）× FORM（体の 形）で、どの 組み合わせでも 絵に なる
// ざひょうは まん中が 0,0、体は だいたい たて よこ 100。ならびは games.js と おなじ 順番
const INK = '#33222c', TAU = Math.PI * 2;
let g = null;   // いま かいている ところ（main.js と plays.js も つかう）

// ---- かたちの ぶひん ----
const el = (p, x, y, rx, ry = rx, r = 0) => { p.moveTo(x + rx * Math.cos(r), y + rx * Math.sin(r)); p.ellipse(x, y, rx, ry, r, 0, TAU); };
const rr = (p, x, y, w, h, r) => p.roundRect(x, y, w, h, r);
const poly = (p, a) => { p.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) p.lineTo(a[i], a[i + 1]); p.closePath(); };
// ink: ふちどりつきで ぬる。f に 形を かく
function ink(f, c, w = 3.5) { const p = new Path2D(); f(p); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = w * 2; if (w) g.stroke(p); if (c) { g.fillStyle = c; g.fill(p); } return p; }
const fill = (f, c) => ink(f, c, 0);
function line(d, c = INK, w = 3.5) { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke(new Path2D(d)); }
const spike = (x, y, w, h, lean = 0) => p => poly(p, [x - w / 2, y, x + lean, y - h, x + w / 2, y]);

// ---- 顔いろと もよう と 頭の もの ----
// c: 色 / pat: 体の もよう（体の 形で 切りぬく） / hat: 頭の 上に つく もの（0,0 が 頭の てっぺん） / f: 顔の とくちょう
const curls = (n, r, R, c, y = 0) => { for (let i = 0; i < n; i++) { const a = Math.PI + Math.PI * i / (n - 1), x = Math.cos(a) * R, yy = y + Math.sin(a) * R * .75; ink(p => el(p, x, yy, r), c); line(`M${x - r * .4} ${yy}a${r * .4} ${r * .4} 0 1 1 ${r * .5} ${r * .4}`, INK, 1.8); } };
const SKIN = [
  { c: '#f2443c', pat() { fill(p => el(p, 30, 40, 46), '#c9302f'); fill(p => el(p, -28, -28, 9, 14, .7), '#ffb3a8'); }, hat() { [['#8b5be0', -23, -8, 10], ['#ffb02e', 22, -9, 11], ['#1fb299', 0, -17, 13]].forEach(([c, x, y, r]) => { ink(p => el(p, x, y, r), c); fill(p => el(p, x - r * .35, y - r * .4, r * .2, r * .3, .6), '#fff'); }); } },
  { c: '#fffdf8', pat() { fill(p => { el(p, -40, -18, 24, 20); el(p, 42, 22, 25, 19); el(p, -18, 50, 20, 13); el(p, 30, -46, 20, 13); }, '#4a3338'); }, f: 'cow', hat() { for (const s of [-1, 1]) { ink(p => el(p, s * 35, 5, 15, 8, s * .35), '#4a3338'); fill(p => el(p, s * 35, 6, 8, 4, s * .35), '#ffa9ad'); line(`M${s * 14} -2Q${s * 27} -10 ${s * 21} -27`, INK, 13); line(`M${s * 14} -2Q${s * 27} -10 ${s * 21} -26`, '#ffe08a', 7); } } },
  { c: '#dff5f0', pat() { for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * TAU / 6 + .3); fill(p => el(p, 0, -42, 14, 32, .25), '#24ab9c'); g.restore(); } fill(p => el(p, 0, 2, 29), '#fff'); }, hat() { line('M0 2V-14', INK, 6); for (const s of [-1, 1]) ink(p => el(p, s * 19, -17, 18, 7, s * -.18), '#24ab9c'); ink(p => el(p, 0, -16, 6), '#ff8a4c'); } },
  { c: '#6d92b6', pat() { fill(p => el(p, 0, 58, 46, 42), '#fff'); for (const s of [-1, 1]) line(`M${s * 40} -2v12M${s * 46} -2v12`, '#40617f', 3); }, f: 'shark', hat() { ink(p => { p.moveTo(-22, 6); p.quadraticCurveTo(-8, -10, 10, -36); p.quadraticCurveTo(10, -10, 24, 6); p.closePath(); }, '#567a9e'); } },
  { c: '#fffdf8', pat() { fill(p => el(p, 0, 44, 25, 24), '#ffe3e1'); }, f: 'rabbit', hat() { for (const s of [-1, 1]) { ink(p => el(p, s * 20, -15, 10, 27, s * .22), '#fffdf8'); fill(p => el(p, s * 20, -14, 5, 18, s * .22), '#ffa9b5'); } ink(p => { el(p, -6, -10, 12, 13); el(p, 6, -10, 12, 13); }, '#e2342d'); line('M0 -20q1 -8 5 -10', INK, 3.5); fill(p => el(p, 9, -25, 7, 4, -.4), '#6bbf3a'); } },
  { c: '#a4642f', pat() { line('M-60 -14Q-10 6 60 -20M-60 22Q0 46 60 16', '#7c451c', 5); fill(p => el(p, -27, -30, 5, 10, .8), '#d29a66'); }, f: 'poo', hat() { ink(p => { p.moveTo(-24, 5); p.bezierCurveTo(-32, -12, -4, -12, -10, -34); p.bezierCurveTo(16, -26, 32, -10, 24, 5); p.closePath(); }, '#a4642f'); line('M-14 -6Q4 -2 14 -12', '#7c451c', 4); } },
  { c: '#e0705a', pat() { fill(p => p.rect(-70, -28, 140, 40), '#fff6e2'); fill(p => p.rect(-70, 24, 140, 7), '#ffd23f'); for (const s of [-1, 1]) ink(p => el(p, s * 32, 38, 6), '#ffe98a', 2.5); }, hat() { line('M-14 0L4 -13L-10 -25M-24 -26H16', INK, 4.5); ink(p => { rr(p, -19, -12, 38, 14, 6); }, '#2f5fa8'); fill(p => el(p, 0, -5, 4), '#ffd23f'); } },
  { c: '#ffd2a6', pat() { fill(p => p.rect(-70, 20, 140, 60), '#2d5e9e'); fill(p => poly(p, [-13, 18, 13, 18, 0, 50]), '#fff'); line('M-13 18L0 50L13 18', '#1c3f70', 3); }, hat() { ink(p => { p.moveTo(-31, 5); p.bezierCurveTo(-31, -31, 31, -31, 31, 5); p.closePath(); }, '#ffc928'); ink(p => rr(p, -37, 1, 74, 8, 4), '#ffc928'); fill(p => { p.rect(-3, -19, 6, 16); p.rect(-8, -14, 16, 6); }, '#2f9c57'); } },
  { c: '#fff', pat() { fill(p => p.rect(-70, -70, 47, 160), '#2b63c4'); fill(p => p.rect(23, -70, 47, 160), '#e6382f'); }, hat() { line('M0 4V-36', INK, 5); ink(p => p.rect(1, -36, 31, 20), '#fff', 3); fill(p => el(p, 16, -26, 6), '#e6382f'); } },
  { c: '#e63c33', pat() { fill(p => p.rect(-70, 24, 140, 16), '#ffd23f'); for (let x = -70; x < 70; x += 22) fill(p => poly(p, [x, 40, x + 10, 40, x + 20, 24, x + 10, 24]), INK); }, hat() { line('M0 0V-14M0 -14V-42', INK, 4); line('M-34 -30L34 -42', INK, 4); ink(p => el(p, 0, -22, 10), '#ffd23f'); fill(p => el(p, 0, -22, 3.5), INK); } },
  { c: '#2b2e45', pat() { fill(p => el(p, 0, 52, 40, 42), '#fff'); }, f: 'orca', hat() { ink(p => { p.moveTo(-15, 6); p.quadraticCurveTo(-6, -14, 12, -30); p.quadraticCurveTo(10, -8, 18, 6); p.closePath(); }, '#2b2e45'); line('M-6 -26Q-22 -44 -26 -28M-6 -26Q-6 -48 8 -42', '#4db8ea', 5); } },
  { c: '#fffef8', pat() { for (let i = 0; i < 26; i++) fill(p => el(p, (i * 37) % 104 - 52, (i * 53) % 104 - 50, 5, 2.6, i), '#eee6d4'); }, hat() { ink(p => { p.moveTo(-23, 5); p.quadraticCurveTo(-6, -36, 0, -36); p.quadraticCurveTo(6, -36, 23, 5); p.closePath(); }, '#fffef8'); fill(p => p.rect(-9, -9, 18, 14), '#26352b'); } },
  { c: '#dbe7ff', pat() { fill(p => el(p, 26, 36, 46, 52), '#bccdf5'); }, f: 'ghost', hat() { ink(p => { p.moveTo(-26, 5); p.quadraticCurveTo(-18, -30, 32, -26); p.quadraticCurveTo(16, -14, 26, 5); p.closePath(); }, '#d63a3a'); ink(p => rr(p, -30, 0, 60, 10, 5), '#fff'); ink(p => el(p, 33, -24, 7), '#fff'); } },
  { c: '#ffd43b', pat() { [['#5cc3f2', 40, -44, 34], ['#4fc98a', 46, 12, 28], ['#ff8a5c', -2, 48, 26], ['#a98be8', -48, 32, 27], ['#ff6b6b', -48, -34, 24]].forEach(([c, x, y, r]) => { fill(p => el(p, x, y, r), c); }); }, hat() { ink(p => { p.moveTo(0, 3); p.bezierCurveTo(-28, -20, -16, -42, 0, -42); p.bezierCurveTo(16, -42, 28, -20, 0, 3); }, '#e6382f'); ink(p => el(p, 0, -25, 7), '#fff', 2.5); } },
  { c: '#ffd257', pat() { fill(p => { p.rect(-70, -70, 140, 38); el(p, -30, -32, 13, 12); el(p, 4, -32, 17, 15); el(p, 36, -32, 11, 9); }, '#a0561f'); }, hat() { ink(p => el(p, 0, -13, 13), '#e6382f'); fill(p => el(p, -4, -17, 3, 4, .5), '#fff'); line('M2 -25q3 -9 11 -10', INK, 3.5); line('M-27 3Q0 -5 27 3', INK, 13); line('M-27 3Q0 -5 27 3', '#e6382f', 7); } },
  { c: '#f4f9ff', pat() { g.strokeStyle = '#2f7fe6'; g.lineWidth = 15; g.beginPath(); g.arc(0, 0, 47, 0, TAU); g.stroke(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; line(`M${Math.cos(a) * 32} ${Math.sin(a) * 32}L${Math.cos(a) * 38} ${Math.sin(a) * 38}`, INK, 3); } }, hat() { for (const s of [-1, 1]) ink(p => { p.ellipse(s * 20, -4, 16, 15, s * .45, Math.PI, TAU); p.closePath(); }, '#ffd23f'); line('M0 0V-19', INK, 5); ink(p => el(p, 0, -21, 5), '#ff7a5c'); } },
  { c: '#fbf6ea', pat() { line('M0 14V60', '#8d7f74', 5); for (const y of [24, 36, 48]) line(`M-26 ${y}Q0 ${y + 9} 26 ${y}`, '#8d7f74', 5); }, f: 'bone', hat() { ink(p => { el(p, -14, -9, 15, 13); el(p, 14, -9, 15, 13); el(p, 0, -17, 14, 11); }, '#ff9db1'); line('M0 -26V2M-20 -10q8 -6 10 2M20 -10q-8 -6 -10 2', '#d9607c', 3); } },
  { c: '#b4703a', pat() { fill(p => el(p, 0, 60, 50, 34), '#8f5427'); }, f: 'horse', hat() { for (const s of [-1, 1]) ink(p => poly(p, [s * 14, 2, s * 28, -27, s * 35, 6]), '#b4703a'); ink(p => { el(p, -8, -7, 11); el(p, 7, -10, 12); el(p, 1, 3, 11); }, '#4a2c1c'); } },
  { c: '#ee5a4a', pat() { fill(p => p.rect(-70, 26, 140, 50), '#ffd23f'); for (let x = -58; x < 60; x += 24) fill(p => poly(p, [x, 26, x + 14, 26, x + 5, 44]), INK); }, f: 'oni', hat() { curls(5, 9, 24, '#3d2b2b', 2); for (const s of [-1, 1]) ink(spike(s * 16, -8, 15, 29, s * 5), '#ffe08a'); } },
  { c: '#7cc05a', pat() { for (let i = 0; i < 14; i++) fill(p => el(p, (i * 41) % 108 - 54, (i * 29) % 100 - 48, 6, 4), '#5da243'); }, hat() { ink(p => p.rect(-19, -12, 6, 15), '#8b5a35'); ink(p => el(p, -16, -21, 14, 16), '#3f9a4d'); ink(p => p.rect(11, -8, 9, 11), '#fff2da'); ink(p => { p.moveTo(-1, -8); p.quadraticCurveTo(16, -34, 33, -8); p.closePath(); }, '#e6382f'); fill(p => { el(p, 11, -14, 3); el(p, 21, -15, 3); }, '#fff'); } },
  { c: '#ffd9b8', pat() { fill(p => p.rect(-70, 32, 140, 50), '#ff8fb4'); }, f: 'lash', hat() { curls(7, 14, 34, '#9a5a2c', 10); curls(4, 13, 16, '#9a5a2c', -10); ink(p => { for (let i = 0; i < 5; i++) el(p, 24 + Math.cos(i * TAU / 5) * 6, -16 + Math.sin(i * TAU / 5) * 6, 5); }, '#fff', 2); fill(p => el(p, 24, -16, 4), '#ffd23f'); } },
  { c: '#ffe9b8', pat() { for (const [x, y] of [[-40, -14], [40, -14], [-34, 42], [34, 42]]) { ink(p => p.rect(x - 9, y - 10, 18, 19), '#8fd4f5', 2.5); line(`M${x} ${y - 10}v19M${x - 9} ${y}h18`, INK, 2); } }, hat() { ink(p => p.rect(13, -29, 11, 22), '#c0705a'); ink(p => poly(p, [-39, 6, 0, -29, 39, 6]), '#e2503f'); } },
  { c: '#fff3d6', pat() { fill(p => { el(p, -36, -20, 9); el(p, 34, 30, 11); el(p, -22, 44, 8); el(p, 36, -30, 6); }, '#ffc36b'); }, f: 'lash', hat() { ink(p => { p.moveTo(-30, 0); p.bezierCurveTo(-28, -36, 28, -36, 30, 0); p.lineTo(20, 8); p.lineTo(10, -2); p.lineTo(0, 8); p.lineTo(-10, -2); p.lineTo(-20, 8); p.closePath(); }, '#fffdf4'); fill(p => { el(p, -10, -16, 5); el(p, 12, -12, 4); }, '#ff9a76'); } },
];

// ---- 顔（m=1 で 大きな 口） ----
function face(sk, x, y, s, m) {
  g.save(); g.translate(x, y); g.scale(s, s); const f = sk.f;
  if (f === 'orca') fill(p => { el(p, -17, -5, 13, 10, .3); el(p, 17, -5, 13, 10, -.3); }, '#fff');
  if (f === 'bone') fill(p => { el(p, -14, -2, 12, 13); el(p, 14, -2, 12, 13); }, '#5a4a4c');
  for (const e of [-1, 1]) {
    const ex = e * 14; fill(p => el(p, ex, -2, f === 'orca' ? 5 : 7.5, f === 'orca' ? 6 : 9), f === 'bone' ? '#fff' : INK === '' ? '' : f === 'poo' || f === 'shark' || f === 'horse' || f === 'oni' ? '#fff' : INK);
    if (['poo', 'shark', 'horse', 'oni', 'bone'].includes(f)) { g.strokeStyle = INK; g.lineWidth = 2; g.stroke((() => { const p = new Path2D(); el(p, ex, -2, 7.5, 9); return p; })()); fill(p => el(p, ex - e, -1, 4.5, 6), INK); }
    fill(p => el(p, ex - 2, -5, 2.6, 3), '#fff');
    if (f === 'poo') { g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(ex, -2, 12, 0, TAU); g.stroke(); }
    if (f === 'lash') line(`M${ex + e * 6} -9l${e * 5} -4M${ex + e * 8} -5l${e * 6} -1`, INK, 2.5);
    if (f === 'oni') line(`M${ex - e * 8} -11L${ex + e * 8} -17`, INK, 4.5);
    fill(p => el(p, e * 27, 9, 6.5, 4.5), 'rgba(255,112,112,.55)');
  }
  if (f === 'cow') { ink(p => el(p, 0, 17, 21, 12), '#ffb0b4', 3); fill(p => { el(p, -8, 14, 3, 4); el(p, 8, 14, 3, 4); }, '#a34b57'); if (m) ink(p => el(p, 0, 25, 9, 7), '#8d2f3c', 2.5); else line('M-6 22q6 4 12 0', INK, 2.5); }
  else if (f === 'horse') { ink(p => el(p, 0, 18, 20, 14), '#e7bd8d', 3); fill(p => { el(p, -8, 14, 3, 4); el(p, 8, 14, 3, 4); }, '#7b4a2a'); if (m) ink(p => el(p, 0, 26, 9, 7), '#8d2f3c', 2.5); else line('M-7 23q7 5 14 0', INK, 2.5); }
  else if (f === 'shark') { const h = m ? 20 : 12; ink(p => { p.moveTo(-23, 11); p.quadraticCurveTo(0, 5, 23, 11); p.quadraticCurveTo(18, 11 + h * 1.5, 0, 12 + h); p.quadraticCurveTo(-18, 11 + h * 1.5, -23, 11); }, '#b92b3f', 3); for (let i = -2; i < 3; i++) fill(p => poly(p, [i * 8 - 4, 9.5, i * 8 + 4, 9.5, i * 8, 17]), '#fff'); }
  else if (f === 'rabbit') { fill(p => el(p, 0, 7, 4, 3), '#f0708a'); if (m) ink(p => el(p, 0, 17, 7, 7), '#8d2f3c', 2.5); else line('M0 10v3M-7 12q4 6 7 1q3 5 7 -1', INK, 2.5); }
  else if (m) { ink(p => { p.moveTo(-12, 10); p.quadraticCurveTo(0, 7, 12, 10); p.quadraticCurveTo(10, 27, 0, 27); p.quadraticCurveTo(-10, 27, -12, 10); }, '#8d2f3c', 3); fill(p => el(p, 0, 22, 6, 4), '#ff7b86'); }
  else if (f === 'ghost') { line('M-9 11q9 6 18 0', INK, 3); ink(p => { p.moveTo(-1, 14); p.lineTo(8, 13); p.quadraticCurveTo(10, 25, 4, 25); p.quadraticCurveTo(-2, 24, -1, 14); }, '#ff7b86', 2.5); }
  else line('M-9 11q9 9 18 0', INK, 3.5);
  if (f === 'oni') for (const e of [-1, 1]) fill(p => poly(p, [e * 5, 12, e * 11, 12, e * 9, 5]), '#fff');
  g.restore();
}

// ---- 体の 形 ----
// p: 形 / top: [x, y, 頭の はば] / face: [x, y, 大きさ] / back, front: うしろと 前に かく もの
const legs = (xs, y, c, h = 20) => { for (const x of xs) ink(p => rr(p, x - 6, y - 8, 12, h + 8, 5), c); };
const arms = (x, y, c) => { for (const s of [-1, 1]) { line(`M${s * x} ${y}Q${s * (x + 16)} ${y + 2} ${s * (x + 17)} ${y - 14}`, INK, 12); line(`M${s * x} ${y}Q${s * (x + 16)} ${y + 2} ${s * (x + 17)} ${y - 13}`, c, 5.5); } };
const bbox = a => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < a.length; i += 2) { x0 = Math.min(x0, a[i]); x1 = Math.max(x1, a[i]); y0 = Math.min(y0, a[i + 1]); y1 = Math.max(y1, a[i + 1]); } return [x0, y0, x1, y1]; };
const HOKKAIDO = (() => { const a = SHAPES[0][0], [x0, y0, x1, y1] = bbox(a), k = 112 / Math.max(x1 - x0, y1 - y0); return a.map((v, i) => i % 2 ? (v - (y0 + y1) / 2) * k : (v - (x0 + x1) / 2) * k); })();
const FORM = [
  { p: p => el(p, 0, 0, 49), top: [0, -46, 54], face: [0, 2, 1.1], front() { fill(p => el(p, -27, -29, 6, 11, .75), 'rgba(255,255,255,.8)'); } },
  { p: p => { rr(p, -52, -8, 82, 42, 20); el(p, 22, -14, 33, 30); }, top: [22, -40, 46], face: [22, -13, .9], back(c) { legs([-40, -24, 8, 22], 34, c); line('M-50 4Q-70 2 -66 22', INK, 5); fill(p => el(p, -66, 25, 5, 8), INK); } },
  { p: p => el(p, 0, -8, 46), top: [0, -52, 50], face: [0, -6, 1], back() { ink(p => rr(p, -5, 30, 10, 24, 2), '#fff'); ink(p => rr(p, -30, 48, 60, 11, 6), '#24ab9c'); ink(p => el(p, 0, -8, 52), '#24ab9c'); }, front() { g.globalAlpha = .28; for (let i = 0; i < 16; i++) { const a = i * TAU / 16; line(`M${Math.cos(a) * 32} ${-8 + Math.sin(a) * 32}L${Math.cos(a) * 46} ${-8 + Math.sin(a) * 46}`, INK, 2.5); } g.globalAlpha = 1; } },
  { p: p => { p.moveTo(-38, -28); p.quadraticCurveTo(0, -42, 38, -28); p.bezierCurveTo(44, 16, 22, 46, 0, 58); p.bezierCurveTo(-22, 46, -44, 16, -38, -28); }, top: [0, -34, 50], face: [0, 0, 1], back() { ink(p => rr(p, -6, -86, 12, 60, 3), '#c98b4e'); ink(p => rr(p, -21, -94, 42, 13, 6), '#e6382f'); }, high: -8 },
  { p: p => { el(p, -20, 2, 32, 43); el(p, 20, 2, 32, 43); }, top: [0, -34, 52], face: [0, 4, 1.1], front() { fill(p => el(p, -37, -18, 5, 11, .4), 'rgba(255,255,255,.75)'); line('M-5 -40Q0 -33 5 -40', INK, 4); fill(p => el(p, 24, -45, 13, 6, -.4), '#6bbf3a'); } },
  { p: p => { el(p, 0, 38, 53, 19); el(p, 0, 10, 41, 21); el(p, 0, -16, 28, 19); }, top: [0, -28, 38], face: [0, 9, .95], front() { line('M-33 25Q0 34 33 25M-24 -4Q0 3 24 -4', 'rgba(51,34,44,.35)', 4); } },
  { p: p => rr(p, -45, -46, 90, 92, 20), top: [0, -44, 58], face: [0, -8, 1.1], back() { ink(p => rr(p, -34, 42, 68, 15, 4), '#6b6670'); for (const x of [-28, 28]) ink(p => el(p, x, 57, 8), '#c9c4cc'); }, front() { ink(p => { el(p, -32, 33, 7); el(p, 32, 33, 7); }, '#ffe98a', 2.5); line('M-14 36H14', INK, 4); } },
  { p: p => { rr(p, -40, -34, 80, 88, 22); }, top: [0, -46, 56], face: [0, 0, 1.05], front() { fill(p => { p.moveTo(-40, 30); p.quadraticCurveTo(-10, 20, 12, 30); p.quadraticCurveTo(28, 36, 40, 28); p.lineTo(40, 40); p.quadraticCurveTo(38, 54, 20, 54); p.lineTo(-20, 54); p.quadraticCurveTo(-38, 54, -40, 40); }, '#6b4a30'); for (const [x, h] of [[-28, 14], [-20, 20], [24, 18], [31, 12]]) fill(spike(x, 32, 10, h), '#4fae5b'); ink(p => rr(p, -34, -46, 68, 14, 5), '#c98b4e'); line('M-30 -20V8', 'rgba(255,255,255,.85)', 5); } },
  { p: p => { p.moveTo(-46, -40); p.bezierCurveTo(-16, -54, 16, -24, 54, -38); p.lineTo(54, 26); p.bezierCurveTo(16, 40, -16, 10, -46, 24); p.closePath(); }, top: [2, -40, 52], face: [4, -8, 1.05], back() { line('M-50 -50V60', INK, 11); line('M-50 -50V60', '#f1f1f1', 5); ink(p => el(p, -50, -53, 7), '#ffd23f'); } },
  { p: p => rr(p, -48, -24, 96, 64, 12), top: [0, -46, 52], face: [0, 4, 1], back(c) { line('M-38 -20L0 -50L38 -20', INK, 9); line('M-38 -20L0 -50L38 -20', '#e63c33', 3.5); }, front() { ink(p => rr(p, -52, 34, 104, 13, 5), '#ffd23f'); for (let x = -44; x < 44; x += 22) fill(p => poly(p, [x, 46, x + 9, 46, x + 17, 35, x + 8, 35]), INK); } },
  { p: p => { el(p, 0, 6, 56, 36); rr(p, -20, -44, 40, 34, 9); }, top: [0, -42, 42], face: [4, 5, 1], back() { ink(p => { el(p, -62, -8, 7, 15, .3); el(p, -62, 20, 7, 15, -.3); }, '#ffd23f'); }, front() { for (const x of [-42, 46]) ink(p => el(p, x, 6, 6), '#bfeaff', 2.5); } },
  { p: p => { p.moveTo(-14, -42); p.quadraticCurveTo(0, -56, 14, -42); p.lineTo(52, 28); p.quadraticCurveTo(60, 48, 38, 50); p.lineTo(-38, 50); p.quadraticCurveTo(-60, 48, -52, 28); p.closePath(); }, top: [0, -40, 44], face: [0, 4, 1], front() { ink(p => rr(p, -20, 31, 40, 19, 2), '#26352b', 2.5); }, back() { line('M0 -44Q4 -72 26 -70', INK, 8); line('M0 -44Q4 -72 26 -70', '#e8c98f', 3); fill(p => { for (let i = 0; i < 8; i++) { const a = i * TAU / 8, b = a + TAU / 16; p[i ? 'lineTo' : 'moveTo'](30 + Math.cos(a) * 14, -71 + Math.sin(a) * 14); p.lineTo(30 + Math.cos(b) * 6, -71 + Math.sin(b) * 6); } p.closePath(); }, '#ffb02e'); fill(p => el(p, 30, -71, 4.5), '#fff'); } },
  { p: p => { p.moveTo(-40, 52); p.lineTo(-40, -8); p.bezierCurveTo(-40, -62, 40, -62, 40, -8); p.lineTo(40, 52); p.quadraticCurveTo(30, 36, 20, 50); p.quadraticCurveTo(10, 62, 0, 48); p.quadraticCurveTo(-10, 36, -20, 50); p.quadraticCurveTo(-30, 62, -40, 52); }, top: [0, -46, 52], face: [0, -8, 1.1], back(c) { arms(36, 12, c); } },
  { p: p => poly(p, HOKKAIDO), top: [4, -34, 44], face: [-2, 4, .85] },
  { p: p => { p.moveTo(-30, -40); p.quadraticCurveTo(0, -48, 30, -40); p.lineTo(47, 34); p.quadraticCurveTo(48, 46, 34, 46); p.lineTo(-34, 46); p.quadraticCurveTo(-48, 46, -47, 34); p.closePath(); }, top: [0, -42, 50], face: [0, 4, 1], back(c) { arms(38, 8, c); legs([-20, 20], 44, c, 14); }, front() { line('M-36 -20Q0 -12 36 -20', INK, 12); line('M-36 -20Q0 -12 36 -20', '#e6382f', 6); } },
  { p: p => el(p, 0, 0, 47), top: [0, -46, 50], face: [0, 6, .95], back() { for (const s of [-1, 1]) line(`M${s * 28} 38L${s * 36} 57`, INK, 9); ink(p => el(p, 0, 0, 52), '#2f7fe6'); }, front() { line('M0 0L0 -36M0 0L25 -23', INK, 7); line('M0 0L0 -36', '#e6382f', 3); fill(p => el(p, 0, 0, 5), INK); } },
  { p: p => { el(p, 0, -20, 37, 33); rr(p, -23, 2, 46, 40, 13); }, top: [0, -48, 50], face: [0, -19, .95], back(c) { arms(20, 20, c); legs([-12, 12], 40, c, 18); }, front() { ink(p => { p.moveTo(0, 35); p.bezierCurveTo(-22, 18, -7, 9, 0, 19); p.bezierCurveTo(7, 9, 22, 18, 0, 35); }, '#f2566a', 2.5); } },
  { p: p => { rr(p, -56, -2, 84, 38, 19); p.moveTo(6, 10); p.lineTo(6, -30); p.lineTo(42, -30); p.lineTo(28, 20); p.closePath(); el(p, 27, -28, 29, 25); }, top: [24, -50, 42], face: [28, -28, .8], back(c) { legs([-44, -30, 6, 20], 34, c, 22); line('M-54 6Q-76 10 -68 38', INK, 14); line('M-54 6Q-76 10 -68 36', '#4a2c1c', 7); } },
  { p: p => { el(p, 0, -16, 39, 35); rr(p, -27, 6, 54, 36, 12); }, top: [0, -48, 50], face: [0, -14, 1], back(c) { arms(24, 20, c); legs([-14, 14], 40, c, 17); ink(p => poly(p, [40, 10, 48, 10, 60, -52, 42, -52]), '#7d7480'); } },
  { p: p => { el(p, 0, -20, 36, 32); el(p, -30, 0, 25, 22); el(p, 30, 0, 25, 22); }, top: [0, -48, 48], face: [0, -7, 1], back() { ink(p => { p.moveTo(-12, 10); p.lineTo(-17, 57); p.lineTo(17, 57); p.lineTo(12, 10); p.closePath(); }, '#a06a3c'); } },
  { p: p => el(p, 0, 6, 39, 42), top: [0, -34, 56], face: [0, 12, 1], back() { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = s * (40 + (i % 2) * 5), y = -20 + i * 20; ink(p => el(p, x, y, 14), '#9a5a2c'); line(`M${x - 5} ${y}a5 5 0 1 1 6 5`, INK, 2); } }, front() { curls(6, 11, 33, '#9a5a2c', -6); } },
  { p: p => rr(p, -42, -18, 84, 72, 4), top: [0, -52, 40], face: [0, 14, 1.05], front() { ink(p => poly(p, [-55, -16, 0, -56, 55, -16]), '#e2503f'); line('M-34 -24H34M-20 -36H20', 'rgba(51,34,44,.3)', 3); ink(p => rr(p, -7, 40, 14, 14, 3), '#8b5a35', 2.5); } },
  { p: p => { p.moveTo(0, -52); p.bezierCurveTo(30, -52, 45, -2, 45, 14); p.bezierCurveTo(45, 40, 26, 54, 0, 54); p.bezierCurveTo(-26, 54, -45, 40, -45, 14); p.bezierCurveTo(-45, -2, -30, -52, 0, -52); }, top: [0, -48, 42], face: [0, -2, 1], front() { ink(p => { p.moveTo(-44, 22); p.lineTo(-30, 33); p.lineTo(-16, 21); p.lineTo(0, 34); p.lineTo(16, 21); p.lineTo(30, 33); p.lineTo(44, 22); p.quadraticCurveTo(40, 54, 0, 54); p.quadraticCurveTo(-40, 54, -44, 22); }, '#fffdf4'); fill(p => { el(p, -18, 43, 5); el(p, 20, 42, 4); }, '#ff9a76'); } },
];

// ---- 合体した 絵 ----
// a: だれが / b: 何に なる / c: まざる ゲーム（なければ -1） / m: 口 / carry: 頭に 乗せる ゲーム
function fused(a, b, c, m, carry) {
  const A = SKIN[a], F = FORM[b], C = c >= 0 ? SKIN[c] : null;
  g.save(); F.back && F.back(A.c);
  const path = ink(F.p, A.c, 4);
  g.save(); g.clip(path); g.save(); A.pat(); g.restore();
  if (C) { const q = new Path2D(); q.moveTo(-90, 90); q.lineTo(-90, 34); q.quadraticCurveTo(0, 34, 90, -26); q.lineTo(90, 90); q.closePath(); g.clip(q); g.fillStyle = C.c; g.fillRect(-90, -90, 180, 180); C.pat(); }   // 下の ほうは まざる ゲームの もよう
  g.restore();
  F.front && F.front();
  const [tx, ty, tw] = F.top, k = Math.max(.8, tw / 56);
  if (C) { g.save(); g.translate(tx, ty - 24 * k); g.scale(k * .72, k * .72); C.hat(); g.restore(); }
  g.save(); g.translate(tx, ty); g.scale(k, k); A.hat(); g.restore();
  if (carry >= 0) { g.save(); g.translate(tx - 6, ty - 36); g.scale(.62, .62); fused(carry, carry, -1, 0, -1); g.restore(); }
  face(A, F.face[0], F.face[1], F.face[2], m);
  g.restore();
}
// いちど かいた 絵は とっておく（たくさん 出しても 重く ならない ように）
const SPR = new Map(), SW = 190, SHH = 260, SY = 175;   // 絵の はば、高さ、まん中の 高さ
function sprite(a, b, c = -1, m = 0, carry = -1) {
  const key = [a, b, c, m, carry].join(); let s = SPR.get(key); if (s) return s;
  if (SPR.size > 90) SPR.delete(SPR.keys().next().value);
  s = document.createElement('canvas'); const k = 2.4; s.width = SW * k; s.height = SHH * k; const old = g; g = s.getContext('2d'); g.scale(k, k); g.translate(SW / 2, SY); fused(a, b, c, m, carry); g = old; SPR.set(key, s); return s;
}
// x, y に 高さ h くらいで かく。o: {m 口, r まわす, sx, sy のびちぢみ, f 左右ぎゃく, a うすさ}
function put(s, x, y, h, o = {}) { const k = h / 100; g.save(); g.translate(x, y); if (o.r) g.rotate(o.r); g.scale(k * (o.sx || 1) * (o.f ? -1 : 1), k * (o.sy || 1)); if (o.a != null) g.globalAlpha *= o.a; g.drawImage(s, -SW / 2, -SY, SW, SHH); g.restore(); }
const self = (k, x, y, h, o = {}) => put(sprite(k, k, -1, o.m || 0), x, y, h, o);
