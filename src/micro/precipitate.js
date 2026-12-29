import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { s, seed, tau } from '../experiments/energy.js'

const { sin, cos, sqrt, max, min } = Math
const vec = (x, y, z) => new T.Vector3(x, y, z)

// The two scales are qualitative. Cyan particles are tracer marks in liquid,
// never individual solute species. All animation derives from the exhibit clock.
const bath = `
uniform float cool,amber,age;
varying vec2 xy;
void main(){
  vec2 p = xy + vec2(.1,-.08);
  float sun=exp(-length((p-vec2(-.44,.93))*vec2(1.42,.84))*1.87);
  float shafts=.82+.11*sin(16.*p.x-6.8*p.y+age*2.)+.07*sin(42.*p.x-17.*p.y-age);
  float radial=exp(-dot(p,p)*1.72);
  vec3 tint=mix(vec3(.032,.115,.21),vec3(.056,.246,.30),cool);
  vec3 base=vec3(.011,.027,.064)+tint*(.39*radial+sun*shafts*1.52);
  base+=amber*vec3(.186,.042,.003)*exp(-dot(p+vec2(0.,.42),p+vec2(0.,.42))*2.2);
  base += (fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
  gl_FragColor=vec4(base,1.);
}`

function liquid(scene, gold, u) {
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      uniforms: u,
      vertexShader: 'varying vec2 xy; void main(){xy=position.xy;gl_Position=vec4(xy,.999,1.);}',
      fragmentShader: bath,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -2
  scene.add(sky)
  const count = gold ? 1800 : 4200,
    random = seed(185),
    a = new Float32Array(count * 3)
  for (let i = 0; i < a.length; i++) a[i] = random()
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(a, 3))
  const points = new T.Points(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: u,
      vertexShader: `
    uniform float age,flow,cool,px;
    varying vec4 color;
    varying float blur;
    void main(){
      vec3 r=position;float t=age;
      float side=step(.5,r.z)*2.-1.;
      float theta=160.*r.y+2.5*t;
      vec3 p=(r-.5)*vec3(7.,6.6,6.);
      p+=.081*sin(p.yzx*5.+r.zxy*26.+vec3(7.,6.,10.)*t);
      float jitter=.5+.5*sin(theta*2.41+15.*r.x);
      vec3 c=mix(vec3(.226,.81,.92),vec3(.87,.96,.99),r.y);
      float alpha=.14+.32*jitter;
      if(r.z<.42||r.z>.58){
        float x=2.*r.x-1.;
        float reach=1.04+smoothstep(0.,.12,t)*.42;
        float dist=side*(1.08-x*reach-.45*smoothstep(0.,.32,t));
        float spread=.075+.32*r.y+.46*smoothstep(.06,.47,t);
        float turn=theta+8.*x+5.*t;
        vec3 inlet=vec3(dist,.5+.18*sin(3.*x+side+2.*t),.12*side);
        inlet.yz+=spread*r.y*vec2(sin(turn),cos(turn));
        if(cool>.5){
          float a=theta*.53+t*6.;
          float rad=.09+2.97*pow(r.x,1.15);
          inlet=vec3(rad*cos(a),.63+rad*.42*sin(2.*a+t*3.),rad*sin(a));
          inlet.y+=.32*sin(theta*9.+3.*t);
        }
        p=mix(p,inlet,flow);
        c=mix(c,side<0.?vec3(.14,.89,1.):vec3(.45,.48,1.),flow);
        alpha+=.18*flow;
      }
      vec4 v=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*v;
      blur=smoothstep(.22,2.78,abs(v.z+6.6));
      float radi=1.9+3.3*r.z+6.*pow(r.y,7.)+13.*blur;
      gl_PointSize=clamp(radi*px*6.6/(-v.z),1.,46.);
      color=vec4(c,alpha*(1.-.86*blur)*(.49+.51*flow));
    }`,
      fragmentShader: `varying vec4 color; varying float blur;
    void main(){
      float r=length(2.*gl_PointCoord-1.);
      float core=exp(-12.*r*r)+.14*exp(-4.*r*r);
      float bokeh=(.5+.18*exp(-abs(r-.6)*15.))*(1.-smoothstep(.54,1.,r));
      gl_FragColor=vec4(color.rgb,color.a*mix(core,bokeh,blur));
    }`,
    }),
  )
  points.frustumCulled = false
  scene.add(points)
}

// View-space normals keep highlights responsive even when the clock is paused.
function batch(root, geometry, n, fragment, uniforms) {
  const mesh = new T.InstancedMesh(
    geometry,
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `
    varying vec3 pos,N,V,dye;
    void main(){
      mat3 A=mat3(instanceMatrix);
      vec3 scales=vec3(dot(A[0],A[0]),dot(A[1],A[1]),dot(A[2],A[2]));
      N=normalize(normalMatrix*A*(normal/max(scales,vec3(1e-12))));
      pos=position;dye=instanceColor;
      vec3 samplePosition=position;
      ${
        fragment === granular
          ? `
      float k=dye.x*11.;
      float bump=sin(3.*pos.x+k)*cos(4.*pos.y+k)*sin(5.*pos.z);
      samplePosition*=.969+.124*bump+.07*cos(8.*pos.y+k)*sin(6.*pos.z+k);
      `
          : ''
      }
      vec4 mv=modelViewMatrix*instanceMatrix*vec4(samplePosition,1.);
      V=-mv.xyz;
      gl_Position=projectionMatrix*mv;
    }`,
      fragmentShader: `uniform float gain;
    varying vec3 pos,N,V,dye;
    float sq(float t){return t*t;}
    void main(){
       vec3 n=normalize(N), v=normalize(V), light=normalize(vec3(-.51,.79,.42));
       vec3 r=reflect(-v,n);
       float f=clamp(dot(v,n),0.,1.);
       float glint=pow(max(dot(r,light),0.),38.);
       float strip=exp(-sq(11.*(r.x-.41))-sq(1.9*(r.y-.21)))*smoothstep(.12,.68,r.z);
       float haze=smoothstep(.94,3.3,V.z-6.4);
       vec3 c;
       ${fragment}
       gl_FragColor=vec4(mix(c,vec3(.035,.098,.16),haze*.74),1.);
    }`,
    }),
    n,
  )
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(mesh)
  const tmp = new T.Object3D()
  const tint = new T.Color()
  // Instance slots change with time. Keep a stable owner for each visible slot.
  const owners = new Uint16Array(n)
  mesh.userData.ppOwners = owners
  // Only submit visible instances. No zero-area triangles or singular transforms.
  let used = 0
  return {
    add(p, q, x, y, z, a, b = 0, c = 0, owner = 0) {
      if (x < 0.0001 || y < 0.0001 || z < 0.0001) return
      owners[used] = owner
      tmp.position.copy(p)
      tmp.quaternion.copy(q)
      tmp.scale.set(x, y, z)
      tmp.updateMatrix()
      mesh.setMatrixAt(used, tmp.matrix)
      mesh.setColorAt(used++, tint.setRGB(a, b, c))
    },
    finish() {
      mesh.visible = used > 0
      mesh.count = used
      if (used) {
        mesh.instanceMatrix.needsUpdate = true
        mesh.instanceColor.needsUpdate = true
      }
      used = 0
    },
  }
}

const plate = `
  vec2 a=abs(pos.xz);
  float rho=max(a.x,.5*a.x+.8660254*a.y)/.8660254;
  float seed=dye.x*11., depth=dye.y;
  float vein=.003*sin(pos.x*34.+seed)*sin(pos.z*35.)+.006*cos(9.*pos.z+seed);
  float d=rho+vein;
  float fine=(1.-smoothstep(.012,.065,fwidth(rho)));
  float terrace=.73+.056*cos(d*69.+seed)+fine*.088*sin(161.*d+seed*2.);
  float ang=atan(pos.z+.00001,pos.x+.00001);
  float facet=.5+.5*sin(ang*6.+.14);
  float stripes=pos.x+.57735*pos.z;
  float hair=fine*pow(abs(cos(204.*stripes+16.*vein)),18.);
  float tow=.5+.5*sin(ang*41.+d*3.)*sin(ang*92.);
  float smoke=sin(pos.x*8.+sin(pos.z*6.))*cos(pos.z*4.+seed);
  float veil=smoothstep(-.4,.8,smoke);
  float pin=exp(-sq((stripes-.61+seed*.073)*114.))*smoothstep(.17,.81,rho);
  float rim=smoothstep(.965,1.,rho);
  float edge=1.-smoothstep(.90,.985,abs(pos.y));
  float q=(.24+.74*depth+.35*(1.-f)-.16*rim)*terrace*(.82+.27*facet+.34*veil);
  vec3 glass=exp(-vec3(.36,1.65,10.8)*q);
  vec3 lemon=vec3(1.,.78,.086);
  vec3 alb=mix(glass,lemon,.28);
  float band=exp(-abs(d-.62-.22*sin(seed))*90.);
  float lightness=.58+.12*dot(n,light)+.13*abs(n.y)+.12*dye.x;
  lightness+=.094*facet+.067*smoke+.16*(1.-d);
  float window=exp(-sq(5.6*(.27+r.x+.28*pos.x+.45*pos.z+.17*smoke)))
       *(1.-smoothstep(.3,.99,abs(r.y+.36)));
  c=alb*lightness*(.59+.41*terrace);
  c*=1.-.73*edge;
  c+=lemon*(.28*rim+.17*band+.032*hair+.06*fine*tow)*fine;
  c+=gain*vec3(.77,.76,.61)*(.64*window+.27*pin+.17*veil)*fine*(1.-edge);
  float gleam=.32*pow(1.-f,5.)+.96*glint+.81*strip;
  c+=vec3(1.,.94,.64)*gain*(gleam+.36*rim*rim+.097*fine*band);
  c+=vec3(.13,.061,.013)*smoothstep(.84,.997,abs(pos.y))*(1.-rho);
`

// Geometry in the local xz plane. Each overlaid lamina represents many real
// sheets. The magnified lattice inset on top only shows one I–Pb–I unit.
function crystal(scene, u, tr) {
  const rnd = seed(19082),
    root = new T.Group(),
    hero = new T.Group()
  scene.add(root)
  root.add(hero)
  const faces = batch(hero, new T.CylinderGeometry(0.986, 1, 2, 6), 7, plate, u)
  const population = batch(root, new T.CylinderGeometry(0.977, 1, 2, 6), 120, plate, u)
  const sites = batch(
    hero,
    new T.SphereGeometry(1, 16, 12),
    900,
    `
    vec3 ink=mix(vec3(.78,.57,.99),vec3(.28,.83,.93),dye.x);
    float body=.46+.32*dot(light,n)+.085*n.y;
    c=ink*body+gain*(.65*glint+.41*strip+ink*.63*pow(1.-f,2.));
  `,
    u,
  )
  const examples = Array.from({ length: 120 }, (_, i) => ({
    birth: 0.012 + rnd() * 0.392,
    a: tau * rnd(),
    distance: 1.25 + rnd() * 1.63,
    radius: 0.038 + 0.31 * rnd() ** 3,
    y: 1.15 + rnd() * 1.68,
    spin: (4.8 + 5.2 * rnd()) * (i % 2 ? 1 : -1),
    v: 0.29 + 0.48 * rnd(),
    tint: rnd(),
  }))
  const identity = new T.Quaternion(),
    p = vec(),
    rot = new T.Euler(),
    q = new T.Quaternion()
  const layer = []
  const step = 0.155
  for (let i = -8; i <= 8; i++)
    for (let j = -8; j <= 8; j++) {
      const x = (i + j * 0.5) * step,
        z = 0.8660254 * j * step
      const rad = max(Math.abs(x), 0.5 * Math.abs(x) + 0.8660254 * Math.abs(z))
      if (rad < 0.812) layer.push({ x, z, rad })
    }
  return (t, focus, selected) => {
    const split = focus === 'charge',
      track = focus === 'matter'
    const sample = track && examples[selected - 1]
    hero.visible = !sample
    u.age.value = t
    u.flow.value = 1 - 0.89 * s(t, 0.108, 0.43)
    const age = max(0, t - 0.115)
    const falling = s(t, 0.236, 0.735)
    const stopped = min(t, 0.735)
    const wobble = sin(13 * stopped - 0.25)
    hero.position.set(0.17 * sin(10 * stopped), 0.61 - 1.64 * falling, 0.09 * cos(8 * stopped))
    hero.rotation.set(
      0.83 + 0.34 * wobble + 0.23 * falling,
      stopped * 1.97 + 0.26,
      0.26 * sin(8 * stopped) - 0.1,
    )
    if (split) hero.rotation.set(0.49, 0.39, -0.08)
    const center = split || track
    root.scale.setScalar(center ? 1.32 : 1)
    root.position.copy(hero.position).multiplyScalar(center ? -root.scale.x : 0)
    const thickness = split ? 0.173 : 0.0194
    for (let k = 0; k < 7; k++) {
      const r = (1.18 - 0.017 * k - 0.009 * (k % 3)) * s(age, 0.009 * k, 0.143 + 0.009 * k)
      p.set(0.015 * sin(k), thickness * (k - 3), 0.018 * cos(k * 0.71))
      faces.add(p, identity, r, split ? 0.018 : 0.0098, r, 0.42 + 0.056 * k, 1 - k * 0.112)
    }
    faces.finish()
    if (split && age > 0.054) {
      const front = s(age, 0.054, 0.197) * 0.831
      for (const { x, z, rad } of layer) {
        const r = 0.046 * s(front, max(0, rad - 0.025), rad + 0.031)
        if (!r) continue
        for (let i = -1; i <= 1; i++) {
          p.set(x + i * 0.5 * step, 3 * thickness + 0.18 + i * 0.106, z + i * step * 0.288675)
          const size = r * (i === 0 ? 1.14 : 1)
          sites.add(p, identity, size, size, size, +(i === 0))
        }
      }
    }
    sites.finish()
    if (!split && (!track || sample))
      for (const [i, d] of examples.entries()) {
        if (sample && sample !== d) continue
        const age = max(0, t - d.birth),
          x = s(age, 0, d.v)
        const live = min(age, d.v),
          ang = d.a + live * 1.93
        const rad = d.radius * s(age, 0, 0.143)
        const y = d.y * (1 - x) - (1.38 + 0.45 * d.tint) * x
        p.set(d.distance * cos(ang), y, d.distance * sin(ang) - 0.92)
        q.setFromEuler(
          rot.set(0.9 + cos(d.spin * live + d.a) * (1.32 - 0.95 * x), live * d.spin, d.a + 0.8 * sin(ang)),
        )
        if (sample) {
          root.scale.setScalar(1.42 / d.radius)
          root.position.copy(p).multiplyScalar(-root.scale.x)
        }
        population.add(p, q, rad, 0.043 * rad, rad, d.tint, 0.41 * d.tint + 0.2, 0, i + 1)
      }
    population.finish()
    if (sample) {
      const age = t - sample.birth
      return [
        vec(),
        age < 0
          ? tr('成核前', 'Before nucleation')
          : age < 0.143
            ? tr('晶片生长', 'Growing plate')
            : age < sample.v
              ? tr('晶片沉降', 'Settling')
              : tr('沉积晶片', 'Settled plate'),
      ]
    }
    const note =
      t < 0.115
        ? tr('溶液', 'Solution')
        : split && t > 0.19
          ? 'I · Pb · I'
          : t < 0.17
            ? tr('晶核', 'Crystal seed')
            : t < 0.313
              ? tr('片层扩展', 'Layer growth')
              : t < 0.735
                ? tr('晶片沉降', 'Settling')
                : tr('沉积晶片', 'Settled plate')
    return [hero.localToWorld(p.set(0, 0, 0)), note]
  }
}

// A porous clump of irregular grains. A new centre is placed just outside
// the first surface met along an approach ray. This constructs a contact
// geometry only, not a kinetic law, crystallographic assignment or pathway.
function cluster(rnd, n) {
  const grains = []
  for (let i = 0; i < n; i++) {
    const a = tau * rnd(),
      y = rnd() * 2 - 1,
      b = sqrt(1 - y * y)
    const dir = vec(b * cos(a), y, b * sin(a))
    const radius = 0.06 + 0.113 * rnd() ** 1.47
    let reach = 0
    for (const other of grains) {
      const d = other.at.dot(dir),
        gap = (radius + other.radius) * 0.95
      const gap2 = gap * gap - other.at.lengthSq() + d * d
      if (gap2 > 0) reach = max(reach, d + sqrt(gap2))
    }
    const at = dir.clone().multiplyScalar(reach)
    grains.push({ at, radius, a, shade: rnd(), lag: rnd(), offset: dir.multiplyScalar(0.46 + rnd() * 0.89) })
  }
  return grains
}

const granular = `
  float a=dye.x*79.;
  vec3 p=pos*vec3(6.,9.,8.)+a;
  float pockets=sin(p.x+cos(p.z))*sin(p.y+sin(p.x))*cos(p.z+.2);
  float grain=sin(3.9*p.x+cos(p.y*8.))*sin(p.y*4.)*cos(p.z*5.);
  n=normalize(n+.118*sin(p*1.2+grain)*cos(p.yzx+grain));
  float diffuse=.5+.5*dot(n,light);
  float wrap=smoothstep(-.96,.6,dot(n,light));
  float rough=.87+.15*pockets+.096*grain;
  vec3 shade=mix(vec3(.26,.026,.007),vec3(1.,.41,.061),diffuse*rough);
  vec3 skin=mix(vec3(.64,.127,.016),vec3(1.,.683,.144),smoothstep(.25,1.,diffuse));
  float transmission=pow(1.-f,2.);
  c=mix(shade,skin,.52*wrap)*mix(.43,1.1,dye.y)*rough;
  c+=vec3(.34,.137,.025)*(dye.x*.46+transmission*.82);
  c+=gain*(vec3(.92,.52,.153)*transmission*(.26+.32*wrap)+.28*glint+.09*strip);
  c*=.55+.45*dye.z;
`

// A low-contrast scattering envelope for unresolved fines. Centre and
// extinction follow the resolved clump, even on backwards seeks.
function hazeField(root, capacity) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 uv0;
      varying float seed,opacity;
      void main(){
       vec4 p=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
       uv0=position.xy;
       opacity=instanceMatrix[1].y;
       seed=instanceMatrix[2].z;
       p.xy+=uv0*instanceMatrix[0].x;
       gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `varying vec2 uv0;
      varying float seed,opacity;
      void main(){
       vec2 x=uv0;
       vec2 f=x*5.+seed*vec2(2.1,3.);
       float arc=.137*cos(f.y+sin(1.7*f.x))+.077*cos(f.x*3.-f.y);
       float turbulence=.55+.25*sin(4.*f.x+cos(4.1*f.y))+.16*cos(8.*f.y+sin(8.*f.x));
       float falloff=1.-smoothstep(.1,.82,length(x)+arc*turbulence);
       gl_FragColor=vec4(.92,.338,.044,falloff*(.41+.59*turbulence)*opacity);
      }`,
  })
  const m = new T.InstancedMesh(new T.PlaneGeometry(2, 2), material, capacity)
  m.frustumCulled = false
  root.add(m)
  const mat = new T.Matrix4()
  let n = 0
  return {
    add(p, size, opacity, seed) {
      m.setMatrixAt(n++, mat.makeScale(size, opacity, seed).setPosition(p))
    },
    finish() {
      m.count = n
      m.instanceMatrix.needsUpdate = true
      n = 0
    },
  }
}

function antimony(scene, u, tr) {
  const rnd = seed(19651),
    root = new T.Group()
  scene.add(root)
  const masses = Array.from({ length: 34 }, (_, i) => {
    const a = rnd() * tau,
      r = 1.24 + rnd() * 1.43
    return {
      a,
      x: r * cos(a),
      z: r * sin(a) - 1.25,
      drift: 0.4 + rnd() * 0.47,
      size: i ? 0.16 + 0.38 * rnd() : 1,
      birth: i ? 0.071 + 0.241 * rnd() : 0.061,
      stop: i ? 0.596 + 0.41 * rnd() : 0.761,
      grains: cluster(rnd, i ? 11 + Math.floor(23 * rnd()) : 78),
    }
  })
  const halo = hazeField(root, masses.length)
  const grit = batch(root, new T.IcosahedronGeometry(1, 3), 34 * 34 + 80, granular, u)
  const fine = batch(root, new T.IcosahedronGeometry(1, 1), 1720, granular, u)
  const dust = Array.from({ length: 1720 }, () => ({
    r: rnd(),
    a: rnd() * tau,
    b: 0.061 + rnd() * 0.294,
    base: rnd(),
    spin: rnd() * 16 - 8,
    far: rnd(),
  }))
  const p = vec(),
    offset = vec(),
    hero = vec(),
    q = new T.Quaternion(),
    turn = new T.Euler()
  return (t, focus, selected) => {
    const track = focus === 'matter',
      mixing = focus === 'charge'
    const chosen = track && masses[selected]
    const single = track && dust[selected - masses.length]
    let magnify = chosen ? 1.49 / chosen.size : 1
    hero.set(0, 0, 0)
    // Match the plume and the earlier arrival at the heel in macro-precipitate.js.
    const phase = t + 0.148 * s(t, 0.327, 0.574) * (1 - s(t, 0.597, 1))
    u.age.value = mixing ? min(phase, 0.35) : phase
    u.flow.value = mixing ? 1 : 1 - 0.88 * s(phase, 0.064, 0.427)
    u.amber.value = s(phase, 0.061, 0.38) * (1 - 0.65 * s(phase, 0.58, 0.89))
    const collapse = mixing ? 0.54 : 1
    for (const [i, d] of masses.entries()) {
      if (track && d !== chosen) continue
      const age = max(0, phase - d.birth)
      const f = min(phase, d.stop)
      const roll = 9 * f + d.a
      const sink = s(f, max(0.29, d.birth + 0.082), d.stop)
      const fall = (1 - sink) * sin(roll) * d.drift
      if (i === 0) {
        offset.set(0.14 * sin(roll), 0.49 - 1.37 * sink + 0.09 * fall, 0.07 * cos(roll))
      } else {
        const spread = 0.49 + 0.51 * s(age, 0, 0.31)
        offset.set(
          d.x * spread + 0.32 * fall,
          0.42 + d.drift * 0.58 - (2.12 + 0.29 * sin(d.a)) * sink + 0.66 * fall,
          d.z + 0.13 * fall,
        )
      }
      if (i === 0 || track) hero.copy(offset)
      if (!track) {
        const soft = s(age, 0, 0.11) * (1 - 0.73 * sink)
        halo.add(offset, d.size * collapse * 2.9, 0.157 * soft, d.a)
      }
      q.setFromEuler(turn.set(0.27 * cos(roll), 3.49 * f + d.a, 0.64 * sin(roll * 0.53)))
      for (const g of d.grains) {
        const form = s(age, g.lag * 0.096, g.lag * 0.096 + 0.077)
        const ready = s(age, 0.036 + 0.086 * g.lag, 0.2 + 0.137 * g.lag)
        const size = d.size * collapse * form * g.radius * (0.69 + 0.31 * s(age, 0.082, 0.21))
        p.copy(g.at)
          .addScaledVector(g.offset, 1 - ready)
          .applyQuaternion(q)
        p.x += 0.109 * (1 - ready) * sin(age * 51 + g.a)
        p.y += 0.091 * (1 - ready) * cos(age * 73 + g.a)
        p.multiplyScalar(d.size * collapse).add(offset)
        const shade = min(1, g.at.length() + 0.084 + 0.6 * (1 - ready))
        grit.add(p, q, size, 0.94 * size, (0.85 + 0.23 * g.shade) * size, g.shade, shade, i ? 0.72 : 1, i)
      }
    }
    grit.finish()
    halo.finish()
    if (!track || single)
      for (const [j, d] of dust.entries()) {
        if (single && d !== single) continue
        const age = phase - d.b
        if (age < 0) continue
        // Larger grains settle sooner. Late fines remain dispersed in the tail.
        const end = 0.58 + 0.49 * d.r + 0.342 * d.far
        const time = min(phase, end)
        const settle = s(time, d.b + 0.081, end)
        const bend = d.spin * time
        const a = d.a + bend * 0.51
        const spread = s(age, 0, 0.26)
        const w = (0.35 + 1.94 * d.r) * (0.5 + spread * 0.5)
        const trail = 0.34 * (1 - settle)
        p.set(
          w * cos(a) + trail * sin(4 * bend),
          0.5 + d.base * 0.53 - settle * (1.83 + 0.78 * d.base) + trail * cos(3.2 * a),
          w * sin(a) - 0.83,
        )
        const radius = 0.005 + 0.071 * (1 - d.far) ** 5
        const b = radius * s(age, 0, 0.103) * collapse
        q.setFromEuler(turn.set(d.a, bend, a))
        if (single) {
          magnify = 0.96 / radius
          hero.copy(p)
        }
        fine.add(p, q, b, b, b, d.r, 0.71, 0.67, j + masses.length)
      }
    fine.finish()
    root.scale.setScalar(magnify)
    root.position.copy(hero).multiplyScalar(track ? -magnify : 0)
    if (track && selected) {
      const age = phase - (single ? single.b : chosen.birth)
      const stop = single ? 0.58 + 0.49 * single.r + 0.342 * single.far : chosen.stop
      return [
        vec(),
        age < 0
          ? tr('生成前', 'Before onset')
          : phase >= stop
            ? tr('沉积', 'Settled')
            : single
              ? tr('悬浮细粒', 'Fine solid')
              : age < 0.29
                ? tr('颗粒聚集', 'Aggregation')
                : tr('絮团下沉', 'Settling floc'),
      ]
    }
    const note = mixing
      ? tr('液流标记', 'Flow tracers')
      : t < 0.061
        ? tr('混合前', 'Before mixing')
        : t < 0.197
          ? tr('初生细粒', 'Fine solids')
          : t < 0.36
            ? tr('颗粒聚集', 'Aggregation')
            : t < 0.47
              ? tr('悬浮与下沉', 'Suspension')
              : t < 0.668
                ? tr('底部堆积', 'Settling')
                : tr('沉积与余粒', 'Sediment')
    return [root.localToWorld(hero.clone()), note]
  }
}

export function precipitate({ renderer, canvas, tr, id, state, tag, onPick }) {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(31, 1, 0.05, 50)
  const controls = new OrbitControls(cam, canvas)
  controls.enablePan = false
  controls.minDistance = 3.32
  controls.maxDistance = 12.8
  controls.minPolarAngle = 0.19
  controls.maxPolarAngle = Math.PI - 0.19
  let dirty = true,
    last = ''
  controls.addEventListener('change', () => {
    dirty = true
  })
  function reset() {
    cam.position.set(0.34, 0.3, 6.58)
    controls.target.set(0, 0, 0)
    controls.update()
    dirty = true
  }
  if (state.eye) {
    cam.position.fromArray(state.eye)
    controls.update()
  } else reset()
  canvas.ondblclick = reset
  const gold = id === 82
  const u = {
    cool: { value: +gold },
    amber: { value: 0 },
    age: { value: 0 },
    px: { value: 1 },
    flow: { value: 1 },
    gain: { value: 0.6 },
  }
  liquid(scene, gold, u)
  const update = gold ? crystal(scene, u, tr) : antimony(scene, u, tr)
  const label = tag('pp-caption')
  const listeners = new AbortController()
  const options = { capture: true, signal: listeners.signal }
  const ray = new T.Raycaster()
  const pointer = new T.Vector2()
  let pressed, active
  function hit(e) {
    const box = canvas.getBoundingClientRect()
    const meshes = []
    scene.traverseVisible((mesh) => {
      if (!mesh.userData.ppOwners) return
      // InstancedMesh caches this sphere even as its particles move.
      mesh.boundingSphere = null
      meshes.push(mesh)
    })
    const margin = e.pointerType === 'touch' ? 8 : 3
    for (const [dx, dy] of [
      [0, 0],
      [margin, 0],
      [-margin, 0],
      [0, margin],
      [0, -margin],
    ]) {
      pointer.set(
        (2 * (e.clientX - box.left + dx)) / box.width - 1,
        1 - (2 * (e.clientY - box.top + dy)) / box.height,
      )
      ray.setFromCamera(pointer, cam)
      const first = ray.intersectObjects(meshes, false)[0]
      if (first) return first.object.userData.ppOwners[first.instanceId]
    }
  }
  function cancel() {
    pressed = null
  }
  function moving(e) {
    if (
      pressed &&
      (pressed.pointerId !== e.pointerId || Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) > 5)
    )
      cancel()
  }
  // Pick from the frame the visitor touched. Only commit on release so
  // orbiting, pinching and cancelled gestures leave playback untouched.
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (!onPick || !e.isPrimary || e.button !== 0 || !active) return cancel()
      const clear = active === 'matter'
      const owner = clear ? null : hit(e)
      pressed =
        owner === undefined ? null : { pointerId: e.pointerId, x: e.clientX, y: e.clientY, owner, clear }
    },
    options,
  )
  canvas.addEventListener('pointermove', moving, options)
  canvas.addEventListener('pointercancel', cancel, options)
  canvas.addEventListener(
    'pointerup',
    (e) => {
      moving(e)
      if (!pressed) return
      const { clear, owner } = pressed
      cancel()
      dirty = true
      if (clear) delete state.ppPick
      else state.ppPick = owner
      onPick(clear ? 'all' : 'matter')
    },
    options,
  )
  function draw(t, w, h, { low = true, focus = 'all' } = {}) {
    if (!w || !h) return
    active = focus
    if (focus === 'all') delete state.ppPick
    const tracked = focus === 'matter' && state.ppPick != null
    const key = [t, w, h, focus, low, renderer.domElement.width, state.ppPick].join('/')
    if (!dirty && key === last) return
    last = key
    controls.update()
    dirty = false
    cam.aspect = w / h
    cam.fov = (2 * Math.atan((1.93 / 6.58) * max(1, 0.94 / cam.aspect)) * 180) / Math.PI
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    u.px.value = min(1.34, max(0.65, renderer.domElement.width / 680))
    u.gain.value = low ? 0.64 : 1
    const [point, note] = update(t, focus, tracked ? state.ppPick : 0)
    const anchor = point.project(cam)
    label.hidden = h < 205 || w < 177 || cam.position.length() < 5 || (focus !== 'all' && h < 0.85 * w)
    if (tracked) label.dataset.particle = state.ppPick + 1
    else delete label.dataset.particle
    label.textContent = tracked ? '#' + (state.ppPick + 1) + ' · ' + note : note
    label.style.left = T.MathUtils.clamp((0.5 + 0.5 * anchor.x) * w, 62, w - 62) + 'px'
    const y = (0.5 - 0.5 * anchor.y) * h
    label.style.opacity = String(s(Math.abs(y / h - 0.62), 0, 0.048))
    label.style.top =
      T.MathUtils.clamp(y + (y < h * 0.62 ? 1 : -1) * min(w, h) * (focus === 'all' ? 0.36 : 0.46), 60, h - 42) +
      'px'
    renderer.render(scene, cam)
  }
  return {
    draw,
    reset,
    dispose() {
      state.eye = cam.position.toArray()
      canvas.ondblclick = null
      listeners.abort()
      controls.dispose()
      label.remove()
      scene.traverse((o) => {
        if (o.isInstancedMesh) o.dispose()
        o.geometry?.dispose()
        o.material?.dispose()
      })
    },
  }
}
