import { WebGLRenderer, Scene, PerspectiveCamera, Vector2, Vector3, Vector4, Matrix4, Color, Mesh, BufferGeometry, BufferAttribute, ShaderMaterial, GLSL3, WebGLRenderTarget, HalfFloatType, LinearFilter, NoToneMapping, LinearSRGBColorSpace, NoBlending } from "three";
import { skyVert, skyFrag } from "./sky.js";
import { terrain, grass, clods, flowers, stones, drift, petals, birds } from "./ground.js";
import { tree, treeState } from "./tree.js";
import { groundAt } from "./glsl.js";
import { bake } from "./bake.js";
import { HOURS, MOODS } from "./light.js";

const lin = (hex) => new Color(hex).toArray(); // three reads hex as sRGB and hands back linear light
const mix = (a, b, t) => a + (b - a) * t;
const mixA = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const s01 = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

const COLORS = ["zen", "mid", "hor", "sun", "amb", "root", "tip", "ridge", "leaf"];
const NUMS = ["sunUp", "cloud", "mist", "stars", "expo", "rays", "sat"];
const read = (row) => { const o = {}; COLORS.forEach((k) => (o[k] = lin(row[k]))); NUMS.forEach((k) => (o[k] = row[k])); return o; };
const KEYS = HOURS.map((h) => ({ at: h.at, ...read(h) }));
const MOOD = Object.fromEntries(Object.entries(MOODS).map(([k, m]) => [k, { ...read({ ...HOURS.find((h) => h.at === 10), ...m }), calm: m.calm ?? 0.25, warm: m.warm ?? 0 }]));
const blend = (a, b, t) => { const o = {}; COLORS.forEach((k) => (o[k] = mixA(a[k], b[k], t))); NUMS.forEach((k) => (o[k] = mix(a[k], b[k], t))); return o; };
export function lightAt(h) {
  h = ((h % 24) + 24) % 24;
  let i = KEYS.findIndex((k) => k.at > h);
  const b = i < 0 ? KEYS[0] : KEYS[i], a = i <= 0 ? KEYS[KEYS.length - 1] : KEYS[i - 1];
  const span = (b.at - a.at + 24) % 24 || 24, t = ((h - a.at + 24) % 24) / span;
  return blend(a, b, t * t * (3 - 2 * t));
}
/** The sun crosses in front of you: up on the left, down on the right. */
export function sunAt(h, rise = 6.2, set = 18, wide = 0.47) {
  h = ((h % 24) + 24) % 24;
  const k = (h - rise) / (set - rise), a = Math.PI * k;
  const x = -Math.cos(Math.min(Math.PI * 1.12, Math.max(-0.12 * Math.PI, a))) * wide, y = Math.sin(a) * 0.62 + 0.012;
  return new Vector3(x, y, -0.92).normalize();
}

// the far side of the sky from the sun: violet while the sun is low, deep blue by day
const VIOLET = lin("#7A6478"), BLUE = lin("#4F7F9E");
const tri = () => { const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); return g; };
const POST = `out vec2 vU;void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;

export function createLand(canvas, { still = false, seed = 1999 } = {}) {
  const gl = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: false });
  gl.toneMapping = NoToneMapping; gl.outputColorSpace = LinearSRGBColorSpace; gl.autoClear = false; gl.debug.checkShaderErrors = false;
  const small = Math.min(innerWidth, innerHeight) < 560;
  const v3 = () => ({ value: new Vector3() }), n = (v = 0) => ({ value: v });
  const art = bake(gl, tri);
  const U = {
    uNoise: { value: art.noise }, uRanges: { value: art.ranges },
    uTime: n(), uWind: n(1), uMist: n(1), uNight: n(), uShadow: n(0.6), uTall: n(), uHor: v3(), uFog: v3(), uLightDir: v3(), uLightCol: v3(), uAmb: v3(), uEye: v3(),
    uZen: v3(), uMid: v3(), uSunCol: v3(), uSunDir: v3(), uMoonDir: { value: new Vector3(0.34, 0.27, -0.9).normalize() }, uRidge: v3(), uSunUp: n(), uStars: n(), uMoon: n(), uCloud: n(), uCalm: n(0.25), uUnproject: { value: new Matrix4() },
    uRoot: v3(), uTip: v3(), uSoil: { value: new Vector3(...lin("#6B4A32")) }, uBare: n(0.8), uBloom: { value: new Vector3(...lin("#D9A4B6")) }, uPx: n(1), uPetals: n(), uBirds: n(), uFlock: { value: new Vector4() },
    uG: n(), uS: n(1), uR: n(1), uWilt: n(), uLeaf: v3(), uBloomK: n(), uFruitGlow: n(), uSeed: n(1), uSeedGlow: n(1),
  };
  const scene = new Scene(), cam = new PerspectiveCamera(38, 1, 0.08, 400);
  const turf = grass(U, small ? 24000 : 54000), close = grass(U, small ? 9000 : 16000, true), T = tree(U, small ? 9500 : 17000, seed);
  const dust = drift(U, small ? 90 : 190), fall = petals(U, small ? 36 : 80), flock = birds(U, 11);
  const three = stones(U, [3.12, -0.35]);
  const soil = terrain(U), blooms = flowers(U, small ? 420 : 900), sky = new Mesh(tri(), new ShaderMaterial({ glslVersion: GLSL3, uniforms: U, vertexShader: skyVert, fragmentShader: skyFrag, depthWrite: false, blending: NoBlending }));
  sky.frustumCulled = false;
  // Nearest first and the sky last, so nothing is painted that something else will cover.
  [...three, ...T.group, clods(U, small ? 260 : 520), blooms, close, turf, soil, flock, fall, sky, dust].forEach((m, i) => { m.renderOrder = i; scene.add(m); });
  gl.sortObjects = true;

  // ---- after the picture: a little bloom, light through the leaves, and film
  const rt = (w, h, o) => new WebGLRenderTarget(w, h, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false, ...o });
  const main = rt(4, 4, { depthBuffer: true, samples: 4 }), a = rt(4, 4), b = rt(4, 4), rays = rt(4, 4);
  const pass = (frag, uniforms) => { const m = new Mesh(tri(), new ShaderMaterial({ glslVersion: GLSL3, uniforms, vertexShader: POST, fragmentShader: `precision highp float;in vec2 vU;out vec4 o;${frag}`, depthTest: false, depthWrite: false, blending: NoBlending })); m.frustumCulled = false; const s = new Scene(); s.add(m); return { s, u: uniforms }; };
  const bright = pass(`uniform sampler2D t;uniform vec2 px;void main(){vec4 c=vec4(0);for(int i=0;i<4;i++)c+=texture(t,vU+px*vec2(i%2==0?-1.:1.,i<2?-1.:1.));c*=.25;float l=max(c.r,max(c.g,c.b));o=vec4(min(c.rgb,vec3(4.))*smoothstep(.72,1.25,l),c.a);}`, { t: { value: main.texture }, px: { value: new Vector2() } });
  const blur = pass(`uniform sampler2D t;uniform vec2 d;void main(){vec4 c=texture(t,vU)*.227;c+=(texture(t,vU+d*1.385)+texture(t,vU-d*1.385))*.316;c+=(texture(t,vU+d*3.231)+texture(t,vU-d*3.231))*.0703;o=c;}`, { t: { value: null }, d: { value: new Vector2() } });
  const shafts = pass(`uniform sampler2D t;uniform vec2 sun;uniform float asp,time;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
    void main(){vec2 d=(sun-vU)*.82/26.;vec2 p=vU+d*h(gl_FragCoord.xy+fract(time)*61.);float s=0.,w=1.;for(int i=0;i<26;i++){vec2 q=clamp(p,0.,1.);float k=texture(t,q).a;vec2 e=(q-sun)*vec2(asp,1.);s+=k*w*exp(-dot(e,e)*3.2);w*=.968;p+=d;}o=vec4(vec3(s/19.),1.);}`, { t: { value: main.texture }, sun: { value: new Vector2() }, asp: n(1), time: n() });
  const last = pass(`uniform sampler2D t,g,r;uniform vec3 tint;uniform float k,expo,sat,time,fade,asp;uniform vec2 size;uniform vec3 dusk;uniform vec4 box[12];uniform vec3 dim[12];
    float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    vec3 soft(vec3 x){return mix(x,.62+.38*(1.-exp(-(x-.62)/.38)),step(.62,x));}
    void main(){vec4 raw=texture(t,vU);vec3 c=raw.rgb;float sky=smoothstep(.0,.12,raw.a);float ray=texture(r,vU).r;c+=texture(g,vU).rgb*.42;c+=tint*ray*k;c*=expo;
      float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);
      vec2 q=(vU-.5)*vec2(min(asp,1.6)/1.6,1.);c*=1.-.5*smoothstep(.34,1.,length(q)*1.2);
      c=soft(c);c=mix(c,c*c*(3.-2.*c),.16);
      // behind words the light is held down, softly: bright things dim, dark things stay as they are
      vec2 at=vec2(vU.x,1.-vU.y)*size;float hold=0.;for(int i=0;i<12;i++){if(dim[i].y<=0.)continue;vec2 d=max(abs(at-box[i].xy)-box[i].zw,0.)/dim[i].z;hold=max(hold,dim[i].y*exp(-dot(d,d))/dim[i].x);}
      float shine=smoothstep(.8,1.25,dot(raw.rgb,vec3(.333)))*(1.-smoothstep(4.2,4.9,hold));hold*=1.-.85*shine; // the sun itself keeps shining
      float b=max(dot(c,vec3(.2126,.7152,.0722)),1e-4),x=b*hold,keep=x<.02?1.-.5*x:(1.-exp(-x))/x;
      // bright sky becomes deeper sky, not grey; grass only falls into shade
      vec3 hue=c/b;c=b*keep*mix(hue,dusk,(1.-keep)*mix(.14,.8,sky)*(1.-shine));
      c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
      c+=(h(gl_FragCoord.xy+fract(time)*173.)-.5)*.022;o=vec4(c*fade,1.);}`,
    { t: { value: main.texture }, g: { value: a.texture }, r: { value: rays.texture }, tint: v3(), k: n(1), expo: n(1), sat: n(1), time: n(), fade: n(1), asp: n(1), size: { value: new Vector2(1, 1) }, dusk: v3(), box: { value: Array.from({ length: 12 }, () => new Vector4()) }, dim: { value: Array.from({ length: 12 }, () => new Vector3()) } });

  const top = Math.min(devicePixelRatio || 1, small ? 1.75 : 1.6);
  let ratio = Math.min(top, small ? 1.5 : 1.25), W = 0, H = 0;
  function size() {
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return;
    gl.setPixelRatio(ratio); gl.setSize(W, H, false);
    const w = Math.round(W * ratio), h = Math.round(H * ratio);
    main.setSize(w, h); const q = [Math.max(2, w >> 2), Math.max(2, h >> 2)]; a.setSize(...q); b.setSize(...q); rays.setSize(...q);
    bright.u.px.value.set(1.2 / w, 1.2 / h); cam.aspect = W / H;
  }

  // on a tall narrow screen the sun keeps a narrower path, so it never leaves the window
  // `arc` draws the path in further, for a view that wants the sun beside its words
  let arc = 1;
  const wide = () => 0.47 * arc * Math.min(1, Math.max(0.36, W / H / 1.4));
  const tmp = new Vector3(), look = new Vector3(), clip = new Vector4();
  const set3 = (u, c) => u.value.set(c[0], c[1], c[2]);
  function apply(s) {
    arc = s.arc ?? 1; let L = lightAt(s.hour); let calm = 0.25;
    if (s.mood > 0.001) { const A = MOOD[s.moodA], B = MOOD[s.moodB]; L = blend(L, blend(A, B, s.moodT), s.mood); calm = mix(0.25, mix(A.calm, B.calm, s.moodT), s.mood); }
    const sun = sunAt(s.hour, s.rise, s.set, wide()), night = 1 - s01(-0.13, -0.02, sun.y);
    U.uNight.value = night; U.uSunDir.value.copy(sun); U.uSunUp.value = L.sunUp * (1 - night); U.uMoon.value = s01(0.55, 1, night) * (1 - s.mood); U.uStars.value = L.stars * (s.stars ?? 1); U.uCloud.value = L.cloud; U.uMist.value = L.mist * (s.mist ?? 1); U.uCalm.value = calm;
    set3(U.uZen, L.zen); set3(U.uMid, L.mid); set3(U.uHor, L.hor); set3(U.uSunCol, L.sun); set3(U.uAmb, L.amb); set3(U.uRoot, L.root); set3(U.uTip, L.tip); set3(U.uRidge, L.ridge); set3(U.uLeaf, L.leaf);
    U.uFog.value.copy(U.uHor.value).lerp(U.uMid.value, 0.3 + 0.2 * night);
    // by night the moon does the lighting, softly
    const by = s01(0.35, 0.9, night);
    U.uLightDir.value.copy(sun); U.uLightDir.value.y = Math.max(0.09, sun.y); U.uLightDir.value.lerp(U.uMoonDir.value, by).normalize();
    const low = s01(-0.03, 0.09, sun.y);
    U.uLightCol.value.copy(U.uSunCol.value).multiplyScalar(1.75 * L.sunUp * mix(0.25, 1, low) * (1 - by)).add(tmp.set(0.3, 0.41, 0.52).multiplyScalar(by * 0.62));
    U.uShadow.value = 0.72 * Math.max(low * (1 - by), by * 0.5);
    const t = treeState(s.growth);
    U.uG.value = s.growth; U.uS.value = t.S; U.uR.value = t.R; U.uTall.value = t.tall; U.uBloomK.value = t.bloom; U.uPetals.value = t.bloom * (s.growth > 33 ? 1 : 0); U.uWilt.value = s.wilt; U.uFruitGlow.value = s.fruitGlow ?? 0;
    U.uSeed.value = mix(1, 0.72, s01(0.8, 4, s.growth)); U.uSeedGlow.value = (1 - s01(0.8, 2.6, s.growth)) * (s.seedGlow ?? 1); U.uBare.value = mix(0.62, 1.15, s01(2, 40, s.growth));
    T.seed.visible = s.growth < 14; T.seedling.visible = s.growth > 112; T.blossom.visible = t.bloom > 0.01; fall.visible = U.uPetals.value > 0.05; T.fruit.visible = s.growth > 45;
    U.uBirds.value = s.birds ?? 0; flock.visible = (s.birds ?? 0) > 0.01; if (flock.visible) U.uFlock.value.set(((U.uTime.value * 1.5 + 14) % 74) - 34, 7.2, -30, 0);
    // ---- where you stand. A tall narrow screen looks through a taller window, so the land stays wide enough.
    const asp = W / H; cam.fov = asp < 1 ? Math.min(62, (2 * Math.atan(Math.tan((s.fov * Math.PI) / 360) * mix(1, 1.62, s01(1, 0.46, asp))) * 180) / Math.PI) : s.fov;
    cam.position.set(s.x, s.y, s.z); cam.position.y = Math.max(cam.position.y, groundAt(s.x, s.z) + 0.16);
    look.set(s.tx, s.ty, s.tz); cam.lookAt(look); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    // slide the picture inside the frame, as a view camera does, to keep the tree beside the words
    cam.projectionMatrix.elements[8] = -s.sx * 2; cam.projectionMatrix.elements[9] = -s.sy * 2; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    U.uEye.value.copy(cam.position); U.uUnproject.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); U.uPx.value = H * ratio * cam.projectionMatrix.elements[5];
    // ---- film
    const src = by > 0.5 ? U.uMoonDir.value : sun; clip.set(src.x, src.y, src.z, 0).applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix);
    const sx = (clip.x / clip.w) * 0.5 + 0.5, sy = (clip.y / clip.w) * 0.5 + 0.5; shafts.u.sun.value.set(sx, sy); shafts.u.asp.value = asp;
    const inView = clip.w > 0 ? 1 - s01(0.15, 0.75, Math.max(Math.abs(sx - 0.5) - 0.5, Math.abs(sy - 0.5) - 0.5)) : 0;
    last.u.tint.value.copy(by > 0.5 ? tmp.set(0.3, 0.38, 0.46) : U.uSunCol.value); last.u.k.value = inView * (by > 0.5 ? 0.12 : 0.24 * L.rays * L.sunUp); last.u.expo.value = L.expo * (s.expo ?? 1); last.u.sat.value = L.sat * (1 - 0.18 * s.wilt); last.u.asp.value = asp; last.u.fade.value = s.fade ?? 1;
    last.u.size.value.set(W, H);
    // what is dimmed takes on the colour of the sky overhead, as a real shadow does
    const day = s01(0.07, 0.29, sun.y), z = look.set(...VIOLET).lerp(tmp.set(...BLUE), day).lerp(U.uZen.value, night), zl = z.x * 0.2126 + z.y * 0.7152 + z.z * 0.0722 || 1; last.u.dusk.value.copy(z).multiplyScalar(1 / zl);
    for (let i = 0; i < 12; i++) { const w = s.words?.[i]; last.u.dim.value[i].set(w?.cap ?? 1, w?.k ?? 0, w?.soft ?? 1); if (w) last.u.box.value[i].set((w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2, (w.x1 - w.x0) / 2, (w.y1 - w.y0) / 2); }
  }
  function draw(target, p) { gl.setRenderTarget(target); gl.render(p.s, cam); }
  function render(s, time) {
    if (!W) size(); if (!W) return;
    U.uTime.value = time; shafts.u.time.value = last.u.time.value = still ? 0 : time;
    apply(s);
    gl.setRenderTarget(main); gl.clear(); gl.render(scene, cam);
    draw(a, bright); blur.u.t.value = a.texture; blur.u.d.value.set(1.6 / a.width, 0); draw(b, blur); blur.u.t.value = b.texture; blur.u.d.value.set(0, 1.6 / a.height); draw(a, blur);
    draw(rays, shafts); draw(null, last);
  }
  const project = (v) => { tmp.copy(v).project(cam); return { x: (tmp.x * 0.5 + 0.5) * W, y: (0.5 - tmp.y * 0.5) * H, ahead: tmp.z < 1 }; };
  return {
    render, size, project, gl,
    fruitAt: (k) => project(look.copy(T.named[k]).multiplyScalar(U.uS.value)),
    /** Where the sun stands in the window at an hour, from where you are now. */
    sunAt: (h) => { const d = sunAt(h, undefined, undefined, wide()); clip.set(d.x, d.y, d.z, 0).applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix); return { x: (clip.x / clip.w * 0.5 + 0.5) * W, y: (0.5 - clip.y / clip.w * 0.5) * H }; },
    tall: (g) => treeState(g).tall,
    get ratio() { return ratio; },
    /** Slower devices get a slightly softer picture, never a slower page. */
    ease(step) { const next = Math.min(top, Math.max(0.55, ratio * step)); if (Math.abs(next - ratio) < 0.02) return false; ratio = next; size(); return true; },
    thin(k) { turf.geometry.instanceCount = Math.round(turf.userData.max * k); },
    /** Prepares every shader without holding up the page. */
    async compile() { gl.setRenderTarget(main); scene.traverse((m) => (m.visible = true)); await gl.compileAsync(scene, cam); for (const p of [bright, blur, shafts, last]) await gl.compileAsync(p.s, cam); },
  };
}
