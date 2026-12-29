// Display-referred illustration. The two palettes separate a gas front and
// hot solids. None of these RGB values is a temperature or line assignment.
import * as T from 'three'

const noise = `
float hash(vec2 p) {
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
 q+=dot(q,q.yzx+19.19);
 return fract((q.x+q.y)*q.z);
}
float valueAt(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}
float billow(vec2 p){
 mat2 m=mat2(1.64,-1.24,1.24,1.64);
 float z=valueAt(p)*.53;
 p=m*p; z+=valueAt(p)*.26;
 p=m*p; z+=valueAt(p)*.136;
 p=m*p; z+=valueAt(p)*.074;
 return z;
}
`
const common = `
uniform float t,front,heat,dimmer,spot,age,focus,portion;
`
export function gasBackdrop(u, iron) {
  const o = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: u,
      depthWrite: false,
      depthTest: false,
      vertexShader: `varying vec2 st;
 void main(){ st=position.xy;gl_Position=vec4(st,.999,1.); }`,
      fragmentShader:
        common +
        noise +
        `
 varying vec2 st;
 uniform vec2 span;
 void main(){
   vec2 q=st*span;
   vec2 p=q*1.07-vec2(.21,1.23)*t;
   float a=billow(p),b=billow(p*2.1+vec2(a*2.,-1.8*t));
   float g=billow(p*5.32+2.4*b);
   float cloud=.33*a+.52*b+.15*g;
   vec3 sky=vec3(.013,.032,.073)+vec3(.035,.079,.14)*cloud;
   sky+=vec3(.01,.053,.085)*exp(-abs(q.y+.4))*cloud;
   float dist=length(st*.78);
   ` +
        (iron
          ? `
   float x=(front-.5)*3.34;
   float d=length(vec2((q.x-x)*.61,(q.y-.24*q.x)*.94));
   float fire=exp(-d*1.58)*heat;
   sky+=dimmer*fire*(.24+1.1*cloud)*vec3(.97,.308,.054);
   sky+=vec3(.10,.057,.038)*smoothstep(.37,.89,cloud)*heat*(1.+q.y*.21);
   `
          : `
   float x=(.5-front)*3.27;
   float d=abs(q.x-x + (cloud-.48)*1.68 + .073*cos(q.y*9.4+14.*t));
   float curl=sin(2.8*q.y+22.*t+7.1*b);
   float fil=abs(q.x-x + (b-.48)*.91+.11*sin(6.*q.y+19.*t));
   float veil=exp(-31.*abs(q.x-x-.35+.9*(g-.5)+.45*curl));
   float wisp=abs(q.x-x+.67*(g-.5)+.345*sin(3.*q.y-12.*t+2.3*a)+.28);
   sky+=dimmer*heat*(vec3(.055,.39,.83)*exp(-19.*wisp)+vec3(.97,.34,.095)*veil)*(.47+.5*g);
   float flame=exp(-d*1.92)*(.34+.91*cloud)+.27*exp(-39.*fil)+.65*exp(-d*24.);
   vec3 mist=mix(vec3(.06,.24,.65),vec3(.092,.66,1.),smoothstep(.14,.57,g));
   sky+=flame*dimmer*heat*mist*(focus==1.?.39:1.);
   sky+=vec3(.61,.81,1.)*.48*exp(-13.*d)*heat*dimmer;
   sky+=vec3(.42,.071,.018)*exp(-abs(q.x-x-.48)*1.05)*heat*(.39+cloud);
   `) +
        `
   sky*=1.-.82*smoothstep(.18,1.23,dist);
   sky+=(hash(gl_FragCoord.xy)-.5)*.013;
   gl_FragColor=vec4(sky,1.);
 }`,
    }),
  )
  o.frustumCulled = false
  o.renderOrder = -50
  return o
}

export function polished(u) {
  return new T.ShaderMaterial({
    uniforms: u,
    vertexShader: `
   varying vec3 N,V,C;
   void main(){
     vec4 o=instanceMatrix*vec4(position,1.);
     vec4 p=modelViewMatrix*o;
     N=normalMatrix*mat3(instanceMatrix)*normal;
     V=-p.xyz; C=instanceColor;
     gl_Position=projectionMatrix*p;
   }`,
    fragmentShader:
      common +
      `
   varying vec3 N,V,C;
   void main(){
     vec3 n=normalize(N),v=normalize(V);
     vec3 r=reflect(-v,n);
     float nv=clamp(dot(n,v),0.,1.);
     float fres=pow(1.-nv,2.52);
     float edge=pow(1.-nv,8.);
     float sky=max(dot(n,normalize(vec3(-.37,.87,.51))),0.);
     float key=pow(max(dot(r,normalize(vec3(-.72,.74,.32))),0.),21.);
     float strip=smoothstep(.56,.74,r.y+.097*r.x)*(1.-smoothstep(.57,.63,abs(r.x+.23)));
     float rim=(1.-smoothstep(.015,.055,abs(r.x-.89-.23*r.y)))*smoothstep(-.29,.32,r.y);
     float horizon=exp(-39.*abs(r.y+.48));
     float alpha=min(1.,max(max(C.x,C.y),C.z)*1.45);
     vec3 tint=C*(.31+.61*sky+.16*pow(nv,7.));
     tint+=C*(.34*fres+.25*max(-n.y,0.));
     tint+=alpha*(vec3(.86,.94,1.)*(key*.88+.29*strip+.31*rim+.08*horizon)
       +vec3(.49,.8,1.)*fres+vec3(.8,.95,1.)*edge*.69);
     tint+=vec3(1.,.42,.14)*max(-n.y,0.)*.37*heat*dimmer*alpha;
     tint+=vec3(.18,.61,1.)*alpha*.23*(1.-nv);
     gl_FragColor=vec4(tint,1.);
   }`,
  })
}

export function radiance(u) {
  return new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec2 q;varying vec3 col;
  void main(){q=position.xy;col=instanceColor;
   vec4 p=modelViewMatrix*instanceMatrix[3];
   p.xy+=q*instanceMatrix[0][0];
   gl_Position=projectionMatrix*p;
  }`,
    fragmentShader: `varying vec2 q;varying vec3 col;
  void main(){
    float d=dot(q,q);
    float glow=(.43*exp(-7.*d)+.85*exp(-25.*d))*(1.-smoothstep(.64,1.,d));
    gl_FragColor=vec4(col*glow,1.);
  }`,
  })
}

const Fe = `
float arrival(float x){return .52+.76*x/(3.34*1.42);}
float layer(float x){return smoothstep(-.051,.147,t-arrival(x));}
float localHeat(float x){
 float a=t-arrival(x);
 return exp(-abs(a)*15.7)*smoothstep(.07,.29,t)*(1.-smoothstep(.72,1.,t));
}
vec3 metal(vec2 uv,vec3 n,vec3 v,float ox,float hot){
 vec3 r=reflect(-v,n);
 float fres=pow(1.-clamp(dot(n,v),0.,1.),2.);
 float grain=billow(uv*vec2(5.,149.));
 float scuff=valueAt(uv*vec2(12.,480.));
 float scale=billow(uv*vec2(13.,18.));
 float skin=billow(uv*44.+vec2(1.37*scale,grain*.42));
 float pop=pow(max(0.,1.-4.7*abs(skin-.59)),4.);
 float ash=smoothstep(.37,.57,ox+.26*(scale-.52));
 float soot=pow(max(0.,1.-abs(scale-.37)*2.),3.)*.53+skin*.32;
 float key=pow(abs(dot(r,normalize(vec3(.13,.76,.61)))),6.);
 float card=exp(-14.*abs(r.y+.41))+.52*exp(-17.*abs(r.y-.73));
 float gleam=smoothstep(.39,.72,r.y)+.54*key+.36*card;
 vec3 cold=vec3(.21,.26,.32)*(.45+.5*grain)+vec3(.58,.73,.84)*gleam*(grain+.4*scuff);
 vec3 oxide=vec3(.041,.031,.037)+vec3(.19,.12,.08)*soot+vec3(.1,.161,.214)*key*skin;
 vec3 c=mix(cold,oxide,ash)+vec3(.06,.14,.26)*fres;
 float e=hot*dimmer*(.48+.63*skin+.58*pop+.39*scale);
 vec3 fire=vec3(1.,.215,.013)*pow(max(e,0.),1.3)+vec3(.56,.69,.375)*pow(max(e,0.),3.1);
 return c+fire+vec3(.67,.13,.02)*hot*(.17+fres);
}`

export function fibreSurface(u, disc = false) {
  return new T.ShaderMaterial({
    uniforms: u,
    side: T.DoubleSide,
    vertexShader: `varying vec3 N,V,P;varying vec2 q;
    void main(){q=uv;P=position;vec4 p=modelViewMatrix*vec4(position,1.);
      V=-p.xyz; N=normalMatrix*normal;gl_Position=projectionMatrix*p;}
   `,
    fragmentShader:
      common +
      noise +
      Fe +
      `
    varying vec3 N,V,P;varying vec2 q;
    void main(){
     vec3 n=normalize(N),v=normalize(V);
    ` +
      (disc
        ? `
     vec2 xy=P.xy;
     float theta=atan(xy.y,xy.x);
     float d=length(xy);
     float boundary=1.-.34*portion+.048*(billow(3.*xy)-.5);
     float r=.972+.055*(billow(5.*xy)-.5);
     if(d>r)discard;
     float ash=smoothstep(boundary-.02,boundary+.024,d);
     vec2 gr=vec2(theta,d*1.17);
     vec3 c=metal(gr,n,v,ash,age*(.29+.86*d));
     float edge=exp(-147.*abs(d-r+.01));
     float contour=exp(-86.*abs(d-boundary));
     c+=vec3(.49,.24,.075)*portion*contour;
     c+=vec3(.32,.58,.68)*edge;
     c+=vec3(.19,.21,.23)*(.55+.43*valueAt(9.*xy))*(1.-ash);
     c*=.55+.43*max(0.,1.-d*.4);
     gl_FragColor=vec4(c,1.);
     `
        : `
     float x=P.x;
     float k=layer(x);
     float hot=localHeat(x);
     float irregular=billow(q*vec2(32.,4.))-.5;
     vec2 detail=vec2(x,q.y+sin(3.54*x)*.113+irregular*.024*k);
     vec3 c=metal(detail,n,v,k,hot);
     float ring=(1.-smoothstep(.008,.021,abs(x-spot)));
     c+=vec3(.38,.76,1.)*ring*.69;
     gl_FragColor=vec4(c,1.);
     `) +
      `}`,
  })
}
