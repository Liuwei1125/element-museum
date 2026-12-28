import * as T from 'three'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

// Natural sulphur has broad surviving faces and scalloped fracture surfaces.
// Form each fragment by clipping an ellipsoid, then carving shallow curved
// tears. Retain the individual clipping planes for the internal ray tests.
function shard(seed) {
  const n = new ImprovedNoise()
  const source = new T.IcosahedronGeometry(1, 52)
  const g = mergeVertices(source.deleteAttribute('uv').deleteAttribute('normal'))
  source.dispose()
  const p = g.getAttribute('position'),
    d = new T.Vector3()
  const planes = [
    [0.095, -1, 0.088, 0.718],
    [-0.952, 0.087, 0.001, 0.767],
    [0.98, 0.18, 0.04, 0.844],
    [0.091, 0.87, -0.21, 0.706],
    [0.02, 0.14, -0.96, 0.768],
    [0.327, 0.039, 0.88, 0.673],
    [0.078, -0.28, 1, 0.72],
    [0.417, 0.964, 0.175, 0.788],
    [-0.65, 0.952, 0.39, 0.886],
    [-0.677, 0.23, 0.61, 0.689],
    [-0.11, -0.82, 0.76, 0.853],
    [0.45, -0.616, 0.93, 0.962],
    [-0.62, 0.68, -0.61, 0.889],
  ].map(([x, y, z, c], i) => {
    const t = i * 7.731 + seed * 2.291
    return [
      x + 0.12 * Math.cos(t),
      y + 0.097 * Math.sin(t * 1.63),
      z + 0.14 * Math.cos(t * 2.15),
      c * (1 + 0.09 * Math.sin(t * 2.73)),
    ]
  })
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i)
    let a = 1
    for (const [x, y, z, b] of planes) {
      const l = x * d.x + y * d.y + z * d.z
      if (l > 0) a = Math.min(a, b / l)
    }
    d.multiplyScalar(a)
    const { x, y, z } = d
    const f = (k) => n.noise(k * x + seed, k * y, k * z)
    const rounded = Math.hypot(x + 0.91 * seed, y + 1.54, z - 1.31)
    const crack = 0.0019 * Math.sin(rounded * 83 + seed) * Math.max(0, 0.25 + f(2.67))
    const rough = Math.max(0.04, 0.245 + f(2.8)) + (seed === 2 ? 0.52 : 0)
    a = 1 + 0.023 * f(3.6) + rough * (0.01 * f(8.3) + 0.017 * f(14) * Math.abs(f(5)) + 0.0055 * f(27)) + crack
    d.multiplyScalar(a)
    d.z -= Math.max(0, 0.612 - Math.hypot(x - 0.315, y - 0.213, z - 1.16)) * 0.56
    p.setXYZ(i, d.x, d.y, d.z)
  }
  g.computeVertexNormals()
  return { g, planes: planes.map((values) => new T.Vector4(...values)) }
}
export function sulphur() {
  const root = new T.Group(),
    yaw = { value: 0 }
  const vertexShader = `
  varying vec3 P,N,I;
  varying mat3 O, invO;
  void main(){
    P=position;
    N=normal;
    O=mat3(modelViewMatrix);
    invO=inverse(O);
    vec4 eye=modelViewMatrix*vec4(position,1.);
    I=eye.xyz;
    gl_Position=projectionMatrix*eye;
  }`
  const fragmentShader = `
  varying vec3 P,N,I;
  varying mat3 O, invO;
  uniform sampler2D labMap;
  uniform float yaw,seed;
  uniform vec4 faces[13];
  float hash(vec3 p){
    p=fract(p*.1031);p+=dot(p,p.zyx+33.33);return fract((p.x+p.y)*p.z);
  }
  float cloud(vec3 p){
    vec3 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
    vec2 a=vec2(1.,0.);
    return mix(mix(mix(hash(i),hash(i+a.xyy),f.x),mix(hash(i+a.yxy),hash(i+a.xxy),f.x),f.y),
    mix(mix(hash(i+a.yyx),hash(i+a.xyx),f.x),mix(hash(i+a.yxx),hash(i+a.xxx),f.x),f.y),f.z);
  }
  vec3 room(vec3 dir,float lod){
    vec3 d=normalize(dir);
    d.xz=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*d.xz;
    vec2 uv=vec2(atan(d.z,d.x)/6.283185+.75,asin(clamp(d.y,-1.,1.))/3.14159+.5);
    vec3 radiance=textureLod(labMap,uv,lod).rgb;
    float panel=smoothstep(.833,.852,d.y+.4*d.x-.24*d.z)*smoothstep(-.6,.2,d.x);
    float rim=smoothstep(.962,.978,-d.x+.182*d.z);
    float blade=1.-smoothstep(.013,.049,abs(d.y+d.x*.38-.293));
    return min(radiance*.92,vec3(4.))+1.52*panel+1.42*rim+blade*.89*smoothstep(.26,.49,d.z);
  }
  // Trace the convex core. Tiny chips on the outside are excluded from the
  // intersection hull. The exit normal drives reflected and transmitted light.
  float inside(vec3 o,vec3 ray,out vec3 face){
    float b=dot(o,ray);
    float dist=-b+sqrt(max(0.,b*b+1.-dot(o,o)));
    face=normalize(o+ray*dist);
    for(int i=0;i<13;i++){
      vec4 h=faces[i];
      float approach=dot(h.xyz,ray);
      float gap=h.w-dot(h.xyz,o);
      if(approach>.001 && gap>0. && gap<dist*approach){
        dist=gap/approach;
        face=normalize(h.xyz);
      }
    }
    return max(.017,dist);
  }
  // Short planes inside the specimen with curved, broken growth lines.
  // Refracted rays intersect each plane independently, producing parallax.
  vec3 seam(vec3 origin,vec3 ray,float span,vec3 center,vec3 normal, float radius){
    float denom=dot(ray,normal);
    if(abs(denom)<.001)return vec3(0.);
    float t=dot(center-origin,normal)/denom;
    if(t<=.004||t>=span)return vec3(0.);
    vec3 p=origin+ray*t-center;
    float r=length(p)/radius;
    if(r>1.05)return vec3(0.);
    float diffuse=cloud(p*11.+seed);
    float broken=cloud(p*51.+vec3(seed,2.,0.));
    float envelope=(1.-smoothstep(.35,.86,r+.46*(diffuse-.5)))*smoothstep(0.,.04,min(t,span-t));
    vec3 axis=normalize(cross(normal,vec3(.23,.61,.764)));
    float wave=dot(p,axis)*(101.+seed*4.)+5.*r*r+diffuse*.66+broken*.24;
    float line=smoothstep(.57,.984,sin(wave))*smoothstep(.19,.63,diffuse);
    float edge=smoothstep(.31,.72,diffuse)*(1.-smoothstep(.002,.021,abs(dot(axis,p)-.09*r*r-.044)));
    line+=edge*.68;
    float tear=smoothstep(.49,.61,diffuse+broken*.094);
    float shine=smoothstep(.68,.88,broken)*.66;
    return vec3(line+tear*.085,shine+line*.065,(.33+line*.34)*tear)
           *envelope*exp(-t*.82);
  }
  // Individual fragments have distinct growth directions and fracture arcs.
  float ridges(vec3 p,float rough){
    vec2 q=p.xy;
    float a=seed*1.19-.72;
    q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;
    float arc=length(vec3(q.x*.89,q.y+1.57,p.z-.24));
    float line=arc*98.+rough*.79+1.57*sin(21.*arc+seed);
    float mask=smoothstep(.55,.81,cloud(p*2.54+seed*2.7));
    return sin(line)*mask;
  }
  void main(){
    // Account for non-uniform shard scales. Snell's law operates in view
    // space, ray intersections in object space, never in scaled normals.
    vec3 p=P+vec3(1.371,2.791,.489)*seed;
    float haze=cloud(p*4.14);
    float flake=cloud(p*22.6);
    float frost=cloud(p*61.);
    float dust=cloud(p*145.);
    float rough=smoothstep(.25,.78,haze+.41*(flake-.5)+.125*(frost-.5)+(seed == 2. ? .205 : -.133));
    float rib=ridges(P,flake);
    vec3 face=normalize(N+rough*vec3(.13*(flake-.5),.066*(dust-.5),.092*(frost-.5))
       +vec3(.037*sin(1.19*seed-.72),.072*cos(1.19*seed-.72),.016)*rib);
    mat3 toNormal=transpose(invO);
    vec3 n=normalize(toNormal*face),eye=normalize(I);
    vec3 bent=refract(eye,normalize(mix(n,normalize(toNormal*N),.56)),.498);
    vec3 ray=normalize(invO*bent);
    vec3 backN;
    float span=inside(P,ray,backN);
    vec3 back=P+ray*span;
    vec3 exitN=normalize(toNormal*(backN+vec3(.06*flake-.03,.08*dust-.04,.04*frost-.02)));
    float fres=.052+.76*pow(1.-clamp(dot(n,-eye),0.,1.),5.);
    vec3 front=room(reflect(eye,n),.82+2.06*rough);
    vec3 exitRay=refract(bent,-exitN,2.008);
    vec3 bounce=reflect(bent,exitN);
    vec3 through=room(bounce,1.68);
    if(dot(exitRay,exitRay)>.01)through=.16*through+.84*room(exitRay,2.19);
    float path=length(O*ray)*span/pow(max(.0001,abs(determinant(O))),.33333);
    vec3 trans=exp(-vec3(.428,.688,6.72)*path);
    vec3 f1=seam(P,ray,span,vec3(.21,.119,.417),normalize(vec3(-.51+.114*seed,.29+.08*seed,.45)),.62);
    vec3 f2=seam(P,ray,span,vec3(-.451,-.198,.117),normalize(vec3(.24,.61-.111*seed,.76)),.66);
    vec3 cracks=(f1+f2)*(seed == 2. ? .105 : seed == 3. ? .55 : 1.);
    vec3 mid=p+ray*span*.396;
    float clouding=cloud(mid*4.46);
    float vein=cloud(mid*19.);
    float fragments=cloud(mid*67.);
    // Opaque oxide-coloured pinpoints travel behind the front faces.
    float inclusions=smoothstep(.753,.895,.27*vein+.73*fragments)*smoothstep(.35,.75,clouding);
    float streak=smoothstep(.39,.91,rib)*(.38+.81*(1.-rough));
    vec3 fill=normalize(vec3(-.42*cos(yaw)+.56*sin(yaw),.71,.56*cos(yaw)+.42*sin(yaw)));
    float shadow=smoothstep(-.47,.84,dot(n,fill));
    float occlusion=(.43+.52*smoothstep(.22,.77,clouding)+.29*vein)*(.75+.39*shadow);
    vec3 scatter=vec3(1.,.763,.002)*(.083+.176*haze+.117*clouding+.081*(1.-trans.r));
    vec3 body=trans*(vec3(.775,.569,.153)*through+.129*vec3(1.,.85,.057));
    float tint=.79+.23*smoothstep(.16,.62,haze);
    body*=vec3(1.,tint,1.);
    body*=.25+1.36*smoothstep(.22,.75,cloud(back*3.62+seed));
    vec3 shade=(scatter+body)*occlusion;
    float skin=smoothstep(.23,.74,cloud(P*2.34+vec3(seed*1.4)));
    shade*=.72+.35*skin;
    shade*=1.-.45*cracks.z-.79*inclusions;
    shade+=vec3(.797,.654,.034)*(.51*cracks.x+.49*cracks.y+.14*streak);
    shade+=vec3(.44,.319,.001)*rough*(.46+frost*.42);
    float sparkle=smoothstep(.844,.96,dust)*smoothstep(.46,.79,frost);
    float sheen=dot(reflect(eye,n),normalize(vec3(.14*cos(yaw)+.96*sin(yaw),-.37,.96*cos(yaw)-.14*sin(yaw))));
    float fresh=pow(max(0.,sheen),94.);
    float glint=pow(max(0.,sheen),640.);
    front+=vec3(.56,.58,.72)*(fresh*4.+12.*glint);
    // Warm inclusions under the clearer skin, plus a sharper edge to the ripples.
    shade*=1.-inclusions*vec3(.08,.31,.59);
    shade+=vec3(.49,.33,.034)*fresh*streak;
    float frontal=dot(reflect(eye,n),normalize(vec3(.92*sin(yaw),.42,.92*cos(yaw))));
    float slash=pow(max(0.,frontal),256.);
    front+=vec3(1.,.958,.925)*14.*slash;
    vec3 gleam=reflect(eye,n);
    float slit=dot(gleam,normalize(vec3(.31*cos(yaw)+.9*sin(yaw),-.446,.9*cos(yaw)-.31*sin(yaw))));
    front+=vec3(1.1,.98,.89)*42.*pow(max(0.,slit),481.);
    vec3 color=mix(shade,front,fres*(1.-.54*rough));
    color*=.93+.089*flake+.087*(dust-.5)+.074*frost;
    color+=sparkle*(.91+.51*front)+pow(frost,18.)*.79;
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
  function piece(x, y, z, w, h, b, t, seed) {
    const { g, planes } = shard(seed)
    const mat = new T.ShaderMaterial({
      uniforms: { labMap: { value: null }, yaw, faces: { value: planes }, seed: { value: seed } },
      vertexShader,
      fragmentShader,
    })
    const m = new T.Mesh(g, mat)
    m.scale.set(w, h, b)
    m.position.set(x, y, z)
    m.rotation.set(0.199 * seed - 0.424, 0.173 * seed - 0.464, t)
    root.add(m)
  }
  piece(-0.345, 0.112, 0, 0.845, 1.08, 0.762, -0.211, 1)
  piece(0.396, -0.065, -0.064, 0.801, 0.896, 0.717, -0.472, 2)
  piece(0.074, -0.317, 0.296, 0.493, 0.617, 0.444, 0.231, 3)
  piece(-0.501, -0.348, 0.281, 0.658, 0.542, 0.474, -0.097, 4)
  piece(0.133, 0.416, -0.113, 0.422, 0.531, 0.478, 0.246, 5)
  piece(0.826, -0.145, -0.118, 0.248, 0.368, 0.301, 0.247, 6)
  root.rotation.set(-0.085, -0.094, 0.059)
  return {
    root,
    title: '自然硫的半透明断面',
    focus: 0.436,
    setLight(a) {
      yaw.value = a
    },
  }
}
