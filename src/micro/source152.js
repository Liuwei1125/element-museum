import * as T from 'three'
export function source152({ bench, deck, s, cfg, tr, choose, labState: r }) {
  const { key, z, data, sample, zoom } = cfg
  const { c, v, model, draw } = bench.load(z, sample)
  if (s.pose) v.restorePose(s.pose)
  else v.zoom = v.targetZoom = zoom
  const root = model.root.children[0]
  if (key === 'k' && r.sourceId === 19 && r.throwPose)
    model.handle.drop(r.throwPose.point, r.throwPose.velocity)
  c.setAttribute('aria-label', tr(...cfg.title))
  let changed = true
  const hint = document.createElement('div')
  const anchors = []
  if (key === 'he') {
    const coords = [0.91, 0.73, 0.56, 0.15, -0.44, -0.73, -0.92]
    coords.forEach((y, i) => anchors.push([i, new T.Vector3(1.29, y, 0.174)]))
  } else if (['rb', 'cs'].includes(key)) {
    const x = key === 'rb' ? 0.375 : 0.605
    anchors.push([0, new T.Vector3(-x, 0.736, -0.29)], [1, new T.Vector3(x, 0.736, -0.29)])
  }
  hint.className = 'mw-hint'
  hint.textContent =
    key === 'mix'
      ? tr('在球面拖动 · 聚拢光丝', 'Drag to focus the plasma')
      : anchors.length
        ? tr('点选仪器谱线 · 拖动旋转', 'Tap a line · Drag to orbit')
        : tr('拖动旋转 · 缩放观察', 'Drag to orbit · Zoom')
  deck.append(hint)
  const marker = document.createElement('div')
  marker.className = 'sp-pointer'
  if (anchors.length) deck.append(marker)
  const point = new T.Vector3()
  function screen(m) {
    return point.copy(m).applyMatrix4(root.matrixWorld).project(v.camera)
  }
  let down
  if (anchors.length) {
    c.addEventListener('pointerdown', (e) => {
      down = [e.clientX, e.clientY]
    })
    c.addEventListener('pointerup', (e) => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return
      const b = c.getBoundingClientRect()
      let best = 35,
        index = -1
      for (const [k, m] of anchors) {
        const a = screen(m),
          d = Math.hypot(
            e.clientX - b.left - (1 + a.x) * 0.5 * b.width,
            e.clientY - b.top - (1 - a.y) * 0.5 * b.height,
          )
        if (d < best) {
          best = d
          index = k
        }
      }
      if (index >= 0) choose(index)
    })
  }
  if (key === 'mix') {
    const asset = model.root.children.find((o) => o.userData.touchTarget)
    const ball = new T.Sphere(new T.Vector3(0, 0.128, 0), 0.988)
    const ray = new T.Raycaster(),
      inv = new T.Matrix4()
    if (s.aim) asset.userData.touchTarget.fromArray(s.aim)
    const aim = (e) => {
      if (s.off) return
      const r = c.getBoundingClientRect()
      ray.setFromCamera(
        { x: (2 * (e.clientX - r.left)) / r.width - 1, y: 1 - (2 * (e.clientY - r.top)) / r.height },
        v.camera,
      )
      const local = ray.ray.applyMatrix4(inv.copy(asset.matrixWorld).invert())
      const target = asset.userData.touchTarget
      if (!local.intersectSphere(ball, target)) local.closestPointToPoint(ball.center, target)
      target.sub(ball.center).normalize()
      s.aim = target.toArray()
      asset.userData.touched = true
      changed = true
    }
    c.onpointerdown = (e) => {
      c.setPointerCapture(e.pointerId)
      aim(e)
    }
    c.onpointermove = (e) => {
      if (c.hasPointerCapture(e.pointerId)) aim(e)
    }
    c.onpointerup =
      c.onpointercancel =
      c.onlostpointercapture =
        () => {
          asset.userData.touched = false
          changed = true
        }
  }
  return {
    draw(q, dirty) {
      if (changed || dirty) {
        if (sample) model.update(10 * q, s.off ? 1 : 0, { x: 0, y: 0 })
        else {
          model.setEmission?.(s.off ? 0 : 1)
          model.seek(s.off ? 0 : q)
          if (s.off && z === 5) model.hand.object.visible = false
        }
        c.style.filter = s.off ? 'saturate(.22) brightness(.38)' : ''
      }
      draw(dirty || changed)
      changed = false
      if (anchors.length) {
        const pair = anchors.find((a) => a[0] === s.line)
        marker.hidden = s.off || !pair || q < 0.24
        if (!marker.hidden) {
          const p = screen(pair[1])
          marker.style.left = (1 + p.x) * 50 + '%'
          marker.style.top = (1 - p.y) * 50 + '%'
        }
      }
    },
    pose: () => v.capturePose(),
    dispose() {
      s.pose = v.capturePose()
    },
  }
}
