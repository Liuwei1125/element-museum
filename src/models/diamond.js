import * as T from 'three'
const v = (...a) => new T.Vector3(...a)
const { cos, sin, PI, abs } = Math

// Convex half-space model. The mesh and internal ray intersections share
// the exact same facet planes, so every new viewpoint retraces the cut.
function brilliant(bench) {
  const planes = []
  function add(count, offset, slope, constant, down = false) {
    for (let i = 0; i < count; i++) {
      const a = (2 * PI * (i + offset)) / count
      // A small variation of the blocking angle keeps the pavilion mains
      // meeting at one culet. Use the same perturbed planes for every ray.
      const deviation =
        !bench && count > 1 && count < 32 ? 0.0023 * sin(7.47 * i + 5.91 * constant + (down ? 4 : 0)) : 0
      const n = v(cos(a) * slope * (1 + deviation), down ? -1 : 1, sin(a) * slope * (1 + deviation))
      const len = n.length()
      planes.push(new T.Vector4(n.x / len, n.y / len, n.z / len, constant / len))
    }
  }
  add(1, 0, 0, 0.325)
  add(8, 0, 0.69, 0.711)
  add(8, 0.5, 0.388, 0.5258)
  add(16, 0.5, 0.888, 0.894)
  add(32, 0.5, 1e5, 99518)
  add(8, 0, 0.862, 0.884, true)
  // Long lower halves meet a fifth of the way up each pavilion main.
  // Keep the historical experiment's comparison cut fixed.
  if (bench) add(16, 0.5, 0.945, 0.954, true)
  else add(16, 0.5, 0.89, 0.895, true)
  const geom = new T.BufferGeometry(),
    vertices = [],
    normal = [],
    polish = []
  for (let i = 0; i < planes.length; i++) {
    const n = v().copy(planes[i]),
      o = n.clone().multiplyScalar(planes[i].w)
    const u = v()
      .crossVectors(n, abs(n.y) > 0.9 ? v(1, 0, 0) : v(0, 1, 0))
      .normalize()
    const b = v().crossVectors(n, u)
    let poly = [
      [-2, -2],
      [2, -2],
      [2, 2],
      [-2, 2],
    ].map(([x, y]) => o.clone().addScaledVector(u, x).addScaledVector(b, y))
    for (const h of planes) {
      if (h === planes[i]) continue
      const pts = []
      for (let j = 0; j < poly.length; j++) {
        const a = poly[j],
          c = poly[(j + 1) % poly.length],
          da = a.dot(h) - h.w,
          dc = c.dot(h) - h.w
        if (da <= 0) pts.push(a)
        if (da > 0 !== dc > 0) pts.push(a.clone().lerp(c, da / (da - dc)))
      }
      poly = pts
    }
    if (bench) {
      for (let j = 1; j + 1 < poly.length; j++)
        for (const pt of [poly[0], poly[j], poly[j + 1]]) {
          vertices.push(...pt)
          normal.push(...n)
        }
      continue
    }
    if (poly.length < 3) continue
    // Each triangle has one actual facet edge, never a diagonal across the
    // table. Record its neighbour and a distance for the rounded polish.
    const center = poly.reduce((a, p) => a.add(p), v()).divideScalar(poly.length)
    for (let j = 0; j < poly.length; j++) {
      const start = poly[j],
        end = poly[(j + 1) % poly.length]
      const edge = end.clone().sub(start)
      if (edge.lengthSq() < 1e-14) continue
      const height = center.clone().sub(start).cross(edge.normalize()).length()
      if (height < 1e-7) continue
      const midpoint = start.clone().lerp(end, 0.5)
      let separation = Infinity,
        other = n
      for (const h of planes) {
        const gap = abs(midpoint.dot(h) - h.w)
        if (h !== planes[i] && gap < separation) {
          separation = gap
          other = h
        }
      }
      for (const pt of [center, start, end]) {
        vertices.push(...pt)
        normal.push(...n)
        polish.push(other.x, other.y, other.z, pt === center ? height : 0)
      }
    }
  }
  if (!bench) geom.setAttribute('polish', new T.Float32BufferAttribute(polish, 4))
  geom.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geom.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  return { geom, planes }
}
export function diamond(index = 2.42, bench = false) {
  const root = new T.Group()
  const { geom, planes } = brilliant(bench)
  const mat = new T.ShaderMaterial({
    defines: bench ? { BENCH: 1 } : {},
    uniforms: {
      labMap: { value: null },
      indexOfRefraction: { value: index },
      planes: { value: planes },
      spread: { value: 0 },
      azimuth: { value: 0 },
    },
    vertexShader: `
  varying vec3 P,N,I;varying mat3 dir;
  #ifndef BENCH
  attribute vec4 polish;
  varying vec4 edge;
  #endif
  void main(){
    #ifndef BENCH
    edge=polish;
    #endif
    vec4 mv=modelViewMatrix*vec4(position,1.);
    dir=mat3(modelViewMatrix)/length(modelViewMatrix[0].xyz);
    P=position;N=normal;I=mv.xyz*dir;
    gl_Position=projectionMatrix*mv;
  }`,
    fragmentShader: `
  varying vec3 P,N,I;varying mat3 dir;
  #ifndef BENCH
  varying vec4 edge;
  #endif
  uniform vec4 planes[${planes.length}];
  uniform float spread,azimuth,indexOfRefraction; uniform sampler2D labMap;
  vec3 env(vec3 d){
    d=dir*d;d.xz=mat2(cos(azimuth),sin(azimuth),-sin(azimuth),cos(azimuth))*d.xz;
    float s=.015+.36*max(0.,d.y)+.20*max(d.x,0.);
    float a=sin(17.*d.x+2.*d.y)*cos(11.*d.z);
    s+=step(.39,a)*1.85+4.*step(.875,abs(d.x));
    s+=2.*step(.72,d.y)+step(.1,d.z)*.21+2.*step(abs(d.y+.285),.045);
    s*=.035+.965*smoothstep(-.09,-.045,sin(d.x*8.+d.y*6.)*.6+d.z);
    vec3 tint=mix(vec3(.37,.70,1.18),vec3(1.05,1.015,.97),smoothstep(-.8,1.,d.x+d.y));
    s+=.18*smoothstep(.23,.4,d.y);
    s+=.09*max(-d.z,0.)+.019;
    s*=.61+.35*cos(d.y*8.)+.17*sin(d.x*27.);
    s+=2.9*smoothstep(.92,.96,abs(d.z));
    #ifdef BENCH
      vec2 uv=vec2(atan(d.z,d.x)/6.283185+.75,asin(clamp(d.y,-1.,1.))/3.14159+.5);
      vec3 lab=textureLod(labMap,uv,1.05).rgb;
      float strip=exp(-pow(abs(d.z-.48*d.x-.14)*27.,2.))*smoothstep(.07,.32,d.y);
      float flash=exp(-230.*(1.-dot(d,normalize(vec3(.654,-.41,.1)))));
      return lab*(.46+.52*max(0.,d.y))+(.042+.072*spread)*s*tint+strip*3.27+flash*13.8;
    #else
      // The black lens, the edge of a flag, and the surrounding studio
      // are sampled independently for each wavelength leaving the stone.
      vec2 uv=vec2(atan(d.z,d.x)/6.283185+.75,asin(clamp(d.y,-1.,1.))/3.14159+.5);
      vec3 room=textureLod(labMap,uv,2.66).rgb;
      float lens=1.-smoothstep(.981,.993,d.z);
      float key=smoothstep(.762,.929,d.y-.44*d.x);
      float card=smoothstep(-.27,-.19,d.x)*(1.-smoothstep(.21,.35,d.x))*smoothstep(.21,.6,d.y);
      vec3 paper=vec3(.525,.462,.376)*smoothstep(.19,.87,-d.y);
      float frame=smoothstep(.045,.104,abs(d.y+.008));
      float beam=exp(-69.*abs(d.x-.194-d.y*.12))+.59*exp(-37.*abs(d.y+.317));
      vec3 silver=mix(vec3(1.08,.56,.32),vec3(.49,.85,1.13),smoothstep(-.04,.05,d.x+d.y*.24));
      vec3 surround=(silver*(.014+.82*frame*smoothstep(.85,.995,d.z)+2.15*beam)+room*.68+paper+vec3(.96,.98,1.08)*(.68*key+card*1.27)+.084*tint*s);
      float shade=smoothstep(-.057,.051,d.x+.24*sin(d.z*9.+d.y*5.));
      // A warm bounce card and a cool flag underneath it produce soft
      // gradients in reflected facets as the observer moves.
      float warm=smoothstep(-.37,.37,d.z-.71*d.y+.19*d.x);
      vec3 bounce=mix(vec3(.665,1.008,1.16),vec3(1.11,.935,.827),warm);
      float mask=smoothstep(-.21,-.135,d.x+.53*d.z-.48*d.y);
      return surround*bounce*(.088+.912*shade)*(.045+.955*lens)
          +(.0032+.017*mask)*bounce;
    #endif
  }
  #ifndef BENCH
  // Unpolarised dielectric interface. Both cosines are non-negative.
  float reflectance(float eta, float ci, float ct){
    vec2 a=vec2(eta*ci,ci),b=vec2(ct,eta*ct);
    vec2 r=(a-b)/max(a+b,vec2(1.e-6));
    return .5*dot(r,r);
  }
  float speck(vec3 p) {
    p=fract(p*.1031);p+=dot(p,p.zxy+33.33);return fract((p.x+p.y)*p.z);
  }
  // Sparse inclusions in the stone's own coordinates. Test a finite segment,
  // so a crystal beyond the exit facet doesn't cast a floating speck.
  float pin(vec3 p,vec3 d,float len,vec3 centre,float radius){
    vec3 delta=centre-p;
    float t=clamp(dot(delta,d),0.,len);
    vec3 q=delta-t*d;
    return 1.-smoothstep(.19,1.4,dot(q,q)/(radius*radius));
  }
  float inclusions(vec3 p,vec3 d,float len){
    return .73*pin(p,d,len,vec3(.356,-.082,.026),.0053)
        +.44*pin(p,d,len,vec3(.363,-.083,.035),.0025)
        +.46*pin(p,d,len,vec3(-.37,.147,-.302),.0041)
        +.52*pin(p,d,len,vec3(.061,-.348,-.377),.0036);
  }
  #endif
  vec3 trace(float ior){
    vec3 d=refract(normalize(I),N,1./ior),p=P;
    vec3 sum=vec3(0.);
    float weight=1.;
    #ifndef BENCH
    float travel=0.;
    #endif
    for(int bounce=0;bounce<6;bounce++){
      float nearT=1e5;
      vec3 n=vec3(0.);
      for(int k=0;k<${planes.length};k++){
        vec4 plane=planes[k];
        #ifdef BENCH
        float t=(plane.w-dot(plane.xyz,p))/max(.000001,dot(d,plane.xyz));
        if(dot(d,plane.xyz)>.0001&&t<nearT){nearT=t;n=plane.xyz;}
        #else
        float dn=dot(d,plane.xyz);
        float h=plane.w-dot(plane.xyz,p);
        if(dn>.0001&&h<nearT*dn){nearT=max(h,0.)/dn;n=plane.xyz;}
        #endif
      }
      #ifndef BENCH
      if(bounce<3)weight*=1.-inclusions(p,d,nearT);
      travel+=nearT;
      #endif
      p+=nearT*d;
      vec3 exitD=refract(d,-n,ior);
      if(dot(exitD,exitD)>.01){
        #ifdef BENCH
        sum+=env(exitD)*weight*.84;
        break;
        #else
        float fresnel=reflectance(ior,abs(dot(d,n)),abs(dot(exitD,n)));
        sum+=env(exitD)*weight*(1.-fresnel)*exp(-travel*vec3(.032,.035,.052));
        weight*=fresnel;
        if(weight<.16)break;
        #endif
      }
      d=reflect(d,n);
      weight*=.978;
    }
    return sum;
  }
  void main(){
    float delta=.017+spread*.041;
    #ifdef BENCH
    delta=(.018+spread*.012)*(indexOfRefraction<2.3?1.3:1.);
    #endif
    vec3 c=vec3(trace(indexOfRefraction-delta*.55).r,trace(indexOfRefraction).g,trace(indexOfRefraction+delta*1.4).b);
    vec3 s=env(reflect(normalize(I),N));
    #ifdef BENCH
    c=mix(c,s,.095+.76*pow(1.-abs(dot(normalize(I),N)),5.));
    #else
    vec3 ray=normalize(I);
    float cosine=abs(dot(ray,N));
    float front=reflectance(1./indexOfRefraction,cosine,abs(dot(refract(ray,N,1./indexOfRefraction),N)));
    float width=clamp(fwidth(edge.w),.0001,.008);
    float bevel=(1.-smoothstep(0.,.00145+width,edge.w))*min(1.,.0021/width);
    vec3 lip=normalize(mix(N,edge.xyz,.35));
    vec3 glint=env(reflect(ray,lip));
    float tooth=speck(floor(P*413.));
    float girdle=1.-smoothstep(.003,.024,abs(N.y));
    float mark=.35+.65*speck(floor(P*56.));
    vec3 tangent=normalize(cross(N,vec3(.477,.16,.94)));
    // Only tiny, interrupted polishing strokes along each facet.
    float stroke=pow(max(0.,cos(524.*dot(tangent,P)+.036*tooth)),26.)*smoothstep(.7,.94,mark);
    c=mix(c,s,front);
    c=mix(c,glint,.36*bevel);
    c*=.74+.030*(tooth-.5);
    c+=.013*mark*stroke+.011*smoothstep(.974,1.,tooth);
    c+=girdle*(.019+.08*tooth)*(.34+.66*(1.-cosine));
    #endif
    gl_FragColor=vec4(c*1.12,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
  })
  const mesh = new T.Mesh(geom, mat)
  root.add(mesh)
  root.rotation.set(bench ? 0.402 : 1.526, bench ? -0.29 : 0.113, bench ? -0.23 : -0.207, 'ZXY')
  return {
    root,
    setLight(angle) {
      mat.uniforms.azimuth.value = angle
    },
    title: '圆形明亮式金刚石',
    action: '放大色散',
    note: '金刚石是碳的一种晶体，折射率约为 2.42。转动切面，观察光线在内部多次反射。放大色散可看清白光分出的彩色闪光。',
    update(t, a) {
      mat.uniforms.spread.value = a
    },
  }
}
