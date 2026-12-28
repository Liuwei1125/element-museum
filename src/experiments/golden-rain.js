import * as T from 'three'
import { darkField } from './macro-vessels.js'

const { sqrt, exp, pow, cos, sin, PI, min, max } = Math
const C = (x) => new T.Color(x),
  tau = 2 * PI
const smooth = (t, a, b) => T.MathUtils.smoothstep(t, a, b)
const rng =
  (i) =>
  (a = 0, b = 1) =>
    a + (b - a) * ((i = (Math.imul(1664525, i) + 1013904223) >>> 0) / 4294967296)
const metal = (color, roughness = 0.23, metalness = 0.91) =>
  new T.MeshStandardMaterial({ color, roughness, metalness })

// Cooling PbI₂. Blue light is absorbed through the thickness of the
// platelets. Bright, near-white glints belong to the reflecting face.
function plateShader(bath) {
  const m = metal(0xffce1d, 0.211, 0.511)
  m.flatShading = true
  m.onBeforeCompile = (s) => {
    s.uniforms.bath = { value: bath }
    s.vertexShader =
      'varying vec3 plate; varying float hue,depth,gauge; \n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      plate=position;
      depth=instanceMatrix[3].y;
      hue=instanceColor.r;
      gauge=smoothstep(.00003,.0015,length(instanceMatrix[1].xyz));`,
      )
    s.fragmentShader =
      'uniform vec4 bath; varying vec3 plate; varying float hue,depth,gauge; \n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 eye=normalize(vViewPosition);
      vec3 reflected=reflect(-eye,normal);
      float f=abs(dot(normal,eye));
      
      float wobble=dot(plate.xz,vec2(2.3,-3.7))+18.*hue;
      float broken=sin(wobble+sin(plate.x*7.+hue))*sin(plate.z*5.+hue*8.);
      reflected=normalize(reflected+.055*vec3(broken,cos(wobble),sin(plate.y*3.3+plate.z*2.1)));
      float glint=pow(max(0.,dot(reflected,normalize(vec3(-.66,.46,.59)))),52.);
      float window=exp(-pow(abs(reflected.x-.59)*10.,2.)-pow(abs(reflected.y-.11)*2.14,2.))*smoothstep(.1,.5,reflected.z);
      float ridge=exp(-pow(abs(reflected.y+.18)*15.,2.));
      float edge=1.-smoothstep(.91,.99,abs(plate.y));
      float view=clamp((5.78-length(vViewPosition))*.66,0.,1.);
      float slab=max(abs(plate.x),abs(plate.z)*.866+abs(plate.x)*.5);
      // Narrower terraces and inclusions follow the hexagonal growth front.
      float rim=smoothstep(.756,.858,slab);
      float terrace=slab+.009*broken;
      float nucleus=1.-smoothstep(.061,.36,terrace);
      float inclusion=exp(-abs(terrace-.38-hue*.14)*46.);
      float clear=1.-smoothstep(.044,.241,fwidth(slab));
      float terraces=sin(slab*16.+hue*19.-broken*.21);
      float stria=(.163*sin(slab*88.+hue*17.)+.13*terraces)*(1.-smoothstep(.025,.23,fwidth(slab)));
      float t=(.508+.56*gauge+.188*nucleus+.226*clear*inclusion-.233*rim)/(.26+f);
      vec3 stain=exp(-vec3(.061,.391,3.82)*t*(1.+.23*broken+.18*terraces*clear));
      vec3 fine=vec3(1.,.676,.031)*(.23+stria+.59*rim)*hue;
      float occlusion=.63+.37*smoothstep(-.98,-.58,depth);
      float transmission=(.041+.89*view)*(.076+.423*f)*hue*hue*(.817+.37*broken);
      vec3 scatter=stain*(transmission+.066*rim+.022*edge)+fine*.317;
      vec3 refl=vec3(1.,.925,.573)*(6.76*glint+2.53*window+.57*ridge)*hue;
      float veil=exp(-2.9*abs(vViewPosition.z-5.));
      vec3 daylight=stain*vec3(.53,.56,.64)*(.29+.89*f)*(.34+.23*hue)*(.28+.72*veil);
      float steps=smoothstep(.67,.97,slab)*(.5+.5*sin(slab*75.+.41*sin(wobble)));
      vec3 edgeglow=vec3(1.,.64,.04)*steps*(.07+.17*f);
      float brightRim=clear*(.16*inclusion+.42*rim*rim);
      // A broad face reflects the strip and a thinner one transmits the
      // neighbouring amber faces. Attenuate the lamp through the suspension.
      float path=clamp(vViewPosition.z-4.34,0.,1.56);
      vec3 extinction=exp(-bath.z*path*vec3(.164,.382,.986));
      float crease=exp(-abs(slab-.743-.009*broken)*88.)*clear;
      vec3 facets=vec3(1.,.88,.416)*(.162*crease+.111*steps)*(.47+glint);
      vec3 shade=(outgoingLight*.27+scatter+refl*extinction+daylight+edgeglow+brightRim*stain+facets)*occlusion;
      // Backlit inclusions are pale lemon near the surface, amber in the bed.
      vec3 diffuse=mix(vec3(.216,.119,.005),vec3(.518,.343,.042),occlusion);
      outgoingLight=mix(diffuse,shade,.48+.63*veil);
      #include <opaque_fragment>`,
      )
  }
  return m
}
function colloidalDust(root, r, floorY, bath) {
  const N = 22700
  const a = new Float32Array(N * 3),
    b = new Float32Array(N * 4)
  for (let i = 0; i < N; i++) {
    const theta = r(0, tau),
      rad = sqrt(r()) * 0.837
    a.set([rad * cos(theta), r(floorY + 0.06, 0.717), rad * sin(theta)], 3 * i)
    b.set([r(0.109, 0.581), r(0.81, 2.9), r(0, tau), r(0.23, 1)], 4 * i)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(a, 3))
  g.setAttribute('seed', new T.BufferAttribute(b, 4))
  const t = { value: 0 }
  const m = new T.ShaderMaterial({
    uniforms: { t, bath: { value: bath } },
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute vec4 seed;
    uniform float t;
    uniform vec4 bath;
    varying vec4 shade;
    void main(){
     vec3 p=position;
     float birth=seed.x*.78-.048;
     float dt=max(0.,t-birth);
     // Once a fine reaches the bed it no longer twinkles. Neighbours
     // share a slowly turning return current while suspended.
     float stop=(position.y+.986-.015*seed.w)/seed.y+.067;
     float age=min(dt,stop);
     float phase=seed.z+age*21.;
     float bottom=-.986+.015*seed.w;
     float v=seed.y;
     float fall=v*(dt-(1.-exp(-15.*dt))/15.);
     p.y=max(bottom,p.y-fall);
     float delta=smoothstep(.0,.2,p.y-bottom);
     float cell=p.y*3.1+position.x*2.8+position.z;
     p.xz+=delta*vec2(.051*cos(phase*.18+p.y*3.),.066*sin(phase*.38+p.x));
     float shear=cell+age*8.+birth*5.;
     p.xz+=delta*vec2(.128*sin(shear)+.07*cos(1.85*shear),.081*cos(t*8.-cell));
     p.y+=delta*(.074*cos(cell+t*8.6)+.029*sin(shear*1.85));
     // A rising return current pitches the remaining fines when the flask
     // turns. Its strength follows the actual suspended and settled areas.
     float wake=smoothstep(.362,.551,bath.w)*smoothstep(.16,.482,bath.z);
     float swirl=(.38+.48*position.y)*delta*wake;
     p.xz=mat2(cos(swirl),sin(swirl),-sin(swirl),cos(swirl))*p.xz;
     p.y+=.087*delta*wake*sin(p.x*3.5+p.z*4.8+t*12.);
     float tilt=dot(bath.xy,p.xz)*(1.43-.43*dot(p.xz,p.xz));
     p.y=min(.789+tilt,p.y+tilt*smoothstep(-.062,.718,p.y));
     p.xz*=min(1.,.894/max(.001,length(p.xz)));
     float gloss=pow(abs(sin(phase)),16.)*(.31+.69*delta);
     float opacity=smoothstep(.0,.135,dt)*seed.w;
     vec4 mv=modelViewMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*mv;
     float defocus=smoothstep(.12,1.05,abs(mv.z+5.));
     float rad=(.57+seed.w*1.34+gloss*1.36)*projectionMatrix[1][1]/(-mv.z);
     gl_PointSize=clamp(rad+defocus*(3.+2.*gloss),1.,13.);
     opacity*=mix(1.,.14,defocus);
     shade=vec4(mix(vec3(.824,.576,.041),vec3(1.,.986,.752),gloss),opacity*(.48+.472*gloss));
    }`,
    fragmentShader: `varying vec4 shade;
    void main(){
     float f=length(gl_PointCoord-.5)*2.;
     gl_FragColor=vec4(shade.rgb,shade.a*(1.-smoothstep(.27,1.,f)));
    }`,
  })
  const points = new T.Points(g, m)
  points.renderOrder = 1
  root.add(points)
  return (p) => {
    t.value = p
  }
}
// A low-resolution light-space projection of the flakes. The red channel
// contains interrupted rays and the green their deflected neighbours. It
// lives in the beaker frame so a moving observer sees parallax on the wall.
function projectedLight() {
  const n = 52
  const pixels = new Uint8Array(n * n * 2)
  const energy = new Float32Array(pixels.length)
  const map = new T.DataTexture(pixels, n, n, T.RGFormat)
  map.magFilter = map.minFilter = T.LinearFilter
  function add(i, w, shade, beam) {
    energy[i] += w * shade
    energy[i + 1] += w * beam
  }
  function project(o, area) {
    const p = o.position
    const m = o.matrix.elements
    const x = (n - 1) * (0.5 + 0.414 * (p.x + 0.214 * p.z))
    const y = (n - 1) * (0.53 + 0.437 * (p.y - 0.147 * p.z))
    const ix = Math.floor(x),
      iy = Math.floor(y)
    if (ix < 0 || iy < 0 || ix >= n - 1 || iy >= n - 1) return
    const i = 2 * (iy * n + ix)
    const u = x - ix,
      v = y - iy
    // Dot product against the rear key, including the plate's face tilt.
    const cosine = Math.min(1, Math.abs(m[6] - 0.214 * m[4] + 0.147 * m[5]) / (o.scale.y * 1.033))
    const shade = area * (0.158 + 0.842 * cosine)
    const spec = area * cosine ** 14
    add(i, (1 - u) * (1 - v), shade, spec)
    add(i + 2, u * (1 - v), shade, spec)
    add(i + 2 * n, (1 - u) * v, shade, spec)
    add(i + 2 * n + 2, u * v, shade, spec)
  }
  function upload() {
    for (let i = 0; i < energy.length; i++) {
      const radiance = energy[i] * (i % 2 ? 7140 : 2130)
      pixels[i] = Math.round((255 * radiance) / (1 + radiance))
    }
    map.needsUpdate = true
    energy.fill(0)
  }
  return { map, project, upload }
}
export function rain() {
  const root = new T.Group(),
    r = rng(568920)
  // The first pair of liquid surface modes and the optical areas of
  // falling and settled flakes share a single state. Derive it from the
  // current population, so a rewind restores the same transmission.
  const bath = new T.Vector4()
  const caustic = projectedLight()
  const water = darkField(root, {
    radius: 0.922,
    level: 0.806,
    top: 1.084,
    base: -1.072,
    color: 0xa06403,
    impact: 1.1,
    diffusion: 2,
    bath,
    crystalLight: caustic.map,
  })
  root.rotation.x = 0.158
  const bed = -0.994
  const dust = colloidalDust(root, r, bed, bath)
  const n = 7128,
    geometry = new T.CylinderGeometry(0.99, 1, 2, 6)
  const field = new T.InstancedMesh(geometry, plateShader(bath), n)
  field.frustumCulled = false
  root.add(field)
  // Coaxial reflection from a narrow window. These are soft highlights
  // locked to plate normals, not flashes triggered at arbitrary times.
  const glints = new T.InstancedMesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { bath: { value: bath } },
      vertexShader: `varying vec2 disc;
   uniform vec4 bath;
   varying vec2 axis;
   varying float focus;
   varying float gain;
   void main(){
     vec4 p=modelViewMatrix*instanceMatrix[3];
     float width=length(instanceMatrix[2].xyz);
     vec3 n=normalize(normalMatrix*instanceMatrix[1].xyz);
     vec3 r=reflect(normalize(p.xyz),n);
     float window=dot(r,normalize(vec3(-.66,.46,.59)));
     float specular=pow(max(.0,window),112.);
     float strip=exp(-pow(abs(r.x-.59)*16.,2.)-pow(abs(r.y-.11)*2.72,2.))*smoothstep(.1,.5,r.z);
     float strength=smoothstep(.001,.017,width)*(2.59*specular+.803*strip+.277*pow(max(0.,window),23.));
     // Project the actual face axis into the defocus disc. A rocking
     // platelet sweeps a highlight through a smaller arc than its tilt.
     vec2 tangent=(mat3(modelViewMatrix)*instanceMatrix[0].xyz).xy;
     axis=tangent/max(length(tangent),.000001);
     focus=smoothstep(.061,.604,abs(p.z+4.937));
     float outOfFocus=abs(p.z+5.);
     float opticalDepth=bath.z*max(.0,-p.z-4.21);
     gain=strength*(1.01-.33*min(1.,outOfFocus))*exp(-opticalDepth*.48);
     disc=position.xy;
     // The apparent angular width of the strip is smaller across the ray.
     vec2 card=disc*vec2(1.-.17*abs(r.x),1.);
     p.xy+=card*(width*3.46+outOfFocus*.042)*smoothstep(.003,.063,gain);
     p.z+=.0028;
     gl_Position=projectionMatrix*p;
   }`,
      fragmentShader: `varying vec2 disc;
     varying float gain,focus;
     varying vec2 axis;
     void main(){
       float a=dot(axis,disc),b=dot(vec2(-axis.y,axis.x),disc);
       float r=mix(length(disc),max(abs(a),.5*abs(a)+.866*abs(b)),.29*focus);
       float streak=exp(-abs(b)*23.-abs(a)*3.5)*(1.-focus);
       float glow=(.931*exp(-4.06*r)+.29*streak+.051*focus*exp(-15.*abs(r-.51)))*(1.-smoothstep(.78,1.,r));
       gl_FragColor=vec4(1.,.943,.73,glow*gain);
     }`,
    }),
    n,
  )
  glints.instanceMatrix = field.instanceMatrix
  glints.frustumCulled = false
  glints.renderOrder = 3
  root.add(glints)
  const flakes = []
  for (let i = 0; i < n; i++) {
    const theta = r(0, tau),
      rad = sqrt(r()) * 0.791,
      y = r(-0.769, 0.761)
    const birth =
      r(0.022, 0.373) + 0.031 * sin(8 * rad + theta * 1.5) + r(0, 0.126) + 0.037 * cos(5 * y - 2 * rad)
    const size = i < 65 ? r(0.014, 0.027) : 0.00188 + pow(r(), 3.31) * 0.0172
    const density = r(0.69, 1.14),
      w = size * density
    const speed = (0.964 + 5.06 * sqrt(w * 17)) * r(0.43, 1.12)
    const depth = (rad / 0.79) ** 2
    const floorY =
      bed +
      0.018 +
      0.024 * r() +
      0.013 * (depth - 0.5) * cos(5 * theta) +
      0.011 * cos(13 * rad + 0.4) +
      0.017 * cos(8 * theta + 2 * rad) ** 4
    const phase = r(0, tau)
    const tint = r(0.39, 1.31)
    field.setColorAt(i, C(0xffde4b).multiplyScalar(tint))
    const scale = r(0.65, 1.099),
      spin = r(8, 23),
      freq = r(12, 27)
    const rate = r(0.73, 1.24)
    flakes.push({ theta, rad, y, birth, w, speed, phase, floorY, scale, spin, freq, rate })
  }
  field.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const o = new T.Object3D()
  const total = flakes.reduce((sum, f) => sum + f.w * f.w * f.scale, 0)
  function move(p) {
    const damping = exp(-6.7 * p)
    bath.set(0.081 * damping * cos(33 * p), 0.046 * damping * sin(39 * p + 0.38), 0, 0)
    for (let i = 0; i < n; i++) {
      const flake = flakes[i]
      const { y, birth, w, speed, floorY, scale } = flake
      const time = max(0, p - birth)
      const g = smooth(time, 0, 0.143)
      // Integrate a settling velocity which increases with crystal size.
      const height = y - floorY
      const fall = speed * (time - (1 - exp(-18 * time)) / 18)
      const travel = min(height, fall)
      const most = travel / max(0.001, height)
      const active = 1 - smooth(most, 0.86, 1)
      const area = (g * g * w * w * scale) / total
      bath.z += active * area
      bath.w += (1 - active) * area
      flake.age = time
      flake.travel = travel
      flake.growth = g
      flake.active = active
      flake.area = area
    }
    // A turn of the vessel sweeps across the loose plates. Tie the entrained
    // liquid and the angular impulse to the ratio of the two populations.
    // Once the bed has caught a flake, neither the turn nor the secondary
    // surface mode can pick it up. No feedback from previous rendered frames.
    const wake = smooth(bath.w, 0.362, 0.551) * smooth(bath.z, 0.16, 0.482)
    const roll = bath.w * 16.8
    bath.x += 0.052 * wake * cos(roll)
    bath.y += 0.043 * wake * sin(roll)
    for (let i = 0; i < n; i++) {
      const {
        theta,
        rad,
        y,
        birth,
        w,
        speed,
        phase,
        floorY,
        scale,
        spin,
        freq,
        rate,
        age: time,
        travel,
        growth: g,
        active,
        area,
      } = flakes[i]
      const height = y - floorY
      // Integrating over travelled height avoids a last-frame snap for
      // flakes close to the bottom at nucleation.
      const t = travel / speed + (1 - exp(-18 * min(time, height / speed))) / 18
      // A shared return current folds through the falling cloud. Small
      // crystals follow it further than broad flakes. Freeze motion at the bed.
      const cell = 2.6 * rad * cos(theta) + 2.34 * y + rad * sin(theta)
      const curl = 9.2 * t + cell + birth * 4.3
      const drift =
        ((0.15 + 0.231 * rad) * (sin(curl) + 0.38 * cos(curl * 1.91)) * min(1, t * 9)) / (1 + 34 * w)
      const torque = (wake * active * g) / (1 + 37 * w)
      const twist = torque * (0.48 + 0.49 * y + 0.236 * sin(cell + roll))
      const angle = theta + rate * t * (1.25 - 0.61 * rad) + drift + twist
      const swirl = sin(t * 8 + rad * 4 + y * 4.4)
      // Thin suspended plates tumble in the returning current. The
      // largest plates settle with less angular acceleration.
      const tumble = 1 + (0.21 * min(1, t * 2)) / (1 + 27 * w)
      const path = freq * t * tumble + phase + torque * (1.45 + 1.39 * cos(roll + cell)),
        turn = spin * t * tumble + theta + twist * 2.7
      const x = cos(angle) * rad + 0.055 * cos(path * 0.44 + rad * 7 + height * 3) + 0.028 * sin(path)
      const z = sin(angle) * rad + 0.038 * sin(path * 0.312 + theta) + 0.048 * cos(turn * 0.54)
      const slip = 0.029 * sin(path) + 0.032 * swirl + 0.065 * cos(curl)
      const lift = torque * 0.143 * sin(x * 3.5 + z * 4.8 + 12 * p)
      const h = y - travel + (active * g * slip) / (1 + 39 * w) + lift
      const fx = x + drift * 0.43,
        fz = z + 0.052 * active * g * cos(cell + t * 7)
      const safe = min(1, 0.884 / Math.max(0.001, Math.hypot(fx, fz)))
      const tilt = (bath.x * fx + bath.y * fz) * safe * (1.43 - 0.43 * safe * safe * (fx * fx + fz * fz))
      const crest = h + 0.029 * active * g * cos(cell + t * 8.6) + tilt * smooth(h, -0.062, 0.718)
      o.position.set(fx * safe, min(0.778 + tilt, max(floorY, crest)), fz * safe)
      o.rotation.set(
        active * (sin(path) * 0.89 + 1.2 * cos(turn * 0.83 + phase)) + (0.092 + 0.29 * rate * rate) * sin(turn),
        turn * 0.47 + phase,
        active *
          (0.84 * sin(turn + 0.363 * sin(spin * t * 1.94 + phase)) + 0.63 * cos(path * 0.76) + 0.43 * swirl) +
          (0.105 + 0.273 * scale) * cos(turn),
      )
      const width = 0.00001 + w * g
      o.scale.set(width * scale, width * (0.026 + 0.025 * rate * rate), width)
      o.updateMatrix()
      if (active * area > 1e-7) caustic.project(o, active * area)
      field.setMatrixAt(i, o.matrix)
    }
    caustic.upload()
    field.instanceMatrix.needsUpdate = true
  }
  return {
    root,
    seek(p) {
      move(p)
      water(p, 0.016 + 0.184 * smooth(p, 0.15, 0.63))
      dust(p)
    },
  }
}
