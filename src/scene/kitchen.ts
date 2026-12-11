// Căn bếp: tường gạch bông, mặt bếp đá mài, bếp ga, kệ, cửa sổ và ánh nắng.
import * as THREE from 'three';
import { at, box, cementTile, cyl, geo, glass, glaze, group, lathe, latheSharp, mat, mesh, metal, scatter, sphere, TAU, tex, torus, tube, wood } from './kit.ts';
import { garlic, herbs, makeProp } from './props.ts';

export const STATION = { prep: -5, stove: 0, serve: 5 } as const;
export const STOVE_TOP = 0.78;

const terrazzo = () => tex('terrazzo', 1024, 1024, (g, w, h, r) => {
  g.fillStyle = '#e9e4d6'; g.fillRect(0, 0, w, h);
  const c = ['#f9f6ee', '#f9f6ee', '#b9b3a2', '#7f8f86', '#b4553d', '#3f4a48', '#d8b56a', '#cfc9b8'];
  for (let i = 0; i < 1500; i++) { const x = r() * w, y = r() * h, s = 2 + Math.pow(r(), 2.4) * 15, n = 4 + Math.floor(r() * 3), o = r() * TAU; g.fillStyle = c[Math.floor(r() * c.length)]!; g.globalAlpha = 0.7 + r() * 0.3; g.beginPath(); for (let k = 0; k < n; k++) { const a = o + (k / n) * TAU, q = s * (0.6 + r() * 0.6); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }
  g.globalAlpha = 1;
}, [5, 1.6]);
const mat3 = () => tex('reed', 512, 512, (g, w, h, r) => { g.fillStyle = '#d9b979'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 10) { g.fillStyle = `hsl(${36 + r() * 6} ${42 + r() * 14}% ${58 + r() * 12}%)`; g.fillRect(0, y, w, 8); } g.fillStyle = 'rgba(190,40,40,.75)'; for (const x of [40, 60, w - 70, w - 50]) g.fillRect(x, 0, 8, h); g.fillStyle = 'rgba(30,110,90,.6)'; for (const x of [90, w - 100]) g.fillRect(x, 0, 12, h); });
const leafTex = () => tex('banana', 512, 1024, (g, w, h, r) => { g.fillStyle = '#3e8f3a'; g.fillRect(0, 0, w, h); for (let y = -200; y < h + 200; y += 9) { g.strokeStyle = r() > 0.5 ? 'rgba(120,190,80,.5)' : 'rgba(20,80,30,.45)'; g.lineWidth = 2 + r() * 4; g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w * 0.8, y - 40, w, y - 90); g.moveTo(w / 2, y); g.quadraticCurveTo(w * 0.2, y - 40, 0, y - 90); g.stroke(); } g.fillStyle = '#b9d978'; g.fillRect(w / 2 - 7, 0, 14, h); });

export interface Kitchen { g: THREE.Group; stove: THREE.Group; knob: THREE.Group; flames: THREE.InstancedMesh; flameMat: THREE.ShaderMaterial; leaf: THREE.Object3D; sun: THREE.DirectionalLight; fill: THREE.HemisphereLight; glow: THREE.PointLight }

export function makeKitchen(): Kitchen {
  const g = group();
  // Mặt bếp và tường
  g.add(mesh(box(26, 0.5, 6.4, 0.12, 5), mat('#ffffff', { map: terrazzo(), rough: 0.28, coat: 0.55 }), [0, -0.25, 0.1]));
  g.add(mesh(box(26, 3, 0.3, 0.05), mat('#1d5b57', { rough: 0.6 }), [0, -2, 3.0]));
  const tiles = mesh(new THREE.PlaneGeometry(26, 2.6), mat('#ffffff', { map: cementTile('#eef0e2', '#2f7f78', '#e0a030', [10, 1]), rough: 0.35, coat: 0.5 }), [0, 1.3, -3.0]); g.add(tiles);
  g.add(mesh(new THREE.PlaneGeometry(26, 9), mat('#8fcac0', { rough: 0.95 }), [0, 7.05, -3.02]), mesh(box(26, 0.14, 0.12, 0.03), mat('#1d5b57'), [0, 2.62, -2.97]));
  // Cửa sổ song sắt hoa văn
  const win = group(mesh(new THREE.PlaneGeometry(3.5, 3), new THREE.MeshBasicMaterial({ map: tex('sky', 128, 256, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#bfe9f5'); q.addColorStop(0.6, '#fff3cf'); q.addColorStop(1, '#ffdf9e'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(80,150,80,.7)'; for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(i * 17, h - 8 - (i % 3) * 14, 22, 28, 0, 0, TAU); c.fill(); } }) }), [0, 0, 0]));
  for (const [x, y, w, h] of [[0, 1.55, 3.8, 0.18], [0, -1.55, 3.8, 0.18], [-1.8, 0, 0.18, 3.2], [1.8, 0, 0.18, 3.2], [0, 0, 0.12, 3]] as const) win.add(mesh(box(w, h, 0.16, 0.03), mat('#fffdf2', { rough: 0.5 }), [x, y, 0.05]));
  for (let i = 0; i < 4; i++) { const x = -1.35 + i * 0.9; win.add(mesh(torus(0.27, 0.018), mat('#1d5b57'), [x, 0.5, 0.1]), mesh(torus(0.27, 0.018), mat('#1d5b57'), [x, -0.5, 0.1]), mesh(cyl(0.016, 0.016, 3, 8), mat('#1d5b57'), [x, 0, 0.1])); }
  g.add(at(win, 2.2, 4.75, -2.95));
  // Kệ gỗ và đồ trên kệ
  const shelfM = mat('#ffffff', { map: wood('shelf', '#b9763f', '#5d3015'), rough: 0.55 });
  for (const x of [-5.4, 7.6]) {
    g.add(mesh(box(4.6, 0.14, 0.9, 0.03), shelfM, [x, 3.35, -2.5]));
    ['Tiêu', 'Nước mắm', 'Bơ đậu phộng', 'Dầu ăn', 'Sữa đặc'].forEach((n, i) => g.add(at(makeProp(x < 0 ? n : ['Nước cốt dừa', 'Giấm', 'Cà phê hòa tan', 'Tương hoisin', 'Đường phèn'][i]!), x - 1.8 + i * 0.9, 3.42, -2.5, 0.2)));
  }
  // Thanh treo: muôi, vá, tỏi, ớt
  g.add(mesh(cyl(0.025, 0.025, 6, 10), metal(), [-0.6, 3.1, -2.75], undefined, [0, 0, Math.PI / 2]));
  const ladleG = ladle(); for (const [x, o, s] of [[-2.9, ladleG, 1], [-2.1, spatula(), 1], [-1.3, ladle(), 0.85]] as const) { const q = group(o); q.rotation.x = Math.PI / 2 + 0.06; q.scale.setScalar(s); g.add(at(group(q), x, 3.02, -2.66)); }
  const braid = group(); for (let i = 0; i < 6; i++) { const b = garlic(0.15); b.position.set((i % 2 ? 1 : -1) * 0.1, -0.3 - i * 0.2, 0.05); b.rotation.z = (i % 2 ? -1 : 1) * 0.7; braid.add(b); } braid.add(mesh(cyl(0.03, 0.02, 1.6, 8), mat('#cbb787'), [0, -0.7, 0])); g.add(at(braid, -0.2, 3.1, -2.7));
  // Chậu rau thơm trên mặt bếp
  for (const [x, z, s] of [[-2.3, -2.25, 1], [2.75, -2.3, 1.15], [8.2, -2.1, 1.2]] as const) { const p = group(mesh(latheSharp('flower', [[0, 0], [0.34, 0], [0.46, 0.62], [0.5, 0.62], [0.5, 0.7], [0.42, 0.7], [0.4, 0.6], [0, 0.6]]), mat('#c8643a', { rough: 0.85, side: THREE.DoubleSide }))); for (let i = 0; i < 3; i++) { const h = herbs(`pot${i}`, '#3f9130', 7); h.position.y = 0.62 + i * 0.14; h.scale.setScalar(1.35 - i * 0.3); h.rotation.y = i; p.add(h); } p.scale.setScalar(s); g.add(at(p, x, 0, z)); }
  // Khu sơ chế: lá chuối. Khu bày: chiếu cói
  const leaf = mesh(geo('bananaleaf', () => { const q = new THREE.PlaneGeometry(4.9, 3.6, 30, 24); q.rotateX(-Math.PI / 2); const p = q.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 0.02 + Math.abs(z) * 0.015 + Math.sin(x * 2.2 + z) * 0.012); p.setZ(i, z * (1 - Math.pow(Math.abs(x) / 2.75, 5) * 0.4)); } const uv = q.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i)); q.computeVertexNormals(); return q; }), mat('#ffffff', { map: leafTex(), rough: 0.5, coat: 0.3, side: THREE.DoubleSide }), [STATION.prep, 0, 0.05]); leaf.castShadow = false; g.add(leaf);
  const reed = mesh(box(4.4, 0.035, 3.3, 0.015), mat('#ffffff', { map: mat3(), rough: 0.9 }), [STATION.serve, 0.018, 0.05]); reed.castShadow = false; g.add(reed);
  // Bếp ga
  const stove = group(), enamel = glaze('#f7f5ea'), dark = mat('#23272b', { rough: 0.5, metal: 0.5 });
  stove.add(mesh(box(3.7, 0.46, 3.3, 0.14, 6), enamel, [0, 0.27, 0]), mesh(box(3.72, 0.1, 3.32, 0.05), glaze('#d8432b'), [0, 0.1, 0]), mesh(lathe('drip', [[0, 0], [1.2, 0], [1.38, 0.03], [1.42, 0.06], [1.34, 0.07], [1.1, 0.04], [0, 0.04]]), metal('#b9bfc4', 0.3), [0, 0.48, 0]), mesh(lathe('burner', [[0.2, 0], [0.62, 0], [0.64, 0.1], [0.56, 0.14], [0, 0.14]]), dark, [0, 0.5, 0]));
  for (let i = 0; i < 4; i++) { const a = (i * TAU) / 4 + TAU / 8; stove.add(mesh(box(0.95, 0.07, 0.07, 0.02), dark, [Math.cos(a) * 0.92, STOVE_TOP - 0.035, Math.sin(a) * 0.92], undefined, [0, -a, 0]), mesh(box(0.07, 0.28, 0.07, 0.02), dark, [Math.cos(a) * 1.32, STOVE_TOP - 0.16, Math.sin(a) * 1.32], undefined, [0, -a, 0])); }
  const knob = group(mesh(cyl(0.24, 0.27, 0.16, 36), glaze('#2b2f33'), [0, 0, 0.08], undefined, [Math.PI / 2, 0, 0]), mesh(box(0.07, 0.36, 0.07, 0.02), glaze('#f2b632'), [0, 0.04, 0.18])); stove.add(at(knob, 0, 0.27, 1.66)); g.add(stove);
  // Lửa
  const flameMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: { value: 0 }, uHeat: { value: 0 } },
    vertexShader: `uniform float uTime,uHeat; varying float vY; varying float vK; void main(){ vec3 p = position; float id = float(gl_InstanceID); vY = p.y; float f = .82 + .18*sin(uTime*13.+id*2.1) + .1*sin(uTime*29.+id*5.); float h = (.16+uHeat*.62)*f; p.y *= h; p.x += sin(uTime*9.+id+vY*4.)*.03*vY; p.xz *= .75+uHeat*.6; vK = uHeat; gl_Position = projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.); }`,
    fragmentShader: `varying float vY; varying float vK; void main(){ vec3 a = vec3(.05,.30,.95), m = vec3(.35,.72,1.), b = vec3(1.,.52,.06); vec3 c = mix(a, m, smoothstep(.0,.45,vY)); c = mix(c, b, smoothstep(.4,.8,vY)*smoothstep(.2,.7,vK)); float o = (1.-smoothstep(.55,1.,vY))*smoothstep(0.,.05,vK); gl_FragColor = vec4(c, o*.82);
      #include <colorspace_fragment>
 }`,
  });
  const flames = scatter(geo('flame', () => { const c = new THREE.ConeGeometry(0.1, 1, 10, 6, true); c.translate(0, 0.5, 0); return c; }), flameMat, 34, (i, o) => { const a = (i / 34) * TAU; o.position.set(Math.cos(a) * 0.84, 0.56, Math.sin(a) * 0.84); o.rotation.set(Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8); }); flames.castShadow = flames.receiveShadow = false; flames.frustumCulled = false; stove.add(flames);
  // Ánh sáng
  const sun = new THREE.DirectionalLight('#ffe3b0', 2.3); sun.position.set(5, 9, 5); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 24 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.025; sun.shadow.radius = 5; g.add(sun, sun.target);
  const fill = new THREE.HemisphereLight('#e2f6ff', '#c98f5a', 0.55); g.add(fill);
  const glow = new THREE.PointLight('#ff7a2a', 0, 5, 1.6); glow.position.set(0, 0.5, 1.3); g.add(glow);
  return { g, stove, knob, flames, flameMat, leaf, sun, fill, glow };
}

// ---- Dụng cụ cầm tay ----
export function ladle(): THREE.Group { const m = metal('#d5dadd', 0.25); return group(mesh(lathe('ladle', [[0, 0], [0.2, 0.04], [0.28, 0.16], [0.29, 0.2], [0.26, 0.2], [0.18, 0.07], [0, 0.03]]), mat('#d5dadd', { metal: 0.92, rough: 0.25, side: THREE.DoubleSide })), mesh(tube('ladleh', [[0, 0.18, 0.27], [0, 0.42, 0.42], [0, 1.0, 0.75], [0, 1.65, 1.12]], 0.03, 20), m), mesh(tube('ladleg', [[0, 1.3, 0.92], [0, 1.65, 1.12], [0, 1.85, 1.24]], 0.055, 10), mat('#8a4f27', { rough: 0.5, coat: 0.4 }))); }
export function spatula(): THREE.Group { const w = mat('#b9763f', { rough: 0.6 }); return group(mesh(box(0.34, 0.035, 0.52, 0.015), w, [0, 0.04, 0.0]), mesh(tube('spath', [[0, 0.05, 0.24], [0, 0.3, 0.6], [0, 1.1, 1.2], [0, 1.6, 1.55]], 0.04, 16), w)); }
export function knife(): THREE.Group { return group(mesh(geo('blade', () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(1.15, 0); s.quadraticCurveTo(1.25, 0.2, 1.16, 0.44); s.lineTo(0, 0.44); s.lineTo(0, 0); return new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }); }), metal('#e2e6e9', 0.18)), mesh(geo('kh', () => new THREE.CapsuleGeometry(0.075, 0.55, 8, 16)), mat('#6b3a1e', { rough: 0.5, coat: 0.4 }), [-0.36, 0.34, 0.012], undefined, [0, 0, Math.PI / 2])); }
export function whisk(): THREE.Group { const m = metal('#e2e6e9', 0.2), g = group(); for (let i = 0; i < 5; i++) { const w = mesh(tube('whisk', [[0, 0.75, 0], [0.17, 0.45, 0], [0.2, 0.16, 0], [0, 0, 0], [-0.2, 0.16, 0], [-0.17, 0.45, 0], [0, 0.75, 0]], 0.011, 40), m); w.rotation.y = (i * Math.PI) / 5; g.add(w); } g.add(mesh(cyl(0.05, 0.045, 0.9, 16), mat('#d8432b', { rough: 0.4, coat: 0.5 }), [0, 1.15, 0])); return g; }
export { glass, sphere };
