// Weathered metals and broken crystals. The field is sampled in local material
// coordinates, including on the reverse. No photograph is used as a texture.
import * as T from 'three'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'
const no = new ImprovedNoise()
const { abs, max, cos, sin, PI, hypot, floor } = Math
const tau = 2 * PI
const fract = (x) => x - floor(x)
const rnd = (s) => () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296
const grad = (x, a, b) => T.MathUtils.smoothstep(x, a, b)
export const field = (x, y, z = 1.61) => no.noise(x, y, z)
const texture = `
float mfHash(vec3 p){
 p=fract(p*vec3(.1031,.1030,.0973));
 p+=dot(p,p.yxz+33.33);
 return fract((p.x+p.y)*p.z);
}
float mfN(vec3 p) {
 vec3 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 const vec2 e=vec2(0.,1.);
 return mix(mix(mix(mfHash(i),mfHash(i+e.yxx),f.x),mix(mfHash(i+e.xyx),mfHash(i+e.yyx),f.x),f.y),
   mix(mix(mfHash(i+e.xxy),mfHash(i+e.yxy),f.x),mix(mfHash(i+e.xyy),mfHash(i+e.yyy),f.x),f.y),f.z);
}
`
// Plate boundaries and striations interrupt the specular lobe. Spatial
// filtering is important on mobile, where an entire ridge may cover one pixel.
export function textureMetal(m, depth, grit, axis = 0, heat = 0, seed = 1) {
  const direction = [
    new T.Vector3(0, 0, 0),
    new T.Vector3(1, 0, 0),
    new T.Vector3(0, 1, 0),
    new T.Vector3(0, 0, 1),
  ][axis]
  const gain = { value: 1 }
  m.userData.finish = gain
  m.customProgramCacheKey = () => 'fracture-v8'
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      mfAxis: { value: direction },
      mfFinish: { value: new T.Vector4(depth, grit, heat, seed) },
      mfGain: gain,
    })
    s.vertexShader =
      'varying vec3 mfP;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n mfP=position;')
    s.fragmentShader =
      'varying vec3 mfP;uniform vec3 mfAxis;uniform vec4 mfFinish;uniform float mfGain;\n' +
      texture +
      '\n' +
      s.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
   #include <normal_fragment_maps>
   vec3 rPos=mfP+vec3(mfFinish.w,0.,0.);
   float footprint=max(length(dFdx(rPos)),length(dFdy(rPos)));
   float mask=1.-smoothstep(.002,.019,footprint);
   float fog=mfN(rPos*vec3(4.1,5.,3.7));
   float chipped=mfN(rPos*16.+fog*.9);
   float fine=(mfN(rPos*78.+chipped)-.5)*(.22+mask*.78);
   float grain=(mfN(rPos*244.)-.5)*(1.-smoothstep(.002,.009,footprint));
   vec3 fibre=rPos*(vec3(58.)-mfAxis*54.);
   float stripe=mfN(fibre+vec3((fog-.5)*1.7));
   float pit=smoothstep(.63,.87,.45*fog+.3*chipped+.25*stripe-.4*fine);
   float cleft=abs(fract(fog*3.1+chipped*.23+fine*.06)-.5);
   float crack=1.-smoothstep(.004,.045+fwidth(cleft)*.5,cleft);
   float line=(mfN(fibre*3.4+stripe)-.5)*mask;
   float scale=mfFinish.y*mfGain;
   float weather=(.49*(fog-.5)+.34*(chipped-.5)+.37*(stripe-.5)+.26*fine+.24*grain-.54*pit-.31*crack*mask);
   diffuseColor.rgb*=max(vec3(.02),1.+scale*(weather+vec3(.23,-.05,-.23)*mfFinish.z*(fog-.19)));
   roughnessFactor=clamp(roughnessFactor+scale*(.28*fine+.14*grain+.31*pit+.11*line+.19*(chipped-.5)+.16*(stripe-.5)),.058,.93);
   float relief=(.5*fog+.16*chipped+.079*fine+.026*grain+.056*stripe+.014*line-.005*crack*mask-.07*pit);
   vec3 u=dFdx(-vViewPosition),v=dFdy(-vViewPosition);
   vec3 cr=cross(v,normal),cs=cross(normal,u);
   float det=dot(u,cr);
   vec3 tilt=mfFinish.x*mfGain*sign(det)*(dFdx(relief)*cr+dFdy(relief)*cs)/max(abs(det),1.e-10);
   normal=normalize(normal-tilt/(1.+.8*length(tilt)));
  `,
      )
  }
  return m
}
export function mineralMetal(
  c,
  rough = 0.31,
  metal = 0.93,
  scale = 0.017,
  grit = 1,
  axis = 0,
  heat = 0,
  seed = 0,
) {
  return textureMetal(
    new T.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal }),
    scale,
    grit,
    axis,
    heat,
    seed,
  )
}

// Closed rounded cubes with deterministic per-face fracture fields. Sharing
// angular positions at all six seams prevents backlight from leaking through.
function slab(root, m, w, h, d, x, y, z, res, power, warp) {
  const g = new T.BoxGeometry(2, 2, 2, res, res, res),
    p = g.attributes.position,
    cols = []
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i),
      v = p.getY(i),
      l = p.getZ(i)
    const q = (abs(u) ** power + abs(v) ** power + abs(l) ** power) ** (-1 / power)
    const [a, b, c, light = 1] = warp(u * q, v * q, l * q)
    p.setXYZ(i, w * a, h * b, d * c)
    cols.push(light, light, light)
  }
  g.computeVertexNormals()
  g.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
  m.vertexColors = true
  const mesh = new T.Mesh(g, m)
  mesh.position.set(x, y, z)
  root.add(mesh)
  return mesh
}
function stone(root, m, size, at, s, facet, loss, axis, tilt = 0, res = 32) {
  const bend = (x, y, z) => {
    const u = x * (axis === 1 ? 1 : 3) + s,
      v = y * (axis === 2 ? 1 : 3),
      w = z * (axis === 3 ? 1 : 3)
    const h = field(u, v, w),
      k = field(2.2 * u, 2.8 * v, 2.1 * w),
      l = field(x * 13 + s, y * 15, z * 14)
    const band = fract(2.8 * h + 1.47 * k + 0.28 * l)
    const shell = 1 + loss * (h * 0.53 + k * 0.25 + l * 0.19 + 0.67 * field(x + s, y, z) + band * 0.16)
    const slit = grad(band, 0.77, 0.99)
    return [x * shell + tilt * y, y * shell, z * shell, 1 + 0.23 * h + 0.26 * k + 0.15 * l - 0.22 * slit]
  }
  return slab(root, m, ...size, ...at, res, facet, bend)
}
// Acicular crystallites, with a lopsided chisel termination and longitudinal
// grooves. Their common base is at t=0 so growth never detaches from the core.
function needle(seed) {
  const p = [],
    idx = [],
    cols = [],
    r = rnd(seed),
    n = 11,
    slices = 12
  const radii = Array.from({ length: n }, () => 0.72 + r() * 0.55)
  for (let j = 0; j <= slices; j++)
    for (let i = 0; i < n; i++) {
      const t = j / slices,
        b = (i * tau) / n
      const f = radii[i] * (1 - t * t * 0.26) * (0.91 + r() * 0.22) * (j === slices ? 0.718 : 1)
      p.push(
        f * cos(b) + t * t * 0.24 + sin(t * 6.3) * 0.12,
        t + (0.017 * cos(b) - 0.014 + r() * 0.024) * (j === slices ? 1 : 0),
        f * sin(b) + t * t * 0.19,
      )
      let c = 0.66 + 0.48 * t + 0.21 * (r() - 0.5)
      cols.push(c, c, c)
      if (j > 0) {
        let k = j * n + i,
          h = j * n + ((i + 1) % n)
        idx.push(k - n, k, h, h, h - n, k - n)
      }
    }
  const k = slices * n
  for (let i = 1; i < n - 1; i++) idx.push(0, i, i + 1, k, k + i + 1, k + i)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
export function bundle(root, m, seed, count, pose) {
  const g = needle(seed),
    inst = new T.InstancedMesh(g, m, count),
    o = new T.Object3D(),
    r = rnd(seed + 105)
  if ([661, 693, 628, 620].includes(seed)) {
    const p = g.attributes.position
    for (let k = 0; k < p.count; k++) {
      const t = p.getY(k),
        bend = seed === 661 ? 2.06 : seed === 693 ? 2.82 : seed === 628 ? 1.02 : 0.68
      p.setX(k, p.getX(k) + bend * (0.38 * sin(5.6 * t) + 1.36 * t * t * t))
      p.setZ(k, p.getZ(k) + 0.079 * sin(t * 14))
    }
    g.computeVertexNormals()
  }
  m.vertexColors = true
  const poses = []
  for (let i = 0; i < count; i++) {
    const [x, y, z, w, h, d, rx, ry, rz, intensity = 1] = pose(r, i)
    o.rotation.set(rx, ry, rz, 'ZXY')
    o.scale.set(w, h, d)
    o.position.set(x, y, z)
    o.updateMatrix()
    poses.push(o.matrix.clone())
    inst.setMatrixAt(i, o.matrix)
    inst.setColorAt(i, new T.Color(intensity, intensity * 0.986, intensity * 0.961))
  }
  root.add(inst)
  let last = -1
  return (gain) => {
    if (gain === last) return
    last = gain
    for (let i = 0; i < count; i++) {
      const s = typeof gain === 'function' ? gain(i) : gain
      inst.setMatrixAt(i, o.matrix.copy(poses[i]).scale(o.scale.set(0.77 + 0.23 * s, s, 0.77 + 0.23 * s)))
    }
    inst.instanceMatrix.needsUpdate = true
    inst.computeBoundingSphere()
  }
}

export function boronRock(root) {
  const m = mineralMetal(0x262422, 0.322, 0.49, 0.047, 1.4, 0, 0.14, 5)
  const centers = [
    [-0.12, -0.39, 0.02, 0.48, 0.58, 0.34, 0.31],
    [-0.28, 0.09, 0.02, 0.52, 0.29, 0.32, -0.38],
    [0.33, 0.48, -0.02, 0.38, 0.4, 0.27, -0.32],
    [0.49, 0.77, 0.04, 0.26, 0.2, 0.22, -0.37],
  ]
  for (const [j, [x, y, z, w, h, d, rz]] of centers.entries()) {
    const b = stone(root, m, [w, h, d], [x, y, z], j + 45, 5.1, 0.42, 0)
    b.rotation.z = rz
  }
  const seed = rnd(572)
  const grit = mineralMetal(0x252525, 0.252, 0.47, 0.002, 0.74, 0, 0.19)
  const granite = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), grit, 6150),
    o = new T.Object3D()
  const c = new T.Color()
  for (let i = 0; i < granite.count; i++) {
    const j = Math.floor(seed() * centers.length),
      node = root.children[j],
      p = node.geometry.attributes.position,
      n = Math.floor(seed() * p.count)
    const sc = 0.004 + 0.032 * seed() ** 3
    o.position.fromBufferAttribute(p, n).applyQuaternion(node.quaternion).add(node.position)
    o.scale.set(sc, sc * (0.4 + seed()), sc * (0.49 + seed() * 0.66))
    o.rotation.set(seed() * 4, seed() * 4, seed() * 4)
    o.updateMatrix()
    granite.setMatrixAt(i, o.matrix)
    granite.setColorAt(i, c.setScalar(0.61 + seed() ** 4 * 2.7))
  }
  root.add(granite)
}
export function greySelenium(root) {
  const m = mineralMetal(0x353334, 0.431, 0.82, 0.015, 0.87, 0, 0.56, 34)
  const g = new T.SphereGeometry(1, 164, 96),
    p = g.attributes.position
  const cols = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const u = x + 0.028,
      v = z - 0.238,
      r = hypot(u, v)
    const d = Math.exp(-((r / 0.189) ** 2))
    const rough = field(8 * x, 12 * z, y) * 0.006 + field(44 * x, 45 * z, y) * 0.004
    const a = Math.atan2(v, u)
    const split = Math.exp(-((abs(u - 0.04 * sin(v * 11)) / 0.03) ** 2)) * (1 - grad(r, 0.13, 0.61))
    const crease = 0.63 + 0.28 * cos(a * 7 + r * 18) + 0.12 * sin(a * 21)
    const cracked =
      grad(y, 0.37, 0.7) *
      (0.169 * d * (1 + 0.094 * crease) + 0.047 * split + 0.047 * field(x * 13, z * 16, y) * d)
    const br = 1 - 0.75 * d - 0.42 * split + 0.31 * field(3.7 * x, 2.6 * z, y)
    cols.push(br, br * 0.966, br * 0.958)
    p.setXYZ(i, x, 0.48 * y + 0.045 * y * y + rough - cracked, z)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
  m.vertexColors = true
  g.computeVertexNormals()
  root.add(new T.Mesh(g, m))
}
export function dysprosiumCrystal(root) {
  const core = mineralMetal(0x716d65, 0.358, 0.93, 0.016, 0.92, 1, 0.5)
  stone(root, core, [0.101, 0.734, 0.29], [-1.07, 0, 0], 66, 5.3, 0.17, 1)
  const m = mineralMetal(0x797771, 0.271, 0.877, 0.015, 0.94, 2, 0.37, 66)
  const seed = rnd(667)
  const stems = Array.from({ length: 24 }, (_, i) => {
    const y = ((i % 12) / 11) * 1.32 - 0.66,
      z = i < 12 ? -0.12 : 0.109
    const angle = -0.106 + sin(3.8 * y) * 0.093 + (i % 12 >= 7 ? 0.015 : -0.043)
    return { y, z, angle, h: 1.792 + seed() * 0.629 }
  })
  const branches = bundle(root, m, 661, 405, (r, i) => {
    const s = stems[i % stems.length]
    const lateral = i >= 144
    const f = lateral ? 0.11 + r() * 0.69 : 0
    const width = (lateral ? 0.023 : 0.044) * (0.47 + r())
    const angle = s.angle + (r() - 0.52) * (lateral ? 0.544 : 0.165)
    return [
      -1.07 + f * s.h,
      s.y + f * s.h * s.angle + (r() - 0.5) * 0.126,
      s.z + (r() - 0.5) * 0.193,
      width,
      s.h * (lateral ? 0.36 : 0.93) * (1 - f) * (0.69 + r() * 0.36),
      width * 0.81,
      (r() - 0.5) * 0.22,
      r() * 3,
      -PI / 2 + angle,
      0.52 + 0.82 * r(),
    ]
  })
  let previous
  return (a) => {
    if (previous === a) return
    previous = a
    branches((i) => (i < 144 ? 1 : 0.31 + 0.82 * grad(a, 0.05 + 0.031 * (i % 12), 0.82 + 0.01 * (i % 12))))
  }
}
export function samariumCluster(root) {
  const alloy = mineralMetal(0xbdb5a3, 0.248, 0.973, 0.008, 0.94, 2, 0.33, 621)
  const m = mineralMetal(0xb8a993, 0.304, 0.9, 0.009, 0.88, 2, 0.35)
  const metal = stone(root, m, [0.635, 0.54, 0.382], [0, -0.39, 0], 62, 5, 0.214, 2)
  const sprouts = bundle(root, alloy, 628, 247, (r, i) => {
    const x = ((i % 28) / 27) * 1.25 - 0.63,
      z = (r() - 0.5) * 0.67
    const w = 0.027 + 0.058 * r() ** 2
    return [
      x,
      -0.72 + r() * 0.15,
      z,
      w,
      1.41 + 0.34 * r() + 0.19 * sin(6 * x + z * 2),
      w * 0.93,
      (r() - 0.45) * 0.12,
      r() * 3,
      0.022 + sin(x * 4) * 0.031,
      0.59 + 0.72 * r(),
    ]
  })
  const short = bundle(root, alloy, 620, 119, (r, i) => {
    const w = 0.025 + 0.032 * r()
    return [
      (i % 19) * 0.067 - 0.64,
      -0.79,
      0.29 + r() * 0.146,
      w,
      0.87 + r() * 0.84,
      w,
      0.032,
      r() * 3,
      0.073 * r(),
      0.38 + 0.72 * r(),
    ]
  })
  let prev = -1
  return (a) => {
    if (prev === a) return
    prev = a
    const k = 1 - 0.8 * a
    metal.scale.y = 1 - 0.68 * a
    metal.position.y = -0.39 - 0.21 * a
    sprouts((i) => 1 - 0.82 * grad(a, (i % 14) * 0.02, 0.74 + (i % 14) * 0.02))
    short(k)
  }
}

// Provenance-linked varieties. The dimensions are relative to the framing,
// never estimates of the atomic scale or the mass of a photograph.
function germanium(root) {
  const polished = mineralMetal(0x858884, 0.171, 0.985, 0.0054, 0.804, 0, 0.17)
  const seam = mineralMetal(0x444340, 0.241, 0.954, 0.011, 1.14, 1, 0.24)
  const flake = mineralMetal(0x7b7971, 0.206, 0.91, 0.015, 0.971, 1, 0.27)
  const r = rnd(3200)
  // Primary conchoidal surfaces are smooth locally, interrupted by sharp
  // terraces and ridges rather than tessellation triangles.
  function face(at, w, h, d, rot, mat, n = 39) {
    const jitter = 32 + 8 * r()
    const g = slab(root, mat, w, h, d, ...at, n, 3.7, (x, y, z) => {
      const r = hypot(1.114 * x - 0.762, y + 0.37)
      const stone = field(x * 3.9, y * 4.31, jitter)
      const coarse = field(x * 11.7, y * 8.42, z)
      const fan = fract((r + 0.077 * stone) * 3.01)
      const chipped = grad(fan, 0.837, 0.997)
      const edge = grad(max(abs(y), abs(x)), 0.611, 0.972)
      const gouge = 0.072 * fan + 0.065 * stone + 0.048 * coarse + 0.136 * edge * coarse
      return [
        x * (1 - 0.163 * y) + 0.113 * stone + 0.231 * y * edge - 0.226 * y,
        y + 0.239 * stone * edge + 0.079 * coarse + 0.182 * x,
        z * (0.883 + 0.08 * cos(3 * x + 1.677 * y) + 0.117 * y) + gouge,
        0.831 + 0.282 * stone + 0.194 * coarse - 0.272 * chipped,
      ]
    })
    g.rotation.set(...rot)
  }
  face([0.031, -0.359, 0.021], 0.826, 0.401, 0.601, [0.069, -0.127, -0.032], seam)
  face([-0.149, 0.131, -0.143], 0.509, 0.663, 0.536, [0.228, 0.437, -0.579], polished)
  face([0.283, -0.046, 0.029], 0.468, 0.549, 0.659, [0.318, -0.301, 0.653], flake)
  for (let i = 0; i < 12; i++) {
    const k = i / 12
    face(
      [k * 1.147 - 0.58, -0.387 + r() * 0.141, 0.51 + 0.12 * r()],
      0.164 + 0.091 * r(),
      0.096,
      0.186,
      [0.412 + r() * 0.326, 0.83 * r() - 0.4, 0.813 * k - 0.763],
      i % 3 ? polished : seam,
      11,
    )
  }
  for (let i = 0; i < 63; i++) {
    const x = (r() - 0.5) * 1.24
    const s = 0.026 + r() * 0.067
    const c = stone(
      root,
      flake,
      [s * 1.73, s, s * 0.982],
      [x, -0.579 + 0.47 * r(), 0.674 - 0.119 * x * x],
      i + 8,
      3.4,
      0.41,
      1,
      0.07,
      6,
    )
    c.rotation.set(r() * 0.5, r() - 0.5, r() - 0.49)
  }
  root.rotation.set(0.357, -0.355, -0.136)
}
function antimony(root) {
  const bright = mineralMetal(0xc3c4be, 0.24, 0.88, 0.009, 0.98, 1, 0.16)
  const dark = mineralMetal(0x7d8180, 0.32, 0.846, 0.018, 0.89, 2, -0.14)
  const r = rnd(517)
  stone(root, dark, [0.91, 0.25, 0.59], [0, -0.26, 0], 51, 7, 0.152, 1)
  for (let i = 0; i < 12; i++) {
    const x = (i / 11) * 1.53 - 0.748,
      z = r() * 0.386 - 0.179
    const h = 0.071 + 0.392 * (1 - x * x) + 0.241 * r()
    const group = new T.Group()
    group.position.set(x, -0.18, z)
    group.rotation.set(-0.366 + 0.666 * r(), r() * 0.9 - 0.45, x * 0.327 + 0.19)
    root.add(group)
    const width = 0.119 + r() * 0.096
    for (let j = 0; j < 8; j++) {
      const y = (h * j) / 8,
        s = 1 - j * 0.058
      stone(
        group,
        j === 7 || j % 4 === 1 ? bright : dark,
        [width * s, 0.096 * s, 0.347 * s],
        [0, y, 0.03 + sin(j * 0.6) * 0.073],
        i + j + 51,
        4.5,
        0.36,
        1,
        0,
        8,
      )
    }
  }
  for (let j = 0; j < 37; j++) {
    const x = r() * 1.55 - 0.774
    const q = stone(
      root,
      j % 3 ? bright : dark,
      [0.064, 0.213 + r() * 0.137, 0.116],
      [x, -0.143, 0.446 + r() * 0.097],
      51 + j,
      4.5,
      0.274,
      2,
      0,
      8,
    )
    q.rotation.set(-0.149, -0.148 + r() * 0.094, -0.41 + r() * 0.171)
  }
  root.rotation.set(0.64, -0.36, -0.17)
}
function lanthanum(root) {
  const m = mineralMetal(0x978f87, 0.281, 0.894, 0.012, 0.874, 2, 0.62)
  const r = rnd(57)
  stone(root, m, [0.493, 0.68, 0.31], [0.019, 0, -0.02], 57, 4.41, 0.248, 2, 0, 40)
  for (let j = 0; j < 5; j++) {
    const p = stone(
      root,
      m,
      [0.169, 0.69 * (0.81 + 0.19 * sin(j)), 0.161],
      [(j - 2) * 0.179, 0.024 * r(), 0.227 + 0.096 * cos(j * 2)],
      j + 57,
      4.5,
      0.126,
      2,
      0,
      28,
    )
    p.rotation.set(0.12 * r(), -0.44 + 0.22 * r(), 0.056 * cos(j))
  }
  root.rotation.set(0.269, 0.33, -0.52)
}
function cerium(root) {
  const m = mineralMetal(0x918b7f, 0.252, 0.899, 0.007, 1.09, 2, 0.72)
  const r = rnd(583)
  slab(root, m, 0.96, 0.65, 0.58, 0, 0, 0, 58, 6, (x, y, z) => {
    const lip = max(0, 1 - abs(y)) * grad(z, -0.9, 0.4) * 0.538
    const u = field(7 * x, 5 * y, 5 * z)
    const striae = sin(x * 93 + y * 2) + sin(33 * x - z)
    const cut = grad(z, 0.12, 0.72) * (0.07 * u + 0.019 * striae)
    const fold = 0.068 * cos(4 * x + y)
    return [
      x * (0.92 - 0.11 * y) + 0.14 * sin(y * 3),
      y + fold + 0.072 * u,
      z - lip + cut + 0.056 * u,
      0.86 + 0.29 * u + 0.11 * striae,
    ]
  })
  for (let i = 0; i < 12; i++) {
    const x = 0.83 - 0.33 * r(),
      y = r() - 0.69
    stone(root, m, [0.066, 0.11, 0.09], [x, y + 0.02, 0.305], i + 59, 3.6, 0.31, 2, 0, 7)
  }
  root.rotation.set(0.15, -0.48, -0.283)
}
function praseodymium(root) {
  const m = mineralMetal(0x786f62, 0.315, 0.83, 0.015, 0.96, 0, 0.61)
  const r = rnd(5990)
  for (let i = 0; i < 4; i++) {
    const y = i * 0.46 - 0.7,
      k = [0.36, 0.35, 0.26, 0.34][i]
    let q = stone(
      root,
      m,
      [k, 0.26 + 0.13 * r(), 0.309],
      [0.086 * cos(i * 3), y, 0],
      59 + i,
      4.1,
      0.265,
      0,
      0.22,
      22,
    )
    q.rotation.set(0.71 * r(), 1.9 * r(), 0.5 * r() - 0.27)
    for (let j = 0; j < 14; j++) {
      const x = k * (2 * r() - 1)
      q = stone(
        root,
        m,
        [0.095, 0.135, 0.07],
        [x, y + 0.44 * r() - 0.21, 0.213],
        59 + i + j,
        3.7,
        0.39,
        0,
        0,
        6,
      )
      q.rotation.set(0.8 * r(), 0.8 * r(), r() - 0.4)
    }
  }
  root.rotation.set(0.23, 0.21, -0.74)
}
function europium(root) {
  const m = mineralMetal(0xd7cabb, 0.314, 0.78, 0.015, 0.98, 1, 0.21)
  slab(root, m, 0.429, 0.812, 0.36, 0, 0.01, 0, 50, 4.4, (x, y, z) => {
    const w = 1 - 0.47 * y - 0.061 * y * y
    const u = field(3 * x, 4 * y, 6 * z) + 0.42 * field(4 * x, 17 * y, 14 * z)
    const ridge = 0.018 * sin(y * 47 + 0.49 * x + u * 3) * grad(z, -0.14, 0.58)
    return [w * (x + 0.14 * u), y + 0.07 * u, z * w + 0.097 * u + ridge, 0.961 + 0.326 * u + ridge * 3]
  })
  stone(root, m, [0.098, 0.34, 0.122], [0.56, -0.602, 0.18], 633, 4.1, 0.23, 2, -0.54)
  stone(root, m, [0.26, 0.094, 0.127], [0.23, -0.928, 0.113], 635, 4.2, 0.17, 1, 0.31)
  root.rotation.set(0.21, 0.19, 0.554)
}
function gadolinium(root) {
  const m = mineralMetal(0x766f5e, 0.373, 0.886, 0.024, 1.338, 1, 0.61)
  const r = rnd(644)
  stone(root, m, [0.95, 0.362, 0.581], [0, -0.307, 0], 641, 5.6, 0.227, 1)
  for (let i = 0; i < 6; i++) {
    const x = i * 0.27 - 0.685
    const h = 9.6 - 6 * abs(x) + r() * 3.2
    for (let j = 0; j < h; j++) {
      const y = -0.47 + j * 0.097 - 0.22 * abs(x) + 0.048 * sin(j * 0.77 + i)
      const w = 0.29 + 0.042 * r() - 0.009 * j
      const obj = stone(
        root,
        m,
        [w, 0.154, 0.514 - r() * 0.12 - 0.014 * j],
        [x, y, 0.054 + r() * 0.078 + 0.078 * sin(i * 3 + j * 0.31)],
        i + j + 633,
        4.1,
        0.315,
        1,
        0,
        12,
      )
      obj.rotation.set((r() - 0.5) * 0.16, r() * 0.28, sin(i * 3 + j * 0.12) * 0.214)
    }
  }
  root.rotation.set(0.31, -0.09, 0.083)
}
function terbium(root) {
  const m = mineralMetal(0xc1c1b7, 0.235, 0.921, 0.011, 1.07, 1, -0.15)
  slab(root, m, 0.89, 0.59, 0.419, 0, 0, 0, 68, 8.14, (x, y, z) => {
    const u = field(4 * x, y * 2, z + 65),
      chip = field(x * 18, 25 * y, z)
    const b = 0.3 * x - 0.15 * y + 0.1 * u
    const rip = 1.74 * abs(b) + 0.017 * sin(29 * y + x * 2.61) + 0.015 * chip
    const w = grad(z, -0.26, 0.82)
    const curl = (x * x - 0.22) * 1.03
    return [
      x + 0.036 * u,
      y + 0.045 * u - 0.19 * curl,
      z * 0.423 + curl + w * (0.68 - rip + 0.041 * u + 0.032 * chip),
      1.029 - 0.28 * abs(x) + 0.11 * u + 0.08 * chip,
    ]
  })
  root.rotation.set(0.42, -0.19, -0.19)
}
function erbium(root) {
  const m = mineralMetal(0xaca99c, 0.323, 0.951, 0.014, 1.06, 2, 0.48)
  slab(root, m, 0.91, 0.778, 0.48, 0, 0, 0, 72, 8.8, (x, y, z) => {
    const u = field(4 * x, 2 * y, z),
      k = field(16 * x, 9 * y, z + 2.3)
    const gap = Math.exp(-((abs(x - 0.141 - 0.021 * y - 0.043 * u) / 0.052) ** 2))
    const lines = fract(13.89 * y + x * 1.2 + 0.39 * u)
    const scooped = (0.062 * lines - 0.098 * gap + 0.07 * k + 0.052 * u) * grad(z, -0.6, 0.54)
    return [
      x + 0.057 * u,
      y + 0.047 * u + 0.041 * k,
      z * (0.97 + 0.22 * u) + scooped,
      0.96 + 0.28 * k + 0.138 * u + 0.12 * lines - 0.61 * gap,
    ]
  })
  root.rotation.set(0.14, 0.26, -0.07)
}
function thulium(root) {
  const m = mineralMetal(0x4b4947, 0.26, 0.899, 0.02, 0.99, 0, -0.31)
  const d = mineralMetal(0x626164, 0.29, 0.93, 0.008, 1.22, 1, -0.27)
  stone(root, m, [0.94, 0.474, 0.427], [0, -0.296, 0], 69, 7.4, 0.123, 1)
  const r = rnd(6910)
  for (let i = 0; i < 20; i++) {
    const x = -0.94 + i * 0.096
    const q = stone(root, m, [0.124, 0.435, 0.105], [x, -0.31, 0.417], 69 + i, 5.2, 0.18, 2, 0, 12)
    q.rotation.z = 0.05 * sin(i * 2)
  }
  bundle(root, d, 693, 117, (random, i) => [
    -0.75 + 0.36 * random(),
    0.116,
    0.24 * random() - 0.16,
    0.027 + random() * 0.041,
    0.77 + 0.955 * random(),
    0.033 + (i % 8) * 0.008,
    0.062 * random(),
    1.83 * random(),
    -0.783 - 0.571 * random(),
    0.912 + 0.29 * r(),
  ])
  root.rotation.set(0.29, 0.405, -0.089)
}
function ytterbium(root) {
  const layer = mineralMetal(0xc6c4b8, 0.282, 0.98, 0.006, 0.76, 1, 0.35)
  const crown = mineralMetal(0xc0bdb4, 0.233, 0.94, 0.014, 1.05, 0, 0.31)
  const p = stone(root, layer, [0.994, 0.237, 0.469], [0, -0.313, 0], 70, 14, 0.081, 1, 0, 47)
  const r = rnd(700)
  const chunks = []
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.278,
      h = 0.321 + 0.166 * r(),
      g = new T.Group()
    g.position.set(x, -0.249, 0)
    root.add(g)
    const q = stone(g, crown, [0.221, h, 0.451], [0, h - 0.139, 0], 706 + i, 3.9, 0.349, 2, 0, 22)
    q.rotation.z = 0.124 * sin(i * 5)
    for (let j = 0; j < 19; j++) {
      const k = 0.041 + 0.164 * r()
      const c = stone(
        g,
        crown,
        [0.11, k, 0.127],
        [r() * 0.254 - 0.127, 2 * h - 0.293 + r() * 0.193, (j - 9) * 0.044],
        700 + i * j,
        2.84,
        0.49,
        2,
        0,
        8,
      )
      c.rotation.z = 1.19 * r() - 0.61
    }
    chunks.push(g)
  }
  root.rotation.set(0.399, -0.169, -0.244)
  return (a) => {
    for (const [i, g] of chunks.entries()) {
      g.position.x = (i - 3) * (0.278 + 0.105 * a)
      g.position.y = -0.249 + a * (0.2 + 0.085 * cos(i * 3))
      g.rotation.z = 0.18 * a * cos(i)
    }
    p.position.y = -0.313 - 0.084 * a
    root.scale.setScalar(1 - 0.24 * a)
  }
}
function lutetium(root) {
  const m = mineralMetal(0xa6a39d, 0.239, 0.958, 0.011, 0.96, 2, 0.13)
  const r = rnd(710)
  stone(root, m, [0.86, 0.657, 0.454], [0, -0.18, 0], 714, 11, 0.085, 2)
  for (let j = 0; j < 6; j++) {
    const a = 0.068 + 0.135 * j
    const q = stone(
      root,
      m,
      [0.843 - 0.03 * j, 0.159, 0.441 - j * 0.036],
      [0.011 * sin(j), a, 0.177 - 0.056 * j],
      710 + j,
      7.2,
      0.158,
      2,
      -0.074,
      31,
    )
    q.rotation.set(0.193, -0.038, 0.112 + 0.112 * sin(j * 3))
  }
  for (let j = 0; j < 27; j++) {
    const x = j * 0.061 - 0.77
    const q = stone(
      root,
      m,
      [0.05, 0.228 + r() * 0.21, 0.147],
      [x, -0.327, 0.379],
      751 + j,
      4.94,
      0.111,
      2,
      0.03,
      10,
    )
    q.rotation.z = 0.053 * r()
  }
  root.rotation.set(0.28, 0.262, -0.221)
}

const prototypes = {
  32: ['多晶锗的断口', germanium],
  51: ['金属锑的阶梯断面', antimony],
  57: ['金属镧的切削面', lanthanum],
  58: ['氩气中留存的金属铈', cerium],
  59: ['金属镨碎块', praseodymium],
  63: ['轻微氧化的金属铕', europium],
  64: ['金属钆的断面', gadolinium],
  65: ['弯曲的金属铽', terbium],
  68: ['高纯铒的切面', erbium],
  69: ['凝华铥的晶枝', thulium],
  71: ['纯镥的断面', lutetium],
}
export const roughTypes = Object.keys(prototypes).map(Number)
export function fracture(z) {
  const root = new T.Group(),
    [title, make] = prototypes[z]
  make(root)
  return { root, title }
}
export { gadolinium, praseodymium, ytterbium }
