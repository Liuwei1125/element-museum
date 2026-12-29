import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { lights } from './radiance152-field.js'
import { gaBuffers, gaFrame, gaTrail, gaCount, gaEdges, gaPath, gaLattice } from './gallium153-model.js'
import { gaSky, gaAtomVertex, gaAtomFragment, gaEdgeVertex, gaEdgeFragment } from './gallium153-field.js'
import { seeds153, initial153, thermal153 } from './thermal153.js'

const { min, max, abs, hypot } = Math
const V = () => new T.Vector3()
const shade = (r, g, b) => new T.Color(r, g, b)
const aqua = shade(0.15, 0.76, 1),
  mint = shade(0.19, 1, 0.76),
  gold = shade(1, 0.78, 0.24),
  white = shade(1, 0.97, 0.81)
const mix = T.MathUtils.lerp
const range = T.MathUtils.smoothstep

function instances(scene, geometry, vs, fs, count) {
  const tint = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4)
  geometry.setAttribute('state', tint.setUsage(T.DynamicDrawUsage))
  const mesh = new T.InstancedMesh(
    geometry,
    new T.ShaderMaterial({ vertexShader: vs, fragmentShader: fs }),
    count,
  )
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled = false
  scene.add(mesh)
  return {
    mesh,
    tint,
    upload(n) {
      mesh.count = n
      mesh.instanceMatrix.needsUpdate = tint.needsUpdate = true
      mesh.boundingSphere = null
    },
  }
}
// Orthographic projection of the same identity's recent positions. Rotation
// follows the model camera. Distances in this chart use a local model scale.
function gaInset(tag, tr) {
  const el = tag('ga153-inset')
  Object.assign(el.style, {
    position: 'absolute',
    transform: 'none',
    left: '12px',
    bottom: '48px',
    top: 'auto',
    pointerEvents: 'none',
    lineHeight: 0,
    padding: '0',
    background: '#081323ed',
    border: '1px solid #91a9ca45',
    borderRadius: '10px',
    overflow: 'hidden',
    color: '#c9d9ee',
  })
  el.innerHTML = `<svg style="display:block;width:158px;height:120px" width="158" height="120" viewBox="0 0 158 120" role="img" aria-label="${tr('标记原子的轨迹投影', 'Projected path of tagged atom')}">
  <path d="M13 57H145 M79 23V90" fill="none" stroke="#98d5ff33" stroke-dasharray="2 3"/>
  <text fill="#cce4ef" x="11" y="16" font-family="system-ui" font-size="10.8">${tr('轨迹投影', 'Projected track')}</text>
  <path fill="none" stroke="#ffd680" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
  <circle r="3" stroke="#bad2de" fill="#071526"/>
  <circle r="3.2" fill="#fff3b0" stroke="#ffb958" stroke-width="2"/>
  <path stroke="#97dcff" stroke-width="1.2" fill="none"/>
  <text fill="#97dcff" x="43" y="110" font-family="monospace" font-size="10.8"/>
  <text fill="#ffda82" text-anchor="end" x="147" y="110" font-family="monospace" font-size="10.8"/>
  </svg>`
  const [, line, tick] = el.querySelectorAll('path')
  const [first, last] = el.querySelectorAll('circle')
  const [, unit, movement] = el.querySelectorAll('text')
  const p = V(),
    src = V()
  return {
    el,
    update(records, camera, w, h, isTrace) {
      el.hidden = !isTrace || w < 312 || h < 305
      if (el.hidden) return
      const orientation = camera.matrixWorldInverse
      const xy = records.map((q) => {
        p.fromArray(q).applyMatrix4(orientation)
        return [p.x, -p.y]
      })
      let x0 = Infinity,
        y0 = Infinity,
        x1 = -Infinity,
        y1 = -Infinity
      for (const [x, y] of xy) {
        x0 = min(x0, x)
        x1 = max(x1, x)
        y0 = min(y0, y)
        y1 = max(y1, y)
      }
      const scale = min(145, 113 / max(0.01, x1 - x0), 60 / max(0.01, y1 - y0))
      const projected = xy.map(([x, y]) => [
        (79 + (x - 0.5 * (x0 + x1)) * scale).toFixed(2),
        (57 + (y - 0.5 * (y0 + y1)) * scale).toFixed(2),
      ])
      line.setAttribute('d', 'M' + projected.map((q) => q.join(' ')).join('L'))
      for (const [circle, q] of [
        [first, projected[0]],
        [last, projected.at(-1)],
      ]) {
        circle.setAttribute('cx', q[0])
        circle.setAttribute('cy', q[1])
      }
      const step = [0.1, 0.2, 0.5, 1, 2, 5, 10].find((u) => u * scale >= 11) || 10
      const pixels = scale * step
      tick.setAttribute('d', 'M11 103v5m0 -2.5h' + pixels + 'm0 -2.5v5')
      unit.setAttribute('x', String(15 + pixels))
      unit.textContent = step + ' Å'
      const distance = src.fromArray(records[0]).distanceTo(p.fromArray(records.at(-1)))
      movement.textContent = '|Δr| ' + distance.toFixed(2) + ' Å'
    },
  }
}
export function gallium153({ renderer, canvas, tr, state = {}, tag, onPick }) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.2, 180)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.minDistance = 21
  controls.maxDistance = 99
  let dirty = true
  function reset() {
    camera.position.set(15, 13, 51)
    controls.target.set(0, 0, 0)
    controls.update()
    dirty = true
  }
  reset()
  if (state.gaEye) {
    camera.position.fromArray(state.gaEye)
    controls.update()
  }
  controls.addEventListener('change', () => {
    dirty = true
  })
  const sky = { clock: { value: 0 }, aspect: { value: 1 }, melt: { value: 0 } }
  const backdrop = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: sky,
      depthWrite: false,
      depthTest: false,
      vertexShader: 'varying vec2 st; void main(){ st=position.xy; gl_Position=vec4(st,.999,1.); }',
      fragmentShader: gaSky,
    }),
  )
  backdrop.frustumCulled = false
  backdrop.renderOrder = -100
  scene.add(backdrop)
  const ga = instances(scene, new T.SphereGeometry(1, 22, 16), gaAtomVertex, gaAtomFragment, gaCount)
  const edges = instances(
    scene,
    new T.CylinderGeometry(1, 1, 1, 10, 1, true),
    gaEdgeVertex,
    gaEdgeFragment,
    gaEdges.length,
  )
  const fx = lights(scene, 1700)
  const data = gaBuffers()
  const transform = new T.Object3D(),
    pos = V(),
    dest = V(),
    up = new T.Vector3(0, 1, 0),
    delta = V(),
    focal = V()
  const paint = Array.from({ length: gaCount }, () => ({ light: 0, front: 0 }))
  const local = new AbortController(),
    events = { signal: local.signal, capture: true }
  let finger
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      finger = e.isPrimary && e.button === 0 ? e : null
    },
    events,
  )
  function check(e) {
    if (
      finger &&
      (finger.pointerId !== e.pointerId || hypot(e.clientX - finger.clientX, e.clientY - finger.clientY) > 5)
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
      const rect = canvas.getBoundingClientRect(),
        ray = new T.Raycaster()
      ray.setFromCamera(
        {
          x: (2 * (e.clientX - rect.left)) / rect.width - 1,
          y: 1 - (2 * (e.clientY - rect.top)) / rect.height,
        },
        camera,
      )
      const hit = ray.intersectObject(ga.mesh, false)[0]
      if (hit) onPick?.(hit.instanceId)
    },
    events,
  )

  const callout = tag('ga153-spot'),
    inset = gaInset(tag, tr)
  callout.style.pointerEvents = 'none'
  let history,
    signature = '',
    path,
    frameStamp,
    report
  function draw(frame, w, h) {
    if (!w || !h) return
    const { mode, process, t, solid, temperature, nuclei } = frame
    const seed = frame.seed || [0, 0]
    const key = [process, nuclei, ...seed, frame.drive, frame.seedAt].join('/')
    if (!path || history !== frame.history || key !== signature) {
      history = frame.history
      signature = key
      path = gaPath(history || thermal153({ ...initial153(31), ...frame }).at, process, seeds153(seed, nuclei))
      dirty = true
    }
    const selected = Math.max(0, Math.min(gaCount - 1, frame.selected | 0))
    const trace = mode === 'trace',
      lattice = mode === 'lattice'
    const stamp = [t, solid, temperature, mode, selected, w, h].join('/')
    if (!dirty && stamp === frameStamp) return report
    frameStamp = stamp
    dirty = false
    const { points: p, order, solidCount } = gaFrame(frame, path, data)
    focal.fromArray(p, selected * 3)
    camera.aspect = w / h
    const size = trace ? 13.35 : 15.24
    camera.fov = (360 * Math.atan((size / 54) * max(1, 1 / camera.aspect))) / Math.PI
    controls.update()
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    sky.aspect.value = camera.aspect
    sky.melt.value = 1 - solid
    sky.clock.value = t
    fx.begin()
    // A mint edge light follows the active interface. Depth cues use
    // the physical model coordinates so they survive arbitrary orbiting.
    for (let i = 0; i < gaCount; i++) {
      pos.fromArray(p, 3 * i)
      const isTarget = i === selected
      const layer = range(gaLattice[3 * i + 2], -1.5, 2)
      const distance = pos.distanceTo(focal)
      const front = 4 * order[i] * (1 - order[i])
      const visible = trace ? 1 - range(distance, 1.4, 10.8) : lattice ? layer : 1
      const gain = trace ? 0.48 : lattice ? 0.44 : 0.82
      const intensity = (paint[i].light = mix(gain, 1, visible))
      paint[i].front = front
      const r = trace
        ? isTarget
          ? 0.69
          : mix(0.3, 0.54, visible)
        : lattice
          ? mix(0.21, 0.69, visible)
          : mix(0.96, 0.89, order[i])
      transform.position.copy(pos)
      transform.quaternion.identity()
      transform.scale.setScalar(r)
      transform.updateMatrix()
      ga.mesh.setMatrixAt(i, transform.matrix)
      ga.tint.setXYZW(i, order[i], front, +(trace && isTarget), intensity)
      if (front > 0.05) {
        fx.point(pos, mint, 3.42, 0.23 * front * intensity)
        fx.point(pos, mint, 1.63, 0.53 * front * intensity, 2)
      }
      if (trace && isTarget) {
        fx.point(pos, gold, 2.21, 0.21, 2)
        fx.point(pos, white, 1.62, 0.43, 2)
      }
    }
    ga.upload(gaCount)
    let n = 0,
      nearest = Infinity,
      nearestID = -1,
      neighbourID = -1,
      nearestLink = -1
    for (const { i, j, short } of gaEdges) {
      const both = min(order[i], order[j])
      if (both < 0.24) continue
      const isTarget = i === selected || j === selected
      let visibility = min(paint[i].light, paint[j].light) * range(both, 0.24, 0.91)
      const front = max(paint[i].front, paint[j].front)
      if (trace && !isTarget) visibility *= 0.33
      const r = (short ? (lattice ? 0.155 : 0.146) : lattice ? 0.057 : 0.039) * visibility
      pos.fromArray(p, 3 * i)
      dest.fromArray(p, 3 * j)
      delta.subVectors(dest, pos)
      transform.position.lerpVectors(pos, dest, 0.5)
      transform.scale.set(r, delta.length(), r)
      transform.quaternion.setFromUnitVectors(up, delta.normalize())
      transform.updateMatrix()
      edges.mesh.setMatrixAt(n, transform.matrix)
      edges.tint.setXYZW(n, +short, +(trace && isTarget), front, visibility)
      n++
      if (short) {
        fx.point(transform.position, aqua, 1.24, 0.136 * visibility)
        if (lattice && both > 0.955) {
          const z = gaLattice[3 * i + 2]
          const score = transform.position.distanceToSquared(focal) + 0.42 * (4 - z) ** 2
          if (score < nearest) {
            nearest = score
            nearestID = i
            neighbourID = j
            nearestLink = n - 1
          }
        }
      }
    }
    if (nearestID >= 0) {
      pos.fromArray(p, 3 * nearestID)
      dest.fromArray(p, 3 * neighbourID)
      edges.tint.setXYZW(nearestLink, 1, 1, 0, 1)
      for (const id of [nearestID, neighbourID]) {
        ga.tint.setXYZW(id, 1, 0, 0.72, 1)
        fx.point(delta.fromArray(p, id * 3), gold, 1.38, 0.35, 2)
      }
    }
    edges.upload(n)
    const pathPoints = trace ? gaTrail(path, t, selected) : []
    pathPoints.push(focal.toArray())
    inset.update(pathPoints, camera, w, h, trace)
    if (trace) {
      for (let i = 1; i < pathPoints.length; i++) {
        const f = i / pathPoints.length
        dest.fromArray(pathPoints[i])
        delta.fromArray(pathPoints[i - 1])
        const length = dest.distanceTo(delta)
        // Constant emission per path length, even during lattice vibration.
        for (let k = 0; k < 4; k++) {
          pos.lerpVectors(delta, dest, k * 0.25)
          const power = length * (0.4 + f * 1.2)
          fx.point(pos, gold, 0.25, 1.55 * power)
          fx.point(pos, white, 0.125, 2.9 * power)
          fx.point(pos, gold, 0.6, 0.04 * power)
        }
      }
    }
    fx.end()
    callout.hidden = true
    if (trace || (lattice && nearestID >= 0)) {
      if (trace) pos.copy(focal)
      else pos.lerp(dest, 0.5)
      pos.project(camera)
      const x = ((1 + pos.x) * w) / 2,
        y = ((1 - pos.y) * h) / 2
      const text = trace
        ? 'Ga · ' + String(selected + 1).padStart(3, '0')
        : tr('短邻距 · 2.48 Å', 'Short pair · 2.48 Å')
      const margin = trace || w < 260 ? 43 : 67
      if (trace) inset.el.style.left = x < w * 0.5 && y > h - 205 ? w - 172 + 'px' : '12px'
      if (abs(pos.x) < 0.98 && abs(pos.y) < 0.95 && h > 138) {
        callout.hidden = false
        callout.textContent = w < 260 && !trace ? '≈ 2.48 Å' : text
        const yOffset = max(32, min(72, h * (trace ? 0.078 : 0.109)))
        Object.assign(callout.style, {
          left: max(margin, min(w - margin, x)) + 'px',
          top: max(59, min(h - 48, y + (y > h * 0.55 ? -1 : 1) * yOffset)) + 'px',
          fontSize: w < 300 ? '10px' : '12px',
          color: '#ffe196',
          background: '#060f20e8',
        })
      }
    }
    renderer.render(scene, camera)
    report = { selected, ordered: order[selected] > 0.5, solidCount, count: gaCount }
    return report
  }
  return {
    draw,
    reset,
    dispose() {
      state.gaEye = camera.position.toArray()
      controls.dispose()
      local.abort()
      callout.remove()
      inset.el.remove()
      scene.traverse((o) => {
        if (o.isInstancedMesh) o.dispose()
        o.geometry?.dispose()
        o.material?.dispose()
      })
    },
  }
}
