// Procedural metal collection. Each exhibit has its own stable seed, independent of visit order.
import * as T from 'three'
import {
  finish,
  sculpt,
  billet,
  fragment,
  n3,
  button,
  cleavage,
  creases,
  metalGrains,
} from './metal-surfaces.js'
import { supportsNative, nativeMetal } from './metal-archive.js'
export { supportsNative }
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js'
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js'
import { ParametricGeometry } from 'three/addons/geometries/ParametricGeometry.js'
const { sin, cos, PI, abs, pow, sqrt } = Math,
  tau = 2 * PI
const vec = (...a) => new T.Vector3(...a),
  col = (n) => new T.Color(n)
const clamp = (x) => Math.min(1, Math.max(0, x))
const tube = (pts, r, q = 10, n = pts.length * 3) => new T.TubeGeometry(new T.CatmullRomCurve3(pts), n, r, q)
function add(p, obj, x = 0, y = 0, z = 0) {
  p.add(obj)
  obj.position.set(x, y, z)
  return obj
}
const mesh = (p, g, m, ...a) => add(p, new T.Mesh(g, m), ...a)
const group = (p, ...a) => add(p, new T.Group(), ...a)
const round = (p, m, x, y, z, d, ...a) => mesh(p, new RoundedBoxGeometry(x, y, z, 3, d), m, ...a)
const rod = (p, m, r, h, ...a) => mesh(p, new T.CylinderGeometry(r, r, h, 72), m, ...a)
const lathe = (p, m, pairs, ...a) =>
  mesh(
    p,
    new T.LatheGeometry(
      pairs.map(([x, y]) => new T.Vector2(x, y)),
      96,
    ),
    m,
    ...a,
  )
const ring = (p, m, r, w, ...a) => mesh(p, new T.TorusGeometry(r, w, 12, 96), m, ...a)
function points(n, fn) {
  return Array.from({ length: n + 1 }, (_, i) => fn(i / n, i))
}
function instances(p, g, m, count, init) {
  const ob = new T.InstancedMesh(g, m, count),
    dummy = new T.Object3D()
  for (let i = 0; i < count; i++) {
    dummy.rotation.set(0, 0, 0)
    dummy.scale.setScalar(1)
    const tint = init(i, dummy)
    dummy.updateMatrix()
    ob.setMatrixAt(i, dummy.matrix)
    if (tint !== undefined) ob.setColorAt(i, col(tint))
  }
  return add(p, ob)
}
function age(m, a) {
  m.userData.age.value = a
}
function mix(m, start, end, a) {
  m.color.copy(col(start)).lerp(col(end), a)
}
function heat(m, a, power = 1) {
  m.emissive.setRGB(a * a * power, Math.pow(a, 5) * 0.29 * power, Math.pow(a, 9) * 0.071 * power)
}
// Lathed, flame-sealed glass, including a rolled meniscus and the seal nub.
function ampoule(p, r, length, bulb = 0) {
  const top = length / 2,
    sh = top - r * 0.83
  // Thin clear wall. Model both faces, bright grazing edges and narrow studio highlights.
  const glass = new T.ShaderMaterial({
    uniforms: { labMap: { value: null } },
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    vertexShader: `
    varying vec3 nrm,eye;
    void main() {
      vec4 p=modelViewMatrix*vec4(position,1.);
      nrm=normalMatrix*normal;
      eye=-p.xyz;
      gl_Position=projectionMatrix*p;
    }`,
    fragmentShader: `
    varying vec3 nrm,eye;
    uniform sampler2D labMap;
    vec3 lightFrom(vec3 d){return textureLod(labMap,vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5),1.32).rgb;}
    float panel(vec3 ray,vec3 dir,vec2 dims){
      vec3 axis=normalize(dir);
      vec3 right=normalize(cross(vec3(0.,1.,0.),axis));
      vec3 up=cross(axis,right);
      vec2 d=abs(vec2(dot(ray,right),dot(ray,up)))/dims;
      float k=max(d.x,d.y);
      return smoothstep(.52,.85,dot(ray,axis))*((1.-smoothstep(.62,1.,k))*.74+exp(-k*k*.48)*.26);
    }
    void main(){
      vec3 n=normalize(nrm),v=normalize(eye),ray=reflect(-v,n);
      float facing=abs(dot(n,v)),f=.021+.979*pow(1.-facing,3.7);
      float stripe=panel(ray,vec3(-1.,.67,.7),vec2(.112,.79))+
                   .71*panel(ray,vec3(1.,.1,-.47),vec2(.077,.83))+
                   .52*panel(ray,vec3(.56,.85,.25),vec2(.49,.24))+
                   .59*panel(ray,vec3(-1.,.05,-1.),vec2(.094,.73));
      float rim=pow(1.-facing,1.8);
      vec3 offset=normalize(ray+(.062+.16*rim)*n);
      vec3 ref=lightFrom(ray)*.72+lightFrom(offset)*.41;
      float l=dot(ref,vec3(.24,.64,.12));
      float internal=smoothstep(.01,.18,facing)*(1.-smoothstep(.25,.42,facing));
      float glassLine=panel(offset,vec3(.71,.061,-.77),vec2(.024,.67));
      vec3 c=vec3(.125,.153,.168)+sqrt(ref)*vec3(.59,.62,.645)+stripe*vec3(.81,.84,.91)+glassLine*.57;
      float opacity=clamp(.012+f*.71+stripe*.62+min(.51,l*.27)+.32*internal+.36*glassLine,0.,.99);
      gl_FragColor=vec4(c,opacity*(gl_FrontFacing?1.:.48));
    }`,
  })
  const curves = [
    [0, -top],
    [r * 0.44, -top + 0.013],
    [r * 0.82, -top + r * 0.1],
    [r * 0.96, -top + r * 0.3],
    [r, -top + r * 0.56],
    [r, sh],
  ]
  if (bulb)
    for (let i = 0; i <= 32; i++) {
      const u = i / 32
      const f = i < 28 ? pow(sin(u * PI), 2) * bulb : 0
      curves.push([r * (1 + f), sh + u * r * 0.82])
    }
  const h = bulb ? top : sh
  curves.push(
    [r * 0.97, h + r * 0.18],
    [r * 0.86, h + r * 0.32],
    [r * 0.55, h + r * 0.52],
    [r * 0.245, h + r * 0.6],
    [r * 0.16, h + r * 0.72],
    [r * 0.125, h + r * 0.92],
    [r * 0.065, h + r * 1.02],
    [0, h + r * 1.04],
  )
  const bottle = lathe(p, glass, curves)
  bottle.renderOrder = 4
  ring(p, glass, r * 0.85, r * 0.032, 0, -top + r * 0.17, 0).rotation.x = PI / 2
  const inner = lathe(
    p,
    glass,
    curves.map(([x, y]) => [x * 0.961, y * 0.984]),
  )
  inner.renderOrder = 3
}
function foil(p, m, curl, count = 4, height = 1.35, width = 0.34) {
  const g = new ParametricGeometry(
    (u, v, t) => {
      const a = u * tau * count,
        w = v - 0.5
      const r = 0.66 + 0.19 * u + 0.08 * sin(a * 1.8) + 0.16 * curl * w * cos(a * 0.85)
      t.set(
        r * cos(a),
        (u - 0.5) * height + sin(a * 1.15) * curl * 0.13 + w * width + 0.012 * n3(19 * u, w * 3.14, 0.1),
        r * sin(a),
      )
    },
    220,
    10,
  )
  m.side = T.DoubleSide
  return mesh(p, g, m)
}
function sheet(p, m, h, w, n, s) {
  const profile = new T.Shape()
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n,
      r = s(i)
    profile[i ? 'lineTo' : 'moveTo'](r * w * cos(a), r * h * sin(a))
  }
  profile.closePath()
  const g = new T.ExtrudeGeometry(profile, {
    steps: 1,
    depth: 0.06,
    bevelThickness: 0.011,
    bevelSize: 0.009,
    bevelSegments: 2,
  })
  return mesh(p, g, m)
}
function flakes(p, m, rand, n, shard = false) {
  const parts = []
  for (let i = 0; i < n; i++) {
    const f = sheet(p, m, 0.59 * rand(0.7, 1.1), 0.88 * rand(0.7, 1.08), shard ? 19 : 11, () =>
      rand(shard ? 0.62 : 0.81, 1.21),
    )
    const k = i - (n - 1) * 0.5
    f.position.set(rand(-0.18, 0.18), k * 0.093, k * 0.082)
    f.rotation.set(-1.11 + rand(-0.14, 0.14), rand(-0.12, 0.12), k * 0.25)
    parts.push(f)
  }
  return parts
}
function furnace(p, m, hex = false) {
  m.side = T.DoubleSide
  const pairs = [
    [0, -0.86],
    [0.61, -0.86],
    [0.66, -0.85],
    [0.72, -0.79],
    [0.73, -0.68],
    [0.84, 0.68],
    [0.85, 0.72],
    [0.89, 0.744],
    [0.904, 0.76],
    [0.9, 0.79],
    [0.88, 0.81],
    [0.85, 0.81],
    [0.81, 0.78],
    [0.8, 0.72],
    [0.69, -0.64],
    [0.68, -0.72],
    [0.655, -0.742],
    [0.59, -0.76],
    [0, -0.76],
  ]
  const g = new T.LatheGeometry(
    pairs.map((v) => new T.Vector2(...v)),
    hex ? 12 : 96,
  )
  if (hex) m.flatShading = true
  mesh(p, g, m)
  ring(p, m, 0.846, 0.012, 0, 0.67, 0).rotation.x = PI / 2
}
function profile(p, m, k, r, h, x = 0, y = 0, z = 0) {
  const g = new T.LatheGeometry(
    [
      [0, 0],
      [r * 0.87, 0],
      [r, 0.015],
      [r, h * 0.83],
      [r * 0.92, h * 0.9],
      [r * 0.45, h],
      [0, h],
    ].map((v) => new T.Vector2(...v)),
    k,
  )
  const a = mesh(p, g, m, x, y, z)
  m.flatShading = true
  return a
}
function prism(p, m, n, r, h, x = 0, y = 0, z = 0) {
  const shape = new T.Shape()
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n
    shape[i ? 'lineTo' : 'moveTo'](r * cos(a), r * sin(a))
  }
  shape.closePath()
  return mesh(
    p,
    new T.ExtrudeGeometry(shape, { depth: h, bevelSegments: 3, bevelSize: 0.012, bevelThickness: 0.012 }),
    m,
    x,
    y,
    z,
  )
}
// Low-temperature flame-test colour comparison. The sample remains separate from the optical overlay.
function spectral(p, rgb) {
  const fire = new T.ShaderMaterial({
    uniforms: { strength: { value: 0 }, time: { value: 0 }, tint: { value: col(rgb) } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
   uniform vec3 tint;uniform float strength,time;varying vec2 st;
   void main(){
    float y=st.y;
    float x=(st.x-.5)*2.;
    x+=y*(sin(8.*y-3.*time)*.12+cos(14.*y-4.7*time)*.07);
    float f=max(0.,1.-abs(x)/(1.02-.74*y));
    float g=smoothstep(.0,.18,y)*(1.-smoothstep(.19,.95,y));
    float b=.5+.5*sin(9.*x+9.*sin(2.*x+time-y)*y+5.*time-16.*y);
    gl_FragColor=vec4(tint*2.,strength*pow(f,1.9)*g*(.38+.52*b));
   }`,
  })
  const pane = mesh(p, new T.PlaneGeometry(2.4, 2.38), fire, 0, 0.33, -0.5)
  return (a, t) => {
    pane.visible = a > 0.01
    fire.uniforms.strength.value = a
    fire.uniforms.time.value = t
  }
}

export function metals(z, native = false) {
  const metal = (...args) => finish(z, ...args)
  let state = z * 31119 + 611
  function rand(lo = 0, hi = 1) {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return lo + (state / 4294967296) * (hi - lo)
  }
  const root = new T.Group(),
    item = group(root)
  const result = (title, action, note, update) => ({ root, title, action, note, update })
  const tilt = (...v) => item.rotation.set(...v)
  if (native && supportsNative(z))
    return nativeMetal(z, {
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
    })
  switch (z) {
    case 3: {
      // A visible spiral at the cut edge gives the tightly wound foil a sense of thickness.
      tilt(0.58, -0.26, -0.42)
      const m = metal(0xd1d3da, 0.28, 0.56, 0x444547)
      m.side = T.DoubleSide
      const coil = new ParametricGeometry(
        (u, v, p) => {
          const a = 7 * tau * u + 0.15,
            r = 0.282 + 0.49 * u + 0.018 * n3(3 * cos(a), 3 * sin(a), 3 * v) + 0.01 * cos(a * 0.48)
          p.set(
            r * cos(a) + pow(clamp((u - 0.96) / 0.04), 2) * 0.67,
            1.35 * (v - 0.5) + 0.007 * sin(a * 7.2) + 0.016 * n3(u * 29, v * 6, 7.3),
            r * sin(a) + 0.006 * sin(14 * v + a),
          )
        },
        420,
        24,
      )
      mesh(item, coil, m)
      for (const top of [0, 1]) {
        const edge = points(280, (u) =>
          vec().fromBufferAttribute(coil.attributes.position, Math.round(u * 420) + 421 * top * 24),
        )
        mesh(item, tube(edge, 0.0084, 6), m)
      }
      return result(
        '卷制锂箔',
        '暴露于空气',
        '薄片卷边露出银亮的横截面。接触空气后，氧化物、氮化物等会使表面很快失去光泽。',
        (t, a) => age(m, 0.229 + 0.73 * a),
      )
    }
    case 4: {
      // Gold deposition on one lightweight mirror blank.
      tilt(-0.25, PI - 0.55, 0.17)
      const m = metal(0xccd0d0, 0.19, 0.13),
        ribs = metal(0x969897, 0.352, 0.32, 0x665a4a, 'tool')
      prism(item, m, 6, 1, 0.064)
      // Machine pockets into the rear face of the substrate.
      const path = (r, x = 0, y = 0) =>
        points(6, (u) => new T.Vector2(x + r * cos(tau * u), y + r * sin(tau * u)))
      const web = new T.Shape(path(0.986))
      for (let y = -4; y <= 4; y++)
        for (let x = -4; x <= 4; x++) {
          const cx = 0.236 * (x + (y % 2) * 0.5),
            cy = y * 0.205
          if (Math.hypot(cx, cy) < 0.753) web.holes.push(new T.Path(path(0.099, cx, cy).reverse()))
        }
      mesh(
        item,
        new T.ExtrudeGeometry(web, { depth: 0.105, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 }),
        ribs,
        0,
        0,
        -0.116,
      )
      for (let i = 0; i < 3; i++) {
        const a = (i * tau) / 3
        const puck = group(item, 0.598 * cos(a), 0.598 * sin(a), -0.166)
        prism(puck, ribs, 6, 0.115, 0.048)
        ring(puck, ribs, 0.081, 0.009, 0, 0, -0.012)
        const insert = metal(0x444241, 0.33, 0.32, 0x5a4741, 'tool')
        for (let j = 0; j < 3; j++) {
          const b = (tau * j) / 3
          prism(puck, insert, 6, 0.019, 0.007, 0.054 * cos(b), 0.054 * sin(b), -0.021)
        }
      }
      return result(
        '蜂窝减重镜坯',
        '镀覆金膜',
        '以韦布望远镜的六边形分镜为参考。背面掏空以减重，镀金层提高红外反射率。',
        (t, a) => {
          mix(m, 0xccd0d0, 0xffc24c, a)
          m.roughness = 0.19 - a * 0.104
          item.rotation.y = PI - 0.55 - (PI - 0.87) * a
        },
      )
    }
    case 11: {
      tilt(0.355, -0.192, -0.163)
      const part = group(item)
      // Blade entry and exit are different on the two wedges. Carry the
      // normalised billet through deformation so the oxide follows its rim.
      const fresh = metal(0xd3d6d6, 0.285, 0.33, 0x55504a, 'mirror')
      const compile = fresh.onBeforeCompile
      fresh.customProgramCacheKey = () => 'sodium-cleave-85'
      fresh.onBeforeCompile = (s) => {
        compile(s)
        s.vertexShader =
          'attribute vec4 slice; varying vec4 na;\n' +
          s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n na = slice;')
        s.fragmentShader =
          'varying vec4 na;\n' +
          s.fragmentShader.replace(
            '#include <emissivemap_fragment>',
            `
          // A few passes of a blade across soft metal overlap at changing angles.
          float edge=1.-max(abs(na.x),abs(na.y));
          float lip=smoothstep(.03,.095,edge-.027*chips-.018*fine);
          float face=smoothstep(.81,.988,na.z)*(.65+.35*lip);
          vec2 st=vSample.xy;
          float axis=mix(st.x-.24*st.y,st.y+.128*st.x,na.w);
          axis+=.018*st.x*st.y+.00024*distortion;
          float freq=fwidth(axis);
          float tool=grit(vec3(axis*164.,st.y*2.6,st.x*2.1));
          float coarseNa=grit(vec3(axis*81.,st.y*1.71,st.x*2.27));
          float scores=(tool-.5)*(1.-smoothstep(.0021,.0089,freq));
          scores+=(coarseNa-.5)*.56*(1.-smoothstep(.004,.015,freq));
          float sharp=grit(vec3(axis*411.,st.x*1.4,st.y*2.1));
          scores+=(sharp-.5)*(1.-smoothstep(.00045,.0035,freq))*.64;
          float nick=(1.-smoothstep(.0,.002+freq,abs(axis+.193+.002*field)))*smoothstep(.29,.6,field)*.68;
          float track=(1.-smoothstep(.05,.095,abs(st.x+st.y*.24+.033*tool+.026*chips+.025)))*
            smoothstep(.2,.29,field+distortion*.24);
          float tarnish=smoothstep(.56,.64,.47*field+.33*distortion+.13*chips+.07*fine);
          float skin=1.-face*(1.-.37*tarnish);
          vec3 reliefN=slopes(-vViewPosition,normal,(.00017*scores-.00041*nick+.00009*(tool-.5)*(1.-smoothstep(.0015,.004,freq)))*face+
            (.0038*chips+.0022*distortion+.0014*fine)*skin);
          normal=normalize(normal-reliefN);
          float cutLight=(1.-.36*na.w)+(.39+.24*na.w)*scores-.29*nick+track*(.13+.17*na.w);
          vec3 dark=vec3(.052,.051,.047)*(.55+.63*chips+.21*fine);
          float wipeNa=1.-smoothstep(.068,.082,abs(st.y+.116*st.x+.029*chips+.04));
          cutLight*=1.+(wipeNa-.275)*.19*(1.-na.w);
          diffuseColor.rgb=mix(diffuseColor.rgb*cutLight,dark,skin);
          roughnessFactor=clamp(mix(.357-.064*na.w+.119*scores-.092*track+.064*(field-.5),.56+.21*fine,skin),.117,.81);
          metalnessFactor=mix(metalnessFactor,.57,skin);
          #include <emissivemap_fragment>`,
          )
      }
      function sodium(host, depth, dist, seed, near) {
        const g = new T.BoxGeometry(2, 2, 2, 72, 61, 12)
        const data = [],
          d = depth * 0.5
        const ext = vec(0.77, 0.59, d),
          rim = near ? 0.018 : 0.026
        const inner = ext.clone().addScalar(-rim),
          lower = inner.clone().negate(),
          face = vec()
        sculpt(g, (v, u, t, w) => {
          v.multiply(ext)
          face.copy(v).clamp(lower, inner)
          v.sub(face).normalize().multiplyScalar(rim).add(face)
          const a = v.x / 0.77,
            b = v.y / 0.59,
            c = v.z / d
          data.push(a, b, c, Number(near))
          const left = near
            ? -0.78 + 0.326 * pow(Math.max(0, 0.23 - b), 1.84) + 0.045 * b
            : -0.943 + 0.381 * (1 - b)
          const right = near ? 0.731 - 0.023 * b * b : 0.9 - 0.27 * pow(Math.max(0, b + 0.121), 2) - 0.047 * b
          const f = n3(a * 4.13, b * 3.91, seed + c * 1.34)
          const coarse = n3(a * 16.4 + c, b * 16.1, seed + 2.45 * c)
          const edge = pow(Math.max(abs(a), abs(b)), 8)
          const split = near ? b + 0.16 * a : a - 0.17 * b
          v.x = left + (right - left) * (0.5 + 0.5 * a) + 0.04 * c + 0.012 * edge * (f + coarse)
          v.y +=
            (near ? 0.026 * a - 0.027 * a * a : 0.098 * a - 0.118 * a * a - 0.05) +
            0.015 * c +
            0.012 * edge * (f + 0.87 * coarse)
          v.z +=
            0.011 * sin(2.51 * v.x + seed) +
            0.012 * v.y * v.x -
            0.009 * v.x +
            0.0017 * f +
            edge * (0.016 * f + 0.007 * coarse) +
            0.0017 * Math.exp(-pow((split + 0.24) * 37, 2))
        })
        g.setAttribute('slice', new T.Float32BufferAttribute(data, 4))
        return mesh(host, g, fresh, 0, 0, dist)
      }
      const wedge = sodium(item, 0.565, -0.225, 11.45, false)
      wedge.position.set(0.13, 0.168, -0.225)
      wedge.rotation.set(-0.115, 0.024, -0.166)
      sodium(part, 0.264, 0.271, 14.47, true)
      return result(
        '软钠切块',
        '分开切片',
        '钠的硬度很低。切开暗淡的外皮，可以看到内部短暂的银白色金属光泽。',
        (t, a) => {
          part.position.set(-0.214 - 0.314 * a, -0.235 - 0.125 * a, 0.098 + 0.194 * a)
          part.rotation.set(0.064 + 0.46 * a, -0.177 - 0.245 * a, -0.226 + 0.314 * a)
          item.scale.setScalar(1 - a * 0.22)
          item.position.set(a * 0.22, a * 0.14, 0)
        },
      )
    }
    case 12: {
      tilt(0.51, -0.15, 0.74)
      const m = metal(0xd2d3cf, 0.218, 0.221)
      const ribbon = foil(item, m, 1.22, 2.91, 1.431, 0.216)
      for (const j of [0, 10]) {
        const edge = points(220, (u, i) =>
          vec().fromBufferAttribute(ribbon.geometry.attributes.position, i + 221 * j),
        )
        mesh(item, tube(edge, 0.0048, 6, 344), m)
      }
      const compile = m.onBeforeCompile
      m.onBeforeCompile = (s) => {
        compile(s)
        s.fragmentShader = s.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `
     totalEmissiveRadiance*=.04+2.4*smoothstep(-.56,.48,vSample.y);
     #include <emissivemap_fragment>
    `,
        )
      }
      return result(
        '螺旋镁带',
        '观察燃烧白光',
        '弯曲的镁带能反射出连续的光带。燃烧时产生刺眼的白光，这里仅模拟色泽，已压低亮度。',
        (t, a) => {
          m.emissive.setRGB(1.6 * a, 1.55 * a, 1.52 * a).multiplyScalar(1 + 0.1 * sin(32 * t))
        },
      )
    }
    case 13: {
      tilt(-0.12, -0.46, 0.25)
      const m = metal(0xe3e4e4, 0.19, 0.15)
      m.side = T.DoubleSide
      const g = creases(rand)
      const metalLeaf = mesh(item, g, m)
      return result(
        '轧制铝箔',
        '压平褶皱',
        '铝具有良好的延展性，能轧成很薄的箔。观察折线处的高光如何随薄片变平而连成一片。',
        (t, a) => {
          metalLeaf.scale.z = 1.84 - 1.806 * a
        },
      )
    }
    case 19: {
      tilt(0.151, -0.203, 0.174)
      const m = metal(0xaaa99e, 0.313, 0.77, 0x41433e)
      age(m, 0.382)
      const positions = [
        [-0.139, -0.521, -0.126, 1.24, 0.512, -0.166, 0.13],
        [-0.348, 0.135, 0.036, 1.143, 0.528, -0.711, -0.162],
        [0.462, -0.095, 0.197, 1.28, 0.682, 1.13, 0.216],
        [-0.094, 0.592, 0.261, 0.856, 0.613, -0.342, -0.166],
      ]
      for (const [j, [x, y, t, w, h, a, b]] of positions.entries()) {
        const geometry = billet(w, h, 0.173, 0.052, 3.36 + j, 1.22, 0.022)
        sculpt(geometry, (v, x, y, t) => {
          v.z += 0.136 * x * x - 0.226 * y * y
        })
        const p = geometry.attributes.position,
          colors = []
        for (let i = 0; i < p.count; i++) {
          const rim = Math.max(abs(p.getX(i) / w), abs(p.getY(i) / h))
          const d = 0.18 + 0.82 * clamp((0.525 - rim) * 13)
          colors.push(d, d, d)
        }
        geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
        m.vertexColors = true
        mesh(item, geometry, m, x, y, t).rotation.set(0.08 * j - 0.193, b, a)
      }
      const fire = spectral(root, 0xc884ff)
      return result(
        '金属钾碎块',
        '对照钾焰色',
        '钾块的新鲜表面呈银白色。背后的淡紫光示意钾盐的焰色，金属本身并不发紫光。',
        (t, a) => {
          fire(a, t)
          m.emissive.setRGB(0.18 * a, 0.045 * a, 0.26 * a)
        },
      )
    }
    case 20: {
      tilt(0.46, 0.15, 0.48)
      const m = metal(0xb6aa97, 0.346, 0.43, 0x837868)
      for (let i = 0; i < 9; i++) {
        const r = rand(0.082, 0.175),
          phase = rand(-3, 3),
          l = rand(0.8, 1.55),
          count = rand(2.8, 4.7)
        const cut = new ParametricGeometry(
          (u, v, p) => {
            const a = u * tau * count + phase,
              rho = r + 0.073 * v + 0.021 * sin(a * 0.69) + 0.014 * n3(7 * v, 24 * u, i * 0.64)
            p.set(
              rho * cos(a),
              l * (u - 0.5) + 0.042 * cos(a * 0.77) + 0.122 * v + 0.013 * n3(15 * u, v, 4 * i),
              rho * sin(a),
            )
          },
          150,
          5,
        )
        m.side = T.DoubleSide
        const f = mesh(item, cut, m, 0.46 * sin(i * 2.4), rand(-0.21, 0.21), 0.46 * cos(i * 2.4))
        f.rotation.z = rand(-0.52, 0.35)
      }
      return result(
        '钙金属车屑',
        '生成暗淡表层',
        '螺旋车屑暴露了大片金属表面。潮湿空气会让钙逐渐覆上浅色反应产物，反射也变得柔和。',
        (t, a) => age(m, a),
      )
    }
    case 21: {
      tilt(0.57, -0.13, -0.71)
      const m = metal(0xc3b393, 0.373, 0.537, 0x8b7043)
      const ob = lathe(item, m, [
        [0, -0.93],
        [0.46, -0.93],
        [0.512, -0.9],
        [0.545, -0.81],
        [0.55, 0.59],
        [0.527, 0.71],
        [0.43, 0.79],
        [0.36, 0.82],
        [0.35, 0.85],
        [0.29, 0.87],
        [0.245, 0.845],
        [0.01, 0.965],
        [0, 0.965],
      ])
      const pos = ob.geometry.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i),
          y = pos.getY(i),
          z = pos.getZ(i)
        const d = 1 + 0.057 * sin(19 * x + 6 * z) * cos(9 * y + 12 * z) + 0.034 * cos(23 * x - 12 * y + 21 * z)
        pos.setXYZ(i, x * d, y + Math.max(0, y - 0.6) * 0.28 * cos(x * 23 + z * 21), z * d)
      }
      ob.geometry.computeVertexNormals()
      instances(item, cleavage(0.742), m, 855, (i, o) => {
        const a = i * 2.39996,
          r = rand(0.051, 0.534),
          s = rand(0.012, 0.073)
        const side = i % 4 === 1
        o.position.set(
          (side ? 0.524 : r) * cos(a),
          side ? rand(-0.67, 0.67) : 0.864 - 0.199 * r + 0.047 * n3(3 * a, r, 5),
          (side ? 0.524 : r) * sin(a),
        )
        o.scale.set(s * 0.72, s * rand(1.23, 2.51), s)
        o.rotation.set(rand(-0.378, 0.374), a, rand(-0.33, 0.334))
        return col(0xfff8cb).multiplyScalar(rand(0.36, 1.17))
      })
      return result(
        '钪凝固锭',
        '空气中变色',
        '钪锭的凝固端留下收缩痕迹。银白色钪长期暴露在空气中会略呈黄、粉色。',
        (t, a) => age(m, 0.69 * a),
      )
    }
    case 22: {
      tilt(0.68, 0.13, -0.67)
      const fasteners = []
      for (let i = 0; i < 3; i++) {
        const metalTi = metal(0xb4b1a8, 0.284, 0.419)
        const bolt = group(item, (i - 1) * 0.74, i === 1 ? 0.17 : -0.13, i === 1 ? 0.19 : 0)
        rod(bolt, metalTi, 0.167, 1.25, 0, -0.05)
        lathe(bolt, metalTi, [
          [0, 0.42],
          [0.296, 0.42],
          [0.311, 0.44],
          [0.311, 0.66],
          [0.288, 0.692],
          [0.17, 0.692],
          [0.17, 0.54],
          [0, 0.54],
        ])
        prism(bolt, metal(0x545460, 0.44), 6, 0.161, 0.023, 0, 0.559).rotation.x = -PI / 2
        const thread = points(320, (u) =>
          vec(0.176 * cos(tau * 11 * u), u * 0.85 - 0.67, 0.176 * sin(tau * 11 * u)),
        )
        mesh(bolt, tube(thread, 0.033, 3, 528), metalTi)
        for (let i = 0; i < 3; i++) ring(bolt, metalTi, 0.188 + 0.036 * i, 0.0032, 0, 0.691).rotation.x = PI / 2
        instances(bolt, new T.BoxGeometry(0.016, 0.174, 0.013), metalTi, 84, (j, o) => {
          const a = (tau * j) / 84
          o.position.set(0.31 * cos(a), 0.557, 0.31 * sin(a))
          o.rotation.y = -a
          return col(0xcac4b8).multiplyScalar(rand(0.76, 1.167))
        })
        fasteners.push(metalTi)
      }
      return result(
        '钛制紧固件',
        '阳极氧化',
        '透明氧化膜的厚度改变了反射光的干涉。三枚钛螺钉对照不同膜厚产生的颜色，未添加染料。',
        (t, a) => fasteners.forEach((mat, i) => mix(mat, 0xb4b1a8, [0xd2a557, 0x9d69d2, 0x4697da][i], a)),
      )
    }
    case 23: {
      tilt(0.19, 0.14, 0.52)
      const m = metal(0xb8b5ac, 0.215, 0.436)
      const limbs = []
      for (let i = 0; i < 5; i++) {
        const branch = group(item, 0, -0.68, 0)
        branch.rotation.set(rand(-0.44, 0.44), rand(-0.65, 0.65), (i - 2) * 0.39)
        const h = rand(0.63, 1.72)
        profile(branch, m, (5 + rand(0, 3)) | 0, h * 0.135, h)
        for (let j = 0; j < 18; j++) {
          const a = j * 2.39,
            s = rand(0.3, 0.98),
            r = (1.04 - s) * 0.225 + 0.093
          const piece = mesh(branch, fragment(rand(0, 70), 3.31, 0.22, 3), m)
          piece.scale.set(r, r * rand(1.11, 1.85), r * 0.9)
          piece.position.set(cos(a) * r, s * h, sin(a) * r)
          piece.rotation.set(0.38 * sin(a), a, -0.38 * cos(a))
        }
        limbs.push(branch)
      }
      return result(
        '钒晶簇',
        '展开分枝',
        '纯钒的银灰晶体常有不规则的枝杈与锋利棱面。展开分枝，从侧面观察错落的生长层。',
        (t, a) => limbs.forEach((b, i) => (b.rotation.z = (i - 2) * (0.39 + 0.126 * a))),
      )
    }
    case 24: {
      tilt(0.197, -0.38, 0.18)
      const m = metal(0x9b9f9d, 0.213, 0.445)
      const g = fragment(24.92, 3.717, 0.198, 43, 1.74)
      sculpt(g, (v, x, y, t) => {
        v.y -= 0.245 * Math.max(0, -x * y)
        v.z = Math.min(t, 0.746 + 0.315 * x * y - 0.21 * y + 0.041 * n3(12 * x, 12 * y, 41))
      })
      const rock = mesh(item, g, m)
      rock.scale.set(1, 0.76, 0.73)
      const p = g.attributes.position
      instances(rock, cleavage(0.871), m, 1468, (i, o) => {
        const k = Math.floor(rand(0, p.count)),
          s = rand(0.006, 0.049)
        o.position.fromBufferAttribute(p, k)
        o.scale.set(s, s * rand(0.246, 1.89), s * 0.73)
        o.rotation.set(1.08 + rand(-0.647, 0.46), 2 * cos(i * 0.345), rand(-1.669, 0.397))
        return col(0xe9eeea).multiplyScalar(rand(0.427, 1.219))
      })
      return result(
        '电解铬碎晶',
        '磨砂处理',
        '电解铬质脆，破碎后出现镜面般的解理面。磨砂会把集中的镜面反射分散到更多方向。',
        (t, a) => (m.roughness = 0.226 + 0.477 * a),
      )
    }
    case 25: {
      const m = metal(0x8b857b, 0.358, 0.582, 0x625953)
      tilt(0.01, -0.38, -0.23)
      const fragments = flakes(item, m, rand, 7, true)
      for (let i = 0; i < fragments.length; i++) {
        const f = fragments[i]
        const geom = new TessellateModifier(0.078, 11).modify(f.geometry)
        f.geometry.dispose()
        f.geometry = sculpt(geom, (v, x, y, t) => {
          const r = Math.hypot(x, y)
          v.z += 0.025 * n3(x * 3, y * 6, i) + 0.008 * n3(11 * x, 12 * y, i) + 0.05 * x * y
          v.x += 0.022 * r * n3(15 * x, 15 * y, i)
          v.y += 0.028 * r * n3(-11 * x, -17 * y, i)
        })
      }
      return result(
        '电解锰片',
        '翻开层叠薄片',
        '灰白的电解锰片边缘不规则。轻轻展开，观察薄而脆的断边和两侧沉积面的起伏。',
        (t, a) =>
          fragments.forEach((f, i) => {
            f.rotation.z = (i - 3) * (0.25 + 0.24 * a)
            f.position.y = (i - 3) * (0.093 + a * 0.061)
            item.scale.setScalar(1 - a * 0.21)
          }),
      )
    }
    case 26: {
      // Iron filings around a bar magnet. Approximate field as a pair of opposite poles.
      tilt(-0.39, -0.18, 0.18)
      const m = metal(0x918e85, 0.336, 0.41),
        core = metal(0x777d84, 0.32, 0.61)
      const north = new T.MeshStandardMaterial({ color: 0x98322a, roughness: 0.4 })
      const south = new T.MeshStandardMaterial({ color: 0x24395d, roughness: 0.4 })
      round(item, core, 1.275, 0.26, 0.33, 0.035, 0, 0, -0.07)
      for (const side of [-1, 1]) {
        round(item, side === 1 ? north : south, 0.488, 0.262, 0.338, 0.025, side * 0.307, 0, -0.07)
        round(item, m, 0.1, 0.259, 0.336, 0.016, side * 0.595, 0, -0.07)
      }
      const filings = [],
        matrix = new T.Object3D()
      const flakes = instances(item, new T.IcosahedronGeometry(1, 0), m, 5630, (i, ob) => {
        const u = rand(0, tau),
          r = sqrt(rand(0.006, 1.04))
        let x = 1.38 * r * cos(u),
          y = 1.16 * r * sin(u)
        if (abs(x) < 0.67 && abs(y) < 0.168) y += Math.sign(y) * 0.19
        const v = rand(-0.03, 0.03)
        const pos = vec(x, y, v),
          k = vec(x - 0.63, y, v),
          j = vec(x + 0.63, y, v)
        const dir = k
          .multiplyScalar(pow(k.lengthSq() + 0.0005, -1.5))
          .addScaledVector(j, -pow(j.lengthSq() + 0.0005, -1.5))
          .normalize()
        const end = pos.clone(),
          pole = Math.sign(x) * 0.666
        const gain = 0.088 + rand(0, 0.116)
        end.x = (x - pole) * (1 - gain) + pole
        end.y *= 1 - gain
        if (abs(end.x) < 0.676 && abs(end.y) < 0.17) end.y = Math.sign(y) * (0.172 + rand(0, 0.063))
        // Trace a family of field lines to form discontinuous chains.
        if (i % 5 !== 0) {
          const sign = i % 2 ? 1 : -1
          const f = (i % 181) / 180
          const phi = rand(0.048, PI - 0.051),
            sep = 0.014
          const d = 0.614 + 0.48 * f
          const cx = -d * cos(phi)
          const cy = sign * (0.178 + 0.856 * f) * sin(phi)
          if (abs(cx) > 0.674 || abs(cy) > 0.182) {
            end.set(cx + rand(-sep, sep), cy + rand(-sep, sep), rand(-0.03, 0.031))
            dir.set(d * sin(phi), sign * (0.178 + 0.856 * f) * cos(phi), rand(-0.04, 0.04)).normalize()
          }
        }
        const size = rand(0.69, 1.42)
        ob.position.copy(pos)
        ob.rotation.set(rand(-0.42, 0.42), rand(-0.54, 0.54), rand(-PI, PI))
        ob.scale.set(0.0056 * size, 0.024 * size * rand(0.69, 1.61), 0.0061 * size)
        filings.push([
          pos,
          ob.quaternion.clone(),
          new T.Quaternion().setFromUnitVectors(vec(0, 1, 0), dir),
          ob.scale.clone(),
          end,
        ])
        return col(0xffffff).multiplyScalar(rand(0.43, 1.24))
      })
      let prev = -1
      return result(
        '磁场中的铁屑',
        '施加磁场',
        '铁屑具有铁磁性。磁场增强时，它们会沿磁场方向排列，在条形磁体的两端聚集。排列与位移为定性演示。',
        (t, a) => {
          if (prev === a) return
          prev = a
          filings.forEach(([p, q0, q1, s, end], i) => {
            matrix.position.lerpVectors(p, end, a)
            matrix.quaternion.slerpQuaternions(q0, q1, a)
            matrix.scale.copy(s)
            matrix.updateMatrix()
            flakes.setMatrixAt(i, matrix.matrix)
          })
          flakes.instanceMatrix.needsUpdate = true
        },
      )
    }
    case 27: {
      tilt(0.556, -0.297, -0.078)
      const wall = metal(0xb2afaa, 0.327, 0.426, 0x5e5553, 'tool')
      const m = metal(0x766e69, 0.226, 0.588)
      mesh(item, billet(1.955, 0.613, 1.132, 0.019, 26.1, 0.059, 0.0021), wall)
      const upper = new ParametricGeometry(
        (u, v, p) => {
          const x = (u - 0.5) * 1.934,
            z = (0.5 - v) * 1.106
          const h =
            0.332 +
            0.051 * n3(x * 13, 4, z * 13) +
            0.024 * n3(x * 44, z * 47, 9) +
            0.011 * n3(x * 96, z * 95, 11.13)
          p.set(x, h, z)
        },
        191,
        119,
      )
      mesh(item, upper, m)
      instances(item, new T.IcosahedronGeometry(1, 1), m, 962, (i, o) => {
        const x = rand(-0.934, 0.943),
          z = rand(-0.523, 0.512),
          r = rand(0.014, 0.052)
        o.position.set(x, 0.319 + 0.031 * n3(x * 13, 4, z * 13), z)
        o.scale.set(r * 1.187, r * 0.926, r)
        return col(0xd4d1cb).multiplyScalar(rand(0.469, 1.13))
      })
      return result(
        '电解钴板',
        '观察背面',
        '电沉积长出的一面有结节状凸起，贴近基底的一面较平。钴表面常带低饱和度的蓝灰色。',
        (t, a) => {
          item.rotation.x = 0.556 + PI * a
        },
      )
    }
    case 28: {
      tilt(0.25, -0.43, -0.16)
      // Open-cell metal foam. Connect the centroids of tetrahedra whose triangular faces coincide.
      const cells = [],
        faces = new Map(),
        links = []
      const n = 9,
        l = 7,
        h = 3
      const points = []
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= l; j++)
          for (let k = 0; k <= h; k++)
            points.push(
              vec(
                i - n / 2 + rand(-0.28, 0.28),
                j - l / 2 + rand(-0.28, 0.28),
                k - h / 2 + rand(-0.28, 0.28),
              ).multiplyScalar(0.224),
            )
      const a = (l + 1) * (h + 1),
        b = h + 1,
        c = 1
      for (let i = 0; i < n; i++)
        for (let j = 0; j < l; j++)
          for (let k = 0; k < h; k++) {
            const p = i * a + j * b + k * c
            for (const order of [
              [a, b],
              [b, a],
              [a, c],
              [c, a],
              [b, c],
              [c, b],
            ]) {
              const ids = [p, p + order[0], p + order[0] + order[1], p + a + b + c]
              const ctr = ids.reduce((s, j) => s.add(points[j]), vec()).multiplyScalar(0.25)
              cells.push(ctr)
              for (let idx = 0; idx < 4; idx++) {
                const key = ids.filter((_, ix) => ix !== idx).join(',')
                if (faces.has(key)) links.push([ctr, faces.get(key)])
                else faces.set(key, ctr)
              }
            }
          }
      const m = metal(0xbeb39b, 0.307, 0.348)
      instances(
        item,
        new T.LatheGeometry(
          [
            [0.016, -0.5],
            [0.011, -0.33],
            [0.008, 0.019],
            [0.012, 0.337],
            [0.015, 0.5],
          ].map((v) => new T.Vector2(...v)),
          6,
        ),
        m,
        links.length,
        (i, o) => {
          const [p, q] = links[i],
            delta = vec().subVectors(p, q)
          o.position.lerpVectors(p, q, 0.5)
          o.scale.y = delta.length()
          o.scale.x = o.scale.z = rand(0.81, 1.246)
          o.quaternion.setFromUnitVectors(vec(0, 1, 0), delta.normalize())
        },
      )
      instances(item, new T.IcosahedronGeometry(0.015, 0), m, cells.length, (i, o) => {
        o.position.copy(cells[i])
        o.scale.setScalar(rand(0.753, 1.564))
        return col(0xffede0).multiplyScalar(rand(0.66, 1.119))
      })
      return result(
        '开孔泡沫镍',
        '压缩泡孔',
        '三维金属骨架围出相通的孔隙，可作为电池电极的支撑材料。压缩示意中，泡孔随厚度减小而变扁。',
        (t, a) => {
          item.scale.z = 1 - 0.77 * a
          item.rotation.y = -0.43 - a * 0.59
        },
      )
    }
    case 29: {
      // Native copper. Branch substrate, intergrown polyhedra and a separate oxidation mask.
      tilt(-0.241, -0.28, -1.316)
      const m = metal(0xe09354, 0.331, 0.533, 0x4d8066)
      const nodes = [],
        twigs = []
      function grow(pos, heading, length, depth, width, pitch = 0) {
        const count = Math.max(5, Math.floor((length / width) * 1.8))
        let start = pos.clone()
        for (let i = 0; i < count; i++) {
          heading += rand(-0.14, 0.14)
          const dir = vec(sin(heading) * cos(pitch), cos(heading) * cos(pitch), sin(pitch))
          const end = start.clone().addScaledVector(dir, length / count)
          const r = width * rand(0.69, 1.13) * (1 - (0.57 * i) / count)
          nodes.push([end, r, heading])
          twigs.push([start, end, r])
          if (depth > 0 && i % 3 === 1 && i < count - 1) {
            const turn = Math.floor(i / 3) % 2 === 0 ? 1 : -1
            grow(
              end,
              heading + turn * rand(0.58, 1.17),
              length * rand(0.27, 0.53) * (1 - (i / count) * 0.36),
              depth - 1,
              width * 0.61,
              rand(-0.54, 0.54),
            )
          }
          start = end
        }
      }
      grow(vec(-0.08, -0.93, 0.07), 0.11, 1.87, 3, 0.149)
      grow(vec(-0.07, -0.79, 0.14), -0.81, 1.13, 2, 0.102, 0.12)
      grow(vec(0.03, -0.72, -0.09), 0.97, 1.21, 2, 0.133, -0.14)
      instances(item, new T.CylinderGeometry(0.64, 0.86, 1, 7, 1, true), m, twigs.length, (i, o) => {
        const [x, y, r] = twigs[i],
          delta = vec().subVectors(x, y)
        o.position.lerpVectors(x, y, 0.5)
        o.scale.set(r, delta.length() * 1.14, r)
        o.quaternion.setFromUnitVectors(vec(0, 1, 0), delta.normalize())
        return 0x96664d
      })
      const shape = []
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          shape.push(vec(a, b, 0), vec(0, a, b), vec(a, 0, b))
        }
      instances(item, new ConvexGeometry(shape), m, nodes.length * 3, (i, o) => {
        const [p, r, angle] = nodes[Math.floor(i / 3)]
        const s = r * (i % 3 === 0 ? 0.83 : rand(0.31, 0.69))
        o.position.copy(p)
        if (i % 3) o.position.add(vec(rand(-r, r), rand(-r, r), rand(-r, r)))
        o.scale.set(s * rand(0.83, 1.11), s * rand(0.96, 1.4), s)
        o.rotation.set(rand(-0.42, 0.4), rand(-0.52, 0.5), angle + rand(-0.24, 0.29))
        return col(0xffe5c7).multiplyScalar(rand(0.59, 1.13))
      })
      const crust = metal(0x996931, 0.561, 0.78, 0x436958, 'porous')
      age(crust, 0.418)
      instances(item, new T.IcosahedronGeometry(1, 0), crust, nodes.length * 9, (i, o) => {
        const [p, r] = nodes[Math.floor(i / 9)],
          a = 2.39996 * i
        const b = rand(-1, 1),
          k = sqrt(1 - b * b) * r
        o.position.copy(p).add(vec(k * cos(a), r * b, k * sin(a)))
        const size = r * rand(0.198, 0.496)
        o.scale.set(size, size * 0.813, size)
        o.rotation.set(b, a * 0.081, b * 0.731)
        return col(0xf8efc3).multiplyScalar(rand(0.47, 1.34))
      })
      age(m, 0.346)
      return result(
        '树枝状自然铜',
        '生成铜绿',
        '红铜晶体在不同方向分枝。潮湿空气中的多种成分能让铜表面出现蓝绿色包浆，具体成分随环境变化。',
        (t, a) => {
          age(m, 0.35 + 0.431 * a)
          age(crust, 0.418 + 0.41 * a)
        },
      )
    }
    case 30: {
      tilt(-0.144, -0.237, -0.148)
      const base = metal(0x959691, 0.414, 0.337, 0x666559, 'pressed')
      const grain = metal(0x94aeb4, 0.309, 0.26)
      grain.vertexColors = true
      round(item, base, 1.929, 1.521, 0.067, 0.009)
      const coating = mesh(item, metalGrains(rand), grain, 0, 0, 0.036)
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 4; i++) {
          const x = (i - 1.5) * 0.483,
            y = j * 0.666 - 0.363
          ring(item, base, 0.051, 0.004, x, y, 0.036)
          const divot = rod(item, base, 0.048, 0.009, x, y, 0.036)
          divot.rotation.x = PI / 2
        }
      return result(
        '镀锌板上的锌花',
        '磨去锌花',
        '镀层凝固时形成取向各异的锌晶粒。观察角度稍变，明暗便会互换。磨光后，晶粒的反光差异减弱。',
        (t, a) => {
          grain.roughness = 0.309 + a * 0.511
          coating.visible = a < 0.97
          mix(grain, 0x94aeb4, 0xc0c0c3, a)
        },
      )
    }
    case 37: {
      tilt(0.071, -0.045, 1.028)
      ampoule(item, 0.413, 2.561)
      const m = metal(0xccc7bd, 0.128, 0.114),
        chunks = group(item)
      const bodies = [
        [-1.191, -0.449],
        [-0.451, 0.19],
        [0.193, 0.622],
      ]
      for (const [i, [a, b]] of bodies.entries()) {
        const r = 0.356 - 0.013 * i
        const l = lathe(chunks, m, [
          [0, a],
          [0.172, a + 0.003],
          [r * 0.851, a + 0.035],
          [r * 0.97, a + 0.102],
          [r, b - 0.161],
          [r * 0.957, b - 0.082],
          [r * 0.87, b - 0.029],
          [r * 0.67, b - 0.006],
          [0, b],
        ])
        sculpt(l.geometry, (p, x, y, t) => {
          const u = n3(8 * x, 4 * y, 8 * t)
          p.z += 0.026 * u + 0.016 * sin(4 * y + 2 * x)
          p.x -= 0.02 * u + 0.008 * sin(15 * y)
          p.y += 0.031 * n3(x * 4, 2 * y, t * 4)
        })
      }
      const pool = lathe(item, m, [
        [0, -1.036],
        [0.217, -1.024],
        [0.345, -0.985],
        [0.392, -0.865],
        [0.393, -0.478],
        [0.384, -0.405],
        [0.326, -0.348],
        [0.203, -0.319],
        [0, -0.306],
      ])
      pool.scale.setScalar(0.001)
      return result(
        '安瓿中的铷晶粒',
        '升至 40 °C',
        '银白色铷被封存在隔绝空气的安瓿里。温度超过约 39 °C 时，晶粒可熔成一团反光的液体。',
        (t, a) => {
          chunks.scale.set(1 - 0.999 * a, 1 - 0.998 * a, 1 - 0.999 * a)
          chunks.visible = a < 0.979
          chunks.position.y = -0.672 * a
          pool.scale.set(0.001 + 0.999 * a, 0.002 + 0.998 * sqrt(a), 0.001 + 0.999 * a)
          pool.scale.y *= 1.796
          pool.position.y = -1.179 + 1.036 * pool.scale.y
          m.roughness = 0.128 - 0.061 * a
          item.rotation.z = 1.028 * (1 - a)
          item.scale.setScalar(1 - 0.289 * sqrt(a))
        },
      )
    }
    case 38: {
      tilt(0.43, -0.21, -0.53)
      const m = metal(0xb9a892, 0.367, 0.612, 0x514132)
      for (let i = 0; i < 7; i++) {
        const a = (i * PI) / 3,
          s = i === 6 ? 0 : 0.473
        const stick = profile(item, m, 10, 0.224, rand(1.1, 1.81), s * cos(a), -0.78, s * sin(a))
        stick.rotation.z = rand(-0.125, 0.107)
        const worn = new TessellateModifier(0.081, 9).modify(stick.geometry)
        stick.geometry.dispose()
        stick.geometry = sculpt(worn, (v, x, y, t) => {
          const a = n3(x * 7, y * 3, t * 7) + 0.43 * n3(x * 20, y * 9, t * 21)
          v.x *= 1 + a * 0.194
          v.z *= 1 + a * 0.155
          v.y += 0.028 * n3(x * 13, y * 4, t * 12)
        })
      }
      age(m, 0.451)
      const fire = spectral(root, 0xfc173e)
      return result(
        '锶金属短棒',
        '对照锶焰色',
        '略泛黄的锶棒与绯红色焰色形成对照。背后的光色取自含锶化合物的火焰。',
        (t, a) => {
          fire(a, t)
          m.emissive.setRGB(0.26 * a, 0.009 * a, 0.009 * a)
        },
      )
    }
    case 39: {
      tilt(0.21, -0.3, 0.42)
      const m = metal(0xb6ae9d, 0.316, 0.445),
        spokes = []
      for (let i = 0; i < 105; i++) {
        const theta = i * 2.39996,
          r = rand(0.05, 0.64),
          h = rand(1.35, 2.03) - r * 0.7
        const arm = profile(
          item,
          m,
          6,
          rand(0.046, 0.124),
          h,
          r * cos(theta) * 0.63,
          -0.76 + 0.15 * r,
          r * sin(theta) * 0.63,
        )
        const angle = rand(0.11, 0.42)
        const fringe = mesh(arm, cleavage(0.413), m)
        fringe.scale.set(0.038, 0.141, 0.039)
        fringe.position.set(0.047, 0.936 * h, 0.027)
        fringe.rotation.z = rand(-0.237, 0.176)
        sculpt(arm.geometry, (v, x, y, t) => {
          v.x += 0.022 * n3(x * 8, y * 4, i)
          v.z += 0.009 * sin(y * 4 + i)
          v.y += 0.076 * n3(x * 29, y, t * 24 + i)
        })
        arm.rotation.set(angle * sin(theta), rand(-0.1, 0.1), -angle * cos(theta))
        spokes.push([arm, arm.rotation.x, arm.rotation.z])
      }
      return result(
        '钇柱晶聚集体',
        '分散柱晶',
        '金属钇的柱状晶体并列生长。分散晶束可以比较银灰侧面和多个倾角不同的端面。',
        (t, a) =>
          spokes.forEach(([arm, x, z]) => {
            arm.rotation.x = x * (1 + 0.87 * a)
            arm.rotation.z = z * (1 + 0.87 * a)
            item.scale.setScalar(1 - 0.128 * a)
          }),
      )
    }
    case 40: {
      tilt(0.65, 0.08, -0.66)
      const m = metal(0x928c80, 0.337, 0.524),
        bright = metal(0xc7c3b6, 0.263, 0.348, 0x80776a, 'tool'),
        cap = group(item)
      for (const [p, y, h] of [
        [item, -0.19, 1.36],
        [cap, 0.694, 0.39],
      ]) {
        rod(p, m, 0.514, h, 0, y)
        rod(p, bright, 0.51, 0.015, 0, y + h / 2)
        instances(p, fragment(12, 3.17, 0.346, 1), m, Math.ceil(586 * h), (i, o) => {
          const th = rand(-PI, PI)
          o.position.set(0.485 * cos(th), y + rand(-0.45, 0.45) * h, 0.485 * sin(th))
          o.rotation.set(rand(-0.55, 0.55), -th, rand(-0.31, 0.33))
          o.scale.set(rand(0.029, 0.108), rand(0.058, 0.119), rand(0.067, 0.133))
          return col(0xfefcf7).multiplyScalar(rand(0.6, 1.09))
        })
        rod(p, bright, 0.076, h + 0.027, 0, y)
        for (let r = 0.09; r < 0.49; r += 0.066) ring(p, m, r, 0.003, 0, y + h / 2 + 0.008).rotation.x = PI / 2
      }
      return result(
        '锆晶棒断面',
        '分离横截片',
        '碘化物法制得的高纯锆可以沿热丝长成晶棒。移开端部，对比粗糙外层与切割后的平滑断面。',
        (t, a) => {
          cap.position.set(0.44 * a, 0.26 * a, -0.21 * a)
          cap.rotation.z = -0.36 * a
        },
      )
    }
    case 41: {
      tilt(-0.19, -0.25, 0.49)
      const rings = []
      for (let i = 0; i < 3; i++) {
        const niobium = new T.MeshPhysicalMaterial({
          color: 0xc2bcb2,
          metalness: 0.88,
          roughness: 0.174 + 0.061 * i,
          iridescence: 1,
          iridescenceIOR: 1.85,
          iridescenceThicknessRange: [230 + i * 100, 230 + i * 100],
        })
        const ob = lathe(
          item,
          niobium,
          [
            [0.535, -0.18],
            [0.564, -0.183],
            [0.61, -0.176],
            [0.66, -0.133],
            [0.674, 0],
            [0.66, 0.133],
            [0.61, 0.176],
            [0.564, 0.183],
            [0.535, 0.18],
            [0.523, 0.165],
            [0.519, -0.161],
            [0.535, -0.18],
          ],
          (i - 1) * 0.26,
          (i - 1) * 0.56,
          0,
        )
        ob.rotation.z = (1 - i) * 0.34
        ob.rotation.x = 0.58 - i * 0.075
        for (const d of [-1, 1]) ring(ob, niobium, 0.662, 0.012, 0, 0.121 * d).rotation.x = PI / 2
        const band = metal(0x746d62, 0.324, 0.479, 0x726958, 'tool')
        for (let k = 0; k < 6; k++) {
          const y = 0.041 - 0.0164 * k
          ring(ob, band, 0.671, 0.0029, 0, y).rotation.x = PI / 2
        }
        sculpt(ob.geometry, (v, x, y, t) => {
          const d = 1 + 0.0026 * n3(x * 8, y * 13, t * 8)
          v.x *= d
          v.z *= d
        })
        rings.push(niobium)
      }
      return result(
        '干涉色铌环',
        '增加膜厚',
        '氧化铌薄膜会使不同波长的反射光相互干涉。改变膜厚，再转动铌环，比较两种变色方式。',
        (t, a) =>
          rings.forEach((m, i) => {
            const d = 230 + i * 100 + 175 * a
            m.iridescenceThicknessRange = [d, d]
            m.color.setHSL((0.59 + i * 0.08 + a * 0.28) % 1, 0.237, 0.667)
          }),
      )
    }
    case 42: {
      tilt(0.49, -0.32, 0.27)
      const m = metal(0x989187, 0.372, 0.611)
      furnace(item, m)
      const rim = metal(0x9f998f, 0.287, 0.435, 0x837057, 'oxide')
      for (let i = 0; i < 5; i++)
        ring(item, rim, 0.827 + i * 0.0024, 0.0034, 0, 0.534 + i * 0.025).rotation.x = PI / 2
      ring(item, rim, 0.716, 0.011, 0, -0.735).rotation.x = PI / 2
      return result(
        '烧结钼坩埚',
        '观察红热',
        '钼的熔点很高。这里模拟无氧环境中的坩埚，升温到肉眼可见的暗红炽热时，器壁仍能保持形状。',
        (t, a) => heat(m, 0.68 * a, 0.72),
      )
    }
    case 43: {
      tilt(0.13, 0.04, -0.82)
      ampoule(item, 0.376, 2.38)
      const foil = metal(0xdcad5c, 0.304, 0.198),
        coat = metal(0xafa898, 0.409, 0.513)
      const strip = group(item)
      strip.rotation.x = 0.13
      const base = new T.BoxGeometry(0.354, 1.784, 0.018, 24, 123, 1)
      sculpt(base, (p, x, y, t) => {
        p.z += 0.087 * y * y + 0.018 * x * y + 0.0011 * n3(x * 26, y * 24, 9)
      })
      mesh(strip, base, foil)
      const coatGeometry = new ParametricGeometry(
        (u, v, p) => {
          const x = (u - 0.5) * 0.324,
            y = (v - 0.526) * 1.632
          p.set(x, y, 0.014 + 0.087 * y * y + 0.018 * x * y + 0.0024 * n3(53 * x, 39 * y, 15))
        },
        26,
        106,
      )
      mesh(strip, coatGeometry, coat)
      return result(
        '锝-99 镀层安瓿',
        '翻看金箔基底',
        '依据封存样品照片重建。金箔正面覆着少量灰银色的锝-99，背面展示载体原色。放射性本身不可见。',
        (t, a) => {
          strip.rotation.y = PI * a
        },
      )
    }
    case 44: {
      tilt(0.35, -0.37, 0.26)
      const m = metal(0x858383, 0.295, 0.561)
      const cluster = group(item)
      const arr = []
      for (let i = 0; i < 1800; i++) {
        const a = rand(0, tau),
          u = rand(-1, 1),
          d = pow(rand(0, 1), 0.24)
        const y = sin(a) * sqrt(1 - u * u) * d,
          x = cos(a) * sqrt(1 - u * u) * d
        if (sin(x * 9 + 3 * u) + cos(11 * y + 2 * x) + sin(9 * u * d - 10 * x) < -0.53) continue
        arr.push(vec(x, y * 0.9, u * d * 0.81))
      }
      instances(cluster, cleavage(0.713), m, arr.length, (i, o) => {
        const p = arr[i],
          s = rand(0.027, 0.123)
        o.position.copy(p)
        o.scale.set(s, s * 1.07, s * 1.26)
        o.rotation.set(rand(-2, 2), rand(-2, 2), rand(-2, 2))
        return col(0xffffff).multiplyScalar(rand(0.62, 1.1) * (0.16 + Math.min(1, p.lengthSq())))
      })
      instances(cluster, new T.IcosahedronGeometry(1, 0), m, arr.length * 2, (i, o) => {
        const p = arr[Math.floor(i / 2)],
          r = rand(0.022, 0.071)
        o.position.copy(p).multiplyScalar(1.062)
        o.scale.set(r, r * 0.867, r)
        o.rotation.set(i * 0.159, i * 0.398, i * 0.821)
        return col(0xf6f7f8).multiplyScalar(rand(0.231, 0.918))
      })
      return result(
        '海绵状钌',
        '压实颗粒',
        '多孔聚集体中，细小钌颗粒的棱角会产生密集高光。压实演示将空气间隙与金属本身的硬度区分开来。',
        (t, a) => {
          cluster.scale.set(1 + 0.13 * a, 1 - 0.49 * a, 1 + 0.11 * a)
        },
      )
    }
    case 45: {
      tilt(-0.19, -0.48, 0.12)
      const m = metal(0xe6e7e5, 0.117, 0.192)
      const medal = group(item)
      medal.rotation.x = PI / 2
      lathe(medal, m, [
        [0, -0.091],
        [0.87, -0.091],
        [0.97, -0.082],
        [0.984, -0.046],
        [0.984, 0.064],
        [0.95, 0.086],
        [0.94, 0.103],
        [0.91, 0.103],
        [0.893, 0.075],
        [0.854, 0.075],
        [0.821, 0.082],
        [0.778, 0.066],
        [0.69, 0.079],
        [0, 0.079],
      ])
      const satin = metal(0x999486, 0.35, 0.366, 0x8a8579, 'tool')
      ring(medal, satin, 0.82, 0.005, 0, 0.081).rotation.x = PI / 2
      for (let j = 0; j < 3; j++) ring(medal, m, 0.786 + 0.012 * j, 0.004, 0, 0.077).rotation.x = PI / 2
      const pearl = mesh(medal, button(rand, 0.18, 4), m, 0, 0.103)
      pearl.scale.set(0.097, 0.074, 0.096)
      for (let i = 0; i < 13; i++) {
        const a = (i * tau) / 13
        const knots = points(100, (u) => {
          const th = tau * u,
            r = 0.44 + 0.264 * cos(3 * th + i * 0.22)
          return vec(r * cos(th + a), 0.079 + 0.005 * cos(6 * th), r * sin(th + a))
        })
        mesh(medal, tube(knots, 0.011, 7), m)
      }
      for (let i = 0; i < 3; i++) ring(medal, m, 0.163 - 0.028 * i, 0.015, 0, 0.084).rotation.x = PI / 2
      instances(medal, new T.BoxGeometry(0.036, 0.129, 0.014), m, 162, (i, o) => {
        const a = (i * tau) / 162
        o.position.set(0.982 * cos(a), 0, 0.982 * sin(a))
        o.rotation.y = -a + PI / 2
      })
      return result(
        '镀铑雕花饰片',
        '查看黄铜基底',
        '铑常被镀在首饰表面，带来明亮的银白色反光。切换显示黄铜基底，对比镀层带来的颜色差异。',
        (t, a) => {
          mix(m, 0xe6e7e5, 0xc99a4d, a)
          m.roughness = 0.122 + 0.16 * a
        },
      )
    }
    case 46: {
      tilt(0.69, -0.12, -0.51)
      const m = metal(0xd2cfc4, 0.209, 0.216)
      for (let i = 0; i < 7; i++) {
        const a = (i * tau) / 6,
          r = i === 6 ? 0 : 0.583,
          y = rand(0.611, 0.959)
        for (let j = 0; j < 3; j++) {
          const lip = ring(item, m, 0.275, 0.0036, r * cos(a), y - 0.026 - 0.015 * j, r * sin(a))
          lip.rotation.x = PI / 2
        }
        lathe(
          item,
          m,
          [
            [0.241, -0.84],
            [0.271, -0.84],
            [0.277, -0.828],
            [0.277, y - 0.01],
            [0.266, y],
            [0.244, y],
            [0.237, y - 0.01],
            [0.237, -0.831],
            [0.241, -0.84],
          ],
          r * cos(a),
          0,
          r * sin(a),
        )
      }
      return result(
        '薄壁钯管束',
        '模拟吸氢',
        '氢能进入钯晶格，引起金属体积膨胀。这里用放大的形变表现这一过程，实际尺寸变化远小于画面。',
        (t, a) => {
          item.scale.setScalar(1 + 0.126 * a)
        },
      )
    }
    case 47: {
      // A planar dendrite. Secondary and tertiary needles grow along preferred directions.
      tilt(-0.12, 0.34, 0.28)
      const m = metal(0xd8d2c4, 0.188, 0.319, 0x353031),
        stems = [],
        grains = []
      function fern(pos, angle, length, width, rank) {
        const n = rank === 0 ? 3 : rank === 1 ? 6 : rank === 2 ? 10 : 19
        let v = pos.clone()
        for (let i = 0; i < n; i++) {
          const k = i / n,
            r = width * (1 - 0.76 * k),
            az = angle + rand(-0.068, 0.068)
          const d = vec(Math.sin(az), Math.cos(az), rand(-0.23, 0.23))
          const end = v.clone().addScaledVector(d, length / n)
          stems.push([v, end, r])
          grains.push([end, r, angle])
          if (rank > 0 && i >= 1 && i < n - 1) {
            for (let sign of [-1, 1]) {
              if (rank < 3 && rand() > 0.538) continue
              const newLength = length * (1 - k * 0.88) * rand(0.29, 0.61)
              if (newLength > 0.043)
                fern(end, angle + sign * rand(0.79, 1.1), newLength, width * 0.472, rank - 1)
            }
          }
          v = end
        }
      }
      fern(vec(0, -1.12, 0), 0.16, 2.12, 0.077, 3)
      fern(vec(-0.05, -1.12, 0.06), -0.78, 1.11, 0.036, 2)
      instances(item, new T.CylinderGeometry(0.77, 1, 1, 5, 1, true), m, stems.length, (i, o) => {
        const [x, y, r] = stems[i],
          delta = vec().subVectors(y, x)
        o.position.lerpVectors(x, y, 0.5)
        o.scale.set(r, delta.length() * 1.19, r)
        o.quaternion.setFromUnitVectors(vec(0, 1, 0), delta.normalize())
      })
      instances(item, cleavage(0.76), m, grains.length, (i, o) => {
        const [p, r, a] = grains[i],
          s = r * rand(1.04, 2.3)
        o.position.copy(p)
        o.scale.set(s * 1.346, s * 1.614, s * 0.769)
        o.rotation.set(rand(-0.28, 0.36), rand(-0.51, 0.4), -a)
        return col(0xfffffc).multiplyScalar(rand(0.571, 1.21))
      })
      return result(
        '蕨叶状自然银',
        '模拟硫化',
        '自然银能形成羽毛一样的枝晶。与空气中痕量的含硫物质反应后，银表面会出现暗色的硫化银层。',
        (t, a) => age(m, 0.718 * a),
      )
    }
    case 48: {
      tilt(0.221, -0.517, 0.173)
      const m = metal(0xa49f98, 0.329, 0.348, 0x817463)
      const blocks = []
      for (let i = 0; i < 5; i++) {
        const f = prism(item, m, 6, 0.61, 0.206, (i - 2) * 0.18, (i - 2) * 0.14, -0.38 + i * 0.21)
        f.rotation.z = i * 0.22
        ring(f, m, 0.427, 0.004, 0, 0, 0.217)
        const mark = ring(f, m, 0.047, 0.004, 0.351, 0.162, 0.217)
        mark.scale.set(0.646, 1, 1)
        blocks.push(f)
      }
      return result(
        '镉六角试片',
        '大气失光',
        '镉是柔软、略带蓝色的银白金属。六角试片为加工件，遇潮湿空气可逐渐失去光泽。',
        (t, a) => {
          age(m, 0.82 * a)
          blocks.forEach((b, i) => (b.rotation.z = i * (0.22 + 0.15 * a)))
          item.scale.setScalar(1 - 0.124 * a)
        },
      )
    }
    case 55: {
      tilt(0.085, 0.114, -0.992)
      ampoule(item, 0.517, 2.651, 0.048)
      const cs = metal(0xfbd885, 0.139, 0.161)
      const shape = [
        [0, -0.984],
        [0.22, -0.967],
        [0.394, -0.9],
        [0.478, -0.823],
        [0.485, -0.62],
        [0.489, -0.38],
        [0.48, -0.22],
        [0.47, -0.16],
        [0.45, -0.107],
        [0.407, -0.065],
        [0.32, -0.044],
        [0.22, -0.028],
        [0.14, -0.027],
        [0, -0.017],
      ]
      const body = lathe(item, cs, shape),
        pos = body.geometry.attributes.position
      body.position.y = 0.513
      body.scale.set(0.957, 1.797, 0.957)
      const solid = pos.clone(),
        liquid = pos.clone()
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i),
          y = pos.getY(i),
          z = pos.getZ(i)
        const f = 0.989 + 0.01 * sin(x * 11 + y * 6 + z * 7) + 0.009 * cos(x * 17 - 6 * z)
        solid.setXYZ(
          i,
          x * f,
          y +
            0.014 * cos(z * 13 + x * 11 + y) +
            Math.max(0, y + 0.5) * (0.064 * sin(z * 7 + 5 * x) + 0.063 * cos(x * 11)),
          z * f,
        )
        liquid.setY(i, y)
      }
      let prev = -1
      return result(
        '金色铯安瓿',
        '升至 30 °C',
        '铯在 20 °C 时是淡金色固体。升温越过约 28.5 °C 后，晶面逐渐消失，形成平滑的液面。',
        (t, a, pointer) => {
          if (a < 0.0001 && prev === 0) return
          prev = a
          item.rotation.z = -0.992 * (1 - a)
          item.scale.setScalar(1 - 0.263 * sqrt(a))
          for (let i = 0; i < pos.count; i++) {
            const x = liquid.getX(i),
              z = liquid.getZ(i),
              y = liquid.getY(i)
            const wave = (0.055 * pointer.x * x + 0.014 * cos(7 * t + x * 6 + z * 2)) * clamp((y + 0.42) * 3)
            pos.setXYZ(
              i,
              T.MathUtils.lerp(solid.getX(i), x, a),
              T.MathUtils.lerp(solid.getY(i), y + wave, a),
              T.MathUtils.lerp(solid.getZ(i), z, a),
            )
          }
          pos.needsUpdate = true
          body.geometry.computeVertexNormals()
          cs.roughness = 0.139 - a * 0.076
        },
      )
    }
    case 56: {
      tilt(0.31, -0.23, -0.23)
      const m = metal(0x9c998e, 0.364, 0.605, 0x565453)
      age(m, 0.49)
      for (let i = 0; i < 14; i++) {
        const a = i * 2.41,
          r = rand(0, 0.66)
        const plate = mesh(item, fragment(21 * i + 0.82, 3.179, 0.317, 7, 1.563), m)
        plate.rotation.set(rand(-0.83, 0.9), rand(-0.73, 0.86), rand(-0.7, 0.7))
        plate.scale.set(rand(0.17, 0.34), rand(0.37, 0.61), rand(0.076, 0.148))
        plate.position.set(r * cos(a), rand(-0.51, 0.08), r * sin(a))
      }
      const fire = spectral(root, 0x9cd63b)
      return result(
        '钡金属片',
        '对照钡焰色',
        '钡很活泼，金属表面容易失去亮泽。展品背后的黄绿色光模拟钡盐的焰色。',
        (t, a) => {
          fire(a, t)
          m.emissive.setRGB(0.12 * a, 0.24 * a, 0.018 * a)
        },
      )
    }
    case 72: {
      tilt(0.68, -0.13, 0.54)
      const m = metal(0xdbdde0, 0.24, 0.29),
        core = metal(0xbabcd0, 0.32, 0.33)
      rod(item, core, 0.446, 1.79)
      rod(item, m, 0.57, 1.76)
      for (let j of [-1, 1]) {
        rod(item, m, 0.479, 0.017, 0, 0.901 * j)
        rod(item, core, 0.069, 0.022, 0, 0.919 * j)
        for (let r = 0.093; r < 0.477; r += 0.031) ring(item, m, r, 0.005, 0, 0.91 * j).rotation.x = PI / 2
      }
      const hues = [],
        raw = []
      const geom = cleavage(0.756)
      const n = 1624
      const crystals = instances(item, geom, m, n, (i, o) => {
        const a = rand(0, tau),
          y = rand(-0.832, 0.832)
        o.position.set(0.566 * cos(a), y, 0.566 * sin(a))
        o.rotation.set(rand(-0.67, 0.31), -a, rand(-0.23, 0.43))
        o.scale.set(rand(0.037, 0.112), rand(0.059, 0.163), rand(0.054, 0.119))
        const h = 0.62 + 0.33 * sin(3 * y + 0.75 * sin(a * 3)) + 0.13 * cos(a * 4 - y * 8)
        hues.push(col(0xffffff).setHSL(h, 0.412, rand(0.396, 0.661)))
        raw.push(col(0xffffff).multiplyScalar(rand(0.66, 1.05)))
        return hues[i]
      })
      let last = -1
      const c = new T.Color()
      return result(
        '彩色铪晶棒',
        '查看裸金属',
        '晶棒的起伏外壳经过阳极氧化，彩色来自表面薄膜。两端切面露出金属芯和同心刀纹。',
        (t, a) => {
          if (last >= 0 && abs(last - a) < 0.001) return
          last = a
          for (let i = 0; i < n; i++) crystals.setColorAt(i, c.lerpColors(hues[i], raw[i], a))
          crystals.instanceColor.needsUpdate = true
        },
      )
    }
    case 73: {
      tilt(0.31, -0.61, 0.44)
      const m = metal(0x868587, 0.39, 0.776),
        wire = metal(0xcaccd1, 0.25, 0.24)
      const pellet = group(item, 0, -0.24)
      round(pellet, m, 1.08, 1.34, 0.88, 0.113)
      instances(pellet, new T.IcosahedronGeometry(1), m, 4620, (i, o) => {
        const side = i % 6
        let x = rand(-0.49, 0.49),
          y = rand(-0.615, 0.615),
          z = rand(-0.38, 0.38)
        if (side < 2) x = side === 0 ? -0.534 : 0.534
        else if (side < 4) y = side === 2 ? 0.664 : -0.664
        else z = side === 4 ? 0.435 : -0.435
        o.position.set(x, y, z)
        o.scale.set(rand(0.008, 0.029), rand(0.016, 0.041), rand(0.008, 0.033))
        o.rotation.set(i * 0.213, i * 0.853, i * 0.273)
        return col(0xf9f9fe).multiplyScalar(rand(0.55, 1.14))
      })
      rod(item, wire, 0.053, 0.829, 0, 0.787)
      const junction = mesh(item, button(rand, 0.26, 4), wire, 0, 0.437)
      junction.scale.set(0.121, 0.051, 0.121)
      return result(
        '烧结钽阳极',
        '形成介电膜',
        '钽粉烧结形成多孔体，顶部为金属引线。电容器使用极薄的五氧化二钽作介质，颜色改变是膜层生长的示意。',
        (t, a) => mix(m, 0x868587, 0x517aa7, a),
      )
    }
    case 74: {
      tilt(0.23, -0.24, 0.54)
      // A tightly coiled wire follows the larger helix. The two levels can be seen at different zooms.
      const wire = metal(0x8c8376, 0.342, 0.36),
        pins = metal(0xaeada8, 0.33, 0.41)
      const a0 = -PI / 2
      const center = (u) =>
        vec((u - 0.5) * 1.82, 0.32 * cos(u * tau * 5.5 + a0), 0.32 * sin(u * tau * 5.5 + a0))
      const winding = points(2464, (u) => {
        const a = u * tau * 5.5 + a0,
          b = u * tau * 154
        const q = center(u)
        q.addScaledVector(vec(0, cos(a), sin(a)), 0.066 * sin(b))
        q.addScaledVector(vec(0.986, 0.162 * sin(a), -0.162 * cos(a)), 0.066 * cos(b))
        return q
      })
      mesh(item, tube(winding, 0.0149, 8, 2720), wire)
      const pass = wire.onBeforeCompile
      wire.onBeforeCompile = (s) => {
        pass(s)
        s.fragmentShader = s.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `
         totalEmissiveRadiance*=.13+1.63*(1.-smoothstep(.553,.965,abs(vSample.x)));
         #include <emissivemap_fragment>
        `,
        )
      }
      for (let j of [0, 1]) {
        const v = winding[j ? winding.length - 1 : 0].clone()
        const path = [
          v,
          vec(v.x + (j ? 0.135 : -0.135), v.y - 0.061, v.z),
          vec(v.x + (j ? 0.221 : -0.221), v.y - 0.241, v.z),
          vec(v.x + (j ? 0.228 : -0.228), v.y - 0.61, v.z),
        ]
        mesh(item, tube(path, 0.031, 12, 40), pins)
        const collar = mesh(item, button(rand, 0.41, 3), pins, ...v.toArray())
        collar.scale.set(0.062, 0.056, 0.056)
      }
      const haze = new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { power: { value: 0 } },
        vertexShader: `varying vec2 st;void main(){st=uv-.5;
         vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
         p.xy+=position.xy*length(modelViewMatrix[0].xyz);gl_Position=projectionMatrix*p;}`,
        fragmentShader: `varying vec2 st;uniform float power;void main(){
          float r=dot(st,st);
          gl_FragColor=vec4(1.,.34,.056,power*(.084*exp(-r*19.)+.142*exp(-r*59.))*(1.-smoothstep(.11,.25,r)));
        }`,
      })
      const aura = instances(item, new T.PlaneGeometry(0.592, 0.592), haze, 145, (i, o) => {
        o.position.copy(center(i / 144))
      })
      aura.userData.skipBounds = true
      return result(
        '双螺旋钨丝',
        '通电点亮',
        '放大观察，粗螺旋本身又由细螺旋绕成。电阻发热让高熔点的钨丝进入白炽状态，画面已降低亮度。',
        (t, a) => {
          heat(wire, a, 3.9)
          heat(pins, a, 0.21)
          haze.uniforms.power.value = a * a
          aura.visible = a > 0.01
        },
      )
    }
    case 75: {
      tilt(0.53, -0.21, -0.23)
      const m = metal(0x989080, 0.413, 0.64),
        foil = metal(0xc2c2c1, 0.236, 0.26)
      const pellets = []
      for (let i = 0; i < 7; i++) {
        const a = (i * PI) / 3,
          r = i === 6 ? 0 : 0.618
        const core = lathe(
          item,
          m,
          [
            [0, -0.29],
            [0.246, -0.29],
            [0.28, -0.27],
            [0.285, 0.258],
            [0.272, 0.279],
            [0.221, 0.284],
            [0.19, 0.273],
            [0, 0.275],
          ],
          r * cos(a),
          i === 6 ? 0.18 : -0.23,
          r * sin(a),
        )
        sculpt(core.geometry, (v, x, y, w) => {
          const k = 1 + 0.012 * n3(x * 11, y * 8, w * 10)
          v.x *= k
          v.z *= k
        })
        const bead = mesh(core, button(rand, 0.362, 5), m, 0, 0.28)
        bead.scale.set(0.178, 0.028, 0.178)
        pellets.push([core, a, r])
        ring(core, m, 0.238, 0.009, 0, 0.281).rotation.x = PI / 2
      }
      const strips = group(item)
      for (let i = 0; i < 3; i++) {
        const f = round(strips, foil, 0.327, 0.017, 1.47, 0.007, (i - 1) * 0.33, -0.56, 0)
        f.rotation.y = (i - 1) * 0.23
      }
      return result(
        '铼烧结粒与薄片',
        '展开铼片',
        '压制烧结后的铼粒带有粗涩颗粒感。移开上方颗粒，比较底下轧制薄片较连续的镜面反光。',
        (t, a) => {
          pellets.forEach(([p, ang, r], i) => {
            p.position.x = r * cos(ang) + 0.59 * a
            p.position.y = (i === 6 ? 0.18 : -0.23) + 0.27 * a
          })
          strips.position.set(-0.59 * a, 0.5 * a, 0)
          strips.rotation.z = -0.52 * a
          strips.rotation.x = 0.4 * a
          item.scale.setScalar(1 - a * 0.35)
        },
      )
    }
    case 76: {
      tilt(-0.185, -0.138, 0.121)
      const m = metal(0xacb7c2, 0.211, 0.316)
      const ground = metal(0x8e959c, 0.332, 0.384, 0x716958, 'tool')
      const body = group(item)
      body.rotation.x = PI / 2
      m.vertexColors = true
      lathe(body, ground, [
        [0, -0.141],
        [0.897, -0.141],
        [0.971, -0.113],
        [0.978, 0.046],
        [0.96, 0.064],
        [0, 0.064],
      ])
      const surface = mesh(body, metalGrains(rand, true), m, 0, 0.066)
      surface.rotation.x = -PI / 2
      return result(
        '结晶锇圆片',
        '掠射观察',
        '结晶锇带有冷蓝色金属光。把晶面倾向光源，细小的反射面会随着样品角度轮流闪亮。',
        (t, a, pointer) => {
          item.rotation.x = -0.185 + a * (0.866 + 0.25 * sin(t * 1.2) + 0.14 * pointer.y)
          item.rotation.y = -0.138 + a * (0.51 + 0.35 * pointer.x + 0.2 * cos(t))
        },
      )
    }
    case 77: {
      tilt(0.46, -0.14, -0.08)
      const m = metal(0xc2b59e, 0.245, 0.265),
        satin = metal(0xaba9a6, 0.32, 0.36)
      lathe(item, m, [
        [0, -0.72],
        [0.654, -0.72],
        [0.71, -0.71],
        [0.745, -0.69],
        [0.769, -0.63],
        [0.776, 0.565],
        [0.796, 0.59],
        [0.796, 0.636],
        [0.77, 0.659],
        [0.698, 0.659],
        [0.698, 0.632],
        [0.714, 0.582],
        [0.713, -0.543],
        [0.697, -0.591],
        [0.599, -0.625],
        [0, -0.625],
      ])
      ring(item, satin, 0.766, 0.046, 0, -0.524).rotation.x = PI / 2
      for (let i = 0; i < 4; i++) ring(item, m, 0.776, 0.012, 0, 0.42 - i * 0.037).rotation.x = PI / 2
      const base = metal(0x817763, 0.312, 0.345, 0x84745f, 'tool')
      for (let i = 0; i < 6; i++) ring(item, base, 0.554 - 0.052 * i, 0.004, 0, -0.622).rotation.x = PI / 2
      const lid = group(item, -0.209, 0.796, -0.12)
      lathe(lid, m, [
        [0, -0.081],
        [0.674, -0.081],
        [0.688, -0.061],
        [0.689, -0.018],
        [0.792, -0.018],
        [0.8, 0.013],
        [0.791, 0.073],
        [0.739, 0.093],
        [0.11, 0.104],
        [0.09, 0.176],
        [0.145, 0.199],
        [0.145, 0.266],
        [0.127, 0.279],
        [0, 0.279],
      ])
      for (let i = 0; i < 7; i++) ring(lid, satin, 0.719 - i * 0.026, 0.004, 0, 0.096).rotation.x = PI / 2
      return result(
        '带盖铱坩埚',
        '提起盖子',
        '铱能耐受高温，可用于一些高熔点氧化物晶体的生长。移开盖子，可以看到厚实的坩埚壁和圆弧内底。',
        (t, a) => {
          lid.position.set(-0.209 - 0.46 * a, 0.796 + 0.25 * a, -0.12 - 0.14 * a)
          lid.rotation.z = a * 0.68
          item.scale.setScalar(1 - 0.24 * a)
          item.position.y = -0.14 * a
        },
      )
    }
    case 78: {
      tilt(0.21, -0.49, 0.33)
      const m = metal(0xc7bea8, 0.209, 0.271),
        rim = metal(0x9e9b98, 0.325, 0.38)
      const base = m.onBeforeCompile
      m.onBeforeCompile = (s) => {
        base(s)
        s.fragmentShader = s.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `
          float zone=1.-smoothstep(.03,1.1,length(vSample.xy+vec2(.186,.112)));
          totalEmissiveRadiance*=.106+zone*(.895+.469*grit(vSample*4.1));
          #include <emissivemap_fragment>
        `,
        )
      }
      for (let k = 0; k < 2; k++)
        for (let i = -13; i <= 13; i++) {
          const d = i * 0.061
          const wire = points(108, (u) => {
            const x = (u - 0.5) * 1.74,
              depth = 0.015 * cos((x * PI) / 0.061 + i * PI) * (k ? 1 : -1)
            const offset = 0.0029 * sin(u * 17 + i * 3.5),
              sag = 0.014 * cos(x * 1.6) * cos(d * 1.6)
            return k ? vec(d + offset, x, depth + sag) : vec(x, d + offset, depth + sag)
          })
          mesh(item, tube(wire, 0.0116, 7, 166), m)
        }
      for (let i = 0; i < 4; i++) {
        const g = group(item)
        g.rotation.z = (i * PI) / 2
        round(g, rim, 1.887, 0.132, 0.103, 0.029, 0, 0.884)
        for (const x of [-0.512, 0.512]) prism(g, m, 6, 0.047, 0.014, x, 0.884, 0.057)
      }
      return result(
        '铂丝催化网',
        '观察催化放热',
        '铂丝编织成的网提供较大的接触面积。某些催化氧化反应放出的热量足以使网丝发红。',
        (t, a) => {
          heat(m, 0.89 * a, 1.36)
          heat(rim, a, 0.15)
        },
      )
    }
    case 81: {
      tilt(0.49, -0.2, -0.91)
      const m = metal(0xb8b2a7, 0.287, 0.57, 0x474545)
      const fresh = metal(0xc7c6bf, 0.227, 0.424, 0x565755)
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 0.52,
          y = rand(0.59, 0.94),
          z = i === 1 ? 0.34 : 0
        lathe(
          item,
          m,
          [
            [0, -0.74],
            [0.235, -0.74],
            [0.246, -0.693],
            [0.246, y - 0.047],
            [0.228, y],
            [0, y],
          ],
          x,
          0,
          z,
        )
        rod(item, fresh, 0.229, 0.012, x, y, z)
        for (let j = 0; j < 24; j++) {
          const a = rand(-PI, PI)
          const length = rand(0.23, 1.31),
            start = rand(-0.677, -0.07)
          mesh(
            item,
            tube(
              points(12, (u) => {
                const th = a + sin(11 * u + a) * 0.009
                return vec(x + 0.245 * cos(th), Math.min(y - 0.06, start + length * u), z + 0.245 * sin(th))
              }),
              rand(0.001, 0.004),
              4,
              15,
            ),
            m,
          )
        }
      }
      age(m, 0.48)
      return result(
        '铊棒新鲜切面',
        '观察氧化',
        '铊切面露出的银白色在空气里很快暗下去。展品将新切面与已经变暗的棒身并置以便比较。',
        (t, a) => {
          age(fresh, 0.94 * a)
          age(m, 0.48 + 0.43 * a)
        },
      )
    }
    case 82: {
      tilt(-0.21, -0.56, -0.24)
      const m = metal(0x928d85, 0.43, 0.585),
        weather = metal(0x665f58, 0.54, 0.712),
        cord = metal(0x75634a, 0.76, 0.634)
      cord.metalness = 0.016
      const seal = group(item)
      seal.rotation.x = PI / 2
      lathe(seal, m, [
        [0, -0.24],
        [0.57, -0.24],
        [0.644, -0.22],
        [0.691, -0.16],
        [0.699, 0.152],
        [0.669, 0.218],
        [0.586, 0.234],
        [0, 0.234],
      ])
      sculpt(seal.children[0].geometry, (v, x, y, t) => {
        const k = 1 + 0.028 * n3(x * 5, y * 6, t * 5)
        v.x *= k
        v.z *= k
      })
      for (let r of [0.544, 0.521, 0.428, 0.109]) ring(seal, weather, r, 0.014, 0, 0.237).rotation.x = PI / 2
      for (let i = 0; i < 44; i++) {
        const a = (i * tau) / 44
        round(seal, m, 0.027, 0.042, 0.073, 0.008, 0.472 * cos(a), 0.241, 0.472 * sin(a)).rotation.y =
          -a + PI / 2
      }
      const path = points(240, (u) => {
        const a = u * tau,
          r = 0.243 + 0.12 * cos(a * 8)
        return vec(r * cos(a), 0.245, r * sin(a))
      })
      mesh(seal, tube(path, 0.031, 8, 270), m)
      for (let i = 0; i < 3; i++) {
        const strands = points(161, (u) => {
          const a = (i * tau) / 3 + u * tau * 12
          return vec(0.19 * cos(u * tau) - 0.07 + 0.026 * cos(a), 1.99 * (u - 0.5), 0.026 * sin(a))
        })
        mesh(item, tube(strands, 0.027, 6), cord)
      }
      return result(
        '压印铅封',
        '模拟受压',
        '铅密度很大，却相当柔软。压印时金属向四周扩展，把穿过的绳索夹紧。复位用于比较，实际形变不可逆。',
        (t, a) => {
          seal.scale.set(1 + 0.18 * a, 1 - 0.29 * a, 1 + 0.18 * a)
          item.rotation.y = -0.56 - 0.42 * a
        },
      )
    }
    default:
      throw new RangeError('Missing metal specimen ' + z)
  }
}
