import * as T from 'three'
import { PI, cos, sin, TAU, mesh, paint, lathe, glass } from './exhibit-tools.js'
import { field, fb, rn, brushed, patterned } from './exhibit-finish.js'

// An unevenly torn, loosely crimped metal collar. The rolled shoulder folds
// down in front of the beaker and catches two different reflection lobes.
export function chill(root, tex) {
  const foil = brushed(paint(0xcfcece, 0.838, 0.315, { side: T.DoubleSide }), 0.66)
  const skirt = new T.CylinderGeometry(0.886, 0.843, 1, 184, 62, true)
  const p = skirt.attributes.position,
    uv = skirt.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const t = uv.getX(i) * TAU,
      h = uv.getY(i),
      x = sin(t),
      z = cos(t)
    const fold = fb(x * 4 + h, z * 4, h * 4)
    const crease = Math.abs(fb(x * 8 + h * 2, z * 8, h * 2))
    const tooth = fb(x * 32, h * 14, z * 32)
    const R = 0.865 + 0.034 * fold + 0.073 * crease - 0.014 * Math.abs(tooth) + 0.023 * h ** 9
    const hem = 0.331 + 0.173 * z + 0.13 * cos(t * 4 + 0.58) + 0.152 * fb(x * 2, 5, z * 2)
    const y = hem + (1.123 - hem) * h + 0.022 * fold + 0.018 * tooth * (1 - h) ** 4
    p.setXYZ(i, x * R, y, z * R)
  }
  skirt.computeVertexNormals()
  mesh(root, skirt, foil)
  const ice = patterned(
    paint(0xd9f4ff, 0.042, 0.605, { transparent: true, depthWrite: false, side: T.FrontSide }),
    `
   vec2 face=vec2(exP.x+.631*exP.z,exP.y-.25*exP.z);
   float powder=exF(face*7.311);
   float frost=exN(face*173.);
   float dew=smoothstep(.62,.7,exF(face*31.3));
   normal=normalize(normal+vec3(.11*frost,.07*dew,.08*powder));`,
    `
   float fres=1.-max(0.,dot(normal,normalize(vViewPosition)));
   float mask=.29+.34*powder+.18*frost+dew*.19+.39*fres;
   mask*=.34+.69*smoothstep(.01,.41,exP.y+.113*powder)+.44*(1.-smoothstep(-1.,-.48,exP.y-.12*powder));
   diffuseColor.a=clamp(mask,.12,.79);
   outgoingLight*=.53+.28*frost;
 `,
  )
  lathe(root, ice, [
    [0.796, -1.088],
    [0.805, -1.012],
    [0.805, 0.982],
  ]).renderOrder = 8
  // Translucent plumes from actual points on the lower rim. Each puff is
  // softened and modulated by flowing density fields before compositing.
  const rand = rn(8),
    smoke = []
  for (let i = 0; i < 24; i++) {
    const th = i * 2.399,
      rate = 0.151 + rand() * 0.241
    const m = new T.ShaderMaterial({
      uniforms: { age: { value: 0 }, density: { value: 0 } },
      transparent: true,
      depthWrite: false,
      side: T.FrontSide,
      vertexShader: `varying vec2 st;
       void main(){st=uv-.5;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);
       c.xy+=position.xy*vec2(length(modelViewMatrix[0].xyz),length(modelViewMatrix[1].xyz));
       gl_Position=projectionMatrix*c;}`,
      fragmentShader:
        field +
        `
       varying vec2 st;uniform float age,density;
       void main(){
         vec2 p=st*vec2(3.8,4.6)+vec2(age,-age*.83);
         float swirl=exF(p+1.7*vec2(exN(.62*p),exN(.74*p+1.)));
         float f=max(0.,.98-length(st)*2.);
         float d=density*pow(f,1.6)*smoothstep(.08,.764,swirl);
         gl_FragColor=vec4(.569,.743,.826,d);
         #include <colorspace_fragment>
       }`,
    })
    const o = mesh(root, new T.PlaneGeometry(1, 1), m)
    o.userData.skipBounds = true
    o.renderOrder = 10
    smoke.push({ o, th, rate, offset: rand() })
  }
  return (t, d) => {
    for (let { o, th, rate, offset } of smoke) {
      const phase = (t * (rate + d * 0.113) + offset) % 1
      const r = 0.75 + 0.61 * phase
      const v = 0.66 + phase * 0.53
      o.position.set(cos(th) * r, -0.982 + phase * 0.2 + 0.15 * sin(th + phase * 4), sin(th) * r)
      o.scale.set(v * 1.35, v * 0.88, 1)
      o.material.uniforms.age.value = phase * 0.78 + th
      o.material.uniforms.density.value = (0.32 + 0.42 * d) * sin(phase * PI)
    }
  }
}
export function graduated(g, r, y, rows, increment, side, ink = '#d8edf7') {
  if (typeof document === 'undefined') return
  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 768
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = ink
  ctx.strokeStyle = ink
  ctx.lineWidth = 4
  ctx.font = '500 40px sans-serif'
  ctx.textBaseline = 'middle'
  for (let i = 0; i < rows.length; i++) {
    const y = ((i + 0.5) * 768) / rows.length
    const has = !!rows[i]
    ctx.fillRect(has ? 24 : 71, y, has ? 134 : 87, 4)
    if (has) ctx.fillText(rows[i], 177, y)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const m = new T.MeshBasicMaterial({ map, transparent: true, opacity: 0.61, depthWrite: false })
  mesh(
    g,
    new T.CylinderGeometry(r, r, rows.length * increment, 52, 1, true, side - 0.58, 1.16),
    m,
    0,
    y,
  ).renderOrder = 9
}
