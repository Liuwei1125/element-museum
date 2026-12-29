import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { lights } from './radiance152-field.js'
import { conductor, conductionCount as N, conductionSteps, clearConduction } from './conduction155-model.js'
const { sin, cos, min, max, abs, exp, hypot } = Math
const V = (...a) => new T.Vector3(...a)
const aqua = new T.Color(0.085, 0.71, 1),
  amber = new T.Color(1, 0.42, 0.06),
  gold = new T.Color(1, 0.79, 0.16)
const additive = { depthWrite: false, transparent: true, blending: T.AdditiveBlending }
function chamber(scene) {
  const u = { warm: { value: 0 }, aspect: { value: 1 } }
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: u,
      vertexShader: `varying vec2 p;void main(){p=position.xy;gl_Position=vec4(p,.999,1.);}`,
      fragmentShader: `varying vec2 p;uniform float warm,aspect;
   void main(){
    vec2 v=p*vec2(aspect*.62,1.);
    vec3 deep=vec3(.009,.018,.049)+vec3(.027,.068,.13)*exp(-2.*dot(v,v));
    deep+=mix(vec3(.01,.08,.18),vec3(.21,.049,.013),warm)*exp(-3.*abs(v.y+.39)-2.*v.x*v.x);
    deep+=vec3(.014,.035,.063)*exp(-8.*abs(v.y-.37)+v.x*.2);
    gl_FragColor=vec4(deep,1.);
   }`,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -99
  scene.add(sky)
  const box = new T.BoxGeometry(...conductor)
  const cage = new T.LineSegments(
    new T.EdgesGeometry(box),
    new T.LineBasicMaterial({ ...additive, color: 0x55b4ee, opacity: 0.43 }),
  )
  box.dispose()
  scene.add(cage)
  const aperture = new T.Mesh(
    new T.PlaneGeometry(conductor[2], conductor[1]),
    new T.ShaderMaterial({
      ...additive,
      side: T.DoubleSide,
      vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 st;void main(){vec2 v=.5-abs(st-.5);
  float r=min(v.x,v.y), rim=exp(-200.*r);
  vec2 m=fract(st*vec2(12.,18.))-.5;
  float dots=exp(-90.*dot(m,m));
  gl_FragColor=vec4(.21,.92,1.,.052+rim*.82+.29*dots);}`,
    }),
  )
  aperture.rotation.y = Math.PI / 2
  scene.add(aperture)
  return { u, aperture }
}
// Effective scattering centres, not atomic sites of a specific In2O3 unit cell.
function framework(scene) {
  const nodes = [],
    links = []
  const nx = 12,
    ny = 4,
    nz = 3
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++)
      for (let k = 0; k < nz; k++) {
        const p = V(
          (i + 0.5) / nx - 0.5,
          ((j + 0.5) / ny - 0.5) * conductor[1],
          ((k + 0.5) / nz - 0.5) * conductor[2],
        )
        if (i) links.push(p, nodes[nodes.length - ny * nz])
        if (j) links.push(p, nodes[nodes.length - nz])
        if (k) links.push(p, nodes[nodes.length - 1])
        nodes.push(p)
      }
  const lattice = new T.LineSegments(
    new T.BufferGeometry().setFromPoints(links),
    new T.LineBasicMaterial({ ...additive, color: 0x8398bc, opacity: 0.112 }),
  )
  scene.add(lattice)
  const u = { warm: { value: 0 } }
  const sites = new T.InstancedMesh(
    new T.SphereGeometry(0.011, 16, 12),
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader: `varying vec3 n;varying float x;
 void main(){n=normalMatrix*normal;x=instanceMatrix[3].x;
 gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 n;varying float x;uniform float warm;
 void main(){
 vec3 N=normalize(n);
 float q=warm*(1.-2.*x*x);
 vec3 c=mix(vec3(.091,.139,.211),vec3(.376,.132,.049),q);
 vec3 tint=mix(vec3(.18,.51,.85),vec3(1.,.47,.08),q);
 float rim=pow(1.-max(N.z,0.),2.);
 float top=max(0.,dot(N,vec3(-.38,.71,.59)));
 float key=pow(top,17.);
 float bounce=pow(max(0.,dot(N,vec3(.53,-.84,.12))),6.);
 gl_FragColor=vec4(c*(.53+top*.83)+tint*(.62*rim+.67*bounce)+vec3(.82,.92,1.)*key,1.);
 }`,
    }),
    nodes.length,
  )
  sites.frustumCulled = false
  scene.add(sites)
  const p = V(),
    m = new T.Matrix4(),
    kicks = new Float32Array(nodes.length)
  return (f, fx) => {
    const heat = f.temperature
    u.warm.value = heat
    // Illuminate the local region of the effective lattice as the drift
    // energy relaxes. This is an energy-transfer glyph, not a phonon count.
    kicks.fill(0)
    if (f.heat > 0) {
      for (let j = 0; j < N; j++) {
        if (f.age[j] > 0.016) continue
        const k = j * 3 + 3 * N * min(f.history, 1 + Math.floor(f.age[j] * conductionSteps + 1e-6))
        const site = (axis, n) =>
          max(0, min(n - 1, Math.floor((f.trail[k + axis] / conductor[axis] + 0.5) * n)))
        const index = (site(0, nx) * ny + site(1, ny)) * nz + site(2, nz)
        kicks[index] += f.heat * exp(-f.age[j] * 220)
      }
    }
    nodes.forEach((a, i) => {
      const w = i * 73.87 + f.t * (307 + (i % 7) * 8)
      const amp = 0.0011 + heat * 0.0032 + min(kicks[i], 1) * 0.0036
      p.set(sin(w), cos(1.04 * w), sin(w * 0.93))
        .multiplyScalar(amp)
        .add(a)
      sites.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z))
      fx.point(p, amber, 0.057, heat * (0.122 + 0.025 * cos(w)))
      if (kicks[i]) fx.point(p, amber, 0.058, min(kicks[i], 1) * 0.39, 2)
    })
    sites.instanceMatrix.needsUpdate = true
  }
}
function pointers(scene, tag, tr) {
  const labels = []
  const arrow = (y, tint, cn, en) => {
    const root = new T.Group()
    root.position.set(0, y, 0)
    scene.add(root)
    const paint = new T.MeshBasicMaterial({ color: tint, toneMapped: false })
    const shaft = new T.Mesh(new T.CylinderGeometry(0.0026, 0.0026, 1, 10), paint)
    const tip = new T.Mesh(new T.ConeGeometry(0.012, 0.029, 14), paint)
    shaft.rotation.z = tip.rotation.z = -Math.PI / 2
    root.add(shaft, tip)
    const label = tag('ito155-axis')
    labels.push(label)
    Object.assign(label.style, {
      color: '#' + tint.toString(16),
      background: 'transparent',
      border: 'none',
      padding: 0,
      fontSize: '11px',
    })
    label.textContent = tr(cn, en)
    return (camera, w, h, amount) => {
      root.visible = abs(amount) > 0.0001
      const l = 0.13 + 0.43 * abs(amount)
      shaft.scale.y = l
      shaft.position.x = -0.012
      tip.position.x = l * 0.5
      root.rotation.y = amount < 0 ? Math.PI : 0
      const p = V(0, y + Math.sign(y) * 0.044, 0).project(camera)
      label.hidden = !root.visible || abs(p.x) > 0.81 || abs(p.y) > 0.94 || p.z > 1
      label.style.left = ((1 + p.x) * w) / 2 + 'px'
      label.style.top = ((1 - p.y) * h) / 2 + 'px'
    }
  }
  const i = arrow(0.235, 0xffc069, '电场 E  ·  电流 I', 'Field E  ·  Current I')
  const e = arrow(-0.235, 0x66e2ff, '电子漂移  e⁻', 'Electron drift  e⁻')
  return {
    draw(f, c, w, h) {
      i(c, w, h, f.field)
      e(c, w, h, -f.current)
    },
    dispose() {
      labels.forEach((el) => el.remove())
    },
  }
}
function traces(scene) {
  const capacity = (N * 8 + 84) * 6
  const pos = new T.BufferAttribute(new Float32Array(capacity), 3)
  const col = new T.BufferAttribute(new Float32Array(capacity), 3)
  const geo = new T.BufferGeometry().setAttribute('position', pos).setAttribute('color', col)
  const lines = new T.LineSegments(
    geo,
    new T.ShaderMaterial({
      ...additive,
      depthTest: false,
      vertexColors: true,
      vertexShader: `varying vec3 c;void main(){c=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}`,
    }),
  )
  lines.frustumCulled = false
  scene.add(lines)
  const v = V()
  return (f, fx) => {
    const { points, trail, history, mode, age } = f
    let ix = 0
    for (let i = 0; i < N; i++) {
      const focus = mode === 'trace' && i === f.selected
      const color = focus ? gold : aqua
      const gain = focus ? 1.35 : mode === 'trace' ? 0.19 : mode === 'drift' ? 0.56 : 0.85
      const k = 3 * i
      v.fromArray(points, k)
      fx.point(v, color, focus ? 0.059 : 0.034, gain, 3)
      if (focus) fx.point(v, gold, 0.038, 0.99, 2)
      // A brief spark on the section distinguishes a crossing from a
      // particle that merely passes behind the observation plane.
      if (mode === 'drift' && history > 1) {
        for (let j = 0; j < Math.min(history, 3); j++) {
          const start = k + j * N * 3,
            end = start + N * 3,
            u = trail[start],
            v0 = trail[end]
          if (u >= 0 === v0 >= 0 || abs(u - v0) > 0.5) continue
          const d = u / (u - v0)
          v.set(
            0,
            trail[start + 1] * (1 - d) + trail[end + 1] * d,
            trail[start + 2] * (1 - d) + trail[end + 2] * d,
          )
          fx.point(v, aqua, 0.055, 0.87 * exp(-0.82 * j), 2)
          break
        }
      }
      // Place the momentum-loss flash at the scattering event, not at
      // the subsequently displaced carrier. No lattice heating at zero bias.
      if (age[i] < 0.005 && f.heat > 0 && history > 0) {
        v.fromArray(trail, k + 3 * N * Math.min(history, Math.floor(age[i] * conductionSteps + 0.000001) + 1))
        fx.point(v, amber, 0.052, f.heat * 0.43 * exp(-age[i] * 420), 1)
      }
      const len = min(history, focus ? 80 : mode === 'drift' ? 3 : 7)
      for (let j = 0; j < len; j++) {
        const a = k + j * 3 * N,
          b = a + 3 * N
        if (abs(trail[a] - trail[b]) > 0.5) continue
        for (const index of [a, b]) {
          pos.setXYZ(ix, trail[index], trail[index + 1], trail[index + 2])
          const value = (1 - j / len) * (focus ? 0.94 : gain * 0.45)
          col.setXYZ(ix++, color.r * value, color.g * value, color.b * value)
        }
        if (focus) fx.point(v.fromArray(trail, b), gold, 0.014, (1 - j / len) * 0.4)
      }
    }
    geo.setDrawRange(0, ix)
    pos.needsUpdate = col.needsUpdate = true
  }
}
// Unwrapped displacement histogram, independent of the camera angle.
// End bins absorb the two tails. The centre mark never moves.
function distribution(tag, tr) {
  const panel = tag('ito155-spread')
  Object.assign(panel.style, {
    left: '50%',
    bottom: '44px',
    top: 'auto',
    transform: 'translateX(-50%)',
    background: 'transparent',
    border: 'none',
    padding: 0,
    font: '11px ui-monospace, monospace',
    color: '#a8c5da',
    textAlign: 'center',
  })
  const label = tr('位移分布', 'Displacement')
  panel.innerHTML =
    '<svg width="278" height="50" viewBox="0 0 278 50" style="display:block;width:278px;height:50px;margin:auto"><path stroke="#7495ac80" d="M15 47H263M139 3V47"/><path fill="#ffbe69"/><path fill="#5addff"/><path stroke="#ffde78" stroke-width="2"/><g fill="#90aabf"><text x="0" y="48">−</text><text x="270" y="48">+</text></g></svg>' +
    label +
    ' · Δx/L'
  const [, left, right, mean] = panel.querySelectorAll('path')
  return {
    draw(f, w, h, bottom) {
      panel.hidden = f.mode !== 'drift' || w < 308 || bottom < 124
      if (panel.hidden) return
      let l = '',
        r = ''
      const scale = 40 / max(...f.bins)
      f.bins.forEach((count, i) => {
        const path = 'M' + (16.5 + i * 6) + ' 47v-' + (count * scale).toFixed(1) + 'h5V47Z'
        if (i < 20) l += path
        else r += path
      })
      left.setAttribute('d', l)
      right.setAttribute('d', r)
      mean.setAttribute('d', 'M' + (139 + f.mean * 120).toFixed(2) + ' 1V49')
    },
    dispose() {
      panel.remove()
    },
  }
}
export function conduction155({ renderer, canvas, tr, state = {}, tag, onPick }) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.01, 15)
  const orbit = new OrbitControls(camera, canvas)
  orbit.enablePan = false
  orbit.minDistance = 0.71
  orbit.maxDistance = 4.3
  let dirty = true,
    seen,
    report
  orbit.addEventListener('change', () => {
    dirty = true
  })
  const reset = () => {
    dirty = true
    camera.position.set(0.69, 0.48, 2.11)
    orbit.target.set(0, 0, 0)
    orbit.update()
  }
  reset()
  if (state.itoEye) camera.position.fromArray(state.itoEye)
  orbit.update()
  const room = chamber(scene),
    fx = lights(scene, 1024),
    showLattice = framework(scene),
    showTraces = traces(scene),
    arrows = pointers(scene, tag, tr)
  const trace = tag('ito155-tracer'),
    histogram = distribution(tag, tr)
  Object.assign(trace.style, { color: '#ffe889', borderColor: '#f9c94477', fontSize: '11px' })
  const focus = V()
  const controller = new AbortController(),
    events = { signal: controller.signal, capture: true }
  let down, points
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      down = e.isPrimary && e.button === 0 ? e : null
    },
    events,
  )
  canvas.addEventListener(
    'pointercancel',
    () => {
      down = null
    },
    events,
  )
  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (
        !down ||
        !points ||
        e.pointerId !== down.pointerId ||
        hypot(e.clientX - down.clientX, e.clientY - down.clientY) > 5
      )
        return
      down = null
      const rect = canvas.getBoundingClientRect()
      let best = e.pointerType === 'touch' ? 17 : 10,
        selected = -1
      for (let i = 0; i < N; i++) {
        const p = focus.fromArray(points, 3 * i).project(camera)
        const d = hypot(
          e.clientX - rect.left - (1 + p.x) * rect.width * 0.5,
          e.clientY - rect.top - (1 - p.y) * rect.height * 0.5,
        )
        if (d < best && p.z < 1) {
          selected = i
          best = d
        }
      }
      if (selected >= 0) onPick?.(selected)
    },
    events,
  )
  function draw(f, w, h) {
    if (!w || !h) return
    if (!dirty && seen === f && report.w === w && report.h === h) return report
    dirty = false
    seen = f
    points = f.points
    camera.aspect = w / h
    camera.fov = (360 / Math.PI) * Math.atan(max(0.36, 0.611 / camera.aspect) / 2.27)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    room.u.warm.value = f.temperature
    room.u.aspect.value = camera.aspect
    room.aperture.visible = f.mode === 'drift'
    fx.begin()
    showLattice(f, fx)
    showTraces(f, fx)
    if (f.mode === 'drift') {
      // Comoving mean marker. An x shift is shown in unwrapped coordinates.
      for (let i = 0; i <= 36; i++) {
        focus.set(f.mean, (i / 36 - 0.5) * conductor[1], 0.124)
        fx.point(focus, gold, 0.023, 0.34, 1)
      }
    }
    fx.end()
    arrows.draw(f, camera, w, h)
    const bottom = ((1 + focus.set(0, -0.29, 0).project(camera).y) * h) / 2
    histogram.draw(f, w, h, bottom)
    const drift = f.mode === 'drift'
    if (drift) focus.set(f.mean, -0.086, 0.124)
    else focus.fromArray(points, f.selected * 3)
    focus.project(camera)
    trace.hidden = f.mode === 'all' || focus.z > 1 || abs(focus.y) > 0.91 || abs(focus.x) > 0.98
    if (!trace.hidden) {
      trace.style.left = max(60, min(w - 60, (w * (1 + focus.x)) / 2)) + 'px'
      trace.style.top =
        (w < 320 ? max(46, h * 0.5 - 0.275 * w - 18) : max(18, min(h - 18, (h * (1 - focus.y)) / 2 - 24))) +
        'px'
      trace.textContent =
        (drift ? '⟨Δx⟩' : 'e⁻ ' + (f.selected + 1) + ' · Δx') +
        ' / L  ' +
        (drift ? f.mean : f.selectedX).toFixed(3)
    }
    renderer.render(scene, camera)
    report = { selected: f.selected, count: N, w, h }
    return report
  }
  return {
    draw,
    reset,
    dispose() {
      state.itoEye = camera.position.toArray()
      controller.abort()
      orbit.dispose()
      arrows.dispose()
      histogram.dispose()
      trace.remove()
      clearConduction()
      scene.traverse((o) => {
        o.geometry?.dispose()
        o.material?.dispose()
        if (o.isInstancedMesh) o.dispose()
      })
    },
  }
}
