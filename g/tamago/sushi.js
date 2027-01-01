// お寿司の 絵と、絵を かくための 小さな 道具。g は いま かいている canvas
let g;
const INK = '#3a2a2e';
const shape = (fill, line = 4, ink = INK) => { if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = ink; g.lineWidth = line; g.lineJoin = g.lineCap = 'round'; g.stroke(); } };
const oval = (x, y, a, b, fill, line = 4, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); shape(fill, line); };
const box = (x, y, w, h, r, fill, line = 4) => { g.beginPath(); g.roundRect(x, y, w, h, r); shape(fill, line); };
const poly = (p, fill, line = 4) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); shape(fill, line); };
const line = (p, w = 4, c = INK) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); shape(0, w, c); };
const curve = (x, y, a, b, c, d, w = 4, col = INK) => { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(a, b, c, d); shape(0, w, col); };
const at = (x, y, s, r, f) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); f(); g.restore(); };

// お寿司の 種類（name を ふやすときは、下の sushi() にも 絵を たす）
const NETA = {
  maguro: 'マグロ', salmon: 'サーモン', ebi: 'エビ', tamago: 'たまご', ikura: 'イクラ',
  ika: 'イカ', tako: 'タコ', uni: 'ウニ', anago: 'アナゴ', kappa: 'かっぱ巻き',
};
const NKEYS = Object.keys(NETA);

// お寿司 1こ。まん中の 下が (x,y)、よこ 80 くらい。wasabi: ワサビ入り
function sushi(k, x, y, s = 1, wasabi = false, r = 0) {
  at(x, y, s, r, () => {
    if (k === 'kappa') {                                        // のりまき 2こ
      for (const dx of [-19, 19]) { box(dx - 18, -38, 36, 38, 9, '#25352f'); oval(dx, -36, 18, 10, '#fffdf4'); oval(dx, -36, 7, 4.5, '#7cc24d', 2.5); }
    } else if (k === 'ikura' || k === 'uni') {                  // 軍艦
      box(-35, -30, 70, 30, 12, '#25352f'); oval(0, -30, 35, 11, '#fffdf4');
      if (k === 'ikura') for (const [a, b] of [[-22, -35], [-8, -38], [8, -38], [22, -35], [-15, -29], [0, -30], [15, -29], [-6, -45], [8, -45]]) { oval(a, b, 8.5, 8.5, '#ff7a2e', 2.5); oval(a - 2.5, b - 3, 2.4, 2.4, '#ffe0b8', 0); }
      else for (const [a, b, q] of [[-18, -34, .3], [16, -34, -.3], [0, -32, 0], [-8, -42, -.2], [10, -42, .3]]) { oval(a, b, 14, 8, '#f3a62b', 3, q); curve(a - 7, b - 1, a, b - 5, a + 7, b - 1, 2, '#ffd98a'); }
    } else {                                                    // にぎり
      box(-34, -25, 68, 25, 13, '#fffdf4'); for (const [a, b] of [[-20, -9], [-4, -6], [12, -9], [24, -7]]) curve(a - 3, b, a, b - 4, a + 3, b, 2, '#d9cfbd');
      if (k === 'ebi') { poly([[34, -30], [54, -46], [50, -31], [57, -18]], '#ea4f36'); }
      const col = { maguro: '#d8344a', salmon: '#ff8a4c', ebi: '#fff1e4', tamago: '#ffd23f', ika: '#fbfbff', tako: '#fff4f2', anago: '#a5653a' }[k];
      const body = () => { g.beginPath(); if (k === 'tamago') g.roundRect(-39, -44, 78, 25, 6); else { g.moveTo(-41, -17); g.bezierCurveTo(-43, -38, -30, -46, -8, -45); g.lineTo(14, -45); g.bezierCurveTo(34, -44, 43, -34, 41, -17); g.quadraticCurveTo(0, -27, -41, -17); } };
      body(); shape(col); g.save(); body(); g.clip();
      if (k === 'maguro' || k === 'salmon') for (let i = -34; i < 50; i += 17) curve(i - 6, -14, i + 5, -30, i, -50, 4, k === 'maguro' ? '#f08a90' : '#ffd3b0');
      if (k === 'ebi') for (let i = -28; i < 40; i += 19) curve(i, -14, i + 7, -30, i, -50, 8, '#f4713f');
      if (k === 'ika') for (let i = -26; i < 40; i += 13) line([[i, -20], [i + 6, -46]], 2.5, '#c9d2ea');
      if (k === 'tako') { g.beginPath(); g.moveTo(-41, -17); g.bezierCurveTo(-43, -38, -30, -46, -8, -45); g.lineTo(14, -45); g.bezierCurveTo(34, -44, 43, -34, 41, -17); shape(0, 15, '#b83a57'); for (const a of [-18, 0, 18]) oval(a, -29, 4, 3.4, '#f3b9c4', 0); }
      if (k === 'anago') { for (let i = -30; i < 40; i += 20) line([[i, -44], [i + 10, -22], [i + 20, -44]], 5, '#5f2f18'); }
      if (k !== 'tako') curve(-26, -37, -14, -41, 0, -40, 3, '#ffffffaa');
      g.restore(); body(); shape(0);
      if (k === 'tamago') box(-8, -46, 16, 47, 3, '#25352f', 3);
    }
    if (wasabi) { g.beginPath(); g.moveTo(-15, -44); g.bezierCurveTo(-18, -58, -4, -54, 0, -66); g.bezierCurveTo(4, -54, 18, -58, 15, -44); g.quadraticCurveTo(0, -38, -15, -44); shape('#9ad24a', 3); curve(-7, -49, 0, -53, 7, -48, 2.5, '#5e9a26'); }
  });
}
