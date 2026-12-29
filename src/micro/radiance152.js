import * as T from 'three'
import { format } from './emission152.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { s, seed, tau, v } from '../experiments/energy.js'
import { pointCloud, bath, lights, mist } from './radiance152-field.js'
import { profile, cloudSamples, spacing, lightPhase } from './radiance152-model.js'

const { sin, cos, pow, abs, exp, max, min, PI } = Math
// All custom materials write display-referred colours in the same space.
const rgb = (x) => new T.Color(x).convertLinearToSRGB()
const cool = rgb('#499dff'),
  hot = rgb('#ff875d'),
  pale = rgb('#b8fbff'),
  white = rgb('#ffffff')
export function radianceView({ renderer, canvas, tr, tag, state = {}, onPick }) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(32, 1, 0.1, 55)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.minDistance = 3.1
  controls.maxDistance = 14
  let dirty = true,
    frame = '',
    stamp = '',
    width,
    height
  const reset = () => {
    camera.position.set(0.51, 0.84, 8)
    controls.target.set(0, 0, 0)
    controls.update()
    dirty = true
  }
  reset()
  if (state.rayEye) {
    camera.position.fromArray(state.rayEye)
    controls.update()
  }
  controls.addEventListener('change', () => (dirty = true))
  const local = new AbortController()
  const cap = { signal: local.signal, capture: true }
  let finger
  const cancel = () => (finger = null)
  canvas.addEventListener('pointerdown', (e) => (finger = e.button === 0 && e.isPrimary ? e : null), cap)
  canvas.addEventListener('pointercancel', cancel, cap)
  const check = (e) => {
    if (
      finger &&
      (finger.pointerId !== e.pointerId ||
        Math.hypot(finger.clientX - e.clientX, finger.clientY - e.clientY) > 5)
    )
      cancel()
  }
  canvas.addEventListener('pointermove', check, cap)
  canvas.addEventListener(
    'pointerup',
    (e) => {
      check(e)
      if (finger) onPick?.()
      cancel()
    },
    cap,
  )
  const sky = mist(scene),
    bathU = bath(scene),
    fx = lights(scene, 4800)
  const count = 27648
  const bodies = [pointCloud(scene, count), pointCloud(scene, count)]
  const labels = Array.from({ length: 5 }, () => tag('ray152-tag'))
  const halfWidths = new Map()
  const label = (i, txt, point, dy = 0, pigment = '#dbf4ff') => {
    const p = point.clone().project(camera)
    if (abs(p.x) > 1 || abs(p.y) > 1) return
    const l = labels[i]
    const edge = min(width * 0.47, txt.length * (/[一-鿿]/.test(txt) ? 5 : 3.4) + 13)
    // On a pocket display keep the photon caption clear of the lower state.
    const projectedX = (width * (1 + p.x)) / 2
    const x = width < 260 && i === 2 ? width - edge : max(edge, min(width - edge, projectedX))
    const y = max(height < 290 ? 67 : 68, min(height - 44, (height * (1 - p.y)) / 2 + dy))
    for (const other of labels)
      if (
        !other.hidden &&
        other !== l &&
        abs(parseFloat(other.style.top) - y) < 25 &&
        abs(parseFloat(other.style.left) - x) < edge + halfWidths.get(other)
      )
        return
    halfWidths.set(l, edge)
    l.hidden = false
    l.textContent = txt
    Object.assign(l.style, {
      left: x + 'px',
      top: y + 'px',
      fontSize: width < 300 ? '10px' : '12px',
      color: pigment,
      padding: '3px 7px',
    })
  }
  const rng = seed(89513)
  const emitters = Array.from({ length: 70 }, () => [
    rng() * 5.2 - 2.6,
    rng() * 5.2 - 2.6,
    rng() * 3.7 - 2.74,
    rng(),
    rng() * tau,
    rng() * tau,
  ])
  const pos = v(),
    offset = v()
  const atom = bodies.map(() => ({}))
  function draw(
    t,
    w,
    h,
    { key, line, color, power = 1, focus = 'all', kind = 'tube', low = true, allowed = true, speed = 1 },
  ) {
    if (!w || !h) return
    const selected = [key, line.from, line.to, line.nm, line.label, kind].join('/')
    const next = [selected, t, w, h, focus, power, color, low, allowed, speed].join('/')
    if (!dirty && frame === next) return
    dirty = false
    frame = next
    width = w
    height = h
    const band = kind === 'band',
      heat = band || kind === 'flame',
      compare = focus === 'charge',
      wide = focus === 'matter'
    if (selected !== stamp) {
      for (const [i, cloud] of bodies.entries()) {
        const p = (atom[i] = profile(key, line, !!i, band))
        cloud.replace(cloudSamples(p, count, !!i))
      }
      stamp = selected
    }
    camera.aspect = w / h
    const scale = max(2.13, (compare ? 1.79 : 2.14) / camera.aspect)
    camera.fov = (360 * Math.atan(scale / 8)) / PI
    controls.update()
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const px = min(7.9, max(1.5, ((renderer.getPixelRatio?.() || 1) * min(w, h)) / 129))
    const q = lightPhase(t, power, allowed)
    const tint = rgb(color || '#ffbd69'),
      glow = tint.clone().lerp(white, 0.23)
    const active = power > 0,
      gain = (low ? 0.82 : 1) * Math.sqrt(max(0, power))
    const bright = q.emission + q.collision * (allowed ? 0.67 : 0.1)
    for (const e of labels) e.hidden = true
    for (const u of [sky, bathU]) {
      u.fire.value = +heat
      u.clock.value = t
      u.tint.value.copy(tint)
      u.crowd.value = +wide
    }
    sky.aspect.value = w / h
    sky.lit.value = bright * 0.8
    sky.age.value = line.nm * 0.014
    sky.drive.value = gain
    bathU.px.value = px
    bathU.gain.value = gain * (wide ? 0.57 : 0.67)
    fx.begin()
    const source = v(compare ? -0.54 : wide ? -0.52 : -0.33, compare ? -0.82 : 0, 0)
    const hue = heat ? hot : cool
    const ready = (i) => i === +q.upper
    for (const [i, cloud] of bodies.entries()) {
      const p = atom[i],
        o = cloud.a
      o.visible = compare || ready(i)
      if (!o.visible) continue
      const stateColor = (i ? tint : cool).clone().lerp(white, 0.06)
      const level = ready(i) ? 1 : 0.52
      const radius = compare ? 0.82 : wide ? 0.52 : 1.34
      const shape = radius * (i ? 1.01 : 0.84)
      o.scale.setScalar(shape)
      o.rotation.set(0.12, 0.23, p.sites ? -0.21 : -0.37)
      o.position.copy(source)
      if (compare && i) o.position.y = 0.83
      const lum = (active ? 0.94 : 0.22) * level * (low ? 0.84 : 1) * (p.sites ? 0.71 : 1)
      cloud.light(stateColor, lum * (wide ? 0.061 : compare ? 0.45 : 1.01) * (p.h ? 0.77 : 1), px, camera)
      fx.point(o.position, stateColor, shape * 1.54, lum * 0.64)
      fx.point(o.position, stateColor, shape * 2.16, lum * 0.17)
      for (const [x, y] of p.sites || [[0, 0]]) {
        pos
          .set(x * shape, y * shape, 0)
          .applyEuler(o.rotation)
          .add(o.position)
        fx.point(pos, stateColor, 0.27 * radius, lum, 1)
        fx.point(pos, pale, 0.096 * radius, 0.87 * lum, 3)
      }
      if (compare) {
        const title = i ? tr('上态', 'Upper') : tr('下态', 'Lower')
        const name = p.h
          ? p.n + 'spd'[p.l]
          : p.composite
            ? tr('组态', 'Config.')
            : p.sites
              ? line.label || ''
              : p.n + 'spdf'[p.l]
        label(i, title + ' · ' + name, o.position, i ? -h * 0.179 : h * 0.152, ready(i) ? '#fdffd3' : '#c1d3ef')
      }
    }
    // The stippled connector relates the two snapshots. Only the active
    // endpoint changes; a dot never slides to a fractional energy.
    if (compare && allowed) {
      for (let a = 0; a <= 18; a++)
        fx.point(pos.set(source.x + 0.94, -0.277 + a * 0.038, 0), cool, 0.029, 0.74, 1)
      const sign = t < 0.24 ? 1 : -1
      for (let j = 0; j < 2; j++)
        for (let k = 0; k < 15; k++) {
          pos.set(source.x + 0.94 + (j ? 1 : -1) * k * 0.007, (sign > 0 ? 0.412 : -0.277) - sign * k * 0.011, 0)
          fx.point(pos, q.upper ? glow : pale, 0.043, 0.44 * gain)
        }
    }
    if (wide) {
      for (const [x, y, z, r, phase, theta] of emitters) {
        const dy = (r * 0.7 + 0.71) * t
        pos.set(
          ((x + 2.6 + (heat ? 0.18 * sin(t * 6 + theta) : dy)) % 5.2) - 2.6,
          ((y + 2.6 + (heat ? dy : 0.12 * cos(t * 7 + theta))) % 5.2) - 2.6,
          z,
        )
        const level = s(Math.hypot(pos.x - source.x, pos.y), 0.42, 0.97)
        const age = (phase / tau + t * (0.9 + r)) % 1
        const flash = exp(-pow((age - 0.42) * 12, 2))
        const intensity = level * (0.37 + 0.38 * r) * gain
        const c = age < 0.42 ? tint : hue
        fx.point(pos, c, 0.44, intensity * 0.82, 1)
        fx.point(pos, tint, 1.38, intensity * flash * 0.74)
        fx.point(pos, glow, 0.029, intensity * flash * 0.53, 0, 0.91)
        for (let j = 0; j < 7; j++) {
          offset
            .copy(pos)
            .add(v(0.123 * cos(phase + j * 2.399), 0.123 * sin(phase + j * 2.399), 0.051 * sin(phase + j)))
          fx.point(offset, c, 0.037, 0.5 * intensity, 3)
        }
        if (age > 0.42 && age < 0.82)
          for (let j = 0; j < 15; j++) {
            const d = (age - 0.42) * 2.8 - 0.009 * j
            if (d < 0) continue
            const bend = 0.038 * sin((tau * d) / spacing(line.nm))
            offset
              .copy(pos)
              .add(v(d * cos(theta) - bend * sin(theta), d * sin(theta) + bend * cos(theta), 0.13 * d))
            fx.point(offset, tint, 0.041, intensity * 0.94 * (1 - s(age, 0.55, 0.82)))
          }
      }
    }
    const input = source
    if (q.incoming && t < 0.38) {
      for (let k = 0; k < 42; k++) {
        const u = t - 0.0016 * k
        if (u < 0) continue
        if (u < 0.24)
          pos.set(-2.7 + ((input.x + 2.7) * u) / 0.24, input.y - 0.75 * (1 - u / 0.24), 0.23 * sin(u * 11))
        else
          pos.set(input.x + (u - 0.24) * 9 * speed, input.y + (u - 0.24) * 10 * speed, 0.12 + (u - 0.24) * 0.73)
        fx.point(
          pos,
          hue,
          k ? 0.084 : 0.38,
          gain * q.incoming * (1 - s(t, 0.315, 0.38)) * (k ? 0.36 * (1 - k / 42) : 1.12),
          k ? 0 : 3,
        )
        if (!k) label(3, heat ? tr('热碰撞', 'Collision') : 'e⁻', pos, 27)
      }
    }
    if (bright) {
      const pulse = q.upper && compare ? bodies[1].a.position : source
      fx.point(pulse, tint, 1.9, bright * gain * 0.56, 1)
      fx.point(pulse, glow, 0.082, bright * gain * 0.58, 0, 2.08)
      fx.point(pulse, pale, 0.014, bright * gain * 0.84, 0, 2.9)
    }
    // The one highlighted photon is encoded by the whole packet.
    if (q.wave > 0) {
      const angle = compare ? 0.198 : 0.284,
        L = spacing(line.nm),
        d = q.flight * 2.48
      const origin = source
      for (let j = 0; j <= 396; j++) {
        const u = (j - 198) / 198,
          a = 1.28 * u + d
        if (a < 0) continue
        const env = exp(-3.6 * u * u)
        const phase = (tau * (a - d)) / L
        const y = env * 0.19 * sin(phase)
        pos.set(
          origin.x + cos(angle) * a - y * sin(angle),
          origin.y + sin(angle) * a + y * cos(angle),
          origin.z + 0.16 * a,
        )
        fx.point(pos, tint, 0.182, 0.082 * gain * env * q.wave)
        fx.point(pos, glow, 0.047, 0.445 * gain * env * q.wave)
        fx.point(pos, pale, 0.023, 0.43 * gain * env * q.wave)
      }
      pos.set(origin.x + d * cos(angle), origin.y + d * sin(angle), 0.16 * d)
      fx.point(pos, tint, 0.85, 0.57 * gain * q.wave, 1)
      if (t > 0.605 && t < 0.804)
        label(
          2,
          width < 260
            ? 'hν'
            : (line.nm >= 780 ? 'IR · ' : '') +
                (line.band || line.label ? '≈ ' + format(line) : format(line, true)) +
                ' nm',
          pos,
          compare ? 51 : -h * 0.112,
          '#fff4d8',
        )
    }
    if (!compare) {
      const name =
        !allowed && t > 0.24
          ? tr('此碰撞未激发', 'Below threshold')
          : wide
            ? tr('局部发射', 'Local emission')
            : q.upper
              ? tr('上态', 'Upper state')
              : tr('下态', 'Lower state')
      const point = v().copy(source)
      point.y -= wide ? 0.51 : 1.37
      label(0, name, point, 8)
    }
    fx.end()
    renderer.render(scene, camera)
  }
  return {
    draw,
    reset,
    dispose() {
      state.rayEye = camera.position.toArray()
      local.abort()
      controls.dispose()
      labels.forEach((x) => x.remove())
      scene.traverse((o) => {
        o.geometry?.dispose()
        o.material?.dispose()
      })
    },
  }
}
