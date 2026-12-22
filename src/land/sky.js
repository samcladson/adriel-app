import { NOISE, LAKE } from "./glsl.js";
// Sky, clouds, stars, sun and moon, five ranges of hills, and a lake that mirrors them all.
export const skyVert = /* glsl */ `
out vec3 vRay;uniform mat4 uUnproject;uniform vec3 uEye;
void main(){vec4 p=uUnproject*vec4(position.xy,1.,1.);vRay=p.xyz/p.w-uEye;gl_Position=vec4(position.xy,1.,1.);}`;
export const skyFrag = /* glsl */ `
precision highp float;in vec3 vRay;out vec4 o;
uniform vec3 uZen,uMid,uHor,uFog,uSunCol,uSunDir,uMoonDir,uRidge,uLightCol,uEye;
uniform float uTime,uSunUp,uStars,uMoon,uCloud,uMist,uNight,uWind,uCalm;
${NOISE}
vec3 gradient(float y){float t=max(y,0.);vec3 c=mix(uHor,uMid,smoothstep(0.,.2,t));return mix(c,uZen,smoothstep(.07,.42,t));}
vec3 sky(vec3 d,bool full){
  vec3 c=gradient(d.y);float s=max(dot(d,uSunDir),0.);
  float low=1.-smoothstep(.0,.42,d.y);
  c+=uSunCol*uSunUp*(pow(s,7.)*.07*low+pow(s,34.)*.2+pow(s,300.)*.5);
  if(full&&uStars>.01&&d.y>0.){
    vec2 g=vec2(atan(d.x,-d.z)*96.,asin(clamp(d.y,-1.,1.))*112.);vec2 id=floor(g);float h=hash(id);
    vec2 q=fract(g)-.5-(vec2(hash(id+7.),hash(id+13.))-.5)*.7;
    float b=pow(smoothstep(.80,1.,h),2.2)*(.55+.45*sin(uTime*(1.+2.2*hash(id+3.))+h*40.));
    float band=.35*smoothstep(.45,.8,fbm3(vec2(d.x*2.4+d.y*2.6,d.y*3.-d.x)));
    c+=uStars*smoothstep(0.,.14,d.y)*(b*exp(-dot(q,q)*(210.-90.*h))*mix(vec3(.8,.9,1.),vec3(1.,.93,.8),hash(id+5.))*2.+band*.055*vec3(.6,.75,1.));}
  // moon, with a soft mist round it
  if(uMoon>.01){float m=dot(d,uMoonDir);float r=acos(clamp(m,-1.,1.));
    float disc=1.-smoothstep(.0212,.0224,r);vec2 mq=vec2(dot(d-uMoonDir,normalize(cross(uMoonDir,vec3(0,1,0)))),d.y-uMoonDir.y)/.022;
    float mare=.8+.2*smoothstep(.35,.7,fbm3(mq*1.5+3.))+.05*sqrt(max(0.,1.-dot(mq,mq)));
    c=mix(c,vec3(.93,.94,.9)*mare,disc*uMoon);c+=uMoon*(1.-disc)*vec3(.62,.74,.86)*(.17*exp(-r*22.)+.05*exp(-r*5.));}
  // clouds: lit on the side that faces the sun
  if(d.y>.005){vec2 uv=d.xz/(d.y+.16);vec2 w=vec2(uTime*.011,uTime*.004)*uWind;
    float k=fbm(uv*.5+w)*.8+fbm(uv*2.3+w*2.1+4.)*.2;float cover=smoothstep(.6-.26*uCloud,.88-.2*uCloud,k+.05*fbm(uv*7.+w*4.));
    vec3 L=uNight>.5?uMoonDir:uSunDir;float to=full?(fbm(uv*.5+w+normalize(L.xz+1e-3)*.12)*.8+fbm(uv*2.3+w*2.1+4.+normalize(L.xz+1e-3)*.2)*.2):k;
    float lit=clamp(.5+(k-to)*4.2,0.,1.);
    vec3 dark=mix(mix(uMid,uZen,.22)*1.02+uFog*.1,mix(uMid,uHor,.5),.55*uSunUp*smoothstep(.15,.5,uSunDir.y)),bright=mix(uHor*1.08,uLightCol*.66+uHor*.55,.6);
    vec3 cc=mix(dark,bright,lit*lit*.8+.2)+uSunCol*uSunUp*pow(s,9.)*.5*(1.-cover*.6);
    float wisps=smoothstep(.5,.86,fbm3(vec2(uv.x*.32,uv.y*1.25)+w*1.7))*.3;
    c=mix(c,cc,clamp(cover*.9+wisps*(.3+uCloud*.4),0.,.95)*smoothstep(.01,.13,d.y));}
  if(full){float r=acos(clamp(s,-1.,1.));c+=uSunCol*uSunUp*(1.-smoothstep(.03,.036,r))*1.9;}
  return c;}
uniform sampler2D uRanges;
float range(float a,int i){return texture(uRanges,vec2(a/3.4+.5,(float(i)+.5)/5.)).r;}
vec3 hills(vec3 d,vec3 c,float px){float a=atan(d.x,-d.z);
  for(int i=0;i<5;i++){float h=range(a,i),e=h-d.y;if(e<-px)continue;
    float near=float(i)/4.;vec3 base=mix(mix(uFog,uMid,.34),uRidge,.2+.66*near*near+.1*near);
    float side=(range(a+.012,i)-h)*(uLightCol.r>.01?sign(uSunDir.x+.001):1.);
    base*=1.+clamp(side*9.,-.16,.2);
    base*=.93+.16*fbm3(vec2(a*(40.+60.*near),d.y*(120.+90.*near)));
    float s=pow(max(dot(normalize(vec3(d.x,uSunDir.y,d.z)),uSunDir),0.),10.);
    base+=uSunCol*uSunUp*s*.12*(1.-near*.5);
    float drift=.55+.6*fbm3(vec2(a*7.+uTime*.012*uWind+float(i)*3.,d.y*16.+uTime*.006));
    float mist=smoothstep(0.,.075-.035*near,e)*clamp((.2+.42*uMist)*drift,0.,.94);
    base=mix(base,uFog,mist);
    c=mix(c,base,smoothstep(-px,px,e));}
  return c;}
void main(){vec3 d=normalize(vRay);float px=fwidth(d.y)*.8;vec3 c;
  if(d.y>=0.){c=hills(d,sky(d,true),px);}
  else{float t=(${LAKE.toFixed(1)}-uEye.y)/d.y;vec2 p=uEye.xz+d.xz*t;float far=clamp(t/420.,0.,1.);
    float k=mix(1.,.28,uCalm);vec2 w=vec2(uTime*.32,uTime*.2)*uWind;
    vec2 n=vec2(noise(p*vec2(.55,1.7)+w)-.5,noise(p*vec2(.6,1.9)-w+5.)-.5)*.6+vec2(noise(p*vec2(1.9,5.)+w*2.)-.5,noise(p*vec2(1.7,5.4)-w*2.)-.5)*.4;
    n*=k*mix(.16,.02,smoothstep(0.,.35,far));
    vec3 r=normalize(vec3(d.x+n.x*.6,max(-d.y+n.y*.9,.002),d.z));
    c=hills(r,sky(r,false),.002);float fres=.6+.4*pow(1.-clamp(-d.y,0.,1.),5.);
    c=mix(mix(uZen,uRidge,.5)*.5,c,fres*.93);
    float g=pow(max(dot(normalize(vec3(r.x,uSunDir.y,r.z)),uSunDir),0.),220.);
    c+=uSunCol*uSunUp*g*(.25+1.1*smoothstep(.55,.8,noise(p*vec2(2.2,8.)+w*4.)));
    float gm=pow(max(dot(normalize(vec3(r.x,uMoonDir.y,r.z)),uMoonDir),0.),260.);c+=vec3(.7,.8,.9)*uMoon*gm*(.12+.5*smoothstep(.6,.8,noise(p*vec2(2.2,8.)+w*4.)));
    c=mix(c,uFog,smoothstep(.05,.9,far)*clamp(.04+.26*uMist,0.,.92));}
  o=vec4(c,1.);}`;
