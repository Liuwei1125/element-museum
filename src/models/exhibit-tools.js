// Spectral glasswork, ampoules, rare actinides and instruments.
// All dimensions are relative. See docs/exhibits.md for visual references.
import * as T from 'three'
import { brushed, patterned, fb, rn } from './exhibit-finish.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const { PI, cos, sin, pow, max, min } = Math,
  TAU = 2 * PI
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
function put(g, o, x = 0, y = 0, z = 0) {
  g.add(o)
  o.position.set(x, y, z)
  return o
}
const group = (g, ...p) => put(g, new T.Group(), ...p)
const mesh = (g, geo, m, ...p) => put(g, new T.Mesh(geo, m), ...p)
const paint = (color, metalness = 0.88, roughness = 0.28, extra = {}) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, ...extra })
const pure = (color, opacity = 1) =>
  new T.MeshBasicMaterial({
    color,
    toneMapped: false,
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity >= 1,
  })
function cyl(g, m, r, h, x = 0, y = 0, z = 0, top = r, n = 64) {
  if (n < 24 || m.transparent || h < 0.027 || r < 0.036 || Math.abs(top - r) > 0.002)
    return mesh(g, new T.CylinderGeometry(top, r, h, n), m, x, y, z)
  const b = Math.min(0.009, h * 0.12, r * 0.05),
    c = h * 0.5
  const p = [
    [0.0001, -c],
    [r - 1.2 * b, -c],
    [r - 0.27 * b, -c + 0.22 * b],
    [r, -c + b],
    [r, c - b],
    [r - 0.27 * b, c - 0.22 * b],
    [r - 1.2 * b, c],
    [0.0001, c],
  ]
  return mesh(
    g,
    new T.LatheGeometry(
      p.map((v) => new T.Vector2(...v)),
      n,
    ),
    m,
    x,
    y,
    z,
  )
}
function disk(...params) {
  let d = cyl(...params)
  d.rotation.x = PI / 2
  return d
}
function hoop(g, m, r, w, ...p) {
  return mesh(g, new T.TorusGeometry(r, w, 12, 80), m, ...p)
}
function ring(...p) {
  let a = hoop(...p)
  a.rotation.x = PI / 2
  return a
}
function box(g, m, w, h, d, x = 0, y = 0, z = 0, r = 0.015) {
  return mesh(g, r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d), m, x, y, z)
}
function lathe(g, m, profile, ...p) {
  const geo = new T.LatheGeometry(
    profile.map((v) => new T.Vector2(...v)),
    96,
  )
  return mesh(g, geo, m, ...p)
}
function path(pts) {
  return new T.CatmullRomCurve3(pts.map((p) => V(...p)))
}
const tube = (g, m, curve, r = 0.05, n = 128) =>
  mesh(g, new T.TubeGeometry(Array.isArray(curve) ? path(curve) : curve, n, r, 14), m)
function wave(n, fn) {
  return Array.from({ length: n + 1 }, (_, i) => fn(i / n))
}
function grain(seed = 8, mult = 1) {
  const n = 256,
    buf = new Uint8Array(n * n * 4)
  for (let i = 0; i < n * n; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const v = 128 + (seed / 4294967296 - 0.5) * 196 * mult + 22 * sin(Math.floor(i / n) * 8)
    buf.set([v, v, v, 255], i * 4)
  }
  let tex = new T.DataTexture(buf, n, n)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}
function lab(z) {
  const root = new T.Group(),
    tex = grain(z),
    mottling = { bumpMap: tex, bumpScale: 0.0021 }
  const silver = paint(0xbebfbd, 0.89, 0.305, mottling),
    gold = paint(0xeec27e, 0.89, 0.275, mottling),
    brass = paint(0xbf7745, 0.9, 0.31, mottling),
    dark = paint(0x47505f, 0.9, 0.23, mottling),
    blk = paint(0x1d2331, 0.26, 0.38),
    white = paint(0xf4ecd6, 0.12, 0.23)
  ;[silver, brass, gold, dark, blk, white].forEach((m, i) =>
    brushed(m, [0.23, 0.28, 0.1, 0.36, 0.78, 0.97][i], 1.2 + (z % 8) * 0.075),
  )
  function exhibit(title, note, action, update) {
    return { root, title, note, action, update }
  }
  return { root, tex, silver, gold, brass, dark, blk, white, exhibit }
}
// Transparent walls with a clear reflective outer surface. High incidence
// angles remain reflective even when the inner discharge has gone dark.
function glass(color = 0xddefff, opacity = 0.24) {
  const m = new T.MeshPhysicalMaterial({
    color,
    roughness: 0.057,
    metalness: 0.16,
    ior: 1.47,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1,
    transparent: true,
    opacity,
    depthWrite: false,
    envMapIntensity: 1.7,
    side: T.DoubleSide,
  })
  // Two narrow softbox catchlights and angle-dependent reflection at the wall.
  // They follow the reflected view ray, not the shape of the container.
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 irrView=normalize(vViewPosition);
      vec3 irrRay=reflect(-irrView,normal);
      float inc=1.-abs(dot(normal,irrView));
      float strip=pow(max(dot(normalize(irrRay.xz),normalize(vec2(-.92,.47))),.0),320.)*(1.-smoothstep(.63,.86,abs(irrRay.y-.07)));
      float edge=pow(max(dot(normalize(irrRay.xz),normalize(vec2(.86,-.57))),.0),580.)*(1.-smoothstep(.61,.8,abs(irrRay.y+.12)));
      float rim=pow(inc,2.2);
      float hot=strip*.68+edge*.88;
      outgoingLight*=.3;
      outgoingLight+=vec3(.76,.88,.96)*(.203*rim+hot*1.54);
      outgoingLight+=totalEmissiveRadiance*.49;
      diffuseColor.a=clamp(diffuseColor.a*(.19+1.76*rim+1.84*hot)+.12*min(length(totalEmissiveRadiance),1.),.0,.94);
      #include <opaque_fragment>`,
    )
  }
  return m
}
function tag(g, text, w, h, x, y, z, ink = '#ffeab8', bg = '#21252d', fs = 94) {
  if (typeof document === 'undefined') return
  const canvas = document.createElement('canvas'),
    ctx = canvas.getContext('2d')
  canvas.height = 160
  canvas.width = Math.round((160 * w) / h)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, canvas.width, 160)
  ctx.strokeStyle = ink
  ctx.lineWidth = 3
  ctx.strokeRect(8, 8, canvas.width - 16, 144)
  ctx.fillStyle = ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '600 ' + fs + 'px monospace'
  ctx.fillText(text, canvas.width / 2, 83, canvas.width - 34)
  let map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const m = paint(0xffffff, 0.2, 0.46, { map })
  mesh(g, new T.PlaneGeometry(w, h), m, x, y, z)
}
function halo(g, c, w, x, y, z) {
  // Billboard drawn in screen orientation. A Gaussian tail, clipped at 3 sigma.
  let a = mesh(
    g,
    new T.PlaneGeometry(w, w),
    new T.ShaderMaterial({
      uniforms: { d: { value: 1 }, hue: { value: new T.Color(c) } },
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      vertexShader:
        'varying vec2 v;void main(){v=uv-.5;vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);mv.xy+=position.xy*length(modelViewMatrix[0].xyz);gl_Position=projectionMatrix*mv;}',
      fragmentShader:
        'varying vec2 v;uniform vec3 hue; uniform float d;void main(){float u=dot(v,v);gl_FragColor=vec4(hue,d*max(0.,exp(-20.*u)-.007));}',
    }),
    x,
    y,
    z,
  )
  a.renderOrder = 9
  a.userData.skipBounds = true
  return (d) => (a.material.uniforms.d.value = d)
}

export {
  PI,
  cos,
  sin,
  pow,
  max,
  min,
  TAU,
  V,
  put,
  group,
  mesh,
  paint,
  pure,
  cyl,
  disk,
  hoop,
  ring,
  box,
  lathe,
  path,
  tube,
  wave,
  grain,
  lab,
  glass,
  tag,
  halo,
}
