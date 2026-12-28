import * as T from 'three'
import { mesh, seed, s, pulse } from './energy.js'

// A single material tracks expanding, then buoyant combustion gases. All
// samples are in object coordinates so the turbulence survives camera motion.
function lattice(n, key) {
  const bytes = new Uint8Array(n * n * n * 4),
    r = seed(key)
  for (let j = 0; j < bytes.length; j++) bytes[j] = r() * 256
  const tex = new T.Data3DTexture(bytes, n, n, n)
  tex.wrapS = tex.wrapT = tex.wrapR = T.RepeatWrapping
  tex.minFilter = tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}

export function plumeFront(group) {
  const uniforms = { noise3: { value: lattice(48, 91) }, age: { value: 0 }, intensity: { value: 0 } }
  const material = new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    forceSinglePass: true,
    depthWrite: false,
    toneMapped: false,
    uniforms,
    vertexShader: `varying vec3 eye,ray;
  void main(){
   eye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
   ray=position-eye;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
    fragmentShader: `uniform highp sampler3D noise3;
  uniform float age,intensity;
  varying vec3 eye,ray;
  vec4 noiseAt(vec3 p){return texture(noise3,p/48.)-.5;}
  void main(){
    bool inside=all(lessThan(abs(eye),vec3(1.)));
    if(inside==gl_FrontFacing)discard;
    vec3 dir=normalize(ray),inv=1./dir;
    vec3 nearP=(-1.-eye)*inv,farP=(1.-eye)*inv;
    vec3 entry=min(nearP,farP),exitP=max(nearP,farP);
    float nearD=max(0.,max(max(entry.x,entry.y),entry.z)),farD=min(min(exitP.x,exitP.y),exitP.z);
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
    float stepSize=(farD-nearD)/68.;
    vec3 p=eye+dir*(nearD+stepSize*jitter);
    float transmission=1.;
    vec3 result=vec3(0.);
    float lift=smoothstep(.22,.82,age);
    float curl=1.-smoothstep(.43,.93,age);
    float spread=smoothstep(.0,.39,age);
    float burnout=smoothstep(.49,.94,age);
    float theta=2.93*age;
    for(int i=0;i<68;i++){
      vec3 q=p;
      p+=stepSize*dir;
      float rad=dot(q,q);
      if(rad>1.08) continue;
      // Shear into a pair of counter-rolling lobes. The upper remnant
      // separates first as the expanding lower layer loses heat.
      vec3 w=q;
      float undercut=smoothstep(.26,.83,age);
      w.y+=undercut*.23*exp(-dot(w.xz,w.xz)*6.)*smoothstep(-.08,.38,-q.y);
      w.x+=.077*spread*sin(q.z*6.1+4.3*age+q.y*3.2);
      w.y+=.047*spread*sin(q.x*5.+q.z+age*3.)-.046*spread*cos(9.*q.x-6.*q.z+age);
      w.y-=.071*cos(q.x*7.-.6+age*4.8)+.047*sin(q.z*8.34+q.x*4.+age*5.);
      vec2 toroid=vec2(length(q.xz)-.42,w.y-.042);
      float angle=theta*exp(-dot(toroid,toroid)*5.41);
      vec2 twist=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*toroid;
      vec3 shape=w;
      shape.xz+=normalize(q.xz+vec2(.0001))*(twist.x-toroid.x)*.38;
      shape.y+=.38*(twist.y-toroid.y);
      shape.y-=age*(.57+lift*.46);
      vec3 pos=shape*(2.5+.56*spread)+vec3(age*.088,.44,-.3);
      vec4 a=noiseAt(pos);
      vec4 b=noiseAt(pos*2.03+a.xyz*.91);
      vec4 c=noiseAt(pos*4.45+1.92*a.xyz+.96*b.zyw);
      vec4 d=noiseAt(pos*8.95+a.xyz*3.83+b.xyz*1.71+c.wzx*1.65);
      vec4 e=noiseAt(pos*17.6+4.2*a.xyz+b.wyx*2.41+c.wzx*2.4);
      vec3 warp=.178*a.yzx+.076*b.zwy+.045*c.xzy+.021*d.xyz;
      float veins=.51*a.x+.25*b.y+.147*c.z+.103*d.w+.06*e.x;
      vec3 u=w+warp;
      float r=length(u*vec3(.963,1.105,1.));
      float cusp=length((u-vec3(-.181,.377,-.052))*vec3(1.,1.02,1.2));
      r=min(r,length((u-vec3(.391,.081,.021))*vec3(1.16,1.085,1.))+.245);
      r=min(r,cusp+.283);
      float envelope=.613-.23*lift+.055*sin(u.x*8.+age*3.1)*sin(u.z*6.4+2.*age);
      // Thin corrugated reaction fronts sit inside a broader incandescent layer.
      float tongue=length((u-vec3(-.39,.15+.14*lift,.07))*vec3(1.08,.98,1.22))+.315;
      r=min(r,tongue);
      float cloud=r-envelope+.951*veins+.058*c.w+.031*d.z;
      cloud+=.075*lift*smoothstep(-.06,.28,-u.y);
      float folds=abs(cloud+.035+.082*b.z+.036*d.x+.026*e.w);
      float membrane=exp(-folds*64.);
      float flicker=.46*a.z+.23*b.w+.12*c.w+.09*d.w+.13*e.y;
      float mask=(1.-smoothstep(.59,1.,rad))*(1.-smoothstep(-.012,.068,cloud));
      float tear=smoothstep(-.092,.022,veins*.29+flicker+.124-.31*burnout+.028*u.y);
      float fire=(.182+.93*exp(-abs(cloud+.086)*24.)+.46*smoothstep(.0,.33,-cloud)+1.94*membrane)*mask*tear;
      float vessel=exp(-abs(.07+veins+.13*b.x)*52.);
      float energy=.541-.26*cloud-.257*u.y+.85*flicker-.114*lift-.061*smoothstep(.289,.777,age)+.172*vessel+.085*e.y-.52*burnout+.12*membrane;
      float heat=clamp(energy+.045*curl,0.,1.);
      vec3 color=mix(vec3(.39,.039,.005),vec3(1.,.304,.009),smoothstep(.19,.67,heat));
      color+=vec3(1.08,.79,.034)*smoothstep(.51,.892,heat);
      color+=vec3(.56,.48,.54)*smoothstep(.792,1.,heat)*(.46+.54*curl);
      float absorb=1.-exp(-stepSize*(5.36+9.3*vessel)*fire*intensity);
      result+=transmission*absorb*color*(1.+.97*vessel);
      transmission*=1.-absorb;
      if(transmission<.018)break;
    }
    float alpha=1.-transmission;
    float hot=smoothstep(.195,.89,result.g)*smoothstep(.42,.82,alpha);
    float lower=1.-smoothstep(-.39,.32,(eye+dir*((nearD+farD)*.5)).y);
    result.g=min(result.g*(1.055+.225*lower-.119*lift),alpha*(.88+.103*hot-.063*lift));
    result.b=result.b*.65+hot*lower*.106*curl;
    gl_FragColor=vec4(result/max(.0001,alpha),alpha);
  }`,
  })
  const fire = mesh(group, new T.BoxGeometry(2, 2, 2), material)
  fire.renderOrder = 15
  return (p) => {
    fire.visible = p > 0.055 && p < 0.917
    const age = (uniforms.age.value = Math.max(0, (p - 0.055) / 0.86))
    uniforms.intensity.value = pulse(p, 0.055, 0.128, 0.417, 0.809) * (1.04 + 0.066 * Math.sin(55 * p))
    const initial = s(p, 0.06, 0.188),
      growth = s(p, 0.07, 0.456),
      lift = s(p, 0.37, 0.84)
    const width = 0.29 + 0.735 * initial + 0.69 * growth - 0.116 * lift
    const height = 0.3 + 0.615 * initial + 0.394 * growth + 0.304 * lift
    fire.position.set(
      0.42 * (1 - initial) + 0.06 * growth - 0.18 * lift,
      -0.151 + 0.165 * initial + 0.095 * growth + 0.537 * lift,
      0,
    )
    fire.scale.set(width, height, width * (0.84 + 0.136 * age))
  }
}

// Each junction has its own ignition time, independent afterglow and a
// much briefer yellow-white flare as a thin section oxidizes.
export function burningJunctions(root, nodes) {
  const random = seed(629)
  const geom = new T.InstancedBufferGeometry()
  geom.setIndex([0, 1, 2, 0, 2, 3])
  geom.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  const locations = [],
    life = []
  for (const p of nodes) {
    const phase =
      0.448 +
      0.303 * p.x -
      0.123 * p.y +
      0.07 * Math.cos(6.1 * p.y + 3 * p.x) +
      0.05 * Math.sin(8.7 * p.x - 9.3 * p.z + 5.7 * p.y)
    const start = Math.min(0.857, Math.max(0.108, phase + (random() - 0.5) * 0.17))
    locations.push(p.x, p.y, p.z, start)
    life.push(
      0.035 + 0.098 * random() ** 1.19,
      0.032 + 0.108 * random() ** 2.09,
      random() ** 0.83,
      random() * 62.8,
    )
  }
  geom.instanceCount = nodes.length
  geom.setAttribute('anchor', new T.InstancedBufferAttribute(new Float32Array(locations), 4))
  geom.setAttribute('life', new T.InstancedBufferAttribute(new Float32Array(life), 4))
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: T.AdditiveBlending,
    toneMapped: false,
    uniforms: { clock: { value: 0 } },
    vertexShader: `
      attribute vec4 anchor, life;
      uniform float clock;
      varying vec4 map;
      void main(){
        float t=(clock-anchor.w)/life.x;
        if(t<0.||t>2.){gl_Position=vec4(2.,2.,2.,1.);map=vec4(0.);return;}
        vec4 c=modelViewMatrix*vec4(anchor.xyz,1.);
        float flicker=.74+.18*sin(life.w+clock*211.)+.098*cos(clock*436.-3.2*life.w);
        float heat=smoothstep(.01,.16,t)*(1.-smoothstep(.324,1.93,t))*flicker;
        c.xy+=position.xy*life.y*(.46+.72*heat)*length(modelViewMatrix[0].xyz);
        c.z+=.012*length(modelViewMatrix[0].xyz);
        gl_Position=projectionMatrix*c;
        map=vec4(position.xy,heat*life.z,t);
      }
    `,
    fragmentShader: `
      varying vec4 map;
      void main(){
        float r=length(map.xy),k=map.z;
        float center=exp(-r*r*85.),halo=exp(-r*5.9);
        vec3 c=mix(vec3(1.,.124,.013),vec3(1.,.864,.456),smoothstep(.25,.78,k));
        vec3 light=k*(3.64*center*c+halo*vec3(1.12,.217,.025));
        gl_FragColor=vec4(light,1.);
      }
    `,
  })
  const dots = mesh(root, geom, mat)
  dots.frustumCulled = false
  dots.renderOrder = 16
  return (p) => {
    mat.uniforms.clock.value = p
  }
}

// A satin-finished circular pan. The anisotropic reflection moves with the
// incandescent section of wool. Fibres against the watch glass occlude it.
export function brushedPan() {
  const uniforms = { phase: { value: 0 } }
  const material = new T.MeshStandardMaterial({ color: 0x68696a, metalness: 0.925, roughness: 0.39 })
  material.onBeforeCompile = (prog) => {
    prog.uniforms.phase = uniforms.phase
    prog.vertexShader =
      'varying vec3 pan;\n' +
      prog.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npan=position;')
    prog.fragmentShader =
      'varying vec3 pan;uniform float phase;\n' +
      prog.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float k=length(pan.xz);
      float swirl=sin(795.*k+.78*sin(241.*k));
      float shine=smoothstep(.42,.84,k);
      float a=(phase-.48)*1.52;
      float heat=smoothstep(.095,.307,phase)*(1.-smoothstep(.59,.882,phase));
      float ref=1.-smoothstep(.0,.71,length((pan.xz-vec2(a,.57))*vec2(1.,1.7)));
      float flare=exp(-abs(pan.x-a+.02*swirl)*7.);
      outgoingLight*=(.094+.91*shine)*(.939+.12*swirl+.11*sin(k*414.));
      outgoingLight+=vec3(.83,.252,.041)*heat*(.23+.21*swirl+ref*(1.12+.33*flare))*(.54+.83*flare);
      #include <opaque_fragment>
     `,
      )
  }
  return {
    material,
    update: (p) => {
      uniforms.phase.value = p
    },
  }
}

// Specular light streaks follow the cylindrical surface under rotation.
// A second warm highlight rises at the instant the splint flashes.
export function bottleGlass() {
  const uniforms = { heat: { value: 0 }, level: { value: 0 } }
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms,
    toneMapped: false,
    vertexShader: `
     varying vec3 N,eye,q;
     void main(){
       q=position;
       vec4 mv=modelViewMatrix*vec4(position,1.);
       N=normalMatrix*normal;
       eye=-mv.xyz;
       gl_Position=projectionMatrix*mv;
     }
   `,
    fragmentShader: `
     varying vec3 N,eye,q;
     uniform float heat,level;
     void main(){
       vec3 n=normalize(N),v=normalize(eye);
       vec3 r=reflect(-v,n);
       float fresnel=pow(1.-abs(dot(n,v)),3.);
       float base=pow(abs(n.y),.67);
       float top=exp(-abs(q.y-.714)*33.);
       float seams=exp(-abs(q.y+1.019)*72.)+.33*exp(-abs(q.y+1.069)*183.);
       float l=pow(max(0.,dot(normalize(r.xz+vec2(.0001)),normalize(vec2(-.85,.54)))),41.);
       l*=.35+.65*smoothstep(-.83,.44,q.y);
       float b=pow(max(0.,dot(normalize(r.xz+vec2(.0001)),normalize(vec2(.89,-.49)))),112.);
       float line=exp(-abs(q.x+.54)*251.)+.57*exp(-abs(q.x-.676)*143.);
       float reflection=exp(-abs(n.x-.71)*91.)+.48*exp(-abs(n.x+.71)*61.);
       float heatGlow=heat*(.58*reflection*exp(-abs(q.y-level)*3.72)+.19*seams+.31*base);
       float spec=.117*l+.243*b+.178*line+.14*base+.13*top+.23*seams+.291*fresnel;
       vec3 light=vec3(.68,.808,.943)*spec+heatGlow*vec3(1.32,.57,.16);
       float a=clamp(spec+.039+heatGlow*.536,.0,.89);
       gl_FragColor=vec4(light/max(a,.01),a);
     }
   `,
  })
  return {
    mat,
    update: (h, y) => {
      uniforms.heat.value = h
      uniforms.level.value = y
    },
  }
}

// Coarse parent trails in the shared particle system are accompanied by
// broken daughter stars and an asymmetrically drifting luminous haze.
export function glitterCloud(group, base, scale, start, z, index) {
  const white = z === 22,
    green = z === 56,
    r = seed(z + 1347 * index + 4456)
  const geometry = new T.InstancedBufferGeometry()
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  geometry.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  const flight = [],
    fleck = [],
    blink = []
  const sparks = white ? 213 : 146
  for (let j = 0; j < sparks; j++) {
    const angle = r() * Math.PI * 2,
      y = 2 * r() - 1,
      rad = Math.sqrt(1 - y * y)
    const parent = new T.Vector3(Math.cos(angle) * rad, y, Math.sin(angle) * rad)
    if (green)
      parent.set(Math.cos(angle), Math.sin(angle) * 0.871, 0.482 * Math.sin(angle) + 0.048 * (r() - 0.5))
    parent.normalize().multiplyScalar(scale * (green ? 0.94 + 0.14 * r() : 0.7 + 0.4 * r()))
    if (white)
      parent
        .set(0.739 * (r() - 0.5), 0.78 + 0.34 * r(), 0.44 * (r() - 0.5))
        .multiplyScalar(scale * (0.24 + 0.96 * r()))
    const born = white ? 0.046 + 0.638 * r() : start + 0.012 * r()
    const life = white ? 0.31 + 0.193 * r() : 0.469 + 0.201 * r()
    const detonate = 0.197 + 0.534 * r()
    const size = 0.017 + 0.036 * r()
    for (let i = 0; i < 11; i++) {
      const theta = ((i + r()) * Math.PI * 2) / 11
      const delta = detonate + 0.091 * r()
      const speed = 0.197 + 0.805 * r()
      flight.push(...parent.toArray(), born)
      fleck.push(
        i === 0 ? 0 : Math.cos(theta) * speed,
        i === 0 ? 0 : Math.sin(theta) * speed,
        i === 0 ? 0 : (r() - 0.5) * speed,
        delta,
      )
      blink.push(life, i === 0 ? size * 1.26 : size * r() * 0.79, r() * 90, i === 0 ? 1 : 0)
    }
  }
  geometry.instanceCount = flight.length / 4
  for (const [name, item] of Object.entries({ flight, fleck, blink }))
    geometry.setAttribute(name, new T.InstancedBufferAttribute(new Float32Array(item), 4))
  const material = new T.ShaderMaterial({
    uniforms: {
      clock: { value: 0 },
      colour: { value: new T.Color(white ? 0xffebbd : green ? 0x63ff87 : 0xff374d).convertLinearToSRGB() },
    },
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: T.AdditiveBlending,
    vertexShader: `
     attribute vec4 flight,fleck,blink;
     uniform float clock;
     varying vec4 map;
     void main(){
       float t=(clock-flight.w)/blink.x,n=t-fleck.w;
       if(t<0.||t>1.||((n<0.||n>.26)&&blink.w<.5)){
         gl_Position=vec4(2.,2.,2.,1.);
         map=vec4(0.);return;
       }
       float e=pow(.51+.49*sin(blink.z+t*73.),5.);
       float glow=blink.w>.5?.8+1.12*e:(1.2+2.*e)*smoothstep(0.,.054,n)*(1.-smoothstep(.039,.244,n));
       vec3 q=flight.xyz*(1.-exp(-1.49*t))*.99+fleck.xyz*max(0.,n)*.92;
       q.y-=${white ? '1.8' : green ? '.435' : '.615'}*t*t;
       vec4 pos=modelViewMatrix*vec4(q,1.);
       pos.xy+=position.xy*blink.y*length(modelViewMatrix[0].xyz);
       gl_Position=projectionMatrix*pos;
       map=vec4(position.xy,glow*(1.-smoothstep(.61,1.,t)),blink.w);
     }`,
    fragmentShader: `
     varying vec4 map;
     uniform vec3 colour;
     void main(){
       float d=length(map.xy);
       float hot=exp(-d*d*34.);
       vec3 c=mix(colour,vec3(1.,.927,.797),.8*hot*(1.-.86*map.w));
       gl_FragColor=vec4(c*map.z*(hot+.32*exp(-4.9*d)),1.);
     }
   `,
  })
  const tips = mesh(group, geometry, material, ...base)
  tips.frustumCulled = false
  tips.renderOrder = 17
  return (p) => {
    material.uniforms.clock.value = p
  }
}
