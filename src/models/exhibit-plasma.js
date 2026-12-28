// Atmospheric-pressure colour would be misleading here. Each rendering
// corresponds to the photographed excited tube under dark-field illumination.
import * as T from 'three'
import { sin, cos, TAU, lathe, tube, wave, paint, halo, group, glass } from './exhibit-tools.js'
import { field, fb } from './exhibit-finish.js'
const lamps = {
  // Chinese name, centre, outer, peak intensity, relative radial concentration, winding, first/last axial coordinate, angular offset, shoulder
  1: ['氢', 0xb99fff, 0x5533b4, 2.64, 0.65, 5.68, -1.12, 0.98, 0.49, 0.86],
  2: ['氦', 0xffc8fb, 0xbc4abf, 6.23, 0.58, 6.07, -1.23, 0.945, 0.22, 0.81],
  7: ['氮', 0xe98dff, 0x6804fc, 2.51, 0.78, 6.41, -1.16, 0.94, -0.51, 0.912],
  10: ['氖', 0xffa74b, 0xff2303, 12.53, 0.58, 5.23, -1.13, 0.844, -0.22, 0.811],
  18: ['氩', 0xe995ff, 0x6720ef, 3.17, 0.72, 5.84, -1.196, 0.937, 0.34, 0.867],
  36: ['氪', 0xffefe9, 0xaba1e7, 1.43, 0.82, 5.98, -1.2, 0.79, -0.783, 0.765],
  54: ['氙', 0xbcd8ff, 0x3858ed, 5.69, 0.68, 6.14, -1.25, 0.955, 0.48, 0.878],
}
export function ampoule(z, L) {
  const { root, exhibit } = L
  const [name, a, b, gain, spread, turns, lo, hi, phase, neck] = lamps[z]
  const r = 0.331 + ((z * 7) % 9) * 0.0031
  const profile = [
    [0.0001, -1.36],
    [r * 0.38, -1.354],
    [r * 0.681, -1.333],
    [r * 0.849, -1.302],
    [r * 0.936, -1.26],
    [r * 0.988, -1.193],
    [r, -1.107],
    [r, -0.51],
    [r, 0.033],
    [r, neck - 0.15],
    [r, neck],
    [r * 0.974, neck + 0.086],
    [r * 0.862, neck + 0.158],
    [r * 0.62, neck + 0.296],
    [r * 0.39, neck + 0.441],
    [r * 0.287, neck + 0.52],
    [r * 0.24, neck + 0.57],
    [r * 0.23, 1.482],
    [r * 0.213, 1.514],
    [r * 0.137, 1.542],
    [r * 0.001, 1.556],
  ]
  // Two concentric surfaces, with a refracted line integral through the
  // positive column. Axial bands bow towards the glass alongside the wire.
  const material = new T.ShaderMaterial({
    uniforms: {
      excitation: { value: 1 },
      age: { value: 0 },
      tubeDims: { value: new T.Vector4(r, lo, hi, neck) },
      band: { value: new T.Vector4(turns, phase, gain, spread) },
      hot: { value: new T.Color(a) },
      cool: { value: new T.Color(b) },
      species: { value: z },
    },
    vertexShader: `
   varying vec3 P,V,N,E;
   void main(){
    P=position;
    vec4 mv=modelViewMatrix*vec4(position,1.);
    V=-mv.xyz;N=normalMatrix*normal;
    E=-(mv.xyz*mat3(modelViewMatrix));
    gl_Position=projectionMatrix*mv;
   }`,
    fragmentShader:
      field +
      `
    varying vec3 P,V,N,E;
    uniform float excitation,age,species;
    uniform vec4 tubeDims,band;
    uniform vec3 hot,cool;
    float sq(float a){return a*a;}
    void main(){
      float r=tubeDims.x, L=tubeDims.y, H=tubeDims.z, shoulder=tubeDims.w;
      vec3 ray=-normalize(E);
      vec3 n=normalize(N),v=normalize(V);
      float grazing=pow(1.-max(0.,dot(n,v)),2.6);
      float blink=exHash(P.xz*103.73+P.y);
      // Integrate over the chord, bounded at the fire-polished bottom
      // and clipped along the taper. Refraction compresses edge pixels.
      vec3 q=P;
      q.xz*=.995;
      float A=dot(ray.xz,ray.xz)+.00001, B=dot(q.xz,ray.xz);
      float tWall=(sqrt(max(0.,B*B-A*(dot(q.xz,q.xz)-r*r)))-B)/A;
      float tEnd=(ray.y>=0.?1.51-q.y:-1.36-q.y)/max(.0001,abs(ray.y))*sign(ray.y+.000001);
      float span=max(0.,min(tWall,tEnd));
      float stepSize=span/32.;
      vec3 sum=vec3(0.);
      float cyl=band.x*6.283185/(H-L);
      float time=sin(age*2.6+species)*.016;
      float leads=(P.y-L)*cyl+band.y;
      for(int i=0;i<32;i++){
        vec3 p=q+ray*((float(i)+.47+blink*.16)*stepSize);
        float y=p.y;
        float k=(y-L)/(H-L);
        float nozzle=1.-.82*smoothstep(shoulder,shoulder+.61,y);
        nozzle*=.11+.89*smoothstep(-1.36,-1.19,y);
        vec2 x=p.xz/r/max(.05,nozzle);
        float angle=(y-L)*cyl+band.y+.42*sin(y*7.2+band.y);
        vec2 turn=vec2(cos(angle),sin(angle));
        float radial=length(x);
        float section=smoothstep(-.14,.085,k)*(1.-smoothstep(.95,1.19,k));
        float distanceToCoil=dot(turn,x);
        float charge=.85+.129*sin(angle*1.03+.31)+.06*sin(2.06*angle);
        float curl=(angle+.63*turn.x+x.y*.85+x.x*1.4+.24*sin(3.*y+band.y)+time);
        float arc=exp(-sq((radial-.68-.083*cos(curl)) * (species==1.?9.8:5.5)));
        float shell=exp(-sq((radial-.49+.43*cos(curl*.5)) * 3.));
        float column=exp(-sq(length(x+turn*.144)/band.w)*1.67);
        float zone=exp(-sq((k-.447)*3.93));
        float stria=exp(-sq(sin(curl*.5)*6.3));
        float bore=smoothstep(.56,.787,radial)*(1.-smoothstep(.7,.94,radial));
        float radialGlow=arc*(.118+stria*1.22)+shell*.176;
        float focus=exp(-sq((y-L-.4*distanceToCoil*.3)*6.7))+exp(-sq((y-H+.23*distanceToCoil*.3)*7.3));
        float edgeArc=exp(-sq((y-L-.224-.34*x.x+.15*x.y)*20.))+exp(-sq((y-H+.133-.27*x.x+.19*x.y)*27.));
        radialGlow+=edgeArc*(species==1.||species==10.?1.79:.33)*arc;
        if(species==36.) radialGlow+=.66*arc*stria+.32*exp(-sq(9.*radial));
        radialGlow+=focus*arc*.54;
        float central=column*(.51+.79*zone)*charge;
        float trace=.59*arc+.63*column+1.2*bore;
        if(species==1.) central*=.09+.82*zone;
        if(species==2.) central*=1.05+.13*cos(curl);
        if(species==7.) central*=1.-.29*cos(3.1*y+band.y);
        if(species==36.) central*=.39+zone*1.17;
        if(species==54.) central*=.67+.43*cos(curl+.82);
        float pulse=.64+.27*cos(curl+.3)+.19*distanceToCoil;
        float contour=(.006+.76*stria)*(1.-smoothstep(.842,.931,radial));
        vec3 val=hot*(radialGlow*(.33+.89*pulse)+central+contour*.31)+cool*trace*.05;
        if(species==10.){
          float blend=.8*exp(-sq((k-.38)*4.085))*(1.-smoothstep(.25,.792,radial));
          val+=mix(vec3(.12,.13,.0),vec3(.19,.014,.783),blend)*(.44+.9*central);
          val+=vec3(1.,.76,.042)*contour*arc;
        }
        sum+=stepSize*val*section*(1.-smoothstep(.69,.9,radial));
      }
      float rim=exp(-sq((length(P.xz)/r-.981)*91.));
      float ripple=exF((P.xy+.18*P.z)*4.73);
      float coil=dot(normalize(P.xz+vec2(.0001)),vec2(cos(leads),sin(leads)));
      vec3 strip=reflect(-v,n);
      float glint=pow(max(0.,dot(strip,normalize(vec3(-.62,.68,.49)))),22.);
      float edge=pow(abs(dot(n,normalize(vec3(.68,-.68,.07)))),11.);
      float lines=pow(max(0.,-coil),298.)*(.04+.96*smoothstep(.07,.4,length(sum)));
      float haze=pow(exN(P.xy*214.+P.z),11.);
      float dust=.027*pow(blink,58.)+.077*haze;
      float k=(P.y-L)/(H-L);
      float lobe=exp(-sq((k-.53)*3.));
      float overlap=smoothstep(.015,.11,k)*(1.-smoothstep(.88,1.15,k));
      float modulator=sin((P.y-.17)*8.72+.47*species+P.x+P.z);
      float drive=pow(max(.001,.42+.32*lobe+.24*modulator),1.52);
      if(species==1.) drive=(.13+.62*exp(-sq((k-.43)*6.3))+.33*pow(.5+.5*modulator,2.));
      if(species==36.) drive=.08+smoothstep(.164,.38,k)*(1.01-smoothstep(.728,.906,k));
      if(species==7.) drive*=.57+.81*smoothstep(.08,.52,k);
      if(species==54.) drive*=.62+.4*overlap;
      vec3 color=pow(max(vec3(0.),sum*.92),vec3(1.56))*(band.z*excitation*3.82*drive);
      if(species==10.){
        color.g*=.42;
        color.r*=2.3;
        color.b*=1.89;
      }
      if(species==7.||species==18.){
         color.r*=.69;color.g*=.54;color.b*=1.68;
      }
      color+=excitation*hot*(.28*lines*(.16+.85*smoothstep(.07,.28,length(sum)))+.032*glint+grazing*.048)*(.63+.43*ripple);
      color+=mix(vec3(.033,.082,.26),cool,.29)*(.23*grazing+.069*edge+.092*glint+dust+.012*rim)*(.5+1.31*ripple);
      color+=vec3(.32,.51,.75)*(.008+.19*glint+.26*grazing+.016*rim)*(.19+.81*(1.-excitation));
      // Soft photographic shoulder, independent response per channel.
      color=1.-exp(-max(vec3(0.),color));
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`,
  })
  const vessel = lathe(root, material, profile)
  const pos = vessel.geometry.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      s = pos.getZ(i)
    const f = 0.0021 * fb(x * 5, y * 5, s * 5 + z)
    pos.setXYZ(i, x * (1 + f) + 0.014 * Math.max(0, y - 0.89) ** 2, y + f, s * (1 + f * 0.8))
  }
  vessel.geometry.computeVertexNormals()
  const frame = group(root)
  // The outer wire follows the blown glass and lifts slightly at two bends.
  const wire = paint(0x0f0428, 0.86, 0.52, { envMapIntensity: 0.04 })
  const turnsPath = wave(228, (u) => {
    const y = lo + u * (hi - lo)
    const angle = phase + turns * u * TAU + 0.42 * sin(y * 7.2 + phase)
    const k =
      r + 0.0077 + 0.024 * Math.exp(-Math.pow((u - 0.447) * 32, 2)) + 0.009 * Math.sin(11 * u + phase) ** 4
    return [k * cos(angle), y, k * sin(angle)]
  })
  tube(frame, wire, turnsPath, 0.0078, 476)
  root.rotation.set(0.065, -0.042, z === 2 ? -0.713 : z === 54 ? -0.78 : z === 10 ? -0.708 : -0.868)
  const tip = glass(0x939cf2, 0.13)
  lathe(root, tip, [
    [0.03, 1.501],
    [0.064, 1.518],
    [0.048, 1.543],
    [0.026, 1.554],
    [0, 1.556],
  ]).renderOrder = 3
  const falloff = [-0.8, -0.19, 0.412].map((y) => halo(root, b, 1.35, 0, y, 0.011))
  return exhibit(
    name + '气 · 绕线封管',
    '采用实拍中的封管形态，按当次放电的色调重建辉光。绕线为管外结构，常态气体无色。',
    '关闭放电',
    (t, d) => {
      const q = (1 - d) * (0.994 + 0.006 * cos(23 * t))
      material.uniforms.excitation.value = q
      material.uniforms.age.value = t
      falloff.forEach((fn) => fn(q * 0.044 * Math.sqrt(gain)))
    },
  )
}
