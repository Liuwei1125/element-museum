// Display-referred illustration. Illuminated regions mark the surface, not
// radiation from the cryostat. The three lenses have different length scales.
export const skyFrag = `
varying vec2 uvN;
uniform float screen,detail,tilt;
float hash(vec2 p){return fract(sin(dot(p,vec2(137.11,37.63)))*18572.78);}
void main(){
 vec2 p=uvN;
 float sky=exp(-2.9*dot(p,p));
 vec3 tint=vec3(.014,.029,.063)+sky*(vec3(.035,.104,.177)+vec3(.012,.03,.09)*screen);
 vec2 d=p+vec2(.38,-.1);
 tint+=vec3(.026,.085,.104)*exp(-2.8*dot(d,d));
 d=p-vec2(.56,.25);
 tint+=vec3(.067,.014,.135)*exp(-3.1*dot(d,d));
 float b=sin(p.y*4.8+.9*tilt+p.x*1.4)*.17+sin(p.x*5.2)*.056;
 tint+=vec3(.02,.09,.15)*smoothstep(.0,.95,screen)*exp(-6.*abs(p.y+.39+b))*.55;
 tint+=(hash(gl_FragCoord.xy)-.5)*.014;
 gl_FragColor=vec4(tint,1.);
}`
export const bodyVert = `
varying vec3 P,N,V,L;
void main(){
  vec4 q=modelMatrix*vec4(position,1.);
  P=q.xyz;
  L=position;
  N=normalize(mat3(modelMatrix)*normal);
  V=cameraPosition-P;
  gl_Position=projectionMatrix*viewMatrix*q;
}`
export const bodyFrag = `
varying vec3 P,N,V,L;
uniform float screen,metal,tilt,detail;
float hash(vec2 p){return fract(sin(dot(p,vec2(77.3,311.7)))*42759.61);}
vec3 pebbles(vec2 p){
 vec2 a=floor(p), b=fract(p);
 float l=1.,l2=1.,id=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  vec2 v=vec2(float(i),float(j));
  vec2 d=v+vec2(hash(a+v),hash(a+v-48.7))-b;
  float q=dot(d,d);
  if(q<l){l2=l;l=q;id=hash(a+v+14.);}
  else if(q<l2){l2=q;}
 }
 return vec3(id,sqrt(l),sqrt(l2)-sqrt(l));
}
void main(){
 vec3 n=normalize(N),v=normalize(V);
 vec3 ref=reflect(-v,n);
 float rim=pow(1.-clamp(dot(n,v),0.,1.),3.);
 float a=dot(n,normalize(vec3(-.53,.85,.35)));
 float h=ref.y;
 float s=clamp(.64+.36*a,0.,1.);
 float x=atan(ref.z,ref.x);
 float panel=.85*exp(-2.5*abs(ref.y-.66))+.68*exp(-15.*abs(ref.y-.08));
 float rack=pow(abs(cos(4.*x+.48)),18.);
 float glint=pow(abs(cos(5.*x+.74)),53.);
 vec3 glass=vec3(.32,.66,1.)*panel+vec3(1.,.77,.65)*rack*.73+vec3(1.)*glint*.53;
 if(metal>.5){
   float r=length(L.xz);
   float ring=cos(r*263.)*.046*(1.-smoothstep(.005,.022,fwidth(r)));
   float streak=.092*sin(4.*atan(L.z,L.x)+.67);
   vec3 polish=mix(vec3(.03,.048,.12),vec3(.29,.45,.58),smoothstep(-.58,.66,h));
   polish+=.52*glass+.095*s+.34*rim+ring;
   polish=mix(polish,vec3(.52,.61,.73)*(1.+streak+ring)+.136*glass+vec3(.012,.06,.1)*L.z,smoothstep(.66,.89,n.y));
   polish+=.22*exp(-900.*pow(abs(r-.694),2.));
   polish+=vec3(.23,.96,1.)*exp(-15.*abs(L.y+.27))*screen;
   vec3 c=mix(polish,vec3(.08,.14,.22),smoothstep(.44,.54,L.z)*(1.-smoothstep(.04,.08,abs(L.x)))*step(.25,L.y));
   gl_FragColor=vec4(c,1.);
 }else{
   bool top=abs(n.y)>.6;
   vec2 uv=top?P.xz:vec2(atan(P.z,P.x)*1.6,P.y);
   vec3 facet=pebbles(uv*12.+.035*sin(uv.yx*131.));
   float f=hash(floor(uv*640.));
   float k=.066+.25*facet.x+.045*(f-.5)+.028*sin(uv.y*392.);
   float grain=pow(max(0.,facet.x),4.);
   vec3 film=vec3(.36,.54,.82)*k*s+glass*.083+glass*(grain*.103);
   film+=vec3(.085,.29,.43)*rim;
   film+=vec3(.12,.29,.57)*(.38+.42*grain)*screen;
   film+=vec3(.075,.186,.262)*(1.-smoothstep(.0,.032,facet.z))*(.53+.47*screen);
   if(!top)film+=vec3(.06,.2,.23)*screen*exp(-abs(L.y-.22)*33.);
   film*=1.-.67*smoothstep(.0,.25,detail);
   if(top)film*=mix(.62,1.,smoothstep(.0,1.12,length(P.xz)));
   film=mix(film,vec3(.021,.053,.132)+.34*film,detail*.33);
   gl_FragColor=vec4(film,1.);
 }
}`

// World-space ribbons. Constructing the width in eye space keeps highlights
// continuous during orbiting and avoids implementation-dependent GL lineWidth.
export const fiberVert = `
attribute vec3 tangent;
attribute vec3 shade;
attribute vec2 band;
varying vec3 C;
varying float u;
void main(){
 vec4 eye=modelViewMatrix*vec4(position,1.);
 vec3 d=(modelViewMatrix*vec4(tangent,0.)).xyz;
 vec3 side=cross(eye.xyz,d);
 eye.xyz+=side*inversesqrt(max(.000000001,dot(side,side)))*band.x*band.y;
 u=band.x;
 C=shade;
 gl_Position=projectionMatrix*eye;
}`
export const fiberFrag = `
varying vec3 C;
varying float u;
uniform float gain;
void main(){
 float d=abs(u);
 float size=max(.02,.46*fwidth(u));
 float peak=exp(-d*d/(.007+size*size))*min(1.,.115/size);
 float f=peak+.22*exp(-6.*d*d)+.08*(1.-smoothstep(0.,1.,d));
 gl_FragColor=vec4(C,f*gain);
}`

// Local vortex sections. A dark centre indicates depressed order; an annular
// current and a single arrowhead indicate the circulation around that centre.
export const cellVert = `
varying vec2 D;
varying vec3 C;
void main(){
  D=uv*2.-1.;
  C=instanceColor;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
}`
export const cellFrag = `
varying vec2 D;
varying vec3 C;
uniform float screen;
void main(){
 float r=length(D);
 float a=atan(D.y,D.x);
 float aa=max(.006,fwidth(r));
 float i=.45+.18*cos(a-.63);
 float shell=1.-smoothstep(.02,.025+aa,abs(r-.63));
 float tip=smoothstep(-.29,-.235,a)*(1.-smoothstep(.01,.07,a));
 float wid=.024+max(0.,a+.29)*.57;
 tip*=1.-smoothstep(wid,wid+aa,abs(r-.63));
 float field=exp(-4.7*r*r), halo=exp(-46.*pow(abs(r-.31),2.));
 vec3 p=C*(field*.78+halo*.47);
 p+=vec3(.22,1.,1.)*(.52*shell+tip)*i*1.6;
 p*=smoothstep(.036,.24,r);
 float fade=1.-smoothstep(.755,.99,r);
 gl_FragColor=vec4(p,C.r*screen*fade+.13*screen*fade);
}`
