/* Species built from the anatomical body plans in anatomy.js. All measurements are in metres and follow published
   sizes (see each organism's card in the app); colours and coat patterns are reconstructions or follow living relatives.
   Species not listed here use the automatic smooth version of their block model. */
import { mammal, biped, quadDino, hominin, horn, antler, topAt } from './anatomy.js';
import { E, C } from './creature.js';

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const side = (p, x) => [p[0] + x, p[1], p[2]];
function h3(x, y, z) { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }
function noise(x, y, z) { const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz), L = (a, b, t) => a + (b - a) * t;
  return L(L(L(h3(ix, iy, iz), h3(ix + 1, iy, iz), u), L(h3(ix, iy + 1, iz), h3(ix + 1, iy + 1, iz), u), v), L(L(h3(ix, iy, iz + 1), h3(ix + 1, iy, iz + 1), u), L(h3(ix, iy + 1, iz + 1), h3(ix + 1, iy + 1, iz + 1), u), v), w); }
/* distance to the edge between Voronoi cells (for giraffe patches and spots) */
function cells(x, y, z) { const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z); let f1 = 9, f2 = 9;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const px = ix + a + h3(ix + a, iy + b, iz + c), py = iy + b + h3(iy + b, iz + c, ix + a), pz = iz + c + h3(iz + c, ix + a, iy + b), d = Math.hypot(px - x, py - y, pz - z); if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d; }
  return f2 - f1; }
const EYE = { c: 0x1a1008, r: .12 }, HOOF = { c: 0x2a241e, r: .5 }, NOSE = { c: 0x1e1a18, r: .4 }, CLAW = { c: 0x2a2219, r: .42 }, IVORY = { c: 0xe8dcc0, r: .35 };
const tmpMix = function (c, hex, t) { const r = (hex >> 16 & 255) / 255, g = (hex >> 8 & 255) / 255, b = (hex & 255) / 255; c.r += (Math.pow(r, 2.2) - c.r) * t; c.g += (Math.pow(g, 2.2) - c.g) * t; c.b += (Math.pow(b, 2.2) - c.b) * t; };
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export const SPECIES = {
  /* ---------- mammals ---------- */
  wolf: () => mammal({ eye: { iris: 0xb8902a, ir: .72, pr: .26 }, eyeFwd: .72, face: { muzzle: 0xc8c0b0, cheek: 0xd8d0c2, lip: 0x161210, innerEar: 0xd0c6b4, ring: 0x3a3632 }, sl: .52, L: .72, H: .8, hipH: .78, cd: .36, bw: .27, belly: .36, nl: .24, na: 22, nr: .09, hl: .27, hw: .17, hh: .17, ha: 24, sr: .028, mw: .27, mh: .26, ear: [.11, .075], earOut: .25, legT: .058, legK: .6, foot: 'paw', tl: .45, tr: .035, td: 60, brush: .065,
    col: { b: { c: 0x7a756c, cs: true, r: .92 }, v: { c: 0xd8d2c4 }, eye: { c: 0x8a6418, r: .15 }, nose: NOSE, ear: { c: 0x6a655c }, tuft: { c: 0x3a3632 } }, ventral: 0xd8d2c4,
    paint: (c, x, y, z, ny, k) => { if (k === 'b') tmpMix(c, 0x4a4640, sm(.25, .7, ny) * sm(-.4, .1, z) * .45); } }),
  cavelion: () => mammal({ eye: { iris: 0xb08a2c, ir: .74, pr: .3 }, eyeFwd: .85, face: { muzzle: 0xeee2c8, chin: 0xf2eadb, lip: 0x2a1c16, ring: 0xeadfc6, innerEar: 0xd8c8ae }, sl: .3, mw: .42, mh: .38, L: 1.3, H: 1.15, hipH: 1.12, cd: .56, bw: .42, belly: .45, nl: .3, na: 10, nr: .17, hl: .4, hw: .3, hh: .3, ha: 10, sr: .055, ear: [.09, .09], earOut: .5, legT: .13, legK: .72, foot: 'paw', tl: .95, tr: .05, td: 45, tc: 22, tuft: .14,
    col: { b: { c: 0xb89a6a, cs: true, r: .9 }, v: { c: 0xe6d6b4 }, eye: { c: 0x9a7a20, r: .15 }, nose: { c: 0x8a5a48, r: .4 }, ear: { c: 0x7a5a3a }, tuft: { c: 0x3a2a1c } }, ventral: 0xe6d6b4 }),
  machairodus: () => mammal({ eye: { iris: 0xa88a30, ir: .74, pr: .3 }, eyeFwd: .82, face: { muzzle: 0xe8dcbe, chin: 0xf0e6d2, lip: 0x2a1c16, ring: 0xe4d6b8, innerEar: 0xd8c8ae }, sl: .3, mw: .4, mh: .36, L: 1.15, H: 1.05, hipH: 1.0, cd: .52, bw: .4, belly: .45, nl: .3, na: 14, nr: .16, hl: .37, hw: .27, hh: .28, ha: 10, sr: .05, ear: [.08, .08], earOut: .5, legT: .12, legK: .72, foot: 'paw', tl: .55, tr: .06, td: 40,
    col: { b: { c: 0xb8945a, cs: true, r: .9 }, v: { c: 0xe4d0a4 }, eye: { c: 0x9a7a20, r: .15 }, nose: { c: 0x6a4a3a, r: .4 }, ear: { c: 0x7a5a3a }, horn: IVORY }, ventral: 0xe4d0a4,
    paint: (c, x, y, z, ny, k) => { if (k === 'b' && ny > -.3) tmpMix(c, 0x7a5a34, sm(.58, .64, noise(x * 16, y * 16, z * 16)) * .35); },
    extra: (S, K) => { [-1, 1].forEach(s => horn(S, add(side(K.tip, s * .045), mul(K.hu, -.02)), add(side(K.tip, s * .05), [0, -.12, -.04]), add(side(K.tip, s * .05), [0, -.2, -.07]), .022, .006, 'head', 'horn', 3)); } }),
  cavebear: () => mammal({ eye: { iris: 0x4a2c16, ir: .8, pr: .32 }, eyeFwd: .7, er: .07, face: { muzzle: 0x8a6a4c, lip: 0x1a1410, innerEar: 0x6a4e38 }, sl: .4, mw: .36, mh: .3, L: 1.45, H: 1.25, hipH: 1.15, cd: .72, bw: .7, belly: .55, nl: .3, na: 8, nr: .25, hl: .44, hw: .38, hh: .34, ha: 14, sr: .065, ear: [.1, .1], earOut: .5, legT: .19, legK: .85, foot: 'plant', tl: .1, tr: .06, td: 50, hump: .05, blend: .12,
    col: { b: { c: 0x5a3e2c, cs: true, r: .95 }, v: { c: 0x6e5038 }, eye: EYE, nose: NOSE, ear: { c: 0x4a3426 } }, ventral: 0x6e5038 }),
  reindeer: () => mammal({ eye: { iris: 0x2e1c10, ir: .85, pr: .3, pupil: 2 }, eyeFwd: .3, er: .11, face: { muzzle: 0xc8c2b6, lip: 0x2a2420, innerEar: 0xc8bca8 }, sl: .52, L: 1.0, H: 1.1, hipH: 1.12, cd: .52, bw: .38, belly: .5, nl: .42, na: 38, nr: .12, hl: .4, hw: .17, hh: .19, ha: 50, sr: .07, ear: [.14, .07], earOut: .6, legT: .095, legK: .45, foot: 'hoof', tl: .14, tr: .05, td: 70,
    col: { b: { c: 0x8a7a68, cs: true, r: .95 }, v: { c: 0xe2dacb }, eye: EYE, hoof: HOOF, nose: { c: 0x3a302a, r: .5 }, ear: { c: 0x7a6a58 }, horn: { c: 0xcbb894, r: .6 } }, ventral: 0xe2dacb,
    paint: (c, x, y, z, ny, k) => { if (k === 'b') tmpMix(c, 0xe8e0d0, sm(.55, .85, z) * sm(.7, .9, y) * .7); },
    extra: (S, K) => antler(S, add(add(K.hc, mul(K.hu, .085)), [.05, 0, 0]), .95, .028, 3, 'head') }),
  megaloceros: () => mammal({ eye: { iris: 0x2e1c10, ir: .85, pr: .3, pupil: 2 }, eyeFwd: .3, er: .1, face: { muzzle: 0x9a8a72, lip: 0x2a2420, innerEar: 0xb8a488 }, sl: .55, L: 1.55, H: 2.0, hipH: 1.8, cd: .85, bw: .6, belly: .5, nl: .7, na: 42, nr: .2, hl: .58, hw: .24, hh: .27, ha: 50, sr: .09, ear: [.2, .1], earOut: .6, legT: .16, legK: .45, foot: 'hoof', tl: .2, tr: .07, td: 70, hump: .14,
    col: { b: { c: 0x8a6a48, cs: true, r: .95 }, v: { c: 0xd8c09a }, eye: EYE, hoof: HOOF, nose: { c: 0x3a302a, r: .5 }, ear: { c: 0x7a5a3e }, horn: { c: 0xc8b48a, r: .6 } }, ventral: 0xd8c09a,
    extra: (S, K) => antler(S, add(add(K.hc, mul(K.hu, .12)), [.08, 0, 0]), 1.75, .055, 8, 'head', true) }),
  hipparion: () => mammal({ eye: { iris: 0x2a1a10, ir: .85, pr: .32, pupil: 2 }, eyeFwd: .3, er: .11, face: { muzzle: 0x4a3c30, lip: 0x241c16, innerEar: 0x6a5a48 }, sl: .6, mw: .3, mh: .3, L: .95, H: 1.35, hipH: 1.37, cd: .58, bw: .4, belly: .5, nl: .62, na: 52, nr: .14, hl: .55, hw: .19, hh: .24, ha: 62, sr: .085, ear: [.14, .06], earOut: .2, legT: .1, legK: .42, foot: 'hoof', tl: .5, tr: .07, td: 72, tuft: .35, mane: true,
    col: { b: { c: 0x9a7450, cs: true, r: .9 }, v: { c: 0xdcc4a2 }, eye: EYE, hoof: HOOF, nose: { c: 0x3a2e26, r: .5 }, ear: { c: 0x7a5a3a }, mane: { c: 0x3a2a1a }, tuft: { c: 0x3a2a1a } }, ventral: 0xdcc4a2,
    paint: (c, x, y, z, ny, k) => { if (k === 'b') tmpMix(c, 0x3a2a1c, sm(.35, .15, y) * .6); } }),
  eohippus: () => mammal({ eye: { iris: 0x2a1a10, ir: .85, pr: .32, pupil: 2 }, eyeFwd: .3, er: .12, face: { muzzle: 0x5a4a3a, lip: 0x241c16 }, sl: .5, L: .32, H: .36, hipH: .4, cd: .17, bw: .12, belly: .5, nl: .16, na: 35, nr: .045, hl: .16, hw: .06, hh: .07, ha: 45, sr: .02, ear: [.05, .025], earOut: .3, legT: .03, legK: .55, foot: 'paw', tl: .2, tr: .02, td: 50,
    col: { b: { c: 0x7a5a3c, cs: true, r: .9 }, v: { c: 0xc8ae8a }, eye: EYE, nose: NOSE, ear: { c: 0x6a4a30 } }, ventral: 0xc8ae8a,
    paint: (c, x, y, z, ny, k) => { if (k === 'b' && ny > 0) tmpMix(c, 0xd8c4a0, sm(.62, .7, noise(x * 30, y * 30, z * 30)) * .45); } }),
  giraffe: () => mammal({ eye: { iris: 0x2a1a10, ir: .85, pr: .32, pupil: 2 }, eyeFwd: .35, er: .12, face: { muzzle: 0xd8c8a8, lip: 0x3a2c24, innerEar: 0xe0d0b4 }, sl: .55, L: 1.7, H: 3.2, hipH: 2.6, cd: 1.05, bw: .62, belly: .45, nl: 2.0, na: 62, nr: .25, hl: .62, hw: .22, hh: .24, ha: 52, sr: .08, ear: [.2, .08], earOut: .9, legT: .15, legK: .4, foot: 'hoof', tl: .9, tr: .06, td: 80, tuft: .3, mane: true,
    col: { b: { c: 0xead6a8, cs: true, r: .9 }, v: { c: 0xf0e2c4 }, eye: EYE, hoof: HOOF, nose: { c: 0x5a4030, r: .5 }, ear: { c: 0xd8c098 }, mane: { c: 0x8a5a2a }, tuft: { c: 0x2a1c12 }, horn: { c: 0x3a2a1c, r: .7 } }, ventral: 0xf0e2c4,
    /* reticulated patches: dark brown polygons separated by pale lines; legs paler below the knee */
    paint: (c, x, y, z, ny, k) => { if (k === 'b' && y > .9) tmpMix(c, 0x8a4a1c, sm(.08, .16, cells(x * 3.6, y * 3.6, z * 3.6)) * sm(.9, 1.3, y) * .92); },
    extra: (S, K) => { [-1, 1].forEach(s => horn(S, add(side(K.hc, s * .06), mul(K.hu, .1)), add(side(K.hc, s * .07), add(mul(K.hu, .2), mul(K.hd, -.04))), add(side(K.hc, s * .075), add(mul(K.hu, .27), mul(K.hd, -.07))), .035, .042, 'head', 'horn', 2)); } }),
  mammoth: () => mammal({ eye: { iris: 0x3a2414, ir: .8, pr: .34 }, eyeFwd: .45, er: .06, sl: .25, mw: .4, mh: .45, L: 2.1, H: 3.0, hipH: 2.45, cd: 1.5, bw: 1.35, belly: .58, nl: .45, na: 5, nr: .66, hl: .95, hw: .78, hh: 1.0, ha: 25, sr: .16, ear: [.32, .32], earOut: 1.2, legT: .32, legK: .85, foot: 'pillar', tl: .45, tr: .08, td: 72, tuft: .12, hump: .32, blend: .3,
    col: { b: { c: 0x5a3a26, cs: true, r: .95 }, v: { c: 0x6e4a32 }, eye: EYE, hoof: { c: 0x4a3a30, r: .6 }, nose: { c: 0x4a3020, r: .6 }, ear: { c: 0x4a3020 }, tuft: { c: 0x2a1a10 }, tusk: IVORY }, ventral: 0x6e4a32,
    paint: (c, x, y, z, ny, k) => { if (k === 'b') tmpMix(c, 0x3a2416, sm(-.2, -.7, ny) * .5); },
    extra: (S, K) => {
      /* domed skull, trunk curling at the tip, long spiralling tusks */
      S.prims.push(E(add(K.hc, add(mul(K.hu, .42), mul(K.hd, -.15))), [.42, .38, .42], 'head'));
      horn(S, add(K.tip, mul(K.hu, .05)), add(K.tip, [0, -.9, .25]), add(K.tip, [0, -1.75, .35]), .2, .09, 'head', 'b', 4);
      horn(S, add(K.tip, [0, -1.75, .35]), add(K.tip, [0, -2.0, .55]), add(K.tip, [0, -1.85, .7]), .09, .06, 'head', 'b', 2);
      [-1, 1].forEach(s => { const b = add(side(K.tip, s * .22), [0, -.15, -.15]); horn(S, b, add(b, [s * .5, -1.2, 1.1]), add(b, [s * .15, -.35, 2.2]), .1, .05, 'head', 'tusk', 5); });
    } }),
  deinotherium: () => mammal({ eye: { iris: 0x3a2414, ir: .8, pr: .34 }, eyeFwd: .45, er: .06, face: { lip: 0x6e6458 }, sl: .28, mw: .4, mh: .42, L: 2.6, H: 3.8, hipH: 3.3, cd: 1.7, bw: 1.4, belly: .55, nl: .45, na: 5, nr: .72, hl: 1.1, hw: .8, hh: 1.0, ha: 25, sr: .16, legT: .34, legK: .8, foot: 'pillar', tl: .9, tr: .09, td: 75, tuft: .1, blend: .3, kind: 2, feat: .05, bump: .3,
    col: { b: { c: 0x6e6458, cs: true, r: .75 }, v: { c: 0x857a6c }, eye: EYE, hoof: { c: 0x4a4038, r: .6 }, nose: { c: 0x5a5046, r: .6 }, ear: { c: 0x625a50 }, tuft: { c: 0x2a2420 }, tusk: IVORY }, ventral: 0x857a6c,
    extra: (S, K) => {
      horn(S, add(K.tip, mul(K.hu, .05)), add(K.tip, [0, -.7, .25]), add(K.tip, [0, -1.25, .3]), .22, .1, 'head', 'b', 3);
      const jt = add(add(K.tip, mul(K.hu, -.38)), mul(K.hd, -.28));
      S.prims.push(E(jt, [.16, .14, .2], 'jaw', 'b', .08));
      [-1, 1].forEach(s => { const b = add(side(jt, s * .08), [0, -.02, .04]); horn(S, b, add(b, [s * .04, -.42, .02]), add(b, [s * .03, -.62, -.24]), .075, .045, 'jaw', 'tusk', 4); });
      [-1, 1].forEach(s => { const eb = add(add(K.hc, mul(K.hd, -.32)), [s * .4, .02, 0]); S.prims.push(E(add(eb, [s * .04, -.12, -.06]), [.05, .34, .3], 'head', 'ear', .05)); });
    } }),
  rhino: () => mammal({ eye: { iris: 0x3a2414, ir: .8, pr: .34 }, eyeFwd: .2, er: .06, face: { lip: 0x2a221c }, sl: .5, mw: .36, mh: .34, L: 1.9, H: 1.7, hipH: 1.55, cd: .95, bw: .9, belly: .55, nl: .3, na: 0, nr: .45, hl: .75, hw: .36, hh: .4, ha: 40, sr: .14, ear: [.14, .09], earOut: .4, legT: .2, legK: .75, foot: 'hoof', tl: .45, tr: .05, td: 75, tuft: .1, hump: .22, blend: .16,
    col: { b: { c: 0x5a4535, cs: true, r: .95 }, v: { c: 0x7a6450 }, eye: EYE, hoof: HOOF, nose: { c: 0x3a2e26, r: .6 }, ear: { c: 0x4a382a }, tuft: { c: 0x2a2018 }, horn: { c: 0x3a3028, r: .55 } }, ventral: 0x7a6450,
    extra: (S, K) => {
      const n = add(K.tip, add(mul(K.hu, .1), mul(K.hd, -.08)));
      horn(S, n, add(n, add(mul(K.hu, .5), mul(K.hd, .35))), add(n, add(mul(K.hu, .9), mul(K.hd, .3))), .14, .02, 'head', 'horn', 5);
      const n2 = add(n, mul(K.hd, -.3)); horn(S, n2, add(n2, mul(K.hu, .2)), add(n2, add(mul(K.hu, .34), mul(K.hd, .04))), .1, .02, 'head', 'horn', 3);
    } }),
  uintatherium: () => mammal({ eye: { iris: 0x3a2414, ir: .8, pr: .34 }, eyeFwd: .35, er: .07, sl: .45, L: 2.0, H: 1.6, hipH: 1.5, cd: .95, bw: .9, belly: .55, nl: .35, na: 5, nr: .45, hl: .8, hw: .4, hh: .38, ha: 30, sr: .12, ear: [.1, .07], earOut: .4, legT: .2, legK: .75, foot: 'hoof', tl: .4, tr: .06, td: 70, kind: 2, feat: .05, bump: .3,
    col: { b: { c: 0x6a5a5a, cs: true, r: .7 }, v: { c: 0x857676 }, eye: EYE, hoof: HOOF, nose: NOSE, ear: { c: 0x5a4a4a }, horn: { c: 0x7a6a66, r: .6 }, tusk: IVORY }, ventral: 0x857676,
    extra: (S, K) => {
      /* three pairs of bony knobs (on the snout, above the eyes, at the back of the skull) and long upper canines */
      [[.8, .12, .12], [.35, .22, .2], [-.05, .3, .26]].forEach(q => [-1, 1].forEach(s => { const b = add(side(add(K.ne, mul(K.hd, q[0] * .8)), s * .12), mul(K.hu, q[1])); horn(S, b, add(b, mul(K.hu, q[2] * .5)), add(b, add(mul(K.hu, q[2]), [s * .03, 0, 0])), .07, .06, 'head', 'horn', 2); }));
      [-1, 1].forEach(s => { const b = add(side(K.tip, s * .1), add(mul(K.hd, -.15), mul(K.hu, -.1))); horn(S, b, add(b, [0, -.15, .02]), add(b, [0, -.28, -.02]), .035, .01, 'head', 'tusk', 3); });
    } }),
  hare: () => mammal({ eye: { iris: 0x8a5a20, ir: .85, pr: .34 }, eyeFwd: .12, er: .14, face: { muzzle: 0xc8b89a, lip: 0x3a2a22, ring: 0xd8ccb4, innerEar: 0xc89a8a }, sl: .32, mw: .4, mh: .38, L: .28, H: .26, hipH: .32, cd: .14, bw: .13, belly: .5, nl: .06, na: 35, nr: .055, hl: .12, hw: .075, hh: .08, ha: 25, sr: .02, ear: [.14, .045], earOut: .1, legT: .035, legK: .6, foot: 'paw', tl: .06, tr: .03, td: 20, tuft: .05,
    col: { b: { c: 0x9a8a70, cs: true, r: .95 }, v: { c: 0xe8e2d6 }, eye: { c: 0x2a1a08, r: .12 }, nose: { c: 0x6a5048, r: .5 }, ear: { c: 0x8a7a62 }, tuft: { c: 0xf4f2ee } }, ventral: 0xe8e2d6 }),
  cynodont: () => mammal({ eye: { iris: 0x4a3018, ir: .85, pr: .34 }, eyeFwd: .45, er: .12, face: { lip: 0x2a2018 }, sl: .45, L: .22, H: .13, hipH: .13, cd: .08, bw: .08, belly: .5, nl: .05, na: 15, nr: .03, hl: .08, hw: .045, hh: .04, ha: 10, sr: .012, legT: .02, legK: .7, foot: 'plant', tl: .14, tr: .02, td: 15,
    col: { b: { c: 0x8a6a4a, cs: true, r: .9 }, v: { c: 0xc8aa88 }, eye: EYE, nose: NOSE } , ventral: 0xc8aa88 }),
  /* ---------- people ---------- */
  sapiens: () => hominin({ H: 1.7, cloth: true, cloth2: true, hair: true, col: { b: { c: 0xb07848, r: .6 }, cloth: { c: 0x7a5232, r: .9 }, cloth2: { c: 0x5a3e28, r: .9 }, hair: { c: 0x2a1e14, r: .8 }, lip: { c: 0x9a5c4a, r: .5 }, eye: { c: 0x7a4c30, r: .6 } } }),
  australopithecus: () => hominin({ H: 1.15, ape: true, col: { b: { c: 0x4a3426, r: .9 }, eye: { c: 0x2e2018, r: .7 } },
    paint: (c, x, y, z, ny, k) => { if (k === 'b' && y > .95 && z > .02) tmpMix(c, 0x6a4a36, .6); } }),
  /* ---------- two-legged dinosaurs and Gastornis ---------- */
  allosaurus: () => biped({ eye: { iris: 0xc09030, ir: .82, pr: .26 }, eyeFwd: .45, er: .11, extra: (S, K) => [-1, 1].forEach(s => horn(S, add(add(K.hc, mul(K.hd, .08)), add(mul(K.hu, .22), [s * .15, 0, 0])), add(add(K.hc, mul(K.hd, .14)), add(mul(K.hu, .34), [s * .15, 0, 0])), add(add(K.hc, mul(K.hd, .2)), add(mul(K.hu, .38), [s * .14, 0, 0])), .07, .015, 'head', 'b', 3)), H: 2.5, bl: 2.4, bd: 1.6, bw: 1.0, nl: 1.1, na: 30, nr: .38, hl: 1.0, hh: .55, hw: .38, ha: 8, al: .9, tl: 4.6, tr: .42, lt: .3, fl: .55,
    col: { b: { c: 0x7a5034, cs: true, r: .82 }, v: { c: 0xd2b48c }, eye: { c: 0x6a4410, r: .12 }, claw: CLAW, lip: { c: 0x8a6448, r: .7 } }, ventral: 0xd2b48c,
    paint: (c, x, y, z, ny, k) => { if (k === 'b') tmpMix(c, 0x4a3020, Math.max(0, Math.sin(z * 2.2 + Math.sin(y * 1.5) * 1.2) - .35) * sm(-.1, .5, ny) * .6); } }),
  coelophysis: () => biped({ eye: { iris: 0xb08a30, ir: .82, pr: .28 }, eyeFwd: .45, er: .1, H: .8, bl: .7, bd: .38, bw: .24, nl: .55, na: 35, nr: .065, hl: .26, hh: .1, hw: .075, ha: 5, al: .45, tl: 1.45, tr: .1, lt: .07, fl: .2,
    col: { b: { c: 0x9a7a50, cs: true, r: .8 }, v: { c: 0xe2d2ac }, eye: { c: 0x6a4410, r: .12 }, claw: CLAW, lip: { c: 0x8a6a4a, r: .7 } }, ventral: 0xe2d2ac,
    paint: (c, x, y, z, ny, k) => { if (k === 'b') tmpMix(c, 0x5a4024, Math.max(0, Math.sin(z * 9) - .5) * sm(0, .6, ny) * .7); } }),
  velociraptor: () => biped({ eye: { iris: 0xc89a30, ir: .82, pr: .28 }, eyeFwd: .55, er: .1, H: .5, bl: .45, bd: .28, bw: .18, nl: .3, na: 40, nr: .05, hl: .2, hh: .08, hw: .06, ha: 5, al: .32, tl: .95, tr: .07, lt: .055, fl: .13, feathers: true, sickle: true, feat: .015, bump: .5,
    col: { b: { c: 0x6a4a36, cs: true, r: .88 }, v: { c: 0xd0b494 }, eye: { c: 0x8a5a10, r: .12 }, claw: CLAW, lip: { c: 0x5a3e2e, r: .7 }, wing: { c: 0x3e2a1c, r: .9 } }, ventral: 0xd0b494,
    paint: (c, x, y, z, ny, k) => { if (k === 'b') tmpMix(c, 0x2e2018, Math.max(0, Math.sin(z * 22) - .4) * sm(.1, .6, ny) * .5); } }),
  plateosaurus: () => biped({ eye: { iris: 0x8a6a2a, ir: .82, pr: .3 }, eyeFwd: .3, H: 1.8, bl: 1.8, bd: 1.15, bw: .85, nl: 2.2, na: 25, nr: .2, hl: .36, hh: .17, hw: .14, ha: 15, al: 1.05, tl: 3.8, tr: .36, lt: .22, fl: .4, fingers: 4,
    col: { b: { c: 0x7a7a4a, cs: true, r: .82 }, v: { c: 0xd0c89a }, eye: EYE, claw: CLAW, lip: { c: 0x8a845a, r: .7 } }, ventral: 0xd0c89a }),
  parasaurolophus: () => biped({ eye: { iris: 0x7a5a2a, ir: .82, pr: .3 }, eyeFwd: .3, H: 2.5, bl: 2.6, bd: 1.3, bw: 1.0, nl: 1.0, na: 20, nr: .35, hl: .95, hh: .4, hw: .3, ha: 25, al: 1.15, tl: 4.0, tr: .45, lt: .3, fl: .45, duck: true, tailDeep: true, fingers: 4,
    col: { b: { c: 0x6a7a5a, cs: true, r: .82 }, v: { c: 0xd8d0a8 }, eye: EYE, claw: CLAW, beak: { c: 0x3a3428, r: .5 }, crest: { c: 0x8a5a3e, r: .6 } }, ventral: 0xd8d0a8,
    paint: (c, x, y, z, ny, k) => { if (k === 'b') tmpMix(c, 0x4a5a3a, Math.max(0, Math.sin(z * 2.8) - .3) * sm(.1, .7, ny) * .5); },
    extra: (S, K) => horn(S, add(K.hc, add(mul(K.hu, .12), mul(K.hd, .08))), add(K.hc, add(mul(K.hu, .42), mul(K.hd, -.4))), add(K.hc, add(mul(K.hu, .5), mul(K.hd, -1.15))), .09, .075, 'head', 'crest', 5) }),
  gastornis: () => biped({ eye: { iris: 0xc8a030, ir: .82, pr: .3 }, eyeFwd: .45, er: .09, H: 1.0, bl: .75, bd: .8, bw: .6, nl: .5, na: 62, nr: .15, hl: .44, hh: .36, hw: .22, ha: 10, al: .25, tl: .3, tr: .22, lt: .16, fl: .25, beak: true, fingers: 0, kind: 4, feat: .03, bump: .5,
    col: { b: { c: 0x5a4a3a, cs: true, r: .92 }, v: { c: 0x8a7a68 }, eye: { c: 0x8a6a10, r: .12 }, claw: CLAW, beak: { c: 0xc8a050, r: .45 }, wing: { c: 0x4a3c2e, r: .95 } }, ventral: 0x8a7a68 }),
  /* ---------- four-legged dinosaurs ---------- */
  stegosaurus: () => quadDino({ eye: { iris: 0x8a6a2a, ir: .82, pr: .3 }, eyeFwd: .25, fres: .04, L: 3.0, H: 1.75, hipH: 2.6, cd: 1.05, bw: 1.2, belly: .48, nl: .9, na: -15, nr: .3, hl: .55, hw: .22, hh: .22, ha: 20, sr: .07, legT: .28, legK: .75, tl: 4.0, tr: .5, td: 4,
    col: { b: { c: 0x6a7a4a, cs: true, r: .82 }, v: { c: 0xb8b080 }, eye: EYE, hoof: { c: 0x3a3428, r: .6 }, nose: { c: 0x4a5236, r: .6 }, plate: { c: 0x9a6a48, r: .6 }, horn: { c: 0xd8cbb0, r: .45 } }, ventral: 0xb8b080,
    extra: (S, K) => {
      /* two alternating rows of plates, tallest over the hips, and four tail spikes (the "thagomizer") */
      for (let i = 0; i < 17; i++) { const z = K.zs - .1 - i * .4, h = .28 + .62 * Math.sin(Math.PI * Math.min(1, (i + 1.5) / 15)), s = i % 2 ? 1 : -1, y = topAt(S, z);
        if (y < 0) continue;
        S.prims.push(E([s * .09, y + h * .25, z], [h * .45, .065, h * .4], 'root', 'plate', .03, 0, [0, 1, -.12 * s]), E([s * .09 - s * .04 * h, y + h * .62, z - h * .06], [h * .24, .05, h * .34], 'root', 'plate', .04, 0, [0, 1, -.12 * s])); }
      const t = K.te; [-1, 1].forEach(s => [0, .5].forEach(o => horn(S, add(t, [s * .1, .1, .25 + o]), add(t, [s * .35, .35, .1 + o]), add(t, [s * .55, .5, -.1 + o]), .07, .012, 'tail3', 'horn', 2)));
    } }),
  ankylosaurus: () => quadDino({ eye: { iris: 0x7a5a26, ir: .82, pr: .3 }, eyeFwd: .3, fres: .045, L: 2.6, H: 1.4, hipH: 1.55, cd: .85, bw: 1.7, belly: .45, nl: .45, na: -5, nr: .4, hl: .65, hw: .62, hh: .36, ha: 15, sr: .15, legT: .28, legK: .8, tl: 2.8, tr: .45, td: 2,
    col: { b: { c: 0x6a6a4a, cs: true, r: .85 }, v: { c: 0xa8a078 }, eye: EYE, hoof: { c: 0x3a3428, r: .6 }, nose: { c: 0x4a4a36, r: .6 }, horn: { c: 0x8a8460, r: .6 } }, ventral: 0xa8a078,
    extra: (S, K) => {
      /* bony armour: rows of studs, side spikes, horns at the back of the skull, and the tail club */
      for (let r = -3; r <= 3; r++) for (let i = 0; i < 9; i++) { const z = K.zs + .4 - i * .45, x = r * .24, y = 1.5 + .05 - Math.abs(r) * .07 - Math.max(0, z - K.zs) * .2 - Math.max(0, K.zs - 1.3 - z) * .22;
        S.prims.push(C([x, y, z], [x * 1.08, y + .12, z], .09, .03, 'root', 'horn', .03)); }
      for (let i = 0; i < 6; i++) [-1, 1].forEach(s => { const z = K.zs - i * .55; horn(S, [s * .8, 1.1, z], [s * 1.0, 1.08, z], [s * 1.12, 1.05, z - .05], .09, .02, 'root', 'horn', 2); });
      [-1, 1].forEach(s => horn(S, add(side(K.hc, s * .28), mul(K.hu, .12)), add(side(K.hc, s * .38), add(mul(K.hu, .15), mul(K.hd, -.1))), add(side(K.hc, s * .44), add(mul(K.hu, .12), mul(K.hd, -.22))), .06, .015, 'head', 'horn', 2));
      S.prims.push(E(add(K.te, [0, 0, .15]), [.42, .25, .32], 'tail3', 'horn'));
    } }),
  triceratops: () => quadDino({ eye: { iris: 0x8a6a2a, ir: .82, pr: .3 }, eyeFwd: .35, L: 3.0, H: 1.9, hipH: 2.2, cd: 1.15, bw: 1.3, belly: .5, nl: .45, na: 0, nr: .5, hl: 1.45, hw: .7, hh: .8, ha: 22, sr: .15, legT: .3, legK: .8, tl: 2.6, tr: .45, td: 4,
    col: { b: { c: 0x7a6a4a, cs: true, r: .82 }, v: { c: 0xc0b08c }, eye: EYE, hoof: { c: 0x3a3428, r: .6 }, nose: { c: 0x2e2820, r: .5 }, horn: { c: 0xe0d4b4, r: .45 }, frill: { c: 0x8a6a4a, r: .7 } }, ventral: 0xc0b08c,
    paint: (c, x, y, z, ny, k) => { if (k === 'frill') tmpMix(c, 0xd8c8a0, sm(.85, 1.15, Math.hypot(x, y - 2.9)) * .8); },
    extra: (S, K) => {
      /* the bony frill, two long brow horns, a short nose horn and a parrot-like beak */
      const fr = E(add(K.hc, add(mul(K.hu, .4), mul(K.hd, -.62))), [.88, .08, .62], 'head', 'frill', .08, 0, add(mul(K.hu, 1), mul(K.hd, -.8))); fr.w = [1, 0, 0]; S.prims.push(fr);
      [-1, 1].forEach(s => { const b = add(side(K.hc, s * .22), add(mul(K.hu, .3), mul(K.hd, .15))); horn(S, b, add(b, add(mul(K.hu, .55), add(mul(K.hd, .25), [s * .05, 0, 0]))), add(b, add(mul(K.hu, .55), add(mul(K.hd, .95), [s * .08, 0, 0]))), .11, .015, 'head', 'horn', 5); });
      const n = add(K.tip, add(mul(K.hu, .15), mul(K.hd, -.25))); horn(S, n, add(n, mul(K.hu, .15)), add(n, add(mul(K.hu, .3), mul(K.hd, .05))), .08, .015, 'head', 'horn', 3);
    } }),
  brachiosaurus: () => quadDino({ eye: { iris: 0x8a6a2a, ir: .82, pr: .3 }, eyeFwd: .3, L: 4.5, H: 5.4, hipH: 4.2, cd: 2.6, bw: 2.0, belly: .5, nl: 8.5, na: 62, nr: .55, hl: 1.0, hw: .42, hh: .5, ha: 30, sr: .16, legT: .45, legK: .9, tl: 9, tr: .6, td: 8, blend: .4,
    col: { b: { c: 0x7b8a6a, cs: true, r: .85 }, v: { c: 0xc2c0a0 }, eye: EYE, hoof: { c: 0x3a3a30, r: .6 }, nose: { c: 0x5a6a4a, r: .6 } }, ventral: 0xc2c0a0,
    extra: (S, K) => S.prims.push(E(add(K.hc, add(mul(K.hu, .3), mul(K.hd, .15))), [.3, .26, .36], 'head')) })
};

import { SPECIES_B } from './species-b.js';
Object.assign(SPECIES, SPECIES_B);
