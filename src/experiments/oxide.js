import * as T from 'three'
import { mesh, v, seed, s, tau, metal } from './energy.js'

const { sin, cos, max, min } = Math

// Neutral density is applied *before* tone mapping. This matters at the
// reaction front, where a clipped white area can span many stops. Keep
// a small amount of fill on the clamp so it is still possible to aim.
export function filtered(root, density, fill) {
  const materials = new Set()
  root.traverse((o) => {
    const m = o.material
    if (!m?.isMeshStandardMaterial || materials.has(m)) return
    materials.add(m)
    const shaderHook = m.onBeforeCompile.bind(m)
    const cache = m.customProgramCacheKey()
    m.customProgramCacheKey = () => cache + '_exposure_mg'
    m.onBeforeCompile = (sh, renderer) => {
      shaderHook(sh, renderer)
      sh.uniforms.stops = density
      sh.uniforms.fillMg = fill
      sh.fragmentShader =
        'uniform float stops,fillMg;\n' +
        sh.fragmentShader.replace(
          '#include <opaque_fragment>',
          `float transmissionMg=exp2(-10.*stops);
        // Direct light, reflected light and hot particles have different
        // intensities. Residual fill affects only the non-emitting parts.
        outgoingLight=max(vec3(0.),outgoingLight-totalEmissiveRadiance)*
            max(.0021,.205*transmissionMg*fillMg)+totalEmissiveRadiance*transmissionMg;
        // Shoulder on the exposed flakes. Keep the hue of the brighter
        // edge grains as they approach saturation behind the filter.
        float peakMg=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
        outgoingLight/=1.+3.558*peakMg*stops;
        #include <opaque_fragment>`,
        )
    }
  })
}

// Brittle MgO lifts as long broken laminae. The curled strips remain
// attached to the actual moving, deforming edge of the band. Sampling the
// band per row avoids interpolating across the empty space between turns.
export function oxideEdges(root, foil, rows, stride, width, progress) {
  const r = seed(4091)
  const pieces = []
  const indices = []
  const tex = []
  const material = metal(0xcacac2, 0.88, 0.01, { side: T.DoubleSide })
  const geometry = new T.BufferGeometry()
  const columns = 4
  let offset = 0
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 98; j++) {
      const start = Math.floor(r() * (rows - 15))
      const size = 0.006 + 0.061 * r() ** 1.39
      const n = 3 + Math.floor(r() * 12)
      const lip = r() < 0.5 ? -1 : 1
      const pos = sign > 0 ? width : 0
      const arc = 1.02 + 3.35 * r()
      const th = r() * tau
      const heat = r()
      const chips = []
      for (let i = 0; i <= n; i++) {
        const f = i / n
        const shape = (0.27 + 0.83 * sin(Math.PI * f) ** 0.63) * (0.67 + r() * 0.5)
        chips.push({ size: shape * size, arc: arc + sin(f * 2.31 + th), zig: r() })
        for (let b = 0; b < columns; b++) {
          tex.push((start + i) / rows, b / (columns - 1), heat, f)
          if (b && i)
            indices.push(
              offset - columns - 1,
              offset - 1,
              offset,
              offset - columns - 1,
              offset,
              offset - columns,
            )
          offset++
        }
      }
      pieces.push({ start, pos, lip, sign, chips })
    }
  }
  const a = new T.BufferAttribute(new Float32Array(offset * 3), 3)
  a.setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position', a)
  geometry.setAttribute('age', new T.Float32BufferAttribute(tex, 4))
  geometry.setIndex(indices)
  material.onBeforeCompile = (sh) => {
    sh.uniforms.front = progress
    sh.vertexShader =
      'attribute vec4 age; varying vec4 scaleAge;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nscaleAge=age;')
    sh.fragmentShader =
      'uniform float front; varying vec4 scaleAge;\n' +
      sh.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        float offsetMg=front-scaleAge.x;
        float seedMg=scaleAge.z;
        float grainMg=fract(sin(floor(scaleAge.x*2418.)*1.31+floor(scaleAge.y*19.)*.819)*2456.2);
        float slit=sin(scaleAge.w*17.+seedMg*11.+scaleAge.y*2.)+grainMg*.48;
        if(slit<-.65&&scaleAge.y>.43||offsetMg<-.01)discard;
        diffuseColor.rgb*=(.28+.61*seedMg+.3*grainMg)*(.66+.5*scaleAge.y);
      `,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
        #include <emissivemap_fragment>
        float heatMg=exp(-abs(offsetMg-.009)*49.);
        float flicker=.65+.35*cos(291.*front+21.*seedMg+9.*scaleAge.w);
        float edgeMg=smoothstep(.55,.98,scaleAge.y);
        float lineMg=exp(-abs(slit-.21)*14.);
        totalEmissiveRadiance+=vec3(1230.,798.,412.)*heatMg*heatMg*
          (lineMg*.55+edgeMg*.71+.022)*flicker*(.22+seedMg+grainMg);
        totalEmissiveRadiance+=vec3(.72,.14,.02)*heatMg;
      `,
        )
  }
  const chip = mesh(root, geometry, material)
  chip.frustumCulled = false
  const base = v(),
    across = v(),
    inner = v(),
    tangent = v(),
    normal = v()
  return (front) => {
    let cursor = 0
    for (const { start, pos, lip, sign, chips } of pieces) {
      for (let i = 0; i < chips.length; i++) {
        const row = start + i
        const off = row * stride + pos
        base.fromBufferAttribute(foil, off)
        across.subVectors(base, inner.fromBufferAttribute(foil, off - 3 * sign)).normalize()
        tangent
          .fromBufferAttribute(foil, off + stride)
          .sub(base)
          .normalize()
        normal.crossVectors(tangent, across).normalize().multiplyScalar(lip)
        const { size, arc, zig } = chips[i]
        const exposure = s(front - row / rows, -0.012, 0.026)
        const sweep = arc * exposure
        const scale = (size * exposure) / max(0.6, sweep)
        for (let b = 0; b < columns; b++) {
          const angle = (sweep * b) / (columns - 1)
          inner
            .copy(base)
            .addScaledVector(across, sin(angle) * scale)
            .addScaledVector(normal, scale * (1 - cos(angle)))
            .addScaledVector(tangent, (zig - 0.5) * size * exposure * b * 0.28)
          a.setXYZ(cursor++, inner.x, inner.y, inner.z)
        }
      }
    }
    a.needsUpdate = true
    geometry.computeVertexNormals()
  }
}

// Cooled oxide crumbs accumulate on the lab bench. Absolute-time motion
// keeps the landing, short bounce and contact shadow together on rewind.
export function oxideFall(root, frontAt, position) {
  const rand = seed(9168)
  const count = 183
  const entries = Array.from({ length: count }, () => {
    const t = 0.07 + 0.7 * rand()
    const age = frontAt(t)
    const w = 0.003 + 0.018 * rand() ** 2.7
    const c = position(min(1, max(0, age)), age + 0.071)
    const side = c.x > 0 ? 1 : -1
    return {
      c,
      start: t + 0.028,
      w,
      speed: (0.183 + rand() * 0.121) * Math.sqrt(max(0.05, c.y + 1.332)),
      spin: 5 + rand() * 29,
      a: rand() * tau,
      x: (rand() - 0.466) * 0.65 + side * 0.067,
      z: (rand() - 0.5) * 0.91,
    }
  })
  const ash = metal(0xeae9df, 0.83, 0.018, { flatShading: true })
  const geometry = new T.IcosahedronGeometry(1, 0)
  const attr = geometry.attributes.position
  for (let i = 0; i < attr.count; i++) {
    const x = attr.getX(i),
      z = attr.getZ(i)
    attr.setY(i, attr.getY(i) * 0.22 + 0.2 * sin(3.1 * x + z) + 0.12 * cos(x - 3.62 * z))
  }
  geometry.computeVertexNormals()
  const crumbs = new T.InstancedMesh(geometry, ash, count)
  const shadow = new T.InstancedMesh(
    new T.CircleGeometry(1, 8).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0x080806, transparent: true, opacity: 0.62, depthWrite: false }),
    count,
  )
  crumbs.frustumCulled = shadow.frustumCulled = false
  root.add(crumbs, shadow)
  const temp = new T.Object3D()
  return (p) => {
    let n = 0,
      m = 0
    for (const { c, start, w, speed, spin, a, x, z } of entries) {
      const age = (p - start) / speed
      if (age <= 0) continue
      const f = min(1, age)
      const roll = Math.min(0.19, Math.max(0, age - 1))
      const drift = sin(2 * roll * 6.7) * 0.015
      const height = c.y + (-1.364 - c.y) * f * f + sin((roll / 0.19) * Math.PI) * (0.011 + (0.037 * w) / 0.021)
      const size = w * s(age, 0.0, 0.054)
      temp.position.set(c.x + x * f + f * 0.043 * sin(a + 6.6 * f) + drift, height + size * 0.35, c.z + z * f)
      temp.scale.set(size, size, size * (0.59 + 0.41 * cos(a) ** 2))
      temp.rotation.set(
        sin(a + spin * age) * (1 - s(f, 0.86, 1)),
        a + spin * f + roll,
        (1 - s(f, 0.81, 1)) * (a + 17 * f),
      )
      temp.updateMatrix()
      crumbs.setMatrixAt(n++, temp.matrix)
      if (height > -1.329) continue
      temp.position.y = -1.364
      temp.rotation.set(0, a + spin * f + roll, 0)
      temp.scale.set(size * 1.79, 1, size * 1.18)
      temp.updateMatrix()
      shadow.setMatrixAt(m++, temp.matrix)
    }
    crumbs.count = n
    shadow.count = m
    shadow.instanceMatrix.needsUpdate = crumbs.instanceMatrix.needsUpdate = true
  }
}

// The most luminous structures in the attenuated view are frayed edges
// of the oxide. Each follows the local edge tangent before folding over.
export function liftingEdges(root, foil, rows, stride, width, progress) {
  const r = seed(43112)
  const N = 35
  const list = Array.from({ length: 83 }, (_, i) => {
    const anchor = 2 + Math.floor(((rows - 5) * (i + 0.06 + 0.94 * r())) / 83)
    return {
      anchor,
      side: r() < 0.5 ? 1 : -1,
      size: 0.031 + 0.126 * r() ** 1.4,
      angle: 1.27 + r() * 6.2,
      bend: r() < 0.5 ? -1 : 1,
      tilt: tau * r(),
      w: 0.00068 + 0.0026 * r() ** 2,
    }
  })
  const index = [],
    uv = []
  const geo = new T.BufferGeometry()
  const P = new T.BufferAttribute(new Float32Array(2 * list.length * (N + 1) * 3), 3)
  P.setUsage(T.DynamicDrawUsage)
  for (const e of list) {
    for (let j = 0; j <= N; j++) {
      const i = uv.length / 2
      if (j > 0) index.push(i - 2, i, i - 1, i, i + 1, i - 1)
      uv.push(e.anchor / rows, j / N, e.anchor / rows, j / N)
    }
  }
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.setAttribute('position', P)
  const crust = metal(0xd2d2c7, 0.91, 0.027, { side: T.DoubleSide, flatShading: true })
  crust.onBeforeCompile = (sh) => {
    sh.uniforms.front = progress
    sh.vertexShader =
      'varying vec2 peel;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npeel=uv;')
    sh.fragmentShader =
      'varying vec2 peel;uniform float front;\n' +
      sh.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      float past=front-peel.x;
      if(past<-.005) discard;
      float f=exp(-abs(past-.018-.014*peel.y)*46.);
      float heat=.5+.26*sin(317.*front+peel.y*12.)+.23*cos(431.*front-peel.y*24.);
      totalEmissiveRadiance+=vec3(1926.,1512.,1088.)*f*f*(.096+heat*heat);
    `,
      )
  }
  const object = mesh(root, geo, crust)
  object.frustumCulled = false
  const base = v(),
    dir = v(),
    norm = v(),
    x = v(),
    bendDir = v(),
    lateral = v(),
    point = v()
  return (front) => {
    let n = 0
    for (const e of list) {
      const { anchor, side, tilt, bend, size, w, angle } = e
      const i = anchor * stride + (side === 1 ? width : 0)
      const age = front - anchor / rows
      const extent = s(age, -0.006, 0.028)
      const curl = angle * s(age, -0.012, 0.074)
      base.fromBufferAttribute(foil, i)
      dir
        .fromBufferAttribute(foil, i + stride)
        .sub(base)
        .normalize()
      x.subVectors(base, point.fromBufferAttribute(foil, i - side * 2)).normalize()
      norm.crossVectors(dir, x).normalize()
      bendDir.copy(dir).multiplyScalar(cos(tilt)).addScaledVector(norm, sin(tilt))
      lateral.crossVectors(bendDir, x).normalize()
      const extentSize = (size * extent) / max(1, curl)
      for (let j = 0; j <= N; j++) {
        const d = j / N
        const t = d * curl
        const lift = d * extent * size
        const taper = (1 - 0.56 * d) * w * (0.81 + 0.19 * sin(24 * d + tilt)) * extent
        const twist = d * 5.16 + tilt
        point
          .copy(base)
          .addScaledVector(x, sin(t) * extentSize + 0.24 * lift)
          .addScaledVector(bendDir, (1 - cos(t)) * extentSize * bend)
          .addScaledVector(lateral, lift * (0.071 * sin(11 * d + tilt) + 0.132 * cos(7 * d)))
        for (const sign of [-1, 1]) {
          const v0 = sign * taper
          P.setXYZ(
            n++,
            point.x + v0 * (lateral.x * cos(twist) + bendDir.x * sin(twist)),
            point.y + v0 * (lateral.y * cos(twist) + bendDir.y * sin(twist)),
            point.z + v0 * (lateral.z * cos(twist) + bendDir.z * sin(twist)),
          )
        }
      }
    }
    P.needsUpdate = true
    geo.computeVertexNormals()
  }
}

// A vapor flame around the hot metal. Unlike sparks the bright outer sheet
// is anchored to the active edge, not a shower emitted into the room.
// The reference switches from normal exposure to ND10 at about 97 s.
export function magnesiumFlame(root, nd, volume) {
  const body = volume(root, '#d6edff', '#ffe7bf')
  const element = root.children.at(-1)
  const mat = element.material
  mat.uniforms.nd = nd
  const current = { value: 0 }
  mat.uniforms.current = current
  mat.fragmentShader = `
    varying vec3 eye,ray;
    uniform highp sampler3D field;
    uniform float nd,power,clock,current;
    void main(){
      bool inside=all(lessThan(abs(eye),vec3(1.)));
      if(inside==gl_FrontFacing) discard;
      vec3 dir=normalize(ray);
      vec3 na=(-1.-eye)/dir, nb=(1.-eye)/dir;
      vec3 l=min(na,nb),h=max(na,nb);
      float t0=max(0.,max(max(l.x,l.y),l.z)),t1=min(min(h.x,h.y),h.z);
      float stepSize=(t1-t0)/48.;
      float jitter=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
      vec3 q=eye+dir*(t0+stepSize*jitter);
      vec3 radiance=vec3(0.);
      for(int i=0;i<48;i++){
        vec3 a=q;
        q+=dir*stepSize;
        float f=clamp(.5+.5*a.y,0.,1.);
        vec2 transverse=a.xz;
        // Expand from the hot grains into a thin boundary at the base.
        // A cross-current bends the envelope above the metal while the
        // bottom remains attached. Follow packets at two heights.
        float entrain=smoothstep(.095,.451,f);
        float upstream=current-5.49*f;
        float jet=sin(upstream)+.56*sin(upstream*1.73)+.26*cos(2.31*upstream);
        float shearFront=cos(upstream*.713)-.37*sin(2.4*upstream);
        transverse+=entrain*vec2(.119*jet,.113*shearFront);
        transverse.y+=.045*jet*transverse.x;
        // A packet of hot gas stretches, buckles and sheds its wake as
        // it climbs. The high end follows an earlier source phase.
        float t=clock*2.933-4.27*f;
        vec2 bend=vec2(sin(t)+.61*cos(1.93*t),cos(.71*t)-.57*sin(t*2.31));
        vec3 delta=a*vec3(.162,.119,.157)-clock*vec3(.015,.18,.02);
        delta.xz+=bend*vec2(.041,.022)*f;
        vec3 cell=texture(field,.69*delta).xyz-.5;
        vec3 wave=texture(field,delta+cell*.033).xyz-.5;
        vec3 fine=texture(field,delta*2.6+wave*.062).xyz-.5;
        vec2 shear=vec2(sin(clock*1.8-4.*f),cos(2.4*clock-5.*f));
        float rise=smoothstep(.18,.96,f);
        float draft=sin(3.11*clock-6.44*f+3.07*cell.z);
        transverse.x+=.114*draft*rise+.087*wave.z;
        float slip=smoothstep(.054,.464,f);
        transverse+=bend*vec2(.162,.117)*slip;
        float lobe=sin(t*1.813+3.69*cell.y+wave.y);
        vec2 gusset=vec2(cos(t+wave.y),sin(t+wave.y));
        float pinch=dot(transverse,gusset)*slip;
        transverse+=.236*pinch*gusset*lobe;
        transverse+=.11*shear*f+rise*(.51*cell.xz+.136*wave.xy);
        float oscillation=sin(6.72*clock-14.7*f+wave.x*3.4);
        transverse+=vec2(.049*oscillation,.035*wave.z)*rise;
        float edge=length(transverse+.075*wave.xy+.04*fine.yz);
        float radius=(.515-.285*f)*(1.-.27*smoothstep(.64,.989,f));
        radius+=.168*cell.y+.086*wave.z+.052*fine.z+.039*oscillation*rise;
        radius+=.033*lobe*slip;
        // A gently rounded toe is visible just below the burning ribbon.
        // Buffeting folds the air-facing edge into a pair of flutes.
        // The lower shell stays attached while the hotter sheet inside
        // rises past it. It is clearest behind the neutral filter.
        vec2 crest=vec2(cos(.47*upstream),sin(.47*upstream));
        float lap=dot(transverse,crest);
        float kelvin=sin(1.437*current-17.76*f+6.4*lap+3.21*wave.x);
        float lee=smoothstep(.17,.59,f);
        float wrinkle=.036*kelvin+.074*lap*cos(upstream+8.3*lap);
        radius+=wrinkle*lee;
        float squash=.298+.024*cell.x+.016*wave.y;
        float d=length(vec2(edge,max(0.,squash-f)*2.80))-radius;
        float cap=smoothstep(.005,.129,f)*(1.-smoothstep(.49,1.,f))*
          (1.-smoothstep(.691,.972,length(a.xz)));
        float attenuation=exp(-max(0.,f-.18)*1.1);
        float toe=f-.212+.044*wave.x;
        float pocket=exp(-42.*toe*toe);
        float fringe=exp(-abs(d-.018+.024*fine.z)*51.);
        float layer=exp(-abs(d)*35.);
        float inner=exp(-abs(d+.137+.116*wave.x+.073*cell.z)*33.);
        float fog=1.-smoothstep(-.33,.092,d);
        float shell=exp(-abs(d-.063)*12.);
        float narrow=exp(-abs(d+.205+.24*wave.y)*58.);
        float strand=smoothstep(-.28,.23,cell.y+.35*wave.x);
        float filament=exp(-abs(d+.042*cell.y+.029*fine.z)*64.);
        float segment=smoothstep(-.14,.21,cell.x+.51*fine.x+.074*oscillation);
        vec3 gas=mix(vec3(1.,.896,.731),vec3(1.,.523,.211),smoothstep(.283,.88,f));
        vec3 edgeGas=mix(vec3(.441,.821,.987),vec3(.926,.737,.584),smoothstep(.23,.61,f));
        // A thin, streaked reaction sheet. Its filaments advect with
        // the rising gas so small gaps in the inner cone remain visible.
        float folds=.46+.95*smoothstep(-.21,.14,wave.y+.73*fine.x+.22*cell.y);
        vec3 col=(fog*(.127+.113*wave.x)+layer*.82+inner*(.178+.451*strand)+narrow*strand*.896)*gas;
        // A pale rim at the boundary and a small dark pocket lower
        // down reveal the metal through the moving sheet.
        float gap=exp(-8.9*dot(transverse,transverse)-15.*(f-.341)*(f-.341));
        col*=1.-.813*gap*nd;
        col+=fringe*pocket*vec3(.795,.673,.424)*(.32+.61*strand);
        float crease=exp(-abs(d+.132+.08*wave.x+.032*fine.y)*62.);
        col+=vec3(.643,.548,.431)*crease*segment*(1.-rise)*(.73+.28*jet);
        col+=(.138+.138*nd)*shell*edgeGas*(1.-.57*rise);
        col+=vec3(1.2,.878,.651)*filament*segment*(.54+.271*nd);
        // A recirculating sheet of luminous oxide turns up into
        // the air stream in the lee of the foil.
        float bendIn=.132+lee*(.082*kelvin-.113*cell.y);
        float core=exp(-abs(d+bendIn+.054*wave.x)*43.);
        float turn=smoothstep(-.18,.17,cell.z+.37*fine.x+.284*kelvin);
        col*=1.+(.196*kelvin+.14*wave.y)*(.445+.82*lee);
        col+=vec3(.736,.594,.451)*core*turn*(.149+.87*nd);
        radiance+=col*stepSize*cap*attenuation*mix(1.,folds,.51+.37*rise);
      }
      // Integrate first and expose afterwards. Very strong attenuation
      // reveals the inner boundary and weak amber emission above it.
      vec3 film=radiance*power*exp2(5.085-3.997*nd);
      film*=mix(vec3(1.,.882,.719),vec3(1.026,.936,.835),nd);
      // The neutral filter preserves the bright amber inner rim.
      // Broad diffuse patches roll off before the filament highlights.
      // Keep a broad soft roll-off on the dark exposures. This is
      // where the filament edge is distinguishable from hot metal.
      film*=mix(.888,.962,nd);
      film/=1.+.097*nd*pow(max(.0,film.r),1.45);
      vec3 outLight=1.-exp(-film);
      gl_FragColor=vec4(outLight,1.);
    }`
  return (p, spot, i, spread) => {
    // A faster shear rises from the heated bend and slows as the
    // last unoxidised section disappears near the holder.
    current.value =
      201.14 * p + 55.4 * s(p, 0.207, 0.344) + 47.7 * s(p, 0.332, 0.573) + 138.9 * s(p, 0.518, 0.716)
    const surge = s(p, 0.214, 0.285) * (1 - s(p, 0.674, 0.759))
    const column = 0.077 * sin(current.value - 0.3) + 0.053 * cos(current.value * 0.69)
    const visibleTip = 0.168 + 0.022 * sin(671 * p) + 0.028 * cos(328 * p) + column * surge
    const length = 0.963 + 0.043 * sin(57 * p) + 0.065 * cos(121 * p) + nd.value * visibleTip
    const radius =
      spread *
      (0.113 + (0.209 + 0.004 * cos(267 * p) + 0.003 * sin(512 * p) - 0.067 * column * surge) * nd.value)
    body(
      42.2 * p + 11.84 * s(p, 0.217, 0.384) + 8.73 * s(p, 0.397, 0.553) + 12.92 * s(p, 0.54, 0.703),
      i,
      spot.x,
      spot.y + 0.159 * length,
      spot.z,
      radius,
      0.364 * length,
      radius * 0.975,
    )
  }
}
