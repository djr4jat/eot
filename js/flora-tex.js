/* Painted foliage for Earth Over Time: one 2048 × 2048 atlas of 8 × 8 tiles (256 px each), drawn with
   canvas paths when the app starts, so no image files are needed.
   Tiles 0–34 are ground plants (same numbering as the old pixel sprites); 35–55 are tree foliage.
   Upright plants grow from the bottom centre of their tile; flat ground patches (moss, mats, lily pads)
   are seen from above. Leaf colours are reconstructions: fossils rarely keep colour. */

export const FT = { frond: 35, cycad: 36, palm: 37, magnolia: 38, broad: 39, acacia: 40, birch: 41, needles: 42, arauc: 43, ginkgo: 44,
  lycTuft: 45, whorl: 46, dicro: 47, glosso: 48, strap: 49, charnia: 50, crinoid: 51, kelp: 52, bloom: 53, archaeo: 54, walchia: 55, darkNeedles: 56 };

export function paintFoliage(T3, size) {
  const N = 8, TS = size || 256, c = document.createElement('canvas');
  c.width = c.height = N * TS;
  const g = c.getContext('2d'), K = TS / 256;
  let seed = 1;
  const rnd = function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const R = function (a, b) { return a + (b - a) * rnd(); };
  const hsl = function (h, s, l, a) { return 'hsla(' + h + ',' + s + '%,' + l + '%,' + (a === undefined ? 1 : a) + ')'; };
  const jit = function (h, s, l, d) { return hsl(h + R(-d, d), s + R(-d, d) * .6, l + R(-d, d) * .7); };
  function dir(a, l) { return [Math.sin(a) * l, -Math.cos(a) * l]; }
  /* a tapered, curved blade from (x, y) at angle a (0 = straight up) */
  function blade(x, y, len, a, bend, w, c1, c2) {
    const d1 = dir(a, len * .5), mx = x + d1[0], my = y + d1[1], d2 = dir(a + bend, len * .5), tx = mx + d2[0], ty = my + d2[1];
    const nx = Math.cos(a) * w / 2, ny = Math.sin(a) * w / 2;
    g.beginPath(); g.moveTo(x - nx, y - ny); g.quadraticCurveTo(mx - nx * .7, my - ny * .7, tx, ty); g.quadraticCurveTo(mx + nx * .7, my + ny * .7, x + nx, y + ny); g.closePath();
    const gr = g.createLinearGradient(x, y, tx, ty); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fill();
    return [tx, ty];
  }
  /* a pointed leaf with a midrib */
  function leaf(x, y, a, len, wid, c1, c2, rib) {
    const t = dir(a, len), tx = x + t[0], ty = y + t[1], m = dir(a, len * .45), nx = Math.cos(a) * wid, ny = Math.sin(a) * wid;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + m[0] - nx, y + m[1] - ny, tx, ty); g.quadraticCurveTo(x + m[0] + nx, y + m[1] + ny, x, y); g.closePath();
    const gr = g.createLinearGradient(x - nx, y - ny, x + nx, y + ny); gr.addColorStop(0, c1); gr.addColorStop(.5, c2); gr.addColorStop(1, c1); g.fillStyle = gr; g.fill();
    if (rib) { g.strokeStyle = rib; g.lineWidth = Math.max(.6, wid * .12); g.beginPath(); g.moveTo(x, y); g.lineTo(x + t[0] * .9, y + t[1] * .9); g.stroke(); }
  }
  function stem(x0, y0, x1, y1, w, col) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
  function curve(pts, w, col) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.stroke(); }
  /* a pinnate frond: rachis with paired leaflets that shrink toward the tip */
  function pinnate(x, y, a, len, bend, ll, lw, pairs, hue, sat, lit, la, rach) {
    let px = x, py = y; const pts = [[x, y]];
    for (let i = 1; i <= pairs; i++) {
      const t = i / pairs, aa = a + bend * t, d = dir(aa, len / pairs); px += d[0]; py += d[1]; pts.push([px, py]);
      const s = Math.sin(Math.PI * Math.min(1, t * 1.15 + .08)) * .85 + .15, L = ll * s;
      [-1, 1].forEach(function (sd) { leaf(px, py, aa + sd * (la || 1.05), L, lw * s, jit(hue, sat, lit - 6, 5), jit(hue, sat, lit + 6, 5), hsl(hue, sat - 10, lit + 14, .5)); });
    }
    curve(pts, Math.max(1, 2.2 * K), rach || hsl(hue - 10, sat - 15, lit - 12));
    return [px, py];
  }
  function flowerHead(x, y, r, n, col, mid) {
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R(0, .3); leaf(x, y, a, r, r * .38, col, col); }
    g.fillStyle = mid; g.beginPath(); g.arc(x, y, r * .3, 0, 6.283); g.fill();
  }
  function blob(x, y, r, col) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, r, r * R(.75, 1), R(0, 3), 0, 6.283); g.fill(); }
  function grass(n, h0, h1, hue, sat, l0, l1, spread) {
    for (let i = 0; i < n; i++) {
      const x = 128 * K + R(-spread, spread) * K, a = R(-.35, .35), h = R(h0, h1) * K;
      blade(x, 256 * K, h, a, a * R(.5, 1.6) + R(-.3, .3), R(3, 6) * K, jit(hue, sat, l0, 6), jit(hue + 6, sat, l1, 6));
    }
  }
  const T = [];
  /* ---- ground plants (0–34) ---- */
  T[0] = function () { grass(46, 90, 240, 95, 45, 22, 42, 48); };
  T[1] = function () { grass(40, 110, 245, 45, 45, 38, 62, 52); for (let i = 0; i < 10; i++) { const x = R(70, 186) * K, y = R(30, 90) * K; blade(x, y + 40 * K, 40 * K, R(-.2, .2), 0, 5 * K, hsl(42, 40, 55), hsl(45, 50, 72)); } };
  T[2] = function () { grass(42, 70, 200, 75, 18, 38, 58, 50); };
  T[3] = function () { for (let i = 0; i < 7; i++) { const a = -1.15 + i * 2.3 / 6 + R(-.12, .12); pinnate(128 * K, 254 * K, a, R(150, 210) * K, a * .5, 24 * K, 6 * K, 13, 110, 45, 30); } };
  T[4] = function () { for (let s = 0; s < 4; s++) { const x = R(70, 186) * K, h = R(160, 240) * K, n = 10; for (let k = 0; k < n; k++) { const y0 = 256 * K - h * k / n, y1 = 256 * K - h * (k + 1) / n; stem(x, y0, x, y1, 4 * K, hsl(95, 35, 30 + (k % 2) * 6)); if (k > 1 && k < n - 1) for (let j = 0; j < 9; j++) { const a = -1.4 + j * 2.8 / 8; blade(x, y1, R(14, 26) * K * (1 - k / n * .5), a, .4 * Math.sign(a), 1.6 * K, hsl(100, 38, 28), hsl(95, 40, 38)); } } g.fillStyle = hsl(35, 30, 32); g.beginPath(); g.ellipse(x, 256 * K - h - 6 * K, 4 * K, 9 * K, 0, 0, 6.283); g.fill(); } };
  T[5] = function () { for (let s = 0; s < 6; s++) { const f = function (x, y, a, l, d) { const e = blade(x, y, l, a, 0, Math.max(2, 5 - d) * K, hsl(85, 35, 32), hsl(80, 40, 40)); if (d >= 3) { g.fillStyle = hsl(32, 60, 40); g.beginPath(); g.ellipse(e[0], e[1], 4 * K, 7 * K, a, 0, 6.283); g.fill(); return; } f(e[0], e[1], a - R(.25, .5), l * .8, d + 1); f(e[0], e[1], a + R(.25, .5), l * .8, d + 1); }; f(R(80, 176) * K, 256 * K, R(-.2, .2), R(45, 65) * K, 0); } };
  T[6] = function () { for (let s = 0; s < 5; s++) { const x = R(70, 186) * K, h = R(140, 220) * K, a = R(-.15, .15); const e = blade(x, 256 * K, h, a, R(-.2, .2), 5 * K, hsl(105, 35, 26), hsl(100, 40, 34)); for (let k = 0; k < 40; k++) { const t = k / 40, px = x + (e[0] - x) * t, py = 256 * K + (e[1] - 256 * K) * t; blade(px, py, R(8, 14) * K, a + (k % 2 ? 1.1 : -1.1), 0, 2.5 * K, hsl(105, 40, 30), hsl(100, 45, 40)); } } };
  T[7] = function () { for (let s = 0; s < 4; s++) { let x = R(60, 196) * K, y = 256 * K; for (let k = 0; k < 8; k++) { const nx = x + R(-14, 14) * K, ny = y - R(18, 28) * K; stem(x, y, nx, ny, 2.5 * K, hsl(90, 35, 30)); x = nx; y = ny; for (let j = 0; j < 6; j++) leaf(x, y, j * 1.047, R(12, 16) * K, 6 * K, hsl(105, 40, 32), hsl(100, 45, 42)); } } };
  T[8] = function () { stem(128 * K, 256 * K, 128 * K, 160 * K, 7 * K, hsl(30, 30, 25)); for (let i = 0; i < 8; i++) { const a = -1.4 + i * 2.8 / 7; pinnate(128 * K, 165 * K, a, R(90, 120) * K, a * .7, 20 * K, 7 * K, 10, 115, 35, 30); } };
  T[9] = function () { for (let s = 0; s < 2; s++) { const x = (90 + s * 76) * K, h = R(130, 180) * K; stem(x, 256 * K, x, 256 * K - h, 9 * K, hsl(70, 25, 35)); for (let k = 0; k < 14; k++) { const a = -1.3 + k * 2.6 / 13; blade(x, 256 * K - h + 8 * K, R(40, 60) * K, a, a * .6, 4 * K, hsl(100, 40, 30), hsl(95, 45, 40)); } g.fillStyle = hsl(35, 40, 35); g.beginPath(); g.ellipse(x, 256 * K - h - 4 * K, 7 * K, 12 * K, 0, 0, 6.283); g.fill(); } };
  T[10] = function () { for (let i = 0; i < 11; i++) { const a = -1.35 + i * 2.7 / 10; pinnate(128 * K, 250 * K, a, R(100, 140) * K, a * .4, 16 * K, 3.5 * K, 14, 125, 40, 24, .9); } g.fillStyle = hsl(30, 30, 30); g.beginPath(); g.ellipse(128 * K, 250 * K, 18 * K, 10 * K, 0, 0, 6.283); g.fill(); };
  function flowers(n, cols, h0, h1, petals) { for (let i = 0; i < n; i++) { const x = R(70, 186) * K, h = R(h0, h1) * K, a = R(-.25, .25); const e = blade(x, 256 * K, h, a, R(-.15, .15), 3.5 * K, hsl(105, 40, 28), hsl(100, 40, 38)); for (let k = 0; k < 3; k++) { const t = R(.25, .7); leaf(x + (e[0] - x) * t, 256 * K + (e[1] - 256 * K) * t, a + (k % 2 ? .9 : -.9), R(18, 28) * K, 6 * K, hsl(105, 40, 30), hsl(100, 45, 40)); } flowerHead(e[0], e[1], R(10, 15) * K, petals || 6, cols[Math.floor(rnd() * cols.length)], hsl(48, 90, 55)); } }
  T[11] = function () { flowers(7, [hsl(48, 60, 92), hsl(60, 50, 86)], 70, 150, 7); };
  T[12] = function () { flowers(6, [hsl(2, 70, 50), hsl(18, 80, 56)], 90, 190); };
  T[13] = function () { flowers(7, [hsl(50, 90, 58), hsl(45, 85, 62)], 80, 170, 8); };
  T[14] = function () { flowers(6, [hsl(270, 45, 60), hsl(230, 55, 62)], 90, 190, 5); };
  T[15] = function () { flowers(7, [hsl(0, 0, 96), hsl(320, 30, 92)], 80, 170, 6); };
  T[16] = function () { grass(16, 60, 140, 70, 25, 34, 50, 45); flowers(6, [hsl(50, 85, 60), hsl(275, 40, 62), hsl(0, 0, 95), hsl(340, 50, 70)], 70, 150, 5); };
  T[17] = function () { for (let i = 0; i < 9; i++) { const a = -1.3 + i * 2.6 / 8 + R(-.1, .1); leaf(128 * K, 252 * K, a, R(80, 120) * K, R(18, 26) * K, hsl(110, 40, 26), hsl(105, 45, 40), hsl(100, 30, 55, .6)); } };
  T[18] = function () { for (let i = 0; i < 12; i++) { let x = 128 * K + R(-10, 10) * K, y = 256 * K; const a = R(-1.1, 1.1); for (let k = 0; k < 10; k++) { const d = dir(a + R(-.2, .2), R(12, 18) * K), nx = x + d[0], ny = y + d[1]; stem(x, y, nx, ny, 2 * K, hsl(60, 10, 45)); x = nx; y = ny; if (k > 2) for (let j = 0; j < 3; j++) blade(x, y, R(8, 14) * K, a + R(-1.2, 1.2), 0, 3 * K, hsl(90, 12, 58), hsl(90, 10, 70)); } } };
  T[19] = function () { grass(38, 80, 210, 100, 35, 18, 32, 40); };
  T[20] = function () { grass(20, 70, 160, 90, 30, 30, 42, 46); for (let i = 0; i < 8; i++) { const x = R(70, 186) * K, h = R(120, 200) * K; stem(x, 256 * K, x + R(-6, 6) * K, 256 * K - h, 2.5 * K, hsl(80, 30, 40)); for (let k = 0; k < 26; k++) blob(x + R(-10, 10) * K, 256 * K - h + R(-12, 8) * K, R(3, 6) * K, hsl(0, 0, R(90, 99))); } };
  T[21] = function () { for (let i = 0; i < 14; i++) { let x = 128 * K + R(-30, 30) * K, y = 256 * K; const a = R(-1.2, 1.2); for (let k = 0; k < 6; k++) { const d = dir(a + R(-.3, .3), R(10, 16) * K), nx = x + d[0], ny = y + d[1]; stem(x, y, nx, ny, 2.2 * K, hsl(20, 30, 25)); x = nx; y = ny; leaf(x, y, a + R(-1, 1), R(10, 14) * K, 5 * K, hsl(120, 35, 22), hsl(115, 40, 32)); } } for (let i = 0; i < 14; i++) blob(R(70, 186) * K, R(170, 235) * K, R(4, 6) * K, rnd() < .5 ? hsl(352, 75, 42) : hsl(235, 45, 32)); };
  T[22] = function () { for (let s = 0; s < 8; s++) { const x = R(50, 206) * K, h = R(170, 250) * K, a = R(-.15, .15); const e = blade(x, 256 * K, h, a, R(-.1, .1), 5 * K, hsl(85, 35, 32), hsl(70, 40, 45)); if (rnd() < .7) { g.fillStyle = hsl(28, 45, 30); g.beginPath(); g.ellipse(e[0], e[1] + 18 * K, 5 * K, 18 * K, a, 0, 6.283); g.fill(); } } grass(14, 60, 150, 95, 35, 25, 38, 60); };
  T[23] = function () { for (let s = 0; s < 6; s++) { let x = R(60, 196) * K, y = 256 * K; const pts = [[x, y]]; for (let k = 0; k < 18; k++) { x += Math.sin(k * .45 + s) * 4 * K; y -= 14 * K; pts.push([x, y]); } for (let k = 1; k < pts.length; k++) blade(pts[k - 1][0], pts[k - 1][1], 16 * K, Math.sin(k * .45 + s) * .3, 0, R(10, 16) * K, hsl(85, 45, 28), hsl(80, 50, 38)); } };
  T[24] = function () { for (let s = 0; s < 7; s++) { const f = function (x, y, a, l, d) { const e = blade(x, y, l, a, R(-.2, .2), Math.max(2, 6 - d) * K, hsl(350, 45, 30), hsl(355, 50, 42)); if (d < 4) { f(e[0], e[1], a - R(.2, .5), l * .8, d + 1); f(e[0], e[1], a + R(.2, .5), l * .8, d + 1); } }; f(R(70, 186) * K, 256 * K, R(-.3, .3), R(40, 60) * K, 0); } };
  function patch(cols, n, r0, r1) { for (let i = 0; i < n; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 100 * K; blob(128 * K + Math.cos(a) * d, 128 * K + Math.sin(a) * d, R(r0, r1) * K, cols[Math.floor(rnd() * cols.length)]); } }
  T[25] = function () { patch([hsl(85, 40, 22), hsl(90, 45, 28), hsl(95, 40, 34), hsl(80, 35, 26)], 900, 3, 7); };
  T[26] = function () { for (let i = 0; i < 9; i++) { const cx = R(40, 216) * K, cy = R(40, 216) * K; for (let j = 0; j < 5; j++) leaf(cx, cy, j * 1.25 + R(0, .4), R(26, 38) * K, 12 * K, hsl(115, 35, 26), hsl(110, 40, 36), hsl(110, 30, 45, .5)); } };
  T[27] = function () { for (let i = 0; i < 26; i++) { const cx = R(30, 226) * K, cy = R(30, 226) * K, col = rnd() < .5 ? hsl(48, 55, 58) : hsl(80, 12, 70); for (let j = 0; j < 22; j++) blob(cx + R(-10, 10) * K, cy + R(-10, 10) * K, R(2, 5) * K, col); } };
  T[28] = function () { patch([hsl(70, 20, 32), hsl(40, 25, 30), hsl(80, 22, 28), hsl(60, 18, 36)], 1100, 3, 8); };
  T[29] = function () { for (let i = 0; i < 4; i++) { const cx = R(55, 200) * K, cy = R(55, 200) * K, r = R(34, 46) * K, a0 = rnd() * 6.283; g.fillStyle = hsl(115, 45, 30); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, a0 + .25, a0 + 6.03); g.closePath(); g.fill(); g.strokeStyle = hsl(110, 35, 40, .7); g.lineWidth = 1.5 * K; for (let k = 0; k < 9; k++) { const a = a0 + .4 + k * .65; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * r * .9, cy + Math.sin(a) * r * .9); g.stroke(); } } flowerHead(128 * K, 128 * K, 18 * K, 10, hsl(330, 40, 92), hsl(50, 90, 55)); };
  T[30] = function () { for (let i = 0; i < 9; i++) { const cx = R(30, 226) * K, cy = R(30, 226) * K, r = R(9, 15) * K, a = rnd() * 6.283; g.fillStyle = hsl(35, 25, R(72, 86)); g.beginPath(); g.ellipse(cx, cy, r, r * .8, a, 0, 6.283); g.fill(); g.strokeStyle = hsl(30, 25, 55); g.lineWidth = 1.2 * K; for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(cx, cy + r * .7); g.lineTo(cx + k * r * .28, cy - r * .7); g.stroke(); } } };
  T[31] = function () { for (let s = 0; s < 3; s++) { const x = (70 + s * 58) * K, h = R(70, 120) * K, w = R(18, 26) * K, col = [hsl(40, 65, 60), hsl(20, 55, 55), hsl(330, 40, 60)][s]; g.fillStyle = col; g.beginPath(); g.moveTo(x - w * .5, 256 * K); g.quadraticCurveTo(x - w, 256 * K - h * .6, x - w * .8, 256 * K - h); g.lineTo(x + w * .8, 256 * K - h); g.quadraticCurveTo(x + w, 256 * K - h * .6, x + w * .5, 256 * K); g.fill(); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x, 256 * K - h, w * .7, 5 * K, 0, 0, 6.283); g.fill(); for (let k = 0; k < 30; k++) blob(x + R(-w * .7, w * .7), 256 * K - R(0, h), 1.5 * K, 'rgba(0,0,0,.25)'); } };
  T[32] = function () { for (let i = 0; i < 9; i++) { let x = 128 * K + R(-8, 8) * K, y = 256 * K; const a = -1.1 + i * 2.2 / 8; for (let k = 0; k < 7; k++) { const d = dir(a + R(-.25, .25), R(14, 22) * K), nx = x + d[0], ny = y + d[1]; stem(x, y, nx, ny, 3 * K * (1 - k / 8), hsl(30, 30, 25)); x = nx; y = ny; if (k > 1) for (let j = 0; j < 3; j++) leaf(x, y, a + R(-1.4, 1.4), R(16, 24) * K, 7 * K, hsl(105, 40, 24), hsl(100, 45, 36)); } } };
  T[33] = function () { for (let i = 0; i < 12; i++) { let x = 128 * K + R(-12, 12) * K, y = 256 * K; const a = R(-1.3, 1.3); for (let k = 0; k < 7; k++) { const d = dir(a + R(-.3, .3), R(10, 16) * K), nx = x + d[0], ny = y + d[1]; stem(x, y, nx, ny, 2 * K, hsl(28, 25, 32)); x = nx; y = ny; if (rnd() < .5) blade(x, y, R(8, 12) * K, a + R(-1, 1), 0, 3 * K, hsl(65, 30, 40), hsl(55, 35, 55)); } } };
  T[34] = function () { grass(30, 120, 240, 130, 40, 22, 34, 40); };
  /* ---- tree foliage (35–56): upright strips and clusters, base at the bottom ---- */
  T[35] = function () { pinnate(128 * K, 256 * K, 0, 250 * K, .1, 70 * K, 9 * K, 22, 110, 45, 30, 1.15); };
  T[36] = function () { pinnate(128 * K, 256 * K, 0, 250 * K, 0, 62 * K, 5 * K, 26, 125, 45, 22, .85, hsl(60, 30, 30)); };
  T[37] = function () { let px = 128 * K, py = 256 * K; const pts = [[px, py]]; for (let i = 1; i <= 30; i++) { const t = i / 30; py -= 8.3 * K; pts.push([px, py]); const L = 100 * K * Math.sin(Math.PI * Math.min(1, t * .9 + .12)); [-1, 1].forEach(function (s) { blade(px, py, L, s * (1.25 + t * .6), s * .5, 6 * K, hsl(105, 45, 26), hsl(95, 45, 36)); }); } curve(pts, 3 * K, hsl(60, 25, 35)); };
  function cluster(n, lw, ll, hue, sat, lit, twig) { for (let i = 0; i < n; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 95 * K, x = 128 * K + Math.cos(a) * d, y = 128 * K + Math.sin(a) * d * .9; if (twig) stem(128 * K, 240 * K, x, y, 2 * K, twig); leaf(x, y, R(-3.14, 3.14), ll * K * R(.8, 1.2), lw * K * R(.8, 1.2), jit(hue, sat, lit - 7, 6), jit(hue, sat, lit + 7, 6), hsl(hue, sat - 10, lit + 18, .45)); } }
  T[38] = function () { cluster(70, 14, 48, 120, 40, 24, hsl(30, 25, 30)); };
  T[39] = function () { cluster(150, 10, 32, 105, 42, 28, hsl(30, 25, 30)); };
  T[40] = function () { for (let b = 0; b < 26; b++) { const a = rnd() * 6.283, d = R(15, 100) * K, x = 128 * K + Math.cos(a) * d, y = 128 * K + Math.sin(a) * d * .8; stem(128 * K, 230 * K, x, y, 2 * K, hsl(28, 25, 32)); pinnate(x, y, R(-1.2, 1.2), 60 * K, .2, 15 * K, 5 * K, 10, 85, 38, 34, 1.2); } };
  T[41] = function () { cluster(210, 9, 22, 80, 50, 40, hsl(20, 15, 35)); };
  function needleSpray(hue, sat, lit, n) { for (let b = 0; b < n; b++) { const a = R(-.5, .5), x0 = 128 * K + R(-30, 30) * K, y0 = 256 * K; let x = x0, y = y0; const pts = [[x, y]]; for (let k = 0; k < 14; k++) { const d = dir(a + k * .03 * Math.sign(a), 15 * K); x += d[0]; y += d[1]; pts.push([x, y]); for (let j = 0; j < 16; j++) blade(x + R(-3, 3) * K, y + R(-4, 4) * K, R(18, 30) * K * (1 - k / 20), a + (j % 2 ? 1 : -1) * R(.45, 1.3), (j % 2 ? .25 : -.25), 2.6 * K, jit(hue, sat, lit - 5, 4), jit(hue, sat, lit + 6, 4)); } curve(pts, 2 * K, hsl(25, 30, 25)); } }
  T[42] = function () { needleSpray(135, 35, 24, 7); };
  T[43] = function () { for (let b = 0; b < 5; b++) { let x = 128 * K + R(-50, 50) * K, y = 256 * K; const a = R(-.4, .4); for (let k = 0; k < 22; k++) { const d = dir(a, 11 * K); x += d[0]; y += d[1]; for (let j = 0; j < 6; j++) leaf(x + R(-3, 3) * K, y, a + (j - 2.5) * .5, R(10, 14) * K, 5 * K, hsl(130, 35, 22), hsl(125, 40, 32)); } } };
  T[44] = function () { for (let i = 0; i < 75; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 95 * K, x = 128 * K + Math.cos(a) * d, y = 128 * K + Math.sin(a) * d, r = R(14, 20) * K, aa = R(-3.14, 3.14); g.fillStyle = jit(75, 55, 40, 6); g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, aa - .75, aa + .75); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r * .9, aa - .6, aa + .1); g.closePath(); g.fill(); } };
  T[45] = function () { for (let i = 0; i < 60; i++) { const a = R(-1.5, 1.5); blade(128 * K, 250 * K, R(150, 240) * K, a * .8, a * .5, R(2.5, 4) * K, hsl(110, 40, 24), hsl(100, 45, 40)); } };
  T[46] = function () { for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283; const d = dir(a, 1); blade(128 * K, 128 * K, R(100, 124) * K, a, 0, 3.5 * K, hsl(110, 40, 26), hsl(100, 45, 40)); } };
  T[47] = function () { for (let b = 0; b < 10; b++) { const a = R(-1.2, 1.2), x = 128 * K, y = 250 * K, e = blade(x, y, R(80, 110) * K, a, 0, 3 * K, hsl(80, 30, 32), hsl(80, 30, 32)); [-.4, .4].forEach(function (s) { pinnate(e[0], e[1], a + s, R(70, 100) * K, s * .4, 14 * K, 5 * K, 9, 95, 45, 34, 1); }); } };
  T[48] = function () { for (let i = 0; i < 26; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 70 * K; leaf(128 * K + Math.cos(a) * d * .4, 200 * K + Math.sin(a) * d * .3, R(-1.4, 1.4), R(70, 100) * K, R(14, 20) * K, jit(115, 40, 24, 5), jit(110, 45, 34, 5), hsl(110, 30, 50, .5)); } };
  T[49] = function () { for (let i = 0; i < 22; i++) { const a = R(-1.3, 1.3); blade(128 * K, 250 * K, R(150, 230) * K, a * .7, a * .3, R(12, 18) * K, hsl(120, 40, 22), hsl(110, 40, 34)); } };
  T[50] = function () { const h = 230 * K; g.fillStyle = hsl(15, 30, 52); g.beginPath(); g.moveTo(128 * K, 256 * K); g.quadraticCurveTo(50 * K, 256 * K - h * .55, 128 * K, 256 * K - h); g.quadraticCurveTo(206 * K, 256 * K - h * .55, 128 * K, 256 * K); g.fill(); g.strokeStyle = hsl(15, 30, 38); g.lineWidth = 2 * K; for (let k = 1; k < 26; k++) { const y = 256 * K - h * k / 26, w = Math.sin(Math.PI * k / 26) * 70 * K; g.beginPath(); g.moveTo(128 * K - w, y + 6 * K); g.lineTo(128 * K, y); g.lineTo(128 * K + w, y + 6 * K); g.stroke(); } stem(128 * K, 256 * K, 128 * K, 256 * K - h, 3 * K, hsl(15, 30, 40)); };
  T[51] = function () { for (let i = 0; i < 6; i++) pinnate(128 * K, 250 * K, -1 + i * .4, R(180, 230) * K, R(-.4, .4), 18 * K, 3 * K, 18, [350, 35, 280][i % 3], 50, 55, 1.2, hsl(30, 30, 60)); };
  T[52] = function () { for (let s = 0; s < 3; s++) { let x = (80 + s * 48) * K, y = 256 * K; for (let k = 0; k < 9; k++) { const d = dir(Math.sin(k + s) * .3, 28 * K); blade(x, y, R(40, 60) * K, Math.sin(k + s) * .5 + (k % 2 ? .5 : -.5), 0, R(16, 24) * K, hsl(55, 45, 22), hsl(50, 50, 34)); x += d[0]; y += d[1]; } } };
  T[53] = function () { for (let i = 0; i < 9; i++) { const x = R(40, 216) * K, y = R(40, 216) * K; for (let k = 0; k < 8; k++) leaf(x, y, k * .785 + R(0, .3), R(26, 34) * K, 12 * K, hsl(340, 35, 88), hsl(330, 45, 96)); blob(x, y, 5 * K, hsl(45, 70, 60)); } };
  T[54] = function () { for (let b = 0; b < 7; b++) { const a = -1 + b * .33; pinnate(128 * K, 256 * K, a, R(150, 220) * K, a * .3, 26 * K, 10 * K, 14, 110, 38, 26, 1.1); } };
  T[55] = function () { for (let b = 0; b < 6; b++) { const a = -1 + b * .4, e = blade(128 * K, 256 * K, 200 * K, a, 0, 3 * K, hsl(30, 25, 28), hsl(30, 25, 28)); for (let k = 1; k < 14; k++) { const t = k / 14, x = 128 * K + (e[0] - 128 * K) * t, y = 256 * K + (e[1] - 256 * K) * t; [-1, 1].forEach(function (s) { const ee = blade(x, y, R(24, 34) * K * (1 - t * .6), a + s * 1.1, s * .3, 2.5 * K, hsl(140, 30, 22), hsl(135, 35, 30)); for (let j = 0; j < 5; j++) blade(x + (ee[0] - x) * j / 5, y + (ee[1] - y) * j / 5, 6 * K, a + s * .4, 0, 2 * K, hsl(140, 30, 24), hsl(135, 35, 34)); }); } } };
  T[56] = function () { needleSpray(150, 30, 16, 7); };
  for (let i = 0; i < 64; i++) if (T[i]) { g.save(); g.translate((i % N) * TS, Math.floor(i / N) * TS); g.beginPath(); g.rect(0, 0, TS, TS); g.clip(); seed = 1000 + i * 7919; T[i](); g.restore(); }
  /* Transparent pixels get the tile's average leaf colour (alpha stays 0), so mipmapped edges do not turn dark.
     The canvas cannot store colour in transparent pixels, so the result goes into a data texture (rows flipped for WebGL). */
  const W = N * TS, src = g.getImageData(0, 0, W, W).data, out = new Uint8Array(W * W * 4);
  for (let ty = 0; ty < N; ty++) for (let tx = 0; tx < N; tx++) {
    let r = 0, gg = 0, b = 0, n = 0;
    for (let y = ty * TS; y < (ty + 1) * TS; y += 2) for (let x = tx * TS; x < (tx + 1) * TS; x += 2) { const k = (y * W + x) * 4; if (src[k + 3] > 128) { r += src[k]; gg += src[k + 1]; b += src[k + 2]; n++; } }
    if (n) { r /= n; gg /= n; b /= n; }
    for (let y = ty * TS; y < (ty + 1) * TS; y++) for (let x = tx * TS; x < (tx + 1) * TS; x++) {
      const k = (y * W + x) * 4, o = ((W - 1 - y) * W + x) * 4, a = src[k + 3];
      if (a > 0) { out[o] = src[k]; out[o + 1] = src[k + 1]; out[o + 2] = src[k + 2]; out[o + 3] = a; }
      else { out[o] = r; out[o + 1] = gg; out[o + 2] = b; out[o + 3] = 0; }
    }
  }
  const t = new T3.DataTexture(out, W, W, T3.RGBAFormat);
  t.colorSpace = T3.SRGBColorSpace; t.magFilter = T3.LinearFilter; t.minFilter = T3.LinearMipmapLinearFilter; t.anisotropy = 4; t.generateMipmaps = true; t.needsUpdate = true;
  t.userData.canvas = c;
  return t;
}
