// Shared by every shader: noise, the shape of the ground, and the air between you and things.
// Noise is painted once into a tiling picture (see bake.js) and looked up from then on.
export const HASH = /* glsl */ `
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}`;
export const NOISE = /* glsl */ `
uniform sampler2D uNoise;${HASH}
float noise(vec2 p){return texture(uNoise,p/32.).b;}
float fbm(vec2 p){return texture(uNoise,p/32.).r;}
float fbm3(vec2 p){return texture(uNoise,p/32.).g;}
`;

export const LAKE = -4.2;

// The same ground in JavaScript and in the shaders, so grass, stones and roots all sit on it.
export function groundAt(x, z) {
  const s = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const r2 = x * x + z * z;
  return 0.34 * Math.exp(-r2 / 26) + 0.055 * Math.exp(-r2 / 0.16) - 0.395
    + (0.3 * Math.sin(x * 0.13 + 1.3) * Math.cos(z * 0.11) + 0.14 * Math.sin(x * 0.27 - z * 0.19)) * s(1.5, 12, Math.sqrt(r2))
    - 6.2 * s(9, 52, -z) + 2.7 * s(9, 40, Math.abs(x + 2)) - 0.5 * s(4, 14, z);
}
export const GROUND = /* glsl */ `
float groundAt(vec2 p){float r2=dot(p,p);
  return .34*exp(-r2/26.)+.055*exp(-r2/.16)-.395
   +(.3*sin(p.x*.13+1.3)*cos(p.y*.11)+.14*sin(p.x*.27-p.y*.19))*smoothstep(1.5,12.,sqrt(r2))
   -6.2*smoothstep(9.,52.,-p.y)+2.7*smoothstep(9.,40.,abs(p.x+2.))-.5*smoothstep(4.,14.,p.y);}
// A footpath from where you stand, past the tree, down to the water.
float pathAt(vec2 p){float c=1.9+1.5*sin(p.y*.16+.5)+.9*sin(p.y*.071)-.02*p.y;float w=.34+.012*max(p.y,0.);
  return 1.-smoothstep(w*.55,w*1.5,abs(p.x-c+.22*(noise(p*1.7)-.5)));}
`;
export function pathAt(x, z) {
  const c = 1.9 + 1.5 * Math.sin(z * 0.16 + 0.5) + 0.9 * Math.sin(z * 0.071) - 0.02 * z;
  return Math.abs(x - c) < (0.34 + 0.012 * Math.max(z, 0)) * 1.15;
}

export const LIGHT = /* glsl */ `
uniform float uTime,uWind,uMist,uNight,uShadow,uTall;
uniform vec3 uHor,uFog,uLightDir,uLightCol,uAmb,uEye;
// Everything far off takes on the colour of the horizon, and more of it low in the valley.
vec3 air(vec3 c,vec3 p){float d=distance(p,uEye);
  float f=1.-exp(-pow(d*.0115*uMist,1.35));f=max(f,(1.-exp(-d*.03*uMist))*smoothstep(.4,-3.6,p.y)*.8);
  float s=pow(max(dot(normalize(p-uEye),uLightDir),0.),5.);
  return mix(c,uFog+uLightCol*s*.22*(1.-uNight),clamp(f,0.,1.));}
// The seed's own small light, on whatever is close to it.
uniform float uSeedGlow;vec3 ember(vec3 p){float r=dot(p.xz,p.xz)+max(p.y,0.)*max(p.y,0.);return vec3(1.,.55,.2)*uSeedGlow*(.95*exp(-r*11.)+.16*exp(-r*1.6))*(.86+.14*sin(uTime*1.6));}
float gust(vec2 p){return noise(p*.13+vec2(-uTime*.42,uTime*.16)*uWind)*.72+noise(p*.5+vec2(-uTime*.9,uTime*.3)*uWind)*.28;}
`;

// The shade under the tree, thrown long when the sun is low.
export const SHADE = /* glsl */ `
float shade(vec3 p){if(uTall<.6)return 1.;
  vec2 dir=normalize(uLightDir.xz+1e-4);float k=1./max(uLightDir.y,.16);
  vec2 c=-uLightDir.xz*k*uTall*.62;vec2 q=p.xz-c;float along=dot(q,dir),across=dot(q,vec2(-dir.y,dir.x));
  float R=uTall*.44;float L=R*(1.+.55*(k-1.));
  float e=length(vec2(along/L,across/R))+.3*(noise(p.xz*2.1+uTime*.12*uWind)-.5)+.16*(noise(p.xz*6.+uTime*.2*uWind)-.5);
  float trunk=1.-smoothstep(uTall*.022,uTall*.05,abs(across));trunk*=step(along,0.)*step(dot(c,dir)*1.,along);
  return 1.-uShadow*max(1.-smoothstep(.72,1.06,e),trunk*.8);}
`;
