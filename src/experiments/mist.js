// Condensed water falls down the outside of a cold vessel. Iodine, on the
// other hand, colours transmitted light throughout the inside of its cell.
import * as T from 'three'
import { iodineState } from '../micro/plume151-model.js'
import { pinningState } from '../micro/pinning151-model.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { volume, mesh, attach, v, metal, lathe, tube, seed, s, pulse, tau } from './energy.js'

const { sin, cos, max, min, exp, abs, PI } = Math
const clamp = T.MathUtils.clamp
const tint = (value) => new T.Color(value)
const frostNoise = `
float granular(vec3 p){
  vec3 a=fract(p*.1031);
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float frost(vec3 p){
  vec3 f=fract(p),c=floor(p);
  f=f*f*(3.-2.*f);
  vec2 v=vec2(0.,1.);
  vec4 a=mix(vec4(granular(c),granular(c+v.xyx),granular(c+v.xxy),granular(c+v.xyy)),
           vec4(granular(c+v.yxx),granular(c+v.yyx),granular(c+v.yxy),granular(c+v.yyy)),f.x);
  vec2 b=mix(a.xz,a.yw,f.y);
  return mix(b.x,b.y,f.z);
}
`

function cloud(root, mode) {
  const iodine = mode === 53
  const draft = volume(root, '#b4c5df', '#fff', 2)
  const mesh = root.children.at(-1),
    m = mesh.material
  m.blending = T.NormalBlending
  m.transparent = true
  m.depthWrite = false
  mesh.renderOrder = iodine ? 2 : 15
  m.uniforms.radius = { value: mode === 7 ? 0.655 : 0.96 }
  m.uniforms.iodine = { value: iodine ? 1 : 0 }
  m.fragmentShader = `
 varying vec3 eye,ray;
 uniform float clock,power,age,radius,iodine;
 uniform highp sampler3D field;
 void main(){
    bool inside=all(lessThan(abs(eye),vec3(1.)));
    if(inside==gl_FrontFacing)discard;
    vec3 dir=normalize(ray);
    vec3 l=(-1.-eye)/dir,h=(1.-eye)/dir,ln=min(l,h),hn=max(l,h);
    float start=max(0.,max(max(ln.x,ln.y),ln.z)),end=min(min(hn.x,hn.y),hn.z);
    float ds=(end-start)/44.;
    float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
    vec3 p=eye+dir*(start+dither*ds);
    float a=0.;
    vec3 scatter=vec3(.0);
    float column=0.;
    for(int i=0;i<44;i++){
      float y=p.y;
      float radial=length(p.xz);
      if(radial<1.){
        if(iodine>.5){
          // Denser vapour near the heated bed. A colder central surface
          // removes colour near the upper edge while crystals accumulate.
          vec3 q=p*vec3(.241,.311,.281)-clock*vec3(.034,.215,.021);
          vec4 w=texture(field,q*.596)-.5;
          vec4 n=texture(field,q+.193*w.yxz)-.5;
          float detail=dot(n,vec4(.371,.17,.07,.041))+.12*w.x;
          float curl=y+.183*sin(6.*radial+clock)*cos(2.12*clock+3.*p.x)+detail*.73;
          float cap=1.-smoothstep(-.91+1.6*age,-.55+2.051*age,curl);
          float roll=sin(5.81*q.x+2.047*w.x+1.48*clock+3.94*q.z-2.2*y);
          float density=(.717+.419*detail+.274*roll+.162*w.z+2.795*exp(-2.47*(y+1.)))*cap*power;
          density*=1.-smoothstep(.948,.996,radial);
          column+=density*ds;
        }else{
          vec3 w=p*vec3(1.66,.881,1.66);
          float r=length(w.xz);
          float a0=atan(w.z,w.x+.0001);
          float dist=r-radius;
          float top=w.y-.328;
          float flow=clock-.63*dist;
          vec3 q=w*vec3(.253,.398,.253)+vec3(-.027*clock,.143*flow,.037*clock);
          vec4 a1=texture(field,.718*q)-.5;
          vec4 n=texture(field,q+.184*a1.yzx)-.5;
          vec4 b=texture(field,q*2.432+.12*n.xyz+.073*a1.zyx)-.5;
          float body=dot(n,vec4(.46,.256,.087,.04))+.12*b.x+.041*b.z+.247*a1.x;
          float billow=top+1.69*max(0.,dist)*max(0.,dist)+1.084*body+.069*cos(3.*a0+clock*1.63);
          float sheet=exp(-abs(billow-.012)*6.34)*(1.-smoothstep(.259,.916,dist));
          float run=dist-.074+.228*min(.0,top)+.161*sin(4.*a0-.473*clock+n.z)+.208*a1.x;
          float spill=(1.-smoothstep(.0,.301,top))*(1.-smoothstep(.021,.235,abs(run+.321*body)))*smoothstep(-.08,.24,dist);
          float wisps=exp(-abs(billow+.15*a1.w)*22.)*(1.-smoothstep(.24,.862,dist));
          float fade=(1.-smoothstep(.61,.988,radial))*(1.-smoothstep(.53,.989,abs(y)))*(.689+.311*sin(5.*a0-3.27*top+clock*.788));
          float gate=smoothstep(-.08,.045,top+.073)+smoothstep(.003,.106,dist);
          float rho=max(0.,(.89*sheet+.821*spill+.337*wisps)*(.728+1.262*body+.943*a1.y+.311*b.x))*min(1.,gate)*fade;
          float extinction=1.-exp(-ds*rho*power);
          float light=clamp(.86-.16*w.x+.42*n.z+.28*b.x-.67*a,.263,1.13);
          vec3 fog=vec3(.832,.888,.997)*light;
          scatter+=(1.-a)*fog*extinction;
          a+=(1.-a)*extinction;
          if(top<-.069&&top>-.884&&dist<-.037)break;
        }
      }
      p+=dir*ds;
    }
    if(iodine>.5){
       vec3 white=vec3(.956,.88,.91);
       vec3 trans=white*exp(-vec3(.307,.653,.317)*column);
       vec3 veil=vec3(.058,.004,.071)*(1.-exp(-column));
       float alpha=1.-exp(-1.369*column);
       gl_FragColor=vec4(trans+veil,.793*alpha);
    }else{
      gl_FragColor=vec4(scatter/max(.0001,a),a);
    }
 }`
  if (iodine)
    return (p) =>
      draft(
        p * 4.41,
        iodineState(p, root.userData.probe ?? 0.85).gas * 0.013 + 0.013,
        0,
        -0.004,
        0,
        0.843,
        0.94,
        0.843,
        s(p, 0.043, 0.451),
      )
  return (p, intensity, rise = 0) =>
    draft(p * 6.72, intensity, 0, (mode === 7 ? 0.449 : -0.063) - 0.328 + rise, 0, 1.66, 0.881, 1.66)
}

function ceramic(o, scale, coat = 0.18) {
  const m = o.material
  m.onBeforeCompile = (sh) => {
    sh.vertexShader =
      'varying vec3 chip;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nchip=position;')
    sh.fragmentShader =
      'varying vec3 chip;\n' +
      frostNoise +
      sh.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `
    #include <roughnessmap_fragment>
    float h=frost(chip*${Number(scale).toFixed(2)});
    float fleck=granular(floor(chip*229.));
    diffuseColor.rgb*=.47+.532*h+.381*fleck;
    diffuseColor.rgb+=vec3(.71,.843,.947)*${coat.toFixed(3)}*smoothstep(.34,.94,h*.62+fleck*.38);
    roughnessFactor=clamp(roughnessFactor*(.49+.84*h+.425*fleck),.19,.96);
   `,
      )
  }
  m.customProgramCacheKey = () => 'frost-' + scale + '-' + coat
}

function magnet(root) {
  const base = root.children.find((o) => o.isGroup)
  const [cup, , disk, edge, water, mag] = base.children
  const mist = cloud(base, 39)
  cup.material.color.setHex(0xb7c3c9)
  cup.material.roughness = 0.85
  cup.material.metalness = 0.023
  ceramic(cup, 76, 0.21)
  disk.material.color.setHex(0x293038)
  disk.material.roughness = 0.86
  ceramic(disk, 71, 0.068)
  edge.material.color.setHex(0x42494e)
  edge.material.roughness = 0.72
  water.material.color.setHex(0x62727c)
  water.material.roughness = 0.127
  water.material.metalness = 0.61
  ceramic(water, 36, 0.047)
  const coin = mag.children[0]
  coin.material.color.setHex(0xd8ccc2)
  coin.material.roughness = 0.254
  coin.material.onBeforeCompile = (sh) => {
    sh.vertexShader =
      'varying vec3 coin;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncoin=position;')
    sh.fragmentShader =
      'varying vec3 coin;\n' +
      frostNoise +
      sh.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `
    #include <roughnessmap_fragment>
    float radius=length(coin.xz);
    float line=sin(radius*642.+frost(coin*9.)*5.);
    float groove=sin(coin.y*526.+frost(coin*34.)*2.47);
    float rings=mix(line,groove,smoothstep(.344,.361,radius));
    diffuseColor.rgb*=.953+.079*rings;
    roughnessFactor*=.927+.21*rings+.18*frost(coin*13.);
   `,
      )
  }
  mag.name = 'levitated-magnet'
  mag.scale.y = 0.741
  const shadow = new T.ShaderMaterial({
    uniforms: { height: { value: 0 } },
    transparent: true,
    depthWrite: false,
    vertexShader:
      'varying vec2 U;void main(){U=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 U;uniform float height;
   void main(){
    float d=length(U-vec2(.067,.086)*height);
    float center=(1.-smoothstep(.49-.19*height,.62+.352*height,d))*(.86-.181*height);
    gl_FragColor=vec4(.002,.003,.007,center);
   }`,
  })
  const shade = mesh(base, new T.PlaneGeometry(1.29, 1.29).rotateX(-PI / 2), shadow, 0, 0.117, 0)
  shade.renderOrder = 1
  lathe(base, metal(0x252b34, 0.47, 0.59), [
    [0.72, -0.498],
    [0.74, -0.467],
    [0.743, -0.304],
  ])
  mesh(base, new T.CylinderGeometry(0.799, 0.802, 0.07, 96), metal(0x354253, 0.3, 0.5), 0, -0.522)
  base.position.y = -0.303

  return (p) => {
    const { rise: h, x, y, tilt, pitch } = pinningState(p, root.userData.probe ?? 0.5)
    mag.position.x = x
    shade.position.x = x * 0.8
    mag.position.y = y
    mag.rotation.z = tilt
    mag.rotation.x = pitch
    shadow.uniforms.height.value = h
    mist(p, 0.151 + 2.17 * pulse(p, 0.052, 0.281, 0.485, 0.933) + 0.116 * h)
  }
}

function iodine(root) {
  const gas = cloud(root, 53)
  const crystals = root.children.find((o) => o.isInstancedMesh)
  crystals.material.color.setHex(0x201925)
  crystals.material.roughness = 0.237
  crystals.material.metalness = 0.752
  const cap = root.children.find((o) => o.isMesh && o.position.y > 1)
  if (cap) {
    cap.material.color.setHex(0xe5ded0)
    cap.material.roughness = 0.232
    cap.material.metalness = 0.13
  }
  const liner = lathe(root, metal(0xe6e1dd, 0.258, 0.061, { side: T.DoubleSide }), [
    [0.057, 0.863],
    [0.19, 0.879],
    [0.31, 0.902],
    [0.44, 0.943],
    [0.48, 0.981],
    [0.483, 1.01],
  ])
  const hot = root.children.find((o) => o.isMesh && o.material?.emissive?.r > 0.1)
  mesh(root, new T.CylinderGeometry(0.472, 0.472, 0.031, 60), liner.material, 0, 0.959)
  return (p) => {
    if (hot) hot.material.emissiveIntensity = 0.548 * pulse(p, 0.039, 0.235, 0.573, 0.896)
    gas(p)
  }
}

const hit = 0.694
const table = -0.657
function fracture(root, petals) {
  // Partition the actual petals in their original UV space. Every vertex of
  // every broken piece starts at the intact petal's position at contact.
  const rand = seed(5371)
  const corners = [],
    normals = [],
    centers = [],
    velocity = [],
    axes = [],
    colours = []
  const pt = v(),
    n = v(),
    mid = v()
  root.updateWorldMatrix(true, true)
  const inverse = root.matrixWorld.clone().invert()
  for (const petal of petals) {
    const geo = petal.geometry,
      a = geo.attributes.position,
      uv = geo.attributes.uv
    const matrix = inverse.clone().multiply(petal.matrixWorld)
    const m3 = new T.Matrix3().getNormalMatrix(matrix)
    const cells = Array.from({ length: 7 }, () => ({ x: rand(), y: rand(), list: [] }))
    for (let i = 0; i < geo.index.count; i += 3) {
      const A = geo.index.getX(i),
        B = geo.index.getX(i + 1),
        C = geo.index.getX(i + 2)
      const x = (uv.getX(A) + uv.getX(B) + uv.getX(C)) / 3,
        y = (uv.getY(A) + uv.getY(B) + uv.getY(C)) / 3
      let index = 0,
        best = 10
      cells.forEach(({ x: u, y: v }, j) => {
        const d = (x - u) ** 2 + (y - v) ** 2
        if (d < best) {
          index = j
          best = d
        }
      })
      cells[index].list.push(A, B, C)
    }
    for (const { list } of cells) {
      if (!list.length) continue
      mid.set(0, 0, 0)
      for (const i of list) mid.add(pt.fromBufferAttribute(a, i).applyMatrix4(matrix))
      mid.divideScalar(list.length)
      const theta = Math.atan2(mid.z - 0.009, mid.x + 0.156) + (rand() - 0.5) * 1.7
      const radius = 0.239 + 0.744 * rand() ** 1.2
      const x = cos(theta) * radius,
        z = sin(theta) * radius
      const speed = 0.241 + rand() ** 2 * 1.236
      const axis = v(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize()
      const spin = (rand() - 0.5) * 19
      const c = tint(rand() < 0.67 ? 0xdd1539 : 0xb40323).lerp(tint(0xe0bdd9), 0.032 + rand() * 0.173)
      for (const i of list) {
        pt.fromBufferAttribute(a, i).applyMatrix4(matrix).sub(mid)
        n.fromBufferAttribute(geo.attributes.normal, i).applyMatrix3(m3).normalize()
        corners.push(...pt.toArray())
        normals.push(...n.toArray())
        centers.push(mid.x, mid.y, mid.z)
        velocity.push(x, speed, z)
        axes.push(axis.x, axis.y, axis.z, spin)
        colours.push(c.r, c.g, c.b)
      }
    }
  }
  const geo = new T.BufferGeometry()
  for (const [name, data, n] of [
    ['position', corners, 3],
    ['normal', normals, 3],
    ['anchor', centers, 3],
    ['fling', velocity, 3],
    ['axis', axes, 4],
    ['hue', colours, 3],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(data, n))
  const m = new T.ShaderMaterial({
    uniforms: { age: { value: 0 }, base: { value: table } },
    side: T.DoubleSide,
    vertexShader: `
    uniform float age,base;
    attribute vec3 anchor,fling,hue;
    attribute vec4 axis;
    varying vec3 tint,nn,q;
    vec3 turn(vec3 p,float t){
      return p*cos(t)+cross(axis.xyz,p)*sin(t)+axis.xyz*dot(axis.xyz,p)*(1.-cos(t));
    }
    void main(){
      float a=age*8.92;
      float h=max(.0,anchor.y-base);
      float landing=.5*(fling.y+sqrt(fling.y*fling.y+4.*h));
      float t=clamp(a/max(.041,landing),0.,1.);
      float settle=smoothstep(.72,1.12,a/max(.041,landing));
      float elapsed=max(0.,a-landing);
      float bounce=max(0.,elapsed*(.31*landing-elapsed));
      float shift=1.-exp(-elapsed*6.);
      float y=max(0.,h+fling.y*a-a*a)+bounce;
      vec2 mid=anchor.xz+fling.xz*(t*.913+.116*shift);
      mid/=max(1.,length(mid)/1.043);
      float spin=axis.w*(t+.169*shift);
      vec3 bent=turn(position,spin);
      bent.y*=1.-.763*settle;
      vec3 P=vec3(mid.x,base+y,mid.y)+bent;
      float contact=1.-smoothstep(.251,.382,length(mid-vec2(-.157,.006)));
      float release=smoothstep(.18,.92,a);
      float stop=base+.64-.23*smoothstep(.0,.127,a)+release*1.4;
      P.y=mix(P.y,min(P.y,stop+.595*bent.y),contact);
      P.y=max(P.y,base+.0024)+settle*(.014+.009*axis.x);
      q=position;
      nn=normalMatrix*normalize(mix(turn(normal,spin),vec3(.0,1.,0.),.794*settle));
      tint=hue*(.87+.168*axis.y+.24*sin(axis.w));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
    }`,
    fragmentShader:
      frostNoise +
      `
    varying vec3 tint,nn,q;
    void main(){
      vec3 n=normalize(nn);
      float light=.28+.762*abs(dot(n,normalize(vec3(-.189,.82,.4))));
      float ice=.41*granular(floor(q*297.))+.59*frost(q*32.);
      vec3 c=tint*light*(.758+.312*ice)+vec3(.448,.573,.764)*.271*smoothstep(.52,.972,ice);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  })
  const pieces = mesh(root, geo, m)
  pieces.frustumCulled = false
  return (p) => {
    pieces.visible = p > hit
    m.uniforms.age.value = max(0, p - hit)
  }
}

function foliage(g) {
  // Leaves and fine veins share the stem's motion during transfer.
  for (let j = 0; j < 3; j++) {
    const leaf = attach(g, new T.Group(), 0.018, -0.031 + 0.111 * j, 0.024)
    leaf.rotation.set(-0.46 + 0.31 * j, j * 0.19, (j % 2 ? 1 : -1) * (1.21 + 0.295 * j))
    const geo = new T.PlaneGeometry(1, 1, 11, 21)
    const a = geo.attributes.position
    for (let i = 0; i < a.count; i++) {
      const u = a.getX(i),
        w = a.getY(i) + 0.5
      const edge = i % 2 ? 0.962 : 1
      const width = 0.21 * sin(PI * w) ** 0.883 * (1.24 - 0.38 * w)
      a.setXYZ(i, u * width * edge, w * 0.402, 0.084 * abs(u) * sin(PI * w) + 0.061 * w * w)
    }
    geo.computeVertexNormals()
    const m = metal(j % 2 ? 0x325023 : 0x435c24, 0.691, 0.061, { side: T.DoubleSide })
    mesh(leaf, geo, m)
    tube(
      leaf,
      metal(0x647233, 0.645, 0.028),
      [
        [0, 0, 0],
        [0, 0.18, 0.014],
        [0, 0.402, 0.06],
      ],
      0.0038,
      11,
    )
  }
  for (let i = 0; i < 6; i++) {
    const a = (tau * i) / 6
    const o = mesh(
      g,
      new T.ConeGeometry(0.035, 0.187, 7),
      metal(0x394a24, 0.665, 0.081),
      0.08 * cos(a),
      0.466,
      0.08 * sin(a),
    )
    o.quaternion.setFromUnitVectors(v(0, 1, 0), v(0.84 * cos(a), 0.67, 0.84 * sin(a)).normalize())
  }
}
function rose(root, seek) {
  const [jar, stem] = root.children.filter((o) => o.isGroup)
  const bloom = stem.children.find((o) => o.isGroup)
  for (let j = 0; j < 18; j++) {
    const a = j * 2.4
    const petal = mesh(
      bloom,
      new T.PlaneGeometry(0.121, 0.19, 10, 13),
      metal(0x900019, 0.87, 0.01, { side: T.DoubleSide }),
    )
    const attr = petal.geometry.attributes.position
    for (let i = 0; i < attr.count; i++) {
      let x = attr.getX(i),
        y = attr.getY(i)
      const f = y / 0.19 + 0.5
      const u = x / 0.061
      const w = 0.76 + 0.38 * f + j * 0.026
      attr.setXYZ(
        i,
        x * w,
        -0.069 + 0.306 * f - 0.04 * u * u * f,
        -0.041 * u * u + 0.016 * sin(u * 2.7 + a) + 0.01 * f,
      )
    }
    petal.geometry.computeVertexNormals()
    const distance = 0.012 + 0.009 * j
    petal.position.set(distance * sin(a), 0.005, distance * cos(a))
    petal.rotation.y = a
  }
  const petals = bloom.children.filter((o) => o.isMesh)
  const mist = cloud(jar, 7)
  const frost = { value: 0 }
  foliage(stem)
  stem.scale.setScalar(0.792)
  bloom.scale.setScalar(0.866)
  const cup = jar.children[0].material
  cup.color.setHex(0x164890)
  cup.roughness = 0.287
  cup.metalness = 0.522
  for (const o of jar.children.slice(5, 17)) o.material.color.setHex(0x15396c)
  const clampMat = metal(0x9da5ae, 0.253, 0.82)
  const forceps = attach(stem, new T.Group(), 0.067, -0.299, 0.0)

  for (const side of [-1, 1]) {
    const arm = mesh(
      forceps,
      new RoundedBoxGeometry(0.032, 1.91, 0.052, 3, 0.011),
      clampMat,
      0.013 + side * 0.057,
      -0.893,
      0.008,
    )
    arm.rotation.z = side * 0.029
  }
  const frostSeed = seed(743)
  for (const [i, petal] of petals.entries()) {
    const m = petal.material
    m.metalness = 0.014
    m.onBeforeCompile = (sh) => {
      sh.uniforms.iceLevel = frost
      sh.vertexShader =
        'varying vec3 petal;varying vec2 coord;\n' +
        sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npetal=position;coord=uv;')
      sh.fragmentShader =
        'uniform float iceLevel;varying vec3 petal;varying vec2 coord;\n' +
        frostNoise +
        sh.fragmentShader.replace(
          '#include <roughnessmap_fragment>',
          `
      #include <roughnessmap_fragment>
      float f=frost(petal*31.);
      float detail=granular(floor(petal*517.));
      float nearEdge=smoothstep(.68,1.,coord.y+.14*f);
      float vein=pow(max(0.,sin(62.*coord.x+4.*sin(3.*coord.y)+1.24*f)),8.);
      diffuseColor.rgb*=(.19+.79*smoothstep(.0,.84,coord.y))*(.74+.29*f+.16*vein);
      float ice=iceLevel*(nearEdge*.43+.57*f+.48*detail);
      diffuseColor.rgb+=vec3(.69,.814,.981)*(.09*ice+.55*smoothstep(.946,1.474,ice));
      roughnessFactor=clamp(.595+.183*ice-.116*detail,.45,.91);
    `,
        )
    }
    petal.userData.pigment = tint(i < 18 || i > 45 ? 0x93011a : 0xcd052b).multiplyScalar(
      0.76 + 0.32 * frostSeed(),
    )
  }
  const stage = attach(root, new T.Group())
  const ceramicFloor = metal(0x54615e, 0.481, 0.233)
  ceramicFloor.onBeforeCompile = (sh) => {
    sh.vertexShader =
      'varying vec3 top;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntop=position;')
    sh.fragmentShader =
      'varying vec3 top;\n' +
      frostNoise +
      sh.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `
    #include <roughnessmap_fragment>
    float rad=length(top.xz-vec2(-.13,.016));
    float grit=granular(floor(top*327.));
    diffuseColor.rgb*=.819+.26*grit+.163*frost(top*11.);
    diffuseColor.rgb*=1.-.4*exp(-3.4*rad*rad);
   `,
      )
  }
  mesh(stage, new T.CylinderGeometry(1.194, 1.173, 0.086, 108), ceramicFloor, 0, -0.043)
  lathe(stage, clampMat, [
    [1.176, -0.081],
    [1.196, -0.076],
    [1.194, -0.027],
    [1.187, -0.024],
  ])
  const mallet = attach(root, new T.Group())
  const rubber = metal(0x21242a, 0.661, 0.045),
    steel = metal(0xb7b8b4, 0.346, 0.813)
  lathe(mallet, steel, [
    [0, 0.061],
    [0.235, 0.061],
    [0.257, 0.092],
    [0.258, 0.389],
    [0.241, 0.411],
    [0, 0.411],
  ])
  mesh(mallet, new T.CylinderGeometry(0.257, 0.25, 0.076, 64), rubber, 0, 0.038)
  mesh(mallet, new T.CylinderGeometry(0.249, 0.249, 0.036, 64), rubber, 0, 0.408)
  const wood = metal(0x96552c, 0.514, 0.016)
  wood.onBeforeCompile = (sh) => {
    sh.vertexShader =
      'varying vec3 wood;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwood=position;')
    sh.fragmentShader =
      'varying vec3 wood;\n' +
      frostNoise +
      sh.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `
     #include <roughnessmap_fragment>
     float stria=frost(wood*vec3(63.,3.9,63.));
     float pat=.5+.5*sin(148.*wood.x+stria*5.);
     diffuseColor.rgb*=.73+.42*stria+.213*pat;
    `,
      )
  }
  const handle = mesh(mallet, new T.CylinderGeometry(0.086, 0.073, 1.01, 36), wood, -0.711, 0.228, 0)
  handle.rotation.z = PI / 2
  const collar = mesh(mallet, new T.CylinderGeometry(0.112, 0.11, 0.171, 36), steel, -0.247, 0.228, 0)
  collar.rotation.z = PI / 2
  let corrected = 0
  function pose(p) {
    seek(min(p, 0.686))
    const dunk = pulse(p, 0.047, 0.303, 0.376, 0.548)
    const transfer = s(p, 0.536, 0.663)
    const rest = s(p, 0.614, 0.663)
    const press = pulse(p, 0.681, hit, 0.721, 0.807)
    const fallen = s(p, 0.707, 0.823)
    const angle = 1.663 * transfer - 0.143 + 0.043 * sin(19 * p) * (1 - transfer)
    forceps.visible = p < 0.775
    forceps.position.y = -0.299 - 1.922 * s(p, 0.692, 0.775)

    const bloomPos = v(
      -0.156 * transfer,
      0.545 -
        0.994 * dunk +
        0.165 * pulse(p, 0.392, 0.55, 0.586, 0.631) +
        rest * (-0.953 + corrected) -
        press * 0.032,
      0.009,
    )
    stem.rotation.set(PI, 0, angle)
    stem.rotateY(-1.41 * fallen)
    bloomPos.y += (table + 0.083 - bloomPos.y) * fallen

    const delta = bloom.position.clone().multiplyScalar(stem.scale.y).applyQuaternion(stem.quaternion)
    stem.position.copy(bloomPos).sub(delta)
    bloom.rotation.set(1.591 + 0.112 * sin(p * 12.3), -0.322 * transfer + 0.101, 0.084 + 0.11 * sin(p * 9.21))
    bloom.quaternion.premultiply(stem.quaternion.clone().invert())

    jar.position.set(-1.148 * transfer, -0.536 - 3.77 * transfer, -0.451 * transfer)

    jar.visible = transfer < 0.702
    stage.visible = transfer > 0.186
    stage.position.set(0, table - 1.32 * (1 - s(p, 0.592, 0.659)), 0)
    const ice = s(p, 0.22, 0.508)
    frost.value = ice
    for (const o of petals) o.material.color.copy(o.userData.pigment)
    bloom.visible = p <= hit
    mist(p, (0.198 + 3.44 * pulse(p, 0.083, 0.248, 0.448, 0.602)) * (1 - transfer))
  }
  pose(hit)
  let low = 10,
    high = -10
  function extents() {
    low = 10
    high = -10
    root.updateWorldMatrix(true, true)
    const inverse = root.matrixWorld.clone().invert()
    const temp = v()
    for (const petal of petals) {
      const M = inverse.clone().multiply(petal.matrixWorld)
      const a = petal.geometry.attributes.position
      for (let j = 0; j < a.count; j++) {
        const y = temp.fromBufferAttribute(a, j).applyMatrix4(M).y
        low = min(low, y)
        high = max(high, y)
      }
    }
  }
  extents()
  corrected = table - low
  pose(hit)
  extents()
  const shards = fracture(root, petals)
  const mat = new T.ShaderMaterial({
    uniforms: { fall: { value: 0 } },
    transparent: true,
    depthWrite: false,
    vertexShader:
      'varying vec2 U; void main(){U=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float fall;varying vec2 U;
    void main(){
      float dist=length(U*vec2(1.53,1.13));
      gl_FragColor=vec4(.02,.002,.001,(1.-smoothstep(.026,1.,dist))*(.69-.517*fall));
    }`,
  })
  mesh(stage, new T.PlaneGeometry(1.505, 1.411).rotateX(-PI / 2), mat, -0.143, 0.0014, 0.163)

  return (p) => {
    pose(p)
    shards(p)
    mat.uniforms.fall.value = s(p, 0.694, 0.794)
    mallet.visible = p > 0.635 && p < 0.872
    const fall = clamp((p - 0.639) / 0.055, 0, 1)
    const recoil = s(p, 0.703, 0.849)
    mallet.position.set(
      -0.157,
      high - 0.047 + 1.572 * (1 - fall * fall) - 0.333 * pulse(p, hit, 0.706, 0.708, 0.789) + 1.61 * recoil,
      0.006,
    )
    mallet.rotation.z = -0.347 * (1 - fall) - 0.402 * recoil
  }
}

export function enhanceMist(object, z) {
  if (![7, 39, 53].includes(z)) return object
  const { root, seek } = object
  // Suppress the original additive haze now that the light is integrated
  // through a 3-D density field. Keep scene-owned resources for disposal.
  root.traverse((o) => {
    if (o.isSprite || (o.userData.skipBounds && o.gain)) {
      o.visible = false
      if (o.gain) o.gain = () => {}
    }
  })
  if (z === 7) object.seek = rose(root, seek)
  else {
    const update = z === 39 ? magnet(root) : iodine(root)
    object.seek = (p) => {
      seek(p)
      update(p)
    }
  }
  object.seek(0)
  return object
}
