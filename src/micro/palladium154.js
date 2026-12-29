import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { lights } from './radiance152-field.js'
import { pdHost, octahedra, palladiumTrail } from './palladium154-model.js'
import { palladiumSky, palladiumVertex, palladiumFragment } from './palladium154-field.js'

const { min, max, abs, cos, sin, hypot } = Math
const V = (...xyz) => new T.Vector3(...xyz)
const { smoothstep, lerp } = T.MathUtils
const tint = {
  gas: new T.Color(0.24, 0.58, 1),
  adsorbed: new T.Color(1, 0.51, 0.11),
  absorbed: new T.Color(0.018, 1, 0.74),
  hot: new T.Color(1, 0.88, 0.38),
}
const codes = { gas: 1, adsorbed: 2, absorbed: 3 }
function backdrop(scene) {
  const u = { time: { value: 0 }, fill: { value: 0 }, aspect: { value: 1 } }
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader: 'varying vec2 p; void main(){p=position.xy;gl_Position=vec4(p,.999,1.);}',
      fragmentShader: palladiumSky,
      depthWrite: false,
      depthTest: false,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -100
  scene.add(sky)
  return u
}
function spheres(scene, count) {
  const g = new T.SphereGeometry(1, 24, 18)
  const attr = () => new T.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(T.DynamicDrawUsage)
  const control = attr(),
    emitter = attr()
  g.setAttribute('control', control)
  g.setAttribute('emitter', emitter)
  const mesh = new T.InstancedMesh(
    g,
    new T.ShaderMaterial({ vertexShader: palladiumVertex, fragmentShader: palladiumFragment }),
    count,
  )
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled = false
  scene.add(mesh)
  const matrix = new T.Matrix4()
  return {
    set(i, p, r, code, gain, heat, selected, source, species) {
      mesh.setMatrixAt(i, matrix.makeScale(r, r, r).setPosition(p))
      control.setXYZW(i, code, gain, heat, +selected)
      if (source) emitter.setXYZW(i, source.x, source.y, source.z, species)
    },
    upload() {
      control.needsUpdate = emitter.needsUpdate = mesh.instanceMatrix.needsUpdate = true
    },
  }
}
function wires(scene, count) {
  const g = new T.BufferGeometry()
  const attr = () => new T.BufferAttribute(new Float32Array(6 * count), 3).setUsage(T.DynamicDrawUsage)
  const p = attr(),
    c = attr()
  g.setAttribute('position', p)
  g.setAttribute('tint', c)
  const mesh = new T.LineSegments(
    g,
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader:
        'attribute vec3 tint; varying vec3 rgb; void main(){rgb=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 rgb;void main(){gl_FragColor=vec4(rgb,1.);}',
    }),
  )
  mesh.frustumCulled = false
  scene.add(mesh)
  let i = 0
  return {
    add(a, b, color, gain) {
      for (const q of [a, b]) {
        p.setXYZ(i, q.x, q.y, q.z)
        c.setXYZ(i++, color.r * gain, color.g * gain, color.b * gain)
      }
    },
    upload() {
      p.needsUpdate = c.needsUpdate = true
      g.setDrawRange(0, i)
      i = 0
    },
  }
}
// In this cutaway the device picks H, including the backlit atoms on the far
// side of a Pd plane. Prefer the closest projected centre when halos overlap.
function picker(canvas, onPick, targets) {
  const local = new AbortController()
  const listen = (key, fn) =>
    canvas.addEventListener('pointer' + key, fn, { capture: true, signal: local.signal })
  let down
  listen('down', (e) => {
    down = e.isPrimary && e.button === 0 ? e : null
  })
  function check(e) {
    if (
      down &&
      (e.pointerId !== down.pointerId || hypot(e.clientX - down.clientX, e.clientY - down.clientY) > 5)
    )
      down = null
  }
  listen('move', check)
  listen('cancel', () => {
    down = null
  })
  listen('up', (e) => {
    check(e)
    if (!down) return
    down = null
    const box = canvas.getBoundingClientRect()
    let hit,
      best = Infinity
    for (const q of targets) {
      const d = hypot(e.clientX - box.left - q.x, e.clientY - box.top - q.y)
      if (d < best && d < max(12, q.radius + 4)) {
        hit = q.id
        best = d
      }
    }
    if (hit != null) onPick?.(hit)
  })
  return local
}
const surface = [],
  lattice = []
for (let i = 0; i < pdHost.length; i++) {
  const a = pdHost[i]
  for (let j = 0; j < i; j++) {
    const b = pdHost[j]
    if (a.y === b.y && abs(a.x - b.x) === 1 && abs(a.z - b.z) === 1) {
      if (!a.y) surface.push([i, j])
      else lattice.push([i, j])
    }
  }
}
export function palladium154({ renderer, canvas, state = {}, tag, onPick, tr }) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.15, 150)
  const control = new OrbitControls(camera, canvas)
  control.enablePan = false
  control.minDistance = 11
  control.maxDistance = 56
  let dirty = true
  function reset() {
    control.target.set(0, 0, 0)
    camera.position.set(9.74, 10.33, 19.78)
    control.update()
    dirty = true
  }
  reset()
  if (state.pdEye) {
    camera.position.fromArray(state.pdEye)
    control.update()
  }
  control.addEventListener('change', () => {
    dirty = true
  })
  const sky = backdrop(scene),
    atom = spheres(scene, pdHost.length + 20),
    lines = wires(scene, 560),
    fx = lights(scene, 3900)
  const cage = new T.Mesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({
      color: 0x55f5ce,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      opacity: 0.068,
      blending: T.AdditiveBlending,
    }),
  )
  scene.add(cage)
  const pd = pdHost.map(() => V()),
    H = Array.from({ length: 20 }, () => V())
  const targets = [],
    local = picker(canvas, onPick, targets)
  const label = tag('pd154-spot')
  const ctr = V(),
    mid = V(),
    point = V(),
    vector = V(),
    prev = V()
  const bonds = Array(10)
  let stamp, report
  function draw(f, w, h) {
    if (!w || !h) return
    const { t, mode, selected, atoms, loading, expansion } = f
    const key = [t, f.active, mode, selected, w, h].join('/')
    if (!dirty && key === stamp) return report
    stamp = key
    const sites = mode === 'sites',
      trace = mode === 'trace',
      single = trace || sites
    const focus = atoms[selected],
      site = octahedra[focus.site],
      shell = focus.kind === 'gas' ? [] : site.pd
    for (const a of atoms) {
      H[a.id].set(a.x, a.y, a.z).multiplyScalar(expansion)
    }
    for (let i = 0; i < pd.length; i++) {
      const p = pdHost[i]
      pd[i]
        .set(
          p.x + 0.012 * cos(i + 312 * t),
          p.y + 0.012 * sin(i * 17 + 247 * t),
          p.z + 0.012 * sin(i + 280 * t),
        )
        .multiplyScalar(expansion)
    }
    const viewer = control.target
    // Optical re-framing as the gas clears. Keep all gas and surface sites
    // in view at reduced doses. In site mode follow this single identity.
    const inward = f.active === 10 ? smoothstep(t, 0.115, 0.255) - smoothstep(t, 0.832, 0.932) : 0
    if (sites) {
      ctr.copy(H[selected])
      ctr.y -= max(0, ctr.y - 0.5) * 0.48
    } else ctr.set(0, -0.94 - inward * 1.31, 0)
    camera.position.sub(viewer).add(ctr)
    viewer.copy(ctr)
    camera.aspect = w / h
    const half = sites ? 2.74 + 0.6 * smoothstep(ctr.y, 0.58, 1.18) : 6.76
    camera.fov = (360 / Math.PI) * Math.atan(Math.max(half, (sites ? half : 7.35) / camera.aspect) / 24.36)
    camera.updateProjectionMatrix()
    control.update()
    camera.updateMatrixWorld()
    dirty = false
    sky.time.value = t
    sky.fill.value = loading
    sky.aspect.value = w / h
    fx.begin()
    targets.length = 0
    bonds.fill(null)
    // Peel away foreground atoms only in the octahedron inspection window.
    const reveal = (p) => {
      const q = point.copy(p).applyMatrix4(camera.matrixWorldInverse)
      return smoothstep(hypot(q.x, q.y), 1.23, 1.83)
    }
    const focal = h * 0.5 * camera.projectionMatrix.elements[5]
    const scale = (p) => focal / Math.max(0.1, -vector.copy(p).applyMatrix4(camera.matrixWorldInverse).z)
    for (const a of atoms) {
      const p = H[a.id],
        star = single && a.id === selected
      const gain = star
        ? 1
        : sites
          ? focus.kind === 'gas' && a.pair === focus.pair
            ? 0.72
            : 0.29 * reveal(p)
          : trace
            ? 0.61
            : 1
      const color = star ? tint.hot : tint[a.kind]
      const r =
        sites && !star && !(focus.kind === 'gas' && a.pair === focus.pair)
          ? 0.106 * reveal(p)
          : a.kind === 'gas'
            ? 0.181
            : star
              ? 0.204
              : 0.21
      atom.set(pd.length + a.id, p, r, codes[a.kind], gain, a.flash + a.hop, star)
      const q = point.copy(p).project(camera)
      if (r > 0.045 && abs(q.x) < 1 && abs(q.y) < 1 && abs(q.z) < 1) {
        targets.push({ id: a.id, x: w * (0.5 + 0.5 * q.x), y: h * (0.5 - 0.5 * q.y), radius: r * scale(p) })
      }
      fx.point(p, color, 0.91, gain * (0.28 + 0.19 * a.hop))
      fx.point(p, color, 0.34, gain * 0.125, 1)
      fx.point(p, color, 1.35, 0.104 * gain)
      if (a.flash > 0.01) {
        fx.point(p, tint.adsorbed, 0.15, 0.167 * a.flash * gain, 0, 1.76, 0.04)
        fx.point(p, tint.adsorbed, 1.64, 0.28 * a.flash * gain, 2)
      }
      if (star) {
        fx.point(p, color, 0.61, 0.42, 2)
        fx.point(p, color, 1.38, 0.095)
      }
      if (a.bond > 0) {
        if (bonds[a.pair]) {
          const b = bonds[a.pair]
          lines.add(b, p, tint.gas, a.bond * 0.88)
          for (let k = 1; k < 6; k++)
            fx.point(mid.lerpVectors(b, p, k / 6), tint.gas, 0.21, a.bond * 0.22 * gain)
        } else bonds[a.pair] = p
      }
    }
    for (let i = 0; i < pd.length; i++) {
      const p = pd[i]
      const adjacent = sites && shell.includes(i)
      const d = p.distanceTo(H[selected])
      const r = adjacent
        ? 0.285
        : sites
          ? Math.max(0.0001, 0.095 * reveal(p))
          : trace
            ? lerp(0.18, 0.31, smoothstep(d, 1.1, 4))
            : pdHost[i].y
              ? 0.251
              : 0.361
      const k = sites ? (adjacent ? 1 : lerp(0.56, 0.21, smoothstep(d, 1.1, 5.5))) : trace ? 0.71 : 1
      let nearest = 0,
        dist = Infinity
      for (let j = 0; j < H.length; j++) {
        const a = p.distanceToSquared(H[j])
        if (a < dist) {
          nearest = j
          dist = a
        }
      }
      const source = vector.subVectors(H[nearest], p).normalize()
      const heat = (1 - smoothstep(dist, 1, 3.3)) * (single && nearest !== selected ? 0.11 : 0.64)
      atom.set(i, p, r, 0, k, heat, false, source, codes[atoms[nearest].kind])
    }
    atom.upload()
    // Nearest neighbours define a square surface mesh, not Pd–Pd bond order.
    for (const [i, j] of surface) lines.add(pd[i], pd[j], tint.gas, sites ? 0.052 : trace ? 0.1 : 0.19)
    if (!sites) for (const [i, j] of lattice) lines.add(pd[i], pd[j], tint.gas, trace ? 0.044 : 0.078)
    cage.visible = sites && focus.depth > 0
    cage.position.set(site.x, site.y, site.z).multiplyScalar(expansion)
    cage.scale.setScalar(expansion)
    if (sites) {
      const color = focus.depth ? tint.absorbed : tint.adsorbed
      for (const i of shell) {
        fx.point(pd[i], color, 0.66, 0.1, 2)
        for (const j of shell) {
          if (i >= j || pd[i].distanceTo(pd[j]) > 1.75) continue
          lines.add(pd[i], pd[j], color, 0.91)
          for (let k = 1; k < 12; k++) fx.point(point.lerpVectors(pd[i], pd[j], k / 12), color, 0.28, 0.056)
        }
      }
    }
    if (trace) {
      const past = palladiumTrail(f)
      // Display previous sites in the current lattice reference frame.
      for (let i = 0; i <= past.length; i++) {
        const a = past[i] || focus
        point.set(a.x, a.y, a.z).multiplyScalar(expansion)
        if (i) {
          const gain = 0.31 + (0.7 * i) / past.length
          const length = prev.distanceTo(point),
            n = max(1, Math.ceil(length / 0.052))
          const strength = (4 * length * gain) / n
          for (let j = 0; j < n; j++) {
            mid.lerpVectors(prev, point, j / n)
            fx.point(mid, tint.hot, 0.132, strength * 1.61)
            fx.point(mid, tint.adsorbed, 0.43, strength * 0.16)
          }
        }
        prev.copy(point)
      }
    }
    lines.upload()
    fx.end()
    label.hidden = true
    const target = targets.find((q) => q.id === selected)
    if (target && single && w >= 194 && h >= 185) {
      const pair = focus.kind === 'gas' && atoms.find((a) => a.id !== selected && a.pair === focus.pair)
      const number = (i) => String(i + 1).padStart(2, '0')
      const hint = pair
        ? 'H₂ · ' + number(selected) + ' + ' + number(pair.id)
        : sites
          ? focus.depth
            ? tr('八面体间隙 · 6 Pd', 'Octahedron · 6 Pd')
            : tr('四重空心位 · 4 Pd', 'Hollow · 4 Pd')
          : 'H · ' + number(selected)
      label.hidden = false
      label.textContent = hint
      const inset = sites ? 76 : pair ? 58 : 38
      Object.assign(label.style, {
        left: max(inset, min(w - inset, target.x)) + 'px',
        top:
          max(
            62,
            min(
              h - 53,
              target.y + (target.y > h * 0.53 ? -1 : 1) * (sites ? min(h * 0.27, 159) : max(35, h * 0.098)),
            ),
          ) + 'px',
        background: '#061124dc',
        color: pair ? '#a9d8ff' : sites ? (focus.depth ? '#88ffde' : '#ffd498') : '#ffe587',
        fontSize: w < 322 ? '10px' : '12px',
      })
    }
    renderer.render(scene, camera)
    report = { targets, selected }
    return report
  }
  return {
    draw,
    reset,
    dispose() {
      state.pdEye = camera.position.clone().sub(control.target).toArray()
      local.abort()
      label.remove()
      control.dispose()
      scene.traverse((o) => {
        if (o.isInstancedMesh) o.dispose()
        o.material?.dispose()
        o.geometry?.dispose()
      })
    },
  }
}
