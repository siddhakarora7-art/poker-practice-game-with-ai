// Seated characters: mocap playback, gaze, face, and arm control on top of it.
import * as T from 'three';
const V = () => new T.Vector3(), Q = () => new T.Quaternion(), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const CAST = {
  dealer: { g: 'm', idle: ['idle1', 'idle2'], skin: 1 }, imani: { g: 'f', idle: ['idle1', 'relaxed'], skin: .95 }, walt: { g: 'm', idle: ['relaxed', 'idle2'], skin: 1 },
  rosa: { g: 'f', idle: ['relaxed', 'wait', 'idle2'], skin: 1 }, kenji: { g: 'm', idle: ['wait', 'idle1', 'nervous'], skin: 1 }, dez: { g: 'm', idle: ['idle2', 'relaxed', 'wait'], skin: 1 }
};
const v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), q1 = Q(), q2 = Q(), q3 = Q(), q4 = Q(), m1 = new T.Matrix4();
function skinPatch(m, wrap) { // soft red light bleed at the shadow edge, specular map driven gloss
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', T.ShaderChunk.lights_physical_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', `float rawNL = dot( geometryNormal, directLight.direction ); float dotNL = saturate( rawNL ); vec3 wr = ${wrap ? 'vec3(.27, .13, .09)' : 'vec3(.10)'}; vec3 sss = saturate((rawNL + wr) / (1. + wr)); sss *= sss;`).replace('reflectedLight.directDiffuse += irradiance *', 'reflectedLight.directDiffuse += sss * directLight.color *'))
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = roughness;\n#ifdef USE_ROUGHNESSMAP\n roughnessFactor = clamp(roughness - texture2D(roughnessMap, vRoughnessMapUv).g * ${wrap ? '.95' : '1.1'}, .16, 1.);\n#endif`);
  }; m.customProgramCacheKey = () => 'skin' + wrap; return m;
}
export class Actor {
  constructor(id, gltf, tex, anim) {
    this.id = id; this.c = CAST[id]; this.a = anim[this.c.g]; this.root = gltf.scene; this.group = new T.Group(); this.group.add(this.root); this.t = Math.random() * 9; this.morph = {}; this.mt = {}; this.look = V(); this.lookT = V(); this.lookW = 1; this.yaw = 0; this.pitch = 0; this.eye = new T.Vector2(); this.arm = { L: null, R: null }; this.blinkAt = 1 + Math.random() * 3; this.blink = 0; this.gestAt = 6 + Math.random() * 14; this.lean = 0; this.leanT = 0; this.meshes = [];
    const R = this.root; R.updateMatrixWorld(true); this.b = {}; R.traverse(o => { if (o.isBone) this.b[o.name.replace(/^Bip01_/, '')] = o; });
    // direction the face and eyes point, stored in bone space while the model is still in its bind pose
    this.fwd = {}; for (const k of ['Head', 'Neck', 'LEye', 'REye']) { this.b[k].getWorldQuaternion(q1).invert(); this.fwd[k] = V().set(0, 0, 1).applyQuaternion(q1); }
    const soft = []; const arm = R.getObjectByName('Bip01'); arm.position.set(0, 0, 0); arm.quaternion.identity();
    this.bones = this.a.bones.map(n => R.getObjectByName(n.replace(/ /g, '_'))); this.pel = this.bones[0]; this.buf = [Float32Array, Float32Array].map(C => new C(this.bones.length * 4));
    this.play(this.c.idle[0], 0); this.cur.t = Math.random() * 10;
    R.traverse(m => {
      if (!m.isMesh) return; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; const n = m.material.name; this.meshes.push(m);
      if (n !== 'head') { m.geometry.morphAttributes = {}; m.morphTargetInfluences = undefined; m.morphTargetDictionary = undefined; } else this.head = m;
      if (n === 'opacity') { m.material = new T.MeshStandardMaterial({ name: 'hair', map: tex(id + '_hair', 1), alphaTest: .55, roughness: .78, side: T.DoubleSide, envMapIntensity: .55 }); this.hair = m; soft.push(m); }
      else m.material = skinPatch(new T.MeshStandardMaterial({ map: tex(`${id}_${n}_c`, 1), normalMap: tex(`${id}_${n}_n`), roughnessMap: tex(`${id}_${n}_s`), roughness: n === 'head' ? .60 : .86, envMapIntensity: n === 'head' ? .95 : 1, normalScale: new T.Vector2(1.1, 1.1) }), n === 'head');
    });
    soft.forEach(m => this.softHair(m));
  }
  softHair(m) { // second, blended pass gives strands a soft edge on top of the solid cut-out
    const k = new T.SkinnedMesh(m.geometry, m.material.clone()); k.material.alphaTest = .02; k.material.transparent = true; k.material.depthWrite = false; k.bind(m.skeleton, m.bindMatrix); k.frustumCulled = false; k.receiveShadow = true; k.renderOrder = 3; k.position.copy(m.position); k.quaternion.copy(m.quaternion); k.scale.copy(m.scale); m.parent.add(k);
  }
  clip(n) { return this.a.clips[n] ? n : 'idle1'; }
  play(n, fade = .7, once = false) { n = this.clip(n); if (this.cur && this.cur.n === n && !once) return; this.prev = this.cur ? { ...this.cur } : null; this.cur = { n, t: 0, c: this.a.clips[n], once }; this.fade = fade ? 0 : 1; this.fd = fade || 1; }
  gesture(n, fade = .45) { if (this.a.clips[n]) this.play(n, fade, true); }
  sample(s, out) {
    const c = s.c, n = this.bones.length, F = this.a.fps, last = c.n - 1; let f = s.t * F; if (s.once) f = Math.min(f, last); else { const L = last; f %= L * 2; if (f > L) f = L * 2 - f; } // ping-pong loops never pop
    const i = Math.min(last, f | 0), j = Math.min(last, i + 1), k = f - i, D = this.a.i16, a = c.off / 2 + i * n * 4, b = c.off / 2 + j * n * 4; for (let q = 0; q < n * 4; q++) out[q] = (D[a + q] + (D[b + q] - D[a + q]) * k) / 32767;
    const P = this.a.dv, y = c.poff + i * 12; out.p = [P.getFloat32(y, true), P.getFloat32(y + 4, true), P.getFloat32(y + 8, true)];
  }
  setFace(o) { this.mt = { ...o }; }
  /** hand target in world space; w 0..1 */
  reach(side, pos, w) { this.arm[side] = w > .001 ? { p: pos, w } : null; }
  aim(bone, from, to, w) { q1.setFromUnitVectors(from, to); if (w < 1) q1.slerpQuaternions(q2.identity(), q1, w); bone.getWorldQuaternion(q3); q3.premultiply(q1); bone.parent.getWorldQuaternion(q4).invert(); bone.quaternion.copy(q4.multiply(q3)); bone.updateWorldMatrix(false, true); }
  ik(S, tgt, w) {
    const B = this.b, u = B[S + '_UpperArm'], f = B[S + '_Forearm'], h = B[S + '_Hand']; h.getWorldQuaternion(q1); const hq = q1.clone(), s = u.getWorldPosition(v1), e = f.getWorldPosition(v2), p = h.getWorldPosition(v3); const g = v4.copy(p).lerp(tgt, w), l1 = s.distanceTo(e), l2 = e.distanceTo(p), d = clamp(s.distanceTo(g), Math.abs(l1 - l2) + .01, l1 + l2 - .004);
    const a0 = e.clone().sub(s).normalize(), b0 = p.clone().sub(e).normalize(), ax = a0.clone().cross(b0); if (ax.lengthSq() < 1e-6) ax.set(1, 0, 0); ax.normalize(); const cur = Math.acos(clamp(a0.dot(b0), -1, 1)), want = Math.PI - Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1));
    const nb = b0.clone().applyAxisAngle(ax, want - cur); this.aim(f, b0, nb, 1); h.getWorldPosition(v3); this.aim(u, v5.copy(v3).sub(s).normalize().clone(), g.clone().sub(s).normalize(), 1);
    h.parent.getWorldQuaternion(q4).invert(); h.quaternion.copy(q4.multiply(hq)); h.updateWorldMatrix(false, true);
  }
  update(dt, camPos) {
    this.t += dt; const c = this.cur; c.t += dt; if (this.prev) this.prev.t += dt; this.fade = Math.min(1, this.fade + dt / this.fd); if (c.once && c.t * this.a.fps > c.c.n - 10) this.play(this.c.idle[Math.random() * this.c.idle.length | 0], .8);
    this.sample(c, this.buf[0]); const A = this.buf[0]; let k = this.fade; if (k < 1 && this.prev) { this.sample(this.prev, this.buf[1]); const B = this.buf[1]; k = k * k * (3 - 2 * k); for (let i = 0; i < A.length; i += 4) { const s = A[i] * B[i] + A[i + 1] * B[i + 1] + A[i + 2] * B[i + 2] + A[i + 3] * B[i + 3] < 0 ? -1 : 1; for (let j = 0; j < 4; j++) A[i + j] = A[i + j] * k + B[i + j] * s * (1 - k); } for (let j = 0; j < 3; j++) A.p[j] = A.p[j] * k + B.p[j] * (1 - k); }
    this.bones.forEach((b, i) => { if (b) b.quaternion.set(A[i * 4], A[i * 4 + 1], A[i * 4 + 2], A[i * 4 + 3]).normalize(); }); this.pel.position.set(A.p[0] * 100, A.p[1] * 100, A.p[2] * 100);
    this.lean = damp(this.lean, this.leanT, 3, dt); this.group.updateMatrixWorld(true);
    if (Math.abs(this.lean) > .002) { v1.set(1, 0, 0).applyQuaternion(this.group.quaternion); q1.setFromAxisAngle(v1, this.lean); const b = this.b.Spine1; b.getWorldQuaternion(q3); q3.premultiply(q1); b.parent.getWorldQuaternion(q4).invert(); b.quaternion.copy(q4.multiply(q3)); b.updateWorldMatrix(false, true); }
    // gaze: neck takes a share, head the rest, eyes lead
    const H = this.b.Head, N = this.b.Neck; this.look.lerp(this.lookT, 1 - Math.exp(-5.5 * dt)); const hp = H.getWorldPosition(v1).clone(); hp.y += .07; const f0 = v2.copy(this.fwd.Head).applyQuaternion(H.getWorldQuaternion(q1)).clone(), to = this.look.clone().sub(hp).normalize(), gy = q2.copy(this.group.quaternion).invert(), a = f0.clone().applyQuaternion(gy), b = to.clone().applyQuaternion(gy);
    const ya = Math.atan2(a.x, a.z), yb = clamp(Math.atan2(b.x, b.z), -1.05, 1.05), pa = Math.asin(clamp(a.y, -1, 1)), pb = clamp(Math.asin(clamp(b.y, -1, 1)), -.55, .4), dy = (yb - ya) * .80 * this.lookW, dp = (pb - pa) * .72 * this.lookW; this.yaw = damp(this.yaw, dy, 7, dt); this.pitch = damp(this.pitch, dp, 7, dt);
    for (const [bn, s] of [[N, .35], [H, .65]]) { v3.set(0, 1, 0); q1.setFromAxisAngle(v3, this.yaw * s); v3.set(1, 0, 0).applyQuaternion(this.group.quaternion).applyAxisAngle(v4.set(0, 1, 0), ya + this.yaw * s); q2.setFromAxisAngle(v3, -this.pitch * s); q2.multiply(q1); bn.getWorldQuaternion(q3); q3.premultiply(q2); bn.parent.getWorldQuaternion(q4).invert(); bn.quaternion.copy(q4.multiply(q3)); bn.updateWorldMatrix(false, true); }
    for (const e of ['LEye', 'REye']) { const E = this.b[e]; E.getWorldPosition(v3); const f = v4.copy(this.fwd[e]).applyQuaternion(E.getWorldQuaternion(q1)).clone(), d = v5.copy(this.lookT).sub(v3).normalize().clone(), an = f.angleTo(d); if (an > .42) d.copy(f.clone().lerp(d, .42 / an)).normalize(); this.aim(E, f, d, .9); }
    for (const S of ['L', 'R']) if (this.arm[S]) this.ik(S, this.arm[S].p, this.arm[S].w);
    // face
    this.blinkAt -= dt; if (this.blinkAt < 0) { this.blink = 1; this.blinkAt = 1.6 + Math.random() * 4.2; } this.blink = Math.max(0, this.blink - dt * 6.5); const bl = Math.sin(Math.min(1, this.blink) * Math.PI), D = this.head.morphTargetDictionary, I = this.head.morphTargetInfluences, want = this.mt;
    for (const n in D) { let x = want[n] || 0; if (n === 'blinkL' || n === 'blinkR') { I[D[n]] = Math.max(bl, x); continue; } this.morph[n] = damp(this.morph[n] || 0, x, 5, dt); I[D[n]] = this.morph[n]; }
  }
  handPos(S, out) { return this.b[S + '_Hand'].getWorldPosition(out); }
}
export const FACES = {
  neutral: {}, smile: { smileL: .55, smileR: .6, squintL: .35, squintR: .35, browOutL: .15, browOutR: .15 }, grin: { smileL: .85, smileR: .75, squintL: .5, squintR: .5, jaw: .10 }, smirk: { smileR: .55, squintR: .25, browOutL: .35 },
  frown: { browDnL: .6, browDnR: .6, frownL: .45, frownR: .45, pressL: .3, pressR: .3 }, think: { browDnL: .4, browDnR: .35, pressL: .5, pressR: .5, squintL: .3, squintR: .3 }, brows: { browUp: .75, browOutL: .6, browOutR: .6 }, pucker: { pucker: .5, browUp: .2 }, shock: { browUp: .9, browOutL: .8, browOutR: .8, jaw: .28 }
};
