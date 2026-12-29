import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { finishMachine } from './instrument-finish.js'
import { observationTube } from './transport154-cell.js'
import { opticalLever } from './transport154-lever.js'

// Both instruments stay in the lab when the linked view closes. Seeking in
// either direction recomputes every moving part from the same stored settings.
function instrument(root, handle, paint, defaults) {
  const settings = { ...defaults }
  let q = 0
  const setTransport = (value = {}) => {
    for (const key of Object.keys(defaults)) settings[key] = value[key] ?? defaults[key]
  }
  const seek = (t) => {
    q = T.MathUtils.clamp(t, 0, 1)
    paint({ ...settings, t: q })
  }
  seek(0)
  return {
    root,
    handle,
    seek,
    setTransport,
    labOptions: () => ({ transport: { q, settings: { ...settings } } }),
    configureLab: ({ transport } = {}) => setTransport(transport?.settings),
    resetLab: () => setTransport(),
  }
}

const add = (parent, item, x = 0, y = 0, z = 0) => {
  parent.add(item)
  item.position.set(x, y, z)
  return item
}
const group = (parent, ...xyz) => add(parent, new T.Group(), ...xyz)
const mesh = (parent, geo, m, ...xyz) => add(parent, new T.Mesh(geo, m), ...xyz)
const box = (g, m, w, h, d, ...xyz) =>
  mesh(g, new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d, 0.19) * 0.16), m, ...xyz)
const cyl = (g, m, r, h, ...xyz) => mesh(g, new T.CylinderGeometry(r, r, h, r > 0.3 ? 112 : 48), m, ...xyz)
const ring = (g, m, r, t, ...xyz) => mesh(g, new T.TorusGeometry(r, t, 8, r > 0.3 ? 120 : 52), m, ...xyz)
const metal = (color, roughness, metalness = 0.93) =>
  new T.MeshStandardMaterial({ color, roughness, metalness })

// Front-facing brushed metal nameplates, etched at high resolution. A headless
// catalog walk has no document or textures and can omit these markings.
function stamp(g, label, w, h, x, y, z, color = '#dce5e5') {
  if (typeof document === 'undefined') return
  const sheet = document.createElement('canvas')
  sheet.height = 108
  sheet.width = Math.round((108 * w) / h)
  const pen = sheet.getContext('2d')
  pen.fillStyle = color
  pen.textBaseline = 'middle'
  pen.textAlign = 'center'
  pen.font = '600 91px ui-monospace, Menlo, Consolas, monospace'
  pen.fillText(label, sheet.width / 2, 57, sheet.width)
  const map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const face = new T.MeshBasicMaterial({ map, transparent: true, opacity: 0.88, depthWrite: false })
  const plate = mesh(g, new T.PlaneGeometry(w, h), face, x, y, z)
  plate.renderOrder = 2
  return plate
}

function tooling() {
  const root = new T.Group()
  const alloy = metal(0xced6d9, 0.19)
  const brass = metal(0xe7b272, 0.21)
  const graphite = metal(0x2b3645, 0.31, 0.71)
  const obsidian = metal(0x090d15, 0.49, 0.21)
  const steel = metal(0x637388, 0.22)
  // Recessed hex socket and chamfered seat.
  function bolt(g, x, y, z, r = 0.034) {
    const shell = group(g, x, y, z)
    ring(shell, steel, r, 0.13 * r)
    cyl(shell, alloy, 0.89 * r, 0.23 * r).rotation.x = Math.PI / 2
    mesh(shell, new T.CylinderGeometry(r * 0.49, r * 0.49, 0.16 * r, 6), obsidian, 0, 0, 0.087 * r).rotation.x =
      Math.PI / 2
    return shell
  }
  function base(g, w, y, depth, sensor = false) {
    box(g, obsidian, w - 0.06, 0.07, depth - 0.04, 0, y - 0.093, 0)
    box(g, graphite, w, 0.168, depth, 0, y, 0)
    // Approximate the occlusion by the fittings and the changing distance
    // from the cantilever to the deck. The deck stays in object space.
    const table = steel.clone()
    const load = { value: 0 }
    table.customProgramCacheKey = () => (sensor ? 'optical-deck' : 'cell-deck')
    table.onBeforeCompile = (shader) => {
      shader.uniforms.deflection = load
      shader.vertexShader =
        'varying vec3 deckPoint;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ndeckPoint=position;')
      shader.fragmentShader =
        'varying vec3 deckPoint; uniform float deflection;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
          vec2 deck=deckPoint.xz;
          float shade;
          ${
            sensor
              ? `
          float frame=abs(dot(deck-vec2(1.26,.0),vec2(.7071,-.7071)));
          float support=length(deck-vec2(-.389,-.351));
          shade=.81*exp(-19.*max(.0,abs(deck.x+1.198)-.246));
          shade+=.77*exp(-14.*max(.0,frame-.047))+.71*exp(-21.*max(.0,support-.089));
          float blade=exp(-8.*deck.y*deck.y-1.7*deck.x*deck.x);
          float tip=length(max(abs(deck-vec2(.812,.0))-vec2(.126,.24),.0));
          shade+=.34*blade+.72*exp(-12.*tip)*pow(deflection,4.);
          `
              : `
          float fixture=max(.0,abs(abs(deck.x)-1.271)-.17);
          float lever=max(.0,abs(deck.x)-.751);
          shade=.83*exp(-29.*fixture)+.86*exp(-23.*lever-20.*max(.0,abs(deck.y-.105)-.247));
          shade+=.26*(1.-smoothstep(.0,.41,abs(deck.y)));
          `
          }
          outgoingLight*=1.-min(.91,shade);
          #include <opaque_fragment>
        `,
        )
    }
    box(g, table, w - 0.022, 0.034, depth - 0.018, 0, y + 0.092, 0)
    box(g, brass, w - 0.082, 0.007, 0.015, 0, y + 0.071, depth * 0.5 - 0.003)
    for (const k of [-1, 1]) {
      bolt(g, k * (w / 2 - 0.085), y - 0.008, depth * 0.5, 0.031)
      for (const j of [-1, 1]) {
        cyl(g, obsidian, 0.118, 0.054, k * (w / 2 - 0.229), y - 0.136, j * (depth * 0.5 - 0.154))
        cyl(g, steel, 0.116, 0.024, k * (w / 2 - 0.229), y - 0.121, j * (depth * 0.5 - 0.154))
      }
    }
    return load
  }
  return {
    root,
    group,
    mesh,
    cyl,
    ring,
    box,
    metal,
    alloy,
    brass,
    graphite,
    obsidian,
    steel,
    bolt,
    base,
    stamp,
  }
}

export function bromineCell() {
  const tools = tooling()
  const { handle, paint } = observationTube(tools)
  finishMachine(tools.root, 35)
  return instrument(tools.root, handle, paint, {
    left: 1,
    rate: 1,
    seed: 0,
    mode: 'all',
    selected: 2,
    speed: 1,
  })
}
export function hydrogenSensor() {
  const tools = tooling()
  const { handle, paint } = opticalLever(tools)
  return instrument(tools.root, handle, paint, { pressure: 1, mode: 'all', selected: 0, speed: 1 })
}
