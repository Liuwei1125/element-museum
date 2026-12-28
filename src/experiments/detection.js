import * as T from 'three'
import {
  smokeJet,
  finishMachine,
  incandescentNet,
  uraniumExcitation,
  granularPacking,
} from './instrument-finish.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'
import { specimen } from '../models/index.js'
import { detectionData } from './detection-data.js'
export { detectionData }

const pi = Math.PI,
  tau = 2 * pi,
  { sin, cos, exp, pow } = Math
const clamp = (x) => Math.min(1, Math.max(0, x))
const s = (a, b, p) => {
  let x = clamp((p - a) / (b - a))
  return x * x * (3 - 2 * x)
}
const burst = (p, t, w = 0.035) => exp(-((p - t) ** 2) / (w * w))
const V = (...p) => new T.Vector3(...p)
const path = (arr) => new T.CatmullRomCurve3(arr.map((p) => V(...p)))
function add(g, o, x = 0, y = 0, z = 0) {
  o.position.set(x, y, z)
  g.add(o)
  return o
}
const mesh = (g, geo, m, ...p) => add(g, new T.Mesh(geo, m), ...p)
const std = (color, metalness = 0.82, roughness = 0.28, extra = {}) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, ...extra })
const lit = (color, opacity = 1) =>
  new T.MeshBasicMaterial({
    color,
    opacity,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    toneMapped: false,
  })
const ring = (g, m, r, w, x = 0, y = 0, z = 0, flat = false) => {
  let o = mesh(g, new T.TorusGeometry(r, w, 10, 128), m, x, y, z)
  if (flat) o.rotation.x = pi / 2
  return o
}
const box = (g, m, a, b, c, ...p) => mesh(g, new T.BoxGeometry(a, b, c), m, ...p)
const cyl = (g, m, r, h, ...p) => mesh(g, new T.CylinderGeometry(r, r, h, 96), m, ...p)
const lathe = (g, m, points) =>
  mesh(
    g,
    new T.LatheGeometry(
      points.map((p) => new T.Vector2(...p)),
      144,
    ),
    m,
  )
const tube = (g, m, curve, r = 0.01, n = 96) => mesh(g, new T.TubeGeometry(curve, n, r, 6), m)
function radial() {
  const a = new Uint8Array(128 ** 2 * 4)
  for (let i = 0; i < 128 ** 2; i++) {
    const r = (((i % 128) - 63.5) ** 2 + (Math.floor(i / 128) - 63.5) ** 2) / 4096
    a.set([255, 255, 255, Math.round(255 * clamp(1 - r) * (0.57 * exp(-5 * r) + 0.43 * exp(-40 * r)))], i * 4)
  }
  const t = new T.DataTexture(a, 128, 128)
  t.magFilter = t.minFilter = T.LinearFilter
  t.needsUpdate = true
  return t
}

export function detection(z) {
  const root = new T.Group(),
    steps = [],
    tex = radial(),
    hue = detectionData[z].color,
    blue = '#57cfff',
    gold = std(0xd4a45f),
    dark = std(0x344052),
    metal = std(0xb0bfcd)
  let seed = 143393 * z
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const on = (f) => steps.push(f)
  const peak = (p) => s(0.09, 0.45, p) * (1 - s(0.72, 0.96, p))
  function model(scale = 0.8, x = 0, y = 0, action = (p) => s(0.12, 0.66, p)) {
    const m = specimen(z),
      stand = add(root, new T.Group(), x, y)
    stand.scale.setScalar(scale)
    stand.add(m.root)
    if (action) on((p) => m.update?.(10 * p, action(p), { x: sin(p * 11), y: cos(p * 9) }))
    return m.root
  }
  function glow(g, c, w, x, y, z, opacity = 1, height = w) {
    const o = add(
      g,
      new T.Sprite(
        new T.SpriteMaterial({
          map: tex,
          color: c,
          toneMapped: false,
          blending: T.AdditiveBlending,
          transparent: true,
          depthWrite: false,
          opacity,
        }),
      ),
      x,
      y,
      z,
    )
    o.scale.set(w, height, 1)
    o.renderOrder = 5
    return o
  }
  // Small, short-lived readout markers stay distinct from the physical rig.
  const overlay = z >= 85 && ![87, 88, 90, 91, 92, 95, 96].includes(z)
  function flash(g, c, x, y, z, width, fn) {
    if (overlay) width *= 0.74
    const star = glow(g, c, width, x, y, z),
      streak = glow(g, c, 1.8 * width, x, y, z, 1, 0.08 * width),
      core = glow(g, '#fffdf5', 0.25 * width, x, y, z)
    on((p) => {
      const q = fn(p)
      star.material.opacity = q
      core.material.opacity = 1.35 * q
      streak.material.opacity = (overlay ? 0.19 : 0.55) * q
    })
  }
  // Each light path is evaluated at absolute playback time, including the moving hot spot.
  function ray(g, c, points, fn, weight = 0.009, offset = 0) {
    if (overlay) weight *= 0.74
    const curve = Array.isArray(points) ? path(points) : points,
      body = tube(g, lit(c), curve, weight),
      aura = tube(g, lit(c), curve, weight * 3.75),
      tip = glow(g, c, 0.29, 0, 0, 0),
      pin = glow(g, 0xffffff, 0.086, 0, 0, 0)
    on((p) => {
      const [t, a] = fn(p),
        q = clamp(t),
        l = Math.round(96 * clamp(t - offset))
      body.material.opacity = a * (overlay ? 0.7 : 1)
      aura.material.opacity = (overlay ? 0.046 : 0.14) * a
      tip.material.opacity = 1.1 * a
      pin.material.opacity = 1.28 * a
      curve.getPointAt(q, tip.position)
      pin.position.copy(tip.position)
      for (const o of [body, aura])
        o.geometry.setDrawRange(offset ? 36 * l : 0, 36 * (Math.round(96 * q) - (offset ? l : 0)))
    })
  }
  function cloud(g, c, n, r, fn) {
    const geo = new T.BufferGeometry(),
      pts = new T.BufferAttribute(new Float32Array(n * 3), 3)
    geo.setAttribute('position', pts)
    const mat = new T.PointsMaterial({
      color: c,
      map: tex,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      size: r,
      toneMapped: false,
    })
    const o = add(g, new T.Points(geo, mat))
    o.frustumCulled = false
    const a = Array.from({ length: n }, () => [rand(), rand(), rand(), rand()])
    on((p) => {
      for (let j = 0; j < n; j++) {
        const b = a[j]
        fn(pts, j, p, b[0], b[1], b[2], b[3])
      }
      pts.needsUpdate = true
    })
    return o
  }
  function screws(g, r, d, n, offset = 0, size = 0.029) {
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n + offset
      const b = add(g, new T.Group(), r * sin(a), r * cos(a), d)
      const washer = mesh(b, new T.CylinderGeometry(size * 1.37, size * 1.52, 0.006, 24), dark, 0, 0, -0.008)
      washer.rotation.x = pi / 2
      const head = mesh(b, new T.CylinderGeometry(size, size * 1.15, 0.019, 12), metal)
      head.rotation.x = pi / 2
      const slot = mesh(b, new T.CylinderGeometry(0.54 * size, 0.49 * size, 0.008, 6), dark, 0, 0, 0.01)
      slot.rotation.x = pi / 2
      b.rotation.z = a * 0.58
    }
  }
  function trace(x, y, width, h, fn, progress, c = hue) {
    const g = add(root, new T.Group(), x, y, 0.62)
    mesh(g, new RoundedBoxGeometry(width + 0.139, h + 0.134, 0.105, 3, 0.037), dark, 0, 0, -0.064)
    const trim = std(0x485864, 0.61, 0.33)
    mesh(g, new RoundedBoxGeometry(width + 0.083, h + 0.081, 0.022, 3, 0.01), trim, 0, 0, -0.025)
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        const head = cyl(g, metal, 0.012, 0.014, i * (width * 0.5 + 0.043), j * (h * 0.5 + 0.039), -0.011)
        head.rotation.x = pi / 2
        box(g, dark, 0.013, 0.004, 0.004, head.position.x, head.position.y, -0.003).rotation.z = i * j * 0.8
      }
    const cover = new T.MeshPhysicalMaterial({
      transparent: true,
      opacity: 0.127,
      depthWrite: false,
      roughness: 0.09,
      color: 0x374455,
      clearcoat: 1,
      envMapIntensity: 0.47,
    })
    mesh(g, new RoundedBoxGeometry(width + 0.039, h + 0.032, 0.023, 2, 0.009), cover, 0, 0, 0.024)
    for (let j = 0; j <= 80; j++)
      box(
        g,
        lit(0xb6edff, j % 5 ? 0.22 : 0.51),
        0.002,
        j % 5 ? 0.009 : 0.019,
        0.001,
        width * (j / 80 - 0.5),
        -0.485 * h,
        0.004,
      )
    box(g, std(0x071421, 0.05, 0.54), width + 0.038, h + 0.032, 0.025, 0, 0, -0.02)
    const lines = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 st; void main(){st = uv;gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `
      varying vec2 st;
      void main(){
        vec2 d = min(st,1.-st);
        float edge = min(d.x*6.,d.y);
        float sy = st.y*42.;
        float f = .5 + .5 * cos(sy*6.28318);
        float band = f*(1.-smoothstep(.22,.58,fwidth(sy)));
        gl_FragColor=vec4(.001,.003,.005,.47*exp(-edge*20.)+.18*band);
      }`,
    })
    const mask = mesh(g, new T.PlaneGeometry(width + 0.025, h + 0.017), lines, 0, 0, 0.026)
    mask.renderOrder = 8
    const grid = lit(0x67c8dd, 0.12)
    for (let i = 0; i <= 16; i++) box(g, grid, 0.0024, h, 0.002, width * (i / 16 - 0.5), 0, 0)
    for (let i = 0; i <= 4; i++) box(g, grid, width, 0.0024, 0.002, 0, h * (i / 4 - 0.5), 0)
    const curve = path(
      Array.from({ length: 181 }, (_, i) => [width * (i / 180 - 0.5), h * (fn(i / 180) - 0.5), 0.018]),
    )
    const core = tube(g, lit(c), curve, 0.007, 360),
      soft = tube(g, lit(c, 0.108), curve, 0.016, 360),
      cursor = glow(g, c, 0.24, 0, 0, 0.036)
    const length = curve.getLengths(180)
    on((p) => {
      const t = progress(p)
      cursor.material.opacity = 0.47 * (1 - s(0.962, 1, t))
      cursor.position.copy(curve.getPoint(t))
      const i = Math.floor(180 * t)
      const u = (length[i] + (180 * t - i) * ((length[i + 1] ?? length[i]) - length[i])) / length[180]
      for (const o of [core, soft]) o.geometry.setDrawRange(0, 36 * Math.round(360 * u))
    })
  }
  const pulse = (times) => (u) =>
    0.13 +
    0.017 * sin(u * 345) +
    times.reduce(
      (v, t, i) => v + (0.77 - i * 0.076) * burst(u, t, 0.008) - 0.065 * burst(u, t + 0.016, 0.009),
      0,
    )
  if (z === 84) {
    const g = add(root, new T.Group())
    g.rotation.x = -0.33
    g.rotation.y = -0.11
    const tray = cyl(g, dark, 1.235, 0.31, 0, 0, -0.19)
    tray.rotation.x = pi / 2
    const well = cyl(g, std(0x010303, 0.04, 0.91, { envMapIntensity: 0.021 }), 1.137, 0.07)
    well.rotation.x = pi / 2
    for (const [r, w, d, m] of [
      [1.22, 0.028, -0.052, gold],
      [1.172, 0.04, 0.022, metal],
      [1.183, 0.026, 0.243, gold],
      [1.14, 0.009, 0.035, lit(blue, 0.83)],
      [1.135, 0.007, 0.05, metal],
    ])
      ring(g, m, r, w, 0, 0, d)
    screws(g, 1.172, 0.052, 12, pi / 12, 0.022)
    const windowWall = cyl(
      g,
      std(0x8ea3a7, 0.12, 0.11, { transparent: true, opacity: 0.039, depthWrite: false, side: T.DoubleSide }),
      1.183,
      0.216,
      0,
      0,
      0.125,
    )
    windowWall.rotation.x = pi / 2
    for (let i = 0; i < 60; i++) {
      const a = (tau * i) / 60
      box(
        g,
        i % 5 ? metal : gold,
        0.009,
        i % 5 ? 0.034 : 0.067,
        0.013,
        1.085 * sin(a),
        1.085 * cos(a),
        0.049,
      ).rotation.z = -a
    }
    ring(g, gold, 0.076, 0.018, 0, 0, 0.083)
    // The trails are white condensate in raking light. Uneven event
    // timing and a common air current replace a regular radial pattern.
    const scatter = cloud(g, 0xd9ecea, 2100, 0.026, (pts, j, p, u, v, b, w) => {
      const r = Math.sqrt(v) * 1.029,
        a = u * tau
      pts.setXYZ(
        j,
        r * cos(a) + 0.032 * sin(a + p * 3),
        r * sin(a) + 0.056 * (b - 0.5) * p,
        0.079 + 0.125 * ((w + 0.44 - p * 0.83 + 2) % 1),
      )
    })
    scatter.material.opacity = 0.21
    // Local maxima in the moving bright area, PSSC excerpt frames 0–419.
    // Merge adjacent maxima. The paths themselves remain illustrative.
    const streaks = [
      2, 55, 61, 94, 111, 122, 131, 154, 163, 175, 190, 196, 216, 224, 238, 254, 261, 296, 321, 350, 366, 402,
    ]
    for (let i = 0; i < streaks.length; i++) {
      const a = rand() * tau,
        l = 0.37 + rand() * 0.56,
        at = (streaks[i] - 1.52) / 420
      const slope = rand() - 0.5,
        depth = rand() * 0.058,
        brightness = 0.52 + 0.26 * rand()
      const trail = cloud(g, 0xeafffa, 520, 0.055, (pts, j, p, u, v, b, w) => {
        const age = clamp(p - at),
          f = j / 520,
          t = 0.067 + l * f
        const spread = 0.008 + 1.042 * age + 0.008 * f * f
        const x = t + spread * (v - 0.5)
        const y =
          (u + b + w - 1.5) * spread +
          0.027 * slope * f * f +
          0.007 * Math.sin(15 * f + a) * f * f +
          age * (0.012 * sin(31 * f + a) + 0.047 * cos(11 * f + 2 * a))
        pts.setXYZ(
          j,
          x * cos(a) - y * sin(a) + 0.19 * age,
          x * sin(a) + y * cos(a) - 0.15 * age,
          0.119 + depth + 0.012 * (b - 0.5) + 0.066 * age,
        )
      })
      on((p) => {
        const age = Math.max(0, p - at)
        trail.geometry.setDrawRange(0, Math.floor(520 * s(at, at + 0.0042, p)))
        trail.material.size = 0.049 + 0.698 * age
        trail.material.opacity = brightness * (1 - s(0.005, 0.049, age)) * exp(-44.4 * age)
      })
    }
    for (let i = 0; i < 7; i++) {
      const a = (tau * i) / 7,
        o = glow(g, 0x91b6ba, 1.52, 0.74 * cos(a), 0.74 * sin(a), 0.119, 0.083, 0.67)
      on((p) => (o.position.x = 0.75 * cos(a + p * 0.51)))
    }
    glow(g, 0xf1ffff, 0.19, 0, 0, 0.152, 0.21)
  } else if (z === 85) {
    const g = model(0.79, 0.11, 0.12)
    for (let i = 0; i < 15; i++)
      ring(
        g,
        std(0xbdaaaa, 0.87, 0.32 + 0.045 * sin(i * 3)),
        0.18 + i * 0.045,
        0.0019,
        0.003 * sin(i * 2.44),
        0.002 * cos(i * 1.25),
        0.195,
      )
    screws(g, 1.098, 0.131, 10, pi / 10, 0.028)
    for (let i = 0; i < 7; i++)
      ray(
        g,
        hue,
        [
          [-2, 0.6 + i * 0.017, 1.88],
          [0.024 * i - 0.1, -0.05, 0.252],
        ],
        (p) => [(p * 4 + i / 7) % 1, 0.32 * peak(p)],
        0.006,
        0.61,
      )
    flash(g, hue, -0.02, -0.05, 0.265, 1.56, (p) => peak(p) * (0.8 + 0.29 * cos(p * 102)))
    trace(0, -0.93, 1.79, 0.28, pulse([0.46, 0.68, 0.91]), (p) => s(0.2, 0.91, p))
  } else if (z === 86 || z === 100) {
    const g = model(z === 86 ? 0.954 : 0.737, 0, z === 86 ? 0 : 0.206, (p) => s(0.065, 0.43, p))
    if (z === 86) {
      g.rotation.y = -0.106
      g.rotation.x = 0.182
      on((p) => {
        const q = s(0.187, 0.467, p)
        g.scale.multiplyScalar(1 + 0.131 * q)
        g.position.x -= 0.141 * q
        g.children[0].rotation.y = -0.327 * q
      })
    }
    const h = z === 86 ? 0.405 : 0.17,
      r = z === 86 ? 0.91 : 1.04,
      line = box(g, lit(hue, 0.94), 0.014, 2, 0.005),
      shine = glow(g, hue, 0.3, 0, 0, h, 0.77, 2.1)
    on((p) => {
      const t = s(0.21, 0.79, p),
        x = (2 * t - 1) * r,
        a = Math.sqrt(Math.max(0, r * r - x * x))
      line.position.set(x, 0, h)
      line.scale.y = a
      shine.position.x = x
      shine.scale.y = a * 2.5
      line.visible = shine.visible = a > 0
    })
    if (z === 86) {
      for (let i = 0; i < 21; i++) {
        const j = 2 + i * 4,
          r = 0.56 * Math.sqrt((j * 0.618) % 1),
          x = r * cos(j * 4.31),
          y = r * sin(j * 4.31),
          o = ring(g, lit(hue), 0.04, 0.004, x, y, h + 0.008)
        o.scale.y = 0.67 + 0.27 * cos(j * 4)
        o.rotation.z = i * 2.42
        const pit = mesh(g, new T.CircleGeometry(0.014, 20), std(0x413125, 0.14, 0.85), x, y, h + 0.004)
        pit.rotation.z = o.rotation.z
        pit.scale.y = 0.53 + 0.37 * cos(j * 0.59)
        on((p) => {
          const d = s(0.21, 0.79, p) * 1.82 - 0.91 - x
          o.material.opacity = s(-0.025, 0.025, d) * (0.68 + burst(d, 0.05, 0.1))
          o.scale.set(1, 0.67 + 0.27 * cos(j * 4), 1).multiplyScalar(1 + 0.57 * burst(d, 0.03, 0.1))
        })
      }
    } else {
      const fibers = cloud(g, 0xae966e, 3200, 0.021, (pts, i, p, u, v, b, w) => {
        const r = Math.sqrt(u) * 1.09,
          a = tau * v
        pts.setXYZ(i, r * cos(a), r * sin(a), 0.123 + 0.014 * b)
      })
      fibers.material.blending = T.NormalBlending
      fibers.material.opacity = 0.63
      trace(0, -0.936, 2.13, 0.36, pulse([0.15, 0.28, 0.41, 0.73, 0.84]), (p) => s(0.23, 0.9, p))
    }
  } else if (z === 87) {
    const g = model(0.86, 0, 0, peak)
    g.rotation.y = -0.271
    for (let i = 0; i < 8; i++) {
      const port = g.children[1 + i]
      if (!port?.isGroup) continue
      for (let j = 0; j < 5; j++) ring(port, j % 2 ? metal : dark, 0.259, 0.008, 0, 0.917 + 0.055 * j, 0, true)
    }
    for (const obj of g.children) {
      if (obj.geometry?.type === 'CylinderGeometry' && Math.abs(obj.position.z - 0.649) < 0.001)
        obj.material.opacity = 0.064
    }
    for (let i = 0; i < 3; i++) {
      const a = (i * pi) / 3
      ray(
        g,
        i === 2 ? 0xff7152 : hue,
        [
          [-0.605 * cos(a), -0.605 * sin(a), 0.613],
          [0.605 * cos(a), 0.605 * sin(a), 0.613],
        ],
        (p) => [(p * 5 + i * 0.33) % 1, 0.78 * peak(p)],
        0.014,
        0.514,
      )
    }
    // False-colour camera at the observation window. As the trap
    // empties, normalization raises the relative noise in the image.
    const cameraReadout = new T.ShaderMaterial({
      uniforms: { clock: { value: 0 } },
      vertexShader: `varying vec2 sampleUV;void main(){sampleUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 sampleUV;
       uniform float clock;
       float hash(vec3 p){
        p=fract(p*.1031);
        p+=dot(p,p.zyx+31.32);
        return fract((p.x+p.z)*p.y);
       }
       void main(){
        vec2 xy=floor(sampleUV*162.)-81.;
        float p=clamp((clock-.168)*1.203,0.,1.);
        float index=floor(p*155.);
        float signal=smoothstep(.15,.175,clock)*(1.-smoothstep(.457,1.,clock));
        float grain=hash(vec3(xy,index))+hash(vec3(xy,index+217.))-1.;
        vec2 offset=(xy-vec2(3.3+3.*p,2.6+2.81*p))/vec2(19.+4.*p,21.+4.5*p);
        float spot=exp(-dot(offset,offset))*(.78+.19*signal);
        float v=clamp(spot*signal+.059+.24*(1.-signal)+grain*(.136+.587*(1.-signal)+.154*spot),0.,1.);
        vec3 palette=mix(vec3(.036,.014,.51),vec3(.0,.451,.954),smoothstep(.012,.252,v));
        palette=mix(palette,vec3(.021,.954,.51),smoothstep(.23,.512,v));
        palette=mix(palette,vec3(.99,.93,.02),smoothstep(.47,.712,v));
        palette=mix(palette,vec3(.932,.032,.0),smoothstep(.72,.997,v));
        gl_FragColor=vec4(palette*(.69+.275*signal),smoothstep(.062,.146,clock)*.975);
       }`,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    })
    const port = mesh(g, new T.CircleGeometry(0.512, 96), cameraReadout, 0, 0, 0.697)
    port.renderOrder = 16
    on((p) => (cameraReadout.uniforms.clock.value = p))
  } else if (z === 88) {
    const g = model(0.86, 0, 0, (p) => s(0.095, 0.486, p))
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12,
        o = glow(g, hue, 0.43, 0.785 * sin(a), 0.222, -0.785 * cos(a))
      on((p) => (o.material.opacity = 0.43 * s(0.1, 0.45, p)))
    }
    const cover = new T.MeshPhysicalMaterial({
      color: 0x91beca,
      metalness: 0.11,
      roughness: 0.135,
      transparent: true,
      clearcoat: 1,
      opacity: 0.17,
      depthWrite: false,
    })
    lathe(g, cover, [
      [0.001, 0.266],
      [0.47, 0.253],
      [0.877, 0.223],
      [0.932, 0.209],
      [0.975, 0.154],
      [0.972, 0.129],
    ])
    ring(g, metal, 0.959, 0.009, 0, 0.177, 0, true)
    on((p) => (cover.opacity = 0.225 - 0.181 * s(0.095, 0.486, p)))
    const pivot = add(g, new T.Group(), 0, 0.241, 0)
    box(pivot, gold, 0.009, 0.01, 0.98, 0, 0, -0.33)
    const tip = glow(pivot, hue, 0.1, 0, 0, -0.803)
    on((p) => {
      pivot.rotation.y =
        (-(Math.floor(10 * p) + 0.109 * exp(-17 * ((10 * p) % 1)) * sin(33 * ((10 * p) % 1))) * pi) / 30 - 0.51
      tip.material.opacity = s(0.1, 0.5, p)
    })
  } else if (z === 89) {
    const vessel = model(0.66, -0.73, 0.03)
    for (let i = 0; i < 15; i++)
      ring(vessel.children[0], i % 4 ? dark : metal, 0.885, 0.003, 0, -0.21 + i * 0.019, 0, true)
    ring(vessel.children[1], metal, 0.279, 0.008, 0, 1.168, 0, true)
    const a = [
      [0.05, 0.81, 0.22],
      [0.47, 0.42, 0.25],
      [0.45, -0.13, 0.25],
      [0.79, -0.58, 0.25],
    ]
    for (let i = 0; i < 4; i++) {
      const t = [0.24, 0.39, 0.515, 0.71][i],
        pt = a[i],
        angle = [0.55, -0.32, 3.8, 0.51][i]
      if (i) ray(root, blue, [a[i - 1], pt], (p) => [s(t - 0.15, t, p), 0.45], 0.005)
      ray(
        root,
        hue,
        [pt, [pt[0] + 0.58 * cos(angle), pt[1] + 0.58 * sin(angle), 0.31]],
        (p) => [s(t, t + 0.061, p), s(t - 0.01, t + 0.02, p) * (0.44 + 0.55 * burst(p, t, 0.113))],
        0.016,
      )
      flash(root, hue, ...pt, 0.65, (p) => s(t - 0.01, t, p) * (0.48 + burst(p, t, 0.065)))
    }
    trace(0.48, -0.94, 1.46, 0.24, pulse([0.194, 0.344, 0.469, 0.664]), (p) => clamp(p - 0.046))
  } else if (z === 90) {
    const g = add(root, new T.Group())
    g.rotation.x = 0.175
    g.rotation.z = -0.09
    const shape = (t) => 0.308 + 0.241 * pow(Math.max(0, sin(t * pi)), 0.755) - 0.249 * t ** 8
    const meshMat = std(0xf1ddc3, 0.07, 0.6, { emissive: 0xffb32c, side: T.DoubleSide })
    const heat = incandescentNet(meshMat)
    // Counterwound warp and weft keep actual open mesh visible from any angle.

    for (let i = 0; i < 37; i++)
      for (let sign of [-1, 1]) {
        const pts = Array.from({ length: 70 }, (_, j) => {
          const t = j / 69,
            a = tau * (i / 37 + sign * t * 0.497),
            r =
              shape(t) * (1 + 0.029 * sin(6 * a + 3.4 * t) + 0.015 * cos(4 * a + t)) +
              sign * 0.006 * cos(t * 2 * 37 * pi)
          return [r * cos(a), t * 1.556 - 0.518, r * sin(a)]
        })
        tube(g, meshMat, path(pts), 0.0098, 76)
      }
    lathe(g, gold, [
      [0.01, -1.15],
      [0.65, -1.15],
      [0.673, -1.105],
      [0.661, -1.053],
      [0.437, -0.988],
      [0.34, -0.978],
      [0.319, -0.878],
      [0.301, -0.689],
      [0.372, -0.632],
      [0.36, -0.568],
      [0.281, -0.561],
    ])
    for (let k = 0; k < 6; k++) ring(g, k % 2 ? gold : dark, 0.303, 0.029, 0, -0.609 - k * 0.044, 0, true)
    for (let k = 0; k < 32; k++) {
      const a = (k * tau) / 32
      box(g, dark, 0.03, 0.116, 0.02, 0.313 * cos(a), -0.882, 0.313 * sin(a)).rotation.y = pi / 2 - a
    }
    for (let k = 0; k < 4; k++) ring(g, meshMat, 0.307 + 0.018 * k, 0.016, 0, -0.523 + k * 0.012, 0, true)
    for (let k of [-1, 1])
      tube(
        g,
        dark,
        path([
          [0.58 * k, -1.082, 0],
          [0.726 * k, -0.781, 0],
          [0.726 * k, 0.81, 0],
          [0.527 * k, 1.113, 0],
          [0, 1.133, 0],
        ]),
        0.023,
      )
    cyl(g, gold, 0.083, 0.12, 0, 1.085, 0)
    const bloom = glow(g, 0xffab34, 3.11, 0, 0.245, 0.58, 0, 3.9)
    const radiance = glow(g, 0xffdb8a, 1.83, 0, 0.16, 0.22, 0, 3.4)
    const gas = glow(g, 0x3d95ff, 1.42, 0, -0.484, 0.33, 0, 0.54)
    const cones = Array.from({ length: 11 }, (_, j) => {
      const angle = (tau * j) / 11
      const mat = lit(0x61acff)
      const jet = mesh(
        g,
        new T.ConeGeometry(0.049, 0.253, 12, 1, true),
        mat,
        0.332 * cos(angle),
        -0.436,
        0.332 * sin(angle),
      )
      jet.rotation.z = -0.2 * cos(angle)
      jet.rotation.x = 0.2 * sin(angle)
      return jet
    })
    const lamp = add(g, new T.PointLight(0xff9139, 0, 3.2), 0, -0.15, 0.06)
    on((p) => {
      const hot = peak(p) * (0.976 + 0.008 * sin(139 * p) + 0.014 * cos(79 * p))
      heat(hot)
      cones.forEach((o, i) => {
        o.scale.y = 0.84 + 0.16 * cos(i * 3.2 + 121 * p) + 0.19 * sin(i * 0.71 + 211 * p)
        o.material.opacity = s(0.031, 0.206, p) * (1 - s(0.655, 0.816, p)) * (0.25 + 0.09 * cos(i + 141 * p))
      })
      meshMat.emissive.set(0xff3904).lerp(new T.Color(0xffe4bd), hot ** 2)
      meshMat.emissiveIntensity = hot ** 2 * 2.87
      gas.material.opacity = 1.1 * s(0.03, 0.23, p) * (1 - s(0.68, 0.81, p))
      bloom.material.opacity = hot * 0.95
      radiance.material.opacity = hot * 1.34
      lamp.intensity = hot * 0.27
    })
  } else if (z === 91) {
    const g = add(root, new T.Group())
    g.rotation.z = -0.09
    g.rotation.x = 0.175
    cyl(g, dark, 0.505, 0.17, 0, -1.071, 0)
    const glass = std(0x4fa3c2, 0.21, 0.127, {
      transparent: true,
      opacity: 0.19,
      side: T.DoubleSide,
      depthWrite: false,
    })
    cyl(g, glass, 0.459, 2.035, 0, 0.034, 0)
    for (let k of [-1, 1]) ring(g, gold, 0.458, 0.021, 0, k * 1.03, 0, true)
    const meniscus = std(0x96bacb, 0.12, 0.076, { transparent: true, opacity: 0.37, depthWrite: false })
    ring(g, meniscus, 0.44, 0.012, 0, 0.937, 0, true)
    cyl(g, meniscus, 0.439, 0.006, 0, 0.928)
    const sediment = std(0xffffff, 0.015, 0.94, { vertexColors: true })
    for (let i = 0; i < 21; i++) {
      const slice = cyl(g, sediment, 0.431, 0.045, 0, -0.981 + i * 0.043)
      const pos = slice.geometry.attributes.position,
        colors = []
      const brown = new T.Color([0x794e35, 0xb68f62, 0xac8868, 0x684e3a, 0xd4ab7e][Math.floor(rand() * 5)])
      for (let j = 0; j < pos.count; j++) {
        const x = pos.getX(j),
          z = pos.getZ(j)
        pos.setY(
          j,
          pos.getY(j) +
            0.027 * sin(7 * x + 3 * z + i * 0.091) +
            0.016 * cos(17 * z - 11 * x) +
            0.007 * sin(42 * x + 37 * z) +
            0.008 * sin(77 * x + 34 * z),
        )
        colors.push(
          ...brown
            .clone()
            .multiplyScalar(0.5 + rand() * 0.9)
            .toArray(),
        )
      }
      slice.geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    }
    for (let i = 0; i < 21; i++)
      box(g, i % 5 ? metal : gold, i % 5 ? 0.072 : 0.165, 0.008, 0.013, -0.175, i * 0.094 - 0.921, 0.422)
    for (let k = 0; k < 2; k++) {
      const dots = cloud(g, k ? blue : 0xffcd73, 490, 0.093, (pts, i, p, u, v, t, b) => {
        const x = u * 2.87 - 1.435,
          y = 1.076 - v * 0.435 - (p - 0.065) * (k ? 0.81 : 1.316) * (1 + b * 0.313)
        const f = s(0.82, -0.08, y),
          x0 = (u - 0.5) * 0.691
        pts.setXYZ(
          i,
          x * (1 - f) + x0 * f + 0.09 * sin(t * tau + p * 6) * (1 - f),
          Math.max(y, -0.136 - 0.62 * t + 0.082 * p),
          (b - 0.5) * 0.421 + f * 0.417,
        )
      })
      on((p) => (dots.material.opacity = 0.68 + 0.25 * peak(p)))
    }
    for (let i = 0; i < 4; i++)
      ray(
        root,
        blue,
        [
          [-1.39, 0.58 + i * 0.159, -0.24],
          [-0.52, 0.74 + i * 0.08, -0.2],
          [0.44, 0.51 + i * 0.094, -0.18],
          [1.39, 0.65 + i * 0.114, -0.17],
        ],
        (p) => [(p * 1.64 + 0.22 * i) % 1, 0.25],
        0.004,
        0.64,
      )
  } else if (z === 92) {
    const g = add(root, new T.Group())
    g.rotation.x = 0.31
    g.rotation.z = 0.04
    const glass = new T.MeshPhysicalMaterial({
      color: 0xd1dd76,
      roughness: 0.074,
      metalness: 0.068,
      transparent: true,
      opacity: 0.513,
      clearcoat: 0.58,
      envMapIntensity: 0.23,
      side: T.DoubleSide,
      depthWrite: false,
      emissive: 0x01ff00,
      emissiveIntensity: 0,
    })
    const rim = std(0xc9df70, 0.21, 0.122, {
      transparent: true,
      opacity: 0.86,
      emissive: 0x37ff03,
      emissiveIntensity: 0,
    })
    const cup = lathe(g, glass, [
      [0, -1],
      [0.561, -1],
      [0.621, -0.974],
      [0.597, -0.933],
      [0.263, -0.866],
      [0.139, -0.813],
      [0.106, -0.766],
      [0.105, -0.702],
      [0.14, -0.647],
      [0.134, -0.59],
      [0.089, -0.513],
      [0.097, -0.287],
      [0.156, -0.258],
      [0.189, -0.181],
      [0.158, -0.127],
      [0.367, -0.041],
      [0.528, 0.08],
      [0.661, 0.241],
      [0.743, 0.482],
      [0.811, 0.816],
      [0.844, 0.918],
      [0.834, 0.938],
      [0.801, 0.934],
      [0.785, 0.86],
      [0.713, 0.487],
      [0.629, 0.253],
      [0.513, 0.114],
      [0.362, 0.018],
      [0, -0.052],
    ])
    const pos = cup.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i),
        a = Math.atan2(x, z),
        r = 1 + 0.033 * pow(sin(12 * a + 0.534 * y), 2) * s(-0.19, 0.08, y) * (1 - s(0.69, 0.917, y))
      pos.setXYZ(i, x * r, y, z * r)
    }
    cup.geometry.computeVertexNormals()
    for (const [r, y, w] of [
      [0.826, 0.927, 0.021],
      [0.8, 0.834, 0.01],
      [0.48, 0.046, 0.017],
      [0.157, -0.157, 0.026],
      [0.133, -0.637, 0.017],
      [0.583, -0.96, 0.027],
      [0.488, -0.94, 0.012],
    ])
      ring(g, rim, r, w, 0, y, 0, true)
    for (let j = 0; j < 24; j++) {
      const a = (tau * j) / 24
      const pts = [
        [0.171, -0.107],
        [0.354, -0.018],
        [0.543, 0.094],
        [0.679, 0.244],
        [0.761, 0.482],
        [0.811, 0.811],
      ].map(([r, y]) => [r * sin(a - 0.044 * y), y, r * cos(a - 0.044 * y)])
      tube(g, rim, path(pts), 0.006, 28)
    }
    const excite = uraniumExcitation(glass, rim)
    const uv = glow(root, 0x4f32ff, 0.91, -1, 0, 0, 0, 3.97)
    const aura = glow(g, 0x06ff03, 3.03, 0, 0.437, 0.44, 0.2, 2.04)
    const base = glow(g, 0x0aff0c, 2, 0, -0.95, 0.4, 0.2, 0.62)
    const lamp = add(g, new T.PointLight(0x7711ff, 0, 3.1), 0, 0, 1)
    on((p) => {
      let q = peak(p),
        x = s(0.11, 0.89, p) * 2.68 - 1.34
      uv.position.x = x
      uv.material.opacity = q * 0.79
      lamp.position.x = x
      lamp.intensity = q * 0.73
      excite(x, q)
      glass.color.set(0xd1dd76).lerp(new T.Color(0x01d403), q)
      glass.envMapIntensity = 0.48 - 0.367 * q
      rim.color.set(0xd1dd76).lerp(new T.Color(0x01d403), q)
      glass.emissiveIntensity = q * 0.489
      rim.emissiveIntensity = q * 0.904
      aura.position.x = x * 0.32
      aura.material.opacity = q * 0.225
      base.material.opacity = q * 0.78
      g.rotation.y = p * 0.381
    })
  } else if (z === 93) {
    const g = model(0.746)
    for (let i = 0; i < 5; i++) {
      const c = [0xc777ff, 0xc8f252, 0x83ffcb, 0xff6c34, 0xd78852][i],
        cell = g.children[i]
      const solution = cell.children[1].material
      solution.roughness = 0.089
      const rimGlass = std(0xf2f6ff, 0.12, 0.087, { transparent: true, opacity: 0.38, depthWrite: false })
      ring(cell, rimGlass, 0.231, 0.009, 0, 0.942, 0, true)
      for (let j = 0; j < 8; j++) {
        const t = j % 4 ? 0.053 : 0.119
        box(cell, rimGlass, t, 0.009, 0.002, 0.096, 0.154 - j * 0.117, 0.22)
      }
      // Thick liquid at the edge reads darker than the backlit centre.
      const meniscus = std(0x161e27, 0.11, 0.113, { transparent: true, opacity: 0.29, depthWrite: false })
      const wall = mesh(cell, new T.TorusGeometry(0.19, 0.011, 10, 80), meniscus, 0, 0.261, 0)
      wall.rotation.x = pi / 2
      wall.scale.z = 0.47
      ring(cell, meniscus, 0.172, 0.008, 0, -0.794, 0, true)
      const glint = glow(cell, c, 0.539, 0, -0.329, 0.218, 0.23, 1.73)
      const caustic = ring(cell, lit(c), 0.191, 0.008, 0, 0.264, 0, true)
      on((p) => {
        const a = burst(p, 0.284 + 0.113 * i, 0.114)
        solution.emissiveIntensity = 0.044 + 0.078 * a
        glint.position.x = sin(19 * p - i * 2) * 0.092
        glint.material.opacity = 0.039 + 0.273 * a
        caustic.material.opacity = a
      })
      ray(
        cell,
        c,
        [
          [0, -0.323, -0.45],
          [0, -0.323, 0.49],
        ],
        (p) => [s(0.08 + i * 0.102, 0.246 + i * 0.102, p), 0.93 * burst(p, 0.284 + 0.113 * i, 0.114)],
        0.012,
      )
    }
  } else if (z === 94) {
    const g = model(0.58, 0, 0.184, (p) => 1 - 0.747 * peak(p) - 0.221 * s(0.2, 0.47, p))
    const radiator = add(g, new T.PointLight(0xff571a, 0, 3.4), 0, 0.24, 0.93)
    on((p) => (radiator.intensity = 0.41 * peak(p)))
    for (let i = 0; i < 14; i++) {
      const a = 0.82 + i * 0.355,
        fin = add(g, new T.Group())
      fin.rotation.y = a
      box(fin, dark, 0.29, 1.774, 0.104, 0, 0, 1.028)
      box(fin, metal, 0.063, 1.746, 0.635, 0, 0, 1.428)
      for (const sign of [-1, 1]) box(fin, metal, 0.095, 0.026, 0.61, 0, 0.81 * sign, 1.43)
      const edge = box(fin, lit(blue), 0.068, 1.62, 0.012, 0, 0, 1.753)
      on((p) => (edge.material.opacity = 0.24 * s(0.33, 0.74, p)))
    }
    for (let i of [-1, 1]) {
      ring(g, gold, 1.042, 0.073, 0, i * 0.925, 0, true)
      ray(
        g,
        blue,
        [
          [i * 0.82, 0.93, 0.622],
          [i * 1.34, 1.23, 0.538],
          [i * 1.51, 0.58, 0.553],
          [i * 1.48, -0.886, 0.586],
          [i * 0.78, -0.93, 0.62],
        ],
        (p) => [(p * 3) % 1, s(0.37, 0.625, p)],
        0.016,
        0.48,
      )
    }
    trace(
      0,
      -1.01,
      1.86,
      0.28,
      (u) => 0.12 + 0.641 * s(0.31, 0.74, u),
      (p) => p,
      blue,
    )
  } else if (z === 95) {
    const g = model(0.836, 0.186, 0.04, (p) => s(0.04, 0.253, p))
    // An incoming sheet and its counter-rotating wake. The object is
    // oriented in world space so buoyancy remains vertical under the hood.
    const smoke = smokeJet(root)
    g.children[0].traverse((o) => {
      if (o.material?.metalness > 0.71 && o.material.color.r > 0.31) {
        o.material = o.material.clone()
        o.material.metalness = 0.64
        o.material.color.multiplyScalar(0.57)
        o.material.roughness = 0.379
      }
    })
    const board = cyl(g, std(0x24483e, 0.29, 0.55), 0.903, 0.049, 0, 0, -0.535)
    board.rotation.x = pi / 2
    screws(g, 0.882, -0.559, 8, pi / 8, 0.051)
    for (let j = 0; j < 15; j++) {
      const a = (j * tau) / 15
      const pin = add(g, new T.Group(), 0.774 * sin(a), 0.774 * cos(a), -0.612)
      pin.rotation.z = -a
      box(pin, j % 4 === 0 ? gold : dark, 0.105, 0.211, 0.092)
      for (const sign of [-1, 1]) box(pin, metal, 0.112, 0.037, 0.096, 0, 0.082 * sign, 0)
    }
    for (let i = 0; i < 7; i++) {
      const a = (i * tau) / 7
      ray(
        g,
        blue,
        [
          [0.135 * cos(a), 0.135 * sin(a), 0.075],
          [0.531 * cos(a), 0.534 * sin(a) + 0.255, 1.392],
        ],
        (p) => [(p * (4 + i * 0.27) + i * 0.177) % 1, 1 - 0.935 * s(0.31, 0.568, p)],
        0.012,
        0.27,
      )
    }
    const led = mesh(
      g.children[0],
      new T.SphereGeometry(0.081, 20, 16),
      std(0xd92119, 0.074, 0.236, { emissive: 0xff1206 }),
      0.565,
      0.349,
      0.699,
    )
    const alarm = (p) =>
      s(0.482, 0.536, p) *
      (0.19 + [0.578, 0.647, 0.716, 0.823].reduce((v, a) => v + 1.13 * burst(p, a, 0.021), 0))
    const reflector = add(g.children[0], new T.PointLight(0xff1d03, 0, 0.86), 0.554, 0.326, 0.783)
    on((p) => {
      reflector.intensity = 0.132 * alarm(p)
      smoke(p, alarm(p))
    })
    on((p) => (led.material.emissiveIntensity = alarm(p) * 3))
    flash(g.children[0], hue, 0.565, 0.349, 0.805, 1.731, alarm)
    trace(
      0.141,
      -1.016,
      1.738,
      0.254,
      (u) => 0.76 - 0.572 * s(0.337, 0.562, u) + 0.028 * cos(61 * u),
      (p) => p,
      blue,
    )
  } else if (z === 96) {
    const g = model(0.681, 0.02, 0.175, peak)
    g.rotation.y = -1.11
    const perlin = new ImprovedNoise()
    const geo = new T.IcosahedronGeometry(0.817, 54),
      pos = geo.attributes.position,
      colors = []
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i),
        f =
          1.93 * perlin.noise(x * 2.3, y * 2.3, z * 2.3) +
          0.86 * perlin.noise(x * 4.7, y * 4.7, z * 4.7) +
          0.45 * perlin.noise(x * 9.6, y * 9.6, z * 9.6) +
          0.216 * perlin.noise(x * 21, y * 21, z * 21) +
          0.122 * perlin.noise(x * 55, y * 55, z * 55)
      const v = 1 + f * 0.116
      pos.setXYZ(i, x * v, y * v, z * v * 0.47)
      colors.push(...new T.Color(0x8d5c46).multiplyScalar(0.61 + 0.22 * f + 0.39 * rand()).toArray())
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.computeVertexNormals()
    mesh(g, geo, std(0xffffff, 0.08, 0.92, { vertexColors: true, flatShading: true }), 0, 0, 1.637)
    ray(
      g,
      blue,
      [
        [0, 0, 1.376],
        [0, 0, 0.335],
      ],
      (p) => [(p * 7) % 1, peak(p)],
      0.022,
    )
    flash(g, hue, 0, 0, 1.304, 0.741, peak)
    trace(
      0,
      -0.942,
      2.39,
      0.397,
      (u) =>
        0.064 +
        0.056 * cos(167 * u) ** 2 +
        [0.114, 0.374, 0.48, 0.524, 0.769, 0.819].reduce(
          (v, x, i) => v + [0.31, 0.78, 0.12, 0.42, 0.68, 0.27][i] * burst(u, x, 0.01),
          0,
        ),
      (p) => s(0.216, 0.901, p),
      blue,
    )
  } else if (z === 97) {
    const g = model(0.77, 0, 0.035, peak)
    const liquid = glow(g, hue, 0.832, 0, -0.984, 0.43, 0.18, 0.393)
    const port = add(g, new T.Group(), -1.421, -0.931, 0.003)
    port.rotation.z = -pi / 2
    cyl(port, dark, 0.196, 0.414)
    cyl(port, metal, 0.136, 0.485)
    for (let i = 0; i < 4; i++) ring(port, gold, 0.196, 0.014, 0, i * 0.086 - 0.116, 0, true)
    const lens = mesh(port, new T.SphereGeometry(0.091, 32, 16), lit(hue), 0, 0.245, 0)
    on((p) => {
      lens.material.opacity = peak(p)
      port.position.y = -0.931 + 0.037 * sin(9 * p)
    })
    const clear = std(0xc2ffc7, 0.173, 0.092, { transparent: true, opacity: 0.175, depthWrite: false })
    ring(
      g,
      std(0xd4e5d9, 0.065, 0.06, { transparent: true, opacity: 0.25, depthWrite: false }),
      0.251,
      0.007,
      0,
      -1.06,
      0,
      true,
    )
    const capillary = ring(g, clear, 0.242, 0.006, 0, -0.891, 0, true)
    on((p) => {
      capillary.rotation.z = 0.061 * sin(15 * p) * peak(p)
      capillary.position.y = -0.891 + 0.014 * peak(p) * sin(25 * p)
    })
    const pupil = mesh(g, new T.CylinderGeometry(0.19, 0.19, 0.086, 50), clear, 1.315, -0.827, 0.046)
    pupil.rotation.z = pi / 2
    const frame = ring(g, metal, 0.189, 0.018, 1.315, -0.827, 0.046)
    frame.rotation.y = pi / 2
    flash(g, hue, 1.315, -0.827, 0.046, 0.796, (p) => 0.736 * burst(p, 0.568, 0.16))
    on((p) => {
      liquid.position.x = 0.36 * sin(p * 15)
      liquid.material.opacity = 0.325 * peak(p)
    })
    for (let i = -2; i <= 2; i++)
      ray(
        g,
        hue,
        [
          [-1.176, -0.931 + 0.026 * i, 0],
          [-0.68, -0.956 + 0.026 * i, 0],
          [0.72, -0.976 + 0.026 * i, 0.021],
          [1.315, -0.827 + 0.042 * i, 0.048],
        ],
        (p) => [s(0.08, 0.51, p), 0.54 * peak(p)],
        0.005,
      )
  } else if (z === 98) {
    model(0.606, -0.24, 0.154, (p) => 0.23 * peak(p))
    const events = [0.157, 0.296, 0.352, 0.517, 0.596, 0.794]
    for (let i = 0; i < 6; i++) {
      const a = i * 0.322 - 0.984,
        x = 1.22 * cos(a),
        y = 1.119 * sin(a) + 0.179,
        t = events[[5, 1, 3, 4, 2, 0][i]]
      const g = add(root, new T.Group(), x, y, 0.02)
      g.rotation.z = a
      box(g, dark, 0.182, 0.296, 0.34)
      box(g, metal, 0.196, 0.254, 0.348)
      box(g, dark, 0.161, 0.238, 0.015, 0, 0, 0.18)
      for (const sign of [-1, 1]) box(g, gold, 0.012, 0.191, 0.014, sign * 0.084, 0, 0.19)
      tube(
        root,
        dark,
        path([
          [x, y, -0.128],
          [1.45 * cos(a), 1.302 * sin(a) + 0.177, -0.29],
          [1.55 * cos(a), 1.308 * sin(a) + 0.224, -0.43],
        ]),
        0.014,
        12,
      )
      const screen = box(g, lit(hue), 0.144, 0.228, 0.014, 0, 0, 0.191)
      on((p) => (screen.material.opacity = 0.91 * burst(p, t, 0.071)))
      ray(
        root,
        hue,
        [
          [-0.17, 0.16, 0.211],
          [x, y, 0.231],
        ],
        (p) => [s(t - 0.114, t, p), burst(p, t - 0.025, 0.058)],
        0.011,
        0.23,
      )
      flash(g, hue, 0, 0, 0.207, 0.83, (p) => burst(p, t, 0.06))
    }
    // A count-rate meter integrates pulses. The dial follows the return
    // and small overshoot seen in the recorded mechanical readout.
    const gauge = add(root, new T.Group(), -0.165, -0.846, 0.24)
    box(gauge, dark, 1.406, 0.555, 0.206)
    box(gauge, metal, 1.31, 0.493, 0.033, 0, 0, 0.111)
    box(gauge, std(0xd1cdb6, 0.036, 0.536), 1.247, 0.429, 0.028, 0, 0, 0.136)
    for (let i = 0; i <= 40; i++) {
      const a = (i - 20) * 0.03
      const tick = box(
        gauge,
        dark,
        i % 5 ? 0.004 : 0.012,
        i % 5 ? 0.036 : 0.081,
        0.009,
        0.88 * sin(a),
        0.88 * cos(a) - 0.716,
        0.161,
      )
      tick.rotation.z = -a
    }
    const pointer = add(gauge, new T.Group(), 0, -0.305, 0.176)
    box(pointer, dark, 0.011, 0.414, 0.01, 0, 0.242)
    const hub = cyl(gauge, dark, 0.103, 0.042, 0, -0.216, 0.176)
    hub.rotation.x = pi / 2
    const bolt = cyl(gauge, gold, 0.039, 0.048, 0, -0.212, 0.181)
    bolt.rotation.x = pi / 2
    for (const sign of [-1, 1]) {
      const screw = cyl(gauge, metal, 0.021, 0.018, sign * 0.675, 0.19, 0.11)
      screw.rotation.x = pi / 2
    }
    on((p) => {
      const rise = s(0.029, 0.189, p)
      const fall = s(0.302, 0.633, p)
      pointer.rotation.z =
        0.486 -
        0.595 * rise +
        0.371 * fall -
        0.143 * s(0.652, 0.839, p) +
        0.028 * sin(41 * p) +
        0.021 * cos(15 * p)
    })
  } else if (z === 99) {
    const g = model(0.619, -0.684, 0.042, peak)
    for (const sign of [-1, 1]) {
      box(g, metal, 0.054, 1.849, 0.058, 0.648 * sign, 0.047, 0.213)
      for (let j = 0; j < 9; j++) box(g, dark, 0.057, 0.009, 0.015, 0.648 * sign, 0.845 - j * 0.19, 0.248)
    }
    flash(g, hue, 0, 0.159, 0.424, 1.14, (p) => peak(p) * (0.47 + 0.45 * burst(p, 0.447, 0.078)))
    trace(
      0.674,
      -0.264,
      1.131,
      0.788,
      (u) =>
        0.156 +
        0.49 * s(0.29, 0.355, u) +
        (u > 0.314 ? 0.268 * sin(62 * (u - 0.314)) * exp(-4.58 * (u - 0.314)) : 0) +
        0.04 * u,
      (p) => s(0.118, 0.89, p),
    )
  } else if (z === 101) {
    const g = model(0.925, -0.012, 0.021, peak)
    const foil = g.children[0],
      vert = foil.geometry.attributes.position
    for (let i = 0; i < vert.count; i++) {
      const x = vert.getX(i),
        y = vert.getY(i),
        amount = 1 - 0.62 * x * x
      vert.setZ(
        i,
        0.125 * cos(y * 2.61) +
          amount *
            (0.074 * Math.abs(sin(x * 2.08 + 1.83 * y + 0.12 * cos(x * 11 + y * 3))) +
              0.036 * Math.abs(sin(6.31 * x - 3.17 * y + 0.43 * sin(x * 4.2 + 2 * y))) +
              0.009 * cos(12 * y + 3.4 * sin(4 * x)) +
              0.0017 * (rand() - 0.5)),
      )
    }
    foil.geometry.computeVertexNormals()
    foil.material.bumpScale = 0.009
    for (let i = 0; i < 6; i++) {
      const x = (rand() - 0.5) * 1.21,
        y = (rand() - 0.5) * 1.127,
        t = 0.187 + 0.118 * i
      ray(
        g,
        hue,
        [
          [1.717, 0.39 + 0.068 * i, 1.145],
          [x, y, 0.242],
        ],
        (p) => [s(t - 0.157, t, p), burst(p, t - 0.035, 0.081)],
        0.012,
        0.43,
      )
      flash(g, hue, x, y, 0.289, 0.821, (p) => 0.985 * burst(p, t, 0.062) + 0.188 * s(t - 0.038, t, p))
      const spot = ring(g, lit(0xffe0ac), 0.028, 0.004, x, y, 0.269)
      on((p) => {
        spot.scale.setScalar(1 + 3.16 * burst(p, t, 0.048))
        spot.material.opacity = s(t - 0.052, t, p)
      })
    }
  } else if (z === 102) {
    const g = model(0.697, 0, 0.179, (p) => 0.61 * peak(p))
    for (let i = 0; i < 2; i++) {
      const b = g.children[i]
      for (const sign of [-1, 1]) ring(b, metal, 0.213, 0.013, 0, 0.652 * sign, 0, true)
      ray(
        b,
        i ? blue : hue,
        [
          [0, -0.67, 0],
          [0, 0.67, 0],
        ],
        (p) => [(p * 8 + i * 0.287) % 1, peak(p)],
        0.024,
        0.34,
      )
    }
    flash(g, hue, 0, 0, 0.051, 1.491, (p) => 1.23 * burst(p, 0.526, 0.071) + 0.28 * peak(p))
    trace(
      0,
      -0.922,
      2.048,
      0.312,
      (u) => 0.12 + 0.782 / (1 + ((u - 0.521) / 0.031) ** 2) + 0.028 * sin(93 * u),
      (p) => s(0.096, 0.933, p),
    )
  } else if (z === 103) {
    const g = model(0.786, 0.015, -0.228, (p) => 0.996 * peak(p))
    const collector = add(g, new T.Group(), 0, 1.089, 0.069)
    cyl(collector, metal, 0.507, 0.096)
    cyl(collector, dark, 0.361, 0.117, 0, 0.106)
    const filament = add(g, new T.PointLight(0xff6829, 0, 2.2), 0, 0.22, 0.1)
    on((p) => (filament.intensity = 0.42 * peak(p) ** 2))
    const rim = ring(collector, metal, 0.455, 0.015, 0, 0.049, 0, true)
    rim.material = std(0x9a6742, 0.87, 0.29)
    for (let i = 0; i < 4; i++) ring(collector, gold, 0.321 - 0.075 * i, 0.012, 0, -0.067, 0, true)
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 0.241
      ray(
        g,
        blue,
        [
          [x, 0.117, 0],
          [0.861 * x, 0.581, 0],
          [0.402 * x, 1.012, 0.092],
        ],
        (p) => [(p * 4 + i / 6) % 1, peak(p)],
        0.013,
        0.24,
      )
    }
    flash(g, hue, 0.057, 0.005, 0.249, 1.49, (p) => 0.78 * peak(p))
    flash(g, blue, 0, 0.951, 0.13, 0.618, (p) => peak(p) * (0.52 + 0.423 * cos(128 * p)))
  } else if (z === 104 || z === 105) {
    const pair = z === 105,
      move = (p) => s(0.077, 0.81, p),
      g = model(0.726, 0, 0.012, move)
    for (let i = 0; i < (pair ? 2 : 1); i++) {
      const x = pair ? (i ? 0.58 : -0.58) : 0,
        c = i ? hue : blue,
        r = pair ? 0.281 : 0.475
      const vessel = g.children[i]
      for (const o of vessel.children)
        if (
          o.geometry?.type === 'TorusGeometry' &&
          Math.abs(o.position.y) < 0.78 &&
          o.material.metalness < 0.15
        )
          o.visible = false
      granularPacking(vessel, r, i)
      const band = add(g, new T.Group(), x, 0.572, 0)
      for (let j = -4; j <= 4; j++) {
        const b = ring(band, lit(c, 0.309 * exp(-j * j * 0.278)), r, 0.009, 0, j * 0.024, 0, true)
        b.renderOrder = 6
      }
      glow(band, c, 2.41 * r, 0, 0, r, 0.37, 0.462)
      on((p) => (band.position.y = 0.572 - move(p) * (i ? 0.83 : 1.247)))
      const bits = cloud(g, c, 186, 0.026, (pts, j, p, u, v, t, b) => {
        const a = t * tau + 3 * p
        pts.setXYZ(j, x + (r - 0.027) * cos(a), band.position.y + 0.146 * (u + b - 1), (0.027 + r) * sin(a))
      })
      on((p) => (bits.material.opacity = 0.27 + 0.57 * peak(p)))
      if (!pair) {
        const cell = add(g, new T.Group(), 0.919, -0.155, 0.074)
        for (let j = 0; j < 10; j++) {
          const b = box(cell, lit(c), 0.211, 0.064, 0.082, 0, 0.651 - j * 0.131, 0)
          on((p) => (b.material.opacity = 0.12 + 0.816 * s(j / 10, (j + 1) / 10, move(p))))
        }
        box(cell, dark, 0.29, 1.452, 0.056, 0, 0.061, -0.064)
      }
    }
  } else if (z === 106 || z === 107) {
    const coiled = z === 106,
      move = (p) => s(0.025, 0.891, p),
      g = model(coiled ? 0.892 : 0.747, 0, 0, move)
    const curve = g.children.find((o) => o.geometry?.type === 'TubeGeometry').geometry.parameters.path
    // Use the actual tube spline so the luminous packet follows its curved bore.
    const tip = glow(g, hue, 1.047, 0, 0, 0),
      flare = glow(g, hue, 0.434, 0, 0, 0),
      end = curve.getPoint(1)
    for (const t of [0.002, 0.998]) {
      const collar = add(g, new T.Group())
      collar.position.copy(curve.getPointAt(t))
      collar.quaternion.setFromUnitVectors(V(0, 1, 0), curve.getTangentAt(t))
      for (let j = 0; j < 4; j++)
        ring(collar, j % 2 ? dark : metal, coiled ? 0.182 : 0.204, 0.012, 0, (j - 1.5) * 0.036, 0, true)
    }
    const band = tube(g, lit(hue, 0.67), curve, coiled ? 0.084 : 0.127, 362)
    const wake = tube(g, lit(hue, 0.209), curve, coiled ? 0.109 : 0.187, 362)
    for (const b of [band, wake]) b.renderOrder = 4
    on((p) => {
      const u = 0.05 + 0.901 * move(p)
      tip.position.copy(curve.getPointAt(u))
      tip.position.z += 0.144
      flare.position.copy(tip.position)
      for (const [b, w] of [
        [band, 0.037],
        [wake, 0.182],
      ]) {
        const i = Math.max(0, Math.round(362 * (u - w)))
        b.geometry.setDrawRange(36 * i, 36 * (Math.round(362 * u) - i))
      }
    })
    flash(g, hue, end.x, end.y, end.z + 0.13, 1.317, (p) => burst(p, 0.88, 0.063))
    if (!coiled)
      for (const x of [-0.79, 0.79]) {
        const zone = glow(g, hue, 0.893, x, 0.16, 0.202, 0.28, 2.174)
        on((p) => (zone.material.opacity = 0.087 + 0.47 * burst(p, x < 0 ? 0.195 : 0.687, 0.18)))
      }
  } else if (z === 108 || z === 112 || z === 114) {
    const twin = z === 114,
      thermal = z === 108,
      n = thermal ? 13 : twin ? 8 : 10,
      dx = 2.772 / n
    const move = (p) => s(0.041, 0.812, p)
    const g = model(thermal ? 0.806 : twin ? 0.745 : 0.733, 0, thermal ? 0.116 : twin ? 0.01 : -0.211, move)
    const c = thermal ? hue : '#52f3ff'
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5 - n * 0.5) * dx
      for (const k of twin ? [-1, 1] : [0]) {
        const offset = k * 0.434
        const length = thermal ? 0.078 : twin ? 0.05 : 0.09
        for (let pad = -1; pad <= 1; pad++) {
          const sx = x + pad * dx * 0.144
          const contact = path([
            [sx, offset + 0.249, 0.173],
            [sx, offset + 0.289, 0.21],
            [sx, offset + 0.31, 0.162],
          ])
          tube(g, gold, contact, 0.004, 10)
        }
        box(g, metal, length, 0.012, 0.007, x, offset - 0.302, 0.118)
        const signal = box(g, lit(c), dx - 0.021, 0.494, 0.009, x, k * 0.434, 0.184)
        on((p) => {
          const q = move(p),
            v = (1.247 + x) / 2.454
          signal.material.opacity = (thermal ? 0.314 : 0.44) * burst(q, v, 0.0774)
        })
      }
    }
    if (thermal) {
      for (let k of [-1, 1]) {
        const coil = path(
          Array.from({ length: 32 }, (_, i) => [-1.32 + i * 0.085, 0.59 * k + 0.079 * sin(i * 0.817), 0.077]),
        )
        ray(g, k > 0 ? 0xff5836 : blue, coil, (p) => [(p * 1.98 + (k < 0 ? 0.53 : 0)) % 1, 0.89], 0.009, 0.577)
      }
    } else if (twin) {
      ray(
        g,
        c,
        [
          [-1.39, 0, 0.222],
          [1.39, 0, 0.222],
        ],
        (p) => [move(p), 0.88],
        0.013,
        0.417,
      )
    } else {
      for (let k of [-1, 1])
        ray(
          g,
          c,
          [
            [0.394 * k, 1.406, 0.084],
            [1.243 * k, 1.026, 0.084],
            [1.317 * k, 0.396, 0.084],
          ],
          (p) => [(p * 2.671) % 1, 0.75],
          0.014,
          0.428,
        )
    }
    const hit = thermal ? 0.427 : twin ? 0.52 : 0.693,
      y = twin ? -0.434 : 0
    flash(g, c, hit, y, 0.205, 1.09, (p) => burst(p, 0.542, 0.079) + 0.276 * s(0.53, 0.64, p))
    const marker = ring(g, lit(c), 0.063, 0.01, hit, y, 0.211)
    on((p) => {
      marker.material.opacity = s(0.472, 0.549, p)
      marker.scale.setScalar(1 + 2.51 * burst(p, 0.535, 0.085))
    })
    if (thermal)
      trace(
        0,
        -0.852,
        2.236,
        0.379,
        (u) => 0.047 + 0.769 * burst(u, 0.658, 0.086) + 0.046 * sin(147 * u) ** 2,
        (p) => move(p),
      )
  } else if (z === 109 || z === 118) {
    const og = z === 118,
      events = og ? [0.233, 0.367, 0.534, 0.675, 0.841] : [0.216, 0.451, 0.665, 0.786]
    const m = specimen(z),
      g = new T.Group(),
      base = add(root, new T.Group(), 0, og ? 0 : 0.124)
    base.scale.setScalar(og ? 0.84 : 0.766)
    base.add(m.root, g)
    for (const side of [-1, 1]) {
      for (let j = 0; j < (og ? 16 : 10); j++) {
        const x = (j - ((og ? 16 : 10) - 1) / 2) * (og ? 0.146 : 0.195)
        box(g, metal, 0.028, 0.016, 0.009, x, side * 0.952, 0.162)
      }
    }
    // Use the back face for bundled flexible signal leads. The front of the
    // board remains unobstructed, even in the rotating inspection view.
    const jacket = std(0x21222a, 0.07, 0.43),
      edgeSleeve = std(0x967149, 0.38, 0.3)
    for (const side of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const x = (j - 1.5) * 0.122
        tube(
          g,
          j === 0 ? edgeSleeve : jacket,
          path([
            [x, side * 0.917, 0.14],
            [x, side * 0.99, 0.022],
            [x + 0.025, side * 0.961, -0.23],
            [x * 0.45 + 0.43, side * 0.69, -0.31],
            [0.592 + x * 0.13, side * 0.1, -0.247],
          ]),
          0.015,
        )
        box(g, dark, 0.093, 0.037, 0.034, x, side * 0.935, 0.145)
      }
    }
    g.rotation.copy(m.root.rotation)
    const x = og ? 0.19 : 0.205,
      y = og ? 0.194 : 0
    on((p) => m.update(og ? 3.11 * p : 10 * p, og ? 1 : s(0.013, 0.338, p)))
    for (const [i, t] of events.entries()) {
      const q = ring(g, lit(i % 2 ? hue : 0xffbf59), 0.034, 0.005, x, y, 0.287)
      on((p) => {
        const u = s(t, t + 0.184, p)
        q.material.opacity = s(t - 0.011, t, p) * (1 - u)
        q.scale.setScalar(1 + 8.09 * u)
      })
      flash(g, i % 2 ? hue : 0xffca6c, x, y, 0.282, 1.19, (p) => burst(p, t, 0.035))
      if (og) {
        const b = box(g, lit(i % 2 ? hue : 0xffbf59), 0.076, 0.039, 0.015, 0.574 + i * 0.105, 0.492, 0.277)
        on((p) => (b.material.opacity = 0.126 + 0.797 * s(t - 0.017, t, p)))
      }
    }
    if (!og) {
      trace(0, -0.925, 2.164, 0.286, pulse(events), (p) => p)
      ray(
        g,
        hue,
        [
          [x, 0, 0.198],
          [x, -0.627, 0.198],
          [0.781, -0.712, 0.196],
          [1.076, -0.614, 0.194],
        ],
        (p) => [s(0.326, 0.581, p), 0.672],
        0.009,
      )
    }
  } else if (z === 110) {
    const g = model(0.831, 0.018, 0, (p) => 0.739 * peak(p))
    g.rotation.x = 0.191
    for (const sign of [-1, 1])
      for (let j = 0; j < 11; j++) box(g, metal, 0.023, 0.04, 0.023, -0.929 + 0.186 * j, 0.681 * sign, 0.467)
    for (let i = -4; i <= 4; i++) {
      const y = 0.144 * i,
        c = i ? 0xff973c : hue
      ray(
        g,
        c,
        [
          [-1.556, 0, 0],
          [0, 0, 0],
          [0.741, 0.347 * y, 0],
          [1.531, y, 0],
        ],
        (p) => [(p * 3 + i * 0.116 + 1) % 1, peak(p) * (i ? 0.681 : 1)],
        i ? 0.006 : 0.018,
        0.426,
      )
    }
    const screen = add(g, new T.Group(), 1.579, 0, 0)
    box(screen, dark, 0.079, 0.855, 0.483)
    for (let i = -3; i <= 3; i++) box(screen, i ? metal : lit(hue), 0.082, 0.051, 0.044, 0, i * 0.116, 0.247)
    flash(g, hue, 1.505, 0, 0.082, 1.027, (p) => peak(p) * (0.65 + 0.44 * cos(p * 19.12)))
  } else if (z === 113 || z === 115) {
    const mc = z === 115,
      g = model(mc ? 0.737 : 0.938, mc ? -0.174 : 0.018, -0.024, peak)
    g.rotation.x = mc ? 0.308 : 0.267
    g.rotation.y = mc ? -0.563 : 0.281
    const span = mc ? 2.74 : 1.593
    for (const sign of [-1, 1]) {
      const a = span * sign * 0.47
      const port = add(g, new T.Group(), 1.231 * sin(a), 0, 1.231 * cos(a) - 0.691)
      port.rotation.y = a + pi / 2
      const size = mc ? 0.219 : 0.262
      for (let j = 0; j < 4; j++) ring(port, j % 2 ? metal : dark, size, 0.012, 0, 0, (j - 1.5) * 0.032)
      screws(port, size, 0.058, 8, pi / 8, 0.014)
    }
    for (let i = -1; i <= 1; i++) {
      const r = 1.231 + i * (mc ? 0.088 : 0.078),
        a = span / 2,
        c = i ? (mc ? 0xff914a : 0xffc368) : blue
      const pts = Array.from({ length: 49 }, (_, j) => {
        const t = (j / 48 - 0.5) * span
        return [r * sin(t), 0, r * cos(t) - 0.691]
      })
      ray(g, c, pts, (p) => [(p * 2.891 + i * 0.141 + 1) % 1, peak(p)], i ? 0.009 : 0.018, 0.411)
      if (!i)
        flash(
          g,
          hue,
          r * sin(a),
          0,
          r * cos(a) - 0.43,
          1.043,
          (p) => 0.29 * peak(p) + 0.838 * burst(p, 0.696, 0.086),
        )
    }
    if (mc)
      trace(
        0,
        -0.968,
        1.994,
        0.302,
        (u) => 0.095 + 0.57 * burst(u, 0.326, 0.018) + 0.806 * burst(u, 0.695, 0.013),
        (p) => s(0.122, 0.91, p),
      )
  } else if (z === 111 || z === 116 || z === 117) {
    const lv = z === 116,
      ts = z === 117,
      g = model(ts ? 0.771 : 0.724, lv ? 0.024 : 0.063, ts ? 0.142 : 0.114, null)
    const angle = lv ? 0.772 : ts ? 2.486 : 2.778,
      x = 0.922 * cos(angle),
      y = 0.922 * sin(angle)
    const n = ts ? 6 : lv ? 4 : 8,
      rotor = g.children[0]
    on((p) => {
      // Rotor starts from rest and coasts to a stop.
      const ramp = 0.118
      const turn =
        p < ramp ? (0.5 * p * p) / ramp : p > 1 - ramp ? 1 - ramp - (0.5 * (1 - p) ** 2) / ramp : p - ramp * 0.5
      rotor.rotation.z = ((lv ? 1.269 : ts ? 0.661 : 0.897) * tau * turn) / (1 - ramp)
    })
    for (const [r, tint, w] of [
      [0.262, metal, 0.008],
      [0.257, dark, 0.006],
      [0.146, gold, 0.012],
      [0.138, dark, 0.011],
    ])
      ring(rotor, tint, r, w, 0, 0, 0.129)
    screws(rotor, 0.226, 0.131, n, pi / n, 0.024)
    for (let j = 0; j < n; j++) {
      const a = add(rotor, new T.Group())
      a.rotation.z = (tau * j) / n
      for (let i = 0; i < 4; i++) {
        const plate = box(a, i % 2 ? metal : dark, 0.044, 0.013, 0.009, 0, 0.583 + i * 0.143, 0.048)
        if (ts || lv) plate.position.y += 0.136
      }
      for (let i = 0; i < (lv ? 10 : ts ? 5 : 3); i++) {
        const phi = ((i + 0.5) / ((lv ? 10 : ts ? 5 : 3) * n)) * tau
        box(a, gold, 0.008, 0.032, 0.009, 1.106 * sin(phi), 1.106 * cos(phi), 0.012).rotation.z = -phi
      }
    }
    const active = (p) => {
      const a = n * (angle - pi * 0.5 - rotor.rotation.z)
      return peak(p) * (0.38 + 0.63 * s(0.01, 0.483, 1 - cos(a)))
    }
    for (let i = 0; i < 4; i++)
      ray(
        g,
        hue,
        [
          [x + 0.026 * i, y, 1.657],
          [x, y, 0.046],
        ],
        (p) => [(p * 5 + i * 0.249) % 1, active(p)],
        0.012,
        0.611,
      )
    flash(g, hue, x, y, 0.081, 1.064, active)
    const arc = path(
      Array.from({ length: 64 }, (_, j) => {
        const a = angle + j * (lv ? 0.025 : 0.017)
        return [0.922 * cos(a), 0.922 * sin(a), 0.061]
      }),
    )
    ray(g, hue, arc, (p) => [(p * 3.919) % 1, 0.68 * peak(p)], 0.009, 0.685)
    if (ts) trace(0, -0.963, 2.03, 0.295, pulse([0.275, 0.562, 0.712, 0.84]), (p) => s(0.183, 0.936, p))
    else {
      const detector = add(g, new T.Group(), x, y, -1.08)
      const end = cyl(detector, dark, 0.32, 0.139)
      end.rotation.x = pi / 2
      ring(detector, gold, 0.287, 0.021, 0, 0, 0.077)
      ray(
        g,
        blue,
        [
          [x, y, -0.025],
          [x, y, -0.994],
        ],
        (p) => [s(0.419, 0.633, p), burst(p, 0.553, 0.134)],
        0.016,
        0.483,
      )
      flash(g, blue, x, y, -0.981, 0.943, (p) => burst(p, 0.652, 0.096))
    }
  }
  finishMachine(root, z)
  const seek = (p) => {
    const t = clamp(p)
    for (const f of steps) f(t)
  }
  seek(0)
  return { root, seek }
}
