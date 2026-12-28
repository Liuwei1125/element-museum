import * as T from 'three'
import { lathe, hoop, metal, tube, mesh } from './energy.js'

// A blown glass envelope with two dielectric interfaces. Subtle variations
// of the normal distort the window reflection. The radiance is shared with the room.
const vertex = `
 varying vec3 point,N,V;
 void main(){
  vec4 mv=modelViewMatrix*vec4(position,1.);
  point=position;
  N=normalMatrix*normal;V=-mv.xyz;
  gl_Position=projectionMatrix*mv;
 }`
const terms = `
 varying vec3 point,N,V;
 uniform sampler2D labMap;
 uniform float power;
 vec3 room(vec3 d,float level){
   return textureLod(labMap,vec2(atan(d.z,d.x)/6.283185+.75,asin(clamp(d.y,-1.,1.))/3.14159+.5),level).rgb;
 }
 float sq(float x){return x*x;}
 vec3 lamp(vec3 d){
   return vec3(2.7,3.4,4.)*exp(-sq((d.x+.54)*59.))*smoothstep(.16,.48,d.z)*exp(-sq((d.y-.23)*1.84))
    +vec3(1.,.92,.85)*exp(-sq((d.x-.65)*79.)-sq((d.y-.3)*3.9))*smoothstep(.22,.4,d.z);
 }
`
function skin(power, bulb) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { labMap: { value: null }, power },
    defines: { BULB: bulb ? 1 : 0 },
    vertexShader: vertex,
    fragmentShader:
      terms +
      `
  void main(){
    vec3 view=normalize(V);
    vec3 n=normalize(N);
    n=normalize(n+.0043*sin(point*52.+point.yzx*17.)+.0014*cos(point.yzx*97.));
    float d=abs(dot(n,view));
    vec3 r=reflect(-view,n);
    float rim=pow(1.-d,4.);
    float depth=1./(.24+d);
    vec3 a=room(r,.74)+lamp(r);
    vec3 b=room(normalize(r+.013*vec3(-1.,1.,0.)),1.7);
    vec3 hue=vec3(.82,.958,1.);
    float F=.039+.94*rim;
    vec3 radiance=hue*(a+.24*b)*F;
    #if BULB == 1
      float image=exp(-sq((point.y-.1+.074*cos(82.*point.x)+.14*point.x*point.x)*41.))*exp(-sq(point.x*1.85));
      radiance+=power*vec3(.96,.51,.16)*(.1*image+.037*exp(-sq(point.y*2.22))*(.48+.48*d));
    #else
      float seam=exp(-abs(point.y+.845)*41.)+.43*exp(-abs(point.y-.88)*121.);
      radiance+=vec3(.38,.42,.46)*seam*(.31+rim);
    #endif
    radiance+=.014*hue*depth*rim;
    float lum=dot(radiance,vec3(.25,.66,.09));
    float opacity=clamp(.018+rim*.45+smoothstep(.01,.72,lum)*.78,0.,.925);
    if(!gl_FrontFacing)opacity*=.43;
    gl_FragColor=vec4(radiance/max(.075,opacity),opacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
  })
}
export function flaskShell(root, points) {
  return smoothLathe(root, skin({ value: 0 }, false), points)
}
function smoothLathe(root, m, points) {
  const path = new T.SplineCurve(points.map(([x, y]) => new T.Vector2(x, y)))
  return mesh(root, new T.LatheGeometry(path.getPoints(106), 128), m)
}
export function envelope(root, power) {
  const glass = skin(power, true)
  const bulb = smoothLathe(root, glass, [
    [0.56, -1.048],
    [0.62, -0.97],
    [0.64, -0.81],
    [0.7, -0.69],
    [0.93, -0.469],
    [1.091, -0.208],
    [1.132, 0.113],
    [1.075, 0.425],
    [0.924, 0.708],
    [0.69, 0.94],
    [0.374, 1.094],
    [0, 1.138],
  ])
  bulb.renderOrder = 4
  const brass = metal(0xb9a27d, 0.31, 0.88)
  lathe(root, brass, [
    [0, -1.241],
    [0.55, -1.241],
    [0.575, -1.175],
    [0.566, -1.04],
    [0.596, -1.02],
    [0.605, -0.984],
    [0.545, -0.979],
    [0, -1],
  ])
  for (let k = 0; k < 4; k++) {
    tube(
      root,
      brass,
      Array.from({ length: 84 }, (_, i) => [
        0.563 * Math.sin(i * 0.076),
        -1.2 + k * 0.051 + (0.043 * i) / 83,
        0.563 * Math.cos(i * 0.076),
      ]),
      0.021,
      90,
    )
  }
  const stalk = smoothLathe(root, skin(power, false), [
    [0.43, -1.01],
    [0.31, -0.966],
    [0.191, -0.811],
    [0.151, -0.417],
    [0.197, -0.352],
    [0.13, -0.297],
    [0, -0.284],
  ])
  stalk.renderOrder = 2
  for (const i of [-1, 1])
    tube(
      root,
      metal(0x726b68, 0.27, 0.98),
      [
        [i * 0.107, -0.68, 0.012],
        [i * 0.199, -0.239, 0.047],
        [i * 0.293, -0.091, 0.02],
        [i * 0.295, 0.035, 0.015],
      ],
      0.006,
      44,
    )
}
export function suspension(g, index) {
  const age = { value: 0 }
  const flask = smoothLathe(g, skin(age, false), [
    [0, -0.875],
    [0.32, -0.873],
    [0.47, -0.72],
    [0.55, -0.535],
    [0.566, -0.325],
    [0.497, -0.092],
    [0.29, 0.138],
    [0.184, 0.32],
    [0.179, 0.819],
    [0.209, 0.855],
    [0.207, 0.893],
    [0.178, 0.91],
    [0.154, 0.878],
    [0.155, 0.82],
    [0.152, 0.37],
  ])
  flask.renderOrder = 5
  const liquid = new T.ShaderMaterial({
    uniforms: { labMap: { value: null }, power: age },
    vertexShader: vertex,
    fragmentShader:
      terms +
      `
   void main(){
    vec3 n=normalize(N),view=normalize(V);
    vec3 r=reflect(-view,n);
    vec3 ray=refract(-view,n,.75);
    float top=smoothstep(.56,.95,n.y);
    float f=1.-abs(dot(n,view));
    float travel=max(.025,-2.*dot(point-vec3(0.,-.363,0.),ray));
    float meniscus=smoothstep(.417,.536,length(point.xz));
    float theta=atan(point.z,point.x);
    // The mixing boundary in the right-hand vessel rises from below.
    float h=clamp((point.y+.847)/.674,0.,1.);
    float advance=1.44*pow(smoothstep(.104,.974,power),.69)-.113;
    float shear=sin(6.*theta+11.*h-13.*power);
    float roll=sin(theta*3.+h*12.-9.*power+.75*shear);
    float mixDepth=advance-h+.091*roll+.046*shear+.025*sin(13.*theta-15.*power+6.*roll);
    float k=smoothstep(.106,.21,power)*smoothstep(-.21,.25,mixDepth);
    float turn=4.*k*(1.-k);
    vec3 density=mix(vec3(1.,5.81,3.87),vec3(2.74,2.81,2.39),k)+vec3(.59,.92,-.37)*turn;
    vec3 color=exp(-density*travel)*(.53+.32*max(-n.y,0.)+.22*sin(3.6*point.y));
    color+=mix(vec3(.09,.003,.01),vec3(.019,.021,.037),k)*(.78-.49*n.y);
    color*=.46+.54*smoothstep(-.868,-.809,point.y);
    color+=mix(vec3(.238,.002,.017),vec3(.024,.026,.046),k)*exp(-sq(12.*(point.y+.748)))*(.71+.29*sin(theta*3.));
    float spec=.016+.48*pow(f,4.);
    vec3 sky=min(vec3(3.),room(r,2.2)+lamp(r));
    color+=sky*spec*(.61-.469*top);
    color+=vec3(.42,.43,.46)*(.009+.092*meniscus)*top;
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
  })
  const juice = smoothLathe(g, liquid, [
    [0, -0.854],
    [0.31, -0.851],
    [0.449, -0.699],
    [0.539, -0.498],
    [0.548, -0.33],
    [0.526, -0.199],
    [0.513, -0.166],
    [0.469, -0.182],
    [0.27, -0.184],
    [0, -0.184],
  ])
  return (p) => {
    age.value = index ? p : 0
    juice.rotation.z = index ? 0.018 * Math.sin(52 * p) * Math.sin(Math.PI * p) : 0
  }
}

// Dispersions in the two luminescence films. Integrate along the refracted
// path to the *first* exit through the cylindrical wall, surface or floor.
// All constants control display appearance, not laboratory concentrations.
export function dispersion(root, blue) {
  const power = { value: 0 }
  const r = blue ? 0.303 : 0.546,
    low = -0.795,
    high = blue ? 0.354 : -0.427
  const wall = skin(power, false)
  wall.fragmentShader = wall.fragmentShader.replace(
    'float lum=dot',
    `
    float range=abs(point.y-(${high}));
    float spill=exp(-3.36*range);
    float leak=pow(1.-d,2.)*.14+.011;
    radiance+=power*(spill*leak*${blue ? 'vec3(.18,.087,1.)' : 'vec3(.24,1.,.055)'}+vec3(.09,.153,.53)*(.006+.057*rim));
    float lum=dot`,
  )
  const shell = smoothLathe(
    root,
    wall,
    blue
      ? [
          [0, -0.859],
          [0.247, -0.858],
          [0.329, -0.825],
          [0.339, -0.713],
          [0.342, 0.392],
          [0.339, 0.556],
          [0.242, 0.643],
          [0.234, 0.704],
          [0.198, 0.707],
          [0.187, 0.657],
        ]
      : [
          [0, -0.863],
          [0.385, -0.857],
          [0.536, -0.82],
          [0.57, -0.734],
          [0.576, -0.326],
          [0.586, 0.71],
          [0.59, 0.824],
          [0.614, 0.863],
          [0.616, 0.881],
          [0.604, 0.887],
          [0.565, 0.862],
          [0.558, 0.767],
        ],
  )
  shell.renderOrder = 5
  if (!blue) {
    const pos = shell.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const u = Math.max(0, (pos.getY(i) - 0.691) / 0.212)
      const flare = u * u * Math.exp(-Math.pow((pos.getX(i) + 0.596) * 21, 2) - Math.pow(pos.getZ(i) * 6.2, 2))
      pos.setX(i, pos.getX(i) - 0.103 * flare)
      pos.setY(i, pos.getY(i) + 0.038 * flare)
    }
    shell.geometry.computeVertexNormals()
  }
  const liquid = new T.ShaderMaterial({
    uniforms: {
      power,
      labMap: { value: null },
      radius: { value: r },
      top: { value: high },
      floorY: { value: low },
      blue: { value: blue ? 1 : 0 },
    },
    vertexShader: vertex.replace(
      'N=normalMatrix*normal;V=-mv.xyz;',
      'N=normal;V=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz-position;',
    ),
    fragmentShader:
      terms +
      `
    uniform float radius,top,floorY,blue;
    float noise(vec3 p){
     p=fract(p*.1031);p+=dot(p,p.zxy+33.33);
     return fract((p.x+p.y)*p.z);
    }
    void main(){
      vec3 n=normalize(N), eye=normalize(V), d=refract(-eye,n,.751);
      float y=clamp((point.y-floorY)/(top-floorY),.0,1.);
      float u=dot(point.xz,d.xz),a=dot(d.xz,d.xz);
      float radial=(-u+sqrt(max(.0,u*u+a*(radius*radius-dot(point.xz,point.xz)))))/max(.0001,a);
      float end=d.y>.0 ? top : floorY;
      float vertical=abs(point.y-end)/max(.0001,abs(d.y));
      float stepD=min(1.44,min(radial,vertical))/18.;
      vec3 p=point+d*stepD*.5;
      vec3 energy=vec3(.0);
      float tr=1.;
      vec3 tint=mix(vec3(.252,1.462,.059),vec3(.246,.149,1.82),blue);
      for(int i=0;i<18;i++){
        float track=length(p.xy-vec2(.011,-.223));
        float line=exp(-sq(track*12.7));
        float axis=exp(-sq(6.*length(p.xz)));
        float scatter=1.+.04*sin(p.y*37.+p.z*8.)+.09*(noise(floor(p*228.))-.5);
        float g=mix(1.31-.83*p.x-.32*p.z,.143+.541*axis+.966*line,blue);
        float stepTr=exp(-stepD*mix(4.1,2.57,blue)*scatter);
        energy+=tr*(1.-stepTr)*g*tint;
        tr*=stepTr;
        p+=stepD*d;
      }
      vec3 reflected=reflect(-eye,n);
      float f=pow(1.-max(.0,dot(n,eye)),4.);
      float edge=exp(-sq((top-point.y)*94.));
      vec3 inactive=vec3(.123,.153,.177)*(1.-tr)*mix(1.,.25,blue);
      vec3 light=energy+.022*tint+edge*tint*(.26+.16*blue)+tint*.081*exp(-sq(y*13.));
      vec3 col=mix(inactive,light,power);
      col+=min(vec3(1.94),lamp(reflected)+room(reflected,2.2))*(.021+.115*f);
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  })
  const body = smoothLathe(root, liquid, [
    [0, low],
    [r * 0.802, low],
    [r * 0.965, low + 0.02],
    [r, low + 0.088],
    [r, high - 0.038],
    [r, high + 0.006],
    [r * 0.973, high + 0.014],
    [r * 0.82, high],
    [0, high],
  ])
  return (k) => {
    power.value = k
    body.visible = true
  }
}
