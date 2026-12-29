// A display-referred cutaway. Specular bands, reflected H colours and the
// light wash around a jump are location cues, not physical luminescence.
export const palladiumSky = `
varying vec2 p;
uniform float time, fill, aspect;
float hash(vec2 v){
  vec3 q = fract(v.xyx*vec3(.1031,.114,.1613));
  q += dot(q, q.zyx+31.1);
  return fract((q.x+q.y)*q.z);
}
float smoothNoise(vec2 uv){
  vec2 i=floor(uv), f=fract(uv);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
  vec2 q=p*vec2(max(aspect,1.),max(1./aspect,1.));
  float r=dot(q,q);
  float a=smoothNoise(q*2.3+time*.9);
  float haze=smoothNoise(q*5.+a+vec2(0.,-time*.64));
  float mist=smoothNoise(q*7.+haze*2.);
  float cloud=(.34*a+.36*haze+.3*mist);
  vec3 col=vec3(.011,.022,.044)+(.36+.8*cloud)*vec3(.038,.129,.237)*exp(-.93*r);
  float h=q.y-.12*q.x-.19;
  col+=vec3(.03,.22,.30)*(.46+.54*fill)*(.3+cloud)*exp(-h*h*2.7-r);
  col+=vec3(.10,.12,.29)*cloud*exp(-3.*pow(abs(q.y+.24*q.x-.49),2.))*exp(-.89*r);
  col+=vec3(.66,.263,.09)*exp(-3.14*dot(q+vec2(.7,-.3),q+vec2(.7,-.3)))*cloud*.28;
  float beam=smoothstep(.52,.83,smoothNoise(vec2(q.x+.52*q.y+time*.13,q.y*.17)*12.));
  col+=vec3(.143,.324,.491)*.18*beam*exp(-r)*(.5+.6*q.y);
  col+=.015*(hash(gl_FragCoord.xy)-.5);
  gl_FragColor=vec4(col,1.);
}
`
export const palladiumVertex = `
attribute vec4 control;
attribute vec4 emitter;
varying vec4 options,source;
varying vec3 nrm,eye,centre;
varying float depth;
void main(){
  centre=instanceMatrix[3].xyz;
  vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
  eye=-p.xyz;
  nrm=normalMatrix*normal;
  depth=p.z-modelViewMatrix[3].z;
  options=control;
  source=vec4(normalMatrix*emitter.xyz,emitter.w);
  gl_Position=projectionMatrix*p;
}
`
export const palladiumFragment = `
varying vec3 nrm,eye,centre;
varying vec4 options,source;
varying float depth;
float sq(float a){return a*a;}
float cosN(vec3 n, vec3 axis, float sharp){
  return pow(max(dot(n,normalize(axis)),0.),sharp);
}
void main(){
  vec3 n=normalize(nrm), v=normalize(eye), r=reflect(-v,n);
  float ndv=clamp(dot(v,n),0.,1.);
  float rim=pow(1.-ndv,2.1);
  float daylight=cosN(n,vec3(-.49,.81,.67),1.23);
  float top=cosN(r,vec3(-.27,.8,.94),3.2);
  float rear=cosN(r,vec3(.5,.8,-.37),6.);
  float rail=exp(-86.*sq(r.y+.37*r.x-.63+.04*centre.y));
  float kiss=exp(-185.*sq(r.x-.78)) * smoothstep(-.5,-.21,r.y);
  float box=cosN(r,vec3(-.98,.6,.47),25.);
  float under=exp(-54.*sq(r.y+.81-.11*r.x));
  float reflection=cos(r.x*9.+centre.x*.46)*sin(r.z*9.-centre.z*.54);
  float bounce=smoothstep(.61,.84,reflection)*smoothstep(.03,.58,-r.y);
  float stripe=exp(-50.*sq(r.y+.13-r.x*.2));
  vec3 sky=vec3(.49,.79,1.);
  vec3 light=vec3(1.,.95,.90);
  vec3 c=vec3(.048,.091,.14)+.15*sky*daylight+.15*sky*stripe;
  c+=light*(.36*top+.75*rail+.9*box+.58*rear+.4*kiss);
  c+=sky*(.24*under+.28*bounce+.51*rim+.10*top);
  c+=vec3(.84,.45,.23)*cosN(r,vec3(-.74,-.3,-.67),9.)*.63;
  float occlusion=options.z;
  float glow=max(dot(n,source.xyz),0.);
  vec3 tint=source.w>2.5?vec3(.04,.965,.79):(source.w>1.5?vec3(1.,.476,.08):vec3(.24,.58,1.));
  c+=tint*occlusion*(.12+.63*glow+.49*pow(glow,9.)+.29*rim);
  c*=options.y*mix(.55,1.,smoothstep(-4.,3.,depth));
  if(options.x>.5){
    vec3 rgb=options.x<1.5?vec3(.30,.672,1.):(options.x<2.5?vec3(1.,.522,.093):vec3(.018,1.,.681));
    rgb=mix(rgb,vec3(1.,.81,.26),options.w);
    c=rgb*(.46+.45*daylight+.26*ndv+.53*rim+.21*options.z);
    c+=light*(.57*box+.42*rail+.86*top+.42*rear+.72*pow(ndv,4.)+.22*rim);
    c+=rgb*.41*kiss;
    c*=options.y;
  }
  gl_FragColor=vec4(c,1.);
}
`
