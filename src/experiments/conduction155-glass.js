import * as T from 'three'

// An original engraved optical target. Rendered into a recessed
// optical plane behind the ITO coating, sampled with distance-dependent blur.
function targetTexture() {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 1280
  const g = c.getContext('2d')
  g.translate(1024, 640)
  const wash = g.createLinearGradient(-650, -610, 570, 580)
  ;['#115783', '#122858', '#0f1944', '#392647', '#953c24'].forEach((v, i) => wash.addColorStop(i / 4, v))
  g.fillStyle = wash
  g.fillRect(-1024, -640, 2048, 1280)
  const spectrum = g.createConicGradient(0, 0, 0)
  ;['#fe9049', '#ff437f', '#934bff', '#678aff', '#00ceff', '#20f9bc', '#d5faa2', '#fff49c', '#fe9049'].forEach(
    (v, i) => spectrum.addColorStop(i / 8, v),
  )
  const circle = (r, w, color) => {
    g.strokeStyle = color
    g.lineWidth = w
    g.beginPath()
    g.arc(0, 0, r, 0, 2 * Math.PI)
    g.stroke()
  }
  // Radial resolution wedges, vernier graduations and guilloché rosettes
  // keep the clearing legible from the full bench down to a phone inset.
  g.strokeStyle = '#b0e6ff36'
  g.lineWidth = 1.7
  for (let i = -18; i <= 18; i++) {
    g.beginPath()
    g.moveTo(-1024, i * 60)
    g.lineTo(1024, i * 60)
    g.moveTo(i * 60, -640)
    g.lineTo(i * 60, 640)
    g.stroke()
  }
  for (const side of [-1, 1]) {
    g.save()
    g.translate(side * 650, 0)
    for (let j = 0; j < 3; j++) {
      const n = 5 * 2 ** j
      for (let i = 0; i < n; i++) {
        g.fillStyle = ['#ff917f', '#fff099', '#91f2ff'][j]
        g.fillRect(-105 + (i * 210) / n, j * 115 - 158, 105 / n, 83)
      }
    }
    for (const d of [-1, 1]) {
      const y = d * 310
      for (let i = 0; i < 6; i++) {
        g.fillStyle = ['#f45d88', '#ffac5d', '#fdef7a', '#82dfb5', '#5abbff', '#cd8aff'][i]
        g.fillRect(-111 + i * 37, y - 35, 33, 66)
      }
      g.fillStyle = '#d9efff'
      g.font = '600 30px ui-monospace, monospace'
      g.textAlign = 'center'
      g.fillText(side < 0 ? 'In₂O₃' : 'Sn', 0, y + d * 98 + 12)
    }
    g.restore()
  }
  for (let i = 0; i < 300; i++) {
    g.save()
    g.rotate((i * 2 * Math.PI) / 300)
    g.fillStyle = '#c8e8ff'
    g.fillRect(-1.5, 445, i % 5 === 0 ? 5 : 2, i % 5 === 0 ? 31 : 13)
    g.restore()
  }
  circle(495, 2, '#afdffa')
  circle(431, 11, spectrum)
  circle(405, 2, '#fff1c1')
  circle(375, 34, spectrum)
  g.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 30; i++) {
    g.beginPath()
    g.lineWidth = i % 5 === 0 ? 4.4 : 2
    g.strokeStyle = spectrum
    for (let j = 0; j <= 2048; j++) {
      const a = (j * Math.PI) / 1024
      const radius = 265 + 75 * Math.cos(12 * a + i * 0.122) - 0.7 * i
      g.lineTo(radius * Math.cos(a), radius * Math.sin(a))
    }
    g.globalAlpha = 0.45
    g.stroke()
  }
  g.globalAlpha = 1
  g.globalCompositeOperation = 'source-over'
  for (let i = 0; i < 32; i++) {
    g.fillStyle = spectrum
    g.beginPath()
    g.moveTo(0, 0)
    g.arc(0, 0, 145, (i * Math.PI) / 16, ((i + 0.5) * Math.PI) / 16)
    g.fill()
  }
  circle(153, 3, '#aeeeff')
  for (let i = 0; i < 3; i++) circle(13 + i * 6, 7, '#fff7d5')
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return map
}
export function opticalGlass() {
  return new T.ShaderMaterial({
    name: 'ITO · optical target',
    uniforms: { targetImage: { value: targetTexture() }, cleared: { value: 0 } },
    vertexShader: `varying vec2 st;varying vec3 eye;
    void main(){
      st=uv;
      eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `varying vec2 st;varying vec3 eye;
   uniform sampler2D targetImage;uniform float cleared;
   float hash(vec2 p){
    vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
   }
   float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
   }
   // A distribution of pinned convex droplets with an advancing dry front.
   // The air-water normals redirect the sampled image and the softboxes.
   vec4 bead(vec2 p,float wet,float size){
     vec2 q=p*size;vec2 centre=floor(q);float h=hash(centre);
     vec2 shift=vec2(hash(centre+13.),hash(centre+19.))-.5;
     vec2 d=(fract(q)-.5)-shift*(.32+.31*h);
     float r=(.06+.235*h*h)*sqrt(max(0.,wet-.2*hash(centre-1.)));
     d.y*=.94-.1*h;d.x+=d.y*d.y*(h-.5);
     float z=length(d),aa=clamp(fwidth(q.x)+fwidth(q.y),.002,.34)*.46;
     float cover=(1.-smoothstep(r-aa,r+aa,z))*smoothstep(0.,aa,r);
     vec2 n=d/max(r,.001);
     float shine=exp(-19.*dot(n-vec2(-.4,.43),n-vec2(-.4,.43)));
     float rim=exp(-7.*abs(z/max(r,.001)-.86));
     return vec4(n*cover,(shine*1.6+rim*(.63-.46*n.y))*cover,cover);
   }
   void main(){
    vec2 p=(st-.5)*vec2(1.63,1.);
    vec3 ray=normalize(eye);
    vec2 offset=ray.xy/max(.4,abs(ray.z));
    float cloud=.5*noise(p*7.)+.23*noise(p*17.)+.15*noise(p*41.)+.12*noise(p*97.);
    float hold=length(p*vec2(.93,1.4));
    float drying=.917*cleared-.667*hold+.28*(cloud-.5)+1.63*max(0.,cleared-.857);
    float fog=1.-smoothstep(.00,.42,drying);
    float wet=1.-smoothstep(.035,.49,drying);
    vec4 bead0=bead(p+.157,wet,7.8);
    vec4 bead1=bead(p.yx-.31,wet,21.5).yxzw;
    vec4 drops=mix(bead1,bead0,bead0.w);
    vec4 beads=bead(.17-p,wet,53.);
    drops=mix(vec4(-beads.xy,beads.zw)*.73,drops,drops.w);
    float grain=hash(floor(st*vec2(1477,907)));
    vec2 pos=st-.034*offset-drops.xy*.071;
    float haze=fog*(1.-drops.w*.71);
    float lod=max(log2(max(length(fwidth(st)*vec2(2048.,1280.)),1.))-.42,7.1*haze);
    vec3 image=textureLod(targetImage,pos,lod).rgb;
    vec3 frost=vec3(.38,.56,.68)*(.39+.58*cloud+.17*grain+.15*st.y);
    vec3 rgb=mix(image,frost,.68*haze);
    rgb*=1.-.42*drops.w-.25*dot(drops.xy,drops.xy);
    rgb+=vec3(.75,.89,1.)*drops.z*.91;
    // Long white softboxes and a copper bounce in the edge polish.
    float a=p.x+p.y*.36+offset.x*.39;
    float streak=exp(-55.*(a+.56)*(a+.56))*.11+exp(-440.*(a-.6)*(a-.6))*.115;
    float rim=min(.5-abs(st.x-.5),.5-abs(st.y-.5));
    rgb*=1.-.57*exp(-36.*rim);
    rgb+=vec3(.71,.89,1.)*(streak*(1.+haze)+.24*pow(1.-abs(ray.z),3.)+.14*exp(-130.*rim));
    rgb+=vec3(.065,.038,.012)*exp(-22.*st.y);
    gl_FragColor=vec4(rgb,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
  })
}
