import { SpecimenCamera } from './lighting/specimen.js'
import { sampleRoom, labRadiance } from './lighting/chamber.js'
import { takeLens } from './lens.js'
import { Halation } from './experiments/optics.js'
import * as T from 'three'

function studio(renderer, onsite = false) {
  // Linear radiance field of a dark studio, with graduated sweeps and strip softboxes.
  const w = 768,
    h = 384,
    tex = new Uint16Array(w * h * 4),
    v = new T.Vector3()
  const lights = [
    [-2, 3, 2, 6, 0.43, 0.21, 1, 0.94, 0.83],
    [3, 2, -2, 9, 0.23, 0.54, 0.68, 0.88, 1],
    [-3, 0, -2, 6, 0.14, 0.73, 0.81, 0.94, 1],
    [-1, -1, -2, 1.8, 0.57, 0.11, 1, 0.83, 0.7],
    [1, 1, 4, 3, 0.062, 0.36, 1, 1, 1],
    [3, -1.1, 2, 2, 0.37, 0.05, 0.93, 1, 1],
    [0, 1, 0.04, 3.8, 0.68, 0.64, 1, 1, 1],
    [0, 0.09, -2, 2, 0.52, 0.14, 0.55, 0.75, 1],
  ].map(([x, y, z, p, sx, sy, ...col]) => {
    const n = new T.Vector3(x, y, z).normalize(),
      a = new T.Vector3(n.z, 0, -n.x).normalize()
    return { n, a, b: new T.Vector3().crossVectors(n, a), p, sx, sy, col }
  })
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      let u = (i / w - 0.5) * Math.PI * 2,
        t = (j / h - 0.5) * Math.PI
      v.set(Math.cos(u) * Math.cos(t), Math.sin(t), Math.sin(u) * Math.cos(t))
      const lum = 0.037 + 0.16 * Math.max(0, v.y) + 0.22 * Math.exp(-((v.y + 0.38) ** 2) * 28)
      const c = [lum * 0.9, lum, lum * 1.2, 1]
      for (const l of lights) {
        const z = l.n.dot(v)
        if (z < 0.5) continue
        const x = Math.abs(v.dot(l.a) / z / l.sx),
          y = Math.abs(v.dot(l.b) / z / l.sy)
        const s =
          l.p *
          ((1 - T.MathUtils.smoothstep(Math.max(x, y), 0.89, 1)) * (1.2 - y * 0.4) +
            0.17 * Math.exp(-x * x - y * y))
        for (let k = 0; k < 3; k++) c[k] += l.col[k] * s
      }
      if (!onsite) {
        // Behind the camera, negative fill gives polished surfaces something
        // dark to reflect. Two large graduated cards soften the hard LED strips.
        const r = sampleRoom(i / w, j / h)
        const black = 1 - 0.62 * T.MathUtils.smoothstep(-v.z, 0.62, 0.92) * (1 - Math.min(1, Math.abs(v.x)))
        const sweep = 0.99 * Math.exp(-((v.y - 0.76) ** 2) * 13 - (v.x + 0.34) ** 2 * 2.14)
        const table = 0.176 * Math.exp(-((v.y + 0.74) ** 2) * 7.8)
        for (let k = 0; k < 3; k++)
          c[k] = black * (0.58 * c[k] + 0.62 * Math.min(14, r[k]) + (sweep + table) * [1.06, 1, 0.936][k])
      } else {
        const r = sampleRoom(i / w, j / h)
        for (let k = 0; k < 3; k++) c[k] = 0.68 * c[k] + r[k] * 0.59
      }
      for (let k = 0; k < 4; k++) tex[(j * w + i) * 4 + k] = T.DataUtils.toHalfFloat(c[k])
    }
  const map = new T.DataTexture(tex, w, h, T.RGBAFormat, T.HalfFloatType)
  map.mapping = T.EquirectangularReflectionMapping
  map.needsUpdate = true
  const pmrem = new T.PMREMGenerator(renderer),
    result = pmrem.fromEquirectangular(map)
  pmrem.dispose()
  map.dispose()
  return result.texture
}

function release(model) {
  const objects = new Set()
  model.root.traverse((o) => {
    if (o.isInstancedMesh) objects.add(o)
    if (o.geometry) objects.add(o.geometry)
    if (o.material)
      for (const m of [o.material].flat()) {
        objects.add(m)
        for (const k of Object.values(m)) if (k?.isTexture) objects.add(k)
        for (const k of Object.values(m.uniforms || {}))
          if (k?.value?.isTexture && k.value.mapping !== T.EquirectangularReflectionMapping)
            objects.add(k.value)
      }
  })
  objects.forEach((o) => o.dispose())
  model.dispose?.()
}

// Fit real vertices, omitting glow planes and invisible variants.
function frame(root) {
  root.updateMatrixWorld(true)
  const bounds = new T.Box3(),
    v = new T.Vector3(),
    tmp = new T.Box3()
  root.traverseVisible((o) => {
    if (!o.isMesh || o.userData.skipBounds) return
    if (o.isInstancedMesh) {
      o.computeBoundingBox()
      bounds.union(tmp.copy(o.boundingBox).applyMatrix4(o.matrixWorld))
      return
    }
    const p = o.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)
      if (isFinite(v.x + v.y + v.z)) bounds.expandByPoint(v)
    }
  })
  if (bounds.isEmpty()) bounds.setFromObject(root)
  return bounds
}
export { frame as frameModel, release as disposeModel, studio as studioMap }
export class Viewer {
  constructor(canvas, onChange, deck = null) {
    const renderer = (this.renderer =
      deck?.renderer ??
      new T.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
      }))
    renderer.setClearColor(0, 0)
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    const scene = (this.scene = new T.Scene())
    this.cabinet = null
    scene.environmentIntensity = 0.91
    scene.add(new T.HemisphereLight(0xeef5ff, 0xb7c6ff, 0.34))
    this.lights = new T.Group()
    scene.add(this.lights)
    for (const [xyz, color, intensity] of [
      [[-3, 5, 4], 0xfff6e9, 1.42],
      [[4, 2, -2], 0xb4dbff, 1.65],
      [[0, -1, 3], 0xb0c6ff, 0.36],
    ]) {
      const l = new T.DirectionalLight(color, intensity)
      l.position.set(...xyz)
      this.lights.add(l)
    }
    this.camera = new T.PerspectiveCamera(25, 1, 0.04, 80)
    this.camera.position.z = 5
    this.pivot = new T.Group()
    scene.add(this.pivot)
    this.onChange = onChange
    this.canvas = canvas
    this.pointer = { x: 0, y: 0 }
    this.drag = new Map()
    this.velocity = new T.Vector2()
    // Comparison slots share the gallery context. They render on demand
    // into separate 2D canvases without registering animation loops.
    if (deck) {
      this.cabinet = deck.cabinet
      this.t = 0
      return
    }
    this.resize()
    new ResizeObserver(() => {
      if (!this.booth?.busy) this.resize()
    }).observe(canvas)
    this.input()
    this.onScreen = true
    new IntersectionObserver((entries) => {
      this.onScreen = entries[0].isIntersecting
      if (!this.onScreen) this.onHide?.()
    }).observe(canvas)
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    this.last = performance.now()
    this.t = 0
    this.tick = this.tick.bind(this)
    this.tick()
  }
  releaseSlot() {
    if (this.model) release(this.model)
    this.model = null
    for (const l of this.lights.children) l.shadow?.dispose()
    const p = this.portrait
    p?.depth.dispose()
    p?.color?.dispose()
    p?.mask.dispose()
    p?.pass.material.dispose()
    p?.pass.geometry.dispose()
    this.scene.clear()
  }
  resize() {
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight
    if (!w || !h) return
    this.camera.aspect = w / h
    this.renderer.setPixelRatio(Math.min(2, Math.max(1.3, devicePixelRatio), 1850 / Math.max(w, h)))
    this.renderer.setSize(w, h, false)
    this.fit()
  }
  fit() {
    if (!this.model) return
    if (this.model.seek) {
      this.pivot.scale.setScalar(Math.min(0.802, this.camera.aspect * 0.645))
      this.camera.updateProjectionMatrix()
      this.dirty = true
      return
    }
    const { x, y, z } = this.size,
      aspect = this.camera.aspect
    const scale = (1.98 * (this.model.fit ?? 1)) / Math.max(y, x / aspect, z * 0.55)
    this.pivot.scale.setScalar(scale / (1 + z * scale * 0.042))
    this.camera.updateProjectionMatrix()
    this.dirty = true
  }
  // Preserve the main model, including pose, while comparing a second specimen.
  previewSample(other) {
    const original = this.model
    const state = Object.fromEntries(
      [
        't',
        'amount',
        'target',
        'zoom',
        'targetZoom',
        'lightAngle',
        'spin',
        'look',
        'microscope',
        'targetPlane',
      ].map((k) => [k, this[k]]),
    )
    const rotation = this.pivot.quaternion.clone(),
      location = this.camera.position.clone()
    this.show(other, true)
    return () => {
      if (this.model !== other) {
        release(original)
        return
      }
      this.show(original)
      Object.assign(this, state)
      this.pivot.quaternion.copy(rotation)
      this.camera.position.copy(location)
      this.relight(state.lightAngle)
      this.onChange?.(this)
    }
  }
  capturePose() {
    return {
      rotation: this.pivot.quaternion.toArray(),
      position: this.camera.position.toArray(),
      zoom: this.camera.zoom,
      light: this.lightAngle,
      time: this.t,
      amount: this.amount,
      target: this.target,
      phase: this.model.phase || 0,
      macro: !!this.microscope,
      focus: this.targetPlane,
      rack: this.rack || 0,
      nd: this.model.nd || 0,
      aspect: this.camera.aspect,
    }
  }
  restorePose(pose) {
    this.reset(true)
    this.look = false
    this.pivot.quaternion.fromArray(pose.rotation)
    this.camera.position.fromArray(pose.position)
    this.zoom = this.targetZoom = this.camera.zoom = pose.zoom
    this.camera.updateProjectionMatrix()
    this.relight(pose.light)
    this.t = pose.time
    this.target = pose.target
    this.amount = pose.amount
    this.microscope = pose.macro
    this.targetPlane = pose.focus
    this.rack = pose.rack
    this.model.setND?.(pose.nd)
    this.onChange?.(this)
    this.dirty = true
  }
  macroFocus(active) {
    this.microscope = active
    this.targetPlane = null
    this.zoomBy((active ? Math.max(this.targetZoom, 1.7) : 1) / this.targetZoom)
    if (!active) this.camera.position.x = this.camera.position.y = 0
    this.dirty = true
  }
  show(model, keep = false) {
    if (this.model) {
      this.pivot.clear()
      if (!keep) release(this.model)
    }
    this.macro = false
    this.rack = 0
    this.lensChange = null
    this.onLens = null
    this.model = model
    this.renderer.toneMappingExposure = model.exposure ?? 1.05
    this.renderer.setClearColor(0, 0)
    this.scene.environment = model.seek
      ? (this.onSite ??= studio(this.renderer, true))
      : (this.cabinet ??= studio(this.renderer))
    const [key, rim, fill] = this.lights.children
    key.castShadow = this.renderer.shadowMap.enabled = !model.seek
    key.intensity = model.seek ? 1.42 : 1.68
    rim.intensity = model.seek ? 1.65 : 1.38
    fill.intensity = model.seek ? 0.36 : 0.215
    this.targetPlane = null
    this.microscope = false
    this.scene.environmentIntensity = model.seek ? 0.8 : 0.91
    // Bind the shared panorama here so the model factories remain usable
    // by the Node catalog tools, independent of the browser asset loader.
    model.root.traverse((o) => {
      const u = o.material?.uniforms
      if (u?.labMap) u.labMap.value = labRadiance()
      if (u?.archiveRoom && !model.seek) u.archiveRoom.value = labRadiance()
    })
    if (model.seek) {
      // A glare card only adds radiance. Its rectangle must not mask the room.
      model.root.traverse((o) => {
        const m = o.material
        if (!m || m.blending !== T.AdditiveBlending) return
        m.blending = T.CustomBlending
        m.blendEquation = T.AddEquation
        m.blendSrc = m.premultipliedAlpha ? T.OneFactor : T.SrcAlphaFactor
        m.blendDst = T.OneFactor
        m.blendSrcAlpha = T.ZeroFactor
        m.blendDstAlpha = T.OneFactor
      })
      this.optics ??= new Halation()
      this.pivot.add(model.root)
      this.fit()
      this.amount = this.target = this.t = 0
      this.reset()
      return
    }
    this.portrait ??= new SpecimenCamera()
    this.portrait.use(model, this.scene, key)
    const center = new T.Group()
    model.update?.(0, 0, { x: 0, y: 0 })
    const box = frame(model.root)
    this.size = box.getSize(new T.Vector3())
    center.position.copy(box.getCenter(new T.Vector3())).negate()
    center.add(model.root)
    this.pivot.add(center)
    this.fit()
    this.amount = this.target = this.t = 0
    this.reset()
  }
  reset(manual = false) {
    this.targetPlane = null
    this.microscope = false
    this.manual = manual
    this.model.focalDepth = 0
    this.tracking = false
    this.lensChange?.()
    this.zoom = this.targetZoom = 1
    this.spin = false
    this.velocity.set(0, 0)
    this.pivot.quaternion.identity()
    this.look = !this.model.seek
    this.lightAngle = 0
    this.relight(0)
    this.pointer.x = this.pointer.y = 0
    if (this.booth) {
      this.microscope = true
      this.booth.resetFocus()
    }
    this.camera.position.x = this.camera.position.y = 0
    this.dirty = true
    this.onChange?.(this)
  }
  zoomBy(f) {
    this.manual = true
    this.lensChange?.()
    this.targetZoom = T.MathUtils.clamp(f * this.targetZoom, 0.42, 5)
    this.onChange?.(this)
  }
  rotate(dx, dy) {
    this.look = false
    this.pivot.rotateOnWorldAxis(new T.Vector3(0, 1, 0), dx)
    this.pivot.rotateOnWorldAxis(new T.Vector3(1, 0, 0), dy)
    this.dirty = true
  }
  relight(deg) {
    const theta = (deg * Math.PI) / 180
    this.lightAngle = deg
    this.lights.rotation.y = theta
    this.scene.environmentRotation.y = theta
    this.model.setLight?.(theta)
    this.dirty = true
  }
  focusAt(clientX, clientY) {
    if (this.model.seek) return
    const rect = this.canvas.getBoundingClientRect()
    const r = new T.Raycaster()
    r.setFromCamera(
      new T.Vector2((2 * (clientX - rect.x)) / rect.width - 1, 1 - (2 * (clientY - rect.y)) / rect.height),
      this.camera,
    )
    const hit = r.intersectObject(this.pivot, true).find(({ object: o }) => {
      if (!o.isMesh || o.userData.skipBounds || o.material?.depthWrite === false) return false
      for (let x = o; x; x = x.parent) if (!x.visible) return false
      return true
    })
    if (hit) {
      this.targetPlane = -hit.point.applyMatrix4(this.camera.matrixWorldInverse).z
      this.booth?.pick(this.targetPlane, clientX - rect.left, clientY - rect.top)
      this.dirty = true
      this.onChange?.(this)
    }
  }
  toggleSpin() {
    this.spin = !this.spin
    this.velocity.set(0, 0)
    this.onChange?.(this)
  }
  toggleAction() {
    this.target = 1 - this.target
    this.onChange?.(this)
  }
  input() {
    const el = this.canvas,
      d = this.drag
    const dist = () => {
      const [a, b] = Array.from(d.values())
      return Math.hypot(b.x - a.x, b.y - a.y)
    }
    el.onpointerdown = (e) => {
      el.setPointerCapture(e.pointerId)
      this.press = d.size ? null : [e.clientX, e.clientY]
      d.set(e.pointerId, { x: e.clientX, y: e.clientY })
      this.velocity.set(0, 0)
      this.spin = false
      this.onChange?.(this)
    }
    el.onpointermove = (e) => {
      this.pointer.x = (2 * e.offsetX) / el.clientWidth - 1
      this.pointer.y = 1 - (2 * e.offsetY) / el.clientHeight
      if (!d.has(e.pointerId)) return
      const a = d.get(e.pointerId),
        dx = e.clientX - a.x,
        dy = e.clientY - a.y
      const prev = d.size > 1 ? dist() : 0
      d.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (prev > 0) this.zoomBy(dist() / prev)
      else if (this.booth?.pan || e.shiftKey || e.buttons === 2) {
        this.manual = true
        this.lensChange?.()
        const unit = 2.22 / this.zoom / el.clientHeight
        this.camera.position.x = T.MathUtils.clamp(this.camera.position.x - dx * unit, -1.25, 1.25)
        this.camera.position.y = T.MathUtils.clamp(this.camera.position.y + dy * unit, -1.25, 1.25)
        this.dirty = true
      } else {
        const rate = 3.5 / el.clientHeight / Math.sqrt(this.zoom)
        this.moved = performance.now()
        this.rotate(dx * rate, dy * rate)
        this.velocity.set(dx * rate, dy * rate).clampLength(0, 0.075)
      }
    }
    el.oncontextmenu = (e) => e.preventDefault()
    el.onpointerup =
      el.onpointercancel =
      el.onlostpointercapture =
        (e) => {
          if (performance.now() - (this.moved || 0) > 85) this.velocity.set(0, 0)
          if (
            this.microscope &&
            d.size === 1 &&
            this.press &&
            e.type === 'pointerup' &&
            Math.hypot(e.clientX - this.press[0], e.clientY - this.press[1]) < 4
          )
            this.focusAt(e.clientX, e.clientY)
          d.delete(e.pointerId)
        }
    el.onpointerleave = () => {
      if (!d.size) this.pointer = { x: 0, y: 0 }
    }
    el.ondblclick = () => this.reset(true)
    el.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault()
        this.zoomBy(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.002)))
      },
      { passive: false },
    )
    el.onkeydown = (e) => {
      if (e.key === 'Home') this.reset(true)
      else if (e.key === ' ') {
        if (this.model.seek) this.onPlay?.()
        else this.toggleSpin()
      } else if (e.key.startsWith('Arrow'))
        this.rotate(
          ({ ArrowLeft: -1, ArrowRight: 1 }[e.key] || 0) * 0.18,
          ({ ArrowUp: -1, ArrowDown: 1 }[e.key] || 0) * 0.18,
        )
      else return
      e.preventDefault()
    }
  }
  render() {
    if (this.model.seek && (this.macro || this.tracking || this.rack)) takeLens(this)
    this.renderer.render(this.scene, this.camera)
    this.subjectTriangles = this.renderer.info.render.triangles
    if (this.model.seek) this.optics.render(this.renderer, this.model, this.pivot, this.camera)
    else this.portrait.render(this)
  }
  tick(now = performance.now()) {
    requestAnimationFrame(this.tick)
    if (!this.model || document.hidden || !this.onScreen || this.holdFrame) return
    const dt = Math.min(0.08, (now - this.last) / 1000)
    this.booth?.step(dt)
    const moving =
      this.idling ||
      this.spin ||
      this.drag.size ||
      this.velocity.lengthSq() > 1e-6 ||
      this.dirty ||
      Math.abs(this.zoom - this.targetZoom) > 0.001 ||
      Math.abs(this.amount - this.target) > 0.001
    if ((this.model.seek || this.booth) && !moving && !this.playing) {
      this.last = now
      return
    }
    if (dt < (moving || this.playing ? 0.012 : 0.032)) return
    this.last = now
    if (!this.booth) this.t += dt
    if (!this.drag.size) {
      if (this.spin) this.rotate(0.34 * dt, 0)
      else if (this.velocity.lengthSq() > 1e-6) {
        this.rotate(this.velocity.x * dt * 52, this.velocity.y * dt * 52)
        this.velocity.multiplyScalar(Math.exp(-dt * 7))
      } else if (this.look && !this.reduced) {
        this.pivot.rotation.y = (this.tour ? 0.185 : 0.082) * Math.sin(this.t * 0.52)
        this.pivot.rotation.x = 0.025 * Math.sin(this.t * 0.61)
      }
    }
    this.amount = T.MathUtils.damp(this.amount, this.target, 4.5, dt)
    if (Math.abs(this.amount - this.target) < 0.0001) this.amount = this.target
    this.zoom = T.MathUtils.damp(this.zoom, this.targetZoom, 11, dt)
    this.camera.zoom = this.zoom
    this.camera.updateProjectionMatrix()
    if (this.model.seek) {
      const gesture = this.operate?.(dt)
      if (!gesture) this.model.seek(this.onTime?.(dt) ?? 0.56)
    } else this.model.update?.(this.t, this.amount, this.booth?.pointer ?? this.pointer)
    this.render()
    this.afterRender?.()
    this.dirty = false
  }
}
