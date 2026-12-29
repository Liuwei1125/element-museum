// Display-referred colors. Radiance is an illustration, never a thermometer.
export const vertexShader = `
varying vec3 N,V,P,albedo;
void main(){
 vec4 p=instanceMatrix*vec4(position,1.);
 vec4 eye=modelViewMatrix*p;
 V=-eye.xyz;
 N=normalMatrix*mat3(instanceMatrix)*normal;
 P=p.xyz;
 albedo=instanceColor;
 gl_Position=projectionMatrix*eye;
}`

export const fragmentShader = `
varying vec3 N,V,P,albedo;
uniform float fire, front, heat, fusion;
void main(){
 vec3 n=normalize(N),v=normalize(V),r=reflect(-v,n);
 float a=clamp(dot(v,n),0.,1.);
 float fresnel=pow(1.-a,2.8);
 vec3 l=normalize(vec3(-.43,.72,.58));
 float key=max(0.,dot(n,l));
 // Broad cards, a thin curved horizon, cold backlight and warm bounce.
 float box=pow(max(0.,dot(r,l)),18.);
 float panel=smoothstep(.6,.77,r.y)*(1.-smoothstep(.61,.68,abs(r.x+.26)));
 float strip=(1.-smoothstep(.02,.065,abs(r.x-.74-.23*r.z)))*smoothstep(-.58,.18,r.y);
 float horizon=pow(max(0.,1.-abs(r.y+.47+.07*r.x)*12.),1.5);
 float band=exp(-9.*(P.x-front)*(P.x-front));
 float glow=exp(-abs(P.y)*1.37);
 float fill=min(1.,3.*max(max(albedo.r,albedo.g),albedo.b));
 float k=clamp(P.z*.225+.81,.22,1.);
 vec3 ambient=vec3(.021,.042,.086);
 vec3 metal=albedo*(.09+.71*key+.14*n.y+.11*pow(a,12.));
 metal+=albedo*(.12+heat*.18)*max(0.,-n.y);
 metal+=albedo*pow(max(0.,1.-abs(a-.48)),4.)*.26;
 metal+=vec3(1.,.77,.47)*pow(max(0.,-dot(l,n)),5.)*.67;
 metal+=vec3(.72,.89,1.)*(box*.56+panel*.36+strip*.56+horizon*.16);
 metal+=vec3(.6,.94,1.)*(fresnel*.75+pow(1.-a,9.)*.3);
 metal+=vec3(.22,.7,1.)*max(0.,-n.x)*max(0.,-n.z)*.8;
 metal+=fire*vec3(1.,.63,.31)*max(0.,r.y*sign(-P.y))*(.4+.38*band)*glow;
 metal+=fire*vec3(.54,.84,1.)*glow*(.14+.21*band)+fusion*.19*albedo;
 if(albedo.x>1.6){
   metal=vec3(.68,.83,.94)*(.42+.6*key+.38*fresnel)*albedo.x;
   k=.43;
 }
 vec3 col=mix(ambient,metal,fill*k);
 gl_FragColor=vec4(col,1.);
}`

export const skyVertex = `
varying vec2 plane;
void main(){
 plane=position.xy;
 gl_Position=vec4(plane,.99999,1.);
}`
export const skyFragment = `
varying vec2 plane;
uniform vec2 span;
uniform float fire, front, heat, clock, fusion;
float hash(vec2 xy) {
 vec3 q=fract(vec3(xy.xyx)*vec3(.1031,.103,.0973));
 q+=dot(q.xyz,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 f=fract(p);
 f=f*f*(3.-2.*f);
 vec2 i=floor(p);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
   mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float mist(vec2 p){
 const mat2 m=mat2(1.54,1.30,-1.30,1.54);
 float n=.51*noise(p);
 p=m*p+4.;
 n+=.25*noise(p);
 p=m*p+3.;
 return n+.135*noise(p)+.07*noise(m*p+7.);
}
void main(){
 vec2 q=plane*span;
 vec3 col=vec3(.012,.025,.054);
 float shade=exp(-dot(q,q)*.24);
 col+=vec3(.032,.115,.192)*shade;
 vec2 uv=q*vec2(1.6,1.2)-vec2(0.,clock*.65);
 float s=mist(uv*.81);
 float n=mist(uv*1.82+s*2.);
 float wave=.12*sin(2.*q.x+clock*.77)+.37*(s-.5)+.12*(n-.55);
 float d=abs(q.y-wave);
 float gap=q.x-front;
 float l=exp(-gap*gap*1.29);
 l+=.54*exp(-pow(abs(q.y+.72),2.)*2.)*(1.-smoothstep(.93,1.72,abs(q.x)))*(1.-smoothstep(.83,1.75,clock));
 float bloom=exp(-d*2.1)*(l+.18);
 float veil=smoothstep(-.29,.3,q.y)*exp(-abs(q.x-.47*sin(uv.y*.93+s))*.83);
 col+=vec3(.23,.43,.68)*(s+n*.68)*veil*(.1+fusion*.39);
 col+=vec3(.58,.83,1.)*max(0.,n-.29)*veil*(.14+.41*fusion);
 // A continuous reaction envelope, no strobing or point-like electron tracks.
 vec3 rim=mix(vec3(.62,.26,.09),vec3(.16,.53,.97),smoothstep(-.16,.07,q.y));
 col+=fire*(rim*(bloom*1.9+shade*n*.45)+vec3(.87,.95,1.)*bloom*.36);
 col+=fire*vec3(1.,.83,.61)*exp(-d*(11.+7.*n))*(.13+l*.77)*n;
 col+=fire*vec3(.57,.71,1.)*exp(-abs(q.y)*53.)*(.12+l*.4);
 float filament=abs(q.y-.6*(s-.55)-.38*(n-.53));
 float ribbon=exp(-filament*19.)*(.24+.76*l)*n;
 col+=fire*vec3(.66,.83,1.)*(2.4*ribbon+pow(n,3.)*shade*.86);
 col+=heat*vec3(.17,.081,.05)*shade;
 col*=1.-smoothstep(.65,1.5,length(plane))*.64;
 gl_FragColor=vec4(col+(hash(gl_FragCoord.xy)-.5)/255.,1.);
}`

// Screen-facing radial scatter around the four bookkeeping sites.
export const scatterVertex = `
varying vec2 uvDisc;
varying vec3 glow;
void main(){
 vec4 centre=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
 centre.xy+=5.3*position.xy*instanceMatrix[0][0];
 uvDisc=position.xy*5.3;
 glow=instanceColor;
 gl_Position=projectionMatrix*centre;
}`
export const scatterFragment = `
varying vec2 uvDisc;
varying vec3 glow;
void main(){
 float r=length(uvDisc);
 float d=max(r-1.,0.);
 float glowAmount=.38*exp(-2.9*d)+.21*exp(-27.*d);
 gl_FragColor=vec4(glow*glowAmount,1.);
}`

// A fixed 3D stipple changes weight on opposite sides of the formal ledger.
// Each site owns independent samples. There is no point-to-point flight.
export const exchangeVertex = `
uniform vec4 sites[4];
uniform float amount, strength, pixels;
attribute float which;
varying float gain;
void main(){
 int i=int(which);
 vec4 site=sites[i];
 float metal=float(i==0||i==3);
 float weight=mix(amount,1.-amount,metal);
 float rim=length(position);
 float layer=1.+.68*rim*rim;
 vec3 p=site.xyz+position*(site.w*layer);
 vec4 eye=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*eye;
 gl_PointSize=clamp(pixels*(.018+.012*rim)/-eye.z,1.2,6.);
 gain=strength*(.12+.88*weight)*(1.-.75*smoothstep(.83,1.,rim));
}`
export const exchangeFragment = `
varying float gain;
void main(){
 vec2 d=gl_PointCoord-.5;
 gl_FragColor=vec4(.21,.89,1.,gain*exp(-dot(d,d)*17.));
}`
