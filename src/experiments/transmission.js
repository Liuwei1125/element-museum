// A camera-facing translucent diffusion screen behind the vessel. Its centre
// and contact plane are projected from vessel space, independent of display
// resolution or the calibration camera. Film black remains at the outer edge.
import * as T from 'three'

export function transmission(root, diffusion, base, radius, age) {
  const screen = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      defines: { DIFFUSER: diffusion },
      uniforms: {
        base: { value: base },
        radius: { value: radius },
        age,
        labMap: { value: null },
      },
      transparent: true,
      depthWrite: false,
      depthTest: true,
      vertexShader: `
      varying vec2 p,st;
      varying vec3 origin,ray;
      varying float support,foot;
      uniform float radius,base;
      void main(){
        // Reconstruct coordinates on a plane perpendicular to the optical axis.
        vec4 axis=modelViewMatrix[3];
        float scale=length(modelViewMatrix[1].xyz);
        vec3 line=modelViewMatrix[1].xyz/scale;
        vec2 focal=vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
        p=(-axis.z*position.xy/focal-axis.xy)/scale;
        // Trace the optical ray to the actual base plane. This keeps the
        // support shadow attached to the glass through pan, tilt and zoom.
        mat3 inverseRotation=transpose(mat3(modelViewMatrix))/scale;
        origin=-inverseRotation*axis.xyz/scale;
        ray=inverseRotation*vec3(position.xy/focal,-1.);
        st=position.xy;
        foot=base*line.y;
        support=smoothstep(.79,.985,line.y);
        gl_Position=vec4(position.xy,.9999,1.);
      }`,
      fragmentShader: `
      varying vec2 p,st;
      varying vec3 origin,ray;
      varying float support,foot;
      uniform float radius,age,base;
      uniform sampler2D labMap;
      float gauss(float x){return exp(-x*x);}
      void main(){
        float x=p.x/radius, y=p.y;
        vec3 room=textureLod(labMap,vec2(.87+.112*x,.51+.13*y),4.37).rgb;
        room=room/(1.21+room);
        float bank=.27+.63*gauss(.63*x-.21*y);
        float shelf=.15*gauss((y-.46)*8.-.31*x)+.12*gauss((y+.32)*12.+.45*x);
        float shadow=gauss((x+1.25)*3.1);
        // Wide softbox at the rear and two separate vertical flags. Neutral
        // reference light remains visible through the dry neck of the glass.
        vec3 L=vec3(.31,.375,.441)*bank+.26*room;
        L+=vec3(.21,.21,.17)*gauss((x+.84)*1.95)*gauss((y-.29)*1.64);
        #if DIFFUSER==3
          L=.18*L+(.923+.244*bank)*vec3(.885,.962,1.);
          L+=.29*gauss((x+.061)*2.81)*gauss((y+.39)*1.25);
        #elif DIFFUSER==1
          L=.73*L+vec3(.272,.279,.284);
          // Spill around the heel changes with the return from the bath.
          // Its strength follows the same concentration as the water shader.
          float clear=1.-smoothstep(.208,.498,age);
          float lower=gauss((y+.451)*1.41);
          L+=clear*vec3(.271,.342,.282)*lower;
          L+=vec3(.046,.04,.033)*gauss((x-.644)*1.07+y*.77);
          L*=1.-.58*shadow;
        #else
          L=.681*L+vec3(.209,.217,.231)+.151*gauss((x-.41)*3.9);
          L*=1.-shelf-.48*shadow;
        #endif
        // The bench fades on an oblique or overhead view. Its reflection has
        // a broad, broken edge below the heel, and a dark contact ellipse.
        float table=support*(1.-smoothstep(foot+.17,foot+.43,y));
        float forward=(origin.y-base)/max(.0001,-ray.y);
        vec2 q=(origin.xz+ray.xz*forward)/radius;
        float d=length(q);
        float nearPlane=smoothstep(.001,.064,-ray.y)*smoothstep(.01,.29,origin.y-base);
        table*=nearPlane;
        float shine=gauss((q.x+.45+.074*q.y)*2.21);
        float arcs=gauss((d-.91)*9.16)*gauss((q.x-.276)*.95);
        float footprint=gauss(d*1.27);
        vec3 steel=vec3(.32,.29,.258)*(.58+.57*shine)+room*.21;
        steel*=1.-.92*footprint;
        #if DIFFUSER==3
          steel=mix(L,steel,.28)+vec3(.12,.052,.008)*age;
        #elif DIFFUSER==1
          steel+=vec3(.42,.68,.73)*(.52*arcs+.16*shine)*(.7+.44*age);
          steel+=vec3(.194,.221,.201)*(.34+.78*clear)*gauss(q.x*.71);
        #else
          steel=mix(steel,L,.41)+vec3(.26,.14,.019)*age*shine;
        #endif
        vec3 tint=vec3(.95,.514,.105);
        #if DIFFUSER==1
          tint=vec3(.211,.764,.834);
        #endif
        float skirt=gauss((d-1.134)*6.8);
        float caustic=gauss((d-1.081-.04*q.x)*32.)*gauss((q.x-.162)*1.39);
        steel+=tint*(.13*skirt+.28*caustic)*(.44+.56*shine);
        steel*=.22+.78*smoothstep(.959,1.112,d);
        steel*=1.-.317*gauss((d-1.021)*4.81);
        L=mix(L,steel,table);
        float vignette=dot(p*vec2(.39,.43),p*vec2(.39,.43));
        float fade=1.-smoothstep(.18,1.31,vignette);
        // Roll off near the perimeter without an illuminated rectangle around
        // the vessel. At high magnification the diffuser fills the entire field.
        float area=length(dFdx(p))/max(1.e-6,length(dFdx(st)));
        float shade=smoothstep(.93,2.11,area);
        #if DIFFUSER==1
          shade*=.709;
          fade=mix(fade,1.,.264+.096*clear);
        #elif DIFFUSER==2
          shade*=.734;
          fade=mix(fade,1.,.219);
        #endif
        float edge=dot(st,st);
        fade*=1.-shade*smoothstep(.42,1.84,edge);
        gl_FragColor=vec4(L,fade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  )
  screen.frustumCulled = false
  screen.renderOrder = -20
  screen.userData.skipBounds = true
  screen.raycast = () => {}
  root.add(screen)
}
