import * as T from 'three'
import {
  PI,
  TAU,
  cos,
  sin,
  group,
  mesh,
  paint,
  cyl,
  disk,
  hoop,
  ring,
  box,
  lathe,
  tube,
} from './exhibit-tools.js'
import { brushed } from './exhibit-finish.js'

// These reconstructions follow the visible, external surfaces only. Hidden
// geometry, connectors and the reverse are interpretive and not to scale.
function rivet(g, L, x, y, z, r = 0.034) {
  disk(g, L.dark, r * 1.24, 0.026, x, y, z, r * 1.24, 18)
  disk(g, L.silver, r, 0.028, x, y, z + 0.021, r, 6)
  disk(g, L.blk, r * 0.49, 0.009, x, y, z + 0.036, r * 0.49, 6)
}
function shield(L) {
  const { root: g, silver, dark, exhibit } = L
  const enamel = brushed(paint(0xabada7, 0.284, 0.689), 0.71)
  lathe(g, enamel, [
    [0, -1.049],
    [1.011, -1.049],
    [1.024, -1.021],
    [1.024, -0.422],
    [1.001, -0.39],
    [0.996, 0.397],
    [0.982, 0.549],
    [0.945, 0.711],
    [0.878, 0.863],
    [0.747, 1.023],
    [0.598, 1.163],
    [0.391, 1.253],
    [0.059, 1.282],
    [0, 1.282],
  ])
  cyl(g, dark, 0.962, 0.087, 0, -1.078)
  ring(g, silver, 0.993, 0.01, 0, -0.432)
  ring(g, silver, 0.999, 0.019, 0, -1.035)
  cyl(g, silver, 0.281, 0.108, 0, 1.278)
  hoop(g, dark, 0.149, 0.047, 0, 1.43)
  for (let i = 0; i < 4; i++) {
    const p = group(g)
    p.rotation.y = i * PI * 0.5 + 0.68
    box(p, dark, 0.166, 0.533, 0.156, 0, -1.285, 0.792)
    box(p, silver, 0.286, 0.043, 0.277, 0, -1.558, 0.797)
    box(p, enamel, 0.107, 0.456, 0.163, 0, 0.827, 0.831, 0.04)
    hoop(p, silver, 0.094, 0.037, 0, 1.078, 0.814).rotation.y = PI * 0.5
    tube(
      p,
      dark,
      [
        [0, 1.078, 0.814],
        [0.016, 1.243, 0.597],
        [0, 1.363, 0.192],
      ],
      0.022,
      22,
    )
  }
  g.rotation.set(0.105, -0.21, 0)
  return exhibit(
    '锎源 · 运输屏蔽容器',
    '依橡树岭档案照片重建吊装外壳与支脚。黑白照片的壳体颜色采用中性灰，内部锎源不可见。',
    '转动容器',
    (t, d) => (g.rotation.y = -0.21 + 0.61 * d),
  )
}
function chamber(L) {
  const { root: g, silver, dark, blk, exhibit } = L
  const oxide = brushed(paint(0xc7481d, 0.406, 0.341), 0.6)
  const jacket = brushed(paint(0x703725, 0.392, 0.448), 0.689)
  const c = group(g)
  c.rotation.x = PI * 0.5
  lathe(c, jacket, [
    [0.001, -0.631],
    [1.11, -0.633],
    [1.161, -0.626],
    [1.161, 0.47],
    [1.076, 0.47],
    [1.076, -0.57],
    [0.003, -0.57],
  ])
  lathe(c, paint(0x172233, 0.53, 0.492, { side: T.DoubleSide }), [
    [0.001, -0.558],
    [1.062, -0.579],
    [1.072, -0.552],
    [1.072, 0.464],
    [1.08, 0.479],
  ])
  for (let s of [-1, 1]) {
    lathe(c, oxide, [
      [1.061, 0.452],
      [1.23, 0.452],
      [1.239, 0.473],
      [1.239, 0.537],
      [1.231, 0.549],
      [1.067, 0.549],
      [1.061, 0.452],
    ]).position.y = s < 0 ? -1.12 : 0
    for (let j = 0; j < 52; j++) {
      const a = (TAU * j) / 52
      disk(g, blk, 0.018, 0.014, 1.151 * cos(a), 1.151 * sin(a), s < 0 ? -0.67 : 0.547, 0.019, 9)
    }
    box(g, oxide, 0.229, 0.456, 1.368, s * 0.649, -1.181, 0.033, 0.02)
    box(g, dark, 0.39, 0.091, 1.476, s * 0.65, -1.389, 0.055)
  }
  disk(g, silver, 0.147, 0.488, 0, 0, -0.361, 0.237)
  disk(g, dark, 0.111, 0.742, 0, 0, 0.165, 0.078)
  cyl(g, oxide, 0.145, 0.378, 0, 1.268)
  cyl(g, silver, 0.188, 0.083, 0, 1.491)
  for (let i = 0; i < 2; i++) hoop(g, oxide, 0.048, 0.019, (i ? 1 : -1) * 0.379, 1.224, 0.439)
  const cover = group(g, 0, 0, 0.666)
  const arc = new T.Shape()
  arc.absarc(0, 0, 1.212, PI, 2 * PI)
  arc.lineTo(0.297, 0)
  arc.absarc(0, 0, 0.297, 2 * PI, PI, true)
  arc.lineTo(-1.212, 0)
  mesh(
    cover,
    new T.ExtrudeGeometry(arc, {
      depth: 0.223,
      bevelSize: 0.014,
      bevelThickness: 0.014,
      bevelSegments: 3,
      curveSegments: 44,
    }),
    oxide,
  )
  disk(cover, silver, 0.222, 0.054, 0, 0, 0.136)
  rivet(cover, L, 0, 0, 0.168, 0.045)
  for (let j = 0; j < 27; j++) {
    const t = PI + 0.072 + ((PI - 0.144) * j) / 26
    disk(cover, j % 3 ? oxide : dark, 0.02, 0.033, 1.159 * cos(t), 1.159 * sin(t), 0.233, 0.023, 6)
  }
  g.rotation.set(0.129, 0.423, 0.036)
  return exhibit(
    'UNILAC · 加速器腔体',
    '按 GSI 展出的剖面重建半幅前盖、筒身和轴向组件。锘单质的外观无法由这张照片确定。',
    '侧看剖面',
    (t, d) => {
      g.rotation.y = 0.423 - 0.956 * d
    },
  )
}
function magnet(L) {
  const { root: g, silver, dark, blk, exhibit } = L
  const orange = brushed(paint(0xef6520, 0.346, 0.377), 0.76)
  const brass = brushed(paint(0xc58827, 0.491, 0.433), 0.53)
  const wire = brushed(paint(0x8f451d, 0.753, 0.419), 0.29)
  for (let i = 0; i < 4; i++) {
    const a = group(g)
    a.rotation.z = (PI * i) / 2
    box(a, orange, 1.286, 0.378, 1.836, 0, 0.736, 0, 0.05)
    box(a, orange, 0.526, 0.428, 1.41, 0, 0.532)
    box(a, wire, 0.881, 0.458, 0.224, 0, 0.577, 0.836, 0.103)
    box(a, blk, 0.487, 0.368, 0.247, 0, 0.541, 0.78, 0.041)
    box(a, dark, 0.331, 0.312, 1.862, 0, 0.442, 0, 0.036)
    for (let s of [-1, 1]) rivet(a, L, s * 0.515, 0.824, 0.916)
  }
  for (let s of [-1, 1]) {
    box(g, brass, 0.327, 0.475, 1.813, s * 0.892, 0.047)
    for (let i = 0; i < 15; i++) box(g, brass, 0.111, 0.434, 0.044, s * 1.066, 0.047, 0.108 * i - 0.763)
    for (let k of [-1, 1]) {
      box(g, dark, 0.223, 0.597, 0.236, 0.604 * s, -0.982, 0.682 * k)
      cyl(g, silver, 0.157, 0.152, 0.604 * s, -1.298, 0.682 * k)
      cyl(g, dark, 0.194, 0.071, 0.604 * s, -1.402, 0.682 * k)
    }
  }
  box(g, blk, 1.789, 0.212, 1.866, 0, -0.861)
  g.rotation.set(0.047, 0.532, 0)
  return exhibit(
    'GSI · 四极磁铁',
    '重离子束聚焦设备的外观示意。四个极头围绕束路，橙色来自机壳涂层。模型还原近景，背景灯光和树木未陈列。',
    '观察极头',
    (t, d) => (g.rotation.y = 0.532 - 0.541 * d),
  )
}
function mass(L) {
  const { root: g, dark, silver, blk, brass, exhibit } = L
  const lilac = brushed(paint(0x543c81, 0.213, 0.348), 0.71)
  const alum = brushed(paint(0xc9c4be, 0.842, 0.319), 0.713)
  const signal = brushed(paint(0xffcc3a, 0.318, 0.412), 0.31)
  const cord = paint(0xaaa9b9, 0.253, 0.427)
  box(g, blk, 2.387, 0.171, 2.684, 0.182, -0.914, -0.306)
  box(g, silver, 2.067, 0.138, 1.942, 0.126, -0.765, 0.152)
  box(g, lilac, 2.319, 1.831, 0.583, 0.221, 0.066, -1.266, 0.027)
  box(g, blk, 1.82, 1.427, 0.153, 0.221, 0.086, -0.936)
  box(g, alum, 1.491, 1.493, 1.48, -0.186, 0.049, 0.069, 0.019)
  box(g, silver, 1.566, 0.137, 1.512, -0.186, 0.867, 0.057)
  box(g, silver, 1.492, 1.49, 0.094, -0.186, 0.046, 0.849)
  for (let j of [-1, 1])
    for (let i = 0; i < 4; i++) {
      rivet(g, L, -0.186 + 0.655 * j, 0.693 - 0.436 * i, 0.915, 0.039)
      rivet(g, L, 0.463 - 0.436 * i, 0.046 + 0.646 * j, 0.914, 0.039)
      if (i === 0) continue
      rivet(g, L, -0.186 + 0.498 * j, 0.626 - 0.109 * i, 0.912, 0.032)
    }
  const hatch = group(g, -0.314, 0.053, 0.958)
  hatch.rotation.z = -0.811
  box(hatch, silver, 0.889, 0.723, 0.207)
  for (let i of [-1, 1]) box(hatch, alum, 0.143, 0.724, 0.281, i * 0.39, 0, 0.136)
  box(hatch, dark, 0.61, 0.642, 0.107, 0, 0, 0.131)
  for (let i = 0; i < 4; i++) {
    const y = 0.063 - i * 0.217
    box(g, silver, 0.512, 0.209, 0.722, 0.859, y, 0.702, 0.018)
    box(g, signal, 0.506, 0.203, 0.037, 0.859, y, 1.079, 0.014)
    rivet(g, L, 0.675, y, 1.099, 0.018)
    rivet(g, L, 1.042, y, 1.099, 0.018)
    disk(g, blk, 0.058, 0.107, 0.859, y, 1.124)
    const a = 0.18 - 0.094 * i
    disk(g, dark, 0.046, 0.095, 0.297, a - 0.342, 0.939)
    tube(
      g,
      cord,
      [
        [0.297, a - 0.342, 0.977],
        [0.304, a - 0.371, 1.139],
        [0.377, a - 0.532, 1.289],
        [0.632, a - 0.574, 1.386],
        [0.797, y - 0.189, 1.353],
        [0.859, y, 1.166],
      ],
      0.021,
      51,
    )
  }
  for (let [x, z] of [
    [-0.487, 0.013],
    [0.16, 0.217],
  ]) {
    cyl(g, dark, 0.194, 0.092, x, 0.983, z)
    cyl(g, silver, 0.138, 0.19, x, 1.071, z)
    cyl(g, brass, 0.071, 0.111, x, 1.188, z)
  }
  box(g, paint(0x334d77, 0.34, 0.267), 0.314, 0.22, 0.249, -0.482, 1.278, 0.01, 0.021)
  tube(
    g,
    blk,
    [
      [-0.391, 1.271, 0.012],
      [-0.251, 1.287, -0.061],
      [0.193, 1.175, -0.239],
      [0.431, 0.946, -0.449],
    ],
    0.027,
    54,
  )
  g.rotation.set(0.181, -0.511, 0.028)
  return exhibit(
    '镆 · FIONA 仪器外观',
    '按伯克利团队的设备照片表现银色腔体、斜前盖和带线缆的黄色接口。挂件与背面是外观补全。',
    '查看线缆',
    (t, d) => (g.rotation.y = -0.511 + 0.711 * d),
  )
}
export function machine(z, L) {
  return { 98: shield, 102: chamber, 112: magnet, 115: mass }[z](L)
}
