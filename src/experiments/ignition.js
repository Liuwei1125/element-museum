import { filtered, oxideEdges, oxideFall, liftingEdges, magnesiumFlame } from './oxide.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { attach, mesh, v, metal, volume, glare, s, pulse, seed, tau } from './energy.js'

const { sin, cos, exp, PI, max, min } = Math
const clamp = (x) => min(1, max(0, x))
const round = (g, m, x, y, z, w, h, d, r = 0.008) => mesh(g, new RoundedBoxGeometry(w, h, d, 3, r), m, x, y, z)
const toPoint = (p) => (p?.isVector3 ? p.clone() : v(...p))

// The drag anchor is the contact point in the hot part of the flame.
// Its transform is independent from the wooden splint's orientation.
export function igniter(root, target, radius = 0.27) {
  target = toPoint(target)
  const object = attach(root, new T.Group())
  const start = v(
    target.x > 0.665 ? -0.916 : 0.895,
    target.y < -0.58 ? -0.32 : -0.452,
    max(0.28, target.z + 0.03),
  )
  const direction = start.x < 0 ? -1 : 1
  const grip = attach(object, new T.Group(), 0.009 * direction, -0.087, 0.006)
  grip.rotation.set(-0.236, 0.051, 0.671 * direction)
  const wood = metal(0xe3b788, 0.58, 0.012)
  wood.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 p;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\np=position;')
    shader.fragmentShader =
      'varying vec3 p;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      float fibers=p.x*1468.+p.z*1144.+3.*sin(p.y*7.+p.x*109.)+sin(p.y*31.-p.z*23.);
      float fleck=fract(sin(dot(floor(p*vec3(464.,133.,496.)),vec3(29.,71.,14.)))*1442.);
      float charcoal=smoothstep(.183,.267,p.y+.009*sin(fibers*.21)+.021*fleck);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.027,.016,.012),charcoal)*(.917+.12*sin(fibers)+.32*(fleck-.5));`,
      )
  }
  round(grip, wood, 0, -0.302, 0, 0.053, 0.57, 0.05, 0.003)
  const tip = metal(0x351713, 0.67, 0.01, { emissive: 0xff4c02, emissiveIntensity: 0.28 })
  const head = mesh(grip, new T.IcosahedronGeometry(0.047, 2), tip)
  head.scale.set(0.92, 1.37, 0.98)
  const rand = seed(812)
  const charcoal = metal(0x322628, 0.68, 0.13)
  for (let i = 0; i < 29; i++) {
    const a = i * 2.39996,
      h = 2 * rand() - 1
    const d = 0.043 * Math.sqrt(1 - h * h)
    mesh(grip, new T.IcosahedronGeometry(0.003 + 0.011 * rand()), charcoal, d * cos(a), h * 0.056, d * sin(a))
  }
  const glow = glare(object, '#ff811f', 0.92, 0.08, 0, 0.017, 0)
  const fire = volume(object, '#fa5513', '#ffbd43'),
    heart = volume(object, '#618bff', '#ffe3a0')
  const light = attach(object, new T.PointLight(0xff8e37, 0.021, 1.5, 1.65), 0, 0.029, 0.054)
  let moving = false,
    released = false,
    idle = 0
  const from = start.clone()
  function burn(t, f) {
    const flicker = 0.93 + 0.047 * sin(t * 17) + 0.044 * cos(t * 12.2) + 0.02 * sin(34.4 * t)
    const size = (0.214 + 0.02 * cos(11 * t)) * flicker
    fire(t, 2.31 * f * flicker, 0, size * 0.751 - 0.092, 0, 0.137, size, 0.121)
    heart(t * 0.81, 0.96 * f, 0, -0.039, 0, 0.092, 0.106, 0.102)
    light.intensity = 0.036 * f * flicker
    tip.emissiveIntensity = 0.415 * f * flicker
    glow(0.285 * f * flicker)
  }
  function seek(p, exposure = 1) {
    if (moving && p === 0) return
    object.visible = p < 0.175
    const withdraw = s(p, 0.074, 0.176)
    const contact = s(p, 0, 0.055)
    object.position.copy(released ? from : start).lerp(target, contact)
    object.position.x += direction * withdraw * 1.53
    object.position.z += withdraw * 0.33
    object.position.y -= withdraw * 0.85
    grip.rotation.z = (0.671 + 0.122 * contact - 0.225 * withdraw) * direction
    burn(idle + 9 * p, exposure * (1 - s(p, 0.086, 0.164)))
  }
  function reset() {
    idle = 0
    released = moving = false
    from.copy(start)
    seek(0)
  }
  reset()
  return {
    object,
    target,
    radius,
    seek,
    reset,
    move(point) {
      moving = true
      object.visible = true
      object.position.copy(point)
      burn(idle, 1)
    },
    drop(point) {
      from.copy(point || object.position)
      released = true
      moving = false
      seek(0)
    },
    idle(t) {
      if (!released) {
        idle = t
        burn(t, 1)
      }
    },
  }
}

// Crossed steel tongs. Two offset cheeks capture the flat, straight end of
// the strip. The short corrugations on the inner faces are modeled in relief.
function tongs(root) {
  const steel = metal(0xacbccb, 0.237, 0.97),
    chrome = metal(0xf1f6ff, 0.17, 0.95)
  const dark = metal(0x292f3b, 0.49, 0.67),
    black = metal(0x0e1726, 0.415, 0.3)
  const brass = metal(0xddad58, 0.23, 0.93)
  const clamp = attach(root, new T.Group(), -0.359, 0.756, -0.061)
  // The hinge is held on a horizontal spindle behind the jaws.
  const support = attach(root, new T.Group(), -0.968, 0.93, -0.57)
  mesh(support, new T.CylinderGeometry(0.031, 0.031, 0.495, 36), steel, 0, 0, 0.237).rotation.x = PI / 2
  mesh(support, new T.CylinderGeometry(0.048, 0.048, 2.326, 46), steel, 0, -1.013, 0)
  for (const k of [-1, 1]) {
    mesh(support, new T.CylinderGeometry(0.078, 0.078, 0.019, 44), chrome, 0, 0.088 * k, 0)
    mesh(support, new T.CylinderGeometry(0.057, 0.057, 0.023, 36), brass, 0, 0.113 * k, 0)
  }
  mesh(support, new T.CylinderGeometry(0.053, 0.053, 0.031, 40), chrome, 0, 0.154, 0)
  round(support, black, 0, 0, 0, 0.176, 0.166, 0.19, 0.026)
  mesh(support, new T.CylinderGeometry(0.041, 0.041, 0.134, 20), brass, -0.11, 0, 0).rotation.z = PI / 2
  mesh(support, new T.CylinderGeometry(0.072, 0.072, 0.059, 20), dark, -0.174, 0, 0).rotation.z = PI / 2
  mesh(support, new T.CylinderGeometry(0.092, 0.133, 0.151, 44), dark, 0, -2.142, 0)
  mesh(support, new T.CylinderGeometry(0.128, 0.128, 0.021, 36), steel, 0, -2.187, 0)
  round(support, dark, 0.202, -2.241, 0, 1.012, 0.087, 0.751, 0.04)
  const pieces = [
    [0, 0, 0.055, 0.099],
    [-0.141, 0.0, 0.062, 0.083],
    [-0.262, 0.035, 0.084, 0.084],
    [-0.38, 0.112, 0.093, 0.093],
    [-0.513, 0.17, 0.089, 0.102],
    [-0.61, 0.175, 0.067, 0.112],
    [-0.672, 0.164, 0.043, 0.104],
    [-0.81, 0.12, -0.018, 0.097],
    [-1.029, 0.062, -0.157, 0.091],
  ]
  for (const side of [-1, 1]) {
    const path = new T.CatmullRomCurve3(pieces.map(([x, y, z, h]) => v(x, y, z * side)))
    const verts = [],
      index = []
    const profile = [
      [-0.76, 1],
      [0.76, 1],
      [1, 0.72],
      [1, -0.72],
      [0.76, -1],
      [-0.76, -1],
      [-1, -0.72],
      [-1, 0.72],
    ]
    const n = 125
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        c = path.getPoint(t),
        tangent = path.getTangent(t)
      const up = v(tangent.y, -tangent.x, 0).normalize()
      const across = v().crossVectors(up, tangent).normalize()
      const h = 0.039 + 0.017 * exp(-((t - 0.687) ** 2) * 76) + 0.013 * exp(-t * 43)
      for (let j = 0; j < profile.length; j++) {
        const [b, a] = profile[j],
          point = c
            .clone()
            .addScaledVector(up, h * b)
            .addScaledVector(across, 0.024 * a)
        verts.push(...point)
        if (!i) continue
        const idx = i * 8 + j,
          next = i * 8 + ((j + 1) % 8)
        index.push(idx - 8, idx, next - 8, next - 8, idx, next)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    geo.setIndex(index)
    geo.computeVertexNormals()
    steel.side = T.DoubleSide
    mesh(clamp, geo, steel)
    round(clamp, steel, -0.027, 0, 0.038 * side, 0.173, 0.131, 0.054, 0.009)
    for (let i = 0; i < 10; i++)
      round(clamp, chrome, 0.041 - 0.0152 * i, 0, 0.011 * side, 0.006, 0.127, 0.009, 0.001)
    round(clamp, dark, -1.009, 0.071, -0.147 * side, 0.263, 0.113, 0.079, 0.018).rotation.set(
      0,
      -side * 0.54,
      0.259,
    )
    for (let i = 0; i < 4; i++) {
      round(
        clamp,
        black,
        -0.976 - 0.027 * i,
        0.078 - i * 0.007,
        -side * (0.142 + i * 0.016),
        0.008,
        0.117,
        0.084,
        0.002,
      ).rotation.set(0, -side * 0.54, 0.259)
    }
  }
  for (const [r, z, h, m] of [
    [0.066, 0, 0.191, steel],
    [0.082, 0.086, 0.026, dark],
    [0.069, 0.099, 0.022, brass],
    [0.05, 0.115, 0.016, chrome],
    [0.071, -0.094, 0.017, brass],
  ]) {
    mesh(clamp, new T.CylinderGeometry(r * 0.945, r, h, 46), m, -0.609, 0.174, z).rotation.x = PI / 2
  }
  round(clamp, dark, -0.609, 0.174, 0.124, 0.074, 0.011, 0.007, 0.002).rotation.z = 0.72
  round(clamp, dark, -0.609, 0.174, 0.124, 0.074, 0.011, 0.007, 0.002).rotation.z = 0.72 + PI / 2
}

// The unheated ribbon has a shallow helical set. The ends flatten out, with
// one clamped at a tangent and the other hanging free just above the flame.
function original(t) {
  const a = t * tau * 2.302 + 0.284
  const r = 0.364 + 0.024 * sin(7.31 * t) + 0.012 * sin(27 * t)
  const turn = v(r * cos(a) + 0.16 * (0.56 - t), -0.739 + t * 1.498 + 0.016 * sin(22.6 * t), r * sin(a) - 0.079)
  turn.y -= 0.094 * (1 - s(t, 0.0, 0.127))
  const tail = v(-0.432 + (1 - t) * 5.11, 0.757 + 1.53 * (t - 1), -0.061)
  return turn.lerp(tail, s(t, 0.858, 0.977))
}
function position(t, front) {
  const shift = front - t,
    bend = s(shift, -0.019, 0.155) * (1 - s(t, 0.847, 0.981))
  const center = original(t),
    a = t * tau * 2.302 + 0.284
  const twist = 0.144 * sin(16 * t) + 0.064 * sin(36 * t) + 0.013 * cos(96 * t)
  const loss = 0.03 + 0.071 * max(0, sin(13.72 * t))
  center.x += bend * (-loss * cos(a) + twist + 0.006 * cos(418 * t))
  center.y +=
    bend *
    (0.07 * cos(14.7 * t + 1) - 0.083 - 0.02 * cos(83.4 * t) + 0.005 * sin(296 * t) + 0.002 * sin(543 * t))
  center.z += bend * (-loss * sin(a) + 0.108 * cos(6.45 * t) - 0.004 * cos(227.6 * t))
  return center
}
function frontAt(p) {
  const u = clamp((p - 0.065) / 0.74)
  return -0.089 * (1 - s(p, 0.012, 0.069)) + 0.993 * (0.67 * u + 0.33 * s(u)) + 0.103 * s(p, 0.797, 0.887)
}

function ribbon(root) {
  const n = 541,
    w = 14,
    m = 2 * w + 2
  const indices = [],
    vertices = [],
    coords = [],
    weights = []
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j < m; j++) {
      const a = j > w ? (2 * w + 1 - j) / w : j / w
      const side = j > w ? -1 : 1
      vertices.push(0, 0, 0)
      coords.push(i / n, a)
      weights.push(side)
      if (i) {
        const k = i * m + j,
          q = i * m + ((j + 1) % m)
        indices.push(k - m, q - m, k, q - m, q, k)
      }
    }
  }
  const geo = new T.BufferGeometry()
  const points = new T.Float32BufferAttribute(vertices, 3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position', points)
  geo.setAttribute('uv', new T.Float32BufferAttribute(coords, 2))
  geo.setIndex(indices)
  const mat = metal(0xa7aaab, 0.315, 0.87, { side: T.DoubleSide })
  const f = { value: 0 }
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.front = f
    shader.vertexShader =
      'varying vec2 metalUV;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nmetalUV=uv;')
    shader.fragmentShader =
      `varying vec2 metalUV;
      uniform float front;
      float randomMg(vec2 x){
        vec3 n=fract(vec3(x.xyx)*vec3(.1121,.3211,.2762));
        n+=dot(n,n.yzx+21.137);
        return fract((n.x+n.z)*n.y);
      }
      float grains(vec2 p){
        vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
        return mix(mix(randomMg(i),randomMg(i+vec2(1.,0.)),u.x),
                   mix(randomMg(i+vec2(0.,1.)),randomMg(i+1.),u.x),u.y);
      }
    ` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec2 uvMg=metalUV;
        float brushed=grains(uvMg*vec2(34.,172.));
        float score=grains(vec2(58.*uvMg.x,433.*uvMg.y+.45*sin(64.*uvMg.x)));
        float scuff=smoothstep(.41,.77,grains(uvMg*vec2(143.,5.1)-.47));
        float oxideTone=grains(uvMg*vec2(73.,3.8)+.74*brushed);
        vec2 axisMg=mat2(.643,.766,-.766,.643)*(uvMg*vec2(225.,8.96));
        vec2 convectMg=(vec2(grains(axisMg*.69),grains(axisMg*.49+.784))-.5);
        float pit=grains(axisMg+1.38*convectMg);
        float fleck=grains(uvMg*vec2(825.,62.));
        float grain=grains(uvMg*vec2(1491.,151.));
        float edge=1.-smoothstep(.02,.065,min(uvMg.y,1.-uvMg.y));
        float ageMg=front-uvMg.x+.009*(pit-.5)+.003*(fleck-.5)+.006*(oxideTone-.5)
            +.0032*sin(9.4*uvMg.y+front*172.);
        float oxide=smoothstep(-.011,.018,ageMg);
        float heatMg=exp(-abs(ageMg)*104.);
        float ridge=abs(grains(uvMg*vec2(111.,2.4)+.03*fleck)-.49);
        float crack=(1.-smoothstep(.003,.032,ridge))*(.23+.77*pit);
        if(oxide>.95&&(edge*(.6-fleck)>.396||(crack>.815&&fleck<.53)))discard;
        vec3 cold=diffuseColor.rgb*(.634+.23*brushed+.124*pit+.116*score+.29*edge+.032*grain);
        cold*=mix(vec3(1.),vec3(.78,.73,.638),scuff*.64);
        float soot=1.-smoothstep(.179,.471,oxideTone+.24*grain+.19*fleck);
        vec3 ash=vec3(.688,.681,.645)*(.61+.33*fleck+.19*grain-.44*pit-.64*crack-.46*soot);
        ash*=.39+.61*smoothstep(.004,.083,ageMg);
        diffuseColor.rgb=mix(cold,max(ash,.036),oxide);`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
        // Oxidation breaks up the reflected strip before the front reaches
        // the neighbouring turn. Preserve the directional scoring in raking light.
        metalnessFactor*=1.-oxide;
        roughnessFactor=mix(.331+.197*(brushed-.5)+.084*scuff+.079*(score-.5)+.033*oxideTone,.875,oxide);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float trailMg=max(0.,ageMg);
        vec2 turbulent=axisMg*1.14+1.21*convectMg+.38*vec2(fleck,grain);
        float coarse=grains(turbulent);
        float blister=.58*coarse+.29*grains(3.2*turbulent+coarse)+.13*grains(7.23*turbulent+fleck);
        float ignition=pow(max(heatMg,0.),2.8);
        float breakout=smoothstep(.527,.747,blister+.19*grain);
        float pocket=smoothstep(.37,.74,blister+.04*fleck);
        float radial=exp(-abs(ageMg-.0025+.007*convectMg.x)*260.);
        // Broad glowing reaction band, then tiny incandescent cracks and
        // intergranular edges which only resolve behind the ND filter.
        vec3 source=mix(vec3(1.,.397,.116),vec3(1.,.962,.899),blister*.57+.4*edge);
        totalEmissiveRadiance+=source*ignition*(14.+62.*fleck+301.*crack+1323.*breakout*pocket+448.*edge);
        totalEmissiveRadiance+=vec3(1342.,831.,392.)*radial*(crack+.4*edge)*(.17+grain);
        totalEmissiveRadiance+=oxide*vec3(2.49,.625,.084)*exp(-trailMg*68.)*(.19+fleck+grain);
      `,
      )
  }
  const foil = mesh(root, geo, mat)
  foil.frustumCulled = false
  const peel = oxideEdges(root, points, n, m, w, f)
  const lift = liftingEdges(root, points, n, m, w, f)
  const row = [],
    across = v(),
    normal = v(),
    tangent = v(),
    point = v()
  let last = Number.NEGATIVE_INFINITY
  function update(front) {
    if (front === last) return
    f.value = last = front
    for (let i = 0; i <= n; i++) row[i] = position(i / n, front)
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        age = front - t,
        bend = s(age, -0.015, 0.126) * (1 - s(t, 0.847, 0.981))
      tangent
        .copy(row[min(n, i + 1)])
        .sub(row[max(0, i - 1)])
        .normalize()
      const a = t * tau * 2.302 + 0.284
      // Across the wide face of the band, initially roughly vertical.
      across.set(-0.189 * cos(a), 1, -0.189 * sin(a))
      across.lerp(v(0, 1, 0), s(t, 0.83, 0.964))
      across.lerp(v(0.091, 1, 0.02), 1 - s(t, 0.0, 0.075))
      across.addScaledVector(tangent, -across.dot(tangent)).normalize()
      across.applyAxisAngle(
        tangent,
        (0.155 * sin(32.9 * t) + 0.069 * cos(56.7 * t) + bend * (0.52 * sin(69 * t) + 0.134 * sin(t * 117))) *
          (1 - s(t, 0.89, 0.97)),
      )
      normal.crossVectors(tangent, across).normalize()
      const width =
        (0.087 + 0.004 * sin(27 * t) + 0.0014 * cos(331 * t)) * (1 - bend * (0.12 + 0.102 * cos(81 * t)))
      for (let j = 0; j < m; j++) {
        const k = i * m + j,
          b = 2 * coords[2 * k + 1] - 1,
          side = weights[k]
        const grit = sin(j * 13.67 + i * 231.8 + sin(i * 89.13) * 142.9)
        const relief = 0.0057 * (b * b - 0.31) + 0.00047 * grit + 0.0021 * cos(4.2 * b + 33 * t)
        const ash =
          0.0039 * grit +
          0.0026 * cos(i * 2.7 + j * 0.8) +
          0.006 * sin(i * 0.92 + b * 1.93) +
          0.0087 * b * b * sin(6.23 * b + 35.7 * t)
        point.copy(row[i]).addScaledVector(across, b * (width + grit * bend * 0.009))
        point.addScaledVector(normal, relief + bend * ash + side * (0.0059 + 0.0047 * bend))
        points.setXYZ(k, ...point)
      }
    }
    points.needsUpdate = true
    geo.computeVertexNormals()
    peel(front)
    lift(front)
  }
  return update
}

// Integrated suspended oxide. The source moves up the ribbon, so a sample of
// vapour higher in the column has to use an earlier *world* source position.
// A small trajectory table retains this history across arbitrary time jumps.
function vapour(root, nd) {
  const n = 32,
    source = seed(771)
  const texels = new Uint8Array(n * n * n * 4)
  for (let i = 0; i < texels.length; i++) texels[i] = source() * 256
  const field = new T.Data3DTexture(texels, n, n, n)
  field.magFilter = field.minFilter = T.LinearFilter
  field.wrapR = field.wrapS = field.wrapT = T.RepeatWrapping
  field.needsUpdate = true
  const centres = Array.from({ length: 21 }, () => new T.Vector4())
  const uniforms = {
    field: { value: field },
    nd,
    clock: { value: 0 },
    locations: { value: centres },
    source: { value: v() },
  }
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    toneMapped: false,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      varying vec3 pathMg,originMg;
      void main(){
        originMg=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
        pathMg=position-originMg;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform highp sampler3D field;
      uniform float clock,nd;
      uniform vec4 locations[21];
      uniform vec3 source;
      varying vec3 pathMg,originMg;
      vec3 turbulence(vec3 p){return texture(field,p*.03125).xyz-.5;}
      void main(){
        vec3 bound=vec3(1.04,1.72,1.04),center=vec3(0.,.524,0.);
        vec3 eye=originMg-center;
        bool inside=all(lessThan(abs(eye),bound));
        if(inside==gl_FrontFacing)discard;
        vec3 dir=normalize(pathMg),inv=1./dir;
        vec3 a=(-bound-eye)*inv,b=(bound-eye)*inv,minimum=min(a,b),maximum=max(a,b);
        float start=max(0.,max(max(minimum.x,minimum.y),minimum.z));
        float end=min(min(maximum.x,maximum.y),maximum.z),stepSize=(end-start)/54.;
        float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
        vec3 p=originMg+dir*(start+stepSize*jitter);
        float scattering=0.,alpha=0.;
        for(int i=0;i<54;i++){
          vec3 q=p;
          p+=dir*stepSize;
          float h=(q.y-source.y+.089)/1.998;
          if(h<=.0||h>=1.)continue;
          float k=h*19.9999;
          int j=int(k);
          vec4 c=mix(locations[j],locations[j+1],fract(k));
          if(c.w<.003)continue;
          vec2 off=q.xz-c.xz;
          if(length(off)>.42+h*.64)continue;
          // Advect and stretch wisps. Their older upper ends cross the hot
          // front with a delay when the observer scrubs in either direction.
          vec3 flow=q-vec3(.044,.918,-.039)*clock;
          float bendClock=4.13*clock-19.6*h;
          // Opposite sides of the plume entrain air and roll inwards.
          // Warp the noise domain before sampling to retain continuous,
          // narrow strips of oxide along the inside of each turning lobe.
          float width=.062+.391*h;
          vec2 swirl=off/width;
          float eddy=sin(1.59*bendClock+2.43*swirl.y);
          float turn=exp(-.93*dot(swirl,swirl));
          flow.xz+=width*turn*vec2(-swirl.y,swirl.x)*(1.84*eddy+.85);
          flow.y+=.057*turn*cos(bendClock+swirl.x*2.31);
          flow.xz+=.076*sin(vec2(bendClock,1.31*bendClock+1.9)+q.zx*5.3)*h;
          vec3 A=turbulence(flow*3.1);
          vec3 B=turbulence(flow*6.24+A*1.27);
          vec3 C=turbulence(flow*14.1+B*1.3+A*2.4);
          vec3 D=turbulence(flow*27.3+B*2.3+C*.81);
          vec3 E=turbulence(flow*54.4+A*4.1+B*3.2+C*.94+D*1.28);
          float billow=dot(vec4(A.x,B.y,C.z,D.x),vec4(.59,.28,.12,.071));
          float phase=clock*3.27-h*22.;
          float bend=.032+.13*smoothstep(.0,.29,h);
          off+=bend*vec2(sin(phase),cos(phase*.71))*(1.-h)*.62;
          off+=(.128+h*.656)*(A.yz+.61*B.xz+.228*C.xy);
          float radius=(.056+pow(h,.89)*.502)*(.94+billow);
          float roll=2.38*sin(phase*.71+1.3*billow)+14.*length(off);
          vec2 vortex=mat2(cos(roll),-sin(roll),sin(roll),cos(roll))*off/radius;
          float spiral=length((vortex-vec2(.43,.0))*vec2(.73,1.56));
          float d=length(off)/radius;
          float wake=smoothstep(.003,.062,h)*(1.-smoothstep(.44,1.,h));
          float density=exp(-2.48*d*d)*(.54+billow*1.29)+.224*exp(-.7*d*d-abs(d-.95)*6.81);
          float vein=1.-smoothstep(.012,.061,abs(.023+billow+.079*D.z+.04*E.x));
          float filament=1.-smoothstep(.003,.032,abs(C.z+.32*D.x+.184*E.z+.2*billow));
          float thread=exp(-abs(spiral-.781)*8.2)*(1.-smoothstep(.3,.7,h));
          density=density*(.39+1.49*vein+1.08*filament+.44*C.y)+.693*thread;
          float fold=exp(-abs(d-.77+.17*C.y-.09*B.z)*23.)*smoothstep(.05,.21,h);
          density*=.49+.87*smoothstep(-.171,.155,2.41*billow+.72*C.x);
          density+=fold*(.52+.56*C.z);
          density+=exp(-abs(d-.88)*15.)*.32;
          density*=1.-smoothstep(.8,1.035,max(abs(q.x),abs(q.z)));
          float opacity=1.-exp(-stepSize*max(0.,density)*wake*(9.43-5.36*h)*c.w);
          float shield=smoothstep(.28,.93,d)*smoothstep(.112,.59,h);
          float light=.484+.732*exp(-length(q-source)*2.92)+.246*B.z+.212*C.x-.208*alpha;
          light*=1.-.366*shield;
          scattering+=(1.-alpha)*opacity*light;
          alpha+=(1.-alpha)*opacity;
        }
        float gain=exp2(-3.196*nd);
        gl_FragColor=vec4(vec3(1.,.983,.963)*gain*scattering/max(.0001,alpha),alpha*(1.-.62*nd));
      }`,
  })
  const cloud = mesh(root, new T.BoxGeometry(2.08, 3.44, 2.08).translate(0, 0.524, 0), mat)
  cloud.renderOrder = 9
  return (p, spot) => {
    cloud.visible = p > 0.055
    uniforms.clock.value = p * 11.47
    uniforms.source.value.copy(spot)
    centres.forEach((u, i) => {
      const h = i / 20,
        birth = p - 0.279 * h
      const c = original(clamp(frontAt(birth)))
      const wind = 0.06 * sin(22 * p - 4 * h) + 0.079 * cos(11 * h - 16 * p)
      u.set(
        c.x * (1 - 0.29 * h) - 0.097 * h + wind * h,
        0,
        c.z + 0.12 * h * cos(4 * h + 18 * p),
        pulse(birth, 0.059, 0.084, 0.746, 0.87),
      )
    })
  }
}

// Every burning chip follows its own absolute-time trajectory. Both the
// streak and the luminous leading point are generated in the vertex shader.
function spray(root, nd) {
  const rnd = seed(8113),
    count = 161,
    steps = 10
  const geo = new T.InstancedBufferGeometry(),
    idx = [],
    attr = [],
    spawn = [],
    flight = [],
    style = []
  for (let i = 0; i <= steps; i++) {
    attr.push(i / steps, -1, 0, i / steps, 1, 0)
    if (i) {
      const a = i * 2
      idx.push(a - 2, a - 1, a, a - 1, a + 1, a)
    }
  }
  const showerTimes = [0.095, 0.167, 0.23, 0.316, 0.447, 0.481, 0.603, 0.663, 0.734, 0.759]
  for (let i = 0; i < count; i++) {
    const q = rnd(),
      a = tau * rnd(),
      speed = 0.061 + 1.11 * rnd() ** 2.18
    const birth = i % 4 ? 0.083 + rnd() * 0.684 : showerTimes[i % 10] + 0.018 * rnd()
    const c = original(clamp(frontAt(birth)))
    spawn.push(c.x + 0.036 * cos(a), c.y + 0.089 * (rnd() - 0.5), c.z + 0.028 * sin(a), birth)
    flight.push(cos(a) * speed, 0.16 + 0.803 * (rnd() - 0.5), sin(a) * speed, 0.041 + 0.136 * rnd())
    style.push(0.0031 + 0.007 * rnd() ** 2, 0.044 + 0.103 * rnd() * 0.94, 0.47 + 0.81 * rnd(), q)
  }
  geo.setIndex(idx)
  geo.setAttribute('position', new T.Float32BufferAttribute(attr, 3))
  geo.setAttribute('spawn', new T.InstancedBufferAttribute(new Float32Array(spawn), 4))
  geo.setAttribute('flight', new T.InstancedBufferAttribute(new Float32Array(flight), 4))
  geo.setAttribute('spec', new T.InstancedBufferAttribute(new Float32Array(style), 4))
  geo.instanceCount = count
  const mat = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 }, halo: { value: 1 }, nd },
    depthWrite: false,
    toneMapped: false,
    transparent: true,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    vertexShader: `
      attribute vec4 spawn,flight,spec;
      uniform float clock,halo;
      varying vec4 q;
      vec3 ball(float t){
        vec3 x=spawn.xyz+flight.xyz*(1.-exp(-1.33*t));
        x.y-=t*t*(.81+spec.w*.77);
        x.x+=.009*t*sin(t*21.+spec.w*32.);
        return x;
      }
      void main(){
        float age=(clock-spawn.w)/flight.w;
        if(age<0.||age>1.){gl_Position=vec4(2.,2.,2.,1.);q=vec4(0.);return;}
        float t=max(0.,age-position.x*spec.y);
        vec4 p=modelViewMatrix*vec4(ball(t),1.);
        vec4 a=modelViewMatrix*vec4(ball(t+.001),1.);
        vec2 tangent=normalize(a.xy-p.xy+vec2(.0000001,0.));
        float size=halo*spec.x*length(modelViewMatrix[0].xyz);
        p.xy+=vec2(-tangent.y,tangent.x)*position.y*size*(1.-position.x*.69);
        p.xy+=tangent*max(0.,1.-position.x*7.)*size;
        q=vec4(position.xy,age,spec.z);
        gl_Position=projectionMatrix*p;
      }
    `,
    fragmentShader: `uniform float halo,nd;varying vec4 q;
      void main(){
        float heat=(1.-q.z*.87)*(1.-q.x*.61)*q.w;
        vec3 colour=mix(vec3(1.,.36,.069),vec3(1.22,1.13,.91),smoothstep(.093,.673,heat));
        float e=pow(max(0.,1.-q.x),1.58)*pow(max(0.,1.-abs(q.y)),1.42);
        e*=(1.-smoothstep(.45,1.,q.z))*(.68+.77*q.w)*smoothstep(0.,.116,q.x);
        float visible=mix(1.,.02+.431*smoothstep(.39,.88,heat),nd);
        gl_FragColor=vec4(colour,e*visible*(halo>1.5?.193:2.18));
      }`,
  })
  const outer = mat.clone()
  outer.uniforms.halo.value = 4.4
  outer.uniforms.nd = nd
  for (const m of [outer, mat]) {
    const chips = mesh(root, geo, m)
    chips.renderOrder = 18
    chips.frustumCulled = false
  }
  return (p) => {
    mat.uniforms.clock.value = outer.uniforms.clock.value = p
  }
}

function streak(root) {
  const mat = new T.ShaderMaterial({
    uniforms: { amount: { value: 0 } },
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
    transparent: true,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec2 q;
      void main(){
        q=uv*2.-1.;
        vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);
        mv.xy+=position.xy*length(modelViewMatrix[0].xyz);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `varying vec2 q;uniform float amount;
      void main(){
        float r=length(q),angle=atan(q.y,q.x);
        float spokes=.064*pow(abs(cos(4.*angle+.86)),28.)+.052*pow(abs(sin(11.*angle-.53)),16.);
        float blade=.021*exp(-abs(sin(angle))*r*125.)*exp(-r*3.);
        float iris=.003*exp(-abs(.232-r)*118.);
        vec3 cold=vec3(.749,.823,.916);
        vec3 c=cold*(spokes*exp(-r*9.1)+blade)+vec3(.82,.56,.23)*iris;
        c+=mix(cold,vec3(1.),exp(-r*52.))*1.42*exp(-r*17.9);
        // A wide, faint shoulder on the point-spread function leaves
        // colour in the outer halo rather than extending the white core.
        vec3 haze=mix(vec3(.968,.876,.756),vec3(.948,.854,.804),smoothstep(.08,.29,r));
        vec2 ghost=q*vec2(.94,1.12)-vec2(.032,-.048);
        // Lens scatter reaches farther than the white core.
        // A shallow shoulder retains the metal edge through the halo.
        float radial=length(ghost);
        float broad=exp(-.23*dot(ghost,ghost))*(.693+.309*smoothstep(.026,.324,r));
        // In a distant view the falloff of scattered light is much wider
        // than the emission at the metal. Fade before the card boundary.
        vec2 roll=vec2(max(.0,radial-.341),max(.0,r-.359));
        broad*=exp(-5.38*dot(roll,roll));
        float aureole=exp(-49.*pow(abs(length(ghost)-.149),2.));
        vec2 flareQ=ghost+vec2(.059,-.036);
        float tint=exp(-13.*dot(flareQ,flareQ)-29.*flareQ.y*flareQ.y);
        c+=haze*(broad*.471+aureole*.029);
        // A faint green and magenta coating reflection is displaced
        // from the warm diffraction shoulder.
        c+=vec3(.074,.011,.082)*tint;
        vec2 secondary=ghost-vec2(.125,-.154);
        c+=vec3(.003,.018,.007)*exp(-22.*dot(secondary,secondary));
        gl_FragColor=vec4(c,amount*(1.-smoothstep(.73,1.,r)));
      }`,
  })
  const star = mesh(root, new T.PlaneGeometry(3.56, 3.56), mat)
  star.renderOrder = 31
  star.frustumCulled = false
  return (pos, i) => {
    star.position.copy(pos)
    star.visible = i > 0
    mat.uniforms.amount.value = i
  }
}

export function magnesium() {
  const root = new T.Group()
  tongs(root)
  const nd = { value: 0 }
  const foil = ribbon(root),
    mist = vapour(root, nd),
    sparks = spray(root, nd),
    debris = oxideFall(root, frontAt, position)
  const halo = glare(root, '#ffddab', 4.87, 0.009),
    flare = streak(root)
  const flame = magnesiumFlame(root, nd, volume)
  const light = attach(root, new T.PointLight(0xffdfb8, 0, 3.8, 1.83))
  const handle = igniter(root, original(0), 0.224)
  const focusPoint = v()
  const fill = { value: 1 }
  filtered(root, nd, fill)
  let last = 0
  function seek(p) {
    // The match is also seen through the camera exposure. Leave it
    // unattenuated at rest so the user can find the drag target.
    handle.seek(p, 1 - 0.906 * pulse(p, 0.009, 0.025, 0.046, 0.057))
    last = p
    const front = frontAt(p),
      spot = original(clamp(front))
    focusPoint.copy(spot)
    focusPoint.y += 0.064
    // Underexpose the surrounding apparatus as the match enters.
    // Recover the steel highlights from the flame after contact. The idle
    // and spent specimens stay visible while the visitor aims or inspects.
    const k = pulse(p, 0.06104, 0.06397, 0.762, 0.865)
    fill.value = 1 - 0.996 * pulse(p, 0.004, 0.028, 0.057, 0.076)
    const i = k * (0.925 + 0.043 * sin(118 * p) + 0.073 * cos(229 * p) + 0.027 * sin(522 * p))
    // The white fume scatters light integrated over the hot ribbon
    // and the advancing front. Its halo varies more slowly than the
    // narrow flame sheet. Evaluate the lag analytically for scrubbing.
    const reservoir = k * (0.94 + 0.024 * sin(118 * p - 0.92) + 0.011 * cos(229 * p - 2.67))
    const ignition = pulse(p, 0.0607, 0.064, 0.103, 0.172)
    foil(front)
    mist(p, spot)
    sparks(p)
    debris(p)
    // The two ND shots overlap in time. Approximate their diffuse
    // halos with smooth envelopes, independent of the hot metal.
    const afterglow =
      pulse(p, 0.22, 0.281, 0.305, 0.326) +
      0.254 * pulse(p, 0.304, 0.326, 0.364, 0.399) +
      0.402 * pulse(p, 0.467, 0.507, 0.549, 0.631) +
      0.362 * pulse(p, 0.583, 0.651, 0.688, 0.741)
    const shutter = (1 + nd.value * afterglow * 2.094) * 2 ** (-3.956 * nd.value)
    // A cold ribbon confines the lower vapour. As the surface
    // opens, the free plume widens and releases packets of hot gas.
    const developed = s(p, 0.17, 0.244)
    const spread = 0.921 + 0.006 * sin(85 * p) + 0.004 * cos(233 * p) - nd.value * 0.225 * (1 - developed)
    // The surface ignition briefly shades the metal before the
    // first sustained flame clears the match. The reflected light fills
    // the outside of the strip after the direct flame has stabilised.
    const catchLight = pulse(p, 0.074, 0.078, 0.081, 0.087)
    // Damped exposure recovery following the abrupt onset.
    const elapsed = max(0, p - 0.06374)
    const response =
      1 -
      0.193 * cos(elapsed * 618) * exp(-elapsed * 72) * s(p, 0.0624, 0.0639) +
      0.084 * catchLight +
      0.042 * pulse(p, 0.085, 0.091, 0.093, 0.098)
    flame(p, spot, i, spread * (1 + 0.155 * catchLight - 0.226 * s(p, 0.078, 0.118) * (1 - nd.value)))
    halo.obj.position.copy(spot)
    halo((0.418 * (0.45 * i + 0.55 * reservoir) + 0.067 * ignition) * shutter)
    flare(
      spot,
      ((0.254 + 0.404 * s(p, 0.071, 0.095) + 0.095 * s(p, 0.094, 0.118)) * (0.152 * i + 0.848 * reservoir) +
        0.066 * ignition) *
        response *
        shutter,
    )
    light.position.copy(spot)
    light.position.y += 0.082
    light.position.z += 0.079
    light.intensity = (0.321 + 0.054 * cos(31 * p)) * i * 2 ** (-1.6 * nd.value)
    root.userData.radiator = light
  }
  seek(0)
  return {
    root,
    seek,
    handle,
    focusPoint,
    get nd() {
      return nd.value
    },
    setND(f) {
      nd.value = Number.isFinite(f) ? clamp(f) : 0
      seek(last)
    },
  }
}
