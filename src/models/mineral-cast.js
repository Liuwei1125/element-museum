import * as T from 'three'
import { field, mineralMetal } from './mineral-field.js'
const { cos, sin, exp, PI, pow, abs, max, hypot, atan2, round } = Math
const tau = PI * 2
const ramp = (v, a, b) => T.MathUtils.smoothstep(v, a, b)
function lathe(root, m, p) {
  const g = new T.LatheGeometry(
    p.map(([x, h]) => new T.Vector2(x, h)),
    164,
  )
  root.add(new T.Mesh(g, m))
}
function wheel(root, m, r, t, y) {
  const o = new T.Mesh(new T.TorusGeometry(r, t, 8, 130), m)
  o.rotation.x = PI * 0.5
  o.position.y = y
  root.add(o)
  return o
}
export function telluriumDisc() {
  const root = new T.Group()
  const rim = mineralMetal(0xb9b6ae, 0.299, 0.91, 0.007, 0.74)
  lathe(root, rim, [
    [0, -0.167],
    [0.944, -0.167],
    [0.998, -0.109],
    [1, -0.033],
    [0.996, 0.018],
    [0.966, 0.039],
    [0, 0.039],
  ])
  wheel(root, rim, 0.987, 0.012, 0.024)
  const facets = mineralMetal(0xb1b0ab, 0.274, 0.94, 0.008, 0.9, 0, -0.24)
  // A square field of hopper-like bands in a round cast pellet. Different
  // dominant directions scatter the strip reflection at coherent angles.
  const n = 163,
    verts = [],
    idx = [],
    color = []
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= n; j++) {
      const u = (i / n) * 2 - 1,
        v = (j / n) * 2 - 1
      const x = 0.975 * u * Math.sqrt(1 - v * v * 0.5),
        z = 0.975 * v * Math.sqrt(1 - u * u * 0.5)
      const k = field(x * 12, z * 12, 0.97)
      const f = max(abs(x), abs(z))
      const p =
        f < 0.544
          ? (z > 0.05 + x * 0.37 ? x : z) + 0.005 * k
          : f < 0.747
            ? f
            : x * z > 0
              ? x + z * 0.41
              : z - x * 0.121
      const ct = p * (f < 0.74 ? 10 : 16)
      const ridge = abs(ct - round(ct))
      const rough = field(x * 66, z * 48, 0.56)
      const h =
        0.072 +
        0.0149 * k +
        0.0086 * rough +
        (1 - ramp(ridge, 0.019, 0.21)) * 0.033 +
        0.008 * pow(abs(cos(21 * p)), 3)
      const light = 0.716 + 0.16 * sin(14 * p) + 0.19 * k + 0.18 * rough + 0.24 * (1 - ramp(ridge, 0.046, 0.25))
      verts.push(x, h, z)
      color.push(light, light, light)
      if (i < n && j < n) {
        const a = i * (n + 1) + j,
          b = a + n + 1
        idx.push(a, a + 1, b, b, a + 1, b + 1)
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  facets.vertexColors = true
  root.add(new T.Mesh(g, facets))
  root.rotation.set(1.416, 0.297, -0.028)
  return { root, title: '碲的凝固晶区' }
}

export function tinSplash() {
  const root = new T.Group()
  const g = new T.SphereGeometry(1, 296, 116),
    p = g.attributes.position
  const m = mineralMetal(0x949f9d, 0.154, 0.969, 0.00151, 0.71)
  const shoots = []
  for (let i = 0; i < 24; i++) {
    const angle = (tau * i) / 24 + 0.114 * sin(i * 7)
    shoots.push({
      angle,
      strength: 0.027 + 0.134 * pow(0.5 + 0.5 * cos(19.2 * i), 4),
      width: 0.012 + 0.026 * (0.5 + 0.5 * sin(7.21 * i)),
    })
  }
  const rim = (a) =>
    0.92 +
    0.025 * sin(3 * a) +
    0.034 * cos(6 * a) +
    0.036 * sin(5 * a - 0.6) +
    0.026 * sin(13 * a) +
    0.016 * cos(21 * a) +
    0.016 * sin(35 * a)
  const tip = new T.SphereGeometry(1, 20, 12)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      a = atan2(z, x),
      d = hypot(x, z)
    const out = ramp(d, 0.79, 0.993)
    let r = rim(a)
    for (const s of shoots) {
      const da = abs(atan2(sin(a - s.angle), cos(a - s.angle)))
      if (da < 0.12) r += s.strength * exp(-((da / s.width) ** 2))
    }
    const radius = 1 + out * (r - 1)
    const vein =
      field(x * 4.7, z * 5.2, 0.794) +
      0.36 * field(x * 24, z * 21, 0.23) +
      0.083 * d * sin(15 * a + 0.44 * cos(6 * x))
    const h =
      y * 0.129 +
      0.012 * vein * (1 - out) +
      0.066 * exp(-(((d - 0.913) / 0.067) ** 2)) +
      0.022 * sin(a * 13) * out
    p.setXYZ(i, x * radius, h, z * radius)
  }
  g.computeVertexNormals()
  root.add(new T.Mesh(g, m))
  for (const s of shoots) {
    const o = new T.Mesh(tip, m),
      r = rim(s.angle) + s.strength * 0.793 - 0.025
    o.position.set(r * cos(s.angle), 0.018 * sin(s.angle * 13), r * sin(s.angle))
    o.scale.setScalar(0.021 + 0.095 * s.strength)
    root.add(o)
  }
  root.rotation.set(1.326, 0.25, 0.116)
  m.envMapIntensity = 0.77
  return { root, title: '凝固的锡滴', exposure: 0.61 }
}

// One closed ring topology from pole to pole. Both torn raised lips grow out
// of the domed metal pool. Reusing the same vertices and normals across the
// transition avoids a hard intersection between two independently lit sheets.
export function galliumShell(root) {
  const metal = mineralMetal(0xb7c3c8, 0.202, 0.966, 0.0021, 0.47, 0, -0.08)
  metal.envMapIntensity = 0.946
  // Keep tiny cast recesses attached to the cold metal. As each lip folds
  // down its dimples flatten before the last smooth pool is revealed.
  const compile = metal.onBeforeCompile
  metal.customProgramCacheKey = () => 'gallium-cast-85'
  metal.onBeforeCompile = (s) => {
    compile(s)
    s.vertexShader =
      'attribute vec3 shell; varying vec3 cold;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n cold=shell;')
    s.fragmentShader =
      'varying vec3 cold;\n' +
      s.fragmentShader
        .replace(
          '#include <emissivemap_fragment>',
          `
      float ridge=smoothstep(-.11,.49,cold.y);
      vec3 local=mat3(.800,-.360,.480, .600,.48,-.64, 0.,.80,.60)*
           (cold+vec3(2.,3.,4.))*vec3(65.,59.,63.);
      float polish=smoothstep(.26,.76,mfN(cold*4.14)+.17*chipped);
      float maskGa=1.-smoothstep(.12,.82,max(length(dFdx(local)),length(dFdy(local))));
      float pitsGa=mfN(local+.83*mfN(local*.43))*.722+mfN(local.zxy*1.754)*.278;
      float dent=smoothstep(.425,.735,pitsGa);
      float edgeGa=1.-smoothstep(.04,.174,abs(pitsGa-.49));
      float reliefGa=maskGa*(.00016*edgeGa-.00175*dent)*(.59+.41*ridge)*(.21+.79*polish);
      float lineGa=mfN(cold*vec3(41.,8.,43.)+polish*1.22)-.5;
      float ridgeHeight=mfGain*(reliefGa+lineGa*.00083);
      vec3 grade=sign(det)*(dFdx(ridgeHeight)*cr+dFdy(ridgeHeight)*cs)/max(1.e-9,abs(det));
      normal=normalize(normal-grade/(1.+1.65*length(grade)));
      float shellMix=mfGain*polish;
      roughnessFactor=clamp(roughnessFactor+shellMix*(.095*ridge+.24*dent-.037*edgeGa)-.055*mfGain,.049,.748);
      diffuseColor.rgb*=1.+shellMix*(.07*edgeGa-.344*dent+.068*lineGa);
      #include <emissivemap_fragment>`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      float poolGa=(1.-smoothstep(-.13,.07,cold.y))*mfGain;
      outgoingLight*=.82+(.47+.19*polish)*ridge*mfGain-poolGa*.37;
      #include <opaque_fragment>`,
        )
  }
  const radial = 238,
    rings = 164
  const idx = [],
    initial = [],
    params = []
  const index = (i, j) =>
    j === 0 ? 0 : j === rings ? (rings - 1) * radial + 1 : 1 + (j - 1) * radial + (i % radial)
  for (let j = 0; j <= rings; j++) {
    const theta = (PI * j) / rings,
      y = -cos(theta),
      r = sin(theta)
    for (let i = 0; i < radial; i++) {
      if (j < rings) {
        const a = index(i, j),
          b = index(i + 1, j),
          c = index(i + 1, j + 1),
          d = index(i, j + 1)
        if (j > 0) idx.push(a, d, b)
        if (j < rings - 1) idx.push(b, d, c)
      }
      if (i > 0 && (j === 0 || j === rings)) continue
      const a = (tau * i) / radial,
        u = cos(a),
        v = sin(a),
        x = r * u,
        z = r * v
      const noise = field(x * 3.4, z * 3.4, 31.31)
      const grain = field(x * 22, z * 21, 17.1)
      const back = ramp(cos(a + 2.089) + 0.079 * noise, 0.382, 0.69)
      const front = ramp(cos(a - 0.48) + 0.133 * noise, 0.564, 0.813)
      const basin = 0.741 + 0.016 * sin(3 * a) + 0.009 * noise - 0.014 * cos(a * 4)
      const ring = (r - basin) / (0.132 + 0.012 * sin(4 * a))
      const shoulder = exp(-pow(abs(ring), 1.75)) * ramp(y, 0.019, 0.474) * ramp(r, 0.18, 0.57)
      const relief = (1.262 * back + 0.917 * front) * shoulder
      const rough = 0.014 * field(6 * x, 8 * z, 0.284) + 0.0045 * grain
      const tear = shoulder ** 5 * (0.084 * grain + 0.05 * sin(9 * a) + 0.065 * field(x * 14, z * 17, 0.134))
      const height =
        -0.301 + y * 0.246 + relief * (1 + 0.147 * noise + 0.156 * sin(3 * a)) + rough + tear * (back + front)
      // The wall curls inward while its torn upper edge turns out.
      const radius =
        1 +
        0.052 * sin(a * 4) +
        0.038 * cos(7 * a) +
        0.092 * noise +
        rough +
        relief * (0.06 * cos(3 * a - 0.678) + 0.086 * shoulder - 0.132)
      initial.push(
        x * radius * 0.927 +
          relief * (0.011 + 0.047 * sin(5 * a)) -
          0.128 * front * shoulder ** 3 +
          tear * 0.271 +
          back * (0.54 * shoulder ** 2 - 0.233 * shoulder) * ramp(x, -0.736, 0.103) -
          0.203 * back * ramp(x, -0.36, 0.09) * sin(PI * shoulder),
        height + 0.038 * sin(a * 5) * ramp(r, 0.83, 0.94),
        z * radius * 0.804 + relief * (0.079 * cos(5 * a) + 0.084) + back * relief ** 2 * 0.137,
      )
      params.push(x, y, z, ramp(0.082 + noise * 0.107, -0.04, 0.33))
    }
  }
  const geom = new T.BufferGeometry()
  geom.setIndex(idx)
  const p = new T.Float32BufferAttribute(initial, 3)
  geom.setAttribute('position', p)
  geom.setAttribute('shell', new T.Float32BufferAttribute(initial, 3))
  root.add(new T.Mesh(geom, metal))
  // Tiny adherent beads share vertices with the rim as attachment points.
  // Withdraw each bead into the moving surface as the rim collapses.
  const beads = [
    [36, 78, 0.041],
    [37, 80, 0.022],
    [54, 91, 0.063],
    [51, 90, 0.034],
    [63, 101, 0.031],
    [77, 90, 0.047],
    [84, 94, 0.061],
    [87, 92, 0.024],
    [93, 99, 0.025],
    [104, 87, 0.019],
    [12, 120, 0.033],
    [19, 123, 0.021],
    [171, 121, 0.038],
    [169, 121, 0.021],
    [181, 120, 0.018],
  ]
  const drops = new T.InstancedMesh(
    new T.SphereGeometry(1, 17, 10),
    new T.MeshStandardMaterial({
      color: 0xadb9bf,
      metalness: 0.964,
      roughness: 0.162,
    }),
    beads.length,
  )
  const bead = new T.Object3D()
  root.add(drops)
  let old = -1
  function melt(t, a, mouse) {
    if (old === a && a < 0.001) return
    old = a
    const dx = mouse?.x || 0,
      dy = mouse?.y || 0
    for (let i = 0; i < p.count; i++) {
      const x = params[i * 4],
        y = params[i * 4 + 1],
        z = params[i * 4 + 2]
      const rank = params[i * 4 + 3]
      const f = ramp(a, 0.011 + 0.229 * rank, 0.717 + 0.279 * rank)
      const wave = 0.009 + 0.018 * (1 - a) + 0.016 * Math.min(1, abs(dx) + abs(dy))
      const ripple = wave * (sin(z * 6 + 3 * t) * cos(x * 4 + t * 2) + 0.63 * sin(x * 6 - t * 4.3 + dx))
      const w = 1.011 + 0.013 * cos(4 * z + 3 * t + dx)
      const l = i * 3
      p.setXYZ(
        i,
        initial[l] * (1 - f) + x * w * f,
        initial[l + 1] * (1 - f) + (-0.124 + 0.408 * y + ripple + dx * x * 0.042 + dy * z * 0.027) * f,
        initial[l + 2] * (1 - f) + 0.91 * z * w * f,
      )
    }
    drops.visible = a < 0.76
    if (drops.visible) {
      for (let j = 0; j < beads.length; j++) {
        const [u, v, b] = beads[j]
        const r = b * (1 - ramp(a, 0.12, 0.76))
        bead.scale.set(r, r * 0.864, r)
        bead.position.fromBufferAttribute(p, index(u, v))
        bead.updateMatrix()
        drops.setMatrixAt(j, bead.matrix)
      }
      drops.instanceMatrix.needsUpdate = true
      drops.computeBoundingSphere()
    }
    p.needsUpdate = true
    geom.computeVertexNormals()
    geom.computeBoundingSphere()
    metal.userData.finish.value = 1 - 0.994 * a
    metal.roughness = 0.194 - 0.094 * a
  }
  melt(0, 0)
  return melt
}
