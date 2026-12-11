// 11 món đã hoàn thành, dùng ở thực đơn, ảnh nhỏ và bảng điểm. Bán kính khoảng 1,4.
import * as THREE from 'three';
import { at, box, cyl, geo, glass, group, liquid, mat, mesh, noiseBump, rng, scatter, sphere, TAU, tex, wet, glaze } from './kit.ts';
import { anise, bellyMats, chili, citrusHalf, crepe, egg, fishSteak, foamCap, garlic, herbs, leaf, makeProp, noodles, phin, porkCube, ring, shrimp, slice, sprouts, marble } from './props.ts';
import { chopsticks, makeVessel, spoon } from './vessels.ts';

const put = (g: THREE.Object3D, o: THREE.Object3D, x: number, y: number, z: number, ry = 0, s = 1, rx = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); o.scale.multiplyScalar(s); g.add(o); return o; };
const pool = (g: THREE.Object3D, c: string, r: number, y: number, o = {}) => { const l = liquid(c, r, o); l.position.y = y; g.add(l); return l; };
const chiliRings = (g: THREE.Object3D, n: number, R: number, y: number, seed = 2, c = '#d7261e') => { const r = rng(seed); for (let i = 0; i < n; i++) put(g, ring(c, 0.055 + r() * 0.02, 0.03, 0.45), (r() - 0.5) * 2 * R, y + r() * 0.02, (r() - 0.5) * 2 * R, r() * 3, 1, (r() - 0.5) * 0.6); };
const scallion = (g: THREE.Object3D, n: number, R: number, y: number, seed = 3) => { const r = rng(seed); for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R; put(g, ring(i % 4 ? '#4f9d3a' : '#d7eeb0', 0.045 + r() * 0.015, 0.045, 0.5), Math.cos(a) * d, y + r() * 0.03, Math.sin(a) * d, r() * 3, 1, (r() - 0.5) * 1.4); } };

const HERO: Record<string, () => THREE.Group> = {
  'pho-bo'() {
    const v = makeVessel('soup'), g = v.g; pool(g, '#b9782a', 1.08, 0.62, { opacity: 0.93 });
    put(g, noodles('phoh', '#fffaf0', 0.036, 40, 0.8, 0.6), 0.02, 0.54, 0.04, 0, 1.14);
    const tai = wet('#ffffff', { map: marble('tai', '#d8424a', '#ffd9cf', 22), side: THREE.DoubleSide }), nam = wet('#ffffff', { map: marble('namc', '#8a5a42', '#e2c19d', 34) });
    for (let i = 0; i < 5; i++) put(g, slice('bt', 0.28, 0.19, tai, 0.035, 0.018), -0.42 + i * 0.17, 0.74 + i * 0.012, 0.28 - i * 0.07, 0.5 + i * 0.22, 1.12, 0.12);
    for (let i = 0; i < 4; i++) put(g, slice('nt', 0.26, 0.15, nam, 0.02, 0.04), 0.1 + i * 0.16, 0.74 + i * 0.014, -0.42 + i * 0.1, -0.4 + i * 0.14, 1.12, 0.1);
    const r = rng(6); for (let i = 0; i < 7; i++) put(g, ring('#fbf6ea', 0.15 + r() * 0.07, 0.018, 0.87), (r() - 0.5) * 0.9, 0.8 + r() * 0.03, (r() - 0.5) * 0.9, 0, 1, (r() - 0.5) * 0.7, (r() - 0.5) * 0.7);
    scallion(g, 34, 0.86, 0.75); put(g, herbs('ngo', '#3f9130', 5), -0.1, 0.76, -0.12, 0, 0.7); chiliRings(g, 5, 0.5, 0.8);
    put(g, chopsticks(), 1.55, 0.02, 0.1, 0.18); put(g, citrusHalf(0.2, '#c9e27a', '#86bd3c', [0, 0, 0]), -1.45, 0, 0.75, 0.5); put(g, anise(0.17), -1.5, 0.04, 0.22);
    return g;
  },
  'banh-xeo'() {
    const v = makeVessel('plate'), g = v.g;
    for (let i = 0; i < 6; i++) put(g, makeProp('Rau sống').children[i]!.clone(), -0.75 + i * 0.1, 0.16, -0.62 + (i % 2) * 0.14, i, 1.5, 0.3);
    const c = crepe(true); put(g, c, 0, 0.12, 0.42, -0.06, 1.28);
    put(g, sprouts(46, 0.7), 0.05, 0.2, 0.5, 0, 1.1); for (let i = 0; i < 5; i++) put(g, shrimp('#f0713c', 0.58), -0.72 + i * 0.36, 0.2 + (i % 2) * 0.05, 0.56 + Math.sin(i) * 0.06, i * 1.2, 1);
    for (let i = 0; i < 4; i++) put(g, porkCube('done', 0.17), -0.5 + i * 0.34, 0.2, 0.68, i, 1);
    const d = makeVessel('dip').g; pool(d, '#d9a04a', 0.78, 0.42, { opacity: 0.9 }); chiliRings(d, 5, 0.4, 0.44); put(g, d, 1.28, 0.0, 0.82, 0, 0.52);
    return g;
  },
  'bun-cha'() {
    const g = group(), b = makeVessel('soup').g; pool(b, '#c98a45', 1.02, 0.56, { opacity: 0.88 }); const r = rng(8);
    const char = wet('#8a4420', { bump: noiseBump(), bumpScale: 2.4, coat: 0.9, rough: 0.3 }), patty = () => group(mesh(makeProp('Chả viên').children[0] instanceof THREE.Mesh ? (makeProp('Chả viên').children[0] as THREE.Mesh).geometry : sphere(), char, [0, 0.1, 0], [0.3, 0.12, 0.3]), ...[-0.1, 0.02, 0.14].map((z) => mesh(box(0.42, 0.012, 0.035, 0.005), mat('#24100a'), [0, 0.222, z])));
    for (let i = 0; i < 5; i++) put(b, patty(), Math.cos(i * 1.256) * 0.5, 0.5 + r() * 0.04, Math.sin(i * 1.256) * 0.5, r() * 3, 1, (r() - 0.5) * 0.4);
    const ras = (makeProp('Thịt ba chỉ lát').children[0] as THREE.Mesh).geometry; for (let i = 0; i < 4; i++) put(b, mesh(ras, wet('#ffffff', { map: tex('grilled', 128, 128, (c, w, h) => { [['#8a3d16', 0], ['#e0a866', 0.16], ['#7a3214', 0.4], ['#d99a58', 0.6], ['#6b2a10', 0.76]].forEach(([k, f]) => { c.fillStyle = k as string; c.fillRect(0, (f as number) * h, w, h); }); c.fillStyle = 'rgba(25,10,5,.7)'; for (let x = 10; x < w; x += 36) c.fillRect(x, 0, 9, h); }), coat: 0.9 })), -0.15 + i * 0.13, 0.66 + i * 0.03, -0.16 + i * 0.12, 0.7 + i * 0.2, 0.9);
    const carrot = wet('#ee7b1a'), kohl = wet('#e9f2cf'); for (let i = 0; i < 9; i++) put(b, mesh(cyl(0.12, 0.12, 0.02, i % 2 ? 6 : 20), i % 2 ? carrot : kohl), (r() - 0.5) * 1.3, 0.6 + r() * 0.06, (r() - 0.5) * 1.3, 0, 1, r() - 0.5, r() - 0.5);
    chiliRings(b, 7, 0.7, 0.62, 5); put(g, b, -0.5, 0, 0.16, 0, 0.92);
    const p = makeVessel('plate').g; put(p, noodles('bunh', '#ffffff', 0.021, 64, 0.66), 0, 0.08, 0, 0, 1.15); put(p, makeProp('Rau sống'), -0.45, 0.1, -0.62, 0, 0.85); put(p, herbs('ngoom', '#5fae3a', 6), 0.5, 0.15, -0.56, 0, 1);
    put(g, p, 0.98, 0, -0.55, 0.5, 0.74); put(g, chopsticks(), 1.22, 0.0, 0.95, 1.3, 0.8);
    return g;
  },
  'thit-kho-trung'() {
    const v = makeVessel('clay'), g = v.g; pool(g, '#7a3110', 0.92, 0.44, { opacity: 0.95 });
    ([[0.4, 0.24, 0.3, 0.2], [-0.42, 0.24, 0.3, 0.9], [0.02, 0.24, -0.46, 1.4], [-0.48, 0.22, -0.3, 2], [0.5, 0.22, -0.28, 0.6], [0, 0.34, 0.62, 0.4]] as const).forEach(([x, y, z, r]) => put(g, group(porkCube('braised', 0.43)), x, y, z, r, 1, 0.08, 0.1));
    const e = (x: number, z: number, r: number) => put(g, group(egg('#c98a4d', 1.12)), x, 0.32, z, r); e(0.03, 0.06, 0.5); e(-0.6, 0.02, 2.2); e(0.44, 0.02, 1.2);
    put(g, chili('#d7261e', 0.7), 0.1, 0.62, -0.18, 0.5); put(g, chili('#c01b1b', 0.6), -0.2, 0.6, 0.42, 2.2); const r = rng(1); for (let i = 0; i < 26; i++) put(g, mesh(sphere(6), mat('#1f1512')), (r() - 0.5) * 1.3, 0.5 + r() * 0.1, (r() - 0.5) * 1.3, 0, 0.018);
    scallion(g, 10, 0.6, 0.58, 9); return g;
  },
  'ca-kho-to'() {
    const v = makeVessel('clay'), g = v.g; pool(g, '#5c230a', 0.92, 0.4, { opacity: 0.96 });
    put(g, fishSteak('#b5672f', '#4a2614', 1.18), -0.28, 0.32, 0.16, 0.4, 1, 0.1); put(g, fishSteak('#a95c27', '#4a2614', 1.12), 0.36, 0.36, -0.16, 2.4, 1, -0.1, 0.1); put(g, fishSteak('#b5672f', '#4a2614', 0.95), 0.28, 0.46, 0.44, 4.2, 1, 0.16);
    scallion(g, 30, 0.72, 0.62, 12); put(g, chili('#d7261e', 0.74), -0.34, 0.66, -0.32, 0.9); put(g, chili('#e0452a', 0.6), 0.12, 0.72, 0.1, 2.7);
    const r = rng(4); for (let i = 0; i < 12; i++) put(g, mesh(box(0.2, 0.018, 0.022, 0.006), wet('#e9c877')), (r() - 0.5) * 1, 0.64 + r() * 0.06, (r() - 0.5) * 1, r() * 3, 1, r() * 0.4); for (let i = 0; i < 30; i++) put(g, mesh(sphere(6), mat('#1a0f0c')), (r() - 0.5) * 1.1, 0.58 + r() * 0.1, (r() - 0.5) * 1.1, 0, 0.016);
    return g;
  },
  'canh-chua-ca'() {
    const v = makeVessel('soup'), g = v.g; pool(g, '#e08a35', 1.08, 0.6, { opacity: 0.88 });
    put(g, fishSteak('#fbeee2', '#7b878b', 0.98), -0.3, 0.46, -0.16, 0.5, 1, 0.22); put(g, fishSteak('#fbeee2', '#7b878b', 0.82), 0.26, 0.5, -0.42, 2.8, 1, -0.16);
    const wedge = geo('wedge', () => new THREE.SphereGeometry(0.24, 20, 14, 0, Math.PI * 0.55)); ([[0.46, 0.12, 0.3], [0.05, 0.5, 2], [-0.62, 0.36, 4]] as const).forEach(([x, z, r]) => put(g, mesh(wedge, glaze('#e2341f', { side: THREE.DoubleSide })), x, 0.64, z, r, 1, 0.4));
    const pine = geo('pinec', () => new THREE.CylinderGeometry(0.3, 0.3, 0.07, 10, 1, false, 0, Math.PI * 0.55)); ([[0.7, -0.14, 1], [-0.1, 0.16, 3.6], [0.3, 0.6, 5], [-0.75, -0.2, 0.4]] as const).forEach(([x, z, r]) => put(g, mesh(pine, wet('#f7c22c', { bump: noiseBump(), bumpScale: 1.5, side: THREE.DoubleSide })), x, 0.64, z, r, 1, 0.25));
    const star = geo('okras', () => { const s = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = (i / 10) * TAU, q = i % 2 ? 0.075 : 0.1; i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(q, 0); } const h = new THREE.Path(); h.absarc(0, 0, 0.04, 0, TAU, true); s.holes.push(h); const x = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false }); x.rotateX(-Math.PI / 2); return x; }); const r = rng(11); for (let i = 0; i < 12; i++) { const a = r() * TAU, d = 0.3 + r() * 0.6; put(g, mesh(star, wet(i % 3 ? '#7db344' : '#95c55a')), Math.cos(a) * d, 0.62 + r() * 0.04, Math.sin(a) * d, r() * 3, 1, (r() - 0.5) * 0.8); }
    put(g, sprouts(20, 0.55, 3), 0.1, 0.58, 0.1); put(g, herbs('ngoom', '#4f9d3a', 7), 0.02, 0.66, 0.02, 0.4, 0.95); chiliRings(g, 5, 0.6, 0.66, 21); put(g, spoon(), 1.5, 0.02, 0.6, 2.6, 1.3);
    return g;
  },
  'rau-muong-xao-toi'() {
    const v = makeVessel('plate'), g = v.g, r = rng(17); pool(g, '#7a7a24', 0.86, 0.11, { opacity: 0.75 });
    const stemG = geo('rmstem', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.42, 0, 0), new THREE.Vector3(-0.12, 0.05, 0.08), new THREE.Vector3(0.16, 0.03, -0.06), new THREE.Vector3(0.45, 0, 0.03)]), 20, 0.035, 8)); const dome = (q: number) => 0.1 + 0.42 * Math.sqrt(Math.max(0, 1 - q * q));
    g.add(scatter(stemG, wet('#6ea83a', { coat: 1, rough: 0.25 }), 60, (i, o, q) => { const a = i * 2.4, d = Math.sqrt(i / 60) * 0.86; o.position.set(Math.cos(a) * d, dome(d / 0.95) - 0.03 + q() * 0.05, Math.sin(a) * d); o.rotation.set((q() - 0.5) * 0.5, q() * TAU, (q() - 0.5) * 0.5); }, 5));
    for (let i = 0; i < 46; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.9; put(g, leaf('rmh', 0.42, 0.17, ['#2f7d22', '#3f9130', '#27691f'][i % 3]!, 0.35), Math.cos(a) * d, dome(d / 0.95) + r() * 0.05, Math.sin(a) * d, r() * TAU, 1, (r() - 0.6) * 0.5); }
    const clove = geo('gchip', () => { const s = new THREE.SphereGeometry(0.05, 10, 8); s.scale(1, 0.5, 1.4); return s; }); g.add(scatter(clove, wet('#f0b84a'), 46, (_i, o, q) => { const a = q() * TAU, d = Math.sqrt(q()) * 0.6; o.position.set(Math.cos(a) * d, dome(d / 0.95) + 0.09, Math.sin(a) * d); o.rotation.set(q(), q() * 6, q()); o.scale.setScalar(0.7 + q() * 0.6); }, 6));
    for (let i = 0; i < 7; i++) put(g, shrimp('#e8743a', 0.3), (r() - 0.5) * 0.9, 0.62, (r() - 0.5) * 0.9, r() * 6, 1, r()); chiliRings(g, 8, 0.6, 0.6, 14);
    return g;
  },
  'goi-cuon'() {
    const v = makeVessel('plate'), g = v.g; const tl = leaf('lt', 0.9, 0.6, '#8fd04f', 0.2); put(g, tl, 0.2, 0.12, 0.6, 0.4, 1.2); put(g, leaf('lt', 0.9, 0.6, '#b4e070', 0.2), -0.4, 0.12, 0.5, -0.6, 1.2);
    const skin = mat('#fff9ee', { rough: 0.12, coat: 1, opacity: 0.46 }), body = geo('rollb', () => new THREE.CapsuleGeometry(0.22, 0.86, 10, 30)), inner = geo('rolli', () => new THREE.CapsuleGeometry(0.17, 0.84, 8, 20));
    const roll = (s: number) => { const q = group(); q.add(mesh(inner, mat('#ffffff', { map: tex('rollin', 256, 256, (c, w, h, r) => { c.fillStyle = '#fbfaf2'; c.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { c.strokeStyle = ['#79b84a', '#4f9d3a', '#ffffff', '#f3efdf', '#e7f3cf'][i % 5]!; c.lineWidth = 3 + r() * 9; c.globalAlpha = 0.75; c.beginPath(); const x = r() * w; c.moveTo(x, 0); c.bezierCurveTo(x + r() * 40 - 20, h / 3, x + r() * 40 - 20, h * 0.66, x, h); c.stroke(); } }), rough: 0.6 }), [0, 0.22, 0], undefined, [0, 0, Math.PI / 2])); for (let i = 0; i < 3; i++) put(q, shrimp('#f36a35', 0.46), -0.34 + i * 0.34, 0.3, 0.03, 0.4 + i * 0.2, 1); const l = leaf('gr', 0.5, 0.08, '#2f8a3b', 0.1); put(q, l, 0.5, 0.36, -0.06, Math.PI / 2 + 0.1); q.add(mesh(body, skin, [0, 0.22, 0], undefined, [0, 0, Math.PI / 2])); (q.children.at(-1) as THREE.Mesh).castShadow = false; q.rotation.y = s; return q; };
    put(g, roll(0), -0.22, 0.1, -0.36, 0.2, 1.1); put(g, roll(0), -0.2, 0.1, 0.16, 0.16, 1.1); put(g, roll(0), -0.16, 0.1, 0.66, 0.1, 1.1); put(g, roll(0), -0.2, 0.46, -0.08, 0.24, 1.1);
    const d = makeVessel('dip').g; pool(d, '#4a1f10', 0.8, 0.46); const r = rng(2); for (let i = 0; i < 24; i++) put(d, mesh(box(0.07, 0.05, 0.06, 0.015), mat('#d9a25a')), (r() - 0.5) * 0.7, 0.48, (r() - 0.5) * 0.7, r() * 3); chiliRings(d, 4, 0.35, 0.5); put(g, d, 1.18, 0.02, 0.5, 0, 0.56);
    return g;
  },
  'nuoc-mam-cham'() {
    const g = group(), d = makeVessel('dip').g; pool(d, '#dda24a', 0.86, 0.5, { opacity: 0.86 }); chiliRings(d, 15, 0.52, 0.51, 5); chiliRings(d, 5, 0.5, 0.51, 15, '#f0912a');
    const r = rng(6); for (let i = 0; i < 30; i++) put(d, mesh(box(0.05, 0.03, 0.05, 0.012), wet('#fff6df')), (r() - 0.5) * 1.1, 0.51, (r() - 0.5) * 1.1, r() * 3); const jul = wet('#f08a24'); for (let i = 0; i < 14; i++) put(d, mesh(box(0.28, 0.025, 0.03, 0.008), jul), (r() - 0.5) * 0.9, 0.52 + r() * 0.02, (r() - 0.5) * 0.9, r() * 3);
    put(g, d, 0, 0, 0, 0, 1.22); put(g, citrusHalf(0.27, '#c9e27a', '#86bd3c', [0, 0, 0]), -1.2, 0, 0.72, 0.5, 1, 0.3); put(g, makeProp('Chanh').children[0]!.clone(), -1.36, 0.24, 0.12, 0.8, 1.1); put(g, garlic(0.26), 1.26, 0, 0.56, 0.4); put(g, chili('#d7261e', 1), 1.12, 0, 1.05, 0.5); put(g, chili('#e0452a', 0.9), 0.86, 0, 1.24, 0.1);
    return g;
  },
  'ca-phe-sua-da'() {
    const g = group(), v = makeVessel('glass').g;
    const layers = tex('cfl', 8, 256, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#2c1309'); q.addColorStop(0.45, '#5a2d14'); q.addColorStop(0.72, '#a8703f'); q.addColorStop(0.86, '#efd6a6'); q.addColorStop(1, '#f7e8c6'); c.fillStyle = q; c.fillRect(0, 0, w, h); });
    v.add(mesh(cyl(0.565, 0.5, 1.08, 48), mat('#ffffff', { map: layers, rough: 0.12, coat: 1 }), [0, 0.64, 0])); const r = rng(7); for (let i = 0; i < 6; i++) put(v, mesh(box(0.34, 0.32, 0.34, 0.07, 4), mat('#e9f7fc', { rough: 0.06, coat: 1, opacity: 0.55 })), (r() - 0.5) * 0.5, 1.2 + r() * 0.14, (r() - 0.5) * 0.5, r() * 3, 0.9, r(), r());
    put(g, v, -0.28, 0, 0, 0, 1.12); put(g, phin(), 0.98, 0, 0.36, 0.5, 1.05); put(g, mesh(cyl(0.02, 0.02, 1.5, 10), glass('#ffffff', 0.5)), -0.08, 1.1, -0.1, 0, 1, 0, -0.16);
    const bean = geo('bean', () => { const b = new THREE.SphereGeometry(0.085, 14, 10); b.scale(1, 0.62, 1.4); return b; }); g.add(scatter(bean, mat('#3d2012', { rough: 0.4, coat: 0.4 }), 13, (i, o, q) => { o.position.set(0.5 + q() * 1.0 - 0.2, 0.05, 0.9 + q() * 0.45); o.rotation.set(0, q() * 6, 0.2); if (i > 8) o.position.set(-1.0 - q() * 0.35, 0.05, 0.5 + q() * 0.6); }, 4));
    return g;
  },
  'ca-phe-trung'() {
    const g = group(), b = makeVessel('soup').g; pool(b, '#cfeaf0', 1.08, 0.5, { opacity: 0.5 }); 
    const cup = makeVessel('cup').g; for (const x of [...cup.children].slice(-2)) x.removeFromParent();
    pool(cup, '#2a130a', 0.555, 0.66); put(cup, foamCap(0.56), 0, 0.66, 0, 0, 1); const cr = rng(5); for (let i = 0; i < 60; i++) { const a = cr() * TAU, d = Math.pow(cr(), 1.6) * 0.34; put(cup, mesh(sphere(6), mat('#6b3a1e')), Math.cos(a) * d, 0.79 - d * 0.02, Math.sin(a) * d, 0, 0.006 + cr() * 0.007); }
    put(g, b, 0, 0, 0, 0, 0.92); put(g, cup, 0, 0.24, 0, 0.5, 1.18); put(g, spoon('#d9dde0'), 1.42, 0.02, 0.5, 2.7, 1.05); put(g, group(egg('#e2b184', 1.25)), -1.34, 0, 0.66, 0.4);
    return g;
  },
};
export function makeHero(id: string): THREE.Group { const f = HERO[id]; if (!f) throw new Error(`Thiếu hình món ${id}`); return group(f()); }
export { at, bellyMats };
