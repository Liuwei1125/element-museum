import * as T from 'three'

// A separate reflected-light setting for the crucible. Rays intersect the
// support and the mottled firebrick at two different depths, in the moving
// apparatus frame. Nothing is baked into the camera or the source footage.
export function hopperBench(azimuth, sideKey) {
  const dome = new T.Mesh(
    new T.SphereGeometry(14, 24, 12),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: { azimuth, sideKey },
      depthWrite: false,
      toneMapped: false,
      vertexShader: `
 varying vec3 eye, ray;
 void main(){
   vec4 v=modelViewMatrix*vec4(position,1.);
   ray=transpose(mat3(modelViewMatrix))*v.xyz/dot(modelViewMatrix[0].xyz,modelViewMatrix[0].xyz);
   eye=position-ray;
   gl_Position=projectionMatrix*v;
 }`,
      fragmentShader: `
 varying vec3 eye,ray;
 uniform float azimuth,sideKey;
 float hash(vec2 p) {
    vec3 t=fract(p.xyx*vec3(.103,.107,.105));
    t+=dot(t,t.yzx+19.32);
    return fract((t.x+t.y)*t.z);
 }
 float grain(vec2 p){
    vec2 a=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(a),hash(a+vec2(1.,0.)),f.x),
               mix(hash(a+vec2(0.,1.)),hash(a+1.),f.x),f.y);
 }
 float slots(float x,float width,float blur) {
   float d=abs(fract(x+.5)-.5);
   return (1.-smoothstep(width-blur,width+blur,d))*min(1.,(width+width)/(blur+.001));
 }
 void main(){
   vec3 d=normalize(ray);
   vec2 beam=d.xy+vec2(.073,-.14)*(1.+d.z);
   // Beyond the bench the room is several focal lengths out of focus.
   float sky=grain(beam*6.+37.)+.37*grain(beam*16.);
   vec3 room=mix(vec3(.198,.175,.133),vec3(.661,.704,.778),sky*.89);
   float window=exp(-abs(d.x+.42*d.y-.126-.18*sin(azimuth))*16.);
   room+=.527*vec3(.605,.851,1.)*window;
   room+=.56*vec3(1.,.642,.272)*exp(-abs(d.x+.236)*8.);
   vec3 c=room;
   if(d.y<0. && eye.y>-.96){
     vec2 dir=d.xz/min(d.y,-.009);
     vec2 rod=eye.xz+dir*(-.96-eye.y);
     vec2 brick=eye.xz+dir*(-1.09-eye.y);
     mat2 turn=mat2(.9759,.218,-.218,.9759);
     vec2 p=turn*brick, g=turn*rod;
     float r=length(p);
     float proximity=1.-smoothstep(.87,3.64,r);
     float footprints=max(length(dFdx(p)),length(dFdy(p)));
     float blur=clamp(.6*footprints+.023+.037*(1.-proximity),.024,.28);
     float wear=grain(p*2.8)*.36+grain(p*6.7)*.28+grain(p*13.8)*.25+.11*grain(p*33.5);
     float pit=grain(p*27.+.3)+.61*grain(p*74.);
     pit=mix(.805,pit,proximity*(1.-smoothstep(.016,.09,blur)));
     float soot=smoothstep(.35,.84,wear+.28*exp(-abs(r-1.4)*2.8));
     vec3 stone=mix(vec3(.581,.645,.671),vec3(.326,.294,.268),soot);
     stone+=.117*(pit-.8)+.11*(wear-.5);
     float seam=slots((p.x+.199)/2.76,.009,blur*.47)+slots((p.y+.83)/3.32,.009,blur*.4);
     stone*=1.-seam*.6;
     vec2 shadow=p-mat2(cos(azimuth),sin(azimuth),-sin(azimuth),cos(azimuth))*vec2(.074,.079);
     float castShadow=slots(shadow.y/.516,.11,blur*2.8+.114)+slots(shadow.x/2.97+.5,.027,blur+.014);
     stone*=1.-castShadow*.29;
     stone*=mix(.181,1.,smoothstep(.54,1.86,length(p-vec2(.09,.07))));
     stone+=vec3(.503,.215,.071)*exp(-abs(p.x+1.89)*2.11);
     float local=g.y/.516;
     float heat=grain(g*3.+.31);
     float rough=grain(g*vec2(8.,23.));
     float lengthwise=exp(-abs(g.x-.41)*1.91);
     float warm=smoothstep(-.94,1.21,-g.x+.45*heat+.21*rough);
     vec3 steel=mix(vec3(.196,.185,.172),vec3(.709,.339,.109),warm);
     steel*=.62+.45*heat+.26*rough;
     steel+=vec3(.822,.72,.51)*(.19+.26*heat+.38*lengthwise)*slots(local-.026,.038,blur*1.58);
     steel*=.21+.79*smoothstep(.81,1.663,length(g));
     float rails=max(slots(local,.078,blur*2.02),slots(g.x/2.97+.5,.017,blur*.56));
     c=mix(stone,steel,rails*(.55+.42*proximity));
     c=mix(room,c,(1.-smoothstep(2.57,6.1,r))*smoothstep(.0,.23,eye.y+.96));
   }
   if(sideKey>.5) {
     // A blue-green enamel windscreen at the rear. Intersect it
     // separately from the firebrick to preserve parallax on orbit.
     vec2 back=eye.xy+d.xy*(-4.4-eye.z)/min(-.01,d.z);
     float flank=smoothstep(.21,.57,abs(d.x));
     float raised=exp(-abs(back.y+.054)*3.8);
     float lip=exp(-abs(back.y-1.74)*16.);
     float strip=exp(-abs(back.y-1.544-.064*back.x)*3.2);
     float gloss=grain(back*.8)*.11+grain(back*3.)*.042;
     vec3 panel=vec3(.029,.101,.119)+gloss+raised*.092+lip*.223+strip*vec3(.228,.315,.333);
     panel+=vec3(.28,.335,.361)*exp(-abs(back.x+1.23)*2.5);
     panel*=.98-.47*flank+.087*slots(back.x*.84,.022,.079);
     float roomMask=smoothstep(.13,.56,-d.z);
     vec3 tint=mix(room*.41,panel,roomMask);
     float tabletop=smoothstep(-.032,.051,-d.y-(eye.y+1.04)*.087);
     // The hot specular image is confined to the lacquered crease.
     float crease=exp(-abs(back.x+1.55-.035*back.y)*6.1);
     vec3 enamel=.82*tint+crease*vec3(.227,.219,.214)*roomMask;
     // A rolled steel flange and upright bracket on the rear guard.
     // The narrow edge catches the overhead lamp, the underside stays dark.
     float h=back.y-.782-.027*back.x;
     float brace=1.-smoothstep(.043,.15,abs(back.x+1.28));
     float seam=1.-smoothstep(.049,.124,abs(h));
     float flash=.61+.415*grain(back*vec2(1.21,2.))+.16*grain(back*vec2(5.,3.));
     enamel*=1.-.39*exp(-abs(h+.182)*12.)-.19*brace;
     vec3 guard=mix(vec3(.36,.324,.297),vec3(1.087,1.,.907),smoothstep(-.123,.02,h));
     enamel=mix(enamel,guard*flash,roomMask*seam*(1.-.82*brace));
     enamel+=roomMask*vec3(1.,.284,.067)*exp(-abs(h+.129)*20.)*exp(-abs(back.x-1.9)*1.7);
     c=mix(enamel,c*vec3(.489,.458,.462),tabletop);
   }
   gl_FragColor=vec4(c,1.);
 }`,
    }),
  )
  dome.userData.skipBounds = true
  dome.raycast = () => {}
  dome.renderOrder = -10
  return dome
}
