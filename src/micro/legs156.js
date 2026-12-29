import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { lights } from './radiance152-field.js'
import {
  legCount as N,
  arm,
  length,
  flightSteps,
  legPositions,
  legDirections,
  clearLegs,
} from './legs156-model.js'
import { generatorSample, module156 } from './generator156-model.js'

const { min, max, abs, sin, cos, PI, hypot } = Math
const V = (...a) => new T.Vector3(...a)
const add = (scene, o, x = 0, y = 0, z = 0) => {
  o.position.set(x, y, z)
  o.frustumCulled = false
  scene.add(o)
  return o
}
const field = (v) => ({ value: v })
const soft = { depthWrite: false, transparent: true }
const glow = { ...soft, blending: T.AdditiveBlending }
const peakPower = (module156.maxDelta * module156.alpha) ** 2 / (4 * module156.r)
const eBlue = new T.Color(0.029, 0.598, 1),
  hOrange = new T.Color(1, 0.43, 0.024),
  currentColor = new T.Color(0.12, 1, 0.73),
  hot = new T.Color(1, 0.223, 0.037),
  cold = new T.Color(0.066, 0.38, 1)
const view = `varying vec3 p,n,v;
 void main(){
 p=position;
 n=normalMatrix*normal;
 vec4 q=modelViewMatrix*vec4(position,1.);
 v=-q.xyz;
 gl_Position=projectionMatrix*q;
 }`
const sky = `varying vec2 p;uniform vec2 aa,bb;uniform float a,b;
float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1085,.1113,.0953));q+=dot(q,q.yzx+32.73);return fract((q.x+q.y)*q.z);}
vec3 halo(vec2 v,float t){
 vec2 u=v*vec2(1.,1.72);
 vec3 c=mix(vec3(.029,.161,.388),vec3(.51,.086,.021),t);
 return c*(.58*exp(-2.8*dot(u,u))+.31*exp(-abs(u.y)*13.-abs(v.x)*1.8));
}
void main(){
 vec3 c=vec3(.008,.018,.043)+vec3(.019,.055,.09)*exp(-1.55*dot(p,p));
 c+=halo(p-aa,a)+halo(p-bb,b);
 c+=vec3(.0085,.026,.065)*exp(-23.*abs(.92*p.x+.31*p.y+.48));
 gl_FragColor=vec4(c+(hash(gl_FragCoord.xy)-.5)*.013,1.);
}`
const thermal = `vec3 thermal(float t){ return mix(vec3(.08,.46,1.),vec3(1.,.325,.014),smoothstep(.07,.87,t))+
 vec3(.08,.072,.044)*sin(3.14159265*t); }`
const electrode = `varying vec3 p,n,v;
uniform float heat,halfX;
${thermal}
void main(){
 vec3 N=normalize(n),V=normalize(v);
 vec3 R=reflect(-V,N);
 vec3 tint=thermal(heat);
 float fres=pow(1.-max(dot(N,V),0.),3.);
 float stripe=sin(p.x*210.+2.*sin(p.z*38.));
 float bands=pow(.5+.5*sin(R.y*19.+R.x*3.),4.);
 float box=pow(max(0.,dot(R,normalize(vec3(-.26,.74,.71)))),13.);
 float rim=exp(-100.*abs(abs(p.y)-.053));
 float ring=exp(-abs(abs(p.x)-halfX+.048)*95.);
 float seam=smoothstep(.82,.94,cos(p.x*97.))*smoothstep(.024,.051,p.y);
 vec3 metal=vec3(.133,.162,.217)*(1.+.14*stripe+.75*N.y);
 metal+=vec3(.66,.77,.9)*(.4*bands+.78*box+.29*fres-.06*seam);
 metal+=tint*(.49+.56*rim+.38*ring+.2*bands);
 metal+=vec3(1.,.93,.71)*pow(max(0.,R.y-.025),9.);
 metal*=mix(vec3(.88,.99,1.),vec3(1.,.88,.49),smoothstep(.14,.77,heat));
 gl_FragColor=vec4(metal,1.);
}`
const chamber = `varying vec3 p,n,v;
uniform float signLeg,a,b,fade;
${thermal}
float line(float u){ float w=max(fwidth(u),.018);return (1.-smoothstep(.0,w,abs(fract(u+.5)-.5)))*clamp(.12/w,0.,1.); }
void main(){
 vec3 N=normalize(n);
 float fres=pow(1.-abs(dot(N,normalize(v))),2.5);
 float y=p.y/.84;
 float pin=smoothstep(.22,.34,abs(p.x));
 float lines=line(y*7.)*.024+line(y*35.)*.035*pin;
 float band=exp(-(.84-abs(p.y))*22.);
 float side=exp(-abs(abs(p.x)-.355)*54.);
 vec3 c=mix(vec3(.043,.544,1.),vec3(1.,.495,.043),.5+.5*signLeg);
 vec3 hue=thermal(mix(b,a,y*.5+.5));
 vec3 pat=c*(.026+lines+fres*.22+side*.081);
 pat+=hue*(.36*band+.12*pow(abs(y),3.5));
 gl_FragColor=vec4(pat*fade,1.);
}`

function apparatus(scene, u) {
  const skyMesh = add(
    scene,
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms: u,
        depthTest: false,
        depthWrite: false,
        vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=vec4(p,.999,1.);}',
        fragmentShader: sky,
      }),
    ),
  )
  skyMesh.renderOrder = -100
  const bar = (x, y, w, heat) => {
    const metal = new T.ShaderMaterial({
      uniforms: { halfX: field(w / 2), heat },
      vertexShader: view,
      fragmentShader: electrode,
    })
    add(scene, new T.Mesh(new RoundedBoxGeometry(w, 0.152, 0.666, 3, 0.024), metal), x, y)
  }
  bar(0, 0.91, 2.148, u.a)
  for (const sign of [-1, 1]) {
    const x = sign * arm
    bar(x, -0.91, 0.853, u.b)
    const g = new RoundedBoxGeometry(0.78, 1.68, 0.612, 2, 0.038)
    const m = new T.ShaderMaterial({
      uniforms: { ...u, signLeg: field(sign) },
      vertexShader: view,
      fragmentShader: chamber,
      ...glow,
    })
    const shell = add(scene, new T.Mesh(g, m), x)
    shell.renderOrder = 1
    const border = new T.BoxGeometry(0.752, 1.66, 0.58)
    add(
      scene,
      new T.LineSegments(
        new T.EdgesGeometry(border),
        new T.LineBasicMaterial({ ...glow, color: sign < 0 ? 0x5bc6ff : 0xffb458, opacity: 0.36 }),
      ),
      x,
    )
    border.dispose()
  }
  // Cue grain layers without assigning fictitious atomic positions.
  const pins = [],
    segments = []
  for (const sign of [-1, 1])
    for (let l = 0; l < 12; l++) {
      const row = []
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 4; i++) {
          const p = V(
            sign * arm + (i - 1.5) * 0.208 + (((l + j) % 2) - 0.5) * 0.057,
            (l - 5.5) * 0.134,
            (j - 1.5) * 0.163,
          )
          if (i) segments.push(row.at(-1), p)
          if (j) segments.push(row.at(-4), p)
          row.push(p)
          pins.push(p)
        }
    }
  const scaffold = add(
    scene,
    new T.LineSegments(
      new T.BufferGeometry().setFromPoints(segments),
      new T.LineBasicMaterial({ ...glow, color: 0xb5ddeb, opacity: 0.062 }),
    ),
  )
  scaffold.renderOrder = 0
  const pt = V(),
    col = new T.Color()
  return (f, camera, fx) => {
    const heat = (t) => max(0, min(1, (t - 20) / 140))
    u.a.value = heat(f.ta)
    u.b.value = heat(f.tb)
    u.fade.value = f.mode === 'trace' ? 0.65 : 1
    for (const [side, q, h] of [
      [1, u.aa, u.a.value],
      [-1, u.bb, u.b.value],
    ]) {
      pt.set(0, side * 0.95, 0).project(camera)
      q.value.set(pt.x, pt.y)
      col.copy(cold).lerp(hot, h)
      for (const sign of [-1, 1]) {
        pt.set(sign * arm, side * 0.835, 0.27)
        fx.point(pt, col, 0.225, 0.4, 0, 0.714)
        pt.set(sign * arm, side * 0.83, 0.32)
        fx.point(pt, col, 0.027, 0.92, 0, 0.65)
        pt.set(sign * 0.98, side * 0.94, 0.34)
        fx.point(pt, col, 0.31, 0.38, 1)
      }
    }
    for (let j = 0; j < pins.length; j++) {
      const p = pins[j],
        h = u.b.value + (u.a.value - u.b.value) * (0.5 + p.y / 1.68)
      const phase = j * 53.74 + f.t * (149 + 4 * (j % 13)),
        gain = (0.292 + 0.215 * h) * u.fade.value
      pt.set(sin(phase), cos(phase * 0.91), sin(phase * 1.117))
        .multiplyScalar(0.003 + 0.008 * h)
        .add(p)
      col.copy(cold).lerp(hot, h)
      fx.point(pt, col, 0.016 + 0.004 * sin(phase), gain, 0)
    }
  }
}

// Instanced, camera-facing glyphs keep charges legible at every orientation.
function particles(scene) {
  const geometry = new T.InstancedBufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  geometry.setIndex([0, 1, 2, 2, 3, 0])
  const centre = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3)
  const kin = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4)
  geometry.setAttribute('centerAt', centre)
  geometry.setAttribute('kin', kin)
  geometry.instanceCount = N
  const mesh = add(
    scene,
    new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        ...soft,
        vertexShader: `attribute vec3 centerAt;attribute vec4 kin;
 varying vec2 p; varying vec4 k;
 void main(){
  p=position.xy;
  vec4 v=modelViewMatrix*vec4(centerAt,1.);
  v.xy+=kin.w*p;
  gl_Position=projectionMatrix*v;
  k=kin;
 }`,
        fragmentShader: `varying vec2 p;varying vec4 k;
 void main(){
  float h=k.x,gain=k.y,tr=k.z;
  float d=length(p),w=max(.035,fwidth(d)*.61);
  float rim=1.-smoothstep(.069,.14+w,abs(d-.74));
  float disk=1.-smoothstep(.72-w,.82+w,d);
  float slash=max(abs(p.x)-.246,abs(p.y)-.079);
  float plus=mix(1.,max(abs(p.y)-.246,abs(p.x)-.079),h);
  float mark=1.-smoothstep(-.084,.07,min(slash,plus));
  vec3 c=mix(vec3(.023,.722,1.),vec3(1.,.555,.034),h);
  vec3 electron=c*(.84+.2*p.y)+vec3(.11,.16,.18);
  vec3 hole=vec3(.194,.069,.009);
  vec3 body=mix(electron,hole,h);
  body=mix(body,mix(vec3(.01,.04,.12),vec3(1.,.93,.68),h),mark);
  vec2 b=p-vec2(-.24,.41);
  body+=(vec3(1.)*exp(-28.*dot(b,b))*.62)+(c+.73)*rim+.32*tr;
  gl_FragColor=vec4(body,max(disk,.49*rim)*gain);
 }`,
      }),
    ),
  )
  mesh.renderOrder = 7
  const size = (N * 10 + 74) * 2
  const positions = new T.BufferAttribute(new Float32Array(size * 3), 3),
    colors = new T.BufferAttribute(new Float32Array(size * 3), 3)
  const traces = add(
    scene,
    new T.LineSegments(
      new T.BufferGeometry().setAttribute('position', positions).setAttribute('color', colors),
      new T.ShaderMaterial({
        ...glow,
        vertexColors: true,
        vertexShader:
          'varying vec3 c;void main(){c=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}',
      }),
    ),
  )
  traces.renderOrder = 2
  const destination = V(),
    focus = V(),
    ages = Array.from({ length: 73 }, () => new Float32Array(3 * N)),
    shift = new Float32Array(N)
  const points = ages[0]
  function draw(f, fx, w) {
    const tracing = f.mode === 'trace'
    const n = min(tracing ? 72 : 10, Math.ceil(f.t * flightSteps))
    legPositions(f, points, shift)

    for (let j = 1; j <= n; j++) {
      const t = max(0, f.t - j / flightSteps)
      legPositions(generatorSample({ a: f.a, b: f.b, seed: f.seed, load: f.load, t }), ages[j], shift)
    }
    let ix = 0
    for (let i = 0; i < N; i++) {
      const main = tracing && i === f.selected,
        hole = i >= N / 2,
        c = hole ? hOrange : eBlue,
        k = i * 3
      const p = destination.fromArray(points, k)
      const back = min(1, max(0, p.z / 0.51 + 0.5))
      const gain = main ? 1 : tracing ? 0.124 : f.mode === 'balance' ? 0.31 + 0.2 * back : 0.58 + 0.41 * back
      const r = (main ? 0.082 : 0.032 + 0.012 * back) * (w < 300 ? 1.23 : 1)
      centre.setXYZ(i, p.x, p.y, p.z)
      kin.setXYZW(i, hole ? 1 : 0, gain, main ? 1 : 0, r)
      fx.point(p, c, r * 3.9, gain * 0.455)
      fx.point(p, c, r * 1.57, gain * 0.44, 2)
      if (main) {
        focus.copy(p)
        fx.point(p, c, 0.32, 0.88, 2)
        fx.point(p, c, 0.14, 0.92, 2)
      }
      const len = min(n, main ? 72 : f.mode === 'balance' ? 4 : 10)
      for (let j = 0; j < len; j++) {
        const a = ages[j],
          b = ages[j + 1]
        if (abs(a[k + 1] - b[k + 1]) > 0.5 * length) break
        const val = gain * (1 - j / len)
        for (const arr of [a, b]) {
          positions.setXYZ(ix, arr[k], arr[k + 1], arr[k + 2])
          const g = val * (main ? 1.28 : 0.64)
          colors.setXYZ(ix++, c.r * g, c.g * g, c.b * g)
        }
        if (main) fx.point(p.fromArray(b, k), c, 0.049, val * 0.87, 1)
      }
    }
    centre.needsUpdate = kin.needsUpdate = positions.needsUpdate = colors.needsUpdate = true
    traces.geometry.setDrawRange(0, ix)
    return { focus }
  }
  return { draw, points }
}

function wire(scene, points, color, radius = 0.014) {
  const path = new T.CurvePath()
  for (let j = 1; j < points.length; j++) path.add(new T.LineCurve3(points[j - 1], points[j]))
  return add(
    scene,
    new T.Mesh(
      new T.TubeGeometry(path, points.length * 8, radius, 8, false),
      new T.MeshBasicMaterial({ color }),
    ),
  )
}
function circuit(scene) {
  for (const sign of [-1, 1])
    wire(
      scene,
      [V(sign * arm, -0.96, 0), V(sign * arm, -1.13, 0), V(sign * 0.609, -1.173, 0), V(sign * 0.33, -1.173, 0)],
      0x8dabc8,
    )
  const bridge = wire(scene, [V(-0.33, -1.173, 0), V(0.33, -1.173, 0)], 0x9dd9e2)
  const open = wire(scene, [V(-0.33, -1.173, 0), V(0.066, -1.055, 0)], 0xbbc7dc)
  const load = wire(
    scene,
    Array.from({ length: 11 }, (_, j) =>
      V((j - 5) * 0.066, -1.173 + (j > 0 && j < 10 ? (j % 2 ? 0.051 : -0.051) : 0), 0),
    ),
    0xffce91,
    0.018,
  )
  const base = new T.Color(0x95a9ba),
    peak = new T.Color(0xffbd63)
  for (const sign of [-1, 1])
    add(
      scene,
      new T.Mesh(new T.SphereGeometry(0.033, 12, 8), new T.MeshBasicMaterial({ color: 0xb9dcee })),
      sign * 0.33,
      -1.173,
    )
  const p = V()
  return (f, fx) => {
    const short = f.load === 0
    bridge.visible = short
    open.visible = f.open
    load.visible = !f.open && !short
    const glow = min(1, Math.sqrt(f.power / peakPower))
    load.material.color.copy(base).lerp(peak, glow)
    fx.point(p.set(0, -1.17, 0), hot, 0.143, glow * 0.94, 0, 0.57)
    if (!f.net) return
    // These green pulses encode conventional current, not holes in metal.
    for (let i = 0; i < 14; i++) {
      const phase = (i / 14 + f.integral * 4) % 1
      const x = (((phase + 1) % 1) - 0.5) * 1.29
      const g = (0.37 + 0.62 * abs(f.net)) * (0.8 - 0.41 * cos(phase * PI * 2))
      fx.point(p.set(x, 0.912, 0.35), currentColor, 0.037, g, 1)
      const t = -x / 0.066 + 5
      const s =
        abs(x) >= 0.33 || short ? 0 : 0.051 * (1 - 2 * abs(((t + 20) % 2) - 1)) + 0.051 * max(0, abs(t - 5) - 4)
      fx.point(p.set(-x, -1.173 + s, 0.023), currentColor, 0.052, g, 1)
    }
  }
}
function arrow(scene, x, z, color, maxLength = 0.98) {
  const group = add(scene, new T.Group(), x, 0, z)
  const mat = new T.MeshBasicMaterial({ color, transparent: true, depthTest: false, depthWrite: false })
  const shaft = new T.Mesh(new T.CylinderGeometry(0.009, 0.009, 1, 10), mat)
  const tip = new T.Mesh(new T.ConeGeometry(0.049, 0.105, 14), mat)
  shaft.renderOrder = tip.renderOrder = 9
  group.add(shaft, tip)
  return (value) => {
    group.visible = abs(value) > 1e-9
    const h = maxLength * abs(value)
    const k = min(1, h / 0.105)
    shaft.scale.y = max(0.002, h - 0.086 * k)
    shaft.position.y = -0.046 * k
    tip.position.y = h * 0.5 - 0.053 * k
    tip.scale.set(k, k, k)
    group.rotation.z = value > 0 ? PI : 0
  }
}
const gold = '#ffd287',
  blue = '#7ae2ff',
  mint = '#83ffe2',
  orange = '#ffae72',
  purple = '#daaeff'
function directions(scene, tag, tr) {
  const refs = []
  function label(size = 11) {
    const el = tag('legs156-label')
    refs.push(el)
    Object.assign(el.style, {
      padding: '2px 5px',
      fontSize: size + 'px',
      lineHeight: '1.22',
      borderRadius: '5px',
      letterSpacing: '.01em',
      borderColor: '#c9dffa29',
    })
    return el
  }
  const projected = V()
  function show(el, c, w, h, p, text, color, dy = 0, dx = 0) {
    const q = projected.copy(p).project(c)
    const x = (1 + q.x) * w * 0.5 + dx,
      y = (1 - q.y) * h * 0.5 + dy
    el.hidden = !text || q.z > 1 || x < 7 || x > w - 7 || y < 10 || y > h - 12
    if (el.hidden) return
    el.style.left = x + 'px'
    el.style.top = y + 'px'
    el.style.color = color
    el.textContent = text
  }
  const labels = [label(), label()],
    polarity = [label(14), label(14)]
  const title = label(),
    foot = label(),
    net = label(),
    tracker = label(),
    heat = label(),
    counter = label()
  const top = V(0, 1.03, 0)
  const cue = V()
  const left = arrow(scene, -1.184, 0.13, blue, 1.34),
    right = arrow(scene, 1.184, 0.13, gold, 1.34)
  const iL = arrow(scene, -0.132, 0.274, mint, 1.31),
    iR = arrow(scene, 0.132, 0.274, mint, 1.31)
  const contributions = [-arm, arm].map((x) => [
    arrow(scene, x - 0.105, 0.399, orange, 1.08),
    arrow(scene, x + 0.105, 0.399, purple, 1.08),
  ])
  return {
    draw(f, c, w, h, focus) {
      const values = legDirections(f)
      const balance = f.mode === 'balance',
        trace = f.mode === 'trace'
      const small = w < 330 || h < 340,
        tiny = w < 228 || h < 255
      left(trace ? 0 : values.n)
      right(trace ? 0 : values.p)
      iL(trace || balance ? 0 : values.nCurrent)
      iR(trace || balance ? 0 : values.pCurrent)
      show(net, c, w, h, cue.set(0, 0, 0.3), !trace && !balance && !small && f.net ? 'I' : '', mint)
      for (let j = 0; j < 2; j++) {
        const sign = j === 0 ? -1 : 1
        const polaritySign = sign * values.pPolarity
        const symbol = polaritySign > 0 ? '+' : polaritySign < 0 ? '−' : ''
        const [thermal, electrical] = contributions[j]
        thermal(balance ? values.thermal : 0)
        electrical(balance ? values.electric : 0)
        show(
          labels[j],
          c,
          w,
          h,
          cue.set(sign * arm, 0.701, 0.347),
          sign < 0
            ? small
              ? 'n · e⁻'
              : tr('n · 电子 e⁻', 'n · Electrons e⁻')
            : small
              ? 'p · h⁺'
              : tr('p · 空穴 h⁺', 'p · Holes h⁺'),
          sign < 0 ? blue : gold,
        )
        show(polarity[j], c, w, h, cue.set(sign * arm, -0.915, 0.335), symbol, polaritySign > 0 ? gold : blue)
      }
      const up = V(0, 1.01, 0).project(c)
      const marginTop = (1 - up.y) * h * 0.5
      const down = V(0, -1.19, 0).project(c)
      const marginBottom = (1 + down.y) * h * 0.5
      const warm = f.ta > f.tb,
        flat = f.delta === 0
      const a = flat ? '#dce6f1' : warm ? orange : blue,
        b = flat ? a : warm ? blue : orange
      const topKey = 'A  ' + f.ta.toFixed(0) + ' °C'
      const baseKey = 'B  ' + f.tb.toFixed(0) + ' °C'
      const key = f.open
        ? tr('开路', 'Open')
        : f.load === 0
          ? tr('短路', 'Short')
          : f.current > 0
            ? '⟵ I'
            : f.current < 0
              ? 'I ⟶'
              : 'I = 0'
      show(title, c, w, h, top, marginTop > 67 && !balance && !small ? topKey : '', a, -11)
      show(
        foot,
        c,
        w,
        h,
        cue.set(0, -1.21, 0),
        marginBottom > 61 && !balance ? baseKey + '   ·   ' + key : '',
        b,
        12,
      )
      heat.hidden = counter.hidden = tracker.hidden = true
      if (balance) {
        const compact = small || marginBottom < 65
        const y = compact ? -0.546 : -1.23
        const offset = compact ? 0 : 15
        const place = compact ? 0.638 : 0.49
        show(heat, c, w, h, cue.set(-place, y, 0.338), tr('热扩散', 'Thermal'), orange, offset)
        show(counter, c, w, h, cue.set(place, y, 0.338), tr('反向漂移', 'Counter'), purple, offset)
      } else if (trace) {
        const p = V().copy(focus).project(c)
        const glyph = f.selected < N / 2 ? 'e⁻' : 'h⁺'
        const canFit = abs(p.x) < 0.87 && p.z <= 1 && abs(p.y) < 0.79
        if (canFit && !tiny)
          show(
            tracker,
            c,
            w,
            h,
            focus,
            glyph + ' #' + (f.selected + 1),
            f.selected < N / 2 ? blue : gold,
            p.y > 0.28 ? 28 : p.y < -0.28 ? -28 : 12,
            (p.x < 0 ? 1 : -1) * 47,
          )
      }
    },
    dispose() {
      for (const el of refs) el.remove()
    },
  }
}

export function legs156({ renderer, canvas, state = {}, tr, tag, onPick }) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(35, 1, 0.02, 21),
    controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.minDistance = 2.26
  controls.maxDistance = 11
  controls.minPolarAngle = 0.83
  controls.maxPolarAngle = 2.19
  controls.minAzimuthAngle = -1.03
  controls.maxAzimuthAngle = 1.03
  let dirty = true,
    prior,
    lastW,
    lastH
  const reset = () => {
    controls.target.set(0, -0.097, 0)
    camera.position.set(0.978, 0.915, 6.028)
    controls.update()
    dirty = true
  }
  reset()
  if (state.legsEye) camera.position.fromArray(state.legsEye)
  controls.update()
  controls.addEventListener('change', () => (dirty = true))
  const u = {
    a: field(0.5),
    b: field(0.5),
    fade: field(1),
    aa: field(new T.Vector2()),
    bb: field(new T.Vector2()),
  }
  const apparatusDraw = apparatus(scene, u),
    rays = particles(scene),
    indicators = directions(scene, tag, tr),
    connections = circuit(scene),
    fx = lights(scene, 1000)
  const abort = new AbortController(),
    events = { capture: true, signal: abort.signal }
  let down
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      down = e.isPrimary && e.button === 0 ? e : null
    },
    events,
  )
  canvas.addEventListener(
    'pointercancel',
    () => {
      down = null
    },
    events,
  )
  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (
        !down ||
        down.pointerId !== e.pointerId ||
        !prior ||
        hypot(down.clientX - e.clientX, down.clientY - e.clientY) > 5
      )
        return
      down = null
      const rect = canvas.getBoundingClientRect()
      let best = e.pointerType === 'touch' ? 18 : 12,
        selected = -1
      const p = V()
      for (let i = 0; i < N; i++) {
        p.fromArray(rays.points, 3 * i).project(camera)
        const dx = rect.left + rect.width * 0.5 * (1 + p.x) - e.clientX,
          dy = rect.top + rect.height * 0.5 * (1 - p.y) - e.clientY
        const d = hypot(dx, dy)
        if (d < best && p.z < 1) {
          best = d
          selected = i
        }
      }
      if (selected >= 0) onPick?.(selected)
    },
    events,
  )
  return {
    draw(f, w, h) {
      if (!w || !h || (!dirty && prior === f && lastW === w && lastH === h)) return
      dirty = false
      prior = f
      lastW = w
      lastH = h
      camera.aspect = w / h
      camera.fov = (360 / PI) * Math.atan(max(1.74, 1.439 / camera.aspect) / 6.2)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      fx.begin()
      apparatusDraw(f, camera, fx)
      connections(f, fx)
      const { focus } = rays.draw(f, fx, w)
      indicators.draw(f, camera, w, h, focus)
      fx.end()
      renderer.render(scene, camera)
    },
    reset,
    dispose() {
      state.legsEye = camera.position.toArray()
      abort.abort()
      indicators.dispose()
      controls.dispose()
      clearLegs()
      scene.traverse((o) => {
        o.geometry?.dispose()
        o.material?.dispose()
      })
    },
  }
}
