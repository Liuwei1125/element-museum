import * as T from 'three'
import { terrazzo } from './arch-floor.js'

const pi = Math.PI,
  arc = pi / 6,
  tau = 2 * pi
const { sin, cos } = Math
const lobe = (x) => Math.exp(-x * x)
const face = (x, y, r) => [x, y, -r]
const polar = (a, y, r) => [sin(a) * r, y, -cos(a) * r]

// Each trade uses a single indexed surface per bay. All twelve bays share the
// generated buffers, maps and material. No shadow cameras or room lights.
function surface() {
  const xyz = [],
    color = [],
    uv = [],
    index = []
  const cache = new Map()
  function point(p, ink, brightness = 1, u = p[0] * 0.97, v = (p[1] + p[2]) * 0.93) {
    if (!cache.has(ink)) cache.set(ink, new T.Color(ink))
    const c = cache.get(ink)
    xyz.push(...p)
    color.push(c.r * brightness, c.g * brightness, c.b * brightness)
    uv.push(u, v)
  }
  function sheet(cols, rows, fn) {
    const start = xyz.length / 3
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        fn(i / cols, j / rows, i, j, point)
        if (i * j) {
          const d = start + j * (cols + 1) + i,
            b = d - cols - 1
          index.push(b - 1, b, d, b - 1, d, d - 1)
        }
      }
  }
  function geometry() {
    const g = new T.BufferGeometry()
    for (const [name, a, n] of [
      ['position', xyz, 3],
      ['uv', uv, 2],
      ['color', color, 3],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(a, n))
    g.setIndex(index)
    return g
  }
  return { sheet, geometry }
}

// Colour imperfections are shared at several scales. The texture is repeatable
// between sessions so two captures can be compared even after a cold start.
function grit() {
  let seed = 173
  const rnd = () => (seed = (1664525 * seed + 1013904223) >>> 0) * 2.3283064365386963e-10
  const n = 384,
    pixels = new Uint8Array(n * n * 4)
  for (let i = 0; i < pixels.length; i += 4) {
    const v = 255 * (0.626 + 0.374 * rnd() ** 0.46)
    pixels[i] = pixels[i + 1] = pixels[i + 2] = v
    pixels[i + 3] = 255 * rnd()
  }
  const map = new T.DataTexture(pixels, n, n, T.RGBAFormat)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.needsUpdate = true
  return map
}

function plaster() {
  const canvas = document.createElement('canvas')
  canvas.width = 672
  canvas.height = 1024
  const c = canvas.getContext('2d')
  const wash = c.createLinearGradient(0, 0, 0, 1024)
  for (const [t, ink] of [
    [0, '#111925'],
    [0.09, '#1c2734'],
    [0.26, '#243343'],
    [0.58, '#152331'],
    [0.9, '#0d1621'],
    [1, '#060a0e'],
  ])
    wash.addColorStop(t, ink)
  c.fillStyle = wash
  c.fillRect(0, 0, 672, 1024)
  function halo(x, y, w, h, center, mid, outer) {
    c.save()
    c.translate(x, y)
    c.scale(w, h)
    const gradient = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    gradient.addColorStop(0, center)
    gradient.addColorStop(0.48, mid)
    gradient.addColorStop(1, outer)
    c.fillStyle = gradient
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  halo(336, 327, 347, 524, '#8ac6fc4c', '#8ec9ff28', '#8ec9ff00')
  halo(336, 163, 203, 324, '#e3ebf14a', '#fbf3d61a', '#bcd5d200')
  halo(336, 777, 375, 431, '#060e1872', '#07101b5c', '#03081300')
  halo(336, 1014, 360, 210, '#dec59b28', '#fcd99611', '#fcd99600')
  for (const x of [0, 672]) halo(x, 611, 72, 600, '#7096b149', '#7096b11b', '#7096b100')
  for (const x of [0, 672]) {
    const gradient = c.createLinearGradient(x, 0, x ? 618 : 54, 0)
    gradient.addColorStop(0, '#000000b0')
    gradient.addColorStop(0.37, '#00000038')
    gradient.addColorStop(1, '#00000000')
    c.fillStyle = gradient
    c.fillRect(x ? 618 : 0, 0, 54, 1024)
  }
  const im = c.getImageData(0, 0, 672, 1024)
  let n = 10131
  for (let i = 0; i < im.data.length; i += 4) {
    n = (1664525 * n + 1013904223) >>> 0
    const x = (i / 4) % 672,
      y = Math.floor(i / 4 / 672)
    const v = (n / 4294967296 - 0.5) * 11 + Math.sin(x * 0.45 + y * 0.008) * 0.32 + Math.sin(x * 2.83) * 0.6
    for (let j = 0; j < 3; j++) im.data[i + j] += v
  }
  c.putImageData(im, 0, 0)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}

function numbers(english) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 768
  const c = canvas.getContext('2d')
  c.textAlign = 'center'
  c.fillStyle = '#ffffff'
  for (let i = 0; i < 12; i++) {
    const x = ((i % 4) + 0.5) * 256,
      y = (Math.floor(i / 4) + 0.5) * 256
    c.font = '300 128px "Helvetica Neue", system-ui, sans-serif'
    c.fillText(String(i + 1).padStart(2, '0'), x, y + 20)
    c.font = '500 17px "Helvetica Neue", system-ui, sans-serif'
    c.fillText(english ? 'G A L L E R Y' : '展　区', x, y + 77)
    c.fillRect(x - 83, y + 71, 18, 1.5)
    c.fillRect(x + 65, y + 71, 18, 1.5)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}

function shell(steel, wall) {
  // Curved outer drum. A second, recessed arched reveal is placed ahead of
  // the drum, leaving real parallax in the bronze moulding on oblique views.
  const profile = [
    [9.29, 0, 0x05070a],
    [9.29, 0.18, 0x090c10],
    [9.29, 0.19, 0xffdda0],
    [9.29, 0.205, 0x775331],
    [9.29, 0.35, 0x312738],
    [9.29, 0.84, 0x121720],
    [9.29, 2.8, 0x273241],
    [9.29, 4.9, 0x151d28],
    [9.29, 5.44, 0x090e18],
    [9.29, 5.87, 0x6f675d],
    [9.29, 6.6, 0x10151b],
  ]
  function ring(rows, segments = 12) {
    steel.sheet(segments, rows.length - 1, (u, v, i, j, put) => {
      const [r, y, ink] = rows[j]
      put(polar((u - 0.5) * arc, y, r), ink)
    })
  }
  ring(profile)
  const w = 1.665,
    rise = 3.56,
    far = 8.89
  const contour = (r, t) => {
    if (t < 0.25) return [-r, 0.14 + (rise - 0.14) * 4 * t]
    if (t > 0.75) return [r, 0.14 + (rise - 0.14) * (4 - 4 * t)]
    return [r * sin((t - 0.5) * tau), rise + r * cos((t - 0.5) * tau)]
  }
  // The soffit of the recess catches the top light; vertical returns stay
  // quiet against the display.
  const reveal = [
    [w, 8.89, 0x070c15],
    [w, 8.86, 0x242d32],
    [w, 8.71, 0x2b2b2d],
    [w, 8.69, 0xf2cc91],
    [w + 0.011, 8.683, 0xe6c48e],
    [w + 0.017, 8.681, 0x816342],
    [w + 0.04, 8.681, 0x44382c],
    [w + 0.055, 8.686, 0x2b2320],
    [w + 0.062, 8.7, 0x100e11],
    [w + 0.062, 8.745, 0x05070a],
    [w + 0.086, 8.745, 0x050609],
    [w + 0.095, 8.69, 0x514739],
    [w + 0.106, 8.664, 0x867252],
    [w + 0.12, 8.66, 0x292a29],
    [w + 0.14, 8.66, 0x191d24],
    [w + 0.16, 8.68, 0x121922],
    [w + 0.18, 9.23, 0x05070b],
  ]
  // Concentrate tessellation on the curved head of the reveal.
  steel.sheet(50, reveal.length - 1, (u, v, i, j, put) => {
    const t = i < 5 ? i * 0.05 : i > 45 ? 0.75 + (i - 45) * 0.05 : 0.25 + (i - 5) / 80
    const [r, d, col] = reveal[j],
      [x, y] = contour(r, t)
    put(face(x, y, d), col, 0.37 + 0.7 * lobe((y - 4.85) / 1.32) + 0.5 * lobe((y - 0.37) / 0.64))
  })
  wall.sheet(40, 1, (u, v, i, j, put) => {
    const theta = (u - 0.5) * pi,
      x = sin(theta) * w
    const y = j ? rise + w * cos(theta) : 0.14
    put(face(x, y, far), 0xffffff, 1, 0.5 + (0.5 * x) / w, y / (rise + w))
  })
  ring([
    [8.61, 0.003, 0x05090d],
    [8.61, 0.09, 0x162330],
    [8.61, 0.13, 0x594934],
    [8.61, 0.144, 0xb49b7e],
    [8.68, 0.156, 0x524132],
    [9.28, 0.156, 0x080d15],
  ])
  // Vertically fluted piers. Every flute has a lit face, a bevel and a
  // shadow return, rather than being painted on a flat cylinder.
  for (let k = 0; k < 43; k++) {
    const a = ((k - 21) * arc) / 43
    const x = Math.abs(k - 21),
      gap = x > 17
    const length = gap
      ? 5.59
      : Math.max(0.08, 5.44 - (rise + Math.sqrt(Math.max(0, 1.84 ** 2 - (9 * sin(a)) ** 2))))
    const r = gap ? 8.82 + 0.135 * cos(k * pi) : 9.05
    const fins = [
      [-0.043, 9.27, 0x040509],
      [-0.043, r + 0.02, 0x37312e],
      [-0.033, r, 0x9f8e73],
      [0.024, r, 0x584935],
      [0.045, r + 0.022, 0x3d332a],
      [0.045, 9.27, 0x07090e],
    ]
    steel.sheet(fins.length - 1, gap ? 4 : 1, (u, v, i, j, put) => {
      const [off, d, col] = fins[i],
        y = 5.76 - length * (1 - v)
      put(polar(a + off / d, y, d), col, 0.22 + 0.49 * lobe((y - 5.6) / 0.38) + 0.37 * lobe((y - 0.38) / 1.35))
    })
  }
  // Slim emission slots on the axes between the bays.
  const slot = [
    [-0.055, 8.54, 0x191a1c],
    [-0.04, 8.51, 0x41444a],
    [-0.014, 8.51, 0x716958],
    [-0.012, 8.53, 0xfbe6c4],
    [0.012, 8.53, 0xffefd0],
    [0.014, 8.51, 0x7a6755],
    [0.039, 8.51, 0x433932],
    [0.056, 8.54, 0x191a1c],
  ]
  steel.sheet(slot.length - 1, 4, (u, v, i, j, put) => {
    const [x, r, col] = slot[i]
    put(polar(arc * 0.5 + x / r, 0.27 + 5.15 * v, r), col, [0.2, 0.7, 0.93, 0.67, 0.19][j])
  })
  ring([
    [9.3, 5.57, 0x46392d],
    [9.2, 5.77, 0xdfc699],
    [9.17, 5.8, 0xffe6b4],
    [9.0, 5.8, 0xfee3b1],
    [9.0, 5.75, 0x7c6240],
    [8.86, 5.75, 0x171717],
    [8.85, 5.88, 0x191d24],
    [8.79, 5.895, 0x9f8b70],
    [8.79, 5.914, 0x3d362f],
    [8.78, 6.46, 0x080b11],
  ])
  // Radial beams and a stepped ceiling, terminating at a luminous oculus.
  ring([
    [8.83, 6.45, 0x20262d],
    [8.22, 6.45, 0x161e29],
    [6.22, 6.45, 0x0a0d16],
    [3.6, 6.45, 0x111c28],
    [3.17, 6.45, 0x667884],
    [3.14, 6.453, 0x25333e],
  ])
  for (let i = 0; i < 10; i++) {
    const a = ((i - 4.5) * arc) / 10
    const beam = [
      [-0.025, 6.45, 0x090e13],
      [-0.025, 6.17, 0x313543],
      [-0.021, 6.155, 0x46515d],
      [0.021, 6.155, 0x181e28],
      [0.025, 6.17, 0x232634],
      [0.025, 6.45, 0x06090e],
    ]
    steel.sheet(beam.length - 1, 3, (u, v, col, j, put) => {
      const [x, y, tone] = beam[col],
        r = 3.16 + 5.67 * v
      put(polar(a + x / r, y, r), tone, 0.33 + 1.8 * lobe(v / 0.2) + 0.65 * lobe((1 - v) / 0.24))
    })
  }
  ring([
    [8.59, 6.19, 0x111620],
    [8.59, 6.11, 0x9f8561],
    [8.57, 6.1, 0xfae4b8],
    [8.5, 6.1, 0xffebc1],
    [8.49, 6.11, 0x876e50],
    [8.49, 6.2, 0x151920],
  ])
  ring([
    [3.32, 6.46, 0x42505b],
    [3.32, 6.03, 0x272933],
    [3.24, 5.99, 0x56606b],
    [3.22, 5.98, 0x997f5a],
    [3.18, 5.98, 0xffe8bf],
    [3.17, 6.04, 0xc9a874],
    [3.17, 6.16, 0x675a46],
    [3.14, 6.17, 0xe3c79c],
    [3.08, 6.17, 0x534a3c],
    [3.08, 6.62, 0x758395],
    [3.06, 6.67, 0xf8f9ff],
    [2.9, 6.67, 0xa3b6c0],
    [2.89, 6.85, 0x667888],
    [2.89, 7.08, 0xd8f0fe],
    [2.83, 7.1, 0x637184],
    [2.82, 7.1, 0xa7c5de],
    [2.8, 7.16, 0xc4e2f6],
    [1.2, 7.25, 0xefefdc],
    [0.03, 7.27, 0xe2ebf2],
    [0, 7.27, 0xfffcf3],
  ])
  steel.sheet(1, 1, (u, v, i, j, put) => put(polar(arc * 0.5 + (u - 0.5) * 0.006, 7.096, v * 2.84), 0x647183))
  ring([
    [1.07, 7.12, 0x7490a0],
    [1.064, 7.12, 0x3f617c],
  ])
}

// A dark brushed nickel drum on a recessed bronze foot. Preserve the thin
// reflective lip over the illuminated gasket at the edge of the top stone.
function furniture(metal, small) {
  function lathe(rows, count = small ? 44 : 64, x = 0, z = -6) {
    metal.sheet(count, rows.length - 1, (u, v, i, j, put) => {
      const [r, y, col, type] = rows[j],
        a = (u - 0.5) * tau
      const shine =
        0.23 +
        0.39 * lobe(a / 1.27) +
        0.65 * lobe((a + 0.75) / 0.35) +
        0.38 * lobe((a - 1.16) / 0.34) +
        0.29 * lobe((Math.abs(a) - 2.8) / 0.39)
      const glint =
        0.28 + 0.26 * cos(a * 6.0 - 0.56) ** 4 + 1.6 * lobe((a + 0.45) / 0.21) + 1.12 * lobe((a - 1.1) / 0.27)
      const p = [x + r * sin(a), y, z + r * cos(a)]
      put(p, col, type === 'rim' ? glint : type === 'body' ? shine : 1, p[0] * 1.7, (p[1] + p[2]) * 1.7)
    })
  }
  lathe([
    [0.599, 0, 0x050609],
    [0.599, 0.057, 0x30221b],
    [0.607, 0.063, 0xc88d53],
    [0.61, 0.09, 0xffdfad],
    [0.614, 0.091, 0x6e4d2c],
    [0.686, 0.114, 0x281f16],
    [0.699, 0.128, 0xbc975c, 'rim'],
    [0.699, 0.15, 0x6a5a44, 'rim'],
    [0.692, 0.16, 0x181a1e],
    [0.674, 0.162, 0x14181d],
    [0.674, 0.194, 0x0c1119],
    [0.68, 0.202, 0x37424c, 'body'],
    [0.68, 0.246, 0x252c39, 'body'],
    [0.68, 0.52, 0x303e4c, 'body'],
    [0.68, 0.8, 0x222f3a, 'body'],
    [0.68, 0.852, 0x141c25, 'body'],
    [0.675, 0.861, 0x51402c, 'rim'],
    [0.671, 0.866, 0xba9f78, 'rim'],
    [0.67, 0.876, 0x282527],
    [0.658, 0.879, 0x0b0b0c],
    [0.658, 0.903, 0x10171f],
    [0.696, 0.924, 0x04090c],
    [0.721, 0.928, 0x5d523f, 'rim'],
    [0.728, 0.937, 0xc4a779, 'rim'],
    [0.728, 0.954, 0x8c704d, 'rim'],
    [0.728, 0.963, 0x2c2b2a],
    [0.718, 0.965, 0x242722],
    [0.717, 0.982, 0xe0e4e4],
    [0.725, 0.988, 0x272d33],
    [0.73, 0.991, 0x252d3a, 'body'],
    [0.73, 1.032, 0x4b5765, 'body'],
    [0.722, 1.046, 0xa8b1b5, 'rim'],
    [0.713, 1.05, 0x7a8290],
    [0.688, 1.05, 0x465462],
    [0.682, 1.05, 0x2a3540],
    [0.677, 1.05, 0x89959a],
    [0.671, 1.05, 0x464f59],
    [0.57, 1.05, 0x4d5c6a],
    [0.44, 1.05, 0x42515c],
    [0.25, 1.05, 0x24303e],
    [0, 1.05, 0x141d29],
  ])
  // Suspended track and soft white diffuser above the exhibit. The open
  // centre keeps the upper recess and the radial ceiling beams visible.
  lathe(
    [
      [0.683, 6.17, 0x181d26],
      [0.683, 6.088, 0x1e2329, 'rim'],
      [0.674, 6.079, 0xad926a, 'rim'],
      [0.653, 6.078, 0x37332f],
      [0.644, 6.084, 0xe2d0af],
      [0.58, 6.084, 0xfff8eb],
      [0.58, 6.08, 0xb1aca4],
      [0.556, 6.08, 0x15191e],
      [0.55, 6.095, 0x393533],
      [0.55, 6.17, 0x1b2329],
    ],
    small ? 28 : 40,
  )
}

function inscriptions() {
  const marks = surface()
  for (let sector = 0; sector < 12; sector++) {
    const a = sector * arc,
      ca = cos(a),
      sa = sin(a)
    function glyph(x, y, z, u, v, col, put) {
      const s = ((sector % 4) + u) / 4,
        t = 1 - (Math.floor(sector / 4) + 1 - v) / 3
      put([ca * x - sa * z, y, sa * x + ca * z], col, 1, s, t)
    }
    marks.sheet(12, 1, (u, v, i, j, put) => {
      const phi = (u - 0.5) * 0.6
      glyph(0.6808 * sin(phi), 0.49 + (v - 0.5) * 0.395, -6 + 0.6808 * cos(phi), u, v, 0xeed1a0, put)
    })
    marks.sheet(1, 1, (u, v, i, j, put) =>
      glyph((u - 0.5) * 0.72, 3.37 + (v - 0.5) * 0.72, -8.883, u, v, 0x9db3c3, put),
    )
  }
  return marks.geometry()
}

export function architecture(scene, renderer, english) {
  const small = (renderer.domElement.clientWidth || innerWidth) < 670
  const group = new T.Group()
  group.name = 'Rotunda'
  const grain = grit(),
    back = plaster(),
    labels = numbers(english)
  labels.anisotropy = back.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
  const steel = surface(),
    stone = surface()
  shell(steel, stone)
  furniture(steel, small)
  function repeat(shape, map) {
    const material = new T.MeshBasicMaterial({ vertexColors: true, map, side: T.DoubleSide, toneMapped: false })
    const instances = new T.InstancedMesh(shape.geometry(), material, 12)
    for (let i = 0; i < 12; i++) instances.setMatrixAt(i, new T.Matrix4().makeRotationY(-i * arc))
    group.add(instances)
  }
  repeat(steel, grain)
  repeat(stone, back)
  const floor = new T.Mesh(new T.CircleGeometry(9.58, 144).rotateX(-pi / 2), terrazzo(grain))
  floor.renderOrder = 1
  group.add(floor)
  // Keep the brass number on each plinth. Fade the higher wayfinding marks
  // just before the top of a close-up would crop the lettering.
  const labelMat = new T.ShaderMaterial({
    uniforms: { atlas: { value: labels } },
    transparent: true,
    vertexColors: true,
    side: T.DoubleSide,
    toneMapped: false,
    depthWrite: false,
    vertexShader: `
      varying vec2 st;
      varying vec4 ink;
      void main() {
        vec4 p = modelMatrix * vec4(position,1.);
        float d = length(p.xz-cameraPosition.xz);
        ink = vec4(color,position.y>2. ? smoothstep(5.6,7.4,d) : 1.);
        st = uv;
        gl_Position = projectionMatrix*viewMatrix*p;
      }
    `,
    fragmentShader: `
      uniform sampler2D atlas;
      varying vec2 st;
      varying vec4 ink;
      void main() {
        gl_FragColor = vec4(ink.rgb,ink.a*texture2D(atlas,st).a);
        #include <colorspace_fragment>
      }
    `,
  })
  labelMat.forceSinglePass = true
  group.add(new T.Mesh(inscriptions(), labelMat))
  scene.add(group)
  return () => {
    group.removeFromParent()
    for (const mesh of group.children) {
      mesh.geometry.dispose()
      mesh.material.dispose()
      if (mesh.isInstancedMesh) mesh.dispose()
    }
    grain.dispose()
    back.dispose()
    labels.dispose()
    group.clear()
  }
}
