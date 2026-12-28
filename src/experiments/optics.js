import { labRadiance } from '../lighting/chamber.js'
import { sets } from '../lighting/stage.js'
import glass from '../lighting/negative.glsl?raw'
import * as T from 'three'
import { profiles } from './exposure.js'

// A narrow scatter kernel plus a broad, soft halo. The camera already
// processed linear light with ACES, so use a display-referred composite.
// Copies the current frame only. Dragging backwards never leaves old smoke.
export class Halation {
  constructor() {
    this.rangeMat = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide })
    this.range = new T.WebGLRenderTarget(2, 2, { depthTexture: new T.DepthTexture(2, 2, T.UnsignedIntType) })
    this.quad = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        blending: T.NoBlending,
        uniforms: {
          base: { value: null },
          metric: { value: this.range.depthTexture },
          room: { value: labRadiance() },
          lens: { value: 1 },
          pan: { value: 0 },
          ambience: { value: 1 },
          focusPlane: { value: 5 },
          micro: { value: 0 },
          setting: { value: new T.Vector4() },
          gate: { value: new T.Vector4() },
          optical: { value: new T.Vector2() },
          source: { value: null },
          soft: { value: null },
          pixel: { value: new T.Vector2() },
          axis: { value: new T.Vector2() },
          pass: { value: 0 },
          profile: { value: new T.Vector4() },
          emitter: { value: new T.Vector4() },
          scatter: { value: new T.Vector3() },
          contact: { value: 0 },
          foot: { value: 0 },
          view: { value: 1 },
          aspect: { value: 1 },
        },
        vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: `
  varying vec2 q;
  uniform sampler2D base,source,soft;
  uniform int pass;
  uniform vec4 profile,emitter;
  uniform vec3 scatter;
  uniform float contact,foot,view,aspect;
  uniform vec2 pixel,axis;
  float level(vec3 v){return dot(v,vec3(.261,.644,.095));}
  vec3 sampleAt(vec2 p){
   vec3 c=texture2D(source,p).rgb;
   if(pass==0)c*=smoothstep(.34,.982,max(max(c.r,c.g),c.b))*(.26+.74*level(c));
   return c;
  }
  float grain(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
  ${glass}
  void main(){
   if(pass!=4){
    vec3 c=.188*sampleAt(q);
    c+=.213*(sampleAt(q+1.39*axis)+sampleAt(q-1.39*axis));
    c+=.128*(sampleAt(q+3.245*axis)+sampleAt(q-3.245*axis));
    c+=.05*(sampleAt(q+5.453*axis)+sampleAt(q-5.453*axis));
    c+=.015*(sampleAt(q+8.54*axis)+sampleAt(q-8.54*axis));
    gl_FragColor=vec4(c,1.);return;
   }
   vec2 uv=q;
   vec2 rel=(q-emitter.xy)*vec2(aspect,1.);
   float charge=emitter.z;
   float t=emitter.w;
   vec2 local=rel/max(.21,gate.y);
   // Displacement accumulates above the projected source. Keep the
   // hardware in the foreground sharp. Phase is a pure function of seek.
   if(charge>.001&&local.y>.0&&abs(local.x)<1.12){
     vec2 wp=local*vec2(8.7,4.9)-vec2(t*1.8,t*18.3);
     float n=furrow(wp);
     vec2 flow=vec2(furrow(wp*1.89+n),furrow(wp*2.45-n))-.5;
     float envelope=exp(-local.x*local.x*8.71-local.y*local.y*.934)*smoothstep(.0,.295,local.y);
     float near=1.-smoothstep(.2,1.,texture2D(base,q).a);
     uv+=flow*envelope*charge*vec2(.008/aspect,.0042)*near;
   }
   vec4 raw=texture2D(base,uv);
   vec3 original=raw.rgb;
   vec2 field=(q-.5)*vec2(aspect,1.);
   vec3 tight=texture2D(soft,q).rgb;
   vec3 wide=texture2D(source,q).rgb;
   float fall=dot(field,field);
   // Lens centre stays sharp. Fringing never exceeds a fraction of a pixel.
   vec2 d=field*pixel*min(.72,2.13*fall);
   original.r=texture2D(base,uv+d).r;
   original.b=texture2D(base,uv-d).b;
   original=focus(uv,original);
   vec3 col=max(vec3(0.),original-profile.w*.74)*(1.+profile.w);
   vec3 bloom=tight*profile.y+wide*profile.z*vec3(1.05,.998,.943);
   vec3 c=col*profile.x;
   float uncovered=clamp(1.-raw.a,0.,1.);
   vec3 studio=roomBehind((uv-.5)*vec2(aspect,1.));
   if(charge>.001){
     float beam=1./(1.+1.76*dot(local,local));
     float deck=1.-smoothstep(gate.x+.11,gate.x+.24,q.y);
     float reflected=exp(-local.x*local.x*2.55)*deck*view;
     // Diffuse light on the bench and background, then light scattered
     // in the lens. Both follow the actual emitter even under rotation.
     studio+=charge*scatter*(beam*(.091+1.36*level(studio))+reflected*(.04+.56*level(studio)));
     c+=(1.-min(c,1.))*charge*scatter*(.068*beam+.031*exp(-dot(rel,rel)*38.));
   }
   c+=studio*uncovered*(1.-min(c,1.));
   c+=(1.-min(c,1.))*bloom;
   // The lens loses local contrast around very bright sources.
   c+=wide*wide*.096*(1.-min(c,1.))*vec3(1.06,1.,.91);
   c=mix(c,vec3(level(c)),.043);
   c=mix(c,c*c*(3.-2.*min(c,1.)),.078);
   c*=1.-smoothstep(.09,.57,fall)*.111;
   // Broad broken reflections on the dark working surface, softened with
   // distance from the instrument. Fade out when the user tilts the rig.
   float y=gate.x-q.y;
   if(contact>.001 && y>0. && foot>0.){
     vec2 uv=vec2(q.x,gate.x+y*(.89+grain(gl_FragCoord.xy)*.31));
     float k=exp(-y*19.)*smoothstep(.0,.008,y)*(1.-smoothstep(.01,.13,y));
     vec3 v=texture2D(soft,uv).rgb*.48+texture2D(base,uv).rgb*.36+texture2D(source,uv).rgb;
     c+=uncovered*min(.66,contact*1.95)*v*k*view*smoothstep(.0,.037,q.y);
   }
   float g=grain(gl_FragCoord.xy+floor(t*231.)*vec2(5.,11.))-.5;
   c+=g*.021*smoothstep(.014,.13,level(c));
   float border=smoothstep(.0,.137,min(q.x,1.-q.x))*smoothstep(.0,.095,min(q.y,1.-q.y));
   c*=mix(1.,border,clamp(uncovered*(.96-.8*micro),0.,1.));
   gl_FragColor=vec4(c,1.);
  }`,
      }),
    )
    this.quad.frustumCulled = false
    this.camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  }
  render(renderer, model, pivot, camera) {
    const { width: w, height: h } = renderer.domElement
    if (!this.source || this.source.image.width !== w || this.source.image.height !== h) {
      this.source?.dispose()
      this.buffers?.forEach((o) => o.dispose())
      this.source = new T.FramebufferTexture(w, h)
      this.source.magFilter = this.source.minFilter = T.LinearFilter
      this.buffers = [3, 3, 8, 8].map(
        (f) => new T.WebGLRenderTarget(Math.ceil(w / f), Math.ceil(h / f), { depthBuffer: false }),
      )
    }
    const u = this.quad.material.uniforms,
      scale = Math.min(h, 1080) / 368
    const z = model.hand.z,
      p = profiles[z] || [0.96, 0.16, 0.104, 0.014, 0.146]
    const lamp = model.root.children[0]?.userData.radiator
    const phase = model.phase || 0
    if (lamp && lamp.intensity > 0) {
      const world = lamp.getWorldPosition((this.hotspot ||= new T.Vector3())).project(camera)
      const power = Math.min(1.37, lamp.intensity * (z === 1 ? 0.91 : z === 12 ? 1.15 : 1.58))
      u.emitter.value.set(0.5 + 0.5 * world.x, 0.5 + 0.5 * world.y, power, phase)
      const tint =
        z === 1
          ? [1, 0.458, 0.129]
          : z === 19
            ? [1, 0.509, 0.81]
            : z === 11
              ? [1, 0.567, 0.17]
              : [0.818, 0.889, 1]
      u.scatter.value.fromArray(tint)
    } else u.emitter.value.set(0.5, 0.5, 0, phase)
    u.profile.value.fromArray(p)
    u.contact.value = p[4]
    u.view.value = T.MathUtils.smoothstep(Math.abs(pivot.quaternion.w), 0.973, 1)
    u.aspect.value = w / h
    u.pixel.value.set(1 / w, 1 / h)
    u.foot.value =
      0.5 -
      (0.5 * (1.094 * pivot.scale.x + camera.position.y) * camera.zoom) /
        (camera.position.z * Math.tan((camera.fov * Math.PI) / 360))
    const set = sets[z]
    const gate = camera.zoom / (2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360))
    u.setting.value.fromArray(set)
    u.gate.value.set(
      0.5 + (set[0] * pivot.scale.x - camera.position.y) * gate,
      pivot.scale.x * gate,
      camera.position.x * gate,
      camera.zoom,
    )
    u.lens.value = h / 543
    u.ambience.value = set[4] * (1 - 0.94 * (model.nd || 0))
    u.focusPlane.value = 5 - (model.focalDepth || 0)
    u.micro.value = [119, 47, 50, 51, 19, 12, 82, 83].includes(z)
      ? T.MathUtils.smoothstep(camera.zoom, 1.03, 2.45) * (z === 19 ? 0.135 : z === 12 ? 0.47 : 1)
      : 0
    u.pan.value = pivot.quaternion.y * 0.017
    u.optical.value.set(camera.position.x, camera.position.y)
    renderer.copyFramebufferToTexture(this.source)
    // Depth-only pass for solid geometry. No extra material or geometry copies.
    const rw = Math.max(2, Math.floor(w * 0.72)),
      rh = Math.max(2, Math.floor(h * 0.72))
    this.range.setSize(rw, rh)
    this.range.depthTexture.image.width = rw
    this.range.depthTexture.image.height = rh
    const scene = pivot.parent
    const excluded = []
    pivot.traverseVisible((o) => {
      if (!o.material) return
      const m = o.material
      if (
        !o.isMesh ||
        !m.depthWrite ||
        o.userData.skipLensDepth ||
        (m.transparent && m.opacity < 0.32) ||
        (m.isShaderMaterial && !m.defines?.DISK)
      ) {
        excluded.push(o)
        o.visible = false
      }
    })
    scene.overrideMaterial = this.rangeMat
    renderer.setRenderTarget(this.range)
    try {
      renderer.render(scene, camera)
    } finally {
      renderer.setRenderTarget(null)
      scene.overrideMaterial = null
      for (const o of excluded) o.visible = true
    }
    renderer.autoClear = false
    u.soft.value = null
    u.base.value = this.source
    for (let i = 0; i <= 4; i++) {
      u.pass.value = i
      u.source.value = i ? this.buffers[i - 1].texture : this.source
      if (i === 4) u.soft.value = this.buffers[1].texture
      const width = scale * (i < 2 ? 0.96 : 4.86)
      u.axis.value.set(i % 2 ? 0 : width / w, i % 2 ? width / h : 0)
      renderer.setRenderTarget(this.buffers[i] || null)
      renderer.render(this.quad, this.camera)
    }
    renderer.autoClear = true
  }
}
