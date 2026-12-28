import * as T from 'three'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js'
import { ParametricGeometry } from 'three/addons/geometries/ParametricGeometry.js'

// The lengths are in specimen coordinates. Filtering a scratch changes the
// width of the highlight, rather than letting the scratch pop on and off.
const finishes = {
  // rolling lines, cleavage relief, cavities, oxide interference, directional axis
  cut: [1.27, 0.29, 0.14, 0],
  tool: [1, 0.12, 0.035, 0],
  rolled: [0.72, 0.08, 0.09, 0],
  torn: [0.36, 0.88, 0.44, 0],
  fracture: [0.1, 1.24, 0.76, 0],
  cast: [0.07, 0.41, 1.05, 0],
  porous: [0.12, 0.88, 1.73, 0],
  crystal: [0.13, 0.54, 0.25, 0],
  mirror: [0.035, 0.022, 0.034, 0],
  oxide: [0.26, 0.6, 0.34, 0.47],
  pressed: [0.52, 0.42, 0.48, 0],
  etched: [0.18, 0.4, 0.65, 0],
  frost: [0.025, 0.44, 0.23, 0.097],
}
const machining = {
  3: 'rolled',
  4: 'mirror',
  11: 'cut',
  12: 'rolled',
  13: 'rolled',
  19: 'cut',
  20: 'torn',
  21: 'cast',
  22: 'tool',
  23: 'oxide',
  24: 'fracture',
  25: 'torn',
  26: 'torn',
  27: 'porous',
  28: 'cast',
  29: 'fracture',
  30: 'frost',
  37: 'mirror',
  38: 'cast',
  39: 'torn',
  40: 'fracture',
  41: 'tool',
  42: 'pressed',
  43: 'cut',
  44: 'porous',
  45: 'mirror',
  46: 'tool',
  47: 'crystal',
  48: 'pressed',
  55: 'mirror',
  56: 'torn',
  72: 'crystal',
  73: 'porous',
  74: 'rolled',
  75: 'cast',
  76: 'frost',
  77: 'tool',
  78: 'rolled',
  81: 'cut',
  82: 'pressed',
}
const grainShader = `
 varying vec3 vSample;
 uniform vec3 filmColor;
 uniform float age,grain,cutSeed;
 uniform vec4 cut;
 float h31(vec3 p){
  p=fract(p*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
 }
 float grit(vec3 p){
  vec3 i=floor(p), u=fract(p);u=u*u*(3.-2.*u);
  vec4 a=vec4(0.,1.,0.,1.);
  vec4 l=mix(vec4(h31(i),h31(i+a.yxx),h31(i+a.xyx),h31(i+a.yyx)),
             vec4(h31(i+a.xxy),h31(i+a.yxy),h31(i+a.xyy),h31(i+a.yyy)),u.z);
  vec2 t=mix(l.xz,l.yw,u.x);return mix(t.x,t.y,u.y);
 }
 // Surface gradient of the relief, in view coordinates. The grooves move
 // with the material even during user rotation and nonuniform deformation.
 vec3 slopes(vec3 position,vec3 n,float h) {
   vec3 dx=dFdx(position),dy=dFdy(position);
   vec3 a=cross(dy,n),b=cross(n,dx);
   float d=dot(dx,a);
   vec3 grad=(dFdx(h)*a+dFdy(h)*b)*sign(d)/max(abs(d),1e-9);
   return grad*inversesqrt(1.+3.5*dot(grad,grad));
 }
`
export function finish(
  z,
  base = 0xcecfd0,
  roughness = 0.26,
  grain = 0.4,
  film = 0x655f59,
  kind = machining[z],
) {
  const m = new T.MeshStandardMaterial({ color: base, metalness: 0.942, roughness })
  const age = (m.userData.age = { value: 0 })
  const colour = new T.Color(film)
  m.onBeforeCompile = (s) => {
    s.uniforms.filmColor = { value: colour }
    s.uniforms.age = age
    s.uniforms.grain = { value: grain }
    s.uniforms.cutSeed = { value: 0.473 * z }
    s.uniforms.cut = { value: new T.Vector4(...finishes[kind]) }
    s.vertexShader =
      'varying vec3 vSample;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
   #ifdef USE_INSTANCING
    vSample=(instanceMatrix*vec4(transformed,1.)).xyz;
   #else
    vSample=transformed;
   #endif
   #include <project_vertex>
  `,
      )
    s.fragmentShader =
      grainShader +
      s.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
     #include <normal_fragment_maps>
     vec3 px=vSample+vec3(cutSeed,-cutSeed*.42,cutSeed*.618);
     float aa=max(length(dFdx(px)),length(dFdy(px)));
     float field=grit(px*3.36);
     float distortion=grit(px*12.7+field*.43);
     vec3 q=px+vec3(.03,.002,.021)*distortion;
     float fine=mix(grit(q*166.),.5,smoothstep(.003,.013,aa));
     float lines=mix(grit(q*vec3(4.,308.,11.)),.5,smoothstep(.001,.008,fwidth(px.y)));
     float hatches=mix(grit(vec3(q.x*17.,q.y*78.+q.z*2.,q.z*5.)),.5,smoothstep(.003,.025,fwidth(px.y)));
     float chips=grit(q*43.);
     float band=abs(grit(q*26.+distortion*.74)-.5);
     float pin=grit(q*80.-.45*distortion);
     float patchiness=.51*field+.25*distortion+.14*chips+.10*fine;
     float stain=smoothstep(.0,.18,age*1.18-patchiness);
     float patina=(.48+.9*distortion)*(.45+fine*.94);
     float pits=smoothstep(.684,.861,pin*.74+chips*.26)*cut.z;
     float score=(lines-.5)*.66+(hatches-.5)*.47;
     float fissure=(.18-band)*.93+(.47-chips)*.66+(.49-distortion)*.76;
     float relief=(.00086*cut.x*score-.0024*cut.y*fissure-.0028*pits+.0005*(fine-.5));
     float patinaDepth=.0013*(distortion+chips+fine);
     normal=normalize(normal-slopes(-vViewPosition,normal,relief*(.127+.79*grain)+patinaDepth*stain));
     float facing=abs(dot(normalize(vViewPosition),normal));
     float thickness=patchiness*28.+facing*4.;
     vec3 tint=.46+.54*cos(vec3(1.,1.22,1.48)*thickness+vec3(1.,2.1,.73));
     vec3 metalC=diffuseColor.rgb*mix(vec3(1.),vec3(.29)+tint,cut.w*smoothstep(.21,.67,field));
     metalC*=clamp(1.+(.46*cut.x*score-.73*cut.y*fissure-.84*pits+.16*(fine-.5))*(.39+grain),.09,1.61);
     diffuseColor.rgb=mix(metalC,filmColor*patina,stain);
     metalnessFactor=clamp(mix(metalnessFactor,.21,stain)-pits*.51,0.,1.);
     roughnessFactor=clamp(mix(roughnessFactor,.66,stain)+(.34+grain+.14*stain)*(.25*cut.x*score+.185*cut.y*fissure+.36*pits+.136*(fine-.5)+.114*(field-.5)),.048,.955);
   `,
      )
  }
  return m
}

const noise = new ImprovedNoise()
const { sin, cos, PI, sqrt, abs, exp, pow, max } = Math
const tau = PI * 2
export const n3 = (...a) => noise.noise(...a)
export function sculpt(g, deform, flat = false) {
  const p = g.attributes.position,
    v = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    deform(v, v.x, v.y, v.z, i)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  if (flat && g.index) g = g.toNonIndexed()
  g.computeVertexNormals()
  return g
}
// Cross-cut slab. Large-scale asymmetry is continuous across the bevel;
// tool chatter dies away before the broad face is reached.
export function billet(w, h, d, b, seed, strength = 1, warp = 0.021) {
  const g = new RoundedBoxGeometry(w, h, d, 9, b)
  return sculpt(g, (v, x, y, z) => {
    const u = (x / w) * 2,
      t = (y / h) * 2,
      s = (z / d) * 2
    const a = n3(3 * u, 3 * t, 1.3 * s + seed),
      k = n3(9 * u, 9 * t, 6 * s + seed)
    const edge = pow(max(abs(u), abs(t)), 4)
    v.x += strength * w * (t * 0.024 + s * 0.022 + edge * (a * 0.043 + k * 0.012) + 0.012 * sin(3 * t + seed))
    v.y += strength * h * (s * 0.022 + u * 0.03 + edge * (a * 0.037 + k * 0.011) + 0.009 * sin(3 * u + seed))
    v.z +=
      d * strength * (edge * (a * 0.032 + k * 0.011)) +
      warp * (0.41 * sin(2.7 * u + t + seed) + u * t + 0.55 * a + 0.081 * k)
  })
}
// Fragment of an ingot or a partly faceted fracture. The metric is a
// rounded box blended with a rough 3-D field, sampled on an icosphere.
export function fragment(seed, angularity = 4, fracture = 0.16, division = 16, stripes = 1, flat = true) {
  const g = new T.IcosahedronGeometry(1, division)
  return sculpt(
    g,
    (v, x, y, z) => {
      const shape = pow(
        pow(abs(x), angularity) + pow(abs(y), angularity) + pow(abs(z), angularity),
        -1 / angularity,
      )
      const a = n3(x * 2.4 + seed, y * 1.95, z * 2.2),
        b = n3(x * 6.3, (y * 6.7) / stripes, z * 5.8 + seed),
        c = n3(14 * x + seed, (y * 15) / stripes, z * 13)
      const ridge = abs(n3(7 * x, (5.5 * y) / stripes + seed, 8 * z))
      const n = 1 + fracture * (a + 0.47 * b + 0.21 * c - 0.57 * ridge + 0.39 * y + 0.31 * z * x)
      v.multiplyScalar(shape * n)
      v.x += fracture * (0.2 * z + 0.2 * x * y)
      v.z += fracture * (0.12 * x + 0.33 * x * y)
    },
    flat,
  )
}
// Arc-melted button with free-surface distortions, a shallow foot, and
// isolated shrinkage pits. Pits are geometry, including their raised lips.
export function button(rand, k = 1, pits = 19) {
  const hollows = Array.from({ length: pits }, () => [
    rand(-0.8, 0.8),
    rand(-0.35, 0.86),
    rand(0.017, 0.095),
    rand(0.18, 0.87),
  ])
  const s = rand(1, 27)
  return sculpt(new T.SphereGeometry(1, 184, 112), (v, x, y, z) => {
    const a = n3(x * 2 + s, y * 2, z * 2),
      b = n3(5 * x, 5 * y + s, 5 * z)
    v.multiplyScalar(1 + k * (0.083 * a + 0.019 * b + 0.006 * n3(x * 12 + s, y * 14, z * 15)))
    v.y -= 0.069 * z * x
    if (v.y < -0.49) v.y = -0.49 - 0.093 * Math.tanh((-v.y - 0.49) * 9)
    if (z < 0.15) return
    for (const [u, t, r, d] of hollows) {
      const q = ((x - u) ** 2 + (y - t) ** 2) / (r * r)
      if (q < 7) v.z += r * d * (0.29 * exp(-q * 0.66) - 1.1 * exp(-q * 2.15))
    }
  })
}
export function cleavage(shrink = 0.83) {
  const pts = []
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 6; i++) {
      const a = (tau * i) / 6,
        k = j ? shrink : 1
      pts.push(new T.Vector3(cos(a) * k, j - 0.5, sin(a) * k))
    }
  return new ConvexGeometry(pts)
}
// Geometrically crumpled sheet. The separate creases approach the same
// flat state under compression, without changing the support topology.
export function creases(rand) {
  const creases = []
  for (let j = 0; j < 154; j++) {
    const angle = rand(0, PI),
      r = rand(0.064, 0.55)
    creases.push([rand(-1, 1), rand(-1, 1), cos(angle), sin(angle), r, rand(0.055, 0.52), rand(-0.44, 0.44)])
  }
  return new ParametricGeometry(
    (u, v, p) => {
      let x = u * 2 - 1,
        y = v * 2 - 1
      const rim = x * x * y * y
      let h =
        0.18 * sin(x * 2 + 5 * y) * cos(2.5 * y) + 0.16 * n3(x * 3, y * 3, 4.71) + 0.043 * n3(x * 8, y * 8, 2.6)
      for (const [cx, cy, c, s, r, w, a] of creases) {
        const d = (x - cx) * c + (y - cy) * s,
          t = (x - cx) * s - (y - cy) * c
        if (abs(t) < r && abs(d) < r * w) {
          const q = 1 - abs(d) / (r * w),
            k = 1 - (t * t) / (r * r)
          h += q * q * k * k * a * r
        }
      }
      const fold = 0.13 * rim + 0.014 * n3(x * 12, y * 12, h)
      p.set(
        x * (1 - fold - 0.14 * y * y) + 0.048 * sin(y * 4 + h),
        y * (1 - fold - 0.16 * x * x) + 0.047 * sin(7 * x + h),
        h + 0.06 * (x * x + y * y),
      )
    },
    175,
    157,
  )
}

// A zinc spangle is a region of equal crystallographic orientation.
// Osmium often shows columnar grains converging on a central crust.
// Clip neighbouring cells against one another, warp shared vertices
// identically, then split each boundary into corrugated subfacets.
export function metalGrains(rand, disc = false) {
  const seeds = [],
    raw = [],
    rgb = [],
    normals = []
  const points = disc ? 118 : 148
  for (let i = 0; i < points; i++) {
    const a = 2.39996 * i,
      r = i < 36 ? 0.449 * sqrt(i / 36) : 0.551 + 0.063 * Math.round((i - 36) / 42) + rand(-0.051, 0.046)
    seeds.push(disc ? [r * cos(a), r * sin(a)] : [rand(-0.95, 0.95), rand(-0.745, 0.745)])
  }
  const arc = Array.from({ length: 180 }, (_, j) => [
    0.957 * cos((tau * j) / 180),
    0.957 * sin((tau * j) / 180),
  ])
  const warp = ([x, y]) => {
    const w = disc
      ? Math.min(1, Math.max(0, (0.952 - Math.hypot(x, y)) * 12))
      : Math.max(0, Math.min(1, (0.95 - abs(x)) * 14, (0.743 - abs(y)) * 14))
    const r = disc ? 0.017 : 0.009
    return [
      x + r * w * (n3(x * 29, y * 26, 1) + 0.53 * n3(x * 73, y * 73, 20)),
      y + r * w * (n3(x * 28, y * 32, 20) + 0.53 * n3(x * 76, y * 81, 13)),
    ]
  }
  for (const [u, v] of seeds) {
    let poly = disc
      ? arc
      : [
          [-0.95, -0.743],
          [0.95, -0.743],
          [0.95, 0.743],
          [-0.95, 0.743],
        ]
    for (const [x, y] of seeds) {
      if (x === u && y === v) continue
      const dot = ([w, h]) => (w - (u + x) / 2) * (u - x) + (h - (v + y) / 2) * (v - y)
      const out = []
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i],
          b = poly[(i + 1) % poly.length],
          da = dot(a),
          db = dot(b)
        if (da >= 0) out.push(a)
        if (da < 0 !== db < 0)
          out.push([a[0] + ((b[0] - a[0]) * da) / (da - db), a[1] + ((b[1] - a[1]) * da) / (da - db)])
      }
      poly = out
    }
    const front = disc && Math.hypot(u, v) < 0.447
    const k = front ? 0.03 : disc ? 0.111 : 0.102
    const normal = new T.Vector3(rand(-k, k), rand(-k, k), 1).normalize()
    const colour = new T.Color(disc ? 0xf1f8ff : 0xc1eff1).multiplyScalar(
      front ? rand(0.41, 0.63) : rand(0.45, 1.04),
    )
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i],
        b = poly[(i + 1) % poly.length]
      const n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) * 70)
      const point = (j) => warp([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n])
      for (let j = 0; j < n; j++) {
        const delta = rand(-0.012, 0.012),
          lightness = rand(0.891, 1.055)
        for (let p of [warp([u, v]), point(j), point(j + 1)]) {
          raw.push(...p, 0)
          rgb.push(colour.r * lightness, colour.g * lightness, colour.b * lightness)
          normals.push(normal.x + delta, normal.y - delta * 0.67, normal.z)
        }
      }
    }
  }
  const g = new T.BufferGeometry()
  for (const [name, a] of [
    ['position', raw],
    ['color', rgb],
    ['normal', normals],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(a, 3))
  return g
}
