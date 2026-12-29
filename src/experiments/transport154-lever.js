import * as T from 'three'
import { palladiumFrame } from '../micro/palladium154-model.js'

// The mechanical surrogate is an elastic circular arc with a prescribed,
// exaggerated curvature, not a calibrated Pd pressure transducer. A fixed
// optical probe reads the *local tangent*, not the angle at the free end.
// McKeown et al. used diffraction phase microscopy to measure curvature.
// https://www.nature.com/articles/micronano201687
const length = 1.985,
  x0 = -0.965,
  y0 = -0.124
const slope = 1.37,
  intercept = 0.441,
  height = 0.78,
  screenX = 1.26
const source = new T.Vector3(intercept - (height - y0) / slope, height, 0)
const theta = Math.atan(slope)
const V = (...args) => new T.Vector3(...args)

function arc(fraction, bend, offset = 0, out = V()) {
  const a = fraction * bend
  // Conserve arc length within the support. The Pd surface runs on a
  // larger radius and therefore lengthens when the film takes up H.
  const radius = bend === 0 ? 0 : length / bend + 0.067
  const x = bend === 0 ? fraction * length : radius * Math.sin(a)
  const y = bend === 0 ? 0 : -2 * radius * Math.sin(a / 2) ** 2
  return out.set(x0 + x + offset * Math.sin(a), y0 + y + offset * Math.cos(a), 0)
}

export function leverPose(loading) {
  const bend = 0.522 * loading
  const where = V()
  // Over the entire design sweep the incident ray is steeper than
  // the arc. Bisection therefore has one physically admissible root.
  let lo = 0,
    hi = 1
  for (let i = 0; i < 27; i++) {
    const f = (lo + hi) * 0.5
    arc(f, bend, 0, where)
    if (where.y > height - slope * (where.x - source.x)) hi = f
    else lo = f
  }
  const f = (lo + hi) * 0.5
  const hit = arc(f, bend)
  const outgoing = theta - 2 * f * bend
  const target = V(screenX, hit.y + (screenX - hit.x) * Math.tan(outgoing), 0)
  return { bend, source, hit, f, target }
}

function strip(g, tools, m, w, d, h) {
  const geo = new T.BoxGeometry(length, d, w, 88, 1, 2)
  const beam = tools.mesh(g, geo, m)
  beam.name = h > -0.036 ? 'Pd film' : 'Support'
  const pos = geo.attributes.position
  const original = pos.array.slice()
  const xyz = V()
  return (bend) => {
    for (let i = 0; i < pos.count; i++) {
      arc(original[3 * i] / length + 0.5, bend, original[i * 3 + 1] + h, xyz)
      pos.setXYZ(i, xyz.x, xyz.y, original[3 * i + 2])
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
  }
}

function redBeam(parent, tools) {
  const axis = V(0, 1, 0)
  const bodies = [
    [0.0041, 0xffded4, 1],
    [0.0096, 0xff152c, 0.84],
    [0.023, 0xff0837, 0.138],
    [0.052, 0xff0d37, 0.038],
  ].map(([size, color, opacity], index) => {
    const m = new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: T.AdditiveBlending,
      toneMapped: false,
    })
    const layer = tools.cyl(parent, m, size, 1)
    layer.renderOrder = 4 + index
    return layer
  })
  return (a, b) => {
    const delta = b.clone().sub(a)
    const h = delta.length()
    delta.normalize()
    for (const c of bodies) {
      c.position.lerpVectors(a, b, 0.5)
      c.quaternion.setFromUnitVectors(axis, delta)
      c.scale.y = h
    }
  }
}

function glint(g, size, tools) {
  const m = new T.ShaderMaterial({
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 q;
      void main(){
        q=uv*2.-1.;
        vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
        p.xy+=position.xy*length(modelViewMatrix[0].xyz);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec2 q;
      void main(){
        float d=length(q);
        float flare=.47*exp(-abs(q.y)*117.-abs(q.x)*4.9)+.22*exp(-abs(q.x)*132.-abs(q.y)*11.);
        vec3 color=vec3(1.,.04,.116)*(.46*exp(-5.7*d)+1.22*exp(-19.*d)+flare)
          +vec3(1.,.74,.65)*exp(-d*d*370.);
        gl_FragColor=vec4(color,1.);
      }`,
  })
  const f = tools.mesh(g, new T.PlaneGeometry(size, size), m)
  f.frustumCulled = false
  f.renderOrder = 9
  return f
}

export function opticalLever(tools) {
  const {
    root,
    group,
    mesh,
    cyl,
    ring,
    box,
    metal,
    alloy,
    brass,
    graphite,
    obsidian,
    steel,
    bolt,
    base,
    stamp,
  } = tools
  const g = group(root, 0, -0.01)
  g.rotation.set(0.175, 0.136, 0)
  const deck = base(g, 2.99, -0.884, 0.864, true)
  // Gas inlet and the clamp holding a Pd film on a passive support.
  const mount = group(g, -1.198)
  box(mount, graphite, 0.469, 0.754, 0.712, 0, -0.394)
  box(mount, steel, 0.532, 0.064, 0.763, 0, -0.739)
  box(mount, obsidian, 0.457, 0.087, 0.761, 0, -0.188)
  box(mount, brass, 0.513, 0.046, 0.77, 0, -0.137)
  box(mount, alloy, 0.478, 0.113, 0.742, 0, -0.062)
  box(mount, graphite, 0.429, 0.024, 0.72, 0, 0.003)
  for (const x of [-0.149, 0.149]) {
    bolt(mount, x, -0.057, 0.373, 0.031)
    for (const z of [-0.213, 0.213]) bolt(mount, x, 0.014, z, 0.04).rotation.x = -Math.PI / 2
  }
  const key = group(mount, 0, -0.492, 0.373)
  const rose = metal(0xc43a51, 0.17, 0.48)
  rose.emissive.set(0xff2844)
  cyl(key, obsidian, 0.151, 0.046).rotation.x = Math.PI / 2
  ring(key, steel, 0.135, 0.016, 0, 0, 0.024)
  ring(key, rose, 0.118, 0.007, 0, 0, 0.027)
  const actuator = group(key, 0, 0, 0.031)
  cyl(actuator, brass, 0.11, 0.049).rotation.x = Math.PI / 2
  cyl(actuator, graphite, 0.097, 0.057).rotation.x = Math.PI / 2
  stamp(actuator, 'H₂', 0.121, 0.085, 0, 0, 0.032)
  const handle = { object: actuator }
  const support = metal(0x42629a, 0.23, 0.65)
  const backing = strip(g, tools, support, 0.56, 0.066, -0.069)
  const palladium = metal(0xf8f5ec, 0.153)
  const film = strip(g, tools, palladium, 0.56, 0.036, -0.018)
  // Matte optical target. Its 45° face makes the graduated spot visible
  // to the viewer from the front and keeps reflection geometry in one plane.
  const sensor = group(g, screenX, 0, 0)
  sensor.rotation.y = -Math.PI / 4
  box(sensor, graphite, 0.664, 1.912, 0.088, 0, 0.16, -0.083)
  box(sensor, alloy, 0.625, 1.888, 0.041, 0, 0.16, -0.035)
  box(sensor, obsidian, 0.58, 1.861, 0.03, 0, 0.16, -0.015)
  box(sensor, metal(0x526777, 0.29, 0.12), 0.268, 1.794, 0.008, -0.045, 0.16, -0.002)
  box(sensor, graphite, 0.01, 1.779, 0.007, 0.01, 0.16, 0.002)
  for (let i = 0; i <= 42; i++) {
    const y = 1 - i * 0.04
    const major = i % 5 === 0
    const width = major ? 0.143 : 0.067
    box(sensor, major ? alloy : steel, width, major ? 0.009 : 0.005, 0.009, 0.094 + width * 0.5, y, 0.003)
    if (major) box(sensor, brass, 0.058, 0.007, 0.009, -0.218, y, 0.003)
  }
  for (const y of [1.064, -0.731]) for (const x of [-0.246, 0.245]) bolt(sensor, x, y, 0.003, 0.019)
  const spot = glint(g, 0.904, tools)
  const hot = glint(g, 0.692, tools)
  const beamA = redBeam(g, tools),
    beamB = redBeam(g, tools)
  const cast = new T.PointLight(0xff062a, 0.18, 0.72)
  const spill = new T.PointLight(0xff0a31, 0.14, 0.76)
  g.add(cast, spill)
  // A fixed collimator on an optical post behind the cantilever.
  const barrel = group(g, ...source.toArray())
  barrel.rotation.z = Math.PI / 2 - theta
  const ir = metal(0x5e1234, 0.077, 0.5)
  ir.emissive.set(0xff2131)
  ir.emissiveIntensity = 0.68
  for (const [rad, width, y, material] of [
    [0.056, 0.023, 0.01, ir],
    [0.079, 0.053, 0.028, obsidian],
    [0.094, 0.021, 0.052, brass],
    [0.107, 0.061, 0.092, steel],
    [0.118, 0.029, 0.125, obsidian],
    [0.134, 0.112, 0.187, alloy],
    [0.147, 0.124, 0.286, graphite],
    [0.147, 0.021, 0.351, brass],
    [0.127, 0.039, 0.379, obsidian],
  ])
    cyl(barrel, material, rad, width, 0, y)
  for (let i = 0; i < 6; i++)
    ring(barrel, obsidian, 0.133, 0.003, 0, 0.148 + 0.013 * i).rotation.x = Math.PI / 2
  const front = glint(g, 0.437, tools)
  front.position.copy(source)
  const post = group(g, source.x - 0.17, 0, -0.351)
  cyl(post, alloy, 0.046, 1.77, 0, 0.1)
  cyl(post, steel, 0.089, 0.149, 0, -0.702)
  cyl(post, brass, 0.071, 0.028, 0, -0.622)
  box(post, graphite, 0.211, 0.17, 0.44, 0, 1, 0.147)
  bolt(post, 0.001, 0.991, -0.084).rotation.x = Math.PI
  for (const sign of [-1, 1]) ring(post, brass, 0.058, 0.009, 0, 0.993 + sign * 0.091).rotation.x = Math.PI / 2
  stamp(g, 'Pd   /   H₂', 0.54, 0.093, -0.924, -0.884, 0.435)
  stamp(g, '46    O P T I C A L   L E V E R', 1.26, 0.07, 0.435, -0.884, 0.435)
  return {
    handle,
    paint(s) {
      const { loading } = palladiumFrame(s)
      const { bend, hit, target } = leverPose(loading)
      deck.value = loading
      film(bend)
      backing(bend)
      beamA(source, hit)
      beamB(hit, target)
      cast.position.copy(hit).add(V(0, 0.083, 0))
      spill.position.copy(target).add(V(-0.11, 0.002, 0.06))
      hot.position.copy(hit).add(V(0, 0.017, 0.016))
      spot.position.copy(target).add(V(-0.011, 0.0, 0.016))
      const feed = T.MathUtils.smoothstep(s.t, 0, 0.025) * (1 - T.MathUtils.smoothstep(s.t, 0.62, 0.67))
      actuator.position.z = 0.031 - 0.016 * feed
      rose.emissiveIntensity = 0.12 + feed
    },
  }
}
