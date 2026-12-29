import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { s, seed } from '../experiments/energy.js'

// The teaching film is a nondispersive example. We report the propagation
// term only. Relative reflection phases on an absorbing substrate are omitted.
export function filmPath(d, angle, n = 2.1) {
  const refracted = Math.asin(Math.sin((angle * Math.PI) / 180) / n)
  return { refracted, delay: 2 * d * n * Math.cos(refracted) }
}
// Rhombohedral primitive vectors about the trigonal axis. Units in ångströms.
// Two interleaved positions per lattice site. All short neighbours are drawn.
export function a7(u = 0.234, edge = 4.7236, angle = 57.3) {
  const r = edge * Math.sqrt(((1 - Math.cos((angle * Math.PI) / 180)) * 2) / 3)
  const y = Math.sqrt(edge * edge - r * r),
    g = []
  for (let i = -4; i <= 4; i++)
    for (let j = -4; j <= 4; j++)
      for (let k = -4; k <= 4; k++) {
        const x = (i - j * 0.5 - k * 0.5) * r,
          z = (j - k) * 0.866025403784 * r
        for (const sign of [-1, 1]) {
          const h = (i + j + k + 3 * sign * u) * y
          if (Math.hypot(x, z) < 10.8 && Math.abs(h) < 6.9) g.push([x, h, z])
        }
      }
  return g
}
export function biFilm(t, manual, angle) {
  const air = s(t, 0.352, 0.964)
  const d = manual ?? Math.round(air * 136)
  return { air, d, angle, ...filmPath(d, angle) }
}
export function bismuthScene({ renderer, canvas, tag, state, tr }) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-3, 3, 3, -3, 0.01, 60)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.minZoom = 0.56
  controls.maxZoom = 3.4
  const reset = () => {
    camera.position.set(4, 5.85, 8)
    camera.zoom = 1
    camera.updateProjectionMatrix()
    controls.update()
  }
  reset()
  if (state.biEye) {
    camera.position.fromArray(state.biEye)
    camera.zoom = state.biZoom
    controls.update()
  }
  canvas.ondblclick = reset
  let dirty = true,
    key = ''
  controls.addEventListener('change', () => (dirty = true))
  const lattice = new T.Group(),
    terraces = new T.Group(),
    light = new T.Group()
  scene.add(lattice, terraces, light)
  scene.add(new T.HemisphereLight(0xb9ddff, 0x3a2c50, 1.5))
  for (const [x, y, z, c, power] of [
    [-0.5, 3, 4, 0xe1f4ff, 2],
    [3, 0, -2, 0x84b6ff, 3],
    [-1, 1, -3, 0xffad6d, 3],
  ]) {
    const lamp = new T.DirectionalLight(c, power)
    lamp.position.set(x, y, z)
    scene.add(lamp)
  }
  const pts = a7().map((p) => new T.Vector3(...p).multiplyScalar(0.17))
  const beads = new T.InstancedMesh(
    new T.SphereGeometry(0.22, 36, 22),
    new T.MeshPhongMaterial({ color: 0x95adca, specular: 0xeffbff, shininess: 48 }),
    pts.length,
  )
  const stick = new T.InstancedMesh(
    new T.CylinderGeometry(0.045, 0.045, 1, 12),
    new T.MeshPhongMaterial({ color: 0x82ddcd }),
    pts.length * 3,
  )
  const m = new T.Object3D(),
    up = new T.Vector3(0, 1, 0)
  let n = 0
  pts.forEach((p, i) => {
    m.position.copy(p)
    m.scale.setScalar(1)
    m.quaternion.identity()
    m.updateMatrix()
    beads.setMatrixAt(i, m.matrix)
    beads.setColorAt(i, new T.Color(p.y > 0 ? 0xe3f6ff : 0x91b2df))
    for (let j = 0; j < i; j++) {
      const d = pts[j].distanceTo(p)
      if (d > 3.24 * 0.17) continue
      m.position.lerpVectors(pts[j], p, 0.5)
      m.scale.set(1, d, 1)
      m.quaternion.setFromUnitVectors(up, p.clone().sub(pts[j]).normalize())
      m.updateMatrix()
      stick.setMatrixAt(n++, m.matrix)
    }
  })
  stick.count = n
  lattice.add(stick, beads)
  const uniforms = { delay: { value: 0 }, air: { value: 0 }, film: { value: 0 }, flatProbe: { value: 0 } }
  const mat = new T.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec3 P,N,V;
 void main(){mat4 world=modelMatrix;
 #ifdef USE_INSTANCING
 world=world*instanceMatrix;
 #endif
 vec4 p=world*vec4(position,1.);
 P=p.xyz;N=normalize(mat3(world)*normal);
 V=cameraPosition-P;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `varying vec3 P,N,V;
 uniform float delay,air,film,flatProbe;
 float noise(vec2 p){return fract(sin(dot(p,vec2(12.989,89.43)))*4753.711);}
 void main(){
 vec3 n=normalize(N),v=normalize(V);
 float f=abs(dot(v,n));
 vec3 r=reflect(-v,n);
 float rim=pow(1.-f,3.);
 float bands=sin(213.*P.y+P.x*19.)*.04+.026*noise(floor(P.xz*53.));
 float path=delay*(.94+.095*P.y+.045*P.x+.055*P.z+bands)*sqrt(.775+.225*f*f);
 path=mix(path,delay,flatProbe);
 vec3 color=.06+.94*(.5+.5*cos(6.2831853*path/vec3(644.,530.,445.)));
 vec3 metal=mix(vec3(.51,.619,.76),color,smoothstep(0.,128.,delay)*(.75+.25*air));
 float soft=.6+.4*dot(n,normalize(vec3(-.23,.96,.15)));
 float pane=exp(-abs(r.y+.24*r.x+.16*r.z-.32)*11.);
 float line=exp(-abs(r.z+.34)*36.);
 vec3 result=metal*(.39+.66*soft+.32*sin(r.y*8.+r.z*3.))+rim*.41;
 result+=vec3(.63,.87,1.)*(pane*.55+.72*line);
 result+=vec3(.11,.125,.19)*(1.-smoothstep(.0,.25,air))*step(P.y,-.9+film*1.5);
 gl_FragColor=vec4(result,1.);}`,
  })
  // Hollow concentric terraces. Adjacent ribs share corners without coplanar caps.
  const ledges = new T.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 2, 0.052), mat, 280)
  const rnd = seed(8383)
  let cells = 0
  function brick(x, y, z, w, h, d, rot = 0) {
    m.rotation.set(0, rot, 0)
    m.position.set(x, y, z)
    m.scale.set(w, h, d)
    m.updateMatrix()
    ledges.setMatrixAt(cells++, m.matrix)
  }
  function tower(x, z, r, base, tiers) {
    const width = r / (tiers + 1)
    for (let i = 0; i < tiers; i++) {
      const a = r - i * width,
        h = (tiers - i) * width * 0.95 + 0.15,
        thick = width * (0.85 + 0.155 * rnd())
      const x0 = x + 0.1 * width * i,
        z0 = z - 0.08 * width * i
      for (const k of [-1, 1]) {
        brick(x0, base + h / 2, z0 + k * (a - width / 2), a * 2, h, thick)
        brick(x0 + k * (a - width / 2), base + h / 2, z0 + 0.014, thick, h + 0.01, (a - width) * 2)
      }
    }
    brick(x, base + 0.018, z, r * 2, 0.112, r * 2)
  }
  tower(-0.21, -0.29, 1.26, -0.57, 10)
  tower(0.898, 0.64, 0.87, -1.04, 7)
  tower(-1.11, 0.936, 0.566, -0.95, 6)
  tower(0.88, -1.119, 0.646, -0.47, 5)
  ledges.count = cells
  terraces.add(ledges)
  const mist = new T.BufferGeometry()
  const dots = new Float32Array(1350)
  for (let i = 0; i < dots.length; i++) dots[i] = rnd() * 5 - 2.5
  mist.setAttribute('position', new T.BufferAttribute(dots, 3))
  const particles = new T.Points(
    mist,
    new T.PointsMaterial({ size: 0.011, transparent: true, opacity: 0.57, color: 0xb9cbe2, depthWrite: false }),
  )
  terraces.add(particles)
  const slab = (sy, sy0, material) => {
    const o = new T.Mesh(new RoundedBoxGeometry(3.36, 1, 2.1, 4, 0.036), material)
    o.position.y = sy0
    o.scale.y = sy
    light.add(o)
    return o
  }
  slab(0.42, -0.785, mat)
  const skin = slab(
    1,
    0,
    new T.MeshPhongMaterial({
      transparent: true,
      opacity: 0.29,
      color: 0x68e2ed,
      shininess: 82,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  const rayG = new T.CylinderGeometry(1, 1, 1, 12)
  const rays = []
  for (const c of [0xfff8d1, 0x78f4ff, 0xffbb68, 0xffbb68, 0xffbb68]) {
    const row = []
    for (const [opacity, r] of [
      [0.115, 0.051],
      [0.99, 0.014],
    ]) {
      const o = new T.Mesh(
        rayG,
        new T.MeshBasicMaterial({
          color: c,
          transparent: true,
          opacity,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
      )
      light.add(o)
      o.scale.set(r, 1, r)
      row.push(o)
    }
    rays.push(row)
  }
  const segment = (idx, a, b) => {
    const diff = b.clone().sub(a)
    for (const o of rays[idx]) {
      o.position.lerpVectors(a, b, 0.5)
      o.scale.y = diff.length()
      o.quaternion.setFromUnitVectors(up, diff.normalize())
      diff.subVectors(b, a)
    }
  }
  const label = tag('bi-label')
  function draw(t, w, h, opts) {
    const { focus } = opts
    const mark = [t, w, h, focus, state.film, state.angle].join('|')
    if (!dirty && key === mark) return
    key = mark
    dirty = false
    camera.aspect = w / h
    const H = Math.max(2.45, 2.4 / camera.aspect)
    camera.top = H
    camera.bottom = -H
    camera.left = -H * camera.aspect
    camera.right = -camera.left
    camera.updateProjectionMatrix()
    controls.update()
    lattice.visible = focus === 'matter'
    light.visible = focus === 'charge'
    terraces.visible = focus === 'all'
    const { air, d, delay, angle, refracted } = biFilm(t, state.film, state.angle)
    uniforms.flatProbe.value = Number(light.visible)
    uniforms.delay.value = delay
    uniforms.air.value = air
    uniforms.film.value = 1 - s(t, 0.058, 0.731)
    terraces.position.y = -0.24 + 0.36 * s(t, 0.06, 0.73)
    terraces.rotation.y = -0.23 + 0.32 * s(t, 0.39, 0.946)
    particles.position.y = 0.32 - 2.44 * s(t, 0.05, 0.73)
    particles.material.opacity = 0.67 * (1 - s(t, 0.31, 0.815))
    const thick = Math.max(0.006, (0.89 * d) / 220)
    skin.visible = d > 0
    for (const row of rays.slice(2)) for (const o of row) o.visible = d > 0
    skin.position.y = -0.575 + thick / 2
    skin.scale.y = thick
    const a = (angle * Math.PI) / 180
    const from = new T.Vector3(-0.37, thick - 0.575, 0)
    const towards = new T.Vector3(Math.sin(a), Math.cos(a), 0).multiplyScalar(1.81)
    const inside = new T.Vector3(thick * Math.tan(refracted), -thick, 0)
    const under = from.clone().add(inside),
      exit = under.clone().add(new T.Vector3(inside.x, thick, 0))
    segment(0, from.clone().add(new T.Vector3(-towards.x, towards.y, 0)), from)
    segment(1, from, from.clone().add(towards))
    segment(2, from, under)
    segment(3, under, exit)
    segment(4, exit, exit.clone().add(towards))
    label.textContent = light.visible
      ? 'Δ = ' + delay.toFixed(1) + ' nm'
      : lattice.visible
        ? 'Bi   ·   A7'
        : tr('凹阶形貌放大', 'Terrace detail')
    label.style.left = '50%'
    label.style.top = '83%'
    renderer.render(scene, camera)
  }
  return {
    draw,
    reset,
    dispose() {
      state.biEye = camera.position.toArray()
      state.biZoom = camera.zoom
      canvas.ondblclick = null
      controls.dispose()
      const res = new Set()
      scene.traverse((x) => {
        if (x.geometry) res.add(x.geometry)
        if (x.material) res.add(x.material)
        if (x.isInstancedMesh) res.add(x)
      })
      for (const o of res) o.dispose()
    },
  }
}
