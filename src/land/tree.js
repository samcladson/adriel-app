import { BufferAttribute, BufferGeometry, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, GLSL3, DoubleSide, SphereGeometry, Vector3, Quaternion } from "three";
import { NOISE, GROUND, LIGHT, SHADE } from "./glsl.js";
import { rng } from "./ground.js";

// The tree is one real skeleton, trunk to twig, and every part of it has a day it is born.
// `uG` is days of growth, exactly as the app counts them.
const table = (rows) => (g) => {
  if (g <= rows[0][0]) return rows[0][1];
  for (let i = 1; i < rows.length; i++) if (g <= rows[i][0]) { const [a, b] = [rows[i - 1], rows[i]]; const t = (g - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; }
  return rows[rows.length - 1][1];
};
export const scaleAt = table([[0, 1.4], [0.6, 1.8], [1.5, 3], [3, 3], [7, 2.7], [14, 3.1], [24, 3.8], [34, 4.5], [48, 5.1], [75, 5.7], [125, 6.3]]);
const thickAt = table([[0, 0.3], [1, 0.5], [3, 0.8], [7, 1.5], [14, 3.2], [24, 6], [34, 9], [48, 11.5], [75, 14.5], [125, 17.5]]);
const s01 = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const trunkOut = (g) => { const t = Math.min(1, Math.max(0, (g - 0.55) / 12.5)); return 1 - (1 - t) * (1 - t); };
export const treeState = (g) => ({
  S: scaleAt(g), R: thickAt(g),
  // how high it stands, for its shade and for the camera
  tall: scaleAt(g) * (0.37 * trunkOut(g) + 0.56 * s01(9, 34, g)),
  bloom: s01(30, 35, g) * (1 - s01(46, 53, g)) + 0.42 * s01(88, 92, g) * (1 - s01(104, 112, g)),
});

const EXT = /* glsl */ `
uniform float uG,uS,uR,uWilt;
float ext(float b,float d){float t=clamp((uG-b)/d,0.,1.);return 1.-(1.-t)*(1.-t);}
vec3 sway(vec3 p){float h=max(p.y,0.);float w=gust(p.xz+3.)-.35;float a=h*h*.0085/(1.+h*.05);
  return p+vec3(.95,0.,.28)*(w*1.7+sin(uTime*1.25*uWind+p.x*.5+p.z*.4)*.38)*a*uWind;}`;

function skeleton(seed) {
  const r = rng(seed), up = new Vector3(0, 1, 0), list = [];
  const spread = (dir, ang, turn) => {
    const side = Math.abs(dir.y) > 0.95 ? new Vector3(1, 0, 0) : new Vector3().crossVectors(dir, up).normalize();
    side.applyQuaternion(new Quaternion().setFromAxisAngle(dir, turn));
    return dir.clone().applyQuaternion(new Quaternion().setFromAxisAngle(side, ang)).normalize();
  };
  // Each limb is walked in small steps, turning a little toward the light and a little at random.
  const limb = (from, dir, len, r0, r1, n, birth, dur, level, lift, wander) => {
    const pts = [from.clone()], p = from.clone(), d = dir.clone();
    for (let i = 0; i < n; i++) {
      d.add(new Vector3((r() - 0.5) * wander, lift + (r() - 0.5) * wander * 0.5, (r() - 0.5) * wander)).normalize();
      p.addScaledVector(d, len / n); pts.push(p.clone());
    }
    const b = { pts, r0, r1, birth, dur, level, dir: d.clone() }; list.push(b); return b;
  };
  const at = (b, u) => { const f = u * (b.pts.length - 1), i = Math.min(b.pts.length - 2, Math.floor(f)); return b.pts[i].clone().lerp(b.pts[i + 1], f - i); };
  const heading = (b, u) => { const i = Math.min(b.pts.length - 2, Math.floor(u * (b.pts.length - 1))); return b.pts[i + 1].clone().sub(b.pts[i]).normalize(); };
  const trunk = limb(new Vector3(0, -0.012, 0), new Vector3(0.1, 1, 0.02), 0.36, 0.05, 0.034, 12, 0.55, 12.5, 0, 0.1, 0.3);
  const shapes = [0.5, 0.175, 0.11, 0.07];
  const grow = (b, level) => {
    const N = [7, 5, 4, 3][level], first = level ? 0.3 : 0.6, spin = r() * 6.283;
    for (let k = 0; k < N; k++) {
      const u = Math.min(1, first + (1 - first) * ((k + 0.6 + r() * 0.4) / N));
      const from = at(b, u), last = k === N - 1;
      const ang = last ? 0.16 + r() * 0.2 : [0.92, 0.78, 0.8, 0.8][level] * (level ? 0.78 + r() * 0.46 : (0.94 + r() * 0.12) * (1.18 - 0.6 * (k / N)));
      let dir = spread(heading(b, u), ang, spin + k * 2.399 + r() * (level ? 0.5 : 0.2));
      // keep the crown a broad dome: out, then up
      if (level) { const out = new Vector3(from.x, 0, from.z); if (out.lengthSq() > 1e-4) dir.addScaledVector(out.normalize(), 0.3); dir.y += from.y > 0.7 ? -0.3 : from.y < 0.45 ? 0.3 : 0.1; dir.normalize(); }
      const len = (level === 0 ? (last ? 0.2 : 0.31 - 0.05 * (k / N)) : shapes[level]) * (0.78 + r() * 0.45);
      const r0 = (b.r0 + (b.r1 - b.r0) * u) * (last ? 0.86 : [0.62, 0.6, 0.58, 0.6][level]);
      const birth = [8, 13.5, 19, 24.5][level] + r() * [3.5, 4, 5, 8][level] + k * 0.3;
      const c = limb(from, dir, len, r0, r0 * 0.5, [7, 5, 4, 3][level], birth, 6.5, level + 1, [0.1, 0.05, 0.02, -0.02][level], [0.34, 0.36, 0.4, 0.4][level]);
      if (level < 3) grow(c, level + 1);
    }
  };
  grow(trunk, 0);
  return { list, at, r };
}

export function tree(U, leaves, shape = 1999) {
  const { list, at, r } = skeleton(shape);
  const mat = (o) => new ShaderMaterial({ glslVersion: GLSL3, uniforms: U, side: DoubleSide, ...o });

  // ---- wood
  const pos = [], start = [], off = [], info = [], uv = [], idx = [];
  for (const b of list) {
    const sides = [11, 8, 6, 4, 3][b.level], n = b.pts.length;
    let ref = new Vector3(1, 0, 0);
    const base = pos.length / 3;
    for (let i = 0; i < n; i++) {
      const t = (b.pts[Math.min(n - 1, i + 1)]).clone().sub(b.pts[Math.max(0, i - 1)]).normalize();
      ref = ref.clone().addScaledVector(t, -ref.dot(t)); if (ref.lengthSq() < 0.01) ref.set(0, 0, 1).addScaledVector(t, -t.z); ref.normalize();
      const bi = new Vector3().crossVectors(t, ref), u = i / (n - 1);
      let rad = b.r0 + (b.r1 - b.r0) * u;
      if (!b.level) rad *= 1 + 0.75 * Math.pow(1 - u, 7); // it spreads where it meets the ground
      for (let s = 0; s < sides; s++) {
        const a = (s / sides) * 6.283, lump = b.level < 2 ? 1 + 0.13 * Math.sin(a * 3 + u * 5) + 0.07 * Math.sin(a * 5 - u * 9) : 1;
        const o = ref.clone().multiplyScalar(Math.cos(a)).addScaledVector(bi, Math.sin(a));
        pos.push(b.pts[i].x, b.pts[i].y, b.pts[i].z); start.push(b.pts[0].x, b.pts[0].y, b.pts[0].z);
        off.push(o.x, o.y, o.z); info.push(rad * lump, b.birth, b.dur, b.level); uv.push(a, u);
        if (i < n - 1) { const p = base + i * sides + s, q = base + i * sides + ((s + 1) % sides); idx.push(p, q, p + sides, q, q + sides, p + sides); }
      }
    }
  }
  const wg = new BufferGeometry();
  wg.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); wg.setAttribute("start", new BufferAttribute(new Float32Array(start), 3));
  wg.setAttribute("off", new BufferAttribute(new Float32Array(off), 3)); wg.setAttribute("info", new BufferAttribute(new Float32Array(info), 4));
  wg.setAttribute("st", new BufferAttribute(new Float32Array(uv), 2)); wg.setIndex(idx);
  const wood = new Mesh(wg, mat({
    vertexShader: `in vec3 start,off;in vec4 info;in vec2 st;out vec3 vP,vN;out vec2 vS;out float vL;${NOISE}${LIGHT}${EXT}
    void main(){float e=ext(info.y,info.z);vec3 p=mix(start,position,e)*uS+off*max(info.x*uR*.155,.0035)*pow(e,.6)*(e>0.?1.:0.);
      p=sway(p);vP=p;vN=off;vS=st;vL=info.w;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `precision highp float;in vec3 vP,vN;in vec2 vS;in float vL;out vec4 o;${NOISE}${LIGHT}uniform float uG;
    void main(){float g=fbm(vec2(vS.x*2.6+noise(vP.xy*3.)*1.4,vP.y*2.4));float f=noise(vec2(vS.x*7.,vP.y*9.));
      vec3 bark=mix(vec3(.13,.095,.07),vec3(.46,.38,.29),smoothstep(.25,.75,g))*(.8+.4*f);
      vec3 green=mix(vec3(.2,.33,.1),vec3(.36,.5,.17),f);float woody=smoothstep(8.,17.,uG-vL*3.);
      vec3 c=mix(green,bark,woody);vec3 n=normalize(vN+vec3(g-.5,(f-.5)*.5,noise(vS*9.)-.5)*.7*woody);
      float dif=clamp(dot(n,uLightDir)*.75+.25,0.,1.);float under=mix(1.,.55,smoothstep(1.4,3.2,vP.y)*step(20.,uG));
      float rim=pow(max(1.-abs(dot(normalize(vN),normalize(uEye-vP))),0.),3.)*pow(max(dot(normalize(vP-uEye),uLightDir),0.),2.);
      c*=uAmb*under*.95+uLightCol*dif*under;c+=uLightCol*rim*.32;o=vec4(air(c,vP),0.);}`,
  }));

  // ---- leaves: a folded blade of four triangles
  const twigs = list.filter((b) => b.level === 4), l3 = list.filter((b) => b.level === 3), l2 = list.filter((b) => b.level === 2), l1 = list.filter((b) => b.level === 1), trunk = list[0];
  const heart = new Vector3(); twigs.forEach((b) => heart.add(b.pts[1])); heart.multiplyScalar(1 / twigs.length);
  let reach = 0; twigs.forEach((b) => (reach = Math.max(reach, b.pts[2].distanceTo(heart))));
  const L = { anchor: [], start: [], shift: [], life: [], look: [], out: [] };
  const leaf = (b, u, shift, birth, die, size, tint) => {
    const p = at(b, u), o = p.clone().add(shift).sub(heart), depth = Math.min(1, o.length() / (reach * 0.92));
    o.normalize(); if (b.level === 0) { o.set(shift.x, 0, shift.z).normalize(); o.y = -0.18 + 0.5 * u; o.normalize(); } // stem leaves reach outward, the lower ones flatter
    L.anchor.push(p.x, p.y, p.z, b.birth); L.start.push(b.pts[0].x, b.pts[0].y, b.pts[0].z, b.dur); L.shift.push(shift.x, shift.y, shift.z, size);
    L.life.push(birth, die, r() * 6.283, tint); L.out.push(o.x, o.y, o.z, depth); L.look.push(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1, b.level ? r() : r() * 0.49);
  };
  const puff = (a) => new Vector3((r() - 0.5) * a, (r() - 0.5) * a, (r() - 0.5) * a);
  // the first two leaves, then those along the stem; the stem sheds them as it turns to wood
  for (const s of [-1, 1]) leaf(trunk, 1, new Vector3(0.02 * s, 0.004, 0.006 * s), 0.7, 5, 0.72, 0.95);
  for (let k = 0; k < 20; k++) { const u = 0.16 + 0.84 * (k / 19), a = Math.floor(k / 2) * 1.57 + (k % 2) * 3.14 + r() * 0.4; leaf({ ...trunk, birth: -1, dur: 0.001 }, u, new Vector3(Math.cos(a) * 0.012, 0.004, Math.sin(a) * 0.012), 0.6 + 12.5 * (1 - Math.sqrt(1 - u * 0.985)), 15 + r() * 8, 0.95 + r() * 0.3, 0.8); }
  for (const [set, each, b0, b1, die, sp] of [[l1, 34, 10, 19, 32, 0.035], [l2, 24, 15, 25, 40, 0.05], [l3, Math.round(leaves * 0.0012), 21, 34, 999, 0.075]])
    for (const b of set) for (let k = 0; k < each; k++) leaf(b, 0.3 + 0.7 * r(), puff(sp), b0 + r() * (b1 - b0), die + r() * 10, 0.85 + r() * 0.4, r());
  const per = Math.round((leaves * 0.86) / twigs.length);
  for (const b of twigs) { const t = r(); for (let k = 0; k < per; k++) { const q = r(); leaf(b, 0.1 + 0.9 * r(), puff(0.085 + 0.05 * r()), q < 0.72 ? 26 + (q / 0.72) * 15 : 41 + ((q - 0.72) / 0.28) * 60, 999, 0.78 + r() * 0.45, t * 0.5 + r() * 0.5); } }
  const inst = (arr, n) => new InstancedBufferAttribute(new Float32Array(arr), n);
  const lg = new InstancedBufferGeometry();
  lg.setAttribute("position", new BufferAttribute(new Float32Array([0, 0, 0, 0.13, 0.14, 0.05, 0, 0.15, 0, -0.13, 0.14, 0.05, 0.26, 0.42, 0.09, 0, 0.44, 0, -0.26, 0.42, 0.09, 0.17, 0.74, 0.05, 0, 0.75, -0.01, -0.17, 0.74, 0.05, 0, 1, -0.05]), 3));
  lg.setIndex([0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 5, 2, 5, 3, 3, 5, 6, 4, 7, 5, 5, 7, 8, 5, 8, 6, 6, 8, 9, 7, 10, 8, 8, 10, 9]);
  for (const [k, v] of Object.entries(L)) lg.setAttribute("i_" + k, inst(v, 4));
  lg.instanceCount = L.anchor.length / 4;
  const foliage = new Mesh(lg, mat({
    vertexShader: `in vec4 i_anchor,i_start,i_shift,i_life,i_out,i_look;out vec3 vP,vN,vO;out vec4 vA;out vec2 vQ;${NOISE}${LIGHT}${EXT}
    void main(){float e=ext(i_anchor.w,i_start.w);float age=clamp((uG-i_life.x)/2.6,0.,1.);float c1=age-1.;float pop=1.+2.1*c1*c1*c1+1.1*c1*c1;
      pop*=step(i_life.x,uG)*(1.-smoothstep(i_life.y,i_life.y+6.,uG));
      vec3 root=(mix(i_start.xyz,i_anchor.xyz,e)+i_shift.xyz)*uS;
      float young=1.-smoothstep(3.,16.,uG);
      float size=i_shift.w*mix(.128,mix(.1,.24,smoothstep(1.,7.,uG)),young)*pop*(1.-.16*uWilt);
      vec3 ax=normalize(i_out.xyz*.9+i_look.xyz*mix(.75,.12,young)+vec3(0.,mix(-.18,.55,young)-1.25*uWilt,0.));
      vec3 n=normalize(cross(ax,normalize(mix(i_look.zxy+vec3(.01,.7,.02),cross(ax,vec3(.01,1.,.02)),young))))*(i_look.w>.5?1.:-1.);
      float fl=sin(uTime*(4.2+2.*i_look.w)*uWind+i_life.z*4.)*(.12+.34*gust(root.xz+root.y));float cs=cos(fl),sn=sin(fl);
      vec3 b=cross(n,ax);vec3 n2=n*cs+b*sn;vec3 b2=b*cs-n*sn;
      vec3 p=sway(root)+(ax*position.y+b2*position.x*(1.+young*.5)+n2*(position.z-(.16+.2*young)*position.y*position.y))*size;
      vP=p;vN=normalize(n2+b2*sign(position.x)*.35);vO=i_out.xyz;vA=vec4(i_out.w,i_life.w,i_look.w,young);vQ=position.xy;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `precision highp float;in vec3 vP,vN,vO;in vec4 vA;in vec2 vQ;out vec4 o;${NOISE}${LIGHT}uniform float uWilt,uTallC;uniform vec3 uLeaf;
    void main(){vec3 v=normalize(vP-uEye);vec3 n=gl_FrontFacing?normalize(vN):-normalize(vN);if(dot(n,v)>0.)n=-n;
      vec3 soft=normalize(mix(n,normalize(vO),.68));
      vec3 c=mix(uLeaf*vec3(.62,.72,.62),uLeaf*vec3(1.32,1.2,.86),vA.y);c=mix(c,vec3(.23,.38,.09),vA.w*.85);
      c=mix(c,mix(c,vec3(.55,.6,.48),.42-.3*vA.w),gl_FrontFacing?0.:1.);
      c=mix(c,mix(vec3(.42,.33,.15),vec3(.3,.29,.14),vA.z),uWilt*.72);
      c*=.92+.16*smoothstep(.02,.0,abs(vQ.x));
      float ao=mix(mix(.2,1.,smoothstep(.28,1.,vA.x))*mix(.52,1.,smoothstep(-.75,.45,vO.y)),1.,vA.w);
      float dif=clamp(dot(soft,uLightDir)*.62+.38,0.,1.);dif*=dif*.6+.4;
      float thru=pow(max(dot(v,uLightDir),0.),3.5)*(.35+.65*smoothstep(.4,1.,vA.x));
      float gl=pow(max(dot(reflect(v,n),uLightDir),0.),22.)*.32*ao;
      vec3 l=uAmb*ao*(.8+.35*soft.y)+uLightCol*(dif*ao*1.02+thru*vec3(1.15,1.05,.42)*mix(1.25,.5,vA.w));
      c=c*l+uLightCol*gl*(1.-uWilt*.7);o=vec4(air(c,vP),0.);}`,
  }));

  // ---- blossom and fruit, on the outside of the crown
  const shell = twigs.map((b) => ({ b, p: b.pts[b.pts.length - 1], d: b.pts[b.pts.length - 1].distanceTo(heart) / reach })).filter((t) => t.d > 0.6);
  const F = { anchor: [], out: [] };
  for (let k = 0; k < 900; k++) { const t = shell[Math.floor(r() * shell.length)], o = t.p.clone().sub(heart).normalize(), p = t.p.clone().add(puff(0.06)).addScaledVector(o, 0.014); F.anchor.push(p.x, p.y, p.z, r()); F.out.push(o.x + (r() - 0.5) * 0.7, o.y + (r() - 0.5) * 0.7, o.z + (r() - 0.5) * 0.7, r()); }
  const bg = new InstancedBufferGeometry();
  bg.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); bg.setIndex([0, 1, 2, 0, 2, 3]);
  bg.setAttribute("i_anchor", inst(F.anchor, 4)); bg.setAttribute("i_out", inst(F.out, 4)); bg.instanceCount = 900;
  const blossom = new Mesh(bg, mat({
    vertexShader: `in vec4 i_anchor,i_out;out vec2 vQ;out vec3 vP,vN;out float vK;uniform float uBloomK;${NOISE}${LIGHT}${EXT}
    void main(){float k=smoothstep(i_anchor.w*.75,i_anchor.w*.75+.25,uBloomK)*(1.-.6*uWilt);vec3 n=normalize(i_out.xyz+vec3(0.,.15,.1));vec3 x=normalize(cross(n,vec3(.02,1.,.05)));vec3 y=cross(x,n);
      vec2 q=position.xy;float a=i_out.w*6.28;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;float R=dot(q,q);
      vec3 p=sway(i_anchor.xyz*uS)+(x*q.x+y*q.y+n*(R*.22))*(.042+.026*i_out.w)*k;vP=p;vN=n;vQ=position.xy;vK=i_out.w;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `precision highp float;in vec2 vQ;in vec3 vP,vN;in float vK;out vec4 o;${NOISE}${LIGHT}
    void main(){float r=length(vQ),t=atan(vQ.y,vQ.x);float e=.56+.42*pow(abs(cos(t*2.5)),.7);if(r>e)discard;
      vec3 c=mix(vec3(.93,.52,.56),vec3(1.,.95,.92),smoothstep(.08,.62,r+vK*.15));c=mix(vec3(.93,.68,.2),c,smoothstep(.1,.2,r));c*=.84+.16*smoothstep(0.,.25,abs(sin(t*2.5)));
      vec3 v=normalize(vP-uEye);float dif=clamp(dot(vN,uLightDir)*.5+.55,0.,1.);
      c*=uAmb*.85+uLightCol*(dif*.5+.45*pow(max(dot(v,uLightDir),0.),3.));o=vec4(air(c,vP),0.);}`,
  }));

  // The nine named fruit face you, spread across the crown.
  const want = [[-0.36, 0.62], [-0.17, 0.83], [0.08, 0.93], [0.3, 0.8], [0.43, 0.6], [0.2, 0.57], [-0.03, 0.7], [-0.2, 0.5], [0.05, 0.47]], used = new Set(), named = [];
  for (const [x, y] of want) {
    let best = null, score = 1e9;
    for (const t of twigs) { if (used.has(t)) continue; const p = t.pts[t.pts.length - 1]; if (p.z < 0.02) continue; const s = Math.hypot(p.x - x, p.y - y) - p.z * 0.35; if (s < score) { score = s; best = t; } }
    used.add(best); named.push(best.pts[best.pts.length - 1].clone().add(new Vector3(0, -0.03, 0.045)));
  }
  const fr = []; const fi = [];
  named.forEach((p, k) => { fr.push(p.x, p.y, p.z, 46 + k * 1.4); fi.push(1.12, r(), r(), r()); });
  for (let k = 0; k < 52; k++) { const t = shell[Math.floor(r() * shell.length)], o = t.p.clone().sub(heart).normalize(), p = t.p.clone().addScaledVector(o, 0.02).add(new Vector3(0, -0.035, 0)); fr.push(p.x, p.y, p.z, 57 + r() * 44); fi.push(0.72 + r() * 0.35, r(), r(), r()); }
  const fg = new InstancedBufferGeometry(), ball = new SphereGeometry(1, 18, 14);
  fg.setAttribute("position", ball.attributes.position); fg.setIndex(ball.index); fg.setAttribute("i_at", inst(fr, 4)); fg.setAttribute("i_f", inst(fi, 4)); fg.instanceCount = fr.length / 4;
  const fruit = new Mesh(fg, mat({
    vertexShader: `in vec4 i_at,i_f;out vec3 vP,vN;out vec2 vF;${NOISE}${LIGHT}${EXT}
    void main(){float t=clamp((uG-i_at.w)/3.,0.,1.);float k=t*t*(3.-2.*t);vec3 n=normalize(position*vec3(1.,.95,1.));float dimple=1.-.16*smoothstep(.75,1.,position.y);
      vec3 p=sway(i_at.xyz*uS)+position*dimple*.074*i_f.x*k+vec3(sin(uTime*1.7+i_f.y*9.)*.012,0.,0.);vP=p;vN=n;vF=i_f.yz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `precision highp float;in vec3 vP,vN;in vec2 vF;out vec4 o;${NOISE}${LIGHT}uniform float uFruitGlow;
    void main(){vec3 n=normalize(vN),v=normalize(vP-uEye);vec3 c=mix(vec3(.93,.52,.12),vec3(.82,.2,.12),smoothstep(-.3,.9,n.x*.6+n.y*.5+vF.x-.5));c*=.9+.2*noise(n.xy*9.);
      float dif=clamp(dot(n,uLightDir)*.7+.3,0.,1.);float fr=pow(1.-max(dot(n,-v),0.),2.5);float sp=pow(max(dot(reflect(v,n),uLightDir),0.),34.);
      c=c*(uAmb*(.8+.3*n.y)+uLightCol*(dif+.45*pow(max(dot(v,uLightDir),0.),3.)))+uLightCol*sp*.5+uFog*fr*.14+vec3(1.,.55,.2)*uFruitGlow*(.35+.65*fr);o=vec4(air(c,vP),0.);}`,
  }));

  // ---- the seed, half in the soil, with its own small light
  const sg = new SphereGeometry(1, 40, 28);
  const seed = new Mesh(sg, mat({
    vertexShader: `out vec3 vP,vN,vQ;uniform float uSeed;void main(){vec3 q=position;q.x*=1.-.24*max(q.y,0.);q.x*=1.-.05*smoothstep(.1,0.,abs(q.z));vec3 s=vec3(.078,.128,.07)*uSeed;
      vec3 e=q*s;float a=.62;e.xy=mat2(cos(a),-sin(a),sin(a),cos(a))*e.xy;vec3 n=normalize(position/vec3(.7,1.,.66));n.xy=mat2(cos(a),-sin(a),sin(a),cos(a))*n.xy;
      vP=e+vec3(0.,.052,0.);vN=n;vQ=position;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
    fragmentShader: `precision highp float;in vec3 vP,vN,vQ;out vec4 o;${NOISE}${LIGHT}
    void main(){vec3 n=normalize(vN),v=normalize(vP-uEye);float an=atan(vQ.z,vQ.x);float g=fbm(vec2(an*2.2,vQ.y*.9));float rib=.5+.5*sin(an*15.+fbm(vQ.xy*2.)*3.);float line=smoothstep(.075,0.,abs(vQ.x-.12+.05*sin(vQ.y*6.)))*step(0.,vQ.z)*smoothstep(-.5,.5,vQ.y);
      vec3 c=mix(vec3(.16,.07,.028),vec3(.55,.29,.12),g*.55+rib*.45)*(1.-.45*line)*mix(1.,.7,smoothstep(.2,1.,vQ.y));float dif=clamp(dot(n,uLightDir)*.75+.25,0.,1.);float sp=pow(max(dot(reflect(v,n),uLightDir),0.),18.);
      float ao=smoothstep(-.02,.12,vP.y)*.75+.25;float fr=pow(1.-max(dot(n,-v),0.),2.4);
      c=c*(uAmb*1.2+uLightCol*dif*1.1)*ao+uLightCol*(sp*.4+fr*.25)+vec3(1.,.66,.27)*uSeedGlow*(line*2.6+.3*fr+.05);o=vec4(air(c,vP),0.);}`,
  }));

  // ---- day 120: a seedling beside it
  const sp = [], sn = [], si = [], put = (p, n) => (sp.push(p.x, p.y, p.z), sn.push(n.x, n.y, n.z), sp.length / 3 - 1), up = new Vector3(0, 1, 0);
  for (let i = 0; i <= 6; i++) for (let s = 0; s < 5; s++) { const a = s * 1.2566, o = new Vector3(Math.cos(a), 0, Math.sin(a)), y = i / 6; put(o.clone().multiplyScalar(0.011 * (1 - y * 0.5)).add(new Vector3(Math.sin(y * 2) * 0.03, y * 0.34, 0)), o); if (i < 6) { const q = i * 5 + s, w = i * 5 + ((s + 1) % 5); si.push(q, w, q + 5, w, w + 5, q + 5); } }
  for (let k = 0; k < 9; k++) {
    const y = 0.13 + k * 0.026, a = k * 2.4, d = new Vector3(Math.cos(a), 0.55 + k * 0.09, Math.sin(a)).normalize(), side = new Vector3().crossVectors(d, up).normalize(), n = new Vector3().crossVectors(side, d).normalize(), from = new Vector3(Math.sin((y / 0.34) * 2) * 0.03, y, 0), size = 0.17 - k * 0.007;
    const row = [[0, 0], [0.2, 0.14], [0.45, 0.24], [0.75, 0.16], [1, 0]].map(([t, w]) => [-1, 0, 1].map((e) => put(from.clone().addScaledVector(d, t * size).addScaledVector(side, e * w * size).addScaledVector(n, (Math.abs(e) * 0.07 - 0.22 * t * t) * size), n.clone().addScaledVector(side, e * 0.3).normalize())));
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) si.push(row[i][j], row[i][j + 1], row[i + 1][j], row[i][j + 1], row[i + 1][j + 1], row[i + 1][j]);
  }
  const young = new BufferGeometry(); young.setAttribute("position", new BufferAttribute(new Float32Array(sp), 3)); young.setAttribute("normal", new BufferAttribute(new Float32Array(sn), 3)); young.setIndex(si);
  const seedling = new Mesh(young, mat({
    vertexShader: `out vec3 vP,vN;${NOISE}${GROUND}${LIGHT}uniform float uG;void main(){float k=smoothstep(112.,122.,uG);vec3 p=position*(.35+.95*k)*step(.01,k);vec2 at=vec2(1.45,.75);
      p.xz+=vec2(.95,.28)*(gust(at)-.3+.2*sin(uTime*1.9))*p.y*.22*uWind;vP=p+vec3(at.x,groundAt(at),at.y);vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
    fragmentShader: `precision highp float;in vec3 vP,vN;out vec4 o;${NOISE}${LIGHT}void main(){vec3 v=normalize(vP-uEye),n=normalize(vN);if(dot(n,v)>0.)n=-n;float dif=clamp(dot(n,uLightDir)*.6+.4,0.,1.);
      vec3 c=vec3(.27,.43,.1)*(.85+.3*noise(vP.xy*30.));c*=uAmb*1.05+uLightCol*(dif+.6*pow(max(dot(v,uLightDir),0.),3.));o=vec4(air(c,vP),0.);}`,
  }));
  const group = [wood, foliage, blossom, fruit, seed, seedling];
  group.forEach((m) => (m.frustumCulled = false));
  return { group, blossom, fruit, seed, seedling, named };
}
