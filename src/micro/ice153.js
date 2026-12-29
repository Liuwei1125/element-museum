import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { waterWindow, iceBounds, fronts, waterFrame, icePath } from './ice153-model.js'
import { seeds153 } from './thermal153.js'
import { mist, lights } from './radiance152-field.js'

const V = (...a) => new T.Vector3(...a)
const { max, min, PI } = Math
const tint = (x) => new T.Color(x).convertLinearToSRGB()
const liquid = tint(0xaa89e4),
  frozen = tint(0x58d9ff),
  porcelain = tint(0xf0fbff),
  amber = tint(0xffb361),
  aqua = tint(0x81ffef),
  pale = tint(0xdfffff)
const turquoise = tint(0x137aca),
  iceblue = tint(0x43b6ff)

// Display-referred shader for the magnified atomic glyphs. A simulated
// blue light strip in the upper hemisphere helps separate the two sheets.
function optics() {
  return new T.ShaderMaterial({
    vertexShader: `
      varying vec3 shade,n,v;
      void main(){
       vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
       n=normalize(normalMatrix*mat3(instanceMatrix)*normal);
       v=-p.xyz;
       shade=instanceColor;
       gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
     varying vec3 shade,n,v;
     void main(){
       vec3 N=normalize(n),V=normalize(v),k=normalize(vec3(-.54,.76,.46));
       float f=clamp(dot(N,V),0.,1.);
       vec3 r=reflect(-V,N);
       float d=max(0.,dot(k,N)),a=max(0.,dot(-k,N));
       float b=pow(max(dot(r,k),0.),24.);
       float e=smoothstep(.07,.46,abs(r.y-.9*r.x))*(1.-smoothstep(.83,.96,r.y));
       float q=smoothstep(.16,.36,r.y)*(1.-smoothstep(.45,.53,r.y));
       float edge=pow(1.-f,2.);
       float lum=dot(shade,vec3(.22,.69,.09));
       vec3 c=shade*(.29+.57*d+.41*a*a+.095*(1.-e));
       c+=vec3(.46,.8,1.)*.47*pow(max(dot(r,normalize(vec3(.47,-.5,-.64))),0.),8.)*lum;
       c+=vec3(.84,.95,1.)*(1.5*b+.26*q+.67*edge)*min(1.,1.46*lum);
       c+=shade*.36*pow(max(dot(N,normalize(vec3(.58,.66,-.41))),0.),4.);
       gl_FragColor=vec4(c,1.);
     }`,
  })
}
function batch(root, geo, count, material) {
  const m = new T.InstancedMesh(geo, material, count)
  m.frustumCulled = false
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(m)
  const cursor = new T.Object3D(),
    dy = V(0, 1, 0),
    v = V()
  const put = (pt, r, color, to) => {
    if (!to) {
      cursor.quaternion.identity()
      cursor.position.copy(pt)
      cursor.scale.setScalar(r)
    } else {
      v.copy(to).sub(pt)
      const len = v.length()
      if (len < 1e-6) return
      cursor.position.copy(pt).lerp(to, 0.5)
      cursor.scale.set(r, len, r)
      cursor.quaternion.setFromUnitVectors(dy, v.multiplyScalar(1 / len))
    }
    cursor.updateMatrix()
    m.setColorAt(m.count, color)
    m.setMatrixAt(m.count++, cursor.matrix)
  }
  return {
    begin: () => (m.count = 0),
    put,
    end() {
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    },
  }
}

export function ice153({ renderer, canvas, tr, state = {}, tag, onPick }) {
  const ice = waterWindow()
  const scene = new T.Scene(),
    group = new T.Group()
  scene.add(group)
  const camera = new T.PerspectiveCamera(33, 1, 0.1, 75)
  const ctl = new OrbitControls(camera, canvas)
  ctl.enablePan = false
  ctl.minDistance = 5.2
  ctl.maxDistance = 32
  let dirty = true,
    last = '',
    key = '',
    arrival,
    focusRing
  function reset() {
    camera.position.set(1.86, -3.38, 15.53)
    ctl.target.set(0, 0, 0)
    ctl.update()
    dirty = true
  }
  reset()
  if (state.iceEye) {
    camera.position.fromArray(state.iceEye)
    ctl.update()
  }
  ctl.addEventListener('change', () => (dirty = true))
  const surface = optics(),
    sky = mist(scene)
  sky.tint.value.copy(turquoise)
  const count = ice.sites.length,
    fx = lights(group, 2600)
  const ball = batch(group, new T.SphereGeometry(1, 21, 15), 3 * count, surface)
  const rod = batch(group, new T.CylinderGeometry(1, 1, 1, 10, 1, true), 13 * count, surface)
  const pill = tag('ice153-hint')
  const abort = new AbortController(),
    opts = { capture: true, signal: abort.signal }
  let finger = null
  const screen = []
  const stop = () => (finger = null)
  canvas.addEventListener('pointerdown', (e) => (finger = e.button === 0 && e.isPrimary ? e : null), opts)
  const check = (e) => {
    if (
      finger &&
      (e.pointerId !== finger.pointerId ||
        Math.hypot(e.clientX - finger.clientX, e.clientY - finger.clientY) > 5)
    )
      stop()
  }
  canvas.addEventListener('pointermove', check, opts)
  canvas.addEventListener('pointercancel', stop, opts)
  canvas.addEventListener(
    'pointerup',
    (e) => {
      check(e)
      if (!finger) return
      stop()
      const bounds = canvas.getBoundingClientRect()
      let best = Infinity,
        chosen = -1
      for (const { x, y, z, id, r } of screen) {
        const d = Math.hypot(e.clientX - bounds.left - x, e.clientY - bounds.top - y)
        if (d > max(13, r * 1.45)) continue
        const score = d / max(7, r) + 0.34 * z
        if (score < best) {
          best = score
          chosen = id
        }
      }
      if (chosen >= 0) onPick?.(chosen)
    },
    opts,
  )

  const p = V(),
    a = V(),
    b = V(),
    zero = V(),
    temp = new T.Color()
  let path, lastHistory
  function trail(f, id) {
    let prev = null
    for (let j = 0; j <= 26; j++) {
      let t = (Math.floor(f.t * 96) - 25 + j) / 96
      if (t < 0) continue
      if (j === 26) t = f.t
      const n = path.length - 1,
        index = min(n - 1, Math.floor(t * n))
      const pt = path[index][id].o.clone().lerp(path[index + 1][id].o, t * n - index)
      if (prev) {
        const weight = j / 26,
          intensity = weight * min(1, prev.distanceTo(pt) * 12)
        for (let k = 0; k < 7; k++) {
          p.copy(prev).lerp(pt, k / 7)
          fx.point(p, amber, 0.126, 0.1 * intensity)
          fx.point(p, pale, 0.03, 0.29 * intensity)
        }
        rod.put(prev, 0.004 + 0.013 * weight, temp.copy(amber).multiplyScalar(0.3 + weight * 0.75), pt)
      }
      prev = pt
    }
  }
  function draw(f, w, h) {
    if (!w || !h) return
    const seed = f.seed || [0, 0]
    const layout = [
      seed[0],
      seed[1],
      f.nuclei,
      f.process,
      f.drive,
      f.seedAt,
      f.onset,
      f.bath,
      f.history ? null : f.temperature,
      f.history ? null : f.solid,
    ].join('|')
    const frame = [layout, w, h, f.t, f.mode, f.temperature, f.solid, f.process, f.selected, f.bath].join('|')
    if (!dirty && frame === last && lastHistory === f.history) return
    if (layout !== key || lastHistory !== f.history) {
      lastHistory = f.history
      arrival = fronts(ice, seeds153(seed, f.nuclei))
      const pt = V(iceBounds * seed[0], iceBounds * seed[1], 2 / 3)
      focusRing = ice.rings.reduce((r, c) => (c.centre.distanceTo(pt) < r.centre.distanceTo(pt) ? c : r))
      key = layout
      path = icePath(ice, arrival, f.history || (() => f), f.process)
    }
    const { atoms, links } = waterFrame(ice, arrival, { ...f, path })
    const follow = f.mode === 'trace',
      lens = f.mode === 'lattice',
      wide = !follow && !lens
    const selected = atoms[f.selected] || atoms[0]
    const centre = wide
      ? zero
      : lens
        ? focusRing.centre
        : selected.o.clone().lerp(ice.sites[selected.id].p, 0.27)
    group.position.copy(centre).negate()
    const span = wide ? 6.96 : lens ? 2.51 : 2.84
    camera.aspect = w / h
    camera.fov = (360 / PI) * Math.atan((span * max(1, 1 / camera.aspect)) / 16)
    camera.updateProjectionMatrix()
    ctl.update()
    camera.updateMatrixWorld()
    dirty = false
    last = frame
    const complete = focusRing.ids.every((id) => atoms[id].order > 0.9)
    const zoomScale = h / (2 * Math.tan((camera.fov * PI) / 360))
    sky.clock.value = f.t
    sky.aspect.value = camera.aspect
    sky.age.value = 4
    sky.lit.value = 0.18 + 0.14 * f.solid
    sky.crowd.value = 0.41
    sky.drive.value = 0.84
    fx.begin()
    ball.begin()
    rod.begin()
    screen.length = 0
    // The close lenses isolate the chosen neighbour shell or basal ring.
    const eye = camera.position.clone().add(centre).sub(selected.o).normalize()
    const roles = atoms.map((s) => {
      const track = follow && s.id === selected.id,
        ring = lens && complete && focusRing.ids.includes(s.id)
      const dist = s.o.distanceTo(centre)
      const layer = s.o.z
      let range = wide ? 1 : lens ? min(1, max(0, (2.83 - dist) * 1.25)) : min(1, max(0, (3.12 - dist) * 1.45))
      if (follow && !track) {
        // Cut foreground neighbours out of the line of sight to the tracer.
        // Their hidden portions do not enter the visible contact count.
        a.copy(s.o).sub(selected.o)
        const z = a.dot(eye)
        if (z > 0) range *= min(1, max(0, (a.addScaledVector(eye, -z).length() - 0.24) / 0.39))
      }
      const opacity = wide
        ? 0.77 + 0.22 * min(1, max(-1, layer))
        : track || ring
          ? 1
          : (0.31 + 0.46 * max(0, 1 - dist / 2.94)) * (0.63 + 0.37 * range)
      const flare = 4 * s.order * (1 - s.order)
      const lock = ring || track
      return { track, ring, range, opacity, flare, lock }
    })
    const hit = V()
    let neighbours = 0
    for (const s of atoms) {
      const { id, o, order } = s
      const { track, range, opacity, flare, lock } = roles[id]
      if (range < 0.08) continue
      const radius = (track ? 0.226 : lock ? 0.177 : wide ? 0.179 : 0.162) * (0.1 + 0.9 * range)
      temp.copy(liquid).lerp(frozen, order)
      if (lock) temp.copy(track ? amber : aqua)
      else if (wide) temp.lerp(amber, flare * 0.96)
      temp.multiplyScalar(opacity)
      ball.put(o, radius, temp)
      fx.point(o, temp, lock ? 0.75 : 0.51, lock ? 0.205 : 0.254)
      if (lock || flare > 0.08) fx.point(o, lock ? temp : amber, 0.99, lock ? 0.065 : flare * opacity * 0.32)
      const alpha = opacity * (track ? 1 : 0.97)
      for (const hydrogen of s.h) {
        rod.put(o, radius * 0.25, temp.copy(frozen).lerp(porcelain, 0.78).multiplyScalar(alpha), hydrogen)
        ball.put(hydrogen, radius * 0.54, temp.copy(porcelain).multiplyScalar(alpha))
      }
      hit.copy(o).sub(centre)
      const z = hit.distanceTo(camera.position)
      hit.project(camera)
      const px = {
        x: (w * (1 + hit.x)) / 2,
        y: (h * (1 - hit.y)) / 2,
        r: (zoomScale * radius) / z,
        z: z / 16,
        id,
      }
      if (range > 0.45) screen.push(px)
    }
    for (const { i, j, k, weight, ordered } of links) {
      const A = roles[i],
        B = roles[j]
      const active = A.track || B.track || (A.ring && B.ring)
      const vis = weight * min(A.opacity, B.opacity)
      if (vis < 0.03 || min(A.range, B.range) < 0.45) continue
      if (A.track || B.track) neighbours++
      const start = atoms[i].h[k],
        end = atoms[j].o
      const intensity = active ? 1 : max(0.29, vis * (ordered ? 1 : 0.93))
      const color = active ? aqua : ordered ? frozen : liquid
      const thick = active ? 0.025 : ordered ? 0.024 : 0.017
      temp.copy(color).multiplyScalar(intensity)
      for (let n = 0; n < 4; n++) {
        a.copy(start).lerp(end, 0.12 + n * 0.18)
        b.copy(start).lerp(end, 0.222 + n * 0.18)
        rod.put(a, thick, temp, b)
        p.copy(a).lerp(b, 0.5)
        fx.point(p, color, active ? 0.21 : 0.135, active ? 0.27 : 0.22 * intensity)
      }
    }
    if (follow) trail(f, selected.id)
    if (lens && complete) {
      for (const id of focusRing.ids) {
        const atom = atoms[id]
        fx.point(atom.o, aqua, 0.48, 0.085)
      }
    }
    if (wide) {
      for (const ring of ice.rings) {
        const q = ring.ids.reduce((a, id) => a + atoms[id].order, 0) / 6
        if (q < 0.05) continue
        fx.point(ring.centre, iceblue, 1.81, q * 0.081)
      }
    }
    pill.hidden = wide || h < 215 || w < 146
    if (!pill.hidden) {
      const brief = w < 294
      pill.textContent = lens
        ? complete
          ? tr(brief ? '六元环' : '冰 Ih · 起伏的六元环', brief ? 'Six-ring' : 'Ice Ih · Puckered ring')
          : tr('氢键重排', 'H-bond exchange')
        : tr('图示氢键 ', 'Links shown ') + neighbours
      const y = min(h - 58, h * 0.805)
      Object.assign(pill.style, {
        left: '50%',
        top: y + 'px',
        fontSize: brief ? '10px' : '12px',
        color: follow ? '#ffcf96' : '#abf9fc',
        padding: '4px 8px',
      })
    }
    ball.end()
    rod.end()
    fx.end()
    renderer.render(scene, camera)
  }
  return {
    draw,
    reset,
    dispose() {
      state.iceEye = camera.position.toArray()
      abort.abort()
      ctl.dispose()
      pill.remove()
      surface.dispose()
      path = null
      lastHistory = null
      scene.traverse((o) => {
        o.geometry?.dispose()
        if (o.material !== surface) o.material?.dispose()
        if (o.isInstancedMesh) o.dispose()
      })
    },
  }
}
