import { volume as plume } from './energy.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js'
import { diamond } from '../models/diamond.js'

const entry = (title, kind, color, stages, note) => ({
  title,
  kind,
  color,
  stages: stages.split('/'),
  note,
})
export const earlyData = {
  2: entry(
    '氦的光谱指纹',
    '分光',
    '#ffb666',
    '氦管点亮/色光分离/黄线显现',
    '低压氦的辉光经分光后变成分立的谱线。黄线约在 587.6 nm，正是太阳光谱中提示氦存在的那条线。仅画部分可见谱线，间距已放大。',
  ),
  4: entry(
    '十八面镜的焦点',
    '光学',
    '#ffd48a',
    '镜面错位/逐片校准/光束会聚',
    '轻而刚硬的铍支撑着韦布望远镜的镀金分镜。转动十八片镜面，散开的星光逐渐会聚。这里只示意主镜，光路和角度经过放大。',
  ),
  5: entry(
    '硼的翠绿焰光',
    '焰色',
    '#57ff9a',
    '蓝焰初现/翠焰铺开/焰色渐退',
    '含硼物质在火焰中形成的激发态分子会发出鲜明的绿色光。蓝色来自底层火焰，外层的翠绿则显出含硼发光物种的贡献。',
  ),
  6: entry(
    '钻石的火彩',
    '光学',
    '#91e7ff',
    '白光入射/内反射/色散扇展开',
    '不同波长的光在金刚石里的折射率略有差别。切面间的多次反射让光重新射出，形成火彩。外部彩色光路刻意放大了色散角。',
  ),
  7: entry(
    '液氮里的玫瑰',
    '低温',
    '#a0ecff',
    '花朵降温/霜雾翻涌/冻瓣碎裂',
    '液氮使花瓣迅速冷却，组织里的水结冰，柔韧的花瓣变得脆弱。白雾来自空气中凝结的水滴。末段表现冻结花瓣受到撞击时的碎裂。',
  ),
  9: entry(
    '萤石的冷光',
    '荧光',
    '#9696ff',
    '自然光/紫外激发/移去紫外光',
    '萤石的主要成分是氟化钙。部分晶体中的稀土杂质与缺陷能使它在紫外照射下发出蓝紫光。紫色光束只标出紫外光的路径。',
  ),
  10: entry(
    '霓虹等离子球',
    '放电',
    '#ff6487',
    '电极起辉/辉光分枝/放电汇聚',
    '低压混合稀有气体中的电流会集中成游动的发光细丝。氖贡献橙红色，其他气体也参与发光。外部电场改变时，细丝向一处汇聚。',
  ),
  13: entry(
    '汤姆孙跳环',
    '电磁',
    '#69daff',
    '铝环静置/感应电流/铝环跃起',
    '变化的磁场在闭合铝环内感应出电流。铝环与线圈之间的磁力将它向上推，离开线圈后又落下。蓝色流光标记感应电流。',
  ),
  14: entry(
    '熔池中的单晶',
    '结晶',
    '#ff9d48',
    '熔硅映光/晶肩长大/晶棒拉升',
    '直拉法让硅在籽晶下方逐层凝固。旋转中的晶肩逐渐过渡为等径晶棒，明亮的接缝是熔体弯月面。生长时间经过压缩。',
  ),
  15: entry(
    '白磷的幽光',
    '冷光',
    '#9fffa5',
    '蜡状白磷/暗处氧化/光雾消散',
    '白磷缓慢氧化能产生微弱的化学发光，暗处才容易看见。演示放大了亮度，淡色烟雾表示氧化产物。这里展示的同素异形体与红磷不同。',
  ),
  17: entry(
    '石蕊的两次变色',
    '漂白',
    '#dcea7b',
    '湿润蓝纸/酸性显红/褪为白色',
    '含氯气氛中的湿润蓝色石蕊试纸先因酸性而变红，随后色素被氧化而褪色。上端保留紫蓝色。模型放慢了红色过渡，参考片中这一步很难辨清。',
  ),
  18: entry(
    '氩离子激光',
    '激光',
    '#54eaff',
    '气体放电/腔内增益/蓝绿分束',
    '氩离子激光器能在多个波长上发光。光束通过分光元件后可分出约 488 nm 的蓝线和 514.5 nm 的绿线。光路可见度与夹角已增强。',
  ),
  21: entry(
    '钪灯的白色弧光',
    '弧光',
    '#fff1b3',
    '放电启动/灯弧升温/白光稳定',
    '含碘化钪和碘化钠的金属卤化物灯升温时，越来越多的发光物种进入电弧。密集的谱线共同形成明亮白光，曾用于大型场地照明。',
  ),
  23: entry(
    '钒的四色阶梯',
    '氧化还原',
    '#bc90ff',
    '五价黄/四价蓝与三价绿/二价紫',
    '钒在不同氧化态下会形成颜色各异的水合物种。从五价到二价，依次观察黄、蓝、绿、紫。颜色还受溶液酸度和配体影响。',
  ),
  24: entry(
    '橙黄之间的平衡',
    '化学平衡',
    '#ff993c',
    '铬酸根黄/重铬酸根橙/黄色恢复',
    '六价铬的含氧阴离子之间存在平衡。酸度改变可以让黄色与橙色反复转换，这里铬的氧化态始终没有改变。',
  ),
  25: entry(
    '化学变色龙',
    '氧化还原',
    '#c38aff',
    '高锰酸根紫/锰酸根绿/棕色沉降',
    '高锰酸根的紫色逐渐让位于锰酸根的绿色，随后出现细小的二氧化锰棕色颗粒。过渡时不同颜色相互叠加，短暂呈现蓝色。',
  ),
  27: entry(
    '湿度显影',
    '水合',
    '#ff90bf',
    '蓝色纸面/粉红水印/干燥复蓝',
    '氯化钴指示纸吸湿后，从蓝色变为粉红色。周围水分改变了钴离子的配位环境。粉红叶脉标出先接触水分的区域，干燥时逐渐褪去。',
  ),
  28: entry(
    '镍的居里摆',
    '磁性',
    '#ffa165',
    '磁铁吸引/受热脱离/冷却回摆',
    '镍在居里温度附近失去自发磁化，原本被磁铁吸引的摆片脱开。冷却后铁磁性恢复，摆片重新靠近。暖色光只表示加热位置。',
  ),
  30: entry(
    '锌的金属森林',
    '电沉积',
    '#b2f8ff',
    '晶核初生/主枝伸展/侧枝凝霜',
    '锌离子在电极上得到电子形成金属。晶体尖端优先生长，随后出现分枝，像浸在溶液里的银色蕨叶。时间和微小结构经过放大。',
  ),
  31: entry(
    '消失的镓匙',
    '相变',
    '#d4ebff',
    '银亮固体/匙面熔化/液滴汇合',
    '镓在约 29.76 °C 熔化。匙面先失去原来的轮廓，随后金属液滴落下并汇合。模型简化了表面氧化皮对液滴形状的影响。',
  ),
  32: entry(
    '锗窗后的热像',
    '红外',
    '#ff8158',
    '可见光遮挡/波段切换/热像显现',
    '锗对可见光不透明，却能透过部分红外线。模拟热像仪接收穿过锗窗的辐射，暖色表示较热区域。颜色经过映射，肉眼看不到这幅热像。',
  ),
  33: entry(
    '雄黄的光致转变',
    '光化学',
    '#ff7938',
    '橙红晶体/受光转变/黄色表层',
    '含砷矿物雄黄在光照下可转变为黄色副雄黄。两者具有相同的化学式 As₄S₄，但结构不同。此处主要呈现表层转变，时间已压缩。',
  ),
  34: entry(
    '硒的光电响应',
    '光电',
    '#62f1db',
    '暗态读数/光斑扫过/电流回落',
    '硒吸收光后可以产生更多可移动的载流子。外加电压保持不变时，照亮区域扩大，电流随之增强。表针只显示相对变化。',
  ),
  35: entry(
    '溴蒸气的扩散',
    '扩散',
    '#f77737',
    '上下分层/边界模糊/浓度趋匀',
    '红棕色的溴蒸气逐渐向上方空气扩散，清晰的交界面慢慢消失。下方颜色同时变浅。这里表现的是密闭气体间的扩散，时间已压缩。',
  ),
  36: entry(
    '氪光定义一米',
    '干涉',
    '#ff9a4d',
    '橙红谱线/分束重合/条纹移动',
    '1960 至 1983 年间，米由氪-86 的一条橙红谱线定义。两束光的光程差改变时，明暗条纹移动，研究者能据此测量长度。条纹已放大。',
  ),
}

const { sin, cos, sqrt, exp, pow, abs, PI } = Math,
  tau = PI * 2
const v = (...a) => new T.Vector3(...a)
const s = (p, a, b) => T.MathUtils.smoothstep(p, a, b)
const mix = (a, b, f) => a + (b - a) * f
const pulse = (p, a, b, c, d) => s(p, a, b) * (1 - s(p, c, d))
const rng = (seed) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const col = (c) => new T.Color(c)
function put(g, o, x = 0, y = 0, z = 0) {
  o.position.set(x, y, z)
  g?.add(o)
  return o
}
const group = (g, ...a) => put(g, new T.Group(), ...a)
const mesh = (g, geo, m, ...a) => put(g, new T.Mesh(geo, m), ...a)
const metal = (color = 0xc4d4e0, roughness = 0.22, metalness = 0.94, opts = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, ...opts })
const lamp = (color, opacity = 1) =>
  new T.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    toneMapped: false,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
const solid = (c) => new T.MeshBasicMaterial({ color: c, toneMapped: false })
const cyl = (g, m, r, h, x = 0, y = 0, z = 0, rt = r, n = 72) =>
  mesh(g, new T.CylinderGeometry(rt, r, h, n), m, x, y, z)
const block = (g, m, w, h, d, x = 0, y = 0, z = 0, r = 0.016) =>
  mesh(g, new RoundedBoxGeometry(w, h, d, 2, r), m, x, y, z)
const ball = (g, m, r, ...a) => mesh(g, new T.SphereGeometry(r, 32, 24), m, ...a)
const ring = (g, m, r, w, ...a) => mesh(g, new T.TorusGeometry(r, w, 10, 80), m, ...a)
function hoop(...a) {
  const o = ring(...a)
  o.rotation.x = PI / 2
  return o
}
const lathe = (g, m, pts, ...a) =>
  mesh(
    g,
    new T.LatheGeometry(
      pts.map((p) => new T.Vector2(...p)),
      96,
    ),
    m,
    ...a,
  )
const curve = (g, m, pts, r, n = 128) =>
  mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => v(...p))), n, r, 8), m)
function line(g, m, a, b, r) {
  const A = v(...a),
    B = v(...b),
    p = cyl(g, m, r, A.distanceTo(B), ...A.lerp(B, 0.5).toArray(), r, 12)
  p.quaternion.setFromUnitVectors(v(0, 1, 0), B.sub(A).normalize())
  return p
}
const gen = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n, i))
function kit(z) {
  const root = group(),
    rand = rng(310 + z)
  const silver = metal(),
    gold = metal(0xf8b457, 0.24),
    dark = metal(0x343a49, 0.29, 0.79),
    black = metal(0x1a202b, 0.51, 0.34),
    brass = metal(0xd27738, 0.285),
    ceramic = metal(0xfff3d4, 0.26, 0.11)
  const glowMap = radial(),
    starMap = radial(true)
  function glow(g, c, w, x = 0, y = 0, z = 0, a = 0.8, h = w, star = false) {
    const sm = new T.SpriteMaterial({
      map: star ? starMap : glowMap,
      color: c,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      opacity: a,
    })
    const o = put(g, new T.Sprite(sm), x, y, z)
    o.scale.set(w, h, 1)
    o.renderOrder = 9
    return o
  }
  function ray(g, c, a, b, r = 0.008) {
    const m = lamp(c),
      h = lamp(c, 0.085),
      outer = lamp(c, 0.025),
      rays = [line(g, m, a, b, r), line(g, h, a, b, r * 3.8), line(g, outer, a, b, r * 8)]
    rays.forEach((o) => (o.renderOrder = 5))
    return (x) => {
      m.opacity = x
      h.opacity = x * 0.085
      outer.opacity = x * 0.025
    }
  }
  function finish(f) {
    f(0)
    return {
      root,
      seek: f,
      dispose() {
        glowMap.dispose()
        starMap.dispose()
      },
    }
  }
  return { root, z, glow, rand, ray, silver, gold, dark, black, brass, ceramic, finish }
}
function radial(star = false) {
  const n = 128,
    bytes = new Uint8Array(n * n * 4)
  for (let i = 0; i < n * n; i++) {
    const x = abs((((i % n) + 0.5) * 2) / n - 1),
      y = abs(((Math.floor(i / n) + 0.5) * 2) / n - 1),
      r = sqrt(x * x + y * y)
    const alpha = star
      ? exp(-r * 24) + 0.7 * exp(-x * 120 - y * 4) + 0.7 * exp(-y * 120 - x * 4)
      : 0.62 * exp(-r * r * 7) + 0.38 * exp(-r * r * 56)
    bytes.set([255, 255, 255, Math.min(255, Math.round(alpha * 255))], i * 4)
  }
  const tex = new T.DataTexture(bytes, n, n)
  tex.minFilter = T.LinearFilter
  tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}
function glass(c = 0xc8eaff, opacity = 0.125) {
  return new T.MeshPhysicalMaterial({
    color: c,
    metalness: 0.085,
    roughness: 0.058,
    specularIntensity: 1,
    clearcoat: 1,
    ior: 1.46,
    transparent: true,
    opacity,
    depthWrite: false,
    side: T.DoubleSide,
    envMapIntensity: 1.45,
  })
}
const glslNoise = `
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float noise(vec3 p){
 vec3 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);vec2 t=vec2(0.,1.);
 return mix(mix(mix(hash(i),hash(i+t.yxx),f.x),mix(hash(i+t.xyx),hash(i+t.yyx),f.x),f.y),
 mix(mix(hash(i+t.xxy),hash(i+t.yxy),f.x),mix(hash(i+t.xyy),hash(i+t.yyy),f.x),f.y),f.z);
}
float fbm(vec3 p){
 float a=noise(p)*.54+.27*noise(p*2.07+8.)+.14*noise(p*4.1)+.05*noise(p*8.5-2.);
 return a;
}
`
function shader(fragment, uniforms = {}, additive = false, transparent = true) {
  return new T.ShaderMaterial({
    uniforms: Object.fromEntries(Object.entries({ p: 0, ...uniforms }).map(([k, value]) => [k, { value }])),
    vertexShader: `varying vec3 P,N,E; varying vec2 U;
   void main(){vec4 pos=modelViewMatrix*vec4(position,1.); P=position;U=uv;N=normalMatrix*normal;E=-pos.xyz;gl_Position=projectionMatrix*pos;}`,
    fragmentShader: `varying vec3 P,N,E; varying vec2 U;uniform float p;
  ${glslNoise}
  ${fragment}
  void main(){
    vec3 n=normalize(N),v=normalize(E);
    float rim=1.-abs(dot(n,v));
    gl_FragColor=paint(n,v,rim);
    #include <colorspace_fragment>
  }`,
    side: T.DoubleSide,
    depthWrite: !transparent,
    transparent,
    toneMapped: false,
    blending: additive ? T.AdditiveBlending : T.NormalBlending,
  })
}
// A thin Fresnel edge glints even where the wall is almost transparent.
function edge(c = 0xd7f5ff, k = 1) {
  return shader(
    `uniform vec3 tone;uniform float level;uniform sampler2D labMap;
 vec4 paint(vec3 n,vec3 v,float rim){
  vec3 r=reflect(-v,n); float distortion=(noise(P*vec3(46.,7.,46.))-.5)*.0037;
  float band=abs(r.x+.5*r.z-.14+distortion);
  float roll=exp(-51.*abs(r.x-.518*r.z+.24+distortion));
  float box=exp(-7.9*abs(r.x-.53*r.z+.24))*(.56+.44*cos(5.*r.y));
  float ghost=exp(-210.*abs(r.x+.48*r.z-.086+distortion));
  float light=pow(rim,3.)*.5+.24*exp(-band*46.)+.11*pow(r.y*r.y,11.);
  light=.635*light+.09*roll+.042*box+.086*ghost;
  vec3 d=normalize(r+vec3(distortion*2.,noise(P*24.)*.003,.0));
  vec2 uv=vec2(atan(d.z,d.x)/6.283185+.75,asin(clamp(d.y,-1.,1.))/3.14159+.5);
  vec3 lab=textureLod(labMap,uv,1.3).rgb;
  float spec=(.027+.18*pow(rim,3.))*dot(lab,vec3(.25,.66,.09));
  float reflectance=min(.78,spec/(.69+spec));
  return vec4(mix(tone,vec3(.93,.761,.633),.19*roll),level*(light*.626+reflectance));
 }`,
    { tone: col(c), level: k, labMap: null },
    true,
  )
}
function vessel(k, r, h, y, marks = true, reflection = 1) {
  const { root: g, silver, glow } = k
  lathe(
    g,
    edge(0xd7f5ff, reflection),
    [
      [0, -h / 2],
      [r * 0.92, -h / 2],
      [r * 0.98, -h / 2 + 0.02],
      [r, -h / 2 + 0.06],
      [r, h / 2],
      [r * 1.02, h / 2 + 0.02],
      [r - 0.01, h / 2 + 0.018],
      [r - 0.015, h / 2 - 0.02],
      [r - 0.015, -h / 2 + 0.07],
      [r * 0.92, -h / 2 + 0.05],
      [0, -h / 2 + 0.05],
    ],
    0,
    y,
  ).renderOrder = 3
  for (const side of [-1, 1]) hoop(g, glass(0xe3ffff, 0.46), r, 0.018, 0, y + (side * h) / 2)
  if (marks)
    for (let i = 0; i < 19; i++) {
      const b = y - h * 0.35 + i * h * 0.04
      const arc = mesh(
        g,
        new T.TorusGeometry(r + 0.004, 0.0025, 5, 16, i % 3 === 0 ? 0.36 : 0.17),
        lamp(0xd5efff, 0.68),
        0,
        b,
      )
      arc.rotation.set(PI / 2, 0, 0.73)
    }
}
function bench(k, y, r) {
  const { root: g, silver, gold, dark, black } = k
  cyl(g, dark, r, 0.115, 0, y - 0.061)
  cyl(g, black, r * 0.925, 0.025, 0, y - 0.005)
  hoop(g, silver, r, 0.012, 0, y - 0.032)
  hoop(g, gold, r, 0.007, 0, y - 0.097)
}

// An optical bench with a ruled slit, dispersive prism, and calibrated exit lines.
function spectrum(k) {
  const { root: g, z, silver, gold, black, dark, ray, glow, finish } = k,
    he = z === 2
  const t = group(g, -1, 0.0)
  const h = he ? 0.785 : 0.79
  const lines = he
    ? [
        [0.91, 0x985aff],
        [0.73, 0x7c79ff],
        [0.56, 0x4e89ff],
        [0.15, 0x42f1d3],
        [-0.44, 0xffc247],
        [-0.73, 0xff4525],
        [-0.92, 0xd72420],
      ]
    : [
        [0.42, 0x09caff],
        [-0.48, 0x39ff8d],
      ]
  const c = he ? 0xffb980 : 0x18d7fc
  const m = lamp(c)
  cyl(t, glass(0xe7f8ff, 0.33), 0.107, h).rotation.z = PI / 2
  cyl(t, m, 0.059, h).rotation.z = PI / 2
  for (let i of [-1, 1]) {
    const a = group(t, (i * h) / 2)
    a.rotation.z = PI / 2
    cyl(a, dark, 0.145, 0.145)
    hoop(a, gold, 0.147, 0.01, 0, 0.038)
    hoop(a, silver, 0.147, 0.01, 0, -0.033)
    cyl(a, black, 0.102, 0.226)
  }
  for (let i = 0; i < 6; i++)
    cyl(t, he ? glass(0xffd6be, 0.204) : silver, he ? 0.119 : 0.188, 0.024, -0.23 + i * 0.094).rotation.z =
      PI / 2
  const startGlow = glow(g, c, 1.46, -1, 0.0, 0.082, 1, 0.79)
  const prism = cyl(g, glass(0x8de5ff, 0.37), 0.45, 0.88, 0, 0, 0, 0.45, 3)
  prism.rotation.set(PI / 2, 0.43, 0.36, 'XYZ')
  const corners = new T.LineSegments(
    new T.EdgesGeometry(prism.geometry),
    new T.LineBasicMaterial({ color: 0xafffff, transparent: true, opacity: 0.58 }),
  )
  prism.add(corners)
  const face = glow(g, c, 0.75, 0, 0, 0.31, 0.32)
  const beam = ray(g, c, [-0.53, 0, 0], [0.086, 0.012, 0], 0.009)
  const rays = lines.map(([y, color], i) => {
    const beam = ray(g, color, [0.035, 0.012, 0.01], [1.25, y, 0.11], he ? 0.005 : 0.012)
    const x = glow(g, color, 0.43, 1.25, y, 0.136, 0.45, 0.32)
    const strength = he ? [0.47, 0.32, 0.62, 0.81, 1, 0.75, 0.39][i] : [0.81, 1][i]
    const target = lamp(color)
    block(g, target, 0.079, he ? 0.009 : 0.019, 0.006, 1.293, y, 0.174, 0.002)
    const line = glow(g, color, 0.21, 1.284, y, 0.178, 1, 0.17, true)
    const r = glow(g, color, 0.34, 0.18, y * 0.13, 0.01, 0.19)
    return (p) => {
      const f = s(p, 0.221 + i * 0.016, 0.468 + i * 0.016) * (0.961 + 0.038 * sin(p * 167 + i)) * strength
      beam(f * (he ? 0.54 : 0.61))
      target.opacity = f * 1.5
      x.material.opacity = f * (he ? 0.73 : 0.88)
      line.material.opacity = f * 1.61
      r.material.opacity = f * 0.62
    }
  })
  block(g, dark, 0.15, 2.22, 0.32, 1.34, 0, 0, 0.044)
  block(g, black, 0.018, 2.12, 0.29, 1.255, 0.0, 0.02)
  for (let i = 0; i < 39; i++)
    block(g, silver, i % 5 === 0 ? 0.065 : 0.025, 0.003, 0.006, 1.307, -0.975 + i * 0.051, 0.164, 0)
  g.rotation.set(0.17, -0.24, 0.012)
  return finish((p) => {
    const on = 0.13 + 0.87 * s(p, 0.015, 0.249)
    m.opacity = 1.65 * on
    startGlow.material.opacity = 0.85 * on
    beam(1.1 * s(p, 0.1, 0.29))
    face.material.opacity = 0.8 * s(p, 0.16, 0.38)
    rays.forEach((f) => f(p))
    prism.rotation.y = 0.43 + 0.23 * (1 - s(p, 0.04, 0.4))
  })
}

function mirror(k) {
  const { root: g, silver, gold, black, dark, rand, ray, glow, finish } = k
  const frame = group(g, 0, -0.26, 0)
  frame.rotation.x = 0.79
  const targets = [],
    normal = v(0, 1, 0),
    focus = v(0, 1.39, 0)
  for (let a = -2; a <= 2; a++)
    for (let b = -2; b <= 2; b++) {
      if (Math.abs(a + b) > 2 || (!a && !b)) continue
      const o = group(frame, a * 0.418 + b * 0.209, 0.014 * (a * a + b * b + a * b), b * 0.362)
      // A small shift in panel normal moves an entire reflected light across a segment.
      const M = metal(0xf5b242, 0.072, 1)
      M.envMapIntensity = 0.71
      M.onBeforeCompile = (sh) => {
        sh.fragmentShader = sh.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
          vec3 rv=reflect(-normalize(vViewPosition),normal);
          float rail=abs(rv.x*.81+rv.y*.5-.29*rv.z+.12);
          float bar=1.-smoothstep(.008,.033,rail);
          float source=exp(-11.*abs(.29*rv.x+rv.y+.25*rv.z+.21));
          float horizon=.39+.61*smoothstep(-.11,.092,rv.x+.67*rv.y);
          outgoingLight=outgoingLight*horizon*(1.-.83*bar)+vec3(.95,.55,.16)*source*.82;
          #include <opaque_fragment>
        `,
        )
      }
      cyl(o, dark, 0.189, 0.047, 0, -0.11, 0, 0.204, 6)
      cyl(o, silver, 0.043, 0.054, 0, -0.156, 0, 0.055, 6)
      cyl(o, black, 0.236, 0.093, 0, -0.052, 0, 0.236, 6)
      cyl(o, M, 0.235, 0.038, 0, 0, 0, 0.235, 6)
      const from = o.position.clone().add(v(0, 0.018, 0))
      const input = ray(frame, 0x9ecbff, [from.x, 1.45, from.z], from.toArray(), 0.003)
      const arm = group(frame, ...from.toArray()),
        length = focus.distanceTo(from)
      const output = ray(arm, 0xffc057, [0, 0, 0], [0, length, 0], 0.005)
      const tgt = focus.clone().sub(from).normalize(),
        dir = v(),
        seed = v(rand() - 0.5, 0, rand() - 0.5).multiplyScalar(1.65)
      const glare = glow(o, 0xffc358, 0.65, 0, 0.032, 0, 0.1),
        chance = rand()
      targets.push((p) => {
        const align = s(p, 0.05 + chance * 0.29, 0.5 + chance * 0.23)
        dir
          .copy(tgt)
          .addScaledVector(seed, 1 - align)
          .normalize()
        arm.quaternion.setFromUnitVectors(normal, dir)
        o.quaternion.setFromUnitVectors(normal, dir.add(normal).normalize())
        input(0.073 + 0.045 * align)
        output(0.08 + align * 0.33)
        glare.material.opacity = 0.013 + align * 0.047
      })
    }
  const flare = glow(frame, 0xffbc59, 1.82, 0, focus.y + 0.01, 0)
  const cross = glow(frame, 0xfff9ec, 2.57, 0, focus.y + 0.015, 0, 1, 1.8, true)
  for (let i = 0; i < 3; i++)
    line(frame, black, [0.87 * sin((i * tau) / 3), 0.0, 0.87 * cos((i * tau) / 3)], [0, 1.42, 0], 0.023)
  cyl(frame, dark, 0.122, 0.063, 0, 1.44)
  return finish((p) => {
    frame.rotation.y = 0.06 + p * 0.41
    targets.forEach((fn) => fn(p))
    const f = s(p, 0.4, 0.734)
    flare.material.opacity = f * 0.238
    cross.material.opacity = f * 0.856
  })
}
function gem(k) {
  const { root: g, ray, glow, finish } = k,
    d = diamond(2.42, true)
  g.add(d.root)
  d.root.scale.setScalar(0.944)
  const socket = group(g, 0, -1.046, -0.18)
  cyl(socket, k.dark, 0.423, 0.093)
  cyl(socket, k.silver, 0.334, 0.023, 0, 0.051)
  for (let i = 0; i < 3; i++) {
    let t = 2.0944 * i + 0.38
    curve(
      socket,
      k.silver,
      [
        [0.25 * cos(t), 0.06, 0.25 * sin(t)],
        [0.226 * cos(t), 0.194, 0.226 * sin(t)],
        [0.471 * cos(t), 0.404, 0.471 * sin(t) + 0.059],
      ],
      0.015,
    )
  }
  d.root.position.set(0, -0.21, 0)
  d.root.rotation.set(0.315, -0.17, -0.04)
  const incoming = ray(g, 0xf4fcff, [-1.38, 1.12, 0.114], [-0.25, 0.088, 0.09], 0.014)
  const white = glow(g, 0xfcffff, 0.92, -0.25, 0.09, 0.106)
  const fan = [0xff2305, 0xff7829, 0xffcf32, 0x54f558, 0x2adaed, 0x5480ff, 0xac57ff].map((c, i) => {
    const a = 0.28 + i * 0.149
    const end = [0.27 + 1.13 * cos(a), 0.12 + 1.13 * sin(a), 0.13 - i * 0.038]
    const beam = ray(g, c, [0.27, 0.052, 0.09], end, 0.008)
    const spot = glow(g, c, 0.52, ...end)
    return (p) => {
      const e = s(p, 0.25 + 0.03 * i, 0.5 + 0.03 * i)
      beam(e * 0.075)
      spot.material.opacity = 0.038 * e
    }
  })
  const points = [
    [-0.55, -0.114, 0.498],
    [0.584, -0.23, 0.636],
    [0.027, -0.93, -0.07],
    [0.34, 0.058, 0.24],
  ]
  const spark = points.map((a) => glow(g, 0xeffaff, 0.96, ...a, 1, 0.96, true))
  return finish((p) => {
    const f = s(p, 0.06, 0.27)
    d.update(10 * p, s(p, 0.14, 0.59), {})
    d.setLight(p * 3)
    d.root.rotation.y = -0.46 + p * 0.78
    incoming(f * 0.078)
    white.material.opacity = f * 0.24
    fan.forEach((fn) => fn(p))
    spark.forEach(
      (o, i) => (o.material.opacity = f * (0.063 + 1.46 * pow(abs(sin((6.52 + i * 0.84) * p + i * 1.5)), 39))),
    )
  })
}
function plasma(k) {
  const { root: g, silver, dark, black, gold, glow, rand, finish } = k
  const orb = group(g, 0, 0.128)
  const core = ball(orb, metal(0x372440, 0.26, 0.5, { emissive: 0xff1852 }), 0.154)
  cyl(orb, glass(), 0.123, 0.95, 0, -0.47)
  ball(orb, edge(0xe1dbff, 0.83), 0.988).renderOrder = 7
  ball(orb, glass(0xa8b5ff, 0.088), 0.99).renderOrder = 6
  const field = glow(orb, 0xff1647, 1.5, 0, 0, 0.13)
  const glints = glow(orb, 0xff768f, 0.66, 0, 0, 0.16)
  lathe(g, dark, [
    [0, -1.161],
    [0.585, -1.161],
    [0.66, -1.114],
    [0.66, -1.047],
    [0.542, -1.022],
    [0.46, -0.89],
    [0.39, -0.803],
    [0.35, -0.77],
    [0, -0.77],
  ])
  for (let [r, y] of [
    [0.655, -1.1],
    [0.555, -1.018],
    [0.412, -0.81],
  ])
    hoop(g, r > 0.5 ? silver : gold, r, 0.009, 0, y)
  const target = v(0.88, 0.4, 0.25).normalize(),
    many = []
  g.userData.touchTarget = target
  // Ribbon triangulation gives the discharge a tight white core and a corona.
  for (let j = 0; j < 36; j++) {
    const n = 48,
      A = j * 2.39996,
      H = (1.93 * (j + 0.18)) / 36 - 0.93,
      U = sqrt(1 - H * H)
    const axis = v(U * cos(A), H, U * sin(A)),
      dir = v(),
      perp = v(),
      bend = v(),
      spot = v(),
      a = v()
    const color = j % 5 === 0 ? 0xd43ba1 : j % 3 === 0 ? 0x943fff : 0x6f63ff
    const pair = gen(1, (u, i) => {
      const geo = new T.BufferGeometry(),
        pos = new T.Float32BufferAttribute(new Float32Array(6 * (n + 1)), 3),
        idx = []
      for (let l = 0; l < n; l++) {
        const m = l * 2
        idx.push(m, m + 1, m + 2, m + 2, m + 1, m + 3)
      }
      geo.setAttribute('position', pos)
      geo.setIndex(idx)
      const mat = lamp(i ? 0xbfdfff : color)
      mat.side = T.DoubleSide
      const obj = mesh(orb, geo, mat)
      obj.frustumCulled = false
      obj.renderOrder = 5
      return { pos, mat }
    })
    const tip = glow(orb, 0xff2679, 0.216)
    const seed = rand() * tau
    many.push((p) => {
      const focus = g.userData.touched ? s(p, 0.072, 0.25) : s(p, 0.6, 0.94),
        t = (10 * p + seed) * 0.92
      dir.copy(axis)
      dir.applyAxisAngle(v(0, 1, 0), p + sin(t * 0.71) * 0.38)
      dir.applyAxisAngle(v(1, 0, 0), sin(t * 0.64 + seed) * 0.38)
      if (j % 3 !== 1) dir.lerp(target, focus * 0.96).normalize()
      perp.crossVectors(dir, v(0.13, 0.62, 0.77)).normalize()
      bend.crossVectors(dir, perp).normalize()
      const h = 0.68 + 0.32 * sin(t * 2 + seed)
      const strength = h * s(p, 0.03 + j * 0.002, 0.23 + j * 0.006) * (1 - (j % 3 === 1 ? 0.74 : 0) * focus)
      for (let i = 0; i <= n; i++) {
        const f = i / n,
          q = f * PI
        spot.copy(dir).multiplyScalar(0.13 + f * 0.841)
        spot.addScaledVector(
          perp,
          sin(q) * (0.094 * sin(t + q * 2.64) + 0.025 * cos(q * 9 - t) + 0.011 * sin(q * 21.3 + t * 1.3)),
        )
        spot.addScaledVector(bend, sin(q) * (0.06 * cos(q * 3.53 - t) + 0.023 * sin(q * 13.73 + t)))
        for (let j = 0; j < 2; j++) {
          const r = (j ? 0.00255 : 0.013) * (1 + 0.5 * cos(q * 2))
          for (let d = 0; d < 2; d++) {
            a.copy(spot).addScaledVector(perp, r * (d * 2 - 1))
            pair[j].pos.setXYZ(2 * i + d, a.x, a.y, a.z)
          }
        }
      }
      pair.forEach(({ pos, mat }, i) => {
        pos.needsUpdate = true
        mat.opacity = strength * (i ? 1.07 : 0.57)
      })
      tip.position.copy(spot)
      tip.material.opacity = 1.19 * strength
    })
  }
  return finish((p) => {
    const f = s(p, 0.04, 0.3)
    core.material.emissiveIntensity = 0.04 + 1.25 * f
    field.material.opacity = 0.54 * f
    glints.material.opacity = 1.36 * f
    many.forEach((fn) => fn(p))
  })
}
function scandium(k) {
  const { root: g, silver, dark, ceramic, gold, ray, glow, finish } = k
  const lampBody = group(g)
  lampBody.rotation.z = -0.43
  const outer = lathe(lampBody, edge(0xd4f0ff, 0.9), [
    [0, -0.967],
    [0.203, -0.967],
    [0.22, -0.862],
    [0.24, -0.59],
    [0.388, -0.39],
    [0.41, -0.29],
    [0.413, 0.68],
    [0.365, 0.84],
    [0.236, 0.96],
    [0.088, 1.02],
    [0, 1.034],
  ])
  outer.renderOrder = 8
  cyl(lampBody, silver, 0.188, 0.316, 0, -1.06)
  cyl(lampBody, dark, 0.11, 0.076, 0, -1.24)
  for (let i = 0; i < 6; i++) hoop(lampBody, gold, 0.187, 0.02, 0, -1.18 + 0.048 * i)
  for (const d of [-1, 1]) {
    line(lampBody, silver, [d * 0.066, -0.92, 0], [d * 0.29, -0.34, 0], 0.017)
    line(lampBody, silver, [d * 0.29, -0.34, 0], [d * 0.29, 0.78, 0], 0.012)
    line(lampBody, gold, [d * 0.29, 0.78, 0], [0, 0.763, 0], 0.009)
    const a = 0.17 + d * 0.415
    cyl(lampBody, ceramic, 0.112, 0.185, 0, a)
    cyl(lampBody, dark, 0.026, 0.27, 0, a)
    hoop(lampBody, gold, 0.116, 0.015, 0, a)
  }
  cyl(lampBody, glass(0xffcca3, 0.42), 0.133, 0.82, 0, 0.17)
  const m = lamp(0xff9a27)
  const plasma = curve(
    lampBody,
    m,
    gen(32, (t) => [0.018 * sin(t * PI) + 0.008 * sin(t * 7 * PI), -0.153 + t * 0.635, 0]),
    0.033,
  )
  const flash = glow(lampBody, 0xff9826, 2.88, 0, 0.17, 0.2, 0.8, 2.11)
  const sparkle = glow(lampBody, 0xffeacb, 3.07, 0, 0.17, 0.208, 0.72, 1.65, true)
  const light = put(lampBody, new T.PointLight(0xffdeaa, 1, 2.2), 0, 0.17, 0.18)
  return finish((p) => {
    const rise = s(p, 0.04, 0.43),
      white = s(p, 0.25, 0.61)
    plasma.scale.x = 0.65 + 0.18 * sin(135 * p) * rise
    const wavering = 0.963 + 0.037 * sin(186 * p) * sin(24 * p)
    m.opacity = rise * 1.48 * wavering
    m.color.set(0xff8030).lerp(col(0xeeffff), white)
    flash.material.color.set(0xff872a).lerp(col(0xa8d4ff), white * 0.89)
    flash.material.opacity = rise * (0.581 + 0.371 * white) * wavering
    light.intensity = rise * (0.17 + white * 0.49) * wavering
    light.color.copy(m.color)
    sparkle.material.opacity = white * 0.315
    sparkle.material.rotation = 0.28 * p
  })
}
function interferometer(k) {
  const { root: g, glow, silver, dark, gold, black, ray, finish } = k
  const lampBody = group(g, -1, 0)
  lampBody.rotation.z = PI / 2
  for (let i of [-1, 1]) {
    cyl(lampBody, dark, 0.112, 0.181, 0, i * 0.269)
    hoop(lampBody, gold, 0.119, 0.016, 0, i * 0.245)
  }
  cyl(lampBody, glass(0xf9b771, 0.62), 0.089, 0.415)
  const light = lamp(0xff6a13)
  cyl(lampBody, light, 0.059, 0.405)
  const gleam = glow(g, 0xff4306, 1.2, -1, 0, 0.079, 0.96, 0.61)
  const split = block(g, glass(0xc7efff, 0.53), 0.49, 0.058, 0.595, 0, 0, 0)
  split.rotation.z = PI / 4
  block(g, silver, 0.392, 0.081, 0.434, 0, 0.95)
  const slide = group(g, 0.986)
  block(slide, silver, 0.08, 0.465, 0.521)
  block(slide, black, 0.063, 0.398, 0.474, 0.056)
  cyl(slide, gold, 0.063, 0.188, 0.167).rotation.z = PI / 2
  cyl(slide, dark, 0.15, 0.12, 0.305).rotation.z = PI / 2
  const rays = [
    [
      [-0.64, 0, 0],
      [0, 0, 0],
    ],
    [
      [0, 0, 0],
      [0, 0.914, 0],
    ],
    [
      [0, 0, 0],
      [0.949, 0, 0],
    ],
    [
      [0, 0, 0],
      [0, -0.8, 0.0],
    ],
  ].map(([a, b]) => ray(g, 0xfe5410, a, b, 0.009))
  const screen = group(g, 0, -0.74, 0)
  screen.rotation.x = 1.02
  cyl(screen, dark, 0.595, 0.057)
  const bands = shader(
    `vec4 paint(vec3 n,vec3 v,float rim){
 float r=length(P.xz);float phase=134.*r*r-29.*smoothstep(.23,.95,p);
 float lum=.5+.5*cos(phase);
 return vec4(vec3(.015)+vec3(1.,.18,.015)*lum*smoothstep(.25,.54,p)*(1.-r),1.);
 }`,
    {},
    false,
    false,
  )
  cyl(screen, bands, 0.55, 0.022, 0, 0.041)
  hoop(screen, gold, 0.567, 0.01, 0, 0.043)
  g.rotation.set(0.236, -0.239, 0.012)
  return finish((p) => {
    const intensity = s(p, 0, 0.2)
    bands.uniforms.p.value = p
    gleam.material.opacity = 0.64 * intensity
    light.opacity = intensity
    rays.forEach((r, i) => r(s(p, 0.07 * i, 0.21 + i * 0.08)))
    slide.position.x = 0.986 - 0.077 * s(p, 0.23, 0.95)
    slide.children[3].rotation.x = 8 * p
  })
}

// An optically layered fluid. Each front is advected by a warped noise field,
// with path-dependent absorption and a bright meniscus. No reaction recipe.
function chromatic(k) {
  const { root: g, z, glow, rand, silver, dark, gold, finish } = k
  const r = z === 35 ? 0.572 : 0.69
  const colors = {
    23: [0xe9b000, 0x0685a9, 0x128576, 0x8c78bc],
    24: [0xeeb901, 0xd04c04, 0xcd3f04, 0xfdd607],
    25: [0x9226a3, 0x222f60, 0x05813d, 0xbc640f],
    35: [0x8a4514, 0xde9b3e, 0xdba346, 0xcba45e],
  }[z].map(col)
  const chemistry = shader(
    `
 uniform vec3 A,B,C,D;
 uniform float rad;
 vec4 paint(vec3 n,vec3 v,float rim){
  vec3 q=P/rad;
  float h=(P.y+1.)*.5;
  float a=p*13.-P.y*4.;
  float r=length(q.xz);
  float w=sin(a+5.*q.x);
  float phase=p*4.;
  float swirl=fbm(q*2.2+vec3(.24*w,.62*phase,.13*cos(a)));
  vec2 xz=mat2(cos(a),sin(a),-sin(a),cos(a))*q.xz;
  float stream=fbm(vec3(xz.x*.39+2.4*swirl+q.x*3.,q.y+phase+swirl*5.,xz.y*.4+q.z*2.5-swirl));
  float tiny=noise(q*36.+vec3(0.,phase*3.,0.));
  float cloud=.75*stream+.25*swirl;
  float warp=(cloud-.5)*.31+(tiny-.5)*.013;
  float spiral=fbm(q*vec3(4.1,1.77,4.1)+vec3(phase*.27,phase*1.41,-swirl*3.9));
  float shift=clamp(p+warp*.57+.07*P.y+.14*(spiral-.5),0.,1.);
  float edge=smoothstep(.76,.98,rim);
  float face=pow(abs(dot(n,v)),.64);
  vec3 base=mix(A,B,smoothstep(.13,.33,shift));
  base=mix(base,C,smoothstep(.39,.56,shift));
  base=mix(base,D,smoothstep(.68,.881,shift));
  float opacity=.92;
  ${
    z === 35
      ? `
    // The septum opens locally. Solve the 1D diffusion equation with
    // reflecting ends in a closed pair of jars. Time is compressed.
    float elapsed=max(0.,p-.139-.041*q.x);
    float hGas=clamp(P.y+.042*warp*sin(elapsed*3.66),-1.,1.);
    float mixed=.5;
    float time=.135*elapsed+4.5*pow(elapsed,3.);
    for(int i=0;i<8;i++){
      float harmonic=1.+2.*float(i);
      mixed-=.63661977*sin(1.5707963*hGas*harmonic)*exp(-time*harmonic*harmonic)/harmonic;
    }
    float concentration=clamp(mix(1.-smoothstep(-.004,.004,P.y),mixed,smoothstep(0.,.036,elapsed)),0.,1.);
    float chord=clamp(abs(dot(normalize(n.xz+vec2(.0001)),normalize(v.xz+vec2(.0001)))),.06,1.);
    float path=concentration*mix(chord,sqrt(max(.0,1.-r*r)),smoothstep(.8,.99,abs(P.y)));
    // White transmitted light is lost fastest in the blue band. A
    // slight edge reflection remains independent of the gas density.
    vec3 backlight=vec3(.92,.805,.554)*(.87+.087*P.y+.046*q.x);
    vec3 transmission=exp(-vec3(.62,1.98,4.87)*path);
    vec3 body=backlight*transmission;
    float sheen=.06*pow(rim,4.)+.041*pow(abs(sin(5.8*q.x+.11)),16.);
    return vec4(body+vec3(sheen),1.-exp(-2.38*path));
  `
      : ''
  }
  float grad=1.04-.52*face;
  float depth=2.*sqrt(max(.001,1.-rim*rim));
  base=pow(max(base,vec3(.0001)),vec3(.68+.31*depth));
  base*=.8+.22*smoothstep(-.84,.39,P.y);
  float causticBand=exp(-abs(P.y+.916)*31.);
  base+=.33*base*causticBand;
  float under=exp(-abs(P.y+.875)*9.);
  vec3 extinction=-log(clamp(base,vec3(.025),vec3(.997)));
  base=mix(base,exp(-extinction*(.4+.73*face+.18*(swirl-.5))),.51);
  base*=grad*(.41+1.12*cloud+.17*(spiral-.5))*(1.-.42*under);
  base+=vec3(.175,.193,.21)*pow(rim,3.)*smoothstep(.94,.989,r);
  base+=vec3(.17,.129,.1)*causticBand*max(0.,sin(11.*q.x+swirl*5.));
  float caustic=pow(.5+.5*cos(28.*q.x+20.*q.z+swirl*5.),3.);
  float highlight=.36*pow(rim,4.)+.19*caustic*pow(rim,2.);
  float band=exp(-38.*abs(dot(n,normalize(vec3(1.,0.,.6)))-.08));
  vec3 color=base+highlight*base+vec3(.14,.171,.2)*band+.036*pow(rim,4.);
  float spec=pow(max(0.,dot(reflect(-v,n),normalize(vec3(.49,.71,.84)))),37.);
  return vec4(color+spec*.28,opacity);
 }`,
    { rad: r, A: colors[0], B: colors[1], C: colors[2], D: colors[3] },
  )
  chemistry.side = T.FrontSide
  const gas = z === 35
  const mixer = group(g)
  const bottom = -0.976,
    top = gas ? 0.992 : z === 24 ? 0.48 : 0.629
  const liquid = lathe(mixer, chemistry, [
    [0, bottom],
    [r * 0.937, bottom],
    [r - 0.034, bottom + 0.015],
    [r - 0.026, bottom + 0.06],
    ...(z === 24
      ? [
          [r - 0.026, -0.464],
          [r - 0.026, 0.07],
        ]
      : []),
    [r - 0.026, top + 0.03],
    [r - 0.042, top + 0.019],
    [r - 0.093, top],
    [0.001, top],
  ])
  liquid.renderOrder = 1
  if (gas) {
    vessel(k, r, 1.021, -0.526, false, 0.75)
    // The two open mouths meet at the removable plate.
    const upper = group(g)
    upper.rotation.z = PI
    vessel({ ...k, root: upper }, r, 1.021, -0.526, false, 0.75)
    cyl(g, dark, r + 0.04, 0.063, 0, 1.072)
    hoop(g, gold, r + 0.04, 0.009, 0, 1.057)
  } else if (z === 25) {
    lathe(g, edge(), [
      [0, -1.04],
      [0.557, -1.04],
      [r, -0.978],
      [r, 0.624],
      [0.305, 0.875],
      [0.284, 1.101],
      [0.32, 1.13],
    ]).renderOrder = 3
    hoop(g, glass(0xe5ffff, 0.44), 0.32, 0.027, 0, 1.13)
    hoop(g, glass(0xe5ffff, 0.36), 0.651, 0.022, 0, -0.987)
  } else if (z === 24) {
    lathe(g, edge(), [
      [0, -1.04],
      [0.588, -1.04],
      [r, -0.986],
      [r, 0.728],
      [0.49, 0.84],
      [0.223, 0.931],
      [0.232, 1.104],
      [0.26, 1.127],
    ]).renderOrder = 3
    hoop(g, glass(0xffffff, 0.481), 0.251, 0.02, 0, 1.117)
    hoop(g, gold, 0.241, 0.013, 0, 1.074)
    hoop(g, glass(0xffffff, 0.276), 0.656, 0.017, 0, -1.003)
  } else vessel(k, r, 2.029, -0.022)
  if (!gas) hoop(g, glass(0xffffff, 0.3), r - 0.046, 0.011, 0, top + 0.013)
  const slider = gas ? block(g, silver, 1.285, 0.028, 1.195, 0, 0, 0, 0.012) : null
  if (slider) {
    block(slider, dark, 0.247, 0.076, 0.485, 0.625)
    block(slider, gold, 0.045, 0.078, 0.498, 0.522)
  }
  const glow0 = glow(g, 0xffffff, 2.43, 0, -0.29, -0.25, 0.25, 2.64)
  const glow1 = glow(g, 0xffffff, 1.7, 0, -0.981, 0.061, 0.47, 0.17)
  const lights = put(g, new T.PointLight(0xffffff, 0.16, 1.57), 0, -0.9, 0.49)
  bench(k, -1.037, r + 0.123)
  const dust =
    z === 25 ? new T.InstancedMesh(new T.DodecahedronGeometry(0.013, 0), metal(0x69310a, 0.81, 0), 920) : null
  const setup = dust
    ? gen(919, () => {
        const a = rand() * tau,
          r = sqrt(rand()) * 0.624
        return [r * cos(a), r * sin(a), rand(), rand()]
      })
    : []
  const item = new T.Object3D()
  if (dust) g.add(dust)
  g.rotation.set(0.216, -0.06, 0)
  return finish((p) => {
    chemistry.uniforms.p.value = p
    let c = colors[0]
      .clone()
      .lerp(colors[1], s(p, 0.15, 0.32))
      .lerp(colors[2], s(p, 0.37, 0.56))
      .lerp(colors[3], s(p, 0.65, 0.85))
    glow0.material.opacity = gas ? 0.077 : 0.097
    glow1.material.opacity = 0.173
    glow0.material.color.copy(c)
    glow1.material.color.copy(c)
    lights.color.copy(c)
    if (slider) {
      slider.position.x = 1.38 * s(p, 0.06, 0.23)
      slider.scale.x = 1 - 0.999 * s(p, 0.156, 0.243)
      slider.visible = p < 0.243
    }
    if (dust) {
      const f = s(p, 0.57, 0.794)
      for (let i = 0; i < setup.length; i++) {
        const [x, z, v, w] = setup[i],
          q = s(p, 0.67 + v * 0.143, 0.901 + w * 0.091)
        item.position.set(x, mix(-0.833 + v * 1.343, -0.956 + w * 0.067, q), z)
        item.scale.setScalar(0.001 + f * (0.35 + w * 0.79))
        item.updateMatrix()
        dust.setMatrixAt(i, item.matrix)
      }
      dust.instanceMatrix.needsUpdate = true
    }
  })
}

function chlorine(k) {
  const { root: g, dark, silver, gold, glow, finish } = k
  const radius = 0.564
  vessel(k, radius, 1.92, 0, false)
  cyl(g, dark, radius + 0.017, 0.124, 0, 1.006)
  hoop(g, silver, radius + 0.019, 0.013, 0, 1.038)
  cyl(g, gold, 0.119, 0.09, 0, 1.095)
  const cloud = shader(`
 vec4 paint(vec3 n,vec3 v,float rim){
  float cloud=fbm(P*4.3-vec3(0.,p*3.,0.));
  float h=1.-smoothstep(-.192,.123,P.y+.764-.981*smoothstep(.02,.546,p)+cloud*.27);
  return vec4(vec3(.61,.709,.083),.267*h*(.16+cloud));
 }`)
  cyl(g, cloud, 0.539, 1.829).renderOrder = 2
  const strip = shader(
    `vec4 paint(vec3 n,vec3 v,float rim){
    float fiber=fbm(P*vec3(63.,19.,28.));
    float y=P.y+.11*fbm(19.*P)+.23*P.x+.025*sin(16.*P.x)+.115*(fiber-.48);
    float red=1.-smoothstep(-.174,.052,y+.865-1.064*smoothstep(.137,.527,p));
    float white=1.-smoothstep(-.112,.088,y+.878-1.065*smoothstep(.28,.822,p));
    vec3 c=mix(vec3(.088,.061,.491),vec3(.646,.082,.147),red);
    c=mix(c,vec3(.945,.887,.799),white);
    float grain=.58+.26*noise(P*122.)+.25*fiber+.17*noise(P*11.);
    float edgeWet=1.-smoothstep(.017,.031,abs(abs(P.x)-.241));
    grain*=1.-.224*edgeWet;
    grain*=.83+.19*abs(dot(n,normalize(vec3(.3,.23,.91))));
    return vec4(c*grain,1.);
 }`,
    {},
    false,
    false,
  )
  const plane = new T.PlaneGeometry(0.49, 1.583, 22, 44),
    attr = plane.attributes.position
  for (let i = 0; i < attr.count; i++)
    attr.setZ(i, 0.04 * sin(5 * attr.getY(i)) + 0.016 * cos(14 * attr.getX(i)))
  plane.computeVertexNormals()
  const testStrip = mesh(g, plane, strip, 0, 0.015, 0.143)
  line(g, silver, [0, 0.78, 0.12], [0, 1.008, 0.12], 0.015)
  block(g, gold, 0.255, 0.066, 0.116, 0, 0.824, 0.142)
  bench(k, -0.973, 0.621)
  const aura = glow(g, 0xbcdd54, 2.44, 0, -0.3, -0.48, 0.25)
  g.rotation.set(0.137, -0.222, 0)
  return finish((p) => {
    testStrip.scale.y = 0.42 + 0.58 * s(p, 0, 0.24)
    testStrip.position.y = 0.015 + 0.456 * (1 - s(p, 0, 0.24))
    strip.uniforms.p.value = p
    cloud.uniforms.p.value = p
    aura.material.opacity = 0.09 + 0.24 * p
  })
}

function cobalt(k) {
  const { root: g, silver, dark, gold, glow, rand, finish } = k
  // A branching moisture front follows the veins of a pressed leaf.
  const mat = shader(
    `vec4 paint(vec3 n,vec3 v,float rim){
  vec2 pos=P.xy;
  float q=pos.y+.78;
  float mainVein=abs(pos.x-.067*sin(q*4.))*.75;
  float width=.51*pow(max(.01,1.-pow(abs(q-.837)/.84,1.65)),.82);
  float stripes=abs(fract(q*4.41-mainVein*4.3+.12*sin(q*12.)+.038*cos(pos.x*44.))-.5);
  float veins=min(mainVein*5.,stripes);
  float front=q*.412+mainVein*.61+.066*veins+.04*noise(P*32.);
  float hold=smoothstep(.017,.55,p)*(1.-smoothstep(.68,1.,p));
  float footprint=1.-smoothstep(width-.031,width+.018,mainVein);
  float halo=(1.-smoothstep(hold-.163,hold+.033,front))*footprint;
  float pink=halo*(.75+.25*smoothstep(.01,.17,veins));
  vec3 c=mix(vec3(.023,.109,.598),vec3(.989,.213,.454),pink);
  float fibers=noise(P*vec3(56.,141.,6.));
  float mottling=fbm(P*vec3(12.,17.,1.));
  c*=.498+.25*noise(P*211.)+.142*noise(P*23.)+.11*noise(P*89.)+.116*fibers+.19*mottling;
  c*=1.-.17*smoothstep(.66,.773,abs(P.x))-.12*smoothstep(.87,.99,abs(P.y));
  return vec4(c,1.);
 }`,
    {},
    false,
    false,
  )
  const frame = group(g)
  block(frame, dark, 1.684, 2.088, 0.11, 0, 0, -0.1, 0.07)
  block(frame, gold, 1.59, 1.969, 0.04, 0, 0, -0.042, 0.03)
  mesh(frame, new T.PlaneGeometry(1.54, 1.922), mat, 0, 0, -0.018)
  for (let i of [-1, 1]) for (let j of [-1, 1]) ball(frame, silver, 0.038, i * 0.72, j * 0.892, 0.007)
  const droplets = gen(84, (t, i) => {
    const y = t * 1.48 - 0.727,
      x = sin(t * PI) * (rand() - 0.5) * 1.13
    const o = ball(frame, glass(0xc8ddff, 0.43), 0.012 + rand() * 0.038, x, y, 0.013)
    return { o, t }
  })
  const halo = glow(g, 0x4277ff, 2.72, 0, 0, -0.203, 0.29)
  g.rotation.set(0.091, -0.355, -0.065)
  return finish((p) => {
    const wet = s(p, 0.033, 0.596) * (1 - s(p, 0.73, 0.991))
    mat.uniforms.p.value = p
    halo.material.color.set(0x4277ff).lerp(col(0xff7ab4), wet)
    droplets.forEach(({ o, t }) =>
      o.scale.set(1, 1 + 0.28 * sin(t * 78), 0.61).multiplyScalar(0.001 + s(wet, t * 0.74, 0.23 + t * 0.74)),
    )
  })
}

function zinc(k) {
  const { root: g, rand, silver, dark, gold, brass, glow, finish } = k
  const holder = group(g)
  block(holder, glass(0xddffff, 0.104), 2.305, 1.99, 1.005, 0, 0, 0, 0.034).renderOrder = 4
  block(holder, glass(0x3cceec, 0.103), 2.27, 1.678, 0.95, 0, -0.123, 0.0, 0.017).renderOrder = 3
  block(holder, dark, 2.41, 0.118, 1.061, 0, -1.02)
  block(holder, gold, 2.384, 0.014, 1.077, 0, -0.991)
  for (const sign of [-1, 1]) {
    block(holder, sign === -1 ? brass : silver, 0.16, 1.818, 0.072, sign * 0.905, 0.207, 0.035)
    block(holder, dark, 0.322, 0.112, 0.352, sign * 0.905, 1.014)
    cyl(holder, sign === -1 ? gold : silver, 0.068, 0.122, sign * 0.905, 1.117)
  }
  const branches = []
  function branch(start, ang, len, depth, time) {
    const step = v(cos(ang), sin(ang), rand() * 0.73 - 0.365).multiplyScalar(len)
    const end = start.clone().add(step)
    if (abs(end.y) > 0.822 || abs(end.z) > 0.39 || end.x < -0.81 || end.x > 0.96) return
    const width = 0.004 + depth * 0.0036
    const rotation = new T.Quaternion().setFromUnitVectors(v(0, 1, 0), step.clone().normalize())
    branches.push({
      start,
      step,
      width,
      rotation,
      length: step.length(),
      t0: time,
      t1: time + len * 0.6,
    })
    if (depth < 1) return
    for (let i = 0; i < 6; i++) {
      const f = 0.11 + i * 0.145
      branch(
        start.clone().addScaledVector(step, f),
        ang + (i % 2 ? 1 : -1) * (0.53 + rand() * 0.648),
        len * (0.31 + rand() * 0.21),
        depth - 1,
        time + f * len * 0.55,
      )
    }
  }
  for (let i = 0; i < 17; i++) {
    branch(
      v(0.846, -0.644 + i * 0.075, 0.03),
      PI + (rand() - 0.5) * 0.855,
      0.47 + rand() * 0.652,
      3,
      0.04 + rand() * 0.21,
    )
  }
  const many = new T.InstancedMesh(
      new T.CylinderGeometry(0.078, 1, 1, 5),
      metal(0xbfdce7, 0.131, 0.851),
      branches.length,
    ),
    o = new T.Object3D()
  holder.add(many)
  many.frustumCulled = false
  for (let i = 0; i < branches.length; i++)
    many.setColorAt(i, col(0xcdf2ff).multiplyScalar(0.62 + rand() * 0.74))
  glow(g, 0x32d4f9, 2.84, 0, -0.26, -0.41, 0.23)
  g.rotation.set(0.197, -0.118, 0.015)
  return finish((p) => {
    for (let i = 0; i < branches.length; i++) {
      const b = branches[i]
      const f = 0.0001 + s(p, b.t0, b.t1)
      o.position.copy(b.start).addScaledVector(b.step, f * 0.5)
      o.scale.set(b.width * f, b.length * f, b.width * f)
      o.quaternion.copy(b.rotation)
      o.updateMatrix()
      many.setMatrixAt(i, o.matrix)
    }
    many.instanceMatrix.needsUpdate = true
  })
}

// Layered turbulent flame volumes. The coordinate field rises through curved
// surfaces and the luminous core is nested inside a wispy secondary envelope.
function fire(k) {
  const { root: g, glow, gold, silver, dark, finish } = k
  const body = lathe(g, dark, [
    [0, -1.103],
    [0.47, -1.103],
    [0.5, -1.054],
    [0.478, -0.964],
    [0.267, -0.915],
    [0.212, -0.78],
    [0.117, -0.764],
    [0.117, -0.451],
    [0.198, -0.421],
    [0.215, -0.362],
    [0.19, -0.34],
    [0.166, -0.396],
    [0, -0.396],
  ])
  for (let [r, y] of [
    [0.478, -1.016],
    [0.208, -0.78],
    [0.125, -0.675],
    [0.157, -0.45],
    [0.213, -0.388],
  ])
    hoop(g, gold, r, 0.017, 0, y)
  for (let j = 0; j < 17; j++) hoop(g, silver, 0.22, 0.008, 0, -0.857 + j * 0.006)
  // Fluted luminous sheet, a pale inner burner and a ragged yellow-green
  // tongue. Each plume integrates through the same 3-D field from all angles.
  const jet = plume(g, '#2144ef', '#61ceff')
  const gas = plume(g, '#3eb115', '#deff62')
  const mantle = plume(g, '#70b432', '#fffee3')
  const tongues = [plume(g, '#74ac25', '#b8ff48'), plume(g, '#419d0d', '#e9fc8c')]
  const light = put(g, new T.PointLight(0x4772ff, 0.31, 1.8), 0, -0.193, 0.07)
  const aura = glow(g, 0xa5f540, 1.61, 0, 0.11, 0.06, 0.15, 2.67)
  return finish((p) => {
    const f = pulse(p, 0.06, 0.215, 0.78, 0.98),
      t = 6.5 * p
    const h = 0.11 + f * (0.639 + 0.052 * sin(t * 9) + 0.046 * cos(t * 17))
    jet(t, 0.92 - 0.544 * f, 0, -0.173, 0, 0.314, 0.24, 0.313)
    gas(t, 1.881 * f, 0, h - 0.406, 0, 0.363, h, 0.379)
    mantle(t * 1.087, 0.89 * f, 0.012, h * 0.651 - 0.39, 0, 0.225, h * 0.673, 0.224)
    tongues.forEach((fn, i) => {
      const lean = (i - 0.5) * 0.13 + 0.072 * sin(t * 3.8 + i * 2.55)
      fn(t * 1.224 + i, 0.512 * f, lean, h * 1.19 - 0.354, 0.046 * i, 0.23, h * 0.752, 0.227)
    })
    light.intensity = 0.17 + 0.553 * f * (0.96 + 0.07 * sin(t * 16))
    light.color.set(0x2267fa).lerp(col(0xc6ff70), f)
    aura.material.opacity = 0.134 * f
  })
}

function rose(k) {
  const { root: g, silver, dark, gold, glow, rand, finish } = k
  const jar = group(g, 0, -0.53)
  lathe(jar, dark, [
    [0, -0.59],
    [0.58, -0.59],
    [0.688, -0.51],
    [0.699, 0.377],
    [0.644, 0.431],
    [0.613, 0.46],
    [0.53, 0.46],
    [0.53, -0.49],
    [0.51, -0.51],
    [0, -0.51],
  ])
  for (let [r, y] of [
    [0.674, -0.495],
    [0.696, 0.333],
    [0.641, 0.428],
    [0.596, 0.476],
  ])
    hoop(jar, silver, r, 0.026, 0, y)
  for (let i = 0; i < 12; i++) hoop(jar, metal(0x354255, 0.42), 0.698, 0.008, 0, -0.314 + 0.046 * i)
  cyl(jar, glass(0xbad5ff, 0.56), 0.53, 0.079, 0, 0.382)
  const stem = group(g)
  const blossom = group(stem, 0, 0.561)
  blossom.rotation.set(0.971, 0.09, 0.08)
  curve(
    stem,
    metal(0x265e2c, 0.53, 0.1),
    [
      [0.08, -0.312, 0],
      [0.001, -0.25, 0.04],
      [0, 0.27, 0.016],
      [0, 0.623, 0],
    ],
    0.031,
  )
  const petals = []
  for (let i = 0; i < 46; i++) {
    const angle = i * 2.39996,
      spread = sqrt((i + 1) / 46),
      L = 0.245 + 0.224 * spread
    const m = metal(0xcc082e, 0.403, 0.13, { side: T.DoubleSide })
    const geo = new T.PlaneGeometry(1, 1, 15, 10),
      pos = geo.attributes.position
    for (let j = 0; j < pos.count; j++) {
      const x = pos.getX(j),
        f = pos.getY(j) + 0.5,
        leaf = pow(Math.max(0.0, 1 - x * x * 3.24), 0.65)
      const width = L * (0.55 + 1.14 * f) * (0.61 + sin(f * PI) * 0.334)
      pos.setXYZ(
        j,
        x * width,
        (0.93 * leaf + 0.09) * f * L * (1.25 - 0.72 * spread) + 0.023 * sin(x * 13 + angle) * f,
        L * f * spread * 0.65 + 0.087 * pow(f, 6) - x * x * 0.17 + 0.038 * sin(f * PI),
      )
    }
    geo.computeVertexNormals()
    const o = mesh(blossom, geo, m)
    const x = sin(angle),
      z = cos(angle),
      delay = rand() * 0.138,
      tilt = rand() - 0.5
    petals.push((p) => {
      const frozen = s(p, 0.21, 0.54),
        breakage = s(p, 0.694 + delay, 0.947 + delay * 0.26)
      m.color.set(i < 18 ? 0x9b0018 : 0xdc0c32).lerp(col(0x96c8ff), (0.46 + tilt * 0.284) * frozen)
      m.roughness = 0.4 + 0.51 * frozen
      o.position.set(
        x * (spread * 0.27 + breakage * 0.53),
        0.013 - abs(tilt) * 0.08 - 0.1 * spread + breakage * 0.33,
        z * (spread * 0.27 + breakage * 0.52),
      )
      o.rotation.set(
        0.11 + tilt * 0.53 + breakage * (6 * tilt + 1.3),
        angle + breakage * (tilt * 2),
        0.106 + tilt * 0.4 + breakage * 2.61,
        'YXZ',
      )
      o.scale.setScalar(1 - 0.53 * breakage)
    })
  }
  const vapors = gen(71, (t, i) => {
    const a = tau * rand(),
      phase = rand(),
      speed = 0.81 + 0.76 * rand()
    const s = glow(g, 0xa8d8ff, 0.546)
    return (p) => {
      const u = (phase + p * speed * 3) % 1
      const f = 0.42 + 0.88 * u
      s.position.set(f * cos(a + 0.31 * sin(u * 4.7)), 0.056 + 0.128 * sin(PI * u) - u * u * 1.23, f * sin(a))
      s.material.opacity = (0.11 + pulse(p, 0.117, 0.332, 0.496, 0.815) * 0.175) * sin(u * PI)
      s.scale.set(0.47 + u * 0.67, 0.28 + 0.61 * u, 1)
    }
  })
  const haze = glow(g, 0x587dcc, 2.229, 0, 0.174, -0.22, 0.45)
  g.rotation.x = 0.132
  return finish((p) => {
    const submerge = pulse(p, 0.036, 0.295, 0.396, 0.66),
      drop = s(p, 0.72, 0.993)
    stem.position.y = 0.04 - 0.712 * submerge - 0.71 * drop
    stem.rotation.z = 0.14 * sin(8 * p) + drop * 0.27
    haze.material.opacity = 0.12 + 0.54 * submerge
    petals.forEach((fn) => fn(p))
    vapors.forEach((fn) => fn(p))
  })
}

function stand(g, k, x, y, z, floor) {
  const { silver, dark, brass } = k
  cyl(g, silver, 0.032, y - floor + 0.146, x, 0.5 * (y + floor) + 0.048, z)
  cyl(g, dark, 0.168, 0.067, x, floor + 0.026, z)
  cyl(g, dark, 0.086, 0.19, x, floor + 0.102, z)
  cyl(g, brass, 0.072, 0.013, x, floor + 0.207, z)
  cyl(g, silver, 0.028, -z, x, y, z * 0.5).rotation.x = PI / 2
  cyl(g, dark, 0.074, 0.113, x, y, z)
  cyl(g, silver, 0.061, 0.022, x, y + 0.068, z)
  cyl(g, dark, 0.057, 0.077, x, y, -0.13).rotation.x = PI / 2
}
function crystals(k) {
  const { root: g, z, silver, glow, rand, finish } = k,
    fluor = z === 9
  const core = group(g)
  const matrix = shader(
    `
   vec4 paint(vec3 n,vec3 v,float rim){
    float fine=noise(P*260.);
    float q=fbm(P*vec3(21.,36.,24.));
    float salt=fbm(P*36.+q*3.);
    float layer=fbm(P*vec3(9.,85.,12.)+q*1.4);
    vec3 albedo=mix(vec3(.048,.036,.029),vec3(.41,.275,.183),smoothstep(.26,.69,q));
    albedo=mix(albedo,vec3(.75,.611,.45),smoothstep(.491,.701,salt));
    albedo*=.48+.68*fine+.25*layer;
    float cleavage=pow(1.-min(abs(.45-layer)*15.,1.),3.);
    float shadow=smoothstep(-.12,.08,P.y);
    vec3 light=normalize(vec3(-.477,.78,.55));
    vec3 N=normalize(n+(fine-.5)*vec3(.19,-.18,.41));
    return vec4(albedo*(.26+.53*max(0.,dot(light,N)))*(.27+.79*shadow)*(.45+.53*salt+.15*fine-.24*cleavage)+.066*pow(rim,4.)*salt,1.);
   }`,
    {},
    false,
    false,
  )
  for (let i = 0; i < 86; i++) {
    const a = i * 2.39996,
      r = 0.866 * sqrt(i / 86),
      h = 0.167 + rand() * 0.137
    const stone = mesh(
      core,
      new T.IcosahedronGeometry(h, 3),
      matrix,
      r * cos(a),
      -0.648 + 0.27 * rand(),
      r * sin(a) * 0.76,
    )
    const a0 = stone.geometry.attributes.position
    for (let j = 0; j < a0.count; j++) {
      const x = a0.getX(j),
        y = a0.getY(j),
        w = a0.getZ(j)
      const b =
        0.87 +
        0.12 * sin(31 * x + 6 * y) * cos(38 * w + 19 * y) +
        0.091 * sin(89 * w + 4 * x - 26 * y + i) +
        0.065 * cos(144 * y - 94 * x - 17 * w)
      a0.setXYZ(j, x * b, y * b, w * b)
    }
    stone.geometry.computeVertexNormals()
    stone.scale.set(1.183, 0.83, 1.042)
    stone.rotation.set(rand(), rand(), rand())
  }
  if (!fluor) {
    // Angular gangue and broken, iron-stained grains in small patches.
    const m = [0xc9b9a2, 0x827468, 0x8d4736, 0x624637, 0x694636, 0xb46c52].map((c) => metal(c, 0.73, 0.035))
    const g = new T.IcosahedronGeometry(1, 0)
    for (let j = 0; j < 12; j++) {
      const t = rand() * 6.283185,
        radius = 0.74 + rand() * 0.127
      const x = radius * cos(t),
        y = -0.42 + rand() * 0.14,
        z = radius * sin(t) * 0.77
      for (let i = 0; i < 23; i++) {
        const q = 0.018 + rand() ** 2 * 0.124
        const rock = mesh(
          core,
          g,
          m[(j + Math.floor(rand() * 2)) % 6],
          x + 0.32 * (rand() - 0.5),
          y + 0.23 * (rand() - 0.5),
          z + 0.34 * (rand() - 0.5),
        )
        rock.scale.set(q * 0.83, q * 1.35, q)
        rock.rotation.set(rand() * 4, rand() * 3, rand() * 2)
      }
    }
  }
  const crystals = []
  for (let i = 0; i < 47; i++) {
    const a = i * 2.39996,
      r = 0.82 * sqrt(i / 47),
      h = rand() * 0.49 + 0.244 + (1 - r) * 0.65
    const geo = fluor
      ? new RoundedBoxGeometry(0.59, 0.63, 0.61, 2, 0.012)
      : new T.CylinderGeometry(0.057 + rand() * 0.105, 0.119 + rand() * 0.112, 1.03, 5 + Math.floor(rand() * 3))
    const m = shader(
      `uniform float light,seed;
   vec4 paint(vec3 n,vec3 v,float rim){
    vec3 q=P*vec3(6.,8.,6.);
    float granule=fbm(q+seed);
    float band=noise(q*vec3(.28,3.7,.25)+seed);
    float cleft=pow(max(0.,1.-abs(granule-.4)*18.),2.);
    float fleck=noise(q*19.);
    float gloss=pow(max(0.,dot(reflect(-v,n),normalize(vec3(-.78,.611,.45)))),18.);
    float face=.36+.49*dot(n,normalize(vec3(-.3,.47,.61)));
    float lit=clamp(light*(.83+.75*(granule-.4)),0.,1.);
    ${
      fluor
        ? `
     // Frazer's Hush Mine. Growth zoning follows the cube faces; the
     // ultraviolet spot excites only the illuminated part of the cluster.
     vec3 cube=abs(P)/vec3(.295,.315,.305);
     float zone=max(cube.x,max(cube.y,cube.z));
     float stepBand=sin(54.*(zone-.03*granule)-seed);
     float stripe=sin(dot(P,vec3(58.,-57.,57.))+granule*4.);
     float seam=pow(max(0.,stripe),18.)*smoothstep(.35,.64,band);
     float inner=fbm(q*.68-refract(-v,n,.695)*1.4+seed);
     float mist=smoothstep(.31,.7,inner+.081*stepBand);
     vec3 stone=mix(vec3(.008,.004,.012),vec3(.085,.051,.055),mist);
     stone*=.32+.79*face+.23*granule;
     float hit=clamp(light*(1.+.112*cos(seed)+.048*P.y),0.,1.);
     float emit=(.52+.72*inner+.15*band+.051*stepBand)*(.56+.43*face+.18*rim);
     vec3 fluoro=vec3(.021,.00065,.989)*emit;
     vec3 c=mix(stone,fluoro,hit);
     c+=vec3(.056,.042,.102)*(seam+.32*cleft)*(.31+.67*lit);
     c+=vec3(.095,.081,.106)*pow(fleck,6.)*mist;
     gloss*=.26+.15*stepBand;
     rim*=.67;
    
    `
        : `
     float ridges=noise(P*vec3(174.,11.,193.)+seed);
     float cover=smoothstep(.057,.57,light+P.y*.56+granule*.781-.61+.12*band);
     vec3 c=mix(vec3(.572,.013,.002),vec3(.882,.393,.031),cover);
     c*=.302+.42*face+.24*band+.14*rim+.231*ridges;
     c*=.71+.32*smoothstep(-.3,.1,P.y);
     c+=vec3(.271,.042,.012)*cleft*.47;
     float inclusion=fbm(P*vec3(11.,5.,12.)+seed);
     c*=.64+.36*smoothstep(.25,.44,inclusion);
     c=mix(c,vec3(.51,.36,.27)*(.35+fleck),.7*smoothstep(.58,.77,inclusion)*(1.-smoothstep(-.41,.12,P.y)));
    `
    }
    return vec4(c*(.81+.35*fleck)+gloss*.67+pow(rim,4.)*.135,1.);
   }`,
      { seed: i * 1.911, light: 0 },
      false,
      false,
    )
    const piece = mesh(core, geo, m, r * cos(a) * 1.07, -0.36 + h * 0.285 - r * 0.13, r * sin(a) * 0.87)
    piece.scale.set(fluor ? h * 0.91 : h * 0.746, h, fluor ? h * 0.88 : h * 0.81)
    piece.rotation.set(rand() * 0.44 + 0.84 * r * sin(a), rand() * 2.18, 0.2 - 0.94 * r * cos(a))
    if (fluor) {
      // Intergrown cubes produce interrupted highlights instead of an
      // outline tracing every edge of the specimen.
      piece.scale.multiplyScalar(i < 6 ? 0.91 : 0.78)
      if (i % 3 !== 1) {
        const twin = mesh(piece, geo, m, 0.163 * sin(i * 5), 0.165, -0.202 * cos(i))
        twin.scale.setScalar(0.51 + 0.131 * sin(i * 8))
        twin.rotateOnAxis(new T.Vector3(1, 1, 1).normalize(), PI / 3)
      }
    }
    crystals.push({ m, x: r * cos(a) })
  }
  const light = group(g)
  stand(g, k, -1.03, 0.91, -0.69, -1)
  cyl(g, k.dark, 0.968, 0.131, 0, -0.91)
  cyl(g, silver, 0.982, 0.013, 0, -0.865)
  light.rotation.z = 0.8
  light.position.set(-1.03, 0.91, 0)
  cyl(light, silver, 0.116, 0.269)
  const accent = fluor ? 0x7141ff : 0xffdc78
  cyl(light, lamp(accent), 0.111, 0.028, 0, -0.145)
  const cone = cyl(light, lamp(accent, 0.098), 0.66, 1.57, 0, -0.94, 0, 0.108)
  const glow0 = glow(g, accent, 2.68, 0, 0.16, -0.086, 0.5)
  const glow1 = glow(g, accent, 0.79, -0.914, 0.821, 0.041, 0.94)
  g.rotation.set(0.212, -0.146, 0)
  return finish((p) => {
    const f = pulse(p, 0.106, 0.323, 0.667, 0.961)
    if (fluor) {
      // A hand-held beam enters from upper left and sweeps back twice.
      // The post-0.74 release is interactive, outside the source excerpt.
      const sweep = s(p, 0.023, 0.319) - 0.747 * s(p, 0.34, 0.506) + 0.706 * s(p, 0.51, 0.678)
      const center = -1.04 + 0.99 * sweep
      const gain = pulse(p, 0.017, 0.284, 0.755, 0.929)
      const width = 0.655 + 0.39 * s(p, 0.16, 0.33)
      for (const { m, x } of crystals) {
        const offset = (x - center) / width
        m.uniforms.light.value = gain * exp(-0.73 * offset * offset)
      }
      light.rotation.z = 0.724 + 0.24 * center
      glow0.position.x = center
      glow0.material.opacity = 0.151 * gain
      glow1.material.opacity = gain * 0.8
      cone.material.opacity = 0.006 * gain
      core.rotation.y = -0.24 + 0.037 * s(p, 0.09, 0.77)
      return
    }
    for (const { m, x } of crystals) m.uniforms.light.value = s(p, 0.09 + 0.24 * x, 0.72 + 0.26 * x)
    cone.material.opacity = f * 0.018
    glow0.material.opacity = f * 0.58
    glow1.material.opacity = f
    core.rotation.y = p * 0.62 - 0.3
  })
}

function jump(k) {
  const { root: g, brass, dark, silver, glow, finish } = k
  bench(k, -0.978, 0.562)
  cyl(g, dark, 0.149, 1.691, 0, -0.206)
  cyl(g, silver, 0.139, 0.035, 0, 0.647)
  for (let i = 0; i < 28; i++) hoop(g, brass, 0.332, 0.0198, 0, -0.91 + 0.023 * i)
  for (const y of [-0.937, -0.25]) cyl(g, dark, 0.402, 0.063, 0, y)
  const ring = group(g)
  lathe(ring, silver, [
    [0.235, -0.081],
    [0.324, -0.081],
    [0.331, -0.064],
    [0.331, 0.068],
    [0.321, 0.081],
    [0.232, 0.081],
    [0.225, 0.064],
    [0.225, -0.066],
    [0.235, -0.081],
  ])
  const glow0 = glow(ring, 0x28cfff, 1.81, 0, 0.04, -0.034, 0.81)
  const glow1 = glow(g, 0x3789ff, 1.57, 0, -0.534, 0.21, 0.51, 1.35)
  const marks = gen(12, (v) => glow(ring, 0x64f4ff, 0.152, 0.34 * cos(v * tau), 0.083, 0.34 * sin(v * tau)))
  const pulseRing = hoop(g, lamp(0x39acff), 0.335, 0.009, 0, -0.217)
  const field = gen(15, (t, i) =>
    curve(
      g,
      lamp(0x178bff, 0.226),
      gen(24, (x) => [
        (0.313 + 0.37 * sin(PI * x)) * cos(t * tau),
        -0.906 + 1.41 * x,
        (0.313 + 0.37 * sin(PI * x)) * sin(t * tau),
      ]),
      0.003,
      32,
    ),
  )
  g.rotation.set(0.258, -0.381, 0.087)
  return finish((p) => {
    const launch = s(p, 0.24, 0.881),
      rise = 4 * launch * (1 - launch)
    const f = pulse(p, 0.091, 0.26, 0.353, 0.636)
    ring.position.y = -0.131 + 1.101 * rise
    ring.position.y += 0.069 * Math.max(0, sin(75 * (p - 0.881))) * pulse(p, 0.878, 0.899, 0.907, 0.998)
    ring.rotation.z = 0.081 * rise * sin(19 * p)
    ring.rotation.y = 19 * p
    glow0.material.opacity = f * 0.55
    glow1.material.opacity = f * 0.47
    marks.forEach((o, i) => (o.material.opacity = f * (0.65 + sin(i + 30 * p) * 0.51)))
    pulseRing.scale.setScalar(1 + 1.524 * s(p, 0.253, 0.57))
    pulseRing.material.opacity = f * 0.242
    field.forEach((o, i) => (o.material.opacity = f * (0.083 + 0.068 * sin(p * 22 + i))))
  })
}

function silicon(k) {
  const { root: g, glow, silver, dark, black, finish } = k
  // Cutaway of the puller without the outer furnace. The graphite support
  // encloses a lighter silica liner. A polished lip catches the hot surface.
  lathe(g, black, [
    [0, -1.099],
    [0.536, -1.099],
    [0.706, -1.033],
    [0.817, -0.82],
    [0.87, -0.496],
    [0.886, -0.422],
    [0.877, -0.361],
    [0.801, -0.349],
    [0.705, -0.685],
    [0, -0.685],
  ])
  const liner = metal(0xb99882, 0.316, 0.37, { emissive: 0xde6623, emissiveIntensity: 0.6 })
  lathe(g, liner, [
    [0.852, -0.391],
    [0.823, -0.319],
    [0.808, -0.308],
    [0.788, -0.308],
    [0.766, -0.323],
    [0.723, -0.537],
    [0.751, -0.631],
  ])
  hoop(g, silver, 0.882, 0.009, 0, -0.406)
  hoop(g, dark, 0.868, 0.014, 0, -0.473)
  hoop(g, silver, 0.718, 0.011, 0, -1.014)
  hoop(g, dark, 0.596, 0.048, 0, -1.088)
  cyl(g, black, 0.605, 0.083, 0, -1.118)
  hoop(g, silver, 0.604, 0.007, 0, -1.137)
  const ribs = metal(0x88716a, 0.298, 0.87, { emissive: 0x812705, emissiveIntensity: 0.19 })
  for (let i = 0; i < 5; i++) {
    const r = 0.88 - i * 0.0114
    hoop(g, ribs, r, 0.026, 0, -0.526 - i * 0.064)
    hoop(g, lamp(0xff5721, 0.41), r - 0.003, 0.0047, 0, -0.558 - i * 0.064)
  }
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) * tau) / 12
    const support = group(g, 0.765 * sin(a), -0.936, 0.765 * cos(a))
    support.rotation.y = a
    support.rotation.order = 'YXZ'
    support.rotation.x = 0.45
    block(support, dark, 0.092, 0.166, 0.034)
    cyl(support, ribs, 0.025, 0.024, 0, 0, 0.016, 0.025, 6).rotation.x = PI / 2
  }
  // The surface is one shared radial mesh with a moving contact line.
  // A narrow reflective band rides on the curved meniscus. The radiance
  // shown here is an exposure choice and carries no temperature scale.
  const melt = shader(
    `uniform float front;
  vec4 paint(vec3 n,vec3 v,float rim){
    float r=length(P.xz),t=p*8.;
    float phi=r*3.28-t*.37;
    vec2 w=mat2(cos(phi),sin(phi),-sin(phi),cos(phi))*P.xz;
    float grain=fbm(vec3(w*4.3+fbm(vec3(w*2.,t*.31)),t*.22));
    float cells=fbm(vec3(w*17.+1.37*grain,t*.45));
    float wave=sin(r*57.-t*2.1+19.*grain+cells*2.);
    float d=r-front;
    vec3 R=reflect(-v,normalize(n+vec3(cells-.5,0.,.25*wave)*.15));
    float glint=pow(max(0.,1.-abs(R.x+.3*R.z)),17.);
    float band=exp(-1200.*(d-.028)*(d-.028));
    float hot=exp(-118.*abs(d-.018))+.42*exp(-131.*abs(d-.074));
    float contact=smoothstep(.59,.79,r);
    float baffle=.5+.5*sin(8.*atan(R.z,R.x)+.43*wave);
    float seam=.19+.68*smoothstep(.286,.77,grain+.16*wave)+.32*cells;
    vec3 temp=vec3(1.16,.203,.012)*seam+vec3(.37,.39,.102)*(.21*wave+.4*grain+.33*cells+.17*glint);
    temp*=.62+.36*baffle;
    temp+=vec3(1.3,.68,.21)*(hot+band)*(1.+.51*glint);
    temp=mix(temp,vec3(.92,.12,.009),.6*contact);
    temp+=vec3(1.,.62,.19)*(.48*glint+.7*exp(-85.*abs(r-.752))+.16*rim);
    return vec4(max(vec3(.004),temp),1.);
  }`,
    { front: 0.047 },
    false,
    false,
  )
  const meltProfile = [
    0, 0.004, 0.009, 0.014, 0.021, 0.029, 0.038, 0.05, 0.065, 0.088, 0.115, 0.15, 0.21, 0.31, 0.49, 0.75, 1,
  ]
  const lake = lathe(
    g,
    melt,
    meltProfile.map((q) => [0.052 + q * 0.73, -0.376]),
  )
  const ripple = lake.geometry.attributes.position
  const halo = glow(g, 0xff6113, 2.98, 0, -0.306, 0.15, 0.42, 1.47)
  const rim = hoop(g, lamp(0xffde96, 0.91), 1, 0.012, 0, -0.292)
  const ring = hoop(g, lamp(0xff9419, 0.54), 1, 0.017, 0, -0.369)
  const light = put(g, new T.PointLight(0xff8720, 0.58, 2.17), 0, -0.219, 0.447)
  // Build the revolving body in material coordinates measured downward from
  // the shoulder. Existing material rises without being stretched radially.
  const body = group(g)
  const height = (p) => 0.014 + 0.99 * p
  const radius = (d) => 0.045 + 0.287 * s(d, 0.042, 0.318)
  const skin = shader(
    `uniform float height;uniform sampler2D labMap;
  vec4 paint(vec3 n,vec3 v,float rim){
    float d=-P.y,h=height-d;
    float a=atan(P.z,P.x);
    float f=noise(P*vec3(3.,52.,3.));
    float l=d*383.+.49*sin(4.*a)+2.83*f;
    float micro=sin(l)*.56+sin(l*1.69)*.17+sin(l*.54)*.27;
    float atten=exp(-.32*fwidth(l));
    float texture0=atten*micro+.28*f;
    vec3 R=reflect(-v,normalize(n+vec3(0.,.079*texture0,.014*f)));
    vec2 uv=vec2(atan(R.z,R.x)/6.283185+.75,asin(clamp(R.y,-1.,1.))/3.14159+.5);
    vec3 env=textureLod(labMap,uv,1.32).rgb;
    env=env/(.8+env);
    float strip=exp(-17.*abs(R.x-.54*R.z+.137));
    float narrow=exp(-56.*abs(R.x+.53*R.z+.345));
    float ridge=pow(max(0.,cos(4.*a)),190.)*smoothstep(.079,.26,d);
    float front=exp(-8.53*max(h,0.));
    float pool=pow(max(0.,-R.y),3.);
    vec3 cold=vec3(.012,.019,.04)+env*vec3(.568,.697,.925)*(.55+.19*texture0);
    cold+=vec3(.67,.78,1.)*(.68*strip+.71*narrow+.073*texture0+.132*rim+.14*ridge);
    cold*=.63+.37*pow(abs(R.x),1.2);
    cold*=.46+.56*smoothstep(.025,.306,h);
    vec3 hot=vec3(1.,.172,.018)*front*(1.42+.3*texture0+.21*f);
    hot+=vec3(1.,.51,.14)*(pow(front,4.)*(.87+.22*f)+.62*pool);
    return vec4(max(vec3(.003),cold+hot),1.);
  }`,
    { height: 0.014, labMap: null },
    false,
    false,
  )
  const layers = 64
  const rod = lathe(
    body,
    skin,
    Array.from({ length: layers + 1 }, (_, i) => [0.045, i / layers - 1]),
  )
  const section = rod.geometry.attributes.position
  const neck = cyl(
    body,
    metal(0x9da1a1, 0.19, 0.88, { emissive: 0xd34b07, emissiveIntensity: 0.13 }),
    0.045,
    0.213,
    0,
    0.106,
  )
  const grip = metal(0x97a1b0, 0.245, 0.92)
  cyl(body, dark, 0.073, 0.096, 0, 0.211, 0.0, 0.102)
  cyl(body, grip, 0.104, 0.116, 0, 0.299)
  cyl(body, black, 0.077, 0.046, 0, 0.374)
  cyl(body, grip, 0.039, 0.128, 0, 0.466)
  for (let j = 0; j < 3; j++) hoop(body, dark, 0.105, 0.005, 0, 0.262 + j * 0.032)
  for (let j = 0; j < 6; j++) {
    const a = (tau * j) / 6
    const jaw = group(body, 0.058 * sin(a), 0.172, 0.058 * cos(a))
    jaw.rotation.y = a
    block(jaw, silver, 0.021, 0.067, 0.034, 0, 0, 0, 0.003)
  }
  const azimuth = Array.from({ length: 97 }, (_, j) => [sin((j * tau) / 96), cos((j * tau) / 96)])
  rod.frustumCulled = lake.frustumCulled = false
  g.rotation.set(0.358, -0.108, 0)
  g.scale.setScalar(1.106)
  return finish((p) => {
    const lift = height(p),
      front = radius(lift)
    body.position.y = -0.29 + lift
    body.rotation.y = p * 10.8
    neck.material.emissiveIntensity = 0.041 + 0.46 * exp(-7.1 * lift)
    for (let j = 0; j <= 96; j++) {
      const [x, z] = azimuth[j]
      for (let i = 0; i <= layers; i++) {
        const depth = lift * (1 - i / layers)
        const r = radius(depth) * (1 + 0.004 * pow(Math.max(0, cos((4 * j * tau) / 96)), 33))
        section.setXYZ(j * (layers + 1) + i, r * x, -depth, r * z)
      }
      for (let i = 0; i < meltProfile.length; i++) {
        const q = meltProfile[i],
          r = front + q * (0.781 - front)
        ripple.setXYZ(
          j * meltProfile.length + i,
          r * x,
          -0.376 + 0.087 * exp(-37 * (r - front)) + 0.024 * exp(-39 * (0.781 - r)),
          r * z,
        )
      }
    }
    for (const surface of [rod, lake]) {
      surface.geometry.attributes.position.needsUpdate = true
      surface.geometry.computeVertexNormals()
      surface.geometry.boundingSphere = null
    }
    skin.uniforms.height.value = lift
    melt.uniforms.front.value = front
    melt.uniforms.p.value = p
    rim.scale.setScalar(front + 0.002)
    ring.scale.setScalar(front + 0.073)
    halo.material.opacity = 0.274 + 0.026 * cos(p * 47) + 0.008 * sin(p * 61)
    light.intensity = 0.561 + 0.053 * sin(17 * p)
  })
}
function phosphorus(k) {
  const { root: g, silver, dark, glow, rand, finish } = k
  bench(k, -0.817, 0.753)
  const cap = lathe(g, edge(0xaedff2, 0.694), [
    [0.698, -0.792],
    [0.682, -0.748],
    [0.659, 0.462],
    [0.611, 0.71],
    [0.482, 0.859],
    [0.281, 0.987],
    [0.068, 1.032],
    [0.014, 1.044],
  ])
  cap.renderOrder = 6
  hoop(g, silver, 0.685, 0.025, 0, -0.76)
  ball(g, glass(0xb6e6f5, 0.46), 0.079, 0, 1.093)
  const m = metal(0xffdda3, 0.42, 0.13, { emissive: 0x4bef71, emissiveIntensity: 0 })
  for (let i = 0; i < 16; i++) {
    const o = mesh(
      g,
      new T.IcosahedronGeometry(0.115 + rand() * 0.105, 1),
      m,
      0.682 * (rand() - 0.5),
      -0.697 + rand() * 0.15,
      0.592 * (rand() - 0.5),
    )
    o.scale.set(0.914, 0.715, 0.601)
    o.rotation.set(rand(), rand(), rand())
  }
  const smoke = gen(3, (u, i) => {
    const film = shader(
      `uniform float seed;
   vec4 paint(vec3 n,vec3 v,float rim){
    vec2 q=U.xy;
    float h=q.y, t=p*6.+seed;
    float x=q.x-.5+.125*h*sin(t*2.+h*7.);
    vec3 l=vec3(x*5.,h*2.7-t,seed);
    float a=fbm(l);
    float b=fbm(l+vec3(a*4.,a*1.9,seed+t*.2));
    float f=pow(max(0.,1.-abs(b-.483)*5.),2.)*.64+smoothstep(.45,.722,b)*.68;
    float fall=(1.-smoothstep(.276,1.,h))*(1.-smoothstep(.12,.423,abs(x)));
    float lum=smoothstep(.061,.445,p)*(1.-smoothstep(.717,1.,p));
    return vec4(vec3(.137,.97,.439),fall*f*lum*.216*smoothstep(.0,.15,h));
   }`,
      { seed: 13 * i + 0.5 },
      true,
    )
    const o = mesh(g, new T.PlaneGeometry(1.28, 1.446), film, 0, 0.138)
    o.rotation.y = PI * u
    return film
  })
  const haze = glow(g, 0x33ff63, 2.08, 0, -0.24, -0.055, 0.62)
  const light = put(g, new T.PointLight(0x3af982, 1, 1.7), 0, -0.282, 0.14)
  return finish((p) => {
    const f = pulse(p, 0.046, 0.432, 0.673, 0.991)
    smoke.forEach((film) => (film.uniforms.p.value = p))
    haze.material.opacity = 0.258 * f
    m.emissiveIntensity = f * 0.65
    light.intensity = f * 0.138
    m.color.set(0xfdd99d).lerp(col(0x173d33), f)
  })
}
function curie(k) {
  const { root: g, silver, dark, black, gold, brass, glow, finish } = k
  block(g, dark, 2.24, 0.134, 0.762, 0, -1.024)
  block(g, silver, 2.104, 0.017, 0.732, 0, -0.951)
  for (let i of [-1, 1]) cyl(g, black, 0.113, 0.1, i * 0.843, -1.117)
  cyl(g, silver, 0.051, 1.91, 0.837, 0.015)
  cyl(g, gold, 0.094, 0.175, 0.837, -0.859)
  line(g, brass, [0.858, 0.926, 0], [-0.135, 0.926, 0], 0.059)
  const pivot = group(g, -0.119, 0.92)
  cyl(pivot, dark, 0.097, 0.213).rotation.x = PI / 2
  line(pivot, silver, [0, 0, 0], [0, -1.245, 0], 0.009)
  const coin = cyl(pivot, silver, 0.19, 0.086, 0, -1.302, 0)
  coin.rotation.x = PI / 2
  ring(pivot, dark, 0.152, 0.004, 0, -1.302, 0.046)
  const heater = group(g, -0.71, -0.687)
  cyl(heater, black, 0.168, 0.434, 0, -0.055)
  cyl(heater, gold, 0.19, 0.047, 0, 0.107)
  const hot = lamp(0xfd6523)
  curve(
    heater,
    hot,
    gen(286, (x) => [0.143 * cos(x * 48), 0.114 + 0.079 * x, 0.143 * sin(x * 48)]),
    0.013,
    192,
  )
  const glow0 = glow(heater, 0xfe5711, 1.154, 0, 0.238, 0.121, 0.769)
  block(g, metal(0xc32c27, 0.246, 0.434), 0.275, 0.307, 0.321, -1.022, -0.24, 0)
  block(g, silver, 0.048, 0.307, 0.319, -0.868, -0.24, 0)
  block(g, black, 0.146, 0.573, 0.162, -1.022, -0.658)
  g.rotation.set(0.166, -0.219, 0.019)
  return finish((p) => {
    const warming = pulse(p, 0.09, 0.32, 0.406, 0.682),
      release = pulse(p, 0.35, 0.527, 0.681, 0.918)
    hot.opacity = warming
    glow0.material.opacity = warming * 0.816
    pivot.rotation.z =
      -0.438 * (1 - release) + release * 0.307 * exp(-3 * Math.max(0, p - 0.457)) * sin((p - 0.433) * 18)
  })
}
function gallium(k) {
  const { root: g, glow, silver, dark, finish } = k
  vessel(k, 0.764, 1.407, -0.329, false, 0.39)
  bench(k, -1.035, 0.799)
  cyl(g, glass(0x9bc2de, 0.073), 0.728, 1.169, 0, -0.4)
  hoop(g, glass(0xbcecff, 0.326), 0.721, 0.011, 0, 0.173)
  const spoon = group(g)
  spoon.rotation.z = -0.264
  // A fixed clamp holds the cool, exposed end of the spoon.
  cyl(g, dark, 0.194, 0.113, 1.03, -1.088, -0.094)
  cyl(g, silver, 0.032, 2.071, 1.03, -0.021, -0.094)
  cyl(g, k.gold, 0.078, 0.196, 1.03, 0.857, -0.094)
  line(g, dark, [1.055, 0.857, -0.094], [0.211, 0.857, -0.094], 0.039)
  block(spoon, dark, 0.212, 0.144, 0.102, 0, 0.889, -0.085)
  block(spoon, dark, 0.212, 0.144, 0.059, 0, 0.889, 0.056)
  for (const x of [-0.081, 0.081]) cyl(spoon, k.gold, 0.017, 0.261, x, 0.889, -0.01).rotation.x = PI / 2
  const metal0 = metal(0xe1e5e6, 0.073, 0.986, { side: T.DoubleSide })
  const plane = new T.SphereGeometry(1, 64, 44, 0, PI, 0, PI)
  const bowl = mesh(spoon, plane, metal0, 0, -0.373)
  bowl.rotation.y = PI + 0.18
  const shaft = block(spoon, metal0, 0.092, 1.284, 0.049, 0, 0.549, 0, 0.023)
  const stem = ball(spoon, metal0, 0.12, 0, 1.079)
  stem.scale.set(0.782, 1.691, 0.314)
  // The bowl holds its shape through an induction period. Thin metal
  // slumps first at the lip, then breaks away at the neck (31, 21–23 s).
  const pos = plane.attributes.position,
    rest = pos.array.slice()
  bowl.scale.set(0.322, 0.447, 0.134)
  const bottom = ball(g, metal0, 1, -0.159, -0.955, 0.037)
  const flat = bottom.geometry.attributes.position
  for (let i = 0; i < flat.count; i++) {
    const x = flat.getX(i),
      y = flat.getY(i),
      z = flat.getZ(i)
    const edge = 1 + 0.044 * sin(x * 6 + z * 3) + 0.036 * cos(z * 6 - x * 5)
    flat.setXYZ(i, x * edge, Math.max(-0.58, y), z * edge)
  }
  bottom.geometry.computeVertexNormals()
  const beads = [
    [0.196, -0.28, -0.7, 0.034, 0.051],
    [0.247, 0.008, -0.59, -0.09, 0.042],
    [0.294, -0.25, -0.49, 0.076, 0.088],
    [0.346, 0.013, -0.32, 0.078, 0.068],
    [0.404, -0.1, -0.09, -0.012, 0.049],
    [0.527, -0.04, -0.044, 0.011, 0.043],
    [0.707, 0.002, 0.042, 0.008, 0.036],
    [0.853, 0.03, 0.119, -0.003, 0.03],
  ].map(([onset, x, y, z, r]) => ({ onset, x, y, z, r, drop: ball(g, metal0, r) }))
  // A thin lens of molten gallium remains attached until each drop pinches off.
  const tip = ball(spoon, metal0, 0.057, 0, 0, 0)
  const band = glow(g, 0xb2d2df, 1.75, 0, -0.686, -0.335, 0.121)
  g.rotation.set(0.252, -0.149, -0.026)
  return finish((p) => {
    const collapse = s(p, 0.18, 0.33),
      fold = s(p, 0.246, 0.329),
      land = s(p, 0.277, 0.333)
    bowl.visible = p < 0.334
    if (bowl.visible) {
      for (let i = 0; i < pos.count; i++) {
        const x = rest[3 * i],
          y = rest[3 * i + 1],
          z = rest[3 * i + 2]
        const drape = s(p, 0.157 + 0.051 * y + 0.02 * x, 0.33 + 0.036 * y + 0.042 * x)
        const droop = drape * (1 - 0.75 * fold)
        const scallop = 1 + 0.112 * droop * sin(8 * x + 6 * y + 4 * z)
        const yy = mix(y, -0.98 + 0.067 * sin(10 * x + z * 6), fold)
        pos.setXYZ(
          i,
          (x * scallop * (1 - 0.49 * drape) + 0.18 * droop + 0.21 * fold * yy) * (1 - 0.94 * land),
          yy - 0.123 * droop * (1 - y * y) - 0.195 * fold,
          z * (1 - 0.67 * fold) + droop * (0.14 * sin(9 * x + 5 * y) - 0.2),
        )
      }
      pos.needsUpdate = true
      plane.computeVertexNormals()
      bowl.rotation.y = PI + 0.18 + 0.31 * fold
    }
    const melt = 0.092 * s(p, 0.255, 0.423) + 0.188 * s(p, 0.376, 0.941)
    shaft.scale.y = 1 - melt / 1.284
    shaft.position.y = 0.549 + 0.5 * melt
    const tension = beads
      .slice(4)
      .reduce((v, b) => v + pulse(p, b.onset - 0.074, b.onset, b.onset + 0.004, b.onset + 0.019), 0)
    tip.visible = p > 0.301
    tip.position.y = -0.087 + melt - 0.032 * tension
    tip.scale.set(0.83 + 0.083 * tension, 0.42 + tension, 0.52 + 0.174 * tension)
    const volume = 0.04 * s(p, 0.22, 0.29) + 0.68 * land + 0.28 * s(p, 0.405, 0.951)
    const size = Math.cbrt(volume)
    bottom.visible = volume > 0.001
    bottom.scale.set((0.31 + 0.029 * sin(p * 54) * (1 - land)) * size, 0.115 * size, 0.245 * size)
    bottom.position.set(-0.226 + 0.079 * volume, -0.984 + 0.064 * size, 0.037 - 0.032 * volume)
    band.material.opacity = 0.067 + 0.04 * collapse
    beads.forEach(({ drop, onset, x, y, z, r }, i) => {
      const time = T.MathUtils.clamp((p - onset) / (0.06 + 0.01 * (i % 3)), 0, 1)
      const dist = time * time,
        contact = s(time, 0.85, 1),
        merge = s(p, onset + 0.11, onset + 0.198)
      drop.visible = p > onset && merge < 1
      const scale = Math.max(0.001, (1 - merge) * s(time, 0, 0.124))
      drop.scale.set(scale * (1 + 0.49 * contact), scale * (1 + 0.78 * sin(PI * time) - 0.31 * contact), scale)
      const lateral = 0.044 * sin(i * 7) * time
      drop.position.set(
        mix(x + lateral, bottom.position.x, merge),
        mix(y, -0.98 + 0.64 * r, dist),
        mix(z, bottom.position.z, merge),
      )
    })
  })
}

function thermal(k) {
  const { root: g, dark, silver, black, gold, glow, finish } = k
  function disk(m, r, h, z) {
    const o = cyl(g, m, r, h, 0, 0, z)
    o.rotation.x = PI / 2
    return o
  }
  disk(black, 1.084, 0.337, -0.17)
  disk(dark, 1.066, 0.079, 0.026)
  ring(g, silver, 1.059, 0.022, 0, 0, 0.058)
  ring(g, gold, 0.931, 0.021, 0, 0, 0.091)
  ring(g, black, 0.901, 0.02, 0, 0, 0.09)
  for (let i = 0; i < 67; i++) {
    const a = (i * tau) / 67
    const o = block(
      g,
      i % 4 === 0 ? gold : silver,
      0.009,
      i % 4 === 0 ? 0.067 : 0.026,
      0.006,
      0.991 * sin(a),
      0.991 * cos(a),
      0.07,
      0.002,
    )
    o.rotation.z = -a
  }
  const lens = shader(
    `
 vec4 paint(vec3 n,vec3 v,float rim){
   vec2 xy=P.xy;
   float r=length(xy);
   float glow=smoothstep(-.15,.62,p);
   float mask=1.-smoothstep(-.02,.02,xy.x+1.12-2.25*smoothstep(.14,.792,p));
   vec3 base=vec3(.061,.039,.082)+vec3(.079,.048,.117)*smoothstep(-.61,.64,xy.x+xy.y);
   base+=.15*exp(-7.*abs(xy.x+xy.y-.315));
   vec2 sampleXY=(floor(xy*98.)+.5)/98.;
   float fixedGrain=hash(vec3(floor(xy*98.),.162));
   float d=100.;
   for(int i=0;i<7;i++){
    float f=float(i);
    vec2 pt=sampleXY-vec2(0.,.121*(f-3.));
    pt.x=max(0.,abs(pt.x)-.49+abs(f-3.)*.043);
    d=min(d,length(pt));
   }
   float heat=exp(-d*(7.7+2.1*sin(xy.x*18.+p*8.)))*max(.1,1.-r*r*.61);
   heat+=.077*(noise(P*7.+p)-.26)+.052*(fixedGrain-.5);
   heat*=.83+.11*smoothstep(.2,.65,p)+.045*sin(4.*sampleXY.x+3.*p);
   vec3 temp=mix(vec3(.02,.003,.14),vec3(.32,.011,.48),smoothstep(.02,.277,heat));
   temp=mix(temp,vec3(1.,.093,.018),smoothstep(.21,.54,heat));
   temp=mix(temp,vec3(1.,.95,.033),smoothstep(.53,.758,heat));
   temp=mix(temp,vec3(1.,.994,.916),smoothstep(.76,.912,heat));
   temp*=.971+.029*cos(xy.y*615.)+.038*(fixedGrain-.5);
   vec3 color=mix(base,temp,mask);
   return vec4(color+vec3(.41,.176,.041)*mask*(1.-mask)*4.,1.);
 }`,
    {},
    false,
    false,
  )
  mesh(g, new T.CircleGeometry(0.892, 100), lens, 0, 0, 0.081)
  const bloom = glow(g, 0xff5321, 2.07, 0, 0.0, 0.094, 0.22)
  g.rotation.set(0.178, -0.386, -0.176)
  return finish((p) => {
    bloom.material.opacity = 0.126 * s(p, 0.394, 0.702)
    lens.uniforms.p.value = p
  })
}
function selenium(k) {
  const { root: g, gold, silver, dark, black, brass, ray, glow, finish } = k
  const meter = group(g, 0.369, 0.118)
  block(meter, dark, 1.704, 1.784, 0.394, 0, 0, -0.193, 0.139)
  block(meter, brass, 1.573, 1.631, 0.075, 0, 0, 0.0, 0.074)
  block(meter, black, 1.481, 1.526, 0.048, 0, 0.021, 0.042, 0.061)
  const scale = group(meter, 0, -0.267, 0.092)
  // A porcelain scale under the protective glass, with a cast needle shadow.
  const porcelain = shader(
    `vec4 paint(vec3 n,vec3 v,float rim){
   float r=length(P.xy);
   float shadow=.24*exp(-31.*abs(r-.974))+.172*exp(-17.*abs(P.x-.661));
   float grain=.72+.096*noise(P*231.)+.081*fbm(P*26.)-shadow;
   return vec4(vec3(.968,.862,.705)*grain,1.);
  }`,
    {},
    false,
    false,
  )
  const dial = mesh(scale, new T.RingGeometry(0.228, 0.97, 72, 1, 0.813, 1.516), porcelain, 0, 0, -0.01)
  for (const sign of [-1, 1]) {
    for (const dy of [-1, 1]) {
      const screw = group(meter, 0.625 * sign, 0.658 * dy + 0.021, 0.087)
      cyl(screw, brass, 0.038, 0.016).rotation.x = PI / 2
      block(screw, black, 0.048, 0.009, 0.007, 0, 0, 0.009, 0.001).rotation.z = 0.56 * dy + sign * 0.57
    }
  }
  for (let i = 0; i < 55; i++) {
    const a = (i / 54) * 1.496 - 0.748
    const o = block(
      scale,
      i > 44 ? solid(0x9e2c14) : solid(0x23190d),
      i % 9 === 0 ? 0.019 : 0.008,
      i % 9 === 0 ? 0.112 : 0.057,
      0.009,
      0.858 * sin(a),
      0.858 * cos(a),
      0.0,
      0.002,
    )
    o.rotation.z = -a
  }
  const arc = mesh(scale, new T.TorusGeometry(0.946, 0.004, 6, 68, 1.496), gold)
  arc.rotation.z = 0.819
  const pivot = group(scale, 0, 0.0, 0.033)
  line(pivot, solid(0x9e7057), [0.024, 0.225, -0.036], [0.027, 0.928, -0.036], 0.013)
  line(pivot, solid(0xde301e), [0, -0.107, 0], [0, 0.936, 0], 0.011)
  cyl(pivot, gold, 0.084, 0.062).rotation.x = PI / 2
  block(meter, glass(0xa8ddff, 0.076), 1.49, 1.539, 0.05, 0, 0.014, 0.197, 0.045)
  for (let i = 0; i < 2; i++) {
    const x = i * 0.6 - 0.31
    cyl(meter, i ? gold : silver, 0.076, 0.151, x, -0.569, 0.174).rotation.x = PI / 2
    curve(
      g,
      metal(i ? 0x68332b : 0x334465, 0.54, 0.1),
      [
        [0.37 + x, -0.464, 0.216],
        [0.37 + x, -0.913, 0.256],
        [-0.107, -0.899 - i * 0.114, 0.192],
        [-0.841, -0.695, 0.2],
        [-0.955, -0.225, 0.141],
      ],
      0.023,
    )
  }
  const sensor = group(g, -0.91, -0.21, 0.051)
  cyl(sensor, silver, 0.321, 0.173)
  cyl(sensor, metal(0x67636b, 0.44), 0.27, 0.043, 0, 0.11)
  for (let i = -4; i <= 4; i++) line(sensor, gold, [i * 0.054, 0.135, -0.224], [i * 0.054, 0.135, 0.224], 0.005)
  const lenses = glass(0xb9c7e0, 0.41)
  const grain = new T.SphereGeometry(0.024, 12, 6)
  for (let j = -5; j <= 5; j++)
    for (let i = -5; i <= 5; i++) {
      const x = 0.046 * (i + 0.5 * (j % 2)),
        w = j * 0.04
      if (x * x + w * w > 0.054) continue
      mesh(sensor, grain, lenses, x, 0.143, w).scale.y = 0.46
    }
  stand(g, k, -0.9, 0.814, -0.43, -1.06)
  cyl(g, dark, 0.185, 0.704, -0.91, -0.663, 0.051)
  cyl(g, silver, 0.254, 0.058, -0.91, -1.018, 0.051)
  block(meter, dark, 0.64, 0.32, 0.287, 0, -0.997, -0.193, 0.041)
  block(meter, dark, 1.617, 0.087, 0.72, 0, -1.178, -0.193, 0.041)
  const torch = group(g, -0.899, 0.814)
  cyl(torch, dark, 0.234, 0.34)
  hoop(torch, gold, 0.236, 0.024, 0, -0.127)
  const light = lamp(0xffcb46)
  cyl(torch, light, 0.169, 0.013, 0, -0.174)
  const beam = cyl(g, lamp(0xffed92, 0.241), 0.268, 0.724, -0.909, 0.282, 0.017, 0.143)
  const emission = glow(g, 0xffd063, 1.236, -0.909, 0.291, 0.048, 0.651)
  const light0 = put(g, new T.PointLight(0xffed85, 0.52, 1.32), -0.91, 0.303, 0.046)
  g.rotation.set(0.225, -0.187, 0.018)
  return finish((p) => {
    const f = pulse(p, 0.158, 0.42, 0.716, 0.934)
    light.opacity = f
    beam.material.opacity = f * 0.021
    emission.material.opacity = f * 0.313
    light0.intensity = f * 0.418
    pivot.rotation.z =
      0.718 - 1.301 * pulse(p, 0.183, 0.493, 0.756, 0.995) - 0.077 * f * sin(68 * p) * exp(-31 * abs(p - 0.469))
  })
}

const registry = {
  2: spectrum,
  4: mirror,
  5: fire,
  6: gem,
  7: rose,
  9: crystals,
  10: plasma,
  13: jump,
  14: silicon,
  15: phosphorus,
  17: chlorine,
  18: spectrum,
  21: scandium,
  23: chromatic,
  24: chromatic,
  25: chromatic,
  27: cobalt,
  28: curie,
  30: zinc,
  31: gallium,
  32: thermal,
  33: crystals,
  34: selenium,
  35: chromatic,
  36: interferometer,
}
export function early(z) {
  return registry[z](kit(z))
}
