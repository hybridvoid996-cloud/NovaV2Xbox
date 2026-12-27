// Light on the ground around teammates who are knocked, so you can find them:
// red waves while they need help, a green ring that fills while they get it.
import * as T from "/vendor/three/three.module.min.js";
export function helpSigns(scene, count = 3) {
  const flat = new T.PlaneGeometry(3.6, 3.6).rotateX(-Math.PI / 2), tall = new T.CylinderGeometry(.62, .8, 3.4, 28, 1, true).translate(0, 1.7, 0);
  const ink = (code) => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false, uniforms: { t: { value: 0 }, k: { value: 0 }, left: { value: 1 }, safe: { value: 0 } },
    vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 u;uniform float t,k,left,safe;void main(){vec3 c=mix(vec3(1.,.16,.2),vec3(.32,1.,.5),safe);float a;${code}
      gl_FragColor=vec4(c,a);
      #include <colorspace_fragment>
    }` });
  const signs = Array.from({ length: count }, () => {
    const g = new T.Group(), ring = new T.Mesh(flat, ink(`vec2 p=u*2.-1.;float r=length(p),e=fwidth(r)+.006,turn=fract(atan(p.x,p.y)/6.2831853);
      float band=smoothstep(.57-e,.57,r)*(1.-smoothstep(.66,.66+e,r)),full=mix(left,k,safe),on=1.-smoothstep(full-.004,full+.004,turn);
      float w=fract(t*.8),wave=(1.-safe)*smoothstep(w-.16,w,r)*(1.-smoothstep(w,w+.015,r))*(1.-w)*smoothstep(.6,.68,r+w*.2);
      a=band*mix(.28,.95,on)+wave*.8+(1.-smoothstep(0.,.57,r))*.16;`)), glow = new T.Mesh(tall, ink("a=pow(1.-u.y,2.2)*(.3+.1*sin(t*5.))*(.75+.25*sin(u.x*50.+t*2.));"));
    ring.position.y = .06; ring.renderOrder = 5; glow.renderOrder = 6; g.add(ring, glow); g.visible = false; scene.add(g); return { g, parts: [ring.material.uniforms, glow.material.uniforms] };
  });
  return {
    // list: x, y, z, left (time they have, 0 to 1) and care (how far the help is, or 0).
    update(list, dt) {
      signs.forEach((s, i) => {
        const p = list[i]; s.g.visible = !!p; if (!p) return; s.g.position.set(p.x, p.y, p.z);
        for (const u of s.parts) { u.t.value = (u.t.value + dt) % 1000; u.left.value = p.left; u.k.value = p.care; u.safe.value += (Number(p.care > 0) - u.safe.value) * Math.min(1, dt * 8); }
      });
    },
    async warm(renderer, camera) { const g = signs[0].g; g.visible = true; try { await renderer.compileAsync(g, camera, scene); } finally { g.visible = false; } },
  };
}
