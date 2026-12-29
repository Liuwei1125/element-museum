import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { fixedO } from './protons-model.js'

// The microscope uses its own studio reflections. Local shadow cones point
// towards the bonded neighbours and turn with the model, unlike a matcap.
const vertexShader = `
  varying vec3 n;
  varying float axial;
  void main(){
    n=normalMatrix*normal;
    axial=uv.y;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`
const fragmentShader = `
  varying vec3 n;
  varying float axial;
  uniform vec3 tint;
  uniform vec3 shadowDir[3];
  uniform float contact;
  uniform float rod;
  uniform float gold;
  uniform float mint;

  float gate(float v,float w,float edge){
    return 1.-smoothstep(w-edge,w+edge,abs(v));
  }

  void main(){
    vec3 N=normalize(n);
    vec3 R=reflect(vec3(0.,0.,-1.),N);
    float f=1.-max(0.,N.z);
    float ao=1.;
    for(int j=0;j<3;j++) {
      vec3 D=mat3(viewMatrix)*shadowDir[j];
      float fac=dot(N,D);
      ao*=1.-.57*smoothstep(.67,.99,fac);
    }
    ao*=mix(1.,.25+.75*gate(axial-.56,.12,.2),rod);
    float key=clamp(dot(N,normalize(vec3(-.46,.79,.55)))+.07,0.,1.);
    float scatter=clamp(.29-N.y*.7,0.,1.)*pow(1.-abs(N.x),1.4);
    vec3 light=vec3(.98,.92,.94)*key+.13+vec3(.08,.12,.18)*(1.-f);
    vec3 col=tint*light*ao*ao;
    col+=tint*tint*(.4*scatter+.36*pow(f,.85))*ao;
    col+=vec3(.42,.62,.97)*(.024+.11*pow(f,2.))*ao;

    // A wide top softbox, a narrow blue kicker and warm backlight.
    float box=gate(R.x+.38,.42,.07)*gate(R.y-.72-.12*R.x,.125,.046)*smoothstep(-.2,.22,R.z);
    float spot=pow(max(0.,dot(R,normalize(vec3(-.28,.63,.67)))),13.);
    float strip=gate(R.y-.08,.63,.13)*gate(R.x-.92+.19*R.y*R.y,.045,.041)*smoothstep(-.12,.15,R.z);
    float bounce=gate(R.y+.895,.05,.035)*gate(R.x-.27,.31,.08)*smoothstep(-.04,.04,R.z);
    col+=ao*(vec3(1.,.99,.96)*(.62*box+.22*spot)+vec3(.17,.56,1.)*(strip*.64+bounce*.43));
    col+=vec3(.2,.5,.75)*pow(f,3.)*(.4+.5*N.x);
    col+=vec3(.97,.35,.065)*(gold*(.073+1.6*f*f)+.22*pow(f,2.)*max(0.,-N.x));
    col+=vec3(.02,1.,.75)*mint*(.24+1.4*f);
    gl_FragColor=vec4(col,contact);
    #include <colorspace_fragment>
  }`

function material(tint, rod = false) {
  return new T.ShaderMaterial({
    uniforms: {
      tint: { value: new T.Color(tint) },
      shadowDir: { value: Array.from({ length: 3 }, () => new T.Vector3()) },
      contact: { value: 1 },
      gold: { value: 0 },
      mint: { value: 0 },
      rod: { value: Number(rod) },
    },
    vertexShader,
    fragmentShader,
    transparent: rod,
    depthWrite: !rod,
  })
}

// Optical falloff is screen facing. The radius of the warm halo expands
// during sharing. It indicates a location, not a physical equipotential.
function haloTexture(radius) {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const context = c.getContext('2d')
  const gradient = context.createRadialGradient(128, 128, 0, 128, 128, 128)
  for (const [r, a] of [
    [0, 0.11],
    [radius * 0.64, 0.17],
    [radius * 0.92, 0.36],
    [radius * 0.97, 0.55],
    [radius, 0.96],
    [radius + 0.013, 0.64],
    [radius + 0.058, 0.26],
    [0.8, 0.045],
    [1, 0],
  ])
    gradient.addColorStop(r, 'rgba(255,255,255,' + a + ')')
  context.fillStyle = gradient
  context.fillRect(0, 0, 256, 256)
  return new T.CanvasTexture(c)
}

function chamber() {
  // Soft depth falloff at the periphery. No surrounding molecules are
  // counted or inferred from this deliberately unfocused background.
  const c = document.createElement('canvas')
  c.width = 1536
  c.height = 1024
  const context = c.getContext('2d')
  const glow = (x, y, r, rgb, op) => {
    const grad = context.createRadialGradient(x, y, 0, x, y, r)
    for (const [f, a] of [
      [0, 1],
      [0.34, 0.64],
      [0.77, 0.12],
      [1, 0],
    ])
      grad.addColorStop(f, 'rgba(' + rgb + ',' + op * a + ')')
    context.fillStyle = grad
    context.fillRect(x - r, y - r, r * 2, r * 2)
  }
  context.fillStyle = '#03070e'
  context.fillRect(0, 0, c.width, c.height)
  glow(960, 440, 910, '12,49,80', 0.74)
  glow(120, 750, 675, '19,77,87', 0.38)
  glow(770, 476, 545, '12,91,106', 0.18)
  glow(1460, 920, 450, '91,39,62', 0.18)
  glow(100, 140, 520, '72,35,39', 0.27)
  const rng = (n) => 0.5 + 0.5 * Math.sin(n * 172.179)
  for (let i = 1; i < 58; i++) {
    const x = rng(i) * c.width
    const y = rng(i * 1.4) * c.height
    const radius = 14 + 131 * rng(i * 3.17)
    glow(x, y, radius, i % 4 ? '112,187,243' : '255,150,168', 0.016 + 0.054 * rng(i * 4.01))
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return map
}

const neutral = 0xd6e6f5
const up = new T.Vector3(0, 1, 0)
const delta = new T.Vector3()
const project = new T.Vector3()

export function protonScene(canvas, state) {
  const scene = new T.Scene()
  scene.background = chamber()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100)
  const reset = () => {
    camera.position.set(1.1, -4.7, 17)
    camera.zoom = 1
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  const priorTouch = canvas.style.touchAction
  reset()
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.minZoom = 0.68
  controls.maxZoom = 2.6
  controls.rotateSpeed = 0.53
  controls.zoomSpeed = 0.8
  if (state.eye) {
    camera.position.fromArray(state.eye)
    camera.zoom = state.zoom
    camera.updateProjectionMatrix()
    controls.update()
  }
  const make = (geometry, mat) => {
    const o = new T.Mesh(geometry, mat)
    scene.add(o)
    return o
  }
  const sphere = new T.SphereGeometry(1, 56, 36)
  const rod = new T.CylinderGeometry(1, 1, 1, 18)
  const atoms = Array.from({ length: 13 }, (_, i) => {
    const atom = make(sphere, material(i < 4 ? 0xb7213a : neutral))
    atom.scale.setScalar(i < 4 ? 0.51 : 0.271)
    return atom
  })
  const edges = Array.from({ length: 12 }, () => make(rod, material(0x9fb3ce, true)))
  const dashes = Array.from({ length: 6 }, () => {
    const dash = make(
      rod,
      new T.ShaderMaterial({
        vertexShader,
        fragmentShader: `
        varying float axial;
        uniform float strength;
        void main() {
          float dash=1.-smoothstep(.24,.4,abs(fract(9.*axial)-.5));
          gl_FragColor=vec4(.60,.84,1.,dash*.84*strength);
        }`,
        uniforms: { strength: { value: 1 } },
        transparent: true,
        depthWrite: false,
      }),
    )
    return dash
  })
  const ring = (color, radius) => {
    const o = new T.Sprite(
      new T.SpriteMaterial({
        map: haloTexture(radius),
        color,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    scene.add(o)
    return o
  }
  const gold = ring(0xffb03a, 0.46)
  const mint = ring(0x33ffcb, 0.56)
  const placeRod = (o, a, b, radius) => {
    delta.subVectors(b, a)
    o.scale.set(radius, delta.length(), radius)
    o.position.lerpVectors(a, b, 0.5)
    o.quaternion.setFromUnitVectors(up, delta.normalize())
  }

  let w, h
  function update(pose, width, height) {
    if (w !== width || h !== height) {
      w = width
      h = height
      const units = Math.max(9.75 / width, 6.45 / height)
      camera.right = (width * units) / 2
      camera.left = -camera.right
      camera.top = (height * units) / 2
      camera.bottom = -camera.top
      camera.updateProjectionMatrix()
    }
    controls.update()
    camera.updateMatrixWorld()
    const { oxygen, hydrogen, weights, swap, charge } = pose
    const hasH = state.layer !== 'charge'
    const hasQ = state.layer !== 'nucleus'
    const pick = state.selected
    const sides = [0, 0, 0, 0]
    for (let i = 0; i < atoms.length; i++) {
      const atom = atoms[i]
      atom.position.copy(i < 4 ? oxygen[i] : hydrogen[i - 4])
      const u = atom.material.uniforms
      u.gold.value = hasQ && i < 4 ? weights[i] : 0
      u.mint.value = hasH && i === 4 + pick ? 1 : 0
      if (i >= 4) u.tint.value.set(u.mint.value ? 0x18b9aa : neutral)
      for (const d of u.shadowDir.value) d.setScalar(0)
    }

    const link = (i, o, hh, weight) => {
      const a = oxygen[o]
      const b = hydrogen[hh]
      const edge = edges[i]
      if (i < 6) {
        const dash = dashes[i]
        dash.visible = weight < 0.92
        if (dash.visible) {
          dash.material.uniforms.strength.value = 1 - weight
          placeRod(dash, a, b, 0.018)
        }
      }
      edge.visible = weight > 0.02
      if (!edge.visible) return
      placeRod(edge, a, b, 0.091 * Math.sqrt(weight))
      const u = edge.material.uniforms
      u.contact.value = Math.sqrt(weight)
      u.mint.value = hasH && hh === pick ? 0.21 : 0
      atoms[o].material.uniforms.shadowDir.value[sides[o]++].copy(delta).multiplyScalar(weight)
      atoms[4 + hh].material.uniforms.shadowDir.value[i % 2].copy(delta).multiplyScalar(-weight)
    }
    for (let i = 0; i < 3; i++) {
      link(2 * i, i, i, 1 - swap[i])
      link(2 * i + 1, i + 1, i, swap[i])
    }
    fixedO.forEach((o, i) => link(6 + i, o, 3 + i, 1))
    gold.visible = hasQ
    gold.position.copy(charge)
    gold.scale.setScalar(3.5 + 1.5 * (1 - Math.max(...weights)))
    mint.visible = hasH
    mint.position.copy(hydrogen[pick])
    mint.scale.setScalar(1.27)
  }
  function xy(point) {
    project.copy(point).project(camera)
    return [(0.5 + 0.5 * project.x) * w, (0.5 - 0.5 * project.y) * h]
  }
  function dispose() {
    state.eye = camera.position.toArray()
    state.zoom = camera.zoom
    controls.dispose()
    canvas.style.touchAction = priorTouch
    sphere.dispose()
    rod.dispose()
    scene.background.dispose()
    for (const m of scene.children) {
      m.material?.map?.dispose()
      m.material?.dispose()
    }
  }
  return { scene, camera, xy, update, reset, dispose }
}
