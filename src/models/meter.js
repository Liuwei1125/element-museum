import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// The values belong to the photographed LCD. They are not live measurements.
function display() {
  const canvas = document.createElement('canvas')
  canvas.width = 800
  canvas.height = 744
  const c = canvas.getContext('2d')
  const color = c.createLinearGradient(0, 0, 490, 760)
  color.addColorStop(0, '#a8bdb0')
  color.addColorStop(0.49, '#bbd1c4')
  color.addColorStop(1, '#d8ded0')
  c.fillStyle = color
  c.fillRect(0, 0, 800, 744)
  c.lineWidth = 46
  c.shadowColor = '#132123ec'
  c.shadowOffsetX = 14
  c.shadowOffsetY = 20
  c.shadowBlur = 33
  c.strokeStyle = '#344243'
  c.strokeRect(-23, -23, 846, 790)
  c.fillStyle = '#223334'
  c.shadowColor = '#10202540'
  c.shadowOffsetX = 4
  c.shadowOffsetY = 5
  c.shadowBlur = 5
  c.beginPath()
  c.arc(711, 79, 12, 0, 2 * Math.PI)
  c.fill()
  function print(s, x, y, size) {
    c.font = 'bold ' + size + 'px Arial'
    c.fillText(s, x, y)
  }
  function unit(x, y, scale) {
    c.save()
    c.translate(x, y)
    c.scale(scale, scale)
    print('Bq', 0, 0, 53)
    print('m³', 0, 61, 48)
    c.fillRect(-5, 13, 78, 7)
    c.restore()
  }
  function digit(x, y, s, v) {
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    const line = (x, y, vert) => {
      c.save()
      c.translate(x, y)
      if (vert) c.rotate(Math.PI / 2)
      c.beginPath()
      for (const [i, j] of [
        [0, 0],
        [12, -11],
        [72, -11],
        [84, 0],
        [72, 11],
        [12, 11],
      ])
        c.lineTo(i, j)
      c.closePath()
      c.fill()
      c.restore()
    }
    if (v !== 1) line(13, 0)
    line(103, 6, true)
    if (v === 2) {
      line(13, 98)
      line(7, 106, true)
      line(13, 194)
    } else line(103, 106, true)
    c.restore()
  }
  print('LONG TERM AVERAGE', 43, 169, 61)
  digit(358, 215, 0.996, 1)
  digit(503, 215, 0.996, 7)
  unit(667, 297, 1)
  print('SHORT TERM AVERAGE', 43, 508, 49)
  digit(422, 548, 0.73, 2)
  digit(527, 548, 0.73, 2)
  unit(660, 602, 0.88)
  digit(83, 550, 0.396, 7)
  print('DAYS', 57, 692, 36)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
export function meter() {
  const root = new T.Group()
  const p = (color, metalness, roughness) => new T.MeshStandardMaterial({ color, roughness, metalness })
  const rubber = p(0x211f21, 0.23, 0.37),
    seam = p(0x08090d, 0.15, 0.5)
  const bezel = p(0xb9c3d1, 0.505, 0.56)
  function satin(material, k) {
    material.onBeforeCompile = (s) => {
      s.vertexShader =
        'varying vec3 casing;\n' +
        s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncasing=position;')
      s.fragmentShader =
        'varying vec3 casing;\n' +
        s.fragmentShader.replace(
          '#include <roughnessmap_fragment>',
          `
     #include <roughnessmap_fragment>
     vec3 p=fract(floor(casing*396.)*.1031);
     p+=dot(p,p.yzx+33.33);
     float textureGrit=fract((p.x+p.y)*p.z)-.5;
     roughnessFactor+=textureGrit*.128;
     diffuseColor.rgb*=1.+textureGrit*${k}.0*.075;`,
        )
    }
    material.customProgramCacheKey = () => 'meter' + k
  }
  satin(bezel, 3)
  satin(rubber, 4)
  const put = (geom, mat, x, y, z) => {
    const obj = new T.Mesh(geom, mat)
    root.add(obj)
    obj.position.set(x, y, z)
    return obj
  }
  function frame(w, h, r) {
    const f = new T.Shape(),
      l = w / 2,
      b = h / 2
    f.moveTo(-l + r, -b)
    f.lineTo(l - r, -b)
    f.quadraticCurveTo(l, -b, l, -b + r)
    f.lineTo(l, b - r)
    f.quadraticCurveTo(l, b, l - r, b)
    f.lineTo(-l + r, b)
    f.quadraticCurveTo(-l, b, -l, b - r)
    f.lineTo(-l, -b + r)
    f.quadraticCurveTo(-l, -b, -l + r, -b)
    return f
  }
  function shell(shape, depth, edge, mat, z) {
    put(
      new T.ExtrudeGeometry(shape, {
        depth,
        bevelThickness: edge,
        bevelSize: edge,
        bevelSegments: 6,
        curveSegments: 10,
      }),
      mat,
      0,
      0,
      z,
    )
  }
  shell(frame(1.332, 2.173, 0.174), 0.088, 0.072, rubber, -0.159)
  shell(frame(1.422, 2.281, 0.195), 0.027, 0.012, seam, -0.015)
  shell(frame(1.32, 2.164, 0.172), 0.097, 0.079, rubber, 0.081)
  const cut = frame(1.258, 2.091, 0.126)
  const hole = frame(1.044, 0.992, 0.017)
  for (const curve of hole.curves) for (const v of ['v0', 'v1', 'v2']) if (curve[v]) curve[v].y += 0.329
  cut.holes.push(hole)
  shell(cut, 0.011, 0.004, bezel, 0.262)
  const screen = new T.MeshStandardMaterial({
    color: 0xc7e5d9,
    roughness: 0.566,
    metalness: 0.08,
    map: display(),
    envMapIntensity: 0.63,
  })
  put(new T.PlaneGeometry(1.069, 1.01), screen, 0, 0.329, 0.259)
  const rim = new T.MeshPhysicalMaterial({
    color: 0xb7daef,
    roughness: 0.157,
    transparent: true,
    opacity: 0.055,
    depthWrite: false,
    clearcoat: 1,
  })
  put(new T.PlaneGeometry(1.044, 0.992), rim, 0, 0.329, 0.271)
  for (let i = 0; i < 9; i++)
    put(new RoundedBoxGeometry(0.047, 0.08, 0.018, 2, 0.007), seam, (i - 4) * 0.098, 1.152, 0.104)
  put(new RoundedBoxGeometry(0.724, 1.331, 0.028, 4, 0.014), seam, 0, 0.01, -0.23)
  put(new RoundedBoxGeometry(0.71, 1.32, 0.028, 4, 0.012), rubber, 0, 0.01, -0.233)
  for (const x of [-0.544, 0.544])
    for (const y of [-0.932, 0.932])
      put(new T.CylinderGeometry(0.042, 0.042, 0.024, 32), seam, x, y, -0.231).rotation.x = Math.PI / 2
  root.rotation.set(-0.396, 0.163, 0.7, 'XZY')
  return { root, exposure: 0.84, title: '数字式氡浓度探测器', focus: 0.195 }
}
