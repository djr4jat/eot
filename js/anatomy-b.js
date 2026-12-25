/* Body plans for the second batch of animals, measured in metres: fish and sharks, sea reptiles and whales,
   sprawling reptiles and amphibians, birds and pterosaurs, and arthropods. Like anatomy.js, each template turns a few
   published measurements into bones, body shapes and animation parts. Fins, wings, legs of insects and other thin
   parts use colour keys that buildCreature meshes on a finer grid ('fin', 'wing', 'mem', 'leg'). */
import { E, C } from './creature.js';

export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const nrm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const rad = (d) => d * Math.PI / 180;
const X = (p, x) => [x, p[1], p[2]];
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lin = (hex) => [Math.pow((hex >> 16 & 255) / 255, 2.2), Math.pow((hex >> 8 & 255) / 255, 2.2), Math.pow((hex & 255) / 255, 2.2)];
export const tint = function (c, hex, t) { const v = lin(hex); c.r += (v[0] - c.r) * t; c.g += (v[1] - c.g) * t; c.b += (v[2] - c.b) * t; };
const EYE = { c: 0x14100c, r: .1 };

/* a flat fin or wing panel from root a to tip b: chord = width at the root, th = half thickness, n = the direction the
   flat faces. Two overlapping ellipsoids give a panel that is broad at the root and narrows to the tip. */
export function fin(P, a, b, chord, th, bone, k, n, m, tipW) {
  const d = sub(b, a), L = len(d), dn = nrm(d), w = nrm(cross(n, dn)), tw = tipW === undefined ? .45 : tipW;
  const e1 = E(mix(a, b, .34), [chord * .5, th, L * .38], bone, k, th * 1.5, m, dn), e2 = E(mix(a, b, .7), [chord * .5 * tw, th * .9, L * .32], bone, k, th * 1.5, m, dn);
  e1.w = w; e2.w = w; P.push(e1, e2);
}
/* a straight rod (spine, antenna, leg segment) from a to b */
const rod = (P, a, b, ra, rb, bone, k, m) => P.push(C(a, b, ra, rb, bone, k, Math.min(ra, rb) * .6, m));

/* ---------- fish, sharks, sea reptiles and whales ----------
   L body length snout to tail stalk (the tail fin is extra), W, D greatest half-width and half-depth, mx where the body
   is thickest (0 snout … 1 tail stalk), nb blunt snout (0 pointed … 1 blunt), ped tail-stalk size relative to the body,
   caudal { type 'fork' | 'het' (shark) | 'lun' (crescent) | 'round' | 'fluke' (whale) | 'mosa' (mosasaur) | 'eel', h, c },
   dorsal / anal lists of [t, height, chord, sweep], pec [t, span, chord, droop, back] (paddling fins, animated),
   pel [t, span, chord] (still fins), flip lists of [t, span, chord, back, animated] for flippers, rost [length, radius],
   eye [t, radius], headPart: the head turns (sea reptiles, whales), tb: tail bone positions. */
export function swimmer(o) {
  const L = o.L, W = o.W, D = o.D, mx = o.mx || .35, nb = o.nb || 0, ped = o.ped === undefined ? .16 : o.ped, P = [], parts = [];
  const zA = (t) => L / 2 - t * L;
  const g = (t) => g0(t) * (o.neck ? 1 - o.neck[1] * Math.exp(-Math.pow((t - o.neck[0]) / (o.neck[2] || .05), 2)) : 1);
  const g0 = (t) => {
    if (t < mx) { const u = (mx - t) / mx; return Math.pow(Math.max(0, 1 - Math.pow(u, 2 + 4 * nb)), .5); }
    const u = (t - mx) / (1 - mx); return ped + (1 - ped) * (1 + Math.cos(Math.PI * Math.min(1, u))) / 2;
  };
  const yc = (t) => (o.dy || 0) + (o.hump || 0) * D * Math.sin(Math.PI * t) - (o.sag || 0) * D * Math.sin(Math.PI * Math.min(1, t * 1.6));
  const tb = o.tb || [.52, .7, .86], th = o.headT || .2;
  const boneAt = (t) => t < th ? 'head' : t < tb[0] ? 'root' : t < tb[1] ? 'tail1' : t < tb[2] ? 'tail2' : tb.length > 3 && t >= tb[3] ? 'tail4' : 'tail3';
  const B = [['root', null, [0, yc(.4), zA(.4)]], ['head', 'root', [0, yc(th), zA(th)]], ['tail1', 'root', [0, yc(tb[0]), zA(tb[0])]], ['tail2', 'tail1', [0, yc(tb[1]), zA(tb[1])]], ['tail3', 'tail2', [0, yc(tb[2]), zA(tb[2])]]];
  if (tb.length > 3) B.push(['tail4', 'tail3', [0, yc(tb[3]), zA(tb[3])]]);
  /* body: overlapping elliptical sections from snout to tail stalk */
  const n = o.ns || 20, bl = Math.min(W, D) * .5, res = o.res || Math.max(.0025, Math.min(W, D) * .15);
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n, s = Math.max(.04, g(t));
    P.push(E([0, yc(t) + (o.keel || 0) * D * s * (t - .5), zA(t)], [W * s, D * s * (1 + (o.deepTail || 0) * Math.max(0, t - .6)), L / n * 1.5], boneAt(t), 'b', bl));
  }
  P.push(E([0, yc(.02), zA(.025)], [W * g(.06) * .9, D * g(.06) * .9, L * .03], 'head', 'b', bl * .6));
  /* the tail fin starts at the tail stalk */
  const zt = zA(1), yt = yc(1), cf = o.caudal || { type: 'fork', h: D * 1.2, c: D * .5 }, ch = cf.h, cc = cf.c, ft = cf.th || Math.max(res * .6, D * .03), NX = [1, 0, 0], tl = tb.length > 3 ? 'tail4' : 'tail3';
  const base = [0, yt, zt + L * .01];
  if (cf.type === 'fork') { fin(P, base, [0, yt + ch, zt - ch * .75], cc, ft, tl, 'fin', NX, 0, .4); fin(P, base, [0, yt - ch, zt - ch * .75], cc, ft, tl, 'fin', NX, 0, .4); }
  else if (cf.type === 'het') { fin(P, base, [0, yt + ch * 1.05, zt - ch * 1.05], cc * 1.05, ft, tl, 'fin', NX, 0, .3); fin(P, base, [0, yt - ch * .6, zt - ch * .45], cc * .75, ft, tl, 'fin', NX, 0, .45); }
  else if (cf.type === 'lun') { fin(P, base, [0, yt + ch, zt - ch * .5], cc, ft, tl, 'fin', NX, 0, .3); fin(P, base, [0, yt - ch, zt - ch * .5], cc, ft, tl, 'fin', NX, 0, .3); }
  else if (cf.type === 'mosa') { fin(P, base, [0, yt - ch, zt - ch * .55], cc, ft, tl, 'fin', NX, 0, .4); fin(P, base, [0, yt + ch * .45, zt - ch * .5], cc * .7, ft, tl, 'fin', NX, 0, .5); }
  else if (cf.type === 'round') { fin(P, add(base, [0, 0, L * .08]), [0, yt, zt - ch * 1.3], cc, ft, tl, 'fin', NX, 0, .25); }
  else if (cf.type === 'fluke') { [-1, 1].forEach(function (s) { fin(P, base, [s * ch, yt, zt - ch * .45], cc, ft, tl, 'fin', [0, 1, 0], 0, .35); }); }
  else if (cf.type === 'eel') { fin(P, add(base, [0, ch * .15, L * .12]), [0, yt + ch * .1, zt - ch * 1.3], cc * .8, ft, tl, 'fin', NX, 0, .2); fin(P, add(base, [0, -ch * .15, L * .12]), [0, yt - ch * .15, zt - ch * 1.2], cc * .8, ft, tl, 'fin', NX, 0, .2); }
  /* fins along the back and belly */
  const topY = (t) => yc(t) + D * g(t), botY = (t) => yc(t) - D * g(t);
  (o.dorsal || []).forEach(function (f) { const t = f[0], a = [0, topY(t) - D * g(t) * .2, zA(t)]; fin(P, a, add(a, [0, f[1], -f[1] * (f[3] === undefined ? .6 : f[3])]), f[2], ft, boneAt(t), 'fin', NX, 0, f[4] === undefined ? .35 : f[4]); });
  (o.anal || []).forEach(function (f) { const t = f[0], a = [0, botY(t) + D * g(t) * .2, zA(t)]; fin(P, a, add(a, [0, -f[1], -f[1] * (f[3] === undefined ? .6 : f[3])]), f[2], ft, boneAt(t), 'fin', NX, 0, .4); });
  /* paired fins: pectorals paddle (animated as 'w' parts); pelvics and extra flippers stay still unless marked */
  const paired = function (f, nm, anim, k, thk) {
    const t = f[0], s = g(t), root = [W * s * .75, yc(t) - D * s * .45, zA(t)], droop = rad(f[3] === undefined ? 30 : f[3]), back = f[4] === undefined ? .7 : f[4];
    const tip = add(root, [f[1] * Math.cos(droop), -f[1] * Math.sin(droop), -f[1] * back]), nn = nrm(cross(nrm(sub(tip, root)), [0, 0, 1]));
    if (anim) B.push([nm + 'L', boneAt(t), root]);
    fin(P, root, tip, f[2], Math.max(ft, f[2] * (thk || .06)), anim ? nm + 'L' : boneAt(t), k || 'fin', [nn[0], Math.abs(nn[1]), nn[2]], 1, f[5] === undefined ? .45 : f[5]);
    if (anim) parts.push({ t: 'w', p: root, ph: 1, chain: [nm + 'L'] }, { t: 'w', p: X(root, -root[0]), ph: -1, chain: [nm + 'R'] });
  };
  if (o.pec) paired(o.pec, 'pec', true);
  if (o.pel) paired(o.pel, 'pel', false);
  (o.flip || []).forEach(function (f, i) { paired([f[0], f[1], f[2], f[3] === undefined ? 25 : f[3], f[4] === undefined ? .6 : f[4], .5], 'flip' + i, f[5] !== false, o.flipKey || 'fin', .12); });
  /* snout extension, eyes */
  if (o.rost) P.push(C([0, yc(.03) + (o.rostY || 0) * D, zA(.03)], [0, yc(0) + (o.rostY || 0) * D, zA(0) + o.rost[0]], o.rost[1], o.rost[1] * .35, 'head', 'b', o.rost[1] * .5));
  const et = o.eye ? o.eye[0] : .08, er = o.eye ? o.eye[1] : D * .12, es = g(et);
  P.push(E([W * es * .82, yc(et) + D * es * (o.eyeUp === undefined ? .25 : o.eyeUp), zA(et)], [er, er, er], 'head', 'eye', er * .3, 1));
  parts.push({ t: 't', p: B[2][2], chain: tb.length > 3 ? ['tail1', 'tail2', 'tail3', 'tail4'] : ['tail1', 'tail2', 'tail3'] });
  if (o.headPart) parts.push({ t: 'h', p: B[1][2], chain: ['head'] });
  /* mouth line and gill slits are painted */
  const mouthT = o.mouth === undefined ? .1 : o.mouth, mouthY = o.mouthY === undefined ? -.25 : o.mouthY;
  const zm = zA(mouthT), K = { zA: zA, g: g, yc: yc, W: W, D: D, L: L, topY: topY, botY: botY };
  const paint0 = function (c, x, y, z, ny, k) {
    if (k === 'b' || k === 'v') {
      if (mouthT > 0 && z > zm) { const t = (L / 2 - z) / L, my = yc(t) + D * g(t) * mouthY + (z - zm) * (o.mouthTilt || 0); if (Math.abs(y - my) < D * g(t) * .05) tint(c, 0x1a1210, .85); }
      if (o.gills) { const t0 = mouthT + .04; for (let i = 0; i < o.gills; i++) { const zg = zA(t0 + i * .022); if (Math.abs(z - zg) < L * .0035 && Math.abs(y - yc(t0)) < D * .45 && Math.abs(x) > W * .4) tint(c, 0x2a2622, .5); } }
    }
    if (o.paint) o.paint(c, x, y, z, ny, k, K);
  };
  const col = Object.assign({ eye: EYE, fin: { c: o.col.b.c !== undefined ? o.col.b.c : o.col.b, r: .6 } }, o.col);
  const S = { res: res, fres: o.fres, blend: bl, bones: B, prims: P, parts: parts, rig: { neck: [.6] }, col: col, ventral: o.ventral, stripe: o.stripe, paint: paint0, eyeFwd: o.eyeFwd === undefined ? .2 : o.eyeFwd,
    eye: Object.assign({ iris: 0xb89a50, ir: .95, pr: .45 }, o.eyeP),
    kind: o.kind === undefined ? 0 : o.kind, feat: o.feat || D * .08, bump: o.bump === undefined ? .4 : o.bump };
  if (o.extra) o.extra(S, K);
  return S;
}

/* ---------- sprawling four-legged animals (crocodiles, early tetrapods, Dimetrodon, salamander-like amphibians) ----------
   L shoulder to hip, bw/bd body half-width/half-depth, ul/ll upper/lower limb length, lr limb radius, spread how far the
   upper limbs reach out sideways (deg below horizontal: 15 belly-low … 60 semi-erect), hl head length, hw/hh head half-width/depth,
   sn snout share of the head, snw snout half-width relative to the head, tl tail length, tr tail half-width, tH tail depth ratio,
   finLimbs: paddle-like limbs (Tiktaalik), tailFin: fin along the tail. Origin on the ground. */
export function sprawler(o) {
  const L = o.L, bw = o.bw, bd = o.bd, ul = o.ul, ll = o.ll, lr = o.lr, sp = rad(o.spread || 25), P = [], B = [], parts = [];
  const zs = L / 2, zh = -L / 2, fy = lr * .5, yb = fy + ll + ul * Math.sin(sp) + bd * .25;
  B.push(['root', null, [0, yb, 0]], ['chest', 'root', [0, yb, zs]]);
  /* trunk */
  const n = 8;
  for (let i = 0; i < n; i++) { const t = i / (n - 1), z = zh - L * .08 + t * (L * 1.16), s = .82 + .18 * Math.sin(Math.PI * Math.min(1, t * 1.1)); P.push(E([0, yb + (o.arch || 0) * bd * Math.sin(Math.PI * t), z], [bw * s, bd * s, L * .1], t > .62 ? 'chest' : 'root', 'b', bd * .5)); }
  /* neck and head */
  const nb = [0, yb + bd * .1, zs + L * .12], ne = add(nb, [0, o.nup || 0, o.nl || bd * .9]), hd = nrm([0, -Math.sin(rad(o.ha || 4)), Math.cos(rad(o.ha || 4))]), hu = nrm(cross(hd, [1, 0, 0]));
  B.push(['neck1', 'chest', nb], ['head', 'neck1', ne], ['jaw', 'head', add(ne, [0, -o.hh * .3, 0])]);
  P.push(E(mix(nb, ne, .5), [bw * .62, bd * .72, len(sub(ne, nb)) * .7], 'neck1', 'b', bd * .4, 0, sub(ne, nb)));
  const hl = o.hl, cl = hl * (1 - (o.sn || .6)), ml = hl * (o.sn || .6), hb = o.hh * .25;
  const hc = add(ne, mul(hd, cl * .5)), mc = add(add(ne, mul(hd, cl * .9 + ml * .5)), mul(hu, -o.hh * .15)), tip = add(add(ne, mul(hd, cl * .9 + ml)), mul(hu, -o.hh * .18));
  P.push(E(hc, [o.hw, o.hh, cl * .6], 'head', 'b', hb, 0, hd));
  P.push(E(mc, [o.hw * (o.snw || .45), o.hh * (o.snh || .5), ml * .55], 'head', 'b', hb, 0, hd));
  P.push(E(add(add(ne, mul(hd, cl * .6 + ml * .45)), mul(hu, -o.hh * .62)), [o.hw * (o.snw || .45) * .95, o.hh * .22, (cl + ml) * .5], 'jaw', 'v', hb, 0, hd));
  const eye = add(add(hc, mul(hd, cl * .25)), add(mul(hu, o.hh * (o.eyeUp || .6)), [o.hw * (o.eyeOut || .62), 0, 0])), er = o.er || o.hh * .2;
  P.push(E(eye, [er, er, er], 'head', 'eye', er * .3, 1)); P.push(E(add(eye, add(mul(hu, er * .6), [er * .1, 0, 0])), [er * 1.25, er * .6, er * 1.3], 'head', 'b', er * .3, 1));
  if (o.teeth) for (let i = 0; i < o.teeth; i++) { const t = .12 + i / o.teeth * .8, p = add(mix(add(ne, mul(hd, cl * .9)), tip, t), mul(hu, -o.hh * .34)), w = o.hw * (o.snw || .45) * (1 - t * .45) * .92; P.push(C(add(p, [w, o.hh * .06, 0]), add(p, [w * 1.02, -o.hh * (.12 + (i % 3 === 0 ? .08 : 0)), 0]), o.hh * .035, o.hh * .008, 'head', 'tooth', o.hh * .01, 1)); }
  if (o.eyeBump) P.push(E(add(eye, [-er * .3, -er * .4, 0]), [er * 1.5, er * 1.2, er * 1.6], 'head', 'b', er * .5, 1));
  if (o.nostrilBump) P.push(E(add(tip, mul(hu, o.hh * .35)), [o.hw * .25, o.hh * .22, o.hh * .3], 'head', 'b', o.hh * .1));
  /* limbs: upper limb out to the side and down, lower limb to the ground, flat hand or foot */
  const limb = function (root, fore) {
    const nm = fore ? ['armL', 'farmL', 'handL'] : ['thighL', 'shinL', 'footL'], pb = fore ? 'chest' : 'root';
    const el = add(root, [ul * Math.cos(sp), -ul * Math.sin(sp), fore ? -ul * .15 : ul * .2]), wr = [el[0] + ll * .12, fy, el[2] + (fore ? ll * .1 : -ll * .15)];
    B.push([nm[0], pb, root], [nm[1], nm[0], el], [nm[2], nm[1], wr]);
    if (o.finLimbs) { fin(P, root, add(wr, [0, ll * .5, 0]), lr * 3.2, lr * .45, nm[1], 'b', nrm([0, 1, .2]), 1, .7); P.push(C(root, el, lr * 1.2, lr, nm[0], 'b', lr * .6, 1)); }
    else {
      P.push(C(root, el, lr * (fore ? 1.25 : 1.45), lr, nm[0], 'b', lr * .6, 1), C(el, wr, lr * .95, lr * .7, nm[1], 'b', lr * .5, 1));
      const fl = o.fl || ll * .55, fd = fore ? nrm([.25, 0, 1]) : nrm([.35, 0, .9]);
      P.push(E(add(wr, add(mul(fd, fl * .35), [0, -lr * .1, 0])), [lr * 1.1, lr * .45, fl * .45], nm[2], 'b', lr * .4, 1, fd));
      const toes = o.toes || 4;
      for (let i = 0; i < toes; i++) { const a = rad(-35 + 70 * i / Math.max(1, toes - 1)), td = nrm([Math.sin(a) + fd[0], 0, Math.cos(a) * fd[2]]), tb0 = add(wr, add(mul(fd, fl * .55), [0, -lr * .2, 0])); P.push(C(tb0, add(tb0, mul(td, fl * .55)), lr * .28, lr * .16, nm[2], 'b', lr * .2, 1)); }
    }
    return nm;
  };
  const sh = [bw * .78, yb - bd * .3, zs], hp = [bw * .78, yb - bd * .25, zh];
  const fn = limb(sh, true), hn = limb(hp, false), FX = [0, .5, -.3], LV = [0, -.25, -.1];
  parts.push({ t: 'l', p: sh, ph: 0, chain: fn, fx: FX, lv: LV }, { t: 'l', p: X(sh, -sh[0]), ph: Math.PI, chain: fn.map(function (s) { return s.replace(/L$/, 'R'); }), fx: FX, lv: LV });
  parts.push({ t: 'l', p: hp, ph: Math.PI, chain: hn, fx: FX, lv: LV }, { t: 'l', p: X(hp, -hp[0]), ph: 0, chain: hn.map(function (s) { return s.replace(/L$/, 'R'); }), fx: FX, lv: LV });
  /* tail: four bones, deep and narrow for swimmers */
  const tl = o.tl, tr = o.tr, tH = o.tH || 1.2, tdrop = o.tdrop || .15, pts = [];
  for (let i = 0; i <= 4; i++) { const t = i / 4; pts.push([0, yb - bd * .05 - tdrop * tl * t * t, zh - L * .05 - tl * t]); }
  ['tail1', 'tail2', 'tail3', 'tail4'].forEach(function (nm, i) { B.push([nm, i ? 'tail' + i : 'root', pts[i]]); });
  for (let i = 0; i < 8; i++) { const t = (i + .5) / 8, s = 1 - t * .9, p = mix(pts[0], pts[4], t); p[1] = yb - bd * .05 - tdrop * tl * t * t; P.push(E(p, [tr * s, tr * s * tH, tl / 8 * .85], ['tail1', 'tail2', 'tail3', 'tail4'][Math.min(3, Math.floor(t * 4))], 'b', tr * .4)); }
  if (o.tailFin) [1, -1].forEach(function (s) { fin(P, add(pts[1], [0, s * tr * tH * .6, 0]), add(pts[4], [0, s * tr * .4, -tl * .05]), tr * 1.3, Math.max(tr * .08, o.res || 0), 'tail3', 'fin', [1, 0, 0], 0, .5); });
  parts.push({ t: 'h', p: nb, chain: ['neck1', 'head'] }, { t: 't', p: pts[0], chain: ['tail1', 'tail2', 'tail3', 'tail4'] });
  const K = { yb: yb, zs: zs, zh: zh, ne: ne, hd: hd, hu: hu, hc: hc, tip: tip, pts: pts, bw: bw, bd: bd, nb: nb };
  const S = { res: o.res || Math.max(.004, bd * .12), fres: o.fres, blend: bd * .35, bones: B, prims: P, parts: parts,
    rig: { knee: o.knee || .6 / Math.max(.1, ll), neck: [.5, .5], jaw: 'jaw' }, col: Object.assign({ eye: EYE, fin: o.col.b, tooth: { c: 0xe0d6bc, r: .35 } }, o.col), eye: Object.assign({ iris: 0x8a7a30, ir: .85, pr: .38, pupil: 0 }, o.eyeP), eyeFwd: o.eyeFwd === undefined ? .35 : o.eyeFwd, eyeUp: .25, ventral: o.ventral, stripe: o.stripe, paint: function (c, x, y, z, ny, k, nx, nz) {
      if (k === 'b' || k === 'v') { const r = [x - ne[0], y - ne[1], z - ne[2]], f = r[0] * hd[0] + r[1] * hd[1] + r[2] * hd[2], u = r[0] * hu[0] + r[1] * hu[1] + r[2] * hu[2];
        if (f > cl * .35 && f < cl * .9 + ml) { const um = -o.hh * .4 + o.hh * .1 * sm(cl * .9, cl * .35, f) + Math.sin(f / o.hh * 9) * o.hh * .02, du = Math.abs(u - um); if (du < o.hh * .025 && Math.abs(x) > o.hw * .05) tint(c, 0x0c0a08, .85); } }
      if (o.paint) o.paint(c, x, y, z, ny, k, K); },
    kind: o.kind === undefined ? 0 : o.kind, feat: o.feat || bd * .15, bump: o.bump === undefined ? .7 : o.bump };
  if (o.extra) o.extra(S, K);
  return S;
}

/* ---------- birds and pterosaurs ----------
   bl/bh/bw body half-length/depth/width, nl neck length, na neck angle, hr head radius, beak [length, depth], span one wing's
   length from the shoulder, chord wing width, membrane: a skin wing joined to the hind leg (pterosaurs), crest [length, height],
   tailL tail length, tail 'fan' (birds) | 'vane' (Rhamphorhynchus) | 'feather' (Archaeopteryx: feathers along a long bony tail).
   The body is centred at the origin, as for the old flying models. */
export function flyer(o) {
  const P = [], parts = [], bl = o.bl, bh = o.bh, bw = o.bw, B = [['root', null, [0, 0, 0]]];
  P.push(E([0, 0, 0], [bw, bh, bl], 'root', 'b', bh * .4), E([0, -bh * .15, bl * .45], [bw * .95, bh * .9, bl * .55], 'root', 'b', bh * .4));
  /* neck and head */
  const nb = [0, bh * .5, bl * .75], na = rad(o.na === undefined ? 35 : o.na), ne = add(nb, [0, o.nl * Math.sin(na), o.nl * Math.cos(na)]), hr = o.hr;
  B.push(['neck1', 'root', nb], ['head', 'neck1', ne]);
  P.push(C(nb, ne, o.nr || hr * .7, (o.nr || hr * .7) * .8, 'neck1', 'b', hr * .4));
  const hc = add(ne, [0, hr * .3, hr * .4]);
  P.push(E(hc, [hr * .85, hr * .9, hr * 1.1], 'head', 'b', hr * .3));
  const bk = o.beak, bt = add(hc, [0, -hr * .2 - (o.beakDown || 0) * bk[0], hr * .8 + bk[0]]);
  P.push(C(add(hc, [0, -hr * .05, hr * .7]), bt, bk[1], bk[1] * .12, 'head', o.toothy ? 'b' : 'beak', bk[1] * .4));
  if (o.toothy) P.push(C(add(hc, [0, -hr * .45, hr * .6]), add(bt, [0, -bk[1] * .4, -bk[0] * .05]), bk[1] * .6, bk[1] * .1, 'head', 'b', bk[1] * .3));
  const fe = add(hc, [hr * .62, hr * .25, hr * .3]); P.push(E(fe, [hr * .22, hr * .22, hr * .22], 'head', 'eye', hr * .05, 1), E(add(fe, [hr * .03, hr * .14, 0]), [hr * .26, hr * .12, hr * .27], 'head', 'b', hr * .06, 1));
  if (o.crest) { const cb = add(hc, [0, hr * .3, -hr * .3]); fin(P, cb, add(cb, [0, o.crest[1], -o.crest[0]]), o.crest[1] * .8, hr * .12, 'head', 'crest', [1, 0, 0], 0, .4); }
  /* wings */
  const shy = bh * .45, root = [bw * .7, shy, bl * .3], span = o.span, ch = o.chord, res = o.res || Math.max(.004, bh * .14), fres = o.fres || Math.max(res * .5, span * .012), mt = Math.max(ch * .025, fres * .8);
  B.push(['wingL', 'root', root]);
  if (o.membrane) {
    /* arm bones and the long fourth finger along the leading edge, skin stretched back to the hip */
    const el = add(root, [span * .22, span * .02, span * .02]), wr = add(root, [span * .42, span * .03, -span * .01]), tipP = add(root, [span, 0, -span * .14]);
    rod(P, root, el, ch * .07, ch * .055, 'wingL', 'b', 1); rod(P, el, wr, ch * .05, ch * .04, 'wingL', 'b', 1); rod(P, wr, tipP, ch * .035, ch * .012, 'wingL', 'b', 1);
    const m1 = E(add(root, [span * .24, -ch * .02, -ch * .4]), [span * .25, mt, ch * .55], 'wingL', 'mem', mt, 1), m2 = E(add(root, [span * .58, -ch * .02, -ch * .32]), [span * .3, mt, ch * .38], 'wingL', 'mem', mt, 1), m3 = E(add(root, [span * .86, -ch * .015, -ch * .22]), [span * .16, mt * .9, ch * .16], 'wingL', 'mem', mt, 1);
    [m1, m2, m3].forEach(function (m) { m.d = [0, 0, 1]; m.w = [1, 0, 0]; m.r = [m.r[0], m.r[1], m.r[2]]; P.push(m); });
  } else {
    /* arm feathers (secondaries) and the long hand feathers (primaries), swept back */
    const mid = add(root, [span * .45, 0, -ch * .1]), tipP = add(root, [span, -span * .02, -ch * .55]);
    fin(P, add(root, [0, 0, -ch * .1]), add(mid, [0, 0, -ch * .2]), ch * 1.1, ch * .05, 'wingL', 'wing', [0, 1, 0], 1, .9);
    fin(P, add(mid, [0, 0, -ch * .15]), tipP, ch * .95, ch * .04, 'wingL', 'wing', [0, 1, 0], 1, .45);
    P.push(C(root, mid, ch * .12, ch * .07, 'wingL', 'wing', ch * .05, 1));
    if (o.claws) P.push(C(add(mid, [0, 0, ch * .1]), add(mid, [span * .05, 0, ch * .35]), ch * .03, ch * .01, 'wingL', 'claw', ch * .01, 1));
  }
  parts.push({ t: 'w', p: root, ph: 1, chain: ['wingL'] }, { t: 'w', p: X(root, -root[0]), ph: -1, chain: ['wingR'] });
  /* legs tucked under (they show when perched) */
  const hip = [bw * .45, -bh * .4, -bl * .15], kn = add(hip, [0, -o.leg * .45, o.leg * .1]), ft = add(kn, [0, -o.leg * .55, -o.leg * .05]);
  B.push(['thighL', 'root', hip]);
  P.push(C(hip, kn, o.leg * .1, o.leg * .07, 'thighL', 'b', o.leg * .05, 1), C(kn, ft, o.leg * .05, o.leg * .04, 'thighL', 'leg', o.leg * .03, 1));
  [-.5, 0, .5].forEach(function (a) { P.push(C(ft, add(ft, [Math.sin(a) * o.leg * .25, -o.leg * .03, Math.cos(a) * o.leg * .28]), o.leg * .035, o.leg * .02, 'thighL', 'leg', o.leg * .02, 1)); });
  /* tail */
  const tb = [0, bh * .1, -bl * .85]; B.push(['tail1', 'root', tb]);
  if (o.tail === 'fan') fin(P, tb, add(tb, [0, -o.tailL * .1, -o.tailL]), o.tailL * .55, Math.max(ch * .035, o.res || 0), 'tail1', 'wing', [0, 1, 0], 0, 1.1);
  else {
    const te = add(tb, [0, 0, -o.tailL]); P.push(C(tb, te, bh * .3, bh * .06, 'tail1', 'b', bh * .1));
    if (o.tail === 'vane') { const vc = add(te, [0, 0, o.tailL * .02]); const v = E(vc, [o.tailL * .09, o.tailL * .012, o.tailL * .07], 'tail1', 'mem', o.tailL * .01); v.d = [0, 1, 0]; v.w = [0, 0, 1]; v.r = [o.tailL * .07, o.tailL * .012, o.tailL * .1]; v.d = [0, 1, 0]; P.push(v); }
    if (o.tail === 'feather') [1, -1].forEach(function (s) { fin(P, add(tb, [0, 0, -o.tailL * .15]), add(te, [s * o.tailL * .12, 0, -o.tailL * .08]), o.tailL * .3, ch * .035, 'tail1', 'wing', [0, 1, 0], 0, .6); });
  }
  parts.push({ t: 'h', p: nb, chain: ['neck1', 'head'] }, { t: 't', p: tb, chain: ['tail1'] });
  const S = { res: res, fres: fres, blend: bh * .3, bones: B, prims: P, parts: parts, rig: { neck: [.5, .5] },
    col: Object.assign({ eye: EYE, beak: { c: 0xd8a030, r: .4 }, leg: { c: 0x8a6a3a, r: .5 }, claw: { c: 0x2a2219, r: .4 }, wing: o.col.b, mem: o.col.b, crest: o.col.b }, o.col), ventral: o.ventral,
    paint: o.paint, eye: Object.assign({ iris: 0x4a3018, ir: .9, pr: .42 }, o.eyeP), eyeFwd: .3, kind: o.kind === undefined ? 4 : o.kind, feat: o.feat || bh * .25, bump: o.bump === undefined ? .4 : o.bump };
  if (o.extra) o.extra(S, { hc: hc, hr: hr, root: root, tb: tb });
  return S;
}

/* ---------- segmented bodies (arthropods and Cambrian animals) ----------
   segs: list of [z, half-width, half-height, y, bone] body sections from front to back. Builds the sections and returns
   a template the species finishes with legs, wings, spines and eyes. Origin on the ground for crawlers, at the body for swimmers. */
export function segmented(o) {
  const P = [], B = [['root', null, [0, o.y0 || 0, 0]]], parts = [];
  (o.bones || []).forEach(function (b) { B.push(b); });
  o.segs.forEach(function (s, i) {
    const nx = o.segs[i + 1], dz = nx ? Math.abs(s[0] - nx[0]) : i ? Math.abs(s[0] - o.segs[i - 1][0]) : s[1] * 1.2;
    P.push(E([0, s[3], s[0]], [s[1], s[2], dz * (o.overlap || .75)], s[4] || 'root', s[5] || 'b', o.segBlend === undefined ? Math.min(s[1], s[2]) * .25 : o.segBlend));
  });
  const S = { res: o.res, fres: o.fres, blend: o.blend || o.res * 2, bones: B, prims: P, parts: parts, rig: { neck: [.5] }, col: Object.assign({ eye: EYE, leg: o.col.b, wing: { c: 0xd8e0e0, r: .2 } }, o.col),
    ventral: o.ventral, paint: o.paint, eye: o.eye === undefined ? false : o.eye, kind: o.kind === undefined ? 3 : o.kind, feat: o.feat || o.res * 3, bump: o.bump === undefined ? .3 : o.bump };
  return S;
}
/* a jointed leg: from the body side out and down to the ground, three segments; returns the foot */
export function jointLeg(P, root, reach, h, r, bone, k, m, fwd) {
  const f = fwd || 0, kn = add(root, [reach * .45, h * .35, f * .3]), an = add(root, [reach * .85, -h * .5, f * .7]), ft = add(root, [reach, -h, f]);
  P.push(C(root, kn, r, r * .85, bone, k || 'leg', r * .4, m), C(kn, an, r * .8, r * .6, bone, k || 'leg', r * .3, m), C(an, ft, r * .55, r * .3, bone, k || 'leg', r * .2, m));
  return ft;
}
