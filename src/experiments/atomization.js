import * as T from 'three'
import { mesh, seed, tau } from './energy.js'

// Potassium only. A fine, fast fraction gets carried out of the dish
// before the large droplets reach their apex. Each ligament sheds a
// correlated fan, with the smaller grains braking first. Both ends of
// the open shutter are evaluated in 3D so the projection survives a
// camera orbit, an off-axis throw, and a backward step through the burst.
export function atomization(tank) {
  const rand = seed(151911)
  const g = new T.InstancedBufferGeometry()
  const rect = new T.PlaneGeometry(2, 2)
  g.setIndex(rect.index)
  g.setAttribute('position', rect.attributes.position)
  const rays = [],
    profile = [],
    eddies = []
  const centered = () => rand() + rand() + rand() - 1.5
  for (let i = 0; i < 26; i++) {
    const phase = tau * rand()
    const rise = 0.09 + 0.83 * rand() ** 1.64
    const lag = 0.00227 * rand() ** 2
    const speed = 0.66 + 0.71 * rand()
    const spread = 0.087 + 0.227 * rand() ** 2
    for (let j = 0; j < 30; j++) {
      const theta = phase + spread * centered()
      const r = speed * (0.56 + 0.81 * rand())
      const dy = Math.max(0.036, rise + spread * centered())
      const drop = rand() ** 2
      // A short roll in one ligament is shared by neighbouring grains.
      // The different velocities stretch the roll along their trajectories.
      eddies.push(phase, rise, spread)
      rays.push(r * Math.cos(theta), dy * r, r * Math.sin(theta), lag + 0.00141 * rand())
      profile.push(0.056 + 0.118 * rand(), 0.121 + drop * 0.062, 0.008 + 0.052 * rand(), 0.52 + 0.94 * drop)
    }
  }
  // A second, flatter fan crosses the water through air pushed back
  // from the nearest glass wall. The near-normal camera resolves it as
  // intermittent white tails. It foreshortens from the side.
  for (let i = 0; i < 11; i++) {
    const azimuth = 1.196 * centered()
    const delay = 0.00017 + 0.00226 * rand()
    const spread = 0.101 + 0.277 * rand() ** 2
    const height = 0.108 + 0.33 * rand()
    const speed = 0.842 + 0.528 * rand()
    for (let j = 0; j < 14; j++) {
      const phi = azimuth + spread * centered()
      eddies.push(-1 - i, height, spread)
      rays.push(Math.cos(phi), height + 0.055 * centered(), Math.sin(phi), delay + 0.00061 * rand())
      profile.push(
        0.063 + 0.082 * rand(),
        0.05 + 0.134 * rand(),
        0.027 + 0.094 * rand(),
        speed * (1 + 0.188 * centered()),
      )
    }
  }
  g.setAttribute('eddy', new T.InstancedBufferAttribute(new Float32Array(eddies), 3))
  g.setAttribute('jet', new T.InstancedBufferAttribute(new Float32Array(rays), 4))
  g.setAttribute('profile', new T.InstancedBufferAttribute(new Float32Array(profile), 4))
  g.instanceCount = rays.length / 4
  // A low-frequency mass field, sampled at the actual 3D point on
  // each trail. Neighbouring ligaments pass behind the same dense eddy.
  const n = 32
  const pixels = new Uint8Array(n * n * n * 4)
  for (let i = 0; i < pixels.length; i++) pixels[i] = 256 * rand()
  const mist = new T.Data3DTexture(pixels, n, n, n)
  mist.wrapS = mist.wrapT = mist.wrapR = T.RepeatWrapping
  mist.magFilter = mist.minFilter = T.LinearFilter
  mist.needsUpdate = true
  const uniforms = { center: { value: new T.Vector3() }, time: { value: 0 }, mist: { value: mist } }
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms,
    vertexShader: `
      attribute vec4 jet,profile;
      attribute vec3 eddy;
      uniform vec3 center;
      uniform float time;
      varying vec2 coord;
      varying float density;
      varying float agitate; varying vec3 pos;
      vec3 viewAt(float t){
        if(eddy.x<0.){
          vec2 axis=normalize(-center.xz+.0001);
          vec2 plane=mat2(axis,vec2(-axis.y,axis.x))*jet.xz;
          float reach=profile.w*(.113+4.76*(1.-exp(-t*264.)));
          float bend=eddy.x*5.4+reach*4.46;
          vec3 x=center+vec3(plane.x,jet.y,plane.y)*reach;
          x.xz+=vec2(plane.y,-plane.x)*sin(bend)*(.024+.052*reach);
          x.y+=.036+.052*reach*cos(bend*.66);
          return (modelViewMatrix*vec4(x,1.)).xyz;
        }
        float transport = profile.w*(.123+1.99*(1.-exp(-t*257.))+1.14*(1.-exp(-t*16.)));
        vec3 x = center + jet.xyz*transport;
        float arc=transport*length(jet.xyz);
        float roll=eddy.x*5.11+arc*3.79-27.*t;
        float twist=sin(roll)+.54*sin(2.16*roll+eddy.y);
        x.xz+=vec2(-jet.z,jet.x)*(.042+.37*eddy.z)*twist*min(1.,arc);
        x.y+=.031*arc*cos(roll)-32.*t*t+.034;
        return (modelViewMatrix * vec4(x,1.)).xyz;
      }
      void main(){
        float age = time-jet.w;
        if(age<=0.||age>=.124||(eddy.x<0.&&age>=.031)){
          gl_Position=vec4(2.,2.,2.,1.);
          return;
        }
        float t = max(.0,age);
        float shutter = (.00048 + .137*t)*(.59+.54*profile.w);
        if(eddy.x<0.)shutter=.00066+.16*t;
        vec3 b = viewAt(t);
        vec3 a = viewAt(max(.0,t-shutter));
        // Keep the depth gradient along the ray. A jet behind the rim
        // must still pass the depth test at its tip.
        vec2 d = normalize(b.xy/max(.001,abs(b.z))-a.xy/max(.001,abs(a.z))+.000001);
        vec3 x = mix(a,b,position.x*.5+.5);
        float width = profile.x*(1.27+.33*sin(eddy.x*5.03)) + profile.y*(1.-exp(-t*42.));
        x.xy += width*(position.y*vec2(-d.y,d.x)+position.x*d);
        float extinction = 1.-smoothstep(.008,.124,t);
        if(eddy.x<0.)extinction=1.-smoothstep(.005,.031,t);
        density=profile.z*extinction*smoothstep(.0,.00051,age);
        pos=(inverse(modelViewMatrix)*vec4(x,1.)).xyz-center;
        agitate=eddy.x*4.87+length(b-a)*3.81+t*19.;
        coord=position.xy;
        gl_Position=projectionMatrix*vec4(x,1.);
      }`,
    fragmentShader: `
      uniform highp sampler3D mist;uniform float time;
      varying vec2 coord;
      varying float density;
      varying float agitate; varying vec3 pos;
      void main(){
        if(abs(coord.y)>.94||abs(coord.x)>.991)discard;
        float veil=.71+.47*sin(agitate+coord.x*2.9+coord.y*3.62);
        float d=length(pos);
        vec3 u=pos*.079-vec3(.108,24.*time,.169);
        vec3 fold=texture(mist,u*.532).xyz-.5;
        vec3 wake=texture(mist,u*1.47+.069*fold).xyz-.5;
        vec3 dust=texture(mist,u*3.91+.127*wake).xyz-.5;
        float shadow=smoothstep(-.272,.209,fold.y+.7*wake.x+.27*dust.y);
        float filament=smoothstep(-.15,.237,.4*fold.z+.85*wake.z+.68*dust.z);
        float gap=.11+1.19*shadow+.39*filament;
        float shade=(1.-smoothstep(.36,2.7,d)*.61)*gap;
        float distort=.081*fold.x+.06*dust.y;
        float v=coord.y+distort;
        float skirt = exp(-4.95*v*v);
        float core = exp(-32.*v*v);
        float opacity = density*(skirt+.24*core)*(1.-coord.x*coord.x)*(.31+veil);
        opacity*=shade;
        gl_FragColor=vec4(vec3(.761,.842,.914)*(.67+.42*filament),opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const spray = mesh(tank, g, m)
  spray.frustumCulled = false
  spray.renderOrder = 12
  return (p, burst) => {
    const a = p - 0.44515
    spray.visible = a > 0 && a < 0.128
    uniforms.center.value.copy(burst)
    uniforms.time.value = a
  }
}

// A thin film left behind by the largest fragments that clear the lip.
// A wet footprint remains near the point of impact while the cap creeps
// along the steel. Keep the footprint, refraction and shadow in one draw.
export function wetFootprints(group, count) {
  const g = new T.InstancedBufferGeometry()
  const plate = new T.PlaneGeometry(2, 2)
  const data = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4)
  const slip = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4)
  data.setUsage(T.DynamicDrawUsage)
  slip.setUsage(T.DynamicDrawUsage)
  g.setIndex(plate.index)
  g.setAttribute('position', plate.attributes.position)
  g.setAttribute('foot', data)
  g.setAttribute('axis', slip)
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec4 foot, axis;
      varying vec2 q;
      varying vec4 slide;
      varying float opacity;
      void main(){
        vec2 to=axis.xy;
        float shift=axis.z;
        vec2 side=vec2(-to.y,to.x);
        q=position.xy*vec2(2.34+shift*.5,2.36)-vec2(shift*.5,0.);
        vec2 xz=foot.xy+(q.x*to+q.y*side)*foot.z;
        slide=vec4(shift,axis.w,dot(to,vec2(.86,-.51)),dot(side,vec2(.86,-.51)));
        opacity=foot.w*(1.-smoothstep(1.81,2.026,length(xz)));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(xz.x,-.3796,xz.y,1.);
      }`,
    fragmentShader: `
      varying vec2 q;
      varying vec4 slide;
      varying float opacity;
      void main(){
        vec2 d=vec2(q.x*.87,q.y);
        float offset=clamp(-q.x,0.,slide.x);
        float stain=length(vec2(q.x+offset,q.y))+.18*offset;
        float dark=exp(-.92*dot(d,d));
        float ripple=sin(4.4*atan(q.y,q.x+.0001)+5.*length(d)-6.*slide.y);
        float ring=length(d-.295*slide.zw)+.08*ripple;
        float bright=exp(-17.*abs(ring-.926))*(.635+.365*slide.y);
        float wash=1.-smoothstep(.62,1.095,stain-.074*ripple);
        float caustic=bright*smoothstep(-.08,.86,dot(d,slide.zw));
        vec3 c=vec3(.016,.022,.034)+caustic*vec3(.667,.742,.821);
        gl_FragColor=vec4(c,opacity*min(.964,.59*dark+.44*wash+.72*caustic));
      }`,
  })
  const obj = mesh(group, g, m)
  obj.frustumCulled = false
  obj.renderOrder = -1
  let n = 0
  return {
    reset() {
      n = 0
    },
    add(x, z, r, direction, drift, t) {
      data.setXYZW(n, x, z, r, t)
      slip.setXYZW(n++, direction.dirX, direction.dirZ, drift / r, t)
    },
    finish() {
      g.instanceCount = n
      obj.visible = n > 0
      if (n) data.needsUpdate = slip.needsUpdate = true
    },
  }
}
