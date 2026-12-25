/* Code-built creatures for Earth Over Time.
   A species is described by simple shapes (ellipsoids and tapered tubes), each attached to a bone.
   The shapes are blended into one smooth surface (a signed-distance field turned into a mesh with
   "surface nets"), skinned to a skeleton, and coloured with countershading and procedural scales.

   The animation code in app.js stays as it was: it still moves "parts" (legs, head, tail) as before.
   Here those parts are invisible drivers; rig.apply() turns them into bone rotations, adding knee
   bends, a curving neck and a tail that follows with a delay. */

/* ---------- describing a species ---------- */
/* E(centre, radii, bone, colourKey, blend, mirror)  C(from, to, r1, r2, bone, colourKey, blend, mirror) */
export const E = (c, r, b, k, bl, m, d) => ({ t: 'e', c, r, b, k: k || 'b', bl, m, d });
export const C = (a, z, ra, rb, b, k, bl, m) => ({ t: 'c', a, z, ra, rb, b, k: k || 'b', bl, m });

function mirrorName(n) { return /L$/.test(n) ? n.slice(0, -1) + 'R' : n; }

/* ---------- shared core: shapes → signed-distance field → smooth mesh (surface nets) ---------- */
/* Shape types: e ellipsoid {c,r}, c tapered tube {a,z,ra,rb}, x ellipsoid swept along a segment {a,z,r}, s sphere {c,r}.
   Each shape has a blend radius bl (how softly it merges with its neighbours). */
function prep(q, res) {
  let lo, hi;
  if (q.t === 'e' && q.d) {
    const z = nrm3(q.d), up = Math.abs(z[1]) > .95 ? [1, 0, 0] : [0, 1, 0], wz = q.w ? q.w[0] * z[0] + q.w[1] * z[1] + q.w[2] * z[2] : 0, x = q.w ? nrm3([q.w[0] - z[0] * wz, q.w[1] - z[1] * wz, q.w[2] - z[2] * wz]) : nrm3(cr3(up, z)), y = cr3(z, x); q.X = x; q.Y = y; q.Z = z;
    const R = Math.max(q.r[0], q.r[1], q.r[2]); lo = q.c.map(function (v) { return v - R; }); hi = q.c.map(function (v) { return v + R; });
  }
  else if (q.t === 'e') { lo = q.c.map(function (v, i) { return v - q.r[i]; }); hi = q.c.map(function (v, i) { return v + q.r[i]; }); }
  else if (q.t === 's') { lo = q.c.map(function (v) { return v - q.r; }); hi = q.c.map(function (v) { return v + q.r; }); }
  else { const R = q.t === 'c' ? Math.max(q.ra, q.rb) : Math.max(q.r[0], q.r[1], q.r[2]); lo = q.a.map(function (v, i) { return Math.min(v, q.z[i]) - R; }); hi = q.a.map(function (v, i) { return Math.max(v, q.z[i]) + R; }); }
  const m = q.bl + res * 2; q.lo = lo.map(function (v) { return v - m; }); q.hi = hi.map(function (v) { return v + m; });
  if (q.t === 'c') { q.ba = [q.z[0] - q.a[0], q.z[1] - q.a[1], q.z[2] - q.a[2]]; q.bb = q.ba[0] * q.ba[0] + q.ba[1] * q.ba[1] + q.ba[2] * q.ba[2] || 1e-6; }
  if (q.t === 'x') { q.sz = [(q.z[0] - q.a[0]) / q.r[0], (q.z[1] - q.a[1]) / q.r[1], (q.z[2] - q.a[2]) / q.r[2]]; q.ss = q.sz[0] * q.sz[0] + q.sz[1] * q.sz[1] + q.sz[2] * q.sz[2]; q.mr = Math.min(q.r[0], q.r[1], q.r[2]); }
}
function nrm3(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
function cr3(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function sd(q, x, y, z) {
  if (q.t === 'e') {
    let dx = x - q.c[0], dy = y - q.c[1], dz = z - q.c[2];
    if (q.X) { const a = dx * q.X[0] + dy * q.X[1] + dz * q.X[2], b = dx * q.Y[0] + dy * q.Y[1] + dz * q.Y[2], c = dx * q.Z[0] + dy * q.Z[1] + dz * q.Z[2]; dx = a; dy = b; dz = c; }
    const px = dx / q.r[0], py = dy / q.r[1], pz = dz / q.r[2], k0 = Math.sqrt(px * px + py * py + pz * pz);
    const qx = px / q.r[0], qy = py / q.r[1], qz = pz / q.r[2], k1 = Math.sqrt(qx * qx + qy * qy + qz * qz);
    return k1 < 1e-9 ? -Math.min(q.r[0], q.r[1], q.r[2]) : k0 * (k0 - 1) / k1;
  }
  if (q.t === 's') return Math.hypot(x - q.c[0], y - q.c[1], z - q.c[2]) - q.r;
  if (q.t === 'x') {
    const px = (x - q.a[0]) / q.r[0], py = (y - q.a[1]) / q.r[1], pz = (z - q.a[2]) / q.r[2];
    const h = q.ss > 1e-9 ? Math.max(0, Math.min(1, (px * q.sz[0] + py * q.sz[1] + pz * q.sz[2]) / q.ss)) : 0;
    return (Math.hypot(px - q.sz[0] * h, py - q.sz[1] * h, pz - q.sz[2] * h) - 1) * q.mr;
  }
  const ax = x - q.a[0], ay = y - q.a[1], az = z - q.a[2];
  const h = Math.max(0, Math.min(1, (ax * q.ba[0] + ay * q.ba[1] + az * q.ba[2]) / q.bb));
  const dx = ax - q.ba[0] * h, dy = ay - q.ba[1] * h, dz = az - q.ba[2] * h;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - (q.ra + (q.rb - q.ra) * h);
}
function smin(a, b, k) { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }
function inBox(q, x, y, z) { return x >= q.lo[0] && x <= q.hi[0] && y >= q.lo[1] && y <= q.hi[1] && z >= q.lo[2] && z <= q.hi[2]; }
function surface(P, res) {
  P.forEach(function (q) { prep(q, res); });
  /* spatial index: which shapes touch each 3-unit cell, so a point only looks at shapes nearby */
  const CSZ = 3, HB = new Map(), ck = function (i, j, k) { return ((i + 512) * 1024 + (j + 512)) * 1024 + (k + 512); };
  P.forEach(function (q, n) { for (let i = Math.floor(q.lo[0] / CSZ); i <= Math.floor(q.hi[0] / CSZ); i++) for (let j = Math.floor(q.lo[1] / CSZ); j <= Math.floor(q.hi[1] / CSZ); j++) for (let k = Math.floor(q.lo[2] / CSZ); k <= Math.floor(q.hi[2] / CSZ); k++) { const key = ck(i, j, k); let L = HB.get(key); if (!L) HB.set(key, L = []); L.push(n); } });
  const EMPTY = [], cand = function (x, y, z) { return HB.get(ck(Math.floor(x / CSZ), Math.floor(y / CSZ), Math.floor(z / CSZ))) || EMPTY; };
  /* shapes marked neg carve hollows (eye sockets, nostrils, the mouth) out of the others */
  const field = function (x, y, z) { let f = 1e3; const L = cand(x, y, z); for (let i = 0; i < L.length; i++) { const q = P[L[i]]; if (!q.neg && q.k !== 'eye' && !q.post && inBox(q, x, y, z)) f = smin(f, sd(q, x, y, z), q.bl); } for (let i = 0; i < L.length; i++) { const q = P[L[i]]; if (q.neg && inBox(q, x, y, z)) f = -smin(-f, sd(q, x, y, z), q.bl); } for (let i = 0; i < L.length; i++) { const q = P[L[i]]; if ((q.k === 'eye' || q.post) && inBox(q, x, y, z)) f = smin(f, sd(q, x, y, z), q.bl); } return f; };
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  P.forEach(function (q) { for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], q.lo[i]); hi[i] = Math.max(hi[i], q.hi[i]); } });
  const nx = Math.ceil((hi[0] - lo[0]) / res) + 1, ny = Math.ceil((hi[1] - lo[1]) / res) + 1, nz = Math.ceil((hi[2] - lo[2]) / res) + 1;
  const F = new Float32Array(nx * ny * nz).fill(1e3), id = function (i, j, k) { return (k * ny + j) * nx + i; };
  P.filter(function (q) { return !q.neg && q.k !== 'eye' && !q.post; }).concat(P.filter(function (q) { return q.neg; }), P.filter(function (q) { return q.k === 'eye' || q.post; })).forEach(function (q) {
    const i0 = Math.max(0, Math.floor((q.lo[0] - lo[0]) / res)), i1 = Math.min(nx - 1, Math.ceil((q.hi[0] - lo[0]) / res));
    const j0 = Math.max(0, Math.floor((q.lo[1] - lo[1]) / res)), j1 = Math.min(ny - 1, Math.ceil((q.hi[1] - lo[1]) / res));
    const k0 = Math.max(0, Math.floor((q.lo[2] - lo[2]) / res)), k1 = Math.min(nz - 1, Math.ceil((q.hi[2] - lo[2]) / res));
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const g = id(i, j, k), d = sd(q, lo[0] + i * res, lo[1] + j * res, lo[2] + k * res); F[g] = q.neg ? -smin(-F[g], d, q.bl) : smin(F[g], d, q.bl);
    }
  });
  const EDG = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const cell = new Int32Array((nx - 1) * (ny - 1) * (nz - 1)).fill(-1), cid = function (i, j, k) { return (k * (ny - 1) + j) * (nx - 1) + i; };
  const V = [], quads = [], cv = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let mask = 0;
    for (let c = 0; c < 8; c++) { cv[c] = F[id(i + (c & 1), j + ((c >> 1) & 1), k + ((c >> 2) & 1))]; if (cv[c] < 0) mask |= 1 << c; }
    if (mask === 0 || mask === 255) continue;
    let sx = 0, sy = 0, sz = 0, cnt = 0;
    for (let e = 0; e < 12; e++) {
      const a = EDG[e][0], b = EDG[e][1]; if ((cv[a] < 0) === (cv[b] < 0)) continue;
      const t = cv[a] / (cv[a] - cv[b]);
      sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; sz += ((a >> 2) & 1) + (((b >> 2) & 1) - ((a >> 2) & 1)) * t; cnt++;
    }
    cell[cid(i, j, k)] = V.length / 3;
    V.push(lo[0] + (i + sx / cnt) * res, lo[1] + (j + sy / cnt) * res, lo[2] + (k + sz / cnt) * res);
    for (let ax = 0; ax < 3; ax++) {
      const c1 = 1 << ax; if ((cv[0] < 0) === (cv[c1] < 0)) continue;
      const u = (ax + 1) % 3, v = (ax + 2) % 3, ijk = [i, j, k];
      if (ijk[u] === 0 || ijk[v] === 0) continue;
      const du = [0, 0, 0], dv = [0, 0, 0]; du[u] = 1; dv[v] = 1;
      quads.push(cid(i, j, k), cid(i - du[0], j - du[1], k - du[2]), cid(i - du[0] - dv[0], j - du[1] - dv[1], k - du[2] - dv[2]), cid(i - dv[0], j - dv[1], k - dv[2]));
    }
  }
  const nv = V.length / 3, pos = new Float32Array(V), nor = new Float32Array(nv * 3), e = res * 0.5;
  for (let n = 0; n < nv; n++) {
    let x = pos[n * 3], y = pos[n * 3 + 1], z = pos[n * 3 + 2];
    for (let it = 0; it < 2; it++) {
      const f = field(x, y, z), gx = field(x + e, y, z) - field(x - e, y, z), gy = field(x, y + e, z) - field(x, y - e, z), gz = field(x, y, z + e) - field(x, y, z - e);
      const gl = Math.hypot(gx, gy, gz) / (2 * e) || 1, s = Math.max(-res, Math.min(res, f / gl)) / (gl * 2 * e);
      x -= gx * s; y -= gy * s; z -= gz * s;
      if (it === 1) { const L = Math.hypot(gx, gy, gz) || 1; nor[n * 3] = gx / L; nor[n * 3 + 1] = gy / L; nor[n * 3 + 2] = gz / L; }
    }
    pos[n * 3] = x; pos[n * 3 + 1] = y; pos[n * 3 + 2] = z;
  }
  const idx = [];
  for (let q = 0; q < quads.length; q += 4) {
    const a = cell[quads[q]], b = cell[quads[q + 1]], c = cell[quads[q + 2]], d = cell[quads[q + 3]];
    if (a < 0 || b < 0 || c < 0 || d < 0) continue;
    const ux = pos[b * 3] - pos[a * 3], uy = pos[b * 3 + 1] - pos[a * 3 + 1], uz = pos[b * 3 + 2] - pos[a * 3 + 2];
    const vx = pos[c * 3] - pos[a * 3], vy = pos[c * 3 + 1] - pos[a * 3 + 1], vz = pos[c * 3 + 2] - pos[a * 3 + 2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    const out = cx * (nor[a * 3] + nor[c * 3]) + cy * (nor[a * 3 + 1] + nor[c * 3 + 1]) + cz * (nor[a * 3 + 2] + nor[c * 3 + 2]);
    if (out >= 0) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c);
  }
  /* for each vertex: the nearby shapes and their distances (used for skin weights and colours) */
  const near = function (x, y, z) { const ds = []; let dmin = 1e9; const L = cand(x, y, z); for (let n = 0; n < L.length; n++) { const i = L[n], q = P[i]; if (q.neg || !inBox(q, x, y, z)) continue; const d = sd(q, x, y, z); ds.push([i, d]); if (d < dmin) dmin = d; } return { ds: ds, dmin: dmin }; };
  return { pos: pos, nor: nor, idx: idx, nv: nv, near: near };
}
function joinSurf(A, B, ia, ib) {
  const nv = A.nv + B.nv, pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3);
  pos.set(A.pos); pos.set(B.pos, A.nv * 3); nor.set(A.nor); nor.set(B.nor, A.nv * 3);
  const idx = A.idx.slice(); for (let i = 0; i < B.idx.length; i++) idx.push(B.idx[i] + A.nv);
  const remap = function (N, m) { N.ds.forEach(function (p) { p[0] = m[p[0]]; }); return N; };
  return { pos: pos, nor: nor, idx: idx, nv: nv, near: A.near,
    nearAt: function (n, x, y, z) { return n < A.nv ? (A.nearAt ? A.nearAt(n, x, y, z) : remap(A.near(x, y, z), ia)) : remap(B.near(x, y, z), ib); } };
}
function finishGeo(T3, S, skI, skW, col, rgh) {
  const geo = new T3.BufferGeometry();
  geo.setAttribute('position', new T3.BufferAttribute(S.pos, 3));
  geo.setAttribute('normal', new T3.BufferAttribute(S.nor, 3));
  geo.setAttribute('color', new T3.BufferAttribute(col, 3));
  geo.setAttribute('skinIndex', new T3.Uint16BufferAttribute(skI, 4));
  geo.setAttribute('skinWeight', new T3.BufferAttribute(skW, 4));
  geo.setAttribute('aRgh', new T3.BufferAttribute(rgh, 1));
  geo.setIndex(S.idx); geo.computeBoundingBox(); geo.computeBoundingSphere();
  return geo;
}
function topWeights(bw, n, skI, skW) {
  const top = Array.from(bw.keys()).sort(function (a, b) { return bw[b] - bw[a]; }).slice(0, 4);
  let s = 0; top.forEach(function (b) { s += bw[b]; });
  for (let t = 0; t < 4; t++) { const b = top[t]; skI[n * 4 + t] = b === undefined ? 0 : b; skW[n * 4 + t] = b === undefined ? 0 : s > 0 ? bw[b] / s : (t === 0 ? 1 : 0); }
  return top[0];
}
function headReachOf(pos, nv, skI, skW, hb, pv) {
  let ymin = 1e9, zmax = -1e9, any = false;
  for (let n = 0; n < nv; n++) if (hb.has(skI[n * 4]) && skW[n * 4] > 0.5) { any = true; ymin = Math.min(ymin, pos[n * 3 + 1] - pv[1]); zmax = Math.max(zmax, pos[n * 3 + 2] - pv[2]); }
  if (!any) return null;
  let best = 1e9, bt = 0;
  for (let i = 0; i <= 28; i++) { const th = i * 0.05, f = pv[1] + ymin * Math.cos(th) - zmax * Math.sin(th) - 0.4; if (f <= 0) { bt = th; best = 0; break; } if (f < best) { best = f; bt = th; } }
  return { th: bt, body: best > 0 ? Math.min(0.32, 0.08 + best / Math.max(4, pv[1]) * 0.6) : 0 };
}

/* ---------- a hand-described species (T. rex) ---------- */
export function buildCreature(T3, sp) {
  const res = sp.res || 0.42, BL = sp.blend || 1.5;
  const bones = [];
  sp.bones.forEach(function (b) {
    bones.push({ n: b[0], p: b[1], pos: b[2] });
    if (/L$/.test(b[0])) bones.push({ n: mirrorName(b[0]), p: b[1] ? mirrorName(b[1]) : null, pos: [-b[2][0], b[2][1], b[2][2]] });
  });
  const bi = {}; bones.forEach(function (b, i) { bi[b.n] = i; });
  const P = [];
  sp.prims.forEach(function (q) {
    P.push(Object.assign({}, q));
    if (q.m) {
      const r = Object.assign({}, q, { b: mirrorName(q.b), m: 0 });
      if (q.t === 'e') { r.c = [-q.c[0], q.c[1], q.c[2]]; if (q.d) r.d = [-q.d[0], q.d[1], q.d[2]]; if (q.w) r.w = [-q.w[0], q.w[1], q.w[2]]; } else { r.a = [-q.a[0], q.a[1], q.a[2]]; r.z = [-q.z[0], q.z[1], q.z[2]]; }
      P.push(r);
    }
  });
  P.forEach(function (q) { q.bl = q.bl === undefined ? BL : q.bl; q.bone = bi[q.b]; if (q.bone === undefined) throw new Error('creature: unknown bone ' + q.b); });
  /* thin hard parts (antlers, horns, tusks, claws, plates) are meshed on their own finer grid so they keep their shape;
     they overlap the body slightly where they attach, like horn growing out of bone */
  /* seat every eyeball on the surface of the head: march outwards along the gaze from the eye's centre to the skin
     and put the centre a little inside it, so the eye bulges as a real one does instead of hiding inside the head */
  if (sp.eyeFix !== false) {
    const body = P.filter(function (q) { return q.k !== 'eye' && !q.post; }), fwd = sp.eyeFwd === undefined ? .55 : sp.eyeFwd;
    body.forEach(function (q) { prep(q, res); });
    const fld = function (x, y, z) { let f = 1e3; for (let i = 0; i < body.length; i++) { const q = body[i]; if (q.neg || !inBox(q, x, y, z)) continue; f = smin(f, sd(q, x, y, z), q.bl); } for (let i = 0; i < body.length; i++) { const q = body[i]; if (q.neg && inBox(q, x, y, z)) f = -smin(-f, sd(q, x, y, z), q.bl); } return f; };
    P.forEach(function (q) {
      if (q.k !== 'eye' || q.t !== 'e') return;
      const r = Math.max(q.r[0], q.r[1], q.r[2]), sx = Math.sign(q.c[0]) || 1, L = q.look || nrm3([sx * (1 - fwd), sp.eyeUp === undefined ? .08 : sp.eyeUp, fwd]);
      let prev = fld(q.c[0] - L[0] * r * 2, q.c[1] - L[1] * r * 2, q.c[2] - L[2] * r * 2), ts = null;
      for (let t = -2 * r; t <= 8 * r; t += r * .2) { const f = fld(q.c[0] + L[0] * t, q.c[1] + L[1] * t, q.c[2] + L[2] * t); if (prev < 0 && f >= 0) { ts = t; break; } prev = f; }
      if (ts !== null) { const k = ts - r * (sp.eyeSink === undefined ? .45 : sp.eyeSink); q.c = [q.c[0] + L[0] * k, q.c[1] + L[1] * k, q.c[2] + L[2] * k]; }
    });
  }
  const FK = { horn: 1, tusk: 1, claw: 1, plate: 1, frill: 1, crest: 1, ear: 1, eye: 1, tooth: 1, fin: 1, wing: 1, mem: 1, leg: 1, ant: 1, spine: 1 }, thin = function (q) { return q.t === 'c' ? Math.min(q.ra, q.rb) : q.t === 's' ? q.r : Math.min(q.r[0], q.r[1], q.r[2]); };
  const fine = [], main = [];
  P.forEach(function (q, i) { ((q.f || (FK[q.k] && thin(q) < res * 2.5)) && q.f !== 0 ? fine : main).push(i); });
  const S0 = surface(main.map(function (i) { return P[i]; }), res);
  /* eyeballs get their own grid, fine enough for at least ~5 cells across each eye, so even small eyes come out round */
  const eyes = fine.filter(function (i) { return P[i].k === 'eye' && P[i].t === 'e'; }), fine2 = fine.filter(function (i) { return eyes.indexOf(i) < 0; });
  const fr = sp.fres || res * 0.5, er0 = eyes.length ? Math.min.apply(null, eyes.map(function (i) { return Math.max(P[i].r[0], P[i].r[1], P[i].r[2]); })) : 0;
  const S1 = fine2.length ? surface(fine2.map(function (i) { return P[i]; }), fr) : null;
  let S = S1 ? joinSurf(S0, S1, main, fine2) : S0;
  if (eyes.length) { const SE = surface(eyes.map(function (i) { return P[i]; }), Math.min(fr, er0 / 2.6)); S = joinSurf(S, SE, S1 ? main.concat(fine2) : main, eyes); }
  const nv = S.nv, pos = S.pos, nor = S.nor;
  const skI = new Uint16Array(nv * 4), skW = new Float32Array(nv * 4), col = new Float32Array(nv * 3), rgh = new Float32Array(nv);
  const KC = {}, tmp = new T3.Color(), cvn = new T3.Color(), cst = new T3.Color();
  Object.keys(sp.col).forEach(function (k) { const v = sp.col[k]; KC[k] = { c: new T3.Color(v.c !== undefined ? v.c : v), r: v.r !== undefined ? v.r : 0.78, cs: !!v.cs }; });
  cvn.set(sp.ventral || sp.col.b.c); cst.set(sp.stripe ? sp.stripe.c : sp.col.b.c);
  const bw = new Float32Array(bones.length), kw = {};
  for (let n = 0; n < nv; n++) {
    const x = pos[n * 3], y = pos[n * 3 + 1], z = pos[n * 3 + 2], ny0 = nor[n * 3 + 1], N = S.nearAt ? S.nearAt(n, x, y, z) : S.near(x, y, z);
    bw.fill(0); Object.keys(kw).forEach(function (k) { kw[k] = 0; });
    let ksum = 0;
    /* skin weights fall off over the blend distance; colours change over a shorter one so markings stay crisp */
    N.ds.forEach(function (p) { const q = P[p[0]], kb = sp.u ? Math.max(res * 2, q.bl * 0.9) : Math.max(0.35, q.bl * 0.9), kc = sp.u ? Math.max(res * 0.8, q.bl * 0.45) : kb, dd = p[1] - N.dmin, w = Math.pow(Math.max(0, 1 - dd / kb), 2), wc = Math.pow(Math.max(0, 1 - dd / kc), 2); bw[q.bone] += w; kw[q.k] = (kw[q.k] || 0) + wc; ksum += wc; });
    topWeights(bw, n, skI, skW);
    let r = 0, g = 0, b = 0, ro = 0;
    Object.keys(kw).forEach(function (k) {
      const w = kw[k] / (ksum || 1); if (!w) return;
      const K = KC[k] || KC.b; tmp.copy(K.c);
      if (K.cs) {
        const belly = Math.max(0, Math.min(1, (0.15 - ny0) / 0.8)); tmp.lerp(cvn, belly * belly * (3 - 2 * belly));
        if (sp.stripe) { const band = Math.sin(z * sp.stripe.f + Math.sin(y * 0.4 + x * 0.3) * 1.4), back = Math.max(0, Math.min(1, (ny0 + 0.1) / 0.6)); tmp.lerp(cst, Math.max(0, band - 0.35) / 0.65 * back * sp.stripe.a); }
        const km = sp.u || 1;
        tmp.multiplyScalar(0.94 + 0.08 * Math.sin(x / km * 7 + z / km * 4) * Math.sin(y / km * 6 - z / km * 5));
      }
      if (sp.paint) sp.paint(tmp, x / (sp.u || 1), y / (sp.u || 1), z / (sp.u || 1), ny0, k, nor[n * 3], nor[n * 3 + 2]);
      r += tmp.r * w; g += tmp.g * w; b += tmp.b * w; ro += K.r * w;
    });
    col[n * 3] = r; col[n * 3 + 1] = g; col[n * 3 + 2] = b; rgh[n] = ro || 0.78;
  }
  /* eyes: each vertex near an eyeball stores the eye's centre, radius and gaze, so the shader can draw iris and pupil */
  const EP = sp.eye === false ? [] : P.filter(function (q) { return q.k === 'eye' && q.t === 'e'; }).map(function (q) { const r = Math.max(q.r[0], q.r[1], q.r[2]), f = sp.eyeFwd === undefined ? .55 : sp.eyeFwd, sx = Math.sign(q.c[0]);
    return { c: q.c, r: r, l: q.look || nrm3([sx * (1 - f), sp.eyeUp === undefined ? .08 : sp.eyeUp, sx === 0 ? 0 : f]) }; });
  const aEye = new Float32Array(nv * 4), aLook = new Float32Array(nv * 3);
  if (EP.length) for (let n = 0; n < nv; n++) {
    const x = pos[n * 3], y = pos[n * 3 + 1], z = pos[n * 3 + 2]; let best = null, bd = 1e9;
    EP.forEach(function (e) { const d = Math.hypot(x - e.c[0], y - e.c[1], z - e.c[2]) / e.r; if (d < bd) { bd = d; best = e; } });
    if (best && bd < 2.2) { aEye.set([best.c[0], best.c[1], best.c[2], best.r], n * 4); aLook.set(best.l, n * 3); }
  }
  const geo = finishGeo(T3, S, skI, skW, col, rgh);
  geo.setAttribute('aEye', new T3.BufferAttribute(aEye, 4)); geo.setAttribute('aLook', new T3.BufferAttribute(aLook, 3));
  const inv = bones.map(function (b) { return new T3.Matrix4().makeTranslation(-b.pos[0], -b.pos[1], -b.pos[2]); });
  const parts = sp.parts.map(function (p) { return { t: p.t, p: p.p, ph: p.ph || 0, chain: p.chain, fx: p.fx, lv: p.lv }; });
  const hp = sp.parts.find(function (p) { return p.t === 'h'; });
  const hk = hp ? headReachOf(pos, nv, skI, skW, new Set(hp.chain.map(function (n) { return bi[n]; })), hp.p) : null;
  const bb = geo.boundingBox;
  return { skin: true, geo: geo, bones: bones, bi: bi, inv: inv, parts: parts, rig: sp.rig || {}, hk: hk,
    lx: bb.max.x - bb.min.x, lz: bb.max.z - bb.min.z, h: bb.max.y - bb.min.y, verts: nv, tris: S.idx.length / 3 };
}

/* ---------- automatic conversion of a block model ----------
   The app's model builders record the shapes they draw (ellipsoids, tubes, swept ellipsoids, single blocks)
   on each part's block map (v.P). Those shapes become the smooth surface; the block colours become vertex
   colours; each part becomes a bone (legs get a knee, tails a chain of three, wings stay one bone). */
export function buildAuto(T3, parts, o) {
  const KY = function (x, y, z) { return (x + 128) + (y + 128) * 256 + (z + 128) * 65536; };
  const BL = o.blend || 0.9, EYE = 0x111111, BONE = 0xe8dfc8;
  const bones = [{ n: 'root', p: null, pos: [0, 0, 0] }], bi = { root: 0 }, drv = [], PB = [];
  const addBone = function (n, p, pos) { bi[n] = bones.length; bones.push({ n: n, p: p, pos: pos }); return bi[n]; };
  const prims = [];
  parts.forEach(function (pt, i) {
    const v = pt.v, P = pt.p;
    let ext = 0; v.forEach(function (q) { ext = Math.max(ext, Math.abs(q[1] - P[1])); });
    let ymin = 1e9, ymax = -1e9; v.forEach(function (q) { ymin = Math.min(ymin, q[1]); ymax = Math.max(ymax, q[1]); });
    const flat = pt.t === 'w' && ymax - ymin <= 2;
    /* keep only shapes whose blocks still exist (builders sometimes delete or recolour blocks afterwards) */
    const has = function (p) { const x = Math.round(p[0]), y = Math.round(p[1]), z = Math.round(p[2]); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) if (v.has(KY(x + a, y + b, z + c))) return true; return false; };
    (v.P || []).forEach(function (q) {
      let pts, ok = 0;
      if (q.t === 'e' || q.t === 's') pts = [q.c]; else pts = [q.a, [(q.a[0] + q.z[0]) / 2, (q.a[1] + q.z[1]) / 2, (q.a[2] + q.z[2]) / 2], q.z];
      pts.forEach(function (p) { if (has(p)) ok++; });
      if (ok * 2 < pts.length) return;
      const r = Object.assign({}, q, { part: i });
      if (q.t === 's') { r.r = flat ? 0.6 : 0.56; r.bl = flat ? 0.5 : 0.32; }
      else { r.bl = BL; if (q.t === 'e') r.r = q.r.map(function (x) { return Math.max(0.5, x); }); if (q.t === 'c') { r.ra = Math.max(0.55, q.ra); r.rb = Math.max(0.55, q.rb); } if (q.t === 'x') r.r = q.r.map(function (x) { return Math.max(0.5, x); }); }
      prims.push(r);
    });
    const nm = 'p' + i;
    if (pt.t === 'b') PB.push({ k: 'b', b: [0] });
    else if (pt.t === 'l') { const ky = Math.max(0.6, P[1] * 0.5), u = addBone(nm + 'u', 'root', P), d = addBone(nm + 'd', nm + 'u', [P[0], ky, P[2]]); PB.push({ k: 'l', b: [u, d], ky: ky, len: Math.max(1, P[1]) }); drv.push({ t: 'l', p: P, ph: pt.ph || 0, chain: [nm + 'u', nm + 'd'] }); }
    else if (pt.t === 'h') { const h = addBone(nm, 'root', P); PB.push({ k: 'h', b: [h] }); drv.push({ t: 'h', p: P, chain: [nm] }); }
    else if (pt.t === 'w') { const w = addBone(nm, 'root', P); PB.push({ k: 'w', b: [w], flat: flat }); drv.push({ t: 'w', p: P, ph: pt.ph || 0, chain: [nm] }); }
    else if (pt.t === 't') {
      let E = P, best = -1; v.forEach(function (q) { const d = Math.hypot(q[0] - P[0], q[1] - P[1], q[2] - P[2]); if (d > best) { best = d; E = [q[0], q[1], q[2]]; } });
      const at = function (t) { return [P[0] + (E[0] - P[0]) * t, P[1] + (E[1] - P[1]) * t, P[2] + (E[2] - P[2]) * t]; };
      const a = addBone(nm + 'a', 'root', P), b = addBone(nm + 'b', nm + 'a', at(1 / 3)), c = addBone(nm + 'c', nm + 'b', at(2 / 3));
      PB.push({ k: 't', b: [a, b, c], a: P, e: E }); drv.push({ t: 't', p: P, chain: [nm + 'a', nm + 'b', nm + 'c'] });
    } else PB.push({ k: 'b', b: [0] });
  });
  if (!prims.length) return null;
  let ext = 0; prims.forEach(function (q) { const pts = q.c ? [q.c] : [q.a, q.z]; pts.forEach(function (p) { ext = Math.max(ext, Math.abs(p[0]), Math.abs(p[1]), Math.abs(p[2])); }); });
  const res = o.res || Math.max(0.36, Math.min(0.7, ext / 55));
  const S = surface(prims, res), nv = S.nv, pos = S.pos;
  const skI = new Uint16Array(nv * 4), skW = new Float32Array(nv * 4), col = new Float32Array(nv * 3), rgh = new Float32Array(nv);
  const pw = new Float32Array(parts.length), bw = new Float32Array(bones.length), tmp = new T3.Color();
  for (let n = 0; n < nv; n++) {
    let x = pos[n * 3], y = pos[n * 3 + 1], z = pos[n * 3 + 2]; const N = S.near(x, y, z);
    pw.fill(0); bw.fill(0);
    N.ds.forEach(function (p) { const q = prims[p[0]], kb = Math.max(0.35, q.bl * 0.9), w = Math.pow(Math.max(0, 1 - (p[1] - N.dmin) / kb), 2); pw[q.part] += w; });
    let dom = 0; for (let i = 1; i < parts.length; i++) if (pw[i] > pw[dom]) dom = i;
    /* spread each part's weight over its bones: knee for legs, three joints along tails */
    for (let i = 0; i < parts.length; i++) {
      const w = pw[i]; if (!w) continue; const B = PB[i];
      if (B.k === 'l') { const t = Math.max(0, Math.min(1, (B.ky + B.len * 0.12 - y) / (B.len * 0.24))); bw[B.b[0]] += w * (1 - t); bw[B.b[1]] += w * t; }
      else if (B.k === 't') { const ex = B.e[0] - B.a[0], ey = B.e[1] - B.a[1], ez = B.e[2] - B.a[2], L2 = ex * ex + ey * ey + ez * ez || 1, s = Math.max(0, Math.min(1, ((x - B.a[0]) * ex + (y - B.a[1]) * ey + (z - B.a[2]) * ez) / L2)) * 3; const k = Math.min(2, Math.floor(s)), f = s - k; if (k < 2) { bw[B.b[k]] += w * (1 - f); bw[B.b[k + 1]] += w * f; } else bw[B.b[2]] += w; }
      else bw[B.b[0]] += w;
    }
    topWeights(bw, n, skI, skW);
    /* colour from the nearest blocks of the main part (soft average), roughness from what they are */
    const v = parts[dom].v; let r = 0, g = 0, b = 0, ws = 0, nd = 1e9, nc = 0, ny = y;
    const X = Math.round(x), Y = Math.round(y), Z = Math.round(z);
    for (let a = -2; a <= 2; a++) for (let bb = -2; bb <= 2; bb++) for (let c = -2; c <= 2; c++) {
      const q = v.get(KY(X + a, Y + bb, Z + c)); if (!q) continue;
      const d2 = (q[0] - x) * (q[0] - x) + (q[1] - y) * (q[1] - y) + (q[2] - z) * (q[2] - z); if (d2 > 4.5) continue;
      const w = 1 / (d2 + 0.25); tmp.setHex(q[3]); r += tmp.r * w; g += tmp.g * w; b += tmp.b * w; ws += w;
      if (d2 < nd) { nd = d2; nc = q[3]; ny = q[1]; }
    }
    if (ws) { col[n * 3] = r / ws; col[n * 3 + 1] = g / ws; col[n * 3 + 2] = b / ws; } else { col[n * 3] = col[n * 3 + 1] = col[n * 3 + 2] = 0.4; }
    rgh[n] = nc === EYE ? 0.15 : nc === BONE ? 0.5 : (o.rough || 0.8);
    if (PB[dom].flat && nd < 9) pos[n * 3 + 1] = ny + (y - ny) * 0.35;
  }
  const geo = finishGeo(T3, S, skI, skW, col, rgh);
  geo.computeVertexNormals();
  const inv = bones.map(function (b) { return new T3.Matrix4().makeTranslation(-b.pos[0], -b.pos[1], -b.pos[2]); });
  const hd = drv.find(function (p) { return p.t === 'h'; });
  const hk = hd ? headReachOf(pos, nv, skI, skW, new Set([bi[hd.chain[0]]]), hd.p) : null;
  const bb = geo.boundingBox;
  return { skin: true, geo: geo, bones: bones, bi: bi, inv: inv, parts: drv, rig: { knee: 0.4, neck: [1] }, hk: hk,
    lx: bb.max.x - bb.min.x, lz: bb.max.z - bb.min.z, h: bb.max.y - bb.min.y, verts: nv, tris: S.idx.length / 3 };
}

/* ---------- the skin material: lit, with procedural scales ---------- */
/* kind: 0 scales, 1 fur, 2 smooth skin, 3 shell or exoskeleton, 4 feathers; scale = cells per model unit */
export function skinMaterial(T3, o) {
  const ey = o.eye || {}, ic = new T3.Color(ey.iris !== undefined ? ey.iris : 0x6a4a20);
  const U = { uScl: { value: o.scale || 4 }, uBump: { value: o.bump === undefined ? 1 : o.bump }, uKind: { value: o.kind || 0 },
    uIrisC: { value: new T3.Vector3(ic.r, ic.g, ic.b) }, uEyeA: { value: new T3.Vector3(ey.ir || .78, ey.pr || .32, ey.white ? 1 : 0) }, uPup: { value: ey.pupil || 0 } };
  const m = new T3.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 });
  m.onBeforeCompile = function (sh) {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aRgh;attribute vec4 aEye;attribute vec3 aLook;varying float vRgh;varying vec3 vRP;varying vec4 vEye;varying vec3 vLook;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRP=position;vRgh=aRgh;vEye=aEye;vLook=aLook;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uScl,uBump;uniform int uKind;varying float vRgh;varying vec3 vRP;varying vec4 vEye;varying vec3 vLook;uniform vec3 uIrisC,uEyeA;uniform float uPup;
vec3 ch3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return fract(sin(p)*43758.5453);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(ch3(i).x,ch3(i+vec3(1,0,0)).x,f.x),mix(ch3(i+vec3(0,1,0)).x,ch3(i+vec3(1,1,0)).x,f.x),f.y),mix(mix(ch3(i+vec3(0,0,1)).x,ch3(i+vec3(1,0,1)).x,f.x),mix(ch3(i+vec3(0,1,1)).x,ch3(i+vec3(1,1,1)).x,f.x),f.y),f.z);}
vec3 pnA(vec3 sp,vec3 sn,vec2 dH,float fd){vec3 sx=normalize(dFdx(sp)),sy=normalize(dFdy(sp)),r1=cross(sy,sn),r2=cross(sn,sx);float det=dot(sx,r1)*fd;vec3 g=sign(det)*(dH.x*r1+dH.y*r2);return normalize(abs(det)*sn-g);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float sH=0.,sF=0.;{vec3 q=vRP*uScl;float fw=length(fwidth(q));sF=1.-smoothstep(.08,.35,fw);
 if(uKind==0||uKind==3){vec3 qq=q;vec3 i=floor(qq),f=fract(qq);float F1=8.,F2=8.,cr=0.;
  for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 g=vec3(float(x),float(y),float(z)),h=ch3(i+g),r=g+h*.8+.1-f;float d=dot(r,r);if(d<F1){F2=F1;F1=d;cr=h.x;}else if(d<F2)F2=d;}
  float ed=sqrt(F2)-sqrt(F1);sH=(smoothstep(0.,uKind==3?.08:.22,ed)*.75+cr*.25)*sF;
  diffuseColor.rgb*=mix(1.,mix(uKind==3?.86:.72,1.04,smoothstep(0.,.2,ed))*(.93+.12*cr),sF);}
 else if(uKind==1||uKind==4){if(uKind==4)q*=vec3(.7,.5,.35);float sG=1.-smoothstep(.08,.35,fw*3.),sF2=1.-smoothstep(.08,.35,fw*9.);float a=vn3(q*vec3(1.,3.,1.)),b=vn3(q*vec3(3.,9.,3.)+7.);sH=(a-.5)*sG+(b-.5)*sF2;diffuseColor.rgb*=1.+(.16*(b-.5)*sF2+.1*(a-.5)*sG);sF=max(sG,sF2);}
 else{sH=vn3(q*.5)*.3*sF;diffuseColor.rgb*=mix(1.,.94+.1*vn3(q*.3),sF);}}
float eM=0.;if(vEye.w>0.){vec3 dv=vRP-vEye.xyz;float dl=length(dv);eM=1.-smoothstep(vEye.w*1.03,vEye.w*1.16,dl);
 if(eM>0.){vec3 d=dv/max(dl,1e-6),L=normalize(vLook);float ang=acos(clamp(dot(d,L),-1.,1.));
  vec3 tu=normalize(cross(L,vec3(0.,1.,0.))+vec3(1e-4)),tv=cross(tu,L);vec2 pp=vec2(dot(d,tu),dot(d,tv));
  vec3 ec=uEyeA.z>.5?vec3(.62,.58,.54):uIrisC*.25;
  float ir=uEyeA.x,iris=1.-smoothstep(ir-.05,ir,ang);
  vec3 icol=uIrisC*(.7+.6*vn3(vec3(atan(pp.y,pp.x)*6.,ang*25.,1.)))*(1.15-.5*smoothstep(ir*.5,ir,ang));
  ec=mix(ec,icol,iris);
  vec2 q2=pp/max(sin(uEyeA.y),1e-3);float pr=uPup<.5?length(q2):uPup<1.5?length(vec2(q2.x*3.2,q2.y*.85)):length(vec2(q2.x*.75,q2.y*2.6));
  ec=mix(ec,vec3(.008),1.-smoothstep(.85,1.05,pr));
  ec+=vec3(.9)*smoothstep(.985,1.,dot(d,normalize(L+vec3(.25,.45,.2))));
  diffuseColor.rgb=mix(diffuseColor.rgb,ec,eM);sH*=1.-eM;}}`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=pnA(-vViewPosition,normal,vec2(dFdx(sH),dFdy(sH))*uBump,faceDirection);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(vRgh,.05,eM);');
  };
  return m;
}

/* ---------- one animal: its own skeleton, sharing the species' mesh ---------- */
export function makeInstance(T3, cd, mat) {
  const B = cd.bones.map(function (b) { const o = new T3.Bone(); o.name = b.n; return o; });
  const mesh = new T3.SkinnedMesh(cd.geo, mat);
  cd.bones.forEach(function (b, i) {
    const o = B[i];
    if (b.p) { const pb = cd.bones[cd.bi[b.p]]; o.position.set(b.pos[0] - pb.pos[0], b.pos[1] - pb.pos[1], b.pos[2] - pb.pos[2]); B[cd.bi[b.p]].add(o); }
    else { o.position.set(b.pos[0], b.pos[1], b.pos[2]); mesh.add(o); }
  });
  mesh.updateMatrixWorld(true);
  mesh.bind(new T3.Skeleton(B, cd.inv), new T3.Matrix4());
  mesh.boundingSphere = cd.geo.boundingSphere.clone(); mesh.boundingSphere.radius *= 1.2;
  mesh.castShadow = true; mesh.receiveShadow = true;
  const bone = function (n) { return B[cd.bi[n]]; };
  const parts = cd.parts.map(function (p) {
    const m = new T3.Object3D(); m.position.set(p.p[0], p.p[1], p.p[2]);
    return { m: m, t: p.t, ph: p.ph, chain: (p.chain || []).map(bone), y0: p.p[1], fx: p.fx, lv: p.lv };
  });
  const RG = cd.rig, tail = {};
  const rig = {
    apply: function (dt, act) {
      dt = Math.min(0.1, dt || 0.016);
      parts.forEach(function (p) {
        const r = p.m.rotation, ch = p.chain;
        if (p.t === 'w') { ch[0].rotation.z = r.z; ch[0].rotation.x = r.x; ch[0].scale.x = p.m.scale.x; return; }
        if (p.t === 'l') {
          /* swing from the hip; foot lift becomes a knee bend, and the foot stays roughly level */
          const lift = Math.max(0, p.m.position.y - p.y0), flex = Math.min(1.2, lift * (RG.knee || 0.45));
          const fx = p.fx || [-0.45, 1.05, -0.55, 0.4], lv = p.lv || [0, 0, -0.55, -0.35];
          for (let i = 0; i < ch.length && i < 4; i++) ch[i].rotation.x = (i === 0 ? r.x : 0) + flex * fx[i] + r.x * lv[i];
        } else if (p.t === 'h') {
          const w = RG.neck || [0.35, 0.3, 0.35];
          for (let i = 0; i < ch.length && i < w.length; i++) { ch[i].rotation.x = r.x * w[i]; ch[i].rotation.y = r.y * w[i]; }
        } else if (p.t === 't') {
          /* each tail bone follows the one before it, so a sway travels down the tail */
          const k = Math.min(1, dt * 7), T = p.tl || (p.tl = { a: [], x: [] }), sh = ch.length > 3 ? 0.5 : 0.62;
          for (let i = 0; i < ch.length; i++) {
            const tg = i === 0 ? r.y * sh : T.a[i - 1] * 1.05, tx = r.x * (ch.length > 3 ? 0.3 : 0.4);
            T.a[i] = (T.a[i] || 0) + (tg - (T.a[i] || 0)) * (i === 0 ? 1 : k);
            T.x[i] = (T.x[i] || 0) + (tx - (T.x[i] || 0)) * k;
            ch[i].rotation.y = T.a[i]; ch[i].rotation.x = T.x[i];
          }
        }
      });
      if (RG.arms) {
        const l = parts.find(function (p) { return p.t === 'l'; }), s = l ? l.m.rotation.x : 0;
        RG.arms.forEach(function (n, i) { const b = bone(n); if (b) b.rotation.x = 0.25 + (i % 2 ? -s : s) * 0.15; });
      }
      if (RG.jaw) {
        const j = bone(RG.jaw); if (j) { const tg = act === 'eat' ? 0.18 + 0.12 * Math.sin(performance.now() * 0.006) : act === 'call' ? 0.34 + 0.05 * Math.sin(performance.now() * 0.02) : act === 'drink' ? 0.08 : 0.015; j.rotation.x += (tg - j.rotation.x) * Math.min(1, dt * 6); }
      }
    }
  };
  return { mesh: mesh, parts: parts, rig: rig };
}

/* ---------- species ---------- */
/* Tyrannosaurus rex, in model units of 0.22 m (the scale the app already uses for it).
   Proportions follow published skeletal reconstructions: hip height ~3.6 m, length ~12 m,
   skull ~1.4 m, a short S-shaped neck, tiny two-fingered arms and a tail about half the body length.
   Lips cover the teeth, as in the app's description. Colours are a reconstruction. */
export const TREX = {
  eye: { iris: 0xb8902c, ir: .82, pr: .26 }, eyeFwd: .5,
  res: 0.4, blend: 1.4, scale: 4.2, bump: 0.9,
  col: { b: { c: 0x5a4a32, cs: true, r: 0.8 }, v: { c: 0xb8a27a, r: 0.82 }, eye: { c: 0x1a1006, r: 0.12 }, claw: { c: 0x2a2219, r: 0.42 }, lip: { c: 0x6a5642, r: 0.7 } },
  ventral: 0xc2ad85, stripe: { c: 0x3a2e20, f: 0.55, a: 0.45 },
  bones: [
    ['root', null, [0, 16.2, 0]],
    ['chest', 'root', [0, 15.8, 7]],
    ['neck1', 'chest', [0, 17.6, 11.2]], ['neck2', 'neck1', [0, 19.8, 14.0]], ['head', 'neck2', [0, 20.9, 16.6]], ['jaw', 'head', [0, 20.1, 17.4]],
    ['tail1', 'root', [0, 17.4, -6]], ['tail2', 'tail1', [0, 16.9, -13]], ['tail3', 'tail2', [0, 15.7, -20]], ['tail4', 'tail3', [0, 14.2, -27]],
    ['thighL', 'root', [2.9, 15.6, -0.3]], ['shinL', 'thighL', [3.2, 9.4, 2.6]], ['footL', 'shinL', [3.1, 3.6, -1.0]], ['toeL', 'footL', [3.1, 0.85, 1.2]],
    ['armL', 'chest', [2.4, 13.6, 10.6]], ['farmL', 'armL', [2.9, 11.8, 11.6]]
  ],
  prims: [
    /* body */
    E([0, 16.9, -1.0], [3.3, 3.7, 6.4], 'root'),
    E([0, 17.2, -6.5], [2.8, 3.3, 4.6], 'tail1'),
    E([0, 15.6, 5.0], [3.9, 4.9, 6.6], 'chest'),
    E([0, 15.1, 9.3], [3.0, 3.9, 3.4], 'chest'),
    /* neck */
    C([0, 17.6, 11.0], [0, 19.8, 14.0], 2.9, 2.35, 'neck1'),
    C([0, 19.8, 14.0], [0, 20.8, 16.2], 2.35, 2.45, 'neck2'),
    /* head: braincase and cheeks, deep snout, lower jaw, brow bosses, eyes */
    E([0, 21.55, 18.2], [2.55, 2.75, 2.55], 'head'),
    E([0, 21.05, 20.25], [1.95, 2.35, 2.65], 'head'),
    E([0, 20.6, 22.25], [1.45, 1.8, 1.75], 'head'),
    E([0, 19.15, 19.9], [1.9, 1.25, 3.6], 'jaw', 'v'),
    E([0, 19.75, 21.8], [1.3, 0.6, 1.9], 'jaw', 'lip', 0.5),
    E([1.95, 20.3, 18.5], [0.85, 1.25, 1.7], 'head', 'b', 1.0, 1),
    E([1.25, 22.95, 19.7], [0.45, 0.42, 0.95], 'head', 'b', 0.6, 1),
    E([2.02, 21.9, 18.9], [0.42, 0.42, 0.42], 'head', 'eye', 0.15, 1),
    /* tail */
    C([0, 17.4, -6], [0, 16.9, -13], 3.4, 2.6, 'tail1'),
    C([0, 16.9, -13], [0, 15.7, -20], 2.6, 1.75, 'tail2'),
    C([0, 15.7, -20], [0, 14.2, -27], 1.75, 1.05, 'tail3'),
    C([0, 14.2, -27], [0, 12.8, -33], 1.05, 0.3, 'tail4'),
    /* legs: big thigh muscle, slender shin, long foot, three toes with claws */
    E([2.95, 13.9, 0.6], [1.7, 3.6, 2.8], 'thighL', 'b', 1.4, 1),
    C([2.9, 15.6, -0.3], [3.2, 9.4, 2.6], 1.9, 1.2, 'thighL', 'b', 1.2, 1),
    E([3.15, 7.4, 0.6], [1.05, 2.3, 1.35], 'shinL', 'b', 1.0, 1),
    C([3.2, 9.4, 2.6], [3.1, 3.6, -1.0], 1.15, 0.72, 'shinL', 'b', 0.9, 1),
    C([3.1, 3.6, -1.0], [3.1, 0.85, 1.2], 0.68, 0.6, 'footL', 'b', 0.7, 1),
    C([3.1, 0.8, 1.3], [3.1, 0.42, 4.3], 0.55, 0.3, 'toeL', 'b', 0.5, 1),
    C([3.1, 0.8, 1.3], [2.15, 0.42, 3.6], 0.45, 0.26, 'toeL', 'b', 0.5, 1),
    C([3.1, 0.8, 1.3], [4.05, 0.42, 3.6], 0.45, 0.26, 'toeL', 'b', 0.5, 1),
    C([3.1, 0.42, 4.3], [3.1, 0.2, 5.1], 0.3, 0.06, 'toeL', 'claw', 0.12, 1),
    C([2.15, 0.42, 3.6], [1.9, 0.2, 4.3], 0.26, 0.05, 'toeL', 'claw', 0.12, 1),
    C([4.05, 0.42, 3.6], [4.3, 0.2, 4.3], 0.26, 0.05, 'toeL', 'claw', 0.12, 1),
    /* arms */
    C([2.4, 13.6, 10.6], [2.9, 11.8, 11.6], 0.62, 0.48, 'armL', 'b', 0.6, 1),
    C([2.9, 11.8, 11.6], [2.95, 11.55, 13.0], 0.44, 0.33, 'farmL', 'b', 0.4, 1),
    C([2.95, 11.55, 13.0], [2.8, 11.1, 13.8], 0.2, 0.05, 'farmL', 'claw', 0.1, 1),
    C([2.95, 11.55, 13.0], [3.15, 11.2, 13.7], 0.2, 0.05, 'farmL', 'claw', 0.1, 1)
  ],
  parts: [
    { t: 'l', p: [2.9, 15.6, 0], ph: 0, chain: ['thighL', 'shinL', 'footL', 'toeL'] },
    { t: 'l', p: [-2.9, 15.6, 0], ph: Math.PI, chain: ['thighR', 'shinR', 'footR', 'toeR'] },
    { t: 'h', p: [0, 17.6, 11.2], chain: ['neck1', 'neck2', 'head'] },
    { t: 't', p: [0, 17.4, -6], chain: ['tail1', 'tail2', 'tail3', 'tail4'] }
  ],
  rig: { knee: 0.45, neck: [0.4, 0.3, 0.35], arms: ['armL', 'armR'], jaw: 'jaw' }
};
/* T. rex face: an upper eyelid and brow over each eye, the long lip line with darker lips, and nostrils at the snout tip
   (model units, 1 unit = 0.22 m) */
(function () {
  const lid = E([2.05, 22.3, 18.95], [0.55, 0.24, 0.6], 'head', 'b', 0.22, 1); lid.post = 1; TREX.prims.push(lid);
  const lin = (h) => [Math.pow((h >> 16 & 255) / 255, 2.2), Math.pow((h >> 8 & 255) / 255, 2.2), Math.pow((h & 255) / 255, 2.2)];
  const DK = lin(0x140e0a), LP = lin(0x3a2c20), NS = lin(0x0a0806);
  const mix = (c, v, t) => { c.r += (v[0] - c.r) * t; c.g += (v[1] - c.g) * t; c.b += (v[2] - c.b) * t; };
  TREX.paint = function (c, x, y, z, ny, k) {
    if (k !== 'b' && k !== 'v' && k !== 'lip') return;
    const ax = Math.abs(x);
    if (z > 17.4 && z < 23.9 && ax > 0.55) { const my = 20.15 - (z - 17.4) * 0.03 + Math.sin(z * 2.2) * 0.04, d = Math.abs(y - my); if (d < 0.1) mix(c, DK, 0.85); else if (d < 0.38) mix(c, LP, 0.45 * (1 - d / 0.38)); }
    if (z > 23.2) { const d = Math.hypot(ax - 0.62, y - 21.35, (z - 23.7) * 0.6); if (d < 0.26) mix(c, NS, 0.85 * (1 - d / 0.26)); }
  };
})();


/* ---------- specs written in metres ---------- */
export function scaleSpec(sp, k) {
  const v = function (a) { return a ? a.map(function (x) { return x * k; }) : a; };
  const out = Object.assign({}, sp, { u: k, res: (sp.res || 0.05) * k, blend: (sp.blend || 0.1) * k, fres: sp.fres ? sp.fres * k : undefined });
  out.bones = sp.bones.map(function (b) { return [b[0], b[1], v(b[2])]; });
  out.prims = sp.prims.map(function (q) { const r = Object.assign({}, q); if (q.c) r.c = v(q.c); if (q.a) r.a = v(q.a); if (q.z) r.z = v(q.z); if (q.t === 'e') r.r = v(q.r); if (q.ra !== undefined) { r.ra = q.ra * k; r.rb = q.rb * k; } if (q.bl !== undefined) r.bl = q.bl * k; return r; });
  out.parts = sp.parts.map(function (p) { return Object.assign({}, p, { p: v(p.p) }); });
  if (sp.rig) { out.rig = Object.assign({}, sp.rig); if (sp.rig.knee) out.rig.knee = sp.rig.knee / k; }
  return out;
}
