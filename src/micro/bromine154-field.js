// False-colour microscopy. Display-referred studio lights model the icons,
// not visible emissions, atomic radii, or an optical image of individual Br₂.
export const brSky = `
varying vec2 st;
uniform float aspect;
float hash(vec2 p) {
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 q){
  vec2 a=floor(q),b=fract(q);
  b=b*b*(3.-2.*b);
  return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),
             mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
}
void main(){
  vec2 q=st*vec2(max(1.,aspect*.78),max(1.,1.25/aspect));
  vec2 p=q*vec2(.75,1.08);
  float d=dot(p,p);
  float density=noise(1.85*p+3.);
  float f=noise(4.1*p+1.37*density);
  float veil=noise(vec2(7.8*p.x+3.6*p.y,2.1*p.y)+f);
  vec3 c=vec3(.012,.025,.054);
  vec3 mist=mix(vec3(.114,.20,.37),vec3(.025,.35,.43),f);
  c+=exp(-1.8*d)*(.28+.33*veil+.31*density)*mist;
  c+=vec3(.12,.27,.42)*exp(-16.*abs(q.y+.56+.04*q.x))*.19*exp(-1.9*d);
  c+=vec3(.115,.24,.44)*exp(-9.*abs(q.y-.66+.1*q.x))*.3*exp(-1.75*d);
  c+=.016*(hash(gl_FragCoord.xy)-.5);
  gl_FragColor=vec4(c,1.);
}`

export const windowVertex = `
varying vec3 p,eye;
void main(){
  p=position;
  eye=cameraPosition-position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
export const windowFragment = `
varying vec3 p,eye;
uniform vec3 halfCell;
uniform float illumination;
uniform float density[20],backlight;
float rule(float offset,float strength) {
  return 1.-smoothstep(.0,strength*max(fwidth(offset),.0004),abs(offset));
}
void main(){
  vec3 tint=vec3(.44,.84,1.);
  vec3 d=halfCell-abs(p);

  float e=0.,graduation=0.,band=0.;
  if(abs(d.y)<.00001) {
    e=max(rule(d.x,1.2),rule(d.z,1.2));
    float x=(p.x+.5)*20.;
    float v=abs(fract(x+.5)-.5);
    float ticks=1.-smoothstep(0.,max(fwidth(x),.008),v);
    float tall=step(abs(fract(x*.2+.5)-.5),.07);
    graduation=ticks*(1.-smoothstep(.008,.009,d.z-tall*.013));
    band=exp(-70.*min(d.z,d.x));
  } else if(abs(d.x)<.00001) {
    e=max(rule(d.z,1.2),rule(d.y,1.2));
    band=exp(-80.*min(d.z,d.y));
  } else {
    e=max(rule(d.x,1.2),rule(d.y,1.2));
    band=exp(-80.*min(d.x,d.y));
  }
  vec3 n=normalize(vec3((d.x<.00001)?sign(p.x):.0,(d.y<.00001)?sign(p.y):.0,(d.z<.00001)?sign(p.z):.0));
  float grazing=1.-abs(dot(n,normalize(eye)));
  float k=mix(.95,.59,step(.0,dot(n,eye)));
  float glint=smoothstep(.5,.97,.5+.5*sin(17.*p.x+4.*p.z+3.21*p.y));
  float brightness=illumination*k*((.32+.54*glint)*e+.55*graduation+(.03+.22*glint)*band+.048*grazing*grazing);
  vec3 c=tint*brightness;
  if(!gl_FrontFacing){
    // A subtle backlight follows the analytic concentration profile.
    float u=clamp((p.x+.5)*20.-.5,0.,19.);
    int i=int(u);
    float amount=mix(density[i],density[min(i+1,19)],fract(u));
    float halo=exp(-8.*p.y*p.y);
    c+=vec3(.169,.029,.013)*backlight*amount*halo;
    c+=vec3(.02,.071,.102)*pow(max(0.,n.y),2.)*illumination*glint;
  }
  gl_FragColor=vec4(c,1.);
}`
export const planeFragment = `
varying vec3 p,eye;
uniform vec3 halfCell;
uniform float illumination;
float grid(float u){
  float v=abs(fract(u+.5)-.5);
  return 1.-smoothstep(.03,.03+.9*fwidth(u),v);
}
void main(){
  vec2 d=halfCell.yz-abs(p.yz);
  float fade=min(d.x,d.y);
  float frame=1.-smoothstep(0.,1.5*max(fwidth(fade),.0008),fade);
  float ticks=grid(p.y*14.)*grid(p.z*14.);
  float spill=exp(-fade*40.);
  float vertical=exp(-d.y*130.);
  float a=illumination*(.048+.72*frame+.19*ticks+.090*spill+.17*vertical);
  gl_FragColor=vec4(vec3(.21,.86,1.)*a,1.);
}`

// Each quad bounds one sphere. Ray-sphere shading and fragment depth keep
// silhouettes and the overlap of the two lobes smooth even at large zoom.
export const brVertex = `
attribute vec3 centre,axis;
attribute vec4 paint;
varying vec3 eyeCenter,eyeRay,neighbor;
varying vec4 tint;
void main(){
  vec4 p=modelViewMatrix*vec4(centre,1.);
  eyeCenter=p.xyz;
  tint=paint;
  neighbor=normalMatrix*axis;
  eyeRay=p.xyz+vec3(position.xy*paint.x*1.26,0.);
  gl_Position=projectionMatrix*vec4(eyeRay,1.);
}`
export const brFragment = `
varying vec3 eyeCenter,eyeRay,neighbor;
varying vec4 tint;
uniform float distanceToCell;
uniform mat4 projectionMatrix;
float sm(float a){return a*a;}
float specular(vec3 r,vec3 dir,float k) {
  return pow(max(dot(r,normalize(dir)),0.),k);
}
void main(){
  vec3 d=normalize(eyeRay);
  vec3 delta=cross(cross(d,eyeCenter),d);
  float radius=tint.x;
  float h2=radius*radius-dot(delta,delta);
  if(h2<=0.) discard;
  vec3 n=normalize(-delta-d*sqrt(h2));
  vec3 point=eyeCenter+n*radius;
  vec4 clip=projectionMatrix*vec4(point,1.);
  gl_FragDepth=.5+.5*clip.z/clip.w;
  float depth=clamp(.46+(distanceToCell+eyeCenter.z)*1.57,0.,1.);
  float occlusion=1.-.78*smoothstep(.22,1.,dot(n,normalize(neighbor)));
  float rim=pow(1.-max(0.,dot(-d,n)),2.45);
  vec3 r=reflect(d,n);
  float rail=exp(-58.*sm(r.y+.28*r.x-.62))*smoothstep(-.7,.0,r.z);
  float under=exp(-35.*sm(r.y+.8-.14*r.x));
  float hair=exp(-495.*sm(r.y+.28*r.x-.87));
  float kick=specular(r,vec3(-.66,.72,.31),39.);
  float bounce=specular(r,vec3(-.78,.54,.75),5.);
  float slit=exp(-156.*sm(.79-r.x))*(.45+.49*max(0.,r.z));
  float diffuse=.45+.48*dot(n,vec3(-.39,.84,.36));
  float caustic=pow(max(0.,dot(n,vec3(.51,-.81,.28))),6.);
  vec3 base=mix(vec3(.96,.243,.063),vec3(.035,.72,1.),tint.y);
  vec3 refractColour=mix(vec3(1.,.54,.123),vec3(.17,.98,1.),tint.y);
  vec3 c=base*(.28+.55*diffuse+.21*bounce);
  c+=refractColour*(.44*rim+.53*caustic+.27*under);
  c+=mix(vec3(1.,.87,.66),vec3(.85,1.,1.),tint.y)*(.61*rail+.28*hair+.96*kick+.138*bounce);
  c+=vec3(.42,.81,1.)*(.54*slit+.24*rim+.23*under);
  c=mix(c,vec3(.58,.47,.08)+.58*c,tint.w);
  c=occlusion*c*mix(.47,1.15,depth)*tint.z;
  c+=vec3(.036,.078,.124)*(.9-.65*depth);
  gl_FragColor=vec4(c,1.);
}`

export const trackVertex = `
attribute vec3 start,end;
attribute float age;
varying vec2 q;
varying float power;
uniform vec2 viewport;
void main(){
  vec4 a=projectionMatrix*modelViewMatrix*vec4(start,1.);
  vec4 b=projectionMatrix*modelViewMatrix*vec4(end,1.);
  vec2 dir=(b.xy/b.w-a.xy/a.w)*viewport;
  vec2 n=vec2(-dir.y,dir.x)/max(.0001,length(dir));
  vec4 p=mix(a,b,.5+.5*position.x);
  p.xy+=n*position.y*8./viewport*p.w;
  q=position.xy;
  power=age;
  gl_Position=p;
}`
export const trackFragment = `
varying vec2 q;
varying float power;
void main(){
  float r=q.y*q.y;
  vec3 col=vec3(1.,.58,.082)*exp(-3.7*r)*.58+vec3(1.,.90,.44)*exp(-24.*r);
  gl_FragColor=vec4(power*col,1.);
}`
