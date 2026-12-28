import * as T from 'three'
import { darkField } from './macro-vessels.js'

// Tileable, trilinearly interpolated vector field. Sampling in vessel space
// keeps the folded surfaces coherent when the camera orbits or the film reverses.
function eddies() {
  let seed = 127314
  const n = 48,
    out = new Uint8Array(n * n * n * 4)
  for (let i = 0; i < out.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    out[i] = seed >>> 24
  }
  const tex = new T.Data3DTexture(out, n, n, n)
  tex.format = T.RGBAFormat
  tex.type = T.UnsignedByteType
  tex.wrapS = tex.wrapT = tex.wrapR = T.RepeatWrapping
  tex.minFilter = tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}
const vertexShader = `
 varying vec3 start,view,beam;
 uniform float azimuth;
 void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   start=position;
   vec3 lamp=vec3(sin(azimuth-.78),1.17,cos(azimuth-.78));
   beam=normalize(transpose(mat3(modelViewMatrix))*lamp);
   view=transpose(mat3(modelViewMatrix))*p.xyz;
   gl_Position=projectionMatrix*p;
 }`
const fragmentShader = `
 precision highp sampler3D;
 varying vec3 start,view,beam;
 uniform sampler3D textureNoise;
 uniform float phase;
 const float roof=.523, floorY=-.972, R=.837;
 vec4 field(vec3 u){return textureLod(textureNoise,u*(1./48.),0.)-.5;}
 float radial(vec3 a){return length(a.xz);}

 float film(float d,float w){return 1.-smoothstep(-w,w,d);}
 float smoothMin(float a,float b,float w){
  float f=max(w-abs(a-b),0.)/w;
  return min(a,b)-f*f*.25*w;
 }
 float grain(vec2 p){
   vec3 n=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
   n+=dot(n,n.yzx+33.33);
   return fract((n.x+n.y)*n.z);
 }
 // Larger cohesive bodies have separate fall times and shear at the heel.
 float floc(vec3 pos,vec3 centre,vec3 radius,float age){
   vec3 e=pos-centre;
   e.y-=(1.-age)*.063;
   e.xz+=vec2(.44,-.28)*e.y;
   return (length(e/radius)-1.)*radius.y;
 }
 vec2 span(vec3 ro,vec3 rd){
   float k=max(dot(rd.xz,rd.xz),.000001);
   float v=dot(ro.xz,rd.xz)/k;
   float x=sqrt(max(.0,v*v-(dot(ro.xz,ro.xz)-R*R)/k));
   float y=abs(rd.y)<.00001?.00001:rd.y;
   vec2 m=(vec2(roof,floorY)-ro.y)/y;
   return vec2(max(-v-x,min(m.x,m.y)),min(-v+x,max(m.x,m.y)));
 }
 void main(){
   vec3 dir=normalize(view);
   float t=phase-.061;
   float jitter=grain(gl_FragCoord.xy)-.5;
   float q=smoothstep(.0,.136,t);
   float growth=1.-exp(-max(0.,t)*5.);
   float extent=.017+(.561+.104*smoothstep(.059,.29,t))*growth;
   float settle=smoothstep(.438,.876,t);
   float sink=smoothstep(.0,.81,t);
   // Surface mixing precedes descent. The front rolls out sideways
   // first and the lower part of the glass remains clear.
   float descent=smoothstep(.108,.504,t);
   float head=roof-.023-.273*growth-.604*descent-.811*settle-.211*sink;
   float low=smoothstep(.516,.781,t);
   float compact=smoothstep(.494,.947,t);
   float retain=1.-smoothstep(.382,.76,t);
   vec3 source=normalize(beam);
   float lift=.055+.532*growth+.272*descent;
   float trailing=smoothstep(.173,.64,t);

   vec2 hit=span(start,dir);
   if(hit.y<=hit.x)discard;
   // Keep sampling planes fixed once the bed appears, otherwise every
   // change in the integration step shimmers across stationary solids.
   float stepLength=(hit.y-hit.x)/mix(68.,88.,smoothstep(.392,.513,t));
   float path=hit.x+stepLength*(.5+jitter*(.82-.38*smoothstep(.392,.513,t)));
   vec3 sum=vec3(0.);
   float behind=1.;
   // A film clinging to the inside wall is much thinner than an
   // integration step. Evaluate it at the front intersection so the
   // water beads and broken tide line do not pop as the eye moves.
   if(low>0. && start.y<-.21 && radial(start)>.829){
     vec4 rivulet=field(start*vec3(17.,4.1,17.));
     vec4 rust=field(start*vec3(64.,29.,64.)+.81*rivulet.xzy);
     vec4 pin=field(start*154.+rust.zxy*.62);
     float mark=start.y+.723+.079*sin(7.*start.x+1.31*start.z)+.146*rivulet.x;
     float ring=film(abs(mark+.015*rust.x),.009);
     float tuft=smoothstep(.173,.401,.61*rivulet.y+.68*rust.z+.21*pin.w);
     float wall=smoothstep(.018,.32,-start.y-.21)*smoothstep(.003,.092,start.y-floorY);
     float lens=film(abs(pin.g-.077),.066)*smoothstep(.023,.238,rust.b+.195);
     float stain=wall*low*(.416*ring*tuft+.284*tuft*tuft+.09*ring);
     vec3 fleck=mix(vec3(.173,.024,.006),vec3(.866,.277,.013),.54+.71*rust.g);
     vec3 wetNormal=normalize(vec3(start.x,.0,start.z)+rust.xyz*.63+pin.xzy*.41);
     float spec=pow(max(0.,dot(reflect(dir,wetNormal),source)),29.);
     sum=stain*(fleck+vec3(2.22,2.03,1.61)*spec*(.39+1.93*lens));
     behind=1.-stain;
   }
   for(int i=0;i<88;i++){
     if(path>hit.y||behind<.016)break;
     vec3 x=start+path*dir;
     path+=stepLength;
     if(retain<.0001&&x.y>-.286&&radial(x)<.792)continue;
     float h=(x.y-head)*(1.39-.39*descent);

     float sway=.089*growth;
     float drag=sin(6.31*x.y-2.7*x.x+3.12*x.z+t*6.2);
     float shear=.061*drag*growth*(1.-settle);
     vec3 p=x;
     p.x+=sway*(sin(3.6*x.y+2.1*t)+.51*cos(x.z*9.-t*3.1));
     p.z+=sway*(sin(4.*x.x+3.8*x.y+2.7*t)-.33);
     p.xz+=shear*vec2(cos(7.2*x.z+2.8*t),sin(5.11*x.y-3.8*t));
     float angle=atan(p.x,p.z+1e-7);
     float lobe=(.151*growth*cos(angle*4.+t*4.2)+.071*q*sin(angle*7.-t*3.3)+.049*q*sin(angle*13.+t*6.))*smoothstep(.046,.176,radial(p));
     float spread=extent*.716+lobe*.65;
     // Roll the falling sheet outwards and back up around its own edge.
     float radialOffset=radial(p)-spread;
     vec2 offset=vec2(radialOffset,h+.872*lobe+.095*q*sin(angle*3.+t*8.));
     float spin=10.45*growth*exp(-dot(offset,offset)*9.);
     spin+=1.47*q*sin(5.*angle+2.7*t)*exp(-dot(offset,offset)*6.);
     spin+=.92*q*drag*exp(-dot(offset,offset)*17.);
     vec2 folded=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*offset;
     // Vertical drift and sheet stretch share the moving head. As the
     // lower front touches the bottom, particles travel along the floor.
     vec3 uv=vec3(p.x+folded.x*.29,x.y+1.04*t+.233*folded.y,p.z+folded.y*.212);
     uv.xz*=1.-.13*settle*film(x.y+.739,.25);
     vec4 f0=field(uv*3.4+vec3(t*.34,0.,0.));
     vec4 f1=field(uv*7.7+f0.xyz*1.44);
     vec4 f2=field(uv*18.5+f1.xyz*1.19+f0.zyw*1.4);
     vec4 f3=field(uv*45.1+f2.xyz*.81);
     vec4 curds=field(uv*93.+f3.xyz*.68+f1.zyw);
     float pulp=.45*f2.a+.37*f3.r+.31*curds.y;
     float granules=smoothstep(.024,.281,pulp);
     float pockets=smoothstep(.047,.327,.69*f1.a+.4*f2.z+.28*f3.z);
     vec4 noise=(f0*.49+f1*.251+f2*.149+f3*.108);
     float wrinkle=(.054+growth*.429)*noise.x+.042*f3.y+.027*curds.r;
     float roll=length(offset*vec2(1.24,.858))-.195*extent-.016;
     float cap=length(vec2(radial(p)*.78,h-.136*growth))-.437*extent;
     float shell=smoothMin(roll,cap,.063);
     float fold=abs(folded.y+.314*offset.x+.166*noise.z)-.019;
     shell=smoothMin(shell,max(fold,length(offset)-.388*extent-.026),.045);
     float flare=.041+.127*q+.109*growth;
     vec3 top=p+noise.yzw*.136;
     top.y=h-.548*lift;
     top.xz+=vec2(.132*sin(6.2*x.y+5.5*t),.058*cos(4.3*x.x+t*7.))*growth;
     float tail=length(top*vec3(1.,.345,1.05))-flare*(.51+.4*q+.27*sin(x.y*13.-t*7.3)+.17*cos(angle*6.+x.y*9.+t*4.));
     tail+=.091*trailing;
     float jet=length(vec2(radial(p),max(0.,max(-h,h-lift-.086))))-.042-.036*q+.101*trailing;
     float core=smoothMin(smoothMin(shell,tail,.103),jet,.084);
     float ribbon=core+wrinkle;
     float filaments=.5+.5*sin(142.*core+28.*noise.y+18.*folded.y+3.4*f2.b);
     // Secondary curled lamellae split from the leading surface.
     float strand=folded.y+.169*noise.w+.078*f1.y+.037*pulp;
     float seam=film(abs(strand)-.011,.016)*film(length(offset)-extent*.51,.083);
     // A returning sheet alternates dense filaments and transparent gaps.
     float inner=film(abs(folded.y-.091+.131*noise.y+.09*noise.x)-.019,.024);
     float curl=inner*film(length(offset)-extent*.48,.068)*film(ribbon-.148,.06);
     float web=(.67*curl+seam)*film(ribbon-.13,.123)*(.42+granules*.57);
     float islands=film(ribbon-.055,.075)*pockets*granules;
     float flake=islands*(.58+trailing*.88);
     float veins=.5+.5*sin(46.*ribbon+8.*noise.w);
     float fringe=film(abs(ribbon),.045)*(.58+.54*filaments+noise.w);
     float centre=film(ribbon+.012,.033)*(.32+.41*veins-.31*noise.x);
     float veil=film(core+.14*noise.z,.063)*.049;
     float haze=.012*smoothstep(.23,.46,t)*(1.-smoothstep(.469,.927,t))*film(h-.49+.339*noise.z,.294);
     float cutoff=film(h+.334*noise.w-lift,.127)*smoothstep(.0,.062,t)*film(-h,.684);
     float clouds=(.83*fringe+1.03*centre+.31*veil+1.31*web+flake)*cutoff+haze*(.59+.86*noise.y);
     clouds*=retain*(.64+.42*granules+.42*pockets);
     // Late fines slip through the parent plume. Keep their descent slower
     // than the coarse masses already deposited against the heel.
     // Coalescence rapidly clears the upper column. The residual haze
     // stays close to the liquid–solid interface as the bed consolidates.
     float suspend=smoothstep(.356,.554,t)*(1.-smoothstep(.576,.868,t));
     float wake=film(abs(radial(p)-.387+.317*noise.z)-.067,.119);
     float level=x.y+.062+.873*smoothstep(.36,.963,t)-.31*noise.y;
     float curd=film(abs(level)-.161,.16)*wake*granules*pockets;
     clouds+=suspend*(.369*curd+.014*wake*film(level-.12,.187));
     clouds*=1.-low*(.98-.44*film(x.y+.743,.163));
     // Settled flocs stop moving with the plume. Sample the texture at
     // glass coordinates, retaining discrete patches when time advances.
     float sediment=0.,flecks=0.,backscatter=0.,spark=0.,ochre=0.;
     float radius=radial(x);
     if(low>0. && (x.y<-.286||radius>.792)){
       vec4 body=field(x*4.72+vec3(17.,8.,2.));
       vec4 clusters=field(x*13.8+body.zxy*.81);
       vec4 powder=field(x*39.2+clusters.xyz*.42);
       vec4 grit=field(x*124.1+powder.xyz*.76);
       float foil=.452*body.r+.292*clusters.w+.147*powder.g+.074*grit.a;
       vec2 d=x.xz-vec2(-.081,.105);
       float mound=exp(-dot(d,d)*3.61);
       // Keep the heel visible between wet clumps. The thin amber skirt
       // near the wall transmits much more light than the dense core.
       float bank=.007+low*(.018+.079*mound+.202*foil);
       float pos=x.y-floorY-bank;
       // Irregular ochre rafts sit above the bed. Most of their motion ends
       // before the suspended fines come to rest. Allow overlaps to merge.
       vec3 mass=x+vec3(.125,.15,.101)*body.rgb+.044*clusters.brg+.009*powder.zyx;
       // A thin settling layer precedes the taller clumps. Scale the
       // vertical envelope about the bottom and leave basal pores in place.
       float stack=.38+.62*smoothstep(.241,.888,compact);
       mass.y=floorY+(mass.y-floorY)/stack;
       float heap=floc(mass,vec3(-.218,-.803,.216),vec3(.273,.252,.291),compact);
       heap=smoothMin(heap,floc(mass,vec3(-.417,-.854,.008),vec3(.202,.138,.181),low),.04);
       heap=smoothMin(heap,floc(mass,vec3(.199,-.886,.017),vec3(.237,.084,.175),compact),.082);
       heap=smoothMin(heap,floc(mass,vec3(.438,-.883,.261),vec3(.144,.097,.177),low),.05);
       heap=smoothMin(heap,floc(mass,vec3(.033,-.876,-.422),vec3(.263,.164,.192),compact),.052);
       heap=smoothMin(heap,floc(mass,vec3(-.347,-.669,.206),vec3(.119,.146,.147),compact),.052);
       heap+=.097*foil+.011*grit.w+.126*(1.-low);
       pos=smoothMin(heap,pos,.026);
       float wet=smoothstep(-.072,.078,foil*1.75+.174+grit.g*.28);
       float porous=smoothstep(.027,.067,bank)*smoothstep(-.018,.027,heap-pos);
       float bodyDepth=1.-smoothstep(-.021,.013,heap);
       sediment=film(pos,.010)*low*mix(.079+.271*porous,1.,bodyDepth)*max(.66,wet);
       // Coarse flocs extend just beyond the main mass.
       sediment+=film(pos-.014,.026)*smoothstep(.271,.399,clusters.x+.225*powder.a)*low;
       float trail=foil+.104*powder.y-.193*(x.y+.47)+.128*clusters.z;
       // A skirt of rusty flakes, plus sparse, broken tide marks on the wall.
       trail+=.14*film(x.y+.85+.057*body.y,.04);
       float shell=smoothstep(.794,.837,radius);
       flecks=low*shell*smoothstep(.184,.314,trail+.093*grit.g)*film(x.y+.26,.19);
       // Cohesive wet masses have broad diffuse facets. Attenuate their
       // amber highlights at depth without turning the bed into orange dust.
       vec3 crest=mix(vec3(-.218,-.803,.216),vec3(.314,-.878,.041),smoothstep(-.16,.12,x.x));
       vec3 normal=normalize((mass-crest)*vec3(.91,1.39,.84)+body.xyz*.24+clusters.yzw*.128+powder.zxy*.037);
       float lit=clamp(.41+.59*dot(source,normal),0.,1.);
       float ridges=smoothstep(.026,.242,.48*body.w+.46*clusters.y+.213*powder.x+.069*grit.g);
       // Finer damp facets face the lamp independently of the large flocs.
       vec3 glaze=normalize(normal+.206*powder.yzx+.145*grit.xzy);
       float window=max(0.,dot(reflect(dir,glaze),source));
       spark=window*window; spark*=spark; spark*=spark; spark*=spark;
       spark*=film(abs(pos)-.008,.014)*(.49+.43*powder.r);
       float bead=pow(max(0.,dot(reflect(dir,glaze),normalize(source+vec3(.78,-.24,.3)))),77.);
       spark+=bead*film(abs(pos)-.009,.013)*(.61+.54*grit.g);
       backscatter=clamp(.076+lit*.414+clusters.y*.21+.126*powder.x+.075*grit.g+1.46*pos+.219*ridges,.04,1.);
       backscatter+=.32*(1.-bodyDepth)*wet;
       float shadow=smoothstep(.027,.196,body.g+.24*clusters.b+.11*powder.g);
       backscatter*=1.-.277*shadow*bodyDepth;
       ochre=smoothstep(-.053,.018,pos+powder.b*.048)*(.37+.46*ridges+.24*body.b);
     }
     float density=clouds+sediment*(1.168+3.153*compact)+flecks*1.94;
     float opacity=1.-exp(-stepLength*max(0.,density)*16.87);
     // Self-shadow is strongest in the lower lobes and along their
     // thick, multiply-scattered axis. Backlit wisps are warm yellow.
     float direction=dot(source,vec3(p.x,.62*h,p.z));
     float height=.428+.77*(x.y+.27)+.214*cos(angle*3.-t)+direction*.97;
     float surface=clamp(.024+1.01*noise.y+height*.618+5.31*ribbon+.33*veins,0.,1.);
     vec3 orange=mix(vec3(.189,.013,.0007),vec3(1.45,.207,.0041),surface);
     orange*=.936+.33*granules+.19*web-.32*pockets;
     orange+=vec3(.59,.28,.017)*(.72*web+islands)*(.38+surface);
     orange+=vec3(.413,.249,.056)*film(abs(ribbon),.027)*(.61+.66*filaments)*(.29+surface);
     orange*=.85+.88*noise.w+.21*filaments;
     vec3 residue=mix(vec3(.046,.003,.00061),vec3(.82,.132,.003),backscatter*backscatter);
     // Absorption increases on the path through a dense, wet aggregate.
     // Keep the amber edge while the core develops a deeper russet hue.
     residue*=exp(-vec3(.26,.52,.63)*min(1.,sediment)*compact);
     residue+=vec3(.343,.222,.011)*ochre*backscatter+vec3(1.73,1.38,.86)*spark*spark;
     orange=mix(orange,residue,clamp((sediment+flecks)*1.76,0.,1.));
     sum+=orange*opacity*behind;
     behind*=1.-opacity;
   }
   float alpha=1.-behind;
   if(alpha<.001)discard;
   gl_FragColor=vec4(sum/alpha,alpha);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`
function flocs(root) {
  const n = 6200,
    time = { value: 0 }
  const geometry = new T.BufferGeometry()
  const a = new Float32Array(n * 3),
    b = new Float32Array(n * 4)
  let u = 73011
  const rnd = () => (u = (Math.imul(u, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < n; i++) {
    const radius = 0.717 * Math.sqrt(rnd()),
      t = rnd() * Math.PI * 2
    a.set([Math.cos(t) * radius, -0.93 + 0.083 * rnd(), Math.sin(t) * radius], 3 * i)
    b.set([rnd(), rnd(), rnd(), rnd()], 4 * i)
  }
  geometry.setAttribute('position', new T.BufferAttribute(a, 3))
  geometry.setAttribute('seed', new T.BufferAttribute(b, 4))
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { phase: time },
    vertexShader: `uniform float phase;
      attribute vec4 seed;
      varying float opacity;
      void main(){
       float born=.206+.286*seed.x;
       float delayed=smoothstep(.79,.962,seed.z);
       float q=smoothstep(born,born+.33+seed.z*.229+delayed*.095,phase);
       vec3 p=position;
       p.xz*=.17+.83*sqrt(q);
       p.y=mix(.414-seed.x*.493,position.y,q);
       float turn=2.7*q+seed.w+.29*sin(7.83*q+seed.x*3.1);
       p.xz=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*p.xz;
       p.xz+=(1.-q)*vec2(.172*sin(seed.z*4.+9.*p.y),.14*cos(p.x*6.+8.*p.y));
       p.y+=.217*(1.-q)*q*cos(8.*p.x-5.3*q+seed.w);
       p.xz*=min(1.,.809/max(.001,length(p.xz)));
       vec4 mv=modelViewMatrix*vec4(p,1.);
       gl_Position=projectionMatrix*mv;
       // Only a narrow slab of fines falls inside the macro focus plane.
       // Spread the same energy over a larger disc in front of and behind it.
       float coc=smoothstep(.049,.49,abs(mv.z+4.931));
       float size=(.63+seed.w*1.59+.51*delayed)*projectionMatrix[1][1]/(-mv.z);
       gl_PointSize=clamp(size+coc*3.8,.8,9.);
       float dense=smoothstep(.46,.847,q);
       opacity=smoothstep(.02,.25,q)*(.151+seed.y*.258)*(.31+.69*dense);
       opacity*=size*size/(gl_PointSize*gl_PointSize);
      }`,
    fragmentShader: `varying float opacity;
      void main(){float intensity=1.-smoothstep(.06,.51,length(gl_PointCoord-.5));
         gl_FragColor=vec4(.752,.193,.004,intensity*opacity);
      }`,
  })
  const motes = new T.Points(geometry, material)
  motes.renderOrder = 1
  root.add(motes)
  return (p) => {
    time.value = p
  }
}
export function antimony() {
  const root = new T.Group()
  root.rotation.set(0.119, 0, 0)
  const level = 0.523
  const water = darkField(root, {
    radius: 0.861,
    base: -1.038,
    top: 0.742,
    level,
    color: 0x87513d,
    impact: 0.059,
    diffusion: 3,
  })
  const phase = { value: 0 }
  const material = new T.ShaderMaterial({
    uniforms: { textureNoise: { value: eddies() }, phase, azimuth: { value: 0 } },
    transparent: true,
    depthWrite: false,
    vertexShader,
    fragmentShader,
  })
  const g = new T.CylinderGeometry(0.837, 0.837, level + 0.972, 96)
  g.translate(0, (level - 0.972) * 0.5, 0)
  const cloud = new T.Mesh(g, material)
  cloud.renderOrder = 2
  root.add(cloud)
  const grains = flocs(root)
  return {
    root,
    setLight(angle) {
      material.uniforms.azimuth.value = angle
    },
    seek(p) {
      cloud.visible = p >= 0.061
      // The reference already has material along the heel at 645 s.
      // Bring the falling plume into its bed ahead of the long settling tail.
      const rise = T.MathUtils.smoothstep(p, 0.327, 0.574)
      const calm = T.MathUtils.smoothstep(p, 0.597, 1)
      phase.value = p + 0.148 * rise * (1 - calm)
      grains(phase.value)
      water(p, 0.02 + 0.126 * T.MathUtils.smoothstep(p, 0.11, 0.66))
    },
  }
}
