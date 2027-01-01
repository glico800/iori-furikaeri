// 家を 買いに 来る 人の 絵
const SKIN = ['#ffdcbc', '#f6c89f', '#dba377', '#a8714a'], HAIR = ['#3a2c28', '#6b4128', '#a8672f', '#e0b04e', '#565a66'], CLOTH = [RED, '#ef8a3a', YE, GN2, '#3aa08d', BL, '#8a68b4', PK, WT, '#565a66'];
const pick = a => a[Math.random() * a.length | 0], rnd = (a, b) => a + Math.random() * (b - a);
// f: 女の人、kid: 子ども、old: お年より、st: かみの 形
const newHito = o => { const old = o.old; return { f: 0, kid: 0, skin: pick(SKIN), hair: old ? '#e8e6e0' : pick(HAIR), top: pick(CLOTH), bot: pick(['#3f5f8f', '#565a66', '#85512f', RED, '#3aa08d']), st: Math.random() * 4 | 0, skirt: o.f && Math.random() < .55 ? 1 : 0, glass: Math.random() < .2 ? 1 : 0, ...o }; };
// どんな 家族が 来るか
function newFamily() {
  const q = Math.random(), old = Math.random() < .15 ? 1 : 0, kid = () => newHito({ f: +(Math.random() < .5), kid: 1 }), one = f => newHito({ f, old });
  if (q < SINGLE) { const p = [one(+(Math.random() < .5))]; if (!old && Math.random() < KID_SINGLE) p.push(kid()); return p; }
  const p = [one(0), one(1)]; if (!old && Math.random() < KID_COUPLE) { p.push(kid()); if (Math.random() < .4) p.push(kid()); } return p;
}
const famName = p => { const k = p.filter(q => q.kid).length, a = p.length - k; return a === 1 ? (k ? '親子' : p[0].old ? (p[0].f ? '一人ぐらしのおばあさん' : '一人ぐらしのおじいさん') : p[0].f ? '一人ぐらしの女の人' : '一人ぐらしの男の人') : (p[0].old ? 'おじいさんとおばあさん' : k ? `夫婦と子ども${k > 1 ? k + '人' : ''}` : '夫婦'); };

// pose: stand（足もとが 0,0）/ sit（おしりが 0,0）/ lie（ねる）/ in（中に 入る）
function hito(p, pose, t, o = {}) {
  const s = p.kid ? .7 : 1; g.save(); g.scale(s, s);
  if (pose === 'lie') { g.rotate(-Math.PI / 2); g.translate(0, 34); }                // 左が まくら
  else if (pose !== 'sit') g.translate(0, -20);
  const w = o.walk ? sin(t * 16) : 0, leg = (x, x2, y2, c = p.bot) => { L(INK, 9, x, 0, x2, y2); L(c, 5.5, x, 0, x2, y2); O(x2 + 1.5, y2 + 1, 5, 3, INK, 0); };
  if (pose === 'sit') { leg(-5, -6, 15); leg(5, 6, 15); } else { leg(-5, -5 - w * 7, 18 - Math.abs(w) * 3); leg(5, 5 + w * 7, 18 - Math.abs(w) * 3); }
  // うしろの かみ
  if (p.f) { if (p.st % 2 === 0) B(-14, -48, 28, 34, p.hair, 11); else { O(-15, -42, 6, 8, p.hair); O(15, -42, 6, 8, p.hair); } }
  // うで
  const up = o.joy ? 1 : 0, arm = d => { const x = d * (up ? 19 : 14), y = up ? -34 + sin(t * 14 + d) * 3 : -4 - w * d * 3; L(INK, 8, d * 8, -18, x, y); L(p.top, 4.5, d * 8, -18, x, y); O(x, y, 3.2, 3.2, p.skin); }; arm(-1); arm(1);
  if (p.skirt) D(p.top, 'M-8-22L8-22L14 6L-14 6Z'); else B(-10, -23, 20, 25, p.top, 6);
  // 顔
  const hy = -36; O(-13, hy + 1, 3, 3.5, p.skin); O(13, hy + 1, 3, 3.5, p.skin); O(0, hy, 13, 12.5, p.skin);
  D(p.hair, p.f ? 'M-13.5-35Q-15-51 0-51Q15-51 13.5-35Q9-44 0-44Q-8-44-13.5-35Z' : ['M-13.5-36Q-15-51 0-51Q15-51 13.5-36Q9-43 0-42Q-9-43-13.5-36Z', 'M-13-36L-16-46L-9-46L-8-54L-1-49L5-55L8-47L16-47L13-36Q0-46-13-36Z', 'M-13.5-36Q-16-50-2-52Q15-52 13.5-36Q12-43 2-43Q-6-40-13.5-36Z', 'M-13.5-37Q-14-50 0-50Q14-50 13.5-37L10-42L-10-42Z'][p.st]);
  if (p.kid && !p.f) D(p.top, 'M-13-41Q-13-53 0-53Q13-53 13-41L20-40L20-38L-13-39Z');
  if (o.sleep) { for (const x of [-5, 5]) { g.beginPath(); g.arc(x, hy, 2.6, .2, Math.PI - .2); g.stroke(); } }
  else if (t % 3.7 > .12) { O(-5, hy, 1.7, 2.4, INK, 0); O(5, hy, 1.7, 2.4, INK, 0); } else { L(INK, 2, -7, hy, -3, hy); L(INK, 2, 3, hy, 7, hy); }
  if (p.glass) { O(-5, hy, 4.5, 4.5, null); O(5, hy, 4.5, 4.5, null); }
  O(-9, hy + 5, 2.4, 1.6, '#f3957f', 0); O(9, hy + 5, 2.4, 1.6, '#f3957f', 0);
  if (o.sad) { g.beginPath(); g.arc(0, hy + 9, 3.4, Math.PI + .3, -.3); g.stroke(); } else if (o.joy) D(RED, `M-4 ${hy + 4}L4 ${hy + 4}Q0 ${hy + 11}-4 ${hy + 4}Z`); else { g.beginPath(); g.arc(0, hy + 3.5, 3.4, .3, Math.PI - .3); g.stroke(); }
  g.restore();
}
