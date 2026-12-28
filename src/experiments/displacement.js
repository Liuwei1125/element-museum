import { manualDip } from './dip-history.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { darkField } from './macro-vessels.js'
import { mesh, v, s, seed, metal, attach } from './energy.js'

// Fe and Cu share this secondary exhibit. The iron strip dips into a fixed
// bath. All copper sites are parameterised on its surface, never on the screen.
export const displacementData = {
  title: '铁片上的铜',
  kind: '置换',
  color: '#ffb183',
  stages: ['浸入溶液', '铜层析出', '碎屑沉降'],
  note: '铁进入溶液，铜离子在铁片上还原成红褐色的金属铜。转动铁片，观察浸没线两侧的光泽和杯底的碎屑。沉积过程已加速。',
}
const glsl = `
varying vec3 P,N,V;
uniform float age,wet,limit,waterY,clock;
uniform float dipMode;
uniform vec3 heightFrame;
uniform sampler2D dipProfile;
float hash(vec2 p){
 vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float fb(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
`
// A water-filled cylindrical vessel magnifies across its axis, with very
// little power along it. Use the paraxial image on both sides of the
// contact line. This changes apparent position, never immersion history.
const lens = `
uniform vec3 opticalAxis;
vec4 waterImage(vec4 p){
  float x=dot(p.xy,opticalAxis.xy)-opticalAxis.z*p.z;
  p.xy+=.184*x*opticalAxis.xy;
  return p;
}`
const stripVertex =
  lens +
  `
varying vec3 P,N,V;
void main(){
 P=position;
 N=normalMatrix*normal;
 vec4 p=modelViewMatrix*vec4(P,1.);
 V=-p.xyz;
 #if SUBMERGED
   p=waterImage(p);
 #endif
 gl_Position=projectionMatrix*p;
}`
// Loose flakes and attached nodules follow the same lens as the wet strip.
// Keep the real view vector for lighting and the real depth for sorting.
function refractCopper(shader, u, pinned) {
  shader.uniforms.opticalAxis = u.opticalAxis
  shader.uniforms.waterY = u.waterY
  shader.uniforms.heightFrame = u.heightFrame
  shader.vertexShader =
    lens +
    '\nuniform float waterY; uniform vec3 heightFrame;\n' +
    shader.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      ${pinned ? 'if(origin.y-heightFrame.x*origin.x<waterY)' : ''}
        gl_Position=projectionMatrix*waterImage(mvPosition);`,
    )
}

const vert = `varying vec3 P,N,V;void main(){P=position;N=normalMatrix*normal;
vec4 p=modelViewMatrix*vec4(P,1.);V=-p.xyz;gl_Position=projectionMatrix*p;}`
function layer(g, uniforms, body, order, opts = {}) {
  const mat = new T.ShaderMaterial({
    uniforms,
    vertexShader: vert,
    transparent: true,
    depthWrite: false,
    fragmentShader: glsl + 'void main(){vec3 n=normalize(N),v=normalize(V),r=reflect(-v,n);' + body + '}',
    ...opts,
  })
  const o = mesh(g, new T.BufferGeometry(), mat)
  o.renderOrder = order
  return o
}
function bath(root, u) {
  // Ground, thick foot and rolled lip. Distinct front/back highlights keep the
  // depth of the vessel legible through the blue, increasingly depleted solution.
  const glass = darkField(root, {
    radius: 1,
    level: 0.512,
    top: 0.92,
    base: -0.987,
    color: 0x187cc9,
    backlight: 0.72,
    impact: 0.028,
    diffusion: 1,
  })
  // A small amount of forward scatter from fines, strongest just above the foot.
  const plume = layer(
    root,
    u,
    `
 float h=clamp((P.y+.72)*.83,0.,1.);
 vec2 st=P.xy*vec2(2.9,2.62)+vec2(age,age*1.52);
 vec2 w=vec2(fb(st),fb(st+1.27));
 float c=fb(st+2.12*w)*.47+.32*fb(st*2.+1.84*w)+.21*fb(st*7.+w);
 float clear=smoothstep(.204,.803,age);
 float fog=clear*(.31+.59*c*c)*(1.-h*.69);
 float rim=abs(dot(n,v));
 // Fine suspended material crossing the strip. The swirls are attached to
 // the bath, not to the camera. Different rates break the repeating bands.
 vec2 drift=vec2(P.x*5.1-P.y*1.76,P.y*2.13+clock*3.7);
 drift+=vec2(fb(drift*.9+w),fb(1.43*w+drift.yx));
 float fibers=fb(drift*vec2(3.23,1.27)+c*.82);
 float haze=pow(max(.0,fibers*.53+.47*c),3.)*smoothstep(.06,.55,age);
 // Diffuse scatter is stronger in the wake of the dipping strip. A
 // neutral, faintly green return replaces the blue transmitted light.
 float fold=exp(-abs(P.x-.355*P.y-.144*fb(st+1.31*w))*3.8);
 float wake=fold*smoothstep(.091,.503,age)*(1.-.74*clear);
 vec3 col=mix(vec3(.039,.289,.427),vec3(.553,.711,.673),.791*clear+.204*c);
 col+=vec3(.231,.207,.187)*wake*(.69+.31*fibers);
 col+=vec3(.19,.17,.11)*haze;
 // A broad shadow below the surface and a much narrower line of bounced
 // light cross the wake. The reflected strip only develops on immersion.
 float band=exp(-abs(P.y-.578-.013*sin(7.5*P.x)) * 14.);
 float returned=exp(-abs(P.x+.44+.185*P.y+.063*fibers)*19.);
 float companion=exp(-abs(P.x+.397+.187*P.y+.039*fibers)*34.);
 float lens=wet*(1.-.76*clear)*(.4+.45*rim);
 vec3 ambient=vec3(.022,.158,.233);
 float amount=(.03+.56*fog+.447*haze+.143*wake)*(.46+.49*rim);
 amount+=.193*band*wet+.178*(1.-wet);
 col=mix(col,ambient,clamp(1.-wet+band*.75,0.,1.));
 col+=vec3(.153,.191,.198)*lens;
 col+=vec3(.53,.711,.756)*lens*(1.69*returned-.73*companion)*(.43+.57*c);
 gl_FragColor=vec4(col,min(.68,amount+.054*lens));`,
    3,
    { side: T.FrontSide },
  )
  plume.geometry = new T.CylinderGeometry(0.964, 0.955, 1.413, 156, 1, true)
  plume.position.y = -0.198
  const foot = layer(
    root,
    u,
    `
 float radius=length(P.xz);
 // As the strip rises, its shadow retreats and receives more fill.
 float lift=max(0.,limit-waterY);
 vec2 centre=vec2(-.219-.054*lift,.038+.07*lift);
 float dist=length((P.xz-centre)*vec2(.89,1.44));
 float sh=1.-wet*.68*(1.-smoothstep(.079,.423+.28*lift,dist))*exp(-1.7*lift);
 // A curved focus on the support, strongest opposite the rear softbox.
 float rim=pow(radius,5.);
 float noise=fb(P.xz*128.);
 float heel=.824+.016*fb(P.xz*10.)+.008*sin(33.*P.x+noise);
 float clear=smoothstep(.199,.751,age);
 float ripple=exp(-7.*wet)*wet*17.*sin(29.*P.z+41.*wet+2.4*P.x);
 vec2 hit=(P.xz-vec2(.242+.037*ripple,.108))*vec2(1.43,1.186);
 float beam=exp(-dot(hit,hit)*5.5);
 float split=abs(P.z-.13+P.x*P.x*.47+.024*fb(P.xz*41.));
 float fringe=abs(sin(37.*P.z-26.*P.x*P.x+3.6*fb(P.xz*14.)));
 float caustic=beam*(.449+1.81*exp(-split*18.)+.365*noise+.186*fringe);
 float star=exp(-31.*abs(radius-heel))*smoothstep(.0,.6,-P.x+P.z*.52);
 vec3 col=mix(vec3(.063,.154,.182),vec3(.225,.379,.356),clear);
 col*=(.84+.31*noise+.86*rim+.27*fb(P.xz*6.))*sh;
 col+=vec3(.663,.911,.96)*(caustic*(1.004-.663*clear)+.27*star+.12*exp(-53.*abs(radius-.938)));
 col+=vec3(.19,.249,.231)*clear*(.74+.32*noise)*exp(-abs(P.z+.11)*2.6);
 col+=vec3(.36,.64,.68)*(.14+.11*fb(P.xz*21.))*exp(-17.*split);
 gl_FragColor=vec4(col,.93);`,
    0,
    { side: T.DoubleSide, transparent: false, depthWrite: true },
  )
  foot.geometry = new T.CylinderGeometry(0.967, 0.955, 0.046, 160)
  foot.position.y = -0.933
  return glass
}
export function displacement() {
  const root = new T.Group(),
    rand = seed(26129),
    u = {
      opticalAxis: { value: new T.Vector3() },
      waterY: { value: 0 },
      clock: { value: 0 },
      limit: { value: 0.448 },
      age: { value: 0 },
      wet: { value: 0 },
    }
  const rig = attach(root, new T.Group())
  rig.rotation.x = 0.116
  const refract = bath(rig, u)
  const bar = attach(rig, new T.Group())
  bar.rotation.z = -0.352
  bar.rotation.y = -0.285
  const axisView = new T.Matrix4()
  const trackLens = (_, scene, camera) => {
    const m = axisView.multiplyMatrices(camera.matrixWorldInverse, rig.matrixWorld).elements
    const scale = Math.hypot(m[4], m[5], m[6]) || 1
    const x = m[5] / scale,
      y = -m[4] / scale
    u.opticalAxis.value.set(x, y, (x * m[12] + y * m[13]) / Math.min(-0.001, m[14]))
  }
  const steelBody = `
 float coord=P.y-heightFrame.x*P.x;
 vec2 q=P.xy+P.z*vec2(.7,.01);
 float grain=fb(q*vec2(885.,16.)),scratch=fb(q*vec2(241.,4.3));
 float pit=fb(q*33.+fb(q*13.))*.58+fb(q*121.)*.22+.2*fb(q*450.);
 float roll=fb(q*vec2(11.,4.3)+.31*pit);
 n=normalize(n+vec3(.082*(grain-.5),.052*(scratch-.5),.045*(pit-.5)));
 r=reflect(-v,n);
 float spec=pow(max(.0,1.-abs(r.x-.09)*.45),7.);
 float gloss=.214+.072*grain+.059*scratch+.182*roll+.366*spec;
 gloss+=.38*exp(-54.*abs(r.x+.264))+.24*exp(-16.*abs(r.x-.71));
 vec3 col=vec3(.936,.968,1.)*gloss;
 float localAge=age,damp=1.;
 float mask=step(coord,limit);
 if(dipMode>.5){
   vec2 history=texture2D(dipProfile,vec2((coord-heightFrame.y)*heightFrame.z,.5)).rg;
   localAge=history.x;
   damp=history.y;
 }
 // Small, dark islands coalesce into a continuous burnished film. Near the
 // maximum immersion height a pinned liquid edge leaves a narrower matte band.
 float edge=pow(min(1.,abs(P.x)*9.8),5.);
 float contact=limit-coord+.0046*edge-.0016*scratch;
 mask*=smoothstep(-.001,.003,contact);
 float dep=smoothstep(.559,.74,pit+.514*localAge+edge*.081)*smoothstep(0.,.27,localAge)*mask;
 vec2 aq=P.xy*vec2(201.,183.);
 float softness=1.-smoothstep(.43,2.1,length(fwidth(aq)));
 float sponge=mix(.53,fb(aq+fb(aq*1.77)*.9),softness);
 float vein=fb(q*vec2(32.,17.)+pit*.99);
 float full=smoothstep(.21,.91,localAge);
 dep=mix(dep,mask*.997,full);
 float stain=(1.-smoothstep(.001,.074,contact))*.24+.076*(1.-sponge);
 vec3 young=mix(vec3(.225,.069,.051),vec3(.722,.274,.145),.67*vein+.33*sponge);
 vec3 mature=mix(vec3(.45,.219,.179),vec3(.817,.481,.399),.64*roll+.198*vein+.162*scratch);
 vec3 coat=mix(young,mature,full)*(.72+.18*pit+.46*spec+.087*sponge-stain);
 col=mix(col,coat,dep);
 float gap=coord-waterY-.0056*edge+.0019*(grain-.5);
 float underwater=1.-smoothstep(-.004,.004,gap);
 float meniscus=exp(-abs(gap)*253.);
 // Rivulets follow gravity. The moving front thins and breaks into
 // capillary streaks instead of uniformly glazing the exposed film.
 float channel=(P.x+heightFrame.x*P.y)*89.+fb(q*31.)*.56;
 float stream=fb(vec2(channel,P.y*10.7+clock*8.2));
 float lobe=fb(vec2(channel*.413+pit*.453,P.y*27.+clock*14.6));
 float slope=exp(-abs(stream-.621+.104*lobe)*22.);
 float fringe=exp(-abs(stream-.578+.104*lobe)*34.);
 float wetFilm=damp*(1.-underwater)*mask*step(0.,contact);
 float runoff=smoothstep(.648,.91,stream)*wetFilm*(.36+.78*lobe);
 float line=exp(-abs(contact-.005-scratch*.004)*366.)*wetFilm;
 float rivulet=wetFilm*smoothstep(.231,.691,lobe);
 col*=1.-wetFilm*(.047+.093*stream)-.181*rivulet*fringe;
 col+=vec3(.261,.22,.189)*slope*rivulet*(.33+spec);
 // The lamp bends through the narrow meniscus at the metal. Its dark
 // return sits just below a narrow, slightly scalloped catchlight.
 float shade=exp(-abs(gap+.013+.003*pit)*64.);
 float glimmer=exp(-abs(gap+.021+.004*pit)*184.);
 float lipShadow=exp(-abs(gap+.177-.031*roll-.031*P.x)*7.8);
 col*=1.-.409*shade;
 // Under water the bright arc is projected onto both the iron and the copper;
 // above the contact line a thin moving sheet reflects the edge of the lamp.
 float lens=gap+.588-5.6*P.x*P.x+.039*r.y+.012*roll;
 lens+=.043*sin(19.*clock+.9*P.x)*(1.-smoothstep(.1,.51,clock));
 float arc=exp(-abs(lens)*29.)*(.48+.52*roll);
 float chord=1.-smoothstep(.053,.107,abs(P.x));
 float focus=exp(-abs(lens+.021+.006*pit)*74.)*chord;
 float pin=exp(-abs(lens+.048+.022*P.x)*57.);
 float beam=exp(-lens*lens*8.);
 vec3 immersed=col*vec3(.462,.612,.633)*(.795+.265*beam)+vec3(.004,.073,.071);
 float gleam=exp(-abs(lens-.026-.007*scratch)*108.)*smoothstep(.023,.078,P.x+.11);
 immersed*=1.-.23*pin-.351*lipShadow;
 immersed+=vec3(.61,.77,.752)*(.385*arc+.113*gleam+.087*beam+.189*focus+.144*glimmer);
 immersed+=vec3(.063,.047,.035)*full*beam;
 col=mix(col,immersed,underwater);
 col+=vec3(.814,.96,1.)*(.31*runoff+.39*meniscus+.183*line+.094*wetFilm*spec);
 col+=pow(max(.0,1.-abs(dot(n,v))),3.)*.35;
 #if SUBMERGED
   if(coord>waterY)discard;
 #else
   if(coord<=waterY)discard;
 #endif
 gl_FragColor=vec4(col,1.);`
  const steelGeometry = new RoundedBoxGeometry(0.207, 2.025, 0.079, 4, 0.017)
  for (const submerged of [0, 1]) {
    const steel = layer(bar, u, steelBody, 0, {
      vertexShader: stripVertex,
      transparent: false,
      depthWrite: true,
      defines: { SUBMERGED: submerged },
    })
    steel.geometry = steelGeometry
    steel.onBeforeRender = trackLens
  }
  const ironGrip = attach(bar, new T.Group(), 0, -0.809, 0)
  const n = 5610,
    geo = new T.IcosahedronGeometry(1, 1)
  // Roughly nodular aggregates. Break the common silhouette and use a
  // different polish on adjacent microfacets.
  const a = geo.attributes.position
  for (let j = 0; j < a.count; j++) {
    const x = a.getX(j),
      y = a.getY(j),
      z = a.getZ(j)
    const k = 0.965 + 0.11 * Math.cos(z * 8 + x * 4) + 0.185 * Math.sin(y * 11 - z * 6 + x * 9)
    a.setXYZ(j, k * x, k * y, k * z)
  }
  geo.computeVertexNormals()
  const smooth = new T.Vector3()
  for (let j = 0; j < a.count; j++) {
    const n = geo.attributes.normal
    smooth.fromBufferAttribute(a, j).normalize().lerp(v().fromBufferAttribute(n, j), 0.69).normalize()
    n.setXYZ(j, ...smooth.toArray())
  }
  const copper = metal(0xffe1da, 0.462, 0.67)
  // Growth terraces and tool-side contact shade in the local frame of each nodule.
  copper.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 nodule; varying vec3 origin;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n nodule=position; origin=instanceMatrix[3].xyz;',
      )
    refractCopper(shader, u, true)
    shader.fragmentShader =
      'uniform float waterY; varying vec3 nodule; varying vec3 origin;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     float theta=dot(origin,vec3(167.1,91.7,25.3));
     float scar=sin(theta+dot(nodule,vec3(10.3,3.7,7.7)));
     float stepLine=sin(theta*1.32+dot(nodule,vec3(23.,9.,13.))+scar*1.4);
     float nearSteel=smoothstep(.028,.066,abs(origin.z));
     float flake=smoothstep(.45,.91,stepLine)*(1.-smoothstep(.41,1.68,fwidth(stepLine)));
     vec3 beam=reflect(-normalize(vViewPosition),normal);
     float glint=pow(max(.0,dot(beam,normalize(vec3(-.66,.39,.61)))),52.);
     float edge=pow(max(.0,dot(beam,normalize(vec3(.62,.67,.35)))),19.);
     float patina=sin(72.*origin.x+24.*origin.y+.96*scar);
     outgoingLight*= (.62+.31*nearSteel+.058*scar+.13*flake+.13*patina);
     float depth=waterY-origin.y+.367*origin.x;
     float wet=smoothstep(-.003,.003,depth);
     outgoingLight*=mix(vec3(.937,.893,.882),vec3(.418,.561,.601),wet);
     outgoingLight+=vec3(.002,.031,.036)*wet;
     outgoingLight+=vec3(1.,.688,.44)*(.64*glint+.24*edge)*(1.-.72*wet);
     outgoingLight+=vec3(.023,.009,.004)*(.56+.41*scar);
     #include <opaque_fragment>`,
      )
  }
  const grains = new T.InstancedMesh(geo, copper, n)
  grains.frustumCulled = false
  grains.onBeforeRender = trackLens
  bar.add(grains)
  const clusters = []
  for (let j = 0; j < 218; j++) {
    let x = rand() * 0.196 - 0.098,
      y = -0.997 + rand() * 1.275
    const side = rand() < 0.72 ? 1 : -1
    if (rand() < 0.44) x = (rand() < 0.5 ? -1 : 1) * (0.09 + rand() * 0.019)
    clusters.push({
      x,
      y,
      side,
      size: (0.0038 + 0.0151 * rand() ** 3.4) * (0.93 + 0.21 * Math.cos(y * 13 + x * 17)),
      at: 0.225 + rand() * 0.396 + 0.052 * y,
    })
  }
  const sites = Array.from({ length: n }, (_, i) => {
    const c = clusters[Math.floor(rand() * clusters.length)]
    const m = rand() ** 2,
      large = i < 518
    // Constrain each aggregate to the rounded steel surface. The roughest
    // sites live near the edges. Few stand proud of the central copper film.
    const x = T.MathUtils.clamp(c.x + (rand() - 0.5) * 0.032, -0.102, 0.102),
      y = Math.max(-1.003, c.y + (rand() - 0.5) * 0.092)
    const rough = rand()
    const a = Math.min(0.96, rand() * 0.56 + 0.36)
    const sz =
      (large ? c.size * (0.223 + rand() * 0.48) : 0.0011 + rand() ** 2 * 0.0045) *
      (0.61 + 0.47 * (x / 0.102) ** 4)
    const inset = Math.max(0, Math.abs(x) - 0.0865)
    const z = c.side * (0.0225 + Math.sqrt(0.017 ** 2 - inset ** 2) + sz * (rough * 0.23 - 0.139))
    const color = new T.Color().setRGB(
      a * (0.89 + rand() * 0.16),
      a * (0.217 + rand() * 0.175),
      a * (0.076 + rand() * 0.073),
    )
    grains.setColorAt(i, color)
    return [
      x,
      Math.min(0.31 + x * 0.37, y),
      z,
      sz,
      c.at + m * 0.18,
      rand() * 4,
      rand() * 5,
      0.28 + 0.69 * rand(),
      0.9 + rand() * 0.42,
    ]
  })
  const drops = new T.InstancedMesh(geo, metal(0xec9566, 0.343, 0.78), 485)
  drops.frustumCulled = false
  drops.material.onBeforeCompile = (shader) => refractCopper(shader, u, false)
  drops.onBeforeRender = trackLens
  rig.add(drops)
  const debris = Array.from({ length: drops.count }, (_, i) => {
    const index = Math.floor(rand() * sites.length)
    const [x, y, z] = sites[index]
    const init = v(x, y, z)
      .applyQuaternion(bar.quaternion)
      .add(v(0.054, 0.207, 0))
    const a = rand() * 6.28,
      len = 0.036 + 0.4 * rand() ** 2
    const end = v(init.x * 0.61 - 0.088 + Math.cos(a) * len, -0.909 + rand() * 0.009, Math.sin(a) * len * 0.74)
    drops.setColorAt(i, new T.Color().setScalar(0.31 + rand() * 0.83))
    return [
      init,
      end,
      Math.max(sites[index][4] + 0.084, 0.359 + 0.457 * rand()),
      0.072 + 0.136 * rand(),
      a,
      0.0014 + 0.0068 * rand() ** 2,
      index,
    ]
  })
  const beads = []
  const film = attach(bar, new T.Group(), 0, 0, -0.0145)
  for (let i = 0; i < 43; i++) {
    const x = rand() * 0.212 - 0.106,
      b = mesh(
        film,
        new T.SphereGeometry(1, 15, 10),
        metal(0xcaefff, 0.105, 0.59, { transparent: true, opacity: 0.62, depthWrite: false }),
      )
    b.renderOrder = 4
    beads.push([b, x, rand() * 0.224, 0.002 + rand() ** 3 * 0.009])
  }
  const tmp = new T.Object3D(),
    focusPoint = v()
  const handle = {
    object: ironGrip,
    reset() {
      this.depth = 1
    },
  }
  return {
    root,
    handle,
    focusPoint,
    deposits: { z: 29, layers: [grains, drops] },
    ...manualDip({ bar, handle, u, grains, sites, drops, debris, beads, focusPoint, refract, tmp }),
    seek(p) {
      if (u.dipMode.value) return
      const down = s(p, 0, 0.231),
        lift = s(p, 0.792, 0.988)
      const depth = handle.depth ?? 1
      const stop = (1 - depth) * 0.65
      const shift = 1.33 * (1 - down) + stop + 0.532 * lift
      bar.position.set(0.054 + 0.076 * (1 - down), 0.207 + shift, 0)
      bar.rotation.y = -0.285 + 0.26 * lift
      refract(p, 0.56 - 0.428 * s(p, 0.24, 0.91))
      u.wet.value = down
      u.age.value = s(p, 0.123, 0.83)
      u.waterY.value = (0.305 - shift) / Math.cos(bar.rotation.z)
      u.limit.value = (0.305 - shift + 0.532 * lift) / Math.cos(bar.rotation.z)
      u.clock.value = p
      for (const [b, x, h, r] of beads) {
        b.position.set(
          x,
          u.limit.value + u.heightFrame.value.x * x - h - (0.024 + r * 6) * lift * lift,
          0.054 + r * 0.17,
        )
        b.visible = lift > 0.025 && 0.532 * lift > h + (0.024 + r * 6) * lift * lift + 0.003
        b.scale.set(r, r * (1 + 0.65 * lift), r * 0.77)
      }
      focusPoint.set(-0.103, 0.015 + shift * 0.56, 0.04)
      for (let i = 0; i < n; i++) {
        const [x, y, z, sz, t, a, b, f, k] = sites[i],
          g = sz * s(p, t, t + 0.186)
        if (y - u.heightFrame.value.x * x + 1.85 * sz > u.limit.value || g < 0.00005) {
          tmp.scale.setScalar(0)
        } else {
          tmp.position.set(x, y, z)
          tmp.rotation.set(a, b, a * b)
          tmp.scale.set(g * k, g * f, g)
        }
        tmp.updateMatrix()
        grains.setMatrixAt(i, tmp.matrix)
      }
      grains.instanceMatrix.needsUpdate = true
      debris.forEach(([from, to, t, d, a, r], i) => {
        const k = Math.min(1, Math.max(0, (p - t) / d))
        const fall = k * (0.74 + 0.26 * k)
        tmp.position.lerpVectors(from, to, fall)
        tmp.position.y += stop * (1 - fall)
        const active = Math.sin(k * Math.PI)
        tmp.position.x += (Math.sin(a + k * 7) * 0.027 + 0.037 * Math.sin(17 * p + from.y * 5)) * active
        tmp.position.z += (0.021 * Math.cos(a * 1.17 + k * 9) + 0.034 * Math.cos(21 * p + from.x * 6)) * active
        tmp.rotation.set(1.57 + 3.2 * (1 - k), a, 6 * k)
        const f = from.y + stop > 0.491 ? 0 : r * s(p, t, t + 0.012)
        tmp.scale.set(f, 0.69 * f, 0.24 * f)
        tmp.updateMatrix()
        drops.setMatrixAt(i, tmp.matrix)
      })
      drops.instanceMatrix.needsUpdate = true
    },
  }
}
