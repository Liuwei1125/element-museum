// Camera-space focus and local occlusion for the opaque parts. Depth is
// captured before blending the steam, fire, glass and signalling overlays.
uniform sampler2D room, metric;
uniform vec4 setting, gate;
uniform float ambience,lens,pan,focusPlane,micro;
uniform vec2 optical;
float distanceAt(vec2 p){
 float d=texture2D(metric,p).r;
 return .04/(1.-d*(1.-.04/80.));
}
vec3 focus(vec2 p,vec3 rgb){
 float z=distanceAt(p);
 if(z>12.||z<1.)return rgb;
 float mismatch=abs(z-focusPlane);
 float blur=mix(smoothstep(.11,.99,mismatch)*min(4.,1.67*lens*sqrt(gate.w)),min(10.,max(0.,mismatch-.045)*14.*min(lens,1.7)),micro);
 if(micro>.21 && blur>.4){
   // A defocused fragment spreads into a disc, with bright facets carrying
   // more energy than dark valleys. Reject nearer occluders at silhouette edges.
   vec3 sum=rgb*rgb*1.85;
   float count=1.85;
   vec2 ray=vec2(.57,.82);
   for(int i=0;i<23;i++){
     float u=(float(i)+.5)/23.;
     ray=mat2(-.737,.675,-.675,-.737)*ray;
     vec2 at=p+pixel*ray*sqrt(u)*blur;
     float neighbor=distanceAt(at);
     vec3 a=texture2D(base,at).rgb;
     float w=(.9+.25*u)*(1.+1.8*pow(level(a),4.))*(.06+.94*smoothstep(z-.13,z-.035,neighbor));
     sum+=w*a*a;count+=w;
   }
   return sqrt(sum/count);
 }
 vec3 value=rgb*2.;
 float weights=2.,ao=0.;
 vec2 dir=vec2(.972,.235);
 for(int i=0;i<8;i++){
  float t=(float(i)+.5)/8.;
  dir=mat2(-.737,.675,-.675,-.737)*dir;
  vec2 s=dir*pixel;
  vec2 tap=p+s*(1.+15.*t)*min(lens,2.2);
  float depth=distanceAt(tap);
  float diff=z-depth;
  ao+=smoothstep(.008,.075,diff)*(1.-smoothstep(.105,.385,diff));
  if(blur>.11){
   float b=.86-.23*t;
   value+=b*texture2D(base,p+s*sqrt(t)*blur).rgb;
   weights+=b;
  }
 }
 return (value/weights)*(1.-min(.38,ao*.085));
}
vec3 roomColor(vec2 p,float section,float softness){
 vec2 uv=vec2(fract(setting.w+p.x*.132+section+pan),clamp(.495+p.y*.204,.15,.85));
 vec3 radiance=textureLod(room,uv,softness).rgb;
 vec3 b=radiance/(radiance+.59);
 b=mix(b,vec3(level(b)),.18);
 return pow(max(vec3(0.),b),vec3(.85)) *vec3(.319,.339,.375);
}
float furrow(vec2 p){
 vec2 q=fract(p),a=floor(p);
 q=q*q*(3.-2.*q);
 return mix(mix(grain(a),grain(a+vec2(1.,0.)),q.x),mix(grain(a+vec2(0.,1.)),grain(a+1.),q.x),q.y);
}
vec3 roomBehind(vec2 field){
 if(ambience<.001)return vec3(.002,.003,.007);
 vec2 unit=field/max(.28,gate.w)+optical*.36;
 vec3 background=roomColor(unit,.019,2.92+.285*field.y);
 // Out of focus specular windows. Retain a distinct iris shape.
 vec2 d=vec2(.016,.0);
 vec3 spots=vec3(0.);
 for(int i=0;i<7;i++){
  spots+=roomColor(unit+d,.019,2.23);
  d=mat2(.62349,.781831,-.781831,.62349)*d;
 }
 background=mix(background,spots/7.,.45)*1.38+vec3(.009,.014,.022);
 float floorHeight=gate.x;
 float rr=setting.y;
 float y=floorHeight-q.y;
 vec2 iso=vec2(field.x+gate.z, y);
 float scope=max(.17,gate.y);
 float band=(.5-floorHeight)*.53;
 float panel=smoothstep(-.021,.027,y+max(.18,band));
 vec2 st=iso/scope;
 st.x-=setting.z;
 float slope=st.y;
 // Foreshorten the work surface, with the rear edge beyond the focal plane.
 vec2 desk=vec2(st.x,st.y*2.76)/max(.44,1.+st.y*.58);
 float v=grain(gl_FragCoord.xy)-.5;
 vec2 dir=mat2(.924,-.382,.382,.924)*desk;
 float vein=furrow(dir*vec2(4.,182.));
 float micro=furrow(dir*vec2(25.,472.));
 float stains=furrow(dir*10.)+.48*furrow(dir*46.);
 float inFocus=exp(-2.55*abs(st.y));
 float rough=.83+.235*(stains-.5)+(.22*(vein-.5)+.19*(micro-.5)+.113*v)*inFocus;
 float smear=smoothstep(.81,.92,vein)*smoothstep(.52,.86,stains)*inFocus;
 float pool=exp(-dot(desk-vec2(-.46,-.53),desk-vec2(-.46,-.53))*.59);
 vec3 table=vec3(.099,.106,.123)*(.82+.85*pool)*rough+.044*smear;
 table+=roomColor(vec2(unit.x,-.48-unit.y),.01,4.17)*.49;
 float spread=max(.26,rr);
 vec2 c=(desk+vec2(.042,spread*.68))/vec2(spread,spread*.78);
 float shadow=exp(-dot(c,c)*.47);
 float seam=1.-smoothstep(.77,1.13,length(c));
 table*=1.-view*(shadow*.60+seam*.32)*step(.01,rr);
 if(rr<=.001)table*=.76;
 return mix(background,table,panel)*ambience;
}
