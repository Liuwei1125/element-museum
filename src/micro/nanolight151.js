import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { seed, s, tau } from '../experiments/energy.js'
import {
  dotState,
  goldState,
  sampleColors,
  emissions,
  zincBlende,
  profile,
  confinementRadius,
} from './nanolight151-optics.js'
import {
  screen,
  ambient,
  opticsVertex,
  metal,
  flareVertex,
  flareFrag,
  sparkVertex,
  sparkFrag,
} from './nanolight151-field.js'
export { dotState, goldState } from './nanolight151-optics.js'
const { sin, cos, exp, max, min, sqrt } = Math
const v = (...a) => new T.Vector3(...a)
const rgba = (n) => new T.Color(n).convertLinearToSRGB()
const U = (p) => Object.fromEntries(Object.entries(p).map(([k, value]) => [k, { value }]))
const axis = v(0, 1, 0)
const spread = { transparent: true, depthWrite: false, blending: T.AdditiveBlending }
function add(parent, o) {
  parent.add(o)
  return o
}
function flare(root, tint, ring = 0) {
  const u = U({ strength: 0, ring, tint })
  const halo = add(
    root,
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({ uniforms: u, vertexShader: flareVertex, fragmentShader: flareFrag, ...spread }),
    ),
  )
  halo.frustumCulled = false
  return (r, gain, y = r) => {
    halo.visible = gain > 0.001
    halo.scale.set(r, y, 1)
    u.strength.value = gain
  }
}
function band(parent, points, color, width, closed = false) {
  const curve = new T.CatmullRomCurve3(points, closed)
  const obj = add(
    parent,
    new T.Mesh(
      new T.TubeGeometry(curve, points.length * 2, width, 6, closed),
      new T.MeshBasicMaterial({ color, ...spread }),
    ),
  )
  return obj
}
function disc(parent, color, r) {
  return add(
    parent,
    new T.Mesh(new T.TorusGeometry(r, 0.011, 6, 128), new T.MeshBasicMaterial({ color, ...spread })),
  )
}
function spots(root, rnd, tint, count, position) {
  const geom = new T.BufferGeometry()
  const pos = [],
    gain = []
  for (let i = 0; i < count; i++) {
    pos.push(...position(rnd, i))
    gain.push(rnd())
  }
  geom.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geom.setAttribute('u', new T.Float32BufferAttribute(gain, 1))
  const uniforms = U({ px: 1, mag: 1, opacity: 0, tint })
  const o = add(
    root,
    new T.Points(
      geom,
      new T.ShaderMaterial({ vertexShader: sparkVertex, fragmentShader: sparkFrag, uniforms, ...spread }),
    ),
  )
  o.frustumCulled = false
  return {
    mesh: o,
    draw(px, mag, opacity) {
      uniforms.px.value = px
      uniforms.mag.value = mag
      uniforms.opacity.value = opacity
    },
  }
}
function beadMaterial(glow, solid = false) {
  return new T.ShaderMaterial({
    vertexShader: opticsVertex,
    fragmentShader: metal,
    uniforms: U({
      glow,
      gain: 0,
      gold: +solid,
      shift: 0,
      charged: 0,
      signFace: 0,
      wave: 0,
      opening: 0,
      blur: 0,
    }),
  })
}
function traceChart(el, tr, optics, width, height, t) {
  const isDot = optics.index != null,
    compact = height < 245,
    w = min(380, width - (compact ? 14 : 30)),
    h = compact ? 39 : min(108, max(68, height * 0.18))
  const graphH = compact ? 17 : Math.round(h - 40),
    graphW = w - 20
  const labelColor = isDot ? '#e6f6ff' : '#ffd092'
  const line = (yFor, color, opacity, weight) => {
    const d = Array.from(
      { length: 161 },
      (_, i) =>
        (((graphW - 4) * i) / 160 + 2).toFixed(1) +
        ',' +
        (graphH - 2 - (graphH - 5) * yFor(400 + i * 2)).toFixed(1),
    ).join(' ')
    return (
      '<polyline stroke="' +
      color +
      '" stroke-width="' +
      weight +
      '" opacity="' +
      opacity +
      '" points="' +
      d +
      '" fill="none"/>'
    )
  }
  const ref = isDot
    ? emissions
        .map((peak, i) =>
          line(
            (w) => dotState(t, i / 4).gain * exp(-0.5 * ((w - peak) / 11) ** 2),
            '#' + sampleColors[i].toString(16),
            i === optics.index ? 1 : 0.26,
            i === optics.index ? 2.5 : 1.5,
          ),
        )
        .join('')
    : line((w) => profile(w, 520, 32), '#9baecb', 0.78, 1.4) +
      line((w) => profile(w, optics.peak, 32 + 12 * optics.mixed), labelColor, 1, 2.3)
  const title =
    w < 215
      ? isDot
        ? tr('发射', 'Emission')
        : tr('消光', 'Extinction')
      : isDot
        ? tr('发射示意', 'Emission sketch')
        : tr('纵向消光示意', 'Extinction sketch')
  const peak = 'λ ≈ ' + Math.round(isDot ? optics.wavelength : optics.peak) + ' nm'
  const heading = compact
    ? ''
    : `<div style="display:flex;justify-content:space-between;color:${labelColor}"><b>${title}</b><span>${peak}</span></div>`
  el.style.width = w + 'px'
  el.style.height = h + 'px'
  el.style.top = height - (compact ? 29 : 42) - h / 2 + 'px'
  el.style.padding = compact ? '4px 7px' : '5px 9px'
  el.style.fontSize = w < 154 ? '9px' : '10px'
  // Museum icons share a global SVG size. Charts must explicitly fill the panel.
  el.innerHTML = `${heading}<svg aria-hidden="true" style="width:100%;height:${graphH}px" viewBox="0 0 ${graphW} ${graphH}" preserveAspectRatio="none">${ref}</svg>
    <div style="display:flex;justify-content:space-between;border-top:1px solid #7eabaa77;padding-top:1px;color:#9cb3ce"><span>400</span><span>${compact ? peak : '560'}</span><span>${compact ? '720' : '720 nm'}</span></div>`
}
function opticalStage(env, cd) {
  const { renderer, canvas, tag, tr, state = {}, onPick } = env
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(35, 1, 0.05, 46)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.minDistance = 4.45
  controls.maxDistance = 14
  controls.minPolarAngle = 0.76
  controls.maxPolarAngle = 2.35
  controls.minAzimuthAngle = -1.14
  controls.maxAzimuthAngle = 1.14
  let dirty = true,
    last = '',
    press,
    pick,
    frozen,
    chartKey = ''
  controls.addEventListener('change', () => (dirty = true))
  function reset() {
    camera.position.set(0.36, 0.64, 8)
    controls.target.set(0, 0, 0)
    controls.update()
    dirty = true
  }
  reset()
  if (state.nanoEye) {
    camera.position.fromArray(state.nanoEye)
    controls.update()
  }
  const listeners = new AbortController()
  const options = { capture: true, signal: listeners.signal }
  const cancel = () => (press = null)
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary || e.button !== 0 || !onPick || !pick) return cancel()
      const rect = canvas.getBoundingClientRect()
      const ray = new T.Raycaster()
      ray.setFromCamera(
        new T.Vector2(
          ((e.clientX - rect.left) * 2) / rect.width - 1,
          1 - ((e.clientY - rect.top) * 2) / rect.height,
        ),
        camera,
      )
      const value = pick(ray.ray)
      if (value == null) return cancel()
      press = { x: e.clientX, y: e.clientY, id: e.pointerId, value }
    },
    options,
  )
  function move(e) {
    if (press && (press.id !== e.pointerId || Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6))
      cancel()
  }
  canvas.addEventListener('pointermove', move, options)
  canvas.addEventListener('pointercancel', cancel, options)
  canvas.addEventListener(
    'pointerup',
    (e) => {
      move(e)
      if (!press) return
      const { value } = press
      cancel()
      onPick(value)
    },
    options,
  )
  const skyU = U({ aspect: 1, clock: 0, gain: 0, gold: +!cd, glow: rgba(0xff8060) })
  const sky = add(
    scene,
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        vertexShader: screen,
        fragmentShader: ambient,
        depthTest: false,
        depthWrite: false,
        uniforms: skyU,
      }),
    ),
  )
  sky.frustumCulled = false
  sky.renderOrder = -500
  const chart = tag('nl-chart')
  Object.assign(chart.style, {
    left: '50%',
    background: '#060d1ed9',
    fontSize: '10px',
    padding: '5px 9px',
    fontFamily: 'var(--mono)',
    lineHeight: 1.2,
  })
  const badges = Array.from({ length: 7 }, () => tag('nl-badge'))
  function marker(i, text, p, color = '#ecfbff') {
    const l = badges[i]
    const a = p.clone().project(camera)
    if (Math.abs(a.x) > 0.98 || Math.abs(a.y) > 0.96) return
    const { w, h } = frozen
    const margin = min(w * 0.43, 11 + text.length * (/[一-龥]/.test(text) ? 5.8 : 3.6))
    const x = max(margin, min(w - margin, w * (1 + a.x) * 0.5))
    const y = max(h < 290 ? 43 : 58, min(h - 44, h * (1 - a.y) * 0.5))
    l.hidden = false
    l.textContent = text
    Object.assign(l.style, {
      left: x + 'px',
      top: y + 'px',
      color,
      fontSize: w < 310 ? '10px' : '12px',
      fontFamily: 'var(--mono)',
      padding: w < 310 ? '2px 4px' : '3px 7px',
    })
  }
  const update = (cd ? dots : gold)({ scene, marker, tr })
  function draw(t, w, h, { focus = 'all', low = true, value } = {}) {
    if (!w || !h) return
    const key = [w, h, t, focus, low, value].join('/')
    if (!dirty && last === key) return
    frozen = { w, h }
    const z = (cd ? dotState : goldState)(t, value)
    const tint = rgba(cd ? sampleColors[z.index] : 0xff8145)
    skyU.aspect.value = camera.aspect = w / h
    skyU.gain.value = cd ? z.gain : 0.58 + 0.42 * z.mixed
    skyU.clock.value = t
    skyU.glow.value.copy(tint)
    const span = max(2.03, (cd ? 2.02 : 2.12) / camera.aspect)
    camera.fov = (360 * Math.atan(span / 8)) / Math.PI
    camera.updateProjectionMatrix()
    controls.update()
    camera.updateMatrixWorld()
    for (const l of badges) l.hidden = true
    const px = min(7, max(1.45, (min(w, h) * (renderer.getPixelRatio?.() || 1)) / 128))
    pick = update({ t, w, h, focus, low, z, tint, px, gain: low ? 0.78 : 1 })
    chart.hidden = focus !== 'matter' || h < 175 || w < 140
    if (!chart.hidden) {
      const next = [w, h, cd ? z.index : z.peak, cd ? t : 0].join('/')
      if (next !== chartKey) traceChart(chart, tr, z, w, h, t)
      chartKey = next
    }
    renderer.render(scene, camera)
    last = key
    dirty = false
  }
  return {
    draw,
    reset,
    dispose() {
      state.nanoEye = camera.position.toArray()
      listeners.abort()
      controls.dispose()
      for (const l of [...badges, chart]) l.remove()
      const parts = new Set()
      scene.traverse((o) => {
        if (o.isInstancedMesh) parts.add(o)
        if (o.geometry) parts.add(o.geometry)
        if (o.material) parts.add(o.material)
      })
      for (const p of parts) p.dispose()
    },
  }
}
export function dotView(env) {
  return opticalStage(env, true)
}
export function goldView(env) {
  return opticalStage(env, false)
}

function crystal(parent, index, rnd) {
  const model = add(parent, new T.Group())
  const { positions, bonds, limit } = zincBlende(index)
  const size = limit * 0.136
  const tint = rgba(sampleColors[index])
  const layer = add(model, new T.Group())
  const surface = beadMaterial(tint)
  const atoms = add(layer, new T.InstancedMesh(new T.SphereGeometry(1, 15, 11), surface, positions.length))
  const links = add(layer, new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 6), surface, bonds.length))
  const o = new T.Object3D()
  const tones = [rgba(0x97cfff), rgba(0xe88367)]
  const pts = positions.map(({ xyz, k }, i) => {
    const p = v(...xyz).multiplyScalar(0.136)
    o.position.copy(p)
    o.scale.setScalar(k ? 0.084 : 0.097)
    o.updateMatrix()
    atoms.setMatrixAt(i, o.matrix)
    atoms.setColorAt(i, tones[k])
    return p
  })
  for (const [i, [a, b]] of bonds.entries()) {
    const p = pts[a],
      q = pts[b]
    o.position.lerpVectors(p, q, 0.5)
    o.quaternion.setFromUnitVectors(axis, q.clone().sub(p).normalize())
    o.scale.set(0.021, p.distanceTo(q), 0.021)
    o.updateMatrix()
    links.setMatrixAt(i, o.matrix)
    links.setColorAt(i, rgba(0x8fa8bc))
  }
  const bloom = flare(model, tint, 0.07)
  const skin = spots(model, rnd, tint, 5400, (r) => {
    // Thin contour to delineate the crystallite boundary.
    const a = r() * tau,
      y = r() * 2 - 1,
      u = sqrt(1 - y * y),
      k = 1 + 0.14 * r() ** 5
    return [u * cos(a) * k, y * k, u * sin(a) * k]
  })
  return {
    model,
    size,
    step(t, power, px, lighting, open) {
      surface.uniforms.opening.value = open ? size * 0.65 : 0
      layer.rotation.set(0.44 + 0.13 * cos(t * 6), 0.72 + t * 1.83, 0.55)
      bloom(size * 2.22, power * 0.41 * lighting)
      surface.uniforms.gain.value = power * 0.89 * lighting
      skin.draw(px, size, 0.51 * power * lighting)
    },
  }
}

function dots({ scene, marker, tr }) {
  const rnd = seed(4885)
  const samples = emissions.map((_, i) => crystal(scene, i, rnd))
  const wellColor = rgba(0xffc466)
  const envelope = spots(scene, rnd, wellColor, 16200, (r) => {
    const a = r() * tau,
      y = r() * 2 - 1,
      h = sqrt(1 - y * y),
      d = confinementRadius(r())
    return [d * h * cos(a), d * y, d * h * sin(a)]
  })
  const levels = add(scene, new T.Group())
  band(levels, [v(-1.22, -0.78, 0), v(0, -0.78, 0), v(1.22, -0.78, 0)], 0xffad6e, 0.027)
  const upper = band(levels, [v(-1.22, 0, 0), v(0, 0, 0), v(1.22, 0, 0)], 0x66e6ff, 0.027)
  const high = band(levels, [v(-1.22, 1.38, 0), v(0, 1.38, 0), v(1.22, 1.38, 0)], 0xb59cff, 0.018)
  high.material.opacity = 0.8
  const shade = disc(levels, 0xffab75, 0.125)
  shade.position.set(0.12, -0.78, 0)
  const electron = add(
    levels,
    new T.Mesh(new T.SphereGeometry(0.124, 36, 24), new T.MeshBasicMaterial({ color: 0xc1ffff })),
  )
  electron.material.transparent = true
  const occupied = add(levels, electron.clone())
  occupied.material = electron.material.clone()
  occupied.position.set(0.12, -0.78, 0)
  const eLight = flare(electron, rgba(0x4ee5ff))
  const occupiedLight = flare(occupied, rgba(0x4ee5ff))
  const pumped = add(levels, occupied.clone(false))
  pumped.material = occupied.material.clone()
  pumped.position.set(0.12, 1.38, 0)
  const pumpedLight = flare(pumped, rgba(0xd6acff))
  const phonons = band(
    levels,
    Array.from({ length: 51 }, (_, i) => v(0.12 + 0.06 * sin(i * 0.71), 1 - i / 50, 0)),
    0xffc583,
    0.014,
  )

  const hLight = flare(shade, rgba(0xffb74f))
  const ray = add(scene, new T.Group())
  const swatch = rgba(0xcceeff)
  const path = band(
    ray,
    Array.from({ length: 81 }, (_, k) => v(k * 0.016, 0.09 * sin(k * 0.39) * sin((k * Math.PI) / 80), 0)),
    0xffffff,
    0.014,
  )
  const light = flare(ray, swatch)
  const intake = add(scene, new T.Group())
  const pump = band(
    intake,
    Array.from({ length: 81 }, (_, i) => v(-i * 0.016, 0.082 * sin(i * 0.59) * sin((i * Math.PI) / 80), 0)),
    0xb498ff,
    0.014,
  )
  const absorbed = flare(intake, rgba(0x9a7dff))
  const clickHalo = disc(scene, 0xffffff, 1)
  const ball = new T.Sphere()
  return ({ t, w, h, focus, z, px, gain, tint }) => {
    const compare = focus === 'matter',
      level = focus === 'charge',
      selected = samples[z.index]
    for (const [i, m] of samples.entries()) {
      const current = i === z.index
      m.model.visible = current || compare
      if (!m.model.visible) continue
      if (compare) {
        // Crystals retain a common magnification. The five z positions vary
        // slightly to make parallax visible when the visitor turns the row.
        m.model.position.set(
          (i - 2) * 0.72,
          (i % 2 ? 0.94 : 0.11) + 0.12 * cos(t * 6 + i),
          -0.15 * cos(i * 1.6),
        )
        m.model.scale.setScalar(0.35)
      } else {
        m.model.position.set(0, 0, level ? -0.85 : 0)
        m.model.scale.setScalar(level ? 0.54 : 1)
      }
      const q = dotState(t, i / 4)
      m.step(t, q.gain, compare ? px * 0.68 : px, gain * (level ? 0.47 : 1), !compare && !level)
      if (compare && (w > 330 || current))
        marker(
          i,
          String(i + 1),
          m.model.position.clone().add(v(0, -0.59, 0)),
          '#' + sampleColors[i].toString(16),
        )
    }
    envelope.mesh.visible = !compare && !level
    wellColor.copy(tint)
    envelope.draw(px, selected.size, (0.056 + 0.16 * z.gain) * gain * min(1, px / 3.4))
    const epoch = Math.max(0, (t - 0.04 - z.index * 0.084) * 3.5) % 1
    const filled = s(epoch, 0.08, 0.175) * (1 - s(epoch, 0.56, 0.665))
    const cooling = s(epoch, 0.195, 0.3)
    clickHalo.visible = compare
    clickHalo.position.copy(selected.model.position)
    clickHalo.scale.setScalar(selected.size * 0.35 + 0.108)
    clickHalo.material.color.copy(tint).convertSRGBToLinear()
    clickHalo.material.opacity = 0.88
    levels.visible = level
    const gap = z.energy * 0.68
    upper.position.y = -0.78 + gap
    // Crossfade occupations at the two endpoints without drawing an
    // intermediate energy, or claiming to observe a carrier's path.
    electron.position.set(0.12, -0.78 + gap, 0.01)
    electron.material.opacity = filled * cooling
    pumped.material.opacity = filled * (1 - cooling)
    pumpedLight(0.56, filled * (1 - cooling) * 0.79 * gain)
    phonons.position.y = upper.position.y
    phonons.scale.y = 1.38 - upper.position.y
    phonons.material.opacity = filled * 4 * cooling * (1 - cooling)
    occupied.material.opacity = 1 - filled
    eLight(0.56, filled * cooling * 0.77 * gain)
    occupiedLight(0.56, (1 - filled) * 0.68 * gain)
    hLight(0.51, filled * 0.76 * gain)
    shade.visible = filled > 0.05
    for (const b of [path, pump]) b.material.opacity = 0.79
    ray.visible = !compare && z.gain > 0.01 && epoch > 0.54
    const out = s(epoch, 0.54, 1)
    ray.position.set(level ? 0.13 : 0.52 + selected.size * 0.57, level ? upper.position.y : 0.25, 0.21)
    ray.rotation.z = 0.63
    ray.translateX(out * 1.44)
    ray.scale.x = z.wavelength / 600
    path.material.color.copy(tint).convertSRGBToLinear()
    path.material.opacity = gain * sin(Math.PI * out)
    swatch.copy(tint)
    light(0.56, sin(Math.PI * out) * gain * 0.8)
    intake.visible = !compare && z.gain > 0.001 && epoch < 0.24
    intake.rotation.z = -0.44
    const inc = s(epoch, 0, 0.24)
    intake.position.set(level ? 0.12 : -selected.size * 0.82, level ? 1.38 : 0.32, 0.21)
    intake.translateX(-(1 - inc) * 1.3)
    pump.material.opacity = 0.76 * gain * sin(Math.PI * inc)
    absorbed(0.52, gain * sin(Math.PI * inc))
    if (level) {
      marker(0, tr('发光态', 'Emitting'), v(-0.64, upper.position.y + 0.1, 0.02), '#9cefff')
      marker(3, tr('激发', 'Pump'), v(0.75, 1.38, 0.02), '#d7beff')
      marker(1, tr('基态', 'Ground'), v(-0.56, -1.08, 0.02), '#ffccab')
      marker(2, z.energy.toFixed(2) + ' eV', v(0.87, -0.02, 0))
    } else if (!compare) {
      marker(0, 'CdSe  ·  ' + (z.index + 1) + '/5', v(0, -selected.size - 0.36, 0))
      marker(
        1,
        z.gain > 0.02 ? '≈ ' + z.wavelength + ' nm' : tr('等待激发', 'Before light'),
        v(0, selected.size + 0.37, 0),
        '#' + sampleColors[z.index].toString(16),
      )
    }
    return (ray) => {
      let hit,
        dist = Infinity
      for (const [i, m] of samples.entries()) {
        if (!m.model.visible) continue
        ball.center.copy(m.model.position)
        ball.radius = m.size * m.model.scale.x + 0.06
        const p = ray.intersectSphere(ball, v())
        if (!p || ray.origin.distanceTo(p) >= dist) continue
        dist = ray.origin.distanceTo(p)
        hit = (compare ? i : (i + 1) % 5) / 4
      }
      return hit
    }
  }
}

// The outside arrows sample the direction of a superposed quasistatic dipole
// field. There are no trajectories crossing from one nanoparticle to another.
export function dipoleDirection(x, y, z, offset) {
  const f = v()
  for (const sign of [-1, 1]) {
    const a = x - sign * offset,
      r2 = a * a + y * y + z * z
    if (r2 < 1e-10) continue
    const force = 1 / (r2 * r2 * sqrt(r2))
    f.x += (3 * a * a - r2) * force
    f.y += 3 * a * y * force
    f.z += 3 * a * z * force
  }
  return f
}
function polarisation(scene, rnd) {
  const root = add(scene, new T.Group())
  const field = add(
    root,
    new T.InstancedMesh(new T.ConeGeometry(1, 1, 7), new T.MeshBasicMaterial({ ...spread }), 1200),
  )
  field.frustumCulled = false
  const a = new T.Object3D(),
    p = v(),
    rgb = new T.Color()
  const cloud = []
  for (let k = 0; k < 4; k++)
    for (let j = -6; j <= 6; j++)
      for (let i = -9; i <= 9; i++) {
        const x = i * 0.251,
          y = j * 0.251,
          phi = (k * Math.PI) / 4
        if (j === 0 && k !== 0) continue
        cloud.push([x, y * cos(phi), y * sin(phi)])
      }
  const ions = []
  for (const sign of [-1, 1]) {
    const part = add(root, new T.Group())
    const aura = spots(part, rnd, rgba(0x84dfff), 8500, (r) => {
      const a = r() * tau,
        y = r() * 2 - 1,
        h = sqrt(1 - y * y),
        d = 1 + 0.115 * r() ** 4
      return [d * h * cos(a), d * y, d * h * sin(a)]
    })
    ions.push({ sign, part, aura })
  }
  return (active, offset, r, wave, px, gain) => {
    root.visible = active
    if (!active) return
    for (const { part, aura, sign } of ions) {
      part.position.x = sign * offset - wave * 0.071 * r
      aura.draw(px, r, 0.48 * gain)
    }
    field.count = 0
    field.material.opacity = 0.64 * Math.abs(wave) * gain
    for (const xyz of cloud) {
      p.set(...xyz)
      if (Math.hypot(Math.abs(p.x) - offset, p.y, p.z) < r + 0.115) continue
      const d = dipoleDirection(...xyz, offset)
      const energy = min(1, d.length() * 0.59)
      d.normalize().multiplyScalar(wave < 0 ? -1 : 1)
      a.position.copy(p)
      a.quaternion.setFromUnitVectors(axis, d)
      a.scale.set(0.017, 0.04 + 0.107 * energy, 0.017)
      a.updateMatrix()
      field.setMatrixAt(field.count, a.matrix)
      rgb.setRGB(0.13 + 0.68 * energy, 0.71, 0.98 - 0.5 * energy)
      field.setColorAt(field.count++, rgb)
    }
    field.instanceMatrix.needsUpdate = true
    if (field.instanceColor) field.instanceColor.needsUpdate = true
  }
}
function gold({ scene, marker, tr }) {
  const root = add(scene, new T.Group())
  const rnd = seed(79151),
    radius = 0.634,
    ball = new T.Sphere()
  const shapes = []
  const model = new T.IcosahedronGeometry(1, 8)
  const warm = rgba(0xffbc59)
  const core = flare(root, rgba(0xffad42))
  const volt = polarisation(root, rnd)
  for (const sign of [-1, 1]) {
    const skin = beadMaterial(warm, true)
    skin.uniforms.signFace.value = -sign
    const bead = add(root, new T.Mesh(model, skin))
    bead.scale.setScalar(radius)
    const pearl = flare(bead, warm)
    const layer = spots(bead, rnd, warm, 2300, (r) => {
      const a = r() * tau,
        y = r() * 2 - 1,
        u = sqrt(1 - y * y),
        k = 1 + 0.028 * r() ** 4
      return [u * cos(a) * k, y * k, u * sin(a) * k]
    })
    shapes.push({ sign, skin, bead, pearl, layer })
  }
  const orbs = add(scene, new T.InstancedMesh(new T.IcosahedronGeometry(1, 2), beadMaterial(warm, true), 54))
  orbs.frustumCulled = false
  orbs.material.uniforms.blur.value = 1
  const dust = Array.from({ length: 27 }, (_, i) => {
    const a = rnd() * tau,
      r = 2.35 + rnd() * 2.35
    return {
      a,
      x: r * cos(a),
      y: r * sin(a),
      z: -1.48 - rnd() * 3.08,
      r: 0.045 + rnd() * 0.141,
      twist: rnd() * tau,
      id: i,
    }
  })
  const shell = new T.Object3D()
  const haze = spots(scene, rnd, rgba(0xe98ca2), 1600, (r) => [
    (r() - 0.5) * 9,
    (r() - 0.5) * 7,
    -0.6 - 3 * r(),
  ])
  return ({ t, w, h, focus, z, px, gain }) => {
    const charge = focus === 'charge',
      compare = focus === 'matter'
    const wave = cos(t * tau * 3.5)
    const offset = radius * (1 + z.gap)
    const impulse = z.coupling * (0.31 + 0.69 * wave * wave)
    root.position.y = compare ? 0.54 : 0
    root.rotation.z = charge ? 0 : 0.1 + 0.13 * sin(t * 7)
    for (const { sign, skin, bead, pearl, layer } of shapes) {
      bead.position.x = sign * offset
      skin.uniforms.shift.value = impulse * gain * 1.34
      skin.uniforms.charged.value = charge ? 0.91 : 0
      skin.uniforms.wave.value = wave
      pearl(2.58, charge ? 0.025 : 0.079 * gain)
      layer.draw(px, 1, charge ? 0.09 : 0.48 * gain)
    }
    core(0.42 + 0.13 * z.gap, impulse * gain * 1.42, 1.08)
    volt(charge, offset, radius, wave, px, gain)
    orbs.visible = !charge && !compare
    if (orbs.visible) {
      orbs.count = 0
      for (const item of dust) {
        const p = item.twist + t * 8
        const alpha = item.a + 0.4 * cos(p)
        const local = s(z.power, 0.14 + (0.44 * (item.y + 4)) / 8, 0.43 + (0.48 * (item.y + 4)) / 8)
        const disp = item.r * (2.79 - 1.73 * local)
        for (const sign of [-1, 1]) {
          shell.position.set(
            item.x + 0.17 * sin(p) + sign * cos(alpha) * disp,
            item.y + 0.12 * cos(p * 1.39) + sign * sin(alpha) * disp,
            item.z,
          )
          shell.rotation.set(t * 3 + item.a, p * 0.64, item.twist)
          shell.scale.setScalar(item.r)
          shell.updateMatrix()
          orbs.setMatrixAt(orbs.count++, shell.matrix)
        }
      }
      orbs.instanceMatrix.needsUpdate = true
    }
    haze.mesh.rotation.z = t * 0.28
    haze.draw(px, 1, 0.45 * gain)
    if (charge) {
      // Each particle exhibits both poles. Do not imply net charge transfer.
      if (Math.abs(wave) > 0.09)
        for (const [i, { sign }] of shapes.entries())
          for (const j of [-1, 1]) {
            const label = j * wave > 0 ? '+' : '−'
            marker(
              i * 2 + (j === 1 ? 1 : 0),
              label,
              v(sign * offset + j * radius * 0.51, 0.2, 0.04),
              label === '+' ? '#ffb870' : '#9af2ff',
            )
          }
      marker(4, tr('纵向偶极', 'Longitudinal'), v(0, -1.27, 0))
    } else if (compare) {
      marker(0, tr('灰线孤立 · 金线配对', 'Grey single · Gold pair'), v(0, 1.54, 0), '#ffeac3')
    } else if (!charge) {
      marker(0, 's / D  ' + z.gap.toFixed(2), v(0, -1.16, 0), '#ffda91')
      marker(1, tr('纳米金', 'Au'), v(0, 1.18, 0))
    }
    return (ray) => {
      for (const { bead } of shapes) {
        bead.getWorldPosition(ball.center)
        ball.radius = radius
        if (ray.intersectsSphere(ball)) return z.control < 0.52 ? 1 : 0
      }
    }
  }
}
