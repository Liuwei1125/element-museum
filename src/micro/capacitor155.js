import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { lights } from './radiance152-field.js'
import { capacitorSample, capacitorElectron } from './capacitor155-model.js'
const V = (...x) => new T.Vector3(...x)
const { min, max, abs, PI, cos, sin, hypot, sqrt } = Math
const plus = new T.Color(1, 0.395, 0.072),
  minus = new T.Color(0.025, 0.669, 1),
  white = new T.Color(0.76, 1, 1)
const chosen = new T.Color(1, 0.885, 0.33)
const glow = { blending: T.AdditiveBlending, transparent: true, depthWrite: false }
const drawMesh = (g, geometry, m, x = 0, y = 0, z = 0) => {
  const o = new T.Mesh(geometry, m)
  o.position.set(x, y, z)
  g.add(o)
  return o
}

// X-ray drawing through a planar patch of a porous anode. The face and
// outer insulated rim share the same field strength. All brightness changes
// are driven by voltage, not by the timeline or by the sign of the current.
function cell(scene) {
  const voltage = { value: 0 }
  const sky = drawMesh(
    scene,
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      uniforms: { voltage },
      vertexShader: 'varying vec2 st;void main(){st=position.xy;gl_Position=vec4(st,.999,1.);}',
      fragmentShader: `
    uniform float voltage; varying vec2 st;
    void main(){
      vec2 p=st*vec2(1.,1.15);
      float v=exp(-1.8*dot(p,p));
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
      vec3 c=vec3(.008,.014,.041)+.01*grain+v*vec3(.028,.064,.144);
      c+=vec3(.019,.126,.21)*exp(-8.*abs(p.y+.046)+.16*p.x);
      c+=vec3(.19,.046,.017)*exp(-7.*abs(p.x+.29)-3.*p.y*p.y)*(.29+voltage);
      c+=vec3(.031,.076,.151)*exp(-12.*abs(p.x-.28)-2.*p.y*p.y)*voltage;
      gl_FragColor=vec4(c,1.);
    }`,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -100
  // Axially symmetric section. In local coordinates y follows the wire.
  function layer(x, half, radius, col, code) {
    const mat = new T.ShaderMaterial({
      ...glow,
      uniforms: { voltage, col: { value: col }, code: { value: code } },
      side: T.DoubleSide,
      vertexShader: `
      varying vec3 n,p,eye;
      void main(){
        p=position;n=normalMatrix*normal;
        vec4 q=modelViewMatrix*vec4(position,1.);
        eye=-q.xyz;gl_Position=projectionMatrix*q;
      }`,
      fragmentShader: `
      varying vec3 n,p,eye;
      uniform float voltage,code;
      uniform vec3 col;
      void main(){
        float d=abs(dot(normalize(n),normalize(eye)));
        float rim=pow(1.-d,3.);
        float r=length(p.xz);
        float y=abs(p.y);

        float a=atan(p.x,p.z);
        float fluting=pow(abs(sin(a*14.)),32.);
        float arc=pow(abs(cos(a-.58)),9.);
        float f=.0;
        if(code<.5){
          f=(.036+.073*fluting+.142*rim+.037*arc)*(.61+.52*voltage);
          f+=.095*exp(-12.*abs(y-1.29));
        }else if(code<1.5){
          float groove=pow(.5+.5*sin(54.*r),8.);
          float edge=exp(-48.*abs(r-2.262));
          f=.013+.037*rim+.021*groove+edge*(.045+.184*arc);
          f+=step(2.252,r)*(.029+.14*arc+.097*fluting);
          f*=.7+voltage*.58;
        }else{
          f=.012+.093*rim+.029*fluting+.019*arc;
          f+=.012*pow(abs(cos(22.*y)),9.);
        }
        gl_FragColor=vec4(col*f,1.);
      }`,
    })
    const o = drawMesh(scene, new T.CylinderGeometry(radius, radius, 2 * half, 114, 1, code !== 1), mat, x)
    o.rotation.z = PI / 2
  }
  function ring(x, r, col, opacity, s = 0.013) {
    const a = drawMesh(
      scene,
      new T.TorusGeometry(r, s, 6, 116),
      new T.MeshBasicMaterial({ ...glow, color: col, opacity, toneMapped: false }),
      x,
    )
    a.rotation.y = PI / 2
  }
  layer(0, 1.33, 2.242, new T.Color(0.29, 0.612, 1), 0)
  for (const k of [-1, 1]) {
    const col = k < 0 ? plus : minus
    layer(k * 1.49, 0.16, 2.267, col, 1)
    layer(k * 4.11, 2.46, 1.288, new T.Color(0.27, 0.618, 1), 2)
    ring(k * 1.335, 2.26, col, 0.63, 0.019)
    ring(k * 1.654, 2.262, col, 0.45)
    ring(k * 1.656, 1.41, col, 0.28)
    ring(k * 6.57, 1.287, minus, 0.31)
    for (const x of [1.813, 1.91, 6.28, 6.39]) ring(k * x, 1.288, minus, 0.21, 0.009)
  }
  return voltage
}

function arrow(scene, x, y, z, color) {
  const arm = new T.Group()
  scene.add(arm)
  arm.position.set(x, y, z)
  const m = new T.MeshBasicMaterial({ ...glow, color, toneMapped: false })
  drawMesh(arm, new T.CylinderGeometry(0.019, 0.019, 1.5, 8), m, -0.088).rotation.z = PI / 2
  drawMesh(arm, new T.ConeGeometry(0.104, 0.293, 15), m, 0.76).rotation.z = -PI / 2
  return (value, width = 1, bright = 1) => {
    arm.visible = abs(value) > 0.0005
    arm.scale.x = Math.sign(value) * width
    m.opacity = bright
  }
}

function picker(canvas, targets, onPick) {
  const local = new AbortController()
  const listen = (k, fn) => canvas.addEventListener('pointer' + k, fn, { capture: true, signal: local.signal })
  let start
  listen('down', (e) => (start = e.isPrimary && e.button === 0 ? e : null))
  function check(e) {
    if (
      start &&
      (start.pointerId !== e.pointerId || hypot(start.clientX - e.clientX, start.clientY - e.clientY) > 5)
    )
      start = null
  }
  listen('move', check)
  listen('cancel', () => (start = null))
  listen('up', (e) => {
    check(e)
    if (!start) return
    start = null
    const box = canvas.getBoundingClientRect()
    let nearest,
      d = 15
    for (const p of targets) {
      const a = hypot(e.clientX - box.left - p.x, e.clientY - box.top - p.y)
      if (a < d) {
        d = a
        nearest = p.id
      }
    }
    if (nearest != null) onPick?.(nearest)
  })
  return local
}

// Static field lines carry no particles. The double row of free surface
// charges is symbolic. Bound polarization and fringing fields are omitted.
function layers(scene, fx) {
  const fields = [],
    drift = [],
    path = []
  const p = V()
  for (let i = -2; i <= 2; i++) {
    fields.push(arrow(scene, 0, i * 0.77, 0.1, 0xffbc55))
  }
  for (const k of [-1, 1]) {
    drift.push(arrow(scene, k * 4.283, -1.66, 0, 0x54d8ff))
    path.push(arrow(scene, k * 4.283, 1.655, 0, 0xffc075))
  }
  // Displacement uses a separate violet vector. Even on discharge this
  // vector reverses while the amber E arrows keep pointing to the right.
  const displacement = arrow(scene, 0, -2.813, 0, 0xc4a3ff)
  const marks = []
  for (const k of [-1, 1]) {
    const material = new T.MeshBasicMaterial({ color: k < 0 ? 0xffdb9a : 0x9fedff, toneMapped: false, ...glow })
    for (let i = 0; i < 14; i++) {
      const a = (i * PI) / 7
      const q = new T.Group()
      q.position.set(1.49 * k, 2.281 * sin(a), 2.281 * cos(a))
      scene.add(q)
      drawMesh(q, new T.BoxGeometry(0.253, 0.053, 0.019), material)
      if (k < 0) drawMesh(q, new T.BoxGeometry(0.053, 0.253, 0.019), material)
      marks.push({ q, k })
    }
  }
  return (f, camera) => {
    const emphasis = f.mode === 'field'
    const a = sqrt(f.field),
      b = sqrt(abs(f.current))
    for (const show of fields) show(f.field, 1.103, a * (emphasis ? 1 : 0.79))
    for (const show of path) show(f.current, 0.765 + b * 1.09, 0.25 + 0.75 * b)
    for (const show of drift) show(-f.current, 0.765 + b * 1.09, 0.25 + 0.75 * b)
    displacement(emphasis ? f.displacement : 0, 0.68 + 0.66 * b, 0.35 + 0.65 * b)
    const eye = p.copy(camera.position).normalize()
    for (const { q, k } of marks) {
      const d = (q.position.y * eye.y + q.position.z * eye.z) / 2.281
      q.visible = d > 0.042 && a > 0.015
      q.quaternion.copy(camera.quaternion)
      q.scale.setScalar(0.55 + 0.67 * a)
      q.children[0].material.opacity = min(1, a * 1.63)
      fx.point(q.position, k < 0 ? plus : minus, 0.58, a * (d > 0 ? 0.33 : 0.083))
    }
    // Polarity is shown by colour and sign separately. This rear row of
    // charges always remains attached to the two interfaces.
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++) {
        if (i * i + j * j > 10) continue
        for (const k of [-1, 1]) {
          p.set(1.337 * k, i * 0.63, j * 0.63)
          fx.point(p, k < 0 ? plus : minus, 0.279, a * 0.55, 1)
        }
      }
  }
}

function labels(tag, tr) {
  const names = ['oxide', 'field', 'current', 'drift', 'displacement', 'trace']
  const colors = ['#dcf6ff', '#ffc774', '#ffe0a3', '#96ebff', '#dfc5ff', '#ffefa8']
  const nodes = names.map((name, i) => {
    const item = tag('ta155-' + name)
    Object.assign(item.style, {
      color: colors[i],
      padding: '3px 6px',
      background: i === 5 ? '#07132ee8' : '#07132e8a',
      border: 'none',
    })
    return item
  })
  const v = V()
  return {
    draw(f, camera, w, h, targets) {
      for (const el of nodes) el.hidden = true
      const concise = w < 390,
        trace = f.mode === 'trace',
        field = f.mode === 'field'
      function pin(i, text, x, y, pad = 30) {
        v.set(x, y, 0).project(camera)
        const u = (w * (1 + v.x)) / 2,
          r = (h * (1 - v.y)) / 2
        if (v.z > 1 || v.z < 0 || u < pad || u > w - pad || r < 27 || r > h - 29) return
        const n = nodes[i]
        n.textContent = text
        n.hidden = false
        n.style.fontSize = w < 360 ? '10px' : '12px'
        n.style.left = u + 'px'
        n.style.top = r + 'px'
      }
      if (abs(camera.position.x) < 0.83 * camera.position.length()) {
        pin(0, 'Ta₂O₅', 0, 3.01)
        if (!trace && f.field > 0.001 && w >= 315) pin(1, concise ? 'E' : tr('电场 E', 'Field E'), 0, 2.13)
        if (!trace && abs(f.current) > 0.0005) {
          pin(2, concise ? 'I' : tr('电流 I', 'Current I'), -4.26, 2.102)
          pin(3, concise ? 'e⁻' : tr('电子漂移', 'e⁻ drift'), 4.26, -2.11)
        }
        if (field)
          pin(
            4,
            abs(f.displacement) < 0.0005 ? 'Iᴅ = 0' : concise ? 'Iᴅ' : tr('位移电流', 'Displacement'),
            0,
            -3.31,
          )
      }
      const hit = targets.find((e) => e.id === f.selected)
      if (trace && hit) {
        const item = nodes[5]
        item.hidden = false
        item.textContent = 'e⁻  ·  ' + (f.selected + 1)
        item.style.left = max(36, min(w - 36, hit.x)) + 'px'
        item.style.top = max(46, min(h - 47, hit.y + (hit.y > h / 2 ? -1 : 1) * max(29, h * 0.104))) + 'px'
      }
    },
    dispose: () => nodes.forEach((el) => el.remove()),
  }
}

export function capacitor155({ renderer, canvas, state = {}, tag, onPick, tr }) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(34, 1, 0.1, 120)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.minDistance = 9.8
  controls.maxDistance = 43
  function reset() {
    camera.position.set(4.15, 3.76, 21.59)
    controls.target.set(0, 0, 0)
    controls.update()
  }
  reset()
  if (state.capacitorEye) {
    camera.position.fromArray(state.capacitorEye)
    controls.update()
  }
  const strength = cell(scene),
    fx = lights(scene, 2700)
  const electrodes = layers(scene, fx),
    text = labels(tag, tr)
  const targets = [],
    controller = picker(canvas, targets, onPick)
  const p = V(),
    q = V(),
    past = V()
  function draw(f, w, h) {
    if (!w || !h) return
    const field = f.mode === 'field',
      trace = f.mode === 'trace'
    camera.aspect = w / h
    const half = max(field ? 4.53 : 3.91, (field ? 6.386 : 7.48) / camera.aspect)
    camera.fov = (360 / PI) * Math.atan(half / 22.3)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    strength.value = f.field
    fx.begin()
    electrodes(f, camera)
    targets.length = 0
    const prev = capacitorSample({ ...f, t: max(0, f.t - 0.007) })
    for (const a of f.electrons) {
      const active = trace && a.id === f.selected
      const gain = active ? 1.32 : trace ? 0.153 : field ? 0.289 : 0.64
      p.copy(a)
      q.copy(p).project(camera)
      if (q.z < 1 && q.z > 0 && abs(q.x) < 1 && abs(q.y) < 1)
        targets.push({ id: a.id, x: (w * (1 + q.x)) / 2, y: (h * (1 - q.y)) / 2 })
      fx.point(p, active ? chosen : minus, active ? 0.524 : 0.334, gain, 3)
      fx.point(p, active ? chosen : white, active ? 0.088 : 0.083, gain)
      fx.point(p, active ? chosen : minus, 0.98, 0.07 * gain)
      if (active) {
        fx.point(p, chosen, 0.439, 1.67, 2)
        past.copy(p)
        for (let i = 1; i <= 44; i++) {
          const t = f.t - i / 315
          if (t < 0) break
          q.copy(capacitorElectron(a.id, capacitorSample({ ...f, t })))
          const brightness = 1 - i / 45
          for (let j = 0; j < 4; j++) {
            p.lerpVectors(past, q, j / 4)
            fx.point(p, chosen, 0.084, 0.52 * brightness)
          }
          past.copy(q)
        }
      } else if (!trace) {
        q.copy(capacitorElectron(a.id, prev))
        const gain2 = gain * min(1, 7 * p.distanceTo(q))
        for (let j = 0; j < 5; j++) {
          past.lerpVectors(p, q, (j + 1) / 5)
          fx.point(past, minus, 0.096, gain2 * (0.33 - 0.069 * j))
        }
      }
    }
    fx.end()
    text.draw(f, camera, w, h, targets)
    renderer.render(scene, camera)
    return { targets, count: f.total, selected: f.selected }
  }
  return {
    draw,
    reset,
    dispose() {
      state.capacitorEye = camera.position.toArray()
      controls.dispose()
      controller.abort()
      text.dispose()
      scene.traverse((o) => {
        o.material?.dispose()
        o.geometry?.dispose()
      })
    },
  }
}
