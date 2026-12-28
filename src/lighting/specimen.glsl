// Metric depth, occlusion and a circular aperture. The subject stays in 3D
// through the entire exposure. A distant glint cannot bleed through a near edge.
uniform sampler2D plate,depthMap,shadowPlate;
uniform vec4 negativeSize;
uniform float overlap;
uniform bool emptyTile;
uniform vec2 texel;
uniform vec4 optics,subject,studioLens,stackPlane,sweep;
varying vec2 q;

// Origin is bottom-left in framebuffer coordinates. All tiles share a single
// shadow plate. Only the depth, glare and aperture neighbourhoods need overlap.
vec2 paper(vec2 uv){return (negativeSize.xy+uv/texel)/negativeSize.zw;}
vec2 bounded(vec2 uv){
  if(overlap<=0.)return uv;
  vec2 p=clamp(negativeSize.xy+uv/texel,vec2(.5),negativeSize.zw-.5);
  return (p-negativeSize.xy)*texel;
}
float distanceAt(vec2 p){
  return .04 / (1. - texture2D(depthMap,bounded(p)).r*(1.-.04/80.));
}
float level(vec3 a){return dot(a,vec3(.2126,.7152,.0722));}
float noise(vec2 p){
  return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));
}
// For each opposing pair choose the derivative on the same surface. A
// single planar face, even a very steep one, must not darken itself.
float grade(vec2 d,float z){
  float a=distanceAt(q+d)-z,b=z-distanceAt(q-d);
  return abs(a)<abs(b)?a:b;
}
const mat2 stepDir=mat2(-.737369,.67549,-.67549,-.737369);
void main(){
  vec4 source=emptyTile?vec4(0.):texture2D(plate,q);
  float z=distanceAt(q);
  if(z>16. || source.a<.075){
    if(stackPlane.x>.5){gl_FragColor=vec4(0.);return;}
    // Shadow on a photographic backing card from two depths of the masked silhouette.
    // Keep the same transparent edge and premultiply only the uncovered fraction.
    if(sweep.z>.0 && source.a<.995){
      vec2 axis=vec2(sweep.w,1.);
      vec2 offset=sweep.xy*axis*.055;
      float phi=noise(gl_FragCoord.xy+negativeSize.xy)*6.283185;
      vec2 v=vec2(cos(phi),sin(phi));
      float shade=0.;
      for(int i=0;i<22;i++){
        float t=sqrt((float(i)+.43)/22.);
        vec2 p=paper(q)+offset+axis*v*t*.048;
        float opacity=texture2D(shadowPlate,p).a;
        if(min(min(p.x,p.y),min(1.-p.x,1.-p.y))>0.)shade+=opacity;
        v=stepDir*v;
      }
      float a=shade*sweep.z*(1.-source.a)/22.;
      source+=vec4(.014,.018,.024,1.)*a;
    }
    gl_FragColor=source;
    return;
  }
  float layer=1.;
  if(stackPlane.w>0.){
    float planeIndex=clamp((z-stackPlane.y)/stackPlane.z,0.,stackPlane.w-1.);
    layer=max(0.,1.-abs(planeIndex-stackPlane.x));
    if(layer<=0.){gl_FragColor=vec4(0.);return;}
  }
  float px=z/optics.x;
  vec2 delta=texel*1.76;
  vec2 slope=vec2(grade(vec2(delta.x,0.),z),grade(vec2(0.,delta.y),z))/(px*1.76);
  vec3 N=normalize(vec3(slope,1.));
  float seed=noise(gl_FragCoord.xy+negativeSize.xy);
  float angle=seed*6.283185;
  vec2 ray=vec2(cos(angle),sin(angle));
  float ao=0.;
  for(int i=0;i<13;i++){
    float t=(float(i)+.55)/13.;
    float h=2.+(.087*t*t+.017*t)/px;
    if(overlap>0.)h=min(h,overlap);
    vec2 dr=ray*h;
    float dz=z-distanceAt(q+dr*texel);
    vec3 v=vec3(dr*px,dz);
    float r=length(v);
    float facing=max(0.,dot(N,v)/max(.001,r)-.117);
    ao+=facing*(1.-smoothstep(.028,.218,r));
    ray=stepDir*ray;
  }
  float trans=subject.z;
  float occlusion=exp(-.132*subject.x*ao);
  vec3 rgb=source.rgb;
  float plane=optics.y;
  float zoom=optics.w;
  // The rated sharpness is increased for normal observation. Moving the
  // focus plane in the macro setting opens the aperture and locks the depth.
  float error=max(0.,abs(z-plane)-mix(.135,.026,optics.z));
  float radius=min(13.,error*optics.x/(z*plane)*mix(.034,.123,optics.z)*min(1.8,sqrt(zoom))*subject.y);
  bool bench=studioLens.x>0.;
  if(bench){
    // Apparent depth scales with magnification. The calibrated aperture is
    // in exhibition units as each specimen has its own display scale.
    radius=studioLens.z>.5 ? 0. : min(20.,abs(z-plane)*optics.x/(z*plane)*.20*studioLens.x);
  }
  if(radius>.48){
    vec3 light=rgb*rgb*1.8;
    float count=1.8;
    int taps=bench ? 36 : 16;
    for(int i=0;i<36;i++){
      if(i>=taps)break;
      float t=(float(i)+.7)/float(taps);
      vec2 uv=q+ray*sqrt(t)*texel*radius;
      vec4 sm=texture2D(plate,bounded(uv));
      float d=distanceAt(uv);
      float weight=(1.-smoothstep(.026,.18,z-d))*(1.-smoothstep(1.,5.,d-z));
      weight*=sm.a*(.79+.55*t)*(1.+1.86*pow(level(sm.rgb),4.));
      light+=sm.rgb*sm.rgb*weight;
      count+=weight;
      ray=stepDir*ray;
    }
    rgb=mix(rgb,sqrt(light/count),smoothstep(.42,1.4,radius));
  }
  // Soft diffusion at small bright facets, not an emissive halo.
  vec3 glare=vec3(0.);
  for(int i=0;i<6;i++){
    vec4 sm=texture2D(plate,bounded(q+texel*ray*(2.1+float(i)*1.16)*subject.w));
    glare+=sm.rgb*smoothstep(.64,1.,level(sm.rgb));
    ray=stepDir*ray;
  }
  rgb*=mix(1.,occlusion,source.a*(1.-.45*trans));
  rgb+=.0152*glare*(1.-rgb)*source.a;
  rgb*=.988+.027*level(rgb);
  if(bench){
    if(studioLens.y>.5 && radius<2.){
      vec2 d=paper(q)-.5;
      vec2 shift=texel*d*dot(d,d)*3.2*subject.w;
      vec4 a=texture2D(plate,bounded(q+shift)),b=texture2D(plate,bounded(q-shift));
      rgb.rb+=.44*vec2(a.r-source.r,b.b-source.b)*min(a.a,b.a);
    }
    if(studioLens.w>.5){
      float edge=length(vec2(dFdx(level(source.rgb)),dFdy(level(source.rgb))));
      float crisp=smoothstep(.022,.135,edge)*(1.-smoothstep(.024,.06,abs(z-plane)));
      rgb=mix(rgb,vec3(.11,1.,.73),.93*crisp);
    }
  }
  rgb+=(seed-.5)*.014*source.a;
  gl_FragColor=layer*vec4(max(vec3(0.),rgb),source.a);
}
