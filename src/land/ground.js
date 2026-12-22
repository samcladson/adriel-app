import { BufferAttribute, BufferGeometry, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Points, ShaderMaterial, GLSL3, DoubleSide, CustomBlending, AddEquation, OneFactor, ZeroFactor, SphereGeometry } from "three";
import { NOISE, GROUND, LIGHT, SHADE, groundAt, pathAt } from "./glsl.js";

export const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const mat = (U, o) => new ShaderMaterial({ glslVersion: GLSL3, uniforms: U, ...o });

const TURF = /* glsl */ `
uniform vec3 uRoot,uTip,uSoil;uniform float uBare;
vec3 turf(vec2 p,float tip){float a=fbm3(p*.21),b=noise(p*1.3+4.);
  vec3 c=mix(uRoot,uTip,clamp(tip*.75+(a-.45)*.75+(b-.5)*.18,0.,1.));
  return c*mix(vec3(1.08,.98,.8),vec3(.9,1.02,1.05),smoothstep(.3,.7,noise(p*.09+11.)));}
float bare(vec2 p){float r=length(p*vec2(1.,1.12));return 1.-smoothstep(uBare*.66,uBare*1.12,r+.22*(noise(p*5.)-.5)*uBare);}
`;

export function terrain(U) {
  const nx = 170, nz = 150, pos = new Float32Array(nx * nz * 3), idx = [];
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const v = j / (nz - 1), u = (i / (nx - 1)) * 2 - 1;
    const z = 16 - 92 * Math.pow(v, 1.5), x = u * (10 + 62 * Math.pow(v, 0.8)) * (0.55 + 0.45 * Math.abs(u));
    pos.set([x, 0, z], k); k += 3;
    if (i < nx - 1 && j < nz - 1) { const a = j * nx + i; idx.push(a, a + 1, a + nx, a + 1, a + nx + 1, a + nx); }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3)); g.setIndex(idx);
  const m = new Mesh(g, mat(U, {
    side: DoubleSide,
    vertexShader: `${NOISE}${GROUND}out vec3 vP;void main(){vec3 p=position;p.y=groundAt(p.xz);vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `precision highp float;in vec3 vP;out vec4 o;${NOISE}${GROUND}${LIGHT}${SHADE}${TURF}
    void main(){vec2 p=vP.xz;float e=.18;float h=groundAt(p);
      vec3 n=normalize(vec3(h-groundAt(p+vec2(e,0)),e,h-groundAt(p+vec2(0,e))));
      float far=smoothstep(8.,40.,distance(vP,uEye));
      vec3 c=turf(p,.42+.2*far+.25*(gust(p)-.5));c*=.82+.36*noise(p*vec2(9.,5.));
      float b=bare(p),w=pathAt(p)*(1.-b);
      float crumb=.6*noise(p*26.)+.4*noise(p*61.+7.);vec3 soil=uSoil*(.34+.8*crumb*crumb+.3*fbm(p*3.));
      vec2 cr=vec2(noise(p*26.+vec2(.5,0))-noise(p*26.-vec2(.5,0)),noise(p*26.+vec2(0,.5))-noise(p*26.-vec2(0,.5)))+.6*vec2(noise(p*61.+vec2(7.5,7.))-noise(p*61.+vec2(6.5,7.)),noise(p*61.+vec2(7.,7.5))-noise(p*61.+vec2(7.,6.5)));
      vec3 sn=normalize(n+vec3(cr.x,0.,cr.y)*-1.3);
      c=mix(c,soil*1.05,b);c=mix(c,uSoil*(1.15+.5*noise(p*8.))*mix(vec3(1.),vec3(1.05,1.02,.9),.5),w*.72);n=normalize(mix(n,sn,max(b,w*.6)));
      float dif=clamp(dot(n,uLightDir)*.8+.2,0.,1.);
      float low=1.-smoothstep(.1,.5,uLightDir.y);
      vec3 l=uAmb*(.75+.25*n.y)+uLightCol*dif*mix(1.,.78,low)*shade(vP);
      c*=l+ember(vP)*(1.1+.8*crumb);float shore=smoothstep(-3.7,-4.2,vP.y);c=mix(c,uFog*.7,shore*.5);
      o=vec4(air(c,vP),0.);}`,
  }));
  m.frustumCulled = false;
  return m;
}

export function grass(U, count, fine) {
  // One blade: seven points, bent in the shader. Near blades are fine, far ones broader and fewer.
  const blade = new Float32Array([-1, 0, 0, 1, 0, 0, -0.82, 0.36, 0, 0.82, 0.36, 0, -0.52, 0.7, 0, 0.52, 0.7, 0, 0, 1, 0]);
  const g = new InstancedBufferGeometry();
  g.setAttribute("position", new BufferAttribute(blade, 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6]);
  const r = rng(11), a = new Float32Array(count * 4), b = new Float32Array(count * 4);
  let n = 0;
  // Nearest first: they hide the ones behind, and a slower device can leave out the farthest.
  const depth = Array.from({ length: count * 6 }, () => Math.pow(r(), 1.75)); const zs = depth.sort((p, q) => p - q);
  for (let tries = 0; !fine && n < count && tries < count * 6; tries++) {
    const v = zs[Math.min(zs.length - 1, Math.floor((n / count) * zs.length))], z = 12.4 - v * 46, spread = 4.6 + v * 33;
    const x = (r() * 2 - 1) * spread + (r() - 0.5);
    if ((pathAt(x, z) && r() < 0.93) || r() > (Math.hypot(x, z - 0.9) - 1.3) / 2.6) continue;
    const d = 12.4 - z;
    const tuft = 0.65 + 0.7 * Math.abs(Math.sin(x * 1.7 + z * 0.6) * Math.cos(z * 1.3 - x * 0.4));
    a.set([x, z, (0.17 + r() * 0.2) * tuft * (1 + d * 0.012), 0.0085 + 0.0011 * d + r() * 0.004], n * 4);
    b.set([r() * 6.283, r(), 0.25 + r() * 0.75, groundAt(x, z)], n * 4);
    n++;
  }
  if (fine) for (n = 0; n < count; ) {
    const q = Math.sqrt(r()) * 3.3, t = r() * 6.283, x = Math.cos(t) * q * 1.12, z = 0.9 + Math.sin(t) * q;
    if (pathAt(x, z) || Math.hypot(x, z) < 0.3) continue;
    a.set([x, z, (0.075 + r() * r() * (0.13 + 0.05 * q)) * (0.7 + 0.6 * Math.abs(Math.sin(x * 2.3 + z) * Math.cos(z * 2.9))), 0.0042 + r() * 0.0042], n * 4);
    b.set([r() * 6.283, r(), 0.35 + r() * 0.85, groundAt(x, z)], n * 4); n++;
  }
  g.setAttribute("a", new InstancedBufferAttribute(a, 4)); g.setAttribute("b", new InstancedBufferAttribute(b, 4)); g.instanceCount = n;
  const m = new Mesh(g, mat(U, {
    side: DoubleSide,
    // Each blade is lit at its corners rather than at every pixel: it's thin enough that nobody can tell.
    vertexShader: `in vec4 a;in vec4 b;out vec3 vC;${NOISE}${GROUND}${LIGHT}${SHADE}${TURF}
    void main(){vec2 r=a.xy;float t=position.y;float open=bare(r);
      float H=a.z*(1.-smoothstep(.25,.75,open));H*=mix(.3,1.,smoothstep(uBare*.9,uBare*2.6,length(r)));
      float w=gust(r);float s=sin(uTime*2.3*uWind+b.x*3.+r.x)*.5;vec2 lean=vec2(cos(b.x),sin(b.x))*b.z*.42;
      vec2 wind=vec2(.95,.28)*((w-.32)*1.25+s*.10)*uWind;vec2 bend=(lean+wind)*t*t*H;
      vec2 side=vec2(-sin(b.x),cos(b.x));
      vec2 eye=normalize(uEye.xz-r);side=normalize(mix(side,vec2(-eye.y,eye.x),.62));
      vec3 p=vec3(r.x,b.w,r.y)+vec3(side.x,0.,side.y)*position.x*a.w+vec3(bend.x,t*H-dot(bend,bend)*.5/max(H,.01),bend.y);
      vec3 n=normalize(vec3(-bend.x*1.4+side.y*.35*position.x,.55,-bend.y*1.4-side.x*.35*position.x));
      vec3 c=turf(r,.12+t*.78+(b.y-.5)*.3);c=mix(c,c*vec3(1.3,1.12,.6),step(.9,b.y)*.65);c=mix(c,c*vec3(.72,.86,.8),step(b.y,.16)*.7);
      float sh=shade(p);float ao=mix(.26,1.,smoothstep(0.,.75,t));vec3 v=normalize(p-uEye);
      float dif=clamp(dot(n,uLightDir)*.6+.42,0.,1.);float back=pow(max(dot(v,uLightDir),0.),3.)*t*t*1.5+.16*t;
      c*=uAmb*ao+uLightCol*(dif*ao+back*vec3(1.05,1.,.55))*sh;c+=uLightCol*sh*smoothstep(.55,.95,w)*t*t*.1+c*ember(p)*5.;
      vC=air(c,p);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `precision mediump float;in vec3 vC;out vec4 o;void main(){o=vec4(vC,0.);}`,
  }));
  m.frustumCulled = false;
  m.userData.max = n;
  return m;
}

/** Crumbs of earth round the seed. */
export function clods(U, count) {
  const g = new InstancedBufferGeometry(), ball = new SphereGeometry(1, 7, 5), r = rng(53), a = new Float32Array(count * 4), b = new Float32Array(count * 3);
  g.setAttribute("position", ball.attributes.position); g.setIndex(ball.index);
  for (let n = 0; n < count; n++) {
    const q = Math.pow(r(), 0.62) * 0.74, t = r() * 6.283, x = Math.cos(t) * q, z = Math.sin(t) * q * 0.92, s = 0.006 + 0.03 * Math.pow(r(), 3.2);
    a.set([x, groundAt(x, z) + s * 0.25, z, q < 0.12 ? s * 0.5 : s], n * 4); b.set([r() * 6.283, r(), r()], n * 3);
  }
  g.setAttribute("a", new InstancedBufferAttribute(a, 4)); g.setAttribute("b", new InstancedBufferAttribute(b, 3)); g.instanceCount = count;
  const m = new Mesh(g, mat(U, {
    vertexShader: `in vec4 a;in vec3 b;out vec3 vP,vN;out float vK;${NOISE}void main(){vec3 q=position*(.7+.6*vec3(hash(position.xy*9.+b.x),hash(position.yz*7.+b.y),hash(position.zx*8.+b.z)));float c=cos(b.x),s=sin(b.x);q.xz=mat2(c,-s,s,c)*q.xz;q*=vec3(1.,.72,1.);
      vP=a.xyz+q*a.w;vN=normalize(q);vK=b.y;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
    fragmentShader: `precision highp float;in vec3 vP,vN;in float vK;out vec4 o;${NOISE}${LIGHT}${SHADE}uniform vec3 uSoil;void main(){vec3 n=normalize(vN+1e-4);vec3 c=uSoil*(.38+.62*vK)*(.8+.4*noise(vP.xz*90.));
      float ao=.45+.55*smoothstep(-.7,.5,n.y);c*=uAmb*ao+uLightCol*clamp(dot(n,uLightDir)*.75+.2,0.,1.)*ao*shade(vP)+ember(vP)*(.5+1.2*max(dot(n,normalize(vec3(-vP.x,.12,-vP.z))),0.))*3.;o=vec4(air(c,vP),0.);}`,
  }));
  m.frustumCulled = false;
  return m;
}

export function flowers(U, count) {
  const g = new InstancedBufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const r = rng(29), a = new Float32Array(count * 4), b = new Float32Array(count * 2);
  for (let n = 0; n < count; ) {
    const v = Math.pow(r(), 1.5), z = 10.5 - v * 34, x = (r() * 2 - 1) * (4 + v * 26);
    // they come up in drifts, not evenly
    if (Math.sin(x * 0.55 + 1) * Math.cos(z * 0.43 + x * 0.2) < r() * 1.1 - 0.35 || pathAt(x, z) || Math.hypot(x, z) < 1.3) continue;
    a.set([x, groundAt(x, z) + 0.12 + r() * 0.17, z, 0.013 + r() * 0.015 + 0.0009 * (10.5 - z)], n * 4);
    b.set([r(), r() * 6.283], n * 2); n++;
  }
  g.setAttribute("a", new InstancedBufferAttribute(a, 4)); g.setAttribute("b", new InstancedBufferAttribute(b, 2)); g.instanceCount = count;
  const m = new Mesh(g, mat(U, {
    vertexShader: `in vec4 a;in vec2 b;out vec2 vQ;out vec3 vP;out float vK;${NOISE}${LIGHT}
    void main(){float w=gust(a.xz);vec3 c=a.xyz+vec3(.95,0.,.28)*((w-.32)*.22+sin(uTime*2.+b.y)*.02)*uWind;
      vec4 v=viewMatrix*vec4(c,1.);v.xy+=position.xy*a.w*vec2(1.,.8);vQ=position.xy;vP=c;vK=b.x;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `precision highp float;in vec2 vQ;in vec3 vP;in float vK;out vec4 o;${NOISE}${LIGHT}${SHADE}uniform vec3 uBloom;
    void main(){float r=length(vQ),t=atan(vQ.y,vQ.x)+vK*9.;if(r>.62+.36*abs(cos(t*2.5)))discard;
      vec3 c=vK<.56?vec3(.94,.92,.84):vK<.8?uBloom:vec3(.96,.74,.24);c=mix(vec3(.9,.58,.12),c,smoothstep(.2,.3,r));c*=.78+.3*r;
      vec3 v=normalize(vP-uEye);c*=uAmb*1.1+uLightCol*(.62+.5*pow(max(dot(v,uLightDir),0.),2.))*shade(vP);o=vec4(air(c,vP),0.);}`,
  }));
  m.frustumCulled = false;
  return m;
}

/** Three stones, one on another: the app's mark, and Samuel's reminder. */
export function stones(U, at) {
  const y = groundAt(at[0], at[1]);
  const list = [[0, 0.1, 0, 0.42, 0.155, 0.36, 0.1], [-0.025, 0.335, 0.01, 0.29, 0.115, 0.25, 1.3], [0.02, 0.515, 0, 0.18, 0.085, 0.165, 2.6]];
  return list.map(([x, h, z, a, b, c, turn], k) => {
    const g = new SphereGeometry(1, 40, 28), p = g.attributes.position, r = rng(5 + k * 9), ph = [r() * 6, r() * 6, r() * 6];
    for (let i = 0; i < p.count; i++) {
      const v = [p.getX(i), p.getY(i), p.getZ(i)];
      const d = 1 + 0.045 * Math.sin(v[0] * 3.1 + ph[0]) + 0.04 * Math.sin(v[2] * 3.7 + ph[1]) + 0.025 * Math.sin((v[0] + v[1]) * 6 + ph[2]);
      const q = v.map((n) => Math.sign(n) * Math.pow(Math.abs(n), 0.9) * d);
      const X = q[0] * a, Z = q[2] * c;
      p.setXYZ(i, X * Math.cos(turn) - Z * Math.sin(turn) + at[0] + x, q[1] * b + y + h, X * Math.sin(turn) + Z * Math.cos(turn) + at[1] + z);
    }
    g.computeVertexNormals();
    return new Mesh(g, mat(U, {
      vertexShader: `out vec3 vP;out vec3 vN;void main(){vP=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: `precision highp float;in vec3 vP;in vec3 vN;out vec4 o;${NOISE}${LIGHT}${SHADE}
      void main(){vec2 q=vP.xz*7.+vP.y*9.;float g=fbm(q*1.4+${(k * 7).toFixed(1)}),f=noise(q*13.);
        vec3 n=normalize(vN+vec3(noise(q*3.)-.5,noise(q*3.+9.)-.5,noise(q*3.+21.)-.5)*.35);
        vec3 c=mix(vec3(.30,.285,.26),vec3(.56,.53,.48),g)*(.86+.26*f);c=mix(c,vec3(.2,.24,.12),smoothstep(.5,.75,noise(q*.8+3.))*smoothstep(.0,.8,n.y)*.55);
        float ao=mix(.35,1.,smoothstep(${(y - 0.02).toFixed(3)},${(y + 0.2).toFixed(3)},vP.y))*mix(.5,1.,smoothstep(-.9,.1,vN.y));
        float dif=clamp(dot(n,uLightDir)*.85+.15,0.,1.);float rim=pow(1.-max(dot(n,normalize(uEye-vP)),0.),3.);
        c*=uAmb*ao*1.05+uLightCol*dif*ao;c+=(uFog*.18+uLightCol*.12*max(dot(normalize(vP-uEye),uLightDir),0.))*rim;o=vec4(air(c,vP),0.);}`,
    }));
  });
}

/** What drifts in the air: dust in the sun, fireflies after dark, petals while the tree is in blossom. */
export function drift(U, count) {
  const g = new BufferGeometry(), r = rng(71), p = new Float32Array(count * 3), s = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) { p.set([(r() * 2 - 1) * 11, r(), 9 - r() * 22], i * 3); s.set([r(), r(), r(), r()], i * 4); }
  g.setAttribute("position", new BufferAttribute(p, 3)); g.setAttribute("s", new BufferAttribute(s, 4));
  const m = new Points(g, mat(U, {
    transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
    vertexShader: `in vec4 s;out float vO;out float vF;uniform float uPx;${NOISE}${GROUND}${LIGHT}
    void main(){float fly=step(.62,s.w)*uNight;float t=uTime*(.25+.5*s.x);vec3 p=position;
      p.x=mod(p.x+11.+t*mix(.5,.12,uNight)*uWind,22.)-11.;p.z+=sin(t*.7+s.y*6.)*.6;
      p.y=groundAt(p.xz)+mix(.1+position.y*3.6,.18+position.y*1.5,uNight)+sin(t*1.3+s.z*6.)*.18;p.x+=sin(t*1.9+s.y*20.)*.22*uNight;
      vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;vec3 q=normalize(p-uEye);
      float beat=smoothstep(.35,1.,sin(uTime*(.9+s.x)+s.z*30.));
      vO=mix((.03+.75*pow(max(dot(q,uLightDir),0.),4.))*(.5+.5*sin(t*3.+s.z*9.))*(1.-uNight),beat,fly)*smoothstep(.5,1.6,-v.z);if(uNight>.5&&fly<.5)vO=0.;
      vF=fly;gl_PointSize=min(uPx*mix(.022+.02*s.y,.13,fly)/-v.z,uPx*.03);}`,
    fragmentShader: `precision highp float;in float vO;in float vF;out vec4 o;uniform vec3 uLightCol;
    void main(){float r=length(gl_PointCoord-.5)*2.;float a=mix(smoothstep(1.,.2,r),exp(-r*r*26.)*1.7+.32*exp(-r*r*4.5),vF)*step(r,1.);
      o=vec4(mix(uLightCol*.42,vec3(1.,.82,.34),vF)*a*vO,0.);}`,
  }));
  m.frustumCulled = false;
  return m;
}

export function petals(U, count) {
  const g = new InstancedBufferGeometry(), r = rng(97), s = new Float32Array(count * 4);
  g.setAttribute("position", new BufferAttribute(new Float32Array([0, -1, 0, 0.62, 0.1, 0.18, 0, 1, 0, -0.62, 0.1, 0.18]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  for (let i = 0; i < count; i++) s.set([r(), r(), r(), r()], i * 4);
  g.setAttribute("s", new InstancedBufferAttribute(s, 4)); g.instanceCount = count;
  const m = new Mesh(g, mat(U, {
    side: DoubleSide,
    vertexShader: `in vec4 s;out vec3 vP;out float vL;uniform float uPetals,uTallNow;${NOISE}${GROUND}${LIGHT}
    void main(){float life=fract(uTime*(.045+.03*s.x)+s.y);float T=uTall;float an=s.z*6.283,rad=T*(.14+.3*s.w);
      vec3 p=vec3(cos(an)*rad,T*(.86-.3*s.x),sin(an)*rad);float gnd=groundAt(p.xz);p.y=mix(p.y,gnd+.02,pow(life,.9));
      p.x+=life*T*.9*uWind+sin(uTime*1.1+s.z*30.)*.22*life;p.z+=cos(uTime*.9+s.y*30.)*.2*life+life*.5;p.y=max(p.y,groundAt(p.xz)+.02);
      float a=uTime*(1.4+s.w*2.)+s.x*40.;vec3 q=position*.034*(.7+.6*s.w)*step(s.w,uPetals)*smoothstep(0.,.06,life)*smoothstep(1.,.93,life);
      q.yz=mat2(cos(a),-sin(a),sin(a),cos(a))*q.yz;q.xy=mat2(cos(a*.7),-sin(a*.7),sin(a*.7),cos(a*.7))*q.xy;
      vP=p+q;vL=.7+.3*sin(a);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
    fragmentShader: `precision highp float;in vec3 vP;in float vL;out vec4 o;${NOISE}${LIGHT}
    void main(){vec3 c=vec3(.98,.88,.87)*(uAmb*1.1+uLightCol*vL);o=vec4(air(c,vP),0.);}`,
  }));
  m.frustumCulled = false;
  return m;
}

export function birds(U, count) {
  const g = new InstancedBufferGeometry(), r = rng(41), s = new Float32Array(count * 4);
  g.setAttribute("position", new BufferAttribute(new Float32Array([0, 0, 0.32, 0, 0, -0.34, 0.55, 0, -0.04, 1.25, 0, -0.3, -0.55, 0, -0.04, -1.25, 0, -0.3]), 3));
  g.setIndex([0, 1, 2, 2, 1, 3, 0, 4, 1, 4, 5, 1]);
  for (let i = 0; i < count; i++) { const k = Math.ceil(i / 2), side = i % 2 ? 1 : -1; s.set([-k * 1.25 + (r() - 0.5) * 0.7, side * k * 0.95 + (r() - 0.5) * 0.7, (r() - 0.5) * 0.7, r()], i * 4); }
  g.setAttribute("s", new InstancedBufferAttribute(s, 4)); g.instanceCount = count;
  const m = new Mesh(g, mat(U, {
    side: DoubleSide,
    vertexShader: `in vec4 s;out vec3 vP;uniform float uBirds;uniform vec4 uFlock;${NOISE}${LIGHT}
    void main(){float t=uTime*(7.5+s.w*1.5)+s.w*9.;float glide=smoothstep(-.2,.5,sin(uTime*.7+s.w*7.));
      vec3 q=position*.42;float up=abs(position.x);q.y+=sin(t)*up*up*.2*glide+up*.06;q=vec3(q.z,q.y,q.x);
      vec3 c=vec3(uFlock.x+s.x,uFlock.y+s.z+sin(uTime*.8+s.w*6.)*.25,uFlock.z+s.y);vP=c+q*uBirds;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
    fragmentShader: `precision highp float;in vec3 vP;out vec4 o;${NOISE}${LIGHT}uniform vec3 uRidge;void main(){o=vec4(mix(uRidge*.55,uFog,.28),0.);}`,
  }));
  m.frustumCulled = false;
  return m;
}
