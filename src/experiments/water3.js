// Water in a clear crystallising dish. Positions, throw velocities, gravity
// and durations are in exhibition coordinates. They do not specify a real setup.
import * as T from 'three'
import { atomization, wetFootprints } from './atomization.js'
import { fume } from './fume.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { glare, volume, mesh, attach, v, metal, lathe, seed, s, pulse, tau } from './energy.js'

const { sin, cos, sqrt, exp, min, max, pow, abs, hypot } = Math
const clamp = T.MathUtils.clamp
const R = 1.247
const shellShader = `
uniform float tick,hit,thrust,blast,motion;
uniform vec2 landing,source,burstPos;
uniform vec2 wakes[5];
uniform vec4 returns[8];
float sq(float x){return x*x;}
float packets(vec2 q, vec2 from,float age,float speed,float ripple,float amp){
 float d=length(q-from);
 float phase=d-age*speed+.098*age*sin(dot(q,vec2(13.,9.))+5.*age)+.018*age*cos(dot(q,vec2(31.,14.)));
 phase+=blast*min(.05,age*.31)*(.38*sin(dot(q,vec2(7.6,-8.1))+age*17.)+.27*cos(dot(q,vec2(17.,18.8))-age*27.));
 return amp*smoothstep(0.,.025,age)*exp(-max(0.,age)*5.4-12.*sq(phase))*
 (sin(ripple*phase)+.26*cos(phase*ripple*1.7)) / (.95+.96*d);
}
float surface(vec2 q){
 float d=length(q);
 float t=tick-hit;
 float k=tick-.443;
 float m=length(q-source);
 float h=.0011*cos(q.x*11.+tick*7.)*sin(q.y*8.-tick*14.)+.00036*cos(dot(vec2(17.,9.),q)-tick*9.);
 h+=packets(q,landing,t,6.3,30.,.032*thrust);
 h+=packets(q,landing,t,3.8,46.,.017*thrust);
 h+=blast*packets(q,burstPos,k,5.95,24.,.077);
 h+=blast*packets(q,burstPos,k,3.61,39.,.041);
 float fd=length(q-landing);
 h+=.113*thrust*(smoothstep(0.,.018,t)*exp(-sq(fd*8.5)-sq((t-.075)*28.))-.69*exp(-sq(fd*9.)-sq((t-.029)*44.))*smoothstep(0.,.022,t));
 float bd=length(q-burstPos);
 h+=blast*.14*exp(-sq(bd*6.8)-sq((k-.15)*17.))*smoothstep(.031,.1,k);
 h+=blast*.004*exp(-sq((k-.175)*10.))*sin(29.*bd+51.*k+2.75*sin(10.*q.x+3.*q.y))*cos(22.*q.y+6.*q.x+cos(23.*q.x+9.*k));
 h+=motion*(1.-.41*blast)*(.012*exp(-6.*m)*cos(42.*m-125.*tick+.67*sin(13.*q.x-21.*q.y+tick*13.))+.008*exp(-80.*sq(m-.137)));
 for(int i=0;i<5;i++){
    float j=float(i)+1.;
    float l=length(q-wakes[i]);
    h+=motion*(.0047-.00071*j)*cos((l-j*.04)*39.-tick*81.)*exp(-48.*sq(l-.07*j));
 }
 // A reflected wave spreads inwards after the outward crest reaches the glass.
 float reflected=2.494-d-dot(landing,q)/max(.01,d)-t*5.88;
 float echo=2.494-d-dot(burstPos,q)/max(.01,d)-k*5.95;
 h+=.006*exp(-sq(reflected*4.2))*cos(reflected*33.)*smoothstep(.11,.29,t);
 h+=blast*.009*exp(-sq(echo*3.7))*cos(echo*27.)*smoothstep(.09,.24,k);
 if(blast>.5){
   // Damp the long wave before the first large droplet falls
   // back. Its return can be seen across the otherwise quiet water.
   h*=1.-.78*smoothstep(.109,.303,k);
   // The largest three re-entries displace the mesh as well as
   // the normal, forming a dimple, a short jet, then widening rings.
   if(tick>.59){
     for(int i=0;i<3;i++){
       vec4 impact=returns[i];
       float age=tick-impact.z;
       if(age<=0.||age>.19)continue;
       float dist=length(q-impact.xy);
       float wave=dist-age*3.16;
       float depression=-.046*exp(-sq((age-.012)*97.)-sq(dist*19.));
       float rebound=.058*exp(-sq((age-.033)*77.)-sq(dist*33.));
       float ring=.015*cos(54.*wave)*exp(-sq(wave*9.2)-age*9.7);
       h+=(depression+rebound+ring)*smoothstep(0.,.007,age)*impact.w;
     }
   }
   // Tension around the gas film and a secondary lip running into the wake.
   float angle=atan(q.y-source.y,q.x-source.x);
   float toe=.115+.018*sin(5.*angle-62.*tick)+.017*cos(3.*angle+47.*tick);
   float r=m-toe;
   float pocket=-.028*exp(-85.*m*m)+.018*exp(-sq(r*29.));
   float flow=.0067*exp(-4.5*m)*sin(63.*r-162.*tick+.74*sin(angle*3.+22.*tick));
   h=.82*h+motion*(1.-smoothstep(.424,.483,tick))*(pocket+flow);
 }
 return h*(1.-smoothstep(1.133,1.246,d))+.017*exp(-53.*max(0.,1.247-d));
}
`
const vertex = `
 varying vec3 P,N,V;
 varying vec2 uv0;
 void main(){
   vec3 p=position,n=normal;
   uv0=uv;
   #ifdef DISK
     p.y=surface(p.xz);
     float dx=surface(p.xz+vec2(.005,0.))-surface(p.xz-vec2(.005,0.));
     float dz=surface(p.xz+vec2(0.,.005))-surface(p.xz-vec2(0.,.005));
     n=normalize(vec3(-dx,.01,-dz));
   #endif
   #ifdef USE_INSTANCING
     p=(instanceMatrix*vec4(p,1.)).xyz;
     n=normalize(transpose(inverse(mat3(instanceMatrix)))*normal);
   #endif
   vec3 eye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
   N=n;P=p;V=eye-p;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }
`
const fragment = `
 varying vec3 P,N,V;
 varying vec2 uv0;
 uniform vec3 tint,bead;
 uniform float bowl;
 uniform vec4 returns[8];
 uniform sampler2D labMap;
 uniform vec2 source;
 uniform float tick,energy,flash,hit,thrust,motion,blast;
 float sq(float x){return x*x;}
 float softbox(vec3 r,vec3 center,vec2 size){
   vec3 c=normalize(center);
   vec3 u=normalize(cross(vec3(0.,1.,0.),c));
   float z=dot(c,r);
   vec2 d=abs(vec2(dot(u,r),dot(cross(c,u),r)))/max(.001,z)-size;
   return (1.-smoothstep(-.012,.035,max(d.x,d.y)))*step(0.,z);
 }

 // Reflections distinguish a wide window, a narrow rim source and the dark
 // flags between them. Reflected directions depend on the moving surface.
 vec3 studio(vec3 r){
   vec3 light=vec3(.005,.008,.014);
   light+=vec3(.24,.29,.356)*pow(max(0.,dot(r,normalize(vec3(-1.1,.41,-1.1)))),6.);
   float window=softbox(r,vec3(-.31,.40,-1.),vec2(.348,.425));
   light+=vec3(.218,.254,.287)*window*(.15+.85*smoothstep(-.05,.59,r.y));
   light+=vec3(7.,8.2,9.5)*softbox(r,vec3(-.815,.37,-.839),vec2(.029,.655));
   light+=vec3(6.6,7.8,9.56)*softbox(r,vec3(.44,.48,-.82),vec2(.026,.51));
   light+=vec3(3.3,3.78,4.57)*softbox(r,vec3(.964,.02,-.4),vec2(.39,.042));
   light+=vec3(1.6,1.34,1.)*softbox(r,vec3(-.49,.71,.56),vec2(.38,.12));
   light+=vec3(1.94,2.13,2.46)*softbox(r,vec3(.31,-.37,.78),vec2(.18,.03));
   light+=vec3(2.1,2.46,2.6)*softbox(r,vec3(-.93,.18,.39),vec2(.017,.6));
   light+=vec3(3.23,3.63,4.2)*softbox(r,vec3(.88,-.12,.82),vec2(.013,.4));
   vec2 uv=vec2(atan(r.z,r.x)/6.283185+.75,asin(clamp(r.y,-1.,1.))/3.14159+.5);
   vec3 room=textureLod(labMap,uv,1.18).rgb;
   if(blast>.5){
     // Black flags with two narrow rear lights. The water stays dark
     // between highlights even at a grazing angle.
     vec3 edge=vec3(2.43,2.62,2.97)*softbox(r,vec3(-.98,.061,-.39),vec2(.018,.261));
     edge+=vec3(1.74,1.82,1.94)*softbox(r,vec3(.91,.151,-.63),vec2(.012,.231));
     float gloss=1.-smoothstep(.14,.37,r.y);
     light=light*(.329-.218*gloss)+edge;
     return light+min(vec3(2.3),room*.089);
   }
   return .76*light+min(vec3(3.),room*.45);
 }
 float grain(vec2 p){
   vec3 s=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
   s+=dot(s,s.yzx+33.33);
   return fract((s.x+s.y)*s.z);
 }
 float cloud(vec2 p){
   vec2 f=fract(p),c=floor(p); f=f*f*(3.-2.*f);
   return mix(mix(grain(c),grain(c+vec2(1.,0.)),f.x),mix(grain(c+vec2(0.,1.)),grain(c+vec2(1.)),f.x),f.y);
 }
 // A dense, lightly scratched stainless surface beneath the curved dish.
 vec3 steel(vec2 p){
   vec2 u=mat2(.916,-.401,.401,.916)*p;
   float pattern=cloud(u*4.)*.23 +cloud(u*17.)*.118+cloud(u*51.)*.114;
   float stria=mix(grain(floor(u*426.)),cloud(u*vec2(19.,252.)),.586);
   float backlight=smoothstep(-.9,.75,p.y+.28*p.x)*.51;
   float sweep=1.-smoothstep(.1,.61,abs(p.x+.174*p.y-.35));
   return vec3(.048,.055,.064)*(.154+pattern+.365*stria+backlight+sweep*.213);
 }
 void main(){
   vec3 n=normalize(N),eye=normalize(V);
   #ifdef DISK
     // Capillary rings left by the largest droplets that re-enter the dish.
     vec2 slope=vec2(0.);
     for(int i=0;i<8;i++){
       vec4 drop=returns[i];
       float age=tick-drop.z;
       if(age<0.||age>.182)continue;
       vec2 dx=P.xz-drop.xy;
       float d=length(dx);
       float wave=d-2.41*age;
       if(blast>.5&&i<3){
         // A slower, dispersive train follows the first rim.
         float trail=d-age*2.19;
         float jitter=.008*sin(dot(dx,vec2(31.,-17.))+age*43.);
         float slope1=cos(67.*trail+9.*sin(1.72*trail)+jitter*28.);
         slope+=dx/max(.001,d)*drop.w*slope1*.39*exp(-sq(trail*9.)-13.*age)*smoothstep(.0,.019,age);
         continue;
       }
       float slope0=cos(94.*wave)*exp(-206.*wave*wave-16.*age);
       slope+=dx/max(.003,d)*slope0*smoothstep(.0,.019,age)*drop.w;
     }
     if(blast>.5){
       // Glints depend on the high-frequency capillary slope, not an
       // animated colour texture. Two noise scales are advected together.
       vec2 ripple=P.xz*19.+vec2(tick*3.77,-tick*8.4);
       vec2 rip=vec2(cloud(ripple),cloud(ripple.yx+.72))-.5;
       vec2 fine=vec2(cloud(ripple*3.4+rip),cloud(-ripple.yx*2.8+1.1*rip))-.5;
       float r=length(source-P.xz);
       float crestForce=motion*exp(-2.13*r)+flash*exp(-.682*r);
       // The disturbance outruns the slower sheet. Small ripples split
       // each reflected source into glints as the main crest recedes.
       float age=tick-.443;
       float packet=r-4.92*age+.023*rip.y;
       float swell=exp(-sq(packet*4.1))*smoothstep(.0,.049,age);
       slope+=swell*(.118*rip+.063*fine+
              .056*cos(packet*117.+4.9*rip.x)*normalize(P.xz-source+.00001));
       float lip=smoothstep(.91,1.24,length(P.xz));
       float chamfer=lip*(1.-smoothstep(.36,.82,eye.y));
       slope+=(rip+.43*fine)*(.008*lip+.132*crestForce+.023*motion+.069*chamfer*motion);
       slope+=motion*normalize(P.xz-source+.000001)*.068*
            exp(-sq((r-.147)*8.3))*cos(189.*r-132.*tick+8.*rip.x);
     }
     n=normalize(n+vec3(slope.x,0.,slope.y)*(1.-smoothstep(1.1,1.218,length(P.xz))));
   #endif
   if(dot(n,eye)<0.) n=-n;
   float edge=pow(clamp(1.-dot(eye,n),0.,1.),4.8);
   vec3 refl=reflect(-eye,n), trans=refract(-eye,n,.753);
   vec3 incoming=studio(refl);
   vec3 toFire=vec3(source.x,.167,source.y)-P;
   vec3 fireColor=mix(tint,vec3(1.,.84,.77),.52*flash);
   float nearFire=energy/(.082+2.23*dot(toFire,toFire));
   float mirror=dot(refl,normalize(toFire));
   float glint=pow(max(0.,mirror),27.);
   float d=length(P.xz);
   vec3 col;
   float opacity=1.;
   #if defined(DESK)
     float foot=1.-smoothstep(1.15,1.41,d);
     vec2 q=P.xz;
     float dist=length(vec2(q.x-.05,q.y+.1));
     float halo=exp(-sq((d-1.32)*11.));
     float caustic=pow(max(0.,sin(4.*q.x-2.*q.y+sin(17.*q.x+8.*q.y))),1.7);
     float fade=(1.-smoothstep(1.25,2.154,d))*smoothstep(.016,.301,eye.y);
     col=steel(P.xz)*.8*(1.-.84*foot);
     col+=vec3(.158,.17,.19)*(.25*halo+.51*caustic*exp(-sq((dist-1.33)*14.)));
     col+=.071*nearFire*fireColor;
     // Refracted caustic on the work surface under the foot.
     float seam=dist-1.347+.008*sin(39.*q.x+12.*q.y);
     float wash=exp(-sq((q.x-.59)*1.94))*smoothstep(.0,.51,q.y);
     col+=vec3(.72,.751,.813)*wash*(.32*exp(-sq(seam*14.))+.59*exp(-sq(seam*73.)))*(.28+blast);
     col*=.94+.19*cloud(q*vec2(361.,17.));
     if(blast>.5) col*=1.-.66*smoothstep(.134,.232,bead.y)*(1.-smoothstep(-.014,.013,tick-hit))*smoothstep(-.045,-.016,tick-hit);
     opacity=fade;
   #elif defined(DISK)
     vec2 q=P.xz+trans.xz*abs((.332+P.y)/min(-.14,trans.y));
     float dist=length(q);
     float rim=(exp(-72.*abs(dist-1.151))*.98+.47*exp(-113.*abs(dist-1.181)))*(.77+.18*cos(12.*q.x+sin(17.*q.y)));
     vec3 bed=steel(q);
     float mag=clamp(.000011/max(.000002,length(cross(dFdx(vec3(q.x,0.,q.y)),dFdy(vec3(q.x,0.,q.y))))),.05,2.2);
     bed*=.66+.26*mag;
     bed*=.3+.7*(1.-smoothstep(.93,1.27,dist));
     if(blast>.5){
       float tilt=1.-smoothstep(.43,.92,eye.y);
       float scatter=exp(-sq((dist-1.15)*26.));
       rim=mix(rim,.56*scatter+.16*rim,.88*tilt);
     }
     bed+=vec3(.095,.11,.134)*rim;
     float lobe=exp(-sq((q.x-.67)*2.18)-sq((q.y-.89)*4.8));
     bed+=blast*vec3(.126,.131,.125)*lobe*(.39+mag)*(.38+.67*cloud(q*21.));
     if(blast>.5){
       float bar=exp(-sq((abs(q.x)-1.128+.419*sq(q.y))*123.))*exp(-4.92*sq(q.y));
       bed+=vec3(5.62,5.46,5.43)*bar*smoothstep(.431,.914,eye.y);
     }
     float gl=dot(refl,normalize(bead-P));
     float shadow=exp(-sq(length(P.xz-bead.xz)*4.5))*smoothstep(.06,.13,bead.y);
     float R=length(bead-P);
     float delta=pow(max(0.,gl),2.);
     float silhouette=1.-smoothstep(.087,.142,R*sqrt(max(0.,1.-delta)));
     silhouette*=step(.001,gl)*smoothstep(.06,.14,bead.y)*(1.-smoothstep(.07,.13,tick-hit));
     float rLight=pow(max(0.,dot(normalize(cross(eye,refl)+.0001),normalize(vec3(-1.,0.,-.5)))),2.);
     incoming=mix(incoming,vec3(.296,.307,.329)*(.131+.847*rLight),silhouette*.66);
     bed*=1.-.83*smoothstep(.944,.999,gl)-.264*shadow;
     // Along the reflection ray, intersect a line source to obtain a broken
     // specular streak, wider and shorter during the actual flash.
     vec2 rP=source-P.xz;
     float tr=clamp(dot(rP,refl.xz)/max(.05,dot(refl.xz,refl.xz)),0.,1.41);
     float rayH=P.y+refl.y*tr;
     float shaft=exp(-sq(length(rP-tr*refl.xz)/(0.064+.071*flash)))
             *smoothstep(-.015,.065,rayH)*(1.-smoothstep(.15,.54,rayH))*smoothstep(.08,.16,tr);
     if(blast>.5){
       vec2 aligned=rP-tr*refl.xz;
       float bend=rayH*.043*sin(62.*tick+rayH*32.);
       float h=rayH+.025;
       float distanceRay=length(aligned+vec2(bend,.52*bend));
       float distToRoot=length(vec2(distanceRay,(h-.083)*.7));
       float kernel=exp(-sq(distToRoot/(.042+.073*flash)));
       float flare=exp(-sq(distanceRay/(.041+.02*flash)))
             *smoothstep(-.008,.071,h)*(1.-smoothstep(.11,.244+.171*flash,h));
       float intensity=1./(1.+1.5*tr*tr);
       vec3 spec=mix(vec3(1.,.284,.142),vec3(.729,.182,.814),smoothstep(.093,.27,h));
       incoming+=energy*intensity*(spec*(shaft*1.38+flare*2.7)
             +vec3(5.1,2.42,1.31)*kernel+3.96*fireColor*glint*glint);
       // Diffuse underlighting from the travelling contact and the
       // highlight of the overhead strip in disturbed water.
       // Refraction of the softbox through the shallower water
       // close to the foot. The broken strip travels with the
       // displaced bottom intersection, not the screen.
       float tilt=1.-smoothstep(.43,.96,eye.y);
       float lightBand=exp(-sq(1.84*(q.x+.463+.382*q.y)));
       float flux=clamp(dot(n,normalize(vec3(-.423,.918,-.18))),0.,1.);
       bed*=mix(.283+.196*mag,.302+.094*mag,tilt);
       bed+=vec3(.018,.018,.016)*lightBand*tilt*(.12+.88*flux);
       float sideStrip=exp(-sq((dist-1.034)*11.34))*(1.-smoothstep(.35,.692,q.y));
       bed+=vec3(.019,.022,.025)*sideStrip*tilt*(.59+.37*mag);
       // In rough water each small patch samples a cone of the room.
       // The grazing reflection widens across crests as the waves cross.
       float rough=tilt*(.20+.61*motion)*smoothstep(.35,1.,length(rP));
       float arc=smoothstep(1.014,1.216,length(q));
       bed*=1.-.37*rough*arc;
       vec3 lobeSky=textureLod(labMap,vec2(atan(refl.z,refl.x)/6.283185+.75,
                          asin(clamp(refl.y,-1.,1.))/3.14159+.5),3.6).rgb;
       incoming=mix(incoming,min(vec3(.38),lobeSky*.104),.51*rough);
       incoming*=1.-.24*tilt*(1.-flash);
       float lit=pow(max(.0,dot(refl,normalize(vec3(-.36,.62,-.72)))),3.);
       float windowGlint=exp(-sq((refl.x+.162)*1.9)-sq((refl.y-.49)*1.8));
       incoming+=tilt*vec3(.164,.167,.178)*(.41*lit+windowGlint*.57);
       float lobeC=exp(-sq((length(rP)-.052)*5.97));
       bed+=nearFire*lobeC*vec3(.039,.009,.002);
       float choppy=1.-smoothstep(.0,.39,abs(refl.z+.42));
       incoming+=vec3(.121,.134,.157)*choppy*(.24+.76*motion);
     }else incoming+=fireColor*energy*(glint*3.3+shaft*4.6);
     float fr=.019+.81*edge;
     col=bed*(1.-fr)+fr*incoming;
     if(blast>.5){
       // In the calm surface the black flag hides most of the worktop.
       // At impact the advancing meniscus picks up a broad strip light.
       float age=tick-hit;
       float envelope=(1.-smoothstep(.0,.076,age))*smoothstep(-.045,-.016,age);
       float covered=smoothstep(.123,.254,bead.y);
       float headlight=exp(-sq((length(P.xz-source)-.63*bead.y)*2.18));
       col*=1.-.84*envelope*covered;
       float raised=smoothstep(.003,.15,bead.y);
       float lobe=1.-smoothstep(.16,.775,length(P.xz-source));
       float bevel=exp(-sq((refl.z+.01)*3.09)-sq((refl.x+.21)*7.1));
       col+=vec3(.112,.127,.162)*(headlight*(1.-.49*raised)+raised*lobe*.13+.22*bevel)*envelope*(1.-covered);
     }
     col+=fireColor*(.006*nearFire+.047*energy*glint+.011*flash)*(1.-blast*.65);
     col+=vec3(.093,.107,.125)*exp(-112.*abs(d-1.242));
     opacity=.977;
   #elif defined(WALL)
     float y=P.y;
     vec2 grad=normalize(P.xz);
     float a=atan(P.z,P.x);
 
 
     float field=1.-smoothstep(.02,.19,abs(grad.x-.39));
     float striation=cloud(vec2(320.*a,y*12.));
     float upper=1.-smoothstep(0.,.024,abs(y-.15));
     float lower=exp(-175.*abs(y+.354));
     float meniscus=exp(-163.*abs(y+.003));
     float catchlight=.154+.846*pow(.5+.5*cos(4.*a+.22+sin(13.*a)),2.);
     float dirt=grain(floor(vec2(297.*a,y*392.)));
     float edgeLit=upper*(.109+1.12*edge)*catchlight;
     col=vec3(.011,.015,.021)*(.29+.63*striation);
     col+=vec3(.52,.58,.625)*(lower*.69+meniscus*.241+edgeLit*1.831)*catchlight;
     col+=incoming*(.063+.51*edge+.054*field+.17*upper);
     float foot=exp(-abs(y+.311)*88.);
 
     float lines=sin(74.*y+1.8*sin(19.*a))*sin(y*88.+23.*a+cos(47.*a));
     col+=vec3(.33,.352,.391)*max(0.,.44+.62*lines)*foot*(.49+.67*catchlight);
     col+=vec3(.126,.148,.169)*smoothstep(.997,1.,dirt);
     col+=fireColor*(.028*nearFire+.032*energy)*(.48+.62*catchlight);
     if(blast>.5){
       float strip=smoothstep(.47,.84,eye.y)*pow(abs(grad.x),8.);
       col+=vec3(.79,.873,.927)*strip*(3.42*meniscus+6.9*upper+1.4*lower+.827*striation);
       // The rear rectangular light is refracted into a bent strip
       // across the lower front wall. It shears under the passing wave.
       float grazing=(1.-smoothstep(.422,.757,eye.y))*smoothstep(.11,.94,P.z);
       float az=P.x+.073*y+.033*striation;
       float shift=.01*sin(23.*az+tick*18.)*motion;
       float width=.093+.015*sin(5.*az);
       float curve=y+.186-.079*az*az+.014*az+shift;
       float key=(1.-smoothstep(.034,width,abs(curve)))*
                 smoothstep(-.37,.492,az)*(1.-smoothstep(.92,1.13,az));
       col+=vec3(1.184,1.211,1.091)*grazing*key*(.66+.52*striation);
     }
     float intensity=max(col.r,max(col.g,col.b));
     opacity=min(.968,.065+.83*edge+.762*smoothstep(.016,.41,intensity)+.43*upper+.123*meniscus+.286*lower);
   #elif defined(BODY)
     float a=atan(P.z,P.x);
     float y=P.y;
     float phase=16.*a+9.*y-3.*tick;
     float path=sin(7.*a+sin(4.*a+16.*y-8.*tick))*.39+.18*sin(a*14.-3.4*tick);
     float caustic=pow(.5+.5*cos(62.*y+2.7*path+.28*cos(phase)),3.);
     float floorLight=exp(-37.*abs(y+.273));
     float rim=exp(-117.*abs(y+.009));
     float band=smoothstep(-.282,-.253,y)*(1.-smoothstep(-.099+.055*path,-.057+.05*path,y));
     float strip=exp(-sq((P.x-.603+y*.21+.027*path)*2.82))*band;
     float side=pow(max(0.,dot(normalize(P.xz),normalize(vec2(-.86,.57)))),32.);
     col=vec3(.013,.016,.021)*(.88+.438*path+.72*caustic)+incoming*(.018+.28*edge);
     col+=vec3(.62,.71,.79)*(strip*(.305+.285*caustic+.148*sin(11.*a+phase*.27))+.31*side*band+.024*floorLight+.035*rim);
     float pool=smoothstep(-.33,-.22,y)*(1.-smoothstep(-.16,.004,y-.044*path));
     float arc=smoothstep(-.24,.51,P.x)*smoothstep(.07,.67,P.z)*pool;
     col+=blast*vec3(.799,.808,.78)*arc*(.927+.64*caustic+.69*path);
     if(blast>.5){
       float ray=exp(-sq((source.x-P.x+.086*path)*5.93));
       float reflected=exp(-sq((y+.17+.072*path)*8.8));
       float stripLine=y+.172-.069*P.x+.027*path;
       float focus=exp(-sq(stripLine*20.))*smoothstep(.066,.526,P.x)*(1.-smoothstep(.952,1.18,P.x));
       col+=vec3(.559,.586,.548)*focus*(.94+.169*caustic);
       col+=mix(vec3(.986,.227,.115),vec3(.861,.063,.557),smoothstep(-.19,.06,y))*energy*ray*reflected*(.047+.192*caustic);
     }
     col+=fireColor*energy*(.021+.093*max(0.,path+caustic+.387))*exp(-sq((source.x-P.x)*2.71));
     opacity=.794+.2*edge;
   #elif defined(FILM)
     vec2 q=uv0;
     float distortion=sin(q.x*72.+sin(9.*q.y))+sin(161.*q.x+5.*q.y+33.*tick);
     float dist=sin(q.x*198.+1.71*cos(q.y*9.+tick*22.))+sin(q.x*72.+q.y*6.)+.5*sin(q.x*135.+q.y*20.);
     float lace=cloud(vec2(67.*q.x+dist*.26,q.y*6.-tick*14.));
     float rupture=blast*smoothstep(.471,.569,tick);
     if(blast>.5) {
       float uvAngle=q.x*6.283185;
       vec2 fibril=vec2(q.x*45.,q.y*4.7-tick*14.);
       float grain=cloud(fibril+lace*.83);
       float filament=cloud(fibril*vec2(2.4,1.7)+dist*.12+grain);
       float height=.46+.32*grain+.119*sin(uvAngle*11.+.3*dist);
       float pore=grain+.34*filament+.113*lace+.22*rupture;
       if(q.y>height && q.y<.971 && pore>.912+.3*abs(q.y-.74))discard;
       if(q.y>.223&&q.y<.891&&pore>1.12-.24*rupture)discard;
     }else if(q.y>.462&&q.y<.967&&dist+.97*lace+rupture*.72>2.08+2.7*abs(q.y-.78))discard;
     if(q.y>.68&&rupture*lace>.68)discard;
     float lip=smoothstep(.878,.971,q.y);
     vec2 ref=P.xz+trans.xz*abs(P.y/min(-.28,trans.y));
     vec3 below=mix(steel(ref),studio(trans),smoothstep(-.45,.05,trans.y));
     col=mix(below,incoming,.061+.92*edge)+vec3(.007,.009,.013);
     col+=vec3(.31,.36,.435)*(.267*lip+.195*edge+.012*distortion);
     col+=fireColor*(nearFire*.039+.82*energy*glint+flash*.024);
     if(blast>.5){
       // Ridges of the thin sheet catch a long source on one side and
       // transmit the rose light while the opposite side stays clear.
       vec3 profile=studio(normalize(vec3(trans.x,trans.y+.296,trans.z)));
       col+=profile*.251+vec3(.12,.141,.153)*(.42*lace+.83*lip);
       col*=.826+.416*cloud(q*vec2(14.,3.));
     }
     opacity=clamp(.41+.42*edge+.17*lip+.076*distortion+.33*length(incoming),.29,.986);
     if(blast>.5){
       float stripe=exp(-abs(dot(n,normalize(vec3(.87,.218,.66))))*56.);
       float whorl=exp(-abs(dot(n,normalize(vec3(-.51,.8,.2))))*98.);
       float ridge=exp(-abs(dot(n,normalize(vec3(.715,.446,-.61))))*11.);
       float folds=pow(.5+.5*cos(46.*q.x+2.21*distortion+q.y*13.67),2.1);
       float arc=pow(.5+.5*cos(36.*q.y+2.31*distortion),3.);
       col+=vec3(.217,.236,.269)*(.29*folds+.496*ridge+.067*arc)*(.27+.73*q.y);
       col+=vec3(.33,.391,.486)*(stripe*.64+whorl*.82)*(1.14-.53*lace);
       opacity=clamp(opacity+.064+.096*ridge,.1,.984);
     }
   #else
     float rim=pow(1.-abs(dot(eye,n)),2.);
     vec3 through=studio(normalize(mix(trans,-refl,.56)));
     col=vec3(.014,.021,.031)+incoming*.52+through*.57+vec3(.41,.54,.725)*(.336*rim);
     col+=fireColor*min(1.6,nearFire)*(.041+.086*rim);
     float pointLight=max(0.,dot(n,normalize(vec3(-.55,.97,.43))));
     col+=vec3(2.6,3.1,3.55)*pow(pointLight,31.);
     col+=vec3(.93,1.,1.13)*pow(max(0.,dot(n,normalize(vec3(.433,-.799,.51)))),32.);
     opacity=clamp(.52+.28*rim+.54*length(col),.45,1.);
     if(blast>.5){
       float angleFade=pow(abs(dot(eye,n)),3.);
       vec3 softbox=normalize(vec3(-.771,.708,-.172));
       float glimmer=pow(max(0.,dot(refl,softbox)),29.);
       float counter=pow(max(0.,dot(trans,-softbox)),64.);
       col+=vec3(1.22,1.31,1.47)*(glimmer+.69*counter)+.089*rim*studio(-refl);
       opacity=clamp(.16+.51*rim+.77*length(col),.16,.994);
       col+=fireColor*(.031+1.26*glint)*energy*(1.-.37*angleFade);
     }
   #endif
   // The low-light reference has a polished tray and a broad reflection
   // of a light panel in the front wall. A second, orange source lights
   // the far lip only while the flame is present.
   if(bowl>.0){
     float r2=dot(toFire,toFire);
     float warm=energy/(1.+2.6*r2);
     #ifdef DESK
       float cloudy=cloud(vec2(P.x*1.7-P.z*.6,P.z*7.4));
       float windowLight=1.-smoothstep(.57,1.2,P.x+P.z*.19+.18*cloudy);
       col+=steel(P.xz)*(1.87+7.45*windowLight*(.53+.48*cloudy));
       float washout=length(vec2(.92*P.x,P.z-.08));
       opacity=max(opacity,.71*(1.-smoothstep(1.22,2.18,washout+.12*cloudy)));
       col+=vec3(.58,.132,.031)*(warm*.44+.23*flash);
     #elif defined(DISK)
       vec2 st=P.xz-.33*trans.xz;
       float noise=cloud(st*5.)*.48+cloud(st*12.)*.26+cloud(st*41.)*.14;
       col*=.56+.33*noise;
       col+=steel(st)*(.98+.7*noise)*(1.-.42*edge);
       float scatter=pow(max(.0,mirror),7.);
       col+=vec3(1.,.192,.041)*(.075*warm+flash*(.28+.16*noise)+flash*3.62*scatter);
       vec2 caustic=vec2(st.x+.09+.08*noise,st.y-.18);
       col+=vec3(1.,.218,.024)*flash*exp(-sq(length(caustic)*2.4))*(1.31+2.23*noise);
     #elif defined(WALL) || defined(BODY)
       float causticEdge=exp(-abs(P.y+.16)*9.);
       float wallHot=pow(max(0.,dot(normalize(toFire),-n)),4.);
       col+=vec3(.86,.168,.039)*warm*(.12+causticEdge*(.48+.63*wallHot));
       col+=vec3(.96,.87,.7)*smoothstep(-.46,.33,P.x)*smoothstep(.3,.96,P.z)*causticEdge*3.54;
       float sweep=exp(-abs(P.y+.155+.035*sin(P.x*6.1)) * 10.);
       col+=flash*vec3(1.38,.181,.018)*(.69+sweep*1.4)*(1.-.28*edge);
     #endif
   }
   gl_FragColor=vec4(max(vec3(.0),col),opacity);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }
`

function liquid(g, uniforms) {
  uniforms.labMap = { value: null }
  const mat = (kind) => {
    const m = new T.ShaderMaterial({
      defines: { [kind]: 1 },
      uniforms,
      vertexShader: (kind === 'DISK' ? shellShader : '') + vertex,
      fragmentShader: fragment,
      transparent: true,
      depthWrite: kind === 'DISK',
      side: kind === 'DROP' ? T.FrontSide : T.DoubleSide,
    })
    m.forceSinglePass = kind === 'FILM'
    return m
  }
  const plate = mesh(g, new T.PlaneGeometry(4.4, 4.4).rotateX(-Math.PI / 2), mat('DESK'), 0, -0.38)
  plate.renderOrder = -2
  const res = uniforms.blast.value ? 171 : 145
  const disk = new T.PlaneGeometry(2, 2, res, res)
  const a = disk.attributes.position
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i),
      z = -a.getY(i)
    a.setXYZ(i, R * x * sqrt(1 - 0.5 * z * z), 0, R * z * sqrt(1 - 0.5 * x * x))
  }
  const surface = mesh(g, disk, mat('DISK'))
  // The transparent liquid already accounts for the refracted floor,
  // moving reflections and shadowing in its own shader. It still writes
  // depth for spray behind the surface. A second opaque occlusion pass
  // would shade the overlying fire and fog like a tilted solid plane.
  if (uniforms.blast.value) surface.userData.skipLensDepth = true
  surface.renderOrder = 2
  const wall = mat('WALL')
  const glass = lathe(g, wall, [
    [1.098, -0.379],
    [1.154, -0.379],
    [1.196, -0.376],
    [1.226, -0.367],
    [1.259, -0.341],
    [1.271, -0.316],
    [1.275, -0.269],
    [1.275, 0.149],
    [1.267, 0.159],
    [1.258, 0.164],
    [1.247, 0.151],
    [1.246, -0.264],
    [1.239, -0.287],
    [1.22, -0.303],
    [1.182, -0.313],
    [1.096, -0.313],
  ])
  glass.renderOrder = 6
  for (const [r, h, b] of [
    [1.26, 0.156, 0.012],
    [1.177, -0.368, 0.011],
  ]) {
    const rim = mesh(g, new T.TorusGeometry(r, b, 12, 180).rotateX(Math.PI / 2).translate(0, h, 0), wall)
    rim.renderOrder = 6
  }
  lathe(g, mat('BODY'), [
    [0, -0.31],
    [1.174, -0.308],
    [1.208, -0.303],
    [1.239, -0.275],
    [1.244, 0.021],
  ]).renderOrder = 1
  return { film: mat('FILM'), drop: mat('DROP') }
}

// A tensioned annular sheet lofts out of each impact crater. Scallop nodes
// determine both the rim geometry and the launch sites of detached droplets.
function crown(g, material, cap, potent, key) {
  const r = seed(key),
    n = potent ? 19 : 13,
    N = n * 18,
    M = 20
  const geo = new T.PlaneGeometry(1, 1, N, M)
  const crown = mesh(g, geo, material)
  crown.renderOrder = 5
  crown.frustumCulled = false
  const crest = Array.from({ length: N + 1 }, (_, j) => {
    const a = (tau * j) / N
    const x = cos(a),
      z = sin(a)
    const lobe = 0.5 + 0.5 * cos(n * a + 0.679 * sin(7 * a) + 1.3 * cos(4 * a))
    const mod =
      (0.833 + 0.24 * sin(a * 4) + 0.185 * cos(7 * a) + 0.165 * sin(a * 3)) *
      (0.816 + 0.281 * sin(a - 0.788) + 0.121 * cos(a * 3))
    const cap = potent ? 0.69 + 0.22 * cos(3 * a + sin(7 * a)) + 0.331 * sin(5 * a) : 1
    const finger = 0.477 * (0.33 + lobe + 0.21 * pow(lobe, 3)) * mod * cap
    return { x, z, mod, finger, noise: 0.052 * sin(14 * a) + 0.09 * cos(5 * a) + 0.1 * sin(4 * a) }
  })
  const a = geo.attributes.position
  const height = potent ? 0.409 : 0.181
  const here = v(),
    there = v()
  const fingers = []
  for (let i = 0; i < N; i++) {
    if (crest[(i + N - 1) % N].finger < crest[i].finger && crest[(i + 1) % N].finger <= crest[i].finger)
      fingers.push({
        i,
        width: r() * 0.008 + 0.008,
        length: 0.13 + r() * 0.42,
        bend: r() - 0.5,
        delay: r() * 0.206,
      })
  }
  // A continuous curved tube at the free edge with finer jets that
  // constrict, neck and break up into larger end beads.
  const rimGeo = new T.BufferGeometry(),
    sides = 9,
    ringCount = N + 1 + fingers.length * 19
  const P = new T.BufferAttribute(new Float32Array(ringCount * sides * 3), 3)
  const H = new T.BufferAttribute(new Float32Array(ringCount * sides * 3), 3)
  P.setUsage(T.DynamicDrawUsage)
  H.setUsage(T.DynamicDrawUsage)
  rimGeo.setAttribute('position', P)
  rimGeo.setAttribute('normal', H)
  const idx = []
  for (let i = 0; i < ringCount - 1; i++) {
    if (i >= N && (i - N) % 19 === 0) continue
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j,
        b = i * sides + ((j + 1) % sides)
      idx.push(a, b, b + sides, a, b + sides, a + sides)
    }
  }
  rimGeo.setIndex(idx)
  const rim = mesh(g, rimGeo, cap)
  rim.frustumCulled = false
  rim.renderOrder = 16
  const axis = v(),
    xAxis = v(),
    yAxis = v(),
    cross = v()
  const around = Array.from({ length: sides }, (_, j) => [cos((tau * j) / sides), sin((tau * j) / sides)])
  function ring(i, c, radius) {
    for (let j = 0; j < sides; j++) {
      const [a, b] = around[j]
      cross.copy(xAxis).multiplyScalar(a).addScaledVector(yAxis, b)
      H.setXYZ(i * sides + j, cross.x, cross.y, cross.z)
      P.setXYZ(i * sides + j, c.x + radius * cross.x, c.y + radius * cross.y, c.z + radius * cross.z)
    }
  }
  const jet = Array.from({ length: 19 }, () => v())
  return function update(t, at, force) {
    rim.visible = crown.visible = t > 0 && t < 1
    if (!crown.visible) return
    const h = height * force * sin(Math.PI * t) ** 0.844 * (1.45 - 0.91 * t)
    const radius = (0.091 + (potent ? 0.526 : 0.212) * (1 - (1 - t) ** 1.8)) * sqrt(force)
    for (let j = 0; j <= M; j++) {
      const b = 1 - j / M
      for (let i = 0; i <= N; i++) {
        const { x, z, mod, noise, finger } = crest[i]
        const uplift =
          h *
          (b * 0.48 * mod +
            finger * b * b * (0.74 + 0.31 * sin(6 * b + 7 * noise)) +
            0.107 * pow(b, 6) * sin(7 * b + 8 * noise))
        const d =
          radius * (1 + (noise + 0.245 * finger) * b + 0.07 * mod * b * b) +
          (potent
            ? 0.027 * b * sin(13 * z + 19 * x + 3.54 * b - 5.71 * t) +
              0.016 * sin(27.8 * x - 24 * z + 14.13 * b + 9.41 * t) * b
            : 0) +
          0.121 * (b * b - 0.64 * b) +
          0.047 * sin(b * 5 + noise * 4) * b
        let y = uplift - 0.042 * (1 - b)
        if (potent) {
          const phase = 14.17 * x - 17.29 * z + 6.31 * b - 11.87 * t
          const micro =
            sin(phase + 2.78 * cos(11.14 * x + 7.91 * b + 2.67 * t)) + 0.39 * sin(2.23 * phase + 17.58 * z)
          y += h * b * (0.062 * micro - 0.096 * x + 0.063 * z)
        }
        const twist =
          0.049 * b * b * sin(6 * noise + 5 * b + t * 7) +
          (potent ? 0.011 * sin(17.4 * b + 11.21 * x - 13.78 * z + 5.74 * t) * b : 0)
        const xx = at.x + x * d + twist * z,
          zz = at.z + z * d - twist * x
        if (xx * xx + zz * zz > 1.535) y *= 1 - s(xx * xx + zz * zz, 1.53, 2.46)
        a.setXYZ(j * (N + 1) + i, xx, y, zz)
      }
    }
    a.needsUpdate = true
    geo.computeVertexNormals()
    const scale = sin(Math.PI * t) ** 0.82 * sqrt(force) * (potent ? 1 - 0.93 * s(t, 0.38, 0.77) : 0.861)
    for (let i = 0; i <= N; i++) {
      const { x, z, finger } = crest[i]
      here.fromBufferAttribute(a, i)
      axis
        .fromBufferAttribute(a, (i + 1) % N)
        .sub(there.fromBufferAttribute(a, (i + N - 1) % N))
        .normalize()
      xAxis.set(x, 0, z)
      yAxis.crossVectors(axis, xAxis).normalize()
      xAxis.crossVectors(yAxis, axis).normalize()
      const necking = potent
        ? (0.61 + 0.23 * sin(i * 0.434 + t * 15.3) + 0.149 * cos(8 * x + 11 * z - t * 17.4)) *
          (1 - 0.71 * s(t, 0.273, 0.614))
        : 1
      ring(i, here, scale * (0.006 + 0.009 * finger) * necking)
    }
    let index = N + 1
    for (const { i, width, length, bend, delay } of fingers) {
      const { x, z } = crest[i]
      const stage = clamp((t - delay) / 0.84, 0, 1)
      const arc = sin(Math.PI * stage)
      const h = length * scale * arc * (potent ? 0.24 + 0.21 * sin(i) : 0.264)
      const breakUp = s(stage, 0.39, 0.56)
      here.fromBufferAttribute(a, i)
      for (let j = 0; j <= 18; j++) {
        const f = j < 15 ? j / 15 : 1 + (j - 15) * 0.031
        const dist = f * (0.41 + 0.76 * stage) * h
        const curl = f * bend * h * (0.72 + 0.47 * sin(4 * stage + f * 1.87))
        jet[j].set(
          here.x + dist * x + curl * z,
          here.y + h * f * (1.34 - 0.56 * f * stage),
          here.z + dist * z - curl * x,
        )
      }
      for (let j = 0; j <= 18; j++) {
        axis.subVectors(jet[min(18, j + 1)], jet[max(0, j - 1)]).normalize()
        xAxis.set(z, 0, -x)
        yAxis.crossVectors(axis, xAxis).normalize()
        xAxis.crossVectors(yAxis, axis).normalize()
        const f = j / 18
        const bulb = 1.34 * exp(-(((j - 16) / 1.45) ** 2))
        const neck = 1 - breakUp * exp(-(((f - 0.7) / 0.16) ** 2))
        const r = j === 18 ? 0 : width * scale * arc * (bulb + (0.28 + 0.92 * (1 - f)) * neck)
        ring(index++, jet[j], r)
      }
    }
    P.needsUpdate = H.needsUpdate = true
  }
}

function droplets(group, material, heavy, path, returns) {
  const rand = seed(1832),
    tmp = new T.Object3D()
  const batch = (count, res) => {
    const obj = new T.InstancedMesh(
      new T.SphereGeometry(1, res, Math.max(5, Math.round(res * 0.65))),
      material,
      count,
    )
    obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
    obj.renderOrder = 15
    obj.frustumCulled = false
    group.add(obj)
    return obj
  }
  const entries = []
  const add = (type, count) => {
    const violent = type === 'shock',
      mist = type === 'mist',
      wake = type === 'wake'
    for (let j = 0; j < count; j++) {
      const phase = rand() * tau
      const q = phase + 0.064 * cos(13 * phase) + 0.028 * sin(21 * phase),
        rise = rand(),
        a = violent || mist
      const size = mist
        ? 0.00148 + rand() ** 2 * 0.0055
        : wake
          ? 0.00184 + rand() ** 3 * 0.0084
          : 0.0031 + rand() ** 2 * 0.0156
      const spread = (0.22 + 0.75 * rand()) * (a ? 1.81 : wake ? 0.36 : 0.69)
      const h =
        (0.061 + 0.91 * rise ** 2.18) *
        (a ? 1.32 : wake ? 0.078 : 0.336) *
        (0.876 + 0.18 * sin(4 * q) + 0.176 * cos(3 * q))
      const launch = rand() * (a ? 0.049 : wake ? 0.95 : 0.023)
      const duration = (0.28 + 1.06 * sqrt(h)) * (a ? 0.227 : wake ? 0.082 : 0.131)
      const drop = { type, violent, mist, wake, size, launch, h, dirX: cos(q), dirZ: sin(q), spread, duration }
      if ((violent || mist) && j % 5 === 1) {
        // Ligaments leave the raised edge later than the primary spray.
        // Count their return time and position in the surface solution.
        drop.launch += 0.058 + 0.043 * rise
        drop.duration *= 1.21
        drop.spread *= 1.093
        drop.size *= 0.896
      }
      entries.push(drop)
    }
  }
  add('impact', 164)
  add('wake', 382)
  if (heavy) {
    add('shock', 312)
    add('mist', 642)
  }
  // Three strong arrivals in the side view of Potassium metal
  // in water (23.5–24.8 s). Keep their offsets relative to the
  // radius of the moving source, not to screen coordinates.
  const arrivals = heavy
    ? [
        [0.613, -0.524, 0.274, 0.273, 0.022],
        [0.682, -0.772, -0.594, 0.533, 0.025],
        [0.742, -1.23, -0.313, 0.892, 0.027],
      ].map(([time, x, z, h, size], i) => {
        const distance = hypot(x, z)
        const launch = 0.012 + i * 0.006
        return {
          x: x / distance,
          z: z / distance,
          h,
          size,
          launch,
          duration: time - 0.443 - launch,
          spread: distance - 0.104,
          violent: true,
          dirX: 0,
          dirZ: 0,
        }
      })
    : []
  const hits = entries
    .filter((e) => (heavy ? e.violent : !e.wake) && e.spread < 0.915)
    .sort((a, b) => b.size - a.size)
    .slice(0, returns.length - arrivals.length)
  hits.unshift(...arrivals)
  entries.push(...arrivals)
  // Every returning drop carries a small amount of momentum back out
  // of the crater. Couple those secondary arcs to the same eight sites
  // and landing times that drive the capillary ring normals.
  const rebound = heavy
    ? hits.flatMap((drop, i) =>
        Array.from({ length: 13 }, (_, j) => {
          const a = j * 2.39996 + rand() * 0.31
          const top = j === 0
          const h = (0.033 + Math.min(1, drop.h) * 0.129) * (top ? 1 : 0.12 + 0.35 * rand())
          const lateral = top ? 0.011 : 0.036 + 0.103 * rand()
          return {
            i,
            h,
            size: drop.size * (top ? 0.76 : 0.177 + 0.34 * rand()),
            dx: cos(a) * lateral,
            dz: sin(a) * lateral,
            lag: top ? 0.007 : rand() * 0.005,
            duration: 0.019 + 0.186 * sqrt(h),
          }
        }),
      )
    : []
  // Bound the extra instanced capacity by the number of fragments
  // that can eject a smaller pair of satellites on impact.
  const capable = heavy ? entries.filter((e) => e.violent && e.size > 0.008).length : 0
  const marks = heavy ? wetFootprints(group, capable) : null
  const spray = batch(entries.length + rebound.length + 2 * capable, heavy ? 12 : 9)
  const foam = batch(470, 8)
  foam.renderOrder = 4
  const froth = Array.from({ length: 470 }, (_, i) => {
    const a = rand() * tau,
      d = 0.032 + rand() ** 0.8 * 0.139
    return {
      d,
      dx: cos(a),
      dz: sin(a),
      start: rand(),
      rise: 0.033 + rand() * 0.19,
      size: 0.0026 + rand() ** 1.65 * 0.016,
      life: 0.054 + 0.121 * rand(),
    }
  })
  const scratch = v(),
    vertical = v(0, 1, 0),
    velocity = v()
  return (time, hit, thrust, landing, burst, visibleUntil) => {
    if (heavy) {
      const radius = max(0.0001, hypot(burst.x, burst.z))
      const x = burst.x / radius,
        z = burst.z / radius
      for (const e of arrivals) {
        e.dirX = x * e.x - z * e.z
        e.dirZ = z * e.x + x * e.z
      }
    }
    hits.forEach((e, i) => {
      const time0 = (heavy ? 0.443 : hit) + e.launch + e.duration
      const d = (0.104 + e.spread) * (heavy ? 1 : sqrt(thrust))
      const o = heavy ? burst : landing
      const x = o.x + e.dirX * d,
        z = o.z + e.dirZ * d
      returns[i].set(x, z, time0, x * x + z * z < 1.428 ? (i < arrivals.length ? 1.15 : 0.79) : 0)
    })
    let index = 0
    marks?.reset()
    const length = visibleUntil - hit
    for (const e of entries) {
      const a = e.violent || e.mist
      const t0 = a ? 0.443 + e.launch : hit + (e.wake ? e.launch * length : e.launch)
      const life = (time - t0) / e.duration
      if (life <= 0) continue
      // Large drops clearing the rim remain in flight down to the
      // worktop. Derive clearance from the same parabola, including
      // when seeking backwards from the flattened, settled bead.
      let spill = false
      if (e.violent && e.size > 0.008) {
        const along = burst.x * e.dirX + burst.z * e.dirZ
        const reach = sqrt(max(0, along * along + 1.628 - burst.x * burst.x - burst.z * burst.z)) - along
        const crossing = (reach - 0.104) / e.spread
        spill = 4 * crossing * (1 - crossing) * e.h > 0.147
      }
      if (!spill && life >= 1) continue
      const o = a ? burst : e.wake ? path(t0, scratch) : landing
      const impact = a || e.wake ? 1 : thrust
      const dist = (0.104 + life * e.spread) * sqrt(impact)
      const y = 4 * life * (1 - life) * e.h * impact + 0.02
      const x = o.x + dist * e.dirX,
        z = o.z + dist * e.dirZ
      const dropHeight = 1.67 * e.size
      if (spill && y < -0.38 + dropHeight) {
        const fall = 0.5 * (1 + sqrt(1 + (0.4 - dropHeight) / e.h))
        const rest = life - fall
        const drift = 0.044 * (1 - exp(-11 * rest))
        const d = 0.104 + e.spread * fall + drift
        const rx = o.x + d * e.dirX,
          rz = o.z + d * e.dirZ
        if (rx * rx + rz * rz > 4.09) continue
        const t = s(rest, 0, 0.071)
        const spread = 1 + 0.514 * t + 0.356 * t * exp(-8 * rest) * sin(44 * rest)
        const height = (e.size * (1.67 - 0.67 * t)) / (spread * spread)
        marks.add(rx, rz, e.size * spread, e, drift, s(rest, 0, 0.043))
        // Divert a fraction of the rim into two asymmetric satellites.
        // Their momentum follows the in-plane and normal components
        // of the incoming trajectory. Age is absolute even on rewind.
        if (e.size > 0.012 && e.h > 0.135) {
          for (const sign of [-1, 1]) {
            const lift = 0.019 + 0.061 * min(1, e.h) * (1 + 0.35 * sign * e.dirX)
            const phase = rest / (0.123 + 0.571 * sqrt(lift))
            if (phase <= 0 || phase >= 1) continue
            const reach = (0.029 + 0.078 * e.spread) * phase
            const lateral = sign * (0.039 + 0.053 * abs(e.dirZ)) * phase
            const sx = rx + reach * e.dirX - lateral * e.dirZ
            const sz = rz + reach * e.dirZ + lateral * e.dirX
            if (sx * sx + sz * sz > 4.12) continue
            tmp.position.set(sx, -0.377 + 4 * lift * phase * (1 - phase), sz)
            const scale = e.size * (0.208 + 0.134 * abs(e.dirX)) * pulse(phase, 0, 0.085, 0.84, 1)
            tmp.scale.set(scale, scale * (1 + 0.8 * abs(1 - 2 * phase)), scale)
            tmp.rotation.set(0, 0, e.dirX * (2 * phase - 1))
            tmp.updateMatrix()
            spray.setMatrixAt(index++, tmp.matrix)
          }
        }
        tmp.position.set(rx, -0.38 + height * (1 - 0.48 * t), rz)
        tmp.rotation.set(0, -Math.atan2(e.dirZ, e.dirX), 0)
        tmp.scale.set(1.24 * e.size * spread, height, 1.068 * e.size * spread)
        tmp.updateMatrix()
        spray.setMatrixAt(index++, tmp.matrix)
        continue
      }
      if (!spill && y < 0.148 && x * x + z * z > 1.59) continue
      tmp.position.set(x, y, z)
      const aspect = 1 + 0.963 * abs(1 - 2 * life) + 0.534 * (e.mist ? 1 : 0)
      tmp.rotation.set(
        (life < 0.5 ? 1 : -1) * atanFeather(e.dirZ),
        0,
        (life < 0.5 ? -1 : 1) * atanFeather(e.dirX),
      )
      let stretch = aspect
      let cross = 1
      if (heavy) {
        velocity.set(e.dirX * e.spread, 4 * (1 - 2 * life) * e.h * sqrt(impact), e.dirZ * e.spread).normalize()
        tmp.quaternion.setFromUnitVectors(vertical, velocity)
        stretch = 1 + 0.85 * (aspect - 1) + 0.194 * sin(23 * life + e.dirX * 4)
        cross = 1 / sqrt(stretch)
      }
      tmp.scale
        .set(cross, stretch, cross)
        .multiplyScalar(
          e.size * (0.83 + 0.36 * impact) * (spill ? s(life, 0, 0.067) : pulse(life, 0, 0.067, 0.78, 1)),
        )
      tmp.updateMatrix()
      spray.setMatrixAt(index++, tmp.matrix)
    }
    for (const e of rebound) {
      const site = returns[e.i]
      const age = (time - site.z - e.lag) / e.duration
      if (!site.w || age <= 0 || age >= 1) continue
      const parent = hits[e.i]
      const dx = e.dx + 0.031 * parent.dirX,
        dz = e.dz + 0.031 * parent.dirZ
      const x = site.x + dx * age,
        z = site.y + dz * age
      if (x * x + z * z > 1.51) continue
      tmp.position.set(x, 0.007 + 4 * e.h * age * (1 - age), z)
      velocity.set(dx, 4 * e.h * (1 - 2 * age), dz).normalize()
      tmp.quaternion.setFromUnitVectors(vertical, velocity)
      const stretch = 1 + 1.51 * abs(1 - 2 * age)
      tmp.scale
        .set(1 / sqrt(stretch), stretch, 1 / sqrt(stretch))
        .multiplyScalar(e.size * pulse(age, 0, 0.09, 0.87, 1))
      tmp.updateMatrix()
      spray.setMatrixAt(index++, tmp.matrix)
    }
    marks?.finish()
    spray.count = index
    spray.instanceMatrix.needsUpdate = true
    let cursor = 0
    tmp.rotation.set(0, 0, 0)
    for (const f of froth) {
      const t0 = hit + f.start * length
      const age = (time - t0) / f.life
      if (age <= 0 || age >= 1) continue
      const o = path(t0, scratch)
      const d = f.d + age * 0.11
      tmp.position.set(o.x + f.dx * d, 0.008 - (1 - s(age, 0, 0.52)) * f.rise, o.z + f.dz * d)
      tmp.scale.setScalar(f.size * pulse(age, 0, 0.21, 0.71, 1))
      tmp.updateMatrix()
      foam.setMatrixAt(cursor++, tmp.matrix)
    }
    foam.count = cursor
    foam.instanceMatrix.needsUpdate = true
  }
}
function atanFeather(a) {
  return Math.atan2(a * 0.83, 1)
}

function granule(root, k) {
  // Uniformly sample the whole volume so a melted droplet has no memory
  // of the large planar faces of the initially cut chip.
  const geom = k ? new T.SphereGeometry(1, 72, 46) : new RoundedBoxGeometry(0.269, 0.193, 0.216, 14, 0.031)
  const a = geom.attributes.position,
    n = geom.attributes.normal
  const solid = a.array.slice(),
    smooth = n.array.slice()
  const point = v()
  for (let i = 0; i < a.count; i++) {
    point.fromBufferAttribute(a, i)
    if (k) {
      const magnitude = (abs(point.x) ** 6 + abs(point.y) ** 6 + abs(point.z) ** 6) ** (-1 / 6)
      smooth.set(point.toArray(), i * 3)
      point.set(0.12 * point.x * magnitude, 0.097 * point.y * magnitude, 0.099 * point.z * magnitude)
    }
    const { x, y, z } = point
    const warp =
      0.017 * sin(x * 53 + y * 46) * cos(z * 67 + x * 27) +
      0.008 * sin(131 * z - 57 * x) +
      0.009 * sin(72 * x - 54 * y + 136 * z)
    const bevel = 0.039 * max(0, (x - 1.84 * y - z) * 3.2)
    const factor = 1 + 0.045 * sin(19 * x + 13 * z) + 0.05 * cos(25 * y + 12 * x)
    point.set(
      (x + 0.267 * y + 0.094 * z) * factor + warp * 0.264 - bevel,
      y + warp * 0.47 - 0.183 * x + bevel,
      z + warp * 0.397 + y * 0.177 - 0.064 * x + bevel,
    )
    a.setXYZ(i, ...point)
    solid.set(point.toArray(), i * 3)
    point.normalize()
    if (!k) smooth.set(point.toArray(), i * 3)
  }
  const material = metal(0xbac3ce, 0.281, 0.887)
  material.onBeforeCompile = (sh) => {
    sh.fragmentShader =
      'varying vec3 chip;\n' +
      sh.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `
     #include <roughnessmap_fragment>
     float tarnish=.5+.28*sin(62.*chip.y+18.*chip.z)+.21*cos(86.*chip.x-24.*chip.z);
     float scrape=.5+.5*sin(946.*chip.x-479.*chip.z+2.6*sin(47.*chip.x+51.*chip.y));
     float rind=smoothstep(.27,.76,tarnish+.23*sin(37.*chip.y)+.091*cos(51.*chip.z+79.*chip.x));
     float score=.5+.5*sin(47.*chip.x-61.*chip.y+19.*chip.z+1.1*cos(62.*chip.y+81.*chip.z));
     diffuseColor.rgb*=mix(vec3(1.),vec3(.42,.41,.378),rind)*(.744+.247*scrape+.182*score);
 
     roughnessFactor*=.471+1.17*rind+.09*score;
   `,
      )
    sh.vertexShader =
      'varying vec3 chip;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nchip=position;')
  }
  const object = mesh(root, geom, material)
  let prior = -1
  const deform = (m, amount, burn) => {
    object.visible = amount > 0.001
    if (!object.visible) return
    object.scale.setScalar(amount * (1 - (k ? 0.46 : 0.36) * m - 0.146 * min(1, burn)))
    if (prior !== m) {
      for (let i = 0; i < a.array.length; i++) a.array[i] = (1 - m) * solid[i] + m * 0.089 * smooth[i]
      a.needsUpdate = true
      geom.computeVertexNormals()
      for (let i = 0; i < n.array.length; i++) n.array[i] = n.array[i] * (1 - m) + m * smooth[i]
      prior = m
    }
    material.roughness = 0.326 - 0.212 * m
    material.emissive.set(k ? 0xf0601e : 0xff862d).multiplyScalar(burn * (k ? 0.237 : 1.237))
  }
  return { object, deform }
}

// The flame near a moving bead has a short luminous foot, a moving, wrinkled
// reaction sheet and translucent tails. Use the real trail to lean it downwind.
function wakeFlame(root, k) {
  const fn = volume(root, '#f94a0e', '#fffccd')
  const o = root.children.at(-1)
  const m = o.material
  m.uniforms.shear = { value: new T.Vector2() }
  m.uniforms.alkali = { value: k ? 1 : 0 }
  m.fragmentShader = `
  varying vec3 ray,eye;
  uniform highp sampler3D field;
  uniform float clock,power,age,alkali;
  uniform vec2 shear;
  void main(){
   bool inside=all(lessThan(abs(eye),vec3(1.)));
   if(inside==gl_FrontFacing)discard;
   vec3 dir=normalize(ray);
   vec3 l=(-1.-eye)/dir,h=(1.-eye)/dir,ln=min(l,h),hn=max(l,h);
   float start=max(0.,max(max(ln.x,ln.y),ln.z)),end=min(min(hn.x,hn.y),hn.z);
   float ds=(end-start)/44.;
   float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
   vec3 p=eye+dir*(start+noise*ds);
   vec3 sum=vec3(.0);
   vec3 glow=vec3(.0);
   for(int i=0;i<44;i++){
      float f=clamp(p.y*.5+.5,0.,1.);
      vec3 w=p;
      w.xz-=clamp(shear*pow(f,mix(1.25,1.84,alkali)),-.64,.64);
      w.xz+=vec2(.28*sin(clock*1.81+6.*f),.22*cos(clock*2.31-7.*f))*f;
      vec3 q=w*vec3(.243,.19,.269)-vec3(.046,.318,.031)*clock;
      vec4 a=texture(field,q*.662)-.5;
      vec4 b=texture(field,q+.124*a.xzy)-.5;
      vec4 c=texture(field,2.7*q+.07*b.xwy)-.5;
      float detail=dot(b,vec4(.41,.241,.074,.03))+.12*a.z+.169*c.x+.087*c.y;
      float r=length(w.xz+f*.48*a.xz);
      float width=(.443+.109*age)*(.968-.88*f)*smoothstep(.001,.122,f);
      float edge=r-width+.026+detail*(.397+1.432*f);
      if(alkali>.5){
        float wiggle=.91+.61*a.y;
        float roll=atan(w.z,w.x)+clock*.81+f*4.;
        // Vapour issues from the trailing edge of the moving bead.
        // The thin foot of the flame follows the wake, then tears
        // into two or three short tongues above the water.
        float base=smoothstep(.02,.15,f)*(1.-smoothstep(.16,.48,f));
        float lee=dot(shear,w.xz);
        edge+=base*(.069*sin(7.*roll+3.8*b.z)-.41*lee);
        edge+=.14*f*max(.0,sin(roll*2.-7.*f+3.4*a.z));
        edge+=.07*sin(roll*2.)+.041*cos(5.*roll)+(.17*wiggle+.1)*c.z;
        float lick=sin(roll*3.-7.6*f-1.6*clock);
        edge+=.059-.047*f+.144*f*lick+.095*f*c.y;
      }
      float fade=(1.-smoothstep(.71,1.,f))*(1.-smoothstep(.69,.98,length(p.xz)))*smoothstep(.003,.054,f);
      float sheet=exp(-abs(edge)*33.);
      float core=smoothstep(.014,.28,-edge)*exp(-5.4*max(0.,f-.241));
      float uv=exp(-abs(edge)*10.)*smoothstep(.019,.2,f);
      vec3 halo=mix(vec3(1.,.281,.008),vec3(.461,.098,.527),alkali);
      vec3 mid=mix(vec3(1.,.475,.012),vec3(1.,.395,.061),alkali);
      float mixColor=clamp(.25+3.1*detail+.29*a.y-.28*f+.128*sin(clock*2.2),.0,1.);
      sum+=ds*fade*(core*mix(vec3(1.16,.769,.282),vec3(2.41,.823,.134),alkali)*2.53+sheet*mix(halo,mid,mixColor)*1.394+halo*.42*uv);
      glow+=ds*fade*exp(-3.24*r)*exp(-3.56*f)*halo;
      if(alkali>.5){
        float lilac=exp(-abs(edge-.038-.046*a.x)*38.);
        float fork=exp(-abs(edge+.036+.091*b.y)*51.)*smoothstep(.18,.67,f);
        sum+=ds*fade*fork*mix(vec3(1.,.412,.124),vec3(.864,.231,1.03),smoothstep(.37,.79,f))*(1.61+1.71*b.x);
        float white=exp(-r*r*22.)*exp(-pow(abs(f-.222)*6.74,2.));
        float root=exp(-abs(edge+.032+.04*c.x)*43.)*exp(-pow(abs(f-.146)*8.93,2.));
        sum+=ds*fade*root*vec3(2.73,.977,.163);
        float band=exp(-abs(edge+.051+.076*b.x)*66.);
        sum+=ds*fade*(lilac*vec3(.621,.186,1.)*(.36+1.37*f)
              +band*mix(vec3(1.,.217,.044),vec3(.79,.218,.663),smoothstep(.16,.46,f))*1.54
              +white*vec3(4.59,2.795,1.18));
      }
      p+=ds*dir;
   }
   vec3 rad=1.647*power*(sum+.319*glow);
   if(alkali>.5)rad*=vec3(1.14,.969,.602);
   vec3 mapped=1.-exp(-rad);
   mapped+=pow(max(vec3(0.),rad-.762),vec3(.73))*.193;
   gl_FragColor=vec4(mapped,1.);
  }`
  return (t, q, f, lean) => {
    const flutter = 0.76 + 0.163 * sin(114 * t) + 0.145 * sin(196 * t + 1.1) + 0.128 * cos(45 * t)
    const h = (k ? 0.238 : 0.391) * (0.68 + f * 0.913) * flutter
    const r = (k ? 0.198 : 0.315) * (0.7 + 0.43 * f)
    m.uniforms.shear.value.set(lean.x, lean.z).multiplyScalar(k ? 1.26 : 2.57)
    fn((k ? 16.47 : 8.25) * t, 1.084 * f, q.x, q.y + 0.72 * h, q.z, r * 1.26, h, r * 1.26, f)
  }
}

// Store a vertical profile of past positions. At any point in the plume,
// smoke that was released earlier rises above fresh vapour. Normal blending
// approximates extinction of the background through the wisps.
function trailSmoke(g, k, path, transform) {
  const fn = volume(g, '#aab2bd', '#d9dfea', 2)
  const obj = g.children.at(-1),
    m = obj.material
  obj.renderOrder = 11
  m.blending = T.NormalBlending
  const plume = Array.from({ length: 13 }, () => new T.Vector4())
  const center = v()
  m.uniforms.trace = { value: plume }
  m.uniforms.fog = { value: new T.Vector4() }
  m.uniforms.tone = { value: k ? v(0.98, 0.418, 0.269) : v(0.976, 0.622, 0.162) }
  m.uniforms.origin = { value: v() }
  m.uniforms.blast = { value: 0 }
  m.uniforms.tiltK = { value: k ? 1 : 0 }
  m.fragmentShader = `
   varying vec3 ray,eye;
   uniform highp sampler3D field;
   uniform vec4 trace[13],fog;
   uniform vec3 tone,origin;
   uniform float clock,power,age,blast,tiltK;
   void main(){
    bool inside=all(lessThan(abs(eye),vec3(1.)));
    if(inside==gl_FrontFacing)discard;
    vec3 dir=normalize(ray),l=(-1.-eye)/dir,h=(1.-eye)/dir,ln=min(l,h),hn=max(l,h);
    float start=max(0.,max(max(ln.x,ln.y),ln.z)),end=min(min(hn.x,hn.y),hn.z);
    float ds=(end-start)/48.;
    float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
    vec3 p=eye+dir*(start+noise*ds);
    vec3 sum=vec3(.0);
    float alpha=0.;
    for(int i=0;i<48;i++){
      vec3 w=p*vec3(1.521,1.135,1.521);
      float altitude=w.y+fog.x+tiltK*.43*clamp(w.z,-1.21,1.21);
      float f=clamp(altitude*.575,0.,.999);
      float j=f*11.99;
      vec4 axis=mix(trace[int(j)],trace[int(j)+1],fract(j));
      vec2 p0=w.xz-axis.xz;
      // Low, rolling aerosol layer. Its emitting centre lags behind the
      // moving bead. At the rim it spills down and curls into the room.
      float r=length(w.xz+vec2(.097,0.));
      float rim=smoothstep(1.02,1.35,r);
      float height=altitude+rim*.286;
      bool film=fog.y>.001&&height>-.12&&height<.83&&r<1.50;
      if((length(p0)<axis.w+.63 && axis.y>.001)||film){
        vec3 q=w*vec3(.388,.254,.352)-clock*vec3(.042,.161,.02);
        vec4 a=texture(field,.742*q)-.5;
        vec4 b=texture(field,q*1.21+.192*a.yzx)-.5;
        vec4 u=texture(field,q*2.28+.136*b.xzy+.154*a.yxz)-.5;
        float scatter=dot(b,vec4(.384,.223,.09,.032))+.175*a.y+.142*u.x+.051*u.y;
        vec2 ridge=p0+(.153+.421*f)*a.zx+(.11+.196*f)*b.zy;
        float d=length(ridge)+scatter*(.493+.88*f);
        float shell=exp(-abs(d-axis.w*.667)*49.);
        float rho=axis.y*(smoothstep(-.021,axis.w*.686,axis.w-d)*(.412+scatter+.317*b.y)+.396*shell);
        rho*=smoothstep(.0,.056,f)*(1.-smoothstep(.62,.994,f))*(1.-smoothstep(.72,.984,length(p.xz)));
        if(film){
          float lag=length(w.xz-trace[2].xz);
          float spread=lag-.22-fog.z*1.42+.41*a.y+.33*b.x;
          float eddy=height+.148*a.y+.096*b.x+.036*u.y;
          float blanket=exp(-pow(abs((eddy-.137)/(.128+.127*fog.z)),2.));
          float edge=smoothstep(-.104,.041,height)*(1.-smoothstep(1.17,1.5,r));
          float fold=exp(-abs(eddy-.22-.146*a.x-.071*b.z)*27.);
          float drift=1.-smoothstep(-.21,.287,spread);
          rho+=fog.y*drift*edge*(.94*blanket+.68*fold)*(.92+.79*a.z-.39*u.x);
        }
        if(tiltK>.5){
          vec4 c=texture(field,q*5.31+.091*b.yzx+.11*u.xzy)-.5;
          float lag=length(w.xz-trace[2].xz);
          float drape=smoothstep(.025,.113,height)*(1.-smoothstep(.344,.993,height));
          float roll=atan(p0.y,p0.x+.001)+4.*length(p0)+.741*clock;
          float wisp=height-.168+.128*sin(roll)+.05*b.z+.16*a.z+.035*c.y;
          float fiber=exp(-abs(wisp)*55.);
          float veil=exp(-abs(d-.089+.08*u.y+.021*c.z)*45.);
          rho*=.79+.42*smoothstep(-.12,.19,scatter+.3*u.z+.164*c.x);
          rho+=(.713*fiber+.73*veil)*drape*(1.-smoothstep(.08,.7,lag))*.82*axis.y;
          rho*=.79+.53*clamp(length(p0)*3.,0.,1.);
          float turbulentShell=length(p0)-axis.w+.073*c.x+.17*b.z+.35*a.z;
          rho+=.51*axis.y*exp(-abs(turbulentShell)*29.3)*drape;
          rho*=1.-smoothstep(.89,.987,max(max(abs(p.x),abs(p.y)),abs(p.z)));
        }
        float extinction=1.-exp(-ds*max(0.,rho)*power);
        float frontLight=clamp(.751+.65*a.z-.496*b.x+.224*u.z-.19*alpha,.212,1.);
        float d2=dot(w-origin,w-origin);
        vec3 lighting=vec3(.83,.879,.958)*frontLight;
        lighting+=tone*(.324*age+.389*blast)/(.142+5.1*d2)*(1.-.44*tiltK);
        if(tiltK>.5)lighting+=vec3(.721,.723,.673)*(.27*age+.316*blast)*exp(-9.*d2);
        sum+=(1.-alpha)*lighting*extinction;
        alpha+=(1.-alpha)*extinction;
      }
      p+=dir*ds;
    }
    gl_FragColor=vec4(sum/max(.0001,alpha),alpha);
   }`
  const scratch = v(),
    o = v()
  return (p, impact, warm, light, flash, point) => {
    const end = k ? 0.45 : 0.799
    const rise = s(p, impact, 0.84)
    const drift = s(p, end, 0.977)
    const x = 0.037 + 0.161 * drift,
      y = 0.424 + 0.412 * drift
    for (let i = 0; i < 13; i++) {
      const f = i / 12
      const a = p - f * 0.184 - 0.003
      transform(path(clamp(a, impact, end), scratch), center)
      const age = clamp(a - end, 0, 0.55)
      const visible =
        s(a, impact - 0.067, impact + 0.037) *
        (1 - s(a, end + 0.026, end + 0.29)) *
        (1 - s(p, 0.84, 1)) *
        (k
          ? 0.981 +
            0.73 * pulse(a, impact + 0.063, 0.25, 0.318, 0.403) +
            0.53 * pulse(a, 0.437, 0.492, 0.661, 0.691)
          : 1)
      const wide = k ? s(a, 0.423, 0.495) : s(a, impact, 0.313) * 0.265
      const bend = 0.122 * f + 0.063 * rise
      plume[i].set(
        center.x - x + f * (0.075 + 0.43 * rise) + 0.296 * drift + bend * sin(9 * f - p * 12.1),
        visible * (0.71 + 0.28 * sin(11 * f - p * 15.43) + 0.77 * wide),
        center.z + 0.078 * cos(13 * f - p * 10.4) + f * 0.219,
        0.127 + 0.24 * f + 0.302 * wide + 0.114 * rise + 0.23 * age,
      )
    }
    m.uniforms.origin.value.copy(point).sub(o.set(x, y, 0))
    m.uniforms.blast.value = flash
    const base = k ? -0.239 : -0.342
    const rolling = k
      ? 0.304 * pulse(p, 0.386, 0.498, 0.596, 0.893) + 0.213 * pulse(p, impact + 0.018, 0.226, 0.342, 0.448)
      : 0.916 * pulse(p, impact, 0.262, 0.643, 0.911)
    m.uniforms.fog.value.set(y - base + 0.05 * (1 - drift), rolling, s(p, impact, k ? 0.661 : 0.52), 0)
    fn(
      k ? 16.4 * p + 8.72 * s(p, impact, 0.471) : 5.47 * p,
      warm * (k ? 3.41 : 4.791),
      x,
      y,
      0,
      1.521,
      1.135,
      1.521,
      light,
    )
  }
}

// Minute incandescent ejecta. Form bright short shutter streaks near the
// moving reaction, sparingly, instead of lighting up every airborne droplet.
function emberTrails(root, k, path, transform) {
  const rand = seed(k ? 315 : 117)
  const N = k ? 26 : 27
  const events = []
  const times = k
    ? [0.362, 0.372, 0.425, 0.432, 0.438, 0.445, 0.446, 0.454]
    : [0.411, 0.517, 0.57, 0.592, 0.641, 0.677]
  for (let i = 0; i < N; i++) {
    const a = rand() * tau
    const t = times[i % times.length] + 0.008 * rand()
    const high = k && t > 0.431
    const dist = (0.23 + 0.68 * rand()) * (high ? 1.073 : 0.62)
    const rise = (0.076 + 0.63 * rand() ** 2) * (high ? 1 : 0.635)
    events.push({
      t,
      dist,
      rise,
      x: cos(a),
      z: sin(a),
      life: 0.032 + 0.096 * rand(),
      size: (0.0015 + rand() * 0.0036) * (k ? 0.58 : 1),
    })
  }
  const geo = new T.InstancedBufferGeometry()
  const rect = new T.PlaneGeometry(1, 1)
  geo.index = rect.index
  geo.setAttribute('position', rect.attributes.position)
  const start = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4)
  const end = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4)
  geo.setAttribute('tail', start)
  geo.setAttribute('tip', end)
  const m = new T.ShaderMaterial({
    vertexShader: `attribute vec4 tail,tip;varying vec2 q;varying float lum;
      void main(){
       vec3 a=(modelViewMatrix*vec4(tail.xyz,1.)).xyz;
       vec3 b=(modelViewMatrix*vec4(tip.xyz,1.)).xyz;
       vec2 n=normalize(vec2(a.y-b.y,b.x-a.x)+.00001);
       q=position.xy*2.;
       lum=tip.w;
       vec3 base=mix(a,b,position.x+.5);
       base.xy+=n*q.y*tail.w;
       gl_Position=projectionMatrix*vec4(base,1.);
      }`,
    fragmentShader: `varying vec2 q;varying float lum;
      void main(){
        float core=exp(-abs(q.y)*4.)*(1.-smoothstep(.79,1.,abs(q.x)));
        gl_FragColor=vec4(vec3(2.28,1.056,.221)*core,lum*(.78+.22*q.x));
      }`,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  if (k)
    m.fragmentShader = `varying vec2 q;varying float lum;
    void main(){
      float taper=1.-smoothstep(.0,1.,abs(q.x));
      float shape=exp(-abs(q.y)*5.1/(.21+taper))*smoothstep(-1.,.48,q.x)*(1.-smoothstep(.44,1.,q.x));
      gl_FragColor=vec4(vec3(1.785,1.21,.916)*shape,lum*.72);
    }`
  const streaks = mesh(root, geo, m)
  streaks.renderOrder = 17
  streaks.frustumCulled = false
  const tmp = v(),
    pos = v()
  return (p) => {
    let count = 0
    for (const e of events) {
      const life = (p - e.t) / e.life
      if (life <= 0 || life > 1) continue
      transform(path(e.t, tmp), pos)
      const a = max(0, life - (k ? 0.062 : 0.105)),
        b = life
      start.setXYZW(
        count,
        pos.x + e.x * a * e.dist,
        pos.y + 0.075 + 4 * a * (1 - a) * e.rise,
        pos.z + e.z * a * e.dist,
        e.size * 3.21,
      )
      end.setXYZW(
        count,
        pos.x + e.x * b * e.dist,
        pos.y + 0.075 + 4 * b * (1 - b) * e.rise,
        pos.z + e.z * b * e.dist,
        pulse(life, 0.0, 0.041, 0.59, 0.988),
      )
      count++
    }
    geo.instanceCount = count
    start.needsUpdate = end.needsUpdate = true
  }
}

function combustion(root, k, path, transform) {
  const fire = wakeFlame(root, k)
  const sparks = emberTrails(root, k, path, transform)
  const smoke = trailSmoke(root, k, path, transform)
  const veil = k ? fume(root, path, transform) : null
  const shock = k ? volume(root, '#fa7797', '#fff2de', 1) : null
  const folds = k
    ? Array.from({ length: 4 }, (_, i) =>
        volume(root, i % 2 ? '#cc568e' : '#8534fa', i % 2 ? '#ffd0cf' : '#ff86fb', 1),
      )
    : []
  const glare1 = glare(root, k ? '#ffedda' : '#ffe048', 0.618, 0.026)
  const glare2 = glare(root, k ? '#ff7938' : '#ff7d09', 1.347, 0.021)
  const flashLight = glare(root, '#ffebeb', 3.21, 0.14)
  const lamp = attach(root, new T.PointLight(k ? 0xff9868 : 0xffb027, 0, 3, 1.92))
  const lean = v(),
    scratch = v()
  return (p, point, warm, burn, flash, impact, bowl) => {
    const { x, y, z } = point
    const pulse = burn * (0.84 + 0.117 * cos(169 * p) + 0.126 * sin(191 * p))
    transform(path(max(impact, p - 0.032), scratch), lean).sub(point)
    fire(p, point, pulse, lean)
    sparks(bowl ? 0 : p)
    if (k) {
      const age = 0.29 * s(p, 0.445, 0.454) + 0.71 * s(p, 0.449, 0.529)
      const radius = 0.123 + 0.364 * age
      const up = y + 0.084 + 0.322 * age
      // Turbulent fronts advect with the last surface velocity.
      shock(
        5.63 * p + 1.21 * age,
        flash * 0.731,
        x + 0.36 * lean.x * age,
        up,
        z + 0.36 * lean.z * age,
        radius * 1.24,
        radius * 0.926,
        radius * 1.08,
        age,
      )
      folds.forEach((fn, i) => {
        const q = i * 2.399 + 0.51 * age
        const r = (0.081 + 0.379 * age) * (0.914 + 0.217 * sin(3 * q + age))
        fn(
          4.93 * p + i + age * (1.51 + 0.48 * cos(q)),
          flash * (0.546 - 0.349 * age),
          x + r * cos(q),
          up + age * (0.24 + 0.171 * cos(q * 1.8)),
          z + r * sin(q),
          0.162 + 0.281 * age,
          0.163 + 0.392 * age,
          0.164 + 0.247 * age,
          age,
        )
      })
    }
    glare1.obj.position.set(x, y + 0.095, z)
    glare2.obj.position.set(x, y + 0.125, z)
    flashLight.obj.position.set(x, y + 0.12, z)
    glare1(0.15 * pulse + 0.114 * flash)
    glare2((k ? 0.157 : 0.071) * pulse + 0.146 * flash)
    flashLight(flash * 0.419)
    lamp.position.set(x, y + 0.236, z)
    lamp.intensity = k ? 0.094 * pulse + 0.476 * flash : 0.148 * pulse + 0.689 * flash
    root.userData.radiator = lamp
    smoke(p, impact, warm, pulse, flash, point)
    veil?.(bowl ? 0 : p, impact, bowl ? 0 : flash, pulse)
  }
}

export function water(z) {
  const k = z === 19
  const root = new T.Group(),
    tank = attach(root, new T.Group(), 0, -0.342, 0)
  tank.rotation.x = k ? 0.407 : 0.29
  if (k) tank.position.y = -0.239
  const transform = (a, target) => target.copy(a).applyQuaternion(tank.quaternion).add(tank.position)
  const inverse = tank.quaternion.clone().invert()
  const local = (a, target) => target.copy(a).sub(tank.position).applyQuaternion(inverse)
  const landing = v(),
    burst = v()
  const focusPoint = v()
  const at = v(),
    point = v(),
    dot = v()
  const start = v(),
    launch = v(),
    held = v()
  const { object, deform } = granule(root, k)
  // This separate recording shows a short ignition near the centre,
  // followed by a run to the rim. It has no late, bowl-filling flash.
  let bowl = false,
    ignition,
    flareTip,
    reflected,
    savedLanding,
    savedHit,
    savedStrength
  const vars = {
    bowl: 0,
    hit: 0.12,
    thrust: 1,
    blast: k ? 1 : 0,
    motion: 0,
    tick: 0,
    landing: new T.Vector2(),
    source: new T.Vector2(),
    burstPos: new T.Vector2(),
    wakes: Array.from({ length: 5 }, () => new T.Vector2()),
    returns: Array.from({ length: 8 }, () => new T.Vector4(0, 0, 2, 0)),
    energy: 0,
    flash: 0,
    tint: k ? v(0.93, 0.138, 0.322) : v(1, 0.31, 0.022),
    bead: v(),
  }
  const u = Object.fromEntries(Object.entries(vars).map(([key, value]) => [key, { value }]))
  const { film, drop } = liquid(tank, u)
  const splash = crown(tank, film, drop, false, 337)
  const shock = k ? crown(tank, film, drop, true, 531) : null

  let hit = 0.12,
    strength = 1,
    phase = 0,
    dragging = false
  const end = k ? 0.459 : 0.842
  // Short visible arc in the K extract. The centre of the coloured
  // fringe was measured in the projected ellipse at 3-frame intervals.
  // Replace the noisy rim samples with a smooth path in the water plane.
  const rimRun = k
    ? new T.CatmullRomCurve3(
        [
          [-0.605, -0.5],
          [-0.519, -0.662],
          [-0.484, -0.723],
          [-0.372, -0.797],
          [-0.31, -0.905],
          [-0.209, -0.946],
          [-0.14, -0.976],
          [-0.008, -0.972],
          [0.093, -0.959],
          [0.159, -0.919],
          [0.248, -0.811],
          [0.357, -0.73],
          [0.457, -0.635],
          [0.589, -0.608],
          [0.667, -0.473],
          [0.682, -0.342],
          [0.705, -0.324],
          [0.729, -0.297],
          [0.752, -0.27],
          [0.767, -0.223],
          [0.791, -0.176],
        ].map(([x, z]) => v(x, 0, z)),
      )
    : null
  const targetArc = v()
  const trace = [
    [0.11, -0.17, -0.09],
    [0.166, -0.135, -0.115],
    [0.219, -0.245, 0.093],
    [0.277, -0.338, 0.177],
    [0.313, -0.645, 0.193],
    [0.342, -0.923, 0.16],
    [0.359, -0.802, -0.326],
    [0.377, -0.573, -0.692],
    [0.398, -0.194, -0.913],
    [0.416, 0.377, -0.793],
    [0.438, 0.665, -0.367],
    [0.451, 0.743, -0.193],
  ]
  const bowlPath = (p, o) => {
    const t = clamp(p, trace[0][0], trace.at(-1)[0])
    let i = 1
    while (t > trace[i][0]) i++
    const a = trace[i - 1],
      b = trace[i],
      c = trace[Math.max(0, i - 2)],
      d = trace[Math.min(trace.length - 1, i + 1)]
    const dt = b[0] - a[0],
      h = (t - a[0]) / dt
    const at = (j) =>
      a[j] +
      (b[j] - a[j]) * h * h * (3 - 2 * h) +
      dt * h * (1 - h) * (((1 - h) * (b[j] - c[j])) / (b[0] - c[0]) - (h * (d[j] - a[j])) / (d[0] - a[0]))
    return o.set(at(1), 0, at(2))
  }
  const path = (p, o) => {
    if (bowl) return bowlPath(p, o)
    const age = min(end - hit, max(0, p - hit))
    const t = age / (end - hit)
    const arc = t * (k ? 8.136 : 14.747) + 0.214 * sin(22 * t + phase)
    const drift = phase + arc
    const x = (k ? 0.684 : 0.57) * cos(drift) + 0.176 * sin(t * 15.57 + phase) + 0.067 * cos(t * 38.41 + phase)
    const y = 0.486 * sin(arc * 1.31 + phase) + 0.175 * cos(arc * 2.2) + 0.089 * sin(29 * t + phase)
    const gas = 1 - exp(-6.15 * t * t - 0.72 * t)
    const impulse = age * 6.1 * exp(-18.13 * age)
    const control = k ? 1 - 0.547 * s(t, 0.663, 0.983) : 1
    o.set(
      (landing.x * (1 - gas) + x * gas + impulse * launch.x) * control,
      0,
      (landing.z * (1 - gas) + y * gas + impulse * launch.z) * control,
    )
    if (k && p > 0.277) {
      const fraction = clamp((p - 0.346) / 0.089, 0, 1)
      rimRun.getPoint(fraction, targetArc)
      // The same turn is displaced by the real release velocity and
      // landing position. All emitted trails use this same trajectory.
      const turn = 0.597 * (phase - 2.223)
      const ax = targetArc.x * cos(turn) - targetArc.z * sin(turn)
      const az = targetArc.z * cos(turn) + targetArc.x * sin(turn)
      const mix = s(p, 0.277, 0.351)
      const toward = 0.932 - 0.104 * s(p, 0.411, 0.448)
      o.x += (toward * ax - o.x) * mix
      o.z += (toward * az - o.z) * mix
    }
    return o.clampLength(0, 0.985)
  }
  const plume = combustion(root, k, path, transform)
  const jets = k ? atomization(tank) : null
  const spray = droplets(tank, drop, k, path, vars.returns)
  const handle = {
    object,
    target: tank.position.clone(),
    radius: 1.02,
    hitTime: 0.12,
    hitPoint: v(),
    burstPoint: v(),
    move(point) {
      dragging = true
      local(point, held)
      held.y = max(0.103, held.y)
      transform(held, object.position)
      object.visible = true
      vars.bead.copy(held)
      deform(0, 1, 0)
    },
    drop(point, velocity) {
      // Snapshot launch inputs before transforming them into tank coordinates.
      handle.throwPose = { point: point.clone(), velocity: velocity?.clone() }
      dragging = false
      local(point, start)
      start.y = clamp(start.y, 0.111, 1.61)
      launch.copy(velocity || v()).applyQuaternion(inverse)
      launch.clampLength(0, 3.6)
      launch.y = clamp(launch.y, -2.67, 0.67)
      const height = start.y - 0.085
      const dt = (launch.y + sqrt(launch.y * launch.y + 34 * height)) / 17
      hit = clamp(dt / 3.185, 0.024, 0.17)
      landing.copy(start).addScaledVector(launch, dt)
      landing.y = 0
      landing.clampLength(0, 0.945)
      phase = 2.29 + 0.732 * landing.x + 0.412 * launch.x + 0.66 * landing.z + launch.z * 0.18
      strength = 0.54 + 0.121 * sqrt(launch.y * launch.y + 34 * height) + 0.045 * hypot(launch.x, launch.z)
      path(0.45, burst)
      vars.landing.set(landing.x, landing.z)
      vars.burstPos.set(burst.x, burst.z)
      transform(landing, handle.hitPoint)
      transform(burst, handle.burstPoint)
      u.hit.value = handle.hitTime = hit
      u.thrust.value = strength
      seek(0)
    },
    reset() {
      handle.drop(v(0.724, 0.767, -0.032), v(-1.257, -0.151, 0.1))
    },
  }
  function setBowl(on) {
    if (bowl === on) return
    if (on) {
      savedLanding = landing.clone()
      savedHit = hit
      savedStrength = strength
      bowlPath(0.11, landing)
      hit = 0.089
      strength = 0.43
    } else {
      landing.copy(savedLanding)
      hit = savedHit
      strength = savedStrength
    }
    vars.landing.set(landing.x, landing.z)
    u.hit.value = hit
    u.thrust.value = strength
    bowl = on
    u.bowl.value = Number(on)
    u.blast.value = on ? 0.07 : 1
    if (on && !ignition) {
      flareTip = volume(root, '#ff3b0a', '#ffd572', 1)
      ignition = volume(root, '#fb4814', '#fff1aa', 1)
      reflected = glare(root, '#ff6630', 4.45, 0.013)
    }
    if (!on && ignition) {
      flareTip(0, 0, 0, 0, 0, 1, 1, 1)
      ignition(0, 0, 0, 0, 0, 1, 1, 1)
      reflected(0)
    }
  }
  function seek(p) {
    const t = p - hit
    if (p > 0) dragging = false
    const consumed = 1 - s(p, k ? 0.416 : hit + 0.14, k ? 0.468 : 0.827)
    const reaction = pulse(p, hit, hit + 0.071, k ? 0.464 : 0.723, k ? 0.63 : 0.878)
    const flare = bowl ? pulse(p, 0.11, 0.1171, 0.118, 0.125) : 0
    const f = bowl
      ? pulse(p, 0.11, 0.119, 0.436, 0.444) * (1.57 - 0.438 * s(p, 0.28, 0.4))
      : k
        ? pulse(p, hit + 0.071, hit + 0.139, 0.426, 0.458)
        : pulse(p, 0.301, 0.381, 0.696, 0.796)
    const flash = bowl ? flare : k ? pulse(p, 0.445, 0.448, 0.453, 0.512) : 0
    const heat = f * (0.763 + 0.148 * sin(p * 155) + 0.121 * sin(p * 86)) + 0.928 * flash
    const steam =
      pulse(p, hit, hit + 0.11, k ? 0.689 : 0.791, 1.11) *
      (k
        ? 0.718 + 0.103 * pulse(p, hit, hit + 0.026, 0.168, 0.213) + 0.518 * flash + 0.451 * s(p, 0.463, 0.69)
        : 1.0 + 0.46 * pulse(p, hit, 0.242, 0.41, 0.61))
    if (dragging) at.copy(held)
    else if (t < 0) {
      const b = p / hit
      at.lerpVectors(start, landing, b)
      at.y = start.y + launch.y * hit * 3.185 * b - (start.y - 0.085 + launch.y * hit * 3.185) * b * b
    } else {
      path(p, at)
      at.y =
        (k ? 0.033 : 0.047) * consumed + 0.034 * exp(-22 * t) * cos(86 * t) + 0.014 * cos(111 * t) * reaction
    }
    // Complete the impact continuously from the end of the potassium arc.
    if (k && !dragging && t >= 0) at.y += 0.018 * (1 - s(t, 0, 0.012))
    object.rotation.set(0.296 + min(p, 0.56) * 3.42, 0.363 + 4.59 * p, 0.18 + min(p, 0.317) * 4.14)
    transform(at, object.position)
    const melt = s(t, 0, 0.086)
    deform(melt, consumed, heat)
    if (k && object.visible) {
      // Surface tension rounds the moving bead. Brief recoil flattens
      // and stretches it without adding volume as the front accelerates.
      const squeeze = 1 + melt * (0.081 * cos(137 * t) + 0.13 * reaction + 0.32 * flash)
      const pull = 1 + melt * (0.075 * sin(153 * t) + 0.069 * reaction)
      object.scale.x *= pull
      object.scale.y /= squeeze
      object.scale.z *= squeeze / pull
    }
    if (t < 0) point.set(at.x, 0, at.z)
    else path(p, point)
    vars.bead.copy(at)
    vars.source.set(point.x, point.z)
    u.energy.value = bowl ? heat * 1.13 + 1.35 * flare : heat
    u.flash.value = flash
    u.motion.value = bowl ? reaction * 0.38 : reaction
    u.tick.value = p
    for (let i = 0; i < 5; i++) {
      path(p - 0.023 * (i + 1), dot)
      vars.wakes[i].set(dot.x, dot.z)
    }
    splash(t / 0.106, landing, strength)
    shock?.(bowl ? -1 : (p - 0.431) / 0.213, burst, 1)
    jets?.(bowl ? 0 : p, burst)
    spray(bowl && p > 0.43 ? 0 : p, hit, strength, landing, burst, end)
    transform(point, dot)
    if (k) {
      focusPoint.copy(dot)
      if (t < 0) focusPoint.copy(object.position)
      focusPoint.y += 0.055 * s(p, hit, hit + 0.102) + 0.205 * pulse(p, 0.425, 0.524, 0.628, 0.771)
    }
    plume(p, dot, bowl ? steam * 0.269 : steam, f, flash, hit, bowl)
    if (bowl) {
      ignition(12 * p, 1.26 * flare, dot.x + 0.063, dot.y + 0.173, dot.z, 0.69, 0.498, 0.493, 0.263)
      flareTip(6 * p + 4, 1.53 * flare, dot.x + 0.282, dot.y + 0.393, dot.z - 0.109, 0.507, 0.62, 0.51, 0.33)
      reflected.obj.position.copy(dot)
      reflected.obj.position.y += 0.1
      reflected(1.52 * flare)
    }
  }
  handle.reset()
  return k ? { root, handle, seek, focusPoint, setBowl } : { root, handle, seek }
}
