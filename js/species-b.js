/* Second batch of species: fish and sharks, sea reptiles, whales, crocodilians, early tetrapods and amphibians,
   pterosaurs and birds, arthropods and Cambrian animals. Measurements in metres, from published sizes; colours follow
   living relatives or common reconstructions (for fossils they are informed guesses). */
import { swimmer, sprawler, flyer, segmented, jointLeg, fin, tint, add, sub, mul, mix, nrm, len } from './anatomy-b.js';
import { E, C } from './creature.js';

function h3(x, y, z) { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }
function noise(x, y, z) { const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz), L = (a, b, t) => a + (b - a) * t;
  return L(L(L(h3(ix, iy, iz), h3(ix + 1, iy, iz), u), L(h3(ix, iy + 1, iz), h3(ix + 1, iy + 1, iz), u), v), L(L(h3(ix, iy, iz + 1), h3(ix + 1, iy, iz + 1), u), L(h3(ix, iy + 1, iz + 1), h3(ix + 1, iy + 1, iz + 1), u), v), w); }
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const EYE = { c: 0x14100c, r: .1 }, CLAW = { c: 0x2a2219, r: .42 }, TOOTH = { c: 0xe8e0c8, r: .35 };

/* crocodile armour: rows of keeled scutes along the back and a double crest down the tail */
function croc(S, K, r) {
  const n = 12;
  for (let i = 0; i < n; i++) { const z = K.zs - i * (K.zs - K.zh) / (n - 1), y = K.yb + K.bd * (.9 + .15 * Math.sin(Math.PI * i / (n - 1))); [.22, .5, .78].forEach(f => S.prims.push(E([f * K.bw * .55, y - f * K.bd * .15, z], [r, r * .7, r * 1.2], 'root', 'scute', r * .3, 1))); }
  for (let i = 0; i < 14; i++) { const t = i / 13, p = mix(K.pts[0], K.pts[4], t), s = 1 - t * .85; p[1] = p[1] + K.bd * .55 * s * 1.2; S.prims.push(E(add(p, [t < .55 ? r * .9 : 0, 0, 0]), [r * .5, r * 1.1 * s + r * .2, r * 1.1], ['tail1', 'tail2', 'tail3', 'tail4'][Math.min(3, Math.floor(t * 4))], 'scute', r * .3, t < .55 ? 1 : 0)); }
}
function crocPaint(c, x, y, z, ny, k, K) {
  if (k === 'b' && z < K.zh && ny > -.3) tint(c, 0x2a2c1c, sm(.2, .7, Math.sin(z * 4.5)) * .45);
  if (k === 'b' && ny > .3) tint(c, 0x2e3220, sm(.6, .72, noise(x * 10, y * 10, z * 10)) * .4);
}

/* dragonflies and griffinflies: huge eyes, a short thorax, a long thin abdomen and two pairs of long narrow wings */
function odonate(Lb, span, body, eyeC) {
  const k = Lb / .29, segs = [];
  for (let i = 0; i < 10; i++) segs.push([-.02 * k - i * .02 * k, .0045 * k, .0045 * k, 0, 'root', 'b']);
  const S = segmented({ segs: segs, res: .0022 * k, col: { b: { c: body, r: .3 }, th: { c: 0x3a3a2a, r: .4 }, eye: { c: eyeC, r: .1 }, wing: { c: 0xdfe8ea, r: .1 }, leg: { c: 0x1a1a16, r: .4 } }, kind: 3, feat: .003 * k, bump: .2, overlap: .7 });
  const P = S.prims, B = S.bones;
  P.push(E([0, .002 * k, .012 * k], [.009 * k, .011 * k, .016 * k], 'root', 'th', .003 * k));
  [-1, 1].forEach(s => P.push(E([s * .0065 * k, .004 * k, .034 * k], [.008 * k, .008 * k, .0075 * k], 'root', 'eye', .002 * k)));
  for (let i = 0; i < 3; i++) [-1, 1].forEach(s => jointLeg(P, [s * .004 * k, -.006 * k, .018 * k - i * .006 * k], s * .012 * k, .01 * k, .0012 * k, 'root', 'leg', 0, .006 * k));
  const ws = span / 2;
  [['wf', [.006 * k, .009 * k, .018 * k], .04 * k, -1], ['wh', [.006 * k, .009 * k, .004 * k], .048 * k, 1]].forEach(function (w) {
    const nm = w[0] + 'L'; B.push([nm, 'root', w[1]]); fin(P, w[1], add(w[1], [ws, .002 * k, w[3] < 0 ? .012 * k : -.03 * k]), w[2], .002 * k, nm, 'wing', [0, 1, 0], 1, .75);
    S.parts.push({ t: 'w', p: w[1], ph: w[3], chain: [nm] }, { t: 'w', p: [-w[1][0], w[1][1], w[1][2]], ph: -w[3], chain: [w[0] + 'R'] });
  });
  S.fres = .0024 * k;
  S.paint = (c, x, y, z, ny, kk) => { if (kk === 'wing') { if (Math.abs(Math.sin(x * 900 / k)) > .97 || Math.abs(Math.sin(z * 700 / k)) > .985) tint(c, 0x3a3a34, .5); if (Math.abs(x) > ws * .82 && Math.abs(x) < ws * .9) tint(c, 0x2a2420, .6); } if (kk === 'b') tint(c, 0x14141a, sm(.6, .95, Math.sin(z * 300 / k)) * .5); };
  return S;
}

export const SPECIES_B = {
  /* ---------- fish and sharks ---------- */
  dunkleosteus: () => swimmer({ L: 3.4, W: .44, D: .55, mx: .3, nb: .5, ped: .14, mouth: .13, mouthY: -.3, eye: [.07, .07], eyeUp: .2,
    caudal: { type: 'het', h: .75, c: .4 }, dorsal: [[.42, .42, .5, .7]], anal: [[.7, .2, .25]], pec: [.32, .55, .3, 30, .7], pel: [.55, .25, .18],
    col: { b: { c: 0x4e565c, cs: true, r: .7 }, armor: { c: 0x857c6a, r: .5 }, plate: { c: 0xc8bea4, r: .35 } }, ventral: 0xc4c0b2, kind: 2, feat: .05, bump: .5,
    extra: (S, K) => {
      /* bony head and shoulder armour, with the shearing jaw plates at the front */
      for (let i = 0; i < 5; i++) { const t = .03 + i * .055, s = K.g(t); S.prims.push(E([0, K.yc(t), K.zA(t)], [K.W * s * 1.06, K.D * s * 1.05, K.L * .045], i < 2 ? 'head' : 'root', 'armor', K.D * .05)); }
      const zf = K.zA(.01); [-1, 1].forEach(s => S.prims.push(E([s * K.W * .12, K.yc(.02) - K.D * .15, zf], [K.W * .1, K.D * .16, K.L * .035], 'head', 'plate', .01)));
      S.prims.push(E([0, K.yc(.03) - K.D * .45, K.zA(.06)], [K.W * .45, K.D * .12, K.L * .06], 'head', 'plate', .02));
    },
    paint: (c, x, y, z, ny, k, K) => { if (k === 'armor') { tint(c, 0x4a4438, sm(.55, .7, noise(x * 4, y * 4, z * 4)) * .5); if (Math.abs(Math.sin(z * 5 + x * 3)) < .06 || Math.abs(Math.sin(y * 7 - z * 2)) < .05) tint(c, 0x2a2620, .6); } } }),
  cladoselache: () => swimmer({ eyeP: { iris: 0x4a4a3a, ir: .9, pr: .45 }, L: 1.45, W: .12, D: .15, mx: .36, nb: .35, ped: .14, mouth: .06, mouthY: -.15, gills: 5, eye: [.07, .022],
    caudal: { type: 'lun', h: .3, c: .14 }, dorsal: [[.32, .17, .16, .55], [.62, .1, .1, .5]], pec: [.27, .3, .14, 25, .45], pel: [.56, .08, .06],
    col: { b: { c: 0x52585c, cs: true, r: .55 } }, ventral: 0xd4d4cc, kind: 2, feat: .01, bump: .25 }),
  megalodon: () => swimmer({ eyeP: { iris: 0x2a2a2a, ir: .9, pr: .5 }, L: 12.6, W: 1.45, D: 1.75, mx: .38, nb: .5, ped: .12, mouth: .13, mouthY: -.48, mouthTilt: .05, gills: 5, eye: [.07, .12], eyeUp: .3,
    caudal: { type: 'lun', h: 2.4, c: 1.1 }, dorsal: [[.36, 1.5, 1.45, .5], [.75, .3, .35, .5]], anal: [[.76, .28, .3]], pec: [.3, 2.4, 1.05, 32, .45], pel: [.58, .55, .45],
    col: { b: { c: 0x56626c, cs: true, r: .5 } }, ventral: 0xdcdcd6, kind: 2, feat: .1, bump: .2 }),
  xenacanthus: () => swimmer({ L: .82, W: .055, D: .07, mx: .28, nb: .4, ped: .3, mouth: .05, mouthY: -.2, gills: 5, eye: [.06, .011], tb: [.42, .62, .8],
    caudal: { type: 'eel', h: .08, c: .2 }, dorsal: [[.4, .05, .32, .15, .8], [.62, .045, .22, .15, .8]], anal: [[.7, .035, .12]], pec: [.2, .13, .07, 30, .5], pel: [.5, .06, .05],
    col: { b: { c: 0x5a5a48, cs: true, r: .6 }, horn: { c: 0xd0c8b0, r: .4 } }, ventral: 0xc8c4a8, kind: 2, feat: .006, bump: .3,
    extra: (S, K) => { const a = [0, K.topY(.12) - .01, K.zA(.12)]; S.prims.push(C(a, add(a, [0, .05, -.12]), .006, .0015, 'head', 'horn', .003)); } }),
  knightia: () => swimmer({ L: .2, W: .022, D: .052, mx: .38, nb: .3, ped: .16, mouth: .04, mouthY: .1, mouthTilt: -.3, eye: [.08, .008], eyeUp: .2,
    caudal: { type: 'fork', h: .05, c: .025 }, dorsal: [[.48, .035, .03, .4]], anal: [[.74, .02, .025]], pec: [.24, .035, .016, 40, .7], pel: [.52, .02, .012],
    col: { b: { c: 0x50687a, cs: true, r: .25 } }, ventral: 0xeef0f0, kind: 0, feat: .004, bump: .2,
    paint: (c, x, y, z, ny, k) => { if (k === 'b') tint(c, 0x2e4256, sm(.35, .8, ny) * .6); } }),
  pike: () => swimmer({ eyeP: { iris: 0xc8b050, ir: .92, pr: .42 }, eyeFwd: .35, L: .85, W: .055, D: .07, mx: .5, nb: .05, ped: .3, mouth: .16, mouthY: -.1, eye: [.11, .011], eyeUp: .4,
    caudal: { type: 'fork', h: .11, c: .06 }, dorsal: [[.78, .07, .09, .45]], anal: [[.8, .06, .08]], pec: [.2, .07, .035, 35, .7], pel: [.55, .05, .03],
    col: { b: { c: 0x4c5a30, cs: true, r: .45 }, fin: { c: 0x8a6a3a, r: .5 } }, ventral: 0xe2dec4, kind: 0, feat: .007, bump: .25,
    extra: (S, K) => { /* the long, flat 'duck-bill' snout */ S.prims.push(E([0, K.yc(.05), K.zA(.05)], [K.W * .55, K.D * .32, K.L * .07], 'head', 'b', K.D * .1)); },
    paint: (c, x, y, z, ny, k) => { if (k === 'b' && ny > -.4) tint(c, 0xcfd09a, sm(.66, .72, noise(x * 160, y * 110, z * 70)) * .6); if (k === 'fin') tint(c, 0x2a2a1a, sm(.5, .6, noise(x * 60, y * 60, z * 60)) * .6); } }),
  ceratodus: () => swimmer({ L: 1.35, W: .13, D: .15, mx: .35, nb: .65, ped: .3, mouth: .05, mouthY: -.2, eye: [.06, .014], eyeUp: .35, tb: [.45, .65, .84],
    caudal: { type: 'round', h: .2, c: .26 }, dorsal: [[.55, .09, .42, .2, .9]], anal: [[.78, .06, .2]], pec: [.2, .24, .08, 35, .6, .55], pel: [.55, .16, .06],
    col: { b: { c: 0x5c5a3a, cs: true, r: .5 } }, ventral: 0xc4bc98, kind: 0, feat: .03, bump: .45,
    paint: (c, x, y, z, ny, k) => { if (k === 'b') tint(c, 0x2e2c1a, sm(.6, .72, noise(x * 9, y * 9, z * 9)) * .45); } }),
  ostracoderm: () => swimmer({ L: .3, W: .055, D: .035, mx: .22, nb: .45, ped: .35, mouth: .02, mouthY: -.6, eye: [.06, .005], eyeUp: .5,
    caudal: { type: 'mosa', h: .05, c: .03 }, col: { b: { c: 0x6a6658, cs: true, r: .6 }, armor: { c: 0x8a826c, r: .45 } }, ventral: 0xb8b09a, kind: 0, feat: .004, bump: .5,
    extra: (S, K) => {
      /* broad head shield with a pointed rostrum and a spine at the back */
      S.prims.push(E([0, K.yc(.17), K.zA(.17)], [K.W * 1.15, K.D * .95, K.L * .19], 'head', 'armor', .004));
      S.prims.push(C([0, K.yc(.03), K.zA(.04)], [0, K.yc(0) - .003, K.zA(0) + .045], .011, .003, 'head', 'armor', .004));
      const sp = [0, K.topY(.32), K.zA(.32)]; S.prims.push(C(sp, add(sp, [0, .02, -.035]), .005, .001, 'root', 'armor', .003));
      [-1, 1].forEach(s => S.prims.push(C([s * K.W * .9, K.yc(.32), K.zA(.32)], [s * K.W * 1.25, K.yc(.32) - .004, K.zA(.42)], .006, .002, 'root', 'armor', .003)));
    },
    paint: (c, x, y, z, ny, k) => { if (k === 'armor') tint(c, 0x4a4438, sm(.5, .6, noise(x * 220, y * 220, z * 220)) * .35); } }),
  /* ---------- crocodilians, early tetrapods, Dimetrodon ---------- */
  crocodylus: () => sprawler({ teeth: 16, er: .032, eyeP: { iris: 0x8a8a3a, pupil: 1, pr: .32 }, L: 1.1, bw: .3, bd: .17, ul: .22, ll: .14, lr: .05, spread: 18, hl: .62, hw: .15, hh: .1, sn: .66, snw: .5, snh: .55, nl: .22, ha: 3, eyeUp: .85, eyeOut: .55, er: .025, eyeBump: true, nostrilBump: true,
    tl: 1.75, tr: .15, tH: 1.35, tdrop: .05, arch: .15, toes: 4,
    col: { b: { c: 0x4c5236, cs: true, r: .7 }, v: { c: 0xcfc6a0, r: .6 }, scute: { c: 0x3e4430, r: .65 }, eye: { c: 0x8a7a20, r: .1 } }, ventral: 0xcfc6a0, kind: 0, feat: .045, bump: .9,
    extra: (S, K) => croc(S, K, .024), paint: (c, x, y, z, ny, k, K) => crocPaint(c, x, y, z, ny, k, K) }),
  deinosuchus: () => sprawler({ teeth: 16, eyeP: { iris: 0x8a7a34, pupil: 1, pr: .32 }, L: 2.7, bw: .78, bd: .44, ul: .5, ll: .34, lr: .13, spread: 18, hl: 1.55, hw: .42, hh: .25, sn: .62, snw: .6, snh: .55, nl: .55, ha: 3, eyeUp: .85, eyeOut: .55, er: .055, eyeBump: true, nostrilBump: true,
    tl: 4.3, tr: .38, tH: 1.35, tdrop: .05, arch: .15, toes: 4,
    col: { b: { c: 0x46492f, cs: true, r: .7 }, v: { c: 0xc8c09a, r: .6 }, scute: { c: 0x383c28, r: .65 }, eye: { c: 0x8a7a20, r: .1 } }, ventral: 0xc8c09a, kind: 0, feat: .11, bump: .9,
    extra: (S, K) => croc(S, K, .06), paint: (c, x, y, z, ny, k, K) => crocPaint(c, x, y, z, ny, k, K) }),
  phytosaur: () => sprawler({ teeth: 22, eyeP: { iris: 0x8a7a34, pupil: 1, pr: .32 }, L: 1.35, bw: .34, bd: .2, ul: .26, ll: .17, lr: .06, spread: 20, hl: .95, hw: .14, hh: .11, sn: .76, snw: .32, snh: .42, nl: .26, ha: 2, eyeUp: .85, eyeOut: .55, er: .028, eyeBump: true,
    tl: 2.0, tr: .17, tH: 1.4, tdrop: .05, arch: .15, toes: 4,
    col: { b: { c: 0x5a5236, cs: true, r: .7 }, v: { c: 0xc8bc98, r: .6 }, scute: { c: 0x464028, r: .65 }, eye: { c: 0x8a7a20, r: .1 } }, ventral: 0xc8bc98, kind: 0, feat: .05, bump: .9,
    extra: (S, K) => { croc(S, K, .028); /* nostrils on a raised mound just in front of the eyes, not at the snout tip */ S.prims.push(E(add(K.hc, add(mul(K.hd, .2), mul(K.hu, .1))), [.045, .04, .06], 'head', 'b', .02)); },
    paint: (c, x, y, z, ny, k, K) => crocPaint(c, x, y, z, ny, k, K) }),
  dimetrodon: () => sprawler({ eyeP: { iris: 0x9a7a2a }, eyeFwd: .4, L: 1.2, bw: .28, bd: .26, ul: .3, ll: .27, lr: .065, spread: 42, hl: .46, hw: .11, hh: .17, sn: .5, snw: .7, snh: .85, nl: .2, nup: .05, ha: 8, eyeUp: .5, eyeOut: .8, er: .022,
    tl: 1.7, tr: .11, tH: 1.2, tdrop: .2, arch: .3, toes: 5,
    col: { b: { c: 0x6a5838, cs: true, r: .75 }, v: { c: 0xc8b48a, r: .7 }, mem: { c: 0x9a6a42, r: .6 }, spine: { c: 0xa88a62, r: .5 } }, ventral: 0xc8b48a, kind: 0, feat: .025, bump: .7,
    extra: (S, K) => {
      /* the sail: long spines from the backbone with skin between them, tallest over the middle of the back */
      const n = 22;
      for (let i = 0; i < n; i++) { const t = i / (n - 1), z = K.zs + .12 - t * (K.zs - K.zh + .2), h = 1.05 * Math.sin(Math.PI * (.08 + t * .84)), y = K.yb + K.bd * .75;
        S.prims.push(C([0, y, z], [0, y + h, z - h * .08], .009, .003, t > .7 ? 'root' : t > .3 ? 'root' : 'chest', 'spine', .006)); }
      const m = E([0, K.yb + K.bd * .75 + .42, (K.zs + K.zh) / 2 - .04], [.014, .52, (K.zs - K.zh) * .62], 'root', 'mem', .02); S.prims.push(m);
      S.prims.push(E([0, K.yb + K.bd * .75, (K.zs + K.zh) / 2], [.03, .06, (K.zs - K.zh) * .6], 'root', 'b', .03));
      /* teeth of two sizes (the name means 'two measures of teeth') show as a pale line */
    },
    paint: (c, x, y, z, ny, k) => { if (k === 'mem') tint(c, 0x4a3020, sm(.3, .9, Math.sin(z * 18)) * .5 * sm(.5, 1.2, y)); if (k === 'b' && ny > .2) tint(c, 0x4a3c24, sm(.55, .7, noise(x * 8, y * 8, z * 8)) * .4); } }),
  eryops: () => sprawler({ eyeP: { iris: 0x9a8a3a, pupil: 2 }, L: .72, bw: .27, bd: .14, ul: .16, ll: .1, lr: .05, spread: 18, hl: .42, hw: .22, hh: .075, sn: .55, snw: .85, snh: .7, nl: .08, ha: 4, eyeUp: .9, eyeOut: .45, er: .022, eyeBump: true,
    tl: .62, tr: .1, tH: 1.25, tdrop: .1, arch: .25, toes: 4,
    col: { b: { c: 0x5a5638, cs: true, r: .55 }, v: { c: 0xc0b48a, r: .5 } }, ventral: 0xc0b48a, kind: 2, feat: .02, bump: .5,
    paint: (c, x, y, z, ny, k) => { if (k === 'b' && ny > -.2) tint(c, 0x2e2c1c, sm(.55, .66, noise(x * 14, y * 14, z * 14)) * .55); } }),
  tiktaalik: () => sprawler({ eyeP: { iris: 0x9a8a50, ir: .95, pr: .42 }, L: .55, bw: .16, bd: .1, ul: .12, ll: .1, lr: .035, spread: 15, finLimbs: true, hl: .34, hw: .14, hh: .065, sn: .5, snw: .85, snh: .7, nl: .1, ha: 3, eyeUp: .95, eyeOut: .45, er: .016, eyeBump: true,
    tl: .8, tr: .075, tH: 1.6, tdrop: .03, tailFin: true, arch: .2,
    col: { b: { c: 0x6a684a, cs: true, r: .5 }, v: { c: 0xd0c8a4, r: .5 } }, ventral: 0xd0c8a4, kind: 0, feat: .018, bump: .5,
    paint: (c, x, y, z, ny, k) => { if (k === 'b' && ny > -.2) tint(c, 0x3a3826, sm(.58, .7, noise(x * 16, y * 16, z * 16)) * .5); } }),
  frog: () => {
    /* a squat body, a wide head with bulging eyes, short arms and long folded hind legs */
    const P = [], B = [['root', null, [0, .045, 0]], ['head', 'root', [0, .05, .045]], ['armL', 'root', [.028, .035, .04]], ['farmL', 'armL', [.045, .02, .05]], ['thighL', 'root', [.028, .03, -.04]], ['shinL', 'thighL', [.07, .028, -.005]], ['footL', 'shinL', [.05, .01, -.065]]];
    P.push(E([0, .045, -.01], [.042, .028, .055], 'root', 'b', .012, 0, [0, .25, 1]), E([0, .048, .05], [.046, .022, .035], 'head', 'b', .012));
    P.push(E([.026, .068, .058], [.013, .013, .013], 'head', 'eye', .004, 1), E([.026, .062, .056], [.016, .012, .016], 'head', 'b', .005, 1));
    P.push(C([.028, .035, .04], [.045, .02, .05], .009, .007, 'armL', 'b', .005, 1), C([.045, .02, .05], [.047, .004, .062], .007, .005, 'farmL', 'b', .004, 1));
    P.push(E([.05, .028, -.022], [.018, .016, .032], 'thighL', 'b', .008, 1, [.8, 0, .6]), C([.07, .028, -.005], [.05, .012, -.065], .011, .007, 'shinL', 'b', .006, 1), C([.05, .008, -.065], [.075, .004, -.02], .007, .004, 'footL', 'b', .004, 1));
    [-.4, 0, .4].forEach(a => P.push(C([.075, .004, -.02], [.075 + Math.sin(a) * .02, .003, -.02 + Math.cos(a) * .022], .004, .002, 'footL', 'b', .002, 1)));
    return { res: .0045, blend: .01, bones: B, prims: P, rig: { knee: 12, neck: [.6] },
      parts: [{ t: 'l', p: [.028, .035, .04], ph: 0, chain: ['armL', 'farmL'] }, { t: 'l', p: [-.028, .035, .04], ph: 0, chain: ['armR', 'farmR'] }, { t: 'l', p: [.028, .03, -.04], ph: 0, chain: ['thighL', 'shinL', 'footL'], fx: [0, .6, -.6], lv: [0, -.5, .4] }, { t: 'l', p: [-.028, .03, -.04], ph: 0, chain: ['thighR', 'shinR', 'footR'], fx: [0, .6, -.6], lv: [0, -.5, .4] }, { t: 'h', p: [0, .05, .045], chain: ['head'] }],
      col: { b: { c: 0x4e6a2e, cs: true, r: .3 }, eye: { c: 0x8a6a1a, r: .05 } }, ventral: 0xd8d4a8, kind: 2, feat: .004, bump: .4, eye: { iris: 0xb08a2a, ir: .9, pr: .4, pupil: 2 }, eyeFwd: .35, eyeUp: .4,
      paint: (c, x, y, z, ny, k) => { if (k === 'b' && ny > 0) tint(c, 0x2a3a18, sm(.6, .68, noise(x * 90, y * 90, z * 90)) * .7); if (k === 'b' && Math.abs(Math.abs(x) - .03) < .004 && ny > .3) tint(c, 0xa8a060, .6); } };
  },
  turtle: () => {
    /* domed shell (carapace) over a flat plastron, neck and head, four webbed feet */
    const P = [], B = [['root', null, [0, .06, 0]], ['neck1', 'root', [0, .055, .16]], ['head', 'neck1', [0, .07, .25]], ['flfL', 'root', [.12, .04, .1]], ['flhL', 'root', [.11, .04, -.12]], ['tail1', 'root', [0, .04, -.19]]];
    P.push(E([0, .065, 0], [.15, .065, .2], 'root', 'shell', .01), E([0, .035, 0], [.145, .025, .19], 'root', 'v', .01), E([0, .055, 0], [.155, .02, .205], 'root', 'shell', .006));
    P.push(C([0, .05, .14], [0, .068, .25], .026, .022, 'neck1', 'b', .01), E([0, .072, .28], [.026, .022, .036], 'head', 'b', .008), E([.02, .08, .29], [.006, .006, .006], 'head', 'eye', .002, 1));
    fin(P, [.11, .04, .1], [.21, .02, .16], .06, .01, 'flfL', 'b', [0, 1, 0], 1, .7); fin(P, [.1, .04, -.12], [.17, .02, -.2], .055, .01, 'flhL', 'b', [0, 1, 0], 1, .7);
    P.push(C([0, .045, -.18], [0, .04, -.24], .015, .004, 'tail1', 'b', .006));
    return { res: .006, blend: .012, bones: B, prims: P, rig: { neck: [.5, .5] },
      parts: [{ t: 'w', p: [.12, .04, .1], ph: 1, chain: ['flfL'] }, { t: 'w', p: [-.12, .04, .1], ph: -1, chain: ['flfR'] }, { t: 'w', p: [.11, .04, -.12], ph: -1, chain: ['flhL'] }, { t: 'w', p: [-.11, .04, -.12], ph: 1, chain: ['flhR'] }, { t: 'h', p: [0, .055, .16], chain: ['neck1', 'head'] }],
      col: { b: { c: 0x3e4430, r: .5 }, shell: { c: 0x3a3a26, r: .35 }, v: { c: 0xc8a860, r: .45 } }, kind: 2, feat: .01, bump: .3, eye: { iris: 0x8a7a30, ir: .85, pr: .35 }, eyeFwd: .4,
      paint: (c, x, y, z, ny, k) => {
        if (k === 'shell') { const sz = Math.abs(Math.sin(z * 26 + .5)), sx = Math.abs(Math.sin(x * 22)); if ((sz < .1 && ny > .3) || (sx < .1 && ny > .5)) tint(c, 0x1e1e14, .6); if (y < .07 && Math.abs(y - .056) < .006) tint(c, 0xa83a20, .7); }
        if (k === 'b' && z > .13 && Math.abs(Math.sin(x * 120)) < .25) tint(c, 0xd8c050, .7);
      } };
  },
  /* ---------- birds and pterosaurs ---------- */
  bird: () => flyer({ bl: .1, bh: .062, bw: .058, nl: .045, na: 40, hr: .032, beak: [.034, .011], span: .33, chord: .12, leg: .07, tail: 'fan', tailL: .13,
    col: { b: { c: 0x5a4e44, cs: true, r: .7 }, wing: { c: 0x4a4038, r: .7 }, beak: { c: 0x2a2622, r: .35 }, leg: { c: 0x3a3430, r: .5 } }, ventral: 0xd6cfc0, feat: .012,
    paint: (c, x, y, z, ny, k) => { if (k === 'wing' && Math.abs(x) > .15) tint(c, 0x2a2420, .5); if (k === 'wing' && Math.abs(x) < .14 && Math.abs(x) > .06) tint(c, 0x8a7a68, sm(.4, .7, Math.sin(z * 90)) * .35); } }),
  archaeopteryx: () => flyer({ bl: .075, bh: .05, bw: .045, nl: .06, na: 45, hr: .026, beak: [.03, .011], toothy: true, claws: true, span: .25, chord: .1, leg: .09, tail: 'feather', tailL: .22,
    col: { b: { c: 0x3e342a, cs: true, r: .7 }, wing: { c: 0x2a2620, r: .65 }, leg: { c: 0x4a3c2e, r: .5 } }, ventral: 0x8a7a64, feat: .01,
    paint: (c, x, y, z, ny, k) => { if (k === 'wing' && Math.abs(x) > .18) tint(c, 0x14120e, .6); } }),
  pteranodon: () => flyer({ bl: .3, bh: .15, bw: .13, nl: .42, na: 25, nr: .055, hr: .1, beak: [.85, .11], beakDown: .02, crest: [.62, .28], span: 2.85, chord: .85, membrane: true, leg: .42, tail: 'none', tailL: .08, kind: 2,
    col: { b: { c: 0xe0dcd4, cs: true, r: .5 }, mem: { c: 0x5a4a42, r: .6 }, crest: { c: 0xb04a2a, r: .5 }, beak: { c: 0xd8c08a, r: .4 }, leg: { c: 0x7a6a5a, r: .5 } }, ventral: 0xf2f0ea, feat: .03, bump: .2,
    paint: (c, x, y, z, ny, k) => { if (k === 'mem') tint(c, 0x2e2420, sm(.5, 2.6, Math.abs(x)) * .45); if (k === 'crest') tint(c, 0x2a1a14, sm(-.2, .4, z) * .5); } }),
  rhamphorhynchus: () => flyer({ bl: .1, bh: .05, bw: .045, nl: .1, na: 25, nr: .02, hr: .04, beak: [.09, .022], toothy: true, span: .82, chord: .2, membrane: true, leg: .1, tail: 'vane', tailL: .45, kind: 2,
    col: { b: { c: 0x6a5a44, cs: true, r: .6 }, mem: { c: 0x7a5a42, r: .6 }, leg: { c: 0x5a4a3a, r: .5 } }, ventral: 0xc8b898, feat: .008, bump: .2,
    paint: (c, x, y, z, ny, k) => { if (k === 'mem') tint(c, 0x3a2a1e, sm(.3, .8, Math.abs(x)) * .45); } }),
  /* ---------- arthropods and Cambrian animals ---------- */
  trilobite: () => {
    /* head shield (cephalon) with a raised glabella, crescent eyes and cheek spines; ten thorax segments, each a raised
       axial ring and two flat side lobes; a tail shield (pygidium) */
    const segs = [[.1, .085, .016, .02, 'root', 'b']], P0 = [];
    const S = segmented({ segs: segs, res: .0045, col: { b: { c: 0x6e604e, r: .45 }, ax: { c: 0x5a4c3c, r: .4 }, eye: { c: 0x2a2418, r: .2 } }, kind: 3, feat: .006, bump: .5 });
    const P = S.prims;
    P.push(E([0, .03, .1], [.022, .02, .042], 'root', 'ax', .006), E([0, .018, .075], [.09, .014, .045], 'root', 'b', .006));
    [-1, 1].forEach(s => { P.push(E([s * .038, .032, .095], [.012, .01, .016], 'root', 'eye', .003)); P.push(C([s * .082, .012, .05], [s * .098, .008, -.07], .008, .002, 'root', 'b', .003)); });
    for (let i = 0; i < 10; i++) { const z = .035 - i * .013, w = .078 - i * .003; P.push(E([0, .027, z], [.02, .016, .0075], 'root', 'ax', .003), E([0, .016, z], [w, .009, .0068], 'root', 'b', .003)); }
    P.push(E([0, .016, -.115], [.058, .013, .03], 'root', 'b', .006), E([0, .024, -.11], [.016, .012, .028], 'root', 'ax', .004));
    [-1, 1].forEach(s => P.push(C([s * .015, .008, .13], [s * .05, .006, .2], .003, .001, 'root', 'leg', .002)));
    return S;
  },
  eurypterid: () => {
    const segs = [];
    for (let i = 0; i < 7; i++) { const t = i / 6; segs.push([.42 - i * .1, .28 - .04 * Math.abs(t - .3) * 3, .06, .08, 'root', 'b']); }
    for (let i = 0; i < 5; i++) segs.push([-.28 - i * .12, .12 - i * .014, .055 - i * .004, .08, 'tail1', 'b']);
    const S = segmented({ segs: segs, res: .014, fres: .011, col: { b: { c: 0x6a4a34, r: .45 }, leg: { c: 0x7a5a40, r: .5 } }, kind: 3, feat: .04, bump: .4, overlap: .62,
      bones: [['tail1', 'root', [0, .08, -.25]]], paint: (c, x, y, z, ny, k) => { if (k === 'b' && ny > .2) tint(c, 0x4a3020, sm(.6, .72, noise(x * 12, y * 12, z * 12)) * .4); } });
    const P = S.prims;
    P.push(E([0, .09, .66], [.25, .055, .19], 'root', 'b', .02));
    [-1, 1].forEach(s => P.push(E([s * .09, .14, .7], [.04, .025, .055], 'root', 'eye', .01)));
    P.push(C([0, .08, -.85], [0, .1, -1.35], .04, .006, 'tail1', 'b', .02));
    [-1, 1].forEach(s => {
      fin(P, [s * .22, .07, .58], [s * .62, .05, .32], .17, .015, 'root', 'leg', [0, 1, 0], 0, .9);
      for (let j = 0; j < 4; j++) jointLeg(P, [s * .2, .06, .78 - j * .06], s * (.32 + j * .04), .06, .018, 'root', 'leg', 0, .12 - j * .06);
      P.push(C([s * .05, .05, .84], [s * .08, .05, .97], .02, .008, 'root', 'leg', .01));
    });
    return S;
  },
  arthropleura: () => {
    const segs = [], n = 26;
    for (let i = 0; i < n; i++) { const t = i / (n - 1); segs.push([1.25 - t * 2.5, .22 * (1 - .4 * Math.pow(Math.abs(t - .45) * 1.8, 2)), .045, .1, 'root', 'b']); }
    const S = segmented({ segs: segs, res: .018, col: { b: { c: 0x4a3a2c, r: .45 }, rim: { c: 0x9a7a52, r: .5 }, leg: { c: 0x5a4636, r: .5 } }, kind: 3, feat: .05, bump: .5, overlap: .8, segBlend: .01 });
    const P = S.prims;
    segs.forEach(function (g, i) { if (i % 1 === 0) [-1, 1].forEach(s => { P.push(E([s * g[1] * .95, g[3] - .01, g[0]], [g[1] * .22, .018, .03], 'root', 'rim', .008)); jointLeg(P, [s * g[1] * .55, .06, g[0]], s * (g[1] * .6 + .06), .06, .012, 'root', 'leg', 0); }); });
    P.push(E([0, .1, 1.32], [.14, .07, .08], 'root', 'b', .02));
    [-1, 1].forEach(s => P.push(C([s * .06, .1, 1.38], [s * .14, .12, 1.55], .012, .004, 'root', 'leg', .006)));
    return S;
  },
  beetle: () => {
    /* head, pronotum and the domed wing cases (elytra); six legs that walk */
    const S = segmented({ segs: [], res: .0028, y0: .03, col: { b: { c: 0x1e1a16, r: .2 }, ely: { c: 0x2c2018, r: .12 }, leg: { c: 0x1a1612, r: .3 } }, kind: 3, feat: .004, bump: .2 });
    const P = S.prims;
    P.push(E([0, .032, -.02], [.034, .024, .052], 'root', 'ely', .004), E([0, .03, .045], [.028, .018, .02], 'root', 'b', .004), E([0, .026, .07], [.017, .012, .014], 'root', 'b', .003));
    [-1, 1].forEach(s => { P.push(E([s * .013, .03, .078], [.005, .005, .005], 'root', 'eye', .001)); P.push(C([s * .008, .026, .082], [s * .03, .034, .11], .002, .001, 'root', 'leg', .001)); });
    const B = S.bones;
    [[.04, 1], [.02, -1], [-.005, 1]].forEach(function (L, i) {
      const z = L[0], nm = 'leg' + i + 'L', root = [.02, .022, z]; B.push([nm, 'root', root]);
      jointLeg(P, root, .04, .022, .0028, nm, 'leg', 1, (i - 1) * .02);
      S.parts.push({ t: 'l', p: root, ph: L[1] > 0 ? 0 : Math.PI, chain: [nm], fx: [.3] }, { t: 'l', p: [-root[0], root[1], root[2]], ph: L[1] > 0 ? Math.PI : 0, chain: [nm.replace(/L$/, 'R')], fx: [.3] });
    });
    S.rig.knee = 20;
    S.paint = (c, x, y, z, ny, k) => { if (k === 'ely' && Math.abs(x) < .0015) tint(c, 0x0a0806, .8); };
    return S;
  },
  bee: () => {
    const S = segmented({ segs: [], res: .0025, y0: 0, col: { b: { c: 0x2a2016, r: .7 }, fur: { c: 0x8a6a30, r: .85 }, abd: { c: 0xc89a2a, r: .6 }, leg: { c: 0x1e1810, r: .5 }, wing: { c: 0xc8d0d4, r: .15 } }, kind: 1, feat: .003, bump: .5 });
    const P = S.prims, B = S.bones;
    P.push(E([0, .004, .012], [.016, .016, .02], 'root', 'fur', .004), E([0, .002, .035], [.012, .012, .01], 'root', 'b', .003), E([0, -.004, -.03], [.016, .015, .034], 'root', 'abd', .004, 0, [0, -.2, 1]));
    [-1, 1].forEach(s => { P.push(E([s * .009, .005, .038], [.005, .008, .006], 'root', 'eye', .001)); P.push(C([s * .004, .008, .043], [s * .012, .02, .058], .0012, .001, 'root', 'leg', .001)); });
    for (let i = 0; i < 3; i++) [-1, 1].forEach(s => jointLeg(P, [s * .008, -.006, .014 - i * .008], s * .022, .02, .0016, 'root', 'leg', 0, .002 - i * .008));
    [['wf', [.01, .015, .018], [.07, .02, -.005], .03, 1], ['wh', [.01, .014, .004], [.05, .016, -.02], .02, -1]].forEach(function (w) { const nm = w[0] + 'L'; B.push([nm, 'root', w[1]]); fin(P, w[1], w[2], w[3], .0015, nm, 'wing', [0, 1, 0], 1, .7); S.parts.push({ t: 'w', p: w[1], ph: w[4], chain: [nm] }, { t: 'w', p: [-w[1][0], w[1][1], w[1][2]], ph: -w[4], chain: [w[0] + 'R'] }); });
    S.paint = (c, x, y, z, ny, k) => { if (k === 'abd' && Math.sin(z * 260) > .3) tint(c, 0x1a120a, .85); if (k === 'wing') tint(c, 0x6a5a40, sm(.85, 1, Math.abs(Math.sin(x * 300 + z * 100))) * .4); };
    return S;
  },
  butterfly: () => {
    const S = segmented({ segs: [[.02, .006, .006, 0, 'root', 'b'], [0, .007, .007, 0, 'root', 'b'], [-.025, .005, .005, 0, 'root', 'b'], [-.045, .004, .004, 0, 'root', 'b']], res: .002, col: { b: { c: 0x2a2420, r: .7 }, wing: { c: 0xd8782a, r: .7 }, leg: { c: 0x1e1a16, r: .5 } }, kind: 2, feat: .003, bump: .1 });
    const P = S.prims, B = S.bones;
    P.push(E([0, .002, .032], [.006, .006, .006], 'root', 'b', .002));
    [-1, 1].forEach(s => P.push(C([s * .002, .006, .035], [s * .016, .02, .07], .0016, .0014, 'root', 'leg', .0007), E([s * .016, .02, .07], [.0016, .0016, .003], 'root', 'leg', .0005)));
    B.push(['wingL', 'root', [.004, .004, .005]]);
    const w1 = E([.045, .004, .02], [.042, .0018, .03], 'wingL', 'wing', .002, 1, [.35, 0, 1]), w2 = E([.035, .002, -.018], [.032, .0018, .03], 'wingL', 'wing', .002, 1, [-.5, 0, 1]);
    w1.w = [1, 0, -.35]; w2.w = [1, 0, .5]; w1.d = [.35, 0, 1]; w2.d = [-.5, 0, 1]; P.push(w1, w2);
    S.parts.push({ t: 'w', p: [.004, .004, .005], ph: 1, chain: ['wingL'] }, { t: 'w', p: [-.004, .004, .005], ph: -1, chain: ['wingR'] });
    S.fres = .0018;
    S.paint = (c, x, y, z, ny, k) => {
      if (k !== 'wing') return; const ax = Math.abs(x), r = Math.hypot(ax - .004, z);
      if (r > .062 || (z < -.01 && r > .046)) tint(c, 0x14100c, .9); else if (Math.abs(Math.sin(Math.atan2(z, ax) * 7)) < .12) tint(c, 0x1a1410, .75);
      if ((r > .064 && r < .072 && Math.sin(Math.atan2(z, ax) * 20) > .2) || (r > .048 && r < .054 && z < -.01 && Math.sin(Math.atan2(z, ax) * 18) > .3)) tint(c, 0xf0ece0, .9);
    };
    return S;
  },
  dragonfly: () => odonate(.29, .36, 0x2a6a8a, 0x8acad8),
  meganeura: () => odonate(.48, .66, 0x4a5a3a, 0x9a8a5a),
  anomalocaris: () => {
    /* streamlined segmented body, swimming flaps along both sides, stalked eyes, two spiny grasping appendages, tail fan */
    const segs = [];
    for (let i = 0; i < 11; i++) { const t = i / 10; segs.push([.16 - t * .34, .065 * (1 - t * .55), .022 * (1 - t * .4), 0, t > .6 ? 'tail1' : 'root', 'b']); }
    const S = segmented({ segs: segs, res: .005, fres: .0032, bones: [['tail1', 'root', [0, 0, -.06]]], col: { b: { c: 0x9a5a44, r: .45 }, leg: { c: 0xb8705a, r: .45 }, fin: { c: 0x8a5040, r: .45 } }, kind: 3, feat: .006, bump: .3, overlap: .7 });
    const P = S.prims, B = S.bones;
    P.push(E([0, .004, .2], [.04, .022, .035], 'root', 'b', .006));
    [-1, 1].forEach(s => { P.push(C([s * .025, .015, .2], [s * .05, .03, .21], .005, .004, 'root', 'b', .002), E([s * .055, .032, .212], [.012, .011, .014], 'root', 'eye', .002)); });
    [-1, 1].forEach(s => { let p = [s * .015, -.008, .23]; for (let j = 0; j < 7; j++) { const q = add(p, [s * .004, -.008 * (j > 3 ? 1.4 : .5), .016 - j * .003]); P.push(C(p, q, .007 - j * .0006, .006 - j * .0006, 'root', 'leg', .002)); P.push(C(q, add(q, [0, -.012, -.002]), .0018, .0005, 'root', 'leg', .001)); p = q; } });
    for (let i = 0; i < 7; i++) { const z = .14 - i * .045, w = .065 * (1 - i * .07), nm = 'flap' + i + 'L'; B.push([nm, i > 4 ? 'tail1' : 'root', [w * .8, 0, z]]); fin(P, [w * .8, 0, z], [w + .05, -.004, z - .03], .05, .0025, nm, 'fin', [0, 1, 0], 1, .7); S.parts.push({ t: 'w', p: [w * .8, 0, z], ph: i % 2 ? -1 : 1, chain: [nm] }, { t: 'w', p: [-w * .8, 0, z], ph: i % 2 ? 1 : -1, chain: [nm.replace(/L$/, 'R')] }); }
    [-1, 1].forEach(s => [0, 1, 2].forEach(j => fin(P, [s * .01, .002, -.17], [s * (.035 + j * .012), .004 + j * .006, -.24 + j * .01], .018, .002, 'tail1', 'fin', [0, 1, -.3 * j], 0, .6)));
    S.parts.push({ t: 't', p: [0, 0, -.06], chain: ['tail1'] });
    S.paint = (c, x, y, z, ny, k) => { if (k === 'b' && ny > .3) tint(c, 0x5a3024, sm(.3, .9, Math.sin(z * 120)) * .35); };
    return S;
  },
  opabinia: () => {
    const segs = [];
    for (let i = 0; i < 12; i++) { const t = i / 11; segs.push([.04 - t * .085, .011 * (1 - t * .35), .008, 0, t > .6 ? 'tail1' : 'root', 'b']); }
    const S = segmented({ segs: segs, res: .0016, fres: .0011, bones: [['tail1', 'root', [0, 0, -.02]]], col: { b: { c: 0x8a6a5a, r: .45 }, leg: { c: 0x9a7a62, r: .45 }, fin: { c: 0x7a5a4a, r: .45 }, eye: { c: 0x1a1210, r: .2 } }, kind: 3, feat: .002, bump: .3, overlap: .7 });
    const P = S.prims;
    P.push(E([0, .003, .05], [.009, .008, .011], 'root', 'b', .002));
    [[0, .016, .055], [-.007, .014, .052], [.007, .014, .052], [-.01, .012, .045], [.01, .012, .045]].forEach(e => { P.push(C([e[0] * .5, .006, .05], e, .0012, .0012, 'root', 'b', .0006), E(e, [.0025, .0025, .0025], 'root', 'eye', .0005)); });
    P.push(C([0, -.002, .058], [0, -.008, .075], .0018, .0014, 'root', 'leg', .0008), C([0, -.008, .075], [0, -.006, .085], .0014, .0012, 'root', 'leg', .0006));
    [-1, 1].forEach(s => P.push(C([0, -.006, .085], [s * .003, -.008, .09], .001, .0004, 'root', 'leg', .0004)));
    for (let i = 0; i < 11; i++) { const z = .035 - i * .0075; [-1, 1].forEach(s => fin(P, [s * .009, 0, z], [s * .018, -.001, z - .006], .008, .0006, i > 6 ? 'tail1' : 'root', 'fin', [0, 1, 0], 0, .7)); }
    [-1, 1].forEach(s => [0, 1, 2].forEach(j => fin(P, [s * .003, .001, -.045], [s * (.01 + j * .003), .002 + j * .002, -.06 + j * .003], .006, .0006, 'tail1', 'fin', [0, 1, -.3 * j], 0, .6)));
    S.parts.push({ t: 't', p: [0, 0, -.02], chain: ['tail1'] });
    return S;
  },
  hallucigenia: () => {
    /* a worm-like body on seven pairs of clawed legs, with seven pairs of spines along the back and a rounded head */
    const segs = [];
    for (let i = 0; i < 14; i++) segs.push([.055 - i * .0085, .004, .004, .02 + Math.sin(i * .4) * .002, 'root', 'b']);
    const S = segmented({ segs: segs, res: .0014, y0: .02, col: { b: { c: 0xb89a7a, r: .5 }, spine: { c: 0x5a4030, r: .35 }, leg: { c: 0xa88a6a, r: .5 } }, kind: 2, feat: .002, bump: .2, overlap: .8 });
    const P = S.prims, B = S.bones;
    P.push(E([0, .021, .064], [.0055, .005, .007], 'root', 'b', .0015));
    for (let i = 0; i < 7; i++) {
      const z = .04 - i * .012;
      [-1, 1].forEach(s => P.push(C([s * .002, .023, z], [s * .006, .042, z - .004], .0015, .0008, 'root', 'spine', .0006)));
      const nm = 'leg' + i + 'L', root = [.003, .017, z]; B.push([nm, 'root', root]);
      P.push(C(root, [.006, .001, z + .002], .0016, .0012, nm, 'leg', .0008, 1), C([.0055, .0014, z + .0015], [.007, 0, z + .005], .0009, .0004, nm, 'spine', .0004, 1));
      S.parts.push({ t: 'l', p: root, ph: i % 2 ? Math.PI : 0, chain: [nm], fx: [.3] }, { t: 'l', p: [-root[0], root[1], root[2]], ph: i % 2 ? 0 : Math.PI, chain: [nm.replace(/L$/, 'R')], fx: [.3] });
    }
    S.fres = .0009;
    return S;
  },
  /* ---------- sea reptiles and whales ---------- */
  ichthyosaur: () => swimmer({ eyeP: { iris: 0x3a3a34, ir: .92, pr: .5 }, L: 3.1, W: .36, D: .42, mx: .38, nb: .1, ped: .1, rost: [.55, .07], mouth: -.1, eye: [.07, .085], eyeUp: .25,
    caudal: { type: 'lun', h: .7, c: .3 }, dorsal: [[.45, .34, .42, .55]], flip: [[.24, .62, .2, 25, .4], [.58, .3, .12, 25, .45, false]],
    col: { b: { c: 0x3e4a56, cs: true, r: .45 } }, ventral: 0xd0d2cc, kind: 2, feat: .04, bump: .25,
    paint: (c, x, y, z, ny, k) => { if (k === 'b' && z > 1.55 && Math.abs(y + .03) < .012) tint(c, 0x1a1a1a, .8); } }),
  mosasaur: () => swimmer({ eyeP: { iris: 0x9a8a3a, ir: .85, pr: .35 }, L: 11, W: .75, D: .9, mx: .3, nb: .15, ped: .3, deepTail: .5, neck: [.14, .32, .05], tb: [.38, .56, .74, .9], headT: .12, headPart: true, mouth: .14, mouthY: -.25, eye: [.07, .1], eyeUp: .45,
    caudal: { type: 'mosa', h: 1.6, c: .85 }, dorsal: [[.86, .25, 1.0, .2, .9]], flip: [[.2, 1.6, .62, 30, .55], [.42, 1.3, .52, 30, .55]],
    col: { b: { c: 0x56665e, cs: true, r: .6 } }, ventral: 0xd6d4c4, kind: 0, feat: .05, bump: .5,
    extra: (S, K) => { /* long, low lizard skull with a narrow neck behind it */ S.prims.push(E([0, K.yc(.06) + K.D * .05, K.zA(.065)], [K.W * .6, K.D * .5, K.L * .075], 'head', 'b', .06), E([0, K.yc(.03) - K.D * .12, K.zA(.03)], [K.W * .4, K.D * .2, K.L * .05], 'head', 'b', .05)); },
    paint: (c, x, y, z, ny, k) => { if (k === 'b' && ny > .2) tint(c, 0x2a3432, sm(.55, .7, noise(x * 1.5, y * 1.5, z * 1.5)) * .4); } }),
  basilosaurus: () => swimmer({ eyeP: { iris: 0x2a2018, ir: .85, pr: .4 }, L: 15, W: .7, D: .78, mx: .22, nb: .1, ped: .3, neck: [.1, .25, .04], tb: [.3, .5, .72, .88], headT: .1, headPart: true, rost: [1.05, .26], rostY: -.15, mouth: .08, mouthY: -.3, eye: [.06, .07], eyeUp: .3,
    caudal: { type: 'fluke', h: 1.1, c: .45 }, flip: [[.11, .9, .35, 35, .45], [.66, .22, .06, 30, .3, false]],
    col: { b: { c: 0x4c5258, cs: true, r: .5 } }, ventral: 0xccccc4, kind: 2, feat: .1, bump: .25 }),
  orthocone: () => {
    /* Endoceras: a long straight shell with gas chambers; the animal sits in the wide end, with a hood, eyes and arms */
    const segs = [], n = 30, Ls = 3.0;
    for (let i = 0; i < n; i++) { const t = i / (n - 1), r = .2 * (1 - t * .93); segs.push([.5 - t * Ls, r, r, 0, 'root', 'shell']); }
    const S = segmented({ segs: segs, res: .02, col: { b: { c: 0x8a6a52, r: .6 }, shell: { c: 0xc8b896, r: .35 }, arm: { c: 0x9a6a5a, r: .6 } }, kind: 3, feat: .06, bump: .3, overlap: 1.3, segBlend: .03,
      bones: [['tail1', 'root', [0, 0, .55]]],
      paint: (c, x, y, z, ny, k) => { if (k === 'shell') { const band = Math.sin(z * 9 + Math.sin(Math.atan2(y, x) * 2) * .6); tint(c, 0x6a4a30, sm(.2, .6, band) * .55); } } });
    S.prims.push(E([0, .02, .62], [.17, .16, .14], 'tail1', 'b', .04), E([0, .09, .6], [.15, .08, .16], 'tail1', 'b', .03));
    [-1, 1].forEach(s => S.prims.push(E([s * .13, .06, .66], [.035, .035, .035], 'tail1', 'eye', .01)));
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, r0 = [Math.cos(a) * .09, Math.sin(a) * .08 - .02, .72], tip = [Math.cos(a) * .22, Math.sin(a) * .16 - .08, 1.25 + (i % 3) * .08]; S.prims.push(C(r0, mix(r0, tip, .55), .024, .018, 'tail1', 'arm', .014), C(mix(r0, tip, .45), tip, .018, .012, 'tail1', 'arm', .014)); }
    S.parts.push({ t: 't', p: [0, 0, .55], chain: ['tail1'] });
    return S;
  }
};
