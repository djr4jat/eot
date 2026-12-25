/* Smooth height-field terrain for Earth Over Time.
   The landforms come from the app's height function; this module only turns them into meshes,
   blends the ground materials (turf, soil, rock, sand, snow, lava crust, mud, reef) and answers
   "how high is the ground here?" so that walking, animals and plants all sit on the drawn surface.

   Ground textures are generated on the GPU when the app starts (no image files): each one stores a
   tangent-space normal in RG and a height in B, which the terrain shader uses for both relief and colour. */

const TS = 32;                       // tile size in metres
const OFF = 0.9;                     // surface sits OFF metres above the height value (water is at sea + 0.9)

export function createTerrain(T3, R, scene, o) {
  const hc = o.hc;                   // continuous height at integer coordinates (cached by the app)
  const tiles = new Map();
  let view = 300, castR = 64;

  /* ---------- ground textures, baked once on the GPU ---------- */
  const BAKE_FS = `varying vec2 vU;uniform int uM;uniform float uK;
vec2 hash2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return -1.+2.*fract(sin(p)*43758.5453);}
float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float gn(vec2 p,float per){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);
 float a=dot(hash2(mod(i,per)),f),b=dot(hash2(mod(i+vec2(1.,0.),per)),f-vec2(1.,0.)),c=dot(hash2(mod(i+vec2(0.,1.),per)),f-vec2(0.,1.)),d=dot(hash2(mod(i+1.,per)),f-1.);
 return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);}
float fbm(vec2 uv,float per,int oc){float s=0.,a=.5;for(int i=0;i<6;i++){if(i>=oc)break;s+=a*gn(uv*per,per);per*=2.;a*=.5;}return s*1.4+.5;}
vec3 vor(vec2 uv,float per){vec2 p=uv*per,i=floor(p),f=fract(p);float F1=8.,F2=8.,id=0.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),c=mod(i+g,per),r=g+.5+.45*hash2(c)-f;float d=dot(r,r);
  if(d<F1){F2=F1;F1=d;id=h1(c);}else if(d<F2)F2=d;}
 return vec3(sqrt(F1),sqrt(F2),id);}
float H(vec2 uv){
 if(uM==0){vec3 v=vor(uv,26.);float tuft=(1.-smoothstep(0.,.85,v.x))*(.45+.55*v.z);vec3 w=vor(uv+.37,61.);float bl=(1.-smoothstep(0.,.7,w.x))*w.z;
  return clamp(fbm(uv,4.,4)*.3+tuft*.4+bl*.25+fbm(uv,96.,2)*.12-.05,0.,1.);}
 if(uM==1){vec3 v=vor(uv,16.);float peb=step(.64,v.z)*smoothstep(.55,.2,v.x);vec3 w=vor(uv+.21,47.);float grit=step(.5,w.z)*smoothstep(.5,.15,w.x);
  return clamp(fbm(uv,5.,5)*.5+peb*.4+grit*.15+fbm(uv,128.,2)*.08-.08,0.,1.);}
 if(uM==2){vec2 wp=vec2(fbm(uv,4.,3),fbm(uv+.43,4.,3))*.09;vec3 v=vor(uv+wp,3.);float cr=smoothstep(0.,.035,v.y-v.x);vec3 w=vor(uv-wp,9.);float cr2=smoothstep(0.,.025,w.y-w.x);
  float rg=1.-abs(fbm(uv,6.,4)*2.-1.);return clamp(fbm(uv,2.,6)*.62+rg*.22+v.z*.06+fbm(uv,48.,3)*.14-.06,0.,1.)*mix(.45,1.,cr)*mix(.75,1.,cr2);}
 if(uM==3){float w=fbm(uv,3.,3);float r=sin((uv.y*14.+uv.x*2.+w*2.4)*6.28318)*.5+.5;
  return clamp(pow(r,1.6)*.42+fbm(uv,160.,2)*.22+fbm(uv,7.,3)*.3,0.,1.);}
 float a=fbm(uv,5.,5),b=fbm(uv+.3,11.,4);return clamp(a*.6+b*.4,0.,1.);}
void main(){float e=1./512.,h=H(vU),hx=H(vU+vec2(e,0.))-H(vU-vec2(e,0.)),hy=H(vU+vec2(0.,e))-H(vU-vec2(0.,e));
 vec3 n=normalize(vec3(-hx*uK,-hy*uK,1.));gl_FragColor=vec4(n.xy*.5+.5,h,1.);}`;
  const bakeScene = new T3.Scene(), bakeCam = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const bakeMat = new T3.ShaderMaterial({ uniforms: { uM: { value: 0 }, uK: { value: 6 } },
    vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: BAKE_FS, toneMapped: false });
  bakeScene.add(new T3.Mesh(new T3.PlaneGeometry(2, 2), bakeMat));
  const maxAniso = Math.min(8, R.capabilities.getMaxAnisotropy());
  function mkRT(n) {
    const rt = new T3.WebGLRenderTarget(n, n, { depthBuffer: false, generateMipmaps: true,
      minFilter: T3.LinearMipmapLinearFilter, magFilter: T3.LinearFilter, wrapS: T3.RepeatWrapping, wrapT: T3.RepeatWrapping });
    rt.texture.anisotropy = maxAniso; return rt;
  }
  const RT = [mkRT(512), mkRT(512), mkRT(512), mkRT(512), mkRT(256)];
  const STRENGTH = [5, 7, 9, 5, 5];
  function bake() {
    const prev = R.getRenderTarget();
    RT.forEach(function (rt, i) { bakeMat.uniforms.uM.value = i; bakeMat.uniforms.uK.value = STRENGTH[i]; R.setRenderTarget(rt); R.render(bakeScene, bakeCam); });
    R.setRenderTarget(prev);
  }
  bake();

  /* ---------- terrain material: standard lit material with blended detail ---------- */
  const U = { tTurf: { value: RT[0].texture }, tSoil: { value: RT[1].texture }, tRock: { value: RT[2].texture }, tSand: { value: RT[3].texture },
    uDet: { value: 1 }, uSeaY: { value: -999 }, uT: o.uniforms.uT, uCa: o.uniforms.uCa, uLt: o.uniforms.uLt };
  const mat = new T3.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
  mat.onBeforeCompile = function (sh) {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aW;attribute vec4 aW2;varying vec4 vW0;varying vec4 vW1;varying vec3 vWP;varying vec3 vWN;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;vWN=normalize(mat3(modelMatrix)*objectNormal);vW0=aW;vW1=aW2;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D tTurf,tSoil,tRock,tSand;uniform float uDet,uSeaY,uT,uCa;uniform vec3 uLt;
varying vec4 vW0;varying vec4 vW1;varying vec3 vWP;varying vec3 vWN;
float th(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float tvn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(th(i),th(i+vec2(1.,0.)),f.x),mix(th(i+vec2(0.,1.)),th(i+1.),f.x),f.y);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec3 tN=normalize(vWN);float tR=.92;vec3 tE=vec3(0.);
{vec3 Nw=tN;vec2 P=vWP.xz;float dist=length(vWP-cameraPosition);
 vec4 W0=vW0,W1=vW1;vec3 base=diffuseColor.rgb;
 float mac=tvn(P*.018),mac2=tvn(P*.093+7.);
 float wet=1.-smoothstep(uSeaY-.1,uSeaY+.55,vWP.y);
 if(uDet>.5){
  vec4 a1=texture2D(tTurf,P*.29),a2=texture2D(tTurf,P*.067+.31);
  vec4 s1=texture2D(tSoil,P*.27),s2=texture2D(tSoil,P*.061+.53);
  vec4 d1=texture2D(tSand,P*.21),d2=texture2D(tSand,P*.049+.17);
  float hT=a1.b*.62+a2.b*.38,hS=s1.b*.62+s2.b*.38,hD=d1.b*.6+d2.b*.4,hR=.5;
  vec3 dT=vec3(a1.r-.5,0.,a1.g-.5)*1.2+vec3(a2.r-.5,0.,a2.g-.5)*.6,dS=vec3(s1.r-.5,0.,s1.g-.5)*1.4+vec3(s2.r-.5,0.,s2.g-.5)*.6,dD=vec3(d1.r-.5,0.,d1.g-.5)*.9+vec3(d2.r-.5,0.,d2.g-.5)*.5,dR=vec3(0.);
  if(W0.z+W1.y+W1.w>.01){vec3 bw=pow(abs(Nw),vec3(4.));bw/=bw.x+bw.y+bw.z;
   vec4 rx=texture2D(tRock,vWP.zy*.17),ry=texture2D(tRock,P*.17),rz=texture2D(tRock,vWP.xy*.17),r2=texture2D(tRock,P*.043+.7);
   hR=(rx.b*bw.x+ry.b*bw.y+rz.b*bw.z)*.75+r2.b*.25;
   dR=(vec3(0.,rx.g-.5,rx.r-.5)*bw.x+vec3(ry.r-.5,0.,ry.g-.5)*bw.y+vec3(rz.r-.5,rz.g-.5,0.)*bw.z)*2.;}
  vec4 H0=vec4(hT,hS,hR,hD),H1=vec4(hD*.5+.25,hR,hS*.6,hR);
  vec4 B0=W0*(H0+.2),B1=W1*(H1+.2);float mx=max(max(max(B0.x,B0.y),max(B0.z,B0.w)),max(max(B1.x,B1.y),max(B1.z,B1.w)));
  B0=max(B0-(mx-.3),0.)*step(1e-3,W0);B1=max(B1-(mx-.3),0.)*step(1e-3,W1);float sm=dot(B0,vec4(1.))+dot(B1,vec4(1.))+1e-4;B0/=sm;B1/=sm;
  vec3 cT=base*mix(.6,1.2,hT)*mix(vec3(1.07,1.03,.82),vec3(.86,1.03,.98),mac2);
  vec3 cS=base*mix(.58,1.22,hS),cR=base*mix(.5,1.28,hR),cD=base*mix(.8,1.12,hD),cN=base*mix(.9,1.05,hD),cL=base*mix(.35,.9,hR),cM=base*.55*mix(.8,1.1,hS),cF=base*mix(.6,1.2,hR);
  diffuseColor.rgb=cT*B0.x+cS*B0.y+cR*B0.z+cD*B0.w+cN*B1.x+cL*B1.y+cM*B1.z+cF*B1.w;
  tR=.95*B0.x+.93*B0.y+.84*B0.z+.9*B0.w+.6*B1.x+.75*B1.y+.55*B1.z+.85*B1.w;
  vec3 dN=dT*B0.x*.8+dS*B0.y+dR*(B0.z+B1.y+B1.w)+dD*(B0.w*.7+B1.x*.35)+dS*B1.z*.6;
  tN=normalize(Nw+dN/(1.+dist*.02));
  tE=vec3(1.,.32,.06)*pow(smoothstep(.36,.12,hR),2.)*B1.y*(2.2+.8*sin(uT*1.7+P.x*.4+P.y*.3));
 } else {
  tR=.9;tE=vec3(1.,.32,.06)*W1.y*.6;
 }
 diffuseColor.rgb*=(.9+.2*mac)*(.95+.1*mac2);
 diffuseColor.rgb*=mix(1.,.62,wet*(1.-W1.x));tR=mix(tR,.32,wet*step(uSeaY,vWP.y)*(1.-W1.x));
}`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize((viewMatrix*vec4(tN,0.)).xyz);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=tR;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=tE;')
      .replace('#include <opaque_fragment>', `if(uCa>0.&&vWP.y<uSeaY){vec2 p=vWP.xz*.42;float c=sin(p.x*1.7+uT*1.1+sin(p.y*1.3+uT*.8)*1.6)*sin(p.y*1.9-uT*.9+sin(p.x*1.1-uT*.6)*1.6);c=pow(max(c,0.),2.)+pow(max(-c,0.),6.)*.4;outgoingLight+=diffuseColor.rgb*vec3(.75,.95,1.)*c*uCa*.8*exp(-(uSeaY-vWP.y)*.05)*uLt;}
#include <opaque_fragment>`);
  };

  /* ---------- tiles ---------- */
  const out = new Float32Array(11);
  function stepFor(d) { return d < 56 ? 1 : d < 124 ? 2 : d < 230 ? 4 : 8; }
  function buildTile(tx, tz, step) {
    const n = TS / step + 1, N = n + 2, x0 = tx * TS, z0 = tz * TS, hg = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) hg[j * N + i] = hc(x0 + (i - 1) * step, z0 + (j - 1) * step);
    const nv = n * n, ns = 4 * n, tot = nv + ns;
    const pos = new Float32Array(tot * 3), nor = new Float32Array(tot * 3), col = new Float32Array(tot * 3), w0 = new Float32Array(tot * 4), w1 = new Float32Array(tot * 4);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, g = (j + 1) * N + i + 1, h = hg[g];
      const dx = (hg[g + 1] - hg[g - 1]) / (2 * step), dz = (hg[g + N] - hg[g - N]) / (2 * step), il = 1 / Math.hypot(dx, 1, dz);
      const nx = -dx * il, ny = il, nz = -dz * il;
      pos[k * 3] = i * step; pos[k * 3 + 1] = h + OFF; pos[k * 3 + 2] = j * step;
      nor[k * 3] = nx; nor[k * 3 + 1] = ny; nor[k * 3 + 2] = nz;
      o.surf(x0 + i * step, z0 + j * step, h, ny, out);
      col[k * 3] = out[0]; col[k * 3 + 1] = out[1]; col[k * 3 + 2] = out[2];
      for (let q = 0; q < 4; q++) { w0[k * 4 + q] = out[3 + q]; w1[k * 4 + q] = out[7 + q]; }
    }
    const idx = [];
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
      const a = j * n + i, b = a + 1, c = a + n, d = c + 1; idx.push(a, c, d, a, d, b);
    }
    /* skirts hide cracks where tiles of different detail meet */
    const edge = [];
    for (let i = 0; i < n; i++) edge.push(i);
    for (let j = 1; j < n; j++) edge.push(j * n + n - 1);
    for (let i = n - 2; i >= 0; i--) edge.push((n - 1) * n + i);
    for (let j = n - 2; j > 0; j--) edge.push(j * n);
    const drop = step * 1.5 + 1;
    for (let e = 0; e < edge.length; e++) {
      const s = edge[e], k = nv + e;
      pos[k * 3] = pos[s * 3]; pos[k * 3 + 1] = pos[s * 3 + 1] - drop; pos[k * 3 + 2] = pos[s * 3 + 2];
      for (let q = 0; q < 3; q++) { nor[k * 3 + q] = nor[s * 3 + q]; col[k * 3 + q] = col[s * 3 + q]; }
      for (let q = 0; q < 4; q++) { w0[k * 4 + q] = w0[s * 4 + q]; w1[k * 4 + q] = w1[s * 4 + q]; }
    }
    for (let e = 0; e < edge.length; e++) {
      const a = edge[e], b = edge[(e + 1) % edge.length], c = nv + e, d = nv + (e + 1) % edge.length;
      idx.push(a, b, d, a, d, c, a, d, b, a, c, d);
    }
    const g = new T3.BufferGeometry();
    g.setAttribute('position', new T3.BufferAttribute(pos, 3));
    g.setAttribute('normal', new T3.BufferAttribute(nor, 3));
    g.setAttribute('color', new T3.BufferAttribute(col, 3));
    g.setAttribute('aW', new T3.BufferAttribute(w0, 4));
    g.setAttribute('aW2', new T3.BufferAttribute(w1, 4));
    g.setIndex(idx);
    g.computeBoundingSphere();
    const m = new T3.Mesh(g, mat);
    m.position.set(x0, 0, z0); m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix();
    m.userData.terrain = 1;
    return m;
  }
  function key(a, b) { return a + ',' + b; }
  function dropTile(k) { const t = tiles.get(k); scene.remove(t.m); t.m.geometry.dispose(); tiles.delete(k); }
  function update(px, pz, sync) {
    const ctx = Math.floor(px / TS), ctz = Math.floor(pz / TS), R2 = Math.ceil(view / TS) + 1, want = [];
    const keep = new Set();
    for (let a = -R2; a <= R2; a++) for (let b = -R2; b <= R2; b++) {
      const tx = ctx + a, tz = ctz + b, cx = (tx + .5) * TS, cz = (tz + .5) * TS, d = Math.max(0, Math.hypot(cx - px, cz - pz) - TS * .7);
      if (d > view) continue;
      const k = key(tx, tz), st = stepFor(d), t = tiles.get(k); keep.add(k);
      if (!t || t.step !== st) want.push([d, tx, tz, st, k]);
    }
    tiles.forEach(function (t, k) { if (!keep.has(k)) dropTile(k); });
    want.sort(function (a, b) { return a[0] - b[0]; });
    const t0 = performance.now();
    for (let i = 0; i < want.length; i++) {
      const w = want[i];
      if (sync ? w[0] > 90 && i > 0 : (i > 0 && performance.now() - t0 > 4)) break;
      if (tiles.has(w[4])) dropTile(w[4]);
      const m = buildTile(w[1], w[2], w[3]);
      m.castShadow = w[0] < castR;
      scene.add(m); tiles.set(w[4], { m: m, step: w[3] });
    }
    return want.length;
  }
  function clear() { Array.from(tiles.keys()).forEach(dropTile); }
  /* height of the drawn surface: the same triangles as the finest tiles */
  function ground(x, z) {
    const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, ha = hc(ix, iz), hd = hc(ix + 1, iz + 1);
    let h;
    if (fz > fx) { const hcc = hc(ix, iz + 1); h = ha + (hd - hcc) * fx + (hcc - ha) * fz; }
    else { const hb = hc(ix + 1, iz); h = ha + (hb - ha) * fx + (hd - hb) * fz; }
    return h + OFF;
  }
  function slope(x, z) { const e = .6; return Math.hypot(ground(x + e, z) - ground(x - e, z), ground(x, z + e) - ground(x, z - e)) / (2 * e); }
  function ready(px, pz) {
    const ctx = Math.floor(px / TS), ctz = Math.floor(pz / TS);
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (!tiles.has(key(ctx + a, ctz + b))) return false;
    return true;
  }
  return {
    material: mat, uniforms: U, waterNormal: RT[4].texture, OFF: OFF,
    update: update, clear: clear, ground: ground, slope: slope, ready: ready, rebake: bake,
    meshes: function () { return Array.from(tiles.values()).map(function (t) { return t.m; }); },
    setView: function (v, cr) { view = v; castR = cr; },
    count: function () { return tiles.size; }
  };
}
