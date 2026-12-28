// Spectral glasswork, ampoules, rare actinides and instruments.
// All dimensions are relative. See docs/exhibits.md for visual references.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

import {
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
} from './exhibit-tools.js'
import { fb, rn, absorb, brushed, patterned, oxidized } from './exhibit-finish.js'
import { supportsNative, photoSpecimen, relief } from './exhibit-specimens.js'
import { chill, graduated } from './exhibit-cold.js'
function lightFilament(g, curve, r, pale, warm, n = 148) {
  const radiance = new T.Color(warm),
    hot = new T.Color(pale)
  // Solid core and surface reflection on the glass are independently visible.
  const core = paint(0xc4ccd3, 0.25, 0.31, { transparent: true, opacity: 1, depthWrite: false })
  core.toneMapped = false
  patterned(
    core,
    '',
    `
    float facing=max(.0,dot(normalize(vViewPosition),normal));
    float radial=pow(facing,.78);
    float intensity=.91+.058*sin(exP.y*11.+exP.x*8.01)+.096*exF(exP.zy*17.);
    float hot=pow(facing,5.)*.41*intensity;
    outgoingLight=outgoingLight*(.38+.73*radial)*intensity+hot*totalEmissiveRadiance;
    diffuseColor.a*=.473+.56*radial;
  `,
  )
  tube(g, core, curve, r * 0.67, n).renderOrder = 2
  const sheath = glass(0xfffaff, 0.37)
  tube(g, sheath, curve, r, n).renderOrder = 4
  const bloom = [1.13, 1.55, 2.25, 3.6].map((f, i) => {
    const m = pure(warm, 0.1)
    m.side = T.FrontSide
    m.blending = T.AdditiveBlending
    m.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying float viewOpacity;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `#include <project_vertex>
        viewOpacity=clamp(dot(normalize(normalMatrix*normal),normalize(-mvPosition.xyz)),0.,1.);`,
        )
      shader.fragmentShader =
        'varying float viewOpacity;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        diffuseColor.a*=viewOpacity*viewOpacity;
        #include <opaque_fragment>`,
        )
    }
    let piece = tube(g, m, curve, r * f, n)
    piece.renderOrder = 3
    return m
  })
  const glow = wave(18, (a) => {
    let v = curve.getPointAt(a)
    return halo(g, warm, r * 16, v.x, v.y, v.z)
  })
  return (d, t) => {
    d *= 0.98 + 0.018 * cos(t * 24) + 0.012 * sin(t * 16.3)
    core.opacity = 0.11 + 0.89 * d
    core.emissive.copy(hot).multiplyScalar(d * 1.4)
    core.color.setScalar(0.08 * (1 - d))
    sheath.emissive.copy(radiance).multiplyScalar(d * 1.9)
    bloom.forEach((m, i) => (m.opacity = d * [0.57, 0.378, 0.184, 0.095][i]))
    glow.forEach((fn, i) => fn(d * (0.161 + 0.01 * cos(i * 0.8 - t * 2.7))))
  }
}
function discharge(z, L) {
  const { root: g, exhibit, silver, brass, blk, dark, gold, white } = L
  const profile = {
    1: [
      '氢气光谱管',
      '低压氢放电呈粉红色，红色的 Hα 谱线尤其显著。关闭电源后可看见收细的毛细管。',
      0xffc9e4,
      0xec3b98,
    ],
    2: [
      '氦气螺旋灯',
      '无色的氦气在放电管中显出暖桃色。螺旋管把较长的发光通道收进同一个玻璃罩。',
      0xffe2b6,
      0xf87f7f,
    ],
    7: [
      '氮气辉光管',
      '低压氮气放电时，分子的多个谱带叠成紫粉色辉光。气压和放电条件都会影响颜色。',
      0xffbfed,
      0xb94bff,
    ],
    10: [
      '手弯纯氖灯管',
      '玻璃管弯成元素符号 Ne。电极间的低压氖受激后发出橙红光，断电可看清透明管壁与封接端。',
      0xffd39c,
      0xff2608,
    ],
    18: [
      '氩气环形灯',
      '氩气在低压下放电可呈蓝紫色。这里展示一对同心弯管，金属端部是电极的封接处。',
      0xd6baff,
      0x723aff,
    ],
    36: [
      '氪气闪光管',
      '高压脉冲使氪气发出近白亮光。展示把闪光过程拉长，便于观察弯管中的发光区域。',
      0xf5ffe9,
      0xb9e8ff,
    ],
    54: [
      '氙气短弧灯',
      '氙气中的电弧集中在两根钨电极的尖端之间，产生接近日光的强光。这里压低了亮度。',
      0xedffff,
      0x658dff,
    ],
  }[z]
  const [title, note, core, edge] = profile,
    anim = []
  function cap(x, y, z, dir, scale = 1) {
    const a = group(g, x, y, z)
    a.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize())
    a.scale.setScalar(scale)
    cyl(a, dark, 0.126, 0.32, 0, 0.159)
    cyl(a, blk, 0.134, 0.18, 0, 0.215)
    cyl(a, brass, 0.077, 0.16, 0, 0.39)
    for (let i = 0; i < 5; i++) ring(a, i === 0 ? gold : silver, 0.127, 0.009, 0, 0.026 + i * 0.052)
    ring(a, brass, 0.115, 0.018, 0, 0.326)
    cyl(a, silver, 0.058, 0.133, 0, -0.06)
    const coil = wave(102, (k) => [0.044 * cos(TAU * 6 * k), -0.1 - 0.137 * k, 0.044 * sin(TAU * 6 * k)])
    tube(a, dark, coil, 0.008, 122)
    ring(a, glass(0xf2dcd1, 0.44), 0.105, 0.015, 0, -0.017)
    for (let i = 0; i < 4; i++) ring(a, brass, 0.077, 0.003, 0, 0.371 + 0.021 * i)
    cyl(a, blk, 0.043, 0.008, 0, 0.47)
  }
  function make(pts, r = 0.094, term = true) {
    const curve = path(pts),
      n = min(500, max(78, Math.round(curve.getLength() * 28)))
    anim.push(lightFilament(g, curve, r, core, edge, n))
    if (term)
      [0, 1].forEach((i) => {
        let p = curve.getPoint(i)
        cap(p.x, p.y, p.z, curve.getTangent(i).multiplyScalar(i ? 1 : -1), r / 0.09)
      })
  }
  if (z === 10) {
    make(
      [
        [-1.33, -0.86, -0.25],
        [-1.33, -0.86, 0.11],
        [-1.33, -0.64, 0.16],
        [-1.14, 0.74, 0.16],
        [-1.08, 0.93, 0.16],
        [-0.99, 0.91, 0.16],
        [-0.89, 0.72, 0.16],
        [-0.34, -0.68, 0.16],
        [-0.22, -0.87, 0.16],
        [-0.12, -0.84, 0.16],
        [-0.08, -0.66, 0.16],
        [0.1, 0.69, 0.16],
        [0.14, 0.89, 0.09],
        [0.14, 0.91, -0.25],
      ],
      0.084,
    )
    make(
      [
        [0.32, -0.32, -0.24],
        [0.32, -0.32, 0.06],
        [0.5, -0.32, 0.19],
        [1.24, -0.28, 0.18],
        [1.34, -0.19, 0.18],
        [1.3, 0.04, 0.17],
        [1.12, 0.26, 0.16],
        [0.88, 0.31, 0.16],
        [0.57, 0.19, 0.12],
        [0.36, -0.09, 0.01],
        [0.33, -0.46, 0],
        [0.5, -0.75, 0.08],
        [0.78, -0.87, 0.16],
        [1.1, -0.84, 0.16],
        [1.31, -0.69, 0.12],
        [1.35, -0.65, -0.25],
      ],
      0.083,
    )
    tube(
      g,
      blk,
      [
        [-1.33, -0.86, -0.64],
        [-1.17, -0.91, -0.79],
        [0.14, -0.91, -0.79],
        [0.32, -0.32, -0.64],
      ],
      0.023,
    )
    tube(
      g,
      blk,
      [
        [0.14, 0.91, -0.64],
        [0.56, 0.84, -0.81],
        [1.42, 0.35, -0.8],
        [1.35, -0.65, -0.65],
      ],
      0.024,
    )
    for (let [x, y] of [
      [-1.235, 0.047],
      [-0.612, -0.031],
      [0.054, 0.297],
      [0.858, 0.304],
      [1.07, -0.857],
    ]) {
      const post = group(g, x, y, -0.039)
      disk(post, glass(0xe2d8cd, 0.48), 0.038, 0.26)
      disk(post, dark, 0.061, 0.037, 0, 0, -0.139)
      hoop(post, brass, 0.051, 0.007, 0, 0, -0.155)
    }
    g.rotation.set(0.08, -0.15, 0.06)
  } else if (z === 1 || z === 7) {
    let pts =
      z === 1
        ? [
            [0, -0.85],
            [0, 0.85],
          ]
        : wave(60, (a) => [0.34 * sin(a * 4 * PI), 1.8 * a - 0.9, 0.13 * cos(a * 4 * PI) - 0.13])
    make(pts, 0.073, false)
    for (const side of [-1, 1]) {
      const h = group(g)
      h.rotation.x = side < 0 ? PI : 0
      const shell = lathe(h, glass(0xf2fcff, 0.32), [
        [0.073, 0.79],
        [0.082, 0.89],
        [0.18, 0.97],
        [0.24, 1.05],
        [0.25, 1.18],
        [0.25, 1.46],
        [0.232, 1.56],
        [0.18, 1.64],
        [0.1, 1.685],
        [0.07, 1.76],
        [0.001, 1.76],
      ])
      shell.renderOrder = 4
      cyl(h, silver, 0.037, 0.32, 0, 1.58)
      cyl(h, dark, 0.138, 0.265, 0, 1.38)
      ring(h, brass, 0.13, 0.016, 0, 1.25)
      tube(
        h,
        silver,
        wave(146, (a) => [0.097 * cos(a * TAU * 8), 1.222 - a * 0.196, 0.097 * sin(a * TAU * 8)]),
        0.0062,
        201,
      )
      const glow = halo(h, edge, 0.932, 0, 1.109, 0.102)
      anim.push((d) => glow(0.281 * d))
      cap(0, side * 1.7, 0, V(0, side, 0), 1.38)
      const field = pure(edge, 0.16)
      field.blending = T.AdditiveBlending
      cyl(h, field, 0.065, 0.45, 0, 1.04, 0, 0.146)
      anim.push((d) => (field.opacity = d * 0.32))
    }
    g.rotation.set(0.28, -0.15, z === 1 ? -0.99 : -0.76)
  } else if (z === 2) {
    const pts = wave(130, (a) => [0.61 * cos(a * PI * 5), 1.55 * a - 0.775, 0.61 * sin(a * PI * 5)])
    pts.unshift([0, -1.25], [0.3, -1.16], [0.58, -0.97])
    pts.push([-0.58, 0.97], [-0.3, 1.16], [0, 1.25])
    make(pts, 0.072, false)
    lathe(g, glass(0xf7ffff, 0.15), [
      [0.021, -1.31],
      [0.53, -1.29],
      [0.715, -1.23],
      [0.81, -1.08],
      [0.82, -0.93],
      [0.82, 0.93],
      [0.81, 1.08],
      [0.715, 1.23],
      [0.53, 1.29],
      [0.021, 1.31],
    ])
    for (const s of [-1, 1]) {
      cyl(g, dark, 0.48, 0.14, 0, s * 1.32)
      ring(g, gold, 0.47, 0.024, 0, s * 1.37)
      cyl(g, brass, 0.142, 0.15, 0, s * 1.253)
      for (let i = 0; i < 3; i++) ring(g, silver, 0.384 - 0.069 * i, 0.019, 0, s * (1.232 - 0.02 * i))
      cap(0, s * 1.35, 0, V(0, s, 0), 1.31)
    }
    g.rotation.set(0.22, 0.5, -0.52)
  } else if (z === 18) {
    for (let i = 0; i < 2; i++)
      make(
        wave(70, (a) => {
          const r = 1.09 - i * 0.39,
            theta = a * 5.71 - 1.27
          return [r * cos(theta), r * sin(theta), 0.21 - i * 0.44]
        }),
        0.08,
      )
    for (let i = 0; i < 3; i++) {
      const brace = group(g)
      brace.rotation.z = (i * TAU) / 3 + 0.19
      box(brace, glass(0xd5e1fa, 0.43), 0.096, 0.562, 0.066, 0, 0.88, 0)
      for (let [y, z] of [
        [1.09, 0.21],
        [0.7, -0.23],
      ]) {
        disk(brace, dark, 0.045, Math.abs(z) - 0.065, 0, y, z * 0.39)
        hoop(brace, silver, 0.039, 0.006, 0, y, z * 0.49)
      }
    }
    g.rotation.set(0.28, -0.42, 0.22)
  } else if (z === 36) {
    make(
      [
        [-0.7, -0.84],
        [-0.7, 0.25],
        [-0.62, 0.64],
        [-0.43, 0.86],
        [0, 1],
        [0.43, 0.86],
        [0.62, 0.64],
        [0.7, 0.25],
        [0.7, -0.84],
      ],
      0.15,
    )
    box(g, white, 1.97, 0.36, 0.61, 0, -1.24, 0, 0.074)
    box(g, silver, 0.68, 0.12, 0.65, 0, -1.24)
    for (let i of [-1, 1]) {
      cyl(g, dark, 0.136, 0.239, 0.701 * i, -1.491)
      cyl(g, silver, 0.083, 0.203, 0.701 * i, -1.62)
      ring(g, brass, 0.215, 0.031, 0.701 * i, -1.053)
    }
    tag(g, 'Kr • 36', 0.65, 0.16, 0, -1.24, 0.33)
    const wire = wave(216, (a) => [-0.7 + 0.17 * cos(a * TAU * 9), a * 1.1 - 0.8, 0.17 * sin(a * TAU * 9)])
    tube(g, brass, wire, 0.016, 350)
    g.rotation.set(0.24, -0.39, -0.22)
  } else {
    const prof = wave(48, (a) => [0.83 * pow(max(0.0001, sin(a * PI)), 0.56), 1.52 * a - 0.76])
    lathe(g, glass(0xdfecff, 0.27), prof)
    for (const s of [-1, 1]) {
      cyl(g, dark, 0.127, 0.92, 0, 0.72 * s)
      cyl(g, brass, 0.298, 0.09, 0, 1.17 * s)
      cyl(g, glass(), 0.251, 0.57, 0, 0.88 * s)
      cyl(g, silver, 0.277, 0.35, 0, 1.39 * s)
      for (let i = 0; i < 6; i++) ring(g, dark, 0.275, 0.016, 0, s * (1.28 + 0.044 * i))
      cyl(g, gold, 0.126, 0.21, 0, 1.65 * s)
    }
    cyl(g, silver, 0.038, 0.33, 0, 0.242, 0, 0.162)
    cyl(g, silver, 0.238, 0.35, 0, -0.26, 0, 0.107)
    make(
      [
        [0, -0.09],
        [0.006, 0.01],
        [0, 0.082],
      ],
      0.078,
      false,
    )
    const coil = wave(130, (k) => [0.158 * cos(k * TAU * 7), 0.431 + k * 0.238, 0.158 * sin(k * TAU * 7)])
    tube(g, silver, coil, 0.016, 182)
    for (let j = 0; j < 4; j++) ring(g, dark, 0.221 - j * 0.009, 0.013, 0, -0.417 + j * 0.029)
    const glow = halo(g, edge, 2, 0, 0, 0.12)
    anim.push((d) => glow(0.9 * d))
    g.rotation.z = -0.64
  }
  return exhibit(title, note, '关闭放电', (t, d) => {
    const level = (1 - d) * (z === 36 ? 0.44 + 0.56 * pow(0.5 + 0.5 * cos(t * 1.7), 6) : 1)
    anim.forEach((fn) => fn(level, t))
  })
}

function bottle(g, L, z) {
  const { white, gold, dark, silver } = L
  const gas = z === 17,
    oxygen = z === 8,
    bk = z === 97,
    br = z === 35
  const r = gas ? 0.86 : oxygen ? 0.8 : bk ? 0.48 : 0.66
  const low = bk ? -1.15 : -1.03
  const lower = bk
    ? [
        [0.001, -1.31],
        [0.11, -1.29],
        [0.17, -1.24],
        [0.23, -1.12],
        [r, -0.53],
      ]
    : [
        [0, low - 0.11],
        [r * 0.76, low - 0.11],
        [r * 0.88, low - 0.1],
        [r * 0.97, low - 0.06],
        [r, low],
      ]
  const upper = gas
    ? [
        [r, 0.53],
        [r * 0.98, 0.65],
        [r * 0.94, 0.71],
        [r * 0.83, 0.79],
        [0.29, 0.93],
        [0.225, 0.99],
        [0.208, 1.2],
        [0.226, 1.21],
        [0.226, 1.27],
        [0.19, 1.29],
        [0.06, 1.29],
      ]
    : oxygen
      ? [
          [r, 1.03],
          [r + 0.038, 1.055],
          [r + 0.04, 1.103],
          [r, 1.127],
          [r - 0.045, 1.115],
          [r - 0.052, 1.074],
          [r - 0.052, 0.88],
        ]
      : bk
        ? [
            [r, 0.76],
            [0.46, 0.86],
            [0.322, 0.94],
            [0.284, 0.98],
            [0.284, 1.12],
            [0.35, 1.14],
            [0.35, 1.21],
            [0.05, 1.21],
          ]
        : [
            [r, 0.69],
            [r * 0.98, 0.78],
            [r * 0.9, 0.86],
            [0.24, 1.023],
            [0.147, 1.117],
            [0.134, 1.21],
            [0.124, 1.47],
            [0.098, 1.54],
            [0.04, 1.602],
            [0.001, 1.61],
          ]
  let v = lathe(g, glass(0xe2f1ff, 0.215), [...lower, ...upper])
  v.renderOrder = 6
  if (bk || gas) {
    const w = bk ? 0.39 : 0.252,
      h = bk ? 0.32 : 0.48,
      y = bk ? 1.26 : 1.47
    cyl(g, bk ? silver : white, w, h, 0, y)
    for (let i = -1; i <= 1; i++) ring(g, i === 0 ? gold : dark, w, 0.013, 0, y + i * 0.101)
    cyl(g, dark, w * 0.69, 0.067, 0, y + h / 2)
    if (bk) {
      // narrow transparent glass vial with labelled paper collar
      cyl(g, white, r + 0.01, 0.46, 0, 0.27)
      tag(g, 'Bk-249', 0.65, 0.21, 0, 0.27, r + 0.013, '#1b3244', '#e6e9dc', 71)
      for (const dy of [0.07, 0.47]) ring(g, dark, r + 0.012, 0.005, 0, dy)
    }
  } else if (oxygen) {
    graduated(g, r + 0.01, -0.153, ['250', '', '200', '', '150', '', '100', '', '50'], 0.123, -0.164, '#bcc5c3')
    ring(g, glass(0xe4f8ff, 0.57), r - 0.013, 0.045, 0, 1.07)
    ring(g, glass(0xd2dfe8, 0.6), r - 0.07, 0.055, 0, low - 0.033)
  } else if (br) ring(g, glass(0xddebe2, 0.42), r - 0.08, 0.051, 0, low - 0.042)
  return { r, low, lower, upper }
}
// A rippling free surface pinned to the moving sidewall. Radius is tapered
// at the bottom of the specimen vial. Bubbles are confined below this surface.
function fluid(g, z, R, Y, bottom) {
  let blue = z === 8,
    green = z === 97
  let col = blue ? 0x71c5ff : green ? 0xa9cf74 : 0x801908
  const n = 76,
    h = 24,
    r = R - (blue ? 0.065 : 0.029)
  const body = paint(col, 0, 0.09, {
    transparent: true,
    opacity: blue ? 0.54 : green ? 0.78 : 0.93,
    side: T.DoubleSide,
    depthWrite: false,
    emissive: blue ? 0x0d2540 : green ? 0x192707 : 0x280400,
  })
  absorb(
    body,
    r,
    Y,
    blue ? 0x46abc9 : green ? 0x67a592 : 0x110103,
    blue ? 0.95 : green ? 0.84 : 0.246,
    blue ? 0.89 : green ? 0.92 : 1.364,
  )
  const side = lathe(g, body, [...bottom, [r, Y - 0.04], [r, Y]])
  side.renderOrder = 2
  const surface = mesh(
    g,
    new T.RingGeometry(0.0001, r, n, h),
    paint(blue ? 0x68b4d9 : green ? 0x4c8f87 : 0x290503, 0.3, 0.115, {
      transparent: true,
      opacity: 0.84,
      side: T.DoubleSide,
    }),
    0,
    Y,
  )
  surface.rotation.x = -PI / 2
  surface.renderOrder = 3
  const pos = surface.geometry.attributes.position,
    spos = side.geometry.attributes.position
  const bubbles = []
  if (blue) {
    const m = glass(0xc0edff, 0.59)
    for (let i = 0; i < 54; i++) {
      let a = 6.8418 * i,
        f = 0.2 + 0.74 * pow((0.38657 * i) % 1, 0.56)
      const b = mesh(g, new T.SphereGeometry(1, 10, 7), m)
      bubbles.push({ b, a, f, i })
      b.renderOrder = 4
    }
  }
  return (t, d, p) => {
    const amp = (blue ? 0.007 : 0.003) + (blue ? 0.079 : green ? 0.074 : 0.142) * d
    const level = (x, y, u) =>
      amp *
        (0.94 * sin(t * 3.32 + x * 1.8 + y * p.x) +
          0.45 * sin(t * 4.81 + y * 2.2 - x * 1.2) +
          0.22 * sin(t * 7 + u * 6.5)) *
        (0.24 + 0.61 * u) +
      0.03 * u ** 9 +
      (!blue && !green ? x * 0.197 : 0)
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) / r,
        y = pos.getY(i) / r
      pos.setZ(i, level(x, y, Math.hypot(x, y)))
    }
    pos.needsUpdate = true
    surface.geometry.computeVertexNormals()
    for (let i = bottom.length + 1; i < spos.count; i += bottom.length + 2) {
      const u = level(spos.getX(i) / r, -spos.getZ(i) / r, 1)
      spos.setY(i, Y + u)
      spos.setY(i - 1, Y - 0.07 + u)
    }
    spos.needsUpdate = true
    side.geometry.computeVertexNormals()
    for (const { b, i, f, a } of bubbles) {
      const q = (0.628 * i + t * (0.21 + d * 0.47) * (0.52 + 0.8 * ((0.297 * i) % 1))) % 1
      b.position.set(f * r * cos(a) + 0.021 * sin(8 * q + i), -0.945 + (Y + 0.945) * q, f * r * sin(a))
      b.scale.setScalar((0.012 + 0.024 * ((i * 0.45) % 1)) * (0.59 + 0.74 * d) * Math.sin(PI * q) ** 0.44)
    }
  }
}
function vessel(z, L) {
  const { root: g, gold, blk, white, exhibit } = L
  let { r, low, lower, upper } = bottle(g, L, z)
  if (z === 17) {
    const m = paint(0xc2dc39, 0.02, 0.84, {
      emissive: 0x636e09,
      transparent: true,
      opacity: 0.51,
      depthWrite: false,
      side: T.DoubleSide,
    })
    patterned(
      m,
      '',
      `
      float rim=1.-abs(dot(normalize(vViewPosition),normal));
      float cloud=exF(5.*exP.xy+exP.z*1.31);
      float speck=exN(153.*exP.xy+exP.z*11.3);
      outgoingLight*=vec3(1.06,.92,.61)*(.964+(cloud-.5)*.43+(speck-.5)*.24);
      outgoingLight+=vec3(.19,.139,.012)*(1.-rim)+.23*rim;
      diffuseColor.a=.72-.37*rim;
    `,
    )
    const interior = lathe(
      g,
      m,
      [...lower, ...upper].map(([x, y]) => [x * 0.947, y * 0.967]),
    )
    interior.renderOrder = 2
    cyl(g, blk, r + 0.009, 0.28, 0, -0.73)
    ring(g, gold, r + 0.009, 0.008, 0, -0.86)
    tag(g, 'Cl₂', 0.48, 0.23, 0, -0.73, r + 0.012)
    g.rotation.set(0.16, -0.186, -0.08)
    for (let i = 0; i < 23; i++) {
      const t = (TAU * i) / 23
      box(g, white, 0.019, 0.318, 0.027, 0.25 * cos(t), 1.452, 0.25 * sin(t), 0.004).rotation.y = -t
    }
    return exhibit(
      '氯气封样瓶',
      '瓶内为黄绿色氯气，色调随光程和光照而异。点亮背光，观察瓶肩和瓶身的色差。',
      '点亮背光',
      (t, d) => {
        m.emissive.setRGB(0.125 + d * 0.43, 0.156 + d * 0.42, 0.005 + d * 0.043)
      },
    )
  }
  if (z === 97) {
    const run = fluid(g, z, 0.341, -0.897, [
      [0.001, -1.266],
      [0.092, -1.247],
      [0.15, -1.19],
      [0.226, -1.05],
    ])
    graduated(g, r + 0.005, -0.278, ['', '', '', '', '', '', ''], 0.076, -0.31)
    ring(g, glass(0xeafafe, 0.57), 0.169, 0.017, 0, -1.226)
    cyl(g, blk, 0.345, 0.146, 0, 1.447)
    g.rotation.set(0.14, -0.16, -0.072)
    return exhibit(
      '锫溶液 · 研究样瓶',
      '参考橡树岭实验室公开照片，在瓶尖放大展示含锫溶液的淡绿色。液体的颜色不代表金属锫。',
      '摇动样瓶',
      (t, d, p) => {
        g.rotation.z = -0.072 + 0.051 * d * sin(3 * t)
        run(t, d, p)
      },
    )
  }
  if (z === 8) {
    const run = fluid(
      g,
      z,
      r,
      0.221,
      lower.map(([x, y]) => [x * 0.919, y + 0.071]),
    )
    const mist = chill(g, L.tex)
    g.rotation.set(0.092, -0.274, -0.035)
    return exhibit(
      '低温液氧',
      '常压下氧气在约 −183 °C 凝结为浅蓝色液体。热量传入时，气泡从内壁升起，液面开始翻动。',
      '加快沸腾',
      (t, d, p) => {
        run(t, d, p)
        mist(t, d)
      },
    )
  }
  const run = fluid(
    g,
    z,
    r,
    -0.421,
    lower.map(([x, y]) => [x * 0.956, y + 0.042]),
  )
  const vapor = paint(0xad3006, 0, 0.9, {
    emissive: 0x611500,
    transparent: true,
    opacity: 0.41,
    side: T.DoubleSide,
    depthWrite: false,
  })
  patterned(
    vapor,
    '',
    `
    float h=clamp((exP.y+.18)*.61,0.,1.);
    float incidence=abs(dot(normal,normalize(vViewPosition)));
    float grit=exN(exP.xy*99.+exP.z*.283);
    float smear=exF(exP.xz*17.+exP.y*.63);
    float edge=1.-smoothstep(.12,.65,incidence);
    float caustic=exp(-pow(abs(incidence-.738)*6.8,2.));
    outgoingLight=mix(vec3(.191,.016,.001),vec3(.836,.112,.004),h*.527+caustic*.56)*(.55+smear*.86-.6*step(.958,grit));
    outgoingLight*=1.-.89*edge;
    diffuseColor.a=.849;
  `,
  )
  lathe(g, vapor, [[r * 0.95, -1.026], ...upper.map(([x, y]) => [x * 0.95, y * 0.98])]).renderOrder = 1
  const base = paint(0x150402, 0.1, 0.25)
  cyl(g, base, 0.594, 0.341, 0, -0.866)
  g.scale.set(0.532, 1, 0.532)
  g.rotation.set(0.041, 0.107, -0.526)
  return exhibit(
    '液溴安瓿',
    '上层是红棕色溴蒸气，下层是颜色更深的液溴。轻晃安瓿可看清液面边缘随波动起伏的弯月面。',
    '晃动液溴',
    (t, d, p) => {
      g.rotation.z = -0.526 + 0.094 * d * sin(t * 3.32 - 0.6)
      run(t, d, p)
    },
  )
}

function bolt(g, L, x, y, z, r = 0.059) {
  disk(g, L.dark, r * 1.21, 0.019, x, y, z)
  disk(g, L.silver, r, 0.034, x, y, z + 0.023, r, 18)
  hoop(g, L.silver, r * 0.844, r * 0.116, x, y, z + 0.037)
  hoop(g, L.dark, r * 0.603, r * 0.075, x, y, z + 0.038)
  disk(g, L.blk, r * 0.55, 0.014, x, y, z + 0.037, r * 0.55, 6)
}
function flange(g, L, r, z, n = 8, m = L.silver) {
  disk(g, m, r, 0.143, 0, 0, z)
  hoop(g, L.dark, r * 0.94, 0.012, 0, 0, z + 0.065)
  for (let i = 0; i < n; i++)
    bolt(g, L, r * 0.822 * cos((TAU * i) / n), r * 0.822 * sin((TAU * i) / n), z + 0.073, r * 0.058)
}
function beam(g, color, pts, r = 0.012) {
  const m = pure(color, 0.85),
    h = pure(color, 0.15)
  m.blending = h.blending = T.AdditiveBlending
  tube(g, m, pts, r, 64)
  tube(g, h, pts, r * 3.6, 64)
  return (d) => {
    m.opacity = 0.91 * d
    h.opacity = 0.14 * d
  }
}
import { targetPlate, actinium, coils } from './exhibit-cells.js'
function cell(z, L) {
  const { root: g, exhibit, blk, brass, dark, silver, gold, white, tex } = L
  g.rotation.set(0.32, -0.49, 0.135)
  if (z === 9) {
    disk(g, dark, 0.898, 1.91)
    disk(g, silver, 0.91, 1.78)
    for (let i = -1; i <= 1; i += 2) {
      const end = group(g, 0, 0, i * 0.985)
      end.rotation.y = i < 0 ? PI : 0
      flange(end, L, 1.076, 0, 10)
      disk(end, brass, 0.759, 0.086, 0, 0, 0.101)
      hoop(end, gold, 0.702, 0.015, 0, 0, 0.154)
      disk(end, glass(), 0.661, 0.075, 0, 0, 0.194)
      cyl(g, brass, 0.16, 0.415, 0, 1.018, i * 0.52)
      cyl(g, dark, 0.21, 0.22, 0, 1.248, i * 0.52, 0.21, 6)
    }
    const m = paint(0xf7f387, 0.1, 0.57, { emissive: 0xa19623 })
    disk(g, m, 0.662, 2.31)
    for (let s of [-1, 1]) {
      const handle = group(g, 0, 1.313, 0.52 * s)
      cyl(handle, blk, 0.11, 0.22)
      cyl(handle, silver, 0.227, 0.076, 0, 0.121)
      hoop(g, dark, 0.908, 0.016, 0, 0, s * 0.598)
      hoop(g, silver, 0.913, 0.008, 0, 0, s * 0.635)
      for (let j = 0; j < 4; j++)
        cyl(handle, dark, 0.034, 0.029, 0.151 * cos((PI * j) / 2), 0.16, 0.151 * sin((PI * j) / 2))
    }
    patterned(
      m,
      '',
      `
       float w=length(exP.xz);
       outgoingLight*=.896+.1*exF(8.*exP.xz)-.426*smoothstep(.49,.69,w);
    `,
    )
    g.rotation.set(0.25, 0.637, -0.22)
    return exhibit(
      '氟气观察窗',
      '浅黄色氟气由金属观察池的透明窗口展示。颜色对光程非常敏感，此处以中性背光增强辨识度。',
      '调高背光',
      (t, d) => (m.emissiveIntensity = 0.44 + 1.42 * d),
    )
  }
  if (z === 85) return targetPlate(L)
  if (z === 87) {
    const rays = []
    disk(g, silver, 0.975, 0.85, 0, 0, 0, 0.975, 8)
    for (let i = 0; i < 8; i++) {
      const side = group(g)
      side.rotation.z = (PI / 4) * (i + 0.5)
      cyl(side, i % 2 ? dark : brass, 0.256, 0.51, 0, 1.057)
      cyl(side, silver, 0.31, 0.095, 0, 1.298)
      cyl(side, paint(0x2d657b, 0.67, 0.09), 0.24, 0.038, 0, 1.351)
      ring(side, gold, 0.229, 0.016, 0, 1.378)
    }
    flange(g, L, 0.882, 0.46)
    disk(g, blk, 0.64, 0.06, 0, 0, 0.532)
    hoop(g, brass, 0.628, 0.021, 0, 0, 0.572)
    for (let i = 0; i < 3; i++) {
      const a = (PI * i) / 3
      rays.push(
        beam(
          g,
          0xff522f,
          [
            [-0.61 * cos(a), -0.61 * sin(a), 0.59],
            [0.61 * cos(a), 0.61 * sin(a), 0.59],
          ],
          0.006,
        ),
      )
    }
    coils(g, L)
    const glassFace = disk(g, glass(0xbab3e7, 0.138), 0.61, 0.06, 0, 0, 0.649)
    glassFace.renderOrder = 4
    const glow = halo(g, 0xff5f46, 0.48, 0, 0, 0.62)
    return exhibit(
      '钫 · 激光俘获窗',
      '以磁光阱观察窗为原型。交叉光路示意研究者如何俘获短寿命钫，红光代表激光，不代表样品颜色。',
      '开启激光',
      (t, d) => {
        rays.forEach((fn) => fn(0.15 + d * 0.85))
        glow(0.08 + d * 0.76)
      },
    )
  }
  if (z === 89) return actinium(L)
  if (z === 86) {
    const lid = group(g, 0, 0, 0.35)
    disk(g, blk, 1.06, 0.623)
    hoop(g, silver, 1.038, 0.026, 0, 0, 0.283)
    disk(g, white, 0.771, 0.023, 0, 0, 0.348)
    disk(g, paint(0xffc475, 0.37, 0.19), 0.598, 0.03, 0, 0, 0.38)
    for (let i = 0; i < 83; i++) {
      let r = 0.56 * ((i * 0.618) % 1) ** 0.5,
        theta = i * 4.31
      disk(g, dark, 0.008 + 0.009 * ((i * 0.46) % 1), 0.004, r * cos(theta), r * sin(theta), 0.398, 0.013, 7)
    }
    hoop(lid, blk, 0.961, 0.144)
    for (let i = 0; i < 48; i++) {
      const t = (TAU * i) / 48
      box(lid, i % 6 ? dark : silver, 0.046, 0.223, 0.173, 0.94 * cos(t), 0.94 * sin(t), 0.111).rotation.z =
        t - PI * 0.5
    }
    disk(lid, blk, 0.875, 0.161, 0, 0, 0.151)
    hoop(lid, brass, 0.76, 0.016, 0, 0, 0.237)
    tag(lid, 'Rn • 86', 0.973, 0.298, 0, 0, 0.237)
    for (let i = -2; i <= 2; i++)
      for (let s of [-1, 1]) {
        const x = 0.529 - 0.029 * i * i
        box(lid, dark, x * 1.23, 0.032, 0.009, 0, s * (0.421 + 0.058 * i), 0.235, 0.009)
        box(lid, blk, x * 1.11, 0.017, 0.014, 0, s * (0.421 + 0.058 * i), 0.236, 0.006)
      }
    hoop(g, dark, 1.051, 0.017, 0, 0, -0.193)
    hoop(g, blk, 1.049, 0.023, 0, 0, -0.239)
    return exhibit(
      '氡 · 径迹探测盒',
      '氡气无色。揭开扩散盒可观察蚀刻放大后的 α 粒子径迹示意，斑点数量不对应测量值。',
      '揭开探测盒',
      (t, d) => {
        g.scale.setScalar(1 - 0.41 * d)
        g.position.x = -0.388 * d
        lid.position.set(1.694 * d, 0.39 * d, 0.35 + d * 0.64)
        lid.rotation.y = -0.723 * d
      },
    )
  }
  if (z === 95) {
    const cap = group(g)
    disk(g, blk, 1.025, 0.15, 0, 0, -0.46)
    disk(g, silver, 0.985, 0.128, 0, 0, -0.339)
    disk(g, dark, 0.684, 0.082, 0, 0, -0.224)
    disk(g, brass, 0.354, 0.12, 0, 0, -0.13)
    disk(g, silver, 0.247, 0.067, 0, 0, -0.043)
    const source = oxidized(paint(0xd8c8ae, 0.87, 0.216), 0.61, 11)
    disk(g, source, 0.184, 0.016, 0, 0, 0.002)
    hoop(g, silver, 0.183, 0.012, 0, 0, 0.013)
    for (let j = 0; j < 3; j++) hoop(g, dark, 0.39 + j * 0.071, 0.013, 0, 0, -0.17)
    for (let i = 0; i < 3; i++) bolt(g, L, 0.783 * cos((TAU * i) / 3), 0.783 * sin((TAU * i) / 3), -0.276, 0.05)
    for (let i = 0; i < 22; i++) {
      const t = (i * TAU) / 22
      box(cap, silver, 0.121, 0.045, 0.93, 0.867 * cos(t), 0.867 * sin(t), 0.144).rotation.z = t - PI / 2
    }
    disk(cap, silver, 0.91, 0.102, 0, 0, 0.622)
    hoop(cap, gold, 0.848, 0.025, 0, 0, 0.667)
    for (let i = 0; i < 16; i++)
      disk(cap, blk, 0.068, 0.011, 0.667 * cos((i * PI) / 8), 0.667 * sin((i * PI) / 8), 0.677)
    tag(cap, 'Am-241', 0.796, 0.21, 0, 0, 0.681)
    g.rotation.set(0.53, -0.843, 0.063)
    return exhibit(
      '镅 · 烟感电离室',
      '部分烟感探测器使用密封的镅-241 源。展开视图展示通气罩和中央源片的位置，源片表面为封装层。',
      '分解观察',
      (t, d) => {
        g.scale.setScalar(1 - 0.176 * d)
        g.position.z = -0.332 * d
        cap.position.z = 0.89 * d
        cap.position.y = 0.33 * d
      },
    )
  }
  if (z === 96) {
    disk(g, dark, 0.81, 1.245, 0, 0, -0.551)
    for (let i = 0; i < 7; i++) hoop(g, i % 2 ? brass : silver, 0.809, 0.041, 0, 0, -1.084 + 0.12 * i)
    flange(g, L, 1.15, 0.063, 12)
    disk(g, blk, 0.832, 0.198, 0, 0, 0.081)
    const rays = []
    for (let i = 0; i < 6; i++) {
      const x = 0.598 * cos((i * PI) / 3),
        y = 0.598 * sin((i * PI) / 3)
      disk(g, brass, 0.181, 0.107, x, y, 0.201)
      disk(g, silver, 0.143, 0.067, x, y, 0.277)
      disk(g, dark, 0.085, 0.032, x, y, 0.311)
      rays.push(
        beam(
          g,
          0xfeb243,
          [
            [x, y, 0.338],
            [0, 0, 1.37],
          ],
          0.007,
        ),
      )
    }
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.5) * PI) / 3
      bolt(g, L, 0.519 * cos(a), 0.519 * sin(a), 0.194, 0.048)
      hoop(g, dark, 0.114, 0.008, 0.598 * cos((i * PI) / 3), 0.598 * sin((i * PI) / 3), 0.312)
    }
    for (let i = 0; i < 6; i++) hoop(g, silver, 0.821, 0.016, 0, 0, -0.341 + i * 0.048)
    disk(g, gold, 0.311, 0.14, 0, 0, 0.244)
    disk(g, paint(0x29445c, 0.34, 0.09), 0.26, 0.052, 0, 0, 0.331)
    return exhibit(
      '锔 · 火星光谱仪',
      '参考火星车 APXS 探头。锔-244 源激发岩石样品，中央探测器接收特征 X 射线。光线仅示意照射方向。',
      '标出射线',
      (t, d) => rays.forEach((fn) => fn(d)),
    )
  }
  if (z === 98) {
    cyl(g, silver, 0.321, 2.681)
    cyl(g, dark, 0.318, 0.346, 0, -1.48)
    for (let i = 0; i < 7; i++) ring(g, silver, 0.311, 0.019, 0, -1.6 + i * 0.039)
    ring(g, gold, 0.32, 0.019, 0, 0.895)
    ring(g, dark, 0.32, 0.019, 0, 0.986)
    const cap = group(g)
    cyl(cap, dark, 0.35, 0.313, 0, 1.337)
    cyl(cap, silver, 0.367, 0.17, 0, 1.568, 0, 0.36, 8)
    const weld = oxidized(paint(0x9e8e79, 0.679, 0.325), 0.556, 4.8)
    tube(
      g,
      weld,
      wave(164, (u) => [0.317 * cos(u * TAU), -0.912 + 0.004 * sin(158 * u), 0.317 * sin(u * TAU)]),
      0.013,
      185,
    )
    for (let j = 0; j < 3; j++) ring(g, dark, 0.323, 0.006, 0, -0.861 + j * 0.031)
    ring(cap, silver, 0.349, 0.008, 0, 1.283)
    for (let i = 0; i < 36; i++)
      box(
        cap,
        dark,
        0.027,
        0.202,
        0.013,
        0.352 * cos((i * TAU) / 36),
        1.371,
        0.352 * sin((i * TAU) / 36),
        0.003,
      ).rotation.y = (-i * TAU) / 36
    tag(g, 'Cf 252', 0.502, 0.184, 0, 0.54, 0.322)
    g.rotation.set(0.35, -0.06, -0.925)
    return exhibit(
      '锎 · 密封中子源',
      '锎-252 可用作小型中子源。金属封装隐藏了微量活性材料，移动遮罩可看到端部连接和焊缝的示意。',
      '移动遮罩',
      (t, d) => (cap.position.y = 0.39 * d),
    )
  }
  if (z === 99) {
    box(g, white, 1.561, 2.35, 0.37)
    for (const k of [-1, 1]) {
      box(g, silver, 0.24, 2.44, 0.476, k * 0.811, 0, 0)
      for (let i = 0; i < 3; i++) bolt(g, L, k * 0.812, i * 0.92 - 0.92, 0.247, 0.083)
    }
    box(g, blk, 1.239, 0.924, 0.152, 0, 0.182, 0.253)
    const film = patterned(
      paint(0xb16c2f, 0.339, 0.198),
      `
      float ridge=exF(exP.xy*vec2(21.,2.4));
      float axis=(1.-smoothstep(.02,.25,abs(exP.x))) * (1.-smoothstep(.04,.25,abs(exP.y)));
      diffuseColor.rgb*=.74+.29*ridge-.33*axis;
      normal=normalize(normal+vec3(ridge-.5,exN(exP.xy*57.4)-.5,.032)*.153);
    `,
    )
    box(g, film, 1.071, 0.766, 0.093, 0, 0.182, 0.342)
    for (let i of [-1, 1]) {
      box(g, brass, 1.131, 0.038, 0.053, 0, 0.182 + i * 0.371, 0.382, 0.006)
      for (let k of [-1, 1]) bolt(g, L, 0.511 * k, 0.182 + i * 0.37, 0.407, 0.022)
    }
    tag(g, 'Es • XAS', 1.082, 0.227, 0, -0.674, 0.192, '#263643', '#e3e3dc')
    const ray = beam(g, 0x54ebff, [
      [1.26, 1.04, 1.87],
      [0, 0.159, 0.401],
    ])
    const h = halo(g, 0x4ee1ff, 0.45, 0, 0.159, 0.402)
    return exhibit(
      '锿 · 吸收光谱样架',
      '研究者借助专用样架测量痕量锿配合物。琥珀色区域代表封装薄膜，蓝线标示不可见的 X 射线。',
      '显示光路',
      (t, d) => {
        ray(d)
        h(d * (0.65 + 0.25 * sin(t * 2)))
      },
    )
  }
}

import { thorium, uranium, plutonium } from './exhibit-actinides.js'
function actinides(z, L) {
  const { root: g, exhibit, silver, dark, gold, tex } = L
  g.rotation.set(0.34, -0.42, 0.165)
  if (z === 90) return thorium(L)
  if (z === 91) {
    const chips = [],
      m = oxidized(paint(0xbabbbd, 0.807, 0.419), 0.62, 7.62)
    disk(g, dark, 1.12, 0.141, 0, 0, -0.147)
    hoop(g, silver, 1.082, 0.049, 0, 0, -0.052)
    for (let i = 0; i < 42; i++) {
      const a = i * 2.39996,
        r = 0.737 * (i / 42) ** 0.53
      const s = (0.069 + 0.087 * ((i * 0.618) % 1)) * (1.36 - 0.56 * r)
      const piece = new T.IcosahedronGeometry(s, 3)
      const pts = piece.attributes.position
      for (let j = 0; j < pts.count; j++) {
        const x = pts.getX(j),
          y = pts.getY(j),
          z = pts.getZ(j)
        const n = 1 + 0.36 * fb(x * 23 + i, y * 21, z * 21)
        pts.setXYZ(j, n * x, n * y * n * 0.9, z * n)
      }
      piece.computeVertexNormals()
      const shard = mesh(g, piece, m, r * cos(a), r * sin(a), 0.23 - r * 0.246)
      shard.rotation.set(2.4 * i, 2.37 * i, 0.91 * i)
      shard.scale.set(1.59, 0.63, 0.53)
      chips.push([shard, shard.position.clone()])
    }
    return exhibit(
      '镤 · 放大碎屑',
      '镤金属呈银灰色。这里用放大的不规则碎屑表现光泽，颗粒尺寸是示意。摊开样品可见不同断面。',
      '摊开样品',
      (t, d) => {
        chips.forEach(([o, v], i) => {
          o.position.copy(v).multiplyScalar(1 + 0.16 * d)
          o.position.z -= 0.19 * d * (1 - i / 42)
          o.rotation.y = 2.37 * i + d * 0.5
        })
      },
    )
  }
  if (z === 92) return uranium(L)
  if (z === 93) {
    const cells = [],
      colors = [0x170822, 0x969540, 0x99aa89, 0x923935, 0x110707]
    for (let i = 0; i < 5; i++) {
      let h = group(g, (i - 2) * 0.617, 0, 0)
      cells.push(h)
      const m = paint(colors[i], 0, 0.128, { transparent: true, depthWrite: false })
      absorb(m, 0.193, 0.301, colors[i], 0.747, 1.132)
      ring(h, paint(i === 3 ? 0x440c0c : 0x171804, 0.24, 0.124), 0.184, 0.012, 0, 0.278)
      lathe(h, glass(0xe2eeff, 0.221), [
        [0, -0.961],
        [0.109, -0.942],
        [0.198, -0.898],
        [0.236, -0.782],
        [0.236, 0.918],
        [0.248, 0.924],
        [0.248, 0.969],
        [0.22, 0.991],
        [0.2, 0.955],
        [0.2, 0.842],
      ]).renderOrder = 3
      lathe(h, m, [
        [0, -0.896],
        [0.093, -0.879],
        [0.169, -0.822],
        [0.184, -0.746],
        [0.184, 0.284],
        [0.163, 0.257],
        [0, 0.252],
      ])
      cyl(h, dark, 0.237, 0.148, 0, 1.018)
      ring(h, gold, 0.232, 0.009, 0, 0.995)
      tag(
        h,
        ['Np(III)', 'Np(IV)', 'Np(V)', 'Np(VI)', 'Np(VII)'][i],
        0.373,
        0.174,
        0,
        0.578,
        0.244,
        '#402927',
        '#e6d6c3',
        72,
      )
      h.scale.x = 0.792
      h.scale.z = 0.792
    }
    g.rotation.set(0.064, -0.054, 0.006)
    return exhibit(
      '镎 · 五种氧化态',
      '从左至右为不同介质中的 +3 至 +7 价镎溶液。颜色参考实验照片，会随浓度、配体和光照变化。',
      '错开比色',
      (t, d) => {
        cells.forEach((a, i) => (a.position.y = d * 0.29 * cos(PI * i)))
      },
    )
  }
  return plutonium(L)
}

// Correlation measurements and analytical apparatus, never a conjectured
// macroscopic model of a short-lived superheavy element.
import { filter, resinBed, cage, tension, pcbDetails, magnet, sector, rotorDetail } from './exhibit-lab.js'
function origins(z, L) {
  const { root: g, silver, brass, blk, white, dark, gold, tex, exhibit } = L
  g.rotation.set(0.28, -0.36, 0.18)
  if (z === 100) {
    disk(g, dark, 1.218, 0.139)
    hoop(g, silver, 1.16, 0.058, 0, 0, 0.078)
    const paper = filter(g)
    hoop(g, dark, 1.116, 0.009, 0, 0, 0.119)
    const grainLayer = group(g, 0, 0, 0.126)
    for (let i = 0; i < 120; i++) {
      const radius = ((i * 0.71) % 1) ** 1.04,
        a = i * 14.617,
        w = 0.008 + 0.019 * ((i * 0.439) % 1)
      const fleck = mesh(
        grainLayer,
        new T.IcosahedronGeometry(w, 0),
        i % 2 ? dark : brass,
        radius * cos(a),
        radius * sin(a),
        0,
      )
      fleck.scale.set(1.12, 0.53, 0.663)
      fleck.rotation.z = i * 3.979
    }
    tag(g, '1952 / Fm', 0.977, 0.224, 0, -0.861, 0.137, '#251d18', '#e4d096')
    return exhibit(
      '镄 · 尘样滤片',
      '早期研究从试验残留物中鉴定出镄。滤片是样本采集的示意，散落斑点代表尘埃，不能直接看到镄。',
      '增强尘样对比',
      (t, d) => {
        paper.color.set(0xc4b79a).lerp(new T.Color(0xfffdf4), d)
        grainLayer.scale.setScalar(0.79 + 0.29 * d)
      },
    )
  }
  if (z === 101) {
    const foil = paint(0xfbc252, 0.971, 0.245, { side: T.DoubleSide, bumpMap: tex, bumpScale: 0.016 })
    const geo = new T.PlaneGeometry(2.11, 1.56, 167, 128),
      v = geo.attributes.position
    for (let i = 0; i < v.count; i++) {
      let x = v.getX(i),
        y = v.getY(i)
      const crease =
        0.073 * Math.abs(fb(x * 2.83, y * 2.28, 1.5)) +
        0.017 * fb(x * 9, y * 7.3, 12) +
        0.004 * fb(x * 32, y * 25, 24) +
        0.036 * Math.abs(fb(x * 7.11, y * 0.73, 5.82))
      v.setZ(i, crease * (0.68 + 0.33 * cos(x + y)) + 0.13 * cos(y * 2.3))
    }
    geo.computeVertexNormals()
    brushed(foil, 0.219, 1.51)
    mesh(g, geo, foil)
    const clips = group(g, 0, 0, -0.066)
    for (let i of [-1, 1]) {
      box(clips, silver, 0.176, 1.89, 0.31, i * 1.034, 0, 0)
      box(clips, dark, 0.079, 1.887, 0.021, i * 1.033, 0, 0.157)
      for (let j of [-1, 1]) bolt(clips, L, i * 1.033, j * 0.809, 0.17, 0.061)
    }
    tag(clips, 'Md', 0.155, 0.133, 1.033, 0, 0.286)
    const highlight = halo(g, 0xfaa64c, 0.53, 0, 0, 0.262)
    return exhibit(
      '钔 · 金箔收集片',
      '发现钔的实验使用金箔收集反冲产物。可见的褶皱和金属光泽都属于载体，光斑只标示收集区域。',
      '标出收集区',
      (t, d) => highlight(d * (0.74 + 0.21 * sin(t * 3))),
    )
  }
  if (z === 102) {
    cage(g, L)
    const beams = []
    for (let i = 0; i < 2; i++) {
      let a = group(g)
      a.rotation.z = (i * PI) / 2 + 0.16
      for (const s of [-1, 1]) {
        cyl(a, i ? dark : silver, 0.243, 0.622, 0, s * 0.999)
        for (let k = 0; k < 6; k++) ring(a, k % 2 ? gold : silver, 0.235, 0.019, 0, s * (0.761 + 0.096 * k))
        cyl(a, paint(i ? 0x365fa1 : 0x502784, 0.7, 0.12), 0.226, 0.043, 0, s * 0.681)
        cyl(a, blk, 0.297, 0.127, 0, s * 1.32)
      }
      beams.push(
        beam(
          a,
          i ? 0x5cdcff : 0xca6cff,
          [
            [0, -0.69],
            [0, 0.69],
          ],
          0.017,
        ),
      )
    }
    tube(
      g,
      brass,
      [
        [-0.78, -0.74, -0.24],
        [-0.28, -0.19, -0.13],
        [0, -0.023, -0.093],
        [0.21, -0.38, -0.16],
        [0.46, -0.82, -0.27],
      ],
      0.036,
    )
    const glow = halo(g, 0xd586ff, 1.19, 0, 0, 0.038)
    return exhibit(
      '锘 · 共振光谱',
      '研究人员用激光研究锘的能级。两束光以不同假色标明，交点发光示意检测到共振信号。',
      '扫描共振',
      (t, d) => {
        const q = pow(0.5 + 0.5 * cos(t * 2.6), 12)
        beams[0](0.36 + d * 0.53)
        beams[1](0.21 + d * q * 0.79)
        glow(0.094 + d * q * 0.994)
      },
    )
  }
  const strip = paint(0x9b8e83, 0.77, 0.29, { emissive: 0xff6924 })
  patterned(
    strip,
    '',
    `
    float k=pow(clamp(1.-abs(exP.x)*1.14,0.,1.),.53);
    outgoingLight-=totalEmissiveRadiance*(1.-k);
    outgoingLight+=totalEmissiveRadiance*k*k*vec3(.54,.868,.147);
  `,
  )
  const spool = wave(172, (f) => [f * 1.62 - 0.81, 0.187 * cos(f * TAU * 8), 0.187 * sin(f * TAU * 8)])
  tube(g, strip, spool, 0.055, 292)
  for (let i of [-1, 1]) {
    const a = group(g)
    a.rotation.z = (PI / 2) * i
    cyl(a, silver, 0.263, 0.511, 0, 1.032)
    cyl(a, white, 0.463, 0.24, 0, 1.264)
    ring(a, brass, 0.42, 0.055, 0, 1.394)
    cyl(a, brass, 0.206, 0.32, 0, 1.503)
    for (let k = 0; k < 4; k++) ring(a, silver, 0.208, 0.011, 0, 1.477 + 0.053 * k)
    for (let t = 0; t < 8; t++)
      cyl(a, dark, 0.039, 0.037, 0.321 * sin((t * PI) / 4), 1.401, 0.321 * cos((t * PI) / 4), 0.038, 6)
    cyl(a, blk, 0.125, 0.016, 0, 1.663)
  }
  const h = halo(g, 0xff6524, 2.26, 0, 0, 0.079)
  g.rotation.set(0.155, -0.413, 0.418)
  return exhibit(
    '铹 · 表面电离',
    '首次测量铹的电离能用到了高温表面电离。模型聚焦加热元件，橙光来自高温金属，不是铹的颜色。',
    '加热元件',
    (t, d) => {
      strip.emissiveIntensity = 0.073 + 1.78 * d
      h(0.38 * d)
    },
  )
}
function columns(z, L) {
  const { root: g, silver, gold, brass, blk, dark, white, exhibit, tex } = L
  g.rotation.set(0.235, -0.431, 0.124)
  if (z === 104 || z === 105) {
    const pair = z === 105,
      markers = []
    for (let n = 0; n < (pair ? 2 : 1); n++) {
      let a = group(g, pair ? (n ? 0.58 : -0.58) : 0, 0, 0)
      const r = pair ? 0.283 : 0.486
      cyl(a, glass(), r, 2.093).renderOrder = 4
      resinBed(a, r, z + n, n)
      for (let s of [-1, 1]) {
        cyl(a, white, r * 0.847, 0.047, 0, s * 0.786)
        ring(a, dark, r * 0.968, 0.006, 0, s * 0.829)
        ring(a, silver, r * 0.966, 0.014, 0, s * 0.874)
      }
      for (let i of [-1, 1]) {
        cyl(a, dark, r + 0.048, 0.206, 0, i * 1.006, 0, r + 0.048, 10)
        cyl(a, silver, r * 0.618, 0.163, 0, i * 1.186, 0, r * 0.618, 6)
        ring(a, gold, r + 0.034, 0.017, 0, i * 0.956)
        if (!pair) cyl(a, brass, 0.109, 0.243, 0, i * 1.326)
      }
      tag(a, pair ? (n ? 'B' : 'Db') : 'Rf', pair ? 0.296 : 0.673, 0.162, 0, 0.999, r + 0.051)
      const marker = ring(a, pure(n ? 0xff9468 : 0x79ecff), r * 0.92, 0.056)
      marker.renderOrder = 3
      markers.push(marker)
    }
    if (pair)
      tube(
        g,
        silver,
        [
          [-0.58, 1.216],
          [-0.58, 1.39],
          [-0.49, 1.494],
          [0.49, 1.494],
          [0.58, 1.39],
          [0.58, 1.216],
        ],
        0.057,
      )
    else g.rotation.z = -0.319
    return exhibit(
      pair ? '𬭊 · 双柱对照' : '𬬻 · 离子交换柱',
      pair
        ? '借助两根微型色谱柱说明如何比较𬭊与参照元素的迁移。两条色带是定位标记，不代表样品色泽或实测速度。'
        : '研究者用离子交换柱研究少量𬬻的化学行为。柱内是树脂填料，蓝色标记只示意迁移过程。',
      '追踪迁移',
      (t, d) => markers.forEach((m, i) => (m.position.y = 0.572 - d * (i ? 0.83 : 1.247))),
    )
  }
  if (z === 106 || z === 107) {
    const coil = z === 106
    const pipe = coil
      ? wave(191, (a) => [0.712 * cos(a * TAU * 3.52), 1.822 * a - 0.911, 0.712 * sin(a * TAU * 3.52)])
      : [
          [-0.79, 1.094],
          [-0.79, -0.456],
          [-0.68, -0.904],
          [-0.412, -1.096],
          [0, -1.16],
          [0.412, -1.096],
          [0.68, -0.904],
          [0.79, -0.456],
          [0.79, 1.094],
        ]
    const curve = path(pipe)
    tube(g, glass(0xe7f4ff, 0.45), curve, coil ? 0.106 : 0.173, 314).renderOrder = 3
    tube(g, paint(coil ? 0x437889 : 0xc29468, 0.54, 0.36), curve, coil ? 0.062 : 0.101, 248)
    for (const t of [0, 1]) {
      let v = curve.getPoint(t),
        a = group(g, v.x, v.y, v.z)
      a.quaternion.setFromUnitVectors(V(0, 1, 0), curve.getTangent(t).multiplyScalar(t ? 1 : -1))
      cyl(a, silver, 0.208, 0.32, 0, 0.161, 0, 0.208, 8)
      cyl(a, brass, 0.102, 0.19, 0, 0.401)
      for (let k of [0.067, 0.248]) ring(a, dark, 0.211, 0.01, 0, k)
    }
    if (!coil)
      for (let i of [-1, 1]) {
        const heating = wave(184, (f) => [
          0.791 * i + 0.201 * cos(TAU * f * 14),
          1.185 * f - 0.382,
          0.201 * sin(TAU * f * 14),
        ])
        tube(g, brass, heating, 0.029, 316)
      }
    for (let k = 0; k < 2; k++) {
      const y = k ? -0.534 : 0.524
      if (coil) {
        cyl(g, silver, 0.032, 1.792, k ? 0.764 : -0.764, 0, -0.221)
        box(g, blk, 0.191, 0.121, 0.18, k ? 0.764 : -0.764, y, -0.221)
        ring(g, brass, 0.046, 0.009, k ? 0.764 : -0.764, -0.769, -0.221)
      } else {
        const clip = group(g, 0, k ? 0.793 : -0.421, -0.201)
        box(clip, dark, 1.61, 0.088, 0.113)
        for (let s of [-1, 1]) {
          disk(clip, silver, 0.075, 0.076, s * 0.534, 0, 0.049)
          hoop(clip, brass, 0.063, 0.01, s * 0.534, 0, 0.093)
        }
      }
    }
    const band = ring(g, pure(0x68edff), coil ? 0.128 : 0.173, 0.046)
    g.rotation.z = coil ? -0.21 : 0.128
    return exhibit(
      coil ? '𬭳 · 羰基化合物输运' : '𬭛 · 挥发性示踪',
      coil
        ? '研究人员借助气相输运研究六羰基𬭳。螺旋管是路径示意，蓝环标出假想的输运位置。'
        : '研究者曾通过气相色谱研究𬭛的挥发性含氧氯化物。铜色线圈代表控温部件，蓝环为输运提示。',
      '沿管道追踪',
      (t, d) => {
        const u = 0.05 + d * 0.901
        band.position.copy(curve.getPointAt(u))
        band.quaternion.setFromUnitVectors(V(0, 0, 1), curve.getTangentAt(u))
      },
    )
  }
  const hs = z === 108,
    fl = z === 114
  const base = paint(0x185456, 0.41, 0.325, { bumpMap: tex, bumpScale: 0.004 })
  tension(g, L, z)
  const carrier = group(g, 0, 0, 0)
  const count = hs ? 13 : fl ? 8 : 10,
    r = 2.772 / count
  const tracks = [],
    n = fl ? 2 : 1
  for (let k = 0; k < n; k++) {
    const arm = group(carrier, 0, k ? 0.434 : fl ? -0.434 : 0, 0)
    box(arm, base, 3.28, 0.814, 0.179)
    for (const i of [-1, 1]) {
      bolt(arm, L, 1.514 * i, 0, 0.103)
      box(arm, silver, 3.283, 0.074, 0.147, 0, 0.377 * i, 0.124)
    }
    for (let i = 0; i < count; i++) {
      const x = (i - count / 2 + 0.5) * r
      const m = hs ? paint(0x647384, 0.732, 0.216) : gold
      if (hs) brushed(m, 0.39, 1.527)
      box(arm, m, r - 0.011, 0.534, 0.094, x, 0, 0.122)
      box(arm, dark, 0.05, 0.101, 0.034, x, 0.31, 0.12)
      if (hs) tracks.push(m)
    }
    tag(arm, hs ? 'HsO4' : fl ? 'Fl' : 'Au / Cn', 0.648, 0.126, -1.014, -0.374, 0.201)
  }
  if (z === 112) {
    // Curved return lines, copper cold block and a sighting window.
    for (const i of [-1, 1]) {
      const a = group(g, i * 1.317, 0.504)
      cyl(a, brass, 0.138, 0.211)
      cyl(a, silver, 0.154, 0.108, 0, 0.131, 0, 0.154, 8)
      cyl(a, dark, 0.102, 0.101, 0, 0.224)
      tube(
        g,
        brass,
        [
          [1.318 * i, 0.753],
          [1.24 * i, 1.005],
          [1.018 * i, 1.12],
          [0.45 * i, 1.299],
          [0.372 * i, 1.455],
        ],
        0.071,
      )
      box(g, dark, 0.146, 0.952, 0.171, i * 0.89, 0.826, -0.256)
    }
    box(g, silver, 1.266, 0.28, 0.396, 0, 1.49)
    tag(g, 'Cn / 112', 0.946, 0.185, 0, 1.487, 0.202)
  }
  if (fl) {
    box(g, dark, 3.127, 0.536, 0.112, 0, fl ? 0.929 : 0.529, -0.139)
    for (let j = 0; j < 5; j++) box(g, dark, 3.29, 0.035, 0.27, 0, (fl ? 0.898 : 0.49) + j * 0.062, -0.083)
  }
  const marker = box(g, pure(0xaff6ff, 0.85), 0.039, fl ? 1.611 : 0.714, 0.011, -1.247, 0, 0.184)
  g.rotation.set(0.43, -0.384, fl ? -0.27 : hs ? 0.32 : 0.06)
  return exhibit(
    hs ? '𬭶 · 温度梯度阵列' : fl ? '𫓧 · 双排探测器' : '鿔 · 镀金吸附面',
    hs
      ? '研究者以挥发性的四氧化𬭶研究吸附行为。色带从暖到冷，表示柱上的温度梯度。'
      : fl
        ? '研究𫓧对金表面的吸附，可帮助判断其挥发性。光标示意逐段读出，金色来自探测器镀层。'
        : '实验借助鿔与金的相互作用研究挥发性。浅蓝线标记读出位置，镀金表面的光泽属于金。',
    hs ? '显示温度梯度' : '扫描吸附面',
    (t, d) => {
      marker.position.x = -1.247 + d * 2.454
      tracks.forEach((m, i) =>
        m.emissive
          .copy(new T.Color(0xf64619).lerp(new T.Color(0x087eff), i / (count - 1)))
          .multiplyScalar(0.67 * d),
      )
    },
  )
}
function detector(z, L) {
  const { root: g, exhibit, gold, silver, brass, blk, dark, tex } = L
  const og = z === 118
  g.rotation.set(0.36, -0.47, 0.157)
  const pcb = paint(og ? 0x184750 : 0x294942, 0.3, 0.374, { bumpMap: tex, bumpScale: 0.005 })
  const silicon = paint(0x22264a, 0.66, 0.118)
  brushed(pcb, 0.79, 1.22)
  pcbDetails(g, L, og)
  box(g, pcb, 2.875, 2.106, 0.118)
  for (let i of [-1, 1]) {
    box(g, silver, 2.852, 0.172, 0.136, 0, i * 0.937, 0.09)
    for (let k of [-1, 1]) bolt(g, L, 1.314 * k, 0.941 * i, 0.17)
  }
  if (!og) {
    box(g, gold, 1.984, 1.551, 0.061, -0.164, 0, 0.095)
    for (let i = 0; i < 21; i++) {
      let x = -1.083 + 0.092 * i
      box(g, silicon, 0.088, 1.419, 0.042, x, 0, 0.132, 0.003)
      tube(
        g,
        gold,
        [
          [x, -0.644, 0.161],
          [x, -0.749, 0.238],
          [x, -0.792, 0.13],
        ],
        0.005,
        12,
      )
    }
    for (let i = 0; i < 12; i++) {
      box(g, dark, 0.289, 0.064, 0.096, 1.105, 0.118 * i - 0.652, 0.115)
      box(g, brass, 0.084, 0.035, 0.061, 1.287, 0.118 * i - 0.652, 0.118)
    }
    const highlight = pure(0x74ebf6, 0.39),
      band = box(g, highlight, 0.086, 1.391, 0.004, 0, 0, 0.157)
    const dot = halo(g, 0x8ff9ff, 0.521, 0, 0, 0.194)
    return exhibit(
      '鿏 · 硅条探测器',
      '研究者在探测器上关联不同时间的衰变记录。蓝色区域标记读出条带，光斑代表信号位置。',
      '定位事件',
      (t, d) => {
        band.position.x = -0.899 + Math.round(d * 12) * 0.092
        highlight.opacity = 0.29 + 0.373 * d
        dot(d * (0.542 + 0.219 * sin(t * 4)))
        g.children[g.children.length - 1].position.x = band.position.x
      },
    )
  }
  box(g, blk, 2.252, 1.537, 0.071, 0, 0, 0.101)
  box(g, gold, 2.149, 1.476, 0.054, 0, 0, 0.158)
  box(g, silicon, 2.092, 1.409, 0.048, 0, 0, 0.192)
  const panel = group(g, 0, 0, 0.223)
  for (let i = 0; i < 15; i++) box(panel, pcb, 0.009, 1.388, 0.008, (i - 7) * 0.128, 0, 0, 0)
  for (let i = 0; i < 9; i++) box(panel, pcb, 2.054, 0.009, 0.008, 0, (i - 4) * 0.131, 0.001, 0)
  for (let i of [-1, 1])
    for (let k = 0; k < 15; k++) {
      box(g, gold, 0.165, 0.051, 0.056, 1.231 * i, k * 0.094 - 0.669, 0.107)
      tube(
        g,
        brass,
        [
          [1.24 * i, k * 0.094 - 0.669, 0.133],
          [1.132 * i, k * 0.094 - 0.669, 0.236],
          [1.012 * i, k * 0.094 - 0.669, 0.222],
        ],
        0.007,
        8,
      )
    }
  const values = [
    0.22, 0.59, 0.48, 0.14, 0.17, 0.55, 0.43, 0.14, 0.22, 0.491, 0.416, 0.14, 0.28, 0.37, 0.313, 0.14, 0.3,
  ]
  const trace = path(values.map((y, i) => [i * 0.108 - 0.862, y - 0.77, 0.017]))
  const wire = tube(panel, pure(0xffd270), trace, 0.016, 149)
  const glow = halo(panel, 0xffb225, 0.242, 0, 0, 0.042),
    head = panel.children[panel.children.length - 1]
  const mark = box(panel, pure(0x7ae5ff, 0.41), 0.126, 0.124, 0.009, 0.19, 0.194, 0.022, 0.004)
  const spot = halo(panel, 0x3adbff, 0.671, 0.19, 0.194, 0.036)
  tag(panel, 'Og • 118', 0.84, 0.212, -0.539, 0.438, 0.019, '#80eefc', '#1a2d44')
  return exhibit(
    '鿫 · 衰变记录',
    '科学家靠相同位置接续出现的衰变信号辨认鿫。虚拟叠加图显示事件的先后，脉冲高度和间隔不是实验数据。',
    '回放信号',
    (t, d) => {
      const f = (t * 0.32) % 1,
        p = 0.98 * (1 - d) + d * f
      const phase = pow(0.5 + 0.5 * cos(t * 8), 8)
      mark.material.opacity = 0.281 + d * phase * 0.549
      spot(0.21 + 0.754 * phase * d)
      wire.geometry.setDrawRange(0, Math.floor(p * 149) * 14 * 6)
      head.position.copy(trace.getPointAt(p))
      glow(0.32 + 0.637 * d)
    },
  )
}
function bend(z, L) {
  const { root: g, silver, gold, brass, dark, blk, exhibit } = L
  const cobalt = paint(0x285a87, 0.33, 0.287),
    vermilion = paint(0xba4724, 0.341, 0.317)
  g.rotation.set(0.421, -0.351, 0.217)
  if (z === 110) {
    magnet(g, L)
    cobalt.color.set(0xa62e21)
    brushed(cobalt, 0.76, 1.24)
    for (const k of [-1, 1]) {
      box(g, cobalt, 1.801, 0.456, 1.197, 0, k * 0.688)
      box(g, brass, 1.343, 0.151, 0.934, 0, k * 0.409)
      for (let i = 0; i < 6; i++) box(g, gold, 0.051, 0.362, 1.256, i * 0.27 - 0.674, k * 0.691)
      box(g, dark, 0.287, 1.22, 0.146, k * 1.232, 0, -0.524)
      for (let i of [-1, 1]) bolt(g, L, k * 1.235, 0.485 * i, -0.448)
    }
    const lines = [0.0, 0.46, -0.46].map((y, i) =>
      beam(
        g,
        i ? 0xfca464 : 0x63f1ff,
        [
          [-1.552, 0],
          [0, 0],
          [0.812, y * 0.37],
          [1.507, y],
        ],
        0.011,
      ),
    )
    return exhibit(
      '𫟼 · 速度选择器',
      '研究者使用 SHIP 分离器筛选反冲产物。模型抽取一个选速区，三条假色线示意速度不同的路径。',
      '显示分离路径',
      (t, d) => lines.forEach((fn, i) => fn(i ? d : 0.29 + 0.71 * d)),
    )
  }
  const mc = z === 115
  sector(g, L, mc)
  brushed(cobalt, 0.62, 1.32)
  vermilion.color.set(0x654365)
  brushed(vermilion, 0.472, 1.113)
  const span = mc ? 2.74 : 1.593
  const arc = (r, y) => wave(64, (a) => [r * sin((a - 0.5) * span), y, r * cos((a - 0.5) * span) - 0.691])
  for (const s of [-1, 1]) {
    const c = mesh(
      g,
      new T.CylinderGeometry(1.421, 1.421, 0.431, 64, 1, false, -span * 0.438, span * 0.876),
      mc ? vermilion : cobalt,
      0,
      s * 0.611,
      -0.692,
    )
    const pts = arc(1.41, s * 0.551)
    tube(g, brass, pts, 0.083)
    tube(g, gold, arc(1.41, s * 0.702), 0.048)
    tube(g, silver, arc(1.201, s * 0.352), 0.083)
  }
  const pts = arc(1.231, 0)
  tube(g, glass(0xc7e7fd, 0.264), pts, 0.223).renderOrder = 3
  for (const i of [0, 1]) {
    const p = pts[i ? 64 : 0],
      a = group(g, ...p)
    a.rotation.y = i ? PI / 2 - span * 0.5 : -PI / 2 + span * 0.5
    flange(a, L, 0.356, 0, 6)
    disk(a, blk, 0.232, 0.061, 0, 0, 0.075)
  }
  if (mc) {
    // Detector housing at the exit of the sector.
    box(g, dark, 0.91, 1.179, 0.683, 1.385, 0.073, -1.019, 0.098)
    box(g, blk, 0.712, 0.909, 0.195, 1.388, 0.099, -0.676, 0.052)
    for (let i = -3; i <= 3; i++) box(g, gold, 0.046, 0.699, 0.041, 1.386 + i * 0.084, 0.108, -0.573)
    box(g, brass, 1.516, 0.352, 0.453, 0.713, 0.561, -0.801)
    tag(g, 'Mc', 0.434, 0.175, 1.394, 0.554, -0.549)
    for (let i of [-1, 1]) bolt(g, L, 1.379 + i * 0.324, 0.539, -0.557)
    g.rotation.y = -0.22
  } else {
    for (let i of [-1, 1])
      for (let j of [-1, 1]) {
        const a = group(g, i * 0.626, 0.0, -0.072)
        a.rotation.y = i * 0.672
        box(a, dark, 0.226, 0.396, 0.14, 0, j * 0.519, 0.557)
        bolt(a, L, 0, j * 0.53, 0.633)
      }
  }
  const rays = [1.231, mc ? 1.143 : 1.305].map((r, i) => beam(g, i ? 0xff9941 : 0x7cfffe, arc(r, 0), 0.017))
  g.rotation.set(mc ? 0.696 : 0.372, mc ? -0.72 : 0.509, mc ? 0.217 : -0.127)
  return exhibit(
    mc ? '镆 · 质量分析器' : '鿭 · 反冲分离器',
    mc
      ? '参考 FIONA 分析器的质量分离原理，以不同的弯曲路径表示质荷比差异。轨迹是示意图。'
      : '研究鿭用到了 GARIS 充气反冲分离器。模型抽取偏转段，两色光路示意不同离子的运动方向。',
    '显示偏转',
    (t, d) => rays.forEach((fn, i) => fn(i ? 0.84 * d : 0.21 + 0.79 * d)),
  )
}
function target(z, L) {
  const { root: g, gold, brass, dark, blk, silver, exhibit } = L
  const ts = z === 117,
    lv = z === 116,
    rg = z === 111,
    n = ts ? 6 : lv ? 4 : 8
  const rotor = group(g)
  const mat = paint(ts ? 0x8c6541 : lv ? 0x495963 : 0xd3bbb2, 0.729, 0.339)
  if (ts) oxidized(mat, 0.722, 2.36)
  else brushed(mat, lv ? 0.28 : 0.16, 1.48)
  disk(rotor, rg ? brass : dark, 0.411, 0.222)
  disk(rotor, blk, 0.28, 0.254)
  disk(rotor, silver, 0.142, 0.31, 0, 0, 0, 0.142, 8)
  hoop(rotor, silver, 1.155, 0.053)
  hoop(rotor, brass, 0.696, 0.031)
  for (let i = 0; i < n; i++) {
    const a = group(rotor)
    a.rotation.z = (TAU * i) / n
    rotorDetail(g, L, z, rotor, a, i, n)
    box(a, rg ? dark : silver, 0.105, 1.037, 0.081, 0, 0.689)
    bolt(a, L, 0, 1.151, 0.046, 0.042)
    bolt(a, L, 0, 0.357, 0.119, 0.039)
    const p = mesh(a, new T.RingGeometry(0.709, 1.137, 27, 1, PI * 0.5 + 0.057, TAU / n - 0.117), mat)
    mat.side = T.DoubleSide
    if (lv) box(a, brass, 0.126, 0.347, 0.125, 0, 0.548)
    if (ts) box(a, blk, 0.197, 0.209, 0.134, 0, 0.587)
  }
  if (lv) for (let i = 0; i < 2; i++) hoop(rotor, gold, 0.869 + 0.17 * i, 0.013, 0, 0, 0.018)
  if (rg) {
    box(g, silver, 0.318, 0.464, 0.231, 0, -1.114, 0.317)
    bolt(g, L, 0, -1.204, 0.441)
    box(g, dark, 0.256, 1.503, 0.438, 0, -0.783, -0.293)
    box(g, silver, 1.451, 0.182, 0.995, 0, -1.469, -0.062)
    tag(g, 'Rg / Bi', 0.763, 0.129, 0, -1.467, 0.442)
  }
  if (lv) {
    disk(g, dark, 0.448, 0.914, 0, 0, -0.532)
    for (let i = 0; i < 6; i++) hoop(g, silver, 0.478, 0.041, 0, 0, -0.318 - i * 0.127)
    box(g, dark, 0.313, 1.374, 0.255, 0, -0.765, -0.958)
    box(g, silver, 2.081, 0.221, 0.995, 0, -1.388, -0.637)
    tag(g, 'Lv / 116', 0.792, 0.141, 0, -1.388, -0.132)
    const collar = group(g, -1.194, 0.0, 0.082)
    collar.rotation.x = PI / 2
    cyl(collar, brass, 0.216, 0.66)
    for (let k of [-1, 1]) ring(collar, silver, 0.224, 0.039, 0, 0.274 * k)
    tube(
      g,
      dark,
      [
        [-1.194, 0, -0.263],
        [-1.376, -0.221, -0.525],
        [-1.09, -1.14, -0.854],
        [-0.836, -1.299, -0.785],
      ],
      0.071,
    )
  }
  if (ts) {
    for (let i = 0; i < 6; i++) {
      const a = group(rotor)
      a.rotation.z = (i * PI) / 3 + PI / 6
      box(a, gold, 0.171, 0.137, 0.082, 0, 1.187, 0.038)
      bolt(a, L, 0, 1.182, 0.078, 0.041)
    }
  }
  const title = ts ? '鿬 · 旋转扇区靶' : lv ? '𫟷 · 旋转靶架' : '𬬭 · 铋靶轮'
  let last = 0,
    phase = 0
  const text = ts
    ? '制备鿬的研究使用锫靶。扇形片示意承载材料的区域，表面棕色是示意配色。'
    : lv
      ? '伯克利实验室曾用钛束研究𫟷的合成。转动的支架让靶面不同位置依次通过束流。'
      : '发现𬬭的实验中使用了铋靶。转动可观察分扇区的夹持结构，亮色镀层代表靶材。'
  g.rotation.set(lv ? 0.28 : 0.216, lv ? 0.75 : ts ? -0.224 : -0.436, rg ? 0.0 : ts ? 0.178 : -0.069)
  return exhibit(title, text, '启动靶轮', (t, d) => {
    phase += Math.min(0.1, t - last) * d * (rg ? 0.822 : lv ? 1.352 : 1.06)
    rotor.rotation.z = phase
    last = t
  })
}
export { supportsNative }
export function exhibits(z, native = false) {
  const props = lab(z)
  if (native && supportsNative(z)) return photoSpecimen(z, props)
  if ([1, 2, 7, 10, 18, 36, 54].includes(z)) return discharge(z, props)
  if ([8, 17, 35, 97].includes(z)) return vessel(z, props)
  if ([9, 85, 86, 87, 89, 95, 96, 98, 99].includes(z)) return cell(z, props)
  if (z >= 90 && z <= 94) return actinides(z, props)
  if (z >= 100 && z <= 103) return origins(z, props)
  if ((z >= 104 && z <= 108) || z === 112 || z === 114) return columns(z, props)
  if ([109, 118].includes(z)) return detector(z, props)
  if ([110, 113, 115].includes(z)) return bend(z, props)
  if ([111, 116, 117].includes(z)) return target(z, props)
  throw new RangeError('No instrument or vessel for ' + z)
}
