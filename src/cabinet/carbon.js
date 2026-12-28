import * as T from 'three'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'

const { PI, sin, cos, abs, exp, min, max } = Math
const grade = (a) => T.MathUtils.smoothstep(a, 0, 1)
const grainGLSL = `
float cHash(vec2 p) {
  vec3 q = fract(p.xyx * vec3(.1031,.11369,.13787));
  q += dot(q,q.yzx+19.19);
  return fract((q.x+q.z)*q.y);
}
float cGrain(vec2 p) {
  vec2 a=floor(p), d=fract(p);
  d=d*d*(3.-2.*d);
  return mix(mix(cHash(a),cHash(a+vec2(1.,0.)),d.x),
             mix(cHash(a+vec2(0.,1.)),cHash(a+1.),d.x),d.y);
}
`

// A balanced 2/2 twill. At the next pick the crossing shifts by one tow.
// Use the length of the float and the cross section of the bundle separately.
function twill(angle, offset) {
  const mat = new T.MeshPhysicalMaterial({
    color: 0x202327, metalness: 0.07, roughness: 0.34, clearcoat: 0.405,
    clearcoatRoughness: 0.168, anisotropy: 0.81, specularIntensity: 0.58,
  })
  mat.customProgramCacheKey = () => 'c10-twill'
  mat.onBeforeCompile = (s) => {
    s.uniforms.warp = { value: new T.Vector3(cos(angle), sin(angle), offset) }
    s.fragmentShader = grainGLSL + 'uniform vec3 warp;\n' + s.fragmentShader
      .replace('#include <normal_fragment_maps>', `
        #include <normal_fragment_maps>
        vec2 uvC=mat2(warp.x,warp.y,-warp.y,warp.x)*vUv*15.78+warp.z;
        // A slight meander from changes in tow tension, shared by neighbours.
        uvC+=.091*vec2(cGrain(uvC*vec2(.72,.14)),cGrain(uvC*vec2(.112,.67)));
        vec2 k=floor(uvC), a=fract(uvC);
        float order=mod(k.x-k.y,4.);
        float weft=step(1.5,order);
        float run=mix(order+a.x,3.-order+a.y,weft);
        float crossSection=mix(a.y,a.x,weft)-.5;
        float turn=run-1.;
        float shoulder=smoothstep(.29,.5,abs(crossSection));
        float tuck=smoothstep(.61,1.,abs(turn));
        vec2 axis=mix(vec2(warp.x,-warp.y),vec2(warp.y,warp.x),weft);
        vec3 along=normalize(tbn[0]*axis.x+tbn[1]*axis.y);
        vec3 across=normalize(tbn[1]*axis.x-tbn[0]*axis.y)*(1.-2.*weft);
        vec2 stitched=mix(uvC,uvC.yx,weft);
        float pix=max(.001,max(length(dFdx(uvC)),length(dFdy(uvC))));
        float filament=(cGrain(stitched*vec2(.376,51.))-.5)*(1.-smoothstep(.012,.079,pix));
        float strand=(cGrain(stitched*vec2(.691,15.))-.5)*(1.-smoothstep(.046,.21,pix));
        float fuzz=cGrain(uvC*46.)-.5;
        float band=.77+filament*.63+strand*.31+.08*fuzz;
        float crest=1.-.57*shoulder-.376*tuck;
        float warpAO=clamp(crest*band,.063,1.17);
        vec3 curvature=along*(turn*.058+turn*tuck*.261)
                      +across*(crossSection*.161+shoulder*crossSection*.39+filament*.082+strand*.031);
        // The fibres reflect along a narrower cone than the clear resin coat.
        normal=normalize(normal+curvature);
        diffuseColor.rgb*=warpAO;
        roughnessFactor=clamp(.379-.117*warpAO+.107*strand+.068*filament,.203,.55);
      `)
      .replace('#include <clearcoat_normal_fragment_maps>', `
        #include <clearcoat_normal_fragment_maps>
        vec2 cut=vUv*vec2(14.,531.);
        float nick=smoothstep(.86,.993,cGrain(cut+vec2(0.,vUv.x*71.)));
        clearcoatNormal=normalize(clearcoatNormal+curvature*.109+tbn[0]*(.067*vUv.x)+tbn[1]*(.036*vUv.y)+.014*nick);
      `)
      .replace('#include <lights_physical_fragment>', `
        #include <lights_physical_fragment>
        material.anisotropyT=normalize(across-normal*dot(normal,across));
        material.anisotropyB=normalize(cross(normal,material.anisotropyT));
        material.specularColor*=warpAO*1.19;
        material.clearcoatRoughness+=.141*nick+.039*shoulder;
      `)
      .replace('#include <aomap_fragment>', `
        #include <aomap_fragment>
        // Along a bundle of glassy cylinders, all half vectors near the
        // plane perpendicular to its axis contribute to a single glint.
        #if NUM_DIR_LIGHTS > 0
          vec3 eyeC=normalize(vViewPosition);
          vec3 sparkle=vec3(0.);
          for(int j=0;j<NUM_DIR_LIGHTS;j++){
            vec3 lamp=directionalLights[j].direction;
            vec3 halfC=normalize(lamp+eyeC);
            float axial=dot(halfC,material.anisotropyB);
            float ribbon=exp(-39.*axial*axial)*max(.0,dot(lamp,normal));
            sparkle+=ribbon*directionalLights[j].color;
          }
          reflectedLight.directSpecular+=sparkle*.057*warpAO*warpAO;
          #if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV)
          // A broad, graduated strip follows the panorama in the resin.
          vec3 rayC=envMapRotation*inverseTransformDirection(reflect(-eyeC,clearcoatNormal),viewMatrix);
          float strip=rayC.x-.49*rayC.z+.35*(rayC.y-.74);
          float beam=exp(-72.*strip*strip)*smoothstep(.57,.81,rayC.y);
          float gloss=smoothstep(.812,.942,rayC.y)*(1.-smoothstep(.3,.62,abs(rayC.x)));
          vec3 soft=vec3(.858,.924,1.)*(.088*beam+.052*gloss);
          reflectedLight.indirectSpecular+=soft*envMapIntensity*(.69+.31*warpAO);
          #endif
        #endif
      `)
  }
  return mat
}

function carbonPlate() {
  const root = new T.Group()
  const shape = new T.Shape()
  shape.moveTo(-1.18, -0.726)
  shape.quadraticCurveTo(-1.18, -0.79, -1.116, -0.79)
  shape.lineTo(1.087, -0.79)
  shape.quadraticCurveTo(1.18, -0.79, 1.18, -0.697)
  shape.lineTo(1.18, 0.427)
  shape.quadraticCurveTo(1.18, 0.474, 1.145, 0.509)
  shape.lineTo(0.908, 0.751)
  shape.quadraticCurveTo(0.873, 0.79, 0.821, 0.79)
  shape.lineTo(-1.096, 0.79)
  shape.quadraticCurveTo(-1.18, 0.79, -1.18, 0.706)
  shape.closePath()
  const hole = new T.Path()
  hole.absarc(0.786, 0.413, 0.119, 0, 2 * PI, true)
  shape.holes.push(hole)
  const thickness = 0.038
  const geometry = new T.ExtrudeGeometry(shape, {
    depth: 0.032, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.004, bevelSegments: 3, curveSegments: 40,
  })
  geometry.translate(0, 0, -0.016)
  const edge = new T.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.621, metalness: 0.29 })
  edge.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec3 edgeC;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nedgeC=position;')
    s.fragmentShader = grainGLSL + 'varying vec3 edgeC;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', `
      #include <roughnessmap_fragment>
      float p=edgeC.x+edgeC.y;
      float saw=cGrain(vec2(p*594.,51.*edgeC.z));
      float layer=cGrain(vec2(p*15.,edgeC.z*243.));
      diffuseColor.rgb*=.39+.46*saw+.78*layer;
      roughnessFactor+=.17*(saw-.5);
    `)
  }
  const outside = 0.097, inside = outside + PI / 4
  const plies = [outside, inside, inside, outside].map((a, i) => {
    const ply = new T.Mesh(geometry, [twill(a, 0.214 * i), edge])
    root.add(ply)
    return ply
  })
  function update(_time, amount = 0) {
    const open = grade(amount)
    root.scale.setScalar(1 - 0.247 * open)
    root.rotation.set(-0.435 - 0.283 * open, 0.278, 0.163, 'ZYX')
    plies.forEach((ply, i) => {
      const rank = i - 1.5
      ply.position.set(0.047 * rank * open, 0, rank * (thickness + 0.384 * open))
      ply.rotation.z = -0.041 * rank * open
    })
  }
  update(0)
  return { root, element: 6, title: '斜纹碳纤维复合材料', action: '展开铺层', fit: 0.958, update }
}

export function carbon(id) {
  if (id === 'fiber') return carbonPlate()
  if (id === 'charcoal') return charcoal()
  throw new RangeError('Unknown carbon specimen ' + id)
}

// Both halves share a warped coordinate system. The cut faces therefore
// meet at the same fibre bundles and growth bands when the fissure closes.
function billet(side, noise) {
  const points = [], tissue = [], index = []
  function sample(x, y, z, face) {
    const radius = Math.hypot(x, z)
    const phi = Math.atan2(z, x)
    const field = (a, b, k) => noise.noise(x * a + k, y * b - k, z * a + k)
    const base = field(2.44, 0.87, 2.73)
    const fine = field(22.1, 3.17, 7.84)
    const rough = field(51.3, 25.51, 5.16)
    const edge = grade((radius - 0.826) / 0.174)
    const split = grade((0.164 - abs(x)) / 0.164)
    const end = grade((abs(y) - 0.83) / 0.17)
    // Deep radial checks only extend partway into the end grain. Smaller
    // cracks follow the direction of the wood and branch in the outer rind.
    const theta = phi + 0.042 * base + 0.004 * fine
    const cracks = (u, k) => exp(-k * abs(u - Math.round(u)))
    const radial = theta + 0.116 * sin(3 * phi + 0.518) + 0.061 * cos(7 * phi - 1.11)
    const deep = cracks(15 * radial / (2 * PI) + 0.117, 25) *
      grade((radius - 0.368 - 0.413 * sin(7 * phi + 0.94 * y)) / 0.36) *
      (0.54 + 0.46 * grade(0.62 + 0.57 * cos(8 * phi + y)))
    const hair = cracks(38 * theta / (2 * PI) + 0.29 * field(3, 1.2, 4.6), 19) * edge
    const joint = cracks(y * 2.16 + 0.39 * base + 0.057 * fine, 21) *
      grade(0.39 + 0.61 * sin(theta * 5 + y * 4.5)) * edge
    const cleft = min(1, deep + hair * 0.45 + joint * 0.78)
    const chip = max(0, 0.67 - Math.hypot((x + 0.48) * 1.76, (z - 0.88) * 1.57, (y - 1) * 1.77))
    const score = field(9.53, 1.56, 3.51)
    let r = 0.704 * (0.95 + 0.067 * sin(3 * phi + 0.5) + 0.043 * cos(7 * phi - y * 0.4) + 0.123 * base)
    r += 0.029 * score + 0.014 * fine + 0.011 * rough - 0.041 * end - 0.131 * chip
    r -= edge * (0.067 * deep + 0.036 * hair + 0.055 * joint)
    const torn = noise.noise(z * 12.7 + 6.24, y * 1.78, 6.59)
    const splitLine = 0.025 * sin(6.12 * z + 0.62 * y) + 0.016 * torn + 0.007 * fine
    const gap = 0.005 + 0.014 * abs(torn) + 0.048 * end * edge + 0.009 * abs(rough)
    const xx = x * r + split * splitLine + side * gap * (0.46 + 0.54 * split) + 0.028 * cos(4.21 * y)
    const zz = z * r * 0.963 + 0.038 * sin(2.12 * y)
    const yy = y * (0.932 + 0.04 * base + (0.008 + 0.036 * edge) * score + 0.008 * fine + 0.005 * rough
      - 0.201 * chip - 0.043 * edge - 0.059 * deep - 0.024 * hair) + 0.087 * x - 0.063 * z
    points.push(xx, yy, zz)
    tissue.push(x, y, z, face + 0.44 * cleft)
  }
  // Matching segment counts on the round ends and the exposed split.
  function grid(width, height, reverse, fn, cap = false) {
    const offset = points.length / 3
    for (let j = 0; j <= height; j++) {
      for (let i = 0; i <= width; i++) {
        // Use one central vertex per end. Avoid a zero-area triangle
        // for every radial segment, and keep its normal well defined.
        if (cap && !j && i) continue
        fn(i / width, j / height)
        if (!i || !j) continue
        const d = points.length / 3 - 1
        if (cap && j === 1) {
          if (reverse) index.push(offset, d - 1, d)
          else index.push(offset, d, d - 1)
          continue
        }
        const a = d - width - 2, b = a + 1, c = d - 1
        if (reverse) index.push(a, c, b, b, c, d)
        else index.push(a, b, c, b, d, c)
      }
    }
  }
  const arc = (u, y, r, face) => {
    const a = (u - 0.5) * PI
    const x = (u === 0 || u === 1 || !r) ? 0 : side * cos(a) * r
    sample(x, y, r ? sin(a) * r : 0, face)
  }
  grid(204, 76, side > 0, (u, v) => arc(u, v * 2 - 1, 1, 0))
  for (const end of [-1, 1]) grid(204, 44, end !== side, (u, v) => arc(u, end, v, 1), true)
  grid(88, 76, side < 0, (u, v) => sample(0, v * 2 - 1, u * 2 - 1, 2))
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('anatomy', new T.Float32BufferAttribute(tissue, 4))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

function carbonized() {
  const mat = new T.MeshStandardMaterial({ color: 0x252221, roughness: 0.713, metalness: 0.127 })
  mat.customProgramCacheKey = () => 'c10-charred'
  mat.onBeforeCompile = (s) => {
    s.vertexShader = 'attribute vec4 anatomy;\nvarying vec4 wood;\n' + s.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nwood=anatomy;')
    s.fragmentShader = grainGLSL + `
      varying vec4 wood;
      // Scattered vessels with a dark bore and a ragged reflective lip.
      vec2 poreC(vec2 q, float size) {
        vec2 k=floor(q);
        vec2 center=.26+.48*vec2(cHash(k+13.),cHash(k-21.));
        vec2 offset=(fract(q)-center)*vec2(1.,1.27);
        float d=length(offset)-size*(.3+.73*cHash(k));
        float aa=clamp(.66*length(fwidth(q)),.008,.198);
        float fade=1.-smoothstep(.31,1.34,aa*4.);
        float hollow=(1.-smoothstep(-aa,aa,d))*fade;
        float lip=(1.-smoothstep(.009,aa+.036,abs(d-.017)))*fade;
        return vec2(hollow,lip);
      }
    ` + s.fragmentShader
      .replace('#include <normal_fragment_maps>', `
        #include <normal_fragment_maps>
        float face=floor(wood.w+.061);
        float cleft=clamp((wood.w-face)/.44,0.,1.);
        float end=step(.5,face)*(1.-step(1.5,face));
        float split=step(1.5,face);
        vec2 p=wood.xz;
        float bend=cGrain(p*4.69);
        float r=length((p+vec2(-.067,.13))*vec2(1.,.97));
        float radius=10.34*r+.43*bend+.061*cGrain(p*40.4);
        float band=fract(radius);
        float early=1.-smoothstep(.1,.36,abs(band-.25));
        float ray=abs(sin(53.*atan(p.y+.13,p.x-.067)+1.1*bend+.19*sin(radius)));
        float spoke=1.-smoothstep(.021,.122,ray);
        vec2 q=vec2(atan(p.y,p.x+.00001),wood.y);
        if(split>.5) q.x=p.y;
        q.x+=.025*cGrain(q*vec2(4.2,1.71))+.003*cos(11.*q.y+26.*q.x);
        vec2 grainUV=mix(q*vec2(77.,3.17),p*37.,end);
        vec2 root=p*22.+.53*vec2(bend,cGrain(p*9.1));
        vec2 dots=poreC(root,.142+.21*early);
        vec2 fine=poreC(p*46.+.088*cGrain(27.*p),.148);
        vec2 lumen=poreC(q*vec2(56.,2.76),.241);
        float bore=mix(lumen.x*.76,dots.x+.6*fine.x,end);
        float rim=mix(lumen.y*.56,dots.y+.66*fine.y,end);
        float fibre=cGrain(grainUV);
        float splinter=cGrain(grainUV*vec2(2.71,2.38)+.21*fibre);
        float ribbon=cGrain(grainUV*vec2(.28,.55));
        float soot=cGrain(grainUV*vec2(.138,.217));
        float fleck=cGrain(grainUV*vec2(5.91,14.61));
        float ash=smoothstep(.61,.84,.52*soot+.29*fleck+.19*splinter)*(1.-split*.84);
        float carbonAO=(1.-.91*smoothstep(.04,.8,cleft))*(1.-.83*saturate(bore));
        float reflectance=.186+.38*fibre+.346*ribbon+.291*splinter+.26*fleck;
        vec3 color=mix(vec3(.026,.023,.0218),vec3(.032,.031,.028),end);
        color*=reflectance*(.73+.41*soot+.346*end*early+.61*rim+.38*end*spoke);
        color+=vec3(.105,.094,.088)*ash;
        diffuseColor.rgb=color;
        roughnessFactor=clamp(.701+.17*fibre-.241*splinter-.153*ribbon+.19*ash+.188*bore,.296,.978);
        float relief=.25*fibre+.22*splinter+.095*fleck-.41*bore+.24*rim+.11*end*spoke;
        vec3 dxC=dFdx(-vViewPosition),dyC=dFdy(-vViewPosition);
        vec3 txC=cross(dyC,normal),tyC=cross(normal,dxC);
        float detC=dot(dxC,txC);
        vec3 gradientC=sign(detC)*(dFdx(relief)*txC+dFdy(relief)*tyC);
        normal=normalize(normal-0.0029*gradientC/max(1.e-10,abs(detC)));
      `)
      .replace('#include <opaque_fragment>', `
        outgoingLight*=carbonAO*(.79+.26*fibre);
        #include <opaque_fragment>
      `)
  }
  return mat
}

function charcoal() {
  const root = new T.Group(), noise = new ImprovedNoise(), mat = carbonized()
  const halves = [-1, 1].map((side) => {
    const o = new T.Mesh(billet(side, noise), mat)
    root.add(o)
    return o
  })
  function update(_time, amount = 0) {
    const open = grade(amount)
    root.rotation.set(0.771 - 0.227 * open, -0.227 * (1 - open), -0.453 + 0.32 * open, 'ZXY')
    root.scale.setScalar(1 - 0.263 * open)
    halves.forEach((piece, i) => {
      const side = i * 2 - 1
      piece.rotation.y = 0.746 * open * side
      piece.position.x = 0.552 * open * side
    })
  }
  update(0)
  return { root, element: 6, title: '木炭的导管与裂隙', action: '沿裂隙分开', exposure: 1.27, fit: 0.939, update }
}
