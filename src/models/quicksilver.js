import * as T from 'three'
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Reflect the room in camera space, and the tray and nearby drops in tray
// space. Rotating the sample should carry the reflected tray with it.
function liquidSurface() {
  return new T.ShaderMaterial({
    uniforms: {
      labMap: { value: null },
      yaw: { value: 0 },
      galleryLight: { value: false },
      origin: { value: new T.Vector3() },
      extent: { value: new T.Vector3() },
      drops: { value: Array.from({ length: 14 }, () => new T.Vector4()) },
    },
    vertexShader: `
   varying vec3 V,N,P;
   varying mat3 frame;
   uniform vec3 origin,extent;
   void main(){
     vec3 n=normal;
     vec4 p=vec4(position,1.);
     #ifdef USE_INSTANCING
       // Inverse transpose for the slight flattening of the smaller beads.
       mat3 a=mat3(instanceMatrix);
       n=a*(n/vec3(dot(a[0],a[0]),dot(a[1],a[1]),dot(a[2],a[2])));
       p=instanceMatrix*p;
       P=p.xyz;
     #else
       P=origin+position*extent;
     #endif
     frame=mat3(normalize(modelViewMatrix[0].xyz),normalize(modelViewMatrix[1].xyz),normalize(modelViewMatrix[2].xyz));
     vec4 mv=modelViewMatrix*p;
     V=-mv.xyz;N=normalMatrix*n;
     gl_Position=projectionMatrix*mv;
   }`,
    fragmentShader: `
   varying vec3 V,N,P;
   varying mat3 frame;
   uniform sampler2D labMap;
   uniform float yaw;
   uniform bool galleryLight;
   uniform vec4 drops[14];
   uniform vec3 extent;

   vec3 roomRay(vec3 d){
     d.xz=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*d.xz;
     return d;
   }
   vec3 studio(vec3 r, float blur){
     vec2 uv=vec2(atan(r.z,r.x)/6.283185+.75,asin(clamp(r.y,-1.,1.))/3.14159+.5);
     vec3 room=textureLod(labMap,uv,.7+blur*2.5).rgb;
     vec3 value=room/(1.+room*.08)*(.042+.114*smoothstep(-.18,.56,r.y))+.0035;
     // A pair of diffusers, the dark gap between them and an off-axis backlight.
     vec3 k=normalize(vec3(-.31,.827,-.476));
     vec3 a=normalize(cross(k,vec3(0.,0.,1.)));
     vec3 b=cross(k,a);
     vec2 at=vec2(dot(r,a)/.296,dot(r,b)/.19);
     float feather=.069+.27*blur;
     float cloth=1.-smoothstep(1.-feather,1.+feather,max(abs(at.x),abs(at.y)));
     float rib=smoothstep(.012,.035+.126*blur,abs(at.x-.27));
     value+=vec3(2.63,2.16,1.97)*cloth*(.48+.48*rib)*clamp(1.+.52*at.y,.5,1.55)*step(.05,dot(k,r));
     float strip=dot(r,normalize(vec3(.191,.764,-.616)));
     value+=vec3(.78,1.28,1.93)*smoothstep(.964-.032*blur,.994,strip);
     float shade=1.-smoothstep(.025,.122,abs(r.x-.147));
     value*=1.-.85*shade*smoothstep(-.5,-.02,r.y)*(1.-smoothstep(.51,.83,r.y));
     // A small bright opening behind the camera catches in the dark pupil.
     vec2 eye=(r.xy-vec2(.108,.467))*vec2(8.,5.3);
     float jamb=1.-smoothstep(.72,.86+.21*blur,max(abs(eye.x),abs(eye.y)));
     float bars=smoothstep(.036,.16+.12*blur,min(abs(eye.x+.34),abs(eye.x-.241)));
     value+=vec3(.245,.219,.188)*jamb*bars*smoothstep(-.97,.29,eye.y)*step(.4,r.z);
     value+=vec3(.135,.168,.19)*smoothstep(.983,.994,-.918*r.x-.364*r.z+.153*r.y);
     if (galleryLight) {
       // Broad overhead diffuser, the annular cove and repeated warm piers.
       // This model is seen from much further away on the public plinth.
       // Widen the lights by their pixel footprint to avoid subpixel sparkle.
       float y=clamp(r.y*.76-r.z*.65,-1.,1.);
       float phi=atan(r.x,.76*r.z+.65*r.y);
       float slot=smoothstep(.82-.42*blur,.98,cos(phi*12.));
       float falloff=smoothstep(-.65,.32,y);
       vec3 ceiling=vec3(.61,.75,.91)*(.085+.56*falloff);
       ceiling+=vec3(.92,.78,.58)*slot*(.29+.55*falloff);
       ceiling+=vec3(.97,1.,1.06)*smoothstep(.71-.12*blur,.86,y);
       ceiling+=vec3(.92,.83,.7)*(1.-smoothstep(.01,.054+.05*blur,abs(y-.62)));
       value+=ceiling;
     }
     return value;
   }
   void main(){
     vec3 n=normalize(N),v=normalize(V);
     #ifndef USE_INSTANCING
       // Evaluate the inverse-square field gradient at the pixel instead of
       // stretching a reflected window over each coarse triangle.
       vec3 slope=vec3(0.);
       for(int i=0;i<6;i++){
         vec3 delta=(P-drops[i].xyz)/extent;
         float r=drops[i].w/extent.x;
         float d2=max(.00001,dot(delta,delta));
         float w=r*r/d2;
         slope+=(w/d2)*delta*smoothstep(.22,.37,w);
       }
       if(dot(slope,slope)>.0001){
         vec3 liquid=normalize(frame*(slope/extent));
         n=normalize(mix(n,liquid,smoothstep(.006,.027,P.y)));
       }
     #endif
     float grazing=clamp(1.-abs(dot(v,n)),0.,1.);
     vec3 ray=reflect(-v,n);
     vec3 local=ray*frame;
     float blur=clamp(length(fwidth(ray))*1.89,0.,1.);
     vec3 reflected=studio(roomRay(ray),blur);
     // Finite plate with warm bounce. Edges and highlights depend on the
     // individual drop's position and height above the plate.
     float planeT=max(.0001,P.y)/max(.0001,-local.y);
     vec2 hit=P.xz+planeT*local.xz;
     float border=max(abs(hit.x)-1.18,abs(hit.y)-.956);
     float plate=(1.-smoothstep(-.14,.13,border))*(1.-smoothstep(-.37,-.008,local.y));
     float brush=.65+.35*smoothstep(-.65,.9,hit.x+.37*hit.y);
     float contact=smoothstep(.017,.165,planeT)*.39+.61;
     vec3 tray=vec3(.087,.061,.053)*brush*contact*(.49+.51*smoothstep(.02,.55,-local.y));
     tray+=vec3(.102,.082,.064)*exp(-abs(border)*31.);
     tray*=.8+.2*sin(3.15*hit.x+5.8*hit.y);
     tray+=vec3(.025,.018,.013)*smoothstep(.91,1.,-local.y);
     if (galleryLight) tray*=2.05;
     reflected=mix(reflected,tray,plate);
     // First reflected hit, using the main and eight large drops as spherical
     // proxies. The ray is bounded by the plate. No recursive texture pass.
     float limit=mix(4.,planeT,plate);
     vec4 nearest=vec4(0.);
     for(int i=0;i<14;i++){
       vec3 d=drops[i].xyz-P;
       float f=dot(local,d);
       float rad=drops[i].w;
       float edge=rad*rad-dot(d,d)+f*f;
       if(edge>0. && f>0.){
         float t=f-sqrt(edge);
         if(t>.003 && t<limit){
           nearest=drops[i];
           limit=t;
         }
       }
     }
     if(nearest.w>0.){
        vec3 other=normalize(P+local*limit-nearest.xyz);
        vec3 bounce=reflect(local,other);
        vec3 next=mix(studio(roomRay(frame*bounce),min(1.,blur+.37)),vec3(.087,.055,.038),1.-smoothstep(-.24,.04,bounce.y));
        reflected=next*.58;
     }
     reflected*=.53+.47*smoothstep(.0,.013,P.y);
     vec3 albedo=mix(vec3(.758,.754,.752),vec3(1.),pow(grazing,3.7));
     gl_FragColor=vec4(reflected*albedo,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`,
  })
}

function chamber(root) {
  const back = new T.MeshStandardMaterial({
    color: 0x835338,
    metalness: 0.68,
    roughness: 0.478,
    envMapIntensity: 0.632,
  })
  back.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 P,dX,dZ;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nP=position;dX=normalMatrix[0];dZ=normalMatrix[2];',
      )
    shader.fragmentShader =
      `
    varying vec3 P,dX,dZ;
    float hashQ(vec2 p){vec3 t=fract(p.xyx*vec3(.1031,.103,.0973));t+=dot(t,t.yzx+33.33);return fract((t.x+t.y)*t.z);}
    float mottled(vec2 p){
     vec2 f=fract(p);p=floor(p);f=f*f*(3.-2.*f);
     return mix(mix(hashQ(p),hashQ(p+vec2(1,0)),f.x),mix(hashQ(p+vec2(0,1)),hashQ(p+1.),f.x),f.y);
    }
   ` +
      shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
   #include <normal_fragment_maps>
   vec2 s=P.xz;
   float footprint=max(length(dFdx(s)),length(dFdy(s)));
   float focus=1.-smoothstep(.0006,.005,footprint);
   float rough=(mottled(611.*s)-.5)*focus+(mottled(222.*s)-.5)*.77;
   vec2 d=mat2(.47,.8827,-.8827,.47)*s;
   float cuts=mottled(vec2(d.x*14.,d.y*491.));
   float etch=smoothstep(.815,.94,cuts)*(.24+.76*focus);
   vec2 t=mat2(.93,.3676,-.3676,.93)*s;
   float worn=mottled(t*vec2(26.,257.)+1.4*mottled(s*7.2)+.64*rough);
   etch+=smoothstep(.72,.876,worn)*.482;
   float scuff=mottled(s*9.+mottled(d*vec2(12.,24.))*.4);
   etch*=.22+.78*scuff;
   float groove=mottled(s*vec2(22.,334.)+rough*.8);
   float rings=mottled(s*17.)*.122+.842;
   float shadow=1.-smoothstep(.72,1.16,max(abs(s.x),abs(s.y)*1.26));
   float soft=smoothstep(-.67,.55,s.x+.38*s.y+.32*cos(3.1*s.y));
   diffuseColor.rgb*=rings*(.81+rough*.41+.22*groove)*(.46+.54*shadow)*(.26+.85*soft);
   float abrasion=mottled(vec2(13.*s.x+26.*s.y,617.*s.y-72.*s.x));
   diffuseColor.rgb*=1.-.23*smoothstep(.772,1.,abrasion)-.27*etch;
   roughnessFactor+=.102*rough+.04*groove+.05*abrasion+.073*etch;
   normal=normalize(normal+normalize(dX)*(rough*.136+.114*etch)+normalize(dZ)*(.036*(groove-.5)+.037*etch));
   `,
      )
  }
  const pad = new T.Mesh(new RoundedBoxGeometry(2.36, 0.065, 1.912, 4, 0.024), back)
  pad.position.y = -0.033
  root.add(pad)
  const polished = new T.MeshStandardMaterial({
    color: 0xb8a18e,
    roughness: 0.18,
    metalness: 0.94,
    envMapIntensity: 0.64,
  })
  const pane = new T.MeshPhysicalMaterial({
    color: 0xe2cec4,
    metalness: 0.21,
    roughness: 0.096,
    opacity: 0.26,
    transparent: true,
    depthWrite: false,
    clearcoat: 1,
    side: T.DoubleSide,
  })
  for (let i = 0; i < 4; i++) {
    const g = new T.Group(),
      isLong = i % 2 === 0
    g.rotation.y = (i * Math.PI) / 2
    const length = isLong ? 2.345 : 1.894,
      z = isLong ? 0.945 : 1.167
    const rim = new T.Mesh(new RoundedBoxGeometry(length, 0.137, 0.019, 3, 0.007), pane)
    rim.position.set(0, 0.049, z)
    g.add(rim)
    for (const y of [0.119, 0.005]) {
      const edge = new T.Mesh(
        new RoundedBoxGeometry(length, y > 0.01 ? 0.006 : 0.009, 0.014, 2, 0.003),
        polished,
      )
      edge.position.set(0, y, z)
      g.add(edge)
    }
    root.add(g)
  }
}
export function mercury() {
  const root = new T.Group()
  chamber(root)
  const mat = liquidSurface()
  const pack = new MarchingCubes(72, mat, false, false, 25600)
  const field = 0.529
  pack.scale.set(field, field * 0.926, field)
  pack.position.set(-0.114, 0, 0.038)
  mat.uniforms.origin.value = pack.position
  mat.uniforms.extent.value = pack.scale
  const drops = mat.uniforms.drops.value
  root.add(pack)
  let seed = 821
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const main = [
    [-0.076, 0.04, 0.129],
    [-0.256, 0.233, 0.063],
    [0.217, 0.018, 0.097],
    [0.063, -0.3, 0.071],
    [0.258, 0.251, 0.039],
    [-0.332, -0.147, 0.08],
  ]
  const cloud = [
    [0.677, 0.31, 0.097],
    [0.858, -0.139, 0.081],
    [0.629, -0.508, 0.066],
    [-0.846, 0.25, 0.101],
    [-0.623, 0.54, 0.063],
    [0.095, 0.68, 0.053],
    [-0.687, -0.331, 0.08],
    [-0.139, -0.665, 0.053],
  ]
  for (let i = 0; i < 460 && cloud.length < 202; i++) {
    const a = (random() - 0.5) * 2.145,
      b = (random() - 0.5) * 1.705,
      r = 0.007 + random() ** 4 * 0.039
    if (
      Math.hypot(a + 0.114, b - 0.038) < 0.472 + r ||
      cloud.some(([x, z, w]) => Math.hypot(a - x, b - z) < w + r + 0.014)
    )
      continue
    cloud.push([a, b, r])
  }
  const g = new T.SphereGeometry(1, 38, 28)
  const p = g.attributes.position
  for (let j = 0; j < p.count; j++) {
    const y = p.getY(j)
    p.setY(j, y < -0.76 ? -0.76 + 0.135 * Math.tanh((y + 0.76) / 0.135) : y)
  }
  g.computeVertexNormals()
  const beads = new T.InstancedMesh(g, mat, cloud.length)
  beads.frustumCulled = false
  root.add(beads)
  // Soft contact on the tray and a blurred mirror image beneath each drop.
  const shade = new T.ShaderMaterial({
    uniforms: { yaw: mat.uniforms.yaw },
    transparent: true,
    depthWrite: false,
    vertexShader: `
    varying vec2 coord,offset,shadeDir,tray;
    uniform float yaw;
    void main(){
      vec4 p=instanceMatrix*vec4(position,1.);
      tray=p.xz;
      vec4 mv=modelViewMatrix*p;
      coord=uv-.5;
      mat3 frame=mat3(normalize(modelViewMatrix[0].xyz),normalize(modelViewMatrix[1].xyz),normalize(modelViewMatrix[2].xyz));
      vec3 viewer=normalize((-mv.xyz)*frame);
      vec3 light=normalize(vec3(-.31,.827,-.476));
      light.xz=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*light.xz;
      light=light*frame;
      offset=viewer.xz/max(.55,viewer.y);
      shadeDir=-light.xz/max(.58,light.y);
      gl_Position=projectionMatrix*mv;
    }`,
    fragmentShader: `
    varying vec2 coord,offset,shadeDir,tray;
    void main(){
      if(abs(tray.x)>1.18||abs(tray.y)>.956)discard;
      vec2 q=coord*7.;
      q.y=-q.y;
      float occlusion=exp(-dot(q,q)*1.94);
      vec2 behind=q-.79*shadeDir;
      float shadow=exp(-.66*dot(behind,behind));
      vec2 mirror=q-.82*offset;
      float image=1.-smoothstep(.22,1.56,length(mirror));
      gl_FragColor=vec4(.038,.027,.031,min(.91,.62*occlusion+.42*shadow+.39*image));
    }`,
  })
  const plane = new T.PlaneGeometry().rotateX(-Math.PI / 2)
  const occlusion = new T.InstancedMesh(plane, shade, cloud.length + main.length)
  occlusion.frustumCulled = false
  occlusion.userData.skipBounds = true
  root.add(occlusion)
  const tmp = new T.Matrix4()
  function spot(i, x, z, r) {
    occlusion.setMatrixAt(i, tmp.makeScale(7 * r, 1, 7 * r).setPosition(x, 0.0008, z))
  }
  let mx = 0,
    mz = 0,
    last = -1
  function update(t, a, mouse = { x: 0, y: 0 }) {
    if (last >= 0 && t - last < 0.032 && t > last) return
    const dt = last < 0 ? 0 : Math.max(0, Math.min(0.09, t - last))
    last = t
    mx = T.MathUtils.damp(mx, mouse.x * 0.092, 7, dt)
    mz = T.MathUtils.damp(mz, -mouse.y * 0.096, 7, dt)
    const force = 0.006 + 0.098 * a
    const x0 = Math.sin(t * 3.1) * force + mx,
      z0 = Math.sin(t * 3.9 + 0.71) * force * 0.68 + mz
    const roll = T.MathUtils.smoothstep(a, 0.035, 0.855)
    pack.position.set(-0.114 + x0, 0, 0.038 + z0)
    pack.reset()
    for (let i = 0; i < main.length; i++) {
      const [x, z, r] = main[i]
      const ratio = 1 - roll * (0.885 + 0.115 * Math.sin(t * 1.97 + i * 0.48))
      const dx = (x * ratio) / field,
        dz = (z * ratio) / field
      const radius = r / field
      pack.addBall(0.5 + dx * 0.5, 0.5 + radius * 0.428, 0.5 + dz * 0.5, radius ** 2 * 28.75, 35)
      const u = pack.position.x + dx * field,
        w = pack.position.z + dz * field
      drops[i].set(u, 0.856 * r * 0.926, w, r * 0.946)
      spot(i, u, w, r)
    }
    pack.update()
    // The nonwetting contact region rounds into the plane without a hard cut.
    const v = pack.geometry.attributes.position,
      n = pack.geometry.attributes.normal
    for (let i = 0; i < pack.geometry.drawRange.count; i++) {
      const y = v.getY(i)
      if (y < 0.043) {
        const r = (y - 0.043) / 0.043
        v.setY(i, 0.043 + 0.043 * Math.tanh(r))
        n.setY(i, n.getY(i) * Math.cosh(r) ** 2)
      }
    }
    for (let i = 0; i < cloud.length; i++) {
      const [x, z, r] = cloud[i]
      const f = 0.82 + Math.sin(i * 88.1) * 0.149
      const u = x + x0 * f * (0.412 + 0.47 * Math.cos(1.2 * x)),
        w = z + z0 * f * 0.714
      const h = 1 - r * 1.074
      beads.setMatrixAt(i, tmp.makeScale(r, r * h, r).setPosition(u, 0.881 * r * h, w))
      const k = i + main.length
      if (k < drops.length) drops[k].set(u, 0.881 * r * h, w, r * (1 + h) * 0.5)
      spot(k, u, w, r)
    }
    beads.instanceMatrix.needsUpdate = occlusion.instanceMatrix.needsUpdate = true
    root.rotation.set(
      0.684 + Math.sin(t * 3.91) * a * 0.061,
      0.316,
      -0.086 + Math.sin(t * 3.1) * a * 0.075,
      'ZXY',
    )
  }
  return {
    root,
    title: '液态汞珠',
    note: '托盘中大小不同的汞珠同时反射展灯与周围暗处。试着移动指针或晃动托盘，观察珠滴接触后相连、合并的过程。',
    action: '晃动汞珠',
    update,
    fit: 0.951,
    focus: 0.07,
    setGalleryLight(enabled) {
      mat.uniforms.galleryLight.value = enabled
    },
    setLight(a) {
      mat.uniforms.yaw.value = a
    },
  }
}
