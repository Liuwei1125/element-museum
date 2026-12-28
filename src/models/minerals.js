import { galliumShell, telluriumDisc, tinSplash } from './mineral-cast.js'
import {
  sealedPowder,
  holmiumPair,
  indiumCoil,
  neodymiumDrive,
  altimeter,
  poloniumSliver,
  blister,
  silica,
} from './mineral-objects.js'
import {
  mineralMetal,
  field,
  textureMetal,
  roughTypes,
  fracture,
  boronRock,
  dysprosiumCrystal,
  samariumCluster,
  greySelenium,
  gadolinium as rawGd,
  praseodymium as rawPr,
  ytterbium as rawYb,
} from './mineral-field.js'
import * as T from 'three'
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const { sin, cos, pow, PI, abs, sqrt } = Math
const tau = PI * 2,
  V = T.Vector3
const mix = (a, b, x) => a + (b - a) * x
const smooth = (x, a, b) => T.MathUtils.smoothstep(x, a, b)
const color = (c) => new T.Color(c)
const recipe = (root, title, note, action, update) => ({ root, title, note, action, update })
const rnd =
  (seed) =>
  (a = 0, b = 1) =>
    mix(a, b, (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)
function add(parent, obj, x = 0, y = 0, z = 0) {
  obj.position.set(x, y, z)
  parent?.add(obj)
  return obj
}
const group = (p, ...xyz) => add(p, new T.Group(), ...xyz)
const put = (p, geo, m, ...xyz) => add(p, new T.Mesh(geo, m), ...xyz)
const block = (p, m, w, h, d, b, ...xyz) => put(p, new RoundedBoxGeometry(w, h, d, 3, b), m, ...xyz)
const disc = (p, m, r, h, ...xyz) => put(p, new T.CylinderGeometry(r, r, h, 96), m, ...xyz)
const ring = (p, m, r, t, ...xyz) => put(p, new T.TorusGeometry(r, t, 10, 100), m, ...xyz)
const sweep = (p, m, line, r, n = 128) => put(p, new T.TubeGeometry(new T.CatmullRomCurve3(line), n, r, 12), m)
const lathe = (p, m, pts, ...xyz) =>
  put(
    p,
    new T.LatheGeometry(
      pts.map(([x, y]) => new T.Vector2(x, y)),
      128,
    ),
    m,
    ...xyz,
  )
const metal = (c = 0xc2ccd3, r = 0.28, k = 0.92, opt = {}) =>
  new T.MeshStandardMaterial({ color: c, roughness: r, metalness: k, ...opt })
const glass = (c = 0xe2f4ff, opacity = 0.2) =>
  new T.MeshPhysicalMaterial({
    color: c,
    roughness: 0.068,
    metalness: 0.12,
    transparent: true,
    opacity,
    depthWrite: false,
    side: T.DoubleSide,
    clearcoat: 0.92,
    ior: 1.54,
    specularIntensity: 1,
    envMapIntensity: 1.45,
  })
const tint = (mat, a, b, f) => mat.color.set(a).lerp(color(b), f)

// Spatial grain stays registered to fractures and lathe cuts, independent of UV islands.
const noise = `
float mnHash(vec3 p) {
  p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33);
  return fract((p.x+p.y)*p.z);
}
float mnNoise(vec3 p) {
  vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  vec2 e=vec2(0.,1.);
  return mix(mix(mix(mnHash(i),mnHash(i+e.yxx),f.x),mix(mnHash(i+e.xyx),mnHash(i+e.yyx),f.x),f.y),
             mix(mix(mnHash(i+e.xxy),mnHash(i+e.yxy),f.x),mix(mnHash(i+e.xyy),mnHash(i+e.yyy),f.x),f.y),f.z);
}`
function surface(m, type = 'rock', power = 1) {
  const amount = { value: 0 },
    strength = { value: power }
  m.userData.amount = amount
  m.customProgramCacheKey = () => 'minerals-v8-' + type
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { mnOpt: amount, mnPower: strength })
    s.vertexShader =
      'varying vec3 vMn; varying vec3 vMnEye;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vMn=position;
      vMnEye= (vec4(-(modelViewMatrix*vec4(position,1.)).xyz,0.)*modelViewMatrix).xyz;
    `,
      )
    s.fragmentShader =
      'varying vec3 vMn; varying vec3 vMnEye; uniform float mnOpt,mnPower;\n' + noise + '\n' + s.fragmentShader
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      `
      #include <normal_fragment_maps>
      vec3 q=vMn;
      float grain = mnNoise(q*194.)-.5;
      float cloud = mnNoise(q*4.)*.48 + mnNoise(q*12.)*.31 + mnNoise(q*39.)*.21;
      float streak = mnNoise(vec3(q.x*4.,q.y*330.,q.z*5.));
      float patina = .5+grain*.4+(cloud-.5)*1.7;
      float scratch = smoothstep(.72,.95,streak);
      float hgt = (grain*.3 + cloud*.8 + streak*.32)*mnPower;
      float strength = mnPower;
      ${
        type === 'rock'
          ? `
        diffuseColor.rgb*=1.+(.74*(patina-.5)-.31*scratch)*strength;
        roughnessFactor=clamp(roughnessFactor+strength*(.31*(patina-.5)+.14*scratch),.06,.94);
      `
          : ''
      }
      ${
        type === 'lathe'
          ? `
        float cut=sin(length(q.xz)*410.)*.5+.5;
        cut=mix(cut,.5,smoothstep(.004,.014,fwidth(length(q.xz))));
        hgt=(grain*.2+cut*.14+streak*.12)*mnPower;
        roughnessFactor+=strength*(.09*(cut-.5)+grain*.2);
      `
          : ''
      }
      ${
        type === 'sulfur'
          ? `
        vec3 eye=normalize(vMnEye);
        vec3 nf=normalize(cross(dFdx(q),dFdy(q)));
        vec3 ray=refract(-eye,nf,.51);
        vec3 ray2 = ray * vec3(1.,.86,1.2);
        // Refracted distance through a truncated dipyramid, approximating the
        // eight dominant back faces. A second bounce modulates the caustic.
        vec3 qp=q*vec3(1.,.86,1.2);
        float depth=3.; vec3 rear=vec3(0.,1.,0.);
        for(int j=0;j<8;j++) {
          vec3 plane=vec3((j&1)==1?1.:-1.,(j&2)==2?1.24:-1.24,(j&4)==4?1.:-1.);
          float t=max(.001,1.216-dot(qp,plane))/max(.0001,dot(plane,ray2));
          if(t<depth){depth=t;rear=normalize(plane);}
        }
        vec3 inside=qp+ray2*depth;
        vec3 reflected=reflect(normalize(ray2),rear);
        float layer=mnNoise(inside*6.)*.42+mnNoise(inside*23.)*.24+mnNoise(inside*60.)*.12;
        float facet=pow(abs(reflected.y),5.);
        float caustic=facet*1.2+smoothstep(.45,.63,layer);
        float inclusion=pow(abs(mnNoise(inside*8.+q*3.)-.5)*2.,3.);
        float entry=clamp(depth*.65,0.,1.);
        float top=smoothstep(-1.,.8,q.y);
        float split=mnNoise(inside*vec3(13.,5.,31.)+.43*cloud);
        float seam=abs(fract(2.3*split+.28*cloud)-.5);
        float cleft=1.-smoothstep(.003,.063,seam);
        float plane=abs(dot(nf,vec3(.14,.66,.41)));
        float swale=mnNoise(q*vec3(4.,5.,2.));
        float feather=sin(124.*(q.y+plane*.31+q.z*.11)+7.*swale);
        float thread=pow(abs(feather),9.)*(1.-smoothstep(.67,1.55,fwidth(feather)));
        float band=smoothstep(.51,.76,swale)*thread;
       
        float stria = pow(max(0.,cos(q.y*213.+cloud*3.)),16.)*(1.-smoothstep(.006,.017,fwidth(q.y)));
        vec3 deep=vec3(.356,.265,.0001);
        vec3 thin=vec3(1.,.986,.002);
        vec3 hue=mix(deep,thin,clamp(.96-entry*.68+(cloud-.5)*.44,.02,1.));
        float edge=pow(1.-max(dot(eye,nf),0.),3.);
        float transmitted=.23+.52*top+.13*(patina-.5)+cleft*.15;
        vec3 absorption=exp(-depth*vec3(.075,.132,6.41));
        diffuseColor.rgb*=hue*transmitted*absorption;
        totalEmissiveRadiance+=hue*absorption*(.12+caustic*.663+.122*band+.156*edge+mnOpt*(.36+.99*layer+.42*caustic))*(.38+.62*top)+vec3(.44,.366,.004)*inclusion;
        totalEmissiveRadiance+=vec3(.9,.722,.065)*cleft*(.13+.08*layer)+vec3(.02,.016,.0)*thread;
        roughnessFactor=clamp(.055+.044*cleft+.102*band+.049*grain+.062*cloud,.04,.32);
        hgt=grain*.031+swale*1.61+band*.126+streak*.058+cleft*.025;
      `
          : ''
      }
      ${
        type === 'wafer'
          ? `
        vec3 eye=normalize(vMnEye);
        vec2 tile=q.xz*vec2(11.17,9.16)+.5;
        vec2 t=floor(tile),f=fract(tile);
        float gap=max(abs(f.x-.5),abs(f.y-.5));
        vec2 field=abs(t)+vec2(.452);
        float cells=(1.-step(1.249,length(field/vec2(11.17,9.16))))*(1.-step(11.3,abs(t.y)));
        float alignment=step(abs(t.y),.1)*max(step(abs(t.x-6.),1.),max(step(abs(t.x+8.),1.),step(abs(t.x),1.)))+step(abs(t.y-1.),.1)*max(step(abs(t.x-6.),.1),max(step(abs(t.x+8.),.1),step(abs(t.x),.1)));
        float circuit = .65+.35*step(.41,mnHash(vec3(floor(f*vec2(11.,16.)),1.)));
        float track=step(.91,fract(f.x*4.))+step(.91,fract(f.y*8.));
        vec3 bands=.65+.35*cos(6.283*(vec3(.11,.39,.68)+dot(eye,vec3(1.62,.17,2.03))+q.x*.14+q.z*.162));
        vec3 gold=vec3(.459,.321,.134);
        vec3 unit=mix(gold,bands,.213)*(.19+.857*circuit+.17*track);
        vec3 print=mix(unit,vec3(.051,.032,.022),max(alignment,smoothstep(.444,.501,gap)));
        float die=mnOpt*smoothstep(.009,.011,q.y)*cells;
        diffuseColor.rgb=mix(diffuseColor.rgb,print,die);
        totalEmissiveRadiance+=.264*die*print;
        roughnessFactor+=die*(.076+.048*circuit);
        hgt=grain*.021+die*.041*smoothstep(.4,.46,gap);
      `
          : ''
      }
      vec3 cr=cross(dFdy(-vViewPosition),normal),cs=cross(normal,dFdx(-vViewPosition));
      float dt=dot(dFdx(-vViewPosition),cr);
      vec3 slope=sign(dt)*(dFdx(hgt)*cr+dFdy(hgt)*cs);
      normal=normalize(normal-.0009*slope/max(abs(dt),.0000000001));
    `,
    )
  }
  return m
}

function chip(p, m, r, w, h, d, x, y, z, n = 23, rough = 0.14) {
  const pts = []
  for (let i = 0; i < n; i++) {
    const e = ((i + 0.5) * 2) / n - 1,
      a = 2.39996 * i + r(-0.29, 0.29)
    const s = sqrt(1 - e * e) * r(1 - rough, 1 + rough)
    pts.push(new V(w * s * cos(a), h * e * r(0.9, 1.1), d * s * sin(a)))
  }
  const mesh = put(p, new ConvexGeometry(pts), m, x, y, z)
  mesh.rotation.set(r(-0.52, 0.52), r(0, tau), r(-0.39, 0.39))
  return mesh
}
function glowTexture() {
  const n = 96,
    bytes = new Uint8Array(n * n * 4)
  for (let i = 0; i < n * n; i++) {
    const d = ((i % n) - 47.5) ** 2 + (Math.floor(i / n) - 47.5) ** 2
    bytes.set([255, 255, 255, Math.round(255 * Math.exp(-d / 420) * Math.max(0, 1 - d / 2304))], 4 * i)
  }
  const tex = new T.DataTexture(bytes, n, n, T.RGBAFormat)
  tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}
function glow(p, tex, c, s, x, y, z) {
  const spr = add(
    p,
    new T.Sprite(
      new T.SpriteMaterial({
        map: tex,
        color: c,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        opacity: 0,
      }),
    ),
    x,
    y,
    z,
  )
  spr.scale.set(s, s, 1)
  return spr
}

function sulfur() {
  const r = rnd(7369),
    root = group(),
    colony = group(root)
  const base = surface(metal(0x7b6850, 0.8, 0.05), 'rock', 1.7)
  const matrix = surface(metal(0xd9cfaa, 0.55, 0.04), 'rock', 1.7)
  const sulfur = surface(
    new T.MeshPhysicalMaterial({
      color: 0xfff30a,
      metalness: 0.044,
      roughness: 0.149,
      ior: 1.98,
      specularIntensity: 0.58,
      clearcoat: 0.17,
      clearcoatRoughness: 0.16,
    }),
    'sulfur',
  )
  sulfur.envMapIntensity = 0.48
  // Modified orthorhombic dipyramids with truncated tips, steep belt and subordinate faces.
  function crystal(x, y, z, w, h, roll, twist, tilt) {
    const pts = [],
      squash = r(0.77, 0.93),
      skew = r(-0.065, 0.065)
    for (const [v, sz, ch] of [
      [-1, 0.09, 0.22],
      [-0.24, 0.92, 0.54],
      [-0.08, 1, 0.68],
      [0.09, 1, 0.66],
      [0.29, 0.87, 0.57],
      [0.82, 0.48, 0.32],
      [0.967, 0.291, 0.24],
      [1, 0.167, 0.19],
    ]) {
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 2,
          apex = sz * (1 - ch),
          k = sz * ch
        for (const j of [-1, 1]) {
          const a1 = sz - k * 0.35
          const u = a1 * cos(a) - apex * j * sin(a),
            b = a1 * sin(a) + apex * j * cos(a)
          pts.push(new V(u + skew * v, v, b * squash))
        }
      }
    }
    const geo = new ConvexGeometry(pts)
    const c = put(colony, geo, sulfur, x, y, z)
    c.scale.set(w, h, w)
    c.rotation.set(tilt, twist, roll, 'ZXY')
  }
  for (let i = 0; i < 24; i++) {
    const a = i * 2.4,
      f = sqrt(i / 24)
    const rock = chip(
      colony,
      base,
      r,
      0.5,
      0.19,
      0.35,
      f * 1.12 * cos(a),
      -0.49 + r(-0.06, 0.02),
      0.63 * f * sin(a),
    )
    rock.rotation.set(r(-0.15, 0.15), r(0, 2), r(-0.2, 0.2))
  }
  // Weathered carbonate host and pale aragonite druse.
  const geos = [new T.DodecahedronGeometry(1, 0), new T.OctahedronGeometry(1, 0)]
  for (let j = 0; j < 2; j++) {
    const grains = new T.InstancedMesh(geos[j], matrix, 430)
    colony.add(grains)
    const o = new T.Object3D()
    for (let i = 0; i < 430; i++) {
      const a = r(0, tau),
        f = sqrt(r()),
        s = r(0.025, 0.107)
      o.position.set(cos(a) * 1.355 * f, r(-0.49, -0.35) - 0.055 * f + 0.055 * sin(a * 7), sin(a) * 0.846 * f)
      o.rotation.set(r(-0.8, 0.8), r(0, 3), r(-0.7, 0.7))
      o.scale.set(s, s * r(0.7, 1.98), s * r(0.73, 1.1))
      o.updateMatrix()
      grains.setMatrixAt(i, o.matrix)
      grains.setColorAt(i, color(0xfffdea).multiplyScalar(r(0.23, 0.91)))
    }
  }
  crystal(-0.573, 0.316, -0.275, 0.792, 0.848, -0.176, 0.36, 0.091)
  crystal(0.397, 0.284, -0.148, 0.762, 0.737, -0.696, 0.41, -0.28)
  crystal(-0.871, 0.16, -0.147, 0.45, 0.69, 0.63, 0.49, 0.091)
  crystal(-0.28, 0.406, -0.477, 0.39, 0.85, 0.19, 0.18, -0.26)
  crystal(0.23, 0.166, 0.495, 0.692, 0.743, -0.651, 0.49, 0.548)
  crystal(-0.558, 0.157, 0.411, 0.731, 0.669, 0.291, -0.741, 0.478)
  crystal(0.798, 0.056, 0.159, 0.486, 0.546, -0.682, 0.32, 0.654)
  for (let i = 0; i < 32; i++) {
    const a = i * 2.4,
      s = r(0.07, 0.215),
      f = r(0.8, 1.21)
    crystal(
      f * cos(a),
      -0.27 + r(-0.08, 0.08),
      0.66 * f * sin(a),
      s,
      s * r(0.93, 1.72),
      -cos(a) * r(0.24, 1.2),
      r(-1, 1),
      sin(a) * 0.8,
    )
  }
  root.rotation.set(0.428, -0.195, -0.092)
  return recipe(
    root,
    '斜方硫晶簇',
    '天然硫常长成两端尖削的斜方晶体。切到逆光，比较薄棱与晶体深处的透光差异。浅色颗粒是伴生矿物。',
    '逆光观察',
    (t, a) => {
      sulfur.userData.amount.value = a
      base.color.set(0x7b6850).multiplyScalar(1 - 0.6 * a)
      matrix.color.set(0xccc4b7).multiplyScalar(1 - 0.68 * a)
    },
  )
}

function gallium() {
  const root = group(),
    deform = galliumShell(root)
  root.rotation.set(0.339, 0.135, -0.062)
  return recipe(
    root,
    '部分凝固的镓',
    '镓在约 29.76 °C 熔化。加温后，两片凝固形成的褶边逐渐塌入液面。移动指针，观察液面上的反光。此处省略氧化皮和过冷。',
    '升温熔化',
    deform,
  )
}

function iodine() {
  const root = group(),
    stack = group(root),
    r = rnd(5343)
  // Fractured tabular grains. The rim, cleavage planes and narrow reflective
  // streaks live in each platelet's own crystal frame, including its underside.
  const m = mineralMetal(0x121619, 0.113, 0.32, 0.0015, 0.26, 1, -0.02)
  m.envMapIntensity = 1.08
  const compile = m.onBeforeCompile
  m.customProgramCacheKey = () => 'iodine-flake-85'
  m.onBeforeCompile = (s) => {
    compile(s)
    s.vertexShader =
      'varying vec3 iOffset;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n iOffset = instanceMatrix[3].xyz;',
      )
    s.fragmentShader =
      'varying vec3 iOffset;\n' +
      s.fragmentShader
        .replace(
          '#include <emissivemap_fragment>',
          `
      vec3 iP=mfP+iOffset*7.37;
      float stratum=mfN(iP*vec3(1.52,1.4,19.1));
      float along=(stratum-.5)*(1.-smoothstep(.02,.115,fwidth(iP.z)));
      float fissure=mfN(iP*vec3(3.3,12.,61.));
      float stepped=stratum+.05*sin(stratum*18.85);
      float split=mix(.5,stepped,1.-smoothstep(.04,.22,fwidth(stratum)));
      float nick=1.-smoothstep(.03,.16,abs(mfP.y));
      float hI=dot(vec3(.00011,.00025,.00003),vec3(split,along,fissure));
      vec3 deltaI=sign(det)*(dFdx(hI)*cr+dFdy(hI)*cs)/max(1.e-9,abs(det));
      normal=normalize(normal-deltaI/(1.+8.*length(deltaI)));
      roughnessFactor=clamp(roughnessFactor+along*.145+.037*(fissure-.5)-.048*nick,.071,.38);
      diffuseColor.rgb*=.8+.49*split;
      #include <emissivemap_fragment>`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
        // Highlights break at adjacent layer boundaries.
        vec3 glintI=reflectedLight.directSpecular+reflectedLight.indirectSpecular;
        float highI=smoothstep(.064,.42,dot(glintI,vec3(.21,.72,.07)));
        outgoingLight+=glintI*(-.55+highI*(1.83+.66*split)+nick*.41);
        #include <opaque_fragment>`,
        )
  }
  const shapes = 11
  const bit = new T.Object3D()
  for (let j = 0; j < shapes; j++) {
    const w = r(0.33, 0.65),
      cut = r(0.14, 0.67)
    const outline = [
      [-1, -w * 0.71],
      [-0.87, -w],
      [cut, -w * 0.94],
      [cut + 0.041, -w * 0.69],
      [cut + 0.077, -w * 0.97],
      [0.82, -w * 0.93],
      [1, -w * 0.46],
      [r(0.71, 1.01), w * 0.66],
      [0.63, w],
      [-r(0.35, 0.74), w * 0.94],
      [-0.86, w * 0.73],
      [-0.818, w * 0.39],
      [-1, w * 0.33],
    ]
    const face = new T.Shape(outline.map(([x, y]) => new T.Vector2(x, y)))
    const thick = r(0.128, 0.26)
    const g = new T.ExtrudeGeometry(face, {
      depth: thick,
      bevelThickness: 0.019,
      bevelSize: 0.023,
      bevelSegments: 1,
    })
    g.translate(0, 0, -thick * 0.5).rotateX(-PI * 0.5)
    const p = g.attributes.position
    for (let v = 0; v < p.count; v++) {
      const x = p.getX(v),
        y = p.getY(v),
        z = p.getZ(v)
      p.setY(v, y + 0.036 * x * z + 0.027 * x * x + 0.012 * field(6 * x, 2 * z, j))
    }
    g.computeVertexNormals()
    const batch = new T.InstancedMesh(g, m, 187)
    for (let i = 0; i < batch.count; i++) {
      const a = r(0, tau),
        tiny = i >= 47
      const radius = sqrt(r()) * (tiny ? 1.266 : 1)
      const k = tiny ? r(0.012, 0.071) : r(0.067, 0.183) * (1 - 0.39 * radius)
      const x = radius * cos(a),
        z = radius * sin(a)
      const y = 0.489 - 0.777 * Math.min(1, radius * radius) + 0.127 * field(5 * x, 4 * z, 17.24)
      bit.position.set(1.066 * x, y + r(-0.084, tiny ? 0.117 : 0.059) * (radius > 1 ? 0.27 : 1), 0.826 * z)
      bit.rotation.set(r(-0.84, 0.94), r(0, tau), r(-0.66, 0.66) * (radius > 1 ? 0.3 : 1))
      bit.scale.set(k * 1.55, k * r(0.68, 1.55), k)
      bit.updateMatrix()
      batch.setMatrixAt(i, bit.matrix)
    }
    stack.add(batch)
  }
  stack.rotation.set(0.509, -0.145, 0.017)
  const tex = glowTexture()
  const mist = Array.from({ length: 48 }, (_, i) => {
    const s = glow(root, tex, i % 3 === 0 ? 0xaa53d4 : 0x7323aa, 1, 0, 0.21, 0)
    s.material.blending = T.NormalBlending
    return { s, begin: r(-0.74, 0.74), speed: r(0.18, 0.36), rot: r(0, tau) }
  })
  return recipe(
    root,
    '碘的片状晶体',
    '灰黑的碘片带金属光泽。温和加热时，更多固态碘直接进入气相，紫色蒸气逐渐变浓。画面省略密闭容器。',
    '升华演示',
    (t, a) => {
      for (const { s, begin, speed, rot } of mist) {
        const f = (rot + t * speed) % 1,
          w = (0.39 + 0.85 * f) * a
        s.position.set(
          begin + 0.22 * sin(5 * f + t + rot),
          0.18 + a * f * 1.22 - 0.37 * (1 - a),
          0.46 * cos(rot) + 0.22 * sin(t + f * 4) + 0.25,
        )
        s.scale.set(w, w * 1.5, 1)
        s.material.opacity = 0.43 * sin(f * PI) * a
      }
      stack.scale.setScalar(1 - 0.08 * a)
      stack.position.y = -0.29 * a
    },
  )
}

// An irregular particulate surface over a continuous mound. Instancing keeps the
// draw-call count fixed when the granules are spread across their watch glass.
function powder(p, m, seed) {
  const count = 7580,
    r = rnd(seed),
    grains = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), m, count)
  const mound = put(p, new T.ConeGeometry(0.98, 0.75, 64, 1), m, 0, 0.35, 0)
  p.add(grains)
  const poses = []
  const o = new T.Object3D()
  for (let i = 0; i < count; i++) {
    const a = i * 2.399963,
      radius = sqrt(i / count),
      weight = 0.006 + 0.04 * r() ** 3,
      dist = radius * (1 + 0.034 * cos(7 * a) + r(-0.022, 0.022))
    o.position.set(
      dist * cos(a),
      0.003 +
        0.75 * (1 - radius) +
        r(-0.012, 0.023) +
        0.017 * field(6 * dist * cos(a), 6 * dist * sin(a)) +
        0.016 * sin(a * 6) * radius,
      dist * sin(a),
    )
    o.scale.set(weight, weight * r(0.7, 1.3), weight * r(0.65, 1.1))
    o.rotation.set(a, r(0, PI), r(-1, 1))
    o.updateMatrix()
    poses.push(o.matrix.clone())
    grains.setMatrixAt(i, o.matrix)
    grains.setColorAt(i, color(0xffffff).multiplyScalar(r(0.45, 1.45)))
  }
  let old = -1
  return (a) => {
    if (a === old) return
    old = a
    for (let i = 0; i < count; i++) {
      o.matrix.copy(poses[i])
      const v = o.matrix.elements
      v[12] *= 1 + 0.28 * a
      v[14] *= 1 + 0.28 * a
      v[13] = v[13] * (1 - 0.63 * a) + a * 0.095 * (i / count)
      grains.setMatrixAt(i, o.matrix)
    }
    grains.instanceMatrix.needsUpdate = true
    grains.computeBoundingSphere()
    mound.scale.set(1 + 0.26 * a, 1 - 0.76 * a, 1 + 0.26 * a)
    mound.position.y = 0.35 - 0.17 * a
  }
}
function boron() {
  const root = group(),
    stone = group(root),
    fine = group(root, 0, -0.48, 0)
  boronRock(stone)
  const dust = surface(metal(0x784627, 0.88, 0.02), 'rock', 1.26)
  powder(fine, dust, 23)
  root.rotation.set(0.18, -0.19, -0.06)
  function compare(t, a) {
    fine.visible = a > 0.01
    fine.scale.setScalar(a)
    stone.visible = a < 0.99
    stone.scale.setScalar(1 - a)
    stone.position.x = -1.25 * a
    fine.position.x = 1.25 * (1 - a)
  }
  compare(0, 0)
  return recipe(
    root,
    '晶态硼',
    '黑色晶态硼坚硬而脆，断面反射出冷光。另一份标本是棕色非晶硼粉，两者的内部排列不同。',
    '对照非晶硼',
    compare,
  )
}
function silicon() {
  const root = group(),
    plate = surface(metal(0x4c596a, 0.129, 0.75), 'wafer')
  // Straight orientation flat on an older small-diameter wafer.
  const shape = new T.Shape()
  shape.absarc(0, 0, 1.3, -1.18, PI + 1.18, false)
  shape.closePath()
  const g = new T.ExtrudeGeometry(shape, {
    depth: 0.018,
    bevelSegments: 2,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    curveSegments: 100,
  })
  g.translate(0, 0, -0.009).rotateX(-PI / 2)
  const wafer = put(root, g, plate)
  root.rotation.set(0.91, -0.24, -0.37)
  return recipe(
    root,
    '单晶硅晶圆',
    '原片表面经抛光后呈深灰色。切到加工样片，规则方格是芯片区域，微细图案的衍射色随观察角度改变。',
    '显示芯片图案',
    (t, a) => {
      plate.userData.amount.value = a
      wafer.rotation.y = 0.38 * a
    },
  )
}
function phosphorus() {
  const root = group(),
    mat = mineralMetal(0x67251f, 0.918, 0.008, 0.009, 1.126)
  const spread = powder(root, mat, 451)
  const dish = silica(0xb9dde4, 0.167)
  lathe(root, dish, [
    [0, -0.09],
    [0.93, -0.09],
    [1.18, -0.03],
    [1.4, 0.042],
    [1.52, 0.132],
    [1.54, 0.167],
    [1.52, 0.2],
    [1.48, 0.173],
    [1.36, 0.1],
    [1.16, 0.03],
    [0.86, -0.02],
    [0, -0.02],
  ])
  ring(root, silica(0xd4f7ff, 0.47), 1.531, 0.018, 0, 0.178, 0).rotation.x = PI / 2
  root.rotation.set(0.54, 0.1, 0.07)
  return recipe(
    root,
    '表面皿里的红磷',
    '这份无定形红磷呈暗红色。将粉堆铺开，观察漫反射的颗粒表面与玻璃边缘的高光。颗粒经放大。',
    '铺开粉末',
    (t, a) => spread(a),
  )
}
function germanium() {
  const root = group(),
    frame = surface(metal(0x606267, 0.23), 'lathe')
  const win = textureMetal(
    new T.MeshPhysicalMaterial({
      color: 0x383640,
      roughness: 0.103,
      metalness: 0.86,
      iridescence: 0.17,
      iridescenceThicknessRange: [210, 271],
      transparent: true,
      side: T.DoubleSide,
    }),
    0.0007,
    0.079,
  )
  const screw = surface(metal(0x736e65, 0.279), 'lathe', 0.54)
  const core = metal(0x4d4440, 0.39, 0.65)
  // A small heater coil behind the otherwise opaque germanium window.
  lathe(root, frame, [
    [0.91, -0.11],
    [1.1, -0.11],
    [1.13, -0.07],
    [1.13, 0.064],
    [1.11, 0.11],
    [0.92, 0.11],
    [0.89, 0.08],
    [0.89, -0.09],
    [0.91, -0.11],
  ])
  disc(root, win, 0.935, 0.131)
  ring(root, metal(0xba8d5c), 0.967, 0.016, 0, 0.112, 0).rotation.x = PI / 2
  const curl = []
  for (let i = 0; i < 240; i++) {
    const f = i / 239,
      a = f * PI * 8
    curl.push(new V((0.11 + 0.64 * f) * cos(a), -0.27, (0.11 + 0.64 * f) * sin(a)))
  }
  sweep(root, core, curl, 0.036, 280)
  disc(root, metal(0x202438, 0.48, 0.35), 0.9, 0.033, 0, -0.36, 0)
  for (let i = 0; i < 8; i++) {
    const b = (i * PI) / 4
    disc(root, metal(0x29262b, 0.64), 0.042, 0.008, 1.046 * cos(b), 0.111, 1.046 * sin(b))
    disc(root, screw, 0.033, 0.009, 1.046 * cos(b), 0.116, 1.046 * sin(b))
    block(root, core, 0.053, 0.006, 0.009, 0.002, 1.046 * cos(b), 0.119, 1.046 * sin(b)).rotation.y = b * 2.38
  }
  root.rotation.set(1.16, -0.05, 0.35)
  return recipe(
    root,
    '热像仪锗窗',
    '可见光下，抛光锗片近乎不透明。切换至长波红外视角，后方热源的线圈以伪彩色呈现。',
    '切换红外视角',
    (t, a) => {
      win.opacity = 1 - 0.82 * a
      tint(win, 0x3b3834, 0x6842ac, a)
      core.emissive.setHex(0xff580d)
      core.emissiveIntensity = 2.64 * a
    },
  )
}
function sealedArsenic() {
  const root = group(),
    tube = blister(root, 0.334, 2.24)
  const m = mineralMetal(0xa7a198, 0.36, 0.871, 0.018, 1.135, 1, 0.33)
  const r = rnd(3321)
  for (let i = 0; i < 25; i++) {
    const d = 0.127 + 0.148 * abs(cos(i * 0.237)) * r(0.72, 1.04)
    const o = chip(tube, m, r, d, 0.156, d, 0.038 * sin(i * 2), i * 0.084 - 1.052, 0, 24, 0.161)
    o.rotation.set(0.19 * r(), r(0, 3), 0.211 * sin(i * 2.14))
  }
  root.rotation.set(-0.033, 0.108, -0.677)
  return { root, title: '封管中的灰砷' }
}
function arsenic() {
  const root = group(),
    r = rnd(297651),
    stone = mineralMetal(0x625f5b, 0.369, 0.794, 0.012, 1.226, 1, 0.16, 33)
  const layers = []
  for (let i = 0; i < 14; i++) {
    const b = 2.4 * i,
      f = sqrt(i / 14)
    const layer = group(root, cos(b) * 0.89 * f, -0.43 + 0.4 * (1 - f), 0.65 * f * sin(b))
    layer.rotation.set(r(-0.36, 0.36), r(0, PI), r(-0.24, 0.24))
    const sl = mineralMetal(0x888887, 0.299, 0.819, 0.011, 1.031, 1, -0.11, i + 337)
    for (let j = 0; j < 11; j++) {
      const s = 0.249 + 0.09 * sin(j * 0.31) + r(-0.03, 0.08)
      const o = chip(
        layer,
        j > 5 ? sl : stone,
        r,
        s,
        0.083,
        s * r(0.85, 1.35),
        j * 0.006,
        j * 0.053,
        0,
        23,
        0.1,
      )
      o.rotation.set(0.062 * r(), 0.121 * r(), j * 0.006)
    }
    layers.push(sl)
  }
  root.rotation.set(0.44, 0.27, -0.23)
  return recipe(
    root,
    '灰砷的层叠断面',
    '灰砷新鲜断面有银灰色光泽。在空气中放置一段时间，表面渐渐变暗。演示压缩了这一过程。',
    '观察失光',
    (t, a) => {
      for (let i = 0; i < layers.length; i++) {
        const f = smooth(a, 0.025 * i, 0.64 + 0.025 * i)
        tint(layers[i], 0x9e999c, 0x322e30, f)
        layers[i].roughness = 0.255 + 0.42 * f
      }
      tint(stone, 0x525058, 0x332f34, a)
    },
  )
}
function selenium() {
  const root = group(),
    gray = group(root),
    red = group(root)
  greySelenium(gray)
  powder(red, metal(0xd6290c, 0.84, 0.015), 374)
  red.position.y = -0.29
  root.rotation.set(1.305, 0.13, 0.12)
  function toggle(t, a) {
    gray.position.x = -1.07 * a
    gray.rotation.z = a * 0.65
    red.rotation.x = -0.73
    gray.scale.setScalar(1 - 0.99 * a)
    red.position.x = 1.07 * (1 - a)
    red.scale.setScalar(0.01 + a * 0.806)
    red.visible = a > 0.02
    gray.visible = a < 0.98
  }
  toggle(0, 0)
  return recipe(
    root,
    '灰硒与红硒',
    '灰硒表面呈深灰金属光泽，中央可见凝固收缩留下的凹痕。换成另一种同素异形体，红色无定形硒粉只留下柔和的漫反射。',
    '对照红硒',
    toggle,
  )
}

function indium() {
  const root = group(),
    m = mineralMetal(0xb7b19f, 0.298, 0.87, 0.0053, 0.72, 1, 0.32)
  const geo = new T.BoxGeometry(3, 0.134, 0.66, 186, 11, 36),
    pos = geo.attributes.position,
    src = pos.array.slice()
  put(root, geo, m)
  root.rotation.set(0.59, -0.29, 0.235)
  let old = -1
  function bend(t, a) {
    if (old === a) return
    old = a
    for (let j = 0; j < pos.count; j++) {
      const x = src[3 * j],
        y = src[3 * j + 1],
        z = src[3 * j + 2]
      const k = mix(0.561, 1.69, a)
      const b = x * k,
        d =
          1 / k -
          y +
          0.004 * sin(20 * x) * cos(z * 19) +
          0.009 * field(8 * x, 3 * z) +
          0.031 * smooth(abs(z), 0.28, 0.33) * Math.sign(y) * smooth(abs(y), 0.043, 0.067)
      pos.setXYZ(j, sin(b) * d, 1 / k - d * cos(b) - 0.22 - 0.29 * a, z + 0.012 * sin(9 * x))
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
  }
  bend(0, 0)
  return recipe(
    root,
    '柔软的铟带',
    '高纯铟很软，能在室温下弯曲成形。观察弯折前后，反光带如何沿曲面移动。复位用于对照，未模拟弹性回弹。',
    '弯折铟带',
    bend,
  )
}
function tin() {
  const root = group(),
    r = rnd(19867)
  const cast = mineralMetal(0xbac1c7, 0.239, 0.958, 0.0054, 0.66, 1, 0.247)
  const die = put(root, new RoundedBoxGeometry(2.23, 0.59, 1.07, 22, 0.084), cast)
  const attr = die.geometry.attributes.position
  for (let i = 0; i < attr.count; i++) {
    const x = attr.getX(i),
      y = attr.getY(i),
      z = attr.getZ(i)
    attr.setXYZ(
      i,
      x * (1 + 0.137 * y),
      y +
        0.009 * field(4 * x, 7 * z, 5 * y) +
        0.007 * field(19 * x, 22 * z, y) +
        0.015 * cos(x * 5) * cos(z * 6) * smooth(y, 0.224, 0.291),
      z * (1 + 0.246 * y),
    )
  }
  die.geometry.computeVertexNormals()
  const flank = surface(metal(0xa4a6ab, 0.29, 0.94), 'rock', 0.55)
  for (const b of [-1, 1]) block(root, flank, 0.139, 0.105, 1.064, 0.036, 0.69 * b, 0.288, 0)

  const cry = surface(metal(0x817d79, 0.86, 0.18), 'rock', 1.1)
  const bits = new T.InstancedMesh(new T.DodecahedronGeometry(1, 0), cry, 970)
  root.add(bits)
  const o = new T.Object3D(),
    poses = []
  for (let i = 0; i < bits.count; i++) {
    const x = r(-1.14, 1.12),
      y = r(-0.23, 0.23),
      z = r(-0.54, 0.54),
      s = r(0.041, 0.149)
    o.position.set(x, i < 620 ? 0.298 : y, i < 620 ? z : i < 810 ? 0.544 : -0.544)
    o.rotation.set(r(0, PI), r(0, PI), r(0, PI))
    o.scale.set(s, s * r(0.52, 1.12), s * r(0.8, 1.16))
    o.updateMatrix()
    poses.push([o.matrix.clone(), (0.62 * (x + 1.14)) / 2.28 + r(0.01, 0.18)])
    bits.setColorAt(i, color(0xfffefc).multiplyScalar(r(0.34, 1.17)))
  }
  root.rotation.set(0.48, -0.62, 0.21)
  let last = -1
  const cool = (t, a) => {
    if (last === a) return
    last = a
    tint(cast, 0xbac1c7, 0x736f6a, a)
    cast.roughness = 0.23 + 0.53 * a
    cast.metalness = 0.95 - 0.75 * a
    flank.roughness = cast.roughness
    flank.metalness = cast.metalness
    flank.color.copy(cast.color)
    bits.visible = a > 0.02
    poses.forEach(([m, b], i) => {
      const f = smooth(a, b, b + 0.18)
      o.matrix.copy(m).scale(o.scale.setScalar(0.0001 + f))
      bits.setMatrixAt(i, o.matrix)
    })
    bits.instanceMatrix.needsUpdate = true
    if (bits.visible) bits.computeBoundingSphere()
  }
  cool(0, 0)
  return recipe(
    root,
    '白锡铸块',
    '低于约 13.2 °C 时，白锡可缓慢转为灰锡。转变伴随体积增大，金属逐渐松脆、粉化，称为锡疫。此处加速展示。',
    '模拟锡疫',
    cool,
  )
}
function antimony() {
  const root = group(),
    star = group(root, 0, 0.17, 0),
    r = rnd(615)
  const cast = mineralMetal(0x646970, 0.409, 0.86, 0.004, 0.79, 0, -0.21)
  const pane = mineralMetal(0xb9c1c2, 0.257, 0.908, 0.009, 0.814, 1, -0.122)
  lathe(root, cast, [
    [0, -0.2],
    [0.91, -0.2],
    [0.94, -0.18],
    [1.08, 0.15],
    [1.074, 0.199],
    [1.049, 0.205],
    [1.01, 0.175],
    [0, 0.17],
  ])
  for (let j = 0; j < 6; j++) {
    const arm = group(star)
    arm.rotation.y = (j * PI) / 3 + r(-0.045, 0.045)
    const len = r(0.78, 1.01)
    for (let i = 0; i < 29; i++) {
      const f = i / 29,
        z = f * len
      for (const sign of [-1, 1]) {
        const s = 0.023 + r(0.081, 0.17) * sin(f * PI)
        const c = chip(arm, pane, r, s, r(0.006, 0.011), 0.026, sign * s * 0.68, 0.01 + r(0, 0.015), z, 14)
        c.rotation.set(0.12, -sign * 0.58, r(-0.11, 0.14))
      }
    }
    block(arm, pane, 0.026, 0.029, len, 0.005, 0, 0.009, len * 0.5)
  }
  root.rotation.set(0.98, -0.19, -0.21)
  return recipe(
    root,
    '星纹锑锭',
    '熔融锑在圆形模具中凝固，表面有时会形成放射状星纹。转到掠射角，枝状纹理的起伏更清楚。',
    '掠角观察',
    (t, a) => {
      root.rotation.x = 0.98 - 0.69 * a
      root.rotation.y = -0.19 + 0.56 * a
    },
  )
}
function tellurium() {
  const root = group(),
    r = rnd(52197),
    frost = group(root)
  const m = mineralMetal(0x959690, 0.253, 0.887, 0.012, 0.878, 2, 0.116)
  const base = surface(metal(0x666270, 0.47, 0.81), 'rock', 1.15)
  chip(root, base, r, 1.13, 0.33, 0.89, 0, -0.29, 0, 45).rotation.set(0.07, -0.23, 0.12)
  const shoots = []
  for (let j = 0; j < 12; j++) {
    const a = j * 2.4,
      f = sqrt(j / 12)
    const bunch = group(frost, 0.75 * f * cos(a), -0.26, 0.56 * f * sin(a))
    bunch.rotation.set(0.53 * f * sin(a), a, -0.62 * f * cos(a), 'ZXY')
    for (let i = 0; i < 26; i++) {
      const k = i * 2.4,
        g = sqrt(i / 26),
        h = r(0.56, 1.18) * (1 - 0.36 * f)
      const pts = []
      for (let j = 0; j < 6; j++) {
        const b = (j * PI) / 3
        pts.push(
          new V(0.055 * cos(b), 0, 0.045 * sin(b)),
          new V(0.032 * cos(b), h + 0.067 * cos(b) + r(-0.017, 0.017), 0.031 * sin(b)),
        )
      }
      const needle = put(bunch, new ConvexGeometry(pts), m, 0.15 * g * cos(k), 0, 0.15 * g * sin(k))
      needle.rotation.set(0.47 * g * sin(k), r(0, 0.49), -0.47 * g * cos(k))
      shoots.push([needle, r(0.5, 1.15)])
    }
  }
  root.rotation.set(0.35, -0.32, -0.1)
  return recipe(
    root,
    '银白碲晶束',
    '银白色单质碲有金属光泽，可形成细长的晶体。放大晶体沿长轴的生长差异，观察束间空隙。',
    '延展晶束',
    (t, a) => {
      for (const [o, rate] of shoots) o.scale.y = 1 + 0.312 * a * rate
      frost.position.y = -0.07 * a
    },
  )
}

// Rare-earth displays alternate between elemental specimens and specific
// applications. The latter are labelled at both the title and caption level.
function lanthanum() {
  const root = group(),
    turnings = textureMetal(metal(0xd2cdc4, 0.281, 0.927, { side: T.DoubleSide }), 0.003, 0.64, 2, 0.29)
  const patinated = surface(metal(0x696966, 0.62, 0.45), 'lathe', 0.82)
  const fresh = surface(metal(0xd4d4ca, 0.29, 0.96), 'lathe', 0.9)
  lathe(root, patinated, [
    [0, -0.81],
    [0.72, -0.81],
    [0.78, -0.76],
    [0.78, 0.1],
    [0.74, 0.12],
    [0, 0.12],
  ])
  disc(root, fresh, 0.744, 0.018, 0, 0.127, 0)
  for (let i = 0; i < 7; i++) {
    const geo = new T.PlaneGeometry(0.18, 1, 8, 142),
      p = geo.attributes.position
    const a = i * 2.4,
      slope = 0.176 + 0.047 * i
    for (let j = 0; j < p.count; j++) {
      const u = p.getX(j),
        v = p.getY(j) + 0.5
      const f = v * (1.52 + sin(a) * 0.44) * tau,
        radius = 0.241 + 0.043 * cos(a) + 0.017 * sin(6 * f) + 0.012 * cos(f * 13 + u * 4)
      p.setXYZ(
        j,
        0.4 * cos(a) + (radius + u * 0.48) * cos(f) + v * 0.42 * cos(a),
        0.135 +
          slope * 0.45 * f +
          0.89 * u +
          0.04 * sin(f) +
          0.046 * sin(2 * f) +
          0.003 * sin(121 * f) * smooth(abs(u), 0.044, 0.075),
        0.4 * sin(a) + (radius + u * 0.48) * sin(f) + v * 0.42 * sin(a),
      )
    }
    geo.computeVertexNormals()
    put(root, geo, turnings)
  }
  root.rotation.set(0.47, 0.33, -0.27)
  return recipe(
    root,
    '镧的车削切屑',
    '镧较软，车削时会卷起薄屑。新切面是银白色，暴露在空气里很快失去明亮的金属光泽。',
    '暴露空气',
    (t, a) => {
      tint(turnings, 0xe0e1df, 0x63605a, a)
      tint(fresh, 0xd4d4ca, 0x726b62, a)
      turnings.roughness = 0.25 + a * 0.47
      fresh.roughness = 0.29 + a * 0.39
    },
  )
}
function cerium() {
  const root = group(),
    wheel = group(root, 0, 0.59, 0),
    r = rnd(5904)
  const bone = surface(metal(0x74747a, 0.28), 'rock', 0.67)
  const rim = mineralMetal(0x9b978a, 0.269, 0.927, 0.004, 0.774, 1, 0.214)
  const rod = mineralMetal(0x554b43, 0.427, 0.84, 0.016, 1.347, 1, 0.517)
  wheel.rotation.x = PI / 2
  disc(wheel, bone, 0.51, 0.79)
  for (let i = 0; i < 44; i++) {
    const a = (i * tau) / 44
    const ridge = block(wheel, rim, 0.042, 0.77, 0.085, 0.008, 0.51 * cos(a), 0, 0.51 * sin(a))
    ridge.rotation.set(0.13, PI / 2 - a, 0.06, 'YXZ')
  }
  for (const b of [1, -1]) {
    disc(wheel, rim, 0.515, 0.063, 0, b * 0.416, 0)
    disc(wheel, bone, 0.365, 0.071, 0, b * 0.432, 0)
    disc(wheel, metal(0xb0874f), 0.167, 0.121, 0, b * 0.447, 0)
    ring(wheel, bone, 0.156, 0.009, 0, b * 0.507, 0).rotation.x = PI / 2
    disc(wheel, rod, 0.108, 0.013, 0, b * 0.508, 0)
    block(wheel, rim, 0.121, 0.007, 0.015, 0.003, 0, b * 0.514, 0)
    for (let i = 0; i < 7; i++) {
      const a = (tau * i) / 7
      disc(wheel, rod, 0.032, 0.013, 0.277 * cos(a), b * 0.469, 0.277 * sin(a))
    }
  }
  disc(root, rod, 0.202, 1.044, 0, -0.487, 0)
  lathe(root, metal(0xb98f58), [
    [0.202, -1.03],
    [0.286, -1.03],
    [0.303, -1.01],
    [0.303, -0.46],
    [0.291, -0.437],
    [0.202, -0.437],
  ])
  for (let i = 0; i < 5; i++) ring(root, bone, 0.3, 0.012, 0, -0.96 + i * 0.061, 0).rotation.x = PI / 2
  const sparks = [],
    tex = glowTexture(),
    fire = glow(root, tex, 0xff7a1c, 1.47, 0, 0.045, 0.16)
  const sparkle = new T.MeshBasicMaterial({ color: 0xffc04f, toneMapped: false })
  const geo = new T.ConeGeometry(0.009, 0.23, 4)
  for (let i = 0; i < 55; i++) {
    const o = put(root, geo, sparkle)
    o.userData.skipBounds = true
    const g = glow(root, tex, 0xff9b11, 0.15, 0, 0.05, 0)
    sparks.push({ o, g, t0: r(), v: r(1.6, 3.5), angle: r(-1.36, 0.85), d: r(-0.78, 0.84) })
  }
  root.rotation.set(0.24, -0.39, 0.17)
  return recipe(
    root,
    '铈铁合金火石',
    '打火轮刮落含铈合金的微屑。摩擦和快速氧化使细屑炽热，沿轮缘飞出明亮的火花。',
    '转动打火轮',
    (t, a) => {
      wheel.rotation.y = t * a * 6.5
      fire.material.opacity = a * (0.64 + 0.15 * cos(46 * t))
      for (const { o, g, t0, v, angle, d } of sparks) {
        const f = (t * 3 + t0) % 1,
          u = v * f * 0.46
        o.position.set(-u * cos(angle), 0.04 + u * sin(angle) - 0.64 * f * f, 0.1 + d * f)
        o.visible = a > 0.015
        o.scale.setScalar(a * pow(1 - f, 0.74))
        o.quaternion.setFromUnitVectors(new V(0, 1, 0), new V(-cos(angle), sin(angle) - 1.3 * f, d).normalize())
        g.position.copy(o.position)
        g.material.opacity = a * (1 - f)
      }
    },
  )
}
function praseodymium() {
  const root = group()
  const pr = group(root, -0.719, 0, 0.086)
  rawPr(pr)
  pr.scale.setScalar(0.688)
  pr.rotation.set(0.21, 0.62, -0.31)
  const green = glass(0x7ea628, 0.367),
    panes = group(root, 0.44, 0, 0.12)
  green.emissive.set(0x263708)
  const leaves = []
  for (let i = 0; i < 4; i++) {
    const o = block(panes, green, 0.78, 1.55, 0.095, 0.038, 0, 0, -0.117 * i)
    leaves.push(o)
  }
  root.rotation.set(0.23, -0.47, -0.03)
  return recipe(
    root,
    '金属镨与着色玻璃',
    '左侧是银灰色金属镨，右侧是含镨的黄绿色玻璃。合拢玻璃片，让透射光经过更厚的着色层。',
    '叠合玻璃',
    (t, a) => {
      leaves.forEach((o, i) => {
        o.position.x = (i - 1.5) * 0.29 * (1 - a)
        o.rotation.z = (1.5 - i) * 0.21 * (1 - a)
      })
    },
  )
}
function neodymium() {
  const root = group(),
    coat = mineralMetal(0xbcbab0, 0.259, 0.965, 0.0017, 0.416, 1, 0.265)
  const edges = metal(0x464b4e, 0.32)
  const pair = [-1, 1].map((b) => {
    const p = group(root, 0, b * 0.53, 0)
    lathe(p, coat, [
      [0.28, -0.18],
      [0.84, -0.18],
      [0.875, -0.167],
      [0.88, -0.14],
      [0.88, 0.14],
      [0.873, 0.174],
      [0.84, 0.18],
      [0.294, 0.18],
      [0.28, 0.168],
      [0.28, -0.18],
    ])
    ring(p, edges, 0.878, 0.005, 0, b * 0.139, 0).rotation.x = PI / 2
    ring(p, coat, 0.858, 0.006, 0, b * 0.157, 0).rotation.x = PI / 2
    ring(p, edges, 0.281, 0.003, 0, b * 0.118, 0).rotation.x = PI / 2
    return p
  })
  root.rotation.set(0.49, 0.25, -0.58)
  return recipe(
    root,
    '钕铁硼环形磁体',
    '钕与铁、硼形成强永磁材料。亮银色来自防腐镀层。两枚磁环异极相对，靠近时加速吸合。',
    '磁环吸合',
    (t, a) => {
      const gap = 0.181 + 0.46 * (1 - smooth(a, 0.05, 0.94) ** 2)
      pair[0].position.y = -gap
      pair[1].position.y = gap
    },
  )
}

function promethium() {
  const root = group(),
    bottle = silica(0xc4d7da, 0.124),
    water = glass(0xf76191, 0.58)
  water.emissive.set(0x5d1029)
  const profile = [
    [0, -1.4],
    [0.427, -1.4],
    [0.494, -1.358],
    [0.507, -1.301],
    [0.507, 0.522],
    [0.492, 0.583],
    [0.434, 0.669],
    [0.32, 0.726],
    [0.32, 0.79],
    [0.371, 0.79],
    [0.371, 0.867],
    [0.294, 0.874],
    [0.285, 0.691],
    [0.415, 0.589],
    [0.448, 0.52],
    [0.448, -0.822],
    [0.394, -0.878],
    [0.021, -1.296],
    [0, -1.31],
  ]
  const vial = lathe(root, bottle, profile)
  vial.renderOrder = 3
  const liquid = lathe(root, water, [
    [0, -1.289],
    [0.026, -1.278],
    [0.419, -0.836],
    [0.439, -0.817],
    [0.443, -0.721],
    [0.44, -0.689],
    [0.427, -0.706],
    [0.409, -0.727],
    [0.362, -0.733],
    [0.096, -0.733],
    [0, -0.733],
  ])
  liquid.renderOrder = 2
  for (const y of [-1.329, -1.294, -0.829, 0.482, 0.697]) {
    const radius = y < 0.4 ? 0.486 : y < 0.55 ? 0.495 : 0.329
    ring(root, bottle, radius, 0.009, 0, y, 0).rotation.x = PI / 2
  }
  const rim = metal(0xe8cabe, 0.23, 0.84)
  disc(root, rim, 0.404, 0.327, 0, 0.956, 0)
  disc(root, metal(0x222630, 0.59, 0.13), 0.298, 0.06, 0, 1.104, 0)
  for (let i = 0; i < 36; i++) {
    const a = (i * tau) / 36
    const rib = block(root, rim, 0.014, 0.17, 0.023, 0.005, 0.403 * cos(a), 0.972, 0.403 * sin(a))
    rib.rotation.y = PI / 2 - a
  }
  for (const v of [0.815, 1.08]) ring(root, rim, 0.396, 0.015, 0, v, 0).rotation.x = PI / 2
  const mark = metal(0xe6e9ee, 0.48, 0.22)
  for (let i = 0; i < 12; i++) {
    const h = i % 4 === 0 ? 0.216 : 0.1
    block(root, mark, h, 0.014, 0.021, 0.005, 0.09 - h / 2, -0.661 + 0.097 * i, 0.501)
  }
  root.rotation.x = 0.14
  const pos = liquid.geometry.attributes.position,
    src = pos.array.slice()
  return recipe(
    root,
    '钷配合物溶液示意',
    '研究人员曾在溶液中研究钷配合物。这里以粉红色区分微量溶液，颜色和用量均为示意。轻摇样品瓶，可观察弯月面。',
    '轻摇样品瓶',
    (t, a) => {
      const tilt = 0.148 * a * sin(2.17 * t)
      root.rotation.z = tilt
      for (let i = 0; i < pos.count; i++) {
        const y = src[3 * i + 1]
        if (y > -0.821) pos.setY(i, y - Math.tan(tilt) * src[3 * i] + a * 0.009 * cos(4 * t + 7 * src[3 * i]))
      }
      pos.needsUpdate = true
      liquid.geometry.computeVertexNormals()
    },
  )
}
function samarium() {
  const root = group()
  const rewind = samariumCluster(root)
  root.rotation.set(0.19, 0.09, -0.614)
  return recipe(
    root,
    '凝华沉积的钐',
    '钐蒸气在较冷的表面凝华，形成方向相近的银灰色晶束。倒回生长过程，比较较短的底层结晶与伸出的长棱。',
    '回看沉积初期',
    (t, a) => rewind(a),
  )
}
function europium() {
  const root = group(),
    holder = surface(metal(0x666d7c, 0.31, 0.9), 'lathe', 0.57)
  const powderMat = mineralMetal(0xe8deca, 0.843, 0.032, 0.013, 1.168)
  powderMat.toneMapped = false
  const badge = mineralMetal(0x8d8272, 0.44, 0.41, 0.003, 0.637, 1, 0.241)
  lathe(root, holder, [
    [0, -0.1],
    [1.05, -0.1],
    [1.096, -0.05],
    [1.096, 0.09],
    [1.075, 0.121],
    [0.98, 0.121],
    [0.98, 0.08],
    [0, 0.08],
  ])
  disc(root, badge, 0.99, 0.017, 0, 0.078, 0)
  const tex = glowTexture(),
    lights = []
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < (j === 0 ? 12 : 6); i++) {
      const a = ((i + j * 0.5) * tau) / (j === 0 ? 12 : 6),
        r = j === 0 ? 0.74 : 0.366
      const c = group(root, r * cos(a), 0.096, r * sin(a))
      c.rotation.y = -a
      const leaf = block(c, powderMat, 0.366, 0.014, 0.146, 0.006)
      leaf.rotation.y = 0.68
      lights.push(glow(c, tex, 0xff2010, 0.81, 0, 0.072, 0))
    }
  }
  disc(root, powderMat, 0.13, 0.025, 0, 0.09, 0)
  root.rotation.set(1.07, 0.1, -0.24)
  return recipe(
    root,
    '含铕红色荧光涂层',
    '圆盘上的浅色图案涂有含三价铕的荧光材料。紫外线激发后，图案发出鲜明的红光。此处展示铕化合物。',
    '开启紫外灯',
    (t, a) => {
      tint(powderMat, 0xd2c4a8, 0x610303, a)
      tint(badge, 0x746c62, 0x362555, a)
      powderMat.emissive.set(0xf90103)
      powderMat.emissiveIntensity = a * 1.16
      lights.forEach((s) => (s.material.opacity = 0.28 * a))
    },
  )
}
function gadolinium() {
  const root = group()
  const magnet = surface(metal(0xa8a5a7, 0.18, 0.93), 'lathe', 0.64)
  disc(root, magnet, 0.825, 0.47, 0, 0.799, 0)
  ring(root, metal(0x403d40, 0.33), 0.823, 0.007, 0, 0.939, 0).rotation.x = PI / 2
  const sample = group(root, 0, -0.61, 0)
  rawGd(sample)
  sample.scale.setScalar(0.763)
  sample.rotation.set(0, -0.04, 0.031)
  root.rotation.set(0.23, -0.61, 0.13)
  const box = new T.Box3().setFromObject(sample, true)
  return recipe(
    root,
    '钆的磁性转变',
    '金属钆的居里温度接近 20 °C。温度降到转变点以下，铁磁性显著增强，样块可被上方磁体吸起。',
    '冷却钆样块',
    (t, a) => {
      sample.position.y = -0.61 + (0.563 - box.max.y) * smooth(a, 0.16, 0.91) ** 2
    },
  )
}
function terbium() {
  const root = group(),
    glowMat = metal(0xdce2d5, 0.59, 0.04),
    caseMat = silica(0xdce9e4, 0.163)
  const tex = glowTexture(),
    lights = []
  const path = []
  for (let i = 0; i <= 250; i++) {
    const f = i / 250,
      a = f * 6.5 * PI
    path.push(new V(0.67 * cos(a), 1.73 * f - 0.865, 0.67 * sin(a)))
    if (i % 8 === 0)
      lights.push(glow(root, tex, 0x21fd59, 0.91, 0.71 * cos(a), 1.73 * f - 0.865, 0.71 * sin(a)))
  }
  textureMetal(glowMat, 0.00087, 0.368)
  sweep(root, glowMat, path, 0.172, 300)
  sweep(root, caseMat, path, 0.194, 300)
  for (const i of [0, 250]) {
    const ring = group(root, ...path[i].toArray())
    const d = path[i]
      .clone()
      .sub(path[i === 0 ? 1 : 249])
      .normalize()
    ring.quaternion.setFromUnitVectors(new V(0, 1, 0), d)
    disc(ring, mineralMetal(0xa5a398, 0.281, 0.926, 0.003, 0.738, 1), 0.199, 0.205, 0, 0.09, 0)
    for (const y of [0.028, 0.151, 0.177]) disc(ring, metal(0x616461, 0.33), 0.201, 0.006, 0, y, 0)

    disc(ring, metal(0x2a3236, 0.5), 0.168, 0.025, 0, 0.199, 0)
    for (const b of [-1, 1]) disc(ring, metal(0xaf9258), 0.026, 0.141, 0.073 * b, 0.26, 0)
  }
  root.rotation.set(0.32, 0.45, -0.41)
  return recipe(
    root,
    '含铽荧光灯管',
    '螺旋管内壁涂有掺三价铽的荧光粉。激发后可见绿色发光分量，常见白光灯还会混入其他颜色的荧光粉。',
    '激发绿光',
    (t, a) => {
      tint(glowMat, 0xdce2d5, 0x14bd3b, a)
      glowMat.emissive.set(0x03f727)
      glowMat.emissiveIntensity = 1.16 * a
      lights.forEach((s) => (s.material.opacity = 0.38 * a))
    },
  )
}
function dysprosium() {
  const root = group()
  const grow = dysprosiumCrystal(root)
  root.rotation.set(0.19, 0.26, -0.026)
  return recipe(
    root,
    '镝的树枝晶',
    '镝的金属枝晶沿近似平行的方向聚集，末梢处渐渐分开。显现细小分枝，观察晶束间的暗缝。',
    '显现次级分枝',
    (t, a) => grow(a),
  )
}
function holmium() {
  const root = group(),
    pot = textureMetal(
      new T.MeshPhysicalMaterial({
        color: 0xe0d6c2,
        roughness: 0.431,
        clearcoat: 0.53,
        clearcoatRoughness: 0.147,
      }),
      0.001,
      0.23,
    )
  const oxide = mineralMetal(0xe7bf67, 0.931, 0.008, 0.0019, 0.82)
  lathe(root, pot, [
    [0, -0.69],
    [0.66, -0.69],
    [0.7, -0.63],
    [0.72, -0.57],
    [0.94, -0.22],
    [1.03, 0.052],
    [1.038, 0.09],
    [1.02, 0.123],
    [0.97, 0.126],
    [0.944, 0.089],
    [0.863, -0.15],
    [0, -0.2],
  ])
  ring(root, pot, 0.605, 0.041, 0, -0.684, 0).rotation.x = PI / 2
  const heap = group(root, 0, -0.11, 0)
  heap.scale.set(0.88, 0.62, 0.88)
  powder(heap, oxide, 674)
  disc(root, oxide, 0.917, 0.095, 0, -0.096, 0)
  root.rotation.set(0.51, -0.43, 0.17)
  return recipe(
    root,
    '氧化钬的光源变色',
    '氧化钬在日光下显淡黄色。换成某些荧光灯，因照明光谱和选择性吸收的共同作用，粉末可呈粉橙色。',
    '换用荧光灯',
    (t, a) => {
      tint(oxide, 0xe3bd59, 0xf27b84, a)
      tint(pot, 0xddd9c8, 0xc5d1eb, a)
    },
  )
}
function erbium() {
  const root = group(),
    glassFiber = new T.MeshPhysicalMaterial({
      color: 0x97523e,
      roughness: 0.227,
      clearcoat: 0.86,
      clearcoatRoughness: 0.115,
      metalness: 0.21,
    })
  const body = mineralMetal(0x3d4240, 0.308, 0.809, 0.0039, 0.76, 1, 0.211)
  const trim = mineralMetal(0xc2a680, 0.226, 0.973, 0.0011, 0.671)
  lathe(root, body, [
    [0.26, -0.58],
    [0.64, -0.58],
    [0.68, -0.53],
    [0.68, 0.53],
    [0.64, 0.58],
    [0.26, 0.58],
    [0.26, -0.58],
  ])
  for (const b of [1, -1]) {
    lathe(
      root,
      body,
      [
        [0.26, -0.034],
        [0.98, -0.034],
        [1, -0.01],
        [1, 0.023],
        [0.98, 0.043],
        [0.26, 0.043],
        [0.26, -0.034],
      ],
      0,
      b * 0.494,
      0,
    )
    ring(root, trim, 0.977, 0.013, 0, b * 0.537, 0).rotation.x = PI / 2
    ring(root, trim, 0.389, 0.014, 0, b * 0.533, 0).rotation.x = PI / 2
  }
  const line = []
  for (let i = 0; i <= 650; i++) {
    const f = i / 650,
      b = f * tau * 18
    line.push(
      new V(
        (0.721 + 0.007 * sin(3 * b)) * cos(b),
        0.852 * f - 0.425 + 0.003 * sin(b * 1.03),
        (0.721 + 0.004 * cos(b * 1.82)) * sin(b),
      ),
    )
  }
  line.push(new V(0.74, 0.43, 0.52), new V(0.819, 0.46, 1.08), new V(1.12, 0.53, 1.19), new V(1.51, 0.53, 0.95))
  sweep(root, glassFiber, line, 0.023, 670)
  const signal = { value: 0 },
    gain = { value: 0 }
  glassFiber.customProgramCacheKey = () => 'erbium-signal'
  glassFiber.onBeforeCompile = (s) => {
    s.uniforms.erbTime = signal
    s.uniforms.erbGain = gain
    s.vertexShader =
      'varying float axial;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\naxial=uv.x;')
    s.fragmentShader =
      'varying float axial; uniform float erbTime,erbGain;\n' +
      s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      float pulse=pow(max(0.,sin(axial*36.-erbTime*7.)),8.);
      totalEmissiveRadiance+=vec3(1.,.025,.22)*pulse*(.06+(axial+.05)*erbGain*8.);
    `,
      )
  }
  root.rotation.set(0.55, 0.83, -0.34)
  const ray = glow(root, glowTexture(), 0xff145d, 0.46, 1.51, 0.53, 0.95)
  return recipe(
    root,
    '掺铒光纤线轴',
    '掺铒玻璃纤芯能在泵浦光作用下放大约 1.55 微米的通信信号。红色光脉冲是伪彩示意，近红外光肉眼不可见。',
    '开启光放大',
    (t, a) => {
      signal.value = t
      gain.value = a
      ray.material.opacity = a * pow(Math.max(0, sin(36 - 7 * t)), 3)
    },
  )
}
function thulium() {
  const root = group(),
    m = glass(0x739fa9, 0.362)
  const base = mineralMetal(0x9c917f, 0.218, 0.973, 0.0024, 0.45, 1)
  const side = metal(0x2e414a, 0.28, 0.73)
  const path = group(root)
  block(root, m, 0.68, 2.22, 0.58, 0.026)
  const bevel = silica(0xcee6ed, 0.091)
  for (let b of [-1, 1])
    for (let j of [-1, 1]) {
      block(root, bevel, 0.017, 2.033, 0.014, 0.006, 0.32 * b, 0, 0.271 * j)
    }
  block(root, bevel, 0.612, 2.05, 0.521, 0.018)
  for (const b of [1, -1]) {
    const cap = group(root, 0, b * 1.084, 0)
    for (const s of [1, -1]) {
      block(cap, base, 0.85, 0.16, 0.072, 0.011, 0, 0, s * 0.329)
      block(cap, side, 0.074, 0.24, 0.594, 0.011, s * 0.378, 0, 0)
      for (const u of [1, -1]) disc(cap, base, 0.039, 0.028, u * 0.374, b * 0.12, s * 0.19)
    }
  }
  const tex = glowTexture(),
    lights = []
  const inner = metal(0x3f7aff, 0.15, 0.07, { transparent: true, opacity: 0, depthWrite: false })
  inner.emissive.set(0x1752ff)
  disc(path, inner, 0.038, 2.17)
  for (let i = 0; i < 14; i++) lights.push(glow(path, tex, 0x2460fe, 0.83, 0, (i - 6.5) * 0.15, 0.194))
  root.rotation.set(0.43, 0.49, -0.85)
  return recipe(
    root,
    '铥镱共掺晶体',
    '含铥、镱离子的钨酸钇钾晶体，经近红外光激发后可产生蓝色上转换发光。晶体内的光路经放大。',
    '激发蓝光',
    (t, a) => {
      inner.opacity = a
      inner.emissiveIntensity = 3.41 * a
      m.emissive.set(0x123cea)
      m.emissiveIntensity = 0.45 * a
      lights.forEach((o, i) => (o.material.opacity = 0.57 * a * (1 - 0.037 * i)))
    },
  )
}
function ytterbium() {
  const root = group()
  const open = rawYb(root)
  return recipe(
    root,
    '镱块的切面',
    '镱是银白色软金属。切削面较平整，朝上的部分保留不规则的棱和凹孔。分开上层碎块便于观察内部。',
    '展开切块',
    (t, a) => open(a),
  )
}
function lutetium() {
  const root = group(),
    base = surface(metal(0x34393c, 0.33, 0.52), 'rock', 0.29)
  const r = rnd(711),
    tex = glowTexture(),
    crystals = []
  block(root, base, 1.82, 0.13, 1.82, 0.04, 0, -0.716, 0)
  const film = silica(0xb3d5d7, 0.186),
    foil = mineralMetal(0x838886, 0.303, 0.81, 0.0018, 0.47, 2)
  const slots = metal(0x474445, 0.424)
  for (let j = 0; j < 6; j++)
    for (let i = 0; i < 6; i++) {
      block(root, slots, 0.234, 0.048, 0.243, 0.006, (i - 2.5) * 0.289, -0.785, (j - 2.5) * 0.289)
    }

  for (let j = 0; j < 6; j++)
    for (let i = 0; i < 6; i++) {
      const m = glass(0xbabdb5, 0.226)
      m.emissive.set(0x367aff)
      const pos = group(root, (i - 2.5) * 0.285, 0, (j - 2.5) * 0.285)
      block(pos, m, 0.273, 1.29, 0.273, 0.012)
      block(pos, film, 0.267, 0.012, 0.267, 0.004, 0, 0.633, 0)
      for (const b of [-1, 1]) block(pos, foil, 0.008, 1.239, 0.264, 0.002, 0.137 * b, -0.021, 0)
      block(pos, metal(0xbdb8ac, 0.27, 0.83), 0.27, 0.052, 0.27, 0.005, 0, -0.647, 0)
      const s = glow(pos, tex, 0x54acff, 0.95, 0, 0.701, 0)
      crystals.push({ m, s, birth: r(0, 7), speed: r(0.59, 1.64) })
    }
  root.rotation.set(0.54, -0.61, 0.121)
  return recipe(
    root,
    '含镥闪烁晶体阵列',
    '正电子发射断层成像仪可用含镥的 LYSO 晶体把伽马射线转换为光脉冲。此处将蓝色闪光放慢、放亮。',
    '模拟探测',
    (t, a) => {
      for (const { m, s, birth, speed } of crystals) {
        const v = (birth + speed * t) % 2.57
        const f = a * Math.exp(-v * 7) * smooth(v, 0, 0.03)
        m.emissiveIntensity = 2.56 * f
        s.material.opacity = f
      }
    },
  )
}

function polonium() {
  const root = group(),
    discMat = surface(metal(0xb3b4b5, 0.23, 0.96), 'lathe', 0.68)
  const source = mineralMetal(0x675b4f, 0.39, 0.72, 0.0053, 0.819, 0, 0.61)
  const edge = mineralMetal(0x665543, 0.338, 0.838, 0.0014, 0.71, 1)
  lathe(root, discMat, [
    [0, -0.141],
    [0.94, -0.141],
    [0.994, -0.109],
    [1, 0.104],
    [0.95, 0.15],
    [0.35, 0.15],
    [0.323, 0.128],
    [0, 0.128],
  ])
  disc(root, source, 0.336, 0.008, 0, 0.132, 0)
  for (const b of [0.386, 0.873, 0.896]) ring(root, edge, b, 0.005, 0, 0.151, 0).rotation.x = PI / 2
  for (let i = 0; i < 22; i++) {
    const a = (tau * i) / 22
    block(
      root,
      edge,
      i % 2 ? 0.032 : 0.063,
      0.002,
      0.004,
      0.001,
      0.917 * cos(a),
      0.152,
      0.917 * sin(a),
    ).rotation.y = -a
  }
  const r = rnd(842),
    trails = []
  for (let i = 0; i < 16; i++) {
    const path = [],
      a = r(0, tau),
      u = r(0.36, 1.17)
    for (let j = 0; j < 8; j++) {
      const f = j / 7
      path.push(
        new V(
          f * cos(a) * u + r(-0.004, 0.004),
          f * sqrt(1.8 - u * u) + r(-0.007, 0.007),
          f * sin(a) * u + r(-0.01, 0.01),
        ),
      )
    }
    const fog = new T.MeshBasicMaterial({
      color: 0xefefdc,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
    const tube = sweep(root, fog, path, r(0.006, 0.012), 16)
    tube.userData.skipBounds = true
    tube.position.set(r(-0.18, 0.18), 0.136, r(-0.18, 0.18))
    trails.push([tube, r(0, 4)])
  }
  root.rotation.set(0.89, -0.26, -0.32)
  return recipe(
    root,
    '钋薄膜源片示意',
    '钋可以薄膜形式附在不锈钢圆片上。切到云室视图，短粗白线代表凝结的雾滴。辐射本身不可见，径迹未按比例。',
    '切换云室视图',
    (t, a) => {
      root.rotation.x = 0.89 - 0.49 * a
      root.position.y = -0.35 * a
      root.scale.setScalar(1 - 0.21 * a)
      for (const [o, start] of trails) {
        const f = (t + start) % 1.9
        o.visible = a > 0.01
        o.material.opacity = a * 0.77 * Math.exp(-f * 2.4)
        o.scale.setScalar(0.001 + smooth(f, 0, 0.065) * a)
      }
    },
  )
}
function radium() {
  const root = group(),
    dial = group(root),
    body = mineralMetal(0xa68248, 0.327, 0.876, 0.0034, 0.796, 0, 0.655)
  const enamel = surface(metal(0x302d29, 0.54, 0.22), 'rock', 0.29)
  const paint = mineralMetal(0xd7bd6f, 0.782, 0.067, 0.013, 0.913),
    ink = metal(0xb39c69, 0.34)
  lathe(dial, body, [
    [0, -0.16],
    [1.01, -0.16],
    [1.07, -0.11],
    [1.08, 0.08],
    [1.056, 0.124],
    [1.011, 0.142],
    [0.98, 0.13],
    [0.979, 0.04],
    [0, 0.039],
  ])
  disc(dial, enamel, 0.981, 0.045, 0, 0.065, 0)
  ring(dial, ink, 0.911, 0.007, 0, 0.091, 0).rotation.x = PI / 2
  ring(dial, ink, 0.661, 0.004, 0, 0.093, 0).rotation.x = PI / 2
  const tex = glowTexture(),
    flares = []
  for (let i = 0; i < 60; i++) {
    const a = (i * tau) / 60
    const tick = group(dial, 0.939 * sin(a), 0.099, -0.939 * cos(a))
    tick.rotation.y = -a
    block(tick, ink, i % 5 ? 0.009 : 0.022, 0.011, 0.042, 0.002)
    if (i % 5 === 0) {
      if (i === 0) {
        for (const b of [-1, 1]) block(tick, paint, 0.045, 0.02, 0.181, 0.008, b * 0.04, 0, 0.155)
      } else {
        block(tick, paint, i % 15 ? 0.052 : 0.082, 0.022, 0.182, 0.011, 0, 0, 0.155)
      }
      flares.push(glow(tick, tex, 0xbbeb64, 0.44, 0, 0.068, 0.155))
    }
  }
  const arm = (a, len, w, y) => {
    const hand = group(dial, 0, y, 0)
    hand.rotation.y = -a
    block(hand, body, w, 0.024, len + 0.113, 0.01, 0, 0, -len * 0.5 + 0.035)
    block(hand, paint, w * 0.62, 0.013, len - 0.168, 0.005, 0, 0.014, -len * 0.5 - 0.044)
    return hand
  }
  arm(-1.06, 0.532, 0.088, 0.119)
  arm(1.06, 0.749, 0.066, 0.146)
  disc(dial, body, 0.068, 0.081, 0, 0.145, 0)
  disc(dial, enamel, 0.034, 0.023, 0, 0.184, 0)
  ring(dial, body, 1.018, 0.031, 0, 0.204, 0).rotation.x = PI / 2
  disc(dial, silica(0xe2e3df, 0.066), 1, 0.012, 0, 0.211, 0)
  for (let j = 0; j < 4; j++) {
    const a = (tau * j) / 4 + 0.783
    const x = 0.614 * cos(a),
      z = 0.614 * sin(a)
    disc(dial, ink, 0.026, 0.018, x, 0.092, z)
    block(dial, enamel, 0.036, 0.009, 0.006, 0.002, x, 0.103, z).rotation.y = a
  }
  const crown = group(dial, 1.116, -0.018, 0)
  crown.rotation.z = PI / 2
  disc(crown, body, 0.126, 0.146)
  for (let i = 0; i < 18; i++) {
    const a = (i * tau) / 18
    disc(crown, body, 0.011, 0.139, 0.126 * cos(a), 0, 0.126 * sin(a))
  }
  root.rotation.set(1.24, -0.27, -0.167)
  return recipe(
    root,
    '早期镭夜光表盘',
    '旧式夜光漆用镭盐的辐射激发硫化锌发光。调暗环境可见当年的夜光效果。老化表盘即使不再发光，也可能仍有放射性。',
    '熄灭展灯',
    (t, a) => {
      body.color.set(0xc1934c).multiplyScalar(1 - 0.97 * a)
      enamel.color.set(0x302d29).multiplyScalar(1 - 0.961 * a)
      ink.color.set(0xb39c69).multiplyScalar(1 - 0.984 * a)
      body.roughness = 0.27 + 0.52 * a
      tint(paint, 0xe1ce8f, 0x8fc553, a)
      paint.emissive.set(0x9dde57)
      paint.emissiveIntensity = 1.26 * a
      flares.forEach((f) => (f.material.opacity = 0.35 * a))
    },
  )
}

const catalog = {
  5: boron,
  14: silicon,
  15: phosphorus,
  16: sulfur,
  31: gallium,
  32: germanium,
  33: arsenic,
  34: selenium,
  49: indium,
  50: tin,
  51: antimony,
  52: tellurium,
  53: iodine,
  57: lanthanum,
  58: cerium,
  59: praseodymium,
  60: neodymium,
  61: promethium,
  62: samarium,
  63: europium,
  64: gadolinium,
  65: terbium,
  66: dysprosium,
  67: holmium,
  68: erbium,
  69: thulium,
  70: ytterbium,
  71: lutetium,
  84: polonium,
  88: radium,
}
export function supportsNative(z) {
  return !!raw[z]
}
const raw = {
  ...Object.fromEntries(roughTypes.map((z) => [z, () => fracture(z)])),
  14: () => {
    const m = silicon()
    m.update(0, 1)
    m.root.rotation.set(1.53, 0, 0)
    m.root.children[0].rotation.y = 0
    return { root: m.root, title: '加工后的硅晶圆', exposure: 0.562 }
  },
  15: sealedPowder,
  33: sealedArsenic,
  67: holmiumPair,
  49: indiumCoil,
  50: tinSplash,
  52: telluriumDisc,
  60: neodymiumDrive,
  84: poloniumSliver,
  88: altimeter,
}
export function minerals(z, native = false) {
  const m = native && raw[z] ? raw[z]() : catalog[z]?.()
  if (z === 31) m.fit = 0.886
  if (m)
    m.exposure ??=
      {
        5: 1.22,
        16: 1.061,
        31: 0.73,
        32: 0.893,
        33: 0.69,
        34: 0.755,
        49: 0.791,
        50: 0.8,
        51: 0.761,
        52: 0.83,
        53: 1.062,
        57: 0.778,
        60: 0.82,
        62: 0.899,
        63: 0.818,
        64: 0.688,
        65: 0.738,
        66: 0.727,
        68: 0.852,
        69: 0.814,
        70: 0.728,
        71: 0.732,
        84: 0.816,
      }[z] ?? 0.979
  return m
}
