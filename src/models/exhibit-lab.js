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

// Opaque fields and wire harnesses are geometry. Thousands of grains and
// repeated traces reuse instanced geometry to keep the number of draws low.
function batch(parent, g, m, count, place) {
  const o = new T.Object3D()
  const batch = new T.InstancedMesh(g, m, count)
  for (let i = 0; i < count; i++) {
    const shade = place(o, i)
    o.updateMatrix()
    batch.setMatrixAt(i, o.matrix)
    if (shade != null) batch.setColorAt(i, new T.Color(shade))
  }
  parent.add(batch)
  return batch
}
export function filter(g) {
  const rand = rn(100)
  const fibrous = patterned(
    paint(0xd3c7a8, 0.014, 0.81),
    `
  vec2 xy=exP.xz;
  float fuzz=exN(xy*vec2(78.,370.));
  float starch=exF(xy*8.9);
  float spot=smoothstep(.53,.712,exF(xy*19.4));
  diffuseColor.rgb*=(.76+.11*fuzz+.18*starch-.079*spot);
  normal=normalize(normal+vec3(fuzz-.5,.184,starch-.5)*.146);
 `,
  )
  disk(g, fibrous, 1.126, 0.058, 0, 0, 0.077)
  batch(g, new T.IcosahedronGeometry(0.0045, 0), paint(0xcebc98, 0.07, 0.571), 880, (o, i) => {
    const r = Math.sqrt(rand()) * 1.083,
      a = TAU * rand()
    o.position.set(r * cos(a), r * sin(a), 0.105)
    o.scale.set(0.43 + rand() * 3.87, 0.68, 0.54)
    o.rotation.z = rand() * PI
    return i % 3 ? 0xeee9e1 : 0x92827b
  })
  return fibrous
}
export function resinBed(g, R, seed, brown) {
  const random = rn(seed),
    col = brown ? 0xb36723 : 0xc69044
  const core = patterned(
    paint(col, 0.03, 0.611),
    `
   vec2 p=vec2(atan(exP.x,exP.z)*.33,exP.y);
   float bead=exN(p*62.);
   float marks=exN(p*111.);
   diffuseColor.rgb*=.618+.44*bead+.21*marks;
   normal=normalize(normal+.183*vec3(marks-.5,bead-.5,.09));`,
  )
  const radius = R * 0.788
  cyl(g, core, radius, 1.473)
  const around = R > 0.43 ? 84 : 53
  const clay = paint(col, 0.093, 0.348)
  const rows = 57
  batch(g, new T.IcosahedronGeometry(1), clay, around * rows, (o, i) => {
    const j = Math.floor(i / around)
    const phi = (TAU * ((i % around) + (j % 2) * 0.5 + random() * 0.313)) / around
    const rad = radius + 0.004 + random() * 0.007
    o.position.set(rad * cos(phi), -0.728 + j * 0.0259 + random() * 0.011, rad * sin(phi))
    o.rotation.set(random(), random(), random() * 4)
    o.scale.setScalar(0.012 + random() * 0.009)
    return [0xe8b86a, 0xfbe9ce, 0xfbbf76, 0xf5e6c2, 0xffe3c7][i % 5]
  })
}
export function cage(g, L) {
  const { blk, silver, dark, brass } = L
  const bench = brushed(paint(0x7e3922, 0.39, 0.403), 0.75)
  const frame = group(g, 0, 0, -0.262)
  hoop(frame, bench, 1.095, 0.085)
  hoop(frame, dark, 1.036, 0.022, 0, 0, -0.052)
  for (let i = 0; i < 4; i++) {
    const arm = group(frame)
    arm.rotation.z = i * PI * 0.5 + 0.16
    box(arm, silver, 0.589, 0.251, 0.231, 0, 1.135, -0.041)
    for (let x of [-0.224, 0.224]) {
      disk(arm, blk, 0.046, 0.114, x, 1.139, 0.093)
      disk(arm, brass, 0.029, 0.024, x, 1.139, 0.15, 0.032, 6)
    }
    tube(
      arm,
      blk,
      [
        [0, 1.259, -0.112],
        [0.161, 1.345, -0.25],
        [0.431, 1.196, -0.294],
        [0.728, 1.03, -0.338],
      ],
      0.019,
      31,
    )
  }
}
export function tension(g, L, z) {
  const { silver, dark, brass, blk } = L
  const chilly = z === 112,
    fl = z === 114
  const back = group(g, 0, 0, -0.166)
  const bolt = paint(0xd2d6d8, 0.88, 0.215)
  const support = brushed(paint(fl ? 0x43435d : chilly ? 0x403a36 : 0x494556, 0.44, 0.36), 0.48)
  box(back, support, 3.07, fl ? 1.524 : 0.717, 0.122)
  const ports = fl ? 4 : chilly ? 3 : 5
  const dy = fl ? 0.474 : 0.014
  for (let k = 0; k < ports; k++) {
    const x = 2.79 * (k / (ports - 1) - 0.5)
    for (let s of [-1, 1]) {
      const a = group(back, x, dy * s, 0)
      a.rotation.x = s < 0 ? PI : 0
      cyl(a, silver, 0.051, 0.184, 0, 0.264)
      ring(a, dark, 0.059, 0.011, 0, 0.341)
      cyl(a, brass, 0.037, 0.068, 0, 0.382)
      ring(a, silver, 0.061, 0.009, 0, 0.287)
      tube(
        a,
        chilly ? brass : blk,
        [
          [0, 0.392, -0.014],
          [0.093 * s, 0.449, -0.041],
          [0.131 * s, 0.497, -0.093],
          [0.123 * s, 0.393, -0.217],
          [0.036 * s, 0.114, -0.221],
        ],
        0.019,
        37,
      )
      if (chilly || fl) box(a, bolt, 0.056, 0.043, 0.198, 0.053, 0.275, 0.292)
    }
  }
}
export function pcbDetails(g, L, og) {
  const { brass, gold, blk, silver, dark } = L
  const rand = rn(og ? 118 : 109)
  const coating = brushed(paint(og ? 0x287676 : 0x447174, 0.453, 0.238), 0.86)
  const ceramic = paint(0xba916c, 0.277, 0.314)
  function bank(x, n, h, dy) {
    const y0 = -dy * (n - 1) * 0.5
    for (let i = 0; i < n; i++) {
      const y = y0 + dy * i
      disk(g, brass, 0.019, 0.006, x, y, 0.067)
      disk(g, blk, 0.01, 0.009, x, y, 0.069)
      const dir = x < 0 ? 1 : -1
      const j = i % 3
      const x2 = x + 0.037 * dir
      const x3 = x + 0.082 * dir
      tube(
        g,
        coating,
        [
          [x, y, 0.067],
          [x2, y, 0.067],
          [x3, y + (j - 1) * 0.022, 0.067],
          [x + 0.193 * dir, y + (j - 1) * 0.022, 0.067],
        ],
        0.006,
        8,
      )
      if (i % 2 === 1) {
        box(g, ceramic, 0.041, 0.021, 0.012, x + 0.076 * dir, y + 0.032, 0.069, 0.002)
        box(g, silver, 0.007, 0.024, 0.014, x + 0.097 * dir, y + 0.032, 0.07, 0.001)
      }
    }
  }
  bank(-1.366, og ? 21 : 24, 0.62, 0.069)
  if (!og) bank(1.371, 18, 0.72, 0.082)
  const foot = group(g, 0, 0, -0.077)
  foot.rotation.y = PI
  box(foot, coating, 2.726, 1.93, 0.032)
  const count = og ? 6 : 5
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) * 0.5) * 0.422
    for (let s of [-1, 1]) {
      const y = s * 0.496
      box(foot, blk, 0.206, 0.328, 0.062, x, y, 0.046, 0.012)
      for (let j = 0; j < 6; j++) {
        box(foot, gold, 0.315, 0.018, 0.028, x, y - 0.137 + j * 0.051, 0.024, 0.006)
        tube(
          foot,
          brass,
          [
            [x - 0.149, y - 0.13 + j * 0.047, 0.02],
            [x - 0.189, y - 0.13 + j * 0.047, 0.019],
            [x - 0.202, y - 0.08 + j * 0.037, 0.018],
            [x - 0.202, 0.08 * s, 0.018],
          ],
          0.005,
          8,
        )
      }
    }
  }
  batch(foot, new T.BoxGeometry(1, 1, 1), silver, 143, (o) => {
    o.position.set(rand() * 2.43 - 1.215, 0.218 * rand() - 0.109, 0.031)
    o.scale.set(0.019 + rand() * 0.041, 0.012, 0.023)
  })
  if (og) {
    for (let s of [-1, 1]) {
      box(g, dark, 0.124, 1.42, 0.071, 1.389 * s, 0, 0.084)
      for (let j = 0; j < 16; j++) box(g, gold, 0.061, 0.015, 0.029, 1.387 * s, 0.082 * j - 0.639, 0.121, 0.004)
    }
  } else {
    for (let k = 0; k < 21; k++) {
      const x = -1.083 + k * 0.092
      box(g, silver, 0.031, 0.036, 0.006, x, 0.677, 0.156, 0.001)
      tube(
        g,
        gold,
        [
          [x, 0.67, 0.158],
          [x, 0.739, 0.184],
          [x, 0.804, 0.081],
        ],
        0.004,
        12,
      )
    }
  }
}
export function sector(g, L, mc) {
  const { silver, brass, blk, dark } = L
  const shell = brushed(paint(mc ? 0x796587 : 0x263f68, 0.404, 0.38), 0.634)
  if (mc) {
    const skirt = group(g, 1.477, -0.03, -0.616)
    box(skirt, shell, 0.651, 1.187, 0.172, 0, 0, 0.09, 0.042)
    box(skirt, silver, 0.461, 0.823, 0.176, 0, 0, 0.246, 0.029)
    for (let i = 0; i < 4; i++) {
      const y = i * 0.176 - 0.264
      disk(skirt, brass, 0.063, 0.106, 0, y, 0.362, 0.063, 6)
      disk(skirt, dark, 0.047, 0.114, 0, y, 0.427)
      tube(
        skirt,
        i % 2 ? blk : silver,
        [
          [0, y, 0.436],
          [0.196, y - 0.012, 0.622],
          [0.302, y - 0.127, 0.647],
          [0.414, -0.393 + y * 0.41, 0.486],
          [0.34, -0.522, 0.165],
        ],
        0.026,
        31,
      )
    }
  }
  const span = mc ? 2.74 : 1.593
  for (let s of [-1, 1]) {
    for (let j = 0; j < (mc ? 10 : 7); j++) {
      const t = (j / (mc ? 9 : 6) - 0.5) * span * 0.779
      const a = group(g, 1.397 * sin(t), s * 0.631, 1.397 * cos(t) - 0.687)
      a.rotation.y = t
      box(a, silver, 0.079, 0.343, 0.098, 0, 0, 0.064, 0.009)
      for (let i of [-1, 1]) {
        disk(a, dark, 0.031, 0.031, 0, i * 0.112, 0.122)
        disk(a, brass, 0.019, 0.009, 0, i * 0.112, 0.138, 0.019, 6)
      }
    }
  }
}
export function magnet(g, L) {
  const { silver, brass, dark, blk } = L
  const frame = brushed(paint(0x9d3827, 0.284, 0.461), 0.63)
  const keeper = paint(0xf5c241, 0.19, 0.536)
  for (let s of [-1, 1]) {
    box(g, frame, 0.239, 1.89, 0.713, 1.005 * s, 0, -0.445, 0.028)
    box(g, dark, 0.384, 0.261, 0.679, 1.02 * s, -1.012, -0.412, 0.031)
    box(g, silver, 0.534, 0.079, 0.838, 1.019 * s, -1.139, -0.367)
    box(g, keeper, 0.238, 0.056, 0.114, 1.024 * s, 0.752, 0.059)
    for (let y of [-0.541, 0.528]) {
      disk(g, blk, 0.058, 0.126, 1.012 * s, y, -0.027)
      disk(g, brass, 0.031, 0.036, 1.012 * s, y, 0.039)
      tube(
        g,
        dark,
        [
          [1.013 * s, y, 0.05],
          [1.192 * s, y + 0.022, 0.177],
          [1.316 * s, y + 0.098, 0.016],
          [1.292 * s, y * 0.217, -0.253],
          [1.229 * s, 0.023, -0.478],
        ],
        0.026,
        44,
      )
    }
    for (let k = 0; k < 13; k++) {
      const x = k * 0.112 - 0.672
      box(g, frame, 0.032, 0.314, 0.068, x, s * 0.698, 0.616, 0.007)
      if (k % 4 === 0) disk(g, silver, 0.023, 0.014, x, s * 0.742, 0.662)
    }
  }
}
export function rotorDetail(g, L, z, rotor, blade, j, n) {
  const { silver, dark, brass, blk } = L
  if (j === 0) {
    hoop(rotor, silver, 0.214, 0.014, 0, 0, 0.133)
    for (let k = 0; k < 6; k++) {
      const a = (TAU * k) / 6
      disk(rotor, brass, 0.026, 0.011, 0.251 * cos(a), 0.251 * sin(a), 0.136)
    }
  }
  const center = group(blade)
  center.rotation.z = PI / n
  box(center, dark, 0.012, 0.091, 0.013, 0, 1.148, 0.04, 0.003)
  for (let side of [-1, 1]) {
    const strip = group(blade)
    strip.rotation.z = PI / n + side * (PI / n - 0.108)
    disk(strip, silver, 0.015, 0.019, 0, 0.799, 0.012)
    box(strip, blk, 0.039, 0.059, 0.017, 0, 1.103, 0.016)
  }
  if (z === 111) {
    if (j === 0) disk(rotor, silver, 0.62, 0.071, 0, 0, -0.064)
    hoop(center, dark, 0.049, 0.011, 0, 0.537, -0.021)
  }
  if (z === 116) {
    box(center, silver, 0.063, 0.24, 0.034, 0, 0.472, -0.017, 0.006)
    for (let i = 0; i < 3; i++) disk(center, blk, 0.021, 0.017, 0, 0.446 + i * 0.042, 0.009)
  }
  if (z === 117) {
    if (j === 0) hoop(rotor, silver, 0.561, 0.03, 0, 0, -0.004)
    box(center, brass, 0.026, 0.364, 0.018, 0, 0.938, 0.018, 0.003)
  }
}
