import * as T from 'three'

const TAU = Math.PI * 2
const clamp = T.MathUtils.clamp
const smooth = T.MathUtils.smoothstep
const point = (x, y, z) => new T.Vector3(x, y, z)

// Keep the museum's lighting, shadows, BRDF and photographic exposure.
// All fine features are fixed in local material coordinates.
const common = `
 varying vec3 copperP;
 varying vec4 drawing;
 uniform float reveal;
 float hashCu(vec2 p){
   vec3 x=fract(p.xyx*vec3(.1031,.103,.0973));
   x+=dot(x,x.yzx+33.33);
   return fract((x.x+x.y)*x.z);
 }
 float grainCu(vec2 p){
    vec2 i=floor(p),q=fract(p);
    q=q*q*(3.-2.*q);
    return mix(mix(hashCu(i),hashCu(i+vec2(1.,0.)),q.x),
               mix(hashCu(i+vec2(0.,1.)),hashCu(i+1.),q.x),q.y);
 }
 vec3 perturbCu(vec3 n,vec3 vViewPosition,float h){
    vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
    vec3 s=cross(dy,n),t=cross(n,dx);
    float det=dot(dx,s);
    vec3 slope=sign(det)*(dFdx(h)*s+dFdy(h)*t)/max(1.e-10,abs(det));
    return normalize(n-slope/(1.+1.75*length(slope)));
 }
`
function material(reveal, key, shading, clear = '') {
  const surface = clear
    ? new T.MeshPhysicalMaterial({ clearcoat: 0.86, clearcoatRoughness: 0.109 })
    : new T.MeshStandardMaterial()
  surface.customProgramCacheKey = () => 'copper.cabinet.' + key
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.reveal = reveal
    shader.vertexShader =
      'attribute vec4 drawCu;varying vec3 copperP;varying vec4 drawing;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n copperP=position;drawing=drawCu;',
      )
    shader.fragmentShader =
      common +
      shader.fragmentShader
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + shading)
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n' + clear)
  }
  return surface
}

const lacquer = `
 float endDistance=min(drawing.x,wireLength-drawing.x);
 vec2 around=drawing.yz;
 vec2 p=vec2(endDistance,around.x*.077+around.y*.046);
 float aa=length(fwidth(copperP));
 float resolved=1.-smoothstep(.001,.008,aa);
 float scratch=grainCu(p*vec2(38.,2190.));
 float groove=grainCu((p+vec2(0.,around.y*.073))*vec2(11.,584.));
 float speck=grainCu(copperP.xy*548.+copperP.z*171.);
 float pit=smoothstep(.62,.89,.54*speck+.46*scratch);
 float dye=grainCu(vec2(endDistance*.767,around.y*2.1));
 float line=grainCu(vec2(around.x*3.,around.y*3.)+3.*endDistance);
 float chips=grainCu(p*vec2(91.,137.)+line*.74);
 float scraped=smoothstep(.68,.89,.61*groove+.39*scratch);
 float boundary=(drawing.x<wireLength*.5?.095:.285)+reveal*(drawing.x<wireLength*.5?.383:.869);
 boundary+=(line-.5)*.094+.029*around.x+.043*(chips-.5)+.024*scraped;
 float bare=1.-smoothstep(-.004,.007,endDistance-boundary);
 float chip=(1.-smoothstep(.0,.013,abs(endDistance-boundary)))*(.29+.71*chips);
 vec3 varnish=mix(vec3(.231,.014,.004),vec3(.556,.078,.009),.13+.71*dye+.16*line);
 vec3 copper=mix(vec3(.614,.166,.092),vec3(.982,.469,.304),.34+.36*groove+.19*scratch);
 float cavity=drawing.w;
 float sheen=.905+.092*groove+.095*scratch*resolved-.153*pit*resolved;
 diffuseColor.rgb=mix(varnish,copper,bare)*sheen*cavity;
 diffuseColor.rgb+=vec3(.22,.122,.056)*chip;
 roughnessFactor=mix(.163+.066*groove,.219+.116*scratch+.13*scraped,bare)+.142*chip;
 metalnessFactor=mix(.864,.989,bare);
 float heights=(.00026*groove+.00018*scratch-.00021*pit)*resolved;
 normal=perturbCu(normal,vViewPosition,(.32+.74*bare)*heights+.00064*(1.-bare)+.00035*chip);
 clearcoatNormal=normalize(mix(clearcoatNormal,normal,.39));
`
const cutFace = `
 vec2 q=drawing.xy;
 float edge=length(q);
 float line=grainCu(q*vec2(4.,53.));
 float crack=grainCu(q*38.);
 float dent=exp(-abs(q.x+.064*(crack-.5))*10.);
 float rim=smoothstep(.899,1.,edge);
 float burnish=smoothstep(.36,.834,line);
 vec3 tint=mix(vec3(.551,.173,.077),vec3(.936,.433,.215),.49*line+.27*crack+.116);
 diffuseColor.rgb=tint*(.86-.63*dent+.46*rim);
 roughnessFactor=.309-.068*burnish+.21*dent;
 metalnessFactor=.965;
 normal=perturbCu(normal,vViewPosition,.000076*line+.000054*crack-.00057*dent);
`

// The inner course winds down the former. A rolled crossover at the lower
// shoulder returns on the outside. Both free leads belong to this same path.
function route() {
  const points = []
  const phi = -1.146
  const helix = (t) => {
    const a = phi + TAU * t
    const transition = clamp(t - 8, 0, 1)
    const crossing = smooth(transition, 0, 1)
    const height = 0.15 * (Math.max(8 - t, t - 9, 0) - 4) - 0.083 * Math.sin(Math.PI * transition)
    const r = 0.709 + 0.154 * crossing + 0.0028 * Math.sin(a * 3.12) + 0.004 * Math.sin(t * 2.81)
    return point(r * Math.sin(a), height + 0.0035 * Math.sin(t * 9.88), r * Math.cos(a))
  }
  const front = helix(17)
  points.push(
    point(-0.472, 0.926, -0.777),
    point(-0.635, 0.818, -0.529),
    point(-0.69, 0.719, -0.241),
    point(-0.7, 0.645, 0.117),
  )
  for (let i = 0; i <= 17 * 56; i++) points.push(helix(i / 56))
  points.push(
    point(front.x + 0.102, 0.617, front.z + 0.209),
    point(-0.384, 0.722, 0.856),
    point(-0.061, 0.829, 0.931),
    point(0.161, 0.864, 1.019),
    point(0.233, 0.904, 1.219),
  )
  const path = new T.CatmullRomCurve3(points, false)
  path.arcLengthDivisions = 8192
  return path
}

function winding(root, reveal) {
  const radius = 0.0715,
    path = route(),
    length = path.getLength()
  // Frame the entire length once; both cut faces share the last edge loops.
  const n = 1720,
    m = 34,
    frames = path.computeFrenetFrames(n, false)
  const pts = [],
    draw = [],
    idx = []
  const a = point(),
    axis = point(),
    shift = point()
  for (let i = 0; i <= n; i++) {
    const centre = path.getPointAt(i / n)
    const dist = length * Math.min(i / n, 1 - i / n),
      side = i < n / 2 ? -1 : 1
    const near = 1 - smooth(dist, 0, 0.158)
    const buried = smooth(dist, 0.81, 1.68)
    const radial = Math.hypot(centre.x, centre.z)
    for (let j = 0; j <= m; j++) {
      const t = (TAU * j) / m,
        x = Math.cos(t),
        y = Math.sin(t)
      axis.copy(frames.normals[i]).multiplyScalar(x).addScaledVector(frames.binormals[i], y)
      // Flattening, flare and the marks of opposing shear blades.
      const r = radius * (1 - 0.015 * near + 0.006 * Math.sin(4 * t + dist * 12) * near)
      shift.copy(axis).multiplyScalar(r)
      shift.addScaledVector(frames.normals[i], -0.011 * x * near)
      shift.addScaledVector(frames.binormals[i], 0.006 * y * near)
      shift.addScaledVector(frames.tangents[i], side * near * (0.021 - 0.038 * Math.abs(x) + 0.009 * y))
      a.copy(centre).add(shift)
      pts.push(a.x, a.y, a.z)
      const outer = (axis.x * centre.x + axis.z * centre.z) / radial
      const open = radial > 0.78 ? outer : -outer
      const edge = smooth(Math.abs(centre.y), 0.49, 0.621)
      const visibility = clamp(
        0.131 + 0.92 * smooth(open, -0.24, 0.791) + 0.74 * edge * Math.abs(axis.y),
        0.124,
        1,
      )
      draw.push((i / n) * length, x, y, 1 - (1 - visibility) * buried)
      if (i && j) {
        const k = i * (m + 1) + j
        idx.push(k - m - 2, k - m - 1, k, k - m - 2, k, k - 1)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  geo.setAttribute('drawCu', new T.Float32BufferAttribute(draw, 4))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  // Weld the longitudinal seam normals without introducing a UV seam.
  const normals = geo.attributes.normal
  for (let i = 0; i <= n; i++) {
    const k = i * (m + 1)
    a.fromBufferAttribute(normals, k)
      .add(axis.fromBufferAttribute(normals, k + m))
      .normalize()
    normals.setXYZ(k, a.x, a.y, a.z)
    normals.setXYZ(k + m, a.x, a.y, a.z)
  }
  root.add(
    new T.Mesh(
      geo,
      material(
        reveal,
        'enamel',
        lacquer.replaceAll('wireLength', length.toFixed(6)),
        `
    material.clearcoat*=1.-bare;
    material.clearcoatRoughness+=.031*groove+.128*scraped*resolved;
  `,
      ),
    ),
  )
  const face = material(reveal, 'end', cutFace)
  for (const side of [-1, 1]) {
    const b = side === 1 ? n : 0,
      cap = new T.BufferGeometry()
    const centre = path.getPointAt(side === 1 ? 1 : 0)
    const tip = centre.clone().addScaledVector(frames.tangents[b], side * 0.014)
    const positions = tip.toArray(),
      texture = [0, 0, 0, 0],
      indices = []
    const triangle = (i, j, k) => (side === 1 ? indices.push(i, j, k) : indices.push(i, k, j))
    for (let i = 1; i <= 17; i++)
      for (let j = 0; j < m; j++) {
        const k = (b * (m + 1) + j) * 3
        const r = i / 17,
          x = r * Math.cos((TAU * j) / m),
          y = r * Math.sin((TAU * j) / m)
        a.fromArray(pts, k).lerp(centre, 1 - r)
        const split =
          0.021 -
          0.007 * Math.exp(-Math.abs(x) * 48) +
          0.00053 * Math.sin(y * 27) +
          0.00041 * Math.sin(x * 23 + y * 16)
        a.addScaledVector(frames.tangents[b], side * (1 - r) * split)
        positions.push(a.x, a.y, a.z)
        texture.push(x, y, 0, 0)
        const row = 1 + (i - 1) * m,
          here = row + j,
          next = row + ((j + 1) % m)
        if (i === 1) triangle(0, here, next)
        else {
          triangle(here - m, here, next)
          triangle(here - m, next, next - m)
        }
      }
    cap.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    cap.setAttribute('drawCu', new T.Float32BufferAttribute(texture, 4))
    cap.setIndex(indices)
    cap.computeVertexNormals()
    root.add(new T.Mesh(cap, face))
  }
  root.rotation.set(0.531, 0.072, -0.559, 'ZYX')
}

const scale = `
 vec2 p=copperP.xy+copperP.z*vec2(-.247,.46);
 float aa=length(fwidth(copperP));
 float fine=1.-smoothstep(.00081,.0082,aa);
 float rolled=mix(.5,grainCu(vec2(6.7*p.x,417.*p.y)),.16+.84*fine);
 float file=mix(.5,grainCu(p*vec2(29.,1192.)),fine);
 float stria=grainCu(p*vec2(11.6,137.)+.31*rolled);
 float scuff=grainCu(vec2(17.*p.x,520.*(p.y-.147*p.x)));
 float gouge=smoothstep(.79,.969,scuff)*fine;
 float scratch=smoothstep(.71,.91,file)*fine;
 float matte=grainCu(4.71*p);
 vec2 bend=vec2(matte,grainCu(6.1*p+.22*matte));
 mat2 turn=mat2(.821,.571,-.571,.821);
 float islands=grainCu(9.8*p+1.7*bend);
 float wrinkle=grainCu(25.*turn*p+1.43*bend+islands);
 float chips=grainCu(68.*turn*turn*p+wrinkle+1.86*bend);
 float porous=grainCu(167.*turn*p+.69*chips);
 float fleck=grainCu(499.*p+porous);
 float grain=mix(.5,fleck,fine);
 float wear=.27*matte+.29*islands+.16*wrinkle+.153*chips+.087*porous+.04*grain;
 float border=max(abs(drawing.x)*.825,abs(drawing.y)*1.36);
 float lamp=1.-length((p-vec2(.075,.06))*vec2(.647,.894));
 float patches=grainCu(turn*p*3.93+.56*islands);
 float abrupt=smoothstep(.633,.88,patches+.22*(chips-.5));
 float cloud=.367*lamp+.921*(wear-.47)-.15*smoothstep(.69,.99,border)-.237*abrupt;
 float coat=smoothstep(.016,.066,cloud-1.01*reveal*reveal-.061*gouge);
 float fringe=smoothstep(-.104,.032,cloud-1.01*reveal*reveal);
 float flake=smoothstep(.351,.686,.37*wrinkle+.63*chips+.182*(porous-.5));
 float shear=smoothstep(.56,.76,grainCu(7.4*turn*p+.236*bend)+.47*(chips-.5)+.16*(islands-.5));
 float pits=smoothstep(.663,.878,.62*porous+.38*grain);
 vec3 Cu=mix(vec3(.489,.111,.051),vec3(.99,.415,.221),.48*matte+.41*rolled+.11*file);
 Cu*=.573+.24*rolled+.16*grain+.14*stria-.18*scratch-.34*gouge;
 vec3 tarnish=vec3(.215,.046,.012)*(.57+islands+.21*grain);
 Cu=mix(Cu,tarnish,.817*fringe);
 vec3 black=mix(vec3(.0019,.0023,.0025),vec3(.029,.026,.026),.45*islands+.30*flake+.25*porous);
 black*=.55+.39*grain+.58*chips-.23*pits;
 diffuseColor.rgb=mix(Cu,black,coat);
 roughnessFactor=mix(.277+.17*matte+.095*rolled+.063*scratch-.042*drawing.w,.534+.16*porous+.152*flake-.19*shear,coat);
 metalnessFactor=mix(.972-.297*fringe,.039,coat);
 float tool=(.00022*rolled+.000094*file-.000321*gouge)*fine;
 float crust=.00131*coat+.00091*wrinkle+.00039*porous+.00089*flake-.00038*pits+.00073*shear;
 normal=perturbCu(normal,vViewPosition,tool*(1.-.82*coat)+crust*coat);
`
function sheet(root, reveal) {
  const w = 1.197,
    h = 0.741,
    d = 0.031
  const geom = new T.BoxGeometry(2 * w, 2 * h, 2 * d, 174, 111, 5)
  const p = geom.attributes.position
  const a = point(),
    b = point(),
    data = []
  for (let i = 0; i < p.count; i++) {
    a.fromBufferAttribute(p, i)
    const x = a.x,
      y = a.y,
      z = a.z
    b.set(clamp(x, -w + 0.037, w - 0.037), clamp(y, -h + 0.037, h - 0.037), z)
    if (a.distanceTo(b) > 0.037) a.sub(b).setLength(0.037).add(b)
    const edge = Math.max(Math.abs(x) / w, Math.abs(y) / h)
    const k = smooth(edge, 0.975, 1)
    const nick =
      0.00087 * Math.sin(57 * x + 191 * y + 6 * Math.cos(x * 18)) + 0.0006 * Math.sin(295 * x - 73 * y)
    const notch = 0.0052 * Math.exp(-(((x + 0.453) * 52) ** 2)) + 0.0037 * Math.exp(-(((x - 0.816) * 66) ** 2))
    a.x += k * nick
    a.y += k * (nick * 0.54 - notch * Math.sign(y))
    a.z +=
      0.054 * x * x -
      0.093 * x * y +
      0.009 * Math.sin(4 * y + 2 * x) +
      0.004 * Math.cos(11 * x - 2 * y) +
      nick * k * 0.43
    a.z += 0.11 * smooth(x, 0.79, 1.225) * smooth(y, 0.371, 0.74)
    p.setXYZ(i, a.x, a.y, a.z)
    data.push(x, y, z, k)
  }
  geom.setAttribute('drawCu', new T.Float32BufferAttribute(data, 4))
  geom.computeVertexNormals()
  root.add(new T.Mesh(geom, material(reveal, 'oxide', scale)))
  root.rotation.set(-0.172, -0.412, 0.213, 'ZYX')
}

export function copper(id) {
  const root = new T.Group(),
    reveal = { value: 0 }
  const wire = id === 'wire'
  if (!wire && id !== 'oxide') throw new RangeError('Unknown copper specimen ' + id)
  if (wire) winding(root, reveal)
  else sheet(root, reveal)
  return {
    element: 29,
    sample: false,
    root,
    fit: wire ? 1.015 : 0.945,
    exposure: wire ? 0.91 : 0.935,
    focus: wire ? 0.818 : 0.16,
    title: wire ? '漆包铜线绕组' : '铜片上的黑色氧化铜',
    action: wire ? '剥开端部漆层' : '对比裸铜',
    note: wire
      ? '漆包铜线是带绝缘漆层的金属制品。观察剪切端面与裸露铜芯。'
      : '表面模拟。黑色区域表示氧化铜（CuO），剥落处可见铜基底。可切换同一片材的裸铜外观。',
    update(t, amount = 0, pointer) {
      reveal.value = clamp(amount, 0, 1)
    },
  }
}
