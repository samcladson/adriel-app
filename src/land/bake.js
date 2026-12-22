import { WebGLRenderTarget, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, ClampToEdgeWrapping, ShaderMaterial, GLSL3, NoBlending, Mesh, Scene, Camera } from "three";
import { HASH } from "./glsl.js";
// Two pictures made once, on the graphics chip, before the first frame: tiling noise, and the outlines of five ranges of hills.
const TILE = `${HASH}
float cell(vec2 p,float n){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(hash(mod(i,n)),hash(mod(i+vec2(1,0),n)),f.x),mix(hash(mod(i+vec2(0,1),n)),hash(mod(i+vec2(1,1),n)),f.x),f.y);}
float sum(vec2 p,float n,int o){float a=.5,s=0.;for(int i=0;i<o;i++){s+=a*cell(p+float(i)*5.,n);p*=2.;n*=2.;a*=.5;}return s;}`;
export function bake(gl, tri) {
  const cam = new Camera();
  const paint = (w, h, frag, o) => {
    const t = new WebGLRenderTarget(w, h, { type: HalfFloatType, depthBuffer: false, magFilter: LinearFilter, minFilter: LinearFilter, ...o });
    const m = new Mesh(tri(), new ShaderMaterial({ glslVersion: GLSL3, vertexShader: "out vec2 vU;void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: `precision highp float;in vec2 vU;out vec4 o;${TILE}${frag}`, depthTest: false, depthWrite: false, blending: NoBlending }));
    m.frustumCulled = false; const s = new Scene(); s.add(m); gl.setRenderTarget(t); gl.render(s, cam); m.material.dispose(); return t.texture;
  };
  return {
    noise: paint(1024, 1024, "void main(){vec2 p=vU*32.;o=vec4(sum(p,32.,5),sum(p+9.,32.,3)*1.08,cell(p+3.,32.),1.);}", { wrapS: RepeatWrapping, wrapT: RepeatWrapping, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4 }),
    // x is the direction you look, each row a range, far to near; the nearer ones are edged with trees
    ranges: paint(4096, 5, `void main(){float a=(vU.x-.5)*3.4+4.;int i=int(vU.y*5.);float h;
      if(i==0)h=.062+.105*sum(vec2(a*3.1,1.3),4096.,5);else if(i==1)h=.044+.088*sum(vec2(a*4.2+21.,7.6),4096.,5);else if(i==2)h=.022+.07*sum(vec2(a*5.6+37.,13.2),4096.,5);
      else if(i==3)h=.008+.046*sum(vec2(a*8.5+53.,19.7),4096.,5)+.0016*cell(vec2(a*260.,3.),4096.);else h=-.004+.028*sum(vec2(a*12.+71.,27.4),4096.,4)+.0042*cell(vec2(a*120.,5.),4096.)*cell(vec2(a*330.,9.),4096.)+.002*cell(vec2(a*640.,2.),4096.);
      o=vec4(h,0.,0.,1.);}`, { wrapS: ClampToEdgeWrapping, wrapT: ClampToEdgeWrapping }),
  };
}
