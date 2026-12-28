import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

// Crystal growth in a local, almost orthogonal frame. Each terrace is a
// broken or closed ledge, with its own rim radius, fault offset and oxide film.
// Voxelize the ledges in crystal space so the darkening inside each
// recess remains attached as the viewer moves, even in a macro view.
function growthField() {
  const N = 112,
    stride = N * N,
    vol = new Uint8Array(N ** 3)
  const xform = new T.Matrix4(),
    v = new T.Vector3(),
    bounds = new T.Box3()
  const toGrid = (t) => Math.max(0, Math.min(N - 1, Math.floor((t / 4 + 0.5) * N)))
  function stamp(mat, x, y, z, w, h, d) {
    xform.copy(mat).invert()
    bounds.min.set(x - w / 2, y - h / 2, z - d / 2)
    bounds.max.set(x + w / 2, y + h / 2, z + d / 2)
    bounds.applyMatrix4(mat)
    const [ax, ay, az] = bounds.min.toArray().map(toGrid),
      [bx, by, bz] = bounds.max.toArray().map(toGrid)
    for (let k = az; k <= bz; k++)
      for (let j = ay; j <= by; j++)
        for (let i = ax; i <= bx; i++) {
          v.set(i + 0.5, j + 0.5, k + 0.5)
            .multiplyScalar(4 / N)
            .addScalar(-2)
            .applyMatrix4(xform)
          if (
            Math.abs(v.x - x) < w / 2 + 0.003 &&
            Math.abs(v.y - y) < h / 2 + 0.003 &&
            Math.abs(v.z - z) < d / 2 + 0.003
          )
            vol[i + j * N + k * stride] = 255
        }
  }
  function map() {
    const tex = new T.Data3DTexture(vol, N, N, N)
    tex.format = T.RedFormat
    tex.type = T.UnsignedByteType
    tex.generateMipmaps = true
    tex.minFilter = T.LinearMipmapLinearFilter
    tex.magFilter = T.LinearFilter
    tex.unpackAlignment = 1
    tex.needsUpdate = true
    return tex
  }
  return { stamp, map }
}
export function bismuth(cabinet = false) {
  const field = growthField()
  let seed = 23859
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const root = new T.Group(),
    parts = []
  function beam(matrix, x, y, z, w, h, d, b, film, occlusion) {
    field.stamp(matrix, x, y, z, w, h, d)
    const r = Math.min(w, h, d, b) * (cabinet ? 0.115 : 0.25)
    const g = new RoundedBoxGeometry(w, h, d, 1, r)
    const count = g.attributes.position.count
    const coat = new Float32Array(count * 3),
      st = new Float32Array(count * 3)
    const p = g.attributes.position
    const run = cabinet && new Float32Array(count)
    for (let j = 0; j < count; j++) {
      const X = p.getX(j),
        Y = p.getY(j),
        Z = p.getZ(j)
      if (cabinet) run[j] = w > h ? Y / h : X / w
      st.set([X / (w / 2), Y / (h / 2), Z / (d / 2)], j * 3)
      coat.set([film, occlusion, w > h ? X : Y], j * 3)
    }
    if (cabinet) g.setAttribute('run', new T.BufferAttribute(run, 1))
    g.setAttribute('coat', new T.BufferAttribute(coat, 3))
    g.setAttribute('st', new T.BufferAttribute(st, 3))
    g.rotateZ((rand() - 0.5) * 0.022)
      .rotateX((rand() - 0.5) * 0.027)
      .translate(x, y, z)
      .applyMatrix4(matrix)
    if (cabinet) {
      // Interrupted fronts and misregistered corners, correlated across each
      // ledge. Fracture is defined in crystal space, not UV or screen space.
      const t0 = rand() * 6.28,
        t1 = rand() * 4.1
      for (let k = 0; k < p.count; k++) {
        const px = p.getX(k),
          py = p.getY(k),
          pz = p.getZ(k)
        const shift = Math.sin(px * 27 + py * 23 + pz * 7 + t0)
        const skew = (Math.sin(py * 5 + t1) + Math.sin(px * 7 + pz * 9 + t1)) * 0.0021
        const fracture = matrix.elements[14] < 0.41 && b < 0.029 ? 0.013 : 0
        p.setXYZ(
          k,
          px + skew + fracture * shift,
          py + skew + shift * (0.0014 + fracture * 0.74),
          pz + (0.0041 + fracture * 0.91) * shift + skew,
        )
      }
    }
    parts.push(g)
  }
  function hopper(x, y, z, w, h, l, n, rx, ry, rz, hue, broken = 0) {
    // The archive sample has a dark supporting mass and one small bright
    // intergrowth overhanging it. Keep that silhouette distinct from the
    // larger experimental crystal which uses the same generator.
    const topFace = cabinet && z > 0.258 && Math.abs(ry) < 0.45
    if (topFace) {
      w *= 0.91
      h *= 0.89
      x = x * 0.847 + 0.056
      y = y * 0.81 - 0.072
      rz += 0.021 * Math.sin(18 * x - 4 * y)
    }
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)).setPosition(x, y, z)
    let cx = 0,
      cy = 0,
      top = 0
    const step = Math.min(w, h) / (2 * n + 0.8)
    const dx = (rand() - 0.5) * 0.44,
      dy = (rand() - 0.5) * 0.54
    for (let i = 0; i < n; i++) {
      const a = i / n,
        inc = step * (0.73 + 0.49 * rand()),
        b = inc * (cabinet ? 1.21 : 1.03)
      const d = (i === 0 ? l * 0.48 : (0.25 + rand() * 0.27) * l + 0.09) + (cabinet ? 0.039 : 0)
      const f = hue + (rand() - 0.5) * 0.084 + 0.15 * a
      const cut = topFace
        ? Math.min(0.84, broken * (0.17 + 0.65 * a) + 0.21 * (0.5 + 0.5 * Math.cos(3 * x + 1.5 * y + 2.4 * a)))
        : (broken * i) / n
      function bar(X, Y, W, H, miss = 0) {
        const zz = top + step * (rand() - 0.5) * 0.42
        const ox = f + rand() * 0.044
        const len = W > H ? W : H
        const lift = step * 0.05
        if (W > H) {
          X += miss * W * 0.5
          W *= 1 - miss
        } else {
          Y -= miss * H * 0.5
          H *= 1 - miss
        }
        beam(m, cx + X, cy + Y, zz - d / 2, W, H, d, step * 0.52, ox, 1 - a * 0.64)
        if (rand() < 0.82) {
          const span = 0.12 + rand() * 0.74
          const shift = (rand() - 0.5) * (1 - span) * len * 0.85
          beam(
            m,
            cx + X + (W > H ? shift : step * 0.09),
            cy + Y + (W > H ? -step * 0.09 : shift),
            zz - lift,
            W > H ? W * span : W * 0.67,
            W > H ? H * 0.63 : H * span,
            lift * 3,
            step * 0.1,
            ox + 0.03,
            0.94 - a * 0.5,
          )
        }
      }
      bar(0, (h - b) / 2, w, b)
      bar((w - b) / 2, 0, b, h - b)
      bar(0, -(h - b) / 2, w, b, cut)
      bar(-(w - b) / 2, 0, b, h - b * 0.95, cut * 0.8)
      if (i < 4 && w > step * 4) {
        for (let k = 0; k < 4; k++) {
          const edge = rand() > 0.5 ? 1 : -1
          const b0 = b * (0.1 + rand() * 0.4)
          if (rand() > 0.45)
            beam(
              m,
              cx + (rand() - 0.5) * w,
              cy + h * 0.5 * edge,
              top - b * rand() * 1.4,
              b * (0.2 + rand() * 2),
              b0,
              b * 1.4,
              b0,
              f + rand() * 0.14,
              0.89,
            )
          else
            beam(
              m,
              cx + w * 0.5 * edge,
              cy + (rand() - 0.5) * h,
              top - b * rand() * 1.3,
              b0,
              b * (0.2 + rand() * 1.7),
              b * 1.24,
              b0,
              f + rand() * 0.13,
              0.84,
            )
        }
      }
      top -= (l / n) * (0.52 + 0.73 * rand()) * (topFace ? 0.562 : cabinet ? 0.501 : 1)
      w -= inc * (cabinet ? 1.75 : 1.87)
      h -= inc * (cabinet ? 1.75 : 1.87)
      cx += dx * inc
      cy += dy * inc
      if (Math.min(w, h) < step * 1.6) break
    }
    beam(m, cx, cy, top - 0.15, w + step, h + step, 0.29, step, hue + 0.22, 0.38)
  }
  // A large growth centre and adjacent twins, smaller incomplete daughter crystals.
  if (cabinet) {
    // Intergrown blocks, several almost filled at the centre. The outside
    // ledges touch but their individual growth axes are slightly different.
    hopper(-0.62, 0.33, 0.916, 1.03, 0.856, 0.59, 6, 0.012, 0.045, 0.02, 0.075, 0.46)
    hopper(-0.042, 0.162, 0.77, 0.72, 0.94, 0.76, 4, -0.042, -0.157, 0.024, 0.225, 0.64)
    hopper(-0.18, -0.528, 0.88, 0.79, 0.731, 0.656, 5, 0.04, 0.113, 0.106, 0.09, 0.57)
    hopper(0.55, -0.64, 0.685, 0.68, 0.81, 0.53, 5, -0.11, 0.148, -0.045, 0.11, 0.46)
    hopper(0.713, 0.215, 0.737, 0.956, 0.962, 0.56, 6, -0.105, 0.14, 0.032, 0.14, 0.64)
    hopper(0.442, 0.89, 0.534, 1.216, 0.67, 0.39, 4, -0.006, 0.02, 0.08, 0.07, 0.56)
    hopper(-0.623, -0.895, 0.583, 0.76, 0.51, 0.442, 5, 0.1, 0.12, -0.136, 0.165, 0.18)
    hopper(-1.23, -0.51, 0.766, 0.506, 0.65, 0.57, 4, -0.06, -0.27, 0.018, 0.07, 0.37)
    hopper(-1.08, 1.07, 0.62, 0.48, 0.527, 0.567, 5, -0.09, 0.04, 0.07, 0.05, 0.46)
    hopper(-0.47, 0.955, 0.663, 0.825, 0.55, 0.49, 4, 0.039, 0.042, -0.09, 0.15, 0.53)
    hopper(1.23, -0.555, 0.502, 0.537, 0.891, 0.615, 5, 0.1, 0.2, 0.01, 0.09, 0.58)
    hopper(0.18, -1.045, 0.41, 0.556, 0.656, 0.591, 4, 0.116, 0.291, -0.032, 0.195, 0.47)
    hopper(-0.107, -0.046, 0.931, 0.315, 0.319, 0.291, 4, 0.049, -0.01, 0.014, 0.037, 0.6)
    hopper(-0.835, 0.171, 0.947, 0.37, 0.364, 0.237, 4, 0.12, -0.035, -0.014, 0.316, 0.452)
    hopper(0.893, -0.219, 0.872, 0.468, 0.388, 0.251, 4, 0.11, -0.21, 0.022, 0.285, 0.421)
    hopper(0.203, 0.658, 0.778, 0.499, 0.327, 0.314, 4, 0.01, -0.21, -0.02, 0.282, 0.633)
    for (let k = 0; k < 22; k++) {
      const t = (6.283 * k) / 22,
        x = Math.cos(t),
        y = Math.sin(t)
      hopper(
        x * (1.23 + rand() * 0.19),
        y * (1 + rand() * 0.109),
        0.28 + rand() * 0.156,
        0.18 + rand() * 0.45,
        0.164 + rand() * 0.352,
        0.27 + rand() * 0.32,
        3,
        x * 0.42,
        -y * 0.27,
        rand() * 0.63,
        0.12,
        0.61,
      )
    }
  } else {
    hopper(-0.32, 0.27, 0.65, 1.9, 1.65, 0.74, 9, 0.03, -0.02, 0.025, 0.09, 0.13)
    hopper(1.02, -0.44, 0.42, 1.08, 1.31, 0.71, 7, -0.01, 0.12, -0.045, 0.02)
    hopper(-0.65, -0.92, 0.35, 1.36, 0.87, 0.72, 6, 0.04, -0.02, 0.08, 0.16, 0.36)
    hopper(0.22, -0.7, 0.65, 0.66, 0.59, 0.48, 4, 0.06, 0.01, 0.02, 0.21)
    hopper(1.0, 0.4, 0.026, 0.71, 0.89, 0.52, 5, -0.14, 0.22, -0.035, 0.1, 0.23)
  }
  hopper(-0.68, 0.83, -0.32, 1.5, 0.83, 0.85, 5, -1.48, 0.04, 0.045, 0.12)
  hopper(0.34, 0.91, -0.43, 0.7, 0.9, 0.65, 5, -1.54, 0.01, -0.05, -0.03, 0.28)
  hopper(-1.15, -0.17, -0.15, 1.11, 1.46, 0.83, 7, -0.07, -1.64, -0.05, 0.14)
  hopper(-1.07, 0.76, 0.28, 0.49, 0.65, 0.51, 4, 0.05, -1.48, 0.1, 0.12)
  hopper(0.28, 0.15, -0.72, 1.82, 1.55, 1, 8, 0.13, 3.07, 0.1, 0.13)
  hopper(-0.78, -0.51, -0.65, 1.2, 1.08, 0.8, 6, 0, 3.2, 0.08, 0.21)
  hopper(0.7, -1.05, -0.14, 1.12, 0.95, 0.61, 5, 1.56, -0.06, -0.14, 0.05)
  hopper(0.01, -1.06, 0.25, 0.6, 0.44, 0.47, 4, 1.44, 0, 0.04, -0.02)
  hopper(1.22, -0.3, -0.19, 0.89, 0.82, 0.62, 5, 0.06, 1.53, -0.075, 0.08)
  if (cabinet) {
    // Fractured metallic lamellae exposed around the supporting matrix.
    for (let j = 0; j < 282; j++) {
      const a = rand() * 6.283,
        r = 0.57 + 0.405 * rand()
      const x = r * Math.cos(a),
        y = r * Math.sin(a),
        h = Math.sqrt(1 - r * r)
      const cent = new T.Vector3(1.806 * x + 0.083 * y, 1.32 * y - 0.361 * x, 0.787 * h - 0.439)
      const mat = new T.Matrix4()
        .makeRotationFromEuler(new T.Euler(-y * 0.82, x * 0.74, 0.22 + rand() * 0.4))
        .setPosition(cent)
      const w = 0.045 + 0.485 * rand() ** 2,
        t = 0.021 + 0.119 * rand() ** 2
      beam(mat, 0, 0, 0, w, t, 0.149 + 0.297 * rand(), t * 0.21, 0.21 + rand() * 0.136, 0.5 + rand() * 0.29)
    }
  }
  const geom = mergeGeometries(parts)
  parts.forEach((g) => g.dispose())
  const mat = new T.ShaderMaterial({
    defines: cabinet ? { ARCHIVE: 1 } : {},
    uniforms: {
      archiveRoom: { value: null },
      growth: { value: field.map() },
      film: { value: 0 },
      turn: { value: 0 },
      azimuth: { value: 0 },
    },
    vertexShader: `
    attribute vec3 coat,st; varying vec3 P,N,V,C,U,G;
    #ifdef ARCHIVE
      attribute float run; varying float widthCoord;
    #endif
    void main(){
      P=position; G=normal; C=coat; U=st;
      #ifdef ARCHIVE
        widthCoord=run;
      #endif
      vec4 pos=modelViewMatrix*vec4(P,1.);
      V=-pos.xyz;N=normalMatrix*normal;
      gl_Position=projectionMatrix*pos;
    }`,
    fragmentShader: `
   varying vec3 P,N,V,C,U,G;
   #ifdef ARCHIVE
     varying float widthCoord;
   #endif
   uniform float film,turn,azimuth;uniform sampler2D archiveRoom;
   uniform highp sampler3D growth;
   float occlusion(vec3 n){
      vec3 p=P*.25+.5;
      float a=textureLod(growth,p+n*.013,1.).r;
      float b=textureLod(growth,p+n*.032,2.25).r;
      float c=textureLod(growth,p+n*.053,3.35).r;
      return exp(-.92*a-.95*b-1.32*c);
   }
   float hash(vec2 p){
     vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
     p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);
   }
   float noise(vec2 p){
     vec2 i=floor(p),f=fract(p);
     f=f*f*(3.-2.*f);
     return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
   }
   vec3 palette(float h){
      // Thin-film colours fitted to the sequence on air-grown oxide.
      float t=fract(h+.1)*9.;
      vec3 gold=vec3(1.,.59,.086),a=vec3(.95,.187,.048),b=vec3(.83,.026,.22);
      vec3 c=vec3(.52,.036,.75),d=vec3(.12,.065,.87),e=vec3(.008,.36,1.);
      vec3 f=vec3(.028,.95,.97),g=vec3(.024,.65,.32),j=vec3(1.,.87,.24);
      if(t<1.)return mix(gold,a,t);
      if(t<2.)return mix(a,b,t-1.);
      if(t<3.)return mix(b,c,t-2.);
      if(t<4.)return mix(c,d,t-3.);
      if(t<5.)return mix(d,e,t-4.);
      if(t<6.)return mix(e,f,t-5.);
      if(t<7.)return mix(f,g,t-6.);
      if(t<8.)return mix(g,j,t-7.);
      return mix(j,gold,t-8.);
   }
   void main(){
     vec3 n=normalize(N),v=normalize(V);
     vec2 q=P.xy+P.z*vec2(.435,.85);
     float a=noise(q*14.),b=noise(q*54.),c=noise(q*170.);
     float fine=noise(q*530.);
     float band=noise(vec2(C.z*4.,(U.z+P.x*.025)*24.));
     float pits=smoothstep(.65,.94,b*.4+c*.6);
     #ifdef ARCHIVE
       float resolved=1.-smoothstep(.0017,.008,max(length(dFdx(q)),length(dFdy(q))));
       fine=mix(.5,fine,resolved);
       pits*=smoothstep(.48,.74,a)*(.19+.81*resolved);
       float trace=widthCoord+.023*(a-.5)+.012*(b-.5);
       float grain=noise(vec2(C.z*35.,trace*69.));
       float rib=(grain-.5)*(1.-smoothstep(.006,.023,fwidth(trace)));
       float height=.000226*rib+.000058*(fine-.5)+.00022*a-.00038*pits;
       vec3 dx=dFdx(-V),dy=dFdy(-V),du=cross(dy,n),dv=cross(n,dx);
       float det=dot(dx,du);
       vec3 slope=sign(det)*(du*dFdx(height)+dv*dFdy(height))/max(abs(det),1.e-9);
       n=normalize(n-slope/(1.+5.*length(slope)));
     #else
       n=normalize(n+vec3(a-.5,b-.5,c-.5)*(.036+pits*.44)+.04*(fine-.5));
     #endif
     vec3 r=reflect(-v,n);r.xz=mat2(cos(azimuth),sin(azimuth),-sin(azimuth),cos(azimuth))*r.xz;
     float fr=1.-max(0.,dot(v,n));
     float f=C.x+.137*P.x-.19*P.y+.15*P.z+.068*sin(2.7*P.x+1.55*P.y)+.04*a+.017*b+.021*band;
     f+=.24*fr+.038*turn+.31*film;
     vec3 metal=palette(f);
     float cut=noise(vec2(C.z*1.3,(U.z+P.x*.045)*94.));
     metal*=.89+.25*cut;
     metal+=vec3(.44,.21,.038)*pow(smoothstep(.75,1.,abs(U.y*U.z)),2.);
     float sheen=.38+.18*sin(r.x*6.+r.z*3.+turn)+.16*cos(r.y*10.-turn);
     float key=pow(max(dot(r,normalize(vec3(-.6,.8,.6))),0.),5.);
     float strip=smoothstep(.02,.075,abs(r.x+.55+.27*r.z-.09*sin(turn)));
     float light=pow(max(0.,dot(n,normalize(vec3(-.45,.85,.8)))),1.2);
     float softbox=1.-smoothstep(.035,.17,abs(r.y+.72-.17*sin(r.x*5.+turn)+.12*r.x));
     float ambient=.035+pow(sheen,2.)*.67+key*.38+.55*(1.-strip)+softbox*.6+.14*light;
     ambient*=.36+.76*smoothstep(-.36,.25,r.x*.45+r.z*.65-r.y*.5);
     vec3 d=1.-abs(U);
     float edge=min(min(max(d.x,d.y),max(d.y,d.z)),max(d.x,d.z));
     float contour=1.-smoothstep(.012,.135,edge);
     float flash=pow(max(0.,dot(r,normalize(vec3(.56,.61,.82)))),36.)+pow(max(0.,dot(r,normalize(vec3(-.49,.5,-.27)))),16.);
     float ao=C.y*(.91+.09*U.z)*(.72+.28*smoothstep(-1.,-.28,U.z));
     vec3 color=metal*(ambient+contour*.65)*ao;
     color+=vec3(.76,.9,1.)*(flash*.66+.022*pow(fr,3.)+softbox*.026+contour*(.085+flash*.75+key*.4))*ao;
     color*=.63+.19*b+.16*fine+.18*band-pits*.42;
     color*=.13+1.19*occlusion(normalize(G));
     color+=pow(fine,34.)*.25;
     #ifdef ARCHIVE
       float trench=smoothstep(.23,.8,noise(q*11.+.04*c)*.68+band*.32);
       vec2 uvBi=vec2(atan(r.z,r.x)/6.283185+.75,asin(clamp(r.y,-1.,1.))/3.14159+.5);
       float side=1.-smoothstep(.91,.988,abs(U.z));
       vec3 room=textureLod(archiveRoom,uvBi,1.2+.81*trench+1.5*pits+side).rgb;
       // Each ledge has a distinct film. Oxide bands narrow towards its rim.
       // Use transmitted angle, not pointer input, to vary the optical path.
       float rim=pow(abs(trace)*1.88,2.);
       float wave=(.71*trace+.39*rim+.089*trench+.115*noise(vec2(C.z*4.,trace*.46)));
       float zone=sin(P.x*4.35-P.y*3.64+C.x*15.65);
       float thickness=655.+202.*zone+89.*C.x+67.*P.y+48.*side+
         239.*wave+47.*trench+25.*rib+324.*film;
       float path=thickness*sqrt(.762+.238*pow(abs(dot(n,v)),2.));
       vec3 bands=cos(path*6.283185/vec3(652.,542.,446.)+1.23);
       vec3 oxide=vec3(.882,.771,.708)+bands*vec3(.693,.603,.561);
       float low=1.-smoothstep(.156,.71,P.z);

       float contrast=smoothstep(.28,.88,abs(G.z))*(1.-.42*side);
       float broad=smoothstep(-.12,.79,r.z-.71*r.y+.52*r.x);
       float window=smoothstep(.52,.87,r.x+r.y*.46);
       float split=fract(C.x*14.12);
       float gleam=(.34+.985*pow(broad,2.))*(.122+.88*smoothstep(.18,.76,split));
       vec3 reflected=room*.76+vec3(.034+.472*broad+.427*window+flash*1.78+softbox*.238);
       vec3 tint=mix(oxide,vec3(.48,.445,.467),.098+.72*low);
       float polished=smoothstep(.44,.94,noise(vec2(C.x*11.96, P.x*4.-P.y*1.741)));
       tint=mix(tint,vec3(.97,.93,.84),polished*.52*(1.-low));
       float metallic=1.-.803*low;
       float glancing=mix(.155,1.,contrast);
       ao=(.57+.52*C.y)*(.135+1.08*occlusion(normalize(G)));
       color=reflected*tint*ao*metallic*glancing*gleam;
       color*=.927+.124*c+.17*cut-.392*pits+.25*rib;
       color+=metallic*(.17+.83*ao)*contour*(.126+.65*flash+window*.38)*vec3(1.,.892,.786);
       color+=.012*pow(fr,2.)+pow(fine,28.)*.085;
       color+=low*vec3(.89,.83,.802)*(.02+flash*.283+window*.087+key*.051)*(.27+trench)*ao;
     #endif
     gl_FragColor=vec4(color,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`,
  })
  root.add(new T.Mesh(geom, mat))
  if (cabinet) {
    // A rough metallic matrix below the oxide-coated steps.
    const rock = mergeVertices(new T.IcosahedronGeometry(1, 68))
    const p = rock.attributes.position,
      noise = new ImprovedNoise()
    const colors = [],
      v = new T.Vector3()
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i)
      const x = v.x,
        y = v.y,
        z = v.z
      const field = (k) => noise.noise(k * x + 12, k * y, k * z)
      const grit = field(37),
        j = field(8),
        h = field(3)
      v.multiplyScalar(1 + 0.123 * h + 0.056 * j + 0.018 * grit)
      p.setXYZ(i, v.x * 1.903 + 0.113 * y + 0.072, v.y * 1.421 - 0.395 * x, v.z * 0.749 - 0.485)
      const k = 0.102 + 0.119 * j + 0.13 * grit + 0.032 * h
      colors.push(k * 0.88, k * 0.813, k * 0.765)
    }
    rock.computeVertexNormals()
    rock.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    root.add(
      new T.Mesh(
        rock,
        new T.MeshStandardMaterial({ color: 0xc7bdca, roughness: 0.34, metalness: 0.9, vertexColors: true }),
      ),
    )
    root.rotation.set(0.392, -0.374, 0.481, 'ZYX')
  } else root.rotation.set(0.31, -0.55, 0.49, 'ZYX')
  return {
    root,
    setLight(angle) {
      mat.uniforms.azimuth.value = angle
    },
    title: '虹彩阶梯晶体',
    note: '铋晶体的棱边比中心生长得更快，留下层层内凹的阶梯。转动晶体，或改变氧化膜厚度，观察干涉色的变化。',
    action: '改变膜厚',
    update(t, u, p) {
      mat.uniforms.film.value = u
      mat.uniforms.turn.value = p.x + 0.45 * p.y
    },
  }
}
