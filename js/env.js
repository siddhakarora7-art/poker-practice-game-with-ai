// The penthouse: baked room, city backdrop, reflections. Every baked map exists twice (golden hour, night) and blends live.
import * as T from 'three';
const DEC = `vec3 dec(vec3 e){ vec3 x = e * e; return x / max(1. - x, .004); }
vec3 tod(vec3 a, vec3 b, float t){ a = dec(a); b = dec(b); return exp(mix(log(a + .002), log(b + .002), t)) - .0018; }`;
export const U = { uT: { value: 0 }, time: { value: 0 }, tEnv: { value: null }, lm0: { value: null }, lm1: { value: null }, pano0: { value: null }, pano1: { value: null }, lampK: { value: 1 } };
const EMIT = { onyx: 1.5, cove: 3.2, coveB: 2.6, neonP: 7, neonT: 5, globe: 4.2, bulb: 14, pendant: 6, under: 4 };
const ENVFN = `uniform sampler2D tEnv; vec3 env(vec3 d, float lod){ vec2 u = vec2(atan(d.z, d.x) * .15915494 + .5, asin(clamp(d.y, -1., 1.)) * .31830989 + .5); return textureLod(tEnv, u, lod).rgb; }`;
export function roomMaterial(name, spec, tex) {
  const [col, rough, metal] = spec, map = tex || null;
  return new T.ShaderMaterial({
    name, side: T.DoubleSide, defines: { ...(map ? { MAP: 1 } : {}), ...(name === 'leaf' ? { LEAF: 1 } : {}) },
    uniforms: { ...U, map: { value: map }, col: { value: new T.Vector3(...col) }, rough: { value: rough }, metal: { value: metal }, flat_: { value: name === 'rug' || name === 'curtain' || name === 'leaf' ? 0 : 1 } },
    vertexShader: `${name === 'leaf' ? '' : 'attribute vec2 uv1;'} varying vec2 vUv, vLm; varying vec3 vW, vN; ${name === 'leaf' ? 'uniform float time;' : ''} void main(){ vUv = uv; vLm = ${name === 'leaf' ? 'vec2(0.)' : 'uv1'}; vec3 p = position; ${name === 'leaf' ? 'float o = step(4.6, -p.z) * smoothstep(1.6, 3.6, p.y); p += vec3(sin(time * .9 + p.x * 1.7 + p.y), sin(time * 1.3 + p.x * 2.3) * .5, cos(time * .7 + p.z)) * .035 * o;' : ''} vec4 w = modelMatrix * vec4(p, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec2 vUv, vLm; varying vec3 vW, vN; uniform sampler2D map, lm0, lm1; uniform vec3 col; uniform float rough, metal, uT, flat_, lampK; ${DEC} ${ENVFN}
      vec3 bx(vec3 p, vec3 r){ vec3 ir = 1. / r, a = (vec3(6., 3.25, 4.3) - p) * ir, b = (vec3(-6., 0., -30.) - p) * ir, f = max(a, b); return p + r * min(min(f.x, f.y), f.z) - vec3(0., 1.25, 0.); }
      void main(){ vec3 alb = col; float rg = rough;
        #ifdef MAP
          vec3 m = texture2D(map, vUv).rgb; alb *= m * m; rg = clamp(rg + (dot(m, vec3(.33)) - .3) * .16, .05, 1.);
        #endif
        
        #ifdef LEAF
          vec3 lm = env(normalize(vec3(vN.x, abs(vN.y) + .2, -abs(vN.z))), 7.) * .55;
        #else
          vec3 lm = tod(texture2D(lm0, vLm).rgb, texture2D(lm1, vLm).rgb, uT);
        #endif
        vec3 V = normalize(cameraPosition - vW), N = normalize(vN); if (!gl_FrontFacing) N = -N; float nv = max(dot(N, V), .001);
        vec3 c = alb * lm * (1. - metal) * (vW.z > -4.45 ? lampK : 1.15);
        if (flat_ > .5) { vec3 F0 = mix(vec3(.04), alb, metal), F = F0 + (max(vec3(1. - rg), F0) - F0) * pow(1. - nv, 5.); vec3 r = reflect(-V, N), d = vW.z > -4.3 ? normalize(bx(vW, r)) : r; float occ = clamp(dot(lm, vec3(.33)) * 5. + .12, 0., 1.); c += env(d, rg * 7.5) * F * mix(occ, 1., metal * .5); }
        gl_FragColor = vec4(c, 1.); }`
  });
}
export class Room {
  constructor(world) { this.w = world; this.group = new T.Group(); }
  build(gltf, spec, tex) {
    const M = spec.mats, W = this.w; gltf.scene.updateMatrixWorld(true);
    for (const o of [...gltf.scene.children]) {
      const n = o.name; if (!o.isMesh) continue; let m;
      if (n in EMIT) { const c = new T.Color(...M[n][5]).multiplyScalar(EMIT[n]); m = n === 'onyx' ? new T.MeshBasicMaterial({ map: tex.onyx, color: c, side: T.DoubleSide }) : new T.MeshBasicMaterial({ color: c }); this[n] = m; m.userData.base = c.clone(); }
      else if (n === 'glass') m = this.glass(); else if (n === 'water') m = this.water();
      else m = roomMaterial(n, M[n], M[n][3] && tex[M[n][3]]);
      o.material = m; o.matrixAutoUpdate = false; o.updateMatrix(); if (n === 'glass') { o.renderOrder = 5; o.castShadow = false; } this.group.add(o);
    }
    this.group.add(this.backdrop()); W.scene.add(this.group); this.motes(); this.probeInit();
  }
  glass() { return new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: U, vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `varying vec3 vW; uniform float uT; ${ENVFN} void main(){ vec3 V = normalize(cameraPosition - vW); float f = .035 + .9 * pow(1. - abs(V.z), 4.); vec3 r = vec3(-V.x, -V.y, V.z); if (vW.z > -5.) r.z = abs(V.z); vec3 p = vW, ir = 1. / r; vec3 a = (vec3(6., 3.25, 4.3) - p) * ir, b = (vec3(-6., 0., -4.4) - p) * ir, q = max(a, b); vec3 d = p + r * min(min(q.x, q.y), q.z) - vec3(0., 1.25, 0.); gl_FragColor = vec4(env(normalize(d), 1.2) * f, f * .35); }`, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }); }
  panoGLSL() { return `uniform sampler2D pano0, pano1; uniform float uT, time; ${DEC} vec3 pano(vec3 d){ vec2 u = vec2(atan(d.x, -d.z) / 3.8397244 + .5, (asin(clamp(d.y, -1., 1.)) + .24434610) / 1.01229097); return tod(texture2D(pano0, clamp(u, .001, .999)).rgb, texture2D(pano1, clamp(u, .001, .999)).rgb, uT); }`; }
  water() { return new T.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `varying vec3 vW; ${this.panoGLSL()}
      vec2 rip(vec2 p){ vec2 g = vec2(0.); float a = .5; for (int i = 0; i < 5; i++) { float k = float(i); vec2 d = vec2(sin(k * 2.4 + .7), cos(k * 2.4 + .7)); float f = 2.1 * exp2(k * .62); g += d * cos(dot(p, d) * f + time * (.9 + k * .28)) * a; a *= .62; } return g; }
      void main(){ vec3 V = normalize(cameraPosition - vW); vec2 g = rip(vW.xz) * .030; vec3 N = normalize(vec3(-g.x, 1., -g.y)); vec3 r = reflect(-V, N); r.y = abs(r.y); float F = .03 + .97 * pow(1. - max(dot(N, V), 0.), 5.);
        vec2 q = vW.xz * 1.6 + g * 9.; float ca = pow(1. - abs(sin(q.x * 1.7 + sin(q.y * 2.1 + time * .7)) * sin(q.y * 1.9 + sin(q.x * 1.6 - time * .6))), 5.); vec3 body = mix(vec3(.012, .20, .22), vec3(.02, .55, .62), uT) * (.55 + ca * .8); gl_FragColor = vec4(mix(body, pano(normalize(r)), F), 1.); }` }); }
  backdrop() {
    const m = new T.Mesh(new T.SphereGeometry(70, 96, 40, 0, Math.PI * 2, .7, 1.25), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(position + vec3(0., 1.25, 0.), 1.); gl_Position = p; }', fragmentShader: `varying vec3 vD; ${this.panoGLSL()} float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){ vec3 d = normalize(vD); float el = asin(d.y), az = atan(d.x, -d.z); if (el < -.052 && abs(az) < .62) { float k = smoothstep(-.052, -.075, el); az += sin(el * 2300. + time * 1.7) * .0011 * k; el += (sin(az * 900. + time * 1.3) + sin(az * 410. - time * .9)) * .0009 * k; d = vec3(sin(az) * cos(el), sin(el), -cos(az) * cos(el)); }
        vec3 c = pano(d); vec2 q = floor(vec2(az, el) * 520.); float tw = h(q); if (tw > .7) c *= 1. + .45 * uT * sin(time * (1. + tw * 3.) + tw * 90.) * smoothstep(.35, 1.1, dot(c, vec3(.33))); gl_FragColor = vec4(c, 1.); }` })); m.rotation.y = 0; m.frustumCulled = false; m.renderOrder = -10; return m;
  }
  motes() {
    const n = 260, p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - .5) * 7; p[i * 3 + 1] = .7 + Math.random() * 1.9; p[i * 3 + 2] = -3.6 + Math.random() * 5; s[i] = Math.random(); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('s', new T.BufferAttribute(s, 1));
    this.mote = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...U, px: { value: 1 } }, vertexShader: 'attribute float s; uniform float time, px; varying float vA; void main(){ vec3 p = position; p.x += sin(time * .11 + s * 40.) * .35; p.y += sin(time * .17 + s * 70.) * .16; p.z += cos(time * .13 + s * 50.) * .3; vec4 m = viewMatrix * vec4(p, 1.); vA = (.25 + .75 * pow(.5 + .5 * sin(time * (.5 + s) + s * 90.), 3.)) * smoothstep(.35, .9, -m.z); gl_PointSize = px * (1.6 + s * 2.6) / max(-m.z, .3); gl_Position = projectionMatrix * m; }', fragmentShader: 'varying float vA; uniform float uT; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(mix(vec3(1., .62, .30), vec3(.5, .42, .7), uT) * vA * smoothstep(.5, .1, d) * mix(.55, .10, uT), 1.); }' })); this.mote.frustumCulled = false; this.w.scene.add(this.mote);
  }
  /** a short firework show over the bay */
  fireworks(n = 9) {
    if (!this.fw) {
      const N = 10, M = 150, d = new Float32Array(N * M * 3), s = new Float32Array(N * M * 2); for (let i = 0; i < N * M; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - u * u) * (.72 + Math.random() * .28); d.set([Math.cos(a) * r, u * (.72 + Math.random() * .28), Math.sin(a) * r], i * 3); s.set([Math.floor(i / M), Math.random()], i * 2); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(d, 3)); g.setAttribute('s', new T.BufferAttribute(s, 2)); this.fwU = { sh: { value: Array.from({ length: N }, () => new T.Vector4(0, 0, -45, -99)) }, sc: { value: Array.from({ length: N }, () => new T.Vector3(1, 1, 1)) }, time: U.time, px: { value: 1 } };
      this.fw = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: this.fwU, vertexShader: 'attribute vec2 s; uniform vec4 sh[10]; uniform vec3 sc[10]; uniform float time, px; varying vec3 vC; void main(){ int k = int(s.x + .5); float t = time - sh[k].w; vec3 p = sh[k].xyz; float up = clamp(t / .9, 0., 1.), e = max(t - .9, 0.); float a; if (t < 0. || e > 2.6) { gl_Position = vec4(2., 2., 2., 1.); return; } if (e <= 0.) { p.y = mix(-6., p.y, 1. - (1. - up) * (1. - up)) - s.y * .8 * (1. - up); p.x += (s.y - .5) * .08; a = s.y > .8 ? .8 : 0.; } else { p += position * 6.4 * (1. - exp(-e * 2.6)); p.y -= e * e * .95; a = pow(1. - e / 2.6, 1.6) * (e > 1. ? .55 + .45 * sin(time * 38. + s.y * 90.) : 1.); } vC = mix(vec3(1., .86, .62), sc[k], smoothstep(0., .35, e)) * a * 7.; vec4 m = viewMatrix * vec4(p, 1.); gl_PointSize = px * (2.4 + 1.4 * s.y); gl_Position = projectionMatrix * m; }', fragmentShader: 'varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vC * smoothstep(.5, .05, d), 1.); }' })); this.fw.frustumCulled = false; this.fw.renderOrder = 1; this.w.scene.add(this.fw);
    }
    const C = [[1, .22, .42], [.2, .85, 1], [1, .72, .25], [.6, .35, 1], [.35, 1, .6], [1, .45, .2]]; for (let i = 0; i < Math.min(10, n); i++) { const t = this.w.clock + .2 + i * .42 + Math.random() * .3; this.fwU.sh.value[i].set((Math.random() - .5) * 44, 4.5 + Math.random() * 6, -48 - Math.random() * 8, t); this.fwU.sc.value[i].set(...C[Math.random() * C.length | 0]); setTimeout(() => this.w.onSound('boom'), (t + .95 - this.w.clock) * 1000); }
  }
  probeInit() {
    const r = this.w.renderer; this.rt = new T.WebGLRenderTarget(1024, 512, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: false, wrapS: T.RepeatWrapping }); this.rt.texture.mapping = T.EquirectangularReflectionMapping; U.tEnv.value = this.rt.texture;
    this.pq = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...U, p0: { value: this.w.tex.probe0 }, p1: { value: this.w.tex.probe1 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `varying vec2 vUv; uniform sampler2D p0, p1; uniform float uT; ${DEC} void main(){ vec2 u = vec2(fract(vUv.x + .25), vUv.y); gl_FragColor = vec4(min(tod(texture2D(p0, u).rgb, texture2D(p1, u).rgb, uT), vec3(40.)), 1.); }` })); this.pq.frustumCulled = false; this.ps = new T.Scene(); this.ps.add(this.pq); this.pc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.pm = new T.PMREMGenerator(r); this.probe(true);
  }
  probe(force) { if (!force && Math.abs(U.uT.value - this.lastT) < .03) return; this.lastT = U.uT.value; const r = this.w.renderer, o = r.getRenderTarget(); r.setRenderTarget(this.rt); r.render(this.ps, this.pc); r.setRenderTarget(o); const e = this.pm.fromEquirectangular(this.rt.texture); this.pmrt?.dispose(); this.pmrt = e; this.w.scene.environment = e.texture; }
  tick(dt, t) { U.time.value = t; if (this.fwU) this.fwU.px.value = this.w.post.h / 720; if (this.neonP) { const f = Math.sin(t * 37) * Math.sin(t * 13.7) > .93 && Math.sin(t * .37) > .75 ? .72 : 1; this.neonP.color.copy(this.neonP.userData.base).multiplyScalar(f * (.75 + .25 * U.uT.value)); } this.probe(); }
}
