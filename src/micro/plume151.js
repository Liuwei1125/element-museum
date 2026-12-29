import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { s, seed, tau, v } from '../experiments/energy.js'
import { waveAt, probeX, pairs, pairPose, iodineState } from './plume151-model.js'
const { sin, cos, PI } = Math
const color = (n) => new T.Color(n)
const up = v(0, 1, 0)
function inst(scene, geo, n, mat) {
  const mesh = new T.InstancedMesh(geo, mat, n)
  mesh.frustumCulled = false
  mesh.count = 0
  const item = new T.Object3D()
  const put = (position, r, c, q) => {
    item.position.copy(position)
    if (typeof r === 'number') item.scale.setScalar(r)
    else item.scale.copy(r)
    if (q) item.quaternion.copy(q)
    else item.quaternion.identity()
    item.updateMatrix()
    mesh.setMatrixAt(mesh.count, item.matrix)
    mesh.setColorAt(mesh.count++, c)
  }
  scene.add(mesh)
  return {
    mesh,
    put,
    flush() {
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    },
  }
}
function backdrop(scene, iodine) {
  const u = { time: { value: 0 }, strength: { value: 0 } }
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: u,
      depthWrite: false,
      depthTest: false,
      vertexShader: `varying vec2 q;void main(){q=position.xy;gl_Position=vec4(q,1.,1.);}`,
      fragmentShader: `varying vec2 q;
  uniform float time,strength;
  float h(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787)); a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);}
  float n(vec2 p){vec2 f=fract(p);p=floor(p);f=f*f*(3.-2.*f);
    return mix(mix(h(p),h(p+vec2(1.,0.)),f.x),mix(h(p+vec2(0.,1.)),h(p+1.),f.x),f.y);}
  float fb(vec2 p){float val=0.,k=.5;for(int i=0;i<5;i++){val+=k*n(p);k*=.5;p=mat2(1.62,1.16,-1.16,1.62)*p+.337;}return val;}
  void main(){
    vec2 p=q*vec2(2.3,1.38)-vec2(0.,time*3.);
    float a=fb(p+.51*fb(p*2.+time));
    float b=fb(p*1.84+vec2(2.3*a,-a));
    float t=fb(p*2.+vec2(b,-a)*1.22);
    float fog=pow(max(.001,t*.53+.64*b),2.)*(.46+.79*strength);
    float r=dot(q,q);
    vec3 col=vec3(.016,.027,.072)+exp(-1.41*r)*(${iodine ? 'vec3(.32,.12,.63)' : 'vec3(.115,.22,.34)'}*(fog*1.5+.083));
    col+=${iodine ? 'vec3(.24,.53,.95)' : 'vec3(.78,.26,.055)'}*exp(-4.*abs(q.y-.71)-1.91*q.x*q.x)*(.19+.44*fog);
    col+=${iodine ? 'vec3(.78,.23,.25)' : 'vec3(.06,.26,.59)'}*exp(-4.3*abs(q.y+.74)-2.*q.x*q.x)*(.27+.36*fog);
    gl_FragColor=vec4(col+(h(gl_FragCoord.xy)-.5)*.011,1.);
  }`,
    }),
  )
  sky.renderOrder = -99
  sky.frustumCulled = false
  scene.add(sky)
  return u
}
function studio({ renderer, canvas, tag, state, tr }, iodine) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.05, 59)
  const orbit = new OrbitControls(camera, canvas)
  orbit.enablePan = false
  orbit.minDistance = 3
  orbit.maxDistance = 19
  const reset = () => {
    camera.position.set(...(iodine ? [0.59, 1.29, 8.63] : [0.13, 4.9, 6.87]))
    orbit.target.set(0, 0, 0)
    orbit.update()
  }
  reset()
  if (state.eye) {
    camera.position.fromArray(state.eye)
    orbit.update()
  }
  const u = backdrop(scene, iodine)
  scene.add(new T.HemisphereLight(0xf3eefe, 0x443483, 1.43))
  for (const [x, y, z, col, k] of [
    [-2, 4, 5, 0xc7ebff, 2.2],
    [2, 2, -4, 0x789fff, 3.8],
    [3, -3, 1, 0xff8a57, 1.63],
  ]) {
    const light = new T.DirectionalLight(col, k)
    light.position.set(x, y, z)
    scene.add(light)
  }
  const tags = [tag('field-caption'), tag('field-caption'), tag('field-caption')]
  const label = (i, text, pos, offset, accent) => {
    const a = tags[i],
      p = pos.clone().project(camera)
    a.hidden = !text || Math.abs(p.x) > 0.966 || Math.abs(p.y) > 0.905 || p.z > 1
    if (a.hidden) return
    a.textContent = text
    a.style.color = accent || '#f7fcff'
    a.style.left = Math.max(48, Math.min(width - 48, (0.5 + p.x * 0.5) * width)) + 'px'
    a.style.top = Math.max(48, Math.min(height - 36, (0.5 - p.y * 0.5) * height + offset)) + 'px'
  }
  let width,
    height,
    dirty = true,
    last
  orbit.addEventListener('change', () => (dirty = true))
  canvas.ondblclick = reset
  const render = iodine ? iodineScene(scene, label, tr) : waveScene(scene, label, tr)
  return {
    reset,
    draw(t, w, h, options) {
      const { focus, value, low } = options
      const key = [t, w, h, focus, value, low, options.origin].join(':')
      if (!dirty && last === key) return
      last = key
      width = w
      height = h
      camera.aspect = w / h
      camera.fov =
        (2 * Math.atan(Math.max(iodine ? 2.62 : 2.28, (iodine ? 2.18 : 2.5) / camera.aspect) / 8.48) * 180) / PI
      camera.updateProjectionMatrix()
      orbit.update()
      camera.updateMatrixWorld()
      for (const a of tags) a.hidden = true
      u.time.value = t
      u.strength.value = render(t, options, camera, w, h)
      renderer.render(scene, camera)
      dirty = false
    },
    dispose() {
      state.eye = camera.position.toArray()
      orbit.dispose()
      canvas.ondblclick = null
      tags.forEach((x) => x.remove())
      const dispose = new Set()
      scene.traverse((o) => {
        if (o.geometry) dispose.add(o.geometry)
        if (o.material) dispose.add(o.material)
        if (o.isInstancedMesh) dispose.add(o)
      })
      for (const d of dispose) d.dispose()
    },
  }
}
function iodineScene(scene, label, tr) {
  const mat = new T.ShaderMaterial({
    vertexShader: `varying vec3 N,V,tint;
   void main(){vec4 eye=modelViewMatrix*instanceMatrix*vec4(position,1.);
   N=normalize(normalMatrix*mat3(instanceMatrix)*normal);V=-eye.xyz;tint=instanceColor;
   gl_Position=projectionMatrix*eye;}`,
    fragmentShader: `varying vec3 N,V,tint;
   void main(){vec3 n=normalize(N),v=normalize(V),r=reflect(-v,n);
    float l=max(dot(n,normalize(vec3(-.4,.7,.51))),0.);
    float a=clamp(dot(v,n),0.,1.);
    float stripe=(1.-smoothstep(.19,.23,abs(r.y-.64-.33*r.x)))*(1.-smoothstep(.35,.42,abs(r.x+.31)));
    float line=exp(-abs(r.x-.69+.15*r.y)*56.);
    float rim=pow(1.-a,2.);
    vec3 c=tint*(.42+1.36*l+.67*pow(a,5.))+
      vec3(.54,.76,1.)*(stripe*.71+line*.71+rim*.73)+vec3(.92,.49,.86)*pow(max(0.,-n.y),5.)*.51;
    gl_FragColor=vec4(c,1.);}`,
  })
  const atoms = inst(scene, new T.SphereGeometry(1, 20, 14), 576, mat)
  const glints = inst(
    scene,
    new T.PlaneGeometry(1, 1),
    288,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 uv0;varying vec3 C;void main(){uv0=uv-.5;C=instanceColor;
   gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 uv0; varying vec3 C;void main(){gl_FragColor=vec4(C,exp(-21.*dot(uv0,uv0)));}`,
    }),
  )
  const cap = new T.Mesh(
    new T.BoxGeometry(3.8, 0.038, 1.75),
    new T.MeshPhysicalMaterial({
      color: 0x81caff,
      transparent: true,
      opacity: 0.26,
      roughness: 0.14,
      depthWrite: false,
    }),
  )
  cap.position.y = 1.999
  scene.add(cap)
  const c1 = color(0x8262c5),
    c2 = color(0x5f91e6),
    gas = color(0xae70f4),
    gold = color(0xffbc76)
  const q = v(),
    delta = v(),
    center = v(),
    tint = color(0)
  const pick = pairs.find((m) => m.start > 0.182 && m.start < 0.25 && m.arrival > 0.59)
  return (t, { value, focus }, camera, w) => {
    let active
    const track = focus === 'matter',
      cold = focus === 'charge'
    const zoom = cold ? 1.35 : 1
    atoms.mesh.count = glints.mesh.count = 0
    const counts = iodineState(t, value)
    const ds = Math.max(0.815, Math.min(1.19, 380 / w))
    for (const m of pairs) {
      const u = pairPose(m, t, value, center)
      const free = u > 0 && u < 1,
        chosen = m === pick && track
      const curve = sin(PI * u),
        k = t * 42 + m.phase
      const axis = 0.58 * (m.i % 2 ? 1 : -1) + curve * (k + 1.72 * sin(k))
      const theta = 0.06 + curve * 2.32 * cos(k * 0.53)
      // Two close, overlapping sites always retain the same intramolecular spacing.
      delta.set(cos(axis) * cos(theta), sin(axis) * cos(theta), sin(theta)).multiplyScalar(0.067)
      if (free) tint.copy(gas)
      else tint.copy(u === 0 ? c1 : c2).multiplyScalar(0.62 + 0.45 * m.seed)
      if (chosen) tint.copy(gold)
      if (track && !chosen) tint.multiplyScalar(0.23)
      center.y = (center.y - (cold ? 1.05 : 0)) * zoom
      center.x *= zoom
      center.z *= zoom
      if (chosen) active = center.clone()
      const r = (free ? 0.088 * ds : 0.085) * zoom
      delta.multiplyScalar(zoom)
      atoms.put(q.copy(center).add(delta), r, tint)
      atoms.put(q.copy(center).sub(delta), r, tint)
      if (chosen || free)
        glints.put(center, chosen ? 0.83 : 0.54, chosen ? gold : tint.multiplyScalar(0.34), camera.quaternion)
    }
    cap.position.y = cold ? 1.25 : 1.999
    atoms.flush()
    glints.flush()
    if (active)
      label(
        0,
        'I₂ · ' +
          (t < pick.start
            ? tr('固态', 'solid')
            : t >= pick.arrival + 0.365 * (1 - value)
              ? tr('冷端', 'lid')
              : tr('气态', 'gas')),
        active,
        -27,
        '#ffd590',
      )
    else {
      label(
        1,
        tr('冷盖', 'Lid') + '  ' + counts.top,
        v(0, (1.36 - (cold ? 1.05 : 0)) * zoom, 0.45),
        17,
        '#b2ecff',
      )
      if (!cold) label(2, tr('底部', 'Base') + '  ' + counts.bottom, v(0, -1.24, 0.48), -17, '#ffcfb5')
      if (cold) label(0, tr('气相', 'Gas') + '  ' + counts.gas, v(0, -0.69, 0.46), 22, '#d4beff')
    }
    return counts.gas / 140
  }
}
function waveScene(scene, label, tr) {
  const golden = color(0xe86814),
    peak = color(0x62f8f2),
    trail = color(0xecc470)
  const grid = new T.Group()
  scene.add(grid)
  const plate = new T.Mesh(
    new T.CylinderGeometry(2.28, 2.32, 0.119, 128),
    new T.MeshStandardMaterial({ color: 0x282333, metalness: 0.54, roughness: 0.245 }),
  )
  plate.position.y = -0.28
  grid.add(plate)
  const beads = inst(
    grid,
    new T.IcosahedronGeometry(1, 1),
    5400,
    new T.MeshPhongMaterial({ shininess: 68, specular: 0x443725 }),
  )
  const rand = seed(4415)
  const sites = []
  for (let i = -36; i <= 36; i++)
    for (let j = -41; j <= 41; j++) {
      const x = (i + 0.5 * (j % 2)) / 32.2,
        y = (j * 0.866) / 32.2
      if (Math.hypot(x, y) > 1.105) continue
      sites.push([x, y, rand() * tau])
    }
  const film = new T.Mesh(
    new T.PlaneGeometry(4.53, 4.53, 88, 88),
    new T.ShaderMaterial({
      uniforms: {},
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec3 glow;attribute vec3 illumination;void main(){glow=illumination;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 glow;void main(){gl_FragColor=vec4(glow,.58);}`,
    }),
  )
  const attr = film.geometry.attributes.position
  const light = new T.BufferAttribute(new Float32Array(attr.count * 3), 3)
  film.geometry.setAttribute('illumination', light)
  grid.add(film)
  const pin = new T.Mesh(
    new T.TorusGeometry(0.111, 0.012, 10, 52),
    new T.MeshBasicMaterial({ color: 0xfff4c5 }),
  )
  pin.rotation.x = PI / 2
  grid.add(pin)
  const vertical = new T.Mesh(
    new T.CylinderGeometry(0.009, 0.004, 0.68),
    new T.MeshBasicMaterial({ color: 0xffcf82, opacity: 0.81, transparent: true }),
  )
  grid.add(vertical)
  const centre = new T.Group()
  scene.add(centre)
  const core = new T.Mesh(
    new T.SphereGeometry(0.36, 52, 42),
    new T.MeshPhongMaterial({ color: 0xd39052, shininess: 100, specular: 0xffffee }),
  )
  centre.add(core)
  const ligands = inst(
    centre,
    new T.SphereGeometry(1, 24, 18),
    42,
    new T.MeshPhongMaterial({ shininess: 80, specular: 0xd9faff }),
  )
  const sticks = inst(centre, new T.CylinderGeometry(1, 1, 1, 14), 60, new T.MeshPhongMaterial())
  const ncolor = color(0x4294ff),
    carbon = color(0x6e789e),
    silver = color(0xb9c9db),
    m = v(),
    d = v(),
    rot = new T.Quaternion(),
    axis = v(),
    size = v()
  function rod(a, b, r) {
    d.subVectors(b, a)
    size.set(r, d.length(), r)
    sticks.put(m.lerpVectors(a, b, 0.5), size, silver, rot.setFromUnitVectors(up, d.normalize()))
  }
  // Approximate chelating ligand skeletons, three pairs of cis N donors.
  for (const [a, b] of [
    [v(1, 0, 0), v(0, 1, 0)],
    [v(-1, 0, 0), v(0, 0, 1)],
    [v(0, -1, 0), v(0, 0, -1)],
  ]) {
    const duo = []
    for (const [arm, sibling] of [
      [a, b],
      [b, a],
    ]) {
      const n = arm.clone().multiplyScalar(0.697)
      rod(v(), n, 0.048)
      const positions = []
      const bis = arm.clone().multiplyScalar(0.87).addScaledVector(sibling, 0.49)
      const tan = arm.clone().multiplyScalar(-0.49).addScaledVector(sibling, 0.87)
      for (let j = 0; j < 6; j++) {
        const p = n
          .clone()
          .addScaledVector(bis, 0.389 * (1 - cos((j * PI) / 3)))
          .addScaledVector(tan, 0.389 * sin((j * PI) / 3))
        positions.push(p)
        ligands.put(p, j === 0 ? 0.149 : 0.112, j === 0 ? ncolor : carbon)
        if (j === 1) duo.push(p)
      }
      positions.forEach((p, i) => rod(p, positions[(i + 1) % 6], 0.032))
    }
    rod(duo[0], duo[1], 0.033)
  }
  ligands.flush()
  sticks.flush()
  const dot = v(),
    tone = color(0)
  return (t, { value, focus, origin }, camera, w) => {
    const x = probeX(value)
    const probe = waveAt(t, x, 0, origin)
    const cut = focus === 'matter',
      atom = focus === 'charge'
    grid.position.set(0, atom ? -1.26 : 0, 0)
    grid.scale.setScalar(atom ? 0.75 : 1)
    centre.visible = atom
    centre.position.y = 0.49
    centre.rotation.set(0.28, 0.61 + t * 2.5, -0.34)
    core.material.color.copy(golden).lerp(peak, probe.crest)
    core.material.emissive.copy(core.material.color).multiplyScalar(0.23 + 0.32 * probe.crest)
    plate.visible = !cut
    beads.mesh.count = 0
    const elev = (q) => -0.131 + q.crest * (cut ? 0.99 : 0.479) + q.tail * 0.105
    for (const [a, b, angle] of sites) {
      if (cut && Math.abs(b) > 0.169) continue
      const q = waveAt(t, a, b, origin),
        j = 0.009 * sin(angle + 13 * t)
      dot.set(a * 2 + j, elev(q) + 0.018 * cos(angle + 6 * t), -b * 2 + j)
      tone
        .copy(golden)
        .lerp(trail, q.tail * 0.7)
        .lerp(peak, q.crest)
        .multiplyScalar((0.33 + 0.18 * sin(angle) + q.crest * 0.89) * (atom ? 0.5 : 1))
      beads.put(dot, (cut ? 0.035 : 0.023) + 0.004 * sin(angle), tone)
    }
    beads.flush()
    for (let i = 0; i < attr.count; i++) {
      const a = attr.getX(i) * 0.5,
        b = attr.getY(i) * 0.5
      const edge = cut ? Math.max(Math.abs(a) / 1.106, Math.abs(b) / 0.175) : Math.sqrt(a * a + b * b) / 1.106
      if (edge > 1.04) {
        light.setXYZ(i, 0, 0, 0)
        attr.setZ(i, -0.131)
        continue
      }
      const q = waveAt(t, a, b, origin)
      attr.setZ(i, elev(q) + 0.013)
      const alpha = 1 - s(edge, 0.935, 1)
      light.setXYZ(
        i,
        alpha * (0.22 * q.tail + 0.1 * q.crest + 0.063),
        alpha * (q.crest * 0.58 + 0.07 * q.tail),
        alpha * q.crest * 0.72,
      )
    }
    film.rotation.x = -PI / 2
    attr.needsUpdate = light.needsUpdate = true
    pin.position.set(x * 2, elev(probe) + 0.063, 0)
    vertical.position.copy(pin.position)
    vertical.position.y += 0.34
    if (atom) label(0, tr('钌配合物', 'Ru complex'), v(0, 1.87, 0), -13)
    else
      label(
        0,
        tr('定点', 'Probe') + ' ' + (value * 100).toFixed(0) + '%',
        v(x * 2, vertical.position.y + 0.34, 0),
        -13,
        '#ffe3a5',
      )
    if (cut) label(1, tr('位置固定 · 状态变化', 'Fixed sites · changing state'), v(0, -0.76, 0), 27, '#c3faf5')
    return probe.crest
  }
}
export const iodineView = (env) => studio(env, true)
export const waveView = (env) => studio(env, false)
