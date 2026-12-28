import * as T from 'three'

// Surface finish is separate from the diagnostic overlays. The roughness
// texture is mip-mapped so the grooves disappear before they shimmer.
function brushedTexture(seed, cameraDetail = false) {
  const size = 256,
    pixels = new Uint8Array(size * size * 4)
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let y = 0; y < size; y++) {
    const roll = random(),
      groove = random() > 0.947 ? 1 : 0,
      phase = 6.283 * random()
    for (let x = 0; x < size; x++) {
      const fleck = random(),
        streak = 0.5 + 0.5 * Math.sin(x * 0.049087385 + phase)
      const grain = 0.47 * roll + 0.32 * fleck + 0.21 * streak
      // Broken tool marks and diagonal abrasions survive on polished areas.
      const q = ((x * 3 + 16 * y) % 512) / 512
      const scar = cameraDetail ? Math.max(0, 1 - 80 * Math.abs(q - 0.22)) * streak : 0
      const cut = groove * streak + scar * 0.79
      pixels.set([88 + grain * 73 - cut * 26, 170 + grain * 79 - cut * 64, 255, 255], (size * y + x) * 4)
    }
  }
  const m = new T.DataTexture(pixels, size, size)
  m.magFilter = T.LinearFilter
  m.generateMipmaps = true
  m.minFilter = T.LinearMipmapLinearFilter
  m.wrapS = m.wrapT = T.RepeatWrapping
  m.needsUpdate = true
  return m
}

export function finishMachine(root, z) {
  const visited = new Set()
  let brush
  root.traverse((o) => {
    const m = o.material
    if (
      !o.geometry?.attributes.uv ||
      !m?.isMeshStandardMaterial ||
      m.map ||
      m.transparent ||
      m.metalness < 0.49 ||
      visited.has(m)
    )
      return
    visited.add(m)
    brush ??= brushedTexture(89 * z, z >= 85)
    m.roughnessMap ??= brush
    m.roughness = Math.min(0.88, m.roughness * 1.21 + 0.047)
    if (!m.bumpMap) {
      m.bumpMap = brush
      m.bumpScale = 0.004
    }
    m.envMapIntensity *= 0.82
  })
}

// Light captured in the thicker edges, falling off with the distance to a
// travelling UV source. Visible blue spill and green emission are distinct.
export function uraniumExcitation(glass, rim) {
  const u = { value: new T.Vector2(0, 0) }
  for (const m of [glass, rim]) {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.sweep = u
      sh.vertexShader =
        'varying vec3 vExhibit;\n' +
        sh.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nvExhibit=(modelMatrix*vec4(transformed,1.)).xyz;',
        )
      sh.fragmentShader =
        'varying vec3 vExhibit;uniform vec2 sweep;\n' +
        sh.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `
    #include <emissivemap_fragment>
    vec2 uvDelta=vExhibit.xy-vec2(sweep.x,.01);
    float facing=1.-abs(dot(normal,normalize(vViewPosition)));
    float lobe=exp(-2.12*uvDelta.x*uvDelta.x-.28*uvDelta.y*uvDelta.y);
    float thick=.32+1.7*pow(max(facing,.0),1.8)+.52*exp(-abs(vExhibit.y+.77)*9.);
    totalEmissiveRadiance*=mix(.078,1.62,lobe)*thick;
    totalEmissiveRadiance+=vec3(.021,.085,.63)*exp(-45.*uvDelta.x*uvDelta.x)*facing*sweep.y;
    diffuseColor.rgb*=mix(1.,.052+.29*lobe,sweep.y);
    `,
        )
    }
  }
  return (x, p) => u.value.set(x, p)
}

// Two half-hitches at the woven junctions, a cooler collar and tip, and
// uneven illumination across the mantle. It never changes into a flat bulb.
export function incandescentNet(m) {
  const heat = { value: 0 }
  m.onBeforeCompile = (sh) => {
    sh.uniforms.heat = heat
    sh.vertexShader =
      'varying vec3 fibers;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfibers=position;')
    sh.fragmentShader =
      'varying vec3 fibers;uniform float heat;\n' +
      sh.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
    #include <emissivemap_fragment>
    float f=(fibers.y+.518)/1.556;
    float n=.72+.17*sin(14.*fibers.x+4.*cos(9.*f))+.11*sin(92.*fibers.z+10.*sin(26.*f));
    float power=clamp(smoothstep(-.08,.27,f)*(1.-smoothstep(.74,1.06,f))*(n+.23),.04,1.);
    totalEmissiveRadiance*=power*(.07+.93*smoothstep(.48-heat*.66,.72-heat*.67,1.-abs(f-.43)*1.44));
    totalEmissiveRadiance.gb*=vec2(.31+.69*power,.12+.88*power);
    `,
      )
  }
  return (p) => (heat.value = p)
}

export function granularPacking(unit, r, salt) {
  const amber = salt ? 0xb86c39 : 0xc68e4e
  const resin = new T.MeshStandardMaterial({ color: amber, roughness: 0.49, metalness: 0.035 })
  const count = Math.floor(5800 * r)
  const beads = new T.InstancedMesh(new T.IcosahedronGeometry(0.0197, 0), resin, count)
  const rot = new T.Object3D()
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996323
    const q = 0.825 * r + 0.008 * Math.sin(i * 17.27)
    rot.position.set(q * Math.cos(a), 1.445 * (i / count - 0.5) + 0.011 * Math.cos(5 * i), q * Math.sin(a))
    rot.rotation.set(a, 3.11 * a, 0.76 * a)
    rot.scale.setScalar(0.93 + 0.25 * Math.sin(i * 12.391))
    rot.updateMatrix()
    beads.setMatrixAt(i, rot.matrix)
    beads.setColorAt(i, new T.Color().setScalar(0.59 + 0.73 * (0.5 + 0.5 * Math.sin(48.43 * i))))
  }
  unit.add(beads)
}

// A camera can see reflected light and extinction through a sheet of smoke.
// Sample a displaced, widening jet along the true view direction. A small
// amount of red light reaches it from the alarm LED.
export function smokeJet(root) {
  const size = 48,
    N = size ** 3
  const data = new Uint8Array(N)
  let seed = 738811
  for (let i = 0; i < N; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    data[i] = seed >>> 24
  }
  const field = new T.Data3DTexture(data, size, size, size)
  field.format = T.RedFormat
  field.magFilter = field.minFilter = T.LinearFilter
  field.wrapS = field.wrapT = field.wrapR = T.RepeatWrapping
  field.needsUpdate = true
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: { field: { value: field }, clock: { value: 0 }, pulse: { value: 0 } },
    vertexShader: `varying vec3 eye,ray;
   void main(){
    eye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
    ray=position-eye;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
    fragmentShader: `
   varying vec3 eye,ray;
   uniform highp sampler3D field;
   uniform float clock,pulse;
   float noise3(vec3 v){return texture(field,v/48.).r-.5;}
   void main(){
    if(all(lessThan(abs(eye),vec3(1.)))==gl_FrontFacing)discard;
    vec3 dir=normalize(ray);
    vec3 a=(-1.-eye)/dir,b=(1.-eye)/dir,lo=min(a,b),hi=max(a,b);
    float start=max(0.,max(lo.x,max(lo.y,lo.z)));
    float stepSize=(min(hi.x,min(hi.y,hi.z))-start)/38.;
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
    vec3 p=eye+dir*(start+jitter*stepSize);
    float t=clock*10.;
    float depth=0.,litDepth=0.,red=0.;
    for(int j=0;j<38;j++){
      float x=p.x*.5+.5,age=t-4.*x;
      float radius=.096+.548*x+.212*smoothstep(4.7,6.52,t);
      vec3 p0=p;
      p0.y+=.284-.774*x*x+.068*sin(17.*x-1.03*t);
      p0.z+=.24*sin(x*8.4-t);
      vec3 q=p0*vec3(4.,3.6,2.1)-t*vec3(1.87,.41,.19);
      vec3 w=vec3(noise3(q),noise3(q+6.2),noise3(q+14.9));
      vec3 z=q+w*.87;
      float noise=noise3(z*2.)+.54*noise3(z*4.3)+.22*noise3(z*9.);
      float dist=length(p0.yz+w.yz*radius*1.21)/(radius+.001);
      float d=exp(-dist*dist*1.73)*smoothstep(-.38,.327,noise+.14);
      d*=smoothstep(.0,.16,x)*(1.-smoothstep(.73,1.,x))*(1.-smoothstep(.73,1.,abs(p.y)));
      d*=smoothstep(1.15,2.42,age)*(1.-smoothstep(4.82,6.41,age));
      d*=stepSize*(5.4+6.78*smoothstep(4.41,6.23,t));
      depth+=d;
      litDepth+=d*(.56+.72*noise+.21*w.y);
      red+=d*exp(-3.8*length(p.xy-vec2(.42,-.06)));
      p+=dir*stepSize;
    }
    float alpha=1.-exp(-depth);
    vec3 c=vec3(.685,.728,.791)*(.53+.71*litDepth/max(.0001,depth));
    gl_FragColor=vec4(c+vec3(.195,.031,.016)*pulse*min(1.,red),alpha);
   }`,
  })
  const jet = new T.Mesh(new T.BoxGeometry(2, 2, 2), mat)
  jet.position.set(-0.129, 0.046, 0.677)
  jet.scale.set(1.401, 0.984, 0.523)
  jet.renderOrder = 7
  root.add(jet)
  return (p, a) => {
    jet.visible = p > 0.13 && p < 1
    mat.uniforms.clock.value = p
    mat.uniforms.pulse.value = a
  }
}
