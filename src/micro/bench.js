// The same exhibit factories and optics as the main gallery, with an independent
// camera. One reusable WebGL context for all macro inserts in a visit.
import * as T from 'three'
import { Viewer } from '../viewer.js'
import { specimen } from '../models/index.js'
import { experiment } from '../experiments/index.js'

export function makeBench(container) {
  let view, renderer, surface, labMap, cabinet
  function detach() {
    if (view) {
      view.releaseSlot()
      const o = view.optics
      o?.buffers?.forEach((b) => b.dispose())
      o?.source?.dispose()
      o?.range?.dispose()
      o?.rangeMat?.dispose()
      o?.quad?.geometry.dispose()
      o?.quad?.material.dispose()
      view = null
    }
    container.replaceChildren()
  }
  function load(id, sample = false) {
    detach()
    const c = document.createElement('canvas')
    c.className = 'mw-photo'
    c.tabIndex = 0
    container.append(c)
    if (!renderer) {
      surface = document.createElement('canvas')
      renderer = new T.WebGLRenderer({ canvas: surface, alpha: true, antialias: true })
      renderer.setClearColor(0, 0)
      renderer.toneMapping = T.ACESFilmicToneMapping
    }
    // The on-screen camera has its own gesture handlers. Copy only dirty
    // frames to it so paused macro images never depend on WebGL back buffers.
    const ctx = c.getContext('2d', { alpha: false })
    const v = (view = new Viewer(
      c,
      () => {
        v.dirty = true
      },
      { renderer, cabinet },
    ))
    v.onSite = labMap
    v.show(sample ? specimen(id) : experiment(id))
    labMap = v.onSite
    cabinet = v.cabinet
    v.input()
    v.look = false
    let w, h
    function draw(force = false, inset) {
      const width = c.clientWidth,
        height = c.clientHeight
      if (!width || !height) return
      if (width !== w || height !== h) {
        w = width
        h = height
        renderer.setPixelRatio(Math.min(1.8, Math.max(1.15, devicePixelRatio), 1160 / Math.max(w, h)))
        renderer.setSize(w, h, false)
        c.width = surface.width
        c.height = surface.height
        v.camera.aspect = w / h
        v.fit()
      }
      if (!force && !v.dirty && v.targetZoom === v.zoom) return
      v.camera.zoom = v.zoom = v.targetZoom
      v.camera.updateProjectionMatrix()
      if (inset) inset(renderer, w, h)
      else v.render()
      ctx.fillStyle = '#060911'
      ctx.fillRect(0, 0, c.width, c.height)
      ctx.drawImage(surface, 0, 0)
      v.dirty = false
      return true
    }
    return { v, c, model: v.model, draw }
  }
  return {
    load,
    detach,
    dispose() {
      detach()
      labMap?.dispose()
      cabinet?.dispose()
      renderer?.dispose()
      renderer?.forceContextLoss()
    },
  }
}
