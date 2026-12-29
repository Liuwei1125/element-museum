// The shaders below produce display-referred illustration colours. They do not
// purport to calculate macroscopic optical constants or absolute irradiance.
export const screen = `
varying vec2 P;
void main(){P=position.xy;gl_Position=vec4(P,.9999,1.);}
`
export const ambient = `
uniform float aspect, clock, gain, gold;
uniform vec3 glow;
varying vec2 P;
float hash(vec2 x){return fract(sin(dot(x,vec2(73.123,3.78)))*43758.545);}
void main(){
 vec2 p=P*vec2(aspect,1.);
 float d=length(p);
 vec3 cool=vec3(.047,.149,.212);
 vec3 back=mix(cool,vec3(.207,.041,.115),gold);
 vec3 c=vec3(.009,.018,.047)+back*exp(-2.4*d*d);
 float curve=p.y-.19*p.x+.17;
 c+=glow*gain*.145*exp(-9.*abs(curve)-d*d);
 c+=vec3(.04,.13,.26)*exp(-18.*abs(p.x*.46+p.y-.39)-1.7*d*d);
 for(int i=1;i<=4;i++){
   float j=float(i);
   vec2 x=(p+vec2(.15*clock,-.16*clock)*(j/5.))*(1.45+j*.53);
   vec2 b=floor(x);
   float r=hash(b+8.*j);
   vec2 l=fract(x)-.5-.28*cos(vec2(103.4,473.235)*r+clock*j);
   float radius=length(l);
   float dot0=exp(-radius*radius*(44.+130.*r));
   float edge=1.-smoothstep(.01,.04,abs(radius-.097));
   c+=mix(vec3(.133,.39,.48),glow,r)*(.11+.18*gold)*pow(r,3.)*(dot0+.33*edge);
 }
 c+=.017*(hash(gl_FragCoord.xy)-.5);
 gl_FragColor=vec4(c,1.);
}`
export const opticsVertex = `
varying vec3 N,V,C,R,L,section;
void main(){
 vec4 p=vec4(position,1.);
 vec3 n=normal;
 C=vec3(1.);
 #ifdef USE_INSTANCING
 p=instanceMatrix*p;
 n=normalize(mat3(instanceMatrix)*normal);
 #ifdef USE_INSTANCING_COLOR
 C=instanceColor;
 #endif
 #endif
 L=normal;R=position;section=mat3(modelViewMatrix)*p.xyz;
 vec4 eye=modelViewMatrix*p;
 V=-eye.xyz;
 N=normalMatrix*n;
 gl_Position=projectionMatrix*eye;
}
`
export const metal = `
varying vec3 N,V,C,R,L,section;
uniform vec3 glow;
uniform float gain, gold, shift, charged, signFace, wave, opening, blur;
float sparkle(vec3 p){return fract(sin(dot(p,vec3(7.74,72.367,178.927)))*31242.122);}
void main(){
 if(opening>0.&&length(section.xy)<opening&&section.z>-.5*opening)discard;
 vec3 v=normalize(V);
 vec3 n=normalize(N);
 if(gold>.5){
    vec3 flatN=normalize(cross(dFdx(V),dFdy(V)));
    n=normalize(mix(n,flatN,.22));
 }
 float e=clamp(dot(n,v),0.,1.);
 vec3 r=reflect(-v,n);
 float rim=pow(1.-e,2.48);
 float box=exp(-pow(abs((r.x+.34*r.y+.43)*3.15),6.)-pow(abs((r.y-.57)*2.68),4.));
 float card=exp(-abs(r.x-.79+.26*r.y)*38.)*smoothstep(-.54,.02,r.y);
 float shelf=exp(-abs(r.y+.16-.14*r.x)*23.);
 float d=max(.0,dot(n,normalize(vec3(.45,.8,.71))));
 vec3 c;
 if(gold>.5){
   vec3 brass=vec3(1.,.63,.165);
   float g=pow(max(.0,r.y),.48);
   c=brass*(.105+.15*d+.43*g+.225*pow(d,4.));
   c+=brass*(.19+.24*sin(r.x*5.+r.z*3.))*smoothstep(.06,.72,-r.y);
   c+=vec3(.4,.047,.095)*pow(max(0.,-r.y),2.);
   c+=vec3(.92,.67,.39)*(.97*box+.92*card+.82*shelf);
   c+=vec3(1.,.82,.55)*rim*.83;
   c+=vec3(.21,.51,.64)*pow(max(.0,dot(r,normalize(vec3(-1.,-.01,-.5)))),7.);
   c*=.925+.085*sparkle(floor(100.*R));
   float side=L.x*wave;
   c+=vec3(.31,.12,.06)*exp(-abs(r.x+r.z*.26+.7)*38.);
   c+=vec3(1.,1.,.69)*exp(-pow(abs((r.z+.07)*4.),2.)-pow(abs((r.x+.84)*9.),2.))*.44;
   c*=1.-.57*blur;
   c=mix(c,vec3(.22,.065,.122),blur*.34);
   vec3 polarity=mix(vec3(.14,.83,1.),vec3(1.,.234,.073),smoothstep(-.22,.22,side));
   c=mix(c,c*.19+polarity*abs(side)*(.65+.48*rim),charged);
   c+=mix(vec3(.88,.32,.117),polarity,charged)*pow(max(0.,L.x*signFace),8.)*shift;
 } else{
   vec3 base=mix(C,C*glow, .46*gain);
   c=base*(.15+.55*d+.25*max(.0,r.y))+.06*gain*glow;
   c+=mix(glow,vec3(.87,.95,1.),.8)*(.64*box+.69*card+.29*shelf+.64*rim);
   c+=gain*glow*(.18+.33*rim);
 }
 gl_FragColor=vec4(c,1.);
}`
export const flareVertex = `
varying vec2 p;
void main(){
  p=position.xy;
  vec4 eye=modelViewMatrix*vec4(0.,0.,0.,1.);
  eye.xy+=position.xy*vec2(length(modelViewMatrix[0].xyz),length(modelViewMatrix[1].xyz));
  gl_Position=projectionMatrix*eye;
}`
export const flareFrag = `
varying vec2 p;
uniform vec3 tint;
uniform float strength, ring;
void main(){
 float r=length(p);
 float f=exp(-6.4*r*r)+.29*exp(-2.*r*r);
 f+=ring*exp(-36.*abs(r-.42));
 gl_FragColor=vec4(tint,strength*f*(1.-smoothstep(.84,1.,r)));
}`
export const sparkVertex = `
uniform float px, mag, opacity;
attribute float u;
varying float weight;
void main(){
 vec4 eye=modelViewMatrix*vec4(position*mag,1.);
 gl_Position=projectionMatrix*eye;
 gl_PointSize=clamp(px*(1.5+2.7*u)/max(.8,-eye.z),1.1,5.8);
 weight=opacity*(.15+.85*u);
}`
export const sparkFrag = `
uniform vec3 tint;
varying float weight;
void main(){
 vec2 xy=gl_PointCoord-.5;
 gl_FragColor=vec4(tint,weight*exp(-dot(xy,xy)*16.));
}`
