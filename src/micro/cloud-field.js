// A full-screen orthographic microscope. Projection, isodensity contours
// and sections use the same field (density in a₀⁻³). No baked sprites.
export const vertexShader = `
varying vec2 vPos;
void main(){
  vPos = position.xy;
  gl_Position = vec4(vPos,0.,1.);
}`

export const fragmentShader = `
varying vec2 vPos;
uniform vec2 halfSize;
uniform mat3 basis;
uniform int orbital, mode;
uniform float threshold, plane, cosPhase;
uniform bool dual, transverse;
const vec3 dark = vec3(0.01961,0.03529,0.07059);
const float tau = 6.28318530718;

// Return [probability density, signed real amplitude up to normalization].
// In the complex superposition the sign channel isn't used.
vec2 field(vec3 p){
  float r=length(p);
  float q=exp(-0.5*r);
  float a=q*q;
  float b=(orbital==1?2.-r:p.y)*q*0.1767766953;
  float u=orbital==0?a:b;
  float prob=orbital==3?0.5*(a*a+b*b)+a*b*cosPhase:u*u;
  return vec2(max(0.,prob)*0.3183098862,u);
}

vec3 glow(float d,float signMix){
  // A bounded photographic response. Hue encodes sign only if requested.
  vec3 edge=mix(vec3(.12,.24,1.),vec3(1.,.15,.08),signMix);
  vec3 core=mix(vec3(.16,1.,.95),vec3(1.,.68,.19),signMix);
  return edge*(1.-exp(-d*5.))*.54 + core*(1.-exp(-d*.95))*.81 +
         vec3(1.,1.,.97)*(1.-exp(-d*.27))*.75;
}

vec3 volume(vec3 base,vec3 ray,float jitter){
  float bound = orbital==0?6.5:17.;
  float depth2 = bound*bound - dot(base,base);
  if(depth2<=0.) return vec3(0.);
  float l=sqrt(depth2);
  float total=0., negative=0.;
  // Quadratic stepping close to the focus for the compact 1s component.
  for(int i=0;i<72;i++){
    float u=(float(i)+jitter)/36.-1.;
    float f=u*(.22+.78*abs(u));
    vec2 v=field(base+ray*(l*f));
    float w=v.x*(.22+1.56*abs(u));
    total+=w;
    if(v.y<0.) negative+=w;
  }
  float exposure=orbital==0 ? 31. : (orbital==1?335.:orbital==2?215.:105.);
  return glow(exposure*total*l/36.,dual?negative/max(total,1e-10):0.);
}

vec3 iso(vec3 base,vec3 ray){
  float bound=orbital==0?6.:15.;
  float d2=bound*bound-dot(base,base);
  if(d2<=0.)return vec3(0.);
  float depth=sqrt(d2);
  float prev=depth,opacity=0.;
  vec3 color=vec3(0.);
  bool inShell=false;
  for(int i=1;i<=96;i++){
    float u=1.-float(i)/48.;
    float t=u*(.29+.71*abs(u))*depth;
    vec3 pos=base+ray*t;
    vec2 s=field(pos);
    if((s.x>=threshold)!=inShell){
      float lo=t,hi=prev;
      for(int j=0;j<7;j++){
        float m=(lo+hi)*.5;
        if((field(base+ray*m).x>=threshold)!=inShell) lo=m;
        else hi=m;
      }
      vec3 hit=base+ray*((lo+hi)*.5);
      vec2 h=vec2(.003,0.);
      vec3 n=normalize(vec3(
        field(hit-h.xyy).x-field(hit+h.xyy).x,
        field(hit-h.yxy).x-field(hit+h.yxy).x,
        field(hit-h.yyx).x-field(hit+h.yyx).x));
      vec3 light=normalize(basis*vec3(-.9,1.2,.65));
      vec3 reflectDir=reflect(-ray,n);
      float sheen=pow(max(0.,dot(reflectDir,light)),29.);
      float grazing=1.-abs(dot(n,ray));
      float rim=pow(grazing,2.2);
      float fresh=field(hit).y;
      vec3 tint=(dual&&fresh<0.)?vec3(1.,.49,.15):vec3(.14,.86,1.);
      float facing=.5+.5*dot(n,light);
      vec3 highlight=(.12+.66*facing*facing)*tint + sheen*.85
        + rim*(.54+1.35*tint) + .27*pow(max(0.,dot(-reflectDir,light)),12.);
      float strength=(inShell?.33:.64)+rim*.30;
      color+=highlight*(1.-opacity)*strength;
      opacity+=strength*(1.-opacity);
      inShell=!inShell;
    }
    prev=t;
  }
  return color;
}

void main(){
  vec2 xy=vPos*halfSize;
  vec3 ray=basis[2], base=basis*vec3(xy,0.);
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec3 rgb=vec3(0.);
  if(mode==1){
    vec3 loc=transverse?vec3(xy.x,plane,-xy.y):vec3(xy.x,xy.y,-plane);
    vec2 s=field(loc);
    float exposure=orbital==0 ? 14. : orbital==1?3200.:orbital==2?670.:178.;
    float d=max(1.e-12,s.x);
    rgb=glow(d*exposure,dual&&s.y<0.?1.:0.);
    // Every decade of the actual density. Fade out the tails and severe aliasing.
    float decade=log(d)/log(10.);
    float stepWidth=max(fwidth(decade),.0001);
    float delta=abs(fract(decade+.5)-.5);
    float line=1.-smoothstep(.2,1.1,delta/stepWidth);
    rgb+=.19*line*smoothstep(-6.5,-4.7,decade)*(1.-smoothstep(.15,.7,stepWidth));
  } else if(mode==2) rgb=iso(base,ray);
  else if(mode==0) rgb=volume(base,ray,.18+.64*jitter);
  // Deliberately display-referred colors. Dither before quantizing.
  gl_FragColor=vec4(dark+rgb+(jitter-.5)/255.,1.);
}`

// Independently sampled locations, projected with the exact same camera.
export const pointVertex = `
attribute float mag;
attribute float flip;
uniform mat3 basis;
uniform vec2 halfSize;
uniform bool dual;
uniform float cosPhase, ratio, size, gain;
uniform int orbital;
uniform bool pointOnly;
varying float opacity, tint;
void main(){
  vec3 p=position*basis;
  gl_Position=vec4(p.xy/halfSize,p.z/90.,1.);
  gl_PointSize=min(60.,ratio*size*(.64+mag*.90));
  opacity=(.35+mag*.65)*gain;
  if(orbital==3&&!pointOnly){
    // Importance weights relative to the equal incoherent mixture.
    float a=exp(-.5*length(position)),b=.1767766953*position.y;
    opacity*=1.+2.*a*b*cosPhase/(a*a+b*b);
  }
  tint=dual?flip:0.;
}`

export const pointFragment = `
varying float opacity, tint;
void main(){
  vec2 xy=(gl_PointCoord-.5)*2.;
  float d=dot(xy,xy);
  if(d>1.)discard;
  vec3 col=mix(vec3(.43,.95,1.),vec3(1.,.66,.29),tint);
  float strength=exp(-d*6.)*.82+exp(-d*1.9)*.18;
  gl_FragColor=vec4(col*strength*opacity,1.);
}`
