// Element-specific refinements for the specimen gallery. Keep the original metal
// shader's age, stain, heat and displacement inputs, and work in object space.
function extend(material, key, fragment, declarations = '') {
  const original = material.onBeforeCompile
  const cache = material.customProgramCacheKey()
  material.customProgramCacheKey = () => cache + ':finish85:' + key
  material.onBeforeCompile = function (shader, renderer) {
    original.call(this, shader, renderer)
    const varying = 'varying vec3 local85; varying float fleck85;\n'
    shader.vertexShader =
      varying +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      local85=position;
      #ifdef USE_INSTANCING
        fleck85=fract(0.618034*float(gl_InstanceID)+.17);
      #else
        fleck85=-1.;
      #endif
    `,
      )
    shader.fragmentShader =
      varying +
      declarations +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      {
        ${fragment}
      }
    `,
      )
  }
}

const fibrous = `
 float fibre85(vec2 q) {
   vec2 f=fract(q);q=floor(q);f=f*f*(3.-2.*f);
   vec4 seed=vec4(0.,1.,83.,84.)+mod(q.x,1024.)+83.*mod(q.y,1024.);
   vec4 h=fract(sin(seed)*13744.7123);
   vec2 k=mix(h.xz,h.yw,f.x);
   return mix(k.x,k.y,f.y);
 }
`
function iron(m, native) {
  if (native && !m.userData.age) {
    m.color.setHex(0xa8a7a4)
    extend(
      m,
      'paper',
      `
      vec2 s=local85.xy;
      float resolve=1.-smoothstep(.001,.008,length(fwidth(s)));
      float fibre=fibre85(s*vec2(72.,481.))-.5;
      float fleck=fibre85(s*231.)-.5;
      float centre=exp(-dot(s,s)*1.94);
      diffuseColor.rgb*=(.73+.43*centre)*(1.+resolve*(.21*fibre+.31*fleck)+.096*(fibre85(s*26.)-.5));
    `,
      fibrous,
    )
    return
  }
  if (!m.userData.age) return
  extend(
    m,
    'filings',
    `
    if(fleck85>=0.){
      // Bright fractured ends, dark scales and small differences in oxidation
      // follow the same piece as the field turns it along its long axis.
      float tip=smoothstep(.48,.86,abs(local85.y));
      float scale85=smoothstep(.59,.92,fleck85+.19*local85.x);
      diffuseColor.rgb*=mix(vec3(.34,.42,.56),vec3(1.13,1.15,1.12),fleck85);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.77,.59,.48),scale85)*(1.+tip*.54);
      roughnessFactor=clamp(roughnessFactor+.14*scale85-.16*tip,.185,.778);
    }
  `,
  )
}

function copper(m, native) {
  if (!m.userData.age) return
  extend(
    m,
    native ? 'copper-ore' : 'copper',
    `
    float detail=1.-smoothstep(.0015,.011,aa);
    float freckles=grit(px*146.+distortion*.99);
    float fissures=smoothstep(.67,.815,.61*pin+.39*freckles)*detail;
    float browning=smoothstep(.412,.668,.58*patchiness+.22*fleck85+.2*chips);
    vec3 copperMetal=mix(vec3(1.09,.854,.81),vec3(.63,.46,.411),browning);
    ${native ? 'copperMetal*=vec3(.841,1.23,1.52);' : ''}
    // The archive photograph shows predominantly brown, partly dull crystals.
    vec3 film=${native ? 'mix(vec3(1.13,1.07,1.12),vec3(.7,.81,.85),browning)' : 'mix(vec3(.65,.79,.83),vec3(1.09,1.27,1.19),freckles)'};
    diffuseColor.rgb*=mix(copperMetal,film,stain)*(1.-.54*fissures);
    roughnessFactor=clamp(roughnessFactor+.08*browning+.14*fissures-.12*(1.-stain)*fleck85,.149,.82);
    normal=normalize(normal-slopes(-vViewPosition,normal,detail*.00048*(freckles-.85*fissures)));
  `,
  )
}

function silver(m, native) {
  if (!m.userData.age) return
  m.color.setHex(native ? 0xe2e0dd : 0xd5d5d2)
  extend(
    m,
    'silver',
    `
    // Stepped growth lines follow the individual crystal axes.
    vec2 plate=abs(local85.xy+vec2(.094*local85.y,-.08*local85.x));
    float border=max(plate.x,plate.y);
    float line=border*11.42+.125*chips+fleck85;
    float edge=(1.-smoothstep(.025,.129,abs(fract(line)-.5)))*(1.-smoothstep(.08,.56,fwidth(line)));
    float sites=grit(px*95.+.32*chips);
    float etched=smoothstep(.44,.71,.59*sites+.41*pin)*smoothstep(.29,.72,distortion);
    float detail=1.-smoothstep(.002,.016,aa);
    float film=smoothstep(.53,.74,.59*patchiness+.27*fleck85+.14*sites);
    diffuseColor.rgb*=mix(vec3(1.02),vec3(.67,.536,.474),film*(1.-stain));
    diffuseColor.rgb*=1.-.31*edge-.19*etched*detail;
    roughnessFactor=clamp(roughnessFactor+(.075*etched+.064*edge-.073)*(1.-stain),.105,.81);
    normal=normalize(normal-slopes(-vViewPosition,normal,.00042*detail*(etched-.41*edge)));
  `,
  )
}

function tungsten(m, native) {
  if (native && m.isMeshPhysicalMaterial && m.transparent) {
    // Broad reflection inside a warm lamp, interrupted by dust on its envelope.
    m.opacity = 0.225
    extend(
      m,
      'bulb',
      `
      vec2 s=local85.xy;
      float dust=smoothstep(.825,.982,fibre85(65.*s))*fibre85(s*17.)*.585;
      float edge=pow(max(0.,1.-abs(dot(normalize(vViewPosition),normal))),2.);
      float wash=exp(-3.*length(s-vec2(.0,.21)));
      float line=exp(-abs(local85.y-.158-.12*local85.x)*62.);
      totalEmissiveRadiance+=vec3(1.71,.453,.073)*(.063+.79*wash+.51*dust+.72*edge+line*.51);
      diffuseColor.a*=.72+.63*edge+.75*dust;
      roughnessFactor+=.19*dust;
    `,
      fibrous,
    )
    return
  }
  if (!m.userData.age) return
  extend(
    m,
    native ? 'socket' : 'tungsten',
    `
    float resolution=1.-smoothstep(.0008,.006,aa);
    float grooves=grit(px*vec3(54.,294.,341.));
    float pits85=smoothstep(.706,.86,.62*grooves+.38*pin)*resolution;
    diffuseColor.rgb*=1.-.39*pits85+.22*(chips-.5);
    roughnessFactor=clamp(roughnessFactor+.139*pits85+.057*(grooves-.5),.19,.73);
    normal=normalize(normal-slopes(-vViewPosition,normal,.00064*(grooves-pits85)*resolution));
    // Keep cold, mounted ends darker than the glowing centre of the helix.
    float cool=smoothstep(.494,.954,abs(vSample.x));
    totalEmissiveRadiance*=mix(vec3(.86,.71,.49),vec3(.75,.31,.093),cool)*(.91+.17*distortion);
  `,
  )
}

const finishes = { 26: iron, 29: copper, 47: silver, 74: tungsten }
export function finish85(model, z, native) {
  const finish = finishes[z]
  if (!finish) return
  const used = new Set()
  model.root.traverse((object) => {
    for (const m of [object.material].flat()) {
      if (!m?.isMeshStandardMaterial || used.has(m)) continue
      used.add(m)
      finish(m, native)
    }
  })
}
