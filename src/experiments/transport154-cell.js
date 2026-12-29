import * as T from 'three'
import { brCount, bromineExpected } from '../micro/bromine154-model.js'

const bins = 144,
  halfLength = 1.24,
  radius = 0.584

// Use the ensemble concentration in the macro view, not the shot noise of
// 400 displayed molecules. Each texture texel represents a volume average.
// A ray travels through the two interfaces of the near glass wall, then
// accumulates the optical depth along a finite chord of the vapour. RGB
// absorption and backlight are art-directed, not concentration measurements.
function glassCell() {
  const samples = new Uint16Array(bins)
  const density = new T.DataTexture(samples, bins, 1, T.RedFormat, T.HalfFloatType)
  density.magFilter = density.minFilter = T.LinearFilter
  const glass = new T.ShaderMaterial({
    uniforms: {
      labMap: { value: null },
      density: { value: density },
      lengthX: { value: halfLength },
      outerRadius: { value: radius },
      gate: { value: 0 },
    },
    vertexShader: `
      varying vec3 P,E,N;
      varying mat3 basis;
      void main(){
        P=position;
        N=normal;
        E=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
        basis=mat3(modelMatrix);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 P,E,N;
      varying mat3 basis;
      uniform float lengthX,outerRadius,gate;
      uniform highp sampler2D labMap,density;
      const float IOR=1.473;
      float sq(float x){return x*x;}
      vec3 env(vec3 d) {
        d=normalize(basis*d);
        return texture2D(labMap,vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31831+.5)).rgb;
      }
      float glassPath(vec3 p,vec3 ray,float r) {
        float a=max(.00001,dot(ray.yz,ray.yz));
        float b=dot(p.yz,ray.yz);
        float c=dot(p.yz,p.yz)-r*r;
        return max(.0,(-b-sqrt(max(.0,b*b-a*c)))/a);
      }
      float filament(float x,float y,float width) {
        return 1.-smoothstep(.74*width,width+fwidth(x),abs(x-y));
      }
      void main() {
        vec3 normal0=normalize(N);
        vec3 D=normalize(P-E);
        float ax=abs(P.x)/lengthX;
        float theta=atan(P.y,P.z);
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
        float ripple=.0022*sin(P.x*4.19+theta*15.)+.00062*sin(-P.x*28.7+theta*46.);
        float v=P.y/outerRadius;
        vec3 n=normalize(normal0+vec3(.7*ripple,ripple,.0));
        vec3 g=refract(D,n,1./IOR);
        vec3 Q=P+g*glassPath(P,g,outerRadius-.028);
        vec3 inner=normalize(vec3(.0,Q.yz));
        vec3 d=refract(g,inner,IOR);
        float cosI=max(.0,-dot(n,D));
        bool tir=length(d)<.2;
        if(tir)d=D;
        float chord=-2.*dot(Q.yz,d.yz)/max(.000001,dot(d.yz,d.yz));
        float ends=(lengthX-sign(d.x)*Q.x)/max(abs(d.x),.0001);
        float dist=max(.0,min(chord,ends));
        vec3 farEnd=Q+d*dist;
        float increment=dist/18.;
        float optical=0.;
        for(int j=0;j<18;j++){
          float x=Q.x+d.x*increment*(float(j)+.5+.12*grain);
          optical+=texture2D(density,vec2(.5+.5*x/lengthX,.5)).r;
        }
        // Smooth finite-band backlight with warm ground bounce. The framing
        // gaskets shade the ends and clip oblique paths as the cell turns.
        float rim=1.-cosI;
        float v2=farEnd.y/(outerRadius-.028);
        vec3 trans=exp(-vec3(.18,.753,2.23)*optical*increment);
        float bloom=.41+.119*v2+.102*cos(v2*3.3)+.026*farEnd.x;
        bloom+=.19*exp(-sq((v2+.75)*6.))+.35*exp(-sq((v2-.78)*9.));
        bloom*=.68+.32*smoothstep(-.89,-.03,v2);
        bloom*=1.-.47*smoothstep(.37,.91,v2);
        vec3 card=mix(vec3(.92,.8,.6),vec3(.83,.92,1.0),smoothstep(-.97,.69,v2));
        float shadow=1.-.58*smoothstep(.78,1.,abs(farEnd.x)/lengthX);
        float mouth=smoothstep(lengthX-.12,lengthX,abs(farEnd.x));
        vec3 source=card*bloom*shadow + env(d)*.09;
        source=mix(source,vec3(.079,.092,.093)+.46*env(reflect(d,vec3(1.,.0,.0))),mouth);
        vec3 body=trans*source;
        float overlap=max(.0,.013-abs(Q.x));
        if(Q.x*farEnd.x<0. || overlap>.0) {
          float range=clamp(-Q.x/(d.x+1.e-7),0.,dist);
          float opened=smoothstep(.001,.84,gate);
          float mask=1.-smoothstep(.0,.009,length((Q+range*d).yz)-(.557*(1.-opened)));
          vec3 plate=vec3(.18,.21,.26)*(.7+.3*cos(8.*v2))*pow(trans,vec3(range/max(.001,dist)));
          body=mix(body,plate,mask*step(gate,.84));
        }
        vec3 r=reflect(D,n);
        float fr=.036+.964*pow(rim,5.);
        vec3 chrome=env(r);
        if(tir) body=.24*env(reflect(g,inner))+.04*vec3(.56,.92,.91);
        vec3 rgb=mix(body,chrome,fr);
        // Independent reflections from long overhead diffusers and the
        // edge of the black flag. These respond to rotation, not time.
        float ang=r.y+.067*r.x+.011*r.z;
        float soft=filament(ang,.714,.058)*(.31+.69*smoothstep(-1.,.42,P.x));
        float strip=filament(ang,.776,.0065);
        float rimLight=filament(ang,-.857,.022)*(.19+.71*ax);
        rgb+=vec3(.79,.91,1.)*(.23*soft+.51*strip+.39*rimLight)*(.38+.62*abs(r.z));
        float seam=smoothstep(.87,.992,ax);
        rgb*=1.-.42*seam;
        rgb+=vec3(.49,.83,.86)*pow(rim,2.5)*(.35+.26*sin(28.*cosI));
        rgb+=vec3(.91,.97,1.)*.18*filament(ang,.67,.007)*soft;
        rgb=mix(rgb,env(reflect(g,inner))*.71,smoothstep(.91,.965,rim));
        rgb+=vec3(.69,.88,.96)*filament(ax,.970,.0036)*(.24+.56*rim);
        // Frosted subdivisions follow the outside of the cylinder.
        float u=P.x/.042;
        float tick=abs(fract(u+.5)-.5)*.042;
        float major=1.-step(.4,mod(floor(u+.5)+60.,5.));
        float mark=filament(tick,.0,.002+.001*major)
          *smoothstep(-.56,-.547,v)*(1.-smoothstep(-.489+.10*major,-.48+.10*major,v))
          *step(.0,P.z)*step(abs(P.x),1.087);
        rgb=mix(rgb,vec3(.93,1.,1.),mark*.86);
        rgb+=grain*.006;
        gl_FragColor=vec4(max(rgb,vec3(.0)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  return {
    glass,
    update(s, gate) {
      const fraction = Math.round(s.left * brCount) / brCount
      const counts = bromineExpected(s.t, fraction, s.rate, bins)
      for (let i = 0; i < bins; i++) samples[i] = T.DataUtils.toHalfFloat((counts[i] * bins) / brCount)
      density.needsUpdate = true
      glass.uniforms.gate.value = gate
    },
  }
}

export function observationTube(tools) {
  const {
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
  } = tools
  const g = group(root, 0, 0.077)
  g.rotation.set(0.132, -0.104, 0.006)
  base(g, 2.94, -0.851, 0.943)
  const tube = group(g, 0, 0.094)
  const { glass, update } = glassCell()
  const lens = new T.CylinderGeometry(radius, radius, 2 * halfLength, 168, 1, true)
  lens.rotateZ(-Math.PI / 2)
  const gas = mesh(tube, lens, glass)
  gas.name = 'Br₂ · optical column'
  const satin = metal(0x8e99a5, 0.17)
  const lip = metal(0x899fab, 0.12, 0.59)
  // Demountable compression endcaps, spring seats and machined collars.
  for (const side of [-1, 1]) {
    const stand = group(g, side * 1.271)
    box(stand, graphite, 0.26, 0.59, 0.716, 0, -0.458)
    box(stand, steel, 0.305, 0.077, 0.81, 0, -0.696)
    box(stand, obsidian, 0.337, 0.054, 0.842, 0, -0.733)
    bolt(stand, 0, -0.594, 0.361, 0.047)
    const end = group(tube, side * halfLength)
    end.rotation.z = -side * Math.PI * 0.5
    for (const [r, width, y, m] of [
      [0.586, 0.059, -0.028, lip],
      [0.591, 0.018, -0.013, obsidian],
      [0.602, 0.019, 0.003, brass],
      [0.614, 0.118, 0.071, satin],
      [0.618, 0.034, 0.124, graphite],
      [0.604, 0.044, 0.156, alloy],
      [0.565, 0.027, 0.184, obsidian],
      [0.541, 0.04, 0.208, steel],
      [0.422, 0.025, 0.225, graphite],
      [0.213, 0.032, 0.242, satin],
      [0.137, 0.021, 0.258, brass],
      [0.097, 0.017, 0.271, obsidian],
    ])
      cyl(end, m, r, width, 0, y)
    for (const [r, y, b, m] of [
      [0.582, -0.076, 0.009, lip],
      [0.585, -0.055, 0.004, alloy],
      [0.604, 0.022, 0.011, obsidian],
      [0.612, 0.054, 0.005, alloy],
      [0.612, 0.092, 0.004, graphite],
      [0.516, 0.226, 0.006, brass],
      [0.256, 0.237, 0.007, alloy],
    ])
      ring(end, m, r, b, 0, y).rotation.x = Math.PI / 2
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4
      bolt(end, 0.47 * Math.cos(a), 0.228, 0.47 * Math.sin(a), 0.038).rotation.x = -Math.PI / 2
    }
    const knurl = new T.InstancedMesh(new T.BoxGeometry(0.021, 0.038, 0.006), steel, 112)
    for (let j = 0; j < 112; j++) {
      const angle = (2 * Math.PI * j) / 112
      knurl.setMatrixAt(
        j,
        new T.Matrix4()
          .makeRotationY(angle)
          .setPosition(0.604 * Math.sin(angle), 0.155, 0.604 * Math.cos(angle)),
      )
    }
    end.add(knurl)
  }
  // Fine reference plane remains on the wall after the partition opens.
  for (const side of [-1, 1]) {
    ring(tube, lip, 0.584, 0.007, side * 0.021).rotation.y = Math.PI / 2
    ring(tube, brass, 0.586, 0.003, side * 0.013).rotation.y = Math.PI / 2
  }
  // Release travels in a recessed track rather than sweeping the chamber.
  box(g, graphite, 1.53, 0.229, 0.492, 0, -0.628, 0.105)
  box(g, steel, 1.437, 0.153, 0.042, 0, -0.626, 0.354)
  box(g, obsidian, 1.383, 0.111, 0.037, 0, -0.626, 0.366)
  box(g, brass, 1.295, 0.022, 0.024, 0, -0.626, 0.389)
  stamp(g, 'Br₂', 0.189, 0.1, -0.944, -0.844, 0.474)
  stamp(g, '35   /   D I F F U S I O N', 1.1, 0.071, 0, -0.844, 0.474)
  const lever = group(g, -0.539, -0.626, 0.442)
  box(lever, obsidian, 0.264, 0.183, 0.116)
  box(lever, brass, 0.252, 0.157, 0.083, 0, 0, 0.048)
  for (let i = -3; i <= 3; i++) box(lever, graphite, 0.012, 0.111, 0.013, i * 0.026, 0, 0.089)
  g.updateMatrix()
  const handle = { object: lever, target: new T.Vector3(0.539, -0.626, 0.442).applyMatrix4(g.matrix) }
  return {
    handle,
    paint(s) {
      const fraction = T.MathUtils.smoothstep(s.t, 0, 0.002)
      lever.position.x = 1.078 * fraction - 0.539
      update(s, fraction)
    },
  }
}
