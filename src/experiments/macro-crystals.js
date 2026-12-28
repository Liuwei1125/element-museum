import * as T from 'three'
import { darkField } from './macro-vessels.js'

const { sqrt, cos, sin, PI, min, max, floor } = Math
const V = (...a) => new T.Vector3(...a),
  C = (x) => new T.Color(x),
  tau = 2 * PI
const smooth = (t, a, b) => T.MathUtils.smoothstep(t, a, b)
const rng =
  (i) =>
  (a = 0, b = 1) =>
    a + (b - a) * ((i = (Math.imul(1664525, i) + 1013904223) >>> 0) / 4294967296)
function solid(root, geometry, material) {
  const m = new T.Mesh(geometry, material)
  root.add(m)
  return m
}
const metal = (color, roughness = 0.23, metalness = 0.91) =>
  new T.MeshStandardMaterial({ color, roughness, metalness })
// A prismatic crystal has a flattened octagonal habit with beveled shoulders.
// Keep planar normals within each face so rotating the specimen catches
// the narrow studio window only on similarly oriented planes.
function ribbon(width = 0.62, bevel = 0.88) {
  const faces = []
  const xy = [
    [-0.77, -1],
    [0.75, -1],
    [1, -0.49],
    [1, 0.49],
    [0.75, 1],
    [-0.77, 1],
    [-1, 0.36],
    [-1, -0.36],
  ]
  const a = xy.map(([x, z]) => [x, 0, z]),
    b = xy.map(([x, z]) => [x * width, bevel, z * 0.79])
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8
    faces.push(i, 8 + i, 8 + j, i, 8 + j, j, 8 + i, 16, 8 + j)
    if (i > 0 && i < 7) faces.push(i, j, 0)
  }
  // Reuse just 17 vertices per prism in both passes. Flat shading derives
  // the plane normal per face instead of duplicating every shared corner.
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([...a.flat(), ...b.flat(), 0.17, 1, 0.06], 3))
  g.setIndex(faces)
  return g
}
function silverFinish(tin, front) {
  const mat = metal(tin ? 0xf5f0f7 : 0xb5d6ed, tin ? 0.316 : 0.255, tin ? 0.855 : 0.903)
  mat.flatShading = true
  mat.envMapIntensity = tin ? 1.27 : 1.34
  mat.customProgramCacheKey = () => (tin ? 'Sn_tetragonal_comb' : 'silver_fern')
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.front = front
    shader.vertexShader =
      'varying vec3 pl, along; varying float col, height, radius, depthBand;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
     // Etching is pinned to the base of the growing crystal. The cut of
     // each facet follows the prism when the entire beaker is rotated.
     vec3 site=(instanceMatrix*vec4(position,1.)).xyz;
     radius=length(site.xz-${tin ? 'vec2(-.047,.004)' : 'vec2(.22*site.y-.009,.01-.035*site.y)'});
     depthBand=site.y;
     height=position.y;
     pl=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
     along=normalize(normalMatrix*instanceMatrix[1].xyz);
     col=fract(dot(instanceMatrix[3].xyz,vec3(137.6,57.64,281.2)));
   `,
      )
    shader.fragmentShader =
      'varying vec3 pl, along; varying float col, height, radius, depthBand; uniform float front;\n' +
      shader.fragmentShader
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
     float v=pl.y+pl.x*.17+pl.z*.31;
     float stepEdge=sin(v*423.+col*31.+sin(v*141.+col*16.)*2.1);
     float line=stepEdge*(1.-smoothstep(.002,.012,fwidth(v)));
     vec2 patchId=floor(vec2(v*281.,(pl.x+pl.z)*794.)+col);
     float etch=(.5-fract(sin(dot(patchId,vec2(11.937,36.472))+col)*1381.))
                  *(1.-smoothstep(.0006,.004,fwidth(v)));
     float turn=sin(v*71.+col*91.)*.057+(col-.5)*.122;
     // Growth terraces disturb the specular plane. Fade fine relief below
     // the footprint of a pixel to retain the thin edges at low resolution.
     float ridge=sin(v*1324.+col*17.)*(1.-smoothstep(.0009,.004,fwidth(v)));
     normal=normalize(normal+along*(line*.067+etch*.24+ridge*.028)+cross(normal,along)*(turn+etch*.22));
     roughnessFactor=clamp(roughnessFactor+.128*(col-.5)+.056*line-.068*etch,.145,.47);
     diffuseColor.rgb*=.646+.512*sqrt(max(0.,height))+.27*etch;
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
     vec3 axis=reflect(-normalize(vViewPosition),normal);
     float flash=exp(-pow(abs(axis.x+.39)*34.,2.)-pow(abs(axis.y-.39)*1.47,2.))*smoothstep(.01,.45,axis.z);
     outgoingLight+=diffuseColor.rgb*flash*${tin ? '1.21' : '3.56'};
     ${
       tin
         ? `// Slender blades show a broad reflection from the bath below and
          // narrower reflected slits near the rising end. Rear combs sit
          // behind other shoots and receive less direct light.
          float curtain=.5+.5*sin(axis.y*17.3+axis.x*2.+col*6.7);
          float shaft=smoothstep(.009,.108,depthBand);
          float opening=smoothstep(.25,.74,axis.z-.62*axis.x);
          float frost=pow(max(0.,1.-abs(axis.y-.12+.36*axis.x)),8.);
          float highlight=opening*curtain*curtain;
          // Low sprays reflect the bath while the upper plates are
          // still in shadow. As the crown opens, their roles reverse.
          float rise=smoothstep(.596,.82,front);
          float edgeLight=smoothstep(.291,.443,front);
          float strata=smoothstep(.244,.418,front)*(1.-smoothstep(.56,.78,front));
          outgoingLight=outgoingLight/(1.+1.17*outgoingLight)*1.04+vec3(.114,.138,.176)*(.78+.91*height);
          float fillLight=mix(1.133+.154*strata,.343+.26*rise,shaft);
          outgoingLight*=fillLight*mix(1.,.17+.83*edgeLight,shaft)*(.64+.66*col+.33*curtain);
          // In the diffuse lower comb, occluded faces receive a fraction
          // of the fill scattered from nearby uncoated faces.
          outgoingLight+=vec3(.091,.105,.11)*(1.-shaft)*(1.-smoothstep(.361,.545,front))*(1.-smoothstep(.217,.652,outgoingLight.g));
          outgoingLight=mix(outgoingLight/(1.+.619*outgoingLight),outgoingLight,shaft);
          outgoingLight+=vec3(.62,.756,1.)*shaft*(.184*frost+(.761+.454*strata)*highlight*highlight);
          outgoingLight+=vec3(.76,.87,1.)*flash*shaft*(1.05+.75*strata);
          outgoingLight*=1.-.805*smoothstep(.022,.157,depthBand)*(1.-smoothstep(.306,.467,front));`
         : `// Outer shoots intercept more light as they grow. Keep the
          // inner coat subdued so light can travel along the leading tips.
          float rim=smoothstep(.195,.311,radius);
          float mantle=1.-smoothstep(-.081,.034,depthBand+.022*along.z);
          float coat=mantle*smoothstep(.269,.399,front);
          float white=pow(max(0.,axis.z),3.)*exp(-pow(abs(axis.y+.24)*9.,2.));
          float shine=smoothstep(.32,.82,axis.x*.66+axis.y*.45+axis.z*.48);
          float slit=exp(-pow(abs(axis.x-.135)*12.,2.))*smoothstep(-.51,.25,axis.y);
          float clear=smoothstep(.64,.837,front);
          float paper=pow(smoothstep(-.6,.55,axis.y-.92*axis.x+.29*axis.z),2.);
          // Dense inner needles shelter one another first. The lower fan
          // remains in the strip light until the longer branches grow past.
          float crown=smoothstep(-.041,.46,depthBand+.132*(col-.5)+.037*along.x-.037*along.y);
          float shelter=smoothstep(.369,.467,front+.062*crown-.041*(1.-crown)+.046*(col-.5));
          // Crowding initially shades the wet metal. New needles emerge
          // into the window, then longer side buds intercept the light.
          float packing=1.-smoothstep(.474,.53,front+.018*(col-.5))*(1.-smoothstep(.523,.568,front));
          float sparse=1.-shelter*(.427+.268*packing+.224*smoothstep(.604,.772,front));
          float occluded=smoothstep(.311,.404,front+.042*(col-.5))*(1.-smoothstep(.459,.512,front));
          sparse*=1.-.954*occluded*crown;
          // A soft reflection from the lower fan returns into adjacent needles.
          // Higher up, the branch ends still lie in the shadow of the wire.
          float low=1.-smoothstep(-.015,.115,depthBand);
          sparse*=1.+occluded*(.064*low-.245*(1.-low));
          outgoingLight=outgoingLight/(1.+(.617-.541*rim)*outgoingLight)+vec3(.018,.038,.063)*(.71+.31*col+.42*height);
          outgoingLight*=mix(sparse,.643+.43*height,rim);
          outgoingLight+=vec3(.89,.946,1.)*pow(shine,3.)*.22*sparse;
          outgoingLight+=vec3(.734,.871,1.)*flash*1.445*shelter*(1.-clear);
          // Newly emerged outer needles face the key, while the dense
          // lower coat integrates the scattered light from its neighbours.
          float litTip=shelter*(1.-occluded)*(1.-clear)*smoothstep(.11,.27,depthBand);
          outgoingLight+=vec3(.218,.412,.80)*litTip*slit*slit*pow(height,3.);
          // A long side reflector spans the thinnest platelets. Specular
          // streaks follow facet orientation instead of a timed random blink.
          outgoingLight+=rim*(.417+.583*clear)*(.674+.71*col)*(diffuseColor.rgb*white*1.5+vec3(.236,.605,1.)*(1.158*paper+2.29*slit+.441*shine));
          outgoingLight+=rim*vec3(.136,.406,1.)*clear*(.138+.842*height);
          // Split the long image of the softbox where one twin shadows
          // another. Small facets still catch the same white strip.
          float terrace=sin(v*181.+col*64.4+.97*line);
          float orientation=smoothstep(-.43,.57,axis.y+.64*axis.x+.19*terrace);
          outgoingLight*=mix(1.,.616+.947*orientation+.19*terrace,rim);
          outgoingLight+=rim*vec3(.38,.66,1.)*(.216+.84*clear)*slit+rim*clear*vec3(.926,.949,.99)*paper*paper*.354;
          // Closely spaced crystallites scatter part of the light into
          // adjacent faces, reducing the contrast across each growth fan.
          vec3 bounce=vec3(.093,.139,.174)*(1.-.96*smoothstep(.436,.521,front));
          outgoingLight=mix(outgoingLight,outgoingLight/(1.+1.413*outgoingLight)+bounce,coat);
          outgoingLight+=vec3(.074,.094,.094)*occluded*low*(1.-smoothstep(-.037,.083,depthBand))*(1.-smoothstep(.16,.61,outgoingLight.g));`
     }
     #include <opaque_fragment>`,
        )
  }
  return mat
}
// Each twig stores its basis and its time of birth on the parent's advancing
// tip. Updating only the three basis columns keeps matrix transforms identical
// for the shaded pass, depth-of-field pass, user rotation and reverse seeking.
function nursery(root, tin) {
  // Keep the twin seed independent of the main scaffold. Reverse playback
  // uses the same schedule, including when a new side bud first appears.
  const twin = rng(tin ? 4291 : 3169),
    sprout = rng(47149)
  const stems = [],
    tint = tin ? C(0xf6f0ff) : C(0xcdecff)
  function branch(a, d, normal, len, width, thick, start, span, value) {
    const right = V().crossVectors(d, normal).normalize()
    const front = V().crossVectors(right, d)
    const f = right.multiplyScalar(width),
      v = d.clone().multiplyScalar(len),
      n = front.multiplyScalar(thick)
    if (tin) {
      // Platelets compete in bands along a spine. Individual plates stop
      // at different lengths and differ in both thickness and polish.
      const face = 0.5 + 0.5 * sin(a.x * 81 + a.y * 44 + a.z * 23 + sin(a.y * 88))
      if (len < 0.225) {
        f.multiplyScalar(twin(0.72, 1.32))
        const gain = 1 + 0.15 * face + twin(0.0, 0.035)
        if (fits(a, v, gain, 0.779, -0.99)) v.multiplyScalar(gain)
      }
      const reach = smooth(a.y, -0.05, 0.22)
      n.multiplyScalar(1 + reach * twin(-0.23, 0.39))
      value *= 0.66 + face * 0.51 + twin(-0.12, 0.22)
    } else {
      const coat = len < 0.174 && start < 0.329
      const out = smooth(Math.hypot(a.x - 0.22 * a.y, a.z), 0.13, 0.36)
      const weight = twin(0.79, 1.21)
      f.multiplyScalar((coat ? 1.12 : 1 + 0.804 * out) * weight)
      n.multiplyScalar(0.95 + 0.448 * out)
    }
    stems.push([f, v, n, a, start, span, value])
    if (tin) {
      if (len < 0.038 || len > 0.218 || twin() < 0.68) return
      // Interrupted terraces jut out from one side of the plate. Stay
      // close to the parent plane, with a small mismatch at the twin.
      const fraction = twin(0.15, 0.72)
      const push = twin() < 0.5 ? 1 : -1
      const site = a
        .clone()
        .addScaledVector(v, fraction)
        .addScaledVector(f, 0.58 * push)
      const length = twin(0.55, 1.12) * (1 - fraction)
      const side = v
        .clone()
        .multiplyScalar(length)
        .addScaledVector(f, push * twin(0.39, 1.76))
      if (fits(site, side, 1, 0.779, -0.99))
        stems.push([
          f.clone().multiplyScalar(twin(0.33, 0.77)),
          side,
          n.clone().multiplyScalar(0.69),
          site,
          start + span * fraction + 0.007,
          span * length * 1.12,
          value * twin(0.71, 1.61),
        ])
    } else if (len > 0.012 && len < 0.146 && start > 0.34 && twin() < 0.47) {
      const site = a.clone().addScaledVector(v, 0.54)
      const length = twin(0.27, 0.49)
      const split = v.clone().multiplyScalar(length)
      const angle = ((twin() < 0.5 ? -1 : 1) * PI) / 3
      const pole = front.clone().normalize()
      split.applyAxisAngle(pole, angle)
      if (fits(site, split, 1))
        stems.push([
          f.clone().applyAxisAngle(pole, angle).multiplyScalar(0.62),
          split,
          n.clone().multiplyScalar(0.67),
          site,
          start + span * 0.54 + 0.006,
          span * length * 1.23,
          value * twin(0.78, 1.52),
        ])
      // Offset the companion comb on the opposite side. The short distal
      // needles lag behind the long body, retaining gaps between clusters.
      if (len > 0.018 && sprout() < 0.68) {
        const t = sprout(0.21, 0.84),
          r = sprout(0.146, 0.417)
        const x = a.clone().addScaledVector(v, t)
        const tooth = v.clone().multiplyScalar(r).applyAxisAngle(pole, -angle)
        if (fits(x, tooth, 1))
          stems.push([
            f.clone().applyAxisAngle(pole, -angle).multiplyScalar(0.39),
            tooth,
            n.clone().multiplyScalar(0.5),
            x,
            start + span * t + 0.008,
            span * r * 1.36,
            value * sprout(0.81, 1.91),
          ])
      }
    }
  }
  function plant() {
    // Keep dormant tips out of both the depth pass and the colour pass.
    stems.sort((a, b) => a[4] - b[4])
    const front = { value: 0 }
    const layer = new T.InstancedMesh(
      ribbon(tin ? 0.448 : 0.418, tin ? 0.956 : 0.928),
      silverFinish(tin, front),
      stems.length,
    )
    layer.frustumCulled = false
    layer.instanceMatrix.setUsage(T.DynamicDrawUsage)
    const home = layer.instanceMatrix.array,
      full = new Float32Array(home.length),
      schedule = new Float32Array(stems.length * 3)
    root.add(layer)
    stems.forEach(([x, y, z, a, birth, time, v], i) => {
      let j = i * 16
      x.toArray(full, j)
      y.toArray(full, j + 4)
      z.toArray(full, j + 8)
      a.toArray(home, j + 12)
      schedule[3 * i] = birth
      schedule[3 * i + 1] = 1 / time
      schedule[3 * i + 2] = -1
      layer.setColorAt(i, tint.clone().multiplyScalar(v))
    })
    stems.length = 0
    return (p) => {
      let first = Infinity,
        last = -1,
        visible = 0
      for (let i = 0, j = 0; i < schedule.length; i += 3, j += 16) {
        if (p <= schedule[i]) break
        visible++
        const f = Math.fround(min(1, (p - schedule[i]) * schedule[i + 1]))
        if (f === schedule[i + 2]) continue
        first = min(first, j)
        last = j
        schedule[i + 2] = f
        const l = max(0.00001, f),
          w = max(0.00001, sqrt(f) * (tin ? 0.49 + 0.598 * f : 0.64 + 0.36 * f))
        for (let m = j; m < j + 3; m++) {
          home[m] = w * full[m]
          home[m + 4] = l * full[m + 4]
          home[m + 8] = w * full[m + 8]
        }
      }
      front.value = p
      layer.count = visible
      if (last >= 0) {
        layer.instanceMatrix.addUpdateRange(first, last + 16 - first)
        layer.instanceMatrix.needsUpdate = true
      }
    }
  }
  return { branch, plant }
}
function roughMetal(root, col, ns, roughness) {
  const geo = new T.IcosahedronGeometry(1, ns),
    p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const w =
      1 +
      0.11 * cos(x * 5 + y * 4.4) * sin(z * 7.2 - x * 3) +
      0.067 * sin(x * 24 - z * 16) * cos(x * 13 + y * 12) +
      0.042 * cos(z * 37 + x * 6 - y * 65)
    p.setXYZ(i, w * x, w * y, w * z)
  }
  geo.computeVertexNormals()
  const mat = metal(col, roughness, 0.84)
  mat.flatShading = true
  return solid(root, geo, mat)
}
function encrust(root, tiles, silver = false) {
  const geo = new T.IcosahedronGeometry(1, 0)
  const pt = geo.attributes.position
  for (let i = 0; i < pt.count; i++) {
    const x = pt.getX(i),
      y = pt.getY(i),
      z = pt.getZ(i)
    const a = 0.93 + 0.238 * sin(x * 4.32 + y * 6.2 + z * 10.3)
    pt.setXYZ(i, x * a + 0.067 * y, y * a, z * a + 0.16 * x * y)
  }
  geo.computeVertexNormals()
  const mat = metal(silver ? 0xc9e3f7 : 0xa3a2a9, 0.36, 0.81)
  mat.flatShading = true
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 mineral;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
     mineral=position;
   `,
      )
    shader.fragmentShader =
      'varying vec3 mineral;\n' +
      shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
     float pit=.5+.5*cos(dot(mineral,vec3(5.86,8.24,5.61))+sin(14.*mineral.z));
     normal=normalize(normal+vec3((pit-.5)*.34,.057,-.005));
     roughnessFactor=.23+pit*.184;
   `,
      )
  }
  const layer = new T.InstancedMesh(geo, mat, tiles.length)
  layer.frustumCulled = false
  const o = new T.Object3D()
  root.add(layer)
  layer.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const attr = layer.instanceMatrix.array
  tiles.sort((a, b) => a[3] - b[3])
  tiles.forEach(([origin, spin, wt, dt, k], i) => {
    o.rotation.set(spin * 2, spin * 0.72, spin * 0.43)
    o.position.copy(origin)
    o.scale.set(
      wt * (0.73 + 0.21 * cos(spin)),
      wt * (1 + 0.37 * sin(spin * 3)),
      wt * (0.81 + 0.191 * sin(spin)),
    )
    o.updateMatrix()
    layer.setMatrixAt(i, o.matrix)
    layer.setColorAt(i, C(0xddeaf1).multiplyScalar(k))
  })
  const a = attr.slice()
  return (p) => {
    layer.count = 0
    for (let i = 0; i < tiles.length && tiles[i][3] < p; i++) {
      layer.count++
      const t = tiles[i][3],
        f = 0.0001 + smooth(p, t, t + (silver ? 0.053 : 0.144))
      for (let j = i * 16; j < i * 16 + 11; j++) attr[j] = a[j] * f
    }
    layer.instanceMatrix.needsUpdate = true
  }
}
function fits(a, d, len, roof = 0.737, bottom = -0.91) {
  const b = a.clone().addScaledVector(d, len)
  return b.y < roof && b.y > bottom && b.x * b.x + b.z * b.z < 0.843
}
export function silverTree() {
  const root = new T.Group(),
    r = rng(83591)
  const water = darkField(root, {
    radius: 0.96,
    level: 0.758,
    top: 0.995,
    base: -1.051,
    color: 0x2c7395,
    impact: 0.021,
    backlight: 0.395,
  })
  root.rotation.x = 0.121
  const copper = metal(0xe69465, 0.291)
  copper.envMapIntensity = 1.27
  copper.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
     float stripe=.5+.5*cos(1436.*vUv.y+0.55*sin(51.*vUv.x+sin(239.*vUv.y)));
     diffuseColor.rgb*=.73+.34*stripe;
     roughnessFactor+=.024*sin(1628.*vUv.x);
   `,
    )
    shader.defines.USE_UV = ''
  }
  const guide = new T.CatmullRomCurve3([
    V(0.255, 1.235, 0),
    V(0.164, 0.82, -0.008),
    V(0.089, 0.43, 0),
    V(-0.051, -0.192, 0.01),
    V(-0.18, -0.797, 0.05),
  ])
  const wireRadius = 0.078,
    radialSegments = 36
  const wire = solid(root, new T.TubeGeometry(guide, 164, wireRadius, radialSegments, false), copper)
  const tip = solid(root, new T.CircleGeometry(wireRadius, radialSegments), copper)
  const end = guide.getPoint(1)
  tip.quaternion.setFromUnitVectors(V(0, 0, 1), guide.getTangent(1))
  const body = new T.Group()
  root.add(body)
  const { branch, plant } = nursery(body, false)
  const tiles = []
  // Early nuclei are attached to the actual wire surface. The copper is
  // oblique, so the cross-section must stay perpendicular to its tangent.
  function site(q, a) {
    const tangent = guide.getTangent(q)
    const radial = V(cos(a), 0, sin(a)).projectOnPlane(tangent).normalize()
    const origin = guide.getPoint(q).addScaledVector(radial, wireRadius - 0.002)
    return { origin, radial, tangent }
  }
  // A leading arm outruns its lateral shoots. Neighbouring twigs share a
  // growth envelope, with occasional gaps or a twin on a different plane.
  function fern(a, d, n, L, R, t, dur, depth, k, lean) {
    if (L < 0.0055 || !fits(a, d, L)) return
    branch(a, d, n, L, R, R * 0.56, t, dur, k)
    if (depth <= 0) return
    const count = depth === 2 ? min(45, floor(L / r(0.013, 0.022))) : min(15, floor(L / r(0.007, 0.012)))
    const angle = PI / 3 + r(-0.07, 0.085)
    for (const sign of [-1, 1]) {
      const phase = r(0.21, 0.98),
        w = r(0.52, 1.12),
        step = r(0.7, 1.66)
      for (let i = 0; i < count; i++) {
        const f = (i + phase + r(-0.23, 0.23)) / count
        if (f <= 0 || f >= 0.99 || r() < 0.09) continue
        const x = a.clone().addScaledVector(d, L * f)
        const q = d.clone().applyAxisAngle(n, sign * (angle + r(-0.075, 0.075)))
        const envelope = 0.85 + 0.15 * cos(step * i + phase * tau)
        const l = L * (1 - f) ** 0.83 * r(0.23, 0.53) * w * lean * envelope
        q.addScaledVector(n, r(-0.046, 0.047)).normalize()
        const n2 = n.clone().applyAxisAngle(q, r() < 0.077 ? r(-0.94, 0.96) : r(-0.067, 0.067))
        fern(
          x,
          q,
          n2,
          l,
          min(R * r(0.45, 0.71), l * 0.081),
          t + f * dur + r(0.004, 0.019),
          ((dur * l) / L) * r(1.13, 1.42),
          depth - 1,
          k * r(0.77, 1.43),
          1,
        )
      }
    }
  }
  const heroes = [
    [0.638, 0.19, 0.632, 0.826, 0.236, 0.465, 0.0104],
    [0.693, 2.86, 0.35, 0.679, 0.31, 0.542, 0.0099],
    [0.412, 3.25, 0.56, 0.72, 0.261, 0.444, 0.0112],
    [0.875, 0.28, 0.255, 0.711, 0.287, 0.476, 0.0099],
    [0.563, 5.88, -0.13, 0.63, 0.36, 0.466, 0.0095],
    [0.337, 0.52, 0.23, 0.55, 0.377, 0.471, 0.0093],
    [0.886, 3.6, 0.74, 0.62, 0.268, 0.481, 0.009],
    [0.643, 1.66, 0.86, 0.64, 0.307, 0.438, 0.01],
    [0.856, 4.69, 0.44, 0.64, 0.309, 0.417, 0.008],
    [0.462, 2.66, -0.32, 0.66, 0.362, 0.466, 0.009],
  ]
  for (let i = 0; i < 93; i++) {
    let [s, a, up, L, t, dur, R] = heroes[i] || [
      r(0.3, 0.989),
      r(0, tau),
      r(-0.87, 1.4),
      r(0.071, 0.389),
      r(0.228, 0.53),
      r(0.149, 0.386),
      r(0.0038, 0.0088),
    ]
    const dir = V(cos(a), up, sin(a)).normalize()
    const origin = guide.getPoint(s).addScaledVector(dir, 0.051)
    const n = V(-sin(a), 0, cos(a)).applyAxisAngle(dir, r(-0.49, 0.49))
    while (!fits(origin, dir, L) && L > 0.035) L *= 0.93
    fern(origin, dir, n, L, R * 0.738, t + 0.045, dur, 2, r(i < 10 ? 0.97 : 0.37, 1.32), r(0.94, 1.18))
  }
  // The last part of the wire to enter the bath carries a sparser coat.
  // Give the whole family at a site the same delay, including side buds.
  const upperLag = ({ x, y, z }) => 0.157 * smooth(y + 0.047 * sin(24 * x + 17 * z), 0.32, 0.616)
  // Small grains appear at the wet end even before the upper part of the
  // wire is submerged. Allow neighbouring nuclei to crowd out a few sites.
  for (let i = 0; i < 6300; i++) {
    const q = r(0.286, 0.998),
      a = r(0, tau),
      w = r(0.006, 0.02) * (0.98 + 0.22 * cos(56 * q + a))
    const { origin, radial, tangent } = site(q, a)
    if (origin.y + w > 0.743) continue
    const t =
      max(0.219 * (1 - sqrt((0.742 - origin.y) / (3 * 1.639))), r(0.169, 0.228)) + 0.013 * cos(q * 29 + a) ** 2
    tiles.push([origin, a * 7, w, t, r(0.183, 0.73) * (1 - 0.877 * smooth(origin.y, 0.347, 0.595))])
    if (i % 5 === 0) {
      const d = radial.clone().addScaledVector(tangent, r(-0.54, 0.57)).normalize()
      const n = V().crossVectors(d, tangent).normalize()
      const len = r(0.019, 0.145)
      if (fits(origin, d, len))
        branch(
          origin,
          d,
          n,
          len,
          r(0.0027, 0.0094),
          r(0.0018, 0.0054),
          t + 0.036 + upperLag(origin),
          r(0.119, 0.29),
          r(0.25, 0.87),
        )
    }
  }
  // Short, tipped blades precede the fern-like network. Vary their tilt
  // off the wire normal, otherwise the silhouette becomes a bottle brush.
  for (let i = 0; i < 4380; i++) {
    const q = r(0.292, 0.998),
      theta = r(0, tau),
      w = r(0.0072, 0.0178)
    const { origin, radial, tangent } = site(q, theta)
    const N = V().crossVectors(radial, tangent).normalize()
    const D = radial
      .clone()
      .addScaledVector(tangent, r(-0.59, 0.75))
      .addScaledVector(N, r(-0.52, 0.58))
      .normalize()
    N.projectOnPlane(D).normalize().applyAxisAngle(D, r(-1.29, 1.31))
    const t = r(0.209, 0.279) + 0.019 * cos(32 * q + theta) ** 2 + upperLag(origin)
    const len = r(0.051, 0.132) * (1.14 + 0.16 * cos(q * 31 + theta * 3))
    if (!fits(origin, D, len)) continue
    const span = r(0.078, 0.161)
    branch(origin, D, N, len, w, w * 0.61, t, span, r(0.143, 0.475))
    if (i % 2 === 0) {
      const f = r(0.45, 0.83)
      const x = origin.clone().addScaledVector(D, len * f)
      const q = D.clone().applyAxisAngle(N, (PI / 3) * (r() < 0.5 ? 1 : -1))
      const tip = r(0.012, 0.041)
      if (fits(x, q, tip))
        branch(x, q, N, tip, w * 0.56, w * 0.47, t + span * f, r(0.029, 0.068), r(0.193, 0.64))
    }
  }
  // A second population of shorter, intergrown blades covers exposed
  // patches along the wire before the dominant fern fronts break free.
  for (let i = 0; i < 2060; i++) {
    const q = r(0.315, 0.99),
      theta = r(0, tau)
    const { origin, radial, tangent } = site(q, theta)
    const d = radial.clone().addScaledVector(tangent, r(-0.61, 0.67)).normalize()
    const axis = V().crossVectors(d, tangent).normalize().applyAxisAngle(d, r(-1.24, 1.24))
    const len = r(0.086, 0.157) * (1 + 0.14 * cos(q * 48 + theta))
    const width = r(0.009, 0.021)
    if (!fits(origin, d, len)) continue
    branch(
      origin,
      d,
      axis,
      len,
      width,
      width * r(0.42, 0.92),
      r(0.254, 0.318) + upperLag(origin),
      r(0.09, 0.157),
      r(0.152, 0.55),
    )
  }
  // Colony fans around the outside of the bend. Neighbours share a
  // preferred plane and advance at different speeds. Widely overlapping
  // little plates broaden the lower silhouette ahead of the sparse ferns.
  const colony = rng(4127),
    terrace = rng(92147)
  for (let i = 0; i < 67; i++) {
    const theta = colony(0, tau),
      loc = colony(0.712, 0.816)
    const start = colony(0.282, 0.351)
    const height = colony(0.267, 0.517) * (1 + 0.086 * cos(theta - 0.373) - 0.117 * sin(theta * 3))
    const line = colony(-0.108, 0.081) + 0.067 * cos(theta - 1.41)
    const tilt = colony(-1.22, 1.32)
    const duration = colony(0.084, 0.127)
    for (let j = 0; j < 19; j++) {
      const u = (j - 9) / 9
      const { origin, radial, tangent } = site(loc + colony(-0.006, 0.006), theta + 0.166 * u)
      const normal = V().crossVectors(radial, tangent).normalize()
      const d = radial
        .clone()
        .addScaledVector(tangent, line + 0.274 * u + colony(-0.09, 0.09))
        .addScaledVector(normal, 0.36 * u)
        .normalize()
      const plane = normal
        .projectOnPlane(d)
        .normalize()
        .applyAxisAngle(d, tilt + colony(-0.22, 0.22))
      const width = colony(0.005, 0.0131)
      const len = height * colony(0.8, 1.12) * (1 - 0.27 * u * u)
      const birth = start + colony(-0.014, 0.022)
      if (!fits(origin, d, len)) continue
      branch(origin, d, plane, len, width, width * 0.478, birth, duration, colony(0.111, 0.292))
      // A short aggregation of twinned, truncated crystals punctuates the
      // needle tips. Attach each crystal only after its support has grown.
      for (let k = 0; k < 3; k++) {
        const f = terrace(0.47, 0.966)
        const foot = origin.clone().addScaledVector(d, len * f)
        const arrival = birth + duration * f
        const side = d.clone().applyAxisAngle(plane, terrace(-1.411, 1.228))
        const n = plane.clone().applyAxisAngle(side, terrace(-0.85, 0.817))
        const size = terrace(0.008, 0.022)
        const reach = terrace(0.023, 0.082)
        branch(foot, side, n, reach, size, size * 0.65, arrival, terrace(0.029, 0.087), terrace(0.156, 0.523))
        if (k === 2 && i % 2) tiles.push([foot, terrace(0, tau), size, arrival, terrace(0.26, 0.71)])
      }
    }
  }
  // Fine secondary crystallites grow out of existing terraces. Mature
  // lower shoots become crowded, while the exposed fronds keep their gaps.
  const clusters = rng(7193)
  for (let i = 0; i < 81; i++) {
    const q = clusters(0.366, 0.986),
      theta = clusters(0, tau)
    const { origin, radial, tangent } = site(q, theta)
    const normal = V().crossVectors(radial, tangent).normalize()
    const length = clusters(0.179, 0.356) * (1 + 0.112 * cos(theta * 3 + 34 * q))
    const start = clusters(0.796, 0.867) + upperLag(origin) * 0.54
    const span = clusters(0.091, 0.149)
    const axis = radial.clone().addScaledVector(tangent, clusters(-0.28, 0.42)).normalize()
    if (!fits(origin, axis, length)) continue
    branch(origin, axis, normal, length, 0.012, 0.008, start, span, clusters(0.193, 0.38))
    const diameter = clusters(0.016, 0.047)
    for (let j = 0; j < 23; j++) {
      const t = clusters(0.342, 0.986),
        radius = diameter * clusters(0.48, 1.18)
      const n = origin.clone().addScaledVector(axis, length * t)
      const when = start + span * t
      const dir = axis.clone().applyAxisAngle(normal, clusters(-1.27, 1.04))
      const L = clusters(0.022, 0.134)
      const wt = clusters(0.007, 0.022)
      if (!fits(n, dir, L)) continue
      branch(n, dir, normal, L, wt, wt * 0.58, when, 0.092, clusters(0.111, 0.374))
      tiles.push([n, clusters(0, tau), radius, when, clusters(0.116, 0.398)])
      if (j % 3 === 0)
        tiles.push([
          n.clone().addScaledVector(dir, L * 0.71),
          clusters(0, tau),
          radius * 0.69,
          when + 0.074,
          clusters(0.085, 0.331),
        ])
    }
  }
  const grow = plant(),
    grain = encrust(body, tiles, true)
  return {
    root,
    deposits: { z: 47, layers: body.children },
    seek(p) {
      const wet = smooth(p, 0, 0.219)
      // Feed a fixed-diameter wire through the mouth. The end never
      // stretches, even while the user slowly drags it toward the bath.
      const dy = 1.639 * (1 - wet)
      const ring = radialSegments * 6
      const offset = floor((164 * dy) / 2.032) * ring
      wire.geometry.setDrawRange(offset, 164 * ring - offset)
      wire.position.y = dy
      tip.position.copy(end)
      tip.position.y += dy
      body.position.y = dy
      body.visible = p > 0.169
      grow(p)
      grain(p)
      water(p, 0.018 + 0.381 * smooth(p, 0.386, 0.988))
    },
  }
}

export function tin() {
  const root = new T.Group(),
    r = rng(184)
  const water = darkField(root, {
    radius: 1.043,
    level: 0.826,
    top: 1.084,
    base: -1.108,
    color: 0x4e506e,
    impact: 0.018,
    backlight: 0.339,
  })
  root.rotation.x = 0.173
  const zinc = roughMetal(root, 0x939693, 14, 0.415)
  zinc.scale.set(0.223, 0.172, 0.189)
  zinc.position.set(-0.047, -0.109, 0.004)
  // Clear sample holder underneath the pellet, so the seed has weight.
  const hook = new T.MeshPhysicalMaterial({
    color: 0xd3ebf3,
    roughness: 0.097,
    metalness: 0.094,
    clearcoat: 1,
    transparent: true,
    opacity: 0.064,
    depthWrite: false,
  })
  hook.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
     float fresnel=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
     float lamp=pow(abs(normal.x),12.);
     diffuseColor.a+=.44*fresnel+.038*lamp;
     outgoingLight+=vec3(.178,.216,.284)*lamp;
     #include <opaque_fragment>`,
    )
  }
  const stalk = solid(root, new T.CylinderGeometry(0.023, 0.028, 0.816, 36), hook)
  stalk.position.set(-0.047, -0.651, -0.015)
  const base = solid(root, new T.CylinderGeometry(0.029, 0.116, 0.031, 56), hook)
  base.position.set(-0.047, -1.029, -0.015)
  const body = new T.Group()
  root.add(body)
  const { branch, plant } = nursery(body, true)
  const tiles = []
  const heroes = [
    [-0.42, 0.16, 0.895, 0.042, 0.526],
    [0.084, -0.06, 0.814, 0.067, 0.608],
    [0.68, 0.23, 1.035, 0.086, 0.681],
    [-0.95, 0.13, 0.89, 0.102, 0.587],
    [1.19, -0.35, 0.862, 0.108, 0.729],
    [-1.493, -0.17, 0.89, 0.13, 0.69],
    [2.086, 0.18, 0.785, 0.096, 0.606],
    [2.66, -0.2, 0.72, 0.141, 0.572],
    [-2.32, 0.15, 0.685, 0.16, 0.637],
    [2.94, 0.4, 0.748, 0.161, 0.644],
    [-0.82, 0.69, 0.703, 0.252, 0.605],
    [0.36, -0.89, 0.819, 0.202, 0.62],
  ]
  const secondary = rng(147)
  const spacing = rng(9671)
  function comb(a, d, n, L, W, t, dur, ink, full) {
    if (!fits(a, d, L, 0.79, -0.986)) return
    if (d.y > 0.34) {
      // The long visible shoots break through the outer crust later,
      // then outrun the low fringe as they clear it.
      t += 0.115
      dur *= 0.788
    }
    const side = V().crossVectors(d, n).normalize()
    branch(a, d, n, L, W, W * 0.42, t, dur, ink)
    const gap = full ? r(0.007, 0.0113) : r(0.0098, 0.021)
    const tilt = r(-0.018, 0.11)
    // The two sides compete independently. A band of crowded short teeth
    // may give way to a few long growth fronts, then a bare patch.
    for (const sign of [-1, 1]) {
      const spread = r(0.41, 0.87) * r(0.66, 1.17)
      const maxWidth = min(0.194, L * spread * 0.473)
      const phase = r(0, tau),
        rate = r(23, 45)
      for (let pos = r(0.014, 0.031); pos < L - 0.006; pos += gap * r(0.78, 1.21)) {
        const u = pos / L
        const competition = 0.5 + 0.5 * cos(phase + rate * pos + 0.53 * sin(pos * 87))
        if (r() < 0.032 + 0.181 * competition ** 3) continue
        const len = maxWidth * (1 - u) ** 0.92 * r(0.68, 1.19) * (1 - 0.39 * competition)
        if (len < 0.003) continue
        const q = side
          .clone()
          .multiplyScalar(sign)
          .addScaledVector(d, tilt + r(-0.024, 0.019))
          .addScaledVector(n, r(-0.028, 0.034))
          .normalize()
        const start = a.clone().addScaledVector(d, pos)
        const b = t + dur * u + r(0.004, 0.017)
        const warpn = n.clone().applyAxisAngle(q, r(-0.113, 0.149))
        if (!fits(start, q, len, 0.776, -0.99)) continue
        const reach = ((dur * len) / L) * r(1.16, 1.75)
        const width = min(gap * r(0.242, 0.433), len * 0.141)
        const jitter = spacing(0.663, 1.09) * (0.755 + 0.245 * competition)
        const scale = jitter > 1 && !fits(start, q, len * jitter, 0.776, -0.99) ? 1 : jitter
        const launch = b + spacing(0, 0.015)
        branch(start, q, warpn, len * scale, width, width * 0.51, launch, reach * scale, ink * r(0.57, 1.31))
        // Tertiary growth is shorter than the gap to the next tooth.
        // Give each spine a frayed edge without bridging it into a grid.
        if (full ? len <= 0.032 : d.y <= 0.28 || len <= 0.04) continue
        const random = full ? r : secondary
        const top = gap * (full ? random(0.37, 0.88) : random(0.44, 0.93))
        let j = full ? random(0.003, 0.01) : random(0.005, 0.011)
        for (; j < len; j += full ? random(0.004, 0.0095) : random(0.009, 0.017)) {
          const key = start.clone().addScaledVector(q, j * scale)
          const tooth = d
            .clone()
            .multiplyScalar(random() < (full ? 0.63 : 0.53) ? 1 : -1)
            .addScaledVector(q, random(-0.08, 0.15))
            .normalize()
          branch(
            key,
            tooth,
            warpn,
            top * random(0.46, full ? 1.17 : 1.09),
            full ? random(0.001, 0.0025) : top * 0.21,
            0.00087,
            launch + (reach * j * scale) / len + 0.003,
            full ? 0.024 : 0.019,
            ink * random(0.56, 1.28),
          )
        }
      }
    }
  }
  for (let i = 0; i < 122; i++) {
    const full = i < heroes.length
    const [a, tilt, length, t, dur] = heroes[i] || [
      r(-PI, PI),
      r(-2.84, 2.68),
      r(0.177, 0.772),
      r(0.111, 0.446),
      r(0.251, 0.568),
    ]
    const d = V(sin(a), cos(a), tilt).normalize()
    const n = V()
      .crossVectors(V(cos(a), -sin(a), 0), d)
      .normalize()
      .applyAxisAngle(d, r(-0.91, 0.85))
    const start = zinc.position.clone().addScaledVector(d, 0.105)
    let L = length
    while (!fits(start, d, L, 0.79, -0.986) && L > 0.064) L *= 0.965
    comb(start, d, n, L, r(0.0049, 0.0082), t, dur * 1.11, r(0.41, 1.36), full)
  }
  // A low fringe grows in the plane of the pellet first. Near and far
  // shoots cross the focal plane while the tall combs emerge behind them.
  for (let i = 0; i < 104; i++) {
    const broad = i >= 76
    const a = r(0, tau),
      v = broad ? r(-0.05, 0.177) : r(-0.17, 0.19)
    const dir = V(cos(a), v, sin(a)).normalize()
    const seed = zinc.position.clone().addScaledVector(dir, broad ? 0.143 : 0.14)
    const n = V(-sin(a), 0, cos(a)).applyAxisAngle(dir, broad ? r(-0.74, 0.73) : r(-1.14, 1.14))
    if (broad)
      comb(
        seed,
        dir,
        n,
        r(0.479, 0.706),
        r(0.0057, 0.0087),
        r(0.023, 0.076),
        r(0.169, 0.274),
        r(0.87, 1.31),
        false,
      )
    else
      comb(
        seed,
        dir,
        n,
        r(0.304, 0.695),
        r(0.0047, 0.0081),
        r(0.018, 0.091),
        r(0.139, 0.298),
        r(0.55, 1.26),
        false,
      )
  }
  // Separate shoots at either shoulder leave a window of dark liquid
  // between clusters. The forward one softens as it crosses the lens.
  for (const [x, v, z, length, roll, birth] of [
    [-0.89, 0.53, -0.23, 0.678, -0.55, 0.083],
    [-0.6, 0.82, 0.49, 0.664, 0.25, 0.189],
    [0.32, 0.86, 0.334, 0.776, -0.62, 0.193],
    [0.91, 0.426, 0.33, 0.641, 0.51, 0.153],
    [0.16, 0.91, -0.71, 0.87, 0.626, 0.148],
    [-0.15, 0.84, -0.32, 0.589, -0.39, 0.188],
  ]) {
    const dir = V(x, v, z).normalize(),
      n = V(0, 0, 1).projectOnPlane(dir).normalize().applyAxisAngle(dir, roll)
    const start = zinc.position.clone().addScaledVector(dir, 0.13)
    comb(start, dir, n, length, 0.0052, birth, 0.625, r(0.73, 1.34), false)
  }
  for (let i = 0; i < 2450; i++) {
    const a = r(0, tau),
      v = r(-1, 1),
      rr = sqrt(1 - v * v)
    const d = V(rr * sin(a), v, rr * cos(a))
    const x = zinc.position.clone().add(V(d.x * 0.216, d.y * 0.17, d.z * 0.182))
    const t = r(0.026, 0.31)
    if (i % 3 === 0)
      branch(
        x,
        d,
        V(-cos(a), 0, sin(a)),
        r(0.042, 0.225),
        r(0.0016, 0.0071),
        0.0028,
        t,
        r(0.199, 0.461),
        r(0.49, 1.13),
      )
    tiles.push([x, r(0, 36), r(0.009, 0.035), t, r(0.41, 1.35)])
  }
  // Flat sprays emerge on opposite sides of the seed below the taller
  // combs. Vary the tilt of their planes to break up the long reflection.
  for (let i = 0; i < 14; i++) {
    const a = (i % 2) * PI + r(-0.41, 0.36),
      d = V(cos(a), r(0.027, 0.129), sin(a)).normalize()
    const n = V(-sin(a), 0, cos(a)).applyAxisAngle(d, r(-0.57, 0.55))
    const origin = zinc.position.clone().addScaledVector(d, 0.134)
    comb(origin, d, n, r(0.54, 0.722), r(0.007, 0.011), r(0.148, 0.219), r(0.169, 0.215), r(0.52, 0.914), false)
  }
  const grow = plant(),
    grains = encrust(body, tiles)
  return {
    root,
    seek(p) {
      body.visible = p > 0.019
      water(p, 0.104)
      grow(p)
      grains(p)
    },
  }
}

export { rain } from './golden-rain.js'
