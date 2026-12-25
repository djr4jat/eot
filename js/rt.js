/* Screen-space ray tracing (version 2.1).
   Browsers have no access to ray-tracing hardware, so these effects trace rays through the depth buffer
   (screen-space ray marching), which is how most games run them in real time:
   - ambient occlusion: rays from each point find nearby surfaces that block sky light (creases, under bellies, between roots);
   - contact shadows: a short ray towards the sun finds small shadows the shadow map is too coarse for (feet, pebbles, faces);
   - light shafts: rays from each pixel towards the sun test whether the sun is hidden by trees, rocks or clouds;
   - water reflections: rays bounce off the water and march through last frame's picture to find what they hit.
   Built to be easy on the eyes: no random noise that changes from frame to frame (a fixed 4x4 pattern that a 4x4 blur removes),
   gentle strengths, soft fades at screen edges and with distance, highlights clamped, and every effect fades in and out over
   about a second instead of switching on at once.
   Cost: the effects run at half resolution, and there are two levels (1: light, for phones; 2: full, for computers). */

const VS = 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}';
const COMMON = `uniform float uN,uF,uPx,uPy;
float linZ(float d){float z=d*2.-1.;return 2.*uN*uF/(uF+uN-z*(uF-uN));}
vec3 vpos(vec2 u,float z){return vec3((u*2.-1.)*z/vec2(uPx,uPy),-z);}
`;

/* pass 1 (half resolution): r = ambient occlusion, g = contact shadow, b = light shaft, a = linear depth */
const FX_FS = COMMON + `uniform sampler2D tD,tC;uniform vec2 uFt;uniform float uAsp,uR,uI,uAOd,uCSd,uGR;uniform vec3 uLv;uniform vec2 uSun;varying vec2 vU;
float bay(vec2 f){ivec2 p=ivec2(mod(f,4.));int i=p.x+p.y*4;
 float B[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);return (B[i]+.5)/16.;}
float zAt(vec2 u){return linZ(texture2D(tD,u).r);}
void main(){
 vec2 u0=(floor(vU/uFt)+.5)*uFt;float d=texture2D(tD,u0).r,j=bay(gl_FragCoord.xy),gr=0.;
#if GR_N>0
 if(uGR>.001){vec2 dv=uSun-vU;float L=length(dv*vec2(uAsp,1.));vec2 st=dv*min(1.,.55/max(L,1e-4))/float(GR_N);float vis=0.,ws=0.;
  for(int i=0;i<GR_N;i++){vec2 q=vU+st*(float(i)+j);float g=length((q-uSun)*vec2(uAsp,1.)),w=exp(-g*4.);ws+=w;
   if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.){float sky=step(.99999,texture2D(tD,q).r)*(1.-texture2D(tC,q).a);vis+=sky*w;}else vis+=w*.5;}
  vis/=max(ws,1e-4);gr=uGR*vis*vis*exp(-L*3.2);}
#endif
 if(d>=.99999){gl_FragColor=vec4(1.,0.,gr,1e4);return;}
 float z=linZ(d);vec3 P=vpos(u0,z);
 vec2 tx=vec2(uFt.x,0.),ty=vec2(0.,uFt.y);float zr=zAt(u0+tx),zl=zAt(u0-tx),zu=zAt(u0+ty),zd=zAt(u0-ty);
 vec3 dx=abs(zr-z)<abs(z-zl)?vpos(u0+tx,zr)-P:P-vpos(u0-tx,zl),dy=abs(zu-z)<abs(z-zd)?vpos(u0+ty,zu)-P:P-vpos(u0-ty,zd);
 vec3 N=normalize(cross(dx,dy));
 float ao=1.,rs=uR*uPy*.5/z;
 if(rs>uFt.y*3.&&z<uAOd){rs=min(rs,.1);float occ=0.,r2=uR*uR;
  for(int i=0;i<AO_N;i++){float a=float(i)*2.39996+j*6.28318,r=sqrt((float(i)+.5)/float(AO_N));vec2 su=u0+vec2(cos(a)/uAsp,sin(a))*r*rs;su=(floor(su/uFt)+.5)*uFt;
   vec3 v=vpos(su,zAt(su))-P;float vv=dot(v,v),f=max(0.,1.-vv/r2);occ+=f*max(dot(v,N)*inversesqrt(vv+1e-5)-.2,0.)*step(z*z*2e-5,vv);}
  ao=1.-clamp(occ/float(AO_N)*uI,0.,.85);ao=mix(1.,ao,1.-smoothstep(uAOd*.55,uAOd,z));}
 float cs=0.;
#if CS_N>0
 if(z<uCSd&&dot(N,uLv)>.04){vec3 o=P+N*(.02+z*.002);float len=.35+z*.01;
  for(int i=0;i<CS_N;i++){vec3 q=o+uLv*(len*(float(i)+j)/float(CS_N));vec2 qu=vec2(q.x*uPx,q.y*uPy)/(-q.z)*.5+.5;
   if(qu.x<0.||qu.y<0.||qu.x>1.||qu.y>1.)break;float dz=-q.z-zAt(qu),b=.012+z*.0015;cs=max(cs,smoothstep(b,b*3.,dz)*(1.-smoothstep(.15,.3,dz))*(1.-float(i)/float(CS_N)));}
  cs*=1.-smoothstep(uCSd*.55,uCSd,z);}
#endif
 gl_FragColor=vec4(ao,cs,gr,z);}`;

/* pass 2 (half resolution): a 4x4 blur that keeps edges, which removes the fixed 4x4 pattern completely */
const BLUR_FS = `uniform sampler2D tA;uniform vec2 uHt;varying vec2 vU;
void main(){vec4 c=texture2D(tA,vU);float z=c.a;vec3 s=vec3(0.);float ws=0.;
 for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec4 t=texture2D(tA,vU+vec2(float(x),float(y))*uHt);float w=max(0.,1.-abs(t.a-z)/(z*.06+.05))+1e-4;s+=t.rgb*w;ws+=w;}
 gl_FragColor=vec4(s/ws,z);}`;

/* pass 3 (half resolution): this frame's picture and distances, kept for next frame's water reflections */
const KEEP_FS = COMMON + `uniform sampler2D tC,tD;varying vec2 vU;
void main(){vec4 c=texture2D(tC,vU);float d=texture2D(tD,vU).r;vec3 col=c.rgb/max(c.a,1e-3);float l=dot(col,vec3(.2126,.7152,.0722));col*=min(1.,5./max(l,1e-4));
 gl_FragColor=vec4(col,(d>=.99999||c.a<.5)?1e4:length(vpos(vU,linZ(d))));}`;

/* pass 4 (full resolution, to the screen): apply the effects, tone map, and lay the scene over the sky */
const COMP_FS = COMMON + `uniform sampler2D tC,tD,tB;uniform vec2 uHr;uniform float uAOs,uCSs;uniform vec3 uGRc;uniform int uDbg;varying vec2 vU;
void main(){vec4 c=texture2D(tC,vU);float a=clamp(c.a,0.,1.);vec3 col=c.rgb/max(c.a,1e-4);float d=texture2D(tD,vU).r,z=d>=.99999?1e4:linZ(d);
 vec2 hp=vU*uHr-.5,f=fract(hp),b=(floor(hp)+.5)/uHr,h=1./uHr;vec3 e=vec3(0.);float ws=0.;
 for(int i=0;i<4;i++){vec2 o=vec2(float(i-(i/2)*2),float(i/2));vec4 t=texture2D(tB,b+o*h);float w=(o.x>.5?f.x:1.-f.x)*(o.y>.5?f.y:1.-f.y)*(1./(abs(t.a-z)+z*.02+1e-3))+1e-6;e+=t.rgb*w;ws+=w;}
 e/=ws;
 if(d<.99999){col*=mix(1.,e.r,uAOs);col*=1.-e.g*uCSs;}
 gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
 gl_FragColor=vec4((gl_FragColor.rgb+uGRc*e.b*(1.-exp(-min(z,400.)/45.)))*a,a);
 if(uDbg>0)gl_FragColor=vec4(vec3(uDbg==1?e.r:uDbg==2?1.-e.g:e.b*2.),1.);}`;

/* added to the water shader: march the reflected ray through last frame's picture */
export const WATER_SSR = `uniform sampler2D uSSR;uniform mat4 uSSRm;uniform vec3 uSSRc;uniform float uSSRo,uSSRl;uniform int uSSRs;
vec4 ssr(vec3 o,vec3 r){float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),tp=0.;
 for(int i=0;i<24;i++){if(i>=uSSRs)break;float t=pow((float(i)+j+.5)/float(uSSRs),2.)*uSSRl;vec3 p=o+r*t;vec4 c=uSSRm*vec4(p,1.);if(c.w<=.01)break;vec2 u=c.xy/c.w*.5+.5;
  if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)break;float dz=distance(p,uSSRc)-texture2D(uSSR,u).a;
  if(dz>0.&&dz<max(1.2,t*.35)){float a=tp,b=t;for(int k=0;k<4;k++){float m=(a+b)*.5;vec3 pm=o+r*m;vec4 cm=uSSRm*vec4(pm,1.);if(distance(pm,uSSRc)>texture2D(uSSR,cm.xy/cm.w*.5+.5).a)b=m;else a=m;}
   vec4 cb=uSSRm*vec4(o+r*b,1.);vec2 ub=cb.xy/cb.w*.5+.5;vec2 e=smoothstep(0.,.1,ub)*smoothstep(0.,.1,1.-ub);
   return vec4(texture2D(uSSR,ub).rgb,e.x*e.y*(1.-smoothstep(uSSRl*.55,uSSRl,b)));}
  tp=t;}
 return vec4(0.);}
`;

export function createRT(T3, R, o) {
  const gl = R.getContext();
  const ok = R.capabilities.isWebGL2 && (R.extensions.has('EXT_color_buffer_float') || R.extensions.has('EXT_color_buffer_half_float'));
  const quadCam = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadScene = new T3.Scene(), quad = new T3.Mesh(new T3.PlaneGeometry(2, 2));
  quad.frustumCulled = false; quadScene.add(quad);
  const common = { uN: { value: .1 }, uF: { value: 1600 }, uPx: { value: 1 }, uPy: { value: 1 } };
  const mk = (fs, u, extra) => new T3.ShaderMaterial(Object.assign({ vertexShader: VS, fragmentShader: fs, uniforms: Object.assign({}, common, u), depthTest: false, depthWrite: false, toneMapped: false }, extra));
  const fxM = mk(FX_FS, { tD: { value: null }, tC: { value: null }, uFt: { value: new T3.Vector2() }, uAsp: { value: 1 }, uR: { value: 1 }, uI: { value: 1.7 }, uAOd: { value: 70 }, uCSd: { value: 30 }, uGR: { value: 0 }, uLv: { value: new T3.Vector3(0, 1, 0) }, uSun: { value: new T3.Vector2(.5, .5) } });
  const blurM = mk(BLUR_FS, { tA: { value: null }, uHt: { value: new T3.Vector2() } });
  const keepM = mk(KEEP_FS, { tC: { value: null }, tD: { value: null } });
  const compM = mk(COMP_FS, { tC: { value: null }, tD: { value: null }, tB: { value: null }, uHr: { value: new T3.Vector2() }, uAOs: { value: 0 }, uCSs: { value: 0 }, uGRc: { value: new T3.Color() }, uDbg: { value: 0 } },
    { toneMapped: true, transparent: true, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneMinusSrcAlphaFactor, blendSrcAlpha: T3.OneFactor, blendDstAlpha: T3.OneMinusSrcAlphaFactor });
  let M = null, A = null, B = null, K = null, w = 0, h = 0, smp = -1;
  const st = { on: false, level: 2, fade: 0, ready: false, ok: ok };
  const LV = { 1: { ao: 6, cs: 0, gr: 16, ssr: 12, r: .8, ssrL: 45 }, 2: { ao: 12, cs: 10, gr: 28, ssr: 20, r: 1.1, ssrL: 70 } };
  function setLevel(l) {
    st.level = l; const c = LV[l];
    fxM.defines = { AO_N: c.ao, CS_N: c.cs, GR_N: c.gr }; fxM.needsUpdate = true; fxM.uniforms.uR.value = c.r;
  }
  setLevel(2);
  const DB = new T3.Vector2();
  function targets() {
    const v = R.getDrawingBufferSize(DB), s = o.samples();
    if (M && v.x === w && v.y === h && s === smp) return;
    [M, A, B, K].forEach(t => t && t.dispose());
    w = v.x; h = v.y; smp = s; const hw = Math.max(1, w >> 1), hh = Math.max(1, h >> 1);
    const dt = new T3.DepthTexture(w, h); dt.type = T3.UnsignedIntType;
    M = new T3.WebGLRenderTarget(w, h, { type: T3.HalfFloatType, samples: s, depthTexture: dt });
    const hf = { type: T3.HalfFloatType, depthBuffer: false, minFilter: T3.LinearFilter, magFilter: T3.LinearFilter };
    A = new T3.WebGLRenderTarget(hw, hh, Object.assign({}, hf, { minFilter: T3.NearestFilter, magFilter: T3.NearestFilter }));
    B = new T3.WebGLRenderTarget(hw, hh, Object.assign({}, hf, { minFilter: T3.NearestFilter, magFilter: T3.NearestFilter }));
    K = new T3.WebGLRenderTarget(hw, hh, hf);
    st.ready = false;
  }
  const PV = new T3.Matrix4(), tmp = new T3.Vector3(), fwd = new T3.Vector3(), sunV = new T3.Vector3(), cc = new T3.Color();
  function pass(mat, target) { quad.material = mat; R.setRenderTarget(target); R.render(quadScene, quadCam); }
  /* env(): { sun: world direction to the sun, sunUp, sunColor (linear), underwater, water: water uniforms, dome: sky mesh } */
  function render(scene, cam, dt) {
    const e = o.env(), W = e.water;
    st.fade = Math.max(0, Math.min(1, st.fade + (st.on && ok ? 1 : -1) * Math.min(dt || .016, .05) / .9));
    if (st.fade <= 0 || !ok) { if (W) W.uSSRo.value = 0; st.ready = false; R.setRenderTarget(null); R.render(scene, cam); return; }
    targets();
    const P = cam.projectionMatrix.elements;
    for (const m of [fxM, keepM, compM]) { const u = m.uniforms; u.uN.value = cam.near; u.uF.value = cam.far; u.uPx.value = P[0]; u.uPy.value = P[5]; }
    /* 1: the scene without the sky into a high-range buffer with transparent background */
    const pc = R.getClearColor(cc).getHex(), pa = R.getClearAlpha(), ac = R.autoClear;
    const bg = scene.background; scene.background = null;
    e.dome.visible = false; R.setClearColor(0x000000, 0); R.setRenderTarget(M); R.render(scene, cam);
    e.dome.visible = true; scene.background = bg;
    /* 2: effects */
    const f = st.fade, sm = f * f * (3 - 2 * f), aspect = w / h;
    sunV.copy(e.sun).normalize(); cam.getWorldDirection(fwd);
    const facing = Math.max(0, Math.min(1, (fwd.dot(sunV) - .05) / .5)), day = Math.max(0, Math.min(1, (sunV.y + .02) / .14));
    tmp.copy(cam.position).addScaledVector(sunV, 100).project(cam);
    const fu = fxM.uniforms;
    fu.tD.value = M.depthTexture; fu.tC.value = M.texture; fu.uFt.value.set(1 / w, 1 / h); fu.uAsp.value = aspect;
    fu.uSun.value.set(tmp.x * .5 + .5, tmp.y * .5 + .5); fu.uGR.value = e.sunUp && !e.underwater ? .4 * facing * day : 0;
    fu.uLv.value.copy(sunV).transformDirection(cam.matrixWorldInverse);
    fu.uCSd.value = e.sunUp && !e.underwater ? 18 : 0;
    pass(fxM, A);
    blurM.uniforms.tA.value = A.texture; blurM.uniforms.uHt.value.set(1 / A.width, 1 / A.height); pass(blurM, B);
    /* 3: keep this frame for next frame's water reflections */
    keepM.uniforms.tC.value = M.texture; keepM.uniforms.tD.value = M.depthTexture; pass(keepM, K);
    /* 4: sky straight to the screen, then the scene over it */
    R.setRenderTarget(null); if (bg && bg.isColor) R.setClearColor(bg, 1); R.render(e.dome, cam); R.setClearColor(pc, pa);
    const cu = compM.uniforms; cu.tC.value = M.texture; cu.tD.value = M.depthTexture; cu.tB.value = B.texture; cu.uHr.value.set(B.width, B.height);
    cu.uAOs.value = .85 * sm; cu.uCSs.value = (st.level > 1 ? .4 : 0) * sm * day;
    cu.uGRc.value.copy(e.sunColor); const mx = Math.max(cu.uGRc.value.r, cu.uGRc.value.g, cu.uGRc.value.b, 1e-3); cu.uGRc.value.multiplyScalar(.55 * sm / mx);
    R.autoClear = false; quad.material = compM; R.render(quadScene, quadCam); R.autoClear = ac;
    /* water reads this frame's picture next frame */
    if (W) {
      W.uSSR.value = K.texture; W.uSSRm.value.copy(PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); W.uSSRc.value.copy(cam.position);
      W.uSSRo.value = st.ready ? sm * (e.underwater ? 0 : 1) : 0; W.uSSRs.value = LV[st.level].ssr; W.uSSRl.value = LV[st.level].ssrL;
    }
    st.ready = true;
  }
  return {
    st, render, setLevel, debug(v) { compM.uniforms.uDbg.value = v | 0; },
    set(on) { st.on = !!on; },
    waterUniforms() { return { uSSR: { value: null }, uSSRm: { value: new T3.Matrix4() }, uSSRc: { value: new T3.Vector3() }, uSSRo: { value: 0 }, uSSRl: { value: 60 }, uSSRs: { value: 12 } }; }
  };
}
