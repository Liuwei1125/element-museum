// The colour plate already contains the display transfer and any transparent
// walls or lamps. A separate metric depth exposure ignores those overlays.
import * as T from 'three'
import negative from './specimen.glsl?raw'

const airy = new Set([1, 2, 7, 9, 10, 17, 18, 35, 36, 54, 86, 87])
const flat = new Set([4, 14, 26, 30, 43, 52, 61, 70, 76, 82, 84, 85, 88, 93, 100, 108, 109, 114, 118])
const faceted = new Set([5, 16, 21, 23, 24, 29, 32, 33, 39, 40, 44, 47, 51, 53, 62, 66, 69, 72, 78, 79, 83])

export class SpecimenCamera {
  constructor() {
    const z = new T.DepthTexture(2, 2, T.UnsignedIntType)
    this.depth = new T.WebGLRenderTarget(2, 2, { depthTexture: z })
    this.mask = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide })
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    this.params = {
      plate: { value: null },
      negativeSize: { value: new T.Vector4() },
      shadowPlate: { value: null },
      overlap: { value: 0 },
      emptyTile: { value: false },
      sweep: { value: new T.Vector4() },
      studioLens: { value: new T.Vector4() },
      stackPlane: { value: new T.Vector4() },
      depthMap: { value: z },
      texel: { value: new T.Vector2() },
      optics: { value: new T.Vector4() },
      subject: { value: new T.Vector4() },
    }
    this.pass = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms: this.params,
        depthTest: false,
        depthWrite: false,
        blending: T.NoBlending,
        vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: negative,
      }),
    )
    this.pass.frustumCulled = false
  }
  use(model, scene, key) {
    this.skip = []
    const z = model.element
    this.translucent = airy.has(z)
    this.depthK = flat.has(z) ? 0.56 : z === 80 ? 1.72 : z === 83 ? 1.58 : z === 6 ? 0.75 : 1
    this.contact = z === 6 ? 0.06 : z === 80 ? 0.75 : faceted.has(z) ? 1.16 : 0.92
    model.root.traverse((o) => {
      if (!o.material) return
      const m = Array.isArray(o.material) ? o.material[0] : o.material
      const solid = o.isMesh && m.depthWrite && !(m.transparent && m.opacity < 0.54) && !o.userData.skipBounds
      if (!solid) this.skip.push(o)
      else {
        o.castShadow = !m.transparent && !m.isMeshBasicMaterial
        o.receiveShadow = !!m.isMeshStandardMaterial
      }
    })
    // A soft, moving key shadows the specimen itself. Keep the fill and
    // grazing edge light independent so deep metallic cavities still read.
    key.castShadow = true
    const s = key.shadow
    Object.assign(s.camera, { left: -1.65, right: 1.65, bottom: -1.65, top: 1.65, near: 3.8, far: 10.5 })
    s.camera.updateProjectionMatrix()
    s.mapSize.set(1024, 1024)
    s.bias = -0.00024
    s.normalBias = 0.0041
    s.radius = 3.15
    s.intensity = 0.84
    scene.environmentIntensity = model.ambient ?? (this.translucent ? 0.82 : 0.94)
  }
  render(view) {
    const { renderer: r, scene, camera, model } = view
    const { width: w, height: h } = r.domElement
    if (!this.color || this.color.image.width !== w || this.color.image.height !== h) {
      this.color?.dispose()
      this.color = new T.FramebufferTexture(w, h)
      this.color.magFilter = this.color.minFilter = T.LinearFilter
    }
    // If culling rejected the entire colour pass, only the global cast
    // shadow can be visible. Never reuse a neighbouring tile as the source.
    const draws = r.info.render.calls
    const empty = !!view.booth?.tile && draws === 0
    this.params.emptyTile.value = empty
    if (!empty) r.copyFramebufferToTexture(this.color)
    const wh = Math.min(1, 1240 / Math.max(w, h))
    const rw = Math.max(2, Math.round(w * wh)),
      rh = Math.max(2, Math.round(h * wh))
    this.depth.setSize(rw, rh)
    Object.assign(this.depth.depthTexture.image, { width: rw, height: rh })
    const hidden = this.skip.filter((o) => o.visible)
    for (const o of hidden) o.visible = false
    scene.overrideMaterial = this.mask
    const update = r.shadowMap.autoUpdate
    r.shadowMap.autoUpdate = false
    r.setRenderTarget(this.depth)
    try {
      r.render(scene, camera)
    } finally {
      r.setRenderTarget(null)
      r.shadowMap.autoUpdate = update
      scene.overrideMaterial = null
      for (const o of hidden) o.visible = true
    }
    const f = this.params
    const zoom = camera.zoom
    const tile = view.booth?.tile
    const height = tile?.height ?? h
    const width = tile?.width ?? w
    f.negativeSize.value.set(tile?.left ?? 0, tile?.bottom ?? 0, width, height)
    f.shadowPlate.value = tile?.silhouette ?? this.color
    f.overlap.value = tile?.radius ?? 0
    const factor = (height * zoom) / (2 * Math.tan((camera.fov * Math.PI) / 360))
    const span = view.size.z * view.pivot.scale.x
    const focal = model.focus ?? Math.min(0.63, span * (model.element === 83 ? 0.355 : 0.276))
    const auto = 5 - focal
    f.plate.value = this.color
    f.texel.value.set(1 / w, 1 / h)
    const booth = view.booth
    const shadow =
      booth && { daylight: 0.51, silk: 0.37, lab: 0.39, backlit: 0.18, gallery: 0.23, dark: 0 }[booth.rig]
    const dir = view.lights.children[0].position.clone().applyQuaternion(view.lights.quaternion).normalize()
    f.sweep.value.set(dir.x, dir.y, booth?.transparent ? 0 : shadow || 0, height / width)
    const target = booth?.focus ?? view.targetPlane ?? auto
    f.studioLens.value.set(
      booth ? 2.8 / booth.stop : 0,
      booth?.fringe ? 1 : 0,
      booth?.sampling ? 1 : 0,
      booth?.peaking ? 1 : 0,
    )
    f.optics.value.set(factor, target, view.microscope ? 1 : 0, zoom)
    f.subject.value.set(this.contact, this.depthK, this.translucent ? 1 : 0, Math.min(1.7, height / 635))
    const autoClear = r.autoClear
    const material = this.pass.material
    material.uniformsNeedUpdate = true
    r.autoClear = false
    try {
      if (booth?.stack) {
        // Sweep focus through the observed camera-space depth interval, reusing the frozen
        // colour and depth exposures. A linear tent interpolates the two neighbouring layers.
        const { near, far, count } = booth.stack
        const step = (far - near) / (count - 1)
        material.blending = T.CustomBlending
        material.blendSrc = material.blendDst = T.OneFactor
        material.blendEquation = T.AddEquation
        r.clear()
        for (let i = 0; i < count; i++) {
          f.stackPlane.value.set(i, near, step, count)
          f.optics.value.y = near + step * i
          material.uniformsNeedUpdate = true
          r.render(this.pass, this.cam)
        }
      } else r.render(this.pass, this.cam)
    } finally {
      material.blending = T.NoBlending
      f.stackPlane.value.set(0, 0, 0, 0)
      r.autoClear = autoClear
    }
  }
}
