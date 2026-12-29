import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { lights } from './radiance152-field.js'
import { brCount, brCell, brSteps, clearBromine } from './bromine154-model.js'
import {
  brSky,
  brVertex,
  brFragment,
  windowVertex,
  windowFragment,
  planeFragment,
  trackVertex,
  trackFragment,
} from './bromine154-field.js'

const { max, min, hypot, sin, cos } = Math
const V = () => new T.Vector3()
const size = V().fromArray(brCell)
const half = size.clone().multiplyScalar(0.5)
const amber = new T.Color(1, 0.451, 0.112),
  blue = new T.Color(0.058, 0.75, 1),
  gold = new T.Color(1, 0.76, 0.17)
const addLight = { transparent: true, depthWrite: false, blending: T.AdditiveBlending }
const vec = (val) => ({ value: val })
function add(scene, geometry, vertexShader, fragmentShader, uniforms, opts = {}, order = 0) {
  const mesh = new T.Mesh(geometry, new T.ShaderMaterial({ vertexShader, fragmentShader, uniforms, ...opts }))
  mesh.frustumCulled = false
  mesh.renderOrder = order
  scene.add(mesh)
  return mesh
}
function quads(scene, count, attrs, vertex, fragment, uniforms, opts, order) {
  const geometry = new T.InstancedBufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  geometry.setIndex([0, 1, 2, 2, 3, 0])
  for (const [key, dim] of Object.entries(attrs))
    geometry.setAttribute(
      key,
      new T.InstancedBufferAttribute(new Float32Array(count * dim), dim).setUsage(T.DynamicDrawUsage),
    )
  const mesh = add(scene, geometry, vertex, fragment, uniforms, opts, order)
  return {
    ...geometry.attributes,
    mesh,
    upload(num) {
      geometry.instanceCount = num
      for (const key of Object.keys(attrs)) geometry.attributes[key].needsUpdate = true
    },
  }
}

function traceLabel(tag, tr) {
  const label = tag('br154-marker')
  Object.assign(label.style, {
    color: '#ffdb87',
    borderColor: '#f9c35682',
    background: '#070f19ee',
    font: '600 12px/1.3 system-ui',
  })
  const origin = tag('br154-key')
  Object.assign(origin.style, {
    whiteSpace: 'nowrap',
    bottom: '41px',
    left: '50%',
    top: 'auto',
    transform: 'translateX(-50%)',
    font: '600 11px/1.6 system-ui',
    background: '#060e1dd9',
  })
  origin.innerHTML =
    '<span style="color:#ffad58">● ' +
    tr('初始在左', 'Started left') +
    '</span>　<span style="color:#57dbff">● ' +
    tr('初始在右', 'Started right') +
    '</span>'
  const marks = ['0', 'x/L = 0.5', '1'].map((v, i) => {
    const el = tag('br154-scale')
    el.textContent = v
    Object.assign(el.style, {
      background: 'transparent',
      border: '0',
      color: i === 1 ? '#85e5fa' : '#afc9dd',
      padding: '0',
      font: '500 11px/1 ui-monospace, monospace',
      whiteSpace: 'nowrap',
      opacity: '.94',
    })
    return el
  })
  const marker = V()
  const inset = tag('br154-track')
  Object.assign(inset.style, {
    transform: 'none',
    left: '12px',
    top: 'auto',
    bottom: '45px',
    background: '#071326ef',
    borderRadius: '9px',
    padding: '0',
    lineHeight: '0',
  })
  inset.innerHTML = `<svg style="display:block;width:191px;height:92px" viewBox="0 0 191 92" width="191" height="92" role="img" aria-label="${tr('单个分子的轴向位置随时间变化', 'Axial position of one molecule over time')}">
    <g fill="#cadfee" font-family="system-ui" font-size="10.5">
      <text x="11" y="16">${tr('单分子位置', 'One molecule')}</text>
      <text x="180" y="16" text-anchor="end" fill="#ffe18c" font-family="monospace"></text>
      <text x="10" y="34">${tr('右', 'R')}</text>
      <text x="10" y="79">${tr('左', 'L')}</text>
    </g>
    <rect x="27" y="26" width="152" height="54" rx="2" fill="#081b30" stroke="#447aa5" stroke-opacity=".48"/>
    <path d="M27 53H179" fill="none" stroke="#54c4e6" stroke-opacity=".73" stroke-dasharray="3 3"/>
    <path stroke="#ffd16f" stroke-width="1.12" stroke-linejoin="round" fill="none"/>
    <circle r="3" fill="#fff9bd" stroke="#f7973e"/>
  </svg>`
  const value = inset.querySelectorAll('text')[1],
    graph = inset.querySelectorAll('path')[1],
    dot = inset.querySelector('circle')
  return {
    set(frame, w, h, ndc, camera) {
      const trace = frame.mode === 'trace'
      const { selected, trail, rate, step, selectedX } = frame
      const x = (ndc.x + 1) * w * 0.5,
        y = (1 - ndc.y) * h * 0.5
      label.hidden = !trace || w < 148 || h < 135 || Math.abs(ndc.x) > 0.992 || Math.abs(ndc.y) > 0.99
      for (let i = 0; i < 3; i++) {
        const el = marks[i]
        marker.set(0.5 * i - 0.5, -half.y, camera.position.z < 0 ? -half.z : half.z).project(camera)
        const mx = (marker.x + 1) * w * 0.5
        const my = (1 - marker.y) * h * 0.5 + 16
        el.hidden =
          trace ||
          Math.abs(camera.position.y) > camera.position.length() * 0.68 ||
          Math.abs(camera.position.x) > camera.position.length() * 0.82 ||
          mx < 14 ||
          mx > w - 14 ||
          my < 80 ||
          my > h - (frame.mode === 'origin' ? 72 : 41) ||
          h < 290 ||
          w < 305
        if (!el.hidden) {
          el.style.left = mx + 'px'
          el.style.top = my + 'px'
        }
      }
      origin.hidden = frame.mode !== 'origin' || h < 216 || w < 212
      if (!label.hidden) {
        label.textContent = 'Br₂ · ' + String(selected + 1).padStart(3, '0')
        label.style.top = max(46, min(h - 49, y + (y > h * 0.52 ? -1 : 1) * max(32, min(54, 0.077 * w)))) + 'px'
        label.style.left = max(48, min(w - 48, x)) + 'px'
      }
      inset.hidden = !trace || w < 340 || h < 325
      if (!inset.hidden) {
        inset.style.left = x < w * 0.51 && y > h - 207 ? w - 202 + 'px' : '11px'
        graph.setAttribute(
          'd',
          trail
            .map(
              ([u], i) =>
                (!i ? 'M' : 'L') +
                (27 + (152 * min(i, step)) / (brSteps * rate)).toFixed(2) +
                ' ' +
                (80 - u * 54).toFixed(2),
            )
            .join(''),
        )
        dot.setAttribute('cx', 27 + 152 * frame.t)
        dot.setAttribute('cy', 80 - selectedX * 54)
        value.textContent = 'x/L ' + selectedX.toFixed(3)
      }
    },
    dispose() {
      for (const el of [label, origin, inset, ...marks]) el.remove()
    },
  }
}

export function bromine154({ renderer, canvas, tr, state = {}, tag, onPick }) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(36, 1, 0.01, 12)
  const controls = new OrbitControls(camera, canvas)
  const referenceDistance = 2.28
  controls.enablePan = false
  controls.minDistance = 0.76
  controls.maxDistance = 4.15
  let dirty = true
  const reset = () => {
    camera.position.set(0.77, 0.51, 2.19).setLength(referenceDistance)
    controls.target.set(0, 0, 0)
    controls.update()
    dirty = true
  }
  reset()
  if (state.brEye) camera.position.fromArray(state.brEye)
  controls.update()
  controls.addEventListener('change', () => {
    dirty = true
  })
  const sky = { aspect: vec(1) }
  add(
    scene,
    new T.PlaneGeometry(2, 2),
    'varying vec2 st;void main(){st=position.xy;gl_Position=vec4(st,.999,1.);}',
    brSky,
    sky,
    { depthTest: false, depthWrite: false },
    -100,
  )
  const shell = {
    halfCell: vec(half),
    illumination: vec(1),
    density: vec(new Float32Array(20)),
    backlight: vec(1),
  }
  add(
    scene,
    new T.BoxGeometry(...brCell),
    windowVertex,
    windowFragment,
    shell,
    { ...addLight, side: T.DoubleSide },
    -2,
  )
  const section = new T.PlaneGeometry(size.z, size.y).rotateY(Math.PI * 0.5)
  add(scene, section, windowVertex, planeFragment, shell, { ...addLight, side: T.DoubleSide }, -1)

  const photo = { distanceToCell: vec(referenceDistance) }
  const atoms = quads(scene, 2 * brCount, { centre: 3, axis: 3, paint: 4 }, brVertex, brFragment, photo)
  const viewport = vec(new T.Vector2())
  const maxTrail = 95
  const ribbon = quads(
    scene,
    maxTrail,
    { start: 3, end: 3, age: 1 },
    trackVertex,
    trackFragment,
    { viewport },
    { ...addLight, depthTest: false },
    5,
  )
  const fx = lights(scene, 1024)
  const labels = traceLabel(tag, tr)
  const pos = V(),
    other = V(),
    axis = V(),
    focal = V()
  const local = new AbortController()
  const events = { signal: local.signal, capture: true }
  let finger
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      finger = e.isPrimary && e.button === 0 ? e : null
    },
    events,
  )
  const check = (e) => {
    if (
      finger &&
      (e.pointerId !== finger.pointerId || hypot(e.clientX - finger.clientX, e.clientY - finger.clientY) > 5)
    )
      finger = null
  }
  canvas.addEventListener('pointermove', check, events)
  canvas.addEventListener(
    'pointercancel',
    () => {
      finger = null
    },
    events,
  )
  canvas.addEventListener(
    'pointerup',
    (e) => {
      check(e)
      if (!finger) return
      finger = null
      const rect = canvas.getBoundingClientRect()
      const x = e.clientX - rect.left,
        y = e.clientY - rect.top
      let best = Infinity,
        target = -1
      for (let j = 0; j < brCount * 2; j++) {
        pos.fromBufferAttribute(atoms.centre, j)
        const z = -pos.applyMatrix4(camera.matrixWorldInverse).z
        pos.applyMatrix4(camera.projectionMatrix)
        const dist = hypot((pos.x + 1) * rect.width * 0.5 - x, (1 - pos.y) * rect.height * 0.5 - y)
        const radius = (rect.height * 0.5 * camera.projectionMatrix.elements[5] * atoms.paint.getX(j)) / z
        if (dist > max(e.pointerType === 'touch' ? 12 : 6, radius)) continue
        // A direct hit selects the closest visible lobe. Outside the silhouette
        // use the nearest centre within a small mobile-friendly hit area.
        const score = dist <= radius ? z : 10 + dist
        if (score < best) {
          target = j >> 1
          best = score
        }
      }
      if (target >= 0) onPick?.(target)
    },
    events,
  )
  let stamp, report
  function draw(frame, w, h) {
    if (!w || !h) return
    const { points, mode, step, selected, initialLeft, hits, trail } = frame
    const key = [w, h, frame.seed, frame.t, frame.rate, initialLeft, mode, selected].join('/')
    if (!dirty && key === stamp) return report
    dirty = false
    stamp = key
    const trace = mode === 'trace'
    const origin = mode === 'origin'
    camera.aspect = w / h
    const span = max(0.632 / camera.aspect, 0.475)
    camera.fov = (360 * Math.atan(span / referenceDistance)) / Math.PI
    controls.update()
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    sky.aspect.value = camera.aspect
    photo.distanceToCell.value = camera.position.length()
    viewport.value.set(w, h)
    shell.illumination.value = trace ? 0.65 : 1
    shell.backlight.value = trace || origin ? 0 : 1
    for (let i = 0; i < 20; i++) shell.density.value[i] = frame.expected[i] / 20
    fx.begin()
    focal.fromArray(points, 3 * selected).sub(half)
    for (let i = 0; i < brCount; i++) {
      pos.fromArray(points, i * 3).sub(half)
      const focus = trace && i === selected
      const cyan = origin && i >= initialLeft
      const near = Math.exp(-Math.abs(pos.x) * 36)
      const radius = focus ? 0.0166 : trace ? 0.0059 : 0.00975
      const az = i * 9.777 + step * (0.154 + 0.052 * sin(i))
      const tilt = i * 14.332 + step * (0.131 + 0.038 * cos(i))
      // Two equal lobes, rotating for orientation only. Positions and counts
      // refer to their common centre of mass, including at the reflecting walls.
      axis.set(cos(az) * cos(tilt), sin(tilt), sin(az) * cos(tilt))
      for (let z = 0; z < 2; z++) {
        const sign = z ? 1 : -1
        other.copy(pos).addScaledVector(axis, -sign * radius * 0.788)
        atoms.centre.setXYZ(i * 2 + z, other.x, other.y, other.z)
        atoms.axis.setXYZ(i * 2 + z, sign * axis.x, sign * axis.y, sign * axis.z)
        atoms.paint.setXYZW(i * 2 + z, radius, +cyan, focus ? 1.04 : trace ? 0.55 : 1 + near * 0.055, +focus)
      }
      if (focus) {
        fx.point(pos, gold, 0.079, 0.54, 2)
        fx.point(pos, gold, 0.18, 0.15)
        fx.point(pos, gold, 0.006, 0.43, 0, 0.132)
      } else if (!trace) {
        fx.point(pos, cyan ? blue : amber, 0.049, 0.062 + near * 0.052)
      }
    }
    atoms.upload(brCount * 2)
    // Small, decaying counter marks on the sampler plane. Their hues encode
    // travel direction, independent of the origin pigment on the Br₂ glyphs.
    for (const hit of hits) {
      pos.set(0, hit.y - half.y, hit.z - half.z)
      const color = hit.dir > 0 ? gold : blue
      const a = hit.age * 0.25
      fx.point(pos, color, 0.021 + 0.058 * a, (1 - a) * (trace ? 0.093 : 0.25), 2)
      fx.point(pos, color, 0.008, (1 - a) * (trace ? 0.02 : 0.26), 0, 0.038)
    }
    const count = max(0, min(maxTrail, trail.length - 1))
    ribbon.mesh.visible = count > 0
    for (let i = 0; i < count; i++) {
      const k = trail.length - count + i
      pos.fromArray(trail[k - 1]).sub(half)
      other.fromArray(trail[k]).sub(half)
      const strength = 0.11 + 0.89 * ((i + 1) / count) ** 1.4
      ribbon.start.setXYZ(i, pos.x, pos.y, pos.z)
      ribbon.end.setXYZ(i, other.x, other.y, other.z)
      ribbon.age.setX(i, strength)
      fx.point(other, gold, 0.016, strength * 0.43, 1)
    }
    ribbon.upload(count)
    fx.end()
    labels.set(frame, w, h, pos.copy(focal).project(camera), camera)
    renderer.render(scene, camera)
    report = { selected, count: brCount }
    return report
  }
  return {
    draw,
    reset,
    dispose() {
      state.brEye = camera.position.toArray()
      controls.dispose()
      local.abort()
      labels.dispose()
      clearBromine()
      scene.traverse((o) => {
        o.geometry?.dispose()
        o.material?.dispose()
      })
    },
  }
}
