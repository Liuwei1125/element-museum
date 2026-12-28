import * as T from 'three'
import { volume, v, pulse, s } from './energy.js'

// A spreading layer above the impact. The side camera can see the low
// flame and the reflection under this veil, while a high camera looks
// down through the light scattered by successive whorls of aerosol.
export function fume(root, path, transform) {
  const show = volume(root, '#858a90', '#e8e4df', 2)
  const obj = root.children.at(-1)
  const mat = obj.material
  obj.renderOrder = 13
  mat.blending = T.NormalBlending
  const plume = Array.from({ length: 5 }, () => new T.Vector4())
  mat.uniforms.plume = { value: plume }
  mat.uniforms.shock = { value: 0 }
  mat.uniforms.gust = { value: 0 }
  mat.uniforms.draft = { value: new T.Vector3() }
  mat.uniforms.front = { value: new T.Vector4() }
  mat.fragmentShader = `
  varying vec3 ray,eye;
  uniform highp sampler3D field;
  uniform float clock,power,age,shock;
  uniform vec4 plume[5];
  uniform vec4 front;
  uniform vec3 draft;uniform float gust;
  void main(){
    bool inside=all(lessThan(abs(eye),vec3(1.)));
    if(inside==gl_FrontFacing)discard;
    vec3 dir=normalize(ray);
    vec3 a=(-1.-eye)/dir,b=(1.-eye)/dir;
    vec3 lo=min(a,b),hi=max(a,b);
    float t0=max(0.,max(max(lo.x,lo.y),lo.z));
    float t1=min(min(hi.x,hi.y),hi.z);
    float dt=(t1-t0)/41.;
    vec3 hash=fract(gl_FragCoord.xyx*vec3(.1031,.103,.0973));
    hash+=dot(hash,hash.yzx+33.33);
    float jitter=fract((hash.x+hash.y)*hash.z);
    vec3 p=eye+dir*t0;
    // A broad overhead source strongly backlights the low clouds.
    float overhead=smoothstep(.13,.89,-dir.y);
    float thick=smoothstep(5.76,11.44,power);
    float alpha=.0;
    vec3 sum=vec3(.0);
    for(int i=0;i<41;i++){
      // Stagger depth samples with low-discrepancy offsets. Fix the
      // seed in image space to avoid temporal noise when paused.
      vec3 x=p+dir*dt*(.273+.454*fract(jitter+.618034*float(i)));
      p+=dir*dt;
      float h=clamp(x.y*.5+.5,0.,.999);
      int index=int(4.*h);
      vec4 c=mix(plume[index],plume[index+1],fract(h*4.));
      vec2 delta=x.xz-c.xz;
      float distance0=length(delta);
      float mask=1.-smoothstep(.634,.992,length(x.xz));
      mask*=1.-smoothstep(c.w+.151,c.w+.432,distance0);
      if(mask<.002||abs(x.y)>.986)continue;
      float azimuth=atan(delta.y,delta.x+.00001);
      // The clearing behind the outward fold picks up the real
      // release position. The vertical profile rolls over at the lip.
      vec2 fromBurst=x.xz-front.xy;
      float distanceB=length(fromBurst);
      // An uneven front outruns the rolling fog. Rays on the far
      // side take longer to strike the dish and lose coherence first.
      float theta=atan(fromBurst.y,fromBurst.x+.0001);
      float rim=.635+.119*sin(theta*3.+4.62*h)+.063*sin(theta*8.-4.81*h);
      rim+=.091*sin(13.1*fromBurst.y+19.7*fromBurst.x-5.45*h);
      float lip=distanceB-.047-rim*front.z;
      float pressure=front.w*exp(-93.*lip*lip-3.23*x.y*x.y);
      // Rarefaction behind the expanding lip pulls the lower cloud
      // outwards before the upper edge rolls over into it.
      float shoulder=front.w*exp(-21.*lip*lip-2.34*x.y*x.y);
      vec2 axis=fromBurst/max(.051,distanceB);
      float rollAngle=8.*lip-2.74*x.y-6.4*front.z+1.6*sin(3.*theta);
      float pull=shoulder*(.105+.092*cos(rollAngle));
      float rotation=.48*clock+4.16*h+distance0*5.6+pressure*2.1;
      float swirl=sin(rotation+.24*sin(azimuth*5.+clock*2.7));
      vec2 xz=mat2(cos(swirl),-sin(swirl),sin(swirl),cos(swirl))*delta;
      vec3 u=x;
      u.xz+=.187*xz-axis*(.149*pressure+pull);
      u.xz+=vec2(-axis.y,axis.x)*shoulder*.037*sin(6.*theta-8.*front.z);
      // Keep a slower-moving top as granules skim the surface.
      u.xz+=draft.xy*(1.-h)*(1.-h);
      u.y+=pressure*(.27-3.2*lip)+.16*shoulder*sin(rollAngle);
      // As the source opens, the upper layer slips over the cold
      // surface in broad, irregular sheets, then decelerates.
      float separation=front.w*(1.-smoothstep(.296,.57,front.z));
      float eddy=3.*theta+11.*distanceB-31.*front.z;
      u.xz+=separation*vec2(-axis.y,axis.x)*.167*sin(eddy+8.2*h);
      u.y+=separation*.195*sin(eddy+2.*theta-.97*h);
      vec3 flow=u*vec3(.524,.286,.562)-clock*vec3(.077,.149,.056);
      flow.xz+=.044*sin(vec2(4.72,3.49)*clock+vec2(12.81,-9.47)*h+x.zx*6.21);
      // Shear in the wake, with its strongest vertical gradient
      // nearest the water. The moving pressure maximum is advected.
      float w=clock*12.39-h*10.72+distance0*3.17;
      flow.xz+=gust*vec2(.121*sin(w+3.7*x.z),.137*cos(1.4*w+2.4*x.x));
      flow.y+=gust*.107*cos(w-azimuth);
      vec4 l=texture(field,flow*.513)-.5;
      vec4 m=texture(field,flow+.151*l.xzy)-.5;
      vec4 n=texture(field,flow*1.96+.13*m.yxz+.18*l.xyz)-.5;
      vec4 fine=texture(field,flow*4.62+.111*n.zyx+.25*m.zxy)-.5;
      float f=.681*l.z+.47*m.y+.179*n.x+.1*fine.w;
      float d=length(delta+.274*l.xy+.163*m.wy+.04*n.zw);
      float breadth=c.w+.119*f;
      float inner=1.-smoothstep(.27*breadth,breadth+.161,d+.161*f+.062*sin(3.*azimuth+.38*clock+h*5.33));
      float ridges=exp(-abs(d-breadth+.101*f)*32.);
      float vein=exp(-abs(f+.091*n.y-.056)*23.);
      float lobe=pow(max(0.,.439+1.37*f+.234*m.x),2.);
      float y=x.y-.369*l.z-.22*m.x-.081*n.z;
      float fog=exp(-5.16*y*y);
      float roll=length(vec2(lip+.065*l.x,y*.38-.058+.048*m.x));
      float fold=front.w*exp(-abs(roll-.106-.025*n.y)*37.);
      float billow=exp(-abs(d-breadth-.078*l.z-.062*m.y+.124*y)*53.);
      float threads=smoothstep(-.21,.18,n.y+.45*m.y+.61*l.z);
      float cap=1.-smoothstep(.67,.977,abs(x.y));
      float shell=exp(-abs(y-.34*l.x-.138*xz.y)*16.);
      float spiral=exp(-abs(length(xz-vec2(.19+.078*l.y,-.34))-.24-.133*f)*25.);
      float column=(.639*inner+.608*ridges+.348*spiral)*mask*cap;
      // Thin rolled ribbons fan out along the water surface as the
      // broader, slower layer lifts. Disturb the arcs azimuthally.
      float phi=azimuth+.56*swirl+.511*y-.14*clock+.117*f;
      float stream=exp(-abs(sin(7.*phi)+.147*m.z+.082*n.y)*7.);
      float skirt=smoothstep(.22,.59,d)*exp(-abs(y+.09-.13*l.z)*11.);
      float rho=column*(fog*(.096+vein*.85+lobe*2.39)+.346*shell);
      rho+=mask*cap*(fold*(.43+.62*threads)+billow*fog*(.56+.97*threads));
      rho+=mask*cap*skirt*(stream*1.42+.07*vein)*(.79+1.46*front.w);
      rho*=.43+1.08*smoothstep(-.23,.25,m.y+.69*n.z+.51*l.x);
      // Optical depth suppresses the distant sheets as the front
      // scatters the overhead softbox into the lens.
      float scatter=clamp(.667+.437*m.z+.49*l.z+.391*n.y-.264*alpha,.285,1.);
      scatter+=.146*threads*billow+.141*fold+.035*thick;
      vec3 emission=vec3(.939,.957,.968)*scatter;
      emission+=vec3(.141,.095,.062)*age*exp(-5.68*d*d);
      emission+=vec3(.099,.111,.119)*(overhead+.41*shock);
      emission+=vec3(.078,.112,.156)*front.w*(.31+.87*pressure);
      // Backlit droplets keep a pale blue leading rim after the
      // source disappears, subdued through the denser foreground.
      emission+=vec3(.187,.214,.251)*front.w*(1.-shock)*threads*(1.-alpha);
      float lifted=front.w*smoothstep(.653,.802,front.z);
      emission+=vec3(.29,.305,.329)*lifted*threads*clamp(.32+.43*n.z,0.,1.);
      // Broadening of the optically thin edge redistributes the
      // incident light. A denser layer shades its own interior.
      float envelope=draft.z;
      float shade=smoothstep(.48,.95,alpha)*(envelope+.078*thick);
      emission*=1.-.121*shade;
      // Additional self-shadow once the initial veil closes.
      float exposed=smoothstep(.465,.882,scatter);
      emission+=thick*(exposed-.408)*.17;
      emission*=1.-.062*thick*smoothstep(.24,.72,alpha);
      emission*=1.-.113*(1.-thick)*smoothstep(2.8,5.7,power)*smoothstep(.64,1.2,scatter);
      // Alternating laminae of spray are strongly backlit only as
      // they detach. Crest and shadow travel on the same flow field.
      float ridge=clamp(.48+1.81*l.y+1.17*m.y+.75*n.w,0.,1.);
      float shearMix=front.w*(1.-smoothstep(.48,.78,front.z));
      emission+=vec3(.594,.668,.727)*shearMix*(ridge-.526);
      emission*=1.+separation*(.433*sin(eddy+2.*h)-.069);
      // Diffuse cores conceal the flash. The outer torn shreds
      // are backlit for longer as the lower aerosol clears.
      float interfaceLight=clamp(.49+1.31*l.z+.96*m.z+.65*n.y,.0,1.);
      emission+=lifted*(interfaceLight*interfaceLight-.328)*vec3(.425,.476,.491);
      // The shock tilts the sheet into the rear strip light. At
      // shallow incidence the coolest glints survive well after the
      // source. Shadow and highlight track the turbulent density field.
      float detach=front.w*(1.-smoothstep(.103,.321,front.z));
      float face=clamp(.51+1.8*l.x+1.51*m.w+.62*fine.z,.0,1.);
      float tail=front.w*smoothstep(.469,.682,front.z);
      float shine=face*face*threads;
      emission+=detach*vec3(2.15,2.62,3.26)*(face*face-.374);
      emission+=tail*vec3(1.061,1.348,1.968)*(shine-.203);
      // The core itself is shaded by the denser part of the spray;
      // the camera sees the shortwave scatter from its thinner edge.
      emission+=separation*vec3(-.058,.019,.093);
      emission-=vec3(.029,.027,.023)*smoothstep(.129,.351,front.z)*
                (1.-smoothstep(.45,.681,front.z))*front.w*smoothstep(.63,1.11,scatter);
      emission+=vec3(-.021,.004,.034)*front.w;
      // Directional light on a lifted sheet, broader on the
      // back-facing mist as its trailing edge opens.
      float trailing=front.w*smoothstep(.361,.652,front.z)*(1.-smoothstep(.72,.777,front.z));
      emission+=vec3(.05,.115,.142)*trailing;
      float extinction=1.-exp(-dt*power*rho*(.419+1.275*overhead));
      sum+=emission*(1.-alpha)*extinction;
      alpha+=(1.-alpha)*extinction;
      if(alpha>.989)break;
    }
    gl_FragColor=vec4(sum/max(.0001,alpha),alpha);
  }`
  const spot = v(),
    scratch = v()
  return (p, hit, flash, burn) => {
    // The original overhead shot clears between 81.27 s and 86.6 s.
    // See docs/fire-macro7.md for the nonlinear playback mapping.
    const early =
      0.548 * pulse(p, hit, hit + 0.009, hit + 0.075, hit + 0.121) +
      pulse(p, hit + 0.103, Math.max(0.238, hit + 0.115), 0.257, 0.369) +
      1.423 * pulse(p, 0.249, 0.265, 0.281, 0.315) +
      0.111 * pulse(p, 0.319, 0.337, 0.339, 0.351) +
      0.086 * pulse(p, 0.37, 0.376, 0.411, 0.466) +
      0.041 * pulse(p, 0.37, 0.376, 0.382, 0.414)
    const late = pulse(p, 0.4446, 0.453, 0.484, 0.879)
    const surge = pulse(p, 0.445, 0.451, 0.487, 0.636)
    if (early + late < 0.002) {
      obj.visible = false
      return
    }
    const time = s(p, hit, 0.32)
    const drift = s(p, 0.412, 0.84)
    // The fast rim of the first cloud outruns the denser centre.
    const lift = pulse(p, Math.max(hit + 0.075, 0.243), Math.max(hit + 0.082, 0.261), 0.262, 0.272)
    const rimRoll = pulse(p, Math.max(hit + 0.078, 0.218), Math.max(0.228, hit + 0.085), 0.229, 0.24)
    const width = 1.604 + 0.622 * time + 0.286 * drift + 0.218 * surge + 0.172 * lift + 0.145 * rimRoll
    const x = -0.01 + 0.164 * time + 0.306 * drift,
      z = -0.044 + 0.09 * drift
    const y = 0.191 + 0.372 * time + 0.524 * drift
    for (let i = 0; i < 5; i++) {
      const t = i / 4
      transform(path(Math.max(hit, p - 0.019 - t * 0.128), scratch), spot)
      const plumeWidth = (0.193 + 0.362 * time + 0.069 * late) * (0.417 + 1.13 * t)
      plume[i].set(
        (spot.x * (0.79 - 0.441 * time) + 0.16 * Math.sin(p * 7.2 + t * 2.9) - x) / width,
        0,
        (spot.z * (0.79 - 0.354 * time) + 0.137 * Math.cos(t * 9 + p * 11) - z) / width,
        plumeWidth,
      )
    }
    const loft = mat.uniforms.draft.value
    transform(path(p, scratch), spot)
    loft.copy(spot)
    transform(path(Math.max(hit, p - 0.014), scratch), spot)
    loft.sub(spot)
    const skim = pulse(p, hit + 0.072, hit + 0.124, 0.418, 0.451)
    loft.set(0.58 * loft.x * skim, 0.58 * loft.z * skim, lift)
    transform(path(0.45, scratch), spot)
    mat.uniforms.front.value.set(
      (spot.x - x) / width,
      (spot.z - z) / width,
      0.364 * s(p, 0.445, 0.454) + 0.291 * s(p, 0.449, 0.497) + 0.345 * s(p, 0.472, 0.609),
      surge,
    )
    // The moving bead vents several small puffs before the final flash.
    mat.uniforms.gust.value = pulse(p, 0.35, 0.375, 0.381, 0.435)
    mat.uniforms.shock.value = flash
    show(
      // Faster convection during the initial lift and flash, then
      // residual drift. Evaluate directly, including on reverse seek.
      19.1 * p +
        34.68 * s(p, hit, 0.492) +
        4.47 * s(p, 0.445, 0.4526) +
        1.41 * s(p, 0.449, 0.482) -
        0.911 * s(p, 0.503, 0.625),
      early * 5.14 + late * 0.849 + flash * 0.015 + surge * 0.215,
      x,
      y,
      z,
      width,
      0.797 + 0.386 * drift,
      width,
      burn,
    )
  }
}
