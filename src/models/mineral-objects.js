import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mineralMetal, field } from './mineral-field.js'
const { sin, cos, PI, pow, abs } = Math,
  tau = PI * 2
function mesh(root, g, m, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(g, m)
  o.position.set(x, y, z)
  root.add(o)
  return o
}
function disk(root, m, r, h, x = 0, y = 0, z = 0) {
  return mesh(root, new T.CylinderGeometry(r, r, h, 128), m, x, y, z)
}
function ring(root, m, r, h, y = 0) {
  const o = mesh(root, new T.TorusGeometry(r, h, 8, 128), m, 0, y, 0)
  o.rotation.x = PI / 2
  return o
}
function box(root, m, w, h, d, b, x = 0, y = 0, z = 0) {
  return mesh(root, new RoundedBoxGeometry(w, h, d, 3, b), m, x, y, z)
}
function shell(root, m, points) {
  return mesh(
    root,
    new T.LatheGeometry(
      points.map((p) => new T.Vector2(...p)),
      128,
    ),
    m,
  )
}
// Polished fused silica: render the wall at grazing angles and suppress
// additive double-sided veiling on the contents. The interior gets its own rim.
export function silica(c = 0xd9f3f7, density = 0.11) {
  const m = new T.MeshPhysicalMaterial({
    color: c,
    transparent: true,
    opacity: density,
    roughness: 0.059,
    metalness: 0.03,
    depthWrite: false,
    side: T.DoubleSide,
    clearcoat: 0.77,
    clearcoatRoughness: 0.026,
    ior: 1.48,
    envMapIntensity: 1.48,
  })
  m.customProgramCacheKey = () => 'mineral-silica-v8'
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    float fresnel=pow(1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.),3.);
    vec3 spec=reflectedLight.directSpecular + reflectedLight.indirectSpecular;
    float ridge=max(max(spec.r,spec.g),spec.b);
    float gloss=smoothstep(.037,.47,ridge);
    float thickness=gl_FrontFacing ? 1. : .48;
    diffuseColor.a=clamp((diffuseColor.a*.37+.67*fresnel+.4*gloss)*thickness,0.,.91);
    outgoingLight+=spec*(.99+fresnel)+diffuseColor.rgb*.19*fresnel;
    #include <opaque_fragment>
   `,
    )
  }
  return m
}
export function blister(root, r, length, y = 0) {
  const g = silica(0xd4efef, 0.084)
  const vessel = new T.Group()
  vessel.position.y = y
  root.add(vessel)
  const p = []
  for (let i = 0; i <= 18; i++) {
    const a = ((i / 18) * PI) / 2
    p.push([r * sin(a), -length * 0.5 - r * cos(a) * 0.59])
  }
  for (let i = 0; i <= 18; i++) {
    const a = ((i / 18) * PI) / 2
    p.push([r * cos(a), length * 0.5 + r * sin(a) * 0.59])
  }
  for (let i = 0; i <= 18; i++) {
    const a = ((i / 18) * PI) / 2
    p.push([r * 0.917 * sin(a), length * 0.5 + r * cos(a) * 0.41])
  }
  for (let i = 0; i <= 18; i++) {
    const a = ((i / 18) * PI) / 2
    p.push([r * 0.917 * cos(a), -length * 0.5 - r * sin(a) * 0.41])
  }
  const wall = shell(vessel, g, p)
  wall.renderOrder = 3
  ring(vessel, g, r * 0.947, 0.008, -length * 0.5)
  ring(vessel, g, r * 0.947, 0.008, length * 0.5)
  return vessel
}

export function indiumCoil() {
  const root = new T.Group()
  const m = mineralMetal(0xa6a28d, 0.324, 0.892, 0.004, 0.734, 2, 0.31)
  const line = []
  for (let i = 0; i <= 480; i++) {
    const f = i / 480
    const a = tau * f * 5.19 + 0.83
    const t = f > 0.911 ? (f - 0.911) / 0.089 : 0
    const r = 0.226 + 0.976 * f + 0.012 * sin(2 * a) + 0.006 * cos(3.11 * a) - 0.14 * t
    line.push(
      new T.Vector3(r * cos(a), 0.021 * sin(a * 2.8) + 0.254 * t + 0.017 * cos(a * 5), 0.928 * r * sin(a)),
    )
  }
  const g = new T.TubeGeometry(new T.CatmullRomCurve3(line), 630, 0.071, 20)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const v = p.getY(i)
    p.setY(i, v + 0.0049 * field(p.getX(i) * 33, p.getZ(i) * 31, v * 28))
  }
  g.computeVertexNormals()
  mesh(root, g, m)
  for (let i of [0, 480]) {
    const point = line[i],
      n = line[i]
        .clone()
        .sub(line[i ? 479 : 1])
        .normalize()
    const face = disk(root, m, 0.071, 0.004)
    face.position.copy(point)
    face.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), n)
  }
  root.rotation.set(0.715, 0.33, -0.116)
  return { root, title: '盘绕的软铟丝', exposure: 0.619 }
}
function extrude(shape, thickness, m) {
  const g = new T.ExtrudeGeometry(shape, {
    depth: thickness,
    curveSegments: 46,
    bevelThickness: 0.006,
    bevelSize: 0.007,
    bevelSegments: 3,
  })
  return new T.Mesh(g, m)
}
function arc(radius, width, start, end) {
  const shape = new T.Shape()
  shape.absarc(0, 0, radius, start, end, false)
  shape.absarc(0, 0, radius - width, end, start, true)
  shape.closePath()
  return shape
}
export function neodymiumDrive() {
  const root = new T.Group()
  const coat = mineralMetal(0xbfbeb2, 0.246, 0.938, 0.003, 0.475, 1)
  const housing = mineralMetal(0xb8b9b1, 0.364, 0.881, 0.004, 0.815, 1, 0.2)
  const fasteners = mineralMetal(0x463b22, 0.291, 0.853, 0.004, 0.52)
  const edge = mineralMetal(0x54514c, 0.39, 0.87, 0.004, 0.875)
  for (let j = 0; j < 4; j++) {
    const c = new T.Group(),
      a = (j % 2 === 0 ? -0.108 : 0.101) + PI / 4
    c.position.set(j % 2 ? 1.218 : -1.218, j < 2 ? -0.188 : -1.61, 0)
    c.rotation.z = a - 0.77
    root.add(c)
    const yoke = arc(1.13, 0.597, 0.489, 2.652)
    for (let b of [-1, 1]) {
      const hole = new T.Path()
      hole.absarc(0.703 * b, 0.568, 0.087, 0, tau, true)
      yoke.holes.push(hole)
      const pin = disk(c, fasteners, 0.044, 0.048, 0.578 * b, 0.744, 0.103)
      pin.rotation.x = PI / 2
    }
    c.add(extrude(yoke, 0.073, housing))
    const magnet = extrude(arc(0.997, 0.328, 0.863, 2.279), 0.092, coat)
    magnet.position.z = 0.09
    c.add(magnet)
    for (let b of [-1, 1]) {
      const rib = box(c, housing, 0.169, 0.315, 0.145, 0.016, 0.857 * b, 0.619, 0.015)
      rib.rotation.z = -b * 0.579
      if (j !== 1) {
        const peg = disk(c, edge, 0.053, 0.103, 0.847 * b, 0.61, 0.092)
        peg.rotation.x = PI / 2
      }
    }
    if (j !== 1) {
      box(c, housing, 0.161, 0.288, 0.064, 0.011, 0, 1.121, 0.036)
      box(c, edge, 0.16, 0.073, 0.134, 0.009, 0, 1.237, 0.072)
    }
  }
  root.rotation.set(-0.401, 0.161, -0.028)
  return { root, title: '硬盘中的钕铁硼磁体' }
}
function markings() {
  const canvas = document.createElement('canvas')
  canvas.height = canvas.width = 1024
  const c = canvas.getContext('2d')
  c.translate(512, 512)
  c.fillStyle = '#19191c'
  c.fillRect(-512, -512, 1024, 1024)
  c.lineWidth = 1.8
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  for (let r of [286, 303, 402, 435, 451]) {
    c.beginPath()
    c.arc(0, 0, r, 0, tau)
    c.strokeStyle = '#716855'
    c.stroke()
  }
  for (let i = 0; i < 180; i++) {
    c.save()
    c.rotate((i * tau) / 180)
    c.fillStyle = i % 5 === 0 ? '#d8c9a2' : '#a39a87'
    c.fillRect(-1, -449, 2, i % 5 === 0 ? 44 : 29)
    if (i % 2 === 0) c.fillRect(-0.9, -303, 1.8, i % 10 === 0 ? 17 : 11)
    if (i % 20 === 0) {
      c.font = '59px Georgia, serif'
      c.fillStyle = '#be9859'
      c.fillText(String(i / 20), 0, -368)
    }
    if (i % 10 === 0 && i % 20 !== 0) {
      c.font = '26px Georgia, serif'
      c.fillStyle = '#e0d2ad'
      c.fillText('5', 0, -368)
    }
    c.restore()
  }
  let map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}
export function altimeter() {
  const root = new T.Group()
  const frame = mineralMetal(0xd0cebd, 0.337, 0.818, 0.0025, 0.581, 1, 0.38)
  const oxidized = mineralMetal(0x595850, 0.423, 0.695, 0.0054, 0.83)
  const brass = mineralMetal(0xd3ab66, 0.388, 0.71, 0.002, 0.39, 1, 0.18)
  const panel = new T.MeshStandardMaterial({ map: markings(), roughness: 0.62, metalness: 0.21 })
  disk(root, oxidized, 0.938, 0.438, 0, -0.186, 0)
  disk(root, frame, 1, 0.087, 0, 0.049, 0)
  const numbers = mesh(root, new T.CircleGeometry(0.968, 144), panel, 0, 0.097, 0)
  numbers.rotation.x = -PI / 2
  ring(root, frame, 0.965, 0.036, 0.102)
  disk(root, frame, 0.517, 0.047, 0, 0.119, 0)
  for (let i = 0; i < 6; i++) {
    const a = (tau * i) / 6
    const windowBar = box(root, frame, 0.527, 0.043, 0.071, 0.01, 0.744 * cos(a), 0.128, 0.744 * sin(a))
    windowBar.rotation.y = -a
    disk(root, oxidized, i % 3 ? 0.009 : 0.026, 0.024, 0.948 * cos(a), 0.155, 0.948 * sin(a))
    disk(root, oxidized, 0.008, 0.007, 0.488 * cos(a), 0.145, 0.488 * sin(a))
  }
  const visor = disk(root, silica(0xcbd3da, 0.073), 0.926, 0.014, 0, 0.153, 0)
  visor.renderOrder = 3
  box(root, brass, 0.365, 0.024, 0.742, 0.009, 0, 0.169, 0)
  for (let b of [-1, 1]) for (let j of [-1, 1]) disk(root, oxidized, 0.014, 0.013, 0.153 * b, 0.186, j * 0.337)
  for (let j = 0; j < 20; j++) box(root, oxidized, 0.249, 0.002, 0.002, 0.0007, 0, 0.182, j * 0.031 - 0.302)
  box(root, oxidized, 0.002, 0.003, 0.623, 0.0007, 0, 0.183, 0)
  ring(root, frame, 0.831, 0.016, -0.413)
  root.rotation.set(1.403, 0.039, -0.045)
  return { root, title: '带镭夜光刻度的高度表' }
}
export function poloniumSliver() {
  const root = new T.Group()
  const backing = mineralMetal(0x8c7457, 0.382, 0.783, 0.004, 0.637, 0, 0.8)
  const trace = mineralMetal(0x893b21, 0.683, 0.37, 0.006, 0.88, 2, 0.37)
  const frame = mineralMetal(0x7c745a, 0.297, 0.883, 0.006, 0.834)
  blister(root, 0.346, 2.5)
  box(root, backing, 0.461, 0.868, 0.047, 0.012, 0, -0.748, -0.134)
  box(root, trace, 0.314, 0.473, 0.006, 0.004, 0, -0.752, -0.106)
  for (let s of [-1, 1]) {
    box(root, frame, 0.461, 0.065, 0.038, 0.007, 0, -0.748 + 0.362 * s, -0.089)
    box(root, frame, 0.026, 0.78, 0.026, 0.005, 0.205 * s, -0.748, -0.103)
  }
  root.rotation.set(0.09, -0.341, -1.53)
  return { root, title: '玻璃管中的钋沉积片' }
}
export function sealedPowder(holmium = 0) {
  const root = new T.Group(),
    r = holmium ? 0.588 : 0.631
  const head = holmium ? 0.976 : 1.196,
    base = holmium ? -1.234 : -1.199
  const glass = silica(0xe6f1ec, 0.101)
  const bottle = shell(root, glass, [
    [0, base - 0.034],
    [0.91 * r, base - 0.034],
    [0.988 * r, base + 0.011],
    [r, base + 0.057],
    [r, head - 0.219],
    [r * 0.968, head - 0.157],
    [r * (holmium ? 0.821 : 0.969), head - 0.117],
    [r * (holmium ? 0.821 : 0.969), head],
    [r * 0.78, head],
    [r * 0.78, head - 0.128],
    [0.942 * r, head - 0.203],
    [0.947 * r, base + 0.105],
    [0.904 * r, base + 0.047],
    [0, base + 0.047],
  ])
  bottle.renderOrder = 3
  const cap = mineralMetal(0xd4d0bf, 0.519, 0.033, 0.00083, 0.294)
  disk(root, cap, r * 0.992, 0.293, 0, head + 0.092, 0)
  ring(root, cap, r * 0.989, 0.0132, head - 0.018)
  ring(root, glass, r * 0.951, 0.013, base + 0.042)
  const ridges = new T.InstancedMesh(new T.BoxGeometry(0.024, 0.229, 0.017), cap, 66)
  const o = new T.Object3D()
  for (let i = 0; i < ridges.count; i++) {
    const a = (tau * i) / ridges.count
    o.position.set(r * 0.991 * sin(a), head + 0.098, r * 0.991 * cos(a))
    o.rotation.y = a
    o.updateMatrix()
    ridges.setMatrixAt(i, o.matrix)
  }
  root.add(ridges)
  const powder = mineralMetal(holmium === 2 ? 0xe88086 : holmium ? 0xd9b560 : 0x471513, 0.956, 0.014, 0.016, 1)
  const heap = new T.CylinderGeometry(r * 0.891, r * 0.886, 0.891, 94, 22),
    p = heap.attributes.position
  const offset = base + 0.508
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const den = field(x * 16, y * 24, z * 21)
    if (holmium)
      p.setXYZ(
        i,
        x + 0.011 * den,
        y + 0.012 * den + 0.091 * (0.94 - x * 1.89) * Math.max(y, 0),
        z + 0.012 * den,
      )
    else {
      const height = 0.23 + 0.116 * cos(9 * x + y * 5) + 0.126 * sin(y * 4) + 0.135 * den
      p.setXYZ(i, x, y * 2.14, z < height ? z : height)
    }
  }
  heap.computeVertexNormals()
  const compact = mesh(root, heap, powder, 0, holmium ? offset : -0.112, 0)
  const grain = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), powder, 3110)
  const rand = (n) => {
    const a = sin(n * 52.398) * 39302.153
    return a - Math.floor(a)
  }
  for (let i = 0; i < grain.count; i++) {
    const a = rand(i + 812) * tau,
      d = r * 0.873 * Math.sqrt(rand(i + 13))
    const s = 0.004 + 0.026 * Math.pow(rand(i), 4)
    if (holmium) {
      o.position.set(d * cos(a), offset + 0.479 - 0.075 * d * cos(a) + s * rand(i * 2), d * sin(a))
    } else {
      const x = d * cos(a),
        y = 1.59 * d * sin(a)
      o.position.set(
        x,
        y - 0.115,
        Math.min(
          0.23 + 0.116 * cos(9 * x + y * 2.3) + 0.126 * sin(y * 1.9),
          Math.sqrt(Math.max(0, r * r * 0.79 - x * x)),
        ) +
          0.026 * rand(i),
      )
    }
    o.rotation.set(a * 4, a, 2 * a)
    o.scale.setScalar(s)
    o.updateMatrix()
    grain.setMatrixAt(i, o.matrix)
    grain.setColorAt(i, new T.Color().setScalar(0.31 + rand(i) * 0.79))
  }
  root.add(grain)
  if (holmium) {
    const paper = mineralMetal(0xf8f6ef, 0.716, 0.02, 0.0006, 0.086)
    const label = document.createElement('canvas')
    label.width = 1024
    label.height = 256
    const c = label.getContext('2d')
    c.fillStyle = '#dad8cf'
    c.fillRect(0, 0, 1024, 256)
    c.font = '69px Arial, sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#131313'
    c.fillText('Holmium(III)', 512, 85)
    c.fillText('oxide', 512, 167)
    paper.map = new T.CanvasTexture(label)
    paper.map.colorSpace = T.SRGBColorSpace
    paper.map.anisotropy = 4

    mesh(root, new T.CylinderGeometry(r + 0.004, r + 0.004, 0.472, 64, 1, true, -1.55, 3.1), paper, 0, 0.086, 0)
    root.rotation.set(0.09, 0, 0.004)
  } else root.rotation.set(0.166, 0.059, -1.589)
  return { root, title: holmium ? '两种灯光下的氧化钬' : '瓶装红磷' }
}
export function holmiumPair() {
  const root = new T.Group()
  for (let i = 0; i < 2; i++) {
    const sample = sealedPowder(i + 1).root
    sample.position.x = i ? 0.708 : -0.708
    root.add(sample)
  }
  return { root, title: '氧化钬 · 日光与荧光灯' }
}
