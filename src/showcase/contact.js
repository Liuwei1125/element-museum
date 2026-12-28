import * as T from 'three'

// View the bottom of each mount. Red stores clearance above its top surface.
// This pass runs only on installation and when a visitor rotates that object.
export function contact(renderer, pedestal, pivot, surface) {
  const width = 1.4,
    half = width / 2
  const heights = new T.WebGLRenderTarget(192, 192, { minFilter: T.LinearFilter, magFilter: T.LinearFilter })
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `
      void main() {
        vec4 v = vec4(position,1.);
        #ifdef USE_INSTANCING
          v=instanceMatrix*v;
        #endif
        gl_Position=projectionMatrix*modelViewMatrix*v;
      }`,
    fragmentShader: `void main(){gl_FragColor=vec4(gl_FragCoord.z,0.,0.,1.);}`,
  })
  const shadow = new T.Mesh(
    new T.PlaneGeometry(width, width),
    new T.ShaderMaterial({
      uniforms: { heights: { value: heights.texture } },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 coord;
      void main(){
        coord=vec2(uv.x,1.-uv.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `uniform sampler2D heights;
      varying vec2 coord;
      void main(){
        vec2 v=coord-.5;
        float r=length(v);
        if(r>.5)discard;
        float shadow=.0;
        // Short penumbra at the feet, softer and lighter away from the support.
        vec2 dir=vec2(1.,0.);
        for(int j=0;j<24;j++){
          float x=(float(j)+.5)/24.;
          float a=texture2D(heights,coord+dir*(.003+.131*x*x)).r;
          shadow+=exp(-a*8.)*(.45+.55*smoothstep(.025*x,.18*x+.02,a));
          dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
        }
        shadow=shadow*(1.77/24.)+.17*exp(-r*r*13.);
        gl_FragColor=vec4(.011,.025,.048,min(.95,shadow)*(1.-smoothstep(.405,.5,r)));
      }`,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = surface + 0.001
  pedestal.add(shadow)
  const eye = new T.OrthographicCamera(-half, half, half, -half, 0.002, 1.402)
  const world = new T.Scene()
  world.background = new T.Color(0xffffff)
  world.overrideMaterial = material
  eye.position.set(0, surface - 0.004, 0)
  eye.up.set(0, 0, 1)
  eye.lookAt(0, surface + 1, 0)
  const skip = []
  pivot.traverse((o) => {
    if (o.visible && (o.userData.skipBounds || o.isSprite || o.isPoints || o.isLine)) skip.push(o)
  })
  function update() {
    const old = renderer.getRenderTarget()
    world.add(pivot)
    for (const o of skip) o.visible = false
    try {
      renderer.setRenderTarget(heights)
      renderer.render(world, eye)
    } finally {
      renderer.setRenderTarget(old)
      for (const o of skip) o.visible = true
      pedestal.add(pivot)
    }
  }
  function dispose() {
    heights.dispose()
    material.dispose()
    shadow.geometry.dispose()
    shadow.material.dispose()
  }
  return { update, dispose }
}
