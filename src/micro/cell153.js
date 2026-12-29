import * as T from 'three'
import { seeds153 } from './thermal153.js'

// Construct growth order, not a particle trajectory. Thin, basal-plane ice arms
// outpace lateral infill. Gallium has elongated terraces with a different symmetry.
export function field153(seed, nuclei, ice, N = 512) {
  const size = N * N,
    field = new Float32Array(size).fill(10),
    ridge = new Uint8Array(size),
    island = new Uint8Array(size)
  const ids = seeds153(seed, nuclei)
  let rng = 22531
  const rand = () => (rng = (Math.imul(1664525, rng) + 1013904223) >>> 0) / 4294967296
  function stem(x, y, angle, len, time, depth, domain) {
    const dx = Math.cos(angle),
      dy = Math.sin(angle),
      dt = (ice ? [0.82, 0.36, 0.28, 0.23] : [1.2, 0.62, 0.52, 0.48])[depth]
    const step = 1.3 / N
    let next = (depth === 3 ? 0.1 : 0.04) * (0.6 + rand())
    for (let u = 0; u < len; u += step) {
      const px = x + u * dx,
        py = y + u * dy
      if (px * px + py * py > 1.018) break
      const q = Math.floor((py + 1) * 0.5 * N) * N + Math.floor((px + 1) * 0.5 * N)
      if (q < 0 || q >= size) break
      if (time + dt * u < field[q]) {
        field[q] = time + dt * u
        ridge[q] = 53 + depth * 63
        island[q] = domain
      }
      if (depth > 0 && u > next) {
        for (const dir of [1, -1]) {
          const child = Math.min(
            (len - u) * (0.28 + 0.42 * rand()),
            (depth === 3 ? 0.45 : depth === 2 ? 0.2 : 0.04) * (0.34 + rand() * 0.93),
          )
          if (child > step * 3)
            stem(
              px,
              py,
              angle + dir * (ice ? Math.PI / 3 : 1.267),
              child,
              time + dt * u + 0.005,
              depth - 1,
              domain,
            )
        }
        next += (depth === 3 ? 0.069 : depth === 2 ? 0.036 : 0.018) * (0.38 + rand() * 0.95)
      }
    }
  }
  ids.forEach(([x, y], i) => {
    const a = ice ? Math.PI / 6 : -0.44 + i * 0.53
    for (let j = 0; j < (ice ? 6 : 2); j++) stem(x, y, a + j * (ice ? Math.PI / 3 : Math.PI), 1.87, 0, 3, i + 1)
  })
  // Propagate the arrival cost into the gaps. Keep the winning nucleus label.
  const hop = ((ice ? 3.65 : 1.09) * 2) / N
  function test(i, k, m) {
    const g = field[k] + hop * m
    if (g < field[i]) {
      field[i] = g
      island[i] = island[k]
    }
  }
  for (let p = 0; p < 2; p++) {
    for (let i = N + 1; i < size - 1; i++) {
      test(i, i - 1, 1)
      test(i, i - N, 1)
      test(i, i - N - 1, 1.414)
      test(i, i - N + 1, 1.414)
    }
    for (let i = size - N - 2; i >= 1; i--) {
      test(i, i + 1, 1)
      test(i, i + N, 1)
      test(i, i + N - 1, 1.414)
      test(i, i + N + 1, 1.414)
    }
  }
  const bins = new Uint32Array(65536)
  let count = 0
  for (let i = 0; i < size; i++) {
    const x = (2 * ((i % N) + 0.5)) / N - 1,
      y = (2 * (((i / N) | 0) + 0.5)) / N - 1
    const arrival =
      field[i] * (1 + 0.009 * Math.sin(x * 54 - y * 41) + 0.014 * Math.cos(x * 35 + y * 21)) + 0.002 * rand()
    field[i] = Math.min(65535, Math.floor(arrival * 24000))
    if (x * x + y * y <= 1) {
      bins[field[i]]++
      count++
    }
  }
  // Rank normalization gives the image a near-uniform area response.
  for (let j = 1; j < bins.length; j++) bins[j] += bins[j - 1]
  const pixels = new Uint8Array(size * 4)
  for (let i = 0; i < size; i++) {
    const rank = Math.round((bins[field[i]] / count) * 65535)
    pixels[4 * i] = rank >> 8
    pixels[4 * i + 1] = rank & 255
    pixels[4 * i + 2] = ridge[i]
    pixels[4 * i + 3] = island[i] * 80
  }
  return pixels
}

const fragmentShader = `
uniform sampler2D growth;
uniform float tick, fraction, kick;
uniform bool ice;
uniform vec2 size, origin;
varying vec2 uv0;
float hash(vec2 p){
  vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}
float lamp(float d,float w){return exp(-abs(d)/w);}
vec3 studio(vec2 p){
  vec2 v=vec2(dot(p,vec2(.87,.49)),dot(p,vec2(-.49,.87)));
  vec3 c=vec3(.048,.085,.16)+vec3(.42,.59,.82)*lamp(v.y-.12,.44);
  c+=vec3(.68,.9,1.)*(lamp(v.y-.51,.075)+.57*lamp(v.y-.64,.009)+.54*lamp(v.y+.64,.18));
  c+=vec3(1.,.74,.45)*(lamp(v.x-.66,.026)+.48*lamp(v.x-.75,.012))*smoothstep(.02,.6,v.y);
  c+=vec3(.85,.97,1.)*lamp(v.x+.6,.051)*smoothstep(.8,1.28,1.-v.y);
  return c*(1.-.78*smoothstep(.01,.24,v.x+.09)*smoothstep(.01,.12,.32-v.x)*smoothstep(.01,.21,.35-v.y));
}
void main(){
  vec2 p=(uv0-.5)*size/min(size.x,size.y)*2.43;
  float r=length(p),a=atan(p.y,p.x), n=hash(gl_FragCoord.xy);
  float grain=noise(p*158.);
  vec3 c=vec3(.021,.029,.049)+vec3(.05,.092,.135)*lamp(r-1.09,.27);
  if(r<1.156){
    vec3 card=studio(normalize(p+.00001)*(1.+.4*sin(r*117.)));
    float stripe=pow(max(0.,cos(a*160.)),45.);
    c+=card*(.075+.09*grain+.04*sin(r*605.));
    c+=vec3(.69,.84,1.)*(.15+card.r)*(.37*lamp(r-1.14,.005)+.54*lamp(r-1.081,.008)+.78*lamp(r-1.022,.003));
    c+=vec3(.96,.83,.61)*.53*stripe*smoothstep(1.094,1.11,r)*smoothstep(.0,.01,1.14-r);
    c+=vec3(.65,.85,1.)*(1.4*lamp(r-1.003,.005)+.28*lamp(r-.993,.036))*(.35+card.x);
  }
  if(r<1.){
    float d=length(p-origin);
    vec2 radial=normalize(p+.0001);
    vec4 map=texture2D(growth,p*.5+.5);
    float rank=dot(map.rg,vec2(256.,1.))/257.;
    float w=clamp(fwidth(rank)*.7,.0015,.016);
    float q=fraction*1.004-.002-rank;
    float frozen=fraction<=0.?0.:fraction>=1.?1.:smoothstep(-w,w,q);
    float line=lamp(q,w*1.46)*smoothstep(.0,.006,fraction)*smoothstep(.0,.01,1.-fraction);
    float ridge=map.b;
    float z=noise(p*28.)*.55+noise(p*78.)*.31+grain*.14;
    vec2 dir=normalize(vec2(dFdx(rank),dFdy(rank))+1e-7);
    float gloss=.46+.54*dot(dir,vec2(-.5,.866));
    vec2 rip=normalize(p-origin+.001)*sin(46.*d-tick*21.)*(.016+kick*.11);
    vec2 lens=p+radial*pow(r,15.)*.74+rip+vec2(noise(p*3.+tick),noise(p*3.-tick))*.092;
    float frost=pow(1.-min(1.,abs(sin(69.*rank+z*1.5))),6.);
    if(ice){
      float prism=smoothstep(.67,.98,gloss+.21*z);
      vec3 fluid=vec3(.019,.072,.119)+studio(lens)*.113+vec3(.0,.16,.23)*(.48+.5*p.y+.2*z);
      float edge=length(vec2(dFdx(gloss),dFdy(gloss)));
      vec3 crystal=vec3(.036,.133,.244)+vec3(.19,.49,.64)*(.22+.56*gloss+.19*z+ridge*.51);
      crystal+=vec3(.68,.93,1.)*(frost*(.05+.24*prism)+prism*.34*grain+edge*.39+ridge*.45);
      crystal+=studio(lens+dir*.23)*.19;
      float dark=texture2D(growth,p*.5+.5+vec2(-.012,.018)).r;
      fluid*=1.-.52*smoothstep(-.02,.02,fraction-dark);
      c=mix(fluid,crystal,frozen);
      c+=vec3(.43,.84,1.)*(line*(.65+gloss*.69)+.35*lamp(q,.036)*frozen);
      c+=vec3(.76,.94,1.)*pow(hash(floor(p*171.)),103.)*frozen*1.32;
    }else{
      float turn=floor(map.a*3.19+.5)*.53-.97;
      vec2 axis=vec2(cos(turn),sin(turn));
      vec2 v=vec2(dot(axis,p),dot(vec2(-axis.y,axis.x),p));
      float terr=noise(floor(v*vec2(6.,36.)+vec2(1.,noise(v*4.)*2.)));
      vec2 refl=lens*.57+dir*.33+axis*(terr-.5)+.18*(z-.5);
      vec3 crystal=vec3(.13,.154,.193)+studio(refl)*vec3(.87,.87,.844)+.16*(grain-.5);
      crystal+=vec3(.87,.95,1.)*(.36*ridge+.25*frost*gloss+.14*noise(v*vec2(4.,245.)));
      vec3 fluid=studio(lens*.92)*.92+vec3(.064,.078,.094);
      c=mix(fluid,crystal,frozen)+vec3(.68,.88,1.)*line*(.38+gloss);
    }
    c+=vec3(.72,.9,1.)*(.28+.73*studio(radial).b)*(.63*lamp(r-.984,.004)+.45*lamp(r-1.,.035));
    c+=vec3(.63,.91,1.)*kick*lamp(d-tick*.001,.08);
  }
  c+=.018*(n-.5);
  gl_FragColor=vec4(c,1.);
}`
export function cell153(ice) {
  const scene = new T.Scene(),
    cam = new T.Camera()
  const tex = new T.DataTexture(null, 512, 512)
  tex.minFilter = tex.magFilter = T.LinearFilter
  const uniforms = {
    growth: { value: tex },
    size: { value: new T.Vector2() },
    origin: { value: new T.Vector2() },
    ice: { value: ice },
    tick: { value: 0 },
    fraction: { value: 0 },
    kick: { value: 0 },
  }
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      depthTest: false,
      fragmentShader,
      vertexShader: 'varying vec2 uv0; void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',
    }),
  )
  quad.frustumCulled = false
  scene.add(quad)
  let last = ''
  return {
    draw(renderer, f, w, h) {
      const key = [...f.seed, f.nuclei].join()
      if (last !== key) {
        tex.image.data = field153(f.seed, f.nuclei, ice)
        tex.needsUpdate = true
        last = key
      }
      uniforms.size.value.set(w, h)
      uniforms.origin.value.fromArray(f.seed)
      uniforms.tick.value = f.t * 3
      uniforms.fraction.value = f.solid
      uniforms.kick.value = f.stage === 'flash' ? Math.sin((Math.PI * (f.t - f.onset)) / 0.056) : 0
      renderer.render(scene, cam)
    },
    dispose() {
      tex.dispose()
      quad.geometry.dispose()
      quad.material.dispose()
    },
  }
}
