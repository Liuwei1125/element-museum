import * as T from 'three'
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

// The scalar field is positive inside the nugget. Sampling it on either side
// of the surface avoids triangular facets in very close specular reflections.
function sampleOre(field, size) {
  const slice = size * size
  return (x, y, z) => {
    const u = (x + 1) * size * 0.5,
      v = (y + 1) * size * 0.5,
      w = (z + 1) * size * 0.5
    if (u < 0 || v < 0 || w < 0 || u >= size - 1 || v >= size - 1 || w >= size - 1) return -1
    const a = u | 0,
      b = v | 0,
      c = w | 0
    const fx = u - a,
      fy = v - b,
      fz = w - c
    const i = a + b * size + c * slice,
      j = i + slice
    return (
      (1 - fz) *
        ((1 - fy) * ((1 - fx) * field[i] + fx * field[i + 1]) +
          fy * ((1 - fx) * field[i + size] + fx * field[i + size + 1])) +
      fz *
        ((1 - fy) * ((1 - fx) * field[j] + fx * field[j + 1]) +
          fy * ((1 - fx) * field[j + size] + fx * field[j + size + 1]))
    )
  }
}

// Store local sky visibility rather than a directional baked shadow. A
// rotating light can still enter a recess left in shadow by another light.
function finishNugget(geom, field, size) {
  const sample = sampleOre(field, size)
  const v = geom.attributes.position
  // Relax only a fraction of a grid cell at the cut edges. The mass, ridge
  // silhouettes and deeper folds should survive even under magnification.
  const sums = new Float32Array(v.count * 4),
    indices = geom.index.array
  for (let i = 0; i < indices.length; i++) {
    const u = indices[i] * 4,
      j = indices[i % 3 === 2 ? i - 2 : i + 1]
    sums[u] += v.getX(j)
    sums[u + 1] += v.getY(j)
    sums[u + 2] += v.getZ(j)
    sums[u + 3]++
  }
  for (let i = 0; i < v.count; i++) {
    const k = i * 4,
      weight = 0.48 / sums[k + 3]
    v.setXYZ(
      i,
      v.getX(i) * 0.52 + sums[k] * weight,
      v.getY(i) * 0.52 + sums[k + 1] * weight,
      v.getZ(i) * 0.52 + sums[k + 2] * weight,
    )
  }
  const normal = new T.BufferAttribute(new Float32Array(v.count * 3), 3)
  const visibility = new T.BufferAttribute(new Float32Array(v.count), 1)
  const flattened = new T.BufferAttribute(new Float32Array(v.count * 3), 3)
  const n = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    d = new T.Vector3()
  const step = 1.72 / size
  const distances = [0.033, 0.066, 0.116, 0.196, 0.314]
  const directions = Array.from({ length: 10 }, (_, i) => {
    const y = (i + 0.5) / 10,
      r = Math.sqrt(1 - y * y),
      angle = 2.39996323 * i
    return [Math.cos(angle) * r, Math.sin(angle) * r, y]
  })
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i)
    n.set(
      sample(x - step, y, z) - sample(x + step, y, z),
      sample(x, y - step, z) - sample(x, y + step, z),
      sample(x, y, z - step) - sample(x, y, z + step),
    ).normalize()
    if (n.lengthSq() < 0.1) n.set(0, 0, 1)
    normal.setXYZ(i, n.x, n.y, n.z)
    // Orthonormal basis about the local outward direction.
    const sign = n.z < 0 ? -1 : 1,
      k = -1 / (sign + n.z),
      xy = n.x * n.y * k
    a.set(1 + sign * n.x * n.x * k, sign * xy, -sign * n.x)
    b.set(xy, sign + n.y * n.y * k, -n.y)
    let blocked = 0
    for (const [u, w, h] of directions) {
      d.copy(n).multiplyScalar(h).addScaledVector(a, u).addScaledVector(b, w)
      let opacity = 0
      for (const dist of distances) {
        const value = sample(x + d.x * dist, y + d.y * dist, z + d.z * dist)
        opacity = Math.max(opacity, T.MathUtils.smoothstep(value / dist, -0.16, 0.21) * (1 - 0.84 * dist))
      }
      blocked += opacity * (0.5 + h)
    }
    visibility.setX(i, Math.max(0.025, 1 - 0.1 * blocked))
    flattened.setXYZ(i, x * 1.31, y * 1.18, z * 0.127 + Math.sin(y * 11 + x * 7) * 0.009)
  }
  geom.setAttribute('normal', normal)
  geom.setAttribute('sky', visibility)
  geom.morphAttributes.position = [flattened]
}

function placerSurface(shader) {
  const vary = 'varying vec3 goldPosition; varying mat3 goldFrame; varying float goldSky;\n'
  shader.vertexShader =
    vary +
    'attribute float sky;\n' +
    shader.vertexShader.replace(
      '#include <beginnormal_vertex>',
      `
    #include <beginnormal_vertex>
    goldPosition=position;
    goldFrame=mat3(modelViewMatrix)/length(modelViewMatrix[0].xyz);
    goldSky=sky;
    // The normal follows the inverse transpose of the hammer deformation.
    #ifdef USE_MORPHTARGETS
      float press=morphTargetInfluences[0];
      float roll=press*.009*cos(position.y*11.+position.x*7.);
      objectNormal.z/=1.-.873*press;
      objectNormal.xy=(objectNormal.xy-roll*vec2(7.,11.)*objectNormal.z)/(1.+press*vec2(.31,.18));
    #endif
    `,
    )
  shader.fragmentShader =
    vary +
    `
    float speck(vec3 p){
      p=fract(p*vec3(.1031,.103,.0973));
      p+=dot(p,p.zyx+33.33);
      return fract((p.x+p.y)*p.z);
    }
    // Smooth value noise with analytic derivatives.
    // One height field drives slopes, polished lips and occluded pit floors.
    vec4 mineral(vec3 p){
      vec3 f=fract(p),v=floor(p),u=f*f*(3.-2.*f);
      const vec2 o=vec2(0.,1.);
      vec4 lo=vec4(speck(v),speck(v+o.yxx),speck(v+o.xyx),speck(v+o.yyx));
      vec4 hi=vec4(speck(v+o.xxy),speck(v+o.yxy),speck(v+o.xyy),speck(v+o.yyy));
      vec4 l=mix(lo,hi,u.z),ww=hi-lo;
      vec2 dx=l.yw-l.xz, dz=mix(ww.xz,ww.yw,u.x),r=mix(l.xz,l.yw,u.x);
      return vec4(vec3(mix(dx.x,dx.y,u.y),r.y-r.x,mix(dz.x,dz.y,u.y))*6.*f*(1.-f),mix(r.x,r.y,u.y));
    }
    ` +
    shader.fragmentShader
      .replace(
        '#include <normal_fragment_begin>',
        `
      float faceDirection=gl_FrontFacing ? 1. : -1.;
      vec3 normal=normalize(vNormal);
      vec3 nonPerturbedNormal=normal;
      vec3 p=goldPosition;
      float footprint=max(length(dFdx(p)),length(dFdy(p)));
      float mid=1.-smoothstep(.006,.018,footprint);
      float fine=1.-smoothstep(.0014,.0065,footprint);
      float micro=1.-smoothstep(.00045,.0029,footprint);

      vec4 veins=mineral(p*10.2+vec3(17.,.81,33.2));
      vec4 pebble=mineral(p*32.+veins.w*.72);
      vec4 dent=mineral(p*76.+pebble.w*.63);
      vec4 grain=mineral(p*194.+dent.w*.78);
      vec4 dust=mineral(p*411.+grain.w*.24);
      float cavity=smoothstep(.57,.91,dent.w+.22*(grain.w-.5))*mid;
      float recess=1.-goldSky;
      float sediment=smoothstep(.25,.72,recess+.33*(veins.w-.42)+.22*cavity);
      float polish=smoothstep(.18,.73,pebble.w-.33*recess-.18*cavity+.17*(veins.w-.5));
      float pits=smoothstep(.64,.92,grain.w+.16*(dust.w-.5))*fine;
      // Short shears in different directions taper as they leave a polished ridge.
      vec3 axis=normalize(vec3(.29,.92,-.24)+.23*veins.xyz);
      vec4 nick=mineral(vec3(p.x*15.,dot(p,vec3(.29,.92,-.24))*271.+veins.w*1.33,p.z*39.));
      float mark=smoothstep(.59,.825,nick.w)*fine*(.28+.72*polish);
      vec3 slope=.052*pebble.xyz+(.035-.215*cavity)*dent.xyz*mid
              +(.066-.122*pits)*grain.xyz*fine+.078*dust.xyz*micro
              -axis*nick.y*mark*.18;
      normal=normalize(normal-goldFrame*slope);
      vec3 u=goldFrame*axis;
      vec3 tangent=normalize(u-normal*dot(normal,u)+vec3(.00001));
      mat3 tbn=mat3(tangent,cross(normal,tangent),normal);
      roughnessFactor=clamp(roughnessFactor+.058*(grain.w-.5)*fine
            +.104*cavity +.088*pits +.086*sediment +.092*mark
            -.094*polish +.06*(1.-fine),.143,.64);
      diffuseColor.rgb*=mix(vec3(1.,1.03,.98),vec3(.78,.62,.59),sediment);
      diffuseColor.rgb*=mix(vec3(.91,.79,.64),vec3(1.04,1.08,1.03),veins.w);
      diffuseColor.rgb*=1.-.31*cavity-.44*pits-.23*mark;
      `,
      )
      .replace(
        '#include <lights_physical_fragment>',
        `
      #include <lights_physical_fragment>
      material.anisotropy *= .22+.78*polish;
      material.alphaT=mix(pow2(material.roughness),1.,pow2(material.anisotropy));
    `,
      )
      .replace(
        '#include <aomap_fragment>',
        `
      #include <aomap_fragment>
      reflectedLight.indirectSpecular*=(.055+.945*pow(goldSky,1.78))*mix(vec3(1.),vec3(.84,.68,.46),recess);
    `,
      )
}

export function gold() {
  const root = new T.Group(),
    noise = new ImprovedNoise()
  const mat = new T.MeshPhysicalMaterial({
    color: 0xffcf5d,
    metalness: 0.986,
    roughness: 0.286,
    anisotropy: 0.27,
    envMapIntensity: 0.628,
  })
  const size = 108
  const ore = new MarchingCubes(size, mat, false, false, 144000)
  ore.isolation = 0
  // Anisotropic signed distance field for a water-worn placer nugget.
  const lobes = [
    [-0.48, 0.08, 0.013, 0.392, 0.423, 0.29],
    [-0.24, 0.252, 0, 0.307, 0.281, 0.269],
    [-0.342, 0.48, 0.03, 0.097, 0.13, 0.11],
    [-0.038, 0.092, -0.035, 0.457, 0.398, 0.362],
    [0.198, 0.24, -0.032, 0.209, 0.22, 0.248],
    [0.344, -0.097, 0.074, 0.246, 0.278, 0.209],
    [0.61, -0.298, 0, 0.248, 0.21, 0.192],
    [0.8, -0.431, 0.04, 0.115, 0.141, 0.13],
    [0.35, -0.397, -0.01, 0.52, 0.221, 0.246],
    [-0.291, -0.284, 0.04, 0.462, 0.35, 0.269],
    [-0.671, -0.266, 0, 0.156, 0.248, 0.19],
    [-0.755, 0.006, 0.007, 0.156, 0.169, 0.134],
    [-0.561, 0.214, 0.193, 0.164, 0.148, 0.143],
    [-0.15, 0.166, 0.232, 0.226, 0.131, 0.124],
    [-0.106, -0.435, 0.248, 0.197, 0.154, 0.151],
    [0.564, -0.232, 0.126, 0.143, 0.152, 0.13],
  ]
  const hollows = [
    [-0.366, 0.166, 0.263, 0.057, 0.082, 0.183],
    [-0.271, 0.126, 0.34, 0.03, 0.155, 0.104],
    [-0.487, -0.299, 0.206, 0.053, 0.088, 0.144],
    [-0.363, 0.434, 0.026, 0.076, 0.102, 0.141],
    [0.533, -0.303, 0.214, 0.086, 0.079, 0.161],
    [0.63, -0.31, 0.215, 0.062, 0.06, 0.125],
    [0.437, -0.421, 0.22, 0.06, 0.073, 0.137],
    [0.074, 0.035, 0.35, 0.048, 0.061, 0.094],
    [0.176, 0.368, 0.18, 0.118, 0.046, 0.098],
    [-0.236, -0.16, -0.266, 0.109, 0.129, 0.161],
    [-0.302, 0.226, 0.314, 0.073, 0.038, 0.152],
    [-0.453, 0.142, 0.242, 0.052, 0.027, 0.091],
    [-0.338, 0.029, 0.286, 0.031, 0.097, 0.114],
    [-0.512, -0.279, 0.187, 0.054, 0.109, 0.143],
    [0.405, -0.401, 0.048, 0.054, 0.122, 0.143],
    [-0.217, 0.009, 0.274, 0.052, 0.023, 0.114],
    [-0.552, 0.004, 0.169, 0.058, 0.066, 0.121],
    [-0.617, 0.166, -0.203, 0.127, 0.13, 0.121],
  ]
  for (let k = 0; k < size; k++)
    for (let j = 0; j < size; j++)
      for (let i = 0; i < size; i++) {
        const x = (i * 2) / size - 1,
          y = (j * 2) / size - 1,
          z = (k * 2) / size - 1
        let f = -1
        for (const [a, b, c, w, h, d] of lobes) {
          const g = (1 - Math.sqrt(((x - a) / w) ** 2 + ((y - b) / h) ** 2 + ((z - c) / d) ** 2)) * d
          f = Math.max(f, g) + Math.max(0, 0.093 - Math.abs(g - f)) ** 2 / 0.372
        }
        if (f > -0.143) {
          const n = noise.noise(x * 3 + 19, y * 4, z * 5)
          const small = noise.noise(x * 12 + 17, y * 14, z * 13)
          const mid = noise.noise(x * 6.4 + small * 0.28, y * 8.2, z * 7)
          const tiny = noise.noise(25 * x, 28 * y, 29 * z)
          f += 0.078 * n + 0.041 * mid + 0.026 * small - 0.031 * Math.abs(small) + 0.012 * tiny
          f += 0.008 * noise.noise(x * 37, y * 54, z * 48) * (0.5 + n * n)
          for (const [a, b, c, w, h, d] of hollows) {
            const gap =
              (Math.sqrt(((x - a) / w) ** 2 + ((y - b) / h) ** 2 + ((z - c) / d) ** 2) - 1) * d +
              0.067 * small +
              0.033 * tiny
            f = Math.min(f, gap) - Math.max(0, 0.026 - Math.abs(f - gap)) ** 2 / 0.104
          }
          f = Math.min(f, y + 0.506 + 0.009 * tiny)
        }
        ore.field[i + size * (j + k * size)] = f
      }
  // Retain the connected mass and discard isolated grains of the field.
  const seen = new Uint8Array(size ** 3)
  const stack = [(size / 2) * (1 + size + size * size)]
  while (stack.length) {
    const j = stack.pop()
    if (seen[j] || !(ore.field[j] > 0)) continue
    seen[j] = 1
    stack.push(j + 1, j - 1, j + size, j - size, j + size * size, j - size * size)
  }
  for (let j = 0; j < seen.length; j++) if (!seen[j] && ore.field[j] > 0) ore.field[j] = -0.05
  ore.update()
  const n = ore.geometry.drawRange.count
  const geo = new T.BufferGeometry()
  const p = new T.BufferAttribute(ore.geometry.attributes.position.array.slice(0, n * 3), 3)
  geo.setAttribute('position', p)
  const geom = mergeVertices(geo)
  geo.dispose()
  ore.geometry.dispose()
  finishNugget(geom, ore.field, size)
  mat.onBeforeCompile = placerSurface
  const mesh = new T.Mesh(geom, mat)
  root.add(mesh)
  root.rotation.set(0.017, -0.061, -0.014)
  return {
    root,
    title: '自然金块',
    note: '天然金块表面遍布磨圆的突起和深浅不一的凹坑。黄金有极好的延展性，模拟锤压可观察它如何向四周铺展。',
    action: '模拟锤压',
    update(t, a) {
      mesh.morphTargetInfluences[0] = a * 0.89
      root.scale.setScalar(1 - a * 0.16)
      mat.roughness = 0.294 - a * 0.095
    },
  }
}

export { mercury } from './quicksilver.js'
