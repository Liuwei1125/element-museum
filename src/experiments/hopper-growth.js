import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { attachTwins } from './hopper-twins.js'
import { hopperBench } from './hopper-bench.js'
import { bismuth } from '../models/bismuth.js'
import { lathe, mesh, s, v, metal, seed, attach } from './energy.js'

const liquidFS = `
varying vec3 pos,localEye;
uniform float time,draw,azimuth,air,sideKey;
uniform highp sampler3D growth;
uniform mat3 toCrystal,viewFrame;
uniform vec3 centre,grip;
uniform sampler2D labMap;
float hash(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float fb(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
 vec2 q=pos.xz;float d=length(q);
 vec3 origin=toCrystal*(pos-centre)*.25+.5;
 // A moving meniscus follows the actual submerged steps. Probe neighbouring
 // voxels at the air interface to estimate the gradient of the wetting film.
 float skirt=textureLod(growth,clamp(origin,.007,.993),2.48).r;
 vec2 dx=.037*vec2(1.,0.);
 vec3 ex=toCrystal*dx.xyy*.25,ez=toCrystal*dx.yyx*.25;
 float sx=textureLod(growth,clamp(origin+ex,.007,.993),2.48).r;
 float sz=textureLod(growth,clamp(origin+ez,.007,.993),2.48).r;
 vec2 lip=vec2(sx,sz)-skirt;
 float ring=length((q-centre.xz)*vec2(1.04,.93)+vec2(.04,-.06));
 float slip=sin(23.*ring-51.*time+.72*fb(q*6.))*exp(-abs(ring-1.93*draw+.44)*6.);
 float rip=(sin(37.*ring-58.*time)*exp(-abs(ring-1.37*draw)*4.)+.92*slip)*sin(draw*3.141592);
 // The jaws brush the skin before the first wide terrace is lifted.
 // A shallow crest travels away from the contact. Its radius scales with
 // extraction distance, breaking up the strip light in the thin film.
 vec2 jaw=q-grip.xz;
 float range=length(jaw);
 float peel=max(0.,grip.y-.116);
 float wave=range-3.76*peel;
 float bead=exp(-abs(wave)*7.)*sin(42.*wave+.71*fb(q*8.));
 vec2 field=q+vec2(.038*rip,.025*rip)+fb(q*4.)*.17+.022*bead*jaw;
 float crust=.52*fb(field*9.)+.33*fb(field*29.)+.15*fb(field*113.);
 float rind=smoothstep(.43,.641,crust+.61*smoothstep(.89,1.29,d)-.199);
 float finer=fb(q*97.)+.4*fb(q*337.);
 vec3 ray=normalize(localEye);
 vec2 slope=normalize(q-centre.xz+.0001)*.053*rip-.446*q*smoothstep(1.11,1.24,d)-.693*lip;
 slope+=.052*bead*jaw/max(.038,range);
 vec3 n=normalize(vec3(slope.x,1.,slope.y)+
             (.145*rind+.013)*vec3(fb(q*45.)-.5,0.,finer-.7)+.018*(crust-.5));
 vec3 reflected=reflect(-ray,n);
 vec3 r=normalize(viewFrame*reflected);
 r.xz=mat2(cos(azimuth),sin(azimuth),-sin(azimuth),cos(azimuth))*r.xz;
 vec2 eq=vec2(atan(r.z,r.x)/6.283185+.75,asin(clamp(r.y,-1.,1.))/3.14159+.5);
 vec3 L=textureLod(labMap,eq,1.18+rind*2.36).rgb;
 float key=exp(-abs(r.y-.44+.28*r.x)*19.);
 float edge=exp(-abs(r.x+.53)*13.)+.64*exp(-abs(r.x-.67)*18.);
 float skylight=smoothstep(-.56,.45,r.x*.67+r.y-.36*r.z);
 float strip=exp(-abs(r.x+.463-.21*r.z)*32.);
 float glow=pow(max(dot(r,normalize(vec3(.42,.574,-.671))),0.),34.);
 vec3 metal=(vec3(.161,.171,.164)+L*.403)*(.43+key*1.54+edge*.94+.16*fb(q*6.));
 metal+=vec3(.091,.14,.171)*skylight;
 metal+=vec3(.737,.995,.935)*(strip*.684+glow*.866);
 // The liquid still touching the jaw is densely covered with oxide.
 // The first broken patch reflects the long cool panel as a single sheet.
 float opening=smoothstep(.16,.213,grip.y)*(1.-smoothstep(.334,.396,grip.y));
 metal*=vec3(.566,.61,.604)+ .343*smoothstep(.326,.761,grip.y);
 metal+=vec3(.021,.047,.073)*opening*skylight;
 vec3 film=.56+.37*cos(vec3(0.,2.,4.)+crust*21.+d*3.+draw*1.2);
 vec3 oxide=mix(vec3(.454,.326,.083),film,.51);
 oxide*=.51+.4*fb(field*43.)+.27*finer;
 // Oxide islands are pulled towards the rim as the centre emerges.
 vec2 flow=field*(3.4-draw*.62)+vec2(draw*.36,.41*draw);
 float front=fb(flow+.261*crust)+.27*fb(flow*3.3+.044*rip);
 float skin=smoothstep(.312,.613,front+.33*smoothstep(.49,1.14,d));
 float wall=smoothstep(.42,.96,d+.23*crust);
 float path=7.13*front+d*2.91+draw*2.07+1.14*crust;
 vec3 glint=.53+.455*cos(vec3(2.7,.81,-.8)+path);
 glint=mix(glint,vec3(.343,.966,.822),.713*(1.-wall)*(1.-draw));
 glint=mix(glint,vec3(.818,.697,.073),.44*wall);
 metal*=mix(vec3(.992),glint,.92*skin*(1.-.144*draw));
 vec3 silver=.532+.375*cos(vec3(4.26,1.47,.02)+crust*3.73+.31*bead);
 float torn=smoothstep(.327,.789,.48*crust+.473*front+.146*bead);
 metal+=opening*(1.-wall*.48)*torn*silver*.087;
 float clearPatch=smoothstep(.352,.573,front+.119*bead+.041*finer);
 metal+=opening*clearPatch*vec3(.021,.166,.536)*(1.-.72*wall)*(.54+.51*crust);
 // Corrugations in the withdrawing skin reflect discontinuous segments
 // of the panel. Keep them tied to the moving contact, not the camera.
 metal+=opening*vec3(.065,.929,1.722)*pow(torn,5.)*(1.-wall*.95);
 // Wet upper skin catches the skylight before the forceps peel it away.
 metal+=vec3(.039,.102,.151)*(1.-smoothstep(.096,.129,grip.y))*skylight;
 metal=mix(metal,oxide*(.09+finer*.39+edge*.52),rind);
 // Trace a rough reflection in the existing voxel grid of the crystal.
 // Transform from the pool into its moving frame, ignoring submerged ledges.
 vec3 delta=toCrystal*reflected*.25;
 vec3 contact=origin;
 float hit=0.,dist=.011;
 if(reflected.y>.0&&rind<.93){
   for(int i=0;i<28;i++){
     vec3 p=origin+delta*dist;
     vec3 rem=abs(p-.5);
     if(max(max(rem.x,rem.y),rem.z)<.494){
       float solid=textureLod(growth,p,.65+dist*1.27).r;
       if(solid>.117){
         hit=smoothstep(.112,.45,solid);
         contact=p;
         if(hit>.75)break;
       }
     }
     dist+=.037+.071*dist;
   }
 }
 vec3 x=4.*(contact-.5);
 float bend=dot(x,vec3(.73,-.99,.32))+.41*air+.38*fb(x.xy*7.);
 // Resolve bright and dark ledges in the reflection using the same
 // density field. A coarser normal is sufficient through the oxide skin.
 vec3 under=vec3(.131);
 if(hit>.001) {
   vec3 h=vec3(.013,0.,0.);
   float old=textureLod(growth,contact,1.34).r;
   vec3 side=normalize(vec3(.0001)+old-vec3(
     textureLod(growth,contact+h.xyy,1.34).r,
     textureLod(growth,contact+h.yxy,1.34).r,
     textureLod(growth,contact+h.yyx,1.34).r));
   vec3 mirror=reflect(normalize(delta),side);
   float pane=smoothstep(.19,.67,.71*mirror.x+.28*mirror.z-.63*mirror.y);
   float bar=exp(-abs(mirror.y-.38)*18.);
   vec3 tint=.41+.333*cos(vec3(.18,2.38,4.344)+bend*2.4);
   under=mix(vec3(.482,.516,.508),tint,air)*(.129+.418*pane);
   under+=vec3(.84,.91,.97)*(.397*bar+.068*pane);
 }
 vec2 offset=(q-centre.xz)*vec2(1.,.87);
 float shade=exp(-2.1*dot(offset,offset));
 // The jaws converge on one point and cast a small, receding shadow.
 float gap=max(.0,grip.y-.123);
 vec2 pinch=(q-grip.xz-vec2(.042,.013)*gap)/(.116+.28*gap);
 float wet=skirt;
 metal*=1.-(.51-.237*air)*shade-.41*wet;
 metal+=vec3(.487,.737,1.)*pow(abs(bead),2.)*(.094+.288*edge+.214*key);
 metal*=1.-.77*exp(-dot(pinch,pinch)-gap*6.71);
 metal=mix(metal,under*(.39+1.14*crust)*(.481+edge+key),hit*(1.-rind)*.736);
 metal+=pow(fb(q*173.),12.)*.49*rind+(.046+key*.49)*wet;
 metal+=vec3(.867,.975,1.)*pow(min(1.,3.37*length(lip)),3.)*(.31+.64*edge+1.11*key);
 if(sideKey>.5) {
    float reflectedStrip=exp(-abs(r.x-.33*r.y+.156)*27.);
    // The cold strip becomes visible in the clean centre of the pool
    // as the last ledges clear its path.
    float gapLight=smoothstep(.34,1.,draw);
    metal*=(vec3(.131,.153,.197)+.392*edge)*(.117+1.323*gapLight);
    metal+=vec3(1.88,1.741,1.593)*reflectedStrip*(.14+.76*edge+.45*key)*(.73+.41*gapLight);
    metal+=vec3(.472,.385,.287)*key*(.45+wet);
 }
 gl_FragColor=vec4(metal,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
export function hopperGrowth() {
  const root = new T.Group(),
    stage = attach(root, new T.Group()),
    model = bismuth(),
    crystal = model.root
  stage.rotation.x = 0.427
  stage.add(crystal)
  const mat = crystal.children[0].material
  attachTwins(crystal, mat)
  const resting = crystal.quaternion.clone()
  const tipTilt = new T.Quaternion()
  const pivot = new T.Euler()
  const shift = new T.Matrix4()
  const u = mat.uniforms
  u.rise = { value: 0 }
  u.air = { value: 0 }
  u.filmProbe = { value: -1 }
  u.up = { value: v(0, 1, 0).applyQuaternion(crystal.quaternion.clone().invert()) }
  u.labMap = { value: null }
  u.sideKey = { value: 0 }
  stage.add(hopperBench(u.azimuth, u.sideKey))
  mat.defines = { DISK: 1 }
  mat.fragmentShader =
    'uniform float rise,air,sideKey,filmProbe;uniform vec3 up;uniform sampler2D labMap;\n' +
    mat.fragmentShader
      .replace(
        'vec3 n=normalize(N)',
        `
  float dry=dot(up,P)+rise;
  if(dry<-.012)discard;
  vec3 n=normalize(N)`,
      )
      .replace(
        'vec3 metal=palette(f);',
        `
  // Variation in oxide thickness travels from the first exposed ledges to
  // the last. Each facet keeps its own grain when the lamp moves.
  float streak=noise(vec2(C.z*43.,U.z*18.));
  float tarnish=smoothstep(.54,.92,noise(q*6.)*.72+c*.28);
  // Exposure age varies by height and by facet. Oxide grows in a continuous
  // sequence from silver-grey through straw, warm pink, violet and blue.
  float age=air+.116*dry+.041*(a-.5)+.062*C.y-.176;
  float pitsOnEdge=noise(q*11.+.04*c);
  float stepBand=noise(vec2(C.z*7.,(U.z+.036*b)*85.));
  float oxide=smoothstep(-.033,.431,age)*smoothstep(.006,.084,dry);
  float running=max(abs(U.x),abs(U.y));
  float shelf=noise(vec2(C.z*3.1,running*13.+C.x*17.));
  float rim=pow(running,5.);
  float optical=sqrt(.765+.235*pow(abs(dot(n,v)),2.));
  float h=mix(-.119,.389+.463*(f-.22),smoothstep(.117,1.104,age));
  float layer=stepBand-.5+.46*(pitsOnEdge-.5);
  // Grazing rays see a shorter optical path through the oxide. Use one
  // spatially coherent film per terrace, with a thinner, brighter rim.
  h+=.56*(optical-1.)+.056*layer-.023*rim;
  h+=.061*(shelf-.5)+.046*rim+.019*(streak-.5);
  vec3 irid=palette(h);
  // Optional optical control. Surface grain perturbs the reference film.
  if(filmProbe>=0.){
    float delay=filmProbe*(1.+.035*layer-.015*rim+.023*(shelf-.5));
    irid=.06+.94*(.5+.5*cos(6.2831853*delay/vec3(644.,530.,445.)));
    oxide=smoothstep(0.,128.,filmProbe)*smoothstep(.006,.084,dry);
  }
  irid=mix(irid,vec3(.591,.421,.219),tarnish*.69);
  vec3 metal=mix(vec3(.514,.608,.565),mix(irid,vec3(.714,.671,.64),.038+.077*rim),oxide);
  metal*=1.-.41*exp(-dry*26.);
  `,
      )
      .replace(
        'color+=pow(fine,34.)*.25;',
        `
  vec2 uv=vec2(atan(r.z,r.x)/6.283185+.75,asin(clamp(r.y,-1.,1.))/3.14159+.5);
  vec3 lab=textureLod(labMap,uv,2.45+.93*tarnish).rgb;lab=lab/(1.+lab*.428);
  float window=smoothstep(.32,.66,r.z+.41*r.x-.54*r.y);
  float polish=.23+.77*smoothstep(.32,.88,shelf*.55+.45*streak);
  vec3 reflected=metal*(.13+1.28*window+2.92*flash+key*.74)*ao;
  float scallop=1.-smoothstep(.038,.14,abs(running-.859));
  color=mix(color,reflected,.21+.126*polish);
  color*=.517+.59*window+.074*polish;
  color+=metal*lab*(.681+.22*polish)*ao;
  color+=vec3(.979,.901,.782)*(.037*scallop+.153*rim*window)*ao;
  color*=1.-.32*tarnish;
  color*=.93+.13*streak;
  float lip=exp(-dry*24.)*smoothstep(.12,.84,light+.43*flash);
  color+=vec3(.919,.993,.977)*lip*(.42+.53*stepBand)*ao;
  color*=.844+.28*stepBand;
  // Broad softbox in the front facets and narrow lamp images on
  // individual shoulders. Lifted ledges receive the strongest skylight.
  float pane=exp(-abs(r.y+.25*r.z-.334)*8.);
  float rear=pow(max(0.,dot(r,normalize(vec3(-.33,.545,-.734)))),16.);
  float returnLight=exp(-abs(r.x+.52*r.y-.29)*12.);
  vec3 windowLight=vec3(.919,.953,.993);
  // Shallow ledges reflect the working surface. Vary the contact
  // line across each facet as the exposed meniscus drains into a corner.
  float meniscus=smoothstep(.051,.239,dry)*(1.-smoothstep(.215,.582,dry));
  color+=vec3(.328,.476,.5)*meniscus*(.33+.67*stepBand)*rim*ao;
  color*=.892+.264*air+.266*pow(air,3.);
  color+=metal*ao*(.092+.524*pane+.241*returnLight)*(.056+.722*air*air);
  color+=windowLight*ao*(.047*rim+.443*rear+.236*returnLight*contour)*(.233+.604*air);
  color+=metal*ao*(.074+.179*light)*pow(air,3.);
  color*=1.-.083*oxide*(1.-air);
  color/=1.+.054*max(color-.839,0.);
  color+=vec3(.053,.058,.086)*ao*air*air*(.68+.32*rim);
  // In the extraction footage the stairs take turns reflecting the
  // lamp, while adjacent faces stay dark. Intersect the actual reflected
  // ray with two narrow sources and roughen only their local images.
  float bevel=clamp(.73*contour+.37*scallop+.27*rim,0.,1.);
  vec3 plane=reflect(-v,normalize(N));
  plane.xz=mat2(cos(azimuth),sin(azimuth),-sin(azimuth),cos(azimuth))*plane.xz;
  vec3 mirror=mix(plane,r,.264);
  float wrinkle=.011*layer+.019*(streak-.5);
  vec2 beam=vec2(mirror.x+.32*mirror.y+.24*mirror.z+.489,
                 mirror.y-.21*mirror.z+.11*mirror.x-.353);
  beam+=vec2(wrinkle,-wrinkle);
  vec2 spread=vec2(.022,.021);
  vec2 width=spread+min(fwidth(beam)*.171,vec2(.023));
  vec2 bandLight=exp(-pow(abs(beam)/width,vec2(2.)))*spread/width;
  float catchLight=bandLight.x+.853*bandLight.y;
  float scratch=smoothstep(.376,.853,stepBand*.46+shelf*.54);
  float hard=catchLight*(.04+.107*polish+.672*scratch+1.361*bevel);
  float openFace=smoothstep(-.46,.32,r.z+.46*r.x+.12*r.y);
  float dryMetal=smoothstep(.061,.624,dry);
  color*=mix(1.,.717+.348*openFace,dryMetal);
  vec3 source=mix(vec3(1.,.887,.643),vec3(.887,.967,1.),bandLight.y);
  color+=source*hard*ao*(.089+.861*dryMetal)*(1.-.52*tarnish);
  // Dark enamel surroundings and the overhead strip replace broad frontal fill.
  // Keep the terrace normals, roughness and oxide thickness of the daylight view.
  if(sideKey>.5){
    float slice=dot(mirror,normalize(vec3(-.46,.87,.193)))+.018*layer;
    float flare=exp(-pow(abs(slice-.391)/(.036+.089*(1.-polish)),2.));
    float bounce=smoothstep(.1,.9,-r.x+.38*r.y);
    color*=mix(vec3(.034,.021,.044),vec3(.097,.066,.119),bounce);
    color+=ao*vec3(1.,.871,.58)*flare*(.026+.287*bevel+2.02*scratch*scratch);
    color+=source*hard*ao*(1.79+2.46*dryMetal);
    // On the freshly exposed inner steps a second strip is visible
    // through the opening before the warm oxide colours take over.
    float soft=exp(-pow(abs(mirror.x-.3*mirror.z-.257)/.157,2.));
    color+=vec3(.871,.951,1.)*ao*soft*(.16+.72*bevel+.35*scratch)*(1.-oxide*.95);
    float sparkle=smoothstep(.41,.86,stepBand*.54+.46*pitsOnEdge);
    color+=vec3(1.,.859,.613)*(.25+.95*scratch)*ao*pow(pane,.6)*(.04+1.63*bevel+2.77*sparkle*bevel);
    color+=vec3(1.,.945,.931)*ao*returnLight*bevel*(.25+3.381*sparkle);
    color*=1.464-1.026*air*air;
    color+=vec3(.36,.23,.79)*rim*oxide*(.034+.32*returnLight)*ao;
  }
  else {
    // Fine, dry oxide softens the broad return of the overhead window.
    color*=1.-.093*pow(air,7.)*oxide;
  }
  color+=pow(fine,34.)*.21;
 `,
      )
  const bowl = lathe(
    stage,
    metal(0x5a5954, 0.34, 0.83),
    [
      [0.001, -0.39],
      [0.91, -0.39],
      [1.06, -0.37],
      [1.15, -0.299],
      [1.23, -0.18],
      [1.278, -0.015],
      [1.27, 0.021],
      [1.244, 0.027],
      [1.218, 0.01],
      [1.17, -0.103],
      [0.84, -0.31],
      [0.001, -0.315],
    ],
    0,
    -0.57,
  )
  bowl.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 turning;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n turning=position;')
    shader.uniforms.sideKey = u.sideKey
    shader.fragmentShader =
      'uniform float sideKey; varying vec3 turning;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
   #include <color_fragment>
   float arc=turning.y*1283.+1.2*sin(turning.x*15.+turning.z*3.);
   float lathe=sin(arc)*(1.-smoothstep(1.5,5.,fwidth(arc)));
   float freckle=fract(sin(dot(floor(turning*871.),vec3(74.2,81.9,14.4)))*1334.237);
   diffuseColor.rgb*=.89+.15*lathe+.17*freckle;`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
    if(sideKey>.5) {
      float dust=fract(sin(dot(floor(turning*136.),vec3(74.17,17.89,76.93)))*2271.17);
      float stain=sin(6.*turning.x+2.9*turning.z+.23*lathe);
      float lit=smoothstep(-.319,-.069,turning.y);
      float scoured=.76+.32*dust+.21*freckle+.104*stain+.098*lathe;
      float sweep=exp(-abs(turning.x-.66+.18*turning.y)*5.);
      outgoingLight+=vec3(.099,.098,.086)*(scoured+.81*sweep)*(.28+.72*lit);
      outgoingLight+=vec3(1.741,1.825,1.87)*smoothstep(.008,.029,turning.y)*scoured;
    }
    #include <opaque_fragment>`,
        )
  }
  const pools = {
    time: { value: 0 },
    draw: { value: 0 },
    sideKey: u.sideKey,
    level: { value: 0 },
    labMap: u.labMap,
    growth: u.growth,
    air: u.air,
    azimuth: u.azimuth,
    centre: { value: v() },
    grip: { value: v() },
    toCrystal: { value: new T.Matrix3() },
    viewFrame: { value: new T.Matrix3() },
  }
  const bath = lathe(
    stage,
    new T.ShaderMaterial({
      uniforms: pools,
      side: T.DoubleSide,
      vertexShader: `
 uniform float level;
 varying vec3 pos,localEye;
 void main(){pos=position; pos.xz*=1.-level*.018;
 vec4 p=modelViewMatrix*vec4(pos,1.);localEye=transpose(mat3(modelViewMatrix))*(-p.xyz);gl_Position=projectionMatrix*p;}`,
      fragmentShader: liquidFS,
    }),
    [
      [0.0001, 0],
      [0.53, 0],
      [0.978, 0],
      [1.131, 0.001],
      [1.185, 0.008],
      [1.212, 0.019],
      [1.221, 0.02],
    ],
    0,
    -0.599,
  )
  bath.onBeforeRender = (renderer, scene, camera) => {
    shift.multiplyMatrices(camera.matrixWorldInverse, bath.matrixWorld)
    pools.viewFrame.value.setFromMatrix4(shift)
  }
  const pos = crystal.children[0].geometry.attributes.position
  const point = v(),
    apex = v(),
    pinch = v()
  for (let i = 0; i < pos.count; i++) {
    point.fromBufferAttribute(pos, i).applyQuaternion(crystal.quaternion)
    if (point.y > apex.y) apex.copy(point)
  }
  apex.applyQuaternion(resting.clone().invert())
  const clamps = attach(stage, new T.Group())
  const grip = metal(0xc5c3bb, 0.268, 0.893)
  grip.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 shaft;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n shaft=position;')
    shader.fragmentShader =
      'varying vec3 shaft;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float tool=shaft.x*1522.+shaft.z*831.+.39*sin(shaft.y*54.);
      float brush=sin(tool)*(1.-smoothstep(.81,5.,fwidth(tool)));
      float scuff=fract(sin(dot(floor(shaft*721.),vec3(72.34,3.49,171.8)))*1394.773);
      float gleam=smoothstep(.13,.65,abs(normal.x)+.331*normal.y);
      outgoingLight*=.867+.089*brush+.183*scuff;
      outgoingLight+=vec3(.796,.887,.915)*(.05+.23*gleam)*(.91+.27*brush);
      #include <opaque_fragment>`,
      )
  }
  const handles = attach(clamps, new T.Group())
  handles.visible = false
  handles.userData.skipBounds = true
  for (const sign of [-1, 1]) {
    // Extended insulated shafts for the wider workshop view.
    const cover = mesh(
      handles,
      new RoundedBoxGeometry(0.096, 2.14, 0.128, 4, 0.018),
      metal(0x64291e, 0.67, 0.08),
      0.835 + sign * 0.204,
      1.825,
      0.023,
    )
    cover.userData.skipBounds = true
    cover.rotation.z = -0.41 - sign * 0.069
    cover.position.x = 0.226 + sign * 0.078 + Math.sin(0.41 + sign * 0.069) * 1.594
    cover.position.y = 0.467 + Math.cos(0.41 + sign * 0.069) * 1.594
    cover.rotateY(-0.305 + sign * 0.156)
    const arm = mesh(
      clamps,
      new RoundedBoxGeometry(0.064, 1.155, 0.092, 3, 0.008),
      grip,
      0.226 + sign * 0.078,
      0.467,
      0,
    )
    arm.rotation.z = -0.41 - sign * 0.069
    arm.rotateY(-0.305 + sign * 0.156)
    const tip = mesh(
      clamps,
      new RoundedBoxGeometry(0.045, 0.149, 0.09, 3, 0.009),
      grip,
      0.006 + sign * 0.046,
      -0.062,
      0,
    )
    tip.rotation.z = -0.14
    for (let k = 0; k < 4; k++)
      mesh(clamps, new T.BoxGeometry(0.009, 0.011, 0.085), grip, 0.007 + sign * 0.024, -0.108 + k * 0.022, 0)
  }
  // Secondary, incomplete crystallites on the foot; oxide scale remains at the edge.
  const random = seed(8300),
    slag = new T.InstancedMesh(new T.DodecahedronGeometry(1, 0), metal(0xffffff, 0.341, 0.88), 960),
    dummy = new T.Object3D()
  for (let i = 0; i < slag.count; i++) {
    const a = random() * 6.283,
      d = 0.884 + 0.289 * Math.sqrt(random()),
      r = 0.004 + 0.024 * random() ** 2
    dummy.position.set(Math.cos(a) * d, r * 0.082, Math.sin(a) * d)
    dummy.rotation.set(0.45 * random(), -a + 1.41 + 0.85 * random(), 0.41 * random())
    dummy.scale.set(r * 1.6, 0.0035 * random(), r * 0.61)
    dummy.updateMatrix()
    slag.setMatrixAt(i, dummy.matrix)
    slag.setColorAt(
      i,
      new T.Color().setHSL(0.063 + random() * 0.114, 0.31 + random() * 0.53, 0.024 + random() * 0.106),
    )
  }
  bath.add(slag)
  const pointGrip = attach(stage, new T.Group(), 0, -0.56, 0.04)
  const focusPoint = v(),
    upright = v()
  return {
    root,
    focusPoint,
    setFilmProbe(delay) {
      u.filmProbe.value = delay
    },
    setLight: model.setLight,
    setStudio(active) {
      u.sideKey.value = Number(active)
      handles.visible = active
    },
    handle: { object: pointGrip },
    seek(p) {
      const draw = s(p, 0.058, 0.731),
        air = s(p, 0.352, 0.964),
        drop = s(p, 0.21, 0.737)
      const scale = 0.492 + 0.068 * s(p, 0.012, 0.486)
      crystal.scale.setScalar(scale)
      const surface = -0.599 - 0.052 * drop
      // Displacement falls as the crystal leaves the bath. The level and
      // meniscus recede along the wall while the vessel stays on its stand.
      pools.level.value = drop
      slag.scale.set(1 - 0.018 * drop, 1, 1 - 0.018 * drop)
      // Pivot about the captured tip, keeping the jaws on the same terrace.
      const move = s(p, 0.396, 0.947)
      const turn = s(p, 0.677, 0.814) - 0.68 * s(p, 0.822, 0.967)
      // A side grip gives the wrist room to roll the broad lower face
      // into the light, keeping both jaws attached to the same apex.
      const wrist = u.sideKey.value * s(draw, 0.45, 0.983)
      const roll = wrist * (0.126 + 0.232 * Math.sin(19.4 * p + 0.913))
      // Slight torsion while breaking the surface tension. Rotate the
      // forceps and crystal together about the very same clamped apex.
      const release = s(draw, 0.018, 0.127) * (1 - s(draw, 0.136, 0.371))
      const twist = 0.311 * move + 0.185 * turn + 0.047 * Math.sin(24 * p) * move - 0.038 * release
      pivot.set(
        -0.064 * move + 0.102 * turn + 0.387 * roll,
        twist + roll,
        -0.048 * move -
          0.087 * turn +
          0.021 * Math.sin(14 * p) * draw +
          0.033 * release +
          0.084 * wrist -
          0.206 * roll,
      )
      tipTilt.setFromEuler(pivot)
      crystal.quaternion.copy(tipTilt).multiply(resting)
      clamps.quaternion.copy(tipTilt)
      pinch.copy(apex).applyQuaternion(crystal.quaternion).multiplyScalar(scale)
      const crest = surface + 0.039 + draw * 1.624 + 0.017 * move * Math.sin(17.42 * p)
      crystal.position.set(
        -0.074 * draw + 0.056 * move * Math.cos(14 * p) + 0.017 * release,
        crest - pinch.y,
        0.02 + 0.052 * move,
      )
      u.up.value.set(0, 1, 0).applyQuaternion(tipTilt.copy(crystal.quaternion).invert())
      u.rise.value = (crystal.position.y - surface) / scale
      u.air.value = air
      model.update(0, 0.21 * s(p, 0.54, 0.925), { x: 0.24 * p, y: 0.11 * p })
      bath.position.y = surface
      pools.time.value = p
      pools.draw.value = draw
      pools.centre.value.copy(crystal.position).sub(bath.position)
      pools.toCrystal.value.setFromMatrix4(shift.makeRotationFromQuaternion(tipTilt)).multiplyScalar(1 / scale)
      slag.rotation.y = 0.056 * draw + 0.013 * Math.sin(14 * p) * draw
      clamps.position.copy(pinch).add(crystal.position)
      clamps.position.addScaledVector(upright.set(0, 1, 0).applyQuaternion(clamps.quaternion), 0.037)
      pools.grip.value.copy(clamps.position).sub(bath.position)
      pointGrip.position.copy(clamps.position)
      focusPoint.copy(crystal.position)
      focusPoint.y = Math.max(surface + 0.17, focusPoint.y + 0.142)
      focusPoint.x -= 0.146
      focusPoint.z += 0.26
      focusPoint.applyEuler(stage.rotation).multiplyScalar(0.738)
    },
  }
}
