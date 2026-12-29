// Cutaway detail, on the water3 clock. Geometry depends only on phase and impact.
// The two sheets and the gas inclusions are independent illustrative populations.
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { s, pulse, seed, tau, v } from '../experiments/energy.js'

const { sin, cos, PI, exp, max, min } = Math
const vertexShader = `
varying vec3 P,N;
uniform float cold;
void main(){
  vec3 p=position;
  N=normal;
  #ifdef USE_INSTANCING
  p=(instanceMatrix*vec4(p,1.)).xyz;
  mat3 im=mat3(instanceMatrix);
  N=im*(normal/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])));
  #else
  #ifdef METAL
  vec3 a=abs(position);
  float facet=pow(dot(a*a,a*a),-.25);
  p*=mix(1.,facet,cold)*(.997+.016*sin(p.x*11.)*sin(p.y*9.)*cos(p.z*13.));
  N=mix(N,normal*a*a,.94*cold);
  #endif
  p=(modelMatrix*vec4(p,1.)).xyz;
  N=transpose(inverse(mat3(modelMatrix)))*N;
  #endif
  P=p;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`

// Approximate two studio strips, a warm kicker and the underside of the free
// surface. Refraction and total internal reflection use opposite index ratios
// for a droplet in air and a gas inclusion in water. Display colours only.
const optics = `
uniform float heat,flash,clock;
varying vec3 P,N;
float bell(float x){return exp(-x*x);}
vec3 studio(vec3 r) {
 float x=r.x,y=r.y;
 float stripe=bell(14.*(x+.54-.16*y))+.54*bell(31.*(x+.43-.16*y));
 float side=bell(24.*(x-.7+.08*y));
 float light=bell(19.*(y-.54-.13*x))*smoothstep(-.6,.4,x);
 float horizon=bell(24.*(y+.12));
 float top=pow(max(0.,dot(r,normalize(vec3(-.42,.69,.36)))),72.);
 return vec3(.02,.07,.115)+vec3(.08,.32,.48)*smoothstep(-.3,.4,y)+
  vec3(.75,.95,1.)*(1.85*stripe+.85*light+3.6*top+.2*horizon)+
  vec3(1.,.78,.55)*side*(.8+heat)+vec3(.87,.39,.79)*heat*bell(7.*y)*bell(3.*x);
}
vec3 finish(vec3 c){
 return 1.-exp(-c);
}`

const liquid = `
void main(){
 vec3 n=normalize(N),eye=normalize(cameraPosition-P);
 if(dot(n,eye)<0.)n=-n;
 float a=clamp(dot(n,eye),0.,1.);
 vec3 r=reflect(-eye,n);
 vec3 tr=refract(-eye,n,ETA);
 float tir=1.-step(.1,dot(tr,tr));
 float f=.022+.978*pow(1.-a,5.);
 vec3 rim=studio(r);
 vec3 light=studio(tr);
 vec3 col=vec3(.019,.107,.154);
 #ifdef GAS
  col+=vec3(.02,.13,.18)*(.7+P.y*.35);
  col+=light*.42;
  col=mix(col,rim*.96,tir);
  col+=vec3(.27,.65,.76)*bell(38.*(a-.661))*.75;
 #else
  col+=light*.32;
  col+=vec3(.089,.28,.29)*bell(4.*(a-.67));
 #endif
 #ifdef SHEET
  col=.38*light+vec3(.018,.139,.183);
  col+=vec3(.26,.67,.8)*smoothstep(.0,.75,P.y)*(.43+.44*r.y);
  col+=vec3(.16,.48,.57)*bell(11.*r.y);
  col+=vec3(.97,.6,.43)*bell(6.*r.x)*heat;
  col+=vec3(.48,.94,1.23)*bell(85.*(P.z-.971));
  col+=vec3(.33,.65,.92)*bell(57.*(P.z-.916));
  col+=vec3(.19,.42,.61)*pow(max(0.,1.-a),3.);
 #endif
 #ifdef METAL
  float scratch=sin(137.*P.z+12.*sin(P.x*35.)+33.*P.y);
  float blotch=sin(P.y*51.+sin(P.z*26.)*8.)*sin(P.x*45.-P.y*5.);
  col=vec3(.19,.205,.24)*(.86+.12*scratch+.3*blotch)+rim*(.64+.084*scratch);
  col+=vec3(.6,.58,.56)*smoothstep(-.32,.24,r.y);
  col+=vec3(.67,.7,.79)*bell((r.y-.26)*5.)*.92;
  col*=.39+.61*smoothstep(-.2,.45,n.y);
  col+=vec3(.92,.57,.28)*bell((P.y-.018)*43.)*heat;
  col+=vec3(1.,.33,.07)*heat*bell(6.*P.y);
 #else
  col=mix(col,rim,.29+.66*f);
  col+=vec3(.43,.82,.91)*pow(1.-a,4.);
  #ifndef SHEET
   col+=vec3(.5,.86,1.)*bell((a-.5)*12.)*.34;
  #endif
 #endif
 float fall=exp(-2.*dot(P.xz,P.xz));
 col+=vec3(1.,.43,.16)*(heat*.31+flash*1.08)*fall;
 col+=vec3(.71,.5,1.)*flash*(.27+.7*abs(r.x));
 gl_FragColor=vec4(finish(col),1.);
}`

const backdrop = `
void main(){
 vec3 dir=normalize(P-cameraPosition);
 vec3 p=cameraPosition-dir*(cameraPosition.z/dir.z);
 float y=p.y+.011*sin(9.*p.x-46.*clock);
 float v=exp(-.36*dot(p.xy,p.xy));
 float wet=1.-smoothstep(-.06,.02,y);
 vec3 c=mix(vec3(.025,.048,.095),vec3(.01,.115,.169),wet);
 float u=p.x+p.y*.24+.18*sin(4.*p.x+clock*6.);
 float shaft=.5+.5*sin(10.*u+1.7*sin(7.*u));
 c+=vec3(.055,.35,.45)*wet*v*(.48+.4*shaft+.14*sin(21.*u));
 c+=vec3(.04,.24,.39)*bell(2.*(p.x+.82))*v;
 c+=vec3(.8,.48,.25)*bell(3.*(p.x-1.17))*v*.3;
 c+=vec3(.15,.47,.57)*bell(y*19.);
 c+=vec3(1.,.41,.12)*heat*bell(y*3.)*v;
 c+=vec3(.98,.48,.73)*flash*v*(.52+bell(1.8*p.x)*1.4);
 c+=vec3(1.97,.73,.37)*bell(3.5*(y-.16))*bell(p.x*2.8)*(heat*.55+flash*4.);
 c+=vec3(.41,.23,.57)*bell(p.x*1.8)*bell(y-.34)*heat;
 gl_FragColor=vec4(finish(c*(.57+.7*v)),1.);
}`

export function bubbles({ renderer, canvas, tr, tag, state = {} }) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(30, 1, 0.1, 44)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.minDistance = 4.1
  controls.maxDistance = 12
  controls.minAzimuthAngle = -0.62
  controls.maxAzimuthAngle = 0.62
  controls.minPolarAngle = 1.13
  controls.maxPolarAngle = 1.54
  let dirty = true,
    last = ''
  function reset() {
    controls.target.set(0, 0.06, 0)
    camera.position.set(0.23, 1.44, 8)
    controls.update()
    dirty = true
  }
  reset()
  if (state.bubbleEye) {
    camera.position.fromArray(state.bubbleEye)
    controls.update()
  }
  controls.addEventListener('change', () => (dirty = true))
  canvas.addEventListener('dblclick', reset)
  const uniforms = { cold: { value: 0 }, heat: { value: 0 }, flash: { value: 0 }, clock: { value: 0 } }
  function mat(kind) {
    return new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader: optics + (kind === 'SKY' ? backdrop : liquid),
      defines: { [kind]: 1, ETA: kind === 'GAS' ? '1.333' : '0.7502' },
      side: kind === 'SHEET' ? T.DoubleSide : T.FrontSide,
    })
  }
  const bg = new T.Mesh(new T.PlaneGeometry(80, 80), mat('SKY'))
  bg.position.z = -10
  const bead = new T.Mesh(new T.SphereGeometry(1, 56, 34), mat('METAL'))
  scene.add(bg, bead)
  const rng = seed(19083)
  const m = new T.Matrix4()
  const sphere = new T.SphereGeometry(1, 24, 16)
  function batch(kind, count) {
    const o = new T.InstancedMesh(sphere, mat(kind), count)
    o.instanceMatrix.setUsage(T.DynamicDrawUsage)
    o.frustumCulled = false
    scene.add(o)
    return o
  }
  const gas = batch('GAS', 280),
    spray = batch('DROP', 430)
  function add(mesh, x, y, z, r, e = 1) {
    if (r < 0.002) return
    mesh.setMatrixAt(mesh.count++, m.makeScale(r, r * e, r).setPosition(x, y, z))
  }
  const cover = new T.PlaneGeometry(8, 4, 220, 112).rotateX(-PI / 2).translate(0, 0, -1.02)
  const sheet = new T.Mesh(cover, mat('SHEET'))
  const surface = cover.attributes.position
  // Stretch the perimeter only, leaving the high-resolution central grid intact.
  const distance = new Float32Array(surface.count)
  for (let i = 0; i < surface.count; i++) {
    const x = surface.getX(i)
    surface.setX(i, x + Math.sign(x) * 3.8 * max(0, Math.abs(x) - 2.5) ** 3)
    distance[i] = Math.hypot(surface.getX(i), surface.getZ(i))
  }
  const ring = new T.PlaneGeometry(1, 1, 220, 18)
  const lip = new T.Mesh(ring, sheet.material)
  sheet.frustumCulled = lip.frustumCulled = false
  scene.add(sheet, lip)
  const pockets = Array.from({ length: 275 }, (_, i) => ({
    start: rng() ** 1.3 * 0.99,
    a: rng() * tau,
    r: 0.016 + 0.099 * rng() ** 3,
    d: 0.21 + 1.12 * rng() ** 1.35,
    speed: 0.12 + 0.25 * rng(),
    drift: (rng() - 0.5) * 2.18,
    spin: rng() * tau,
    pinned: i % 4 === 0,
  }))
  const drops = Array.from({ length: 340 }, (_, i) => ({
    a: rng() * tau,
    delay: rng() ** 1.6 * 0.084,
    d: 0.26 + rng() ** 0.78 * 1.72,
    r: 0.008 + 0.042 * rng() ** 4,
    life: 0.11 + 0.225 * rng(),
    skew: rng() * 0.42,
    impact: i < 53,
  }))
  const gasLabel = tag('bk-pocket'),
    waterLabel = tag('bk-splash')
  function label(el, text, p, w, h) {
    const a = p.project(camera)
    const x = (0.5 + 0.5 * a.x) * w,
      y = (0.5 - 0.5 * a.y) * h
    el.hidden = !text || x < 45 || x > w - 45 || y < 62 || y > h - 35
    if (!el.hidden) {
      el.style.left = x + 'px'
      el.style.top = y + 'px'
      el.textContent = text
    }
  }
  function draw(t, w, h, { low = true, hit = 0.12 } = {}) {
    const frame = [t, w, h, low, hit].join('/')
    if (frame === last && !dirty) return
    last = frame
    camera.aspect = w / h
    camera.fov = (360 / PI) * Math.atan(max(1.72, 1.49 / camera.aspect) / 8)
    camera.updateProjectionMatrix()
    controls.update()
    camera.updateMatrixWorld()
    const age = t - hit
    const burst = pulse(t, 0.445, 0.448, 0.453, 0.512)
    const heat = pulse(t, hit + 0.071, hit + 0.139, 0.426, 0.458)
    uniforms.flash.value = burst * (low ? 0.28 : 0.85)
    uniforms.clock.value = t
    uniforms.cold.value = 1 - s(age, 0, 0.086)
    uniforms.heat.value = heat * (low ? 0.62 : 1)
    const fade = 1 - s(t, 0.416, 0.468)
    const x0 = 0.12 * sin(24 * age) * s(age, 0, 0.06)
    bead.visible = fade > 0.002
    bead.position.set(
      x0,
      0.126 +
        0.127 * (1 - s(age, 0, 0.044)) +
        0.85 * (1 - min(1, t / hit) ** 2) +
        0.036 * cos(age * 98) * s(age, 0, 0.08),
      0,
    )
    bead.scale.set(0.316, 0.233, 0.262).multiplyScalar(fade)
    bead.rotation.set(3 * t, 4 * t, 0.25 * sin(23 * t))
    spray.count = gas.count = 0
    const kick = pulse(age, 0, 0.03, 0.045, 0.12)
    const wave = pulse(t, 0.431, 0.479, 0.513, 0.644)
    const strength = wave + kick * 0.26
    const radius = 0.25 + 0.57 * s(t, 0.428, 0.64) + 0.19 * kick
    // Small return ripples inherit the landing time and location of selected drops.
    const returns = []
    for (const e of drops) {
      if (e.impact || e.r < 0.048) continue
      const age = t - 0.443 - e.delay - e.life
      if (age > 0 && age < 0.131) returns.push({ x: (0.26 + e.d) * cos(e.a), z: (0.26 + e.d) * sin(e.a), age })
    }
    const ripple = (d, shift) => sin(15 * (d - shift)) * exp(-6 * (d - shift) ** 2)
    const kickGain = 0.043 * pulse(age, 0, 0.06, 0.18, 0.35)
    const waveGain = 0.115 * pulse(t, 0.431, 0.52, 0.67, 0.97)
    const tailGain = 0.053 * pulse(t, 0.61, 0.69, 0.79, 0.99)
    for (let i = 0; i < surface.count; i++) {
      const x = surface.getX(i),
        z = surface.getZ(i)
      const d = distance[i]
      const wake = kickGain * ripple(d, 7 * age) + waveGain * ripple(d, (t - 0.431) * 6)
      const tail = tailGain * ripple(d, (t - 0.61) * 4)
      const valley = -0.183 * strength * exp(-d * d * 3)
      const cap =
        0.003 * sin(x * 9 + z * 8 + t * 43) * cos(x * 14 - z * 6 - t * 23) + 0.004 * cos(x * 4 + z * 7 + t * 15)
      let returning = 0
      for (const r of returns) {
        const q = (x - r.x) ** 2 + (z - r.z) ** 2
        if (q > 0.49) continue
        const offset = Math.sqrt(q) - 3.85 * r.age
        returning +=
          0.052 * sin(26 * offset) * exp(-58 * offset * offset) * pulse(r.age, 0, 0.018, 0.049, 0.131)
      }
      surface.setY(i, valley + wake + tail + cap + returning)
    }
    surface.needsUpdate = true
    cover.computeVertexNormals()
    lip.visible = strength > 0.001
    if (lip.visible) {
      for (let i = 0; i <= 220; i++) {
        const a = (tau * i) / 220
        const lobe = 0.5 + 0.5 * cos(13 * a + 1.3 * sin(3 * a) + 0.79 * cos(5 * a))
        const tip = 0.52 + 0.147 * sin(5 * a) + 0.084 * cos(7 * a) + 0.48 * lobe ** 2 + 0.128 * cos(3 * a)
        for (let j = 0; j <= 18; j++) {
          const f = j / 18
          const d =
            radius +
            strength *
              (0.19 * f * f +
                0.054 * sin(4 * f + 7 * a) +
                0.115 * lobe * f ** 5 +
                0.013 * sin(11 * f + 27 * a) +
                0.014 * sin(5 * f + 18 * a + 47 * t))
          const y =
            -0.2 * (1 - f) +
            strength *
              (tip * f ** 2 + 0.134 * f + 0.043 * sin(48 * a + f * 9) * f + 0.026 * sin(31 * a + f * 15) * f)
          ring.attributes.position.setXYZ(j * 221 + i, d * cos(a), y, d * sin(a))
          if (j === 18 && i % 3 === 0 && lobe > 0.6)
            add(spray, d * cos(a), y, d * sin(a), strength * (0.021 + 0.018 * lobe))
        }
      }
      ring.attributes.position.needsUpdate = true
      ring.computeVertexNormals()
    }
    for (const b of pockets) {
      const a = hit + (0.471 - hit) * b.start
      const u = (t - a) / b.speed
      if (u <= 0 || u >= 1) continue
      const f = s(u, 0, 0.32)
      const x = b.drift * (0.15 + 0.83 * f) + 0.12 * sin(b.spin + 5 * u)
      const depth = b.pinned ? 0.118 : b.d
      const y = -0.079 - depth * (0.12 + 0.88 * f) * (1 - u * u) + 0.018 * sin(b.a + 9 * u)
      const r = b.r * s(u, 0, 0.13) * (1 - s(u, 0.94, 1))
      add(gas, x, y, 0.72 * cos(b.a) + 0.08 * sin(7 * u), r, 1 + 0.18 * cos(b.a + 13 * u))
    }
    for (const e of drops) {
      const k = e.impact ? 0.35 : 1
      const u = (t - (e.impact ? hit : 0.443) - e.delay * k) / (e.life * k)
      if (u <= 0 || u >= 1) continue
      const d = (0.26 + e.d * u) * k
      const h0 = e.impact ? 0.08 : 0.12
      const y = (h0 * (1 - u) + 4 * u * (1 - u) * (e.life ** 2 * 13.6 + e.skew)) * k
      const r = e.r * k * s(u, 0, 0.08) * (1 - s(u, 0.975, 1))
      add(spray, d * cos(e.a), y, d * sin(e.a), r, 1 + 0.58 * (1 - u) ** 4)
    }
    for (const mesh of [gas, spray]) mesh.instanceMatrix.needsUpdate = true
    label(gasLabel, gas.count > 4 && age > 0.017 ? tr('气泡', 'Bubbles') : '', v(0.06, -1.4, 0.04), w, h)
    label(
      waterLabel,
      wave > 0.14
        ? tr('水冠', 'Crown')
        : t > 0.56 && spray.count
          ? tr('水滴', 'Drops')
          : fade > 0.08
            ? 'K'
            : '',
      v(0, wave > 0.14 ? 0.47 + 0.89 * wave : t > 0.56 ? 0.94 : bead.position.y + 0.42, 0),
      w,
      h,
    )
    renderer.render(scene, camera)
    dirty = false
  }
  return {
    draw,
    reset,
    dispose() {
      state.bubbleEye = camera.position.toArray()
      controls.dispose()
      canvas.removeEventListener('dblclick', reset)
      for (const m of [gas, spray, bg, bead, sheet, lip]) {
        m.dispose?.()
        if (m !== spray) m.geometry.dispose()
        if (m !== lip) m.material.dispose()
      }
      gasLabel.remove()
      waterLabel.remove()
    },
  }
}
