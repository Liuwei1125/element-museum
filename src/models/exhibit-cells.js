import * as T from 'three'
import {
  PI,
  cos,
  sin,
  TAU,
  V,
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
  glass,
  tag,
  halo,
} from './exhibit-tools.js'
import { fb, rn, brushed, patterned, oxidized } from './exhibit-finish.js'
import { graduated } from './exhibit-cold.js'

export function targetPlate(L) {
  const { root: g, silver, dark, exhibit } = L
  const outline = [
    [-1.434, 0.362],
    [-1.178, 0.615],
    [1.162, 0.615],
    [1.427, 0.382],
    [1.427, -0.369],
    [1.191, -0.598],
    [-1.171, -0.598],
    [-1.434, -0.364],
  ]
  const shape = new T.Shape(outline.map((p) => new T.Vector2(...p)))
  const holes = [
    [-1.291, 0],
    [1.289, 0.015],
  ]
  for (let i of [-1, 1]) for (let x of [-0.841, 0.015, 0.832]) holes.push([x, 0.498 * i])
  for (let [x, y] of holes) {
    const hole = new T.Path()
    hole.absarc(x, y, 0.079, 0, TAU)
    shape.holes.push(hole)
    hoop(g, silver, 0.091, 0.013, x, y, 0.074)
  }
  const frame = mesh(
    g,
    new T.ExtrudeGeometry(shape, {
      depth: 0.111,
      bevelEnabled: true,
      bevelSize: 0.011,
      bevelThickness: 0.012,
      bevelSegments: 3,
      curveSegments: 18,
    }),
    silver,
    0,
    0,
    -0.052,
  )
  const layer = patterned(
    paint(0x866f5e, 0.65, 0.372),
    `
   vec2 p=exP.xz;
   float warp=.03*exF(p*6.5)-.01;
   float thk=length((p-vec2(-.056,-.126))*vec2(.99,1.23))+warp;
   float outer=1.-smoothstep(.602,.81,thk);
   float center=1.-smoothstep(.268,.379,thk);
   diffuseColor.rgb=mix(vec3(.144,.104,.078),vec3(.038,.043,.062),outer);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.011,.011,.033),center);
   roughnessFactor=.32+.14*outer;
   metalnessFactor=.47+.23*center;
 `,
  )
  const patch = disk(g, layer, 0.984, 0.007, 0, 0, 0.076)
  patch.scale.z = 0.274
  const signal = pure(0xffad49, 0.77)
  const route = tube(
    g,
    signal,
    [
      [-1.091, 0.44, 0.964],
      [-0.095, 0.069, 0.087],
    ],
    0.011,
    32,
  )
  const spot = halo(g, 0xff883b, 0.855, -0.095, 0.069, 0.088)
  g.rotation.set(0.175, -0.172, 0.03)
  return exhibit(
    '砹的制备 · 铋靶',
    '参考含砹-211 的靶件照片，椭圆深色区域表现照射后的铋靶。光迹标出束流方向，微量砹无法用肉眼分辨。',
    '显示束流',
    (t, d) => {
      signal.opacity = d * 0.853
      spot(d * (0.74 + 0.14 * sin(t * 4.8)))
    },
  )
}
export function actinium(L) {
  const { root: g, exhibit, silver, dark, gold, blk } = L
  const sleeve = group(g)
  lathe(sleeve, dark, [
    [0, -1.396],
    [0.629, -1.396],
    [0.693, -1.359],
    [0.701, -1.329],
    [0.701, -0.584],
    [0.664, -0.531],
    [0.549, -0.531],
    [0.549, -1.26],
    [0.006, -1.26],
  ])
  for (let i = 0; i < 4; i++) ring(sleeve, silver, 0.7, 0.009, 0, -1.281 + i * 0.049)
  tag(sleeve, 'Ac-225', 0.678, 0.176, 0, -0.847, 0.706)
  ring(sleeve, gold, 0.681, 0.013, 0, -0.569)
  const vial = group(g, 0, 0.13)
  lathe(vial, glass(0xeacaad, 0.28), [
    [0.001, -1.201],
    [0.352, -1.197],
    [0.423, -1.181],
    [0.457, -1.137],
    [0.462, -1.096],
    [0.462, 0.632],
    [0.436, 0.677],
    [0.336, 0.738],
    [0.33, 0.834],
    [0.002, 0.834],
  ]).renderOrder = 6
  const medium = glass(0xecdbbb, 0.23)
  medium.emissive.set(0x623110)
  cyl(vial, medium, 0.426, 1.628, 0, -0.228).renderOrder = 3
  graduated(vial, 0.467, 0.108, ['2.5', '2.0', '1.5', '1.0'], 0.164, 0.191, '#e9dab8')
  cyl(vial, blk, 0.511, 0.482, 0, 0.983)
  for (let i = 0; i < 47; i++) {
    const a = (TAU * i) / 47
    box(vial, blk, 0.02, 0.416, 0.017, 0.511 * cos(a), 0.993, 0.511 * sin(a), 0.003).rotation.y = -a
  }
  ring(vial, dark, 0.505, 0.012, 0, 1.192)
  const cone = glass(0xb7d7ff, 0.59)
  cone.emissive.set(0x7fafff)
  lathe(vial, cone, [
    [0.001, -1.063],
    [0.091, -0.976],
    [0.271, -0.724],
    [0.399, -0.509],
    [0.405, -0.449],
    [0.016, -0.47],
  ]).renderOrder = 4
  ring(vial, glass(0xafd3fc, 0.62), 0.412, 0.018, 0, -1.114).renderOrder = 6
  const site = halo(vial, 0x477aff, 1.069, 0, -0.86, 0.108)
  g.rotation.set(0.112, -0.181, 0.04)
  return exhibit(
    '锕的医用同位素',
    '含锕-225 样瓶和外层屏蔽罐的分解示意。瓶尖蓝光表现照片记录的空气电离发光，不代表金属颜色。',
    '展开剖视',
    (t, d) => {
      g.scale.setScalar(1 - d * 0.222)
      sleeve.position.y = -d * 0.441
      vial.position.y = 0.13 + 0.521 * d
      site(0.145 + 0.627 * d)
      cone.emissiveIntensity = 0.418 + 0.862 * d
    },
  )
}
export function coils(g, L) {
  const { silver, blk } = L
  const copper = brushed(paint(0xbc5e32, 0.798, 0.345), 0.31)
  for (let s of [-1, 1]) {
    const h = group(g, 0, 0, s * 0.374)
    hoop(h, copper, 1.091, 0.147)
    for (let i = 0; i < 9; i++) hoop(h, copper, 1.217, 0.013, 0, 0, (i - 4) * 0.021)
    for (let i = 0; i < 4; i++) {
      const a = group(h)
      a.rotation.z = (i * PI) / 2 + PI / 4
      box(a, blk, 0.139, 0.344, 0.353, 0, 1.091, 0, 0.034)
      disk(a, silver, 0.039, 0.026, 0, 1.147, s * 0.179)
    }
  }
  tube(
    g,
    copper,
    [
      [-1.121, -0.465, 0.421],
      [-1.288, -0.611, 0.218],
      [-1.29, -0.564, -0.231],
      [-1.13, -0.429, -0.344],
    ],
    0.039,
    38,
  )
}
