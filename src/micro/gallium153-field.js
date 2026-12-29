// Display-referred false colours distinguish order, mobility and a tagged atom.
// The broad reflections are illustrative studio lighting, not thermal emission.
export const gaSky = `
varying vec2 st;
uniform float clock,aspect,melt;
float hash(vec2 p){return fract(sin(dot(p,vec2(17.1248,11.134)))*33758.243);}
float noise(vec2 p){
 vec2 a=floor(p),d=fract(p);
 d=d*d*(3.-2.*d);
 return mix(mix(hash(a),hash(a+vec2(1.,0.)),d.x),
            mix(hash(a+vec2(0.,1.)),hash(a+vec2(1.,1.)),d.x),d.y);
}
void main(){
 vec2 p=st*vec2(max(1.,aspect),max(1.,1./aspect));
 float r=dot(p,p);
 float centre=exp(-r*1.55);
 vec3 cool=vec3(.031,.25,.58);
 vec3 warm=vec3(.70,.275,.084);
 float d=noise(2.79*p+.26*clock);
 float w=noise(3.9*p+.39*(1.8*clock+d));
 float v=noise(7.1*p+2.9*w);

 float filament=(d+w+v)/3.;
 vec3 tint=mix(cool,warm,smoothstep(-.9,1.25,p.x-.42*p.y+2.*melt-1.+(v-.5)*.36));
 vec3 col=vec3(.011,.024,.056)+.036*vec3(.1,.35,.72)*exp(-r*.8);
 col+=tint*centre*(.28+.91*filament);
 col+=.26*centre*vec3(.045,.45,.62)*max(0.,.5*p.y+.5);
 col+=.13*exp(-22.*abs(length(p)-.75-.1*d))*tint*filament;
 vec2 grid=floor(p*55.);
 vec2 local=fract(p*55.)-.5;
 float spark=pow(hash(grid),10.)*pow(.64+.36*sin(9.*clock+hash(grid-6.1)*19.),2.);
 col+=spark*exp(-dot(local,local)*41.)*(.29+.38*tint)*exp(-.68*r);
 col+=.012*(hash(gl_FragCoord.xy)-.5);
 gl_FragColor=vec4(col,1.);
}
`

export const gaAtomVertex = `
attribute vec4 state;
varying vec4 mark;
varying vec3 nrm,eye,centre;
varying float depth;
void main(){
 vec4 world=instanceMatrix*vec4(position,1.);
 vec4 e=modelViewMatrix*world;
 vec3 origin=(modelViewMatrix*vec4(0.,0.,0.,1.)).xyz;
 nrm=normalMatrix*normal;
 eye=-e.xyz;
 centre=instanceMatrix[3].xyz;
 mark=state;
 depth=e.z-origin.z;
 gl_Position=projectionMatrix*e;
}
`
export const gaAtomFragment = `
varying vec3 nrm,eye,centre;
varying vec4 mark;
varying float depth;
float sq(float x){return x*x;}
float gloss(vec3 a,vec3 b,float n){return pow(max(dot(a,normalize(b)),0.),n);}
void main(){
 vec3 n=normalize(nrm),v=normalize(eye),r=reflect(-v,n);
 float fr=pow(1.-max(0.,dot(n,v)),2.45);
 float diffuse=.46+.54*dot(n,vec3(-.42,.76,.48));
 float fill=mix(.45,1.,smoothstep(-4.8,5.6,depth));
 // Two distinct strip lights and a warm kicker, reflected in the metal.
 float u=r.y+.31*r.x+.15*sin(centre.x*.32);
 float rail=exp(-77.*sq(u-.64))*smoothstep(-.25,.3,r.z+.36);
 float low=exp(-27.*sq(r.y+.81+.08*r.x));
 float softbox=smoothstep(.12,.17,r.z)*smoothstep(.67,.72,r.x-.035*centre.y)*smoothstep(.0,.04,.36-abs(r.y));
 float streak=exp(-488.*sq(u-.83))*.57;
 float key=gloss(r,vec3(-.33,.86,.51),4.);
 float reflected=smoothstep(.42,.81,cos(r.x*10.+.08*centre.x)*cos(r.z*7.+.16*centre.z));
 float bounce=reflected*smoothstep(0.,.29,-r.y);
 float slit=exp(-315.*sq(r.x-.82))*(.4+.52*max(r.z,0.));
 float soft=gloss(r,vec3(-.98,.75,.27),11.);
 float glint=gloss(r,vec3(-.53,.49,.23),47.);
 float ambient=exp(-4.*sq(r.y+.42-.31*r.x));
 vec3 liquid=vec3(.99,.542,.219);
 vec3 solid=vec3(.20,.69,.99);
 vec3 tint=mix(liquid,solid,mark.x);
 tint=mix(tint,vec3(.13,1.,.72),mark.y);
 tint=mix(tint,vec3(1.,.89,.32),mark.z);
 vec3 base=mix(vec3(.10,.11,.16),tint*.82,.81);
 vec3 c=base*(.05+.66*diffuse+.13*ambient);
 c+=.085*vec3(.21,.59,1.)*ambient;
 c+=tint*(.032+.037*ambient+.47*fr+.21*low+.20*key+.19*bounce);
 c+=vec3(.85,.93,1.)*(.55*rail+.22*slit+.52*soft+.87*glint+.04*low+.20*fr+.22*softbox+.33*streak);
 c+=tint*(.33*mark.y+.48*mark.z);
 c*=fill*mark.w;
 c+=.34*fr*tint*mark.w*fill;
 gl_FragColor=vec4(c,1.);
}
`
export const gaEdgeVertex = `
attribute vec4 state;
varying vec4 mark;
varying vec3 nrm;
varying float along;
void main(){
  mark=state;
  nrm=normalMatrix*mat3(instanceMatrix)*normal;
  along=position.y;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
}
`
export const gaEdgeFragment = `
varying vec4 mark;
varying vec3 nrm;
varying float along;
void main(){
 float f=pow(abs(normalize(nrm).z),4.);
 vec3 c=mix(vec3(.092,.34,.53),vec3(.33,.94,1.),mark.x);
 c=mix(c,vec3(1.,.94,.50),mark.y);
 c=mix(c,vec3(.12,1.,.75),mark.z);
 gl_FragColor=vec4(mark.w*c*(.65+.44*f+.14*sin(6.28*(along+.24))),1.);
}
`
