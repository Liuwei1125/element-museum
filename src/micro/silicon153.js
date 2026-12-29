import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { points, bonds, siStep, initialSi, siBuffer, siFrame, tetraCentre } from './silicon153-model.js'

const { min, max, PI } = Math
const v = (...xyz) => new T.Vector3(...xyz)
const n = points.length
const thermalID = (i) => (i + initialSi) % n
const visitorID = (i) => (i + n - initialSi) % n
const physical = new T.Color('#defff9')
const colours = {
  ice: new T.Color('#88c9ff'),
  heat: new T.Color('#ff8a2a'),
  rim: new T.Color('#fff19d'),
  pick: new T.Color('#67ffe6'),
}
// Render highlights at the apparent surface, without tracking the viewing
// direction on the CPU. Colour accents belong to the model, not Si atoms.
function atoms(scene) {
  const material = new T.ShaderMaterial({
    vertexShader: `varying vec3 hue,n,e;
 void main(){
 vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
 e=-p.xyz;n=normalMatrix*mat3(instanceMatrix)*normal;
 hue=instanceColor;
 gl_Position=projectionMatrix*p;
 }`,
    fragmentShader: `varying vec3 hue,n,e;
 float light(vec3 r,vec3 key,float sharp){
 return pow(max(0.,dot(r,normalize(key))),sharp);
 }
 void main(){
 vec3 N=normalize(n),V=normalize(e),R=reflect(-V,N);
 float rim=pow(1.-abs(dot(N,V)),2.);
 float warm=smoothstep(.1,.9,hue.r-hue.b);
 float key=light(R,vec3(-.57,.89,.56),24.);
 float strip=pow(max(0.,1.-abs(R.x-.52+.27*R.y)),28.)*smoothstep(-.16,.7,R.y);
 float back=light(R,vec3(-.56,.54,-.77),9.);
 float underside=light(R,vec3(.28,-1.,-.35),6.);
 float body=.104+.25*max(0.,dot(N,normalize(vec3(.4,.52,1.))));
 float horizon=smoothstep(-.62,-.54,R.y)-smoothstep(-.3,.0,R.y);
 vec3 colour=hue*(body+warm*(.35+.61*rim)+.27*horizon+2.35*rim+.97*back)
 +vec3(.91,.966,1.)*(.94*key+.62*strip+.072*rim+.57*back)
 +vec3(1.,.53,.19)*(.5*underside+.16*warm);
 float depth=smoothstep(8.3,10.6,length(e));
 gl_FragColor=vec4(mix(colour,colour*.39+.008,depth),1.);
 #include <colorspace_fragment>
 }`,
  })
  const mesh = new T.InstancedMesh(new T.SphereGeometry(1, 20, 14), material, n)
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  return mesh
}
function fog(scene) {
  const u = { p: { value: 0 }, eye: { value: new T.Vector2() }, aspect: { value: 1 } }
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: u,
      depthWrite: false,
      depthTest: false,
      vertexShader: `varying vec2 q;void main(){q=position.xy;gl_Position=vec4(q,.999,1.);}`,
      fragmentShader: `varying vec2 q;uniform float p,aspect;uniform vec2 eye;
 float hash(vec2 c){vec3 a=fract(vec3(c.xyx)*.1031); a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float noise(vec2 c){vec2 x=floor(c),f=fract(c);f=f*f*(3.-2.*f);return mix(mix(hash(x),hash(x+vec2(1.,0.)),f.x),mix(hash(x+vec2(0.,1.)),hash(x+1.),f.x),f.y);}
 void main(){
 vec2 a=q*vec2(aspect,1.);
 float intensity=exp(-1.86*dot(a,a));
 float h=dot(a,eye)-p;
 float g=noise(a*3.7)+.6*noise(a*8.6)+.4*noise(a*18.3)+.22*noise(a*44.);
 float band=exp(-10.*abs(h+.07*(g-1.)));
 vec3 cold=vec3(.015,.085,.219), hot=vec3(.24,.047,.011);
 vec3 rgb=vec3(.0018,.0031,.009)
 +mix(hot,cold,smoothstep(-.21,.16,h))*(.22+.57*g)*intensity
 +vec3(.37,.21,.12)*band*intensity;
 gl_FragColor=vec4(rgb,1.);
 #include <colorspace_fragment>
 }`,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -20
  scene.add(sky)
  return u
}
function mist(scene) {
  const count = n + 40
  const geo = new T.BufferGeometry()
  for (const [name, size] of [
    ['position', 3],
    ['color', 3],
    ['spread', 1],
  ])
    geo.setAttribute(
      name,
      new T.BufferAttribute(new Float32Array(count * size), size).setUsage(T.DynamicDrawUsage),
    )
  const shimmer = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms: { pixel: { value: 1 } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexColors: true,
      vertexShader: `attribute float spread;uniform float pixel;varying vec3 hue;
  void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=spread*pixel/(-p.z);hue=color;}`,
      fragmentShader: `varying vec3 hue;void main(){vec2 a=(gl_PointCoord-.5)*2.;float r=dot(a,a);
  gl_FragColor=vec4(hue,exp(-4.*r)*(1.-smoothstep(.73,1.,r)));}`,
    }),
  )
  shimmer.frustumCulled = false
  shimmer.renderOrder = 3
  scene.add(shimmer)
  let last = 0
  const a = geo.attributes
  return {
    point(p, hue, r, glow) {
      a.position.setXYZ(last, p.x, p.y, p.z)
      a.color.setXYZ(last, hue.r * glow, hue.g * glow, hue.b * glow)
      a.spread.setX(last++, r)
    },
    commit(pixel) {
      shimmer.material.uniforms.pixel.value = pixel
      for (const attr of Object.values(a)) attr.needsUpdate = true
      geo.setDrawRange(0, last)
      last = 0
    },
  }
}
function sticks(scene, capacity, basic = false) {
  const material = basic
    ? new T.MeshBasicMaterial({ color: 0xffffff })
    : new T.MeshStandardMaterial({ metalness: 0.67, roughness: 0.22 })
  const mesh = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 10), material, capacity)
  mesh.frustumCulled = false
  scene.add(mesh)
  const up = v(0, 1, 0),
    tmp = v(),
    pen = new T.Object3D()
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return {
    reset() {
      mesh.count = 0
    },
    add(a, b, r, color) {
      tmp.subVectors(b, a)
      const d = tmp.length()
      if (d < 1e-6) return
      pen.position.copy(a).lerp(b, 0.5)
      pen.quaternion.setFromUnitVectors(up, tmp.normalize())
      pen.scale.set(r, d, r)
      pen.updateMatrix()
      mesh.setMatrixAt(mesh.count, pen.matrix)
      mesh.setColorAt(mesh.count++, color)
    },
    finish() {
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    },
  }
}
function hull(scene) {
  const geometry = new T.BufferGeometry()
  const attribute = new T.BufferAttribute(new Float32Array(36), 3)
  geometry.setAttribute('position', attribute)
  const volume = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      color: 0x3df1ff,
      transparent: true,
      depthWrite: false,
      opacity: 0.13,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    }),
  )
  volume.frustumCulled = false
  scene.add(volume)
  return (p) => {
    volume.visible = !!p
    if (!p) return
    for (const [k, i] of [0, 1, 2, 0, 2, 3, 0, 1, 3, 1, 2, 3].entries())
      attribute.setXYZ(k, p[i].x, p[i].y, p[i].z)
    attribute.needsUpdate = true
  }
}
// Magnify displacements about the *fixed* crystal site in the local tangent
// plane. The original tracked marker and its trail stay on the same scale.
function vibrationLens(scene) {
  const offsets = Array.from({ length: 31 }, () => new T.Vector2())
  const glass = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms: { trail: { value: offsets } },
      transparent: true,
      depthWrite: false,
      depthTest: false,
      vertexShader: `varying vec2 x;
   void main(){x=position.xy*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 x;uniform vec2 trail[31];
   void main(){
     float r=length(x);
     if(r>1.)discard;
     float aa=max(.006,fwidth(r));
     vec3 col=vec3(.01,.064,.097)+vec3(.01,.13,.16)*exp(-r*r*4.);
     float line=0., glow=0.;
     for(int i=1;i<31;i++){
       vec2 seg=trail[i]-trail[i-1],p=x-trail[i-1];
       float d=length(p-seg*clamp(dot(p,seg)/max(.000001,dot(seg,seg)),0.,1.));
       float strength=pow(float(i)/30.,1.7);
       line=max(line,(1.-smoothstep(.006,.026+aa,d))*strength);
       glow=max(glow,exp(-d*20.)*strength);
     }
     float dot0=length(x-trail[30]);
     float axis=exp(-min(abs(x.x),abs(x.y))*76.);
     float reticle=exp(-abs(r-.51)*49.)+axis;
     float rim=1.-smoothstep(.003,.02+aa,abs(r-.931));
     col+=vec3(.13,.92,.79)*(.19*reticle+.61*rim+line+glow);
     col+=vec3(.8,1.,1.)*exp(-dot0*13.)*2.;
     gl_FragColor=vec4(col,(1.-smoothstep(.96,1.,r))*.96);
   }`,
    }),
  )
  const cord = new T.Line(
    new T.BufferGeometry().setFromPoints([v(), v()]),
    new T.LineBasicMaterial({
      color: 0x8df7ed,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      opacity: 0.71,
    }),
  )
  scene.add(glass, cord)
  cord.renderOrder = 7
  glass.renderOrder = 8
  glass.frustumCulled = cord.frustumCulled = false
  glass.visible = cord.visible = false
  const cameraInverse = new T.Quaternion()
  const radius = 0.41,
    center = v(),
    site = v(),
    a = v(),
    b = v()
  return {
    clear() {
      glass.visible = cord.visible = false
    },
    display(camera, w, h, point, history) {
      site.set(point.x, point.y, point.z).multiplyScalar(siStep)
      center.copy(site).applyMatrix4(camera.matrixWorldInverse)
      // Keep the lens parallel to the image plane at the depth of this site.
      const scale = -center.z / camera.projectionMatrix.elements[5],
        side = center.x < 0 ? 1 : -1
      if (scale <= 0 || scale * camera.aspect < radius * 1.2 || h < 196) return false
      center.x = side * min(scale * camera.aspect - radius - 0.025, max(0.58, side * center.x + 1.14))
      center.y = min(scale * (1 - 144 / h) - radius, max(-scale * (1 - 88 / h) + radius, center.y + 0.19))
      glass.position.copy(center).applyMatrix4(camera.matrixWorld)
      glass.scale.setScalar(2 * radius)
      glass.quaternion.copy(camera.quaternion)
      cameraInverse.copy(camera.quaternion).invert()
      for (let i = 0; i < offsets.length; i++) {
        a.copy(history[i]).sub(site).applyQuaternion(cameraInverse)
        offsets[i].set((a.x * 8) / radius, (a.y * 8) / radius)
      }
      a.copy(glass.position).sub(site).normalize()
      b.copy(site).addScaledVector(a, 0.16)
      const pos = cord.geometry.attributes.position
      pos.setXYZ(0, b.x, b.y, b.z)
      b.copy(glass.position).addScaledVector(a, -radius * 0.94)
      pos.setXYZ(1, b.x, b.y, b.z)
      pos.needsUpdate = true
      glass.visible = cord.visible = true
      return true
    },
  }
}
export function silicon153({ renderer, canvas, tr, state = {}, tag, onPick }) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(31, 1, 0.1, 42)
  const ctrl = new OrbitControls(camera, canvas)
  ctrl.enablePan = false
  ctrl.minDistance = 3.1
  ctrl.maxDistance = 17
  let dirty = true,
    last = '',
    cached = ''
  const reset = () => {
    camera.position.set(3.45, 1.95, 8.25)
    ctrl.target.set(0, 0, 0)
    ctrl.update()
    dirty = true
  }
  reset()
  if (state.siEye) {
    camera.position.fromArray(state.siEye)
    ctrl.update()
  }
  ctrl.addEventListener('change', () => (dirty = true))
  const bg = fog(scene),
    body = atoms(scene),
    halos = mist(scene)
  const net = sticks(scene, bonds.length),
    accent = sticks(scene, 64, true),
    tetra = hull(scene)
  scene.add(new T.AmbientLight(0xd5eaff, 1.99))
  for (const [x, y, z, color] of [
    [-2, 2, 4, 0xd5eeff],
    [3, 2, -4, 0x51dfff],
    [0, -2, 1, 0xff961c],
  ]) {
    const light = new T.DirectionalLight(color, 3.3)
    light.position.set(x, y, z)
    scene.add(light)
  }
  const single = new T.Object3D(),
    coord = points.map(() => v()),
    contour = new T.Color()
  const step = siBuffer(),
    archive = siBuffer()
  const clock = Array.from({ length: 31 }, () => v())
  const lens = vibrationLens(scene)
  let locked = false
  const label = tag('silicon153-label')
  const ev = new AbortController(),
    options = { capture: true, signal: ev.signal }
  let down
  canvas.addEventListener('pointerdown', (e) => (down = e.isPrimary && e.button === 0 ? e : null), options)
  canvas.addEventListener('pointercancel', () => (down = null), options)
  const ray = new T.Raycaster()
  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (
        !down ||
        e.pointerId !== down.pointerId ||
        Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) > 5
      )
        return
      down = null
      const b = canvas.getBoundingClientRect()
      const mouse = { x: e.clientX - b.left, y: e.clientY - b.top }
      ray.setFromCamera({ x: (2 * mouse.x) / b.width - 1, y: 1 - (2 * mouse.y) / b.height }, camera)
      let id = ray.intersectObject(body, false)[0]?.instanceId
      if (id == null) {
        let best = 18
        coord.forEach((p, i) => {
          const q = p.clone().project(camera)
          const d = Math.hypot((1 + q.x) * b.width * 0.5 - mouse.x, (1 - q.y) * b.height * 0.5 - mouse.y)
          if (d < best) {
            best = d
            id = i
          }
        })
      }
      if (id != null) onPick?.(visitorID(id))
    },
    options,
  )
  let report
  function draw(frame, w, h) {
    if (!w || !h) return
    const { t, solid, temperature, mode, history } = frame
    const selected = thermalID(max(0, min(n - 1, frame.selected | 0)))
    // The fixed-temperature inspector can replace the thermal program at
    // the exact same teaching instant. Include its recent path in both caches.
    const earlier = mode === 'trace' ? history?.(max(0, t - 0.16)) : null
    const middle = mode === 'trace' ? history?.(max(0, t - 0.08)) : null
    const next = [
      t,
      solid,
      temperature,
      mode,
      w,
      h,
      selected,
      frame.process,
      frame.nuclei,
      frame.bath,
      frame.drive,
      earlier?.solid,
      earlier?.temperature,
      middle?.solid,
      middle?.temperature,
    ].join('/')
    if (!dirty && next === last) return report
    dirty = false
    last = next
    ctrl.update()
    camera.aspect = w / h
    const scale = max(2.68, 2.04 / camera.aspect)
    camera.fov = (Math.atan(scale / 9.15) * 360) / PI
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const pixel = ((renderer.getPixelRatio?.() || 1) * h * 9.15) / (2 * scale)
    const lattice = mode === 'lattice',
      trace = mode === 'trace'
    const { xyz, order } = siFrame(frame, step)
    const centre = lattice ? tetraCentre(order, selected) : -1
    const along = v(0, 1, 0).applyQuaternion(camera.quaternion.clone().invert())
    bg.eye.value.set(along.x, along.y)
    bg.p.value = ((0.5 - solid) * 5.5) / scale
    bg.aspect.value = w / h
    net.reset()
    accent.reset()
    coord.forEach((p, i) => {
      const c = order[i],
        q = points[i],
        focus = centre === i || points[centre]?.adj.includes(i),
        hot = 4 * c * (1 - c)
      p.fromArray(xyz, 3 * i)
      if (lattice && c > 0.98) p.set(q.x * siStep, q.y * siStep, q.z * siStep)
      const radius = trace
        ? i === selected
          ? 0.156
          : 0.059
        : lattice
          ? focus
            ? 0.145
            : 0.062
          : 0.113 + 0.016 * (1 - c)
      contour.copy(colours.heat).lerp(colours.ice, c).lerp(colours.rim, hot)
      if (trace || lattice) contour.multiplyScalar(0.31)
      if (focus) contour.copy(centre === i ? colours.pick : physical)
      if (trace && i === selected) contour.copy(colours.pick)
      single.position.copy(p)
      single.scale.setScalar(radius)
      single.updateMatrix()
      body.setMatrixAt(i, single.matrix)
      body.setColorAt(i, contour)
      const glow =
        (trace && i === selected) || focus ? 0.36 : lattice || trace ? 0.035 : 0.09 + 0.1 * (1 - c) + hot * 0.29
      halos.point(p, contour, 0.81, glow)
    })
    body.instanceMatrix.needsUpdate = body.instanceColor.needsUpdate = true
    body.boundingSphere = null
    for (const [a, b] of bonds) {
      const q = min(order[a], order[b])
      if (q < 0.58) continue
      const special = a === centre || b === centre
      const r = special ? 0.028 : lattice ? 0.014 : trace ? 0.007 : 0.021
      contour.copy(special ? colours.pick : colours.ice).multiplyScalar(special ? 1.94 : lattice ? 0.67 : 0.84)
      net.add(coord[a], coord[b], (r * (q - 0.58)) / 0.42, contour)
    }
    net.finish()
    lens.clear()
    let caption = '',
      anchor
    if (lattice) {
      if (centre >= 0) {
        const group = points[centre].adj.map((i) => coord[i])
        tetra(group)
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < i; j++) accent.add(group[i], group[j], 0.0065, colours.pick)
        anchor = coord[centre]
        caption = w < 246 ? '109.47°' : tr('四面体 · 109.47°', 'Tetrahedron · 109.47°')
      } else {
        tetra(null)
        anchor = v()
        caption = tr('等待完整四配位', 'No full quartet yet')
      }
    } else {
      tetra(null)
      if (trace) {
        if (next !== cached) {
          locked = true
          for (let j = 0; j < clock.length; j++) {
            const time = max(0, t - 0.16 * (1 - j / 30))
            const past = history?.(time) || frame
            const xy = siFrame({ t: time, temperature: past.temperature, solid: past.solid }, archive)
            clock[j].fromArray(xy.xyz, 3 * selected)
            if (xy.order[selected] < 1) locked = false
          }
          cached = next
        }
        for (let j = 1; j < clock.length; j++) {
          const f = j / 30
          contour.copy(colours.pick).multiplyScalar(0.15 + 0.85 * f)
          accent.add(clock[j - 1], clock[j], 0.005 + 0.014 * f, contour)
          halos.point(clock[j], colours.pick, 0.18, 0.65 * f)
        }
        anchor = coord[selected]
        caption = 'Si ' + String(visitorID(selected) + 1).padStart(3, '0')
        if (locked && lens.display(camera, w, h, points[selected], clock)) {
          caption += w < 270 ? ' · ×8' : tr(' · 振动 ×8', ' · Vibration ×8')
        }
      }
    }
    label.hidden = !caption
    if (caption) {
      const q = anchor.clone().project(camera)
      const edge = min(w * 0.485, 12 + caption.length * 3.79)
      label.textContent = caption
      label.hidden = Math.abs(q.x) > 1 || Math.abs(q.y) > 1
      Object.assign(label.style, {
        left: max(edge, min(w - edge, (w * (1 + q.x)) / 2)) + 'px',
        top: max(73, min(h - 45, (h * (1 - q.y)) / 2 + (q.y > 0 ? 1 : -1) * min(76, h * 0.19))) + 'px',
        color: '#b9fff3',
        fontSize: w < 260 ? '10px' : '12px',
      })
    }
    accent.finish()
    halos.commit(pixel)
    renderer.render(scene, camera)
    report = {
      selected: visitorID(selected),
      ordered: order[selected] > 0.5,
      solidCount: order.reduce((a, v) => a + (v > 0.5), 0),
      count: n,
    }
    return report
  }
  return {
    draw,
    reset,
    dispose() {
      state.siEye = camera.position.toArray()
      ev.abort()
      ctrl.dispose()
      label.remove()
      scene.traverse((o) => {
        if (o.isInstancedMesh) o.dispose()
        o.geometry?.dispose()
        o.material?.dispose()
      })
    },
  }
}
