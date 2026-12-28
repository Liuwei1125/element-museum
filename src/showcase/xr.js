import { WebGLRenderer } from 'three'
import { elements } from '../data/elements.ts'
import { tr, nameOf } from '../i18n/index.js'
import { createStage } from './xr-stage.js'

function message(error) {
  if (['NotAllowedError', 'SecurityError'].includes(error?.name))
    return tr(
      '设备未授权空间展示。允许此页面使用 XR 后可以重试。',
      'XR access was not granted. Allow XR for this page to try again.',
    )
  if (error?.name === 'InvalidStateError')
    return tr('请先结束设备上其他沉浸式会话。', 'End any other immersive session before trying again.')
  if (error?.name === 'NotSupportedError')
    return tr('此设备暂不支持所选模式。', 'This mode is currently unavailable on the device.')
  return tr(
    '空间展示暂不可用。请检查设备连接和图形支持。',
    'Cannot open the exhibit. Check the device connection and graphics support.',
  )
}

function overlay(parent) {
  const root = document.createElement('div')
  root.dataset.xrOverlay = ''
  root.style.cssText =
    'position:fixed;inset:0;z-index:2147483640;pointer-events:none;color:white;background:transparent'
  const bar = document.createElement('div')
  bar.style.cssText =
    'position:absolute;inset:max(16px,env(safe-area-inset-top)) 12px auto;max-width:560px;margin:auto;display:flex;align-items:center;gap:8px;justify-content:center;flex-wrap:wrap;background:#071321e6;border:1px solid #b5e5fa55;border-radius:15px;padding:12px 15px;font:500 14px/1.5 system-ui;text-align:center'
  const text = document.createElement('span')
  text.setAttribute('role', 'status')
  text.style.flex = '1 1 240px'
  bar.append(text)
  root.append(bar)
  parent.append(root)
  const action = (name, label) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.dataset.xrAction = name
    b.textContent = label
    b.hidden = true
    b.style.cssText =
      'pointer-events:auto;padding:0 14px;height:40px;min-width:50px;width:auto;font:500 14px system-ui;background:#183444;color:white;border:1px solid #95d3e3aa;border-radius:16px'
    b.addEventListener('beforexrselect', (e) => e.preventDefault())
    bar.append(b)
    return b
  }
  return {
    text,
    root,
    place: action('place', tr('放在前方', 'Place ahead')),
    again: action('again', tr('重新放置', 'Move')),
    spin: action('spin', tr('旋转', 'Turn')),
    exit: action('exit', tr('退出', 'Exit')),
  }
}

function cancelHit(source) {
  // A source is also cancelled automatically by the device on native exit.
  try {
    source?.cancel()
  } catch {}
}

function begin({ xr, ar, element, parent, done }) {
  const ui = overlay(parent)
  const mode = ar ? 'immersive-ar' : 'immersive-vr'
  const events = new AbortController()
  const { signal } = events
  const disposals = []
  let session,
    renderer,
    stage,
    source,
    ending = false,
    ended = false,
    notice = '',
    timeLimit
  const label = element.symbol + '  ' + nameOf(element)
  const status = (value) => {
    if (ui.text.textContent !== value) ui.text.textContent = value
  }
  const listen = (target, name, fn) => target.addEventListener(name, fn, { signal })
  const inactive = () => ending || ended
  function finish() {
    if (ended) return
    ended = true
    clearTimeout(timeLimit)
    events.abort()
    cancelHit(source)
    source = null
    for (const release of disposals.reverse()) {
      try {
        release()
      } catch {
        notice ||= message()
      }
    }
    ui.root.remove()
    queueMicrotask(() => done(notice))
  }
  function end(error) {
    if (inactive()) return
    ending = true
    if (error) notice = message(error)
    if (!session) {
      finish()
      return
    }
    renderer?.xr.setAnimationLoop(null)
    // Native "end" normally arrives before end() resolves. Clean up even
    // after the headset disconnects without resolving that promise.
    timeLimit = setTimeout(finish, 2500)
    try {
      session.end().then(finish, finish)
    } catch {
      finish()
    }
  }
  function refresh() {
    if (inactive() || !stage) return
    ui.again.hidden = ui.spin.hidden = !stage.placed
    ui.place.hidden = stage.placed || !ar
    ui.spin.textContent = stage.spin ? tr('暂停', 'Pause') : tr('旋转', 'Turn')
    if (!stage.placed && ar) {
      status(
        label +
          ' · ' +
          (stage.hit
            ? tr('轻触把标本放在圆环处', 'Tap to place at the ring')
            : source
              ? tr('移动设备寻找水平表面', 'Scan a level surface')
              : tr('尚未检测到平面，轻触放在前方', 'No plane yet. Tap to place ahead')),
      )
    } else
      status(
        label +
          ' · ' +
          tr(
            '三维模拟，比例经过调整。可用设备系统键退出。',
            '3D simulation, not to scale. Use the system control to exit.',
          ),
      )
  }
  function toggle() {
    if (stage.placed) stage.toggle()
    else if (!stage.place(!stage.hit)) return
    refresh()
  }
  function relocate() {
    if (ar) stage.reset()
    else stage.place(true)
    refresh()
  }
  async function hitTest() {
    if (!session.requestHitTestSource) return
    try {
      const space = await session.requestReferenceSpace('viewer')
      if (inactive()) return
      const result = await session.requestHitTestSource({ space })
      if (inactive()) return cancelHit(result)
      source = result
      refresh()
    } catch {
      // Hit testing is optional. A viewer-relative placement remains usable.
      refresh()
    }
  }
  function tick(time, frame) {
    if (inactive() || !frame) return
    try {
      const space = renderer.xr.getReferenceSpace()
      const pose = frame.getViewerPose(space)
      const previousHit = stage.hit,
        placed = stage.placed
      let hit
      if (source && !placed && pose) {
        try {
          for (const result of frame.getHitTestResults(source)) {
            const p = result.getPose(space)
            if (p?.transform.matrix[5] > 0.9) {
              hit = p
              break
            }
          }
        } catch {
          cancelHit(source)
          source = null
          refresh()
        }
      }
      stage.frame(time, pose, hit)
      if (previousHit !== stage.hit || placed !== stage.placed) refresh()
    } catch (error) {
      end(error)
    }
  }
  async function launch() {
    status(
      label +
        ' · ' +
        tr('按设备提示进入，用系统键退出', 'Follow the device prompt. Use system controls to exit.'),
    )
    ui.exit.hidden = false
    listen(ui.exit, 'click', () => end())
    listen(window, 'pagehide', () => end())
    try {
      // Invoke synchronously inside the original button's user gesture.
      const options = ar ? { optionalFeatures: ['hit-test', 'dom-overlay'], domOverlay: { root: ui.root } } : {}
      session = await xr.requestSession(mode, options)
      if (inactive()) {
        await session.end().catch(() => {})
        return
      }
      // Let Three's native end handler restore its render target first.
      listen(session, 'end', () => {
        ending = true
        queueMicrotask(finish)
      })
      // Resolve permissions and adapter migration before Three registers
      // its session loop. A denied reference space must leave no live GL.
      await session.requestReferenceSpace('local')
      if (inactive()) return
      const canvas = document.createElement('canvas')
      const context = canvas.getContext('webgl2', {
        alpha: true,
        xrCompatible: true,
        antialias: true,
        powerPreference: 'high-performance',
      })
      if (!context) throw Error('XR renderer unavailable')
      disposals.push(() => {
        renderer?.setAnimationLoop(null)
        renderer?.dispose()
        context.getExtension('WEBGL_lose_context')?.loseContext()
        canvas.width = canvas.height = 1
      })
      if (!context.getContextAttributes()?.xrCompatible) await context.makeXRCompatible()
      if (inactive()) return
      listen(canvas, 'webglcontextlost', () => end(new Error('Context lost')))
      renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
      renderer.xr.enabled = true
      renderer.xr.setReferenceSpaceType('local')
      stage = createStage(renderer, element, ar, disposals, !session.domOverlayState)
      await renderer.xr.setSession(session)
      if (inactive()) return
      listen(session, 'select', toggle)
      listen(session, 'squeeze', relocate)
      listen(ui.place, 'click', () => {
        stage.place(true)
        refresh()
      })
      listen(ui.again, 'click', relocate)
      listen(ui.spin, 'click', toggle)
      renderer.xr.setAnimationLoop(tick)
      refresh()
      if (ar) void hitTest()
    } catch (error) {
      end(error)
    }
  }
  void launch()
  return () => end()
}

export function attachXR({ host, getZ }) {
  host.hidden = true
  let xr
  try {
    xr = navigator.xr
  } catch {
    return () => {}
  }
  if (!xr?.isSessionSupported || !xr.requestSession || !window.isSecureContext) return () => {}
  const events = new AbortController()
  const buttons = []
  const parent = host.closest('dialog') || document.body
  let stop,
    disposed = false,
    cycle = 0,
    pendingChange = false,
    toast,
    timer
  function clear() {
    clearTimeout(timer)
    toast?.root.remove()
    toast = null
  }
  async function probe() {
    if (stop) {
      pendingChange = true
      return
    }
    pendingChange = false
    const token = ++cycle
    const modes = ['ar', 'vr']
    const supported = await Promise.all(
      modes.map(async (kind) => {
        try {
          return await xr.isSessionSupported('immersive-' + kind)
        } catch {
          return false
        }
      }),
    )
    if (disposed || stop || token !== cycle) return
    for (const b of buttons) b.remove()
    buttons.length = 0
    for (const [i, kind] of modes.entries()) {
      if (supported[i] !== true) continue
      const ar = kind === 'ar',
        b = document.createElement('button')
      b.type = 'button'
      b.dataset.xr = kind
      b.title = ar
        ? tr('在周围空间放置标本，使用系统键退出', 'Place a specimen in AR. Use system controls to exit.')
        : tr('在 VR 中近观标本，使用系统键退出', 'Inspect in VR. Use system controls to exit.')
      b.setAttribute('aria-label', kind.toUpperCase() + ' · ' + b.title)
      b.textContent = kind.toUpperCase()
      b.onclick = (event) => {
        event.stopPropagation()
        if (disposed || stop) return
        const element = elements[Number(getZ()) - 1]
        if (!element) return
        clear()
        for (const button of buttons) button.disabled = true
        stop = begin({
          xr,
          ar,
          element,
          parent,
          done: (notice) => {
            stop = null
            if (disposed) return
            for (const button of buttons) button.disabled = false
            if (notice) {
              toast = overlay(parent)
              toast.text.textContent = notice
              timer = setTimeout(clear, 4500)
            }
            if (pendingChange) void probe()
            else b.focus({ preventScroll: true })
          },
        })
      }
      host.append(b)
      buttons.push(b)
    }
    host.hidden = !buttons.length
  }
  xr.addEventListener?.('devicechange', probe, { signal: events.signal })
  void probe()
  return () => {
    if (disposed) return
    disposed = true
    events.abort()
    clear()
    stop?.()
    for (const b of buttons) {
      b.onclick = null
      b.remove()
    }
    host.hidden = true
  }
}
