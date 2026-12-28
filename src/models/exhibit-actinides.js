import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  PI,
  cos,
  sin,
  TAU,
  group,
  mesh,
  paint,
  lathe,
  glass,
  tube,
  ring,
  hoop,
  cyl,
  halo,
  wave,
  disk,
} from './exhibit-tools.js'
import { fb, rn, patterned, oxidized, absorb } from './exhibit-finish.js'

// Old photograph of a corrosion-speckled strip in a fire-sealed ampoule.
export function thorium(L) {
  const { root: g, exhibit } = L
  const gray = oxidized(paint(0xc6c5c2, 0.73, 0.48), 0.97, 1.572)
  const slab = new RoundedBoxGeometry(0.366, 1.061, 0.106, 13, 0.016)
  const p = slab.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const f = 0.0027 * fb(x * 51, y * 57, z * 7) + 0.0018 * fb(x * 95, y * 113, z * 19)
    p.setXYZ(i, x + f, y + f, z + f + 0.005 * fb(x * 13, y * 9, z * 3))
  }
  slab.computeVertexNormals()
  const piece = mesh(g, slab, gray, -0.11, -0.622, 0.054)
  piece.rotation.y = -0.41
  const radius = 0.359
  const capsule = glass(0xe2ebf1, 0.298)
  lathe(g, capsule, [
    ...wave(18, (t) => [Math.max(0.0001, radius * sin(t * PI * 0.5)), -1.195 - radius * cos(t * PI * 0.5)]),
    [radius, 1.017],
    [0.34, 1.092],
    [0.276, 1.16],
    [0.131, 1.337],
    [0.045, 1.478],
    [0.028, 1.523],
    [0.006, 1.538],
  ]).renderOrder = 4
  tube(
    g,
    capsule,
    [
      [0, 1.487, 0],
      [0.009, 1.533, 0],
      [0.073, 1.569, 0],
    ],
    0.029,
    12,
  ).renderOrder = 5
  // Lettering is re-typeset, without copying a sample mass or a specimen number.
  const paper = paint(0xc0ab8a, 0.065, 0.869, { side: T.DoubleSide })
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas')
    c.width = 1536
    c.height = 218
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#d3b987'
    ctx.fillRect(0, 0, c.width, c.height)
    const random = rn(90)
    for (let j = 0; j < 15938; j++) {
      ctx.fillStyle = random() < 0.5 ? '#74321720' : '#efebc52b'
      ctx.fillRect(random() * 1536, random() * 218, random() * 16, random() * 2.3)
    }
    ctx.fillStyle = '#3e2f24'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'italic 88px serif'
    ctx.fillText('Thorium', 770, 121)
    for (let y of [17, 29, 187, 199]) ctx.fillRect(0, y, 1536, 4)
    paper.map = new T.CanvasTexture(c)
    paper.map.colorSpace = T.SRGBColorSpace
    paper.color.setScalar(1)
  }
  mesh(g, new T.CylinderGeometry(0.365, 0.365, 0.315, 104, 1, true, PI), paper, 0, 0.187).rotation.x = 0.036
  g.rotation.set(0.12, 0.027, 1.193)
  return exhibit(
    '钍金属片',
    '安瓿中封存银灰色钍片。转动观察腐蚀斑点、磨损边缘和不均匀的表面反光。',
    '观察失光',
    (t, d) => {
      gray.color.set(0xd2d0cc).lerp(new T.Color(0x454543), d)
      gray.metalness = 0.74 - d * 0.46
      gray.roughness = 0.43 + 0.31 * d
    },
  )
}
export function uranium(L) {
  const { root: g, exhibit } = L
  const alloy = oxidized(paint(0x9c9ea1, 0.78, 0.429), 0.903, 1.5)
  const profile = [
    [0.0001, -0.856],
    [0.923, -0.856],
    [0.973, -0.827],
  ]
  for (let i = 0; i < 44; i++) profile.push([0.991, -0.791 + 0.036 * i])
  for (let j = 0; j <= 80; j++) profile.push([Math.max(0.0001, 0.982 * (1 - j / 80)), 0.792])
  const geo = new T.LatheGeometry(
    profile.map(([x, y]) => new T.Vector2(x, y)),
    187,
  )
  const pos = geo.attributes.position
  const random = rn(92)
  const pits = Array.from({ length: 13 }, (_, j) => [
    (random() - 0.5) * (j < 4 ? 0.44 : 1.55),
    (random() - 0.5) * (j < 4 ? 0.44 : 1.06),
    0.017 + random() * 0.032,
  ])
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i),
      r = Math.hypot(x, z)
    const rough = 0.016 * fb(4 * x, 5 * y, 4 * z) + 0.008 * fb(27 * x, 31 * y, 27 * z)
    const q = 1 + rough * r ** 4
    let h = rough * 0.59
    if (y > 0.756) {
      const mottled = fb(x * 11, y, z * 12)
      h += 0.031 * mottled + 0.014 * fb(x * 36, 5, z * 32) + 0.13 * Math.max(0, mottled - 0.25) ** 1.7
      h -= 0.032 * r ** 12
      for (const [a, b, k] of pits) h -= 0.087 * T.MathUtils.smoothstep(k - Math.hypot(x - a, z - b), 0, 0.019)
    }
    pos.setXYZ(i, x * q, y + h, z * q)
  }
  geo.computeVertexNormals()
  mesh(g, geo, alloy)
  g.rotation.set(2.041, -0.063, 0.05)
  return exhibit(
    '铀 · 金属圆坯',
    '按艾姆斯法铀圆坯的历史照片重建粗糙表皮、孔隙及不齐的端面。黑白照片不能直接确定颜色。',
    '加深氧化层',
    (t, d) => {
      alloy.color.set(0xb2b2b0).lerp(new T.Color(0x37393a), d)
      alloy.metalness = 0.78 - 0.49 * d
      alloy.roughness = 0.42 + 0.287 * d
    },
  )
}
export function plutonium(L) {
  const { root: g, exhibit } = L
  // The ceramic cools most rapidly at its exposed top. The porous ring is
  // separately lit, as in the DOE photograph of a recessed glowing pellet.
  const hot = { value: 1 }
  const ceramic = patterned(
    paint(0x413631, 0.084, 0.772),
    '',
    `
    float heat=clamp(.628-.374*exP.y+.16*exP.y*exP.y,.24,1.079);
    float head=smoothstep(.648,.822,exP.y);
    float crown=pow(length(exP.xz)/.868,2.);
    heat=mix(heat,.561-.29*crown,head);
    float scatter=exN(exP.xy*298.+exP.z*59.);
    float coarseness=exF(24.*(exP.xz+exP.y));
    heat+=.037*coarseness+.092*(scatter-.5);
    float energy=heat*powerLevel;
    vec3 emission=vec3(1.01*energy+.38*pow(energy,3.),.183*pow(energy,1.73),.024*pow(energy,2.87));
    outgoingLight=outgoingLight*(1.-.922*powerLevel)*(.38+scatter)+emission;
 `,
    { powerLevel: hot },
    'uniform float powerLevel;',
  )
  lathe(g, ceramic, [
    [0.001, -0.811],
    [0.761, -0.811],
    [0.818, -0.782],
    [0.852, -0.716],
    [0.855, 0.618],
    [0.846, 0.718],
    [0.784, 0.788],
    [0.654, 0.819],
    [0.051, 0.823],
    [0.001, 0.823],
  ])
  const bed = patterned(
    paint(0x161312, 0.032, 0.936, { side: T.DoubleSide }),
    '',
    `
   float k=clamp(1.-(length(exP.xz)-.867)*1.95,.0,1.);
   float grit=exF(exP.xz*44.);
   float d=clamp((k+.17*grit)*powerLevel,.0,1.);
   outgoingLight*=.3+grit;
   outgoingLight+=vec3(1.,.157,.017)*pow(d,1.92)*.833;
 `,
    { powerLevel: hot },
    'uniform float powerLevel;',
  )
  const bedding = lathe(g, bed, [
    [0.01, -0.971],
    [1.393, -0.971],
    [1.565, -0.736],
    [1.562, -0.54],
    [1.474, -0.487],
    [1.271, -0.51],
    [1.157, -0.564],
    [0.934, -0.592],
    [0.823, -0.697],
    [0.816, -0.851],
    [0.006, -0.854],
  ])
  const p = bedding.geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const f = fb(x * 26, y * 31, z * 28)
    p.setXYZ(i, x * (1 + 0.024 * f), y + 0.069 * f, z * (1 + 0.018 * f))
  }
  bedding.geometry.computeVertexNormals()
  const random = rn(94),
    o = new T.Object3D()
  const granules = new T.InstancedMesh(new T.IcosahedronGeometry(1), paint(0x130d0a, 0.04, 0.94), 1056)
  for (let j = 0; j < granules.count; j++) {
    const a = random() * TAU,
      w = 1.23 + 0.322 * random()
    const s = 0.013 + 0.041 * random()
    o.position.set(w * sin(a), -0.519 + 0.078 * random(), w * cos(a))
    o.rotation.set(random() * 4, random() * 5, random() * 3)
    o.scale.set(s * 1.44, s * 0.793, s)
    o.updateMatrix()
    granules.setMatrixAt(j, o.matrix)
  }
  g.add(granules)
  const glow = halo(g, 0xff5110, 4.68, 0, -0.24, 1.39)
  g.rotation.set(0.425, -0.144, 0.026)
  return exhibit(
    '钚氧化物 · 热源芯块',
    '含钚-238 的陶瓷芯块因衰变热而升温。热辉光来自高温材料，散热时会减弱。周边暗色托层依照片示意。',
    '增强散热',
    (t, d) => {
      hot.value = 1 - 0.977 * d
      glow(0.34 * hot.value)
    },
  )
}
