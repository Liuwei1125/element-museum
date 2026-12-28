// Stand-alone studies of the material in a particular photograph. The
// exhibit and this object share only the lighting, tools and alloy shader.
import * as T from 'three'
import { ParametricGeometry } from 'three/addons/geometries/ParametricGeometry.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { billet, button, cleavage, fragment, n3, sculpt } from './metal-surfaces.js'
const { sin, cos, sqrt, abs, pow, PI, exp } = Math
const tau = PI * 2
const titles = {
  13: '揉皱的铝箔团',
  26: '纸面上的磁性铁粉',
  29: '自然铜的枝状集合体',
  3: '封管中的暗色锂片',
  4: '镀金铍镜工程样件',
  12: '弯曲的抛光镁带',
  20: '钙金属粒',
  21: '金属钪晶块',
  22: '表面结晶的金属钛',
  23: '带氧化膜的钒块',
  25: '锰的破断面',
  28: '镍锭切面',
  38: '石蜡油中的锶块',
  39: '条状晶纹的钇块',
  40: '封管中的锆块',
  41: '铌金属条带',
  42: '棱纹钼晶体',
  43: '镀锝金箔',
  44: '钌晶体',
  45: '铑珠',
  46: '金属钯枝晶',
  47: '电解银枝晶',
  48: '凝固的镉',
  56: '封管中的钡块',
  72: '金属铪晶块',
  73: '皱折钽片',
  74: '白炽灯内的钨丝',
  75: '电弧熔制的铼珠',
  77: '纯铱颗粒',
  78: '气相生长的铂晶体',
  81: '封管铊棒',
  82: '铅珠的凝固纹',
}
export function supportsNative(z) {
  return Object.hasOwn(titles, z)
}
const tint = (c, k = 1) => new T.Color(c).multiplyScalar(k)
const v = (...a) => new T.Vector3(...a)
const table = (n, fn) => Array.from({ length: n }, (_, i) => fn(i / (n - 1), i))
export function nativeMetal(z, tools) {
  const {
    root,
    item,
    rand,
    tilt,
    metal,
    ampoule,
    mesh,
    group,
    instances,
    rod,
    lathe,
    prism,
    tube,
    round,
    ring,
  } = tools
  const model = { root, title: titles[z], update() {} }
  const oxidise = (m, value) => {
    m.userData.age.value = value
    return m
  }
  const piece = (parent, geometry, m, position, scale = [1, 1, 1], rotation = [0, 0, 0]) => {
    const o = mesh(parent, geometry, m, ...position)
    o.scale.set(...scale)
    o.rotation.set(...rotation)
    return o
  }
  // Unlike an enlarged diagram, these vials have narrow glass walls,
  // gravity-settled fragments and an empty headspace.
  if ([3, 20, 23, 38, 40, 56, 81].includes(z)) {
    const [angle, radius, length] = {
      3: [-0.69, 0.407, 2.58],
      20: [0.86, 0.369, 2.54],
      23: [-0.78, 0.415, 2.51],
      38: [-0.97, 0.414, 2.41],
      40: [-0.81, 0.416, 2.69],
      56: [1.12, 0.397, 2.37],
      81: [-0.69, 0.442, 2.58],
    }[z]
    tilt(0.062, -0.107, angle)
    ampoule(item, radius, length)
    if (z === 3) {
      const lithium = oxidise(metal(0x605f64, 0.48, 0.78, 0x343338, 'torn'), 0.733)
      for (let i = 0; i < 4; i++) {
        const angle = i * 1.57 + 0.39
        const h = rand(1.45, 1.92)
        const strip = billet(0.235, h, 0.098, 0.043, 3 + i, 0.43, 0.021)
        piece(
          item,
          strip,
          lithium,
          [0.194 * cos(angle), h * 0.5 - 1.121, 0.194 * sin(angle)],
          [1, 1, 1],
          [0.048 * sin(angle), angle * 0.39, -0.083 * cos(angle)],
        )
      }
    } else if (z === 20) {
      const m = oxidise(metal(0x948c80, 0.38, 0.61, 0x423a34, 'cast'), 0.416)
      const seeds = []
      for (let j = 0; j < 24; j++) {
        const u = rand(0, tau),
          k = (j - 11) * 0.071 - 0.18
        for (let i = 0; i < 10; i++) {
          const a = i * 2.39994 + u,
            d = sqrt(i / 9) * 0.282
          if (k > 0.53 - 0.53 * d * cos(a)) continue
          const r = rand(0.049, 0.086)
          seeds.push([cos(a) * d, k + rand(-0.038, 0.038), sin(a) * d, r])
        }
      }
      instances(item, fragment(62, 2.52, 0.412, 3), m, seeds.length, (i, o) => {
        const [x, y, w, r] = seeds[i]
        o.position.set(x, y, w)
        o.rotation.set(rand(-3, 3), rand(-3, 3), i * 0.531)
        o.scale.set(r * rand(0.65, 1.1), r * rand(0.66, 1.32), r * 0.86)
        return tint(0xfff9ef, rand(0.46, 1.21))
      })
    } else if (z === 23) {
      const vanadium = metal(0xc9c5ba, 0.286, 0.43, 0x656144, 'oxide')
      for (let i = 0; i < 5; i++) {
        const d = rand(0.213, 0.274)
        const f = piece(
          item,
          fragment(i * 1.7 + 3, 3.5, 0.2, 3),
          vanadium,
          [rand(-0.062, 0.071), -0.849 + i * 0.389, rand(-0.079, 0.064)],
          [d, 0.211, 0.224],
          [rand(-0.31, 0.31), rand(-0.53, 0.66), rand(-0.76, 0.65)],
        )
        const slab = mesh(f, cleavage(0.65), vanadium, 0.11, 0.76, 0.35)
        slab.scale.set(0.73, 0.39, 0.8)
        slab.rotation.x = 0.3
      }
    } else if (z === 38) {
      const strontium = oxidise(metal(0x847264, 0.39, 0.69, 0x2a2528, 'fracture'), 0.621)
      const oil = new T.MeshPhysicalMaterial({
        transparent: true,
        depthWrite: false,
        roughness: 0.13,
        opacity: 0.057,
        color: 0xffeebc,
        side: T.DoubleSide,
      })
      lathe(item, oil, [
        [0, -1.14],
        [0.26, -1.12],
        [0.37, -1.03],
        [0.39, -0.96],
        [0.39, 0.692],
        [0.31, 0.659],
        [0, 0.655],
      ]).renderOrder = 2
      for (let i = 0; i < 4; i++) {
        const a = i * 2.4
        piece(
          item,
          fragment(91 + i, 3.1, 0.35, 12, 1.6),
          strontium,
          [0.165 * cos(a), -0.656 + i * 0.232, 0.161 * sin(a)],
          [0.128, 0.343, 0.17],
          [0.14, -a, 0.205 * sin(a)],
        )
      }
      instances(item, new T.IcosahedronGeometry(1, 1), strontium, 43, (i, o) => {
        const s = rand(0.006, 0.025),
          a = i * 2.412
        o.position.set(0.243 * cos(a), rand(-1.063, -0.95), 0.269 * sin(a))
        o.scale.set(s * 1.48, s, s * rand(0.8, 2.7))
      })
    } else if (z === 40) {
      const m = metal(0x928977, 0.298, 0.725, 0x4b4741, 'fracture')
      for (let i = 0; i < 2; i++) {
        const g = piece(
          item,
          fragment(723 + i, 3.3, 0.39, 17),
          m,
          [0.015 * (1 - 2 * i), -0.644 + i * 0.971, 0.017],
          [0.215, 0.427, 0.235],
          [0.127, 0.42, 0.19],
        )
        instances(g, cleavage(0.7), m, 176, (j, o) => {
          const p = g.geometry.attributes.position
          o.position.fromBufferAttribute(p, Math.floor(rand(0, p.count)))
          const sz = rand(0.021, 0.121)
          o.scale.set(sz, sz * rand(0.45, 0.93), sz)
          o.rotation.set(rand(-2, 2), rand(-1, 1), rand(-0.5, 0.5))
          return tint(0xfdfbec, rand(0.46, 1.2))
        })
      }
    } else if (z === 56) {
      const ba = oxidise(metal(0xa7a39b, 0.372, 0.72, 0x535152, 'cut'), 0.48)
      const g = piece(
        item,
        fragment(41, 3.34, 0.27, 24),
        ba,
        [-0.019, -0.467, 0.014],
        [0.268, 0.439, 0.21],
        [0.01, 0.058, 0.19],
      )
      const flat = g.geometry.attributes.position
      for (let i = 0; i < flat.count; i++) flat.setZ(i, Math.min(flat.getZ(i), 0.636 + 0.155 * flat.getX(i)))
      g.geometry.computeVertexNormals()
    } else if (z === 81) {
      const m = oxidise(metal(0xdddbcd, 0.306, 0.67, 0x636056, 'cast'), 0.36)
      const bar = lathe(item, m, [
        [0, -1.175],
        [0.202, -1.154],
        [0.23, -1.099],
        [0.24, -0.879],
        [0.245, 0.49],
        [0.238, 0.573],
        [0.212, 0.599],
        [0, 0.614],
      ])
      sculpt(bar.geometry, (v, x, y, w) => {
        const p = n3(x * 18, y * 9, w * 18)
        v.x += 0.007 * p
        v.z += 0.012 * p
      })
      for (let i = 0; i < 31; i++) {
        const a = rand(0, tau),
          h = rand(0.114, 1.61)
        const scratch = table(20, (u) =>
          v(0.241 * cos(a + 0.006 * sin(11 * u)), h * u - 1.066, 0.241 * sin(a + 0.006 * sin(11 * u))),
        )
        mesh(item, tube(scratch, rand(0.001, 0.0043), 4, 21), m)
      }
    }
    return model
  }
  switch (z) {
    case 4: {
      // A single honeycomb-backed optical segment in a test mount.
      tilt(0.085, 0.574, -0.062)
      const frame = metal(0xa29d96, 0.32, 0.4, 0x5a5951, 'tool')
      const mirror = metal(0xffac1c, 0.045, 0.011)
      mirror.metalness = 0.866
      mirror.envMapIntensity = 1.74
      prism(item, frame, 6, 1.01, 0.164, 0, 0, -0.173)
      prism(item, mirror, 6, 0.996, 0.029, 0, 0, 0.004)
      for (let i = 0; i < 6; i++) {
        const a = ((i + 0.5) * PI) / 3
        const mount = group(item, 0.882 * cos(a), 0.882 * sin(a), -0.104)
        mount.rotation.z = a
        round(mount, frame, 0.109, 0.26, 0.273, 0.026)
        for (let d of [-1, 1]) prism(mount, frame, 6, 0.024, 0.009, -0.008, d * 0.07, 0.139)
        const rear = group(item, 0.539 * cos(a), 0.539 * sin(a), -0.249)
        rear.rotation.z = a
        round(rear, frame, 0.67, 0.154, 0.087, 0.023)
        for (let j of [-1, 1]) prism(rear, frame, 6, 0.087, 0.082, j * 0.191, 0, -0.114)
      }
      break
    }
    case 12: {
      tilt(0.81, 0.139, -0.58)
      const m = metal(0xbfbeb8, 0.24, 0.285)
      m.side = T.DoubleSide
      const band = new ParametricGeometry(
        (u, w, p) => {
          const t = u * 5.17 - 2.27
          const r = 0.876 + (w - 0.5) * 0.24 * cos(t * 0.53)
          p.set(r * cos(t), 0.44 * sin(t) + 0.182 * (w - 0.5) + 0.117 * cos(2 * t), r * sin(t))
        },
        211,
        10,
      )
      mesh(item, band, m)
      for (const side of [0, 10])
        mesh(
          item,
          tube(
            table(212, (u, i) => v().fromBufferAttribute(band.attributes.position, i + 212 * side)),
            0.005,
            5,
          ),
          m,
        )
      break
    }
    case 13: {
      // The broad folds buckle independently from the small crushing marks.
      // Rolled-over edges return into the ball, exposing both sides of the foil.
      tilt(-0.086, -0.214, -0.051)
      const al = metal(0xb7bdc9, 0.136, 0.125, 0x897f78, 'rolled')
      const g = new T.SphereGeometry(1, 201, 138)
      sculpt(g, (v, x, y, z) => {
        const a = n3(1.4 * x, 1.87 * y, 1.8 * z)
        const b = abs(n3(3 * x + 0.3 * a, 3 * y + 0.4 * a, 3 * z - a))
        const c = abs(n3(9 * x + b, 8 * y, 8 * z + a))
        const k = n3(37 * x, 32 * y, 35 * z)
        const r = 0.87 + 0.252 * a - 0.286 * b + 0.103 * c + 0.029 * k
        const h = 0.267 * n3(x * 4, y * 2, z * 2)
        v.set(r * x * 1.137 + 0.319 * h, 0.72 * r * y + 0.081 * x + 0.231 * h, r * z * 0.653 - 0.287 * h)
      })
      mesh(item, g, al)
      const torn = metal(0xcdcdd6, 0.082, 0.077, 0x898277, 'rolled')
      torn.side = T.DoubleSide
      for (let j = 0; j < 43; j++) {
        const a = rand(-0.231, 0.574),
          u = rand(-0.867, 0.849),
          f = rand(3, 9)
        const centre = v(rand(-0.65, 0.65), rand(-0.429, 0.472), j % 3 ? 0.389 : -0.397)
        const r = rand(0.203, 0.514)
        const curl = new ParametricGeometry(
          (s, w, p) => {
            const x = 2 * s - 1,
              y = 2 * w - 1
            const q = x * 0.89 + y * 0.43
            const folded =
              0.308 * abs(q + 0.27 * sin(f * y) + u) -
              0.229 * abs(y + u * 0.5) +
              0.08 * abs(n3(10 * s, j, 4 * w))
            const wrap = sin(PI * s) * sin(0.189 + 2.69 * w)
            const z = 0.347 * wrap + 0.137 * sin(5.14 * x + s + a) * wrap + 0.153 * n3(3 * x, j, 2 * y)
            p.set(
              r * (x + 0.073 * sin(y * 5) - 0.69 * folded),
              r * 0.539 * (y - 0.132 * abs(q) + 0.374 * folded),
              r * (z + folded - 0.31 * (x * x + y * y)),
            )
          },
          29,
          18,
        )
        const face = mesh(item, curl, torn, ...centre.toArray())
        face.rotation.set((j % 3 ? 0 : PI) + rand(-0.537, 0.475), rand(-0.614, 0.581), rand(-2.61, 2.72))
      }
      break
    }
    case 26: {
      // Numerically follow the planar field of two poles; the chain density,
      // orientations and grain lengths all depend on the field geometry.
      tilt(-0.04, 0.125, -0.139)
      const dark = metal(0x68635e, 0.573, 0.619, 0x3b3938, 'fracture')
      const paper = new T.MeshStandardMaterial({ color: 0x9b968a, roughness: 0.982 })
      round(item, paper, 2.424, 1.673, 0.028, 0.014, 0, 0, -0.033)
      const particles = []
      for (let side of [1, -1])
        for (let j = 0; j < 131; j++) {
          const angle = rand(0.02, PI - 0.011)
          let x = -0.287 + 0.069 * cos(angle),
            y = side * 0.058 * sin(angle)
          for (let i = 0; i < 132; i++) {
            const d1 = pow((x + 0.287) ** 2 + y * y + 0.0007, -1.5)
            const d2 = pow((x - 0.287) ** 2 + y * y + 0.0007, -1.5)
            const a = Math.atan2(y * (d1 - d2), (x + 0.287) * d1 - (x - 0.287) * d2)
            const step = rand(0.014, 0.037)
            x += step * cos(a)
            y += step * sin(a)
            if (abs(x) > 1.163 || abs(y) > 0.791 || Math.hypot(x - 0.287, y) < 0.046) break
            const scatter = rand(0.002, 0.022)
            if (rand() > 0.31)
              particles.push([
                (j % 2 ? x : -x) + rand(-scatter, scatter),
                y + rand(-scatter, scatter),
                (j % 2 ? a : -a) + rand(-0.256, 0.256),
              ])
          }
        }
      for (let k of [-1, 1])
        for (let i = 0; i < 1733; i++) {
          const a = rand(0, tau),
            r = 0.099 * sqrt(rand())
          particles.push([k * 0.287 + r * cos(a), r * sin(a), a + rand(-0.38, 0.38)])
        }
      for (let i = 0; i < 2105; i++) particles.push([rand(-1.181, 1.181), rand(-0.793, 0.793), rand(0, tau)])
      instances(item, new T.OctahedronGeometry(1, 0), dark, particles.length, (i, o) => {
        const [x, y, a] = particles[i]
        const k = Math.min(1, Math.hypot(abs(x) - 0.287, y) * 6)
        o.position.set(x, y, -0.011 + rand(0, 0.019) * (1.2 - k))
        o.scale.set(rand(0.006, 0.018), rand(0.0017, 0.0051), 0.0027)
        o.rotation.z = a
        return tint(0xa5a195, rand(0.36, 0.862))
      })
      break
    }
    case 29: {
      tilt(-0.264, 0.187, -0.121)
      const copper = oxidise(metal(0xca8347, 0.347, 0.521, 0x80724f, 'fracture'), 0.577)
      const nodes = []
      const limb = (x, y, t, a, l, r, n, rank) => {
        for (let i = 0; i < n; i++) {
          const f = i / n,
            w = r * (1 - 0.681 * f) * rand(0.68, 1.25)
          x += (cos(a) * l) / n
          y += (sin(a) * l) / n
          t += rand(-0.034, 0.034)
          a += rand(-0.193, 0.202)
          nodes.push([x, y, t, a, w])
          if (rank > 0 && i % 3 === 1)
            limb(
              x,
              y,
              t,
              a + rand(0.593, 1.141) * (i % 2 ? 1 : -1),
              l * rand(0.18, 0.43),
              r * 0.54,
              7,
              rank - 1,
            )
        }
      }
      limb(-0.612, -0.097, 0.024, 0.269, 1.811, 0.162, 24, 2)
      limb(-0.463, -0.118, -0.045, 2.23, 0.85, 0.117, 12, 2)
      limb(-0.428, -0.021, 0.066, -2.73, 0.623, 0.074, 9, 1)
      instances(item, fragment(29.7, 3.34, 0.339, 2), copper, nodes.length * 3, (i, o) => {
        const [x, y, t, a, w] = nodes[Math.floor(i / 3)]
        const s = w * (i % 3 ? rand(0.51, 0.927) : 1)
        o.position.set(x + w * rand(-0.37, 0.31), y + w * rand(-0.43, 0.541), t + w * rand(-0.65, 0.629))
        o.scale.set(s, s * 0.896, s)
        o.rotation.set(rand(-1, 1), rand(-1, 1), a)
        return tint(0xffedb2, rand(0.48, 1.21))
      })
      const micro = oxidise(metal(0xb58851, 0.394, 0.791, 0x646752, 'porous'), 0.473)
      instances(item, new T.IcosahedronGeometry(1, 0), micro, nodes.length * 16, (i, o) => {
        const [x, y, t, a, w] = nodes[Math.floor(i / 16)]
        const r = rand(0.193, 0.589) * w,
          d = rand(0, tau),
          h = rand(-1, 1),
          b = w * 1.068 * sqrt(1 - h * h)
        o.position.set(x + b * cos(d), y + b * sin(d), t + w * h)
        o.rotation.set(h, d, a)
        o.scale.set(r, r * 0.767, r)
        return tint(0xfff2bd, rand(0.37, 1.26))
      })
      break
    }
    case 21:
    case 22:
    case 39:
    case 42:
    case 72: {
      const [w, h, d, factor, angle, colour] = {
        21: [0.579, 0.739, 0.42, 0.38, -0.194, 0xb69f63],
        22: [0.985, 0.453, 0.42, 0.31, 0.132, 0xcfc3ad],
        39: [0.614, 0.678, 0.385, 0.194, -0.7, 0xc1b9aa],
        42: [0.435, 0.914, 0.352, 0.183, -0.84, 0xdbd6cf],
        72: [0.865, 0.511, 0.437, 0.34, 0.215, 0xc6c2b4],
      }[z]
      tilt(0.342, -0.427, angle)
      const core = metal(colour, 0.301, 0.55, 0x645235, z === 42 ? 'oxide' : 'fracture')
      const rough = mesh(
        item,
        fragment(11.98 * z, z === 72 ? 2.9 : 5.21, factor, 22, z === 42 ? 4 : 1.57),
        core,
      )
      rough.scale.set(w, h, d)
      const p = rough.geometry.attributes.position
      // Tabular facets on titanium, axial grains on molybdenum and yttrium,
      // radial rough crusts on hafnium. The seed points lie on the skin.
      const faces = metal(colour, z === 42 ? 0.188 : 0.231, 0.41, 0x867346, z === 42 ? 'oxide' : 'crystal')
      const crystal =
        z === 22
          ? fragment(0.649, 3.114, 0.201, 1)
          : z === 21
            ? fragment(2.14, 2.91, 0.377, 1, 2.89)
            : z === 72
              ? fragment(21.36, 4.119, 0.271, 1)
              : cleavage(0.78)
      const tips = []
      const count = { 21: 522, 22: 514, 39: 662, 42: 531, 72: 411 }[z]
      instances(item, crystal, faces, count, (i, o) => {
        const k = Math.floor(rand(0, p.count))
        const x = p.getX(k) * w,
          y = p.getY(k) * h,
          t = p.getZ(k) * d
        o.position.set(x, y, t)
        const s = rand(0.012, 0.085),
          a = rand(0.612, 1.141)
        if (z === 22) {
          o.scale.set(s * 1.07, s * rand(0.69, 1.314), s * 1.118)
          o.rotation.set(rand(-0.82, 0.81), rand(-1.61, 1.61), rand(-0.44, 0.81))
        } else if (z === 42 || z === 39) {
          o.scale.set(s * 0.612, s * (z === 42 ? 6.822 : 3.61), s * 0.631)
          o.rotation.set(rand(-0.087, 0.087), rand(-0.61, 0.61), rand(-0.084, 0.064))
        } else {
          o.scale.set(s, s * rand(0.67, 1.214), s * 0.77)
          o.rotation.set(rand(-1.2, 1.2), i * 0.78, z === 21 ? rand(-0.36, 0.36) : rand(-1.6, 1.61))
        }
        tips.push([x, y, t, s])
        return tint(0xfff9ee, a * (0.495 + 0.46 * abs(t / d)))
      })
      if (z !== 39 && z !== 42) {
        // Secondary overgrowth occurs on walls and ledges, with a preferred
        // axis for scandium and broad intergrown lamellae for hafnium.
        const bright = metal(colour, z === 22 ? 0.147 : 0.193, 0.227, 0x564a3b, 'crystal')
        instances(item, fragment(2.946, 3.1, 0.226, 0), bright, tips.length * 7, (j, o) => {
          const [x, y, t, r] = tips[Math.floor(j / 7)]
          const u = rand(-1, 1),
            a = 2.39996 * j,
            k = sqrt(1 - u * u)
          o.position.set(x + r * k * cos(a), y + r * k * sin(a), t + r * u)
          const w = r * rand(0.092, 0.413)
          o.scale.set(w, w * rand(0.271, 1.419), w * rand(0.564, 1.266))
          o.rotation.set(rand(-1.33, 0.87), rand(-1.993, 1.13), rand(-0.964, 1.34))
          return tint(0xfff9e4, rand(0.627, 1.09))
        })
        instances(item, cleavage(0.845), bright, tips.length, (j, o) => {
          const [x, y, t, r] = tips[j]
          o.position.set(x, y, t)
          o.scale.set(r * (z === 72 ? 1.49 : 0.95), r * (z === 21 ? 1.968 : 0.376), r)
          o.rotation.set(rand(-0.637, 1.103), rand(-0.561, 0.641), rand(-0.501, 0.369))
        })
      }
      if (z === 39 || z === 42)
        instances(item, new T.BoxGeometry(1, 1, 1), faces, 177, (i, o) => {
          const th = rand(0, tau),
            rad = rand(0.85, 1.002)
          o.position.set(w * cos(th) * rad, rand(-0.23, 0.23), d * sin(th) * rad)
          o.scale.set(rand(0.016, 0.055), rand(0.79, 1.807) * h, rand(0.008, 0.062))
          o.rotation.y = -th
          o.rotation.z = rand(-0.057, 0.049)
          return tint(0xfffcf8, rand(0.72, 1.15))
        })
      break
    }
    case 25: {
      tilt(-0.076, -0.226, -0.052)
      const m = oxidise(metal(0x796e5d, 0.406, 0.61, 0x413e3f, 'torn'), 0.37)
      for (let i = 0; i < 2; i++) {
        const g = fragment(25.9 + i, 3.81, 0.203, 28, 2.7)
        sculpt(g, (v, x, y, t) => {
          v.y = Math.min(0.63 - 0.16 * x - 0.12 * t, y)
          v.z = Math.max(-0.67 + 0.14 * x, t)
        })
        piece(
          item,
          g,
          m,
          [i ? 0.638 : -0.561, i ? -0.073 : 0.068, 0.04],
          [i ? 0.387 : 0.473, 0.42, 0.53],
          [0.35, i ? -0.594 : 0.38, i ? 0.381 : -0.38],
        )
      }
      break
    }
    case 28: {
      tilt(0.433, -0.131, -0.071)
      const ni = metal(0xb2ab96, 0.283, 0.465, 0x534f47, 'torn')
      const g = new T.CylinderGeometry(0.761, 0.738, 1.345, 182, 110, false)
      sculpt(g, (v, x, y, t) => {
        const rim = 1 - Math.pow(Math.abs(y) / 0.6725, 5)
        const fracture = Math.max(0, n3(x * 3.4, y * 2.71, t * 3) + 0.44 * n3(11 * x, 10 * y, 11 * t))
        const chip = Math.max(0, 1 - ((x - 0.34) ** 2 + (y - 0.63) ** 2 + (t - 0.64) ** 2) / 0.129)
        const k = 1 - 0.236 * rim * fracture - 0.26 * chip + 0.032 * n3(x * 12, y * 9, t * 11) * rim
        v.x *= k
        v.z *= k
      })
      const top = metal(0x958c78, 0.453, 0.616, 0x7c7557, 'cut')
      mesh(item, g, [ni, top, top])
      break
    }
    case 41: {
      tilt(-0.31, 0.127, 0.046)
      const cols = [0xc5b7a2, 0xd3c9b3, 0xbcb7a7, 0xe7dbc4]
      for (let i = 0; i < 4; i++) {
        const m = metal(cols[i], 0.45 - 0.084 * i, 0.72 - 0.155 * i, 0x7c7454, i < 2 ? 'torn' : 'tool')
        const piece = group(item, (i - 1.5) * 0.205, -0.642, (3 - i) * 0.036)
        piece.rotation.z = (1.5 - i) * 0.43
        mesh(piece, billet(0.413, 1.228, 0.033, 0.009, 2.421 * i, 0.356, 0.039), m, 0, 0.613)
      }
      break
    }
    case 43: {
      tilt(0.36, 0.221, 1.242)
      const foil = metal(0xe8bb69, 0.328, 0.53, 0x817144, 'rolled')
      const coat = metal(0xaaa69e, 0.431, 0.617, 0x6f5f4c, 'cut')
      const g = new T.BoxGeometry(0.317, 2, 0.032, 19, 112, 1)
      sculpt(g, (v, x, y, t) => {
        v.z += 0.115 * y * y - 0.017 * x * y + 0.0014 * n3(36 * x, 16 * y, 5)
      })
      mesh(item, g, foil)
      const plate = new ParametricGeometry(
        (u, v, p) => {
          const x = (u - 0.5) * 0.311,
            y = (v - 0.5) * 1.974
          p.set(x, y, 0.021 + 0.115 * y * y - 0.017 * x * y + 0.003 * n3(x * 41, y * 11, 2))
        },
        29,
        89,
      )
      coat.side = T.DoubleSide
      mesh(item, plate, coat)
      break
    }
    case 44:
    case 46:
    case 78: {
      const m = metal(z === 78 ? 0xd6cdb7 : 0xd1cbc2, z === 44 ? 0.126 : 0.16, 0.195, 0x927f65, 'crystal')
      tilt(z === 78 ? 0.395 : 0.15, -0.251, z === 46 ? 0.769 : z === 78 ? -0.122 : -0.462)
      const shapes =
        z === 44
          ? fragment(7.13, 3.8, 0.211, 2, 2)
          : z === 46
            ? fragment(1.29, 3, 0.327, 3)
            : sculpt(new RoundedBoxGeometry(1, 1, 1, 1, 0.043), (p, x, y, t) => {
                p.x += y * 0.153
                p.y += x * 0.139
                p.z += 0.067 * x * y
              })
      const sites = []
      const branch = (x, y, t, angle, length, n, width, depth) => {
        for (let i = 0; i < n; i++) {
          const r = width * (1 - (0.65 * i) / n)
          x += (sin(angle) * length) / n
          y += (cos(angle) * length) / n
          t += rand(-0.08, 0.08)
          sites.push([x, y, t, angle, r])
          if (i % 3 === 1 && depth > 0)
            branch(
              x,
              y,
              t,
              angle + rand(0.73, 1.33) * (i % 2 ? 1 : -1),
              0.39 * length,
              6,
              width * 0.55,
              depth - 1,
            )
        }
      }
      if (z === 44) {
        branch(-0.096, -0.63, 0.03, 0.426, 1.143, 8, 0.37, 1)
        branch(0.03, -0.37, 0.143, -0.721, 0.75, 6, 0.224, 1)
        branch(0.21, -0.39, 0.16, 0.851, 1.23, 8, 0.148, 1)
      }
      if (z === 46) {
        branch(0.017, -0.963, 0.076, 0.19, 1.76, 21, 0.14, 2)
        branch(0.03, -0.91, -0.11, -0.52, 0.66, 9, 0.151, 2)
      }
      if (z === 78) {
        branch(-0.953, -0.19, 0.09, 1.465, 1.748, 13, 0.29, 2)
        branch(0.14, -0.236, 0.08, -0.212, 0.874, 8, 0.147, 1)
      }
      instances(item, shapes, m, sites.length * 4, (i, o) => {
        const [x, y, t, a, r] = sites[Math.floor(i / 4)]
        const s = i % 4 === 0 ? r : r * rand(0.11, 0.68)
        o.position.set(x + r * rand(-0.54, 0.54), y + r * rand(-0.31, 0.33), t + r * rand(-0.72, 0.69))
        if (z === 44) o.scale.set(s * 0.71, s * rand(0.891, 1.647), s * 0.641)
        if (z === 46) o.scale.set(s * 0.981, s * 1.24, s)
        if (z === 78) o.scale.set(s * rand(0.94, 2.3), s * rand(0.81, 1.56), s * rand(0.104, 0.52))
        o.rotation.set(rand(-0.44, 0.62), rand(-0.66, 0.65), -a + rand(-0.512, 0.49))
        return tint(0xfffdf8, rand(0.46, 1.08))
      })
      if (z === 44 || z === 78) {
        const grain = metal(z === 78 ? 0xe5dbce : 0xa19e99, 0.147, 0.28, 0x656051, 'crystal')
        instances(item, cleavage(0.798), grain, sites.length * 17, (j, o) => {
          const [x, y, t, a, r] = sites[Math.floor(j / 17)]
          const angle = rand(-3, 3),
            s = r * rand(0.057, 0.284)
          o.position.set(x + r * 0.846 * cos(angle), y + r * 0.98 * sin(angle), t + r * rand(-0.726, 0.722))
          o.rotation.set(rand(-0.345, 0.27), rand(-0.321, 0.54), -a + rand(-0.17, 0.173))
          o.scale.set(s * 1.134, s * rand(0.73, 2.4), s)
          return tint(0xfffcfa, rand(0.458, 1.14))
        })
      }
      break
    }
    case 45:
    case 75: {
      tilt(0.297, 0.094, z === 45 ? -0.263 : 0.059)
      const m = metal(z === 45 ? 0xe5e4e3 : 0xa9a597, z === 45 ? 0.08 : 0.154, 0.088, 0x8c846c, 'mirror')
      const g = button(rand, z === 45 ? 1.01 : 0.346, z === 45 ? 26 : 4)
      sculpt(g, (v, x, y, t) => {
        const dent = exp(-((x - 0.31) ** 2 + (y + 0.159) ** 2) / 0.031)
        if (t > 0.17) v.z -= dent * (z === 45 ? 0.137 : 0.221)
        if (z === 45) v.x += 0.13 * y * t - 0.13 * y * y
      })
      piece(item, g, m, [0, 0, 0], [1, z === 45 ? 0.924 : 0.907, z === 45 ? 0.9 : 0.846])
      m.envMapIntensity = z === 45 ? 0.91 : 0.61
      if (z === 45)
        instances(item, new T.IcosahedronGeometry(1, 1), m, 34, (i, o) => {
          const a = rand(-0.4, 1.514),
            y = rand(-0.452, 0.354)
          const r = sqrt(1 - y * y),
            s = rand(0.006, 0.054)
          o.position.set(r * cos(a) - 0.06, y, r * sin(a) * 0.89)
          o.scale.set(s, 0.89 * s, s * 1.15)
        })
      break
    }
    case 47: {
      tilt(0.231, -0.253, -0.093)
      const m = metal(0xdfdbcc, 0.209, 0.231, 0x68584e, 'crystal')
      const sites = []
      function step(x, y, t, heading, r, len, n, rank) {
        for (let j = 0; j < n; j++) {
          const k = 1 - j / n,
            w = r * (0.39 + k * 0.61) * rand(0.72, 1.213)
          x += (cos(heading) * len) / n
          y += (sin(heading) * len) / n
          t += rand(-0.046, 0.048)
          sites.push([x, y, t, w, heading])
          if (rank > 0 && j % 3 === 1)
            step(x, y, t, heading + (j % 2 ? 1 : -1) * rand(0.937, 1.084), r * 0.57, len * 0.36, 6, rank - 1)
        }
      }
      step(-1.01, -0.629, 0.05, 0.893, 0.12, 1.37, 12, 2)
      step(-0.478, 0.236, -0.041, -0.478, 0.152, 1.545, 12, 2)
      step(0.272, -0.149, 0.082, 0.844, 0.103, 0.609, 6, 1)
      const corners = sculpt(new RoundedBoxGeometry(1, 1, 1, 1, 0.036), (v, x, y, t) => {
        v.x += 0.21 * y - 0.061 * t + 0.051 * n3(x * 9, y * 7, 2.1)
        v.y += 0.109 * x + 0.031 * t + 0.039 * n3(y * 3, x * 11, 3)
        v.z += 0.117 * x * y
      })
      instances(item, corners, m, sites.length * 3, (i, o) => {
        const [x, y, t, r, a] = sites[Math.floor(i / 3)]
        const layer = i % 3,
          w = r * (2.45 - layer * 0.553)
        o.position.set(x + layer * 0.184 * r, y - 0.061 * r * layer, t + layer * r * 0.223)
        o.scale.set(w * rand(0.76, 1.31), 0.715 * w * rand(0.61, 1.15), 0.44 * r)
        o.rotation.set(rand(-0.414, 0.192), rand(-0.239, 0.347), a + rand(-0.071, 0.133))
        return tint(0xfffdfa, rand(0.751, 1.34))
      })
      instances(item, fragment(17.2, 3.18, 0.162, 0), m, sites.length * 7, (j, o) => {
        const [x, y, t, r, a] = sites[Math.floor(j / 7)],
          w = rand(0.123, 0.527) * r
        o.position.set(x + r * rand(-0.817, 0.933), y + r * rand(-0.912, 0.921), t + r * rand(-0.51, 0.54))
        o.scale.set(w, w * rand(0.499, 1.118), w * rand(0.216, 0.873))
        o.rotation.set(rand(-0.28, 0.29), rand(-0.531, 0.421), a)
        return tint(0xfff9ef, rand(0.722, 1.18))
      })
      break
    }
    case 48: {
      tilt(0.371, -0.14, -0.851)
      const m = metal(0xd0d0c6, 0.192, 0.217, 0x837779, 'cast')
      const g = button(rand, 1.911, 38)
      sculpt(g, (v, x, y, t) => {
        const d = pow(Math.max(0, -y), 2)
        v.y -= 0.231 * d
        v.x *= 1 - 0.242 * y - 0.854 * d
        v.z -= 0.133 * n3(6 * x, 7 * y, 5 * t)
      })
      piece(item, g, m, [0, 0.31, 0], [0.589, 0.826, 0.466])
      piece(item, button(rand, 1.87, 16), m, [0.081, -0.513, 0.014], [0.223, 0.415, 0.21])
      piece(item, button(rand, 2.32, 10), m, [0.091, -0.931, 0.023], [0.176, 0.215, 0.172])
      break
    }
    case 73: {
      tilt(0.431, -0.372, 0.226)
      const m = metal(0xb0a899, 0.31, 0.515, 0x524d4c, 'torn')
      for (let i = 0; i < 2; i++) {
        const g = fragment(6.29 + i, 5.66, 0.219, 29, 3)
        sculpt(g, (v, x, y, t) => {
          v.z += 0.21 * sin(16 * x + 2 * y + 1.2 * sin(y * 4)) + 0.25 * x * y
        })
        piece(
          item,
          g,
          m,
          [-0.139 + i * 0.231, -0.18 + i * 0.31, i * 0.219],
          [0.782, 0.546, 0.163],
          [0.17, -0.04, i ? 0.152 : -0.284],
        )
      }
      break
    }
    case 74: {
      tilt(0.274, -0.182, -0.686)
      const glass = new T.MeshPhysicalMaterial({
        color: 0xd5caba,
        roughness: 0.087,
        metalness: 0.39,
        transparent: true,
        opacity: 0.188,
        depthWrite: false,
        side: T.DoubleSide,
      })
      const m = metal(0x705542, 0.305, 0.34)
      const bulb = lathe(
        item,
        glass,
        table(52, (u) => [
          0.815 * sin(PI * u) * (0.87 + 0.18 * u),
          0.196 - 0.76 * cos(PI * u) - 0.378 * pow(1 - u, 5),
        ]),
      )
      bulb.renderOrder = 5
      rod(item, m, 0.295, 0.413, 0, -0.927)
      for (let j = 0; j < 6; j++) ring(item, m, 0.297, 0.036, 0, -1.076 + 0.063 * j).rotation.x = PI / 2
      rod(item, glass, 0.104, 0.614, 0, -0.469)
      const hot = new T.MeshBasicMaterial({ color: 0xfff4ce, toneMapped: false })
      for (let j of [-1, 1]) {
        mesh(item, tube([v(j * 0.042, -0.54, 0), v(j * 0.068, -0.142, 0), v(j * 0.291, 0.221, 0)], 0.012, 8), m)
      }
      const filament = table(424, (u) =>
        v(0.58 * (u - 0.5), 0.221 - 0.036 * sin(u * PI) + 0.014 * cos(31 * tau * u), 0.014 * sin(u * 31 * tau)),
      )
      mesh(item, tube(filament, 0.005, 7, 717), hot)
      const light = addGlow(item, mesh)
      light.position.y = 0.205
      const lamp = new T.PointLight(0xffb642, 0.58, 1.881, 1.3)
      lamp.position.y = 0.19
      item.add(lamp)
      break
    }
    case 77: {
      tilt(0.248, -0.247, -0.187)
      const m = metal(0xd9c9ae, 0.212, 0.354, 0x80755f, 'cast')
      for (let i = 0; i < 13; i++) {
        const a = i * 2.397,
          r = 0.267 * sqrt(i)
        const g = fragment(773 + i, 2.61, 0.208, 6, 1.71)
        sculpt(g, (v, x, y, t) => {
          v.x *= 1 - 0.29 * y
          v.z += 0.34 * y * y
        })
        const w = rand(0.072, 0.132)
        piece(
          item,
          g,
          m,
          [r * cos(a), r * sin(a) * 0.661, rand(-0.11, 0.14)],
          [w, w * rand(1.27, 2.114), w * 0.911],
          [rand(-0.46, 0.51), rand(-0.37, 0.45), a],
        )
      }
      break
    }
    case 82: {
      tilt(0.877, 0.163, 0.206)
      const lead = metal(0x756e65, 0.373, 0.547, 0x5b5653, 'cast')
      const m = metal(0x645e54, 0.544, 0.708, 0x777568, 'porous')
      const g = button(rand, 0.56, 19)
      sculpt(g, (v, x, y, t) => {
        const r = sqrt(x * x + t * t)
        const edge = Math.max(0, r - 0.542)
        v.y = Math.min(0.674 + 0.311 * edge, y) - 0.069 * exp(-r * r * 5)
        v.x *= 1.115 + 0.081 * t
        v.z *= 0.967 + 0.046 * x
        v.y += 0.036 * edge * sin(58 * Math.atan2(x, t) + r * 4)
      })
      piece(item, g, lead, [0, -0.09, 0], [1, 0.538, 1])
      const surface = new T.CircleGeometry(0.697, 148)
      sculpt(surface, (v, x, y) => {
        v.x *= 1.106 + 0.045 * sin(y * 4.3)
        v.y *= 0.977 + 0.043 * x
        v.z += 0.033 * (x * x + y * y)
      })
      piece(item, surface, m, [0, 0.257, 0], [1, 1, 1], [-PI / 2, 0, 0])
      break
    }
  }
  return model
}
function addGlow(parent, mesh) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec2 vUV;
    void main(){vec2 dir=normalize(modelViewMatrix[0].xy+vec2(.000001,0.));vUV=mat2(dir.x,-dir.y,dir.y,dir.x)*(uv-.5)+.5;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
    p.xy+=position.xy*length(modelViewMatrix[0].xyz);gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec2 vUV;
  void main(){vec2 q=(vUV-.5)*2.;float a=dot(q,q);
  vec3 tone=vec3(1.34,.71,.17)*(.546*exp(-a*4.)+.711*exp(-a*39.))+vec3(1.,.9,.68)*1.39*exp(-q.y*q.y*198.-q.x*q.x*14.);
  gl_FragColor=vec4(tone, .977*(1.-smoothstep(.518,1.,a)));}`,
  })
  const light = mesh(parent, new T.PlaneGeometry(1.79, 1.79), material)
  light.renderOrder = 6
  light.userData.skipBounds = true
  return light
}
