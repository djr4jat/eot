/* Earth Over Time 2 · eco.js
   The food chain, played out in the world instead of drawn as a diagram.
   A kill leaves a carcass. The predator feeds, scavengers arrive, decomposers (bacteria, fungi, mites,
   millipedes, beetles and flies, depending on the era) break the body down, bones are left, and the
   nutrients feed a patch of new plants. Plant-eaters leave cropped patches that slowly grow back.
   Everything here is cosmetic and local: it never changes which animals exist or the saved progress. */

export function createEco(T3, ctx) {
  const sc = ctx.scene;
  const mat = function (c, r) { return new T3.MeshStandardMaterial({ color: c, roughness: r === undefined ? .85 : r, metalness: 0 }); };

  /* ---------- instanced props (one draw call each) ---------- */
  function pool(geo, m, n) {
    const im = new T3.InstancedMesh(geo, m, n); im.count = 0; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true;
    im.instanceMatrix.setUsage(T3.DynamicDrawUsage); sc.add(im); return { im: im, n: n, list: [] };
  }
  const flyG = new T3.SphereGeometry(.05, 5, 4);
  const beetleG = new T3.SphereGeometry(.09, 6, 4); beetleG.scale(1, .55, 1.4);
  const fungG = (function () {
    const st = new T3.CylinderGeometry(.025, .035, .12, 6); st.translate(0, .06, 0);
    const cap = new T3.SphereGeometry(.08, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2); cap.scale(1, .6, 1); cap.translate(0, .115, 0);
    return mergeGeo([st, cap]);
  })();
  const boneG = new T3.CylinderGeometry(.05, .05, 1, 6); boneG.rotateZ(Math.PI / 2);
  const ribG = new T3.TorusGeometry(.5, .035, 4, 10, Math.PI); ribG.rotateY(Math.PI / 2);
  const cropG = new T3.CircleGeometry(.5, 14); cropG.rotateX(-Math.PI / 2);
  const sproutG = (function () {
    const a = new T3.PlaneGeometry(.16, .32); a.translate(0, .16, 0);
    const b = a.clone(); b.rotateY(Math.PI / 2);
    const c = new T3.ConeGeometry(.05, .18, 5); c.translate(0, .09, 0);
    return mergeGeo([a, b, c]);
  })();
  const printG = new T3.CircleGeometry(.5, 10); printG.scale(1, 1.35, 1); printG.rotateX(-Math.PI / 2);
  const P = {
    print: pool(printG, new T3.MeshStandardMaterial({ color: 0x2e2618, roughness: 1, transparent: true, opacity: .42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), 320),
    fly: pool(flyG, new T3.MeshBasicMaterial({ color: 0x111111 }), 160),
    beetle: pool(beetleG, mat(0x1b1712, .35), 90),
    fung: pool(fungG, mat(0xd9c8a4, .9), 90),
    bone: pool(boneG, mat(0xe8dfcc, .7), 120),
    rib: pool(ribG, mat(0xe2d8c2, .7), 120),
    crop: pool(cropG, new T3.MeshStandardMaterial({ color: 0x6b5a3a, roughness: 1, transparent: true, opacity: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 80),
    sprout: pool(sproutG, new T3.MeshStandardMaterial({ color: 0x5fae3a, roughness: .8, side: T3.DoubleSide }), 260)
  };
  P.fung.im.instanceColor = new T3.InstancedBufferAttribute(new Float32Array(P.fung.n * 3), 3);
  P.beetle.im.instanceColor = new T3.InstancedBufferAttribute(new Float32Array(P.beetle.n * 3), 3);
  const D = new T3.Object3D(), C = new T3.Color();

  function mergeGeo(list) {
    let pos = [], nor = [], idx = [], off = 0;
    list.forEach(function (g) {
      const gi = g, p = gi.attributes.position.array, n = gi.attributes.normal.array;
      for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(n[i]); }
      if (gi.index) { const a = gi.index.array; for (let i = 0; i < a.length; i++) idx.push(a[i] + off); }
      else for (let i = 0; i < p.length / 3; i++) idx.push(i + off);
      off += p.length / 3;
    });
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
  }

  /* ---------- who breaks a body down in each era (scene index) ---------- */
  function decomposers(era, under) {
    if (under) return era <= 4 ? 'bacteria and scavenging worms' : era <= 9 ? 'bacteria, worms and scavenging crustaceans' : 'bacteria, worms, crabs and hagfish';
    if (era <= 4) return 'bacteria';
    if (era == 5) return 'bacteria, fungi and mites';
    if (era == 6) return 'fungi, bacteria, millipedes and early insects';
    if (era <= 8) return 'flies, beetles, fungi and bacteria';
    return 'flies, carrion beetles, fungi and bacteria';
  }

  const CAR = [];     /* carcasses after the predator has finished: {en,ph,t,x,z,y,R,under,scav} */
  const FX = [];      /* loose props: {k,x,y,z,t,life,...} */
  let crops = [], prints = [];
  const LOG = [];     /* recent events near the player, for the guide line */

  function say(x, z, txt, life) {
    const px = ctx.player(); if (Math.hypot(px.x - x, px.z - z) > 60) return;
    LOG.push({ x: x, z: z, txt: txt, t: life || 10 }); if (LOG.length > 6) LOG.shift();
  }

  /* called each frame for a dead animal once its first (predator) feeding time is over; returns true when the body is gone */
  function carcassStep(en, dt) {
    let c = en.car;
    if (!c) {
      const R = Math.max(.25, (en.c && en.c.lz ? en.c.lz : 1) * (en.yg || 1) * .5), under = ctx.underwater(en.x, en.z, en.g.position.y);
      c = en.car = { en: en, ph: 'scav', t: 0, x: en.x, z: en.z, R: R, under: under, scav: 0, era: ctx.era() };
      CAR.push(c);
      const sc2 = ctx.callScavengers(en);
      c.scav = sc2.length;
      if (sc2.length) say(c.x, c.z, '🦴 ' + sc2.map(ctx.name).filter(function (v, i, a) { return a.indexOf(v) == i; }).join(' and ') + ' come to scavenge the ' + ctx.name(en) + ' carcass', 12);
    }
    c.t += dt;
    const I = en.in;
    if (c.ph == 'scav') {
      if (c.t > (c.scav ? 30 : 12)) {
        c.ph = 'decomp'; c.t = 0;
        say(c.x, c.z, '🍄 ' + decomposers(c.era, c.under).charAt(0).toUpperCase() + decomposers(c.era, c.under).slice(1) + ' are breaking down the ' + ctx.name(en) + ' carcass', 14);
        spawnDecomposers(c);
      }
      return false;
    }
    if (c.ph == 'decomp') {
      const k = Math.min(1, c.t / 38);
      I.scale.y = I.scale.x * (1 - .55 * k);           /* the body collapses */
      if (!c.under) en.g.position.y -= dt * .012 * c.R;
      if (c.t > 38) {
        c.ph = 'gone';
        spawnBones(c);
        CAR.splice(CAR.indexOf(c), 1); en.car = null;
        return true;
      }
      return false;
    }
    return true;
  }

  function spawnDecomposers(c) {
    const era = c.era, n = Math.min(1, c.R / 1.5), y = function (x, z) { return c.under ? ctx.floor(x, z) : ctx.ground(x, z); };
    const flies = !c.under && era >= 7, beetles = era >= 6 || c.under, fungi = !c.under && era >= 5;
    if (flies) for (let i = 0; i < 10 + 26 * n; i++) FX.push({ k: 'fly', cx: c.x, cz: c.z, cy: y(c.x, c.z) + .4 + c.R * .5, r: .3 + c.R * (.6 + Math.random() * .6), a: Math.random() * 6.3, s: 2 + Math.random() * 4, h: Math.random() * 6.3, t: 0, life: 45 + Math.random() * 10 });
    if (beetles) for (let i = 0; i < 6 + 14 * n; i++) { const a = Math.random() * 6.3, d = Math.random() * (c.R + .6); FX.push({ k: 'beetle', x: c.x + Math.sin(a) * d, z: c.z + Math.cos(a) * d, hd: Math.random() * 6.3, sp: .15 + Math.random() * .2, cx: c.x, cz: c.z, R: c.R + .8, t: 0, life: 48 + Math.random() * 12, col: c.under ? 0xc9a07a : era == 6 ? 0x3a2418 : 0x15120e, yf: y }); }
    if (fungi) for (let i = 0; i < 5 + 12 * n; i++) { const a = Math.random() * 6.3, d = c.R * .6 + Math.random() * (c.R + .5), x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d; FX.push({ k: 'fung', x: x, z: z, y: y(x, z), s: .6 + Math.random() * 1.1, t: -Math.random() * 15, life: 90, col: [0xd9c8a4, 0xe6dccb, 0xb88a5a, 0xc9b27a][i % 4] }); }
  }

  function spawnBones(c) {
    const era = c.era, en = c.en, y0 = c.under ? ctx.floor(c.x, c.z) : ctx.ground(c.x, c.z), L = c.R * 2, hd = en.hd || 0, vert = ctx.vertebrate(en);
    if (vert) {
      FX.push({ k: 'bone', x: c.x, z: c.z, y: y0 + .05, rot: hd, sx: L * .9, sy: Math.max(.6, c.R * .9), t: 0, life: 70 });
      const nr = Math.max(3, Math.min(8, Math.round(L * 2)));
      for (let i = 0; i < nr; i++) { const t = (i / (nr - 1) - .5) * L * .45; FX.push({ k: 'rib', x: c.x + Math.sin(hd) * t, z: c.z + Math.cos(hd) * t, y: y0 + .02, rot: hd, s: c.R * .55 * (1 - Math.abs(i / (nr - 1) - .45) * .6), t: 0, life: 70 }); }
      say(c.x, c.z, '🦴 Only bones are left. Bones like these, buried quickly in mud or sand, can become fossils', 12);
    } else say(c.x, c.z, '🐚 Only the hard shell is left. Hard parts are what usually become fossils', 10);
    if (!c.under && era >= 4) {
      for (let i = 0; i < 10 + 18 * Math.min(1, c.R); i++) { const a = Math.random() * 6.3, d = Math.random() * (c.R + 1.2), x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d; FX.push({ k: 'sprout', x: x, z: z, y: ctx.ground(x, z), s: .7 + Math.random() * .9, r: Math.random() * 6.3, t: -20 - Math.random() * 25, life: 160 }); }
      setTimeout(function () { say(c.x, c.z, '🌱 Nutrients from the remains feed new plants: the cycle starts again', 12); }, 22000);
    }
  }

  /* plant-eaters crop the plants they eat; the patch regrows */
  function graze(en) {
    if (crops.length >= P.crop.n) crops.shift();
    const hd = en.hd || 0, reach = (en.c && en.c.lz ? en.c.lz : 1) * (en.yg || 1) * .55 + .4, x = en.x + Math.sin(hd) * reach, z = en.z + Math.cos(hd) * reach;
    for (let i = 0; i < crops.length; i++) { const q = crops[i]; if (Math.abs(q.x - x) < .5 && Math.abs(q.z - z) < .5) { q.t = 0; return; } }
    crops.push({ x: x, z: z, y: ctx.ground(x, z) + .03, s: .5 + Math.min(1.6, reach * .5), t: 0, life: 120 });
  }

  /* footprints: land animals leave tracks you can follow; they fade after a while (rain fades them faster) */
  function tracks(dt) {
    const pl = ctx.player(), rain = ctx.rain ? ctx.rain() : 0;
    ctx.ents().forEach(function (en) {
      if (en.hid || en.act == 'dead' || en.e.m != 'walk' || !en.c) return;
      const L = en.c.lz * (en.yg || 1); if (L < .5) return;
      if (Math.abs(en.x - pl.x) > 70 || Math.abs(en.z - pl.z) > 70) { en.tpx = en.x; en.tpz = en.z; return; }
      if (en.tpx === undefined) { en.tpx = en.x; en.tpz = en.z; en.tps = 1; return; }
      const d = Math.hypot(en.x - en.tpx, en.z - en.tpz), stride = Math.max(.35, L * .32);
      if (d < stride) return;
      en.tps = -(en.tps || 1); en.tpx = en.x; en.tpz = en.z;
      if (ctx.underwater(en.x, en.z, 0)) return;
      const hd = en.hd || 0, side = en.c.lx * (en.yg || 1) * .28 * en.tps, x = en.x + Math.cos(hd) * side, z = en.z - Math.sin(hd) * side;
      if (prints.length >= P.print.n) prints.shift();
      prints.push({ x: x, z: z, y: ctx.ground(x, z) + .025, s: Math.max(.08, Math.min(.9, en.c.lx * (en.yg || 1) * .16)), r: hd, t: 0 });
    });
    for (let i = prints.length - 1; i >= 0; i--) { prints[i].t += dt * (1 + rain * 4); if (prints[i].t > 90) prints.splice(i, 1); }
  }
  /* ---------- drawing ---------- */
  function put(p, x, y, z, ry, sx, sy, sz, col) {
    if (p.im.count >= p.n) return;
    D.position.set(x, y, z); D.rotation.set(0, ry || 0, 0); D.scale.set(sx, sy, sz); D.updateMatrix();
    p.im.setMatrixAt(p.im.count, D.matrix); if (col !== undefined && p.im.instanceColor) p.im.setColorAt(p.im.count, C.setHex(col)); p.im.count++;
  }
  function tick(dt, T) {
    for (const k in P) P[k].im.count = 0;
    const pl = ctx.player();
    tracks(dt);
    prints.forEach(function (q) { if (Math.abs(q.x - pl.x) < 70 && Math.abs(q.z - pl.z) < 70) { const k = 1 - q.t / 90; put(P.print, q.x, q.y, q.z, q.r, q.s * (.7 + .3 * k), 1, q.s * (.7 + .3 * k)); } });
    for (let i = FX.length - 1; i >= 0; i--) {
      const f = FX[i]; f.t += dt; if (f.t > f.life) { FX.splice(i, 1); continue; }
      if (f.t < 0) continue;
      const fx = f.x !== undefined ? f.x : f.cx, fz = f.z !== undefined ? f.z : f.cz; if (Math.abs(fx - pl.x) > 90 || Math.abs(fz - pl.z) > 90) continue;
      const fade = Math.min(1, f.t / 3, (f.life - f.t) / 6);
      if (f.k == 'fly') { f.a += dt * f.s; const yy = f.cy + Math.sin(f.a * 1.7 + f.h) * .35 * fade; put(P.fly, f.cx + Math.cos(f.a) * f.r, yy, f.cz + Math.sin(f.a * 1.3 + f.h) * f.r, 0, 1, 1, 1); }
      else if (f.k == 'beetle') { f.hd += (Math.random() - .5) * dt * 3; f.x += Math.sin(f.hd) * f.sp * dt; f.z += Math.cos(f.hd) * f.sp * dt; if (Math.hypot(f.x - f.cx, f.z - f.cz) > f.R) f.hd = Math.atan2(f.cx - f.x, f.cz - f.z); put(P.beetle, f.x, f.yf(f.x, f.z) + .03, f.z, f.hd, fade, fade, fade, f.col); }
      else if (f.k == 'fung') { const g = Math.min(1, f.t / 20) * Math.min(1, (f.life - f.t) / 12); put(P.fung, f.x, f.y, f.z, 0, f.s * g, f.s * g, f.s * g, f.col); }
      else if (f.k == 'bone') { const sink = Math.max(0, f.t - f.life * .55) * .01; put(P.bone, f.x, f.y - sink, f.z, f.rot + Math.PI / 2, f.sx, 1, 1); }
      else if (f.k == 'rib') { const sink = Math.max(0, f.t - f.life * .55) * .01; put(P.rib, f.x, f.y - sink, f.z, f.rot, f.s, f.s * .55, f.s); }
      else if (f.k == 'sprout') { const g = Math.min(1, f.t / 30) * Math.min(1, (f.life - f.t) / 20); put(P.sprout, f.x, f.y, f.z, f.r, f.s * g, f.s * g * (1 + .1 * Math.sin(T * 2 + f.r)), f.s * g); }
    }
    for (let i = crops.length - 1; i >= 0; i--) { const q = crops[i]; q.t += dt; if (q.t > q.life) { crops.splice(i, 1); continue; } const k = 1 - q.t / q.life; put(P.crop, q.x, q.y, q.z, 0, q.s * (.6 + .4 * k), 1, q.s * (.6 + .4 * k)); }
    for (const k in P) { const im = P[k].im; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
    for (let i = LOG.length - 1; i >= 0; i--) { LOG[i].t -= dt; if (LOG[i].t < 0) LOG.splice(i, 1); }
  }

  /* the most relevant thing happening near the player, for the guide line */
  function nearText(px, pz) {
    let best = null, bd = 45;
    LOG.forEach(function (l) { const d = Math.hypot(l.x - px, l.z - pz); if (d < bd) best = l.txt; });
    return best;
  }
  function clear() { FX.length = 0; CAR.length = 0; crops = []; prints = []; LOG.length = 0; for (const k in P) P[k].im.count = 0; }
  return { carcassStep: carcassStep, graze: graze, tick: tick, nearText: nearText, clear: clear, say: say, decomposers: decomposers };
}
