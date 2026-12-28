// All imagery comes from the museum's Three.js scene graph, including the
// microscopic deposits, fire, water, crystals, mineral specimens and lighting.
// One browser pointer drag rotates bismuth. The Fe clip samples the 30 Hz
// immersion integrator and projects the physical grip into the film frame.
import { Viewer } from '/src/viewer.js'
import { specimen } from '/src/models/index.js'
import { experiment } from '/src/experiments/index.js'
import { Vector3 } from 'three'

const clamp = (x) => Math.max(0, Math.min(1, x))
const ramp = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const W = innerWidth,
  H = innerHeight,
  tall = H > W
const viewer = new Viewer(document.querySelector('canvas'))
viewer.tick = () => {}
viewer.playing = false
viewer.operate = () => false
viewer.onScreen = false
const v = viewer
const plate = document.createElement('canvas')
plate.width = W
plate.height = H
const ctx = plate.getContext('2d', { alpha: false })
const ink = '#0a0c0d',
  ivory = '#f5f2e9',
  amber = '#ffc764'
const zh = location.search.includes('zh')
const roman = zh ? '"Songti SC","Noto Serif CJK SC",serif' : '"Iowan Old Style",Georgia,serif'
const mono = 'Menlo,"SFMono-Regular",monospace'
const sans = zh ? '"PingFang SC","Noto Sans CJK SC",sans-serif' : '"Helvetica Neue",Arial,sans-serif'
// 119 is the internal id of the two-element Fe/Cu exhibit.
const steps = zh
  ? {
      83: ['Bi', '铋', '转动铋晶'],
      119: ['Fe  /  Cu', '铁片镀铜', '浸入铁片，再将它提起'],
      47: ['Ag', '银树', '观察晶枝在铜表面生长'],
      12: ['Mg', '镁带燃烧', '调暗曝光，观察火焰'],
      19: ['K', '钾遇水', '慢放水滴飞溅的瞬间'],
      6: ['C', '金刚石', '转动切面，追随折射的光'],
      79: ['Au', '自然金', '探索全部 118 种元素'],
    }
  : {
      83: ['Bi', 'Bismuth', 'Rotate a crystal'],
      119: ['Fe  /  Cu', 'Copper on iron', 'Dip the strip'],
      47: ['Ag', 'Silver', 'Watch crystals grow'],
      12: ['Mg', 'Magnesium', 'Follow the flame'],
      19: ['K', 'Potassium', 'Slow down the splash'],
      6: ['C', 'Diamond', 'Turn toward the light'],
      79: ['Au', 'Gold', 'Explore all 118 elements'],
    }
let lastZ = 0,
  tick = 0
function configure(z) {
  if (z === lastZ) return
  const isSpec = z === 83 || z === 79 || z === 6
  v.show(isSpec ? specimen(z) : experiment(z))
  v.canvas.width = W
  v.canvas.height = H
  v.renderer.setPixelRatio(1)
  v.renderer.setSize(W, H, false)
  v.camera.aspect = W / H
  v.fit()
  v.look = false
  v.camera.position.set(0, 0, 5)
  v.dirty = false
  if (z === 83) {
    v.pivot.rotation.set(-0.12, -0.39, 0)
    v.zoom = v.targetZoom = tall ? 0.979 : 0.832
  }
  tick = 0
  lastZ = z
}
function backdrop(cx, cy) {
  const size = Math.min(W, H)
  const arc = ctx.createRadialGradient(cx, cy, 0, cx, cy, 1.04 * size)
  arc.addColorStop(0, lastZ === 79 ? '#483526' : '#28323a')
  arc.addColorStop(0.52, lastZ === 79 ? '#211c15' : '#11191e')
  arc.addColorStop(1, ink)
  ctx.fillStyle = arc
  ctx.fillRect(0, 0, W, H)
}
function text(
  s,
  x,
  y,
  size,
  font = roman,
  weight = 400,
  color = ivory,
  spacing = 0,
  align = 'left',
  style = 'normal',
) {
  ctx.font = style + ' ' + weight + ' ' + size + 'px ' + font
  ctx.textAlign = align
  ctx.letterSpacing = spacing + 'px'
  ctx.fillStyle = color
  ctx.fillText(s, x, y)
}
function line(x, y, x2, y2, lw, color = amber) {
  ctx.strokeStyle = color
  ctx.lineWidth = lw
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x2, y2)
  ctx.stroke()
}
function scrim(horizontal, x0, x1, from, to) {
  const value = ctx.createLinearGradient(
    horizontal ? x0 : 0,
    horizontal ? 0 : x0,
    horizontal ? x1 : 0,
    horizontal ? 0 : x1,
  )
  value.addColorStop(0, 'rgba(6,9,11,' + from + ')')
  value.addColorStop(1, 'rgba(6,9,11,' + to + ')')
  ctx.fillStyle = value
  ctx.fillRect(0, 0, W, H)
}
function ring(x, y, alpha, progress) {
  if (!alpha) return
  ctx.save()
  ctx.translate(x, y)
  ctx.globalAlpha = alpha
  ctx.shadowBlur = 9
  ctx.shadowColor = '#0008'
  const disk = (rad, color, stroke = false) => {
    ctx.beginPath()
    ctx.arc(0, 0, rad, 0, Math.PI * 2)
    if (stroke) {
      ctx.strokeStyle = color
      ctx.lineWidth = 2.5
      ctx.stroke()
    } else {
      ctx.fillStyle = color
      ctx.fill()
    }
  }
  disk(27, '#13161960')
  disk(28, ivory, true)
  disk(10, amber)
  if (progress < 1) {
    ctx.globalAlpha = alpha * (1 - progress)
    disk(28 + progress * 37, ivory, true)
  }
  ctx.restore()
}
function type(z, t) {
  const [symbol, subject, action] = steps[z]
  const left = tall ? 78 : 92
  const top = tall ? 168 : 80
  const bottom = tall ? H - 230 : H - 86
  const intro = z === 83,
    outro = z === 79
  const framed = intro || outro
  scrim(false, 0, tall ? 500 : 226, 0.68, 0)
  scrim(false, H, tall ? 705 : 566, 0.88, 0)
  if (!tall) scrim(true, 0, framed ? 915 : 685, framed ? 0.85 : 0.52, 0)
  ctx.save()
  ctx.shadowColor = '#05070b99'
  ctx.shadowBlur = 9
  const small = tall ? 27 : 23
  text(zh ? '三维模拟' : '3D SIMULATION', W - left, top, small, mono, 400, ivory, 2.8, 'right')
  if (!framed) {
    text(zh ? '元素博物馆' : 'ELEMENT MUSEUM', left, top, small, mono, 400, ivory, 3.1)
    const in1 = ramp(-0.01, 0.12, t)
    const y = bottom + 16 * (1 - in1)
    const num = z === 119 ? '26  /  29' : String(z).padStart(2, '0')
    const cname = tall ? 89 : 79
    ctx.globalAlpha = in1
    text(subject, left, y, cname, roman, zh ? 600 : 400, ivory, zh ? 2 : -1.9)
    ctx.globalAlpha = 0.95 * in1
    text(action, left + 2, y + (tall ? 56 : 43), tall ? 35 : 29, sans, 400, ivory, 0.24)
    const topY = y - cname - 18
    text(num, left, topY, tall ? 25 : 22, mono, 400, amber, 1)
    const x = left + (z === 119 ? (tall ? 154 : 143) : tall ? 54 : 48)
    line(x, topY - 8, x + 73 * in1, topY - 8, 1.8)
    text(symbol, x + 90, topY, tall ? 30 : 25, mono, 400, amber)
  } else {
    text(
      zh ? (intro ? '83   /   铋' : '79   /   金') : intro ? '83   /   BISMUTH' : '79   /   GOLD',
      left,
      top,
      small,
      mono,
      400,
      amber,
      2.9,
    )
    const x = tall ? W / 2 : left
    const align = tall ? 'center' : 'left'
    const s = zh ? (tall ? 121 : 132) : tall ? 142 : 161
    const y = tall ? H - 418 : 462
    const entrance = ramp(-0.14, 0.19, t)
    ctx.globalAlpha = 0.68 + 0.32 * entrance
    text(
      zh ? '元素' : 'Element',
      x,
      y + 12 * (1 - entrance),
      s,
      roman,
      zh ? 600 : 400,
      ivory,
      zh ? 5 : -5,
      align,
    )
    text(
      zh ? '博物馆' : 'Museum',
      x,
      y + s * (zh ? 1.16 : 0.93) + 18 * (1 - entrance),
      s,
      roman,
      zh ? 600 : 400,
      amber,
      zh ? 5 : -5,
      align,
      zh ? 'normal' : 'italic',
    )
    const caption = zh
      ? intro
        ? '交互式元素周期表'
        : '探索全部 118 种元素'
      : intro
        ? 'An interactive periodic table'
        : 'Explore all 118 elements'
    text(
      caption,
      x + (tall ? 0 : 6),
      y + s * (zh ? 1.16 : 0.93) + 77,
      tall ? 39 : 36,
      sans,
      400,
      ivory,
      0.32,
      align,
    )
    ctx.globalAlpha = 1
    if (!tall) {
      line(left, H - 90, left + 80, H - 90, 1.6)
      text(
        zh ? (intro ? '拖动旋转铋晶' : '由 Three.js 渲染') : intro ? 'DRAG TO ROTATE' : 'BUILT WITH THREE.JS',
        left + 101,
        H - 83,
        19,
        mono,
        400,
        ivory,
        2.5,
      )
    } else {
      text(
        zh ? (intro ? '拖动旋转铋晶' : '由 Three.js 渲染') : intro ? 'DRAG TO ROTATE' : 'BUILT WITH THREE.JS',
        W / 2,
        top + 168,
        24,
        mono,
        400,
        ivory,
        3,
        'center',
      )
    }
  }
  ctx.restore()
  if (outro) {
    ctx.fillStyle = 'rgba(3,5,6,' + ramp(0.9, 1, t) + ')'
    ctx.fillRect(0, 0, W, H)
  }
}
function depth(t) {
  return 0.605 * ramp(0.07, 0.29, t) - 0.605 * ramp(0.671, 0.902, t)
}
function frame(z, f, n, gesture) {
  configure(z)
  const t = f / (n - 1)
  const ease = 0.44 * t + 0.56 * ramp(0, 1, t)
  const r = ease - 0.5
  const m = v.model
  let pointer
  const isSpec = !m.seek
  if (isSpec) {
    if (z !== 83) v.pivot.rotation.set(z === 6 ? r * 0.4 : 0.08 * r, z === 6 ? 0.87 * r : -0.72 * r, 0)
    const large = z !== 6
    v.relight(z === 83 ? r * 29 : z === 6 ? r * 47 : -r * 37)
    const zoom =
      z === 83
        ? (tall ? 0.979 : 0.832) + 0.088 * r
        : z === 6
          ? 1.26 + 0.58 * r
          : (tall ? 0.931 : 0.597) - 0.082 * r
    v.camera.zoom = zoom
    v.camera.position.x = tall || !large ? 0 : -0.741 / zoom
    v.camera.position.y = tall && large ? -0.115 : 0
    v.amount = v.target = z === 83 ? 0.28 * ease : z === 6 ? 0.16 * ease : 0
    m.update?.(1.6 + f / 30, v.amount, { x: 0, y: 0 })
    if (z === 83 && gesture)
      pointer = [gesture.x, gesture.y, ramp(0.12, 0.2, t) * (1 - ramp(0.78, 0.85, t)), ramp(0.17, 0.38, t)]
    backdrop(large && !tall ? 0.695 * W : 0.5 * W, tall && large ? 0.405 * H : 0.478 * H)
  } else {
    ctx.fillStyle = ink
    ctx.fillRect(0, 0, W, H)
    if (z === 119) {
      const to = 1 + Math.round(t * 389)
      while (tick < to) {
        m.dip(depth(tick / 389))
        tick++
      }
      v.pivot.rotation.set(0.01, 0.049 + 0.097 * r, 0)
      v.camera.zoom = (tall ? 2.24 : 2.19) + 0.47 * t + 0.15 * ramp(0.79, 1, t)
      v.camera.position.set(-0.063, (tall ? 0.135 : 0.247) + 0.252 * ramp(0.72, 1, t), 5)
      m.focalDepth = 0.038
    } else if (z === 47) {
      v.pivot.rotation.set(0.028, -0.11 + 0.23 * r, 0)
      m.seek(0.18 + 0.76 * t)
      v.camera.zoom = (tall ? 3.52 : 3.56) + 0.19 * r
      v.camera.position.set(0.096, tall ? 0.149 : 0.174, 5)
      m.focalDepth = 0.088
    } else {
      const k = z === 19
      const p = k ? 0.276 + 0.407 * t + 0.032 * Math.sin(t * 2 * Math.PI) : 0.046 + 0.386 * t
      v.pivot.rotation.set(k ? -0.196 : 0, k ? -0.122 + 0.185 * r : 0.116 * r, 0)
      m.setND?.(ramp(0.27, 0.55, t))
      m.seek(p)
      v.pivot.updateMatrixWorld(true)
      const point = m.focusPoint.clone().applyMatrix4(m.root.matrixWorld)
      v.camera.zoom = k ? (tall ? 2.77 : 2.74) * (1 - 0.217 * ramp(0.396, 0.506, p)) : tall ? 3.6 : 3.25
      v.camera.zoom *= 1 + r * 0.098
      v.camera.position.set(point.x * (k ? 0.7 : 1), point.y - (tall ? 0.066 : 0), 5)
      m.focalDepth = point.z
    }
  }
  v.camera.updateProjectionMatrix()
  v.render()
  ctx.drawImage(v.canvas, 0, 0, W, H)
  if (z === 119) {
    const p = m.handle.object.localToWorld(new Vector3(0, 0.029, 0.055)).project(v.camera)
    const second = t > 0.5
    const a = second ? 0.63 : 0.024
    const b = second ? 0.9 : 0.31
    pointer = [
      ((p.x + 1) * W) / 2,
      ((1 - p.y) * H) / 2,
      ramp(a, a + 0.037, t) * (1 - ramp(b, b + 0.049, t)),
      ramp(a, a + 0.19, t),
    ]
  }
  type(z, t)
  if (pointer) ring(...pointer)
  return plate.toDataURL('image/jpeg', 0.969).split(',')[1]
}
// One revolution of the light and camera around a resting view. The first
// sample is deliberately not repeated at the seam of the animated WebP.
function bismuthLoop(i, n) {
  configure(83)
  const a = (2 * Math.PI * i) / n
  v.pivot.rotation.set(-0.16 + 0.158 * Math.cos(a), -0.09 + 0.45 * Math.sin(a), 0.045 * Math.sin(a))
  v.camera.zoom = 1.015 + 0.045 * Math.cos(a)
  v.camera.position.set(0.03, -0.04, 5)
  v.relight(21 * Math.cos(a + 0.86))
  v.amount = v.target = 0.175 + 0.141 * Math.sin(a)
  v.model.update?.(2 + Math.sin(a), v.amount, { x: 0, y: 0 })
  v.camera.updateProjectionMatrix()
  v.render()
  backdrop(W * 0.5, H * 0.42)
  ctx.drawImage(v.canvas, 0, 0, W, H)
  return plate.toDataURL('image/jpeg', 0.988).split(',')[1]
}
window.film = { frame, configure, bismuthLoop }
