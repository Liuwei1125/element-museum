import * as T from 'three'

// An analytic reflection of the static architecture. A reflected ray strikes
// the drum, the illuminated ceiling or the closest plinth. The width of each
// highlight increases with its distance from the reflecting slab, so polishing
// marks break up distant lighting without turning the floor into a mirror.
export function terrazzo(grain) {
  return new T.ShaderMaterial({
    uniforms: { stone: { value: grain } },
    toneMapped: false,
    vertexShader: `
      varying vec3 spot;
      void main(){
        vec4 p = modelMatrix*vec4(position,1.);
        spot=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader: `
      varying vec3 spot;
      uniform sampler2D stone;
      const float bay=.5235987756;
      const vec3 bronze=vec3(1.,.774,.53);
      const vec3 cold=vec3(.64,.803,1.);
      float line(float d,float r,float aa){
        return 1.-smoothstep(max(0.,r-aa),r+aa,abs(d));
      }
      float g(float x){
        return exp(-x*x);
      }
      float cell(float a){
        return (fract(a/bay+.5)-.5)*bay;
      }
      void main(){
        vec2 p=spot.xz;
        vec2 incoming=p-cameraPosition.xz;
        float reach=length(incoming);
        vec2 dir=incoming/max(.0001,reach);
        vec2 sampleRA=texture2D(stone,p*.82).ra;
        vec2 grit=(sampleRA-vec2(.882,.5))*vec2(2.27,1.);
        float wear=texture2D(stone,p*.13).a-.5;
        float r=length(p);
        float angle=atan(p.x,-p.y);
        float a=cell(angle);
        vec2 local=vec2(sin(a),cos(a))*r;
        float dr=length(local-vec2(0.,6.));
        float aa=max(.0006,length(fwidth(p))*.45);

        // Large radially sawn slabs, fine joints and recessed brass wayfinding.
        float jointA=abs(fract(angle/bay+.0)-.5)*r*bay;
        float ring=abs(fract((r-1.72)/1.7+.5)-.5)*1.7;
        float slab=fract(sin(floor(angle/bay+.5)*71.+floor((r-1.72)/1.7)*39.)*81.);
        vec3 floorColor=vec3(.102,.126,.16);
        floorColor+=(grit.x*.086+grit.y*.023+wear*.086+slab*.013)*vec3(.82,.9,1.);
        floorColor+=cold*.08*g(r/2.8);
        floorColor+=cold*.079*g((r-6.)/1.6)*g(local.x/1.4);
        float join=min(ring,mix(1.,jointA,step(1.72,r)));
        floorColor*=1.-.49*line(join,.0045,aa)*min(1.,.011/aa);
        floorColor+=.032*line(join-.009,.003,aa);
        float trim=min(abs(r-1.72),min(abs(r-4.46),abs(r-7.69)));
        float markings=line(trim,.008,aa)+.56*line(trim-.047,.003,aa);
        float notch=mix(.028,.094,line(a,.004,aa/max(r,.1)));
        float arc=abs(fract(angle/bay*12.+.5)-.5)*bay*r/12.;
        markings+=line(arc,.003,aa)*line(r-4.4,notch,aa);
        floorColor+=bronze*.31*markings*min(1.,.022/aa);

        // Ray intersection against the outer wall and soffit, in metres.
        float slope=abs(cameraPosition.y)/max(.001,reach);
        float od=dot(p,dir);
        float t=max(0.,sqrt(max(0.,od*od+81.-r*r))-od);
        vec2 rim=p+t*dir;
        float elev=t*slope;
        float x=abs(cell(atan(rim.x,-rim.y)))*9.;
        float gap=2.35619-x;
        vec2 jitter=(grit+wear*.56)*min(.24,.035*t);
        x+=jitter.x;
        gap-=jitter.x;
        elev+=jitter.y;
        float radius=length(p+dir*(6.48/max(.01,slope)))+jitter.y;
        float seam=length(vec2(x,max(0.,elev-3.56)))-1.665;
        vec3 reflection=vec3(.055,.076,.118);
        reflection+=bronze*(.19*g(seam/.136)+.069*g(seam/.28));
        reflection+=cold*.175*g((elev-4.6)/1.68)*g(x/1.38);
        reflection+=bronze*.19*g(gap/.13)*g((elev-2.45)/2.24);
        reflection+=bronze*.135*g((elev-5.75)/.18);
        vec3 ceiling=cold*(.105+.46*g(radius/3.6)+.26*g((radius-3.3)/.24));
        ceiling+=bronze*(.18*g((radius-6.)/.35)+.3*g((radius-8.66)/.26));
        reflection=mix(reflection,ceiling,smoothstep(5.9,6.65,elev));

        // A broad shadow and a soft reflection under each cylindrical base.
        vec2 base=vec2(sin(angle-a),-cos(angle-a))*6.;
        vec2 diff=base-p;
        float along=dot(diff,dir);
        float across=abs(diff.x*dir.y-diff.y*dir.x)+jitter.x*.38;
        float dz=sqrt(max(0.,.45-across*across));
        float y=(along-dz)*slope+jitter.y*.32;
        float field=smoothstep(-.12,.12,y)*(1.-smoothstep(.95,1.18,y))*(1.-smoothstep(.61,.77,across));
        vec3 pillar=vec3(.03,.046,.068)+bronze*(.27*g((y-.13)/.067)+.134*g((y-.91)/.087));
        pillar+=cold*.23*g((y-1.02)/.084);
        reflection=mix(reflection,pillar,field);
        float fresnel=pow(1.-clamp(abs(cameraPosition.y)/max(.01,length(cameraPosition-spot)),0.,1.),3.);
        vec3 ink=mix(floorColor,reflection,(.22+.45*fresnel)*clamp(1.+grit.y*.25,.7,1.26));
        ink*=.51+.49*smoothstep(.64,1.11,dr);
        ink+=bronze*.215*g((dr-.705)/.076);
        ink+=bronze*.103*g((dr-.74)/.31);
        ink*=1.-.5*smoothstep(8.19,9.35,r);
        gl_FragColor=sRGBTransferEOTF(vec4(clamp(ink,0.,1.),1.));
        #include <colorspace_fragment>
      }`,
  })
}
