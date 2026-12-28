// Thin borosilicate in dark-field illumination. The outside, liquid/air
// interface, and polished heel have different optical responses.
import * as T from 'three'
import { transmission } from './transmission.js'

// First sloshing mode on a circular surface, with zero mean displacement
// and a diminishing slope at the wall. Shared by front and rear interfaces.
const meniscus = `
 #if DIFFUSER==2
  uniform vec4 bath;
  float lift(vec2 p){return dot(bath.xy,p)*(1.43-.43*dot(p,p));}
 #endif
`
const vs =
  meniscus +
  `
 varying vec3 P,N,V;
 void main(){
   P=position;
   vec3 norm=normal;
   #if DIFFUSER==2 && PART==2
     P.y+=lift(P.xz);
     vec2 gradient=bath.xy*(1.43-.43*dot(P.xz,P.xz))-.86*P.xz*dot(bath.xy,P.xz);
     norm.xz-=gradient*norm.y;
   #elif DIFFUSER==2 && PART==1
     // The wall terminates exactly on the rising edge of the liquid.
     P.y+=lift(P.xz)*step(0.,P.y);
   #endif
   N=normalMatrix*norm;
   vec4 p=modelViewMatrix*vec4(P,1.);
   V=-p.xyz;
   gl_Position=projectionMatrix*p;
 }`
const fs =
  meniscus +
  `
 varying vec3 P,N,V;
 uniform float radius,level,age,lip,base,backlight,elapsed;
 uniform sampler2D labMap;
 #if DIFFUSER==2
   uniform sampler2D crystalLight;
   float nucleation(){
     // Extinction by newly forming grains drops as the available surface
     // is taken up by larger plates. Settled plates cannot nucleate again.
     float area=bath.z+bath.w;
     return smoothstep(.0,.006,area)*(1.-smoothstep(.018,.166,area));
   }
 #endif
 uniform vec3 hue;
 float bell(float t){return exp(-t*t);}
 float rnd(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
 }
 vec3 env(vec3 r, float lod){
   return textureLod(labMap,vec2(atan(r.z,r.x)/6.283185+.75,asin(clamp(r.y,-1.,1.))/3.14159+.5),lod).rgb;
 }
 void main(){
  vec3 V0=normalize(V);
  vec3 n=normalize(N);
  float d=length(P.xz),side=d/radius;
  float t=atan(P.x,P.z);
  float polish=sin(P.y*37.+.23*sin(t*47.))*.0013+sin(73.*t+P.y*9.)*.003;
  vec3 wobble=.00137*sin(P*137.+P.yzx*83.);
  n=normalize(n+vec3(polish,polish*.5,0.)+wobble);
  float mu=abs(dot(n,V0)),rim=pow(1.-mu,4.);
  vec3 r=reflect(-V0,n);
  float back=gl_FrontFacing?0.:1.;
  vec3 natural=env(r,1.27);
  float tube=smoothstep(.37,.72,r.z)*bell((r.y-.19)*1.15);
  float key=bell((r.x+.68)*36.)+.39*bell((r.x+.74)*29.)+.16*bell((r.x+.66)*5.);
  float edge=(bell((r.x-.817)*38.)+.4*bell((r.x-.85)*15.))*bell((r.y-.39)*2.08);
  vec3 light=natural*.67+tube*(key*vec3(1.86,2.51,2.72)+edge*vec3(1.18,1.35,1.67));
  float heel=1.-smoothstep(.012,.133,P.y-base);
  float surfaceY=level;
  #if DIFFUSER==2
   surfaceY+=lift(P.xz);
  #endif
  float waterline=bell((P.y-surfaceY-.004+.002*sin(9.*t))*185.);
  float inner=smoothstep(.009,.044,level-P.y);
  float caustic=(.18*bell((P.y-base-.054-.015*cos(t*7.+.83))*127.)+
                 .41*bell((P.y-base-.083-.005*sin(t*4.))*377.)+
                  .3*bell((side-.918+.054*sin(3.*t))*45.))*heel;
  float spots=pow(rnd(floor(vec2(t*460.,P.y*711.))),48.)*.037;
  vec3 bright=vec3(.76,.9,1.);
  float alpha; vec3 L;
  #if PART==0
    float F=.026+rim*.65;
    float mouth=1.-smoothstep(.003,.031,abs(P.y-lip));
    float glint=bell((mu-.193)*19.)*.23+bell((mu-.606)*66.)*.074+bell((mu-.277)*59.)*.157;
    float lighting=.07+bell((mu-.51)*6.7)*.63+bell((mu-.78)*43.)*.75+bell((mu-.18)*11.)*.44;
    float lipShine=mouth*(.146+.68*lighting+.083*r.z);
    float line=glint*(.57+.36*cos(2.*P.y))+.19*waterline;
    float energy=dot(light,vec3(.22,.65,.13));
    float weight=smoothstep(.16,.75,energy);
    alpha=.009+.16*rim+F*.33+.085*heel+.07*waterline+.055*weight+.8*caustic+spots;
    L=bright*(caustic+.039*waterline+spots)+light*F*(1.01+.34*heel);
    L+=bright*(lipShine*.94+line*.81);
    alpha+=lipShine+.86*line;
    if(heel>.001){float dull=heel*(1.-smoothstep(.789,.944,side));L*=1.-.95*dull;alpha*=1.-.84*dull;}
    if (back>.5){ L*=.55;alpha*=.58; }
    #if DIFFUSER>0
      // Front and rear glass each reflect a different part of the strip light.
      // The rolled meniscus doubles the reflected waterline near the edge.
      float glancing=1.-smoothstep(.017,.124,mu);
      float band=bell((r.x+.453+.028*P.y+polish)*33.)*smoothstep(.16,.71,r.z);
      float bar=bell((r.x-.744-.035*P.y+polish)*64.)*smoothstep(.07,.52,r.z);
      float blink=bell((P.y-.214)*1.86)+.28*bell((P.y-base-.374)*4.);
      float shine=(band*.25+bar*.47)*blink*(1.-.94*back)*(.26+.74*bell((P.y-.01+.06*cos(t)) * 2.24));
      #if DIFFUSER==1 || DIFFUSER==2
        // A real glass wall picks up the white strip light even in clear
        // liquid. Its reflection breaks across short ripples in the profile.
        float stripX=r.x-.706-.048*P.y;
        float y=P.y-.294;
        float span=.295;
        #if DIFFUSER==2
          stripX+=bath.x*.136+bath.y*.24;
          span+=.153*bath.z+.946*length(bath.xy);
        #else
          span*=.44+.56*smoothstep(.21,.542,age);
        #endif
        float lamp=bell(stripX*23.)*(1.-smoothstep(.34*span,span,abs(y)));
        lamp*=smoothstep(.14,.46,r.z)*(1.-back)*(.37+.63*smoothstep(-.19,.12,n.x));
        float filament=bell((stripX-.044)*89.)*lamp;
        L+=vec3(.966,.978,1.)*(lamp*9.7+filament*3.2);
        alpha+=lamp*1.36+filament*.81;
      #endif
      float contour=bell((mu-.224-.011*P.y)*57.);
      float crest=surfaceY+.006+.016*glancing+.005*cos(5.*t);
      float twins=bell((P.y-crest)*292.)+.46*bell((P.y-crest+.018)*388.);
      float recess=bell((P.y-crest+.011)*143.);
      L+=bright*(shine*2.51+.19*twins+.054*contour);
      alpha+=shine*.87+.28*twins+.45*recess+.25*contour+.43*glancing;
      float oblique=bell((mu-.696-.026*P.y)*19.7)*(.13+.39*bell((P.y-.31)*2.));
      float stripe=bell((mu-.54)*54.)*(.06+.15*smoothstep(-.4,.67,P.y));
      L+=bright*(.43*oblique+.66*stripe+.099*waterline+.39*caustic);
      alpha+=(.21*oblique+.44*stripe+.095*waterline+.17*caustic)*(1.-.6*back);
    #endif
    #if DIFFUSER==3
      // An amber return from below the glass reveals the inner rolled
      // edge without whitening the body of a wet aggregate.
      float lower=bell((P.y-base-.127)*6.53)*(1.-.829*smoothstep(.041,.264,r.y));
      float bevel=bell((P.y-base-.071+.006*sin(t*6.))*103.);
      float lift=lower*(.31+.69*bell((r.x+.28)*1.49))*(1.-.79*back);
      float sediment=smoothstep(.46,.919,elapsed);
      float milk=(.29-.197*sediment)*lift+.19*bevel*(1.-back);
      alpha+=milk;
      L+=mix(vec3(1.27,.883,.539),vec3(1.69,1.78,2.13),bevel)*milk;
    #endif
    L/=max(.073,alpha);
  #elif PART==1
    // Seen through the front wall, the rear half of the water column
    // compresses the reflected light near the two sides of the container.
    float edgeRay=1.-mu;
    float strip=bell((mu-.31)*20.)+.35*bell((mu-.715)*17.);
    float path=1.-sqrt(max(0.,1.-mu*mu));
    float shade=bell((P.y-base-.131)*17.)*.12+.88;
    vec3 blue=vec3(.008,.023,.038)*(.63+strip+edgeRay);
    L=blue+hue*(age*(.19+.71*path)+.14*strip)*shade;
    L+=env(refract(V0,n,.75),3.9)*vec3(.016,.022,.025)+vec3(.02,.04,.06)*strip;
    L+=.043*bright*waterline;
    L*=backlight;alpha=.76+.171*mu-.049*strip;
    #if DIFFUSER>0
      // Graduated light behind the liquid, with a darker flag and a bounced
      // highlight from the curved foot. Vary absorption with the glass chord.
      float x=P.x/radius;
      float u=x+.018*sin(3.*P.y+t)+.052*r.x;
      float gate=.26+.74*bell((P.y-.34+.39*x)*1.95);
      float panel=.3+.52*bell((u+.3)*1.15)+.31*bell((u-.82)*6.);
      panel+=.49*bell((u+.67)*11.)+.18*bell((P.y-base-.145)*13.);
      panel*=1.-.21*bell((u+.42+P.y*.19)*8.)*gate;
      panel*=.78+.29*bell((P.y-base-.33)*1.87);
      float through=clamp(.16+mu*.91,.15,1.);
      vec3 table=env(refract(V0,n,.755),4.0);
      #if DIFFUSER==1
        float filament=u*29.+P.y+sin(3.*P.y+x+age*6.)+sin(5.*P.y-u*4.+age*9.)*.38;
        float layer=1.+(.117*sin(filament)+.058*sin(2.27*filament))*bell(u*1.86)*inner;
        // The original pale, diffuse bath and the concentrated blue bath
        // transmit markedly different fractions of the rear softbox.
        float clear=1.-smoothstep(.208,.498,age);
        vec3 atten=exp(-vec3(5.37,1.01,.351)*max(.04,age)*through*layer);
        vec3 cold=mix(vec3(.18,.38,.36),vec3(.023,.177,.276),smoothstep(.13,.61,age));
        L=L*.47+panel*(atten*vec3(.203,.348,.343)+cold*.262);
        float pass=through*(.7+.3*gate);
        L+=clear*(.55+.45*panel)*vec3(.198,.241,.201)*pass;
        float bent=bell((u+.413+.083*P.y)*16.);
        float line=bell((u-.273-.16*P.y)*23.);
        L+=(.153*bent+.052*line)*bright*gate*(1.-.39*clear);
        L+=(.073+.15*gate)*bright*strip+bright*.29*bell((P.y-base-.114-.013*sin(t*11.))*45.);
      #elif DIFFUSER==3
        // Neutral daylight at short optical paths, yellow light in the
        // central chord. Compaction changes extinction in the lower layer.
        float bleach=smoothstep(.741,1.,elapsed);
        float concentration=smoothstep(.098,.54,elapsed)*(1.-.49*bleach);
        float focus=u+.324*P.y+.021*sin(3.4*P.y-.81);
        float clear=bell((focus+.657)*3.04);
        float veil=smoothstep(.714,.847,elapsed);
        float column=through*concentration*(1.-.906*clear);
        vec3 attenuation=exp(-vec3(.037,.191,3.76)*column);
        L=vec3(.957,1.06,1.096)*(.523+1.073*panel)*attenuation;
        L+=vec3(.178,.168,.152)*concentration*panel;
        L+=vec3(.862,.921,1.273)*clear*(.836+.164*gate-.111*bleach);
        L+=vec3(.98,1.03,1.16)*bell((u-.527)*9.21)*gate;
        L+=vec3(.061,.092,.15)*bell((u-.194)*2.86);
        float amber=bell((P.y-base-.239)*4.9);
        L+=vec3(.751,.519,.047)*concentration*amber;
        float columnShade=bell((focus-.256)*1.81)*(.331+.109*amber);
        L*=.86+.087*gate;
        L*=1.-veil*(columnShade+.23*amber);
        // The amber return from the still-wet bed softens rather than
        // bleaching to white as the column above it clears.
        L+=vec3(.728,.321,.112)*bleach*panel*bleach;
        L+=bright*.17*strip;
        // Fill reflected from the heel into the short, clear paths.
        L+=vec3(.129,.206,.278)*clear*(.91+.25*gate);
        // A long skylight above the rear diffuser is reflected in the
        // inside of the curved vessel when viewed from under its shoulder.
        // Its cool return bypasses the long path in the yellow supernatant.
        float sky=smoothstep(.024,.241,r.y+.76*V0.y)*(1.-smoothstep(.606,.96,r.y));
        float soft=bell((r.x+.19)*.72)*(.79+.21*gate);
        vec3 blueSky=vec3(.097,.572,7.38)*(.827+.132*panel+.154*soft);
        blueSky+=vec3(.362,.42,.21)*bell((u+.43+.051*P.y)*4.38);
        L=mix(L,blueSky,sky*.978);
        L+=bright*(.241*bell((r.y-.326+.046*r.x)*19.)+.42*strip)*sky;
      #else
        // Fine yellow platelets scatter transmitted light. Short-lived
        // streaks follow the return flow, then collect in a warmer lower band.
        float hot=exp(-24.*elapsed);
        float seed=nucleation();
        vec2 q=vec2(.5,.53)+vec2(.414,.437)*(P.xy+vec2(.214,-.147)*P.z);
        vec2 illumination=texture2D(crystalLight,q).rg;
        float load=.53*smoothstep(.027,.485,elapsed)+.99*bath.z;
        float roll=dot(bath.xy,vec2(u,.78))*11.;
        float wash=smoothstep(.49,1.,elapsed);
        float eddy=u*4.3+P.y*5.1+elapsed*8.3+roll;
        float swirl=sin(eddy*1.88+cos(3.7*P.y+2.71*u+elapsed*5.6));
        swirl+=.56*sin(4.6*eddy+1.87*swirl)+.29*cos(eddy*9.3+.45*swirl);
        float diff=load*(.86+.21*swirl)*(1.-.166*wash)+.421*bath.w;
        // A hot clear bath initially admits a wide, moving beam from the
        // back. Fines then scatter its blue component out of the direct path.
        float wave=bell((u-.342+.16*roll+.07*sin(eddy))*8.1);
        vec3 atten=exp(-vec3(.164,.279,2.97)*through*(.186+diff*1.21));
        L=L*.24+panel*atten*vec3(.417,.409,.324);
        L+=(1.036*hot+.126*wave)*atten*vec3(.906,.941,.883);
        // Before the first suspension forms, a rolling surface admits
        // a wide column from the lamp. Fines then cut across its path.
        L+=(.13*wave+1.08*hot)*hot*vec3(.97,.911,.618);
        L*=exp(-.206*seed);
        L+=vec3(.427,.272,.018)*bath.w*bell((P.y-base-.22-.029*swirl)*4.51);
        // Fresh nuclei extinguish the direct beam; face-up plates throw
        // directional golden patches on the far side of the liquid.
        L*=exp(-vec3(.296,.331,.377)*(seed+illumination.r));
        L+=vec3(.44,.313,.052)*illumination.g*illumination.g;
        // The bed first attenuates the same lamp as the falling sheet.
        // As the suspension clears, more light reaches the upper column.
        float bed=smoothstep(.294,.534,bath.w);
        float overlap=bed*smoothstep(.35,.498,bath.z);
        L*=exp(-vec3(.844,1.17,1.36)*(.117*bed+.218*overlap));
        L+=vec3(.053,.036,.006)*bed*panel;
        L+=vec3(.28,.222,.003)*diff*(.34+.66*panel);
        L+=vec3(.268,.207,.007)*bell((P.y-base-.28)*3.59)*(age*2.74+.68*wash);
        // A transient band of suspended plates crosses the return beam.
        // Its motion follows the meniscus and the projected plate density.
        float curtain=smoothstep(.463,.544,bath.w)*smoothstep(.371,.433,bath.z);
        float sheet=curtain*(.76+.45*illumination.r+.134*swirl);
        L*=exp(-vec3(.781,.997,1.263)*sheet);
        L+=vec3(.347,.238,.018)*sheet*illumination.g;
      #endif
      // Lensing at the curved rear wall. A dark caustic sits next to
      // the displaced reflection; the two move in opposite parallax on orbit.
      float ray=asin(clamp(r.x,-1.,1.));
      float bend=ray+.066*P.y+.032*cos(7.*u+P.y*3.);
      float bounce=bell((bend+.904)*28.)+.53*bell((bend-.88)*17.);
      float footband=bell((P.y-base-.17+.024*sin(t*4.))*43.);
      L+=table/(.8+table)*(.118+.204*strip)+bright*(.134*bounce+.144*footband);
      L*=1.-.45*bell((bend+.948)*19.);
      #if DIFFUSER==1
        L+=vec3(.031,.096,.105)*panel*(.75+.29*gate);
      #elif DIFFUSER==2
        L+=vec3(.103,.119,.089)*(.91-age*3.);
        L*=1.-.068*bath.w;
      #endif
      float flag=(.45-.32*gate)*bell((mu-.71)*10.)+.17*bell((mu-.29)*16.);
      #if DIFFUSER==3
        flag*=1.-.827*sky;
      #endif
      L*=1.-flag;
      alpha=.93;
    #endif
  #elif PART==2
    float fresnel=.015+.81*rim;
    float mut=1.-smoothstep(.005,.048,abs(radius-d));
    L=light*(fresnel*.36+.12*mut)+hue*(.095+.33*age)*(.24+mu)
      +bright*(.041+mut*.241*(.71+.37*sin(t*5.)));
    alpha=.117+.37*rim+.31*mut;
    if(back>.5)alpha*=.61;
    #if DIFFUSER>0
      float sky=bell((r.x+.104)*3.93)*bell((r.z+.632)*2.18);
      float sheen=smoothstep(.02,.46,1.-mu)*(.083+.322*sky);
      L+=bright*(.4*sheen+.14*mut)+natural*.09;
      alpha+=sheen*.51;
    #endif
  #else
    float a=bell((side-.875-.045*sin(t*3.4)+.006*sin(24.*t))*36.);
    float b=bell((side-.928-.01*cos(t*11.))*69.);
    float hot=bell((t-1.6)*1.74)+bell((t+1.21)*2.21);
    L=light*.003+vec3(.013,.025,.033)+hue*(.037+.11*age)+
     bright*(a*.26+b*.15)*(.12+1.47*hot+spots);
    L*=.63+.44*side;
    alpha=.76;
    #if DIFFUSER>0
      float bounce=bell((side-.681-.069*sin(t*3.))*36.)*bell((t+.76)*1.73);
      float window=bell((P.x+.26+.125*P.z)*4.2);
      float led=bell((side-.853)*93.)*(.75+.41*sin(t*3.));
      vec3 surface=vec3(.149,.194,.239);
      #if DIFFUSER==2
        surface=vec3(.248,.189,.063)*(.71+age*1.37);
        surface+=vec3(.924,.772,.486)*exp(-24.*elapsed);
        float seed=nucleation();
        float focusBand=bell((P.x+.13-.22*P.z+2.*bath.x)*2.71);
        surface+=vec3(.581,.367,.013)*bath.w*(.294+.67*focusBand);
        surface+=vec3(.23,.192,.073)*focusBand;
        surface*=1.-.32*seed;
      #elif DIFFUSER==3
        surface=vec3(1.53,1.471,1.226);
        surface*=1.11-.28*bell((side-.779)*7.12);
      #endif
      L+=surface*(.51+window*.43)+bright*(.28*led+1.07*bounce);
      alpha=.93;
    #endif
  #endif
  gl_FragColor=vec4(L,clamp(alpha,0.,.984));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
function attach(group, geometry, material, order) {
  const o = new T.Mesh(geometry, material)
  o.renderOrder = order
  group.add(o)
  return o
}
export function darkField(
  root,
  {
    radius = 1,
    level = 0.79,
    top = 1,
    base = -1.04,
    color = 0x2b5874,
    spout = true,
    impact = 0,
    backlight = 1,
    diffusion = 0,
    bath = null,
    crystalLight = null,
  } = {},
) {
  const age = { value: 0 },
    r = radius,
    h = top,
    b = base
  const elapsed = { value: 0 }
  if (diffusion > 0) transmission(root, diffusion, b, r, age)
  const material = (part, side = T.DoubleSide) =>
    new T.ShaderMaterial({
      defines: { PART: part, DIFFUSER: diffusion },
      uniforms: {
        labMap: { value: null },
        backlight: { value: backlight },
        level: { value: level },
        base: { value: base },
        lip: { value: top },
        radius: { value: r },
        age,
        elapsed,
        ...(diffusion === 2 ? { bath: { value: bath }, crystalLight: { value: crystalLight } } : {}),
        hue: { value: new T.Color(color) },
      },
      transparent: true,
      depthWrite: false,
      side,
      forceSinglePass: part === 2,
      vertexShader: vs,
      fragmentShader: fs,
    })
  function revolve(path, part, order, side) {
    return attach(
      root,
      new T.LatheGeometry(
        path.map(([x, y]) => new T.Vector2(x, y)),
        152,
      ),
      material(part, side),
      order,
    )
  }
  const shell = revolve(
    [
      [0.0001, b],
      [r * 0.737, b + 0.002],
      [r * 0.885, b - 0.007],
      [r * 0.934, b - 0.004],
      [r * 0.963, b + 0.004],
      [r * 0.983, b + 0.019],
      [r * 0.997, b + 0.049],
      [r, b + 0.089],
      [r, b + 0.12],
      [r, h - 0.083],
      [r + 0.002, h - 0.034],
      [r + 0.011, h - 0.015],
      [r + 0.026, h - 0.005],
      [r + 0.031, h + 0.006],
      [r + 0.029, h + 0.014],
      [r + 0.021, h + 0.021],
      [r + 0.009, h + 0.021],
      [r - 0.004, h + 0.012],
      [r - 0.011, h - 0.006],
      [r - 0.016, h - 0.045],
    ],
    0,
    7,
  )
  if (spout) {
    const p = shell.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), -p.getX(i)),
        w = Math.exp(-((a - 0.36) ** 2) * 57) * T.MathUtils.smoothstep(p.getY(i), h - 0.083, h - 0.002)
      p.setXYZ(i, p.getX(i) - 0.084 * w, p.getY(i) + 0.019 * w, p.getZ(i) + 0.037 * w)
    }
    shell.geometry.computeVertexNormals()
  }
  const R = r - 0.019
  revolve(
    [
      [0.001, b + 0.043],
      [r * 0.831, b + 0.043],
      [r * 0.917, b + 0.051],
      [R - 0.019, b + 0.067],
      [R, b + 0.096],
    ],
    3,
    -3,
  )
  revolve(
    [
      [R, b + 0.084],
      [R, level + 0.019],
    ],
    1,
    -4,
    T.BackSide,
  )
  const profile = Array.from({ length: 55 }, (_, i) => [((R - 0.019) * i) / 54, level])
  profile.push([R - 0.014, level + 0.006], [R - 0.004, level + 0.015], [R, level + 0.025])
  const water = revolve(profile, 2, 5)
  const pos = water.geometry.attributes.position,
    normal = water.geometry.attributes.normal
  const update = (p, tint) => {
    age.value = tint
    elapsed.value = p
    const t = Math.max(0, p - impact)
    const A = t > 0 ? Math.exp(-13 * t) * 0.024 : 0
    if (A < 0.0001 && water.userData.excited === false) return
    water.userData.excited = A >= 0.0001
    for (let j = 0; j <= 54; j++) {
      const u = profile[j][0]
      const front = u - t * 5.7
      const w = A < 0.0001 ? 0 : A * Math.exp(-front * front * 17)
      const radial = front * 48
      const y = level + w * Math.sin(radial),
        dy = w * (48 * Math.cos(radial) - 34 * front * Math.sin(radial))
      for (let i = j; i < pos.count; i += profile.length) {
        pos.setY(i, y)
        normal.setXYZ(i, (-dy * pos.getX(i)) / Math.max(0.001, u), 1, (-dy * pos.getZ(i)) / Math.max(0.001, u))
      }
    }
    normal.needsUpdate = pos.needsUpdate = true
  }
  return update
}
