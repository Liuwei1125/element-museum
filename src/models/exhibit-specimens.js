// Optional alternate specimens in the photograph archive. The historic
// research object and the main teaching apparatus can coexist side by side.
import * as T from 'three'
import {
  sin,
  cos,
  PI,
  TAU,
  lathe,
  tube,
  wave,
  paint,
  halo,
  group,
  glass,
  mesh,
  box,
  hoop,
  disk,
  cyl,
  ring,
  pure,
} from './exhibit-tools.js'
import { field, fb, rn, brushed, patterned, oxidized, absorb } from './exhibit-finish.js'
import { ampoule } from './exhibit-plasma.js'
import { machine } from './exhibit-machines.js'

export const supportsNative = (z) =>
  [1, 2, 7, 9, 10, 18, 36, 54, 95, 96, 97, 98, 99, 100, 102, 104, 112, 113, 115, 117].includes(z)

// Machine relief in polar coordinates; a true front, edge and back.
export function relief(g, mat, r, face, edge, depth = 0.13, N = 184, M = 78) {
  const profile = [
    [0.0001, -depth],
    [0.919 * r, -depth],
    [r, -depth * 0.9],
    [r, -depth * 0.64],
  ]
  for (let i = M; i >= 0; i--) profile.push([Math.max(0.0001, (r * i) / M), 0])
  const geo = new T.LatheGeometry(
    profile.map(([x, y]) => new T.Vector2(x, y)),
    N,
  )
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      k = i % profile.length,
      t = Math.atan2(x, z)
    const rad = Math.hypot(x, z) / r,
      dist = edge(t, rad, x, z)
    const y = face(x, -z, rad, t)
    p.setXYZ(i, x * dist, k >= 4 ? y : p.getY(i) + y * [0, 0, 0.09, 0.28][k], z * dist)
  }
  geo.computeVertexNormals()
  const obj = mesh(g, geo, mat)
  obj.rotation.x = PI * 0.5
  return obj
}
function vial(z, L) {
  const { root: g, exhibit, blk, silver } = L
  const f = z === 9,
    bk = z === 117,
    es = z === 99
  const r = f ? 0.477 : bk ? 0.231 : es ? 0.394 : 0.36
  const wall = glass(0xd9e7fb, bk ? 0.31 : es ? 0.145 : 0.32)
  const profile = bk
    ? [
        [0, -1.46],
        [0.038, -1.46],
        [0.049, -1.445],
        [0.052, -1.391],
        [0.162, -0.625],
        [r, -0.164],
        [r, 1.107],
        [r - 0.028, 1.22],
        [r - 0.028, 1.38],
        [0.163, 1.4],
        [0.161, 1.083],
      ]
    : [
        ...wave(17, (t) => [Math.max(0.0001, r * sin((t * PI) / 2)), -1.28 + r - r * cos((t * PI) / 2)]),
        [r, 1.19],
        [r + 0.006, 1.238],
        [r + 0.014, 1.252],
        [r + 0.008, 1.277],
        [r - 0.015, 1.284],
        [r - 0.033, 1.262],
        [r - 0.031, 1.178],
        [r - 0.031, 1.138],
      ]
  lathe(g, wall, profile).renderOrder = 7
  if (bk) {
    for (let i = 0; i < 5; i++)
      ring(g, glass(0xfff2d7, 0.55), r - 0.012, 0.021, 0, 1.163 + 0.049 * i).renderOrder = 8
    cyl(g, glass(0xdec797, 0.47), 0.164, 0.031, 0, -0.556).renderOrder = 4
  }
  if (es) {
    const phosphor = patterned(
      paint(0x124fa2, 0.05, 0.27, { transparent: true, depthWrite: false, side: T.FrontSide }),
      '',
      `
     float y=exP.y;
     float p=exp(-pow(abs(y+1.01)*3.8,2.));
     float k=exp(-pow(abs(y+1.061)*22.,2.));
     float cloud=exF(exP.xy*9.4+exP.z*5.2);
     float wall=1.-abs(dot(normal,normalize(vViewPosition)));
     outgoingLight=vec3(.002,.012,.17)*exp(-abs(y+.98)*1.54)+vec3(.011,.446,.92)*(p*.84+wall*.3)*(cloud+.46)+vec3(.788,1.41,1.84)*k*cloud*cloud*5.9;
     diffuseColor.a=.12+.74*p+.16*wall;
   `,
    )
    lathe(
      g,
      phosphor,
      profile.slice(0, 19).map(([x, y]) => [x * 0.88, y * 0.963]),
    ).renderOrder = 4
    const random = rn(99)
    const granules = new T.InstancedMesh(new T.IcosahedronGeometry(0.017, 1), pure(0xcefbff, 0.84), 171)
    const o = new T.Object3D()
    for (let i = 0; i < granules.count; i++) {
      const t = random() * TAU,
        w = Math.sqrt(random()) * 0.279
      o.position.set(w * sin(t), -1.069 + 0.032 * random() + 0.013 * sin(t * 5), w * cos(t))
      o.scale.setScalar(0.32 + random() * 0.82)
      o.updateMatrix()
      granules.setMatrixAt(i, o.matrix)
    }
    g.add(granules)
    granules.renderOrder = 5
    const bright = halo(g, 0x1c85fe, 2.03, 0, -1.05, 0.18)
    g.rotation.x = 0.07
    return exhibit(
      '锿-253 · 石英管中的发光样品',
      '蓝白辉光是样品辐射产生的发光示意。图中亮区不代表金属固有颜色。',
      '降低曝光',
      (t, d) => {
        bright(0.56 - 0.33 * d)
        granules.material.opacity = 0.84 - 0.48 * d
        phosphor.opacity = 1 - d * 0.4
      },
    )
  }
  const y = f ? 0.332 : bk ? -1.367 : -0.841
  const R = bk ? 0.045 : r - 0.042
  const tint = f ? 0xc4a450 : bk ? 0x287666 : 0xacaa79
  const fill = paint(tint, 0.0, 0.106, { transparent: true, depthWrite: false, side: T.FrontSide })
  const rear = absorb(fill, R, y, tint, f ? 0.69 : 0.58, 0.97)
  const level = bk
    ? [
        [0.0001, -1.445],
        [0.029, -1.444],
        [0.039, -1.428],
      ]
    : wave(22, (t) => [Math.max(0.0001, R * sin((t * PI) / 2)), -1.23 + R - R * cos((t * PI) / 2)])
  const wallInside = lathe(g, fill, [
    ...level,
    [R, y],
    [R * 0.97, y - 0.008],
    [R * 0.863, y - 0.025],
    [0.0001, y - 0.032],
  ])
  wallInside.renderOrder = 4
  const rim = paint(f ? 0x674417 : bk ? 0x208473 : 0x515046, 0.22, 0.09, {
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
  })
  ring(g, rim, R - 0.007, bk ? 0.005 : 0.013, 0, y - 0.008).renderOrder = 5
  if (!bk) ring(g, glass(0xffeed7, 0.49), R - 0.029, 0.015, 0, y - 0.016).renderOrder = 6
  if (z === 96) {
    const sleeve = glass(0x8aa1c0, 0.17)
    cyl(g, sleeve, 0.577, 2.858, 0, -0.038).renderOrder = 8
    ring(g, sleeve, 0.541, 0.036, 0, -1.451).renderOrder = 8
  }
  g.rotation.set(f ? 0.128 : 0.116, 0, bk ? 0.301 : f ? 0.088 : -0.03)
  const title = f ? '氟 · 低温液体' : bk ? '合成鿬的锫溶液' : '锔-248 · 溶液'
  const note = f
    ? '低温下的金黄色液氟。气相观察池与此处的低温液态样品有不同的色深。'
    : bk
      ? '照片记录制备靶材前的样品。尖端放大显示少量锫溶液，未显示鿬原子。'
      : '石英容器底端可见少量浅色锔溶液。色调取自照片，无法确定其浓度。'
  return exhibit(title, note, '点亮背光', (t, d) => {
    rear.z = 0.66 + d * 0.72
    g.rotation.z = (bk ? 0.301 : f ? 0.088 : -0.03) + d * 0.056
  })
}
function particle(z, L) {
  const { root: g, exhibit, white, dark } = L
  if (z === 97) {
    // The optical micrograph is monochrome. Render a granular relief in
    // neutral grey. This is not an inference of the true specimen thickness.
    const random = rn(970),
      back = paint(0x242526, 0.21, 0.48)
    const h = (x, y) => 0.193 * Math.max(0, 1 - x * x - y * y * 2.3) + 0.024 * fb(x * 10, y * 10, 0.173)
    const material = oxidized(paint(0xcacbc9, 0.73, 0.36), 0.88, 1.73)
    const sliver = relief(
      g,
      material,
      1.07,
      (x, y) => h(x, y),
      (t, w, x, z) => 1 + 0.14 * fb(x * 3, z * 3, 4) + 0.04 * fb(x * 12, z * 12, 1),
      0.044,
      165,
      64,
    )
    sliver.scale.z = 0.61
    const grit = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), material, 763)
    const obj = new T.Object3D()
    for (let i = 0; i < grit.count; i++) {
      const a = random() * TAU,
        w = Math.sqrt(random()),
        x = w * cos(a),
        y = w * sin(a) * 0.58
      const f = 0.012 + 0.039 * random() ** 2
      obj.position.set(x, y, h(x, y / 0.61) - 0.012 + random() * 0.033)
      obj.rotation.set(random() * PI, random() * PI, random() * PI)
      obj.scale.set(f * 1.62, f * 0.86, f * 0.74)
      obj.updateMatrix()
      grit.setMatrixAt(i, obj.matrix)
    }
    g.add(grit)
    return exhibit(
      '锫 · 显微颗粒',
      '按黑白显微照片重建颗粒聚集的轮廓。厚度与灰度仅作示意，不能据此判断肉眼所见颜色。',
      '转动样品',
      (t, d) => {
        g.rotation.set(0.16 * d, 0.76 * d, -0.12 * d)
      },
    )
  }
  const isAm = z === 95
  const m = isAm
    ? oxidized(paint(0xebd9c5, 0.96, 0.211), 0.68, 1.1)
    : brushed(paint(0xf2dfad, 0.873, 0.274), 0.4, 0.91)
  const maxR = isAm ? 1.02 : 1.16
  const score = (x, y, u, t) => {
    const n = fb(x * 4.3, y * 4.3, 1.73),
      detail = fb(x * 19, y * 19, 2.58)
    if (!isAm)
      return (
        -0.264 * Math.exp(-u * u * 4) + 0.004 * n + u ** 6 * (0.029 * n + 0.016 * detail + 0.023 * sin(12 * t))
      )
    let f = 0.061 * n + 0.027 * detail + 0.025 * Math.cos(u * 24) * u ** 4
    for (const [m, b, w] of [
      [0.31, -0.447, 0.021],
      [-0.61, 0.58, 0.014],
      [-0.76, -0.324, 0.027],
      [0.425, 0.641, 0.012],
    ]) {
      const dx = x - m * y - b + 0.017 * n
      f -= 0.056 * Math.exp((-dx * dx) / (w * w)) * Math.max(0, 1 - u ** 4)
    }
    return f
  }
  const profile = (t, u, x, y) =>
    1 + u ** 4 * (0.031 * fb(11 * x, 11 * y, 5) + 0.012 * fb(33 * x, 33 * y, 1) + 0.019 * sin(11 * t))
  relief(g, m, maxR, score, profile, isAm ? 0.183 : 0.358)
  if (isAm) {
    disk(g, white, 1.081, 0.176, 0, -0.041, -0.246)
    hoop(g, dark, 1.023, 0.016, 0, 0, -0.111)
  }
  g.rotation.set(0.12, -0.16, 0.144)
  return exhibit(
    isAm ? '镅-241 · 源片封装' : '含镄的镱合金',
    isAm
      ? '按显微照片起伏重建源片封装层。明亮反光主要来自覆盖材料。'
      : '可见的是承载少量镄的镱基体。凹面深度为估计。',
    '侧看断面',
    (t, d) => {
      g.rotation.x = 0.12 + 0.826 * d
    },
  )
}
function wheel(L) {
  const { root: g, silver, dark, blk, exhibit } = L
  const carrier = group(g)
  const plate = brushed(paint(0xbab7b1, 0.91, 0.322), 0.137, 1.33)
  const count = 18
  function annulus(m, a, b, h, N = 128) {
    const shape = new T.Shape()
    shape.absarc(0, 0, b, 0, TAU, false)
    const hole = new T.Path()
    hole.absarc(0, 0, a, 0, TAU, true)
    shape.holes.push(hole)
    return mesh(
      carrier,
      new T.ExtrudeGeometry(shape, {
        depth: h,
        bevelEnabled: true,
        bevelSize: 0.002,
        bevelThickness: 0.0015,
        bevelSegments: 2,
        curveSegments: N / 2,
      }),
      m,
      0,
      0,
      -h / 2,
    )
  }
  annulus(silver, 0.146, 0.896, 0.037)
  annulus(plate, 0.189, 0.851, 0.047)
  annulus(silver, 1.117, 1.199, 0.042)
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2
    disk(carrier, dark, 0.029, 0.003, 0.202 * cos(a), 0.202 * sin(a), 0.025)
    disk(carrier, silver, 0.019, 0.009, 0.202 * cos(a), 0.202 * sin(a), 0.027)
  }
  const target = oxidized(paint(0x292429, 0.869, 0.367), 0.35)
  for (let i = 0; i < count; i++) {
    const f = (TAU * i) / count
    const k = group(carrier)
    k.rotation.z = f
    box(k, silver, 0.034, 0.285, 0.034, 0, 0.997, 0, 0.002)
    box(k, dark, 0.006, 0.042, 0.004, 0, 1.181, 0.023, 0.001)
    disk(k, blk, 0.009, 0.003, 0, 0.88, 0.024)
    if (i <= 9) {
      const t = mesh(k, new T.RingGeometry(0.903, 1.113, 18, 3, PI * 0.5 + 0.017, TAU / count - 0.034), target)
      t.material.side = T.DoubleSide
    }
  }
  g.rotation.set(0.697, -0.031, 0.043)
  return exhibit(
    '鿭 · 铋靶轮',
    '按理研展出的实物重建不锈钢色轮盘与周缘靶位。背面、槽位厚度和运行速度为示意。',
    '启动靶轮',
    (t, d) => {
      carrier.rotation.z = d * 1.3
    },
  )
}
export function photoSpecimen(z, L) {
  if ([98, 102, 112, 115].includes(z)) return machine(z, L)
  if (z === 104) {
    const diskMat = oxidized(paint(0xc8c6c9, 0.873, 0.338), 1.193, 1.477)
    const edge = (a, k, x, y) => 1 + k ** 4 * (0.038 * fb(2 * x, y * 3, 2) + 0.014 * fb(x * 12, y * 16, 1))
    const face = (x, y, k) =>
      0.132 * (1 - k * k) + 0.025 * fb(x * 11, y * 9, 3) + 0.009 * fb(x * 37, y * 52, 1) - 0.059 * k ** 8
    relief(L.root, diskMat, 1.049, face, edge, 0.21)
    L.root.rotation.set(-0.156, 0.109, 0.144)
    return L.exhibit(
      '锎-249 · 靶材圆片',
      '图中和模型中都是锎-249 靶材，未显示 104 号元素单质。按黑白照片推测表面起伏，背面和厚度为示意。',
      '转动圆片',
      (t, d) => (L.root.rotation.x = -0.156 - 0.59 * d),
    )
  }
  if (z === 113) return wheel(L)
  if ([95, 97, 100].includes(z)) return particle(z, L)
  if ([9, 96, 99, 117].includes(z)) return vial(z, L)
  return ampoule(z, L)
}
