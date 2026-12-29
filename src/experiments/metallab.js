import { wavePeriod, travel, origins, defaultOrigin, iodineState } from '../micro/plume151-model.js'
import { antimony } from './macro-precipitate.js'
import { silverTree, tin, rain } from './macro-crystals.js'
import { diamond } from '../models/diamond.js'
import { flaskShell, dispersion } from './quartz.js'
// Dynamic laboratory exhibits, 39–83. All positions, particle paths, and
// intensities are functions of normalized scene time, including reverse seeks.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js'

const { PI, sin, cos, sqrt, exp, abs, max, min, pow, floor } = Math,
  TAU = PI * 2
const v = (...args) => new T.Vector3(...args),
  c = (n) => new T.Color(n)
const clamp = (x) => min(1, max(x, 0))
const s = (x, a, b) => T.MathUtils.smoothstep(x, a, b),
  lerp = (a, b, k) => a + (b - a) * k
const frac = (x) => x - floor(x)
const beat = (p, start = 0.08, peak = 0.38, end = 0.76, off = 1) => s(p, start, peak) * (1 - s(p, end, off))
const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i / (n - 1), i))
const seeded =
  (seed) =>
  (lo = 0, hi = 1) =>
    lerp(lo, hi, (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)
function add(g, o, x = 0, y = 0, z = 0) {
  g.add(o)
  o.position.set(x, y, z)
  return o
}
const group = (g, ...p) => add(g, new T.Group(), ...p)
const mesh = (g, geo, m, ...p) => add(g, new T.Mesh(geo, m), ...p)
const box = (g, m, w, h, d, ...p) =>
  mesh(g, new RoundedBoxGeometry(w, h, d, 2, min(w, h, d, 0.16) * 0.18), m, ...p)
const cyl = (g, m, r, h, ...p) => mesh(g, new T.CylinderGeometry(r, r, h, 64), m, ...p)
const ball = (g, m, r, ...p) => mesh(g, new T.SphereGeometry(r, 32, 20), m, ...p)
const tor = (g, m, r, b, ...p) => mesh(g, new T.TorusGeometry(r, b, 10, 96), m, ...p)
const rim = (...a) => {
  const o = tor(...a)
  o.rotation.x = PI / 2
  return o
}
const lathe = (g, m, points, ...p) =>
  mesh(
    g,
    new T.LatheGeometry(
      points.map(([x, y]) => new T.Vector2(x, y)),
      96,
    ),
    m,
    ...p,
  )
const tubing = (g, m, line, r) =>
  mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(line), max(36, line.length * 2), r, 9), m)
const surface = (color = 0xaab6c9, metalness = 0.93, roughness = 0.24, opt = {}) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, ...opt })
const basic = (color, opacity = 1) =>
  new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false, opacity, toneMapped: false })
const emiss = (base, emissive, e = 0.05) => surface(base, 0.3, 0.22, { emissive, emissiveIntensity: e })
function blend(m, a, b, k) {
  m.color.copy(c(a)).lerp(c(b), k)
}
function glass(col = 0xa9d5fa, alpha = 0.13) {
  const mat = new T.MeshPhysicalMaterial({
    color: col,
    metalness: 0.14,
    roughness: 0.045,
    clearcoat: 0.94,
    transparent: true,
    depthWrite: false,
    opacity: alpha,
    side: T.DoubleSide,
    envMapIntensity: 1.36,
  })
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
     vec3 eye=normalize(vViewPosition);
     float rim=pow(max(0.,1.-abs(dot(eye,normal))),2.6);
     float line=1.-smoothstep(.001,.038,abs(dot(normal,vec3(.90,-.034,.19))+.55));
     diffuseColor.a=clamp(diffuseColor.a+.37*rim+.12*line,0.,1.);
     outgoingLight+=vec3(.3,.62,.9)*rim+line*vec3(.79,.93,1.2);
     #include <opaque_fragment>`,
    )
  }
  return mat
}
const yAxis = v(0, 1, 0)
function rod(g, m, a, b, r = 0.014) {
  const d = cyl(g, m, r, 1)
  d.reach = (A, B) => {
    const n = B.clone().sub(A)
    d.position.lerpVectors(A, B, 0.5)
    d.scale.y = max(0.0001, n.length())
    if (n.lengthSq() > 1e-8) d.quaternion.setFromUnitVectors(yAxis, n.normalize())
  }
  d.reach(a, b)
  return d
}
// Halo billboards are anchored in model space. There is no external sprite map.
function halo(g, col, size, x = 0, y = 0, z = 0, star = false) {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    premultipliedAlpha: true,
    uniforms: { tone: { value: c(col) }, power: { value: 0 } },
    vertexShader: `varying vec2 st;void main(){st=uv*2.-1.;vec4 q=modelViewMatrix*vec4(0.,0.,0.,1.);q.xy+=position.xy*vec2(length(modelViewMatrix[0].xyz),length(modelViewMatrix[1].xyz));gl_Position=projectionMatrix*q;}`,
    fragmentShader: `varying vec2 st;uniform vec3 tone;uniform float power;void main(){float d=dot(st,st);float f=pow(max(0.,1.-sqrt(d)),3.8);vec3 lit=tone*(f+.33*exp(-8.*d));
 ${star ? 'lit+=tone*(.67*exp(-abs(st.y)*91.-abs(st.x)*4.)+.42*exp(-abs(st.x)*105.-abs(st.y)*6.))+vec3(.95,.91,.83)*exp(-370.*d);' : ''}
 gl_FragColor=vec4(lit*power,min(1.,max(max(lit.r,lit.g),lit.b)*power));
 }`,
  })
  const o = mesh(g, new T.PlaneGeometry(1, 1), mat, x, y, z)
  o.renderOrder = 8
  o.frustumCulled = false
  o.scale.setScalar(size)
  o.userData.skipBounds = true
  o.gain = (n) => {
    o.visible = n > 0.001
    mat.uniforms.power.value = max(0, n)
  }
  return o
}
function ray(g, col, a, b, w = 0.009) {
  const core = rod(g, basic(col), a, b, w),
    blur = rod(g, basic(col), a, b, w * 3.6)
  core.material.blending = blur.material.blending = T.AdditiveBlending
  core.renderOrder = 6
  blur.renderOrder = 5
  return (f, A, B) => {
    core.material.opacity = f
    blur.material.opacity = f * 0.12
    if (A) {
      core.reach(A, B)
      blur.reach(A, B)
    }
  }
}
function cloud(g, n, geo, m, build) {
  const set = add(g, new T.InstancedMesh(geo, m, n))
  set.frustumCulled = false
  const o = new T.Object3D()
  const update = (p) => {
    for (let i = 0; i < n; i++) {
      o.position.set(0, 0, 0)
      o.rotation.set(0, 0, 0)
      o.scale.setScalar(1)
      const tint = build(i, o, p)
      o.updateMatrix()
      set.setMatrixAt(i, o.matrix)
      if (tint !== undefined) set.setColorAt(i, tint)
    }
    set.instanceMatrix.needsUpdate = true
    if (set.instanceColor) set.instanceColor.needsUpdate = true
  }
  update(0)
  return update
}
function lib(z) {
  const root = new T.Group(),
    r = seeded(636 + z)
  const chrome = surface(0xd0d7e1, 0.94, 0.18),
    dark = surface(0x26313e, 0.74, 0.29),
    brass = surface(0xc39452, 0.92, 0.24),
    cu = surface(0xdf834e, 0.92, 0.26),
    black = surface(0x080c14, 0.33, 0.42),
    white = surface(0xf7f1df, 0.19, 0.23)
  const show = (seek) => ({ root, seek })
  return { root, r, chrome, dark, brass, cu, black, white, show }
}
function plate(g, m, rad, y) {
  cyl(g, m, rad, 0.095, 0, y, 0)
  rim(g, surface(), rad * 0.96, 0.017, 0, y + 0.046, 0)
}
function stand(g, x, y, z, w = 0.23) {
  const m = surface()
  cyl(g, m, w, 0.07, x, y, z)
  cyl(g, m, w * 0.2, 0.35, x, y + 0.17, z)
  rim(g, m, w * 0.6, 0.025, x, y + 0.04, z)
}
function vessel(g, rad = 0.8, h = 1.9, y = 0, seal = false) {
  const body = group(g, 0, y, 0)
  const shell = lathe(body, glass(0x9ad9fc, 0.087), [
    [0.01, -h / 2],
    [rad * 0.91, -h / 2],
    [rad * 0.99, -h / 2 + 0.04],
    [rad, -h / 2 + 0.1],
    [rad, h / 2 - 0.03],
    [rad * 1.02, h / 2],
    [rad * 0.995, h / 2 + 0.022],
  ])
  shell.renderOrder = 4
  rim(body, glass(0xaadaff, 0.55), rad * 1.013, 0.017, 0, h / 2, 0)
  rim(body, glass(0x9fd8ff, 0.52), rad * 0.978, 0.025, 0, -h / 2 + 0.058, 0)
  if (seal) cyl(body, surface(0x45556a, 0.8, 0.27), rad * 1.036, 0.1, 0, h / 2 + 0.03, 0)
  else {
    const m = basic(0xe1fbff, 0.54)
    for (let i = 0; i < 17; i++) {
      const a = -0.76 + rad * 0.079
      const o = box(
        body,
        m,
        i % 4 === 0 ? 0.16 : 0.08,
        0.009,
        0.005,
        rad * 1.003 * sin(a),
        (-0.41 + i * 0.048) * h,
        rad * 1.003 * cos(a),
      )
      o.rotation.y = a
    }
  }
  return body
}
function bath(g, r, h, y, color, opacity = 0.26) {
  const m = surface(color, 0.02, 0.13, {
    transparent: true,
    opacity,
    depthWrite: false,
    side: T.DoubleSide,
    emissive: color,
    emissiveIntensity: 0.26,
  })
  const body = cyl(g, m, r, h, 0, y, 0)
  body.renderOrder = 1
  rim(g, glass(0xe8fcff, 0.38), r, 0.011, 0, y + h / 2, 0).renderOrder = 2
  return m
}
// Refractive caustic bands moving through a liquid or a thin oxide film.
function coat(mat, kind) {
  const t = { value: 0 }
  mat.customProgramCacheKey = () => kind
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.wt = t
    shader.vertexShader =
      'varying vec3 local;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n local=position;')
    shader.fragmentShader =
      'varying vec3 local;uniform float wt;\n' +
      shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
    #include <normal_fragment_maps>
    vec3 q=local;
    float b=sin(q.x*10.+q.y*3.+wt*8.)*.12+sin(q.z*16.+wt)*.03;
    float edge=1.-abs(dot(normal,normalize(vViewPosition)));
    ${
      kind === 'film'
        ? `
    // Thin-film phase depends on internal angle and optical thickness.
    float cost=sqrt(max(.0,1.-(2.*edge-edge*edge)/4.84));
    float h=wt*(141.+q.y*64.+length(q.xy)*12.4+2.2*sin(5.*q.y+q.x*3.));
    vec3 irid=.47+.43*cos(6.283*(4.4*h*cost/vec3(628.,535.,463.)+.36));
    float mark=.48+.52*sin(374.*q.y+q.x*58.+.24*sin(q.x*45.));
    float fine=.74+.26*mark;
    diffuseColor.rgb=mix(diffuseColor.rgb,irid*irid,smoothstep(.03,.29,wt))*fine;
    roughnessFactor*=.74+.37*mark;`
        : kind === 'plate'
          ? `
    float front=smoothstep(-.06,.06,wt*2.6-1.21-q.y-b);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.91,.94,1.),front);
    roughnessFactor-=front*.17;
    totalEmissiveRadiance+=vec3(.40,.69,.99)*exp(-70.*abs(wt*2.6-1.21-q.y-b));`
          : `
    float k=sin(q.y*24.+sin(q.x*22.+wt*18.)+q.z*10.)*.04;
    float f=smoothstep(-.26,.18,wt*2.95-1.36+q.y+.22*cos(q.x*11.+q.y*4.)+b+k);
    vec3 a=vec3(.007,.102,.95);
    diffuseColor.rgb=mix(diffuseColor.rgb,a*(.64+edge+b+k),f);
    totalEmissiveRadiance+=a*(.16+b*.5)*f;
    diffuseColor.a+=f*.27;`
    }
   `,
      )
  }
  return t
}
const recipes = `
39|超导磁悬浮|超导|75deff|冷雾弥漫|磁体浮升|定高旋转|钇钡铜氧陶瓷冷却进入超导态。磁通排斥与钉扎使上方磁体保持悬浮。白雾是空气中水分凝结的微滴。
40|立方氧化锆的火彩|折射|e2c1ff|白光入射|切面分光|光扇扫过|合成立方氧化锆有较强色散，不同颜色的光折射角不同。用放大的彩色光扇标出光路，晶体本身并不发光。
41|铌片上的彩虹|干涉|e177ff|本色金属|干涉色展开|氧化膜定色|阳极氧化使铌表面生成透明薄膜。厚度的细微差别改变反射光的干涉，造出彩色等厚纹。膜厚分布为示意。
42|磷的钼蓝显色|显色|4185ff|淡黄溶液|蓝色卷流|深蓝显色|含磷的钼酸盐体系被还原后，形成含不同价态钼的蓝色物种。用吸光度可测量水中磷酸盐含量。
43|显影的蝴蝶|示踪|52ffd3|探头对焦|记录光子|轮廓显现|锝-99m 示踪剂在甲状腺的分布可由伽马相机重建。光点代表探测事件，蝴蝶状轮廓为人工构造的示意图。
44|钌催化的化学波|振荡|ff9853|溶液均匀|波前扩展|相遇消失|在光敏 BZ 振荡反应中，钌配合物的氧化还原状态周期变化。反应与扩散耦合形成传播的波，屏幕增强了颜色对比。
45|铑的镜面镀层|电镀|e1edff|暖色底材|银白镀层|镜面扫光|首饰表面镀上薄铑层后，暖色基底被明亮的银白色覆盖。这里将镀层前沿放大，方便比较两种金属的光泽。
46|吸氢弯曲的钯梁|传感|f692c6|光杠杆归零|薄膜膨胀|光斑偏移|钯吸收氢后会膨胀。薄膜与衬底的应变不同，使悬臂梁弯曲。反射光斑显示这种微小的变化，图中夸大了弯曲量。
47|生长的银树|置换|b8e4ff|铜丝浸没|银枝伸展|溶液泛蓝|铜交出电子，银离子在铜丝上还原成金属银。银沿尖端长成细密枝晶，进入水中的二价铜离子使溶液呈蓝色。演示压缩了生长时间。
48|量子点的彩虹|荧光|b8f870|暗场样瓶|激发荧光|五色并现|不同尺寸的硒化镉纳米晶在同一光源下发出不同颜色的光。颗粒越大，发光通常越偏红。展品显示整瓶样品的颜色。
49|透明电极除雾|电热|73e3fe|雾滴满窗|透明膜发热|视野恢复|氧化铟锡薄膜透光又导电。通电产生的热让水滴蒸发，透过玻璃可以重新看清后方的彩纹。水滴尺寸经过放大。
50|金属锡刺猬|结晶|beddfa|锌粒表面|锡针长出|梳齿成簇|锌与二价锡盐发生置换反应，金属锡在锌表面析出。放大看，细长的主轴两边还长出了密密的梳齿。演示压缩了生长时间。
51|橙色硫化锑|沉淀|ff872f|透明液体|橙色云团|沉淀下落|三价锑形成的细小硫化锑沉淀呈橙色，悬浮时像浓云。晶型与颗粒大小会改变外观，天然辉锑矿常呈金属灰色。云团形态为示意。
52|温差驱动的风轮|热电|ffae65|两端等温|建立温差|风轮加速|碲化铋热电模块的两面出现温差后可产生电压，带动小电机。红蓝色只表示冷热，电流路径和转速为定性演示。
53|紫色碘蒸气凝华|升华|c481ff|灰黑碘片|紫烟翻卷|冷端生晶|加热时更多碘由固态直接变成紫色蒸气，在较冷的顶面又直接凝成深色晶片。凝华晶体被放大，升华与凝华可同时进行。
54|氙灯蓝白电弧|放电|99ceff|电极暗场|弧光建立|光柱稳定|氙气在电极之间形成高亮等离子体，发出接近日光的白光。展品用蓝白色光晕表现电弧核心与外层的亮度差。
57|含镧玻璃聚焦|折射|8ef0ff|平行光束|镜片移入|会聚成点|氧化镧能提高光学玻璃的折射率。凸透镜使平行光会聚，光线是辅助标记，焦距按展台大小调整。
58|铈铁合金火花雨|燃烧|ffad53|打火轮转动|熔亮碎屑|火星熄落|打火轮刮下细小的含铈合金碎屑。碎屑在空气中迅速氧化，放出的热让它们亮得像一道金色瀑布。拖尾模拟长曝光。
59|护目镜滤掉黄光|滤光|c6e577|钠黄光束|滤片移入|黄色衰减|含镨和钕的混合稀土玻璃能显著吸收钠的黄色发射线。对照光束保留，滤光一侧变暗，光线为示意。
60|磁铁慢落铜管|电磁|78cdff|同步释放|涡流制动|先后抵达|两枚钕铁硼磁体分别落下。右侧铜管中感应出的涡流阻碍运动，磁体下落较慢。管壁以剖视展示，蓝环标记涡流。
61|穿过薄带的信号|测量|9cffaf|薄带移动|厚段遮挡|计数恢复|钷-147 的 β 辐射可用于工业测厚。材料变厚时穿过它的粒子减少，探测端计数降低。光迹为示意，辐射肉眼不可见。
62|钐钴永磁转子|电磁|ffb263|转子静止|磁场换向|连续旋转|钐钴磁体具有良好的高温磁稳定性。定子线圈中变化的电流形成旋转磁场，带动永磁转子。线圈上的光代表激励顺序。
63|紫外灯下的密纹|荧光|ff5079|普通照明|紫外扫过|红纹显现|三价铕配合物能发出鲜红的特征荧光。虚构的防伪纹样随激发区域逐段显现，紫色光带标示不可见的紫外照明。
64|居里点磁摆|磁相变|ffa778|磁体吸住|温度升高|摆锤脱离|金属钆的居里温度接近室温。升温越过这一温度，铁磁性消失，磁铁的吸引力减弱，摆锤在重力作用下摆回。
65|铽的绿色荧光|荧光|61ff93|纳米晶分散液|紫外激发|翠绿荧光|铈、铽共掺的氟化钇钠纳米晶分散在液体中。紫外光激发后，铽离子发出明亮的绿色荧光。
66|磁致伸缩振纹|振动|87c7ff|颗粒散布|合金振动|节线成形|含铽、镝、铁的磁致伸缩合金可把交变磁场变成机械振动。用振动板上的颗粒聚集标出节线，位移和图样为示意。
67|氧化钬换色|变色|f6b485|日光淡黄|光源交替|粉橙色调|氧化钬对不同波长的光有选择性吸收。换成具有特定发射谱的荧光灯，同一份淡黄色粉末会呈现粉橙色。
68|掺铒光纤放大|光通信|ff71bb|弱信号输入|泵浦激励|输出增强|掺铒光纤吸收泵浦光后，可通过受激辐射放大通信波段的信号。蓝色和粉色分别标记泵浦和信号，实际均为近红外。
69|红外变蓝光|上转换|578dff|样品瓶|逐级激发|蓝光上转换|铥镱共掺材料能吸收多个低能光子，发出更高能的蓝光。近红外激发光肉眼不可见。小瓶中的纳米晶分散液发出蓝光。
70|镱原子的冷光云|冷却|8bfcaa|光束交会|俘获聚拢|荧光云团|光学钟研究中，激光与磁场共同作用可俘获冷却的镱。聚集在中心的是一团受激发光的镱蒸气，云团尺度与亮度已放大。
71|成对的闪烁信号|探测|86e0ff|晶环待机|两侧闪光|符合定位|PET 探测环中的含镥闪烁晶体把伽马光子转成可见闪光。近同时触发的晶体给出一条响应线。闪烁与信号被大幅放慢。
72|铪电极等离子弧|放电|80dfff|弧柱靠近|金属熔开|切缝冷却|铪可作等离子切割电极的嵌芯。蓝白色弧柱使工件局部熔化，橙色飞溅是被吹离的工件金属，颜色不代表铪的焰色。
73|钽电容的余光|储能|ffd57a|电容充电|切换回路|灯光渐暗|钽表面的薄氧化层可作为电容器的介质。切换后电容释放储存的能量，灯光由亮转暗。蓝色光带标记储能变化。
75|热电偶的指针|测温|ffae5a|冷端平衡|接点升温|电压上升|不同组成的钨铼合金可配成高温热电偶。热端与参考端存在温差时产生热电势。指针只显示相对变化。
76|锇晶面的闪光|反射|bad9ff|蓝灰晶面|窄光扫过|亮点迁移|结晶锇表面有许多朝向不同的小平面。改变照明方向，满足镜面反射条件的晶面先后亮起。星芒模拟镜头里的高光。
77|铱配合物发光屏|电致发光|b2ff83|像素暗场|逐行点亮|彩色矩阵|参考一款实际的有机发光屏，红蓝子像素使用不同的铱配合物，绿光来自另一种有机发光材料。图案在驱动电路控制下切换，子像素尺寸已放大。
78|铂丝的自持红热|催化|ff8040|线圈暗红|表面放热|持续炽热|铂能加快气体在表面的氧化反应。反应放热维持铂丝红热，即使移去外部热源仍可继续发亮。示意图省略气路。
81|光谱中的绿线|光谱|58ff78|狭缝入光|棱镜分光|绿线显现|克鲁克斯在光谱中发现一条醒目的绿色谱线，借此辨认出铊。展品突出约 535 纳米的特征线，省略弱线。
82|碘化铅黄金雨|结晶|ffcc42|澄清溶液|金片析出|晶雨沉降|碘化铅在热水中溶解度较高。溶液冷却时，金黄色薄片状晶体缓缓析出。晶片翻转时反射灯光，像金雨落下。晶片尺寸已放大，冷却过程已加速。
`
export const metalData = Object.fromEntries(
  recipes
    .trim()
    .split('\n')
    .map((l) => {
      const [z, title, kind, color, a, b, d, note] = l.split('|')
      return [+z, { title, kind, color: '#' + color, stages: [a, b, d], note }]
    }),
)

function jewel(g, m, x = 0, y = 0, z = 0, n = 8) {
  const pts = []
  for (const [h, r, offset] of [
    [-0.82, 0.018, 0],
    [-0.03, 1, 0],
    [0.018, 1, 0.015],
    [0.21, 0.76, 0.45],
    [0.36, 0.54, 0],
  ]) {
    const k = r === 1 ? n * 2 : n
    for (let i = 0; i < k; i++) {
      const a = ((i + offset) * TAU) / k
      pts.push(v(r * cos(a), h, r * sin(a)))
    }
  }
  return mesh(g, new ConvexGeometry(pts), m, x, y, z)
}
function fog(g, r, col, n) {
  const streak = seq(n, () => [halo(g, col, 1), r(), r(0, TAU), r(0.32, 0.94), r(0.3, 0.87)])
  return (p, f) =>
    streak.forEach(([q, u, a, b, d]) => {
      const k = frac(u + p * d * 1.5)
      q.position.set(cos(a + k * 0.5) * b * (1 + k * 0.46), -0.21 - 0.71 * k * k, sin(a + k * 0.5) * b)
      q.scale.set(1.06 + k, k * 0.57 + 0.54, 1)
      q.gain(sin(k * PI) * 0.43 * f)
    })
}
function floating() {
  const { root, r, chrome, black, show } = lib(39)
  const base = group(root, 0, -0.22)
  const ice = surface(0xd2e3f1, 0.13, 0.49)
  cyl(base, ice, 1, 0.23, 0, -0.19)
  rim(base, ice, 0.966, 0.044, 0, -0.055)
  cyl(base, black, 0.67, 0.23)
  rim(base, surface(0x424454), 0.66, 0.018, 0, 0.105)
  cyl(base, surface(0x72bde1, 0.38, 0.085), 0.935, 0.064, 0, -0.065)
  const mag = group(base)
  cyl(mag, chrome, 0.36, 0.27)
  rim(mag, chrome, 0.352, 0.01, 0, 0.123)
  box(mag, black, 0.068, 0.006, 0.164, 0, 0.138, 0.22)
  const vapor = fog(base, r, 0xb5dfff, 50),
    shine = halo(base, 0x75deff, 2.1, 0, 0.03, -0.15)
  root.rotation.x = 0.345
  return show((p) => {
    const rise = s(p, 0.1, 0.48)
    const a = max(0, p - 0.26)
    mag.position.y = 0.252 + rise * 0.675 + 0.091 * sin(27 * a) * exp(-5 * a)
    mag.rotation.set(0, 7 * s(p, 0.24, 1), 0.11 * sin(20 * a) * exp(-6 * a))
    vapor(p, 0.07 + beat(p, 0.04, 0.29, 0.47, 0.99))
    shine.gain(0.35 * rise)
  })
}
function chemical(z) {
  const { root, r, show } = lib(z)
  const g = group(root)
  vessel(g, 0.733, 2.09)
  const m = surface(0xe8dc83, 0.03, 0.165, {
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const tracker = coat(m, 'blue')
  const target = cyl(g, m, 0.709, 1.49, 0, -0.22)
  target.renderOrder = 2
  const plumes = seq(40, () => [
    halo(g, 0x026aff, r(0.55, 1.34)),
    r(0, TAU),
    r(0.08, 0.55),
    r(0.04, 0.4),
    r(0.16, 0.58),
  ])
  const color = 0x075afb
  const dust = seq(985, () => [r(0, TAU), sqrt(r()), r(0.03, 0.44), r(0.25, 0.62), r(0.004, 0.024)])
  const grains = cloud(
    g,
    dust.length,
    new T.IcosahedronGeometry(1, 0),
    surface(color, 0.14, 0.48, { emissive: color, emissiveIntensity: 0.5 }),
    (i, o, p) => {
      const [a, j, d, t, k] = dust[i],
        q = s(p, d, d + t)
      o.position.set(
        0.62 * j * cos(a + q * 3),
        lerp(0.46, -0.88 + ripple(i), q),
        (0.28 + 0.28 * q) * j * sin(a + q * 3),
      )
      o.scale.setScalar(0.0001 + k * 0.4 * s(p, d, d + 0.06))
    },
  )
  function ripple(i) {
    return (1 + sin(i * 17)) * 0.033
  }
  root.rotation.set(0.17, 0.12, 0)
  return show((p) => {
    tracker.value = s(p, 0, 0.79)
    grains(p)
    plumes.forEach(([o, a, b, d, e]) => {
      const f = s(p, d, d + e),
        rad = b
      o.position.set(rad * cos(a + f * 4), lerp(0.42, -0.85, f), rad * sin(a + f * 4))
      o.gain(s(p, d, d + 0.08) * (0.17 + 0.47 * sin(f * PI)))
    })
  })
}
function waves() {
  const { root, show } = lib(44)
  const dish = group(root)
  root.userData.origin = new T.Vector2(...defaultOrigin)
  const m = new T.ShaderMaterial({
    uniforms: { p: { value: 0 }, center: { value: root.userData.origin } },
    side: T.DoubleSide,
    vertexShader: `varying vec2 UV;void main(){UV=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 UV;uniform float p;uniform vec2 center;
   void main(){
    vec2 q=UV+.004*sin(UV.yx*vec2(16.,25.)+p*2.)+.03*sin(UV.yx*vec2(4.,7.)+p*3.);
    float f=length(q-center);
    ${origins.map(([a, b, k]) => 'f=min(f,length(q-vec2(' + a + ',' + b + '))+' + k + ');').join('\n')}
    // Ru-BZ fronts bleach quickly and regain their amber colour slowly.
    // The minimum travel time lets two excitation fronts annihilate.
    float arrival=.034+f*(1.+.1*sin(2.6*q.y+q.x));
    float age=p-${travel}*arrival;
    float cycle=fract(age/${wavePeriod});
    float gate=smoothstep(0.,.014,age);
    float crest=smoothstep(.0,.045,cycle)*(1.-smoothstep(.058,.225,cycle));
    float tail=smoothstep(.0,.091,cycle)*(1.-smoothstep(.091,.57,cycle));
    float speck=fract(sin(dot(floor(UV*263.),vec2(57.73,13.23)))*991.2);
    float rim=smoothstep(.95,1.1,length(UV));
    vec3 ochre=vec3(.606,.367,.047);
    vec3 liq=mix(ochre,vec3(.625,.478,.138),tail*gate);
    liq=mix(liq,vec3(.769,.717,.491),gate*crest);
    liq*=.965+.088*cos(q.x*4.22-q.y)+.078*UV.x+.037*(speck-.5)-.271*rim;
    // Reflection from the inside meniscus and a grazing edge of the dish.
    float bend=1.-smoothstep(.0,.061,abs(length(UV)-1.07));
    float key=.5+.5*cos(atan(UV.y,UV.x)*3.+.64);
    float edge=1.-smoothstep(.0,.017,abs(length(UV)-1.079));
    liq+=vec3(.91,.95,1.)*(.093*bend*key+.33*edge*pow(key,5.));
    liq+=vec3(.047,.051,.067)*smoothstep(.69,.96,dot(UV,vec2(-.36,.86)));
    gl_FragColor=vec4(liq,1.);
   }`,
  })
  const face = mesh(dish, new T.CircleGeometry(1.112, 128), m)
  face.name = 'reaction-surface'
  tor(dish, glass(0x99c2df, 0.66), 1.142, 0.025, 0, 0, 0.102)
  tor(dish, glass(0x99c2df, 0.56), 1.123, 0.022)
  cyl(dish, glass(0xa4bddd, 0.195), 1.123, 0.147, 0, 0, 0.025).rotation.x = PI / 2
  dish.rotation.set(-0.38, 0.19, 0.17)
  return show((p) => {
    m.uniforms.p.value = p
    dish.rotation.z = 0.17 + 0.07 * sin(p * PI)
  })
}
function plateJewel() {
  const { root, r, chrome, brass, show } = lib(45)
  const ring = group(root)
  const plating = surface(0xffba6a, 0.98, 0.245),
    k = coat(plating, 'plate')
  tor(ring, plating, 0.76, 0.143)
  const gem = jewel(ring, surface(0x37b7e5, 0.64, 0.085, { flatShading: true, emissive: 0x073e63 }), 0, 1.02, 0)
  gem.scale.set(0.45, 0.55, 0.45)
  const flashes = []
  seq(16, (f, i) => {
    const a = (i * TAU) / 16,
      x = 0.75 * cos(a),
      y = 0.75 * sin(a)
    const stone = jewel(ring, chrome, x, y, 0.13, 6)
    stone.rotation.x = 1.1
    stone.scale.setScalar(0.077)
    flashes.push(halo(ring, 0xcde7ff, r(0.35, 0.95), x, y, 0.18, true))
  })
  for (let i = 0; i < 4; i++)
    rod(ring, plating, v(0, 0.69, 0), v(0.32 * cos((i * PI) / 2), 1.05, 0.32 * sin((i * PI) / 2)), 0.041)
  const h = halo(ring, 0x72d9ff, 1, 0, 1.01, 0.34, true)
  ring.position.y = -0.14
  ring.rotation.set(0.27, -0.31, -0.47)
  return show((p) => {
    k.value = s(p, 0.08, 0.79)
    flashes.forEach((f, i) => f.gain(exp(-((p - 0.28 - i * 0.038) ** 2) * 1100)))
    ring.rotation.y = -0.52 + 0.9 * s(p, 0.17, 0.99)
    h.gain(pow(max(0, sin((p - 0.6) * 10)), 8) * s(p, 0.54, 0.71))
  })
}
function dots() {
  const { root, dark, chrome, show } = lib(48)
  const m = [0x2bcaff, 0x45ff79, 0xedff39, 0xff8522, 0xff2d3c]
  const row = m.map((col, i) => {
    const g = group(root, (i - 2) * 0.531, 0.05)
    g.name = 'vial-' + i
    const h = i * 0.061 + 1.33
    const vial = vessel(g, 0.221, h, h * 0.5 - 0.87, true)
    cyl(vial, dark, 0.24, 0.14, 0, h / 2 + 0.086)
    rim(vial, chrome, 0.226, 0.012, 0, h / 2 + 0.122)
    const l = bath(vial, 0.215, h * 0.68, -h * 0.092, col, 0.81)
    const glow = halo(vial, col, 1.07, 0, -0.14, 0)
    glow.scale.y = 1.77
    return [glow, l]
  })
  box(root, dark, 2.8, 0.12, 0.64, 0, -0.89, 0)
  box(root, chrome, 2.81, 0.034, 0.66, 0, -0.92, 0)
  root.rotation.set(0.13, -0.23, -0.035)
  return show((p) => {
    row.forEach(([h, m], i) => {
      const gain = root.userData.probe == null ? 1 : Math.round(root.userData.probe * 4) === i ? 1.12 : 0.41
      const e = s(p, 0.04 + i * 0.084, 0.18 + i * 0.084) * (1 - s(p, 0.85, 1) * 0.35)
      h.gain(e * 0.371 * gain)
      m.emissiveIntensity = 0.015 + e * 1.36 * gain
    })
  })
}
function iodine() {
  const { root, r, dark, chrome, show } = lib(53)
  const glassCan = vessel(root, 0.85, 1.96, 0, true)
  cyl(root, chrome, 0.48, 0.18, 0, 1.056)
  rim(root, glass(0x98cfff, 0.63), 0.83, 0.02, 0, 0.961)
  plate(root, dark, 0.976, -1.052)
  const fog = seq(64, () => [halo(root, 0x9c52fa, 1), r(), r(0, TAU), r(0.22, 0.56), r(0.8, 1.32)])
  const bits = seq(470, (_, i) => [
    i < 270,
    r(0, TAU),
    sqrt(r()) * 0.74,
    r(0.032, 0.12),
    r(-1.2, 1.2),
    r(0.32, 0.78),
    r(),
  ])
  let deposits = iodineState(0)
  const needles = cloud(
    root,
    bits.length,
    new T.CylinderGeometry(0.56, 0.83, 1, 6),
    surface(0x453450, 0.81, 0.208, { flatShading: true }),
    (i, o, p) => {
      const [old, a, d, w, k, dt, H] = bits[i]
      const f =
        (old
          ? (deposits.bottom / 288) ** 0.46
          : s(deposits.top / 244, (dt - 0.32) * 1.76, (dt - 0.32) * 1.76 + 0.19)) + 0.0001
      o.position.set(d * cos(a), old ? -0.87 + H * 0.08 : 0.943 - H * 0.12 * f, d * sin(a))
      o.rotation.set(k, a, H)
      o.scale.set(w * f, 0.081 * f, w * 1.54 * f)
    },
  )
  const heat = emiss(0x401e29, 0xff3c21)
  rim(root, heat, 0.721, 0.028, 0, -0.97)
  root.rotation.set(0.17, -0.1, 0)
  return show((p) => {
    deposits = iodineState(p, root.userData.probe ?? 0.85)
    needles(p)
    heat.emissiveIntensity = beat(p) * 3
    for (const [q, u, a, d, sp] of fog) {
      const k = frac(p * sp + u)
      q.position.set(d * cos(a + 4 * k), -0.88 + 1.82 * k, d * sin(a + 4 * k))
      q.scale.set(0.42 + 0.79 * k, 0.91, 1)
      q.gain(sin(k * PI) * beat(p, 0.05, 0.42, 0.66, 0.99) * 0.27)
    }
  })
}
// Ray paths through refracting media. Color coding is restricted to the
// annotations, except when a visible emission or reflection is being shown.
function optics(z) {
  const { root, chrome, black, brass, show } = lib(z)
  const lens = z === 57,
    zircon = z === 40,
    didymium = z === 59
  const g = group(root),
    lamp = group(g, -1.23, 0)
  for (const [x, d, rad, m] of [
    [0, 0.32, 0.245, black],
    [0.106, 0.088, 0.264, chrome],
    [0.18, 0.09, 0.213, brass],
    [0.254, 0.067, 0.113, chrome],
  ]) {
    cyl(lamp, m, rad, d, x, 0, 0).rotation.z = PI / 2
  }
  const source = halo(lamp, z === 59 ? 0xffbe39 : 0xb9eaff, 0.93, 0.29, 0, 0, true)
  const element = group(g)
  const rays = []
  if (zircon) {
    const crystal = diamond(2.16, true)
    const gem = crystal.root
    element.add(gem)
    gem.scale.setScalar(0.792)
    gem.rotation.set(0.51, 0.375, -0.179)
    cyl(g, black, 0.426, 0.116, 0, -0.882)
    cyl(g, chrome, 0.326, 0.026, 0, -0.813)
    for (const sign of [-1, 1]) {
      rod(g, chrome, v(0.173 * sign, -0.81, 0), v(0.487 * sign, -0.351, 0), 0.028)
    }
    const incoming = ray(g, 0xfffde9, v(-0.96, 0.185, 0.13), v(-0.34, 0.112, 0.532), 0.016)
    const origin = v(0.25, -0.039, 0.494)
    const stem = ray(g, 0xe9fdff, v(-0.34, 0.112, 0.532), origin, 0.008)
    const spot = halo(g, 0xffffff, 0.87, ...origin.toArray(), true)
    for (const [i, h] of [0xff2b19, 0xff8448, 0xffdd34, 0x99ff3e, 0x15ebd9, 0x307aff, 0xc765ff].entries()) {
      const line = ray(g, h, origin, v(1.38, 0, 0.18), 0.013)
      const glow = halo(g, h, 0.46)
      rays.push((f, p) => {
        const to = v(1.39, (i - 3) * 0.179 + 0.32 * cos(p * 6), 0.06)
        line(f * 0.041, origin, to)
        glow.position.copy(to)
        glow.gain(f * 0.052)
      })
    }
    root.rotation.x = 0.18
    return show((p) => {
      lamp.position.y = 0.18
      gem.rotation.y = 0.375 + 0.52 * sin(5 * p)
      crystal.setLight(2.1 * p)
      crystal.update(0, s(p, 0.12, 0.49))
      const f = s(p, 0.08, 0.29)
      source.gain(f * 1.09)
      incoming(f * 0.17)
      stem(f * 0.083)
      spot.gain(s(p, 0.1, 0.42) * 0.574)
      rays.forEach((f) => f(s(p, 0.12, 0.39), p))
    })
  }
  if (lens) {
    const len = lathe(element, glass(0x5eaacb, 0.29), [
      [0, -0.179],
      [0.25, -0.161],
      [0.45, -0.139],
      [0.58, -0.089],
      [0.698, -0.041],
      [0.698, 0.04],
      [0.59, 0.09],
      [0.43, 0.139],
      [0.25, 0.16],
      [0, 0.18],
    ])
    len.rotation.z = PI / 2
    tor(element, chrome, 0.7, 0.032).rotation.y = PI / 2
    g.rotation.set(0.19, -0.49, 0)
    lamp.scale.set(1.1, 2.16, 1.1)
    const spot = halo(g, 0xb0ecff, 0.89, 1.1, 0, 0, true)
    for (let i = -4; i <= 4; i++) {
      const a = v(-0.95, 0.121 * i, 0.06),
        b = v(0, 0.121 * i, 0.06),
        front = ray(g, 0x8ce7ff, a, b, 0.007),
        out = ray(g, 0xa7ecff, b, v(1.2, 0.121 * i, 0.06), 0.007)
      rays.push((p, f) => {
        front(0.85)
        out(0.84, b, v(1.32, 0.121 * i * (1 - f * 1.2), 0.06))
      })
    }
    const disc = box(g, glass(0x7fcee4, 0.12), 0.017, 0.68, 0.62, 1.1, 0, 0)
    return show((p) => {
      const k = s(p, 0.04, 0.47)
      element.position.z = -0.89 * (1 - k)
      source.gain(0.64)
      const focus = s(p, 0.27, 0.58)
      rays.forEach((o) => o(p, focus))
      spot.gain(focus * (1.44 + 0.13 * cos(13 * p)))
      disc.material.opacity = 0.1 + 0.21 * focus
    })
  }
  if (didymium) {
    g.rotation.set(0.17, -0.32, 0)
    const filter = box(element, glass(0x613175, 0.54), 0.176, 0.599, 1.152)
    const holder = group(element)
    for (let d of [-1, 1]) box(holder, chrome, 0.18, 0.032, 1.19, 0, 0.29 * d)
    for (let d of [-1, 1]) box(holder, chrome, 0.18, 0.56, 0.039, 0, 0, 0.578 * d)
    const source2 = lamp.clone()
    g.add(source2)
    for (const y of [-0.38, 0.38]) {
      const A = v(-0.95, y, 0),
        B = v(0, y, 0),
        C = v(1.27, y, 0)
      const line = ray(g, 0xffbc0c, A, B, 0.029),
        after = ray(g, 0xffc41d, B, C, 0.032)
      const spot = halo(g, 0xffba18, 0.79, ...C.toArray(), true)
      const detector = cyl(g, chrome, 0.29, 0.069, 1.29, y, 0)
      detector.rotation.z = PI / 2
      rays.push((f) => {
        line(1)
        after(y < 0 ? 1 - 0.94 * f : 1)
        spot.gain(y < 0 ? 1.25 - f * 1.24 : 1.25)
      })
    }
    lamp.position.y = 0.38
    source2.position.y = -0.38
    return show((p) => {
      const k = s(p, 0.085, 0.538)
      source.gain(0.8)
      element.position.y = lerp(-0.83, -0.38, k)
      filter.material.opacity = 0.35 + 0.34 * k
      rays.forEach((o) => o(s(p, 0.28, 0.58)))
    })
  }
  const pts = []
  for (let j = 0; j < 3; j++)
    for (const y of [-0.57, 0.57]) pts.push(v(0.565 * cos((TAU * j) / 3), y, 0.565 * sin((TAU * j) / 3)))
  const prism = mesh(g, new ConvexGeometry(pts), glass(0xc9e6ff, 0.28))
  prism.rotation.set(0.32, 0.5, 0.34)
  const edges = add(g, new T.LineSegments(new T.EdgesGeometry(prism.geometry, 2), basic(0xcddeff, 0.58)))
  edges.rotation.copy(prism.rotation)
  const a = v(-0.95, 0, 0),
    pt = v(0.112, 0.012, 0.01),
    path = ray(g, 0xc3eead, a, pt, 0.017)
  const screen = box(g, black, 0.083, 1.83, 0.56, 1.19, 0, 0)
  for (let i = 0; i < 8; i++) {
    const y = [-0.69, -0.41, -0.23, -0.095, 0.123, 0.244, 0.434, 0.635][i],
      col = [0xa137ff, 0x426dff, 0x3cfff1, 0x36ff6f, 0xe2ff52, 0xffb037, 0xff722b, 0xff3530][i]
    const b = v(1.14, y, 0.19),
      line = ray(g, col, pt, b, i === 3 ? 0.018 : 0.004)
    const spot = halo(g, col, i === 3 ? 0.85 : 0.36, 1.15, y, 0.304, true)
    const m = basic(col)
    box(g, m, 0.096, 0.018, 0.49, 1.147, y, 0.058)
    rays.push((f) => {
      const t = i === 3 ? f : f * 0.137
      line(t)
      spot.gain(t * 1.51)
      m.opacity = t
    })
  }
  screen.rotation.y = -0.11
  g.rotation.set(0.15, -0.15, -0.075)
  return show((p) => {
    const a = s(p, 0.09, 0.39)
    source.gain(a)
    path(a)
    rays.forEach((o) => o(s(p, 0.24, 0.55)))
  })
}
function cantilever() {
  const { root, chrome, brass, black, show } = lib(46)
  const g = group(root)
  box(g, black, 0.38, 1.11, 0.69, -1.19, -0.18)
  box(g, brass, 0.43, 0.07, 0.72, -1.16, -0.17)
  const geo = new T.BoxGeometry(1.9, 0.058, 0.42, 56, 1, 2),
    orig = geo.attributes.position.array.slice()
  const beam = mesh(g, geo, chrome, -0.054, -0.181)
  const src = v(-0.28, 0.96, 0.024),
    probe = group(g, ...src.toArray())
  cyl(probe, black, 0.133, 0.44).rotation.z = PI * 0.235
  const angle = v(0.84, -0.14, 0),
    line = ray(g, 0xff355e, src, angle, 0.01)
  const line2 = ray(g, 0xff355e, angle, v(1.324, 0.7, 0.04), 0.01)
  const glow = halo(g, 0xff3853, 0.57, 0, 0, 0.12, true),
    spot = halo(g, 0xff3552, 0.65, 1.277, 0.69, 0.11, true)
  box(g, black, 0.067, 2.13, 0.69, 1.32, 0, 0)
  for (let i = 0; i < 20; i++)
    box(g, chrome, 0.065, 0.011, i % 4 === 0 ? 0.244 : 0.119, 1.286, -0.94 + i * 0.096, 0.231)
  g.rotation.set(0.22, -0.22, 0)
  return show((p) => {
    const f = beat(p, 0.11, 0.56, 0.68, 0.999),
      h = f * 0.56
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const t = orig[3 * i] / 1.9 + 0.5
      pos.setXYZ(i, orig[3 * i] - 0.113 * f * t * t * t, orig[3 * i + 1] - h * t * t, orig[3 * i + 2])
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
    angle.set(0.83 - 0.101 * f, -0.149 - 0.51 * f, 0.051)
    glow.position.copy(angle)
    glow.position.y += 0.06
    spot.position.y = 0.571 - 1.291 * f
    glow.gain(0.895)
    spot.gain(1.39)
    line(1, src, angle)
    line2(1, angle, spot.position)
  })
}
function xenon() {
  const { root, chrome, black, brass, show } = lib(54)
  const tube = group(root)
  const bulb = lathe(
    tube,
    glass(0x9abfee, 0.12),
    seq(83, (t) => [0.167 + 0.519 * exp(-(((t - 0.5) * 6) ** 2)), t * 2.09 - 1.045]),
  )
  bulb.renderOrder = 6
  for (const k of [-1, 1]) {
    cyl(tube, chrome, 0.198, 0.22, 0, k * 1.06)
    cyl(tube, brass, 0.156, 0.084, 0, k * 1.196)
    for (let j = 0; j < 4; j++) rim(tube, chrome, 0.199, 0.006, 0, k * (1.025 + j * 0.038))
    rim(tube, black, 0.168, 0.018, 0, k * 0.944)
    cyl(tube, chrome, 0.069, 0.61, 0, k * 0.658)
    const pin = mesh(
      tube,
      new T.CylinderGeometry(0.14, k < 0 ? 0.133 : 0.045, 0.221, 48),
      surface(0x7c7f8f),
      0,
      k * 0.296,
    )
    pin.rotation.x = k < 0 ? PI : 0
  }
  const line = ray(tube, 0xe0f6ff, v(0, -0.21, 0), v(0, 0.21, 0), 0.031)
  const arc = ball(tube, emiss(0x4daaff, 0xdffaff), 0.109)
  arc.scale.y = 2.15
  const star = halo(tube, 0x92cfff, 2.37, 0, 0.03, 0.091, true),
    aura = halo(tube, 0x346fff, 2.73)
  const edge = halo(tube, 0xdcfaff, 1.27, 0, -0.16, 0.071, true)
  const flare = halo(tube, 0x486fff, 1.5, 0, 0.08, 0.27)
  flare.scale.set(4, 0.083, 1)
  const tiny = seq(6, (_, i) => ray(tube, 0x487fff, v(), v(1, 1, 0), 0.004))
  const lamp = add(tube, new T.PointLight(0x86ccff, 0, 2.9))
  tube.rotation.set(0.15, 0.24, -0.71)
  return show((p) => {
    const pulse = exp(-((p - 0.222) ** 2) * 1850)
    const f = s(p, 0.168, 0.213) * (0.8 + 0.08 * exp(-((p - 0.55) ** 2) * 12)) + 0.51 * pulse
    arc.visible = f > 0.001
    arc.material.emissiveIntensity = 12 * f
    arc.scale.x = 0.56 + 0.39 * pulse + 0.08 * cos(p * 37)
    arc.position.x = f * (0.013 * sin(49 * p) + 0.006 * sin(171 * p))
    line(f)
    star.gain(f * 2.28 + pulse * 0.68)
    flare.gain(f * 2.1)
    aura.gain(f * 0.79 + pulse * 0.86)
    edge.gain(f * 1.48)
    lamp.intensity = f * 0.46
    for (let i = 0; i < 3; i++) {
      const a = v(0.132 * sin(52 * p + 2 * i), 0.05 * sin(31 * p + 2 * i), 0.145 * cos(21 * p + 3 * i))
      tiny[i * 2](f * 0.44, v(0, -0.17, 0), a)
      tiny[i * 2 + 1](f * 0.44, a, v(0, 0.17, 0))
    }
  })
}
function heater() {
  const { root, dark, brass, show } = lib(49)
  const g = group(root)
  const target = group(g, 0, 0, -0.59)
  for (let i = 0; i < 7; i++) {
    const m = surface(c(0xffffff).setHSL(i / 7, 0.9, 0.54), 0.51, 0.203)
    tor(target, m, 0.137 + i * 0.114, 0.047)
  }
  box(g, glass(0xacdeff, 0.147), 2.17, 1.69, 0.065)
  for (const d of [-1, 1]) {
    box(g, dark, 2.37, 0.066, 0.162, 0, 0.868 * d)
    box(g, brass, 0.092, 1.818, 0.183, d * 1.13, 0)
  }
  const film = basic(0x9bc6d7, 0.38)
  box(g, film, 2.155, 1.664, 0.006, 0, 0, 0.042).renderOrder = 1
  const r = seeded(49),
    drops = seq(1760, () => [r(-1.04, 1.04), r(-0.816, 0.816), r(0.005, 0.034), r(0.015, 0.176)])
  const beads = cloud(
    g,
    drops.length,
    new T.SphereGeometry(1, 7, 5),
    surface(0xe0ffff, 0.38, 0.065, { transparent: true, opacity: 0.61 }),
    (i, o, p) => {
      const [x, y, w, t] = drops[i]
      const scale = w * (1 - s(p, t + abs(x) * 0.31, t + 0.47 + abs(x) * 0.33)) + 0.00005
      o.position.set(x, y, 0.057)
      o.scale.set(scale, scale, scale * 0.39)
    },
  )
  const edge = halo(g, 0xff7a29, 1, 0, 0, 0.18)
  edge.scale.set(0.48, 2.31, 1)
  root.rotation.set(-0.16, 0.23, 0.05)
  return show((p) => {
    film.opacity = 0.56 * (1 - s(p, 0.09, 0.76))
    beads(p)
    edge.position.x = -1 + 2 * s(p, 0.15, 0.76)
    edge.gain(0.58 * beat(p))
    target.rotation.y = 0.16 * sin(3 * p)
  })
}
// Ballistic trails generated from launch time, velocity and gravity. The
// particles are emissive tapered meshes so their depth survives inspection.
function sparks(z) {
  const { root, r, chrome, black, brass, dark, cu, show } = lib(z),
    torch = z === 72
  const carrier = group(root)
  let wheel, arc, slabA, slabB
  if (torch) {
    const jaw = group(carrier, 0, 0.051)
    lathe(jaw, chrome, [
      [0.06, 0.12],
      [0.15, 0.16],
      [0.207, 0.38],
      [0.235, 0.414],
      [0.235, 0.68],
      [0.19, 0.69],
      [0.19, 1.08],
    ])
    cyl(jaw, cu, 0.144, 0.076, 0, 0.128)
    cyl(jaw, black, 0.269, 0.39, 0, 0.79)
    for (let i = 0; i < 7; i++) rim(jaw, dark, 0.265, 0.018, 0, 0.64 + 0.047 * i)
    for (let i = 0; i < 2; i++) {
      const o = box(
        root,
        surface(0x72818e, 0.96, 0.26),
        2.56,
        0.129,
        0.406,
        0,
        -0.084,
        i === 0 ? 0.238 : -0.238,
      )
      if (!i) slabA = o
      else slabB = o
    }
    arc = ray(jaw, 0x7adaff, v(0, 0.16, 0), v(0, -0.2, 0), 0.048)
    root.rotation.x = 0.23
  } else {
    wheel = group(carrier, -0.41, 0.299)
    cyl(wheel, dark, 0.472, 0.42).rotation.x = PI / 2
    cyl(wheel, chrome, 0.332, 0.444).rotation.x = PI / 2
    cyl(wheel, black, 0.164, 0.451).rotation.x = PI / 2
    cyl(wheel, brass, 0.071, 0.471).rotation.x = PI / 2
    tor(wheel, brass, 0.307, 0.012, 0, 0, 0.218)
    for (let i = 0; i < 44; i++) {
      const a = (i * TAU) / 44
      const o = box(wheel, chrome, 0.041, 0.069, 0.379, 0.454 * cos(a), 0.454 * sin(a))
      o.rotation.z = a
    }
    cyl(carrier, dark, 0.108, 0.84, -0.221, -0.579)
    cyl(carrier, brass, 0.157, 0.601, -0.221, -0.792)
    for (let i = 0; i < 7; i++) rim(carrier, chrome, 0.157, 0.014, -0.221, -0.714 - 0.051 * i)
    carrier.position.set(-0.43, 0.24, 0)
    root.rotation.set(0.226, -0.295, -0.19)
  }
  const center = torch ? v(0, 0.003, 0) : v(-0.211, -0.111, 0.031)
  const blast = halo(carrier, torch ? 0x46bfff : 0xff7b12, 2.56, ...center.toArray(), true)
  const flash = halo(carrier, 0xffd869, 1.27, ...center.toArray(), true)
  const lamp = add(carrier, new T.PointLight(torch ? 0x5bbcff : 0xff8316, 0, 3.35), ...center.toArray())
  const glow = seq(26, () => [halo(root, 0xff7e1a, r(0.09, 0.41), 0, 0, 0, true), floor(r(0, 210))])
  const paths = seq(torch ? 1180 : 915, () => {
    const a = r(0, TAU),
      b = pow(r(), 0.46)
    const vx = torch ? cos(a) * r(0.1, 1.27) : r(0.7, 2.28)
    const vy = torch ? -r(0.17, 1.5) : r(-0.44, 1.32)
    return [
      r(),
      vx * b,
      vy * b,
      sin(a) * b * r(0.16, 0.72),
      r(0.165, 0.51),
      r(0.0044, 0.012),
      r(),
      r(0.023, 0.141),
    ]
  })
  const origin = v(),
    vel = v(),
    fire0 = c(0xfff4ac),
    fire1 = c(0xff3804)
  function launch(i, p) {
    const [d, vx, vy, vz, life, w, l, len] = paths[i]
    const k = frac((p + d) / life)
    const dt = p - k * life,
      alive = beat(dt, 0.06, 0.21, 0.57, 0.72)
    if (torch) origin.set(lerp(-0.898, 0.902, s(dt, 0.09, 0.82)), 0, 0)
    else origin.copy(center).add(carrier.position)
    origin.x += vx * k
    origin.y += vy * k - (torch ? 0.971 : 1.34) * k * k
    origin.z += vz * k
    vel.set(vx, vy - 2 * k * (torch ? 0.971 : 1.34), vz)
    return [k, alive, w, len, l]
  }
  const mat = new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.91,
    depthWrite: false,
    blending: T.AdditiveBlending,
    toneMapped: false,
  })
  const trail = cloud(root, paths.length, new T.CylinderGeometry(0.7, 0.041, 1, 4), mat, (i, o, p) => {
    const [k, f, w, len, l] = launch(i, p)
    o.position.copy(origin)
    o.quaternion.setFromUnitVectors(yAxis, vel.normalize())
    const a = max(0.00001, f * (1 - k ** 2))
    o.scale.set(w * a, len * a, w * a)
    return fire0
      .clone()
      .lerp(fire1, clamp(k * 0.86 + l * 0.35))
      .multiplyScalar(0.43 + f * (1 - k) * 1.44)
  })
  return show((p) => {
    const f = beat(p, 0.07, 0.22, 0.64, 0.78)
    if (torch) {
      carrier.position.x = lerp(-0.898, 0.902, s(p, 0.09, 0.82))
      arc(f)
      slabA.position.z = 0.212 + 0.061 * s(p, 0.59, 0.96)
      slabB.position.z = -slabA.position.z
    } else wheel.rotation.z = -10 * s(p, 0.049, 0.752)
    blast.gain(f * (1.36 + 0.15 * sin(40 * p)))
    flash.gain(f * 2.44)
    lamp.intensity = f * 1.31
    trail(p)
    for (const [g, i] of glow) {
      const [k, f] = launch(i, p)
      g.gain(f * (1 - k) * 1.07)
      g.position.copy(origin)
    }
  })
}
function hotWire() {
  const { root, chrome, brass, black, show } = lib(78)
  const sample = group(root)
  const tube = flaskShell(sample, [
    [0.005, -0.97],
    [0.466, -0.974],
    [0.687, -0.97],
    [0.81, -0.908],
    [0.91, -0.77],
    [0.91, -0.31],
    [0.74, 0.157],
    [0.43, 0.557],
    [0.425, 0.657],
    [0.425, 0.846],
    [0.429, 0.907],
    [0.463, 0.96],
    [0.421, 0.98],
    [0.401, 0.947],
  ])
  tube.renderOrder = 6
  rim(sample, glass(0xaee4ff, 0.57), 0.454, 0.021, 0, 0.949)
  cyl(sample, black, 0.451, 0.131, 0, 1.026)
  for (const side of [-1, 1]) {
    cyl(sample, chrome, 0.031, 0.94, side * 0.233, 0.72)
    cyl(sample, brass, 0.06, 0.22, side * 0.233, 1.066)
  }
  const m = emiss(0x999496, 0xff4911)
  // The reaction blooms locally along the helix. Keep the cool return lead reflective.
  const heat = { value: 0 }
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uCoilHeat = heat
    shader.vertexShader =
      'varying vec3 vCoil;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCoil = position;')
    shader.fragmentShader =
      'varying vec3 vCoil; uniform float uCoilHeat;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
      float d = abs(vCoil.y + 0.29 - 0.13 * vCoil.x + 0.036 * vCoil.z);
      float front = 1.0 - smoothstep(0.0, 0.11 + 0.53 * uCoilHeat, d);
      totalEmissiveRadiance *= vec3(0.04 + front, front * front, front * front * front);
      `,
      )
  }
  const coil = tubing(
    sample,
    m,
    seq(330, (t) => v(0.266 * cos(9 * TAU * t + PI), 0.287 - 0.792 * t, 0.266 * sin(9 * TAU * t + PI))),
    0.026,
  )
  const ret = tubing(
    sample,
    surface(0x827c78, 0.83, 0.32),
    [v(-0.266, -0.505, 0), v(0.491, -0.494, 0), v(0.49, 0.122, 0), v(0.227, 0.29, 0)],
    0.021,
  )
  const aura = halo(sample, 0xff5012, 1.76, 0, -0.116, 0.306)
  const highlights = seq(11, (t) => halo(sample, 0xff731a, 0.48, 0.194 * cos(t * 14), 0.255 - t * 0.702, 0.253))
  const lamp = add(sample, new T.PointLight(0xff5f15, 0, 3))
  root.rotation.set(0.19, -0.16, -0.021)
  return show((p) => {
    const f = 0.12 + beat(p, 0.047, 0.342, 0.54, 0.85) * 0.62 + 0.45 * s(p, 0.31, 0.68)
    const active = s(p, 0.036, 0.31) * f
    heat.value = active
    m.emissiveIntensity = active * 5.24
    aura.position.y = -0.29
    aura.gain(active * 0.64)
    lamp.position.set(0, -0.28, 0)
    lamp.intensity = active * 0.91
    highlights.forEach((h) => {
      const d = h.position.y + 0.29
      h.gain(0.67 * active * exp((-d * d) / (0.009 + 0.06 * active)))
    })
  })
}

function pixelMatrix(z) {
  const { root, r, brass, black, dark, chrome, show } = lib(z)
  const image = z === 43,
    card = z === 63,
    oled = z === 77
  const w = card ? 2.656 : 2.32,
    h = card ? 1.46 : 1.951
  box(root, card ? surface(0x142132, 0.38, 0.56) : black, w, h, 0.099)
  for (const k of [-1, 1]) {
    box(root, card ? brass : chrome, w, 0.031, 0.118, 0, k * h * 0.5)
    box(root, card ? brass : chrome, 0.031, h, 0.118, k * w * 0.5)
  }
  for (let i = 0; i < 4; i++)
    cyl(
      root,
      brass,
      0.034,
      0.063,
      (i < 2 ? -1 : 1) * (w / 2 - 0.068),
      (i % 2 ? -1 : 1) * (h / 2 - 0.068),
      0.058,
    ).rotation.x = PI * 0.5
  root.rotation.set(-0.14, -0.231, 0.056)
  if (card) {
    const tracks = []
    for (let k = 0; k < 12; k++) {
      const m = emiss(0x131526, 0xfb072a)
      const shape = seq(260, (t) => {
        const a = TAU * t
        const b = 0.51 + 0.063 * sin(a * 8 + k * 0.38) + 0.081 * cos(3 * a) + 0.086 * cos(k / 3)
        return v(1.86 * b * cos(a), 0.83 * b * sin(a), 0.066 + 0.004 * k)
      })
      tubing(root, m, shape, 0.0041)
      tracks.push(m)
    }
    for (let j = 0; j < 3; j++) {
      const m = emiss(0x251427, 0xea092f)
      tubing(
        root,
        m,
        seq(315, (t) =>
          v(
            0.26 * cos(t * TAU * 3 + j) + 0.081 * cos(t * TAU * 15),
            0.26 * sin(t * TAU * 3 + j) + 0.081 * sin(t * TAU * 15),
            0.13,
          ),
        ),
        0.009,
      )
      tracks.push(m)
    }
    const beam = halo(root, 0x6c51ff, 0.53, 0, 0, 0.263)
    const aura = halo(root, 0xff0037, 2.6, 0, 0, 0.11)
    aura.scale.y = 1.48
    const pins = seq(34, (f, i) => {
      const b = i % 2 ? 1 : -1
      return halo(root, 0xffadc9, 0.113, -1.17 + f * 2.34, b * 0.613, 0.12, true)
    })
    beam.scale.y = 2.17
    return show((p) => {
      const t = s(p, 0.056, 0.67)
      beam.position.x = -1.39 + 2.78 * t
      beam.gain(0.46 * beat(p, 0.074, 0.155, 0.581, 0.718))
      tracks.forEach((m, i) => (m.emissiveIntensity = s(p, 0.08 + i * 0.017, 0.25 + i * 0.017) * 1.64))
      pins.forEach((q, i) => q.gain(s(t, i / 35, i / 35 + 0.04)))
      aura.gain(t * 0.175)
    })
  }
  if (oled) {
    // Choi et al., Movie S1. Separate physical subpixels on one matrix.
    const letters = [
      [30, 17, 17, 30, 20, 18, 17],
      [14, 17, 16, 23, 17, 17, 14],
      [30, 17, 17, 30, 17, 17, 30],
    ]
    const colors = [c(0xff3154), c(0x50ff96), c(0x279aff)]
    const contacts = surface(0x8c8363, 0.81, 0.36)
    for (let j = 0; j < 15; j++) {
      box(root, contacts, 2.19, 0.004, 0.005, 0, (7 - j) * 0.12, 0.056)
      box(root, brass, 0.069, 0.271, 0.012, (j - 7) * 0.11, -1.09, -0.035)
    }
    for (let i = 0; i < 45; i++) box(root, contacts, 0.003, 1.799, 0.005, (i - 22) * 0.046, 0, 0.055)
    const cells = seq(15 * 15 * 3, (_, i) => {
      const col = floor(i / 3) % 15,
        row = floor(i / 45)
      const x = floor((col - 2) / 2),
        y = floor(row / 2)
      return {
        col,
        row,
        channel: i % 3,
        gain: r(0.78, 1.06),
        pattern: letters.map((rows) => (x < 0 || x > 4 ? 0 : (rows[y] >> (4 - x)) & 1)),
      }
    })
    const pixel = cloud(
      root,
      cells.length,
      new T.BoxGeometry(1, 1, 1),
      new T.MeshBasicMaterial({ toneMapped: false }),
      (i, o, p) => {
        const { col, row, channel, gain, pattern } = cells[i]
        const t = clamp(p * 1.09 - row * 0.006)
        const a = s(t, 0.019, 0.054),
          b = s(t, 0.32, 0.361),
          d = s(t, 0.65, 0.687)
        const value = (pattern[0] * (a - b) + pattern[1] * (b - d) + pattern[2] * d) * gain
        o.position.set((col - 7) * 0.138 + (channel - 1) * 0.046, (7 - row) * 0.12, 0.069)
        o.scale.set(0.036, 0.084, 0.012)
        return c(0x081622).lerp(colors[channel], value * [0.63, 0.92, 1][channel])
      },
    )
    const cover = box(root, glass(0xb6c1c2, 0.044), 2.148, 1.822, 0.018, 0, 0, 0.084)
    cover.material.envMapIntensity = 0.28
    const spill = halo(root, 0x74e0ff, 2.57, 0, 0, 0.106)
    return show((p) => {
      pixel(p)
      spill.gain(0.074 * s(p, 0.01, 0.21))
    })
  }
  const np = image ? 76 : 45,
    nq = image ? 61 : 35,
    dots = seq(np * nq, (_, i) => {
      const x = ((i % np) / (np - 1)) * 2 - 1,
        y = (floor(i / np) / (nq - 1)) * 2 - 1
      const shape =
        exp(-((abs(x) - 0.266 - 0.047 * sin(6 * y)) ** 2 / 0.026 + (y * y) / 0.338)) +
        0.68 * exp(-((x * x) / 0.072 + (y + 0.13) ** 2 / 0.014))
      return [x, y, shape, r(), r()]
    })
  const mat = new T.MeshBasicMaterial({ toneMapped: false })
  const pixels = cloud(root, dots.length, new T.BoxGeometry(1, 1, 0.069), mat, (i, o, p) => {
    const [x, y, b, u, phase] = dots[i]
    o.position.set(x * w * 0.452, y * h * 0.436, 0.073)
    const signal = image
      ? pow(clamp(b * 1.42), 0.62) * s(p, 0.031 + 0.64 * u, 0.081 + 0.64 * u)
      : s(p, 0.03 + (y + 1) * 0.176, 0.11 + (y + 1) * 0.176)
    const wave = image
      ? signal * (0.42 + 0.64 * phase)
      : signal * pow(0.5 + 0.5 * sin(x * 8 + p * 8 + y * 11 + sin(p * 11 - x * 7)), 1.34)
    o.scale.set((w / np) * 0.778, (h / nq) * 0.735, 0.31)
    if (image)
      return c(0x091929)
        .lerp(c(0x04baba), wave * 0.89)
        .lerp(c(0xffb33d), s(wave, 0.58, 1))
    return c(0x051813)
      .lerp(c(0xa0ff41), wave)
      .lerp(c(0x1fcfa1), min(0.91, abs(y * signal)))
  })
  const scan = halo(root, image ? 0x73eaff : 0x33fd84, 1.92, 0, 0, 0.17)
  scan.scale.y = 0.204
  const spot = halo(root, image ? 0x1cffae : 0x92f842, 2.091, 0, 0.019, 0.15)
  if (image) {
    box(root, dark, 1.27, 0.187, 0.31, 0, 1.062, -0.003)
    for (let i = 0; i < 6; i++) box(root, chrome, 0.095, 0.075, 0.023, (i - 2.5) * 0.19, 1.061, 0.162)
  } else {
    for (let i = 0; i < 13; i++) box(root, brass, 0.061, 0.288, 0.015, (i - 6) * 0.099, -1.098, -0.035)
  }
  return show((p) => {
    pixels(p)
    scan.position.y = 0.812 - 1.62 * s(p, 0.061, 0.716)
    scan.gain(beat(p, 0.04, 0.13, 0.59, 0.74) * 0.489)
    spot.gain(s(p, 0.013, 0.7) * 0.18)
  })
}
function pipes() {
  const { root, dark, cu, chrome, show } = lib(60)
  const magnets = []
  for (const k of [-1, 1]) {
    const g = group(root, k * 0.594, 0)
    const m = k < 0 ? glass(0xb5efff, 0.153) : cu
    if (k > 0) {
      const wall = mesh(g, new T.CylinderGeometry(0.353, 0.353, 1.73, 80, 1, true, 0.83, TAU - 1.66), m)
      m.side = T.DoubleSide
      for (const x of [-1, 1]) box(g, cu, 0.022, 1.73, 0.043, x * 0.258, 0, 0.234)
    } else cyl(g, m, 0.354, 1.73)
    for (const side of [-1, 1]) rim(g, k === 1 ? cu : chrome, 0.353, 0.031, 0, side * 0.861)
    const bob = group(g)
    cyl(bob, chrome, 0.221, 0.281)
    rim(bob, dark, 0.221, 0.012)
    magnets.push(bob)
    cyl(g, dark, 0.481, 0.11, 0, -1.066)
  }
  const swirls = seq(10, (_, i) => {
    const m = basic(0x50deff)
    const o = mesh(root, new T.TorusGeometry(0.385, 0.008, 8, 72, PI * 1.73), m, 0.594, -0.726 + i * 0.154)
    o.rotation.x = PI / 2
    return o
  })
  root.rotation.set(0.121, 0.071, 0)
  return show((p) => {
    const a = clamp((p - 0.09) * 3.7)
    magnets[0].position.y = 1.002 - 1.864 * a * a + 0.058 * beat(p, 0.36, 0.372, 0.382, 0.408)
    magnets[1].position.y = 1.002 - 1.864 * clamp((p - 0.09) * 1.273)
    swirls.forEach((o, i) => {
      const d = o.position.y - magnets[1].position.y
      o.rotation.z = (d < 0 ? 1 : -1) * (13 * p) + 0.33 * i
      o.material.opacity = 0.195 * exp(-11 * d * d) * beat(p, 0.08, 0.18, 0.78, 0.9)
    })
  })
}
function fan() {
  const { root, cu, black, chrome, brass, show } = lib(52)
  const base = group(root, -0.683, -0.14)
  const hot = emiss(0x844630, 0xff3a04),
    cold = emiss(0x354f6a, 0x416aff)
  for (const k of [-1, 1]) {
    const m = k === 1 ? cold : hot
    box(base, m, 0.995, 0.129, 0.612, 0, 0.293 * k)
    for (let i = 0; i < 9; i++) box(base, m, 0.047, 0.203, 0.56, (i - 4) * 0.116, 0.452 * k)
  }
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 3; j++) {
      box(base, i % 2 === 0 ? black : chrome, 0.129, 0.412, 0.126, (i - 2) * 0.184, 0, (j - 1) * 0.187)
    }
  const rotor = group(root, 0.699, 0.124)
  const resin = surface(0xffb800, 0.047, 0.32)
  const blade = new T.Shape()
  blade.moveTo(0.08, -0.046)
  blade.bezierCurveTo(0.24, -0.01, 0.52, -0.21, 0.616, -0.066)
  blade.bezierCurveTo(0.693, 0.107, 0.35, 0.213, 0.08, 0.054)
  blade.closePath()
  const foil = new T.ExtrudeGeometry(blade, {
    depth: 0.013,
    bevelSize: 0.006,
    bevelThickness: 0.006,
    bevelSegments: 2,
  })
  const trails = seq(7, (f, j) => {
    const pass = group(rotor)
    const finish = j === 0 ? resin : basic(0xffb103, 0)
    for (let k = 0; k < 3; k++) mesh(pass, foil, finish).rotation.set(0.35, 0, (k * TAU) / 3, 'ZXY')
    return { f, pass, finish }
  })
  cyl(root, chrome, 0.159, 0.349, 0.699, 0.124, -0.233).rotation.x = PI / 2
  cyl(root, brass, 0.026, 0.748, 0.699, -0.315, -0.296)
  box(root, black, 0.63, 0.071, 0.483, 0.699, -0.705, -0.29)
  cyl(rotor, black, 0.14, 0.26).rotation.x = PI / 2
  cyl(rotor, brass, 0.083, 0.283).rotation.x = PI / 2
  const leads = []
  for (let k of [-1, 1]) {
    const pts = [
      v(-0.24, 0.064 * k - 0.14, 0),
      v(0.005, 0.64 * k - 0.09, -0.2),
      v(0.614, 0.557 * k, -0.194),
      v(0.681, 0.12, -0.21),
    ]
    tubing(root, k > 0 ? cu : black, pts, 0.027)
    leads.push([new T.CatmullRomCurve3(pts), halo(root, 0x4ad7ff, 0.34, 0, 0, 0, true)])
  }
  const red = halo(base, 0xff430a, 1.59, 0, -0.422, 0.223),
    blue = halo(base, 0x4a88ff, 1.38, 0, 0.44, 0.253)
  root.rotation.set(0.17, -0.17, 0.046)
  return show((p) => {
    const k = s(p, 0.031, 0.511)
    hot.emissiveIntensity = k * 0.45
    cold.emissiveIntensity = k * 0.226
    red.gain(k * 0.648)
    blue.gain(k * 0.82)
    const t = max(0, p - 0.136)
    const speed = 1 - exp(-4.4 * t)
    rotor.rotation.z = (t - speed / 4.4) * 69
    for (const { f, pass, finish } of trails) {
      pass.rotation.z = -f * speed * 0.59
      if (f) finish.opacity = speed * (0.161 - f * 0.13)
    }
    for (const [line, spot] of leads) {
      spot.position.copy(line.getPoint(frac(p * 4)))
      spot.gain(k * 0.79)
    }
  })
}
function magneticPendulum() {
  const { root, chrome, dark, cu, black, brass, show } = lib(64)
  const pivot = group(root, 0, 1.002)
  box(root, dark, 1.77, 0.115, 0.22, 0, 1.077)
  const arm = rod(pivot, cu, v(0, 0, 0), v(0, -1.711, 0), 0.016)
  const specimen = ball(pivot, surface(0xbfc1cb, 0.92, 0.35), 0.203, 0, -1.694)
  cyl(root, brass, 0.071, 0.33, 0, 1.029, 0).rotation.x = PI / 2
  const magnet = group(root, 0.982, -0.496)
  box(magnet, chrome, 0.263, 0.582, 0.67)
  box(magnet, dark, 0.104, 0.478, 0.558, 0.154, 0)
  const temp = basic(0xf04128)
  const led = box(root, temp, 0.039, 0.97, 0.045, -1.02, 0)
  box(root, dark, 0.121, 1.102, 0.112, -1.02, 0, -0.069)
  for (let k = 0; k < 11; k++)
    box(root, brass, k % 5 === 0 ? 0.121 : 0.062, 0.011, 0.025, -1.131, k * 0.089 - 0.45)
  const light = halo(root, 0xff7237, 0.725, -1.02, 0.06, 0.156)
  root.rotation.set(0.142, -0.12, -0.018)
  return show((p) => {
    const k = s(p, 0.06, 0.497),
      dt = max(0, p - 0.486)
    pivot.rotation.z = 0.392 * (cos(dt * 22.4) + 0.148 * sin(dt * 22.4)) * exp(-dt * 3.31)
    led.scale.y = 0.17 + 0.775 * k
    led.position.y = (k - 0.97) * 0.381
    light.position.y = led.position.y + 0.48 * led.scale.y
    temp.color.copy(c(0x5fdbff)).lerp(c(0xff5f36), k)
    light.gain(k * 0.94)
  })
}
function coil(g, material, radius, length, n = 17) {
  const pts = seq(n * 19, (t) => v(radius * cos(TAU * n * t), length * (t - 0.5), radius * sin(TAU * n * t)))
  return tubing(g, material, pts, 0.014)
}
function motor() {
  const { root, dark, brass, cu, chrome, show } = lib(62)
  tor(root, dark, 1.061, 0.094)
  tor(root, chrome, 1.093, 0.022, 0, 0, 0.079)
  const arms = seq(8, (_, i) => {
    const q = group(root),
      a = i * PI * 0.25
    q.rotation.z = a
    const arm = group(q, 0, 0.841)
    box(arm, dark, 0.306, 0.409, 0.275)
    coil(arm, cu, 0.191, 0.319, 10)
    const indicator = halo(arm, 0xff7817, 0.634, 0, 0, 0.24)
    return indicator
  })
  const rotor = group(root)
  cyl(rotor, dark, 0.569, 0.162).rotation.x = PI / 2
  for (let i = 0; i < 4; i++) {
    const arm = group(rotor)
    arm.rotation.z = (i * PI) / 2
    box(arm, chrome, 0.341, 0.19, 0.264, 0, 0.419)
    box(arm, brass, 0.13, 0.061, 0.021, 0, 0.449, 0.142)
  }
  cyl(rotor, brass, 0.185, 0.495).rotation.x = PI / 2
  cyl(rotor, chrome, 0.102, 0.664).rotation.x = PI / 2
  root.rotation.set(0.255, -0.37, 0.055)
  return show((p) => {
    const t = 22 * max(0, p - 0.08) ** 1.45
    rotor.rotation.z = t
    arms.forEach((a, i) => a.gain((0.5 + 0.5 * cos(t * 2 - (i * PI) / 2)) ** 3 * 1.43 * s(p, 0.01, 0.23)))
  })
}
function gauge() {
  const { root, dark, chrome, black, brass, show } = lib(61)
  for (const sign of [-1, 1]) {
    box(root, sign > 0 ? dark : chrome, 1.24, 0.244, 0.63, 0, sign * 0.857)
    for (let j = 0; j < 6; j++) {
      cyl(root, brass, 0.072, 0.133, (j - 2.5) * 0.181, sign * 0.711)
    }
    box(root, black, 0.88, 0.093, 0.042, 0, sign * 0.862, 0.321)
  }
  const roller = group(root)
  for (const k of [-1, 1]) {
    cyl(root, chrome, 0.237, 0.963, k * 1.127, -0.196).rotation.x = PI / 2
    cyl(root, dark, 0.146, 1.02, k * 1.127, -0.196).rotation.x = PI / 2
  }
  const ribbon = box(roller, surface(0xbb7d4a, 0.53, 0.34), 2.79, 0.053, 0.84)
  const fold = box(roller, surface(0xefb870, 0.66, 0.249), 1.001, 0.119, 0.841)
  const rays = seq(9, (t, i) => {
    const x = 0.091 * (i - 4),
      col = 0xb8ff78
    const q = halo(root, col, 0.236, 0, 0, 0, true)
    const top = ray(root, col, v(x, 0.65, 0.031), v(x, 0.065, 0.031), 0.006)
    const bottom = ray(root, col, v(x, 0.015, 0.031), v(x, -0.654, 0.031), 0.005)
    const light = box(root, basic(col), 0.06, 0.066, 0.021, x, -0.856, 0.344)
    return { top, bottom, light, q, x }
  })
  root.rotation.set(0.26, -0.14, 0.016)
  return show((p) => {
    fold.position.x = -1.281 + 2.464 * s(p, 0.05, 0.95)
    for (const [i, m] of rays.entries()) {
      const k = frac(p * 6.5 + i * 0.215)
      const passed = abs(m.x - fold.position.x) > 0.54 || i % 4 === 0
      m.top(0.28)
      m.bottom(passed ? 0.36 : 0.024)
      m.q.position.set(m.x, 0.64 - 1.28 * k, 0.052)
      m.q.gain(k < 0.44 || passed ? 0.81 : 0)
      m.light.material.opacity = passed ? 0.91 : 0.04
    }
  })
}
function vibrations() {
  const { root, r, chrome, dark, brass, cu, show } = lib(66)
  const plate = group(root, 0, 0.22)
  const board = box(plate, dark, 2.06, 0.045, 2.06)
  for (let k of [-1, 1]) {
    box(plate, brass, 2.06, 0.022, 0.012, 0, 0.014, k * 1.023)
    box(plate, brass, 0.012, 0.022, 2.06, k * 1.023, 0.014, 0)
  }
  cyl(root, chrome, 0.235, 0.579, 0, -0.076)
  coil(root, cu, 0.292, 0.442)
  cyl(root, dark, 0.495, 0.15, 0, -0.425)
  const grains = seq(7376, () => {
    const x = r(-0.986, 0.986),
      y = r(-0.986, 0.986)
    let a = x,
      b = y
    for (let i = 0; i < 11; i++) {
      const f = cos(PI * a) * cos(3 * PI * b) - cos(3 * PI * a) * cos(PI * b)
      const dx = PI * (-sin(PI * a) * cos(3 * PI * b) + 3 * sin(3 * PI * a) * cos(PI * b))
      const dy = PI * (-3 * cos(PI * a) * sin(3 * PI * b) + cos(3 * PI * a) * sin(PI * b))
      const t = f / (dx * dx + dy * dy + 0.04)
      a = max(-0.98, min(0.98, a - dx * t))
      b = max(-0.98, min(0.98, b - dy * t))
    }
    return [x, y, a + r(-0.023, 0.023), b + r(-0.023, 0.023), r(0.004, 0.014), r(0.03, 0.33)]
  })
  const sand = cloud(
    plate,
    grains.length,
    new T.IcosahedronGeometry(1, 0),
    surface(0xf8ddac, 0.78, 0.11),
    (i, o, p) => {
      const [x, y, a, b, w, t] = grains[i],
        f = s(p, t, t + 0.48)
      o.position.set(lerp(x, a, f), 0.034 + 0.041 * abs(sin(p * 138 + i)) * sin(f * PI), lerp(y, b, f))
      o.scale.setScalar(w)
    },
  )
  root.rotation.set(0.985, 0.147, 0.133)
  return show((p) => {
    plate.position.y = 0.226 + 0.018 * sin(p * 101) * beat(p)
    sand(p)
  })
}
function holmium() {
  const { root, r, chrome, dark, show } = lib(67)
  const dish = group(root, 0, -0.015)
  const tray = cyl(dish, chrome, 0.96, 0.151)
  rim(dish, chrome, 0.921, 0.044, 0, 0.092)
  const mat = surface(0xf8eaa6, 0.06, 0.78)
  cyl(dish, mat, 0.884, 0.061, 0, 0.095)
  const grains = seq(2130, () => [sqrt(r()) * 0.856, r(0, TAU), r(0.012, 0.042)])
  cloud(dish, grains.length, new T.DodecahedronGeometry(1, 0), mat, (i, o, p) => {
    const [d, a, w] = grains[i]
    o.position.set(d * cos(a), 0.141 + 0.157 * (1 - d), d * sin(a))
    o.scale.setScalar(w)
    o.rotation.y = a
  })
  dish.rotation.x = 0.92
  const lights = []
  for (const k of [-1, 1]) {
    const m = emiss(0x434951, k > 0 ? 0xffafb2 : 0xb6e5ff)
    cyl(root, m, 0.063, 1.08, 1.114 * k, 0.142)
    for (const s of [-1, 1]) cyl(root, dark, 0.084, 0.126, 1.114 * k, 0.142 + 0.54 * s)
    const haze = halo(root, k > 0 ? 0xff8464 : 0x9dc8ff, 1.32, 1.11 * k, 0.115, 0.135)
    haze.scale.y = 2.564
    lights.push([m, haze])
  }
  root.rotation.set(0.185, 0.08, -0.106)
  return show((p) => {
    const f = s(p, 0.13, 0.57)
    blend(mat, 0xf8e69b, 0xfa8560, f)
    lights.forEach(([m, q], i) => {
      const k = i === 0 ? 1 - f : f
      m.emissiveIntensity = k * 0.831
      q.gain(k * 0.819)
    })
  })
}
function dispersions(z) {
  const { root, dark, chrome, show } = lib(z)
  const blue = z === 69
  const sample = group(root, 0, 0.029)
  const fill = dispersion(sample, blue)
  if (blue) {
    const cap = surface(0x393641, 0.06, 0.677)
    cyl(sample, cap, 0.28, 0.219, 0, 0.779)
    rim(sample, dark, 0.276, 0.017, 0, 0.686)
    for (let j = 0; j < 68; j++) {
      const a = (j * TAU) / 68
      box(sample, cap, 0.012, 0.177, 0.012, 0.28 * cos(a), 0.781, 0.28 * sin(a)).rotation.y = -a
    }
    rim(sample, chrome, 0.264, 0.007, 0, 0.631)
  } else {
    const etch = new T.MeshBasicMaterial({
      color: 0xb2c8de,
      transparent: true,
      opacity: 0.231,
      depthWrite: false,
    })
    for (let i = 0; i < 21; i++) {
      const arc = i % 4 === 0 ? 0.27 : 0.103
      const line = mesh(sample, new T.TorusGeometry(0.585, 0.0031, 5, 16, arc), etch, 0, -0.487 + i * 0.056, 0)
      line.rotation.order = 'YXZ'
      line.rotation.set(-PI / 2, -0.72, 0)
    }
  }
  const tone = blue ? 0x5247ff : 0x70ff24
  const light = add(root, new T.PointLight(tone, 0, 2.62, 1.8), -0.216, -0.472, 0.379)
  plate(root, dark, blue ? 0.745 : 0.947, -0.903)
  const haloBottom = halo(root, tone, blue ? 1.06 : 1.874, 0, -0.744, 0.08)
  const emitter = group(root, -1.076, 0.71)
  const stalk = group(root, -1.192, -0.902, -0.218)
  cyl(stalk, dark, 0.178, 0.083)
  cyl(stalk, chrome, 0.031, 1.733, 0, 0.867)
  cyl(stalk, dark, 0.074, 0.152, 0, 1.681)
  cyl(stalk, chrome, 0.035, 0.271, 0.046, 1.681, 0.107).rotation.set(1.571, 0, -0.456)
  cyl(stalk, dark, 0.055, 0.034, 0.107, 1.681, 0.229).rotation.x = PI / 2
  emitter.rotation.z = blue ? -0.837 : -0.593
  cyl(emitter, dark, 0.109, 0.422)
  for (const h of [-0.151, -0.111, 0.157]) cyl(emitter, chrome, 0.119, 0.022, 0, h)
  const aperture = emiss(0x13142e, blue ? 0x13142e : 0x6134ff)
  cyl(emitter, aperture, 0.089, 0.019, 0, -0.211)
  root.rotation.set(blue ? 0.187 : 0.111, blue ? -0.101 : 0.067, 0)
  return show((p) => {
    const k = s(p, 0.129, blue ? 0.432 : 0.275)
    fill(k)
    aperture.emissiveIntensity = k * 0.449
    light.intensity = k * (blue ? 0.065 : 0.177)
    haloBottom.gain(k * (blue ? 0.088 : 0.156))
  })
}
function opticalFibre() {
  const { root, chrome, black, brass, show } = lib(68)
  const helix = seq(360, (t) => v(-0.823 + t * 1.646, 0.559 * cos(t * TAU * 8), 0.559 * sin(t * TAU * 8)))
  const pts = [v(-1.35, 0.56, 0), v(-0.95, 0.56, 0), ...helix, v(0.91, 0.56, 0), v(1.41, 0.56, 0)]
  const fiber = emiss(0xd3959d, 0xff2083)
  tubing(root, fiber, pts, 0.025)
  const path = new T.CatmullRomCurve3(pts),
    pulses = seq(23, (_, i) => halo(root, 0xff3884, 0.322, 0, 0, 0, true))
  const source = ray(root, 0x3e74ff, v(-1.173, -0.586, 0.019), v(-0.917, 0.555, 0), 0.017)
  for (const k of [-1, 1]) {
    cyl(root, black, 0.154, 0.256, k * 1.208, 0.56).rotation.z = PI / 2
    cyl(root, brass, 0.161, 0.055, k * 1.087, 0.56).rotation.z = PI / 2
    cyl(root, chrome, 0.604, 0.079, k * 0.939, -0.033).rotation.z = PI / 2
  }
  cyl(root, black, 0.336, 1.81, 0, 0, -0.02).rotation.z = PI / 2
  const input = halo(root, 0xf436ad, 0.43, -1.327, 0.566, 0, true)
  const output = halo(root, 0xff56b3, 1.27, 1.334, 0.569, 0, true)
  const blue = halo(root, 0x296aff, 0.916, -1.186, -0.516, 0)
  root.rotation.set(0.23, 0.34, 0.249)
  return show((p) => {
    const k = s(p, 0.056, 0.415)
    source(k)
    blue.gain(0.58 * k)
    fiber.emissiveIntensity = 0.015 + 0.572 * k
    input.gain(0.8)
    output.gain(0.02 + s(p, 0.32, 0.724) * (1.211 + 0.39 * cos(p * 47)))
    pulses.forEach((q, i) => {
      const f = frac(i / 23 + p * 1.54)
      q.position.copy(path.getPoint(f))
      q.gain((0.12 + f) * k)
    })
  })
}

function anodize() {
  const { root, brass, dark, chrome, show } = lib(41)
  const m = surface(0xbfc2da, 0.74, 0.27),
    film = coat(m, 'film'),
    coin = group(root)
  mesh(coin, new T.CylinderGeometry(0.969, 0.969, 0.074, 144).rotateX(PI / 2), m)
  tor(coin, chrome, 0.952, 0.021, 0, 0, 0.037)
  for (const radius of [0.19, 0.22, 0.64, 0.87, 0.9]) tor(coin, dark, radius, 0.003, 0, 0, 0.036)
  for (let i = 0; i < 72; i++) {
    const a = (i * PI) / 36,
      r = 0.841,
      o = box(coin, brass, 0.008, i % 6 ? 0.041 : 0.09, 0.011, r * sin(a), r * cos(a), 0.038)
    o.rotation.z = -a
  }
  box(coin, brass, 0.265, 0.289, 0.147, 0, 0.979, 0)
  tor(coin, chrome, 0.067, 0.011, 0, 0.992, 0.073)
  stand(root, 0, -1.16, 0, 0.61)
  const hoopMat = surface(0xaea7b1, 0.79, 0.218)
  const hoopFilm = coat(hoopMat, 'film')
  // Open wire samples have a much broader range of viewing angles.
  const rings = []
  for (let i = 0; i < 3; i++) {
    const o = mesh(
      root,
      new T.TorusGeometry(0.149, 0.022, 24, 78, TAU - 0.126),
      hoopMat,
      -1.188,
      -0.436 + i * 0.302,
      0.116,
    )
    o.rotation.set(0.013, i % 2 ? 1.028 : -0.151, -0.6)
    rings.push(o)
  }
  cyl(root, chrome, 0.014, 0.67, -1.188, 0.659, 0.116)
  cyl(root, brass, 0.077, 0.06, -1.188, 0.977, 0.116)
  const flare = halo(coin, 0xffcbff, 0.885, 0, 0, 0.12, true)
  return show((p) => {
    film.value = s(p, 0.034, 0.862)
    hoopFilm.value = film.value * 0.767
    rings.forEach((o, i) => (o.rotation.y = (i % 2 ? 1.028 : -0.151) + 0.291 * cos(4.67 * p)))
    coin.rotation.set(-0.17 + 0.233 * sin(p * PI), 0.415 * cos(p * 6), -0.116)
    flare.position.set(0.949 * sin(p * 5), 0.949 * cos(p * 5), 0.122)
    flare.gain(0.037 + 0.173 * pow(cos(p * 9), 6))
  })
}
function trap() {
  const { root, dark, cu, chrome, show, r } = lib(70)
  const rays = []
  ball(root, glass(0xb2ffea, 0.052), 0.744)
  for (let i = 0; i < 3; i++) {
    const g = group(root)
    if (i === 1) g.rotation.z = PI / 2
    if (i === 2) g.rotation.x = PI / 2
    for (const k of [-1, 1]) {
      cyl(g, dark, 0.199, 0.36, 0, k * 0.939, 0)
      for (let j = 0; j < 6; j++) rim(g, chrome, 0.191, 0.022, 0, k * (0.79 + j * 0.06), 0)
      cyl(g, chrome, 0.258, 0.056, 0, k * 0.744, 0)
      cyl(g, cu, 0.124, 0.31, 0, k * 1.05, 0)
      cyl(g, dark, 0.083, 0.32, 0, k * 1.05, 0)
      rays.push(ray(g, 0x8bff34, v(0, k * 0.716, 0), v(), 0.012))
    }
  }
  for (const k of [-1, 1]) for (let i = 0; i < 6; i++) rim(root, cu, 0.656, 0.026, 0, k * (0.44 + 0.047 * i), 0)
  const a = halo(root, 0x95ff25, 1.8, 0, 0, 0, true),
    puffs = seq(30, () => ({
      h: halo(root, 0x8eff5f, r(0.17, 0.356)),
      x: r(-0.28, 0.28),
      y: r(-0.208, 0.208),
      z: r(-0.19, 0.19),
    }))
  root.rotation.set(0.31, 0.55, -0.47)
  return show((p) => {
    const k = s(p, 0.17, 0.574),
      l = s(p, 0.018, 0.232)
    rays.forEach((f) => f(0.68 * l))
    a.gain((0.23 + 0.91 * k) * l)
    puffs.forEach(({ h, x, y, z }, i) => {
      h.position
        .set(x + 0.034 * sin(14 * p + i), y + 0.043 * cos(i + 11 * p), z)
        .multiplyScalar(1.57 - 1.14 * k)
      h.gain(l * (0.126 + 0.947 * k))
    })
  })
}
function pet() {
  const { root, chrome, dark, show } = lib(71)
  const ring = group(root)
  for (const u of [-0.18, 0.18]) tor(ring, chrome, 1.119, 0.058, 0, 0, u)
  tor(ring, dark, 1.08, 0.144)
  const blocks = seq(48, (u, i) => {
    const a = (i * PI) / 24,
      m = emiss(0x9bb1c8, 0x3bcdff)
    const o = box(ring, m, 0.113, 0.243, 0.277, 0.895 * sin(a), 0.895 * cos(a), 0)
    o.rotation.z = -a
    return [m, halo(ring, 0x5cd9ff, 0.879, o.position.x, o.position.y, 0.154, true)]
  })
  const paths = [1, 9, 16, 5, 21, 12, 18, 3, 14].map((i, j) => {
    const a = (i * PI) / 24,
      x = 0.846 * sin(a),
      y = 0.846 * cos(a)
    return { i, draw: ray(ring, 0x6be6ff, v(x, y, 0), v(-x, -y, 0), 0.006), t: 0.105 + j * 0.085 }
  })
  const source = halo(ring, 0xdcffff, 0.56, 0, 0, 0, true)
  root.rotation.set(0.176, 0.344, 0.09)
  return show((p) => {
    blocks.forEach(([m, h]) => {
      m.emissiveIntensity = 0.04
      h.gain(0)
    })
    let amp = 0
    for (const { i, draw, t } of paths) {
      const f = beat(p, t, t + 0.015, t + 0.039, t + 0.145)
      draw(f + 0.135 * s(p, t, t + 0.039))
      amp = max(f, amp)
      for (const id of [i, i + 24]) {
        blocks[id][0].emissiveIntensity = 5 * f
        blocks[id][1].gain(f * 1.14)
      }
    }
    source.gain(0.23 + amp)
    ring.rotation.z = -0.312 * p
  })
}
function capacitor() {
  const { root, cu, chrome, dark, brass, show } = lib(73)
  box(root, dark, 2.58, 0.156, 1, 0, -0.79, 0)
  const amber = surface(0xfca52c, 0.24, 0.26)
  box(root, amber, 0.934, 1.216, 0.668, -0.61, 0.074, 0)
  box(root, dark, 0.93, 0.114, 0.677, -0.61, 0.47, 0)
  for (const k of [-1, 1]) box(root, chrome, 0.217, 0.277, 0.395, -0.61 + k * 0.266, -0.607, 0)
  const bars = seq(
    10,
    (f) => box(root, emiss(0x162b41, 0x218eff), 0.585, 0.043, 0.015, -0.61, -0.36 + f * 0.667, 0.339).material,
  )
  const bulb = group(root, 0.651, -0.035, 0)
  cyl(bulb, chrome, 0.243, 0.478, 0, -0.463, 0)
  for (let i = 0; i < 6; i++) rim(bulb, brass, 0.248, 0.029, 0, -0.582 + 0.051 * i, 0)
  lathe(bulb, glass(0xffdabe), [
    [0.24, -0.232],
    [0.266, -0.123],
    [0.34, 0.01],
    [0.454, 0.182],
    [0.485, 0.331],
    [0.462, 0.491],
    [0.41, 0.6],
    [0.311, 0.695],
    [0.157, 0.766],
    [0.001, 0.79],
  ])
  for (let k of [-1, 1]) rod(bulb, cu, v(0.08 * k, -0.278, 0), v(0.245 * k, 0.35, 0), 0.018)
  const fil = emiss(0x956643, 0xff8929)
  tubing(
    bulb,
    fil,
    seq(190, (f) =>
      v((f - 0.5) * 0.49, 0.355 + 0.042 * sin(f * TAU * 12) - 0.076 * sin(f * PI), 0.038 * cos(f * TAU * 12)),
    ),
    0.011,
  )
  const glow = halo(bulb, 0xffae42, 2.631, 0, 0.266, 0.057, true)
  const light = add(root, new T.PointLight(0xffae42, 0, 2), 0.6, 0.309, 0.029)
  const lever = rod(root, cu, v(-0.28, -0.688, 0.357), v(0.529, -0.619, 0.357), 0.032)
  root.rotation.set(0.155, -0.269, 0.013)
  return show((p) => {
    const f = s(p, 0.392, 0.44),
      k = s(p, 0.025, 0.382) * (1 - f) + f * exp(-5 * max(0, p - 0.44))
    lever.reach(v(-0.28, -0.688, 0.357), v(0.524, -0.374 - 0.314 * f, 0.357))
    bars.forEach((m, i) => (m.emissiveIntensity = 0.012 + 3.3 * clamp(k * 10 - i)))
    const brightness = pow(k, 1.68) * f
    fil.emissive.setRGB(1, 0.045 + 0.48 * k * k, 0.004 + 0.19 * brightness)
    fil.emissiveIntensity = 23 * brightness
    glow.gain(1.76 * brightness)
    light.color.copy(fil.emissive)
    light.intensity = 1.28 * brightness
  })
}
function thermocouple() {
  const { root, chrome, white, black, cu, dark, show } = lib(75)
  const dial = group(root, 0.53, 0.155, 0)
  cyl(dial, dark, 0.788, 0.36).rotation.x = PI / 2
  cyl(dial, white, 0.724, 0.044, 0, 0, 0.186).rotation.x = PI / 2
  tor(dial, chrome, 0.741, 0.043, 0, 0, 0.195)
  const red = surface(0xcf2714, 0.22, 0.216)
  for (let i = -20; i <= 20; i++) {
    const a = i * 0.063
    box(
      dial,
      i > 12 ? red : black,
      0.014,
      i % 5 ? 0.057 : 0.11,
      0.008,
      0.598 * sin(a),
      0.598 * cos(a) - 0.108,
      0.217,
    ).rotation.z = -a
  }
  const needle = group(dial, 0, -0.102, 0.227)
  box(needle, red, 0.027, 0.668, 0.019, 0, 0.236, 0)
  ball(needle, black, 0.067)
  const tip = emiss(0x40332c, 0xff4c0c),
    hot = halo(root, 0xff8438, 1.242, -0.842, 0.344, 0, true)
  for (const k of [-1, 1]) {
    const x = -0.842 + k * 0.126
    tubing(
      root,
      k < 0 ? cu : chrome,
      [
        v(0.476 + k * 0.224, -0.551, 0),
        v(0.208 + k * 0.24, -0.835, k * 0.151),
        v(x, -0.692, 0),
        v(x, -0.211, 0),
        v(x, 0.128, 0),
      ],
      0.024,
    )
    rod(root, tip, v(x, 0.128, 0), v(-0.842, 0.344, 0), 0.03)
  }
  ball(root, tip, 0.079, -0.842, 0.344, 0)
  const loop = emiss(0x622c13, 0xff5f11)
  tubing(
    root,
    loop,
    seq(211, (f) => v(-0.842 + 0.301 * sin(f * TAU * 5), 0.063 + f * 0.517, 0.301 * cos(f * TAU * 5))),
    0.03,
  )
  root.rotation.set(0.124, 0.193, -0.069)
  return show((p) => {
    const k = s(p, 0.095, 0.642)
    needle.rotation.z = 1.193 - 2.318 * s(p, 0.231, 0.724)
    hot.gain(k * 1.45)
    tip.emissiveIntensity = k * 9
    loop.emissiveIntensity = 4 * s(p, 0.065, 0.385)
  })
}
function osmium() {
  const { root, dark, r, show } = lib(76)
  const disk = group(root)
  plate(disk, dark, 1.122, 0)
  const mat = surface(0xa6c7fa, 0.966, 0.147, { flatShading: true })
  const flecks = []
  cloud(disk, 1250, new T.IcosahedronGeometry(1, 0), mat, (i, o) => {
    const a = i * 2.39996323,
      d = sqrt(i / 1250) * 1.012
    o.position.set(d * sin(a), r(0.075, 0.143), d * cos(a))
    o.rotation.set(r(-0.78, 0.78), a, r(-0.45, 0.45))
    o.scale.set(r(0.052, 0.135), r(0.047, 0.103), r(0.073, 0.145))
    if (i % 31 === 0)
      flecks.push([
        halo(disk, 0xb9e5ff, r(0.28, 0.975), o.position.x, 0.247, o.position.z, true),
        o.position.x,
        r(0, 0.19),
      ])
  })
  const beam = add(root, new T.PointLight(0xd8ecff, 1.81, 2))
  return show((p) => {
    disk.rotation.set(1.019 + 0.205 * sin(p * 5.1), -0.142 + 0.28 * sin(p * 3), 0.176)
    const x = lerp(-1.216, 1.244, p)
    beam.position.set(x, 0.487, 1.047)
    for (const [h, u, k] of flecks) h.gain(1.04 * exp(-191 * (x - u + k) ** 2))
  })
}

const builders = {
  39: floating,
  40: optics,
  41: anodize,
  42: chemical,
  43: pixelMatrix,
  44: waves,
  45: plateJewel,
  46: cantilever,
  47: silverTree,
  48: dots,
  49: heater,
  50: tin,
  51: antimony,
  52: fan,
  53: iodine,
  54: xenon,
  57: optics,
  58: sparks,
  59: optics,
  60: pipes,
  61: gauge,
  62: motor,
  63: pixelMatrix,
  64: magneticPendulum,
  65: dispersions,
  66: vibrations,
  67: holmium,
  68: opticalFibre,
  69: dispersions,
  70: trap,
  71: pet,
  72: sparks,
  73: capacitor,
  75: thermocouple,
  76: osmium,
  77: pixelMatrix,
  78: hotWire,
  81: optics,
  82: rain,
}
export function metallab(z) {
  const exhibit = builders[z](+z)
  exhibit.seek(0)
  return exhibit
}
