import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { s, seed, tau, v } from '../experiments/energy.js'
import { pinningState, pinnedOffset } from './pinning151-model.js'
import { skyFrag, bodyVert, bodyFrag, fiberVert, fiberFrag, cellVert, cellFrag } from './pinning151-field.js'

const { cos, sin, PI, abs } = Math

// Pool every luminous curve in one draw. The same marked defect is used at
// every phase. No frame history affects a scrub or replay.
function ribbons(scene, uniforms) {
  const max = 14200
  const g = new T.BufferGeometry()
  function attr(name, n) {
    const a = new T.BufferAttribute(new Float32Array(2 * n * max), n)
    g.setAttribute(name, a)
    a.setUsage(T.DynamicDrawUsage)
    return a
  }
  const pos = attr('position', 3),
    tangent = attr('tangent', 3),
    band = attr('band', 2),
    shade = attr('shade', 3)
  const indices = new T.BufferAttribute(new Uint16Array(max * 6), 1)
  g.setIndex(indices)
  const obj = new T.Mesh(
    g,
    new T.ShaderMaterial({
      vertexShader: fiberVert,
      fragmentShader: fiberFrag,
      uniforms,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  obj.material.forceSinglePass = true
  obj.renderOrder = 9
  obj.frustumCulled = false
  scene.add(obj)
  let points = 0,
    index = 0
  const p = v(),
    q = v(),
    diff = v()
  function line(n, fn) {
    if (points + n + 1 > max) throw new Error('Field ribbon pool')
    for (let i = 0; i <= n; i++) {
      const [x, y, z, width, r, g, b] = fn(i / n)
      const k = 2 * points++
      pos.setXYZ(k, x, y, z)
      pos.setXYZ(k + 1, x, y, z)
      band.setXY(k, -1, width)
      band.setXY(k + 1, 1, width)
      shade.setXYZ(k, r, g, b)
      shade.setXYZ(k + 1, r, g, b)
      if (i) {
        diff.set(x, y, z).sub(i === 1 ? p : q)
        tangent.setXYZ(k - 2, diff.x, diff.y, diff.z)
        tangent.setXYZ(k - 1, diff.x, diff.y, diff.z)
        if (i === n) {
          diff.set(x, y, z).sub(p)
          tangent.setXYZ(k, diff.x, diff.y, diff.z)
          tangent.setXYZ(k + 1, diff.x, diff.y, diff.z)
        }
        const a = indices.array
        a[index++] = k - 2
        a[index++] = k
        a[index++] = k - 1
        a[index++] = k - 1
        a[index++] = k
        a[index++] = k + 1
      }
      q.copy(p)
      p.set(x, y, z)
    }
  }
  return {
    line,
    start() {
      points = index = 0
    },
    finish() {
      g.setDrawRange(0, index)
      for (const a of [pos, tangent, shade, band]) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, 2 * points * a.itemSize)
        a.needsUpdate = true
      }
      indices.clearUpdateRanges()
      indices.addUpdateRange(0, index)
      indices.needsUpdate = true
    },
  }
}

function instrument(scene, U, wire) {
  function solid(metal) {
    return new T.ShaderMaterial({
      uniforms: { ...U, metal: { value: +metal } },
      vertexShader: bodyVert,
      fragmentShader: bodyFrag,
    })
  }
  const baseMat = solid(false),
    magMat = solid(true)
  const disc = new T.Mesh(new T.CylinderGeometry(1.34, 1.34, 0.46, 112), baseMat)
  disc.position.y = -0.55
  scene.add(disc)
  const magnet = new T.Mesh(new T.CylinderGeometry(0.72, 0.72, 0.54, 112), magMat)
  scene.add(magnet)
  const ring = new T.Mesh(new T.TorusGeometry(0.697, 0.018, 12, 104), magMat)
  ring.rotation.x = 0.5 * PI
  ring.position.y = 0.261
  magnet.add(ring)
  const rim = new T.Mesh(new T.TorusGeometry(1.31, 0.022, 12, 120), baseMat)
  rim.rotation.x = 0.5 * PI
  rim.position.y = 0.214
  disc.add(rim)

  function field(st) {
    const x = st.x * 2,
      y = 2 * (st.y - 0.115) - 0.32
    magnet.scale.y = 0.741
    magnet.position.set(x, y, 0)
    magnet.rotation.set(st.pitch, st.spin, st.tilt)
    // Each exterior curve leaves one pole and returns into the other.
    // Screening compresses the outer branches in the gap. The innermost
    // branches still penetrate the sample in the chosen mixed-state example.
    const p = v(),
      axis = v(0, 1, 0).applyQuaternion(magnet.quaternion)
    for (let k = 0; k < 5; k++) {
      const a0 = k / 4
      const anchors = k === 0
      const ease = st.screen * (anchors ? 0.065 : 0.93)
      const H = 0.49 + 0.203 * (4 - k)
      const dz = y + 0.31 - 0.2
      const reach = 0.99 + 0.291 * (4 - k)
      const bottom = y - 0.2 - ((1 - ease) * H + ease * Math.max(0.012, dz * 0.77))
      const ext = 0.122 + 0.124 * k
      for (let j = 0; j < 10; j++) {
        const a = (tau * (j + 0.09 * k + 0.03)) / 10,
          ca = cos(a),
          sa = sin(a)
        const above = y + 0.2 + H * 0.64
        const endpoint = (side) =>
          v(x + ext * ca, y + (side * 0.178 - ext * (ca * axis.x + sa * axis.z)) / axis.y, ext * sa)
        const lowX = x * (1 - 0.72 * st.pinned),
          returnX = x * (1 - 0.33 * st.pinned)
        const wrap = new T.CatmullRomCurve3(
          [
            endpoint(-1),
            v(x * 0.86 + ext * ca, y - 0.2 - (y - 0.2 - bottom) * 0.5, ext * sa),
            v(lowX + reach * 0.37 * ca, bottom, reach * 0.37 * sa),
            v(returnX + reach * 0.795 * ca, bottom + (y - bottom) * 0.18, reach * 0.795 * sa),
            v(returnX + reach * ca, y - 0.033, reach * sa),
            v(x + reach * 0.79 * ca, above - (above - y) * 0.155, reach * 0.79 * sa),
            v(x + reach * 0.402 * ca, above, reach * 0.402 * sa),
            v(x + ext * ca, y + 0.2 + 0.26 * H, ext * sa),
            endpoint(1),
          ],
          false,
          'centripetal',
        )
        wire.line(80, (u) => {
          wrap.getPoint(u, p)
          const lum =
            (0.55 + 0.12 * cos(2.2 * a) + 0.105 * a0) *
            (0.82 + 0.18 * st.screen) *
            (1 - 0.23 * st.screen * (1 - s(u, 0.27, 0.38)))
          const warm = s(u, 0.29, 0.78)
          return [
            p.x,
            p.y,
            p.z,
            0.033 + 0.021 * a0,
            lum * (0.105 + 0.89 * warm),
            lum * (0.86 - 0.54 * warm),
            lum * (1.08 + 0.073 * warm),
          ]
        })
      }
    }
    for (let k = 0; k < 5; k++) {
      const r = 0.57 + 0.157 * k
      wire.line(80, (u) => {
        const a = tau * u
        return [
          x * (0.33 - 0.052 * k) + r * cos(a),
          -0.306,
          r * sin(a),
          0.025,
          0.04 * st.screen,
          0.55 * st.screen,
          0.78 * st.screen,
        ]
      })
    }
    if (abs(st.deflection) > 0.001) {
      // A fixed vertical reference below the displaced magnet.
      const gain = Math.min(1, Math.abs(st.deflection) * 5)
      wire.line(10, (u) => [0, -0.31 + u * (y + 0.11), 0, 0.015, gain * 0.84, gain * 0.73, gain * 0.24])
    }
    // A short gold arrow indicates only the lateral restoring component.
    // Its length is deliberately independent of the displacement amplitude.
    if (abs(st.deflection) > 0.025) {
      const light = s(abs(st.deflection), 0.025, 0.19)
      const direction = -Math.sign(x),
        tip = 0.31 * direction
      const mark = (x, y, z) => [x, y, z, 0.06, light * 1.59, 0.88 * light, 0.21 * light]
      wire.line(12, (u) => mark(tip * (2 * u - 1), 1.91, 0))
      for (const side of [-1, 1]) {
        wire.line(6, (u) => mark(tip - 0.14 * u * direction, 1.91 + side * 0.096 * u, 0))
      }
    }
  }
  return (st, on) => {
    disc.visible = magnet.visible = on
    if (on) field(st)
  }
}

function local(scene, U, wire) {
  const group = new T.Group()
  scene.add(group)
  const cell = new T.PlaneGeometry(1, 1)
  const current = new T.InstancedMesh(
    cell,
    new T.ShaderMaterial({
      vertexShader: cellVert,
      fragmentShader: cellFrag,
      uniforms: U,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
    }),
    80,
  )
  current.frustumCulled = false
  current.renderOrder = 6
  const defect = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshPhongMaterial({
      color: 0xffb344,
      emissive: 0x985409,
      shininess: 35,
      specular: 0xfff7cc,
      flatShading: true,
    }),
    100,
  )
  defect.frustumCulled = false
  current.material.blending = T.AdditiveBlending
  group.add(current, defect)
  const floor = new T.Mesh(
    new T.CylinderGeometry(1.835, 1.835, 0.32, 120),
    new T.ShaderMaterial({
      uniforms: { ...U, metal: { value: 0 } },
      vertexShader: bodyVert,
      fragmentShader: bodyFrag,
    }),
  )
  group.add(floor)
  const mat = new T.Object3D(),
    c = new T.Color()
  const random = seed(390113)
  const sites = []
  for (let j = -4; j <= 4; j++)
    for (let i = -4; i <= 4; i++) {
      const a = i + 0.5 * (j % 2),
        b = j * 0.866025404
      if (Math.hypot(a, b) > 3.12) continue
      const central = !a && !b
      sites.push({
        a: central ? 0 : a + 0.23 * (random() - 0.5),
        b: central ? 0 : b + 0.23 * (random() - 0.5),
        p: random() * tau,
        glow: random() * 0.49 + 0.47,
        central,
        depth: central ? 0 : (random() - 0.5) * 0.81,
      })
    }
  return (st, mode) => {
    group.visible = mode !== 'all'
    if (!group.visible) return
    const zoom = mode === 'matter'
    const scale = zoom ? 1.194 : 0.524
    floor.position.y = zoom ? -1.391 : -0.373
    current.count = defect.count = 0
    const q = st.pinned,
      drive = st.deflection
    const d = zoom ? 1.445 : 0.337
    for (const { a, b, p, glow, central, depth } of sites) {
      if (zoom && Math.hypot(a, b) > 1.42) continue
      const x = scale * a,
        z = scale * b
      const y = zoom ? depth : -0.133
      const strength = central ? 1 : glow
      const place = (height) => x + pinnedOffset((height - y) / d, drive, zoom ? 0.46 : 0.036)
      // The pinning site marks a local inhomogeneity, not an atom.
      if (zoom) {
        mat.position.set(x, y, z)
        mat.scale.set(0.115, 0.094, 0.106).multiplyScalar(central ? 1.45 : 0.7)
        mat.rotation.set(p, 0.42, p * 0.5)
        mat.updateMatrix()
        defect.setMatrixAt(defect.count++, mat.matrix)
        for (let k = 0; k < 6; k++) {
          const r = 0.071 + 0.016 * cos(k + p)
          mat.position.set(x + 0.132 * cos(k), y + 0.075 * sin(2 * k + p), z + 0.122 * sin(k))
          mat.scale.set(r, r, r)
          mat.updateMatrix()
          defect.setMatrixAt(defect.count++, mat.matrix)
        }
      }
      const kmax = zoom ? 3 : 1
      for (let k = 0; k < kmax; k++) {
        const ht = zoom ? (k - 1) * 0.698 - 0.152 : -0.192
        const size = zoom ? 0.91 : 0.545
        mat.position.set(place(ht), ht, z)
        mat.rotation.set(-PI * 0.5, 0, p * 0.38)
        mat.scale.setScalar(size)
        mat.updateMatrix()
        current.setMatrixAt(current.count, mat.matrix)
        c.setRGB(zoom ? 0.18 : 0.81 * strength, 0.38 + 0.4 * strength, 1)
        current.setColorAt(current.count++, c)
      }
      if (q < 0.002) continue
      const y0 = zoom ? -1.24 : -0.216,
        y1 = zoom ? 1.36 : 0.54 + 0.275 * glow
      for (let k = 0; k < (zoom ? 10 : 1); k++) {
        const inner = k === 0
        wire.line(30, (u) => {
          const ht = y0 + (y1 - y0) * u
          const a = (tau * (k - 1)) / 9 + p
          const w = inner ? 0 : 0.126 + 0.031 * cos(4 * ht + p)
          const fade = zoom ? s(u, 0, 0.09) * (1 - s(u, 0.82, 1)) : 1 - s(u, 0.51, 1)
          const lum = fade * q * strength * (inner ? 1 : 0.54)
          return [
            place(ht) + w * cos(a),
            ht,
            z + w * sin(a),
            inner ? (zoom ? 0.137 : 0.051) : 0.018,
            lum * 0.26,
            lum * 0.87,
            lum * 1.31,
          ]
        })
      }
    }
    if (zoom) {
      // Draw an inert lattice reference on both cut planes.
      for (const y of [-1.22, 1.186])
        for (let i = -4; i <= 4; i++) {
          const r = i * 0.388,
            d = Math.sqrt(3.1 - r * r)
          for (const axis of [0, 1])
            wire.line(8, (u) => {
              const a = (2 * u - 1) * d
              return [axis ? a : r, y, axis ? r : a, 0.012, 0.034, 0.165, 0.24]
            })
        }
    }
    current.instanceMatrix.needsUpdate = true
    current.instanceColor.needsUpdate = true
    defect.instanceMatrix.needsUpdate = true
  }
}

export function pinningView({ renderer, canvas, tag, tr, state = {}, onPick }) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.05, 60)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.minDistance = 3.4
  controls.maxDistance = 16
  controls.minPolarAngle = 0.095
  controls.maxPolarAngle = 1.742
  let dirty = true,
    last = '',
    mode
  const U = { screen: { value: 0 }, detail: { value: 0 }, tilt: { value: 0 }, gain: { value: 1 } }
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: U,
      vertexShader: `
 varying vec2 uvN;
 void main(){uvN=position.xy;gl_Position=vec4(uvN,.99999,1.);}`,
      fragmentShader: skyFrag,
      depthWrite: false,
      depthTest: false,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -40
  scene.add(sky)
  const key = new T.DirectionalLight(0xcbeaff, 2.6)
  key.position.set(2, 4, 8)
  scene.add(key, new T.HemisphereLight(0xe0f3ff, 0x383344, 0.98))
  const wire = ribbons(scene, U),
    overview = instrument(scene, U, wire),
    sample = local(scene, U, wire)
  const name = tag('yp-pin'),
    pin = tag('yp-sample')
  const poses = (state.yPoses ??= {})
  const choose = (reset = false) => {
    const base =
      mode === 'charge' ? v(0.5, 7.13, 3.6) : mode === 'matter' ? v(0.82, 1.87, 7.74) : v(1.16, 2.24, 7.59)
    camera.position.copy(base)
    if (!reset && poses[mode]) camera.position.fromArray(poses[mode])
    controls.target.set(0, mode === 'charge' ? -0.12 : mode === 'matter' ? 0 : 0.04, 0)
    controls.update()
    dirty = true
  }
  controls.addEventListener('change', () => {
    dirty = true
  })
  const reset = () => choose(true)
  const abort = new AbortController(),
    options = { signal: abort.signal }
  let press = null
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      press = e.isPrimary && e.button === 0 ? [e.clientX, e.clientY] : null
    },
    options,
  )
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (press && Math.hypot(e.clientX - press[0], e.clientY - press[1]) > 5) press = null
    },
    options,
  )
  canvas.addEventListener('pointercancel', () => (press = null), options)
  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (!press || !e.isPrimary) return
      press = null
      const b = canvas.getBoundingClientRect()
      onPick?.(Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)))
    },
    options,
  )
  function label(el, text, x, y, w, h, amber = false) {
    el.hidden = !text || h < 179
    if (el.hidden) return
    el.textContent = text
    el.style.color = amber ? '#ffd390' : '#c6fbff'
    el.style.left = Math.max(50, Math.min(w - 50, x * w)) + 'px'
    el.style.top = Math.max(54, Math.min(h - 50, y * h)) + 'px'
  }
  function draw(t, w, h, { focus = 'all', low = true, value = 0.82 } = {}) {
    const id = [t, w, h, focus, value, low].join('/')
    if (!dirty && last === id) return
    if (mode !== focus) {
      if (mode) poses[mode] = camera.position.toArray()
      mode = focus
      choose()
    }
    controls.update()
    camera.aspect = w / h
    const ext = mode === 'all' ? 2.47 : 2.2
    const span = ext * Math.max(1, 1.025 / camera.aspect)
    camera.fov = (Math.atan(span / 8) * 360) / PI
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const st = pinningState(t, value)
    const { pinned, deflection } = st
    U.screen.value = st.screen
    U.tilt.value = deflection
    U.detail.value = mode === 'all' ? 0 : 1
    U.gain.value = low ? 0.92 : 1.11
    wire.start()
    overview(st, mode === 'all')
    sample(st, mode)
    wire.finish()
    const field = mode === 'all',
      zoom = mode === 'matter'
    const before = pinned < 0.1
    const first = field
      ? abs(deflection) > 0.025
        ? tr('横向回复力', 'Restoring force')
        : tr('永磁体', 'Magnet')
      : zoom
        ? tr('涡旋', 'Vortex')
        : tr('环形超电流', 'Supercurrent')
    const second = field ? 'YBCO' : zoom ? tr('钉扎中心', 'Pinning site') : 'Φ₀ = h / 2e'
    const push = field && abs(deflection) > 0.025
    const compact = h < 385 || w < 268
    label(
      name,
      (before && !field) || compact ? '' : first,
      field ? 0.51 : 0.56,
      push ? 0.096 : field ? 0.139 : 0.155,
      w,
      h,
      push,
    )
    label(
      pin,
      compact && push ? first : before && !zoom && !field ? tr('降温中', 'Cooling') : second,
      0.5,
      0.847,
      w,
      h,
      zoom || (compact && push),
    )
    renderer.render(scene, camera)
    last = id
    dirty = false
  }
  return {
    draw,
    reset,
    dispose() {
      if (mode) poses[mode] = camera.position.toArray()
      abort.abort()
      controls.dispose()
      const resources = new Set()
      scene.traverse((m) => {
        if (m.isInstancedMesh) resources.add(m)
        if (m.geometry) resources.add(m.geometry)
        if (m.material) resources.add(m.material)
      })
      for (const r of resources) r.dispose()
      name.remove()
      pin.remove()
    },
  }
}
