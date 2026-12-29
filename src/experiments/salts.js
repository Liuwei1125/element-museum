import * as T from 'three'
import { finishMachine } from './instrument-finish.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { attach, mesh, v, metal, tube, lathe, hoop, glare, s, pulse, seed, tau } from './energy.js'

const { sin, cos, PI } = Math
const burnerX = -0.137,
  rimY = -0.523

// The metalwork is kept dark. The burner flame lights up the heat-tinted
// nozzle while the test flame adds a moving reflection in the brass.
function burner(root) {
  const shell = attach(root, new T.Group(), burnerX, rimY, 0)
  const patina = metal(0xb89e6a, 0.27, 0.994),
    nickel = metal(0x9babbf, 0.203, 0.938)
  const cobalt = metal(0x27355b, 0.429, 0.872),
    black = metal(0x10141d, 0.39, 0.592)
  const iron = metal(0x464d59, 0.31, 0.9)
  const base = lathe(shell, iron, [
    [0, -0.703],
    [0.256, -0.703],
    [0.302, -0.691],
    [0.314, -0.667],
    [0.314, -0.617],
    [0.3, -0.596],
    [0.23, -0.568],
    [0.175, -0.502],
    [0, -0.501],
  ])
  base.material.side = T.DoubleSide
  lathe(shell, patina, [
    [0, -0.532],
    [0.185, -0.532],
    [0.195, -0.511],
    [0.165, -0.486],
    [0.165, -0.251],
    [0.152, -0.244],
    [0.145, -0.199],
    [0.129, -0.199],
    [0, -0.224],
  ])
  for (const [y, r] of [
    [-0.67, 0.311],
    [-0.609, 0.3],
    [-0.516, 0.182],
    [-0.494, 0.171],
    [-0.263, 0.165],
  ])
    hoop(shell, nickel, r, 0.008, y)
  const knob = mesh(shell, new T.CylinderGeometry(0.055, 0.055, 0.131, 36), patina, -0.203, -0.421, 0.075)
  knob.rotation.z = PI / 2
  mesh(shell, new T.CylinderGeometry(0.072, 0.072, 0.048, 28), black, -0.281, -0.421, 0.075).rotation.z = PI / 2
  const ribGeo = new T.BoxGeometry(0.006, 0.059, 0.009)
  const knurl = attach(shell, new T.InstancedMesh(ribGeo, black, 48))
  const m = new T.Object3D()
  for (let i = 0; i < 48; i++) {
    const a = (i * tau) / 48
    m.position.set(-0.281, -0.421 + 0.071 * cos(a), 0.075 + 0.071 * sin(a))
    m.rotation.set(a, 0, PI / 2)
    m.updateMatrix()
    knurl.setMatrixAt(i, m.matrix)
  }
  lathe(shell, nickel, [
    [0.122, -0.236],
    [0.148, -0.225],
    [0.148, -0.208],
    [0.131, -0.193],
    [0.131, -0.09],
    [0.146, -0.078],
    [0.151, -0.06],
    [0.151, -0.039],
    [0.124, -0.039],
    [0.123, -0.219],
  ])
  lathe(shell, cobalt, [
    [0.149, -0.053],
    [0.154, -0.044],
    [0.164, -0.02],
    [0.163, -0.006],
    [0.139, 0.003],
    [0.131, -0.001],
    [0.124, -0.051],
  ])
  lathe(shell, black, [
    [0.139, 0],
    [0.126, -0.027],
    [0.126, -0.046],
    [0, -0.046],
  ])
  hoop(shell, nickel, 0.152, 0.0063, -0.002)
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8 + 0.29
    const slot = new RoundedBoxGeometry(0.076, 0.113, 0.012, 4, 0.005)
    mesh(shell, slot, black, sin(a) * 0.162, -0.353, 0.162 * cos(a)).rotation.y = a
  }
  // Machined collar below the air intakes.
  for (let i = 0; i < 3; i++) hoop(shell, black, 0.166, 0.0046, -0.462 + 0.012 * i)
  mesh(shell, new T.CylinderGeometry(0.161, 0.161, 0.043, 32), nickel, 0, -0.237)
  mesh(shell, new T.CylinderGeometry(0.162, 0.162, 0.023, 32), patina, 0, -0.242)
  // The point lights already supply direct PBR lighting. Broaden just the
  // reflected sources to approximate the finite solid angle of each plume.
  finishMachine(shell, 5)
  for (const m of [patina, nickel, cobalt, iron]) {
    m.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        #if NUM_POINT_LIGHTS > 0
          vec3 viewRay=normalize(vViewPosition);
          vec3 reflected=reflect(-viewRay,normal);
          for(int i=0;i<NUM_POINT_LIGHTS;i++){
            vec3 d=pointLights[i].position+vViewPosition;
            vec3 L=normalize(d);
            float facing=smoothstep(-.39,.76,dot(L,normal));
            float a=max(0.,dot(L,reflected));
            float halo=.18+.82*pow(a,3.)+1.89*pow(a,14.);
            vec3 polish=mix(vec3(1.),diffuseColor.rgb,.42);
            outgoingLight+=pointLights[i].color*polish*facing*halo/(.21+2.4*dot(d,d));
          }
        #endif
        #include <opaque_fragment>`,
      )
    }
  }
  return shell
}

function sample(z, root) {
  const lithium = z === 3,
    calcium = z === 20,
    copper = z === 29
  const part = attach(root, new T.Group())
  const shell = attach(part, new T.Group())
  const chrome = metal(0xd5d4d7, 0.203, 0.918)
  const ceramic = metal(copper ? 0x243749 : calcium ? 0xe7dfce : 0xe6e3dc, 0.298, 0.092)
  const pigment = metal(lithium ? 0xd93758 : calcium ? 0xe56a22 : 0x12b89f, 0.319, 0.194)
  const wire = metal(copper ? 0xd57842 : 0xbfc6d4, 0.25, 0.92)
  const pellet = metal(copper ? 0x41a186 : 0xf8f8fc, 0.515, 0.054, { flatShading: true })
  // Holder aligned with its insertion direction. The active end remains at
  // the exact object origin when the operator raises or turns the handle.
  const holder = attach(shell, new T.Group())
  holder.rotation.z = -PI / 2
  lathe(holder, ceramic, [
    [0, 0.524],
    [0.031, 0.531],
    [0.048, 0.557],
    [0.053, 0.629],
    [0.052, 0.813],
    [0.041, 0.842],
    [0, 0.853],
  ])
  for (const y of [0.634, 0.71, 0.726]) hoop(holder, pigment, 0.0531, 0.0058, y)
  lathe(holder, chrome, [
    [0, 0.413],
    [0.027, 0.413],
    [0.033, 0.432],
    [0.036, 0.53],
    [0.049, 0.54],
    [0.049, 0.56],
    [0, 0.56],
  ])
  for (let i = 0; i < 5; i++) hoop(holder, chrome, 0.037, 0.003, 0.474 + i * 0.011)
  const granules = []
  if (lithium) {
    const points = []
    for (let i = 0; i <= 85; i++) {
      const a = (tau * i) / 85
      points.push(v(0.119 * cos(a), 0.114 * sin(a), 0.014 * sin(2 * a) + i * 0.00026))
    }
    tube(part, wire, points, 0.0127, 110)
    tube(
      shell,
      wire,
      [
        [0.118, 0, 0],
        [0.179, -0.024, 0],
        [0.232, -0.019, 0],
        [0.423, 0, 0],
      ],
      0.011,
      30,
    )
    tube(
      shell,
      wire,
      [
        [0.118, 0, 0.022],
        [0.179, 0.001, 0.014],
        [0.232, -0.019, 0.014],
        [0.423, 0, 0.012],
      ],
      0.01,
      30,
    )
    const r = seed(3128)
    for (let i = 0; i < 181; i++) {
      const a = tau * (0.271 + 0.45 * r())
      const d = 0.106 - 0.041 * r()
      const size = 0.009 + 0.017 * r() ** 2
      granules.push([v(d * cos(a), d * sin(a), r() * 0.041 - 0.012), size])
    }
  } else if (calcium) {
    const scoop = lathe(part, wire, [
      [0, -0.063],
      [0.072, -0.056],
      [0.109, -0.034],
      [0.141, -0.007],
      [0.145, 0.012],
      [0.137, 0.026],
      [0.129, 0.02],
      [0.119, -0.005],
      [0.096, -0.025],
      [0.071, -0.032],
      [0, -0.047],
    ])
    scoop.scale.set(1.16, 1, 0.842)
    tube(
      shell,
      wire,
      [
        [0.123, -0.035, 0],
        [0.194, -0.019, 0],
        [0.284, -0.007, 0],
        [0.438, 0, 0],
      ],
      0.019,
      32,
    )
    const r = seed(136)
    for (let i = 0; i < 198; i++) {
      const a = tau * r(),
        d = Math.sqrt(r())
      granules.push([
        v(0.126 * d * cos(a), 0.018 + r() * 0.055 * (1 - d * d), 0.084 * d * sin(a)),
        0.011 + 0.024 * r() ** 2,
      ])
    }
  } else {
    const coil = []
    for (let i = 0; i <= 158; i++) {
      const t = i / 158,
        a = t * tau * 4.13
      coil.push(v(0.122 * cos(a), 0.11 - 0.22 * t, 0.122 * sin(a)))
    }
    tube(part, wire, coil, 0.0197, 212)
    tube(
      shell,
      wire,
      [
        [0.122, 0.11, 0],
        [0.222, 0.081, 0.008],
        [0.331, 0.027, 0],
        [0.449, 0, 0],
      ],
      0.02,
      47,
    )
    const r = seed(298)
    for (let i = 0; i < 105; i++) {
      const a = r() * 3.3 + 3.17
      const t = (a / tau + Math.floor(r() * 3)) / 4.13
      granules.push([v(0.122 * cos(a), 0.11 - 0.22 * t + 0.004 * r(), 0.122 * sin(a)), 0.01 + 0.019 * r()])
    }
  }
  const salts = attach(part, new T.InstancedMesh(new T.OctahedronGeometry(1, 0), pellet, granules.length))
  const r = seed(22112),
    crystal = new T.Object3D()
  granules.forEach(([pos, q], i) => {
    crystal.position.copy(pos)
    crystal.rotation.set(tau * r(), tau * r(), tau * r())
    crystal.scale.set(q, q * (0.72 + r() * 0.61), q * (0.64 + r() * 0.73))
    crystal.updateMatrix()
    salts.setMatrixAt(i, crystal.matrix)
    salts.setColorAt(i, new T.Color(1, 0.966, 0.94).multiplyScalar(0.63 + r() * 0.49))
  })
  // The wire is partly in front of the flame. The back-emitting fraction
  // is masked by its surface while the hot end picks up a local red glow.
  wire.transparent = pellet.transparent = true
  wire.opacity = copper ? 0.936 : 0.885
  pellet.opacity = 0.818
  const localHeat = { value: 0 }
  wire.onBeforeCompile = (shader) => {
    shader.uniforms.localHeat = localHeat
    shader.vertexShader =
      'varying float outerWire;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nouterWire=position.x;')
    shader.fragmentShader =
      'varying float outerWire;uniform float localHeat;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
       float newHeat=localHeat*(1.-smoothstep(.115,.336,outerWire));
       totalEmissiveRadiance+=vec3(.292,.034,.007)*newHeat;
       diffuseColor.rgb*=1.-.53*newHeat;
       roughnessFactor+=newHeat*.17;`,
      )
  }
  part.traverse((o) => {
    if (o.material === wire || o.material === pellet) o.renderOrder = 18
  })
  part.rotation.x = calcium ? 0.18 : copper ? 0.151 : -0.14
  shell.rotation.z = 0.253
  return {
    part,
    heat(p, i, gain) {
      const u = s(p, 0.134, 0.811)
      localHeat.value = gain * pulse(p, 0.12, 0.34, 0.835, 0.983)
      pellet.emissive.set(lithium ? 0xff576b : calcium ? 0xff9130 : 0x32fed8).multiplyScalar(0.328 * i)
      pellet.color
        .set(copper ? 0x41a186 : 0xdcdce2)
        .lerp(new T.Color(copper ? 0x44251b : 0xa9a8a1), u)
        .multiplyScalar(1 - 0.62 * i)
      salts.scale.setScalar(1 - 0.09 * u)
      shell.rotation.z = 0.253 - 0.043 * i
    },
  }
}

// A transparent blue inner cone and the outer salt plume are independent
// fields. Along each camera ray integrate the luminous sheets, including
// local curvature and the optical path length at the edges.
function flame(root, z, blue) {
  const rand = seed(365 + z),
    data = new Uint8Array(32 * 32 * 32 * 4)
  for (let i = 0; i < data.length; i++) data[i] = rand() * 256
  const texture = new T.Data3DTexture(data, 32, 32, 32)
  texture.magFilter = texture.minFilter = T.LinearFilter
  texture.wrapR = texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.needsUpdate = true
  const extent = blue ? v(0.352, 0.507, 0.352) : v(0.703, 0.751, 0.703)
  // Plume colours are illustrative camera colours of a field of emitters.
  // Selecting a reference wavelength does not recolour the entire flame.
  const [tint, core, profile] = {
    3: [
      [1, 0.037, 0.132],
      [1, 0.325, 0.273],
      [0.161, 0.071, 0.948],
    ],
    5: [
      [0.182, 0.922, 0.064],
      [0.681, 1, 0.258],
      [0.156, 0.105, 1.123],
    ],
    20: [
      [1, 0.174, 0.029],
      [1, 0.613, 0.218],
      [0.177, 0.087, 0.827],
    ],
    29: [
      [0.007, 0.798, 0.51],
      [0.443, 1, 0.695],
      [0.145, 0.075, 0.892],
    ],
  }[z]
  const uniforms = {
    noise3d: { value: texture },
    clock: { value: 0 },
    power: { value: 0 },
    height: { value: 1 },
    bound: { value: extent },
    tint: { value: v(...tint) },
    hot: { value: v(...core) },
    bias: { value: 0 },
    profile: { value: v(...profile) },
  }
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    uniforms,
    vertexShader: `varying vec3 eye,ray;
      void main(){
        eye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
        ray=position-eye;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform highp sampler3D noise3d;
      uniform vec3 tint,hot,bound,profile;
      uniform float clock,power,height,bias;
      varying vec3 eye,ray;
      vec3 noiseAt(vec3 p){return texture(noise3d,p*.03125).xyz-.5;}
      void main(){
        bool inside=all(lessThan(abs(eye),bound));
        if(inside==gl_FrontFacing)discard;
        vec3 dir=normalize(ray),inv=1./dir;
        vec3 a=(-bound-eye)*inv,b=(bound-eye)*inv;
        vec3 u=min(a,b),v=max(a,b);
        float start=max(0.,max(max(u.x,u.y),u.z)),end=min(min(v.x,v.y),v.z);
        float stepSize=(end-start)/61.;
        // Decorrelate adjacent rays without the old diagonal interference pattern.
        vec3 hash=fract(vec3(gl_FragCoord.xyx)*vec3(.1031,.1030,.0973));
        hash+=dot(hash,hash.yzx+33.33);
        float jitter=.17+.66*fract((hash.x+hash.y)*hash.z);
        vec3 p=eye+dir*(start+stepSize*jitter);
        vec3 col=vec3(0.);
        float light=0.,sheath=0.,filament=0.;
        for(int i=0;i<61;i++){
          vec3 q=p;
          p+=dir*stepSize;
          float y=q.y+bound.y;
          float h=y/(2.*bound.y);
          ${
            blue
              ? `
            vec3 n=noiseAt(vec3(q.x*8.,y*4.-clock*6.2,q.z*8.));
            vec2 r=q.xz-.012*n.xy*(.1+2.4*h);
            r-=h*h*vec2(.023*sin(clock*4.+h*4.),.031*cos(clock*3.+h*5.));
            float dist=length(r);
            float broad=.126*(1.-h*h*.79)+.004*n.z+.009*h*sin(21.*h-clock*8.);
            float fine=.116*(1.-h*2.54)+.012*n.x;
            float tip=(1.-smoothstep(.31,.411,h));
            float reach=(1.-smoothstep(.25,.748,h));
            float base=smoothstep(.006,.037,h);
            float front=exp(-abs(dist-broad)*87.);
            float line=exp(-abs(dist-fine)*167.)*tip;
            light+=stepSize*base*(line*20.6+tip*.083*(1.-smoothstep(.04,.117,dist)));
            sheath+=stepSize*base*reach*(front*3.46+.59*(1.-smoothstep(.077,.178,dist)));
          `
              : `
            if(h>height)continue;
            float f=h/height;
            vec3 coords=vec3(q.x*5.26-q.y*.59,q.y*2.9-clock*4.37,q.z*5.26+.13*clock);
            vec3 A=noiseAt(coords);
            vec3 B=noiseAt(coords*2.18+A*1.49);
            vec3 C=noiseAt(coords*4.62+B*1.17+A*1.42);
            vec3 D=noiseAt(coords*8.23+C*1.27);
            float curl=dot(vec4(A.x,B.y,C.z,D.x),vec4(.466,.284,.124,.069));
            vec2 r=q.xz;
            r-=f*f*vec2(.129*sin(clock*3.8+f*5.61)+bias,.083*cos(clock*2.94-f*4.53));
            r-=(A.yz+.573*B.xz+.209*C.xy)*(.037+.212*f);
            float foot=smoothstep(.018,.122,f);
            float width=(profile.x+profile.y*sin(3.14159265*min(1.,1.59*f))-.116*f)*(.45+.565*foot)*(.62+.38*smoothstep(.013,.23,f));
            // Lithium rises off a loop, calcium off a spoon, copper off a small spiral.
            // The foot of the green boron plume wraps around the burner.
            ${
              z === 3
                ? 'r.x+=.051*(1.-smoothstep(.09,.42,f));'
                : z === 29
                  ? 'r-=vec2(cos(29.*f),sin(29.*f))*.037*(1.-smoothstep(.05,.41,f));'
                  : z === 5
                    ? 'r.x-=.037*f*sin(clock*7.0-f*10.3);'
                    : 'r.x*=.88+.12*smoothstep(.07,.23,f);'
            }
            float angle=1.61*A.x+.81*B.y+1.73*f+.49*sin(4.1*clock-f*6.39);
            r=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*r;
            r.x-=.076*f*sin(clock*6.3-f*7.6);
            float fold=sin(r.x*11.+clock*4.1-f*7.2+A.y*1.52)*(.013+.054*f);
            r.y+=fold;
            float d=length(r*vec2(.814,1.301))-width+curl*(.193+.361*f)+.022*D.z;
            float split=length((r-vec2(-.115,.012))*vec2(.947,1.524))-width*.843-.077*A.y+.061*B.y;
            d=mix(d,min(d,split),smoothstep(.285,.77,f));
            float veil=(1.-smoothstep(.45,.996,f))*foot;
            float seam=abs(d+.014+.012*C.x);
            float tide=.78+.24*sin(9.83*clock-24.23*f+3.2*A.x+1.69*C.y);
            float jet=exp(-36.*seam)*(.82-B.z)*tide;
            // Pale, highly curved hot folds inside an optically thin veil.
            float wick=exp(-abs(length(r)-.081-.02*A.y)*42.)*(1.-smoothstep(.06,.48,f));
            float skin=exp(-abs(d)*78.);
            float inner=smoothstep(.0,.182,-d);
            float ribbon=exp(-abs(d+.062)*115.);
            float l=stepSize*veil;
            light+=l*(inner*(1.-f)*3.88+wick*1.9);
            sheath+=l*(skin*8.6+.42*inner+jet*2.37);
            filament+=l*(ribbon*(6.54+4.82*B.y)+jet*1.59);
          `
          }
        }
        ${
          blue
            ? `
          vec3 inner=vec3(.067,.76,1.29)*(1.-exp(-light*1.63));
          vec3 outer=vec3(.057,.149,.874)*(1.-exp(-sheath*1.27));
          col=power*(inner+outer);
        `
            : `
          float brightness=power*(sheath+.65*light+.41*filament);
          float t=1.-exp(-brightness*1.47);
          col=mix(tint,hot,smoothstep(.46,1.54,(light+.25*filament)*power))*t;
          col+=hot*pow(max(0.,brightness-.791),1.12)*.363;
          col+=vec3(1.,.95,.83)*max(0.,brightness-1.49)*.173;
          col+=hot*pow(filament*power,1.78)*.144;
        `
        }
        gl_FragColor=vec4(col,1.);
      }
    `,
  })
  const plane = mesh(
    root,
    new T.BoxGeometry(...extent.clone().multiplyScalar(2)),
    mat,
    burnerX,
    extent.y + (blue ? rimY - 0.01 : z === 5 ? -0.354 : z === 20 ? -0.191 : -0.229),
    0,
  )
  plane.renderOrder = blue ? 10 : 14
  return (clock, intensity, rise = 1) => {
    plane.visible = intensity > 0.001
    uniforms.clock.value = clock
    uniforms.power.value = intensity
    uniforms.height.value = Math.min(0.997, 0.141 + 0.859 * rise * profile[2])
    uniforms.bias.value = z === 3 ? 0.07 : z === 20 ? -0.058 : 0.014
  }
}

export function salts(z) {
  const root = new T.Group()
  const boron = z === 5
  const housing = burner(root)
  if (boron) {
    // The ignition wand meets the near edge of the lip at (0, -.62, .037).
    // Use a shorter housing to keep the foot on the same work surface.
    root.position.set(-burnerX, -0.149, -0.135)
    housing.scale.y = 0.788
  }
  const demo = boron ? null : sample(z, root),
    object = demo?.part
  const cone = flame(root, z, true),
    plume = flame(root, z, false)
  const shade = z === 3 ? '#ff0c39' : z === 20 ? '#ff5f19' : boron ? '#80ff28' : '#10fecb'
  const lens = glare(root, shade, 2.31, 0.025, burnerX, 0.112, 0.021)
  const blue = glare(root, '#275aff', 1.28, 0.068, burnerX, -0.357, 0.021)
  const point = attach(root, new T.PointLight(shade, 0, 2.41, 1.84), burnerX, -0.031, 0.156)
  const pilot = attach(root, new T.PointLight(0x3773ff, 0.031, 1.68, 1.91), burnerX, -0.372, 0.102)
  const target = v(burnerX, -0.109, 0),
    rest = v(0.515, 0.108, 0.097)
  const from = rest.clone()
  let gain = 1,
    lastPhase = 0
  function setEmission(value) {
    const next = T.MathUtils.clamp(value, 0, 1)
    if (next === gain) return
    gain = next
    light(lastPhase)
  }
  let moving = false,
    released = false,
    idle = 0
  function light(p) {
    lastPhase = p
    const clock = idle + (boron ? 7.2 : 8.91) * p
    const main = boron ? pulse(p, 0.06, 0.215, 0.78, 0.98) : pulse(p, 0.071, 0.187, 0.755, 0.861)
    const g = boron ? gain * s(p, 0.041, 0.063) : gain
    const h = g * main
    const f =
      0.964 + 0.093 * sin(clock * 9.3 + z) + 0.067 * cos(clock * 16.7) + 0.048 * sin(clock * 29.11 + z * 12)
    const rise = boron ? pulse(p, 0.06, 0.252, 0.797, 0.979) : pulse(p, 0.07, 0.246, 0.792, 0.933)
    cone(clock, g * (0.941 - 0.188 * h) * (0.96 + 0.047 * sin(clock * 16.42)))
    plume(clock, h * f * (z === 20 ? 1.13 : z === 3 ? 1.06 : 1.02), rise * (0.966 + 0.032 * cos(10 * clock)))
    point.position.set(
      burnerX + 0.052 * sin(clock * 5.89),
      0.047 + 0.042 * cos(clock * 6.423),
      0.099 + 0.062 * cos(clock * 4.54),
    )
    lens.obj.position.x = point.position.x
    lens.obj.position.y = point.position.y + 0.089 * rise
    point.intensity = 0.257 * h * f
    pilot.intensity = g * (0.051 + 0.005 * cos(clock * 21))
    lens(0.051 * h * f)
    blue(g * (0.115 - 0.045 * main))
    demo?.heat(p, h, gain)
  }
  function seek(p) {
    if (boron) return light(p)
    if (moving && p === 0) return
    const contact = s(p, 0, 0.068),
      withdraw = s(p, 0.759, 0.888)
    object.position.copy(released ? from : rest).lerp(target, contact)
    object.position.lerp(rest, withdraw)
    object.position.y += 0.017 * sin(25 * p) * pulse(p, 0.085, 0.19, 0.75, 0.805)
    light(p)
  }
  function reset() {
    moving = released = false
    from.copy(rest)
    idle = 0
    seek(0)
  }
  reset()
  // The boron burner retains the theatre's independent ignition hand.
  // The remaining exhibits own a loop, scoop or coil that can be dragged.
  if (boron) return { root, seek, setEmission }
  const handle = {
    object,
    target,
    radius: 0.265,
    reset,
    seek,
    move(point) {
      moving = true
      object.position.copy(point)
      light(0)
    },
    drop(point) {
      released = true
      moving = false
      from.copy(point || object.position)
      seek(0)
    },
    idle(t) {
      if (!released) {
        idle = t
        light(0)
      }
    },
  }
  return { root, seek, handle, setEmission }
}
