/* Plants for Earth Over Time: 3D trees, ferns, corals and rocks built from code.
   Placement is unchanged: the app's plantsAt() decides where each plant grows (and what blocks the player),
   this module only decides what it looks like. Each plant type has a few variants and two levels of detail,
   drawn as instanced meshes, with wind sway and real shadows near the player.

   Shapes follow fossil reconstructions loosely (Lepidodendron, Sigillaria, Calamites, Cordaites, Sanfordiacaulis,
   Walchia, Glossopteris, Archaeopteris, Prototaxites, Dicroidium, bennettitaleans and modern relatives).
   Bark textures are generated on the GPU; leaves come from the painted atlas in flora-tex.js. */
import { paintFoliage, FT } from './flora-tex.js';

/* ---------- small helpers ---------- */
function mul(r) { let s = (r * 2147483646 | 0) + 1; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
function V(x, y, z) { return [x, y, z]; }
function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function sc(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
function nrm(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function dirA(yaw, pitch) { return [Math.cos(pitch) * Math.sin(yaw), Math.sin(pitch), Math.cos(pitch) * Math.cos(yaw)]; }
function lerp(a, b, t) { return a + (b - a) * t; }

/* geometry under construction: one part per material */
function Part() { this.p = []; this.n = []; this.u = []; this.c = []; this.f = []; this.i = []; }
Part.prototype.v = function (p, n, u, v, c, fl) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.u.push(u, v); this.c.push(c[0], c[1], c[2]); this.f.push(fl || 0); return this.p.length / 3 - 1; };

function Model() { this.bark = new Part(); this.leaf = new Part(); this.solid = new Part(); this.H = 1; }
const UP = [0, 1, 0];

/* a tube along a path of [x, y, z, radius] points; bark texture tiles about every 1.2 m around and 2.4 m along */
Model.prototype.tube = function (pts, sides, col, part) {
  const P = part || this.bark, n = pts.length; if (n < 2) return;
  let ref = Math.abs(pts[1][1] - pts[0][1]) > .5 * Math.hypot(pts[1][0] - pts[0][0], pts[1][2] - pts[0][2]) ? [1, 0, 0] : [0, 1, 0];
  const rings = []; let len = 0;
  const around = Math.max(1, Math.round(2 * Math.PI * pts[0][3] / 1.2));
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], t = nrm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    let s = nrm(cross(t, ref)); if (!isFinite(s[0]) || Math.hypot(s[0], s[1], s[2]) < .5) s = nrm(cross(t, [0, 0, 1]));
    const q = cross(s, t); ref = q;
    if (i) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]);
    const ring = [];
    for (let j = 0; j <= sides; j++) {
      const a2 = j / sides * Math.PI * 2, cn = Math.cos(a2), sn = Math.sin(a2), nn = [s[0] * cn + q[0] * sn, s[1] * cn + q[1] * sn, s[2] * cn + q[2] * sn], r = pts[i][3];
      ring.push(P.v([pts[i][0] + nn[0] * r, pts[i][1] + nn[1] * r, pts[i][2] + nn[2] * r], nn, j / sides * around, len / 2.4, col));
    }
    rings.push(ring);
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < sides; j++) { const a = rings[i][j], b = rings[i][j + 1], c = rings[i + 1][j], d = rings[i + 1][j + 1]; P.i.push(a, c, b, b, c, d); }
};
/* a flat card from base point along "up" with width along "side", using one atlas tile; droop bends the top down */
function tileUV(t) { const c = t % 8, r = Math.floor(t / 8), e = 1 / 1024; return [c / 8 + e, (c + 1) / 8 - e, 1 - (r + 1) / 8 + e, 1 - r / 8 - e]; }
Model.prototype.card = function (base, up, side, w, h, tile, col, droop, nn, segs) {
  const P = this.leaf, uv = tileUV(tile), S = segs || (droop ? 3 : 1), N0 = nn || nrm(add(cross(side, up), [0, .6, 0])), idx = [];
  for (let k = 0; k <= S; k++) {
    const t = k / S, c = add(add(base, sc(up, h * t)), [0, -(droop || 0) * t * t * h, 0]);
    idx.push([P.v(add(c, sc(side, -w / 2)), N0, uv[0], lerp(uv[2], uv[3], t), col, t), P.v(add(c, sc(side, w / 2)), N0, uv[1], lerp(uv[2], uv[3], t), col, t)]);
  }
  for (let k = 0; k < S; k++) P.i.push(idx[k][0], idx[k][1], idx[k + 1][0], idx[k][1], idx[k + 1][1], idx[k + 1][0]);
};
/* a frond: a curved strip, flat side up, from base in direction d */
Model.prototype.frond = function (base, d, len, w, droop, tile, col, rise) {
  const side = nrm(cross(d, UP)), up2 = nrm(cross(side, d)), P = this.leaf, uv = tileUV(tile), S = 5, idx = [];
  for (let k = 0; k <= S; k++) {
    const t = k / S, c = add(add(base, sc(d, len * t)), [0, (rise || 0) * len * t - droop * len * t * t, 0]), ww = w * (k === 0 ? .4 : 1);
    const nn = nrm(add(up2, [0, .5, 0]));
    idx.push([P.v(add(c, sc(side, -ww / 2)), nn, uv[0], lerp(uv[2], uv[3], t), col, t), P.v(add(c, sc(side, ww / 2)), nn, uv[1], lerp(uv[2], uv[3], t), col, t)]);
  }
  for (let k = 0; k < S; k++) P.i.push(idx[k][0], idx[k][1], idx[k + 1][0], idx[k][1], idx[k + 1][1], idx[k + 1][0]);
};
/* leaf cards scattered over an ellipsoid crown, lit as a soft round mass */
Model.prototype.crown = function (c, rx, ry, rz, n, size, tile, col, rnd) {
  for (let i = 0; i < n; i++) {
    const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, rr = Math.pow(rnd(), .35), sq = Math.sqrt(1 - u * u);
    const o = [Math.cos(a) * sq * rr, u * rr, Math.sin(a) * sq * rr], p = add(c, [o[0] * rx, o[1] * ry, o[2] * rz]), out = nrm([o[0], o[1] + .35, o[2]]);
    const yaw = rnd() * Math.PI * 2, side = [Math.cos(yaw), 0, Math.sin(yaw)], up = nrm([rnd() - .5, 1, rnd() - .5]), s = size * (.75 + rnd() * .5);
    this.card(add(p, sc(up, -s / 2)), up, side, s, s, tile, col, 0, out);
  }
};
/* needle cards on the surface of a cone (conifer crowns) */
Model.prototype.cone = function (y0, y1, r0, r1, n, size, tile, col, rnd) {
  for (let i = 0; i < n; i++) {
    const t = rnd(), y = lerp(y0, y1, t), rr = lerp(r0, r1, t) * (.55 + .45 * Math.sqrt(rnd())), a = rnd() * 6.283, out = nrm([Math.sin(a), .45, Math.cos(a)]);
    const p = [Math.sin(a) * rr, y, Math.cos(a) * rr], side = [Math.cos(a), 0, -Math.sin(a)], up = nrm([Math.sin(a) * .5, -.35, Math.cos(a) * .5]), s = size * (.8 + rnd() * .4);
    this.card(add(p, sc(up, -s * .3)), up, side, s, s, tile, col, 0, out);
  }
};
/* crossed vertical cards (2–3), e.g. tufts */
Model.prototype.cross = function (base, h, w, tile, col, k, yaw0, lean) {
  for (let i = 0; i < (k || 2); i++) { const a = (yaw0 || 0) + i * Math.PI / (k || 2), side = [Math.cos(a), 0, Math.sin(a)], up = nrm([lean ? lean[0] : 0, 1, lean ? lean[2] : 0]); this.card(base, up, side, w, h, tile, col, 0, nrm([0, 1, 0])); }
};
/* solids: a lathe (cups, vases, domes), and a lumpy sphere (rocks, mounds) */
Model.prototype.lathe = function (base, prof, sides, colf) {
  const P = this.solid, rings = [];
  for (let i = 0; i < prof.length; i++) {
    const r = prof[i][0], y = prof[i][1], ring = [];
    const dr = (prof[Math.min(i + 1, prof.length - 1)][0] - prof[Math.max(0, i - 1)][0]), dy = (prof[Math.min(i + 1, prof.length - 1)][1] - prof[Math.max(0, i - 1)][1]);
    for (let j = 0; j <= sides; j++) { const a = j / sides * Math.PI * 2, cn = Math.cos(a), sn = Math.sin(a), nn = nrm([cn * dy, -dr, sn * dy]); ring.push(P.v([base[0] + cn * r, base[1] + y, base[2] + sn * r], nn, 0, 0, colf(i / (prof.length - 1), a))); }
    rings.push(ring);
  }
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < sides; j++) { const a = rings[i][j], b = rings[i][j + 1], c = rings[i + 1][j], d = rings[i + 1][j + 1]; P.i.push(a, c, b, b, c, d); }
};
Model.prototype.lump = function (c, r, sq, det, rough, colf, seed) {
  const P = this.solid, ico = new LumpGeo(det), base = P.p.length / 3;
  for (let k = 0; k < ico.v.length; k++) {
    const d = ico.v[k], nz = 1 + rough * (Math.sin(d[0] * 5.1 + seed) * Math.sin(d[1] * 4.3 + seed * 2) * Math.sin(d[2] * 6.7 + seed * 3) + .35 * Math.sin(d[0] * 13 + d[2] * 11 + seed));
    const p = [c[0] + d[0] * r * nz, c[1] + d[1] * r * nz * sq, c[2] + d[2] * r * nz];
    P.v(p, nrm([d[0], d[1] / sq, d[2]]), 0, 0, colf(d, p));
  }
  ico.f.forEach(function (t) { P.i.push(base + t[0], base + t[1], base + t[2]); });
};
function LumpGeo(det) {
  const t = (1 + Math.sqrt(5)) / 2; let v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(nrm);
  let f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let d = 0; d < det; d++) {
    const mid = {}, nf = [];
    const m = function (a, b) { const k = a < b ? a + '_' + b : b + '_' + a; if (mid[k] === undefined) { mid[k] = v.length; v.push(nrm(sc(add(v[a], v[b]), .5))); } return mid[k]; };
    f.forEach(function (q) { const a = m(q[0], q[1]), b = m(q[1], q[2]), c = m(q[2], q[0]); nf.push([q[0], a, c], [q[1], b, a], [q[2], c, b], [a, b, c]); });
    f = nf;
  }
  this.v = v; this.f = f;
}

/* ---------- colours ---------- */
let TC = null;
function lin(hex, k) { TC.setHex(hex); return [TC.r * (k || 1), TC.g * (k || 1), TC.b * (k || 1)]; }

/* ---------- plant types: (model, rnd, lod) → sizes in metres, matching the old block plants ---------- */
const W = [1, 1, 1];
const SP = {
  lepido: function (m, r, L) {
    const H = 24 + r() * 10, lean = [(r() - .5) * .8, 0, (r() - .5) * .8], col = lin(0x7a6a55), sd = L ? 6 : 12, pts = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([lean[0] * t * t, H * t, lean[2] * t * t, lerp(1.0, .45, Math.pow(t, .7)) + (t < .06 ? .5 * (1 - t / .06) : 0)]); }
    m.tube(pts, sd, col); m.bark.bt = 1;
    if (!L) for (let k = 0; k < 4; k++) { const a = k * 1.571 + r() * .5; m.tube([[0, .4, 0, .45], [Math.sin(a) * 2.5, .05, Math.cos(a) * 2.5, .3], [Math.sin(a) * 4.5, -.3, Math.cos(a) * 4.5, .12]], 5, col); }
    const top = [lean[0], H, lean[2]];
    const br = function (p, d, len, rad, depth) {
      const e = add(p, sc(d, len)); m.tube([[p[0], p[1], p[2], rad], [e[0], e[1], e[2], rad * .7]], L ? 4 : 6, col);
      if (depth >= (L ? 2 : 3)) { m.cross(add(e, [0, -1.4, 0]), 3.2, 3.2, FT.lycTuft, W, L ? 2 : 3, r() * 3); if (!L) m.card(add(e, [0, -.3, 0]), [0, 0, 1], [1, 0, 0], 3, 3, FT.whorl, W, 0, UP); return; }
      const yaw = Math.atan2(d[0], d[2]) + Math.PI / 2;
      [-1, 1].forEach(function (s) { const nd = nrm(add(sc(d, .7), sc([Math.sin(yaw), 0, Math.cos(yaw)], s * .55))); br(e, nrm(add(nd, [0, .25, 0])), len * .75, rad * .7, depth + 1); });
    };
    const a0 = r() * 6.283; [-1, 1].forEach(function (s) { br(top, nrm([Math.sin(a0) * s * .6, 1, Math.cos(a0) * s * .6]), 3.2, .42, 1); });
    m.H = H + 4;
  },
  sigil: function (m, r, L) {
    const H = 18 + r() * 8, col = lin(0x6e6350), fork = r() < .5, pts = [];
    for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push([0, H * t, 0, lerp(.85, .55, t) + (t < .08 ? .35 * (1 - t / .08) : 0)]); }
    m.tube(pts, L ? 6 : 12, col); m.bark.bt = 2;
    const tuft = function (p) { m.cross(add(p, [0, -2.2, 0]), 4.6, 4.6, FT.lycTuft, W, L ? 2 : 4, r() * 3); if (!L) for (let k = 0; k < 6; k++) { const a = k * 1.047 + r() * .4; m.frond(p, nrm([Math.sin(a), -.35, Math.cos(a)]), 3.4, 1.4, .3, FT.lycTuft, W); } };
    if (fork) { const a = r() * 6.283; [-1, 1].forEach(function (s) { const e = [Math.sin(a) * 2.6 * s, H + 3, Math.cos(a) * 2.6 * s]; m.tube([[0, H - .5, 0, .5], [e[0] * .5, H + 1.8, e[2] * .5, .42], [e[0], e[1], e[2], .36]], L ? 5 : 8, col); tuft(e); }); }
    else tuft([0, H + .3, 0]);
    m.H = H + 5;
  },
  calam: function (m, r, L) {
    const H = 11 + r() * 6, col = lin(0x7b8f52), pts = [];
    for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push([0, H * t, 0, lerp(.32, .08, t)]); }
    m.tube(pts, L ? 5 : 9, col); m.bark.bt = 3;
    for (let y = 3, k = 0; y < H; y += L ? 2 : 1.1, k++) {
      const len = lerp(2.8, .5, (y - 3) / (H - 3)), n = L ? 4 : 7;
      for (let j = 0; j < n; j++) { const a = j / n * 6.283 + k * .45, d = nrm([Math.sin(a), .55, Math.cos(a)]); if (!L) m.tube([[0, y, 0, .06], [d[0] * len, y + d[1] * len, d[2] * len, .03]], 4, col); m.frond([d[0] * len * .3, y + d[1] * len * .3, d[2] * len * .3], d, len * .9, .9, .15, FT.whorl, W); }
    }
    m.cross([0, H - .3, 0], 1.6, 1.4, FT.lycTuft, W, 2);
    m.H = H + 1;
  },
  cord: function (m, r, L) {
    const H = 18 + r() * 8, col = lin(0x6a5a48), pts = [];
    for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push([0, H * t, 0, lerp(.6, .3, t)]); }
    m.tube(pts, L ? 6 : 10, col);
    for (let k = 0; k < 5; k++) {
      const a = k * 1.257 + r() * .5, d = nrm([Math.sin(a), .9, Math.cos(a)]), e = add([0, H - .6, 0], sc(d, 3.2));
      m.tube([[0, H - 1, 0, .32], [e[0], e[1], e[2], .14]], L ? 4 : 6, col);
      m.crown(e, 2.2, 1.8, 2.2, L ? 4 : 10, 3.2, FT.strap, W, r);
    }
    m.H = H + 4;
  },
  sanford: function (m, r, L) {
    const H = 5 + r() * 3, col = lin(0x5a4a3a);
    m.tube([[0, 0, 0, .6], [0, H * .5, 0, .5], [0, H, 0, .45]], L ? 6 : 10, col); m.bark.bt = 6;
    const n = L ? 14 : 44;
    for (let k = 0; k < n; k++) { const t = k / n, a = k * 2.4, el = lerp(.75, -.25, (k % 3) / 2), d = nrm([Math.sin(a), el, Math.cos(a)]); m.frond([0, H + .2 - t * .6, 0], d, 7 + r() * 2, 1.6, .45, FT.frond, W); }
    m.H = H + 3;
  },
  walchia: function (m, r, L) {
    const H = 11 + r() * 6, col = lin(0x5a4733);
    m.tube([[0, 0, 0, .28], [0, H * .5, 0, .18], [0, H, 0, .05]], L ? 5 : 8, col);
    for (let y = 2.5, k = 0; y < H; y += L ? 1.6 : .8, k++) {
      const len = Math.max(.6, (H - y) * .34 + .4), n = 5;
      for (let j = 0; j < n; j++) { const a = j / n * 6.283 + k * .9, d = nrm([Math.sin(a), -.08, Math.cos(a)]); m.frond([0, y, 0], d, len, 1.1, .25, FT.walchia, W); }
    }
    m.cross([0, H - 1, 0], 1.6, 1, FT.walchia, W, 2);
    m.H = H + .5;
  },
  glosso: function (m, r, L) {
    const H = 12 + r() * 8, col = lin(0x5a4a38);
    m.tube([[0, 0, 0, .5], [0, H * .5, 0, .35], [0, H * .8, 0, .25]], L ? 6 : 9, col);
    for (let k = 0; k < 5; k++) { const a = k * 1.257 + r(), d = nrm([Math.sin(a), 1.2, Math.cos(a)]), e = add([0, H * .55, 0], sc(d, H * .35)); m.tube([[0, H * .55, 0, .25], [e[0], e[1], e[2], .1]], L ? 4 : 6, col); }
    m.crown([0, H * .82, 0], 3.6, 2.6, 3.6, L ? 45 : 95, 3, FT.glosso, W, r);
    m.H = H + 2;
  },
  seedfern: function (m, r, L) {
    const H = 1.4 + r() * .8, col = lin(0x4a3a2a);
    m.tube([[0, 0, 0, .18], [0, H, 0, .14]], 6, col);
    const n = L ? 6 : 10; for (let k = 0; k < n; k++) { const a = k / n * 6.283 + r() * .3; m.frond([0, H, 0], nrm([Math.sin(a), .5, Math.cos(a)]), 2.4, 1.2, .55, FT.frond, W); }
    m.H = H + 1;
  },
  prototax: function (m, r, L) {
    const H = 5 + r() * 4, col = lin(0xcfc4aa);
    m.tube([[0, -.2, 0, .55], [0, H * .3, 0, .5], [0, H * .8, 0, .46], [0, H - .2, 0, .4], [0, H + .15, 0, .2], [0, H + .25, 0, .02]], L ? 6 : 12, col); m.bark.bt = 5;
    m.H = H;
  },
  archaeopt: function (m, r, L) {
    const H = 14 + r() * 8, col = lin(0x5a4630);
    m.tube([[0, 0, 0, .55], [0, H * .5, 0, .35], [0, H, 0, .08]], L ? 6 : 10, col);
    for (let y = H * .35, k = 0; y < H; y += L ? 2 : 1.2, k++) {
      const len = Math.max(1, (H - y) * .45), n = L ? 3 : 4;
      for (let j = 0; j < n; j++) { const a = j / n * 6.283 + k * 1.1, d = nrm([Math.sin(a), .12, Math.cos(a)]); if (!L) m.tube([[0, y, 0, .1], [d[0] * len, y + d[1] * len, d[2] * len, .04]], 4, col); m.frond([0, y, 0], d, len * 1.1, len * .7, .1, FT.archaeo, W); }
    }
    m.H = H + 1;
  },
  tfern: function (m, r, L) {
    const H = 6 + r() * 6, col = lin(0x5a4630), b = [(r() - .5) * .6, 0, (r() - .5) * .6];
    m.tube([[0, 0, 0, .45], [0, 1, 0, .34], [b[0] * .5, H * .5, b[2] * .5, .28], [b[0], H, b[2], .26]], L ? 6 : 10, col); m.bark.bt = 6;
    const n = L ? 7 : 12, top = [b[0], H, b[2]];
    for (let k = 0; k < n; k++) { const a = k / n * 6.283 + r() * .3; m.frond(top, nrm([Math.sin(a), .7, Math.cos(a)]), 4 + r(), 1.5, .55, FT.frond, W); }
    m.H = H + 2;
  },
  dicro: function (m, r, L) {
    const H = 8 + r() * 6, col = lin(0x6b5a40);
    m.tube([[0, 0, 0, .35], [0, H * .5, 0, .25], [0, H, 0, .12]], L ? 5 : 8, col);
    for (let k = 0; k < 6; k++) { const a = k * 1.047 + r(), d = nrm([Math.sin(a), .8, Math.cos(a)]), y = H * (.55 + k * .07), e = add([0, y, 0], sc(d, 3)); m.tube([[0, y, 0, .14], [e[0], e[1], e[2], .06]], 4, col); m.crown(e, 1.7, 1.1, 1.7, L ? 7 : 12, 2.8, FT.dicro, W, r); }
    m.H = H + 2;
  },
  cycad: function (m, r, L) {
    const H = 1.8 + r() * 1.8, col = lin(0x6b5a40);
    m.tube([[0, -.2, 0, .55], [0, H * .5, 0, .5], [0, H, 0, .42]], L ? 6 : 12, col); m.bark.bt = 4;
    const n = L ? 12 : 24; for (let k = 0; k < n; k++) { const a = k * 2.4, d = nrm([Math.sin(a), lerp(1.3, .35, (k % 3) / 2), Math.cos(a)]); m.frond([0, H, 0], d, 2.9 + r() * .6, 1.3, .38, FT.cycad, W); }
    if (!L) m.lump([0, H + .25, 0], .32, 1.6, 1, .05, function () { return lin(0xb8742e); }, r() * 9);
    m.H = H + 1.5;
  },
  bennett: function (m, r, L) {
    const H = 1.2 + r() * .8, col = lin(0x6b5a40);
    m.tube([[0, -.2, 0, .8], [0, H * .5, 0, .85], [0, H, 0, .6]], L ? 6 : 12, col); m.bark.bt = 4;
    const n = L ? 10 : 18; for (let k = 0; k < n; k++) { const a = k * 2.4, d = nrm([Math.sin(a), lerp(1, .3, (k % 3) / 2), Math.cos(a)]); m.frond([0, H, 0], d, 2.3 + r() * .4, 1.1, .4, FT.cycad, W); }
    if (!L) for (let k = 0; k < 3; k++) { const a = k * 2.1 + r(); m.lump([Math.sin(a) * .65, H * .8, Math.cos(a) * .65], .2, 1.3, 1, .1, function () { return lin(0xc87a3a); }, k); }
    m.H = H + 1.2;
  },
  ginkgo: function (m, r, L) {
    const H = 12 + r() * 8, col = lin(0x6b5a45);
    m.tube([[0, 0, 0, .5], [(r() - .5), H * .5, (r() - .5), .32], [0, H, 0, .12]], L ? 6 : 10, col); m.bark.bt = 5;
    for (let k = 0; k < 8; k++) {
      const y = H * (.3 + k * .08), a = k * 2.3 + r(), d = nrm([Math.sin(a), .6 + r() * .4, Math.cos(a)]), len = (H - y) * .5 + 1, e = add([0, y, 0], sc(d, len));
      m.tube([[0, y, 0, .16], [e[0], e[1], e[2], .05]], 4, col); m.crown(add([0, y, 0], sc(d, len * .7)), 1.7, 1.5, 1.7, L ? 8 : 14, 2.5, FT.ginkgo, W, r);
    }
    m.H = H + 1;
  },
  araucaria: function (m, r, L) {
    const H = 26 + r() * 10, col = lin(0x6e5e4e);
    m.tube([[0, -.3, 0, 1.1], [0, 1, 0, .8], [0, H * .5, 0, .6], [0, H, 0, .2]], L ? 6 : 12, col);
    for (let y = H * .55, k = 0; y < H; y += L ? 2.2 : 1.4, k++) {
      const len = Math.max(1.4, lerp(6, 1.4, (y - H * .55) / (H * .45))), n = L ? 4 : 5;
      for (let j = 0; j < n; j++) { const a = j / n * 6.283 + k * .7, d = nrm([Math.sin(a), .08, Math.cos(a)]), e = add([0, y, 0], sc(d, len)); if (!L) m.tube([[0, y, 0, .12], [e[0], e[1] + .5, e[2], .05]], 4, col); m.frond([0, y + .2, 0], nrm(add(d, [0, .1, 0])), len + .6, 1.4, .05, FT.arauc, W, .1); m.cross(add(e, [0, -.2, 0]), 1.4, 1.2, FT.arauc, W, 2); }
    }
    m.crown([0, H, 0], 2, 1, 2, L ? 3 : 6, 2, FT.arauc, W, r);
    m.H = H + 1.5;
  },
  redwood: function (m, r, L) {
    const H = 30 + r() * 10, col = lin(0x7d4630);
    m.tube([[0, -.5, 0, 2.2], [0, 1.5, 0, 1.6], [0, H * .4, 0, 1.2], [0, H * .8, 0, .6], [0, H, 0, .15]], L ? 7 : 14, col);
    for (let y = H * .38, k = 0; y < H; y += L ? 2 : 1.1, k++) {
      const len = Math.max(.8, (H - y) * .22 + .6), n = L ? 4 : 6;
      for (let j = 0; j < n; j++) { const a = j / n * 6.283 + k * .8, d = nrm([Math.sin(a), -.15, Math.cos(a)]); m.frond([0, y, 0], d, len + .8, 1.6, .25, FT.needles, W); }
    }
    m.cone(H * .4, H, (H * .6) * .22 + 1.4, .5, L ? 60 : 120, 3, FT.needles, W, r);
    m.cross([0, H - 1.5, 0], 2.5, 1.2, FT.needles, W, 2);
    m.H = H + 1;
  },
  magnolia: function (m, r, L) {
    const H = 7 + r() * 5, col = lin(0x6a5a4a);
    m.tube([[0, 0, 0, .4], [0, H * .5, 0, .3]], L ? 5 : 8, col); m.bark.bt = 5;
    for (let k = 0; k < 4; k++) { const a = k * 1.571 + r() * .6, d = nrm([Math.sin(a), 1, Math.cos(a)]), e = add([0, H * .5, 0], sc(d, H * .55)); m.tube([[0, H * .5, 0, .22], [e[0], e[1], e[2], .08]], L ? 4 : 6, col); m.crown(e, 2.4, 1.8, 2.4, L ? 22 : 40, 2.9, FT.magnolia, W, r); if (!L) m.crown(e, 2.2, 1.6, 2.2, 3, 1, FT.bloom, W, r); }
    m.H = H + 2;
  },
  palm: function (m, r, L) {
    const H = 7 + r() * 5, bend = [(r() - .5) * 2.4, 0, (r() - .5) * 2.4], col = lin(0x7a6648), pts = [];
    for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push([bend[0] * t * t, H * t, bend[2] * t * t, lerp(.32, .24, t)]); }
    m.tube(pts, L ? 5 : 9, col); m.bark.bt = 4;
    const top = [bend[0], H, bend[2]], n = L ? 8 : 14;
    for (let k = 0; k < n; k++) { const a = k * 2.4, d = nrm([Math.sin(a), lerp(.9, .1, (k % 3) / 2), Math.cos(a)]); m.frond(top, d, 3.6 + r() * .6, 1.9, .55, FT.palm, W); }
    m.H = H + 2;
  },
  acacia: function (m, r, L) {
    const H = 5 + r() * 3, col = lin(0x5a4434);
    m.tube([[0, 0, 0, .3], [0, H * .45, 0, .26]], L ? 5 : 8, col);
    for (let k = 0; k < 4; k++) {
      const a = k * 1.571 + r() * .6, d = nrm([Math.sin(a), .9, Math.cos(a)]), e = add([0, H * .45, 0], sc(d, H * .62));
      m.tube([[0, H * .45, 0, .2], [e[0], e[1], e[2], .08]], L ? 4 : 6, col);
      const n = L ? 5 : 14;
      for (let j = 0; j < n; j++) { const aa = r() * 6.283, rr = Math.sqrt(r()) * 2.6, p = add(e, [Math.sin(aa) * rr, .3 + r() * .4, Math.cos(aa) * rr]); m.card(add(p, [-1.2, 0, -1.2]), nrm([.4, .15, .4]), nrm([1, 0, -1]), 2.6, 2.6, FT.acacia, W, 0, UP); m.card(add(p, [-1.2, 0, 1.2]), nrm([.4, .15, -.4]), nrm([1, 0, 1]), 2.6, 2.6, FT.acacia, W, 0, UP); }
    }
    m.H = H + 1;
  },
  tree: function (m, r, L) {
    const H = 8 + r() * 6, col = lin(0x6b5030);
    m.tube([[0, 0, 0, .4], [0, H * .55, 0, .28], [0, H * .8, 0, .15]], L ? 5 : 9, col);
    for (let k = 0; k < 5; k++) { const a = k * 1.257 + r() * .5, d = nrm([Math.sin(a), 1.1, Math.cos(a)]), e = add([0, H * .5, 0], sc(d, H * .32)); m.tube([[0, H * .5, 0, .18], [e[0], e[1], e[2], .07]], 4, col); }
    m.crown([0, H * .78, 0], H * .32, H * .26, H * .32, L ? 60 : 120, 3.2, FT.broad, W, r);
    m.H = H + 2;
  },
  birch: function (m, r, L) {
    const H = 7 + r() * 4, col = lin(0xe8e4da);
    m.tube([[0, 0, 0, .2], [0, H * .6, 0, .14], [0, H, 0, .05]], L ? 5 : 8, col); m.bark.bt = 5; m.bark.birch = 1;
    m.crown([0, H * .72, 0], 1.9, H * .3, 1.9, L ? 36 : 75, 2.4, FT.birch, W, r);
    m.H = H + 1;
  },
  spruce: function (m, r, L) {
    const H = 16 + r() * 8, col = lin(0x4a3322);
    m.tube([[0, -.2, 0, .5], [0, H * .5, 0, .3], [0, H, 0, .04]], L ? 5 : 9, col);
    for (let y = 1.6, k = 0; y < H; y += L ? 1.4 : .65, k++) {
      const len = Math.max(.35, (H - y) * .3), n = L ? 4 : 6;
      for (let j = 0; j < n; j++) { const a = j / n * 6.283 + k * .6, d = nrm([Math.sin(a), -.25, Math.cos(a)]); m.frond([0, y, 0], d, len + .3, Math.min(1.6, len * .8 + .4), .2, FT.darkNeedles, W, .1); }
    }
    m.cone(1.4, H, H * .3 + .6, .3, L ? 55 : 110, 2.4, FT.darkNeedles, W, r);
    m.cross([0, H - 1.2, 0], 1.6, .8, FT.darkNeedles, W, 2);
    m.H = H;
  },
  kelp: function (m, r, L) {
    const H = 10, col = lin(0x6a5a2a), pts = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([Math.sin(t * 6 + r() * 2) * .3, H * t, Math.cos(t * 5) * .2, .05]); }
    m.tube(pts, 4, col);
    for (let i = 1; i < (L ? 5 : 12); i++) { const t = i / (L ? 5 : 12), a = i * 2.1; m.frond(pts[Math.round(t * 10)], nrm([Math.sin(a), .8, Math.cos(a)]), 1.6, .7, .1, FT.kelp, W); }
    m.H = H;
  },
  rudist: function (m, r, L) {
    for (let k = 0; k < 6; k++) { const a = k * 1.05 + r() * .4, rr = k ? .9 + r() * .4 : 0, h = 1.4 + r() * 1.2, c = [Math.sin(a) * rr, 0, Math.cos(a) * rr];
      m.lathe(c, [[.08, -.2], [.3, h * .5], [.42, h], [.4, h + .05], [.1, h - .06]], L ? 6 : 10, function (t) { return lin(t > .7 ? 0xf0e6c8 : 0xc8b690, .85 + .15 * Math.sin(t * 20)); }); }
    m.H = 2.6;
  },
  sponge: function (m, r, L) {
    const hues = [0xe8c060, 0xd88a4a, 0xc86a8a], c0 = hues[Math.floor(r() * 3)], h = 1.2 + r() * .8, w = .45 + r() * .2;
    m.lathe([0, 0, 0], [[.2, -.1], [w * .8, h * .35], [w, h * .8], [w * 1.05, h], [w * .8, h * .98], [w * .7, h * .5]], L ? 7 : 14, function (t, a) { return lin(c0, (t > .7 ? .75 : 1) * (.85 + .15 * Math.sin(a * 9 + t * 30))); });
    m.H = h;
  },
  archaeo: function (m, r, L) {
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + r(), c = k ? [Math.sin(a) * 1.4, 0, Math.cos(a) * 1.4] : [0, 0, 0], h = 1 + r() * 1.2;
      m.lathe(c, [[.1, -.1], [.25, h * .4], [.42, h], [.36, h], [.2, h * .4]], L ? 6 : 12, function (t, aa) { return lin(0xd8c8a0, .8 + .2 * (Math.sin(aa * 14) * Math.sin(t * 25) > 0 ? 1 : 0)); }); }
    m.H = 2.2;
  },
  coral: function (m, r, L) {
    const cols = [0xe0607a, 0xe89a4a, 0x9a6ae0, 0xf2d06b], c0 = lin(cols[Math.floor(r() * 4)]);
    const br = function (p, d, len, rad, depth) { const e = add(p, sc(d, len)); m.tube([[p[0], p[1], p[2], rad], [e[0], e[1], e[2], rad * .75]], L ? 4 : 6, c0, m.solid); if (depth < (L ? 2 : 3)) for (let k = 0; k < 2; k++) { const a = r() * 6.283; br(e, nrm(add(d, [Math.sin(a) * .7, .2, Math.cos(a) * .7])), len * .75, rad * .75, depth + 1); } else m.lump(e, rad * 1.1, 1, 0, 0, function () { return c0; }, 1); };
    for (let k = 0; k < 4; k++) { const a = k * 1.57 + r(); br([0, 0, 0], nrm([Math.sin(a) * .5, 1, Math.cos(a) * .5]), 1, .16, 0); }
    m.H = 2.5;
  },
  stroma: function (m, r, L) { const rd = 2 + r() * 1.5; m.lathe([0, 0, 0], [[rd, -.2], [rd, .3], [rd * .85, rd * .45], [rd * .5, rd * .65], [.01, rd * .72]], L ? 10 : 20, function (t) { return lin(Math.floor(t * 9) % 2 ? 0xb8a070 : 0xa08a5c); }); m.H = rd * .7; },
  crinoid: function (m, r, L) {
    const H = 3.5 + r() * 2.5, cols = [0xd86a7a, 0xe8b050, 0xb890d8], c0 = lin(cols[Math.floor(r() * 3)]), pts = [];
    for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push([Math.sin(t * 3) * .2, H * t, 0, .08]); }
    m.tube(pts, 5, lin(0xbfae88)); m.bark.bt = 3;
    m.lathe([pts[6][0], H, 0], [[.08, 0], [.3, .35], [.36, .5]], 8, function () { return c0; });
    const n = L ? 5 : 10; for (let k = 0; k < n; k++) { const a = k / n * 6.283; m.frond([pts[6][0], H + .4, 0], nrm([Math.sin(a) * .7, 1, Math.cos(a) * .7]), 1.6, .8, .3, FT.crinoid, W); }
    m.H = H + 1.5;
  },
  charnia: function (m, r, L) { const H = 3 + r() * 2.5, a = r() * 3; m.tube([[0, 0, 0, .12], [0, .6, 0, .08]], 5, lin(0x8a6a5a)); m.cross([0, .4, 0], H, H * .45, FT.charnia, W, 2, a); m.H = H; },
  mound: function (m, r, L) { const rd = 1.6 + r() * 1.6; m.lump([0, -.1, 0], rd, .55, L ? 1 : 3, .12, function (d, p) { return lin(Math.floor(p[1] * 3) % 2 ? 0x9aa886 : 0x7a8a6a, .9 + .2 * d[1]); }, r() * 20); m.H = rd * .6; },
  rock: function (m, r, L) { const rd = 1 + r() * 1.8, g = .85 + r() * .3; m.lump([0, rd * .25, 0], rd, .7, L ? 1 : 3, .22, function (d) { return lin(0x7a7570, g * (.8 + .25 * d[1])); }, r() * 20); m.H = rd; }
};
const MARINE_SWAY = { kelp: 1, crinoid: .3, charnia: .4 };

/* ---------- bark patterns, baked once on the GPU (height in R, dark marks in G) ---------- */
const BARK_FS = `varying vec2 vU;uniform int uB;
float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
float vn(vec2 p,vec2 per){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(h1(mod(i,per)),h1(mod(i+vec2(1.,0.),per)),u.x),mix(h1(mod(i+vec2(0.,1.),per)),h1(mod(i+1.,per)),u.x),u.y);}
float fbm(vec2 p,vec2 per){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p,per);p*=2.;per*=2.;a*=.5;}return s;}
void main(){vec2 uv=vU;float h=.5,dk=0.;
 if(uB==0){float w=fbm(uv*vec2(4.,2.),vec2(4.,2.));float f=abs(sin((uv.x*9.+w*1.6)*3.14159));h=pow(f,.6)*.8+fbm(uv*vec2(16.,24.),vec2(16.,24.))*.25;dk=smoothstep(.25,0.,f)*.6;}
 else if(uB==1){vec2 p=uv*vec2(10.,12.);vec2 q=vec2(p.x+p.y,p.x-p.y)*.5;vec2 f=fract(q)-.5;float d=max(abs(f.x),abs(f.y));h=smoothstep(.5,.25,d)*.8+.1;vec2 c=f*vec2(1.,2.2);dk=smoothstep(.12,.04,length(c+vec2(0.,.12)))*.7+smoothstep(.42,.5,d)*.5;h+=fbm(uv*vec2(20.,24.),vec2(20.,24.))*.15;}
 else if(uB==2){float rib=abs(sin(uv.x*12.*3.14159));h=pow(rib,.4)*.7;vec2 p=uv*vec2(12.,18.);p.y+=floor(p.x)*.5;vec2 f=fract(p)-.5;float sc=smoothstep(.22,.12,length(f*vec2(1.6,1.)));dk=sc*.55;h+=sc*.2+fbm(uv*vec2(24.,30.),vec2(24.,30.))*.1;}
 else if(uB==3){float rib=abs(sin(uv.x*20.*3.14159));float node=smoothstep(.06,0.,abs(fract(uv.y*6.)-.5)-.44);h=pow(rib,.5)*.6+.2-node*.35;dk=node*.6;}
 else if(uB==4){vec2 p=uv*vec2(6.,7.);vec2 q=vec2(p.x+p.y,p.x-p.y)*.5;vec2 f=fract(q);float e=min(min(f.x,f.y),min(1.-f.x,1.-f.y));h=smoothstep(0.,.25,e)*.7+fbm(uv*vec2(12.,14.),vec2(12.,14.))*.3;dk=smoothstep(.08,0.,e)*.7;}
 else if(uB==5){h=.5+fbm(uv*vec2(6.,4.),vec2(6.,4.))*.2;vec2 p=uv*vec2(5.,10.);vec2 c=floor(p);vec2 f=fract(p);float r=h1(c);dk=r>.55?smoothstep(.12,.04,abs(f.y-.5))*smoothstep(.45,.2,abs(f.x-.5)*(1.2-r)):0.;dk*=.85;}
 else if(uB==6){float a=fbm(uv*vec2(14.,4.),vec2(14.,4.)),b=fbm(uv*vec2(4.,18.),vec2(4.,18.));h=a*.5+b*.5;dk=smoothstep(.5,.3,h)*.4;}
 else{h=.5+sin(uv.x*30.*3.14159)*.08+fbm(uv*vec2(8.,8.),vec2(8.,8.))*.15;}
 gl_FragColor=vec4(clamp(h,0.,1.),clamp(dk,0.,1.),0.,1.);}`;

export function createFlora(T3, R, scene, o) {
  TC = new T3.Color();
  const atlas = paintFoliage(T3, o.small ? 128 : 256);
  /* bark textures */
  const bs = new T3.Scene(), bc = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1), bm = new T3.ShaderMaterial({ uniforms: { uB: { value: 0 } }, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: BARK_FS, toneMapped: false });
  bs.add(new T3.Mesh(new T3.PlaneGeometry(2, 2), bm));
  const BRT = [];
  for (let i = 0; i < 8; i++) { const rt = new T3.WebGLRenderTarget(128, 256, { depthBuffer: false, generateMipmaps: true, minFilter: T3.LinearMipmapLinearFilter, magFilter: T3.LinearFilter, wrapS: T3.RepeatWrapping, wrapT: T3.RepeatWrapping }); BRT.push(rt); }
  function bakeBark() { const prev = R.getRenderTarget(); BRT.forEach(function (rt, i) { bm.uniforms.uB.value = i; R.setRenderTarget(rt); R.render(bs, bc); }); R.setRenderTarget(prev); }
  bakeBark();
  /* wind: sway grows with height (aSw) and leaves flutter (aFl) */
  const U = { uT: o.uniforms.uT, uWind: { value: 1 }, uSunD: { value: new T3.Vector3(0, 1, 0) }, uSunC: { value: new T3.Color(1, 1, 1) } };
  const WIND_V = `
#ifdef USE_INSTANCING
vec3 iP=vec3(instanceMatrix[3][0],instanceMatrix[3][1],instanceMatrix[3][2]);
#else
vec3 iP=vec3(0.);
#endif
float wPh=iP.x*.13+iP.z*.17,wS=(sin(uT*1.1+wPh)*.6+sin(uT*1.9+wPh*1.7)*.3+.25)*uWind*uWs;
transformed.x+=wS*aSw*.5;transformed.z+=wS*aSw*.3;
transformed+=normal*sin(uT*5.+position.x*2.3+position.z*1.9+wPh)*.05*aFl*uWind;`;
  /* keep thin foliage from fading away in the smaller mipmaps: raise alpha with the mip level */
const MIPA = '#include <map_fragment>\n{vec2 mdx=dFdx(vMapUv*2048.),mdy=dFdy(vMapUv*2048.);float mlod=max(0.,.5*log2(max(dot(mdx,mdx),dot(mdy,mdy))));diffuseColor.a*=1.+mlod*.3;}';
function addWind(sh, ws) {
    Object.assign(sh.uniforms, U); sh.uniforms.uWs = { value: ws };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSw;attribute float aFl;uniform float uT,uWind,uWs;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + WIND_V);
  }
  const mats = {};
  function barkMat(bt, ws) {
    const k = 'b' + bt + '_' + ws; if (mats[k]) return mats[k];
    const m = new T3.MeshStandardMaterial({ vertexColors: true, roughness: .95, metalness: 0 });
    m.onBeforeCompile = function (sh) {
      addWind(sh, ws); sh.uniforms.tBark = { value: BRT[bt].texture };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vBU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBU=uv;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tBark;varying vec2 vBU;
vec3 pnB(vec3 sp,vec3 sn,vec2 dH,float fd){vec3 sx=normalize(dFdx(sp)),sy=normalize(dFdy(sp)),r1=cross(sy,sn),r2=cross(sn,sx);float det=dot(sx,r1)*fd;vec3 g=sign(det)*(dH.x*r1+dH.y*r2);return normalize(abs(det)*sn-g);}`)
        .replace('#include <color_fragment>', '#include <color_fragment>\nvec4 bk=texture2D(tBark,vBU);diffuseColor.rgb*=mix(.5,1.15,bk.r)*mix(1.,' + (bt === 5 ? '.12' : '.45') + ',bk.g);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=pnB(-vViewPosition,normal,vec2(dFdx(bk.r),dFdy(bk.r))*1.6,faceDirection);');
    };
    m.customDepthMaterial = depthMat(null, ws);
    mats[k] = m; return m;
  }
  function depthMat(map, ws) {
    const d = new T3.MeshDepthMaterial({ depthPacking: T3.RGBADepthPacking, map: map, alphaTest: map ? .45 : 0 });
    d.onBeforeCompile = function (sh) { addWind(sh, ws); if (map) sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', MIPA); };
    return d;
  }
  function leafMat(ws) {
    const k = 'l' + ws; if (mats[k]) return mats[k];
    const m = new T3.MeshStandardMaterial({ map: atlas, alphaTest: .45, side: T3.DoubleSide, vertexColors: true, roughness: .78, metalness: 0 });
    m.onBeforeCompile = function (sh) {
      addWind(sh, ws);
      /* light coming through the leaves when the sun is behind them */
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', MIPA).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal*=faceDirection;\n#endif').replace('#include <common>', '#include <common>\nuniform vec3 uSunD,uSunC;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{vec3 vd=normalize(vViewPosition);vec3 ld=normalize((viewMatrix*vec4(uSunD,0.)).xyz);float bl=pow(max(dot(vd,ld),0.),4.);totalEmissiveRadiance+=diffuseColor.rgb*uSunC*bl*.12;}');
    };
    m.customDepthMaterial = depthMat(atlas, ws);
    mats[k] = m; return m;
  }
  function solidMat() {
    if (mats.s) return mats.s;
    const m = new T3.MeshStandardMaterial({ vertexColors: true, roughness: .88, metalness: 0 });
    if (o.rockTex) m.onBeforeCompile = function (sh) {
      sh.uniforms.tRk = { value: o.rockTex };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;varying vec3 vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP=position;vON=normal;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tRk;varying vec3 vOP;varying vec3 vON;
vec3 pnS(vec3 sp,vec3 sn,vec2 dH,float fd){vec3 sx=normalize(dFdx(sp)),sy=normalize(dFdy(sp)),r1=cross(sy,sn),r2=cross(sn,sx);float det=dot(sx,r1)*fd;vec3 g=sign(det)*(dH.x*r1+dH.y*r2);return normalize(abs(det)*sn-g);}`)
        .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 bw=pow(abs(normalize(vON)),vec3(4.));bw/=bw.x+bw.y+bw.z;float rh=texture2D(tRk,vOP.zy*.45).b*bw.x+texture2D(tRk,vOP.xz*.45).b*bw.y+texture2D(tRk,vOP.xy*.45).b*bw.z;diffuseColor.rgb*=mix(.6,1.2,rh);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=pnS(-vViewPosition,normal,vec2(dFdx(rh),dFdy(rh))*1.2,faceDirection);');
    };
    mats.s = m; return m;
  }

  /* ---------- building the models for an era ---------- */
  let models = {}, IM = {}, lastX = 1e9, lastZ = 1e9, near = 55, far = 300, NV = o.small ? 2 : 3;
  function toGeo(P, H, tag) {
    if (!P.i.length) return null;
    const g = new T3.BufferGeometry(), n = P.p.length / 3, sw = new Float32Array(n);
    for (let i = 0; i < n; i++) { const t = Math.max(0, P.p[i * 3 + 1]) / Math.max(1, H); sw[i] = t * t; }
    g.setAttribute('position', new T3.Float32BufferAttribute(P.p, 3));
    g.setAttribute('normal', new T3.Float32BufferAttribute(P.n, 3));
    g.setAttribute('uv', new T3.Float32BufferAttribute(P.u, 2));
    g.setAttribute('color', new T3.Float32BufferAttribute(P.c, 3));
    g.setAttribute('aSw', new T3.BufferAttribute(sw, 1));
    g.setAttribute('aFl', new T3.Float32BufferAttribute(tag === 'leaf' ? P.f : P.f.map(function () { return 0; }), 1));
    g.setIndex(P.i); g.computeBoundingSphere();
    return g;
  }
  function build(type) {
    const f = SP[type]; if (!f) return null;
    const out = [];
    for (let v = 0; v < NV; v++) {
      const lods = [];
      for (let L = 0; L < 2; L++) {
        const m = new Model(); f(m, mul(.1 + v * .27 + type.length * .013), L);
        const ws = MARINE_SWAY[type] !== undefined ? MARINE_SWAY[type] : (m.H > 4 ? .5 : .25);
        lods.push({ bark: toGeo(m.bark, m.H, 'bark'), bt: m.bark.bt || 0, leaf: toGeo(m.leaf, m.H, 'leaf'), solid: toGeo(m.solid, m.H, 'solid'), ws: ws, H: m.H });
      }
      out.push(lods);
    }
    return out;
  }
  function clear() {
    Object.keys(IM).forEach(function (k) { const im = IM[k]; scene.remove(im); im.dispose(); });
    IM = {};
    Object.keys(models).forEach(function (t) { (models[t] || []).forEach(function (lods) { lods.forEach(function (l) { ['bark', 'leaf', 'solid'].forEach(function (p) { if (l[p]) l[p].dispose(); }); }); }); });
    models = {}; lastX = 1e9;
  }
  function setEra(types) { clear(); types.forEach(function (t) { if (SP[t] && !models[t]) models[t] = build(t); }); }
  /* ---------- placing instances around the player ---------- */
  const M4 = new T3.Matrix4(), Qt = new T3.Quaternion(), Ps = new T3.Vector3(), Sc = new T3.Vector3(), Ax = new T3.Vector3(0, 1, 0), Cl = new T3.Color();
  const buckets = {};
  function meshFor(key, geo, mat, cap, shadow) {
    let im = IM[key];
    if (!im || im.instanceMatrix.count < cap) {
      if (im) { scene.remove(im); im.dispose(); }
      im = new T3.InstancedMesh(geo, mat, Math.max(16, Math.ceil(cap * 1.4)));
      im.castShadow = shadow; im.receiveShadow = true; im.frustumCulled = true;
      im.instanceColor = new T3.InstancedBufferAttribute(new Float32Array(im.instanceMatrix.count * 3), 3);
      scene.add(im); IM[key] = im;
    }
    return im;
  }
  function update(px, pz, force) {
    if (!force && Math.hypot(px - lastX, pz - lastZ) < 10) return;
    lastX = px; lastZ = pz;
    Object.keys(buckets).forEach(function (k) { buckets[k].length = 0; });
    const R5 = Math.ceil(far / 5), a0 = Math.floor(px / 5), b0 = Math.floor(pz / 5), sea = o.sea();
    for (let a = a0 - R5; a <= a0 + R5; a++) for (let b = b0 - R5; b <= b0 + R5; b++) {
      const cx = a * 5 + 2.5 - px, cz = b * 5 + 2.5 - pz, dd = cx * cx + cz * cz; if (dd > (far + 5) * (far + 5)) continue;
      const L = o.plantsAt(a, b);
      for (let i = 0; i < L.length; i++) {
        const q = L[i], t = q[0], md = models[t]; if (!md) continue;
        const x = q[1] + .5, z = q[2] + .5, d = Math.hypot(x - px, z - pz); if (d > far) continue;
        const lod = d < near ? 0 : 1, v = Math.floor(o.hs(q[1], q[2], 3) * md.length) % md.length, key = t + '|' + v + '|' + lod;
        (buckets[key] || (buckets[key] = [])).push(q);
      }
    }
    Object.keys(IM).forEach(function (k) { IM[k].count = 0; });
    Object.keys(buckets).forEach(function (key) {
      const list = buckets[key]; if (!list.length) return;
      const sp = key.split('|'), t = sp[0], lod = models[t][+sp[1]][+sp[2]];
      ['bark', 'leaf', 'solid'].forEach(function (part) {
        const geo = lod[part]; if (!geo) return;
        const mat = part === 'bark' ? barkMat(lod.bt, lod.ws) : part === 'leaf' ? leafMat(lod.ws) : solidMat();
        const im = meshFor(key + '|' + part, geo, mat, list.length, sp[2] === '0');
        for (let i = 0; i < list.length; i++) {
          const q = list[i], x = q[1] + .5, z = q[2] + .5, g0 = o.ground(x, z);
          const gy = Math.min(g0, o.ground(x + .6, z), o.ground(x - .6, z), o.ground(x, z + .6), o.ground(x, z - .6)) - .12;
          const s = .88 + .24 * o.hs(q[1], q[2], 5);
          Ps.set(x, gy, z); Qt.setFromAxisAngle(Ax, o.hs(q[1], q[2], 7) * 6.283);
          if (t === 'kelp') { const depth = Math.max(2.5, Math.min(18, sea + .5 - gy)); Sc.set(s, depth / 10, s); } else Sc.set(s, s, s);
          M4.compose(Ps, Qt, Sc); im.setMatrixAt(i, M4);
          const k = .86 + .24 * o.hs(q[1], q[2], 9); Cl.setRGB(k, k * (.97 + .06 * o.hs(q[1], q[2], 11)), k); im.setColorAt(i, Cl);
        }
        im.count = list.length; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; im.computeBoundingSphere();
      });
    });
  }
  return {
    coverMat: (function () { const m = new T3.MeshLambertMaterial({ map: atlas, alphaTest: .4, side: T3.DoubleSide, vertexColors: true }); m.onBeforeCompile = function (sh) { addWind(sh, .2); sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', MIPA).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal*=faceDirection;\n#endif'); }; m.customDepthMaterial = depthMat(atlas, .2); return m; })(),
    setEra: setEra, update: update, clear: clear, rebake: bakeBark, atlas: atlas,
    setRange: function (n, f) { near = n; far = f; lastX = 1e9; },
    tick: function (wind, sunDir, sunCol) { U.uWind.value = wind; U.uSunD.value.copy(sunDir); U.uSunC.value.copy(sunCol); },
    stats: function () { let n = 0, d = 0; Object.keys(IM).forEach(function (k) { if (IM[k].count) { d++; n += IM[k].count; } }); return { draws: d, instances: n, types: Object.keys(models).length }; },
    types: function () { return Object.keys(SP); }
  };
}
