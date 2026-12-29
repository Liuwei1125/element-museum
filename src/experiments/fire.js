import { envelope, suspension } from './quartz.js'
import { plumeFront, burningJunctions, brushedPan, bottleGlass, glitterCloud } from './burning.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import {
  glare,
  volume,
  trails,
  mesh,
  attach,
  v,
  metal,
  tube,
  glass,
  lathe,
  hoop,
  emit,
  seed,
  s,
  pulse,
  tau,
} from './energy.js'

const { cos, sin, pow, sqrt, abs } = Math
const lit = (g, c) => attach(g, new T.PointLight(c, 0, 4, 1.7))

// Bent filaments with local combustion fronts. The population of sparks
// and front propagation are independent functions of the scrubber position.
export function wool() {
  const root = new T.Group(),
    r = seed(624),
    nodes = [],
    parts = []
  for (let k = 0; k < 174; k++) {
    const a = tau * r(),
      phase = tau * r(),
      size = 0.158 + r() * 0.288,
      yaw = (r() - 0.5) * 2.4
    const c = v(0.36 * (r() - 0.5), 0.28 * (r() - 0.5), 0.34 * (r() - 0.5))
    const rot = new T.Euler(yaw, tau * r(), (r() - 0.5) * 1.06)
    const points = []
    for (let j = 0; j < 24; j++) {
      const t = j / 23,
        b = a + tau * t * (0.5 + r() * 0.04 + (k % 4) * 0.63)
      let w = size * (0.75 + 0.28 * sin(b * 3 + phase) + r() * 0.13)
      const h = v(w * cos(b), w * sin(b) * 0.79, 0.48 * (t - 0.5) + 0.081 * sin(5 * b + phase))
      h.applyEuler(rot)
      h.add(c)
      h.x *= 1.23
      h.y *= 1.03
      h.y += 0.084 * Math.sin(h.x * 6.23 + h.z * 4.43) + 0.053 * Math.cos(9.45 * h.z - h.y * 5.79)
      h.y = Math.max(h.y, -0.493 + 0.017 * Math.cos(h.x * 33 + h.z * 9.5))
      h.z *= 1.23
      nodes.push(h.clone())
      points.push(h)
    }
    parts.push(new T.TubeGeometry(new T.CatmullRomCurve3(points), 69, 0.0022 + r() ** 2 * 0.0054, 4))
  }
  const mat = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `varying vec3 q,N,I;void main(){
     q=position;N=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(q,1.);
     I=normalize(-p.xyz);gl_Position=projectionMatrix*p;
   }`,
    fragmentShader: `
     uniform float time;varying vec3 q,N,I;
     void main(){
       vec3 n=normalize(N);
       float light=.5+.5*dot(n,normalize(vec3(.2,.75,.5)));
       float spec=pow(abs(dot(reflect(-I,n),normalize(vec3(.5,.2,.32)))),9.);
       float pat=sin(15.*q.y+4.*sin(q.x*13.)+q.z*17.)*.44+cos(28.*q.z+12.*q.y)*.22+sin(q.y*49.+q.x*27.)*.34;
       float front=time-.448;
       float distance=q.x*.303-.123*q.y+.07*cos(6.1*q.y+3.*q.x)+.05*sin(8.7*q.x-9.3*q.z+5.7*q.y)+pat*.095;
       float age=front-distance;
       float heat=exp(-abs(age)*15.7)*smoothstep(.07,.29,time)*(1.-smoothstep(.72,1.,time));
       heat*=.96+.78*pat+.37*sin(time*41.+q.z*17.+q.y*20.);
       vec3 iron=(vec3(.092,.085,.083)*light+vec3(.41,.42,.43)*spec)*(.72-.54*smoothstep(.08,.34,age));
       iron+=vec3(.55,.065,.004)*heat;
       heat=max(0.,heat);vec3 hot=vec3(2.35,.154,.004)*pow(heat,1.78)+vec3(.74,.56,.173)*pow(heat*.82,5.);
       gl_FragColor=vec4(iron+hot,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`,
  })
  const wool = mesh(root, mergeGeometries(parts), mat)
  const junctions = burningJunctions(root, nodes)
  const base = attach(root, new T.Group(), 0, -0.514)
  const pan = brushedPan(),
    dish = pan.material
  const rim = metal(0xdce0df, 0.174, 0.94)
  lathe(base, dish, [
    [0, -0.115],
    [0.812, -0.115],
    [0.874, -0.108],
    [0.9, -0.079],
    [0.902, -0.045],
    [0.88, -0.016],
    [0.86, -0.013],
    [0, -0.013],
  ])
  hoop(base, rim, 0.885, 0.006, -0.025)
  hoop(base, rim, 0.898, 0.004, -0.073)
  const watch = glass(0xd5e5e8, 0.123)
  lathe(base, watch, [
    [0, -0.011],
    [0.493, -0.01],
    [0.55, 0],
    [0.649, 0.033],
    [0.711, 0.089],
    [0.72, 0.112],
    [0.705, 0.113],
    [0.681, 0.074],
    [0.568, 0.024],
    [0.479, 0.011],
    [0, 0.009],
  ])
  hoop(base, glass(0xf9f5df, 0.461), 0.712, 0.011, 0.107)
  const bounce = attach(root, new T.PointLight(0xff5509, 0, 1.63, 1.74))
  const secondary = attach(root, new T.PointLight(0xffb02d, 0, 1.38, 1.79))
  root.rotation.x = 0.18
  for (const p of parts) p.dispose()
  const sparks = trails(root, {
    count: 468,
    duration: 0.183,
    span: 0.098,
    thick: 0.0075,
    gravity: 1.39,
    spread: 1.22,
    scale: 1.69,
    begin: 0.095,
    finish: 0.84,
  })
  const dust = trails(root, {
    count: 813,
    duration: 0.27,
    span: 0.026,
    thick: 0.007,
    gravity: 0.89,
    spread: 1.32,
    scale: 1.92,
    begin: 0.105,
    finish: 0.795,
    key: 358,
    color: '#ff590e',
    core: '#ffd271',
  })
  const f = glare(root, '#ff620d', 3.2, 0.19)
  const f2 = glare(root, '#ffae38', 0.97, 0.67)
  const smoke = volume(root, '#cb7037', '#a9947a', 2)
  return {
    root,
    seek(p) {
      mat.uniforms.time.value = p
      const i = pulse(p, 0.09, 0.35, 0.64, 0.89)
      const a = (p - 0.52) * 1.42
      junctions(p)
      pan.update(p)
      bounce.position.set(a, -0.351, 0.376)
      bounce.intensity = 0.246 * i * (0.91 + 0.12 * sin(168 * p))
      secondary.position.set(a * 0.63, -0.27, -0.197)
      secondary.intensity = 0.113 * i * (0.99 + 0.18 * cos(140 * p))
      sparks(p, 1.86)
      dust(p, 1.57)
      smoke(3 * p, 0.204 * i, 0, 0.49, 0, 1.15, 1.12, 0.98)
      f.obj.position.set(a, 0.02, 0.28)
      f2.obj.position.set(a, 0.07 + 0.095 * sin(38 * p), 0.35)
      f(0.161 * i)
      f2((0.078 + 0.054 * sin(p * 44)) * i)
    },
  }
}

export function hydrogen() {
  const root = new T.Group()
  const globe = mesh(
    root,
    new T.SphereGeometry(0.68, 96, 64),
    new T.MeshPhysicalMaterial({
      color: 0xe97814,
      metalness: 0.018,
      roughness: 0.406,
      transparent: true,
      opacity: 0.7,
      clearcoat: 0.14,
      iridescence: 0.015,
      emissive: 0x591b04,
      emissiveIntensity: 0.61,
    }),
  )
  // An inflated latex envelope narrows into the knot. Folds at its
  // lower pole remain opaque as the stretched sides turn translucent.
  const shell = globe.geometry.getAttribute('position')
  for (let j = 0; j < shell.count; j++) {
    const x = shell.getX(j),
      y = shell.getY(j),
      z = shell.getZ(j)
    const fold = s(-y, 0.305, 0.66)
    const radius = 1 - 0.154 * fold + 0.053 * fold * fold * sin(11 * Math.atan2(z, x))
    shell.setXYZ(j, x * radius, y - 0.023 * fold, z * radius)
  }
  globe.geometry.computeVertexNormals()
  const neck = lathe(root, metal(0xcd4609, 0.488, 0.046), [
    [0.006, -0.843],
    [0.078, -0.84],
    [0.084, -0.829],
    [0.083, -0.818],
    [0.064, -0.81],
    [0.023, -0.744],
    [0.033, -0.695],
    [0.006, -0.678],
  ])
  const knot = mesh(
    neck,
    new T.TorusKnotGeometry(0.035, 0.015, 74, 9, 2, 3),
    metal(0xb43204, 0.522, 0.046),
    0,
    -0.744,
    0,
  )
  knot.scale.y = 0.71
  const relics = Array.from({ length: 7 }, (_, j) => {
    const g = new T.PlaneGeometry(0.05 + 0.007 * j, 0.134 + 0.021 * j, 6, 8)
    const attr = g.getAttribute('position')
    for (let i = 0; i < attr.count; i++) {
      const a = attr.getX(i),
        b = attr.getY(i),
        u = attr.getY(i) / (0.134 + 0.021 * j) + 0.5
      attr.setXYZ(
        i,
        a * (0.51 + u * 0.63),
        u * (0.118 + 0.028 * j) + 0.021 * u * cos(i * 1.185 + j),
        0.02 * sin(103 * a + 18 * b),
      )
    }
    g.computeVertexNormals()
    const bit = mesh(neck, g, metal(0xc64104, 0.418, 0.056, { side: T.DoubleSide }), 0, -0.72, 0)
    bit.rotation.y = j * 2.4
    return bit
  })
  const wake = volume(root, '#81899c', '#b0b6c9', 2)
  const stem = tube(
    root,
    metal(0xd24806, 0.58, 0.2),
    [
      [0, -0.61, 0],
      [0.02, -0.75, 0.01],
      [0.07, -0.78, 0],
    ],
    0.052,
    14,
  )
  const cord = tube(
    root,
    metal(0x86919f),
    [
      [0.02, -0.74, 0],
      [-0.052, -0.99, 0.0],
      [0.03, -1.3, 0],
    ],
    0.005,
  )
  const fragments = new T.InstancedMesh(new T.OctahedronGeometry(0.093, 1), metal(0xda5109, 0.54, 0.14), 15)
  const r = seed(24),
    tmp = new T.Object3D()
  const bits = Array.from({ length: 15 }, () =>
    v(2 * r() - 1, r() * 2 - 1, 2 * r() - 1)
      .normalize()
      .multiplyScalar(0.64 + 0.65 * r()),
  )
  root.add(fragments)
  const combustion = plumeFront(root)
  const flashbulb = attach(root, new T.PointLight(0xff8341, 0, 3, 0.96), 0.37, -0.12, 0.285)
  const flash = glare(root, '#ffbf75', 4, 0.52)
  return {
    root,
    seek(t) {
      combustion(t)
      flashbulb.intensity = pulse(t, 0.048, 0.097, 0.228, 0.56) * 1.44
      root.userData.radiator = flashbulb
      flashbulb.position.set(0.374 * (1 - s(t, 0.051, 0.157)), -0.12 + 0.301 * s(t, 0.09, 0.529), 0.218)
      const p = t < 0.061 ? (t * 0.283) / 0.061 : 0.283 + ((t - 0.061) * 0.717) / 0.939
      const breakage = s(t, 0.061, 0.095),
        f = s(t, 0.061, 0.327)
      globe.scale.set(1, 1.115, 1).multiplyScalar(0.935 + 0.081 * s(p, 0.05, 0.27))
      globe.position.y = 0.018 * sin(p * 28)
      globe.material.opacity = (1 - breakage) * 0.72
      globe.visible = stem.visible = breakage < 1
      const retreat = s(p, 0.303, 0.81)
      neck.rotation.z = retreat * 0.32 - 0.153 * breakage * sin(t * 14)
      neck.rotation.y = 0.77 * retreat
      neck.position.y = -retreat * 0.48 - 0.21 * s(t, 0.086, 0.419)
      relics.forEach((b, j) => {
        b.visible = breakage > 0.02
        b.scale.set(breakage, breakage * (0.56 + 0.37 * cos(j * 6.87 + t * 16)), breakage)
        b.rotation.x = 0.67 * cos(j * 5.2) + (0.84 - 0.716 * retreat) * sin(t * (14 + j) + j)
        b.rotation.z = 0.71 * sin(j) + 0.32 * sin(24 * t + j)
      })
      wake(
        1.674 * t,
        0.46 * pulse(t, 0.518, 0.817, 0.898, 1.32),
        -0.11,
        0.47 + 0.41 * retreat,
        0,
        1.03,
        1.24,
        1.05,
      )
      cord.rotation.copy(neck.rotation)
      cord.position.y = neck.position.y
      fragments.visible = breakage > 0
      bits.forEach((dir, j) => {
        tmp.position.copy(dir).multiplyScalar(0.5 + f * 0.59 + Math.max(0, p - 0.33) * 1.42)
        tmp.position.y -= 4.2 * Math.max(0, p - 0.3) ** 2
        tmp.scale.set(0.17, 0.94, 0.38).multiplyScalar(0.54 * breakage * (1 - s(p, 0.389, 0.647)))
        tmp.rotation.set(p * 14 + j, 6 * j + p * 4, j * 3 + p * 8)
        tmp.updateMatrix()
        fragments.setMatrixAt(j, tmp.matrix)
      })
      fragments.instanceMatrix.needsUpdate = true
      flash.obj.position.set(0.54 * (1 - s(t, 0.055, 0.159)), -0.17 + 0.28 * f, 0.23)
      flash(pulse(t, 0.052, 0.081, 0.1, 0.19) * 0.72 + pulse(t, 0.09, 0.175, 0.395, 0.732) * 0.17)
    },
  }
}

export function pyrotechnic(z) {
  const root = new T.Group(),
    green = z === 56,
    red = z === 38,
    white = z === 22
  const tint = green ? '#63ff49' : red ? '#ff212d' : '#99bdff',
    hot = green ? '#a2ff81' : red ? '#ff8c60' : '#ffffff'
  const ball = glare(root, tint, 3.2, 0.14),
    shine = glare(root, '#ffce88', 1.64, 0.43)
  const cloud = volume(root, white ? '#969696' : tint, hot, 2)
  const bursts = []
  const aim = (root.userData.aim = v())
  const mount = attach(root, new T.Group(), 0, -1.15)
  if (white) {
    lathe(mount, metal(0x43404b, 0.51), [
      [0, -0.09],
      [0.23, -0.09],
      [0.249, -0.071],
      [0.096, 0.22],
      [0.047, 0.22],
      [0, 0.142],
    ])
    hoop(mount, metal(0xb78c63), 0.091, 0.016, 0.198)
  }
  const nucleus = glare(root, '#ffad5b', 1.28, 0.44)
  const ember = mesh(root, new T.SphereGeometry(0.031, 16, 14), emit('#ffb348', 2.7))
  const tails = trails(root, {
    style: 2,
    count: 422,
    begin: -0.119,
    finish: 0.247,
    span: 0.273,
    duration: 0.17,
    gravity: 2.76,
    scale: 0.233,
    spread: 1.34,
  })
  const haze = volume(root, '#65696f', '#b8bdc2', 2)
  const jetLamp = white ? attach(root, new T.PointLight(0xffd7ab, 0, 1.16, 1.82), 0, -0.71, 0.196) : null

  const comet = trails(root, {
    style: 2,
    count: 126,
    key: z,
    scale: 1.6,
    origin: [0, -1.18, 0],
    begin: -0.07,
    finish: 0.15,
    span: 0.16,
    duration: 0.35,
    gravity: 1.52,
    spread: 0.1,
  })
  for (let i = 0; i < (white ? 1 : 3); i++) {
    const start = 0.255 + i * (green ? 0.106 : 0.082) + (i === 2 ? 0.037 : 0)
    const origin = white
      ? [0, -0.93, 0]
      : [
          [0, 0.23, 0.05],
          [-0.87, -0.2, 0.5],
          [0.76, 0.13, -0.3],
        ][i]
    const scale = white ? 3.16 : i === 0 ? 1.53 : i === 1 ? 0.831 : 0.681
    const params = {
      ring: green,
      style: white ? 2 : 1,
      origin,
      scale,
      spread: white ? 1.29 : 1.07,
      count: white ? 1041 : 203,
      begin: white ? 0.043 : start,
      finish: white ? 0.76 : start + 0.012,
      gravity: white ? 3.6 : green ? 0.87 : 1.23,
      key: z + i * 3,
      duration: white ? 0.39 : 0.614,
      span: white ? 0.111 : green ? 0.296 : 0.244,
      thick: 0.0087,
      color: tint,
      core: hot,
    }
    const group = attach(root, new T.Group())
    const sparkle = trails(group, params),
      trace = trails(group, {
        ...params,
        key: 7 + z + i,
        span: white ? 0.098 : 0.086,
        thick: 0.0048,
        count: white ? 1025 : 288,
        color: white ? '#ffa939' : hot,
        core: '#ffefd6',
      })
    const flash = glare(group, tint, 1.66, 0.49, ...origin)
    const children = glitterCloud(group, origin, scale, start, z, i)
    const illuminated = Array.from({ length: white ? 1 : 3 }, () =>
      volume(group, white ? '#a39683' : tint, hot, 2),
    )
    bursts.push((p) => {
      children(p)
      const age = white ? p - 0.054 : p - start
      const hotCloud = white ? pulse(age, 0.0, 0.32, 0.58, 0.927) : pulse(age, 0.013, 0.068, 0.196, 0.539)
      illuminated.forEach((fog, k) => {
        const cloudRadius = (0.113 + (0.36 + 0.64 * s(age, 0.017, 0.418)) * 0.417) * Math.min(1.07, scale)
        const yaw = 4.12 * i + k * 2.1
        const shift = scale * 0.358 * s(age, 0.048, 0.365)
        fog(
          p * 2.09 + k * 0.84 + i,
          hotCloud * (white ? 0.891 : 1.193),
          origin[0] + (white ? 0.111 : shift * cos(yaw)) + 0.225 * age,
          origin[1] + (white ? 0.59 : shift * sin(yaw) + 0.158 * age),
          origin[2] - 0.157,
          cloudRadius * 1.35,
          white ? 0.972 : cloudRadius,
          0.775 * cloudRadius,
        )
      })
      sparkle(p, white ? 1.57 : 2.28)
      trace(p, 1.63)
      flash(
        white
          ? 0.233 * pulse(p, 0.052, 0.133, 0.615, 0.814)
          : 0.429 * pulse(p, start, start + 0.014, start + 0.035, start + 0.18),
      )
    })
  }
  return {
    root,
    seek(p) {
      if (!white) root.position.copy(aim).multiplyScalar(s(p, 0.021, 0.255))
      const u = pulse(p, 0.21, 0.34, 0.51, 1.25),
        duration = 0.1 + p * 0.83
      const height = white ? -0.924 : -1.12 + 1.35 * (1 - Math.pow(1 - Math.min(1, p / 0.259), 1.4))
      ember.position.set(0, height, 0.035)
      ember.visible = (p < 0.27 || (white && p < 0.81)) && p > 0.044
      if (jetLamp) root.userData.radiator = jetLamp
      if (jetLamp)
        jetLamp.intensity = 0.226 * pulse(p, 0.057, 0.151, 0.637, 0.838) * (0.984 + 0.154 * sin(145 * p))
      nucleus.obj.position.copy(ember.position)
      nucleus(white ? pulse(p, 0.04, 0.11, 0.656, 0.836) * 0.49 : 0.84 * (1 - s(p, 0.25, 0.42)))
      tails(p, white ? pulse(p, 0.06, 0.11, 0.613, 0.807) * 0.53 : 1.1, ember.position)
      comet(p, !white ? 1.4 : 0)
      ball(u * 0.11)
      shine(pulse(p, 0.26, 0.3, 0.32, 0.52))
      haze(p * 2.68, 1.02 * pulse(p, 0.61, 0.96, 1, 1.37), 0, 0.23, 0, 1.65, 1.55, 1.44)

      for (const fn of bursts) fn(p)
      cloud(
        p * 1.4,
        u * 0.812,
        0.24 * p,
        white ? -0.3 : 0.3,
        0,
        1.5 * duration,
        1.55 * duration,
        1.4 * duration,
      )
    },
  }
}

export function coil(z) {
  const root = new T.Group(),
    mg = z === 12
  const hot = mg ? '#d0e4ff' : '#ff8a17'
  const path = []
  for (let i = 0; i < 190; i++) {
    const t = i / 189,
      a = tau * t * (mg ? 3.5 : 19)
    path.push(
      mg
        ? v(0.305 * cos(a), 1.48 * t - 0.8, 0.31 * sin(a))
        : v(1.63 * t - 0.81, 0.078 * cos(a) - 0.046 * sin(t * Math.PI) + 0.01 * sin(27 * t), 0.098 * sin(a)),
    )
  }
  const centerline = new T.CatmullRomCurve3(path)
  const geo = new T.TubeGeometry(centerline, mg ? 205 : 450, mg ? 0.049 : 0.014, mg ? 4 : 8)
  const attr = geo.attributes.position
  if (mg)
    for (let i = 0; i < attr.count; i++) {
      const a = geo.attributes.uv.getX(i),
        q = v().fromBufferAttribute(attr, i),
        c = centerline.getPointAt(a)
      q.lerp(c, 0.78)
      q.y += (geo.attributes.uv.getY(i) < 0.5 ? 1 : -1) * 0.065
      attr.setXYZ(i, ...q)
    }
  geo.computeVertexNormals()
  const u = { value: 0 }
  const mat = metal(0xccd3df, 0.2, 0.91)
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.front = u
    sh.vertexShader =
      'varying float wire;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n wire=uv.x;')
    sh.fragmentShader =
      'varying float wire;uniform float front;\n' +
      sh.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        mg
          ? `
    float distance=wire-front;
    totalEmissiveRadiance+=vec3(2.7,4.2,6.2)*exp(-abs(distance)*24.);
    diffuseColor.rgb=mix(vec3(.87,.82,.74),diffuseColor.rgb,smoothstep(-.045,.0,distance));
    metalnessFactor*=smoothstep(-.055,-.01,distance);
    roughnessFactor=max(roughnessFactor,(1.-metalnessFactor)*.74);
   `
          : `
    float temp=front*(1.-.64*pow(abs(2.*wire-1.),5.));
    totalEmissiveRadiance+=vec3(2.4*temp,temp*temp*.85,pow(temp,4.)*.205)*4.6;
    `,
      )
  }
  mesh(root, geo, mat)
  const a = metal(0xa4abba)
  if (!mg) {
    for (const i of [-1, 1]) {
      tube(
        root,
        a,
        [
          [0.81 * i, 0.082, 0],
          [0.894 * i, 0.08, 0],
          [0.688 * i, -0.535, 0],
          [0.414 * i, -1.005, 0],
        ],
        0.016,
        30,
      )
    }
    envelope(root, u)
  } else {
    tube(
      root,
      a,
      [
        [-0.31, 0.68, 0],
        [-0.59, 0.93, 0],
        [-1.23, 1.05, 0],
      ],
      0.037,
    )
    tube(
      root,
      a,
      [
        [-0.31, 0.68, 0],
        [-0.54, 0.81, 0],
        [-1.2, 0.93, 0],
      ],
      0.03,
    )
  }
  const star = glare(root, hot, 2.87, 0.54),
    fire = volume(root, '#7ca5ff', '#f2faff'),
    mist = volume(root, '#b6bfd9', '#f1f4ff', 2)
  const burn = trails(root, {
    duration: 0.18,
    span: 0.16,
    count: 582,
    gravity: 2.9,
    spread: 1.4,
    scale: 1.1,
    begin: 0.12,
    finish: 0.84,
    color: '#ffa155',
    core: '#ffebbe',
  })
  const lamp = lit(root, hot)
  return {
    root,
    seek(p) {
      const k = pulse(p, 0.09, 0.32, 0.72, 0.93),
        f = 1.14 * s(p, 0.1, 0.93) - 0.064
      const pos = mg ? centerline.getPointAt(T.MathUtils.clamp(f, 0, 1)) : v()
      star.obj.position.copy(pos)
      star(k * (mg ? 1.14 : 0.77))
      u.value = mg ? f : k
      lamp.position.copy(pos)
      lamp.position.z += 0.25
      lamp.intensity = k * 0.56
      fire(5 * p, mg ? k * 1.98 : 0, pos.x, pos.y + 0.21, pos.z, 0.36, 0.43, 0.38)
      mist(p * 2, mg ? pulse(p, 0.16, 0.32, 0.8, 1.17) : 0, pos.x * 0.41, pos.y + 0.324, 0, 1.01, 0.93, 0.9)
      burn(p, mg ? k * 1.5 : 0, pos)
    },
  }
}

// Salt emission, sulfur combustion, and a glowing splint in oxygen.
export function flame(z) {
  const root = new T.Group(),
    r = seed(z),
    sulfur = z === 16,
    oxygen = z === 8,
    copper = z === 29,
    lithium = z === 3
  const [tint, hot] = {
    3: ['#f30424', '#ff2255'],
    20: ['#ff4211', '#ff8a3b'],
    29: ['#009a8f', '#1dffa1'],
    16: ['#231392', '#6574ff'],
    8: ['#ff3904', '#ffcc87'],
  }[z]
  const lamp = lit(root, tint),
    wire = metal(0xaeb3bd, 0.21, 0.93)
  let tip
  if (sulfur) {
    lathe(root, metal(0x49485a, 0.47), [
      [0, -0.94],
      [0.17, -0.93],
      [0.35, -0.8],
      [0.55, -0.61],
      [0.58, -0.53],
      [0.59, -0.45],
      [0.54, -0.44],
      [0.42, -0.58],
      [0.27, -0.63],
      [0, -0.67],
    ])
    hoop(root, wire, 0.556, 0.024, -0.46)
    tube(
      root,
      wire,
      [
        [0.52, -0.5, 0],
        [0.88, -0.33, 0.03],
        [1.54, -0.27, -0.04],
      ],
      0.047,
    )
    const yellow = metal(0xd89f06, 0.46, 0.068)
    const lump = []
    const meltMat = metal(0x763208, 0.175, 0.095, { emissive: 0x3b0d01, emissiveIntensity: 0.31 })
    const melt = mesh(root, new T.SphereGeometry(0.467, 86, 28), meltMat, 0, -0.505, 0)
    const heatSources = Array.from({ length: 3 }, (_, i) => {
      const bulb = lit(root, 0x584eff)
      bulb.position.set(0.318 * cos((i * tau) / 3), -0.3, 0.318 * sin((i * tau) / 3))
      return bulb
    })
    for (let i = 0; i < 61; i++) {
      const a = r() * tau,
        d = 0.42 * Math.sqrt(r())
      const grain = mesh(
        root,
        new T.IcosahedronGeometry(0.053 + 0.046 * r(), i % 4 === 1 ? 1 : 0),
        yellow,
        d * cos(a),
        -0.398 + 0.06 * r() - 0.22 * d,
        d * sin(a),
      )
      grain.rotation.set(r() * 6, r() * 4, r() * 3)
      lump.push({ grain, y: grain.position.y, level: 0.029 + d * 0.351 + 0.081 * r() })
    }
    tip = (p, y, h) => {
      melt.scale.y = 0.078 + 0.19 * s(p, 0, 0.24) - 0.093 * s(p, 0.64, 0.96)
      meltMat.color.set(0xa85307).lerp(new T.Color(0x52200a), s(p, 0.11, 0.49))
      for (const { grain, y, level } of lump) {
        const loss = s(p, level, level + 0.229)
        grain.position.y = y - 0.162 * loss
        grain.scale.setScalar(1 - 0.999 * loss)
      }
      heatSources.forEach((bulb, i) => (bulb.intensity = 0.0049 * h * (1 + 0.19 * cos(i * 9.2 + p * 64.1))))
      yellow.color.set(0xd89f06).lerp(new T.Color(0x673008), s(p, 0.067, 0.285))
    }
  } else if (oxygen) {
    const optic = bottleGlass()
    lathe(root, optic.mat, [
      [0, -1.095],
      [0.65, -1.095],
      [0.73, -1.065],
      [0.75, -1.02],
      [0.75, 0.55],
      [0.74, 0.6],
      [0.68, 0.67],
      [0.43, 0.72],
      [0.41, 0.77],
      [0.41, 0.94],
    ])
    hoop(root, glass(0xcdefff, 0.229), 0.414, 0.023, 0.94)
    hoop(root, glass(0xb4d8ef, 0.162), 0.726, 0.016, -1.043)
    const ghost = glare(root, '#ffb34d', 0.927, 0.028, 0, -1.01, 0)
    const stick = attach(root, new T.Group())
    const wood = metal(0xbd803d, 0.7, 0)
    mesh(stick, new T.BoxGeometry(0.091, 1.4, 0.085), wood, 0, 0.86, 0)
    const coal = metal(0x240b03, 0.64, 0.09, { emissive: 0xff3100 })
    mesh(stick, new T.BoxGeometry(0.092, 0.25, 0.087), coal, 0, 0.108, 0)
    stick.rotation.z = -0.14
    tip = (p, y, h) => {
      optic.update(h, y + 0.18)
      ghost(h * 0.203)
      stick.position.y = y
      coal.emissiveIntensity = 0.49 + 2 * h - 0.45 * s(p, 0.68, 0.99)
    }
  } else {
    lathe(root, metal(0x82736b, 0.21, 0.8), [
      [0.0, -1.27],
      [0.28, -1.27],
      [0.29, -1.15],
      [0.15, -1.04],
      [0.145, -0.78],
      [0.155, -0.75],
      [0.155, -0.71],
      [0.123, -0.7],
      [0.12, -0.84],
      [0, -0.85],
    ])
    for (let i = 0; i < 6; i++) hoop(root, wire, 0.154, 0.012, -1.18 + 0.02 * i)
    const g = attach(root, new T.Group()),
      points = []
    const n = copper ? 4.6 : lithium ? 1.13 : 2.28
    for (let i = 0; i < 123; i++) {
      const a = (i / 122) * tau * n
      points.push(
        copper
          ? v(0.16 * cos(a), (0.35 * i) / 122, 0.16 * sin(a))
          : v(0.12 * cos(a), 0.119 * sin(a), i * 0.00064),
      )
    }
    const m = copper ? metal(0xdd7438, 0.27, 0.85) : wire
    tube(g, m, points, copper ? 0.022 : 0.014, 162)
    tube(
      g,
      m,
      [
        [copper ? 0.16 : 0.12, 0, 0],
        [0.55, 0.12, -0.02],
        [1.34, 0.45, -0.14],
      ],
      copper ? 0.022 : 0.015,
    )
    if (!copper)
      for (let i = 0; i < 93; i++) {
        const a = r() * tau,
          d = 0.103 * r()
        mesh(
          g,
          new T.OctahedronGeometry(0.018 + 0.025 * r()),
          metal(0xfffdfb, 0.44, 0.04),
          d * cos(a),
          d * sin(a),
          0.03 + 0.062 * r(),
        )
      }
    tip = (p, y, h) => {
      g.position.set(0.63 * (1 - s(p, 0.02, 0.25)), -0.35, 0)
      m.emissive.set(tint).multiplyScalar(0.17 * h)
    }
  }
  const hotGlow = glare(root, tint, 2.9, 0.11)
  const plume = volume(root, tint, hot),
    base = volume(root, '#1f2aff', '#3788ff')
  const jets = Array.from({ length: sulfur ? 5 : 2 }, () => volume(root, tint, hot))
  const smoke = volume(root, '#68759b', '#b0bbed', 2)
  return {
    root,
    seek(p) {
      const h = pulse(p, oxygen ? 0.241 : 0.145, oxygen ? 0.292 : 0.348, oxygen ? 0.629 : 0.815, 0.99)
      const y = oxygen ? 0.24 - 0.75 * s(p, 0, 0.27) : sulfur ? -0.43 : -0.4
      const f =
        h * (0.921 + 0.097 * cos(69 * p) + 0.096 * sin(122 * p)) +
        (oxygen ? 0.52 * pulse(p, 0.232, 0.281, 0.306, 0.394) : 0)
      tip(p, y, h)
      const height = 0.121 + (oxygen ? 0.388 : sulfur ? 0.576 : 0.82) * f
      plume(
        5 * p,
        f * (sulfur ? 1.043 : 2.31),
        0,
        y + height * 0.76,
        0,
        (sulfur ? 0.695 : 0.411) * (0.4 + f * 0.62),
        height,
        sulfur ? 0.597 : 0.353,
      )
      jets.forEach((j, i) => {
        const a = (i * tau) / jets.length,
          b = 0.14 + (sulfur ? 0.376 : 0.281) * f * (1 + 0.39 * sin(63 * p + 3 * a) + 0.157 * cos(45 * p + i))
        j(
          5.5 * p + i * 2,
          f * (sulfur ? 1.347 : 1.146),
          cos(a) * (sulfur ? 0.262 + 0.066 * cos(a + 56 * p) : 0.089),
          y + 0.66 * b,
          sin(a) * 0.269,
          sulfur ? 0.245 : 0.165,
          b,
          0.21,
        )
      })
      smoke(p * 2, (sulfur ? 0 : 0.219) * pulse(p, 0.72, 0.93, 0.94, 1.15), 0, y + 0.81, 0, 0.66, 1, 0.65)
      base(p * 4, oxygen || sulfur ? 0 : 1.41 * (1 - s(p, 0.75, 1)), 0, -0.38, 0, 0.24, 0.436, 0.26)
      lamp.position.set(0.06, y + 0.19, 0.22)
      lamp.intensity = (sulfur ? 0.0082 : 0.067) * f
      hotGlow.obj.position.set(0, y + 0.34, 0)
      hotGlow((sulfur ? 0.173 : 0.347) * f)
    },
  }
}

export function water(z) {
  const root = new T.Group(),
    k = z === 19,
    tint = k ? '#9033ff' : '#ff8500',
    hot = k ? '#f7a1ff' : '#ffea56'
  const tank = attach(root, new T.Group(), 0, -0.48, 0)
  tank.rotation.x = 0.28
  tank.scale.setScalar(0.946)
  const radius = 1.19
  const wall = glass(0xb4e0ff, 0.157)
  lathe(tank, wall, [
    [0, -0.41],
    [1.09, -0.41],
    [1.154, -0.386],
    [1.2, -0.34],
    [1.21, 0.18],
  ])
  hoop(tank, glass(0xbce6ff, 0.269), 1.21, 0.019, 0.18)
  lathe(tank, glass(0x4f92c9, 0.37), [
    [0, -0.389],
    [1.165, -0.37],
    [1.19, -0.326],
    [1.19, 0],
  ])
  const geo = new T.RingGeometry(0.0001, radius, 124, 68).rotateX(-Math.PI * 0.5)
  const attr = geo.attributes.position
  const liquid = metal(0x577999, 0.072, 0.64, { side: T.DoubleSide })
  mesh(tank, geo, liquid)
  const bead = mesh(tank, new T.SphereGeometry(0.112, 40, 30), metal(0xe0e9ff, 0.15, 0.98))
  const spray = new T.InstancedMesh(new T.SphereGeometry(0.016, 8, 6), metal(0xafdaff, 0.14, 0.57), 480)
  tank.add(spray)
  spray.frustumCulled = false
  const r = seed(484),
    tmp = new T.Object3D()
  const drops = Array.from({ length: 480 }, (_, i) => [
    r() * tau,
    r(),
    r(),
    r(),
    i < 175,
    k && i < 175 ? 0.432 + r() * 0.06 : 0.121 + r() * (k ? 0.42 : 0.673),
  ])
  const flame = volume(root, tint, hot),
    burst = volume(root, tint, hot, 1),
    vapor = volume(root, '#8997ba', '#ced4ec', 2)
  const flash = glare(root, tint, 3.63, 0.43),
    lamp = lit(root, hot)
  const x = (t) => 0.598 * sin(t * 14 - 1.92),
    d = (t) => 0.49 * cos(t * 17 + 0.85)
  return {
    root,
    seek(p) {
      const t = Math.min(k ? 0.45 : 0.799, Math.max(0.121, p)),
        f = pulse(p, k ? 0.23 : 0.31, 0.425, k ? 0.472 : 0.714, k ? 0.56 : 0.83),
        h = k ? pulse(p, 0.425, 0.47, 0.54, 0.74) : 0
      const a = x(t),
        b = d(t),
        u = 1 - s(p, k ? 0.428 : 0.23, k ? 0.5 : 0.82)
      bead.position.set(a, 0.05 + 0.96 * (1 - s(p, 0, 0.124)), b)
      bead.scale.setScalar(u)
      bead.visible = u > 0
      for (let i = 0; i < attr.count; i++) {
        const xx = attr.getX(i),
          zz = attr.getZ(i)
        const l = Math.sqrt((xx - a) ** 2 + (zz - b) ** 2)
        let y = 0.005 * sin(9 * xx + 14 * p) * sin(14 * zz - 9 * p)
        y +=
          pulse(p, 0.12, 0.18, k ? 0.59 : 0.81, 0.99) *
          (0.027 * sin(32 * l - 94 * p) * Math.exp(-l * 1.96) + 0.035 * Math.exp(-l * 9))
        y +=
          h *
          0.22 *
          Math.exp(-((l - 1.56 * (p - 0.36)) ** 2) * 87) *
          (0.94 + 0.31 * sin(10 * Math.atan2(xx - a, zz - b)))
        y +=
          0.017 * pulse(p, 0.12, 0.19, 0.77, 0.98) * cos(21 * Math.hypot(xx - x(0.121), zz - d(0.121)) - 67 * p)
        attr.setY(i, y)
      }
      attr.needsUpdate = true
      geo.computeVertexNormals()
      drops.forEach(([q, j, y, w, shock, start], i) => {
        const life = (p - start) / ((k && shock ? 0.235 : 0.075) * (0.5 + y))
        if (life < 0 || life > 1) tmp.scale.setScalar(0)
        else {
          const length = (0.62 + j * 0.97) * (k && shock ? 1.09 : 0.25),
            dist = length * life
          const at = Math.min(start, k ? 0.45 : 0.799)
          tmp.position.set(x(at) + dist * cos(q), length * life * (1 - life) * 4 * y, d(at) + dist * sin(q))
          tmp.scale.setScalar((0.24 + w) * sin(Math.PI * life))
          tmp.scale.y *= 1.9
        }
        tmp.updateMatrix()
        spray.setMatrixAt(i, tmp.matrix)
      })
      spray.instanceMatrix.needsUpdate = true
      let y = -0.394 - 0.28 * b
      const l = 0.38 + 0.47 * f
      flame(4.8 * p, 2.65 * f, a, y + 0.75 * l, b, 0.53, l, 0.46)
      const radius = 0.17 + 1.07 * s(p, 0.423, 0.6)
      burst(3 * p, h * 0.97, a, y + 0.33, b, radius, radius * 0.85, radius)
      vapor(2.67 * p, 0.7 * pulse(p, 0.125, 0.33, 0.78, 1.1), 0.61 * a, y + 0.48, 0.8 * b, 1.23, 1.07, 1)
      flash.obj.position.set(a, y + 0.23, b)
      flash(0.24 * f + 0.93 * h)
      lamp.position.set(a, y + 0.21, b)
      lamp.intensity = 0.53 * f + 0.98 * h
    },
  }
}

export function colloid() {
  const root = new T.Group()
  const sets = []
  for (let j = 0; j < 2; j++) {
    const g = attach(root, new T.Group(), j ? 0.583 : -0.59)
    sets.push(suspension(g, j))
  }
  root.rotation.x = 0.146
  return {
    root,
    seek(p) {
      sets.forEach((f, i) => f(i ? p * (root.userData.probe ?? 1) : p))
      root.rotation.y = 0.153 * sin(5 * p)
    },
  }
}
export function phosphors() {
  const root = new T.Group(),
    pts = []
  for (let j = 0; j < 2; j++) {
    const strand = []
    for (let i = 0; i <= 144; i++) {
      const t = i / 144,
        a = t * 2.8 * tau + j * Math.PI
      strand.push(v(0.556 * cos(a), -0.627 + 1.496 * t, 0.55 * sin(a)))
    }
    if (j) strand.reverse()
    pts.push(...strand)
  }
  const ce = metal(0xc6b6ac, 0.35, 0.36)
  lathe(root, ce, [
    [0, -1.21],
    [0.36, -1.21],
    [0.39, -1.1],
    [0.54, -0.957],
    [0.69, -0.81],
    [0.69, -0.612],
    [0, -0.612],
  ])
  for (let i = 0; i < 4; i++) hoop(root, metal(0x454957), 0.37, 0.038, -1.25 + 0.067 * i)
  const m = metal(0x98a3b1, 0.34, 0.01),
    c = { value: 0 }
  m.onBeforeCompile = (sh) => {
    sh.uniforms.rise = c
    sh.vertexShader =
      'varying float x;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n x=uv.x;')
    sh.fragmentShader =
      'varying float x;uniform float rise;\n' +
      sh.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        'float gap=rise-min(x,1.-x);float edge=exp(-abs(gap)*21.);totalEmissiveRadiance+=vec3(.95,1.33,1.52)*smoothstep(0.,.28,gap)*1.6+vec3(.43,.01,1.)*edge*1.71;',
      )
  }
  tube(root, m, pts, 0.101, 450)
  tube(root, glass(0xf6ffff, 0.128), pts, 0.116, 450)
  const halo = glare(root, '#92cfff', 3.76, 0.16),
    front = [0, 1].map(() => glare(root, '#813eff', 1.49, 0.38))
  root.rotation.x = 0.203
  return {
    root,
    seek(p) {
      const h = s(p, 0.04, 0.68)
      c.value = h * 0.96 - 0.15
      const q = Math.floor(Math.max(0, Math.min(0.5, c.value)) * (pts.length - 1))
      for (let i = 0; i < 2; i++) {
        front[i].obj.position.copy(pts[i ? pts.length - 1 - q : q])
        front[i](0.47 * pulse(p, 0.13, 0.22, 0.35, 0.47))
      }
      halo(0.43 * s(p, 0.31, 0.6))
      root.rotation.y = -0.42 + p * 0.92
    },
  }
}

function textSign(g, words, x, y) {
  const c = document.createElement('canvas')
  c.width = 416
  c.height = 96
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#eef4ff'
  ctx.font = 'bold 56px monospace'
  ctx.textAlign = 'center'
  ctx.fillText(words, 208, 66)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return mesh(
    g,
    new T.PlaneGeometry(0.78, 0.18),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    x,
    y,
    0.017,
  )
}
export function spectrum(z) {
  const rb = z === 37,
    root = new T.Group(),
    tint = rb ? '#ad3dff' : '#1960ff',
    hot = rb ? '#ff42d7' : '#5e88ff'
  const metalBase = metal(0xb49c7b, 0.23, 0.95),
    dark = metal(0x293343, 0.5, 0.5)
  const frame = attach(root, new T.Group(), 0, 0.61, -0.31)
  mesh(frame, new T.BoxGeometry(2.21, 0.78, 0.11), metalBase, 0, 0, -0.072)
  mesh(frame, new T.BoxGeometry(2.148, 0.724, 0.024), dark, 0, 0, -0.012)
  for (let i = -23; i <= 23; i++)
    mesh(frame, new T.BoxGeometry(0.006, i % 5 ? 0.03 : 0.071, 0.008), metalBase, 0.043 * i, -0.069)
  const lines = Array.from({ length: 2 }, (_, j) => {
    const x = (j * 2 - 1) * (rb ? 0.375 : 0.605)
    const m = emit(tint)
    mesh(frame, new T.BoxGeometry(0.022, 0.375, 0.019), m, x, 0.126, 0)
    textSign(frame, (rb ? ['420.18', '421.55'] : ['455.53', '459.32'])[j] + ' nm', x, -0.223)
    const spark = glare(frame, tint, 1.08, 0.37, x, 0.087, 0.02)
    return (p) => {
      const h = s(p, 0.25 + 0.115 * j, 0.52 + 0.09 * j)
      m.color.set(tint).multiplyScalar(h * 3.4)
      spark(0.71 * h)
    }
  })
  const burner = attach(root, new T.Group(), rb ? -0.79 : 0.81, -0.71, 0)
  lathe(burner, metalBase, [
    [0, -0.38],
    [0.24, -0.38],
    [0.27, -0.29],
    [0.118, -0.19],
    [0.118, 0.012],
    [0.09, 0.045],
    [0.07, -0.13],
    [0, -0.19],
  ])
  const fire = volume(burner, tint, hot)
  const prism = mesh(root, new T.CylinderGeometry(0.386, 0.386, 0.42, 3), glass(0x8fc2ff, 0.53), 0, -0.39, 0)
  prism.rotation.x = Math.PI * 0.5
  const prismEdge = hoop(root, metalBase, 0.329, 0.019, -0.76)
  prismEdge.position.y = -0.811
  mesh(root, new T.CylinderGeometry(0.13, 0.24, 0.29, 40), metalBase, 0, -0.958, 0)
  const streaks = []
  for (const i of [-1, 1]) {
    const m = new T.MeshBasicMaterial({
      color: tint,
      blending: T.AdditiveBlending,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    })
    tube(root, m, [v(burner.position.x, -0.37, 0), v(0.05, -0.37, 0)], 0.011, 2)
    tube(root, m, [v(0.046, -0.37, 0), v(i * (rb ? 0.375 : 0.605), 0.53, -0.276)], 0.006, 2)
    streaks.push(m)
  }
  const spark = glare(root, tint, 1.56, 0.33, 0, -0.353, 0)
  return {
    root,
    seek(p) {
      const i = s(p, 0.02, 0.31)
      prism.rotation.y = 0.3 * s(p, 0.17, 0.67)
      streaks.forEach((m) => (m.opacity = 0.208 * s(p, 0.19, 0.49)))
      fire(p * 4, i * 2.1, 0, 0.342, 0, 0.34, 0.461, 0.361)
      lines.forEach((f) => f(p))
      spark(0.59 * i)
    },
  }
}
