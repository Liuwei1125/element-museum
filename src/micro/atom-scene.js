import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { radiusAt } from './atom-model.js'

// This packing exists only to count the two kinds of nucleons at a glance.
// No position in the packed or separated view is a physical coordinate.
function pack(n) {
  const v = (x, y, z) => new T.Vector3(x, y, z)
  let points = []
  if (n === 1) points = [v(0, 0, 0)]
  else if (n === 2) points = [v(-0.5, 0, 0), v(0.5, 0, 0)]
  else if (n === 3) points = [v(-0.5, -0.29, 0), v(0.5, -0.29, 0), v(0, 0.58, 0)]
  else if (n === 4) points = [v(-0.5, -0.29, -0.204), v(0.5, -0.29, -0.204), v(0, 0.58, -0.204), v(0, 0, 0.612)]
  else if (n) {
    const edge = Math.ceil(Math.cbrt(n))
    for (let i = -edge; i <= edge; i++)
      for (let j = -edge; j <= edge; j++)
        for (let k = -edge; k <= edge; k++) {
          if ((i + j + k) % 2) continue
          const p = v(i + 0.12, j + 0.09, k + 0.26)
          p.x += 0.052 * Math.sin(i * 7 + j * 17 + k * 3)
          p.z += 0.057 * Math.cos(i * 7 - j * 5 - k * 11)
          points.push(p.multiplyScalar(0.702))
        }
    points.sort((a, b) => a.lengthSq() - b.lengthSq())
    points.length = n
    const center = points.reduce((s, p) => s.add(p), v(0, 0, 0)).divideScalar(n)
    const turn = new T.Euler(0.48, -0.79, -0.26)
    points.forEach((p) => p.sub(center).applyEuler(turn))
  }
  const radius = points.reduce((r, p) => Math.max(r, p.length() + 0.5), 0)
  return { points, radius }
}

// The colour of each surface depends on the direction of its nearest neighbours.
// Precompute both contact patterns, then fade their shadows while separating.
function contacts(particles, bound) {
  const data = new Float32Array(particles.length * 24 * 4)
  for (const [i, a] of particles.entries()) {
    let p = 0,
      q = 0
    for (const b of particles) {
      if (a === b) continue
      if (p < 12 && a.p.distanceToSquared(b.p) * bound.radius ** 2 < 1.32) {
        new T.Vector3()
          .subVectors(b.p, a.p)
          .normalize()
          .toArray(data, (i * 24 + p++) * 4)
      }
      if (q < 12 && a.type === b.type && a.q.distanceToSquared(b.q) < 1.32) {
        new T.Vector3()
          .subVectors(b.q, a.q)
          .normalize()
          .toArray(data, (i * 24 + 12 + q++) * 4)
      }
    }
  }
  const lut = new T.DataTexture(data, 24, particles.length, T.RGBAFormat, T.FloatType)
  lut.needsUpdate = true
  return lut
}

const skinVertex = `
uniform sampler2D neighbours;
uniform float split;
varying float occlusion;
float shading(vec3 v,int offset) {
  float a=0.;
  for(int j=0;j<12;j++){
    vec3 dir=texelFetch(neighbours,ivec2(offset+j,gl_InstanceID),0).xyz;
    float light=max(0.,dot(dir,v));
    a+=light*light*light*(.22+.9*light*light);
  }
  return exp(-a*1.16)*.97+.03;
}

varying vec3 n;
varying vec3 coord;
varying vec3 identity;
void main(){
  occlusion=(split<1.?shading(normal,0)*(1.-split):0.)+(split>0.?shading(normal,12)*split:0.);
  occlusion=mix(occlusion,.92,4.*split*(1.-split));
  coord=position;
  n=normalize(normalMatrix*normal);
  identity=instanceColor;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
}`
const skinFragment = `
varying float occlusion;
varying vec3 n;
varying vec3 coord;
varying vec3 identity;
uniform float highlight;
float hash(vec3 p){
  p=fract(p*.1031);
  p+=dot(p,p.zyx+31.32);
  return fract((p.x+p.y)*p.z);
}
float noise(vec3 p) {
  vec3 i=floor(p);
  vec3 f=fract(p); f=f*f*(3.-2.*f);
  return mix(
    mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
void main(){
  vec3 N=normalize(n);
  float facing=max(N.z,0.);
  float rim=pow(1.-facing,2.45);
  float hot=identity.r;
  float fade=1.-.94*step(.5,abs(highlight-hot))*step(-.1,highlight);
  float ao=mix(.59,1.,identity.b);
  vec3 P=coord*2.1+identity.g*13.;
  float cloud=noise(P*3.);
  float drift=noise(P*8.+cloud*3.);
  float textureF=cloud*.60+drift*.26+.14*noise(P*27.+drift);
  float grain=hash(floor(P*163.));
  vec3 lamp=normalize(vec3(-.7,1.,.45));
  float d=dot(lamp,N);
  vec3 V=reflect(vec3(0.,0.,-1.),N);
  vec3 pigment=mix(vec3(.10,.36,.79),vec3(1.,.155,.042),hot);
  vec3 fire=mix(vec3(.29,.82,1.),vec3(1.,.545,.135),hot);
  vec3 reflected=mix(vec3(.37,.80,1.),vec3(1.,.56,.22),hot);
  float sil=smoothstep(.5,.89,d);
  float band=smoothstep(.62,.95,dot(V,normalize(vec3(.98,.2,-.43))));
  float marbling=smoothstep(.55,.77,textureF)*.52;
  vec3 c=pigment*(.10+.68*pow((d+1.)*.5,1.7)+.26*textureF+grain*.08);
  c+=fire*(marbling+.91*pow(1.-facing,.92)*(.3+textureF)+.12*sil);
  c+=reflected*pow(band,2.)*.62;
  c+=fire*smoothstep(.984,1.,grain)*(.31+textureF);
  c*=.88*ao;
  c+=vec3(1.,.96,.88)*.78*pow(max(0.,dot(lamp,V)),15.);
  c+=vec3(.84,.98,1.)*1.4*pow(max(0.,dot(lamp,V)),80.);
  float softBox=smoothstep(.81,.91,V.y)*smoothstep(.2,.62,V.z);
  c+=vec3(.72,.88,1.)*softBox*.42;
  c+=rim*mix(fire,vec3(1.),.3)*1.12;
  c=c*occlusion/(vec3(.82)+c*.54);
  c=mix(vec3(.012,.026,.049)+rim*vec3(.12,.18,.25),c,fade);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`

function core(model) {
  const bound = pack(model.mass)
  const groups = [pack(model.neutrons), pack(model.z)]
  const geometry = new T.SphereGeometry(0.502, model.mass > 64 ? 32 : 56, model.mass > 64 ? 24 : 44)
  const material = new T.ShaderMaterial({
    vertexShader: skinVertex,
    fragmentShader: skinFragment,
    uniforms: { highlight: { value: -1 } },
  })
  const mesh = new T.InstancedMesh(geometry, material, model.mass)
  mesh.frustumCulled = false
  const identity = new T.Color()
  const groupIndex = [0, 0]
  const particles = bound.points.map((p, i) => {
    const type =
      Math.floor(((i + 1) * model.z) / model.mass + 0.35) - Math.floor((i * model.z) / model.mass + 0.35)
    const part = groups[type]
    const q = part.points[groupIndex[type]++]
    mesh.setColorAt(i, identity.setRGB(type, (i * 0.75487766) % 1, p.length() / bound.radius))
    return { type, p: p.clone().divideScalar(bound.radius), q }
  })
  material.uniforms.neighbours = { value: contacts(particles, bound) }
  material.uniforms.split = { value: 0 }
  const temp = new T.Vector3(),
    matrix = new T.Matrix4()
  function move(split, camera, vertical, extent) {
    material.uniforms.split.value = split
    const spread = (Math.max(...groups.map((g) => g.radius)) * 2) / bound.radius + 0.1
    const r = Math.min(1, extent / spread)
    const gap = (Math.max(...groups.map((g) => g.radius)) / bound.radius + 0.15) * r
    for (let i = 0; i < particles.length; i++) {
      const { p, q, type } = particles[i]
      temp.set(vertical ? 0 : type ? -gap : gap, vertical ? (type ? gap : -gap) : 0, 0)
      temp
        .applyQuaternion(camera.quaternion)
        .addScaledVector(q, r / bound.radius)
        .lerp(p, 1 - split)
      const scl = (1 + (r - 1) * split) / bound.radius
      mesh.setMatrixAt(i, matrix.makeScale(scl, scl, scl).setPosition(temp))
    }
    mesh.instanceMatrix.needsUpdate = true
  }
  return { mesh, move }
}

function density(model) {
  let seed = 31827
  function rand() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const total = 42000
  const positions = new Float32Array(total * 3)
  const types = new Float32Array(total)
  const radius = Math.max(...model.profile.map((p) => p[14]))
  for (let i = 0; i < total; i++) {
    const type = +(rand() < model.z / model.mass)
    const q = model.profile[1 - type] ?? model.profile[0]
    const r = radiusAt(q, rand() * 0.999) / radius
    const phi = rand() * 2 * Math.PI
    const u = rand() * 2 - 1,
      s = r * Math.sqrt(1 - u * u)
    positions.set([s * Math.cos(phi), s * Math.sin(phi), r * u], i * 3)
    types[i] = type
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(positions, 3))
  g.setAttribute('kind', new T.BufferAttribute(types, 1))
  const m = new T.ShaderMaterial({
    uniforms: { size: { value: 3 }, highlight: { value: -1 }, section: { value: new T.Vector2(0, -1) } },
    vertexShader: `attribute float kind;
    uniform float size;
    uniform vec2 section;
    varying float t;
    void main(){
      t=kind;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      // The selected slab moves in object coordinates. Orbit to inspect it edge-on.
      if (section.y > 0. && abs(position.z-section.x)>section.y) gl_Position=vec4(2.,2.,2.,1.);
      gl_PointSize=size*(section.y>0.?1.28:1.);
    }`,
    fragmentShader: `varying float t;
    uniform vec2 section;
    uniform float highlight;
    void main(){
      vec2 uv=gl_PointCoord*2.-1.;
      if(highlight>-.1 && abs(t-highlight)>.1) discard;
      vec3 c=mix(vec3(.12,.52,1.),vec3(1.,.38,.085),t);
      gl_FragColor=vec4(c,exp(-dot(uv,uv)*4.5)*(section.y>0.?.91:highlight<-.1?.29:.44));
    }`,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const mesh = new T.Points(g, m)
  const section = (offset, kind) => {
    const visible = offset != null
    m.uniforms.section.value.set((offset ?? 0) / radius, visible ? 0.2 / radius : -1)
    let count = 0
    for (let i = 0; i < total; i++) {
      if (kind >= 0 && types[i] !== kind) continue
      if (!visible || Math.abs(positions[3 * i + 2] * radius - offset) <= 0.2) count++
    }
    return count
  }
  return { mesh, radius, section }
}

export function atomScene({ canvas, renderer, state, pick }) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.01, 40)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const controls = new OrbitControls(camera, canvas)
  function reset() {
    camera.position.set(0.9, 0.52, 5)
    camera.zoom = 1
    camera.updateProjectionMatrix()
    controls.update()
  }
  reset()
  if (state.eye) {
    camera.position.fromArray(state.eye)
    camera.zoom = state.zoom
    controls.update()
  }
  controls.enableDamping = !reduced
  controls.enablePan = false
  controls.minZoom = 0.54
  controls.maxZoom = 3.5
  controls.zoomSpeed = 0.75
  controls.autoRotateSpeed = 0.48
  let source,
    split = state.split ? 1 : 0,
    lastKey = '',
    dirty = true,
    lastMove = ''
  const mark = () => (dirty = true)
  controls.addEventListener('change', mark)
  const hit = new T.Raycaster(),
    pointer = new T.Vector2()
  let press = null
  function down(e) {
    press = e.isPrimary && e.button === 0 ? [e.clientX, e.clientY] : null
  }
  function select(e) {
    if (!press || state.density || !source || Math.hypot(e.clientX - press[0], e.clientY - press[1]) > 4) return
    const r = canvas.getBoundingClientRect()
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2)
    hit.setFromCamera(pointer, camera)
    source.mesh.computeBoundingSphere()
    const found = hit.intersectObject(source.mesh)[0]
    if (found) pick(source.mesh.instanceColor.getX(found.instanceId))
    press = null
  }
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointerup', select)
  canvas.addEventListener('dblclick', reset)
  function clear() {
    if (!source) return
    const mesh = source.mesh
    scene.remove(mesh)
    mesh.dispose?.()
    mesh.material.uniforms.neighbours?.value.dispose()
    mesh.material.dispose()
    mesh.geometry.dispose()
  }
  function setData(model) {
    const key = model.z + '-' + model.mass + '-' + state.density
    if (key !== lastKey) {
      clear()
      source = state.density ? density(model) : core(model)
      scene.add(source.mesh)
      lastMove = ''
      lastKey = key
    }
    source.mesh.material.uniforms.highlight.value = state.highlight
    dirty = true
  }
  let lastSize = ''
  function frame(dt, w, h) {
    const size = w + 'x' + h
    if (size !== lastSize) {
      const ratio = w / h
      const height = Math.max(h < 420 ? 1.52 : 1.38, 1.28 / ratio)
      camera.left = -height * ratio
      camera.right = height * ratio
      camera.top = height
      camera.bottom = -height
      camera.updateProjectionMatrix()
      lastSize = size
      dirty = true
    }
    controls.autoRotate = state.turn
    controls.update(dt)
    const target = +(state.split && !state.density)
    if (split !== target) {
      split = reduced || Math.abs(split - target) < 0.002 ? target : T.MathUtils.damp(split, target, 6, dt)
      dirty = true
    }
    if (!dirty) return
    if (source.move) {
      const tag = split + '-' + lastSize
      if (lastMove !== tag || split > 0)
        source.move(split, camera, h > w * 1.3, Math.max(camera.right, camera.top) * 0.85)
      lastMove = tag
    } else {
      source.mesh.material.uniforms.size.value = Math.max(2, renderer.domElement.height * 0.0074 * camera.zoom)
    }
    renderer.render(scene, camera)
    dirty = false
  }
  return {
    frame,
    setData,
    section(offset) {
      dirty = true
      return source.section(offset, state.highlight)
    },
    reset,
    dispose() {
      state.eye = camera.position.toArray()
      state.zoom = camera.zoom
      canvas.removeEventListener('dblclick', reset)
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointerup', select)
      controls.dispose()
      clear()
    },
  }
}
