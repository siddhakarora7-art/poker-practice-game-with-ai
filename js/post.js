// Post-processing: ambient occlusion, depth of field, bloom, sun shafts, filmic grade.
import * as T from 'three';
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new T.Scene(); quad.frustumCulled = false; sc.add(quad);
const mat = (fs, u, d = {}) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), defines: d, depthTest: false, depthWrite: false });
const DEPTH = `uniform sampler2D tD; uniform float near, far; uniform mat4 pInv;
float vz(vec2 u){ float d = texture2D(tD, u).x; return near * far / ((far - near) * d - far); }
vec3 vp(vec2 u){ float d = texture2D(tD, u).x; vec4 p = pInv * vec4(vec3(u, d) * 2. - 1., 1.); return p.xyz / p.w; }`;
export class Post {
  constructor(renderer) {
    this.r = renderer; this.focus = 2.4; this.aperture = .08; this.exposure = 1.2; this.sun = new T.Vector3(); this.sunAmt = 0; this.sat = 1; this.fade = 0; this.time = 0; this.warm = new T.Vector3(1, 1, 1); this.flash = 0;
    this.ao = mat(`varying vec2 vUv; ${DEPTH} uniform vec2 px; uniform float t;
      void main(){ vec3 p = vp(vUv); if (-p.z > 14.) { gl_FragColor = vec4(1.); return; }
        vec3 dx1 = vp(vUv + vec2(px.x, 0.)) - p, dx2 = p - vp(vUv - vec2(px.x, 0.)), dy1 = vp(vUv + vec2(0., px.y)) - p, dy2 = p - vp(vUv - vec2(0., px.y));
        vec3 n = normalize(cross(abs(dx1.z) < abs(dx2.z) ? dx1 : dx2, abs(dy1.z) < abs(dy2.z) ? dy1 : dy2));
        float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, o = 0., R = .16, rs = clamp(R / -p.z * .9, px.y * 3., .16);
        for (int i = 0; i < 14; i++) { float r = (float(i) + .5) / 14.; a += 2.39996; vec2 u = vUv + vec2(cos(a) * px.x / px.y, sin(a)) * r * r * rs; vec3 q = vp(u) - p; float l = length(q); o += max(0., dot(n, q) / (l + 1e-4) - .10) * smoothstep(R * 1.6, 0., l); }
        gl_FragColor = vec4(vec3(clamp(1. - o / 14. * 2.6, 0., 1.)), 1.); }`, { tD: null, near: .1, far: 100, pInv: new T.Matrix4(), px: new T.Vector2(), t: 0 });
    this.dof = mat(`varying vec2 vUv; uniform sampler2D tC; ${DEPTH} uniform vec2 px; uniform float focus, ap;
      float coc(float z){ z = min(-z, 40.); if (z < .8) return 0.; return clamp(abs(z - focus) / z * ap * (z < focus ? .75 : 1.), 0., 1.); }
      void main(){ float c0 = coc(vz(vUv)), R = 9.; vec3 s = min(texture2D(tC, vUv).rgb, vec3(24.)); float w = 1., a = 0., zc = -vz(vUv);
        for (int i = 1; i < 44; i++) { float r = sqrt(float(i) / 44.) * R; a += 2.39996; vec2 u = vUv + vec2(cos(a), sin(a)) * r * px; float z = vz(u), c = coc(z); if (-z > zc + .05) c = min(c, c0 * 1.6); float k = smoothstep(r - 2.2, r + .8, c * R); vec3 q = min(texture2D(tC, u).rgb, vec3(24.)); k *= 1. + min(dot(q, vec3(.3)), 3.) * .18; s += q * k; w += k; }
        gl_FragColor = vec4(s / w, c0); }`, { tC: null, tD: null, near: .1, far: 100, pInv: new T.Matrix4(), px: new T.Vector2(), focus: 2, ap: 1 });
    this.pre = mat(`varying vec2 vUv; uniform sampler2D tC; uniform vec2 px; uniform float th;
      vec3 g(vec2 o){ vec3 c = min(texture2D(tC, vUv + o * px).rgb, vec3(28.)); return c / (1. + max(c.r, max(c.g, c.b)) * .12); }
      void main(){ vec3 c = (g(vec2(-1.)) + g(vec2(1.)) + g(vec2(1., -1.)) + g(vec2(-1., 1.))) * .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(th * .55, th * 1.6, l), 1.); }`, { tC: null, px: new T.Vector2(), th: 1 });
    this.down = mat(`varying vec2 vUv; uniform sampler2D tC; uniform vec2 px; void main(){ vec3 c = texture2D(tC, vUv).rgb * 4.; for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -1. : 1., (i == 0 || i == 2) ? -1. : 1.); c += texture2D(tC, vUv + o * px).rgb; } gl_FragColor = vec4(c / 8., 1.); }`, { tC: null, px: new T.Vector2() });
    this.up = mat(`varying vec2 vUv; uniform sampler2D tC, tB; uniform vec2 px; uniform float k; void main(){ vec3 c = vec3(0.); for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) c += texture2D(tC, vUv + vec2(x, y) * px).rgb * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.); gl_FragColor = vec4(c / 16. * k + texture2D(tB, vUv).rgb, 1.); }`, { tC: null, tB: null, px: new T.Vector2(), k: 1 });
    this.shaft = mat(`varying vec2 vUv; uniform sampler2D tC, tD; uniform vec3 sun; uniform float near, far, asp;
      void main(){ vec2 d = (sun.xy - vUv) / 30.; vec2 u = vUv + d * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); vec3 s = vec3(0.); float w = 1.;
        for (int i = 0; i < 30; i++) { float z = texture2D(tD, u).x; vec2 q = (u - sun.xy) * vec2(asp, 1.); if (z > .9985) s += min(texture2D(tC, u).rgb, vec3(6.)) * w * exp(-dot(q, q) * 7.); w *= .955; u += d; }
        gl_FragColor = vec4(s / 30., 1.); }`, { tC: null, tD: null, sun: new T.Vector3(), near: .1, far: 100, asp: 1.7 });
    this.fin = mat(`varying vec2 vUv; uniform sampler2D tC, tA, tF, tB, tS; uniform vec2 px; uniform float ex, sunAmt, sat, fade, time, flash; uniform vec3 warm;
      vec3 aces(vec3 v){ v = mat3(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777) * v; vec3 a = v * (v + .0245786) - .000090537, b = v * (.983729 * v + .4329510) + .238081; v = a / b; return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * v, 0., 1.); }
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){ vec2 c = vUv - .5; float r2 = dot(c, c); vec2 ca = c * r2 * .006;
        vec3 col = texture2D(tC, vUv).rgb;
        #ifdef CA
          col.r = texture2D(tC, vUv - ca).r; col.b = texture2D(tC, vUv + ca).b;
        #endif
        #ifdef AO
          float ao = 0.; for (int x = 0; x < 3; x++) for (int y = 0; y < 3; y++) ao += texture2D(tA, vUv + (vec2(x, y) - 1.) * px * 1.33).r; col *= mix(vec3(1.), pow(vec3(ao / 9.), vec3(.92, 1.06, 1.1)), .9);
        #endif
        #ifdef DOF
          vec4 f = texture2D(tF, vUv) * 2.; for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) f += texture2D(tF, vUv + (vec2(x, y) * 2. - 1.) * px * 1.05); f /= 6.; col = mix(col, f.rgb, smoothstep(.05, .22, f.a));
        #endif
        #ifdef BLOOM
          col += texture2D(tB, vUv).rgb * .115;
        #endif
        #ifdef SHAFT
          col += texture2D(tS, vUv).rgb * sunAmt;
        #endif
        col *= ex * warm; col *= 1. - r2 * .62; col += flash * vec3(1., .82, .6);
        col = aces(col * .92); float l = dot(col, vec3(.2126, .7152, .0722)); col = mix(vec3(l), col, sat); col = mix(col, col * col * (3. - 2. * col), .08);
        col = mix(12.92 * col, 1.055 * pow(max(col, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, col));
        col += (h(vUv * 917. + fract(time)) - .5) * (.018 * (1. - l) + .005); gl_FragColor = vec4(col * (1. - fade), 1.); }`, { tC: null, tA: null, tF: null, tB: null, tS: null, px: new T.Vector2(), ex: 1, sunAmt: 0, sat: 1, fade: 0, time: 0, flash: 0, warm: new T.Vector3(1, 1, 1) });
  }
  configure(q) { this.q = q; const d = this.fin.defines = {}; if (q.ao) d.AO = 1; if (q.dof) d.DOF = 1; if (q.bloom) d.BLOOM = 1; if (q.shaft) d.SHAFT = 1; if (q.ca) d.CA = 1; this.fin.needsUpdate = true; this.w = 0; }
  size(w, h) {
    if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.rts?.forEach(x => x.dispose()); this.rts = [];
    const mk = (a, b, o = {}) => { const x = new T.WebGLRenderTarget(Math.max(2, a | 0), Math.max(2, b | 0), { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, ...o }); this.rts.push(x); return x; };
    this.main = mk(w, h, { depthBuffer: true, samples: this.q.msaa }); this.main.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType); this.main.depthTexture.minFilter = this.main.depthTexture.magFilter = T.NearestFilter;
    if (this.q.ao) this.rAo = mk(w / 2, h / 2, { type: T.UnsignedByteType }); if (this.q.dof) this.rDof = mk(w / 2, h / 2); if (this.q.shaft) this.rSh = mk(w / 4, h / 4);
    if (this.q.bloom) { this.dn = []; this.us = []; for (let i = 0; i < 6; i++) { this.dn.push(mk(w >> i + 1, h >> i + 1)); this.us.push(mk(w >> i + 1, h >> i + 1)); } }
  }
  pass(m, u, to) { for (const k in u) { const x = m.uniforms[k]; if (x.value?.isVector2 && Array.isArray(u[k])) x.value.set(...u[k]); else x.value = u[k]; } quad.material = m; this.r.setRenderTarget(to); this.r.render(sc, cam); }
  render(scene, camera) {
    const r = this.r, q = this.q, C = this.main.texture, D = this.main.depthTexture, hp = [2 / this.w, 2 / this.h], cu = { tD: D, near: camera.near, far: camera.far, pInv: camera.projectionMatrixInverse };
    r.setRenderTarget(this.main); r.clear(); r.render(scene, camera);
    if (q.ao) this.pass(this.ao, { ...cu, px: hp }, this.rAo);
    if (q.dof) this.pass(this.dof, { ...cu, tC: C, px: hp, focus: this.focus, ap: this.aperture }, this.rDof);
    if (q.bloom) { this.pass(this.pre, { tC: C, px: [1 / this.w, 1 / this.h], th: 1.75 / this.exposure }, this.dn[0]); for (let i = 1; i < 6; i++) this.pass(this.down, { tC: this.dn[i - 1].texture, px: [1 / this.dn[i - 1].width, 1 / this.dn[i - 1].height] }, this.dn[i]); let b = this.dn[5]; for (let i = 4; i >= 0; i--) { this.pass(this.up, { tC: b.texture, tB: this.dn[i].texture, px: [1 / b.width, 1 / b.height], k: 1.0 }, this.us[i]); b = this.us[i]; } this.bl = b; }
    if (q.shaft) this.pass(this.shaft, { tC: C, tD: D, sun: this.sun, asp: this.w / this.h }, this.rSh);
    this.pass(this.fin, { tC: C, tA: this.rAo?.texture ?? null, tF: this.rDof?.texture ?? null, tB: this.bl?.texture ?? null, tS: this.rSh?.texture ?? null, px: hp, ex: this.exposure, sunAmt: this.sunAmt, sat: this.sat, fade: this.fade, time: this.time, flash: this.flash, warm: this.warm }, null);
  }
}
