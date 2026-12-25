/* Anatomical body plans for Earth Over Time, measured in metres.
   Each template builds a full creature description (bones, muscle and bone shapes, animation parts) from a
   few measurements, the way a palaeoartist works from a skeletal diagram: limb segments meet at real joints
   (shoulder, elbow, wrist, fetlock; hip, knee, hock), big muscles sit on the upper limbs, skulls have a
   braincase, snout, jaw, cheeks, eyes and ears. Species are listed at the end of the file.
   Proportions follow published skeletal reconstructions; colours and patterns are reconstructions. */
import { E, C } from './creature.js';

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const nrm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rad = (d) => d * Math.PI / 180;
const X = (p, x) => [x, p[1], p[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const tint = function (c, hex, t) { if (t <= 0) return; const r = Math.pow((hex >> 16 & 255) / 255, 2.2), g = Math.pow((hex >> 8 & 255) / 255, 2.2), b = Math.pow((hex & 255) / 255, 2.2); c.r += (r - c.r) * t; c.g += (g - c.g) * t; c.b += (b - c.b) * t; };
/* an upper eyelid and brow over an eyeball (centre e, radius r), tilted to follow the gaze */
const lid = (P, e, r, bone, up, out) => { P.push(E(add(e, add(mul(up, r * .8), [r * (out || 0) - r * .12, 0, 0])), [r * 1.05, r * .5, r * 1.1], bone, 'b', r * .6, 0)); };
/* an ellipsoid stretched along the segment a→b (a muscle or bone shaft): r = [width, depth] */
const seg = (a, b, w, dp, bone, k, bl, m) => E(mix(a, b, .5), [w, dp, len(sub(b, a)) * .5 + Math.min(w, dp) * .4], bone, k, bl, m, sub(b, a));
const FX_FORE = [-0.1, -0.35, 1.1, 0.35], FX_HIND = [-0.25, 0.75, -1.0, 0.45], LV0 = [0, 0, 0, 0];

/* height of the back (the top of the midline body shapes) at position z: used to seat plates, spikes, sails and studs */
export function topAt(S, z, bones) {
  const ok = bones || { root: 1, chest: 1, tail1: 1, tail2: 1, tail3: 1, neck1: 1, neck2: 1 };
  let best = -1e9;
  S.prims.forEach(function (q) {
    if (!ok[q.b] || q.k !== 'b' && q.k !== 'v') return;
    if (q.t === 'e' && !q.d) { const u = (z - q.c[2]) / q.r[2], v = q.c[0] / q.r[0], s = 1 - u * u - v * v; if (s > 0) best = Math.max(best, q.c[1] + q.r[1] * Math.sqrt(s)); }
    else if (q.t === 'c') { const dz = q.z[2] - q.a[2]; if (Math.abs(dz) < 1e-6) return; const t = (z - q.a[2]) / dz; if (t < 0 || t > 1) return; best = Math.max(best, q.a[1] + (q.z[1] - q.a[1]) * t + q.ra + (q.rb - q.ra) * t); }
  });
  return best;
}

/* ---------- four-legged mammals ----------
   L body length (shoulder to hip joint), H height at the withers, hipH height at the hips, cd chest depth, bw body width,
   nl/na/nr neck length, angle above horizontal (deg), radius, hl/hw/hh head length/width/depth, ha head pitch down (deg),
   sr snout tip radius, ear [length, width], legT upper-leg radius, legK lower-leg slenderness (0.4 deer … 1 elephant),
   foot 'hoof' | 'paw' | 'plant' (plantigrade) | 'pillar', tl/tr/td tail length/radius/droop (deg) */
export function mammal(o) {
  const L = o.L, H = o.H, hH = o.hipH || H, cd = o.cd, bw = o.bw, zs = L / 2, zh = -L / 2, P = [], B = [], parts = [];
  const lx = bw * .34, foot = o.foot || 'hoof';
  /* torso: ribcage, barrel, rump, shoulder blades */
  B.push(['root', null, [0, H - cd * .55, 0]], ['chest', 'root', [0, H - cd * .5, zs * .6]]);
  P.push(E([0, H - cd * .52, zs * .5], [bw * .5, cd * .53, L * .36], 'chest'));
  const bel = o.belly || .5, top = (H + hH) * .5 - cd * .04;
  P.push(E([0, top - cd * bel, -L * .04], [bw * .52, cd * bel, L * .42], 'root'));
  P.push(E([0, H - cd * .72, zs * .95], [bw * .34, cd * .3, L * .14], 'chest'));
  P.push(E([0, hH - cd * .4, zh * .72], [bw * .46, cd * .42, L * .27], 'root'));
  P.push(E([lx * .85, H - cd * .36, zs * .78], [bw * .16, cd * .3, L * .14], 'chest', 'b', o.bl, 1, [0, -.4, 1]));
  P.push(E([0, hH - cd * .16, zh * .62], [bw * .34, cd * .2, L * .2], 'root'));
  if (o.hump) P.push(E([0, H - cd * .1 + o.hump * .5, zs * .6], [bw * .3, o.hump + cd * .2, L * .22], 'chest'));
  /* neck */
  const nd = [0, Math.sin(rad(o.na)), Math.cos(rad(o.na))], nb = [0, H - cd * .3, zs + cd * .05], ne = add(nb, mul(nd, o.nl)), nm = mix(nb, ne, .5);
  B.push(['neck1', 'chest', nb], ['neck2', 'neck1', nm], ['head', 'neck2', ne]);
  const nt = o.thickNeck ? o.nr * .85 : Math.min(o.nr * .8, o.hh * .36, o.hw * .4), nmr = (o.nr + nt) * .5;
  P.push(C(nb, nm, o.nr * 1.2, nmr, 'neck1'), C(nm, ne, nmr, nt, 'neck2'));
  P.push(E(mix(nb, ne, .3), [o.nr * .95, o.nr * 1.2, o.nl * .42], 'neck1', 'b', undefined, 0, nd));
  if (o.mane) P.push(E(add(mix(nb, ne, .45), [0, o.nr * .9, 0]), [o.nr * .35, o.nr * .5, o.nl * .55], 'neck1', 'mane', undefined, 0, nd));
  /* head */
  const hd = [0, -Math.sin(rad(o.ha)), Math.cos(rad(o.ha))], hu = [0, Math.cos(rad(o.ha)), Math.sin(rad(o.ha))];
  const sl = o.sl || .5, cl = o.hl * (1 - sl * .55), ml = o.hl * sl;
  const hc = add(add(ne, mul(hd, cl * .38)), mul(hu, o.hh * (o.hup === undefined ? .14 : o.hup))), mc = add(add(ne, mul(hd, cl * .74 + ml * .48)), mul(hu, o.hh * ((o.hup === undefined ? .14 : o.hup) - .14))), tip = add(add(ne, mul(hd, cl * .74 + ml * .95)), mul(hu, o.hh * ((o.hup === undefined ? .14 : o.hup) - .17)));
  B.push(['jaw', 'head', add(add(ne, mul(hd, cl * .35)), mul(hu, -o.hh * .25))]);
  const hb = o.hh * .14, hu0 = o.hup === undefined ? .14 : o.hup;
  P.push(E(hc, [o.hw * .5, o.hh * .5, cl * .5], 'head', 'b', hb, 0, hd));
  P.push(E(mc, [o.hw * (o.mw || .34), o.hh * (o.mh || .32), ml * .58], 'head', 'b', hb, 0, hd));
  if (o.bridge !== 0) P.push(C(add(add(hc, mul(hu, o.hh * .2)), mul(hd, cl * .2)), add(tip, mul(hu, o.hh * .08)), o.hh * .13, o.sr * .7, 'head', 'b', hb));
  P.push(E(add(tip, mul(hd, -o.sr * .35)), [o.sr * 1.1, o.sr * .9, o.sr * .75], 'head', 'nose', o.sr * .5, 0, hd));
  P.push(E(add(add(ne, mul(hd, cl * .42 + ml * .4)), mul(hu, o.hh * (hu0 - .46))), [o.hw * .26, o.hh * .12, cl * .3 + ml * .42], 'jaw', 'b', o.hh * .24, 0, hd));
  P.push(E(add(add(hc, mul(hd, cl * .12)), add(mul(hu, -o.hh * .16), [o.hw * .32, 0, 0])), [o.hw * .2, o.hh * .24, cl * .26], 'head', 'b', hb, 0, hd));
  const eye = add(add(hc, mul(hd, cl * .28)), add(mul(hu, o.hh * .18), [o.hw * .4, 0, 0])), er = o.hh * (o.er || .095);
  P.push(E(eye, [er, er, er], 'head', 'eye', er * .3, 1)); lid(P, eye, er, 'head', hu);
  if (o.ear) {
    const eb = add(add(hc, mul(hd, -cl * .22)), add(mul(hu, o.hh * .4), [o.hw * .3, 0, 0])), ed = nrm(add(add(hu, mul(hd, -.35)), [o.earOut || .5, 0, 0]));
    const eT = (o.res || Math.max(.01, Math.min(H, L) * .017)) * .5, ew = nrm([1, 0, o.earFwd || 0]), e1 = E(add(eb, mul(ed, o.ear[0] * .28)), [o.ear[1] * .5, Math.max(o.ear[1] * .1, eT), o.ear[0] * .32], 'head', 'ear', o.hh * .03, 1, ed), e2 = E(add(eb, mul(ed, o.ear[0] * .62)), [o.ear[1] * .22, Math.max(o.ear[1] * .07, eT * .85), o.ear[0] * .4], 'head', 'ear', o.hh * .02, 1, ed);
    e1.w = ew; e2.w = ew; P.push(e1, e2);
  }
  /* legs: joints at shoulder, elbow, wrist (carpus), fetlock; hip, knee (stifle), hock, fetlock */
  const T = o.legT, K = o.legK || .5, rl = T * K * .62;
  let sh = [lx, H - cd * .62, zs * .92], el = [lx * 1.05, H * .6, zs * .76], ca = [lx, H * .3, zs * .86], fe = [lx, H * .09, zs * .88], ft = [lx, 0, zs * .93];
  let hp = [lx, hH - cd * .4, zh * .9], st = [lx * 1.1, hH * .63, zh * .6], ho = [lx, hH * .36, zh * 1.02], fh = [lx, hH * .09, zh * .97], th = [lx, 0, zh * .93];
  if (foot === 'paw') { ca = [lx, H * .23, zs * .86]; fe = [lx, H * .06, zs * .9]; ho = [lx, hH * .3, zh * 1.04]; fh = [lx, hH * .06, zh * .96]; }
  if (foot === 'plant') { el = [lx * 1.05, H * .55, zs * .8]; ca = [lx, H * .16, zs * .88]; fe = [lx, H * .05, zs * .93]; ft = [lx, 0, zs * 1.02]; st = [lx * 1.1, hH * .55, zh * .7]; ho = [lx, hH * .2, zh * .98]; fh = [lx, hH * .05, zh * .9]; th = [lx, 0, zh * .8]; }
  if (foot === 'pillar') { el = [lx, H * .58, zs * .9]; ca = [lx, H * .24, zs * .9]; fe = [lx, H * .06, zs * .9]; ft = [lx, 0, zs * .92]; st = [lx * 1.05, hH * .55, zh * .82]; ho = [lx, hH * .24, zh * .9]; fh = [lx, hH * .06, zh * .9]; th = [lx, 0, zh * .9]; }
  B.push(['armL', 'chest', sh], ['farmL', 'armL', el], ['cannonL', 'farmL', ca], ['pastL', 'cannonL', fe]);
  B.push(['thighL', 'root', hp], ['shinL', 'thighL', st], ['metaL', 'shinL', ho], ['pastHL', 'metaL', fh]);
  P.push(seg(sh, el, T * 1.15, T * 1.4, 'armL', 'b', T * .45, 1), C(sh, el, T, T * .72, 'armL', 'b', T * .45, 1));
  P.push(seg(el, mix(el, ca, .55), T * .72, T * .85, 'farmL', 'b', T * .45, 1), C(el, ca, T * .7, rl * 1.12, 'farmL', 'b', T * .45, 1));
  P.push(C(ca, fe, rl, rl * .85, 'cannonL', 'b', T * .45, 1), C(fe, ft, rl * .85, rl * .95, 'pastL', 'b', T * .45, 1));
  P.push(E(mix(hp, st, .38), [T * 1.2, cd * .34, L * .13], 'thighL', 'b', undefined, 1, sub(st, hp)));
  P.push(C(hp, st, T * 1.05, T * .78, 'thighL', 'b', undefined, 1), seg(st, mix(st, ho, .6), T * .72, T * .95, 'shinL', 'b', T * .45, 1));
  P.push(C(st, ho, T * .72, rl * 1.1, 'shinL', 'b', T * .45, 1), C(ho, fh, rl * 1.05, rl * .85, 'metaL', 'b', T * .45, 1), C(fh, th, rl * .85, rl * .95, 'pastHL', 'b', T * .45, 1));
  const hoof = function (p, b) {
    if (foot === 'hoof') P.push(E(add(p, [0, rl * .55, rl * .25]), [rl * 1.05, rl * .7, rl * 1.2], b, 'hoof', rl * .5, 1));
    else if (foot === 'pillar') P.push(E(add(p, [0, rl * .4, 0]), [rl * 1.15, rl * .45, rl * 1.15], b, 'hoof', rl * .6, 1));
    else { const pd = rl * (foot === 'plant' ? 1.4 : 1.25); P.push(E(add(p, [0, pd * .45, pd * .55]), [pd, pd * .5, pd * 1.35], b, 'b', rl * .6, 1)); }
  };
  hoof(ft, 'pastL'); hoof(th, 'pastHL');
  const FX = o.fx || FX_FORE, HX = o.hx || FX_HIND;
  parts.push({ t: 'l', p: sh, ph: 0, chain: ['armL', 'farmL', 'cannonL', 'pastL'], fx: FX, lv: LV0 }, { t: 'l', p: X(sh, -lx), ph: Math.PI, chain: ['armR', 'farmR', 'cannonR', 'pastR'], fx: FX, lv: LV0 });
  parts.push({ t: 'l', p: hp, ph: Math.PI, chain: ['thighL', 'shinL', 'metaL', 'pastHL'], fx: HX, lv: LV0 }, { t: 'l', p: X(hp, -lx), ph: 0, chain: ['thighR', 'shinR', 'metaR', 'pastHR'], fx: HX, lv: LV0 });
  /* tail */
  const tdA = (k) => [0, -Math.sin(rad(Math.min(88, (o.td || 40) + (o.tc || 0) * k))), -Math.cos(rad(Math.min(88, (o.td || 40) + (o.tc || 0) * k)))];
  const tdr = tdA(1), tb = [0, hH - cd * .2, zh - cd * .12], t1 = add(tb, mul(tdA(0), o.tl / 3)), t2 = add(t1, mul(tdA(1), o.tl / 3)), te = add(t2, mul(tdA(2), o.tl / 3));
  B.push(['tail1', 'root', tb], ['tail2', 'tail1', t1], ['tail3', 'tail2', t2]);
  P.push(C(tb, t1, o.tr, o.tr * .7, 'tail1', 'b', o.tr * .8), C(t1, t2, o.tr * .7, o.tr * .45, 'tail2', 'b', o.tr * .4), C(t2, te, o.tr * .45, o.tr * .2, 'tail3', 'b', o.tr * .3));
  if (o.brush) { P.push(seg(mix(tb, t1, .5), t2, o.brush * .8, o.brush * .8, 'tail2', 'b', o.brush * .4)); P.push(seg(t1, add(te, mul(tdr, o.brush * .3)), o.brush, o.brush, 'tail3', 'tuft', o.brush * .4)); }
  if (o.tuft) P.push(E(add(te, mul(tdr, o.tuft * .3)), [o.tuft * .16, o.tuft * .2, o.tuft * .65], 'tail3', 'tuft', o.tr * .4, 0, tdr));
  parts.push({ t: 'h', p: nb, chain: ['neck1', 'neck2', 'head'] }, { t: 't', p: tb, chain: ['tail1', 'tail2', 'tail3'] });
  /* the face: mouth line and lips, nostrils, a paler or darker muzzle and chin, eye-rings and the inside of the ears */
  const F = o.face || {}, fT = cl * .74 + ml * .95, fc = cl * .5 + ml * .1, lipC = F.lip === undefined ? 0x2a2420 : F.lip;
  const face = function (c, x, y, z, ny, k, nx, nz) {
    const r = [x - ne[0], y - ne[1], z - ne[2]], f = dot(r, hd), u = dot(r, hu), ax = Math.abs(x);
    if (k === 'b' || k === 'nose' || k === 'v') {
      /* soft gradients only: the mesh is a few centimetres apart, so hard-edged lines would look jagged */
      const s = Math.max(0, Math.min(1, (f - fc) / (fT - fc))), um = o.hh * (hu0 - .44 + .07 * (1 - s)), du = Math.abs(u - um), inM = sm(fc - ml * .15, fc + ml * .1, f) * sm(fT + o.sr * .8, fT, f), side = sm(0, o.hw * .12, ax);
      if (F.muzzle !== undefined) tint(c, F.muzzle, sm(fc - ml * .1, fc + ml * .45, f) * sm(o.hh * (hu0 + .08), o.hh * (hu0 - .16), u) * .7);
      if (F.chin !== undefined) tint(c, F.chin, sm(um + o.hh * .03, um - o.hh * .08, u) * sm(fc - ml * .2, fc + ml * .2, f) * .75);
      tint(c, lipC, (1 - sm(0, o.hh * .1, du)) * .5 * inM);
      tint(c, 0x0e0a08, (1 - sm(o.hh * .015, o.hh * .045, du)) * .75 * inM * side);
      const nd = Math.hypot(ax - o.sr * .5, u - o.hh * (hu0 - .1)), front = sm(.15, .6, nz * hd[2] + ny * hd[1]);
      tint(c, 0x060404, (1 - sm(o.sr * .14, o.sr * .34, nd)) * .85 * front * sm(fT - o.sr * .9, fT - o.sr * .3, f));
      if (F.ring !== undefined) { const de = Math.hypot(ax - eye[0], y - eye[1], z - eye[2]); tint(c, F.ring, (1 - sm(er * 1.3, er * 2.1, de)) * .7); }
      if (F.cheek !== undefined) tint(c, F.cheek, .55 * sm(-cl * .1, cl * .25, f) * sm(o.hh * (hu0 + .02), o.hh * (hu0 - .2), u) * sm(o.hw * .12, o.hw * .3, ax) * sm(fT, fc, f));
    }
    if (k === 'ear') { const inner = dot([nx, ny, nz], [0, 0, 1]); if (inner > .1) tint(c, F.innerEar === undefined ? 0x8a6a5a : F.innerEar, sm(.1, .5, inner) * .65); }
    if (o.paint) o.paint(c, x, y, z, ny, k, nx, nz);
  };
  const S = { res: o.res || Math.max(.01, Math.min(H, L) * .017), blend: o.blend || Math.max(.02, cd * .16), bones: B, prims: P, parts: parts,
    rig: { knee: o.knee || 0.5 / Math.max(.3, H), neck: [.35, .3, .35], jaw: 'jaw' }, col: o.col, ventral: o.ventral, stripe: o.stripe, paint: face,
    eye: o.eye, eyeFwd: o.eyeFwd, kind: o.kind === undefined ? 1 : o.kind, feat: o.feat || .015, bump: o.bump === undefined ? .6 : o.bump };
  const K0 = { ne: ne, nb: nb, hd: hd, hu: hu, hc: hc, tip: tip, eye: eye, sh: sh, hp: hp, te: te, tb: tb, zs: zs, zh: zh };
  if (o.extra) o.extra(S, K0);
  return S;
}

/* ---------- two-legged dinosaurs (and Gastornis) ----------
   H hip height, bl body length (hip to front of chest), bd body depth, bw width, nl/na/nr neck, hl/hh/hw head,
   ha head pitch, al arm length, tl/tr tail, lt leg (thigh) radius, fl toe length; options feathers, beak, duck (bill), crest */
export function biped(o) {
  const H = o.H, bl = o.bl, bd = o.bd, bw = o.bw, P = [], B = [], lx = bw * .4;
  B.push(['root', null, [0, H, 0]], ['chest', 'root', [0, H - bd * .1, bl * .45]]);
  P.push(E([0, H + bd * .08, -bl * .05], [bw * .42, bd * .42, bl * .45], 'root'));
  P.push(E([0, H - bd * .12, bl * .42], [bw * .5, bd * .55, bl * .45], 'chest'));
  P.push(E([0, H - bd * .2, bl * .8], [bw * .36, bd * .42, bl * .22], 'chest'));
  /* neck */
  const nd = [0, Math.sin(rad(o.na)), Math.cos(rad(o.na))], nb = [0, H + bd * .12, bl * .78], ne = add(nb, mul(nd, o.nl)), nm = mix(nb, ne, .5);
  B.push(['neck1', 'chest', nb], ['neck2', 'neck1', nm], ['head', 'neck2', ne]);
  P.push(C(nb, nm, o.nr * 1.2, o.nr, 'neck1'), C(nm, ne, o.nr, o.nr * .85, 'neck2'));
  /* head: braincase, deep snout or bill, lower jaw, cheeks, brow, eyes */
  const hd = [0, -Math.sin(rad(o.ha || 10)), Math.cos(rad(o.ha || 10))], hu = [0, Math.cos(rad(o.ha || 10)), Math.sin(rad(o.ha || 10))];
  const hb = o.hh * .16;
  const hc = add(add(ne, mul(hd, o.hl * .2)), mul(hu, o.hh * .05)), tip = add(ne, mul(hd, o.hl));
  B.push(['jaw', 'head', add(add(ne, mul(hd, o.hl * .2)), mul(hu, -o.hh * .3))]);
  P.push(E(hc, [o.hw * .5, o.hh * .5, o.hl * .24], 'head', 'b', hb, 0, hd));
  P.push(E(mix(hc, tip, .45), [o.hw * .38, o.hh * .44, o.hl * .32], 'head', 'b', hb, 0, hd));
  if (o.beak) P.push(E(mix(hc, tip, .72), [o.hw * .32, o.hh * .5, o.hl * .32], 'head', 'beak', hb, 0, hd), C(mix(hc, tip, .5), add(tip, mul(hu, -o.hh * .15)), o.hh * .3, o.hh * .06, 'head', 'beak', hb));
  else if (o.duck) P.push(E(add(tip, mul(hd, -o.hl * .12)), [o.hw * .42, o.hh * .16, o.hl * .2], 'head', 'beak', hb, 0, hd), C(mix(hc, tip, .4), add(tip, mul(hd, -o.hl * .1)), o.hh * .3, o.hh * .16, 'head', 'b', hb));
  else P.push(E(mix(hc, tip, .78), [o.hw * .28, o.hh * .34, o.hl * .24], 'head', 'b', hb, 0, hd));
  P.push(E(add(add(ne, mul(hd, o.hl * .55)), mul(hu, -o.hh * .38)), [o.hw * .36, o.hh * .2, o.hl * .38], 'jaw', o.beak ? 'beak' : 'v', hb, 0, hd));
  if (!o.beak && !o.duck) P.push(E(add(add(ne, mul(hd, o.hl * .68)), mul(hu, -o.hh * .2)), [o.hw * .26, o.hh * .1, o.hl * .26], 'jaw', 'lip', o.hh * .1, 0, hd));
  P.push(E(add(add(hc, mul(hd, -o.hl * .02)), add(mul(hu, -o.hh * .16), [o.hw * .36, 0, 0])), [o.hw * .16, o.hh * .24, o.hl * .16], 'head', 'b', hb, 0, hd));
  const bRes = (o.res || Math.max(.012, H * .022)) * (H < 1 ? .35 : .5);
  const eye = add(add(hc, mul(hd, o.hl * .05)), add(mul(hu, o.hh * .18), [o.hw * .42, 0, 0])), er = o.hh * (o.er || .12);
  P.push(E(eye, [er, er, er], 'head', 'eye', er * .3, 1)); lid(P, eye, er, 'head', hu);
  if (!o.beak && !o.duck) P.push(E(add(add(hc, mul(hd, o.hl * .15)), add(mul(hu, o.hh * .42), [o.hw * .25, 0, 0])), [Math.max(o.hw * .1, bRes * .7), Math.max(o.hh * .08, bRes * .6), o.hl * .14], 'head', 'b', Math.max(o.hh * .08, bRes * .5), 1, hd));
  /* legs: hip, knee forward, ankle back, long foot, three toes with claws */
  const hp = [lx, H - bd * .05, 0], kn = [lx * 1.08, H * .55, H * .12], an = [lx, H * .2, -H * .1], ba = [lx, H * .04, H * .04], lt = o.lt;
  B.push(['thighL', 'root', hp], ['shinL', 'thighL', kn], ['footL', 'shinL', an], ['toeL', 'footL', ba]);
  P.push(E([lx * .95, H * .78, H * .04], [lt * 1.05, H * .26, lt * 1.4], 'thighL', 'b', undefined, 1, sub(kn, hp)));
  P.push(C(hp, kn, lt * 1.1, lt * .7, 'thighL', 'b', undefined, 1), seg(kn, mix(kn, an, .6), lt * .65, lt * .8, 'shinL', 'b', lt * .4, 1));
  P.push(C(kn, an, lt * .66, lt * .42, 'shinL', 'b', lt * .4, 1), C(an, ba, lt * .4, lt * .36, 'footL', 'b', undefined, 1));
  const fl = o.fl || H * .3;
  [[0, 1], [-.35, .8], [.35, .8]].forEach(function (t) {
    const e2 = add(ba, [t[0] * fl * .5, -H * .025, fl * t[1]]);
    P.push(C(ba, e2, lt * .3, lt * .18, 'toeL', 'b', lt * .2, 1), C(e2, add(e2, [t[0] * fl * .1, -H * .012, fl * .22]), lt * .17, lt * .03, 'toeL', 'claw', lt * .08, 1));
  });
  if (o.sickle) P.push(C(add(ba, [-fl * .1, H * .03, fl * .2]), add(ba, [-fl * .1, H * .09, fl * .45]), lt * .2, lt * .04, 'toeL', 'claw', lt * .06, 1));
  /* arms */
  const sh = [bw * .36, H - bd * .3, bl * .72], el = add(sh, [o.al * .08, -o.al * .45, o.al * .12]), wr = add(el, [0, -o.al * .1, o.al * .42]);
  B.push(['armL', 'chest', sh], ['farmL', 'armL', el]);
  P.push(C(sh, el, o.al * .11, o.al * .085, 'armL', 'b', o.al * .04, 1), C(el, wr, o.al * .08, o.al * .06, 'farmL', 'b', o.al * .04, 1));
  const nf = o.fingers || 3;
  for (let f = 0; f < nf; f++) { const fe = add(wr, [(f - (nf - 1) / 2) * o.al * .05, -o.al * .14, o.al * .2]); P.push(C(wr, fe, o.al * .04, o.al * .012, 'farmL', 'claw', o.al * .02, 1)); }
  if (o.feathers) {
    /* arm feathers and a tail fan, as in feathered dromaeosaurs */
    P.push(E(add(mix(el, wr, .62), [o.al * .03, -o.al * .08, -o.al * .02]), [o.al * .025, o.al * .1, o.al * .38], 'farmL', 'wing', o.al * .03, 1, sub(wr, el)));
  }
  /* tail */
  const tb = [0, H + bd * .1, -bl * .35], tdr = nrm([0, -(o.tdrop || .08), -1]), tl = o.tl, pts = [tb, add(tb, mul(tdr, tl * .28)), add(tb, mul(tdr, tl * .55)), add(tb, mul(tdr, tl * .8)), add(tb, mul(tdr, tl))];
  B.push(['tail1', 'root', pts[0]], ['tail2', 'tail1', pts[1]], ['tail3', 'tail2', pts[2]], ['tail4', 'tail3', pts[3]]);
  const tr = o.tr;
  P.push(C(pts[0], pts[1], tr, tr * .72, 'tail1'), C(pts[1], pts[2], tr * .72, tr * .48, 'tail2'), C(pts[2], pts[3], tr * .48, tr * .26, 'tail3'), C(pts[3], pts[4], tr * .26, tr * .06, 'tail4'));
  if (o.tailDeep) P.push(E(mix(pts[0], pts[2], .5), [tr * .35, tr * 1.25, tl * .32], 'tail2', 'b', undefined, 0, tdr));
  if (o.feathers) P.push(E(mix(pts[3], pts[4], .4), [tr * 1.6, tr * .12, tl * .22], 'tail4', 'wing', tr * .2, 0, tdr));
  const parts = [
    { t: 'l', p: [lx, H, 0], ph: 0, chain: ['thighL', 'shinL', 'footL', 'toeL'] },
    { t: 'l', p: [-lx, H, 0], ph: Math.PI, chain: ['thighR', 'shinR', 'footR', 'toeR'] },
    { t: 'h', p: nb, chain: ['neck1', 'neck2', 'head'] },
    { t: 't', p: tb, chain: ['tail1', 'tail2', 'tail3', 'tail4'] }];
  const S = { res: o.res || Math.max(.012, H * .022), fres: bRes, blend: o.blend || bd * .14, bones: B, prims: P, parts: parts,
    rig: { knee: o.knee || .45 / Math.max(.3, H * .25), neck: [.4, .3, .35], arms: ['armL', 'armR'], jaw: 'jaw' }, col: o.col, ventral: o.ventral, stripe: o.stripe, eye: o.eye, eyeFwd: o.eyeFwd,
    paint: function (c, x, y, z, ny, k, nx, nz) {
      const r = [x - ne[0], y - ne[1], z - ne[2]], f = dot(r, hd), u = dot(r, hu), ax = Math.abs(x);
      if ((k === 'b' || k === 'v' || k === 'lip' || k === 'beak') && f > o.hl * .22 && f < o.hl * 1.02) {
        const s = (f - o.hl * .22) / (o.hl * .8), um = -o.hh * (o.beak || o.duck ? .2 : .26) + o.hh * .06 * (1 - s), du = Math.abs(u - um);
        if (du < o.hh * .02 && ax > o.hw * .04) tint(c, 0x0c0a08, .85); else if (!o.beak && !o.duck && du < o.hh * .06) tint(c, 0x2a221a, .35 * (1 - du / (o.hh * .06)));
        if (!o.beak && f > o.hl * .86 && Math.abs(ax - o.hw * .14) < o.hw * .06 && Math.abs(u + o.hh * .02) < o.hh * .07) tint(c, 0x080606, .85);
      }
      if (o.paint) o.paint(c, x, y, z, ny, k, nx, nz);
    },
    kind: o.kind === undefined ? (o.feathers ? 4 : 0) : o.kind, feat: o.feat || .05, bump: o.bump === undefined ? .8 : o.bump };
  if (o.extra) o.extra(S, { ne: ne, nb: nb, hd: hd, hu: hu, hc: hc, tip: tip, pts: pts, H: H });
  return S;
}

/* ---------- four-legged dinosaurs and sauropods: columnar legs, short or long forelimbs, heavy tails ----------
   built on the mammal plan with pillar legs and a long, horizontal tail */
export function quadDino(o) {
  const S = mammal(Object.assign({ foot: 'pillar', kind: 0, feat: .05, bump: .85, tc: 2, thickNeck: true, td: o.td === undefined ? 6 : o.td, fx: [-.1, -.2, .7, .2], hx: [-.2, .5, -.6, .3] }, o));
  S.fres = o.fres || S.res * .8;
  /* thicker tail root blending into the hips */
  const tb = [0, (o.hipH || o.H) - o.cd * .2, -o.L / 2 - o.cd * .12];
  S.prims.push(E(add(tb, [0, 0, -o.tr * 1.2]), [o.tr * .95, o.tr * 1.15, o.tr * 2.2], 'tail1'));
  return S;
}

/* ---------- people: Homo sapiens and Australopithecus ----------
   H standing height; ape = Australopithecus proportions (shorter legs, longer arms, projecting face, cone-shaped chest) */
export function hominin(o) {
  const H = o.H, ap = !!o.ape, P = [], B = [];
  const hip = H * (ap ? .47 : .53), shy = H * (ap ? .8 : .82), hr = H * (ap ? .072 : .06), hcy = H - hr * 1.05, sw = H * (ap ? .15 : .165);
  B.push(['root', null, [0, hip, 0]], ['chest', 'root', [0, (hip + shy) / 2, 0]]);
  /* pelvis, abdomen, ribcage, shoulders */
  P.push(E([0, hip + H * .02, 0], [H * .095, H * .06, H * .06], 'root', o.cloth ? 'cloth' : 'b'));
  P.push(E([0, hip + H * .11, 0], [H * .085, H * .08, H * .055], 'chest', o.cloth ? 'cloth' : 'b'));
  P.push(E([0, shy - H * .08, 0], [H * (ap ? .1 : .105), H * .105, H * .068], 'chest', o.cloth ? 'cloth' : 'b'));
  P.push(E([sw * .62, shy - H * .02, 0], [H * .05, H * .034, H * .038], 'chest', o.cloth ? 'cloth' : 'b', undefined, 1, [1, -.25, 0]), E([sw * .82, shy - H * .04, 0], [H * .034, H * .04, H * .036], 'chest', o.cloth ? 'cloth' : 'b', undefined, 1));
  /* neck and head */
  const nb = [0, shy, ap ? H * .01 : 0], ne = [0, hcy - hr * .7, ap ? H * .025 : 0];
  B.push(['neck1', 'chest', nb], ['head', 'neck1', ne], ['jaw', 'head', [0, hcy - hr * .5, hr * .4]]);
  P.push(C(nb, ne, H * (ap ? .045 : .033), H * .03, 'neck1'));
  /* the head is meshed on a finer grid so the face keeps its features; neg shapes carve eye sockets, nostrils and the mouth */
  const hp = [], cut = function (q) { q.neg = 1; return q; }, ez = hr * (ap ? .97 : .86), er = hr * (ap ? .11 : .105), eyY = hcy + hr * (ap ? .1 : .08);
  if (!ap) {
    hp.push(E([0, hcy + hr * .05, -hr * .04], [hr * .84, hr * .98, hr * 1.02], 'head', 'b', hr * .1));
    hp.push(E([0, hcy - hr * .3, hr * .42], [hr * .6, hr * .55, hr * .55], 'head', 'b', hr * .12));
    hp.push(E([0, hcy - hr * .7, hr * .6], [hr * .3, hr * .2, hr * .3], 'jaw', 'b', hr * .1), E([hr * .4, hcy - hr * .45, hr * .3], [hr * .16, hr * .3, hr * .32], 'jaw', 'b', hr * .1, 1));
    hp.push(E([hr * .46, hcy - hr * .1, hr * .66], [hr * .2, hr * .16, hr * .2], 'head', 'b', hr * .08, 1));
    hp.push(E([hr * .3, hcy + hr * .26, hr * .84], [hr * .22, hr * .08, hr * .12], 'head', 'b', hr * .06, 1));
    hp.push(cut(E([hr * .34, eyY, ez + hr * .1], [hr * .17, hr * .12, hr * .12], 'head', 'b', hr * .06, 1)));
    hp.push(C([0, hcy + hr * .14, hr * .96], [0, hcy - hr * .2, hr * 1.12], hr * .07, hr * .085, 'head', 'b', hr * .05));
    hp.push(E([hr * .075, hcy - hr * .25, hr * 1.04], [hr * .075, hr * .065, hr * .075], 'head', 'b', hr * .04, 1));
    hp.push(cut(E([hr * .055, hcy - hr * .31, hr * 1.08], [hr * .03, hr * .02, hr * .035], 'head', 'b', hr * .01, 1)));
    hp.push(E([0, hcy - hr * .43, hr * .98], [hr * .2, hr * .055, hr * .08], 'head', 'lip', hr * .04), E([0, hcy - hr * .53, hr * .95], [hr * .18, hr * .06, hr * .08], 'jaw', 'lip', hr * .04));
    hp.push(cut(E([0, hcy - hr * .478, hr * 1.04], [hr * .21, hr * .012, hr * .07], 'head', 'lip', hr * .015)));
  } else {
    hp.push(E([0, hcy + hr * .05, -hr * .05], [hr * .82, hr * .9, hr * .98], 'head', 'b', hr * .1));
    hp.push(E([0, hcy - hr * .42, hr * .68], [hr * .5, hr * .36, hr * .46], 'head', 'b', hr * .12), E([0, hcy - hr * .7, hr * .6], [hr * .38, hr * .16, hr * .38], 'jaw', 'b', hr * .1));
    hp.push(E([0, hcy + hr * .28, hr * .76], [hr * .66, hr * .12, hr * .2], 'head', 'b', hr * .08));
    hp.push(cut(E([hr * .34, eyY, ez + hr * .1], [hr * .16, hr * .12, hr * .12], 'head', 'b', hr * .06, 1)));
    hp.push(E([0, hcy - hr * .14, hr * .98], [hr * .16, hr * .12, hr * .1], 'head', 'b', hr * .05));
    hp.push(cut(E([hr * .06, hcy - hr * .2, hr * 1.06], [hr * .035, hr * .025, hr * .04], 'head', 'b', hr * .01, 1)));
    hp.push(cut(E([0, hcy - hr * .56, hr * 1.12], [hr * .32, hr * .015, hr * .1], 'head', 'b', hr * .02)));
  }
  hp.push(E([hr * .34, eyY, ez], [er, er, er], 'head', 'eye', er * .2, 1));
  { const l1 = E([hr * .34, eyY + er * .62, ez + er * .2], [er * 1.2, er * .42, er * .95], 'head', 'b', er * .25, 1), l2 = E([hr * .34, eyY - er * .78, ez + er * .1], [er * 1.1, er * .3, er * .85], 'head', 'b', er * .25, 1); l1.post = l2.post = 1; hp.push(l1, l2); }
  hp.push(E([hr * .86, hcy - hr * .05, -hr * .05], [hr * .07, hr * .24, hr * .16], 'head', 'ear', hr * .04, 1));
  if (o.hair) hp.push(E([0, hcy + hr * .3, -hr * .04], [hr * .93, hr * .82, hr * 1.04], 'head', 'hair', hr * .1), E([0, hcy - hr * .05, -hr * .55], [hr * .82, hr * .78, hr * .55], 'head', 'hair', hr * .1));
  hp.forEach(function (q) { q.f = 1; P.push(q); });
  P.push(E([hr * .9, hcy, -hr * .05], [hr * .12, hr * .22, hr * .15], 'head', 'b', hr * .1, 1));
  if (o.cloth) P.push(E([0, hip - H * .035, 0], [H * .108, H * .075, H * .078], 'root', 'cloth', H * .02), E([0, shy - H * .01, -H * .005], [H * .13, H * .035, H * .07], 'chest', 'cloth2', H * .02));
  /* legs: hip, knee, ankle, foot */
  const lx = H * .055, kn = [lx * .9, hip * .5, H * .01], an = [lx * .85, H * .045, -H * .01], toe = [lx * .85, H * .015, H * .07];
  B.push(['thighL', 'root', [lx, hip, 0]], ['shinL', 'thighL', kn], ['footL', 'shinL', an]);
  P.push(E(mix([lx, hip, 0], kn, .45), [H * .05, H * .055, hip * .3], 'thighL', o.cloth2 ? 'cloth2' : 'b', undefined, 1, sub(kn, [lx, hip, 0])));
  P.push(C([lx, hip, 0], kn, H * .048, H * .033, 'thighL', o.cloth2 ? 'cloth2' : 'b', undefined, 1));
  P.push(seg(kn, mix(kn, an, .45), H * .03, H * .038, 'shinL', o.cloth2 ? 'cloth2' : 'b', undefined, 1), C(kn, an, H * .032, H * .02, 'shinL', o.cloth2 ? 'cloth2' : 'b', undefined, 1));
  P.push(E(mix(an, toe, .5), [H * .028, H * .018, H * .07], 'footL', 'b', H * .01, 1, sub(toe, an)));
  /* arms: shoulder, elbow, hand */
  const am = H * (ap ? .5 : .44), sh = [sw * .86, shy - H * .035, 0], el = add(sh, [H * .015, -am * .46, -H * .015]), hn = add(el, [H * .005, -am * .44, H * .02]);
  B.push(['armL', 'chest', sh], ['farmL', 'armL', el]);
  P.push(C(sh, el, H * .033, H * .026, 'armL', o.cloth ? 'cloth' : 'b', undefined, 1), C(el, hn, H * .025, H * .019, 'farmL', 'b', H * .012, 1));
  P.push(E(add(hn, [0, -H * .04, H * .005]), [H * .016, H * .045, H * .028], 'farmL', 'b', H * .01, 1));
  const parts = [
    { t: 'l', p: [lx, hip, 0], ph: 0, chain: ['thighL', 'shinL', 'footL'], fx: [-.35, .9, -.5, 0], lv: [0, 0, -.5, 0] },
    { t: 'l', p: [-lx, hip, 0], ph: Math.PI, chain: ['thighR', 'shinR', 'footR'], fx: [-.35, .9, -.5, 0], lv: [0, 0, -.5, 0] },
    { t: 'l', p: sh, ph: Math.PI, chain: ['armL', 'farmL'], fx: [0, -.3, 0, 0], lv: [0, -.2, 0, 0] },
    { t: 'l', p: X(sh, -sh[0]), ph: 0, chain: ['armR', 'farmR'], fx: [0, -.3, 0, 0], lv: [0, -.2, 0, 0] },
    { t: 'h', p: nb, chain: ['neck1', 'head'] }];
  /* lips and the line of the mouth; slightly darker eyebrows */
  const facePaint = function (c, x, y, z, ny, k, nx, nz) {
    if (k === 'b' && z > hr * .7) { const my = hcy - hr * (ap ? .55 : .52), dy = Math.abs(y - my), ax = Math.abs(x);
      if (!ap && Math.abs(y - (hcy + hr * .3)) < hr * .045 && ax > hr * .14 && ax < hr * .5) tint(c, o.col.hair ? o.col.hair.c : 0x2a1e16, .6); }
    if (o.paint) o.paint(c, x, y, z, ny, k, nx, nz);
  };
  return { res: H * .0085, fres: H * .0042, blend: H * .02, bones: B, prims: P, parts: parts, rig: { knee: 1.2 / H, neck: [.5, .5] }, col: o.col, paint: facePaint, eye: Object.assign({ white: !ap, ir: ap ? .75 : .56, pr: ap ? .3 : .22, iris: ap ? 0x4a2c18 : 0x5a3a22 }, o.eye), eyeFwd: .96, eyeUp: 0, eyeFix: false, kind: ap ? 1 : 2, feat: ap ? .012 : .02, bump: ap ? .5 : .15 };
}

/* ---------- small pieces used by several species ---------- */
/* a curved horn, tusk or antler beam: points along a quadratic curve */
export function horn(S, a, ctrl, b, ra, rb, bone, k, n, mirror) {
  const N = n || 4; let prev = a;
  for (let i = 1; i <= N; i++) { const t = i / N, p = mix(mix(a, ctrl, t), mix(ctrl, b, t), t); S.prims.push(C(prev, p, ra + (rb - ra) * (i - 1) / N, ra + (rb - ra) * t, bone, k || 'horn', Math.min(ra, rb) * .5, mirror ? 1 : 0)); prev = p; }
}
/* an antler: base on the skull, side = outward direction (+x for the left antler), span = beam length, r = beam radius.
   Reindeer: beam sweeps back and up, curving forward, with a brow tine over the face. Palmate (giant deer): the beam runs
   out sideways into a broad, flat blade with tines along its outer edge. */
export function antler(S, base, span, r, tines, bone, palm) {
  if (palm) {
    /* giant deer: short beam out sideways, then a broad, gently dished blade lying almost flat and tilted up at the back,
       with tines standing up along its outer and rear rim */
    const a1 = add(base, [span * .26, span * .07, -span * .04]), bc = add(base, [span * .6, span * .17, -span * .08]);
    horn(S, base, add(base, [span * .14, 0, -span * .02]), a1, r, r * .95, bone, 'horn', 3, true);
    horn(S, a1, mix(a1, bc, .5), add(bc, [0, -r * .3, 0]), r * .95, r * .8, bone, 'horn', 3, true); /* the beam runs on into the palm, so the blade never floats */
    const nz = nrm([-.3, .62, .72]), bx = nrm([1, .3, -.1]), by = nrm([bx[1] * nz[2] - bx[2] * nz[1], bx[2] * nz[0] - bx[0] * nz[2], bx[0] * nz[1] - bx[1] * nz[0]]);
    const RX = span * .34, RY = span * .17;
    S.prims.push(E(bc, [RX, RY, r * .75], bone, 'horn', r * .6, 1, nz));
    S.prims.push(E(mix(a1, bc, .45), [span * .16, span * .09, r * .7], bone, 'horn', r * .6, 1, nz));
    S.prims.push(E(add(bc, mul(bx, RX * .5)), [RX * .5, RY * .8, r * .75], bone, 'horn', r * .8, 1, nrm(add(nz, mul(bx, -.25)))));
    const bt = add(base, [span * .07, span * .01, span * .02]); horn(S, bt, add(bt, [span * .04, span * .05, span * .12]), add(bt, [span * .07, span * .11, span * .19]), r * .55, r * .2, bone, 'horn', 2, true);
    for (let i = 0; i < tines; i++) {
      const ang = -1.1 + i / (tines - 1) * 3.0, ca = Math.cos(ang), sa = Math.sin(ang);
      const rim = add(bc, add(mul(bx, ca * RX * .9), mul(by, sa * RY * .9))), out = nrm(add(add(mul(bx, ca), mul(by, sa)), mul(nz, .9)));
      const tl = span * (.16 + .06 * Math.sin(i * 2.3));
      horn(S, rim, add(rim, mul(out, tl * .45)), add(add(rim, mul(out, tl)), mul(nz, tl * .3)), r * .55, r * .12, bone, 'horn', 2, true);
    }
    return;
  }
  /* reindeer: beam sweeps back and out, then up and forward; shovel-shaped brow tine over the face */
  const a1 = add(base, [span * .18, span * .28, -span * .3]), a2 = add(base, [span * .3, span * .68, -span * .28]), a3 = add(base, [span * .24, span * .98, span * .05]);
  const c1 = add(base, [span * .08, span * .12, -span * .2]), c2 = add(a1, [span * .1, span * .22, -span * .08]), c3 = add(a2, [0, span * .2, span * .06]);
  const bz = function (p, c, q, t) { return mix(mix(p, c, t), mix(c, q, t), t); };
  horn(S, base, c1, a1, r, r * .9, bone, 'horn', 3, true);
  horn(S, a1, c2, a2, r * .9, r * .75, bone, 'horn', 3, true);
  horn(S, a2, c3, a3, r * .75, r * .4, bone, 'horn', 3, true);
  const bt = add(base, [span * .02, span * .06, span * .02]);
  horn(S, bt, add(bt, [0, span * .12, span * .12]), add(bt, [-span * .03, span * .08, span * .28]), r * .6, r * .4, bone, 'horn', 2, true);
  S.prims.push(E(add(bt, [-span * .03, span * .07, span * .27]), [r * 1.4, r * 1.2, r * .5], bone, 'horn', r * .3, 1, [0, -.6, 1]));
  /* tines grow forward off the upper beam */
  const ts = [[a1, c2, a2, .5], [a1, c2, a2, .95], [a2, c3, a3, .45], [a2, c3, a3, .8]].slice(0, tines + 1);
  ts.forEach(function (s, i) { const p = bz(s[0], s[1], s[2], s[3]), L = span * (.17 - i * .02); horn(S, p, add(p, [span * .03, L * .25, L * .5]), add(p, [span * .05, L * .65, L * .95]), r * .55, r * .15, bone, 'horn', 2, true); });
  /* bez tine low on the beam */
  const bp = bz(base, c1, a1, .7); horn(S, bp, add(bp, [0, span * .05, span * .08]), add(bp, [span * .02, span * .09, span * .2]), r * .55, r * .15, bone, 'horn', 2, true);
}
