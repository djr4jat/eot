/* An Ice Age hunter-gatherer camp for the Quaternary scene: two hide tents on wooden poles, a hut framed with mammoth
   bones and tusks and covered with hides (as at Mezhyrich, Ukraine, about 15,000 years ago), a stone-ringed hearth with
   a fire, a drying rack, spears and flint flakes. The band of Homo sapiens comes back here in the evening and sleeps
   here at night, some inside the shelters and some by the fire. */
export function createCamp(T3, scene) {
  const grp = new T3.Group(); grp.visible = false; scene.add(grp);
  let built = false, cx = 0, cz = 0;
  const circles = [], spots = [], shelters = [];
  const M = (c, r, extra) => new T3.MeshStandardMaterial(Object.assign({ color: c, roughness: r === undefined ? .85 : r }, extra || {}));
  /* hide: painted canvas texture with seams and uneven tone */
  const hideTex = (function () {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d');
    g.fillStyle = '#8a6a48'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) { const x = Math.random() * 256, y = Math.random() * 256, r = 4 + Math.random() * 16, l = Math.random() < .5; g.fillStyle = l ? 'rgba(170,140,100,.10)' : 'rgba(60,40,25,.10)'; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); }
    g.strokeStyle = 'rgba(50,32,20,.55)'; g.lineWidth = 2;
    for (let k = 0; k < 4; k++) { g.beginPath(); let x = k * 64 + 20 + Math.random() * 20; g.moveTo(x, 0); for (let y = 0; y <= 256; y += 16) { x += (Math.random() - .5) * 8; g.lineTo(x, y); } g.stroke(); for (let y = 6; y < 256; y += 12) { g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x + 4, y + 3); g.stroke(); } }
    const t = new T3.CanvasTexture(cv); t.colorSpace = T3.SRGBColorSpace; t.wrapS = t.wrapT = T3.RepeatWrapping; t.anisotropy = 4; return t;
  })();
  const matHide = M(0xffffff, .9, { map: hideTex, side: T3.DoubleSide }), matWood = M(0x5a4430, .9), matBone = M(0xd8ccb0, .6), matTusk = M(0xe8dcc0, .45), matStone = M(0x77726a, .95), matAsh = M(0x2a2522, 1), matCoal = M(0x1a1412, 1, { emissive: 0xff5010, emissiveIntensity: .0 }), matFlint = M(0x4a4a52, .35);
  /* the flame: a camera-facing card with an animated flame shape, drawn additively */
  const flameMat = new T3.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uI: { value: 1 } },
    /* add light to the colour but leave alpha alone: the frame is drawn into a float buffer that is laid over the sky using its alpha,
       and ordinary additive blending pushed alpha above 1 there, which darkened a rectangle around the flame */
    blending: T3.CustomBlending, blendEquation: T3.AddEquation, blendSrc: T3.OneFactor, blendDst: T3.OneFactor, blendSrcAlpha: T3.ZeroFactor, blendDstAlpha: T3.OneFactor,
    vertexShader: 'varying vec2 vU;void main(){vU=uv;vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);vec2 s=vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));mv.xy+=(uv-vec2(.5,0.))*s;gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'varying vec2 vU;uniform float uT,uI;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}' +
      'void main(){vec2 u=vU;float t=uT;float w=n(vec2(u.x*4.,u.y*3.-t*3.))*.5+n(vec2(u.x*9.,u.y*7.-t*5.))*.25;float x=(u.x-.5)*2.;float body=1.-smoothstep(0.,1.,abs(x)/(1.-u.y*.85+.05)+u.y*.55-w*.55);body*=smoothstep(0.,.08,u.y);' +
      'vec3 c=mix(vec3(1.,.25,.03),vec3(1.,.75,.3),clamp(body*1.6-u.y*.6,0.,1.));gl_FragColor=vec4(c*body*1.6*uI,1.);}'
  });
  const flames = [], smoke = [], light = new T3.PointLight(0xff8a3a, 0, 16, 1.6); light.castShadow = false; grp.add(light);
  const smokeTex = (function () { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(200,196,190,.55)'); gr.addColorStop(1, 'rgba(200,196,190,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new T3.CanvasTexture(cv); })();
  const geos = [];
  const keep = (g) => { geos.push(g); return g; };
  function put(mesh, shadow) { mesh.castShadow = shadow !== false; mesh.receiveShadow = true; grp.add(mesh); return mesh; }

  /* a conical hide tent on a ring of poles; door flap open on one side */
  /* tgt = direction from the tent to the hearth: the door faces the fire */
  function tent(x, z, y, R, Ht, tgt) {
    const rot = tgt - Math.PI * 2 * .93;
    const seg = 14, g = keep(new T3.CylinderGeometry(.04, R, Ht, seg, 6, true, 0, Math.PI * 2 * .86));
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i), t = (vy + Ht / 2) / Ht, a = Math.atan2(vz, vx), sag = Math.sin(a * seg) * .04 * (1 - Math.abs(t - .5) * 2) * R; const k = 1 - sag / Math.max(.05, Math.hypot(vx, vz)); p.setXYZ(i, vx * k, vy, vz * k); }
    g.computeVertexNormals();
    const m = put(new T3.Mesh(g, matHide)); m.position.set(x, y + Ht / 2, z); m.rotation.y = rot;
    /* poles cross above the smoke hole */
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, base = new T3.Vector3(x + Math.cos(a) * R * .98, y, z + Math.sin(a) * R * .98), top = new T3.Vector3(x - Math.cos(a) * R * .12, y + Ht * 1.15, z - Math.sin(a) * R * .12), L = base.distanceTo(top), pg = keep(new T3.CylinderGeometry(.022, .032, L, 5)), pm = put(new T3.Mesh(pg, matWood)); pm.position.copy(base).lerp(top, .5); pm.quaternion.setFromUnitVectors(new T3.Vector3(0, 1, 0), top.clone().sub(base).normalize()); }
    circles.push([x, z, R * .95]);
    shelters.push({ d: [x + Math.sin(tgt) * (R + 1.1), z + Math.cos(tgt) * (R + 1.1)], c: [x, z], out: tgt });
  }
  /* a hut framed with mammoth bones: a ring wall of stacked jaw bones and long bones, tusks arching over the door,
     hides stretched over a dome of poles */
  function boneHut(x, z, y, R, tgt) {
    const rot = Math.PI / 2 - tgt - Math.PI * 1.88, pg = Math.PI * 2 * .94, ag = Math.atan2(-Math.cos(pg), Math.sin(pg));
    const g = keep(new T3.SphereGeometry(R, 18, 10, 0, Math.PI * 2 * .88, 0, Math.PI * .5)); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const vy = p.getY(i); p.setY(i, vy * .78); }
    g.computeVertexNormals();
    const m = put(new T3.Mesh(g, matHide)); m.position.set(x, y, z); m.rotation.y = tgt - ag;
    const jaw = keep(new T3.CapsuleGeometry(.16, .32, 3, 8)), longb = keep(new T3.CapsuleGeometry(.08, .7, 3, 6)), skullG = keep(new T3.SphereGeometry(.32, 10, 8));
    for (let r = 0; r < 3; r++) for (let i = 0; i < 22; i++) {
      const a = rot + (i + r * .5) / 22 * Math.PI * 2; if (Math.abs(((a - rot) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI * 1.88) < .22) continue;
      const b = put(new T3.Mesh(r == 1 ? longb : jaw, matBone)); b.position.set(x + Math.cos(a) * (R + .12 - r * .04), y + .17 + r * .3, z + Math.sin(a) * (R + .12 - r * .04)); b.rotation.set(r == 1 ? 0 : Math.PI / 2, -a, r == 1 ? .2 : 0);
    }
    for (let i = 0; i < 4; i++) { const a = rot + i / 4 * Math.PI * 2 + .6, s = put(new T3.Mesh(skullG, matBone)); s.position.set(x + Math.cos(a) * (R + .2), y + .25, z + Math.sin(a) * (R + .2)); s.scale.set(1.1, .8, 1); }
    /* two tusks meeting over the doorway */
    const da = rot + Math.PI * 1.88, dx = Math.cos(da), dz = Math.sin(da), tx = -dz, tz = dx;
    [-1, 1].forEach(function (s) {
      const curve = new T3.QuadraticBezierCurve3(new T3.Vector3(x + dx * (R + .3) + tx * s * .75, y, z + dz * (R + .3) + tz * s * .75), new T3.Vector3(x + dx * (R + .45) + tx * s * .55, y + 1.9, z + dz * (R + .45) + tz * s * .55), new T3.Vector3(x + dx * (R + .35), y + 1.55, z + dz * (R + .35)));
      put(new T3.Mesh(keep(new T3.TubeGeometry(curve, 14, .09, 7, false)), matTusk));
    });
    circles.push([x, z, R]);
    shelters.push({ d: [x + Math.sin(tgt) * (R + 1.3), z + Math.cos(tgt) * (R + 1.3)], c: [x, z], out: tgt });
  }
  function hearth(x, z, y) {
    const st = keep(new T3.DodecahedronGeometry(.13, 0));
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, s = put(new T3.Mesh(st, matStone)); s.position.set(x + Math.cos(a) * .62, y + .05, z + Math.sin(a) * .62); s.rotation.set(i, i * 2, i * 3); s.scale.set(1 + (i % 3) * .2, .75, 1); }
    const ash = put(new T3.Mesh(keep(new T3.CircleGeometry(.58, 18)), matAsh), false); ash.rotation.x = -Math.PI / 2; ash.position.set(x, y + .02, z);
    const lg = keep(new T3.CylinderGeometry(.06, .07, .8, 6));
    for (let i = 0; i < 4; i++) { const l = put(new T3.Mesh(lg, i < 3 ? matWood : matCoal)); l.position.set(x, y + .12, z); l.rotation.set(Math.PI / 2 - .5, i * 1.6, 0); l.position.x += Math.sin(i * 1.6) * .12; l.position.z += Math.cos(i * 1.6) * .12; }
    const coal = put(new T3.Mesh(keep(new T3.SphereGeometry(.22, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2)), matCoal), false); coal.position.set(x, y + .02, z); coal.scale.y = .35;
    for (let i = 0; i < 3; i++) { const f = new T3.Mesh(keep(new T3.PlaneGeometry(1, 1)), flameMat); f.frustumCulled = false; f.position.set(x + (i - 1) * .1, y + .08, z + (i % 2) * .06); f.scale.set(.55 - i * .08, .9 + i * .15, 1); f.renderOrder = 5; grp.add(f); flames.push(f); }
    const sm = new T3.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: .5 });
    for (let i = 0; i < 10; i++) { const s = new T3.Sprite(sm.clone()); s.userData.t = i / 10; grp.add(s); smoke.push(s); }
    light.position.set(x, y + .9, z);
    circles.push([x, z, .7]);
    /* sleeping places round the fire, on hides */
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3, r = 1.9 + (i % 2) * .4, hx = x + Math.cos(a) * r, hz = z + Math.sin(a) * r; spots.push([hx, hz, false]); const hd = put(new T3.Mesh(keep(new T3.CircleGeometry(.6, 9)), matHide), false); hd.rotation.set(-Math.PI / 2, 0, a); hd.scale.set(1.25, .8, 1); hd.position.set(hx, 0, hz); hd.userData.ground = true; }
  }
  function rack(x, z, y, rot) {
    const pg = keep(new T3.CylinderGeometry(.03, .035, 1.9, 5)), d = [Math.cos(rot), Math.sin(rot)];
    [-1, 1].forEach(function (s) { const p = put(new T3.Mesh(pg, matWood)); p.position.set(x + d[0] * s * .9, y + .9, z + d[1] * s * .9); p.rotation.z = s * .08; });
    const bar = put(new T3.Mesh(keep(new T3.CylinderGeometry(.025, .025, 2.0, 5)), matWood)); bar.position.set(x, y + 1.75, z); bar.rotation.set(0, -rot, Math.PI / 2);
    const h = put(new T3.Mesh(keep(new T3.PlaneGeometry(1.4, 1.3, 6, 6)), matHide)); h.position.set(x, y + 1.05, z); h.rotation.y = -rot;
    const hp = h.geometry.attributes.position; for (let i = 0; i < hp.count; i++) hp.setZ(i, Math.sin(hp.getX(i) * 3) * .04 + Math.sin(hp.getY(i) * 4) * .03); h.geometry.computeVertexNormals();
    circles.push([x, z, .5]);
  }
  function spears(x, z, y) {
    const g = keep(new T3.CylinderGeometry(.015, .02, 2.2, 5)), tip = keep(new T3.ConeGeometry(.035, .14, 5));
    for (let i = 0; i < 4; i++) { const s = put(new T3.Mesh(g, matWood)); s.position.set(x + i * .12, y + 1.05, z); s.rotation.set(-.2, 0, .08 * (i - 1.5)); const t = put(new T3.Mesh(tip, matFlint)); t.position.set(x + i * .12 + Math.sin(.08 * (i - 1.5)) * -1.1, y + 2.15, z - .22); }
    const fl = keep(new T3.TetrahedronGeometry(.035, 0));
    for (let i = 0; i < 18; i++) { const f = put(new T3.Mesh(fl, matFlint), false); f.position.set(x + 1.2 + Math.random() * .8, y + .01, z + Math.random() * .8); f.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3); f.scale.y = .3; }
  }
  return {
    get built() { return built; }, get x() { return cx; }, get z() { return cz; }, spots: spots, shelters: shelters,
    /* lay out the camp around (x, z); ground(x, z) gives the terrain height */
    build: function (x, z, ground) {
      this.clear(); cx = x; cz = z; built = true; grp.visible = true;
      const G = (dx, dz) => ground(x + dx, z + dz);
      hearth(x, z, G(0, 0));
      const to = (dx, dz) => Math.atan2(-dx, -dz);
      tent(x + 5.2, z + 1.4, G(5.2, 1.4) - .05, 1.9, 3.0, to(5.2, 1.4));
      tent(x - 3.8, z + 4.4, G(-3.8, 4.4) - .05, 1.6, 2.6, to(-3.8, 4.4));
      boneHut(x - 2.6, z - 5.2, G(-2.6, -5.2) - .05, 2.4, to(-2.6, -5.2));
      rack(x + 3.4, z - 3.6, G(3.4, -3.6), .7);
      spears(x - 1.6, z + 2.2, G(-1.6, 2.2));
      grp.children.forEach(function (c) { if (c.userData.ground) c.position.y = ground(c.position.x, c.position.z) + .03; });
      /* merge the many small pieces into one mesh per material, so the camp costs a handful of draw calls */
      grp.updateMatrixWorld(true);
      const bins = new Map(), keepK = [];
      grp.children.forEach(function (c) { if (!c.isMesh || c.material === flameMat) { keepK.push(c); return; } const k = c.material.uuid + (c.castShadow ? 's' : 'n'); if (!bins.has(k)) bins.set(k, { m: c.material, s: c.castShadow, L: [] }); bins.get(k).L.push(c); });
      grp.children.length = 0; keepK.forEach(function (c) { grp.add(c); });
      bins.forEach(function (b) {
        let n = 0; const parts = b.L.map(function (c) { const g = (c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone()); g.applyMatrix4(c.matrix); n += g.attributes.position.count; return g; });
        const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
        parts.forEach(function (g) { const c = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); o += c; g.dispose(); });
        const G = keep(new T3.BufferGeometry()); G.setAttribute('position', new T3.BufferAttribute(pos, 3)); G.setAttribute('normal', new T3.BufferAttribute(nor, 3)); G.setAttribute('uv', new T3.BufferAttribute(uv, 2)); G.computeBoundingSphere();
        const M2 = new T3.Mesh(G, b.m); M2.castShadow = b.s; M2.receiveShadow = true; grp.add(M2);
      });
    },
    clear: function () { while (grp.children.length) grp.remove(grp.children[0]); grp.add(light); light.intensity = 0; geos.forEach(function (g) { g.dispose(); }); geos.length = 0; circles.length = 0; spots.length = 0; shelters.length = 0; flames.length = 0; smoke.length = 0; built = false; grp.visible = false; },
    /* is (x, z) inside a tent, hut, rack or the hearth (for the player) */
    blocks: function (x, z, r) { if (!built) return false; for (let i = 0; i < circles.length; i++) { const c = circles[i], dx = x - c[0], dz = z - c[1], rr = c[2] + r; if (dx * dx + dz * dz < rr * rr) return true; } return false; },
    /* flicker the fire; it glows and lights the camp at night */
    tick: function (dt, T, dark) {
      if (!built) return;
      flameMat.uniforms.uT.value = T; flameMat.uniforms.uI.value = .75 + .25 * dark;
      const fl = .85 + .1 * Math.sin(T * 13) + .06 * Math.sin(T * 31 + 1.3);
      light.intensity = dark * 15 * fl;
      matCoal.emissiveIntensity = (.6 + .4 * dark) * fl;
      flames.forEach(function (f, i) { f.scale.y = (.9 + i * .15) * (.9 + .12 * Math.sin(T * (7 + i * 3) + i)); });
      smoke.forEach(function (s) { s.userData.t = (s.userData.t + dt * .08) % 1; const t = s.userData.t; s.position.set(light.position.x + Math.sin(T * .4 + t * 6) * t * .6 + t * 1.2, light.position.y - .4 + t * 6, light.position.z + t * .5); const sc = .5 + t * 2.6; s.scale.set(sc, sc, 1); s.material.opacity = .32 * Math.sin(Math.PI * t) * (1 - dark * .5); });
    }
  };
}
