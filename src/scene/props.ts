// Nguyên liệu 3D. Mỗi hàm trả về một nhóm cao khoảng 0,3-1,3, rộng khoảng 1, đáy ở y = 0.
import * as THREE from 'three';
import { at, bend, blob, box, cyl, geo, glass, glaze, group, hash, label, lathe, latheSharp, mat, mesh, metal, mound, noiseBump, rng, scatter, slab, speckle, sphere, TAU, tex, torus, tube, V, wet } from './kit.ts';

type B = () => THREE.Group;
const GREEN = '#4f9d3a', DARKGREEN = '#2c6e2a', LEAF = '#69b845';

// ---- Đồ đựng nhỏ ----
function bottle(text: string, liquidC: string, bg: string, ink: string, cap = '#c62828', tall = 1): THREE.Group {
  const pts: [number, number][] = [[0, 0.02], [0.24, 0], [0.28, 0.05], [0.28, 0.72 * tall], [0.24, 0.84 * tall], [0.1, 0.98 * tall], [0.085, 1.16 * tall], [0.1, 1.19 * tall]];
  return group(
    mesh(lathe(`bt${tall}`, pts), glaze(liquidC, { rough: 0.12 })),
    mesh(cyl(0.306, 0.306, 0.44 * tall, 40, true), mat('#ffffff', { map: label(text, bg, ink, cap, 4.3 / tall), rough: 0.5 }), [0, 0.4 * tall, 0], undefined, [0, Math.PI / 2, 0]),
    mesh(cyl(0.115, 0.115, 0.16, 24), glaze(cap), [0, 1.22 * tall, 0]),
  );
}
const can = (text: string, bg: string, ink: string, accent: string) => group(
  mesh(cyl(0.34, 0.34, 0.66, 48), mat('#ffffff', { map: label(text, bg, ink, accent, 3.2), rough: 0.35, coat: 0.5 }), [0, 0.35, 0], undefined, [0, Math.PI / 2, 0]),
  mesh(torus(0.33, 0.022), metal(), [0, 0.68, 0], undefined, [Math.PI / 2, 0, 0]), mesh(torus(0.33, 0.022), metal(), [0, 0.025, 0], undefined, [Math.PI / 2, 0, 0]),
  mesh(cyl(0.32, 0.32, 0.02, 40), metal('#e6e9ec'), [0, 0.675, 0]),
);
const jar = (text: string, inside: string, bg: string, ink: string, lid: string) => group(
  mesh(lathe('jar', [[0, 0.02], [0.3, 0], [0.34, 0.06], [0.34, 0.5], [0.28, 0.62], [0.27, 0.66]]), glaze(inside, { rough: 0.18 })),
  mesh(cyl(0.372, 0.372, 0.34, 40, true), mat('#ffffff', { map: label(text, bg, ink, lid, 6.6), rough: 0.5 }), [0, 0.28, 0], undefined, [0, Math.PI / 2, 0]),
  mesh(cyl(0.3, 0.3, 0.13, 40), glaze(lid), [0, 0.71, 0]),
);
/** Chén men trắng viền xanh, đồ quen trong bếp Việt. */
export const enamelDish = (r = 0.46, rim = '#1f4fa8') => group(
  mesh(lathe(`dish${r}`, [[0, 0.03], [r * 0.5, 0.02], [r * 0.62, 0.05], [r * 0.9, 0.2], [r, 0.26], [r * 0.97, 0.275], [r * 0.86, 0.215], [r * 0.58, 0.085], [0, 0.07]]), glaze('#fdfdf8', { side: THREE.DoubleSide })),
  mesh(torus(r * 0.985, 0.018), glaze(rim), [0, 0.27, 0], undefined, [Math.PI / 2, 0, 0]),
);
const powder = (key: string, c: string, dots: [string, number, number][] = [], rough = 0.03, h = 0.5) => group(enamelDish(), mesh(mound(key, rough), mat('#ffffff', { map: speckle(key, c, dots, 128), rough: 0.95 }), [0, 0.11, 0], [0.37, h, 0.37]));
const pouch = (text: string, c: string, ink: string) => group(
  mesh(geo('pouch', () => { const g = box(0.66, 0.86, 0.34, 0.12, 6).clone(), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 0.43, k = y > 0.2 ? 1 - (y - 0.2) * 0.72 : 1; p.setZ(i, p.getZ(i) * k * (1 + 0.12 * Math.cos(p.getX(i) * 5))); } g.computeVertexNormals(); return g; }), mat(c, { rough: 0.85, bump: noiseBump(), bumpScale: 0.6 }), [0, 0.44, 0]),
  mesh(box(0.67, 0.07, 0.06, 0.02), mat(ink), [0, 0.84, 0]),
  mesh(geo('plabel', () => new THREE.PlaneGeometry(0.52, 0.36)), mat('#ffffff', { map: tex(`pl-${text}`, 256, 176, (g, w, h) => { g.fillStyle = '#fffdf4'; g.fillRect(0, 0, w, h); g.strokeStyle = ink; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '56px "Dela Gothic One", sans-serif'; text.split('\n').forEach((t, i, a) => g.fillText(t, w / 2, h / 2 + (i - (a.length - 1) / 2) * 60 + 4)); }) }), [0, 0.4, 0.195]),
);

// ---- Rau củ ----
const leaf = (key: string, l: number, w: number, c: string, curl = 0.25) => mesh(bend(slab(`leaf${key}${l}${w}`, [[0, 0], [w * 0.5, l * 0.3], [w * 0.42, l * 0.7], [0, l], [-w * 0.42, l * 0.7], [-w * 0.5, l * 0.3], [0, 0]], 0.006, 0.004), `leaf${key}${l}${w}${curl}`, (v) => { const z = -v.z; v.y += Math.sin((z / l) * Math.PI) * curl * l - Math.abs(v.x) * 0.35; }), wet(c, { side: THREE.DoubleSide, sheen: '#d7ff9a' }));
function greens(key: string, stems: number, c: string, stemC: string, len = 1.1, leafW = 0.2, leafL = 0.42): THREE.Group {
  const g = group(), r = rng(hash(key));
  for (let i = 0; i < stems; i++) {
    const x = (i / (stems - 1) - 0.5) * 0.44, y = 0.07 + r() * 0.16, b = (r() - 0.5) * 0.3, s = group();
    s.add(mesh(tube(`${key}${i}`, [[x * 0.5, y, 0.55], [x * 0.7, y + 0.03, 0.1], [x + b * 0.3, y + 0.04, -0.3], [x * 1.5 + b, y, -len + 0.55]], 0.026 + r() * 0.012, 20), wet(stemC)));
    for (let k = 0; k < 4; k++) { const t = -0.05 - k * 0.17 - r() * 0.06, l = leaf(key, leafL * (0.8 + r() * 0.5), leafW * (0.8 + r() * 0.4), r() > 0.45 ? c : new THREE.Color(c).offsetHSL(0.01, 0, 0.06).getStyle(), 0.2); l.position.set(x + b * 0.3, y + 0.05 + r() * 0.06, t); l.rotation.set(0.1 + r() * 0.25, (r() - 0.5) * 2.6, (r() - 0.5) * 0.7); s.add(l); }
    g.add(s);
  }
  g.scale.setScalar(0.92); return group(g);
}
const tie = (c = '#d94f3d') => mesh(torus(0.27, 0.035), mat(c), [0, 0.15, 0.24], [1, 0.55, 1]);
function bulb(key: string, c: string, r: number, root = '#d8c7a0', stripes = '#b98f5a'): THREE.Group {
  return group(mesh(lathe(`bulb${key}`, [[0, 0.02], [r * 0.5, 0.01], [r * 0.98, r * 0.55], [r * 0.92, r * 1.15], [r * 0.4, r * 1.6], [r * 0.13, r * 1.95], [r * 0.1, r * 2.3], [0, r * 2.35]]), glaze('#ffffff', { rough: 0.35, coat: 0.5, map: tex(`bulb${key}`, 256, 128, (g, w, h, rr) => { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { g.globalAlpha = 0.12 + rr() * 0.3; g.strokeStyle = stripes; g.lineWidth = 1 + rr() * 2; const x = rr() * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } }) })), mesh(cyl(r * 0.14, r * 0.2, 0.04, 12), mat(root), [0, 0.02, 0]));
}
const chili = (c = '#d7261e', s = 1) => { const g = group(mesh(geo('chili', () => { const cv = new THREE.CatmullRomCurve3([V(-0.42, 0.06, 0), V(-0.15, 0.1, 0.08), V(0.15, 0.1, 0.05), V(0.42, 0.06, -0.1)]), t = new THREE.TubeGeometry(cv, 40, 0.075, 12), p = t.attributes.position as THREE.BufferAttribute; const q = cv.getPoints(40); for (let i = 0; i < p.count; i++) { const k = Math.floor(i / 13), f = Math.pow(Math.sin(Math.min(1, (1 - k / 40) * 1.25 + 0.02) * Math.PI * 0.5), 0.8), c2 = q[k]!; p.setXYZ(i, c2.x + (p.getX(i) - c2.x) * f, c2.y + (p.getY(i) - c2.y) * f, c2.z + (p.getZ(i) - c2.z) * f); } t.computeVertexNormals(); return t; }), glaze(c)), mesh(tube('chilistem', [[-0.4, 0.06, 0], [-0.5, 0.1, -0.02], [-0.58, 0.16, -0.02]], 0.022, 10), mat(DARKGREEN))); g.scale.setScalar(s); return g; };
const ring = (c: string, r: number, h = 0.03, hole = 0.5) => mesh(latheSharp(`ring${r}${h}${hole}`, [[r * hole, 0], [r, 0], [r, h], [r * hole, h], [r * hole, 0]], 24), wet(c, { side: THREE.DoubleSide }));

// ---- Thịt cá ----
const marble = (key: string, meat: string, fat: string, n = 26) => tex(`mb${key}`, 256, 256, (g, w, h, r) => {
  g.fillStyle = meat; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { g.strokeStyle = fat; g.globalAlpha = 0.25 + r() * 0.5; g.lineWidth = 1 + r() * 5; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 70; y += (r() - 0.5) * 50; g.lineTo(x, y); } g.stroke(); }
});
/** Vân ba chỉ: da, mỡ, nạc xen kẽ theo chiều cao. */
const belly = (key: string, skin: string, fat: string, lean: string) => tex(`by${key}`, 128, 256, (g, w, h, r) => {
  const bands: [string, number][] = [[skin, 0.07], [fat, 0.2], [lean, 0.2], [fat, 0.12], [lean, 0.26], [fat, 0.06], [lean, 0.1]]; let y = 0;
  for (const [c, f] of bands) { g.fillStyle = c; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x * 0.09 + y) * 3); g.lineTo(w, h); g.lineTo(0, h); g.fill(); y += f * h; }
  for (let i = 0; i < 60; i++) { g.globalAlpha = 0.14; g.fillStyle = r() > 0.5 ? '#fff' : '#7a1e12'; g.fillRect(r() * w, r() * h, 2 + r() * 14, 1 + r() * 2); }
});
const bellyMats = (k: 'raw' | 'done' | 'braised') => wet('#ffffff', { map: k === 'raw' ? belly('raw', '#f3d3b8', '#fff3e4', '#d9604f') : k === 'done' ? belly('done', '#ecd3ad', '#fff6e6', '#c9a48c') : belly('brz', '#8c3d14', '#dba15c', '#7d3416'), coat: k === 'braised' ? 1 : 0.4, rough: k === 'braised' ? 0.22 : 0.45 });
export const porkCube = (k: 'raw' | 'done' | 'braised', s = 0.4) => mesh(box(s, s * 0.95, s, s * 0.16, 5), bellyMats(k), [0, s * 0.48, 0]);
const slice = (key: string, w: number, d: number, m: THREE.Material, wave = 0.05, th = 0.035) => mesh(bend(slab(`slice${key}`, [[-w, -d * 0.6], [-w * 0.5, -d], [w * 0.4, -d * 0.92], [w, -d * 0.4], [w * 0.92, d * 0.5], [w * 0.3, d], [-w * 0.6, d * 0.85], [-w, d * 0.2], [-w, -d * 0.6]], th, 0.012), `slice${key}${wave}`, (v) => { v.y += Math.sin(v.x * 6) * wave + Math.cos(v.z * 7) * wave * 0.7; }), m);
function shrimp(c: string, s = 1): THREE.Group {
  const body = geo('shrimpb', () => {
    const N = 44, M = 14, cv = new THREE.CatmullRomCurve3([V(0.3, 0.13, -0.2), V(0.1, 0.14, -0.3), V(-0.18, 0.14, -0.24), V(-0.31, 0.13, 0), V(-0.2, 0.12, 0.24), V(0.02, 0.1, 0.32), V(0.2, 0.08, 0.3)]);
    const g = new THREE.TubeGeometry(cv, N, 0.125, M), p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i <= N; i++) { const t = i / N, o = cv.getPointAt(t), k = (t < 0.12 ? 0.25 + t * 6 : 1.0 - (t - 0.12) * 0.72) * (1 + 0.07 * Math.abs(Math.sin(t * 22))); for (let j = 0; j <= M; j++) { const q = i * (M + 1) + j; p.setXYZ(q, o.x + (p.getX(q) - o.x) * k, o.y + (p.getY(q) - o.y) * k, o.z + (p.getZ(q) - o.z) * k); } }
    g.computeVertexNormals(); return g;
  });
  const stripes = tex('shrimp', 256, 32, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 1; i < 8; i++) { const q = g.createLinearGradient(i * 33 - 12, 0, i * 33 + 5, 0); q.addColorStop(0, 'rgba(190,70,40,0)'); q.addColorStop(0.8, 'rgba(190,70,40,.55)'); q.addColorStop(1, 'rgba(190,70,40,0)'); g.fillStyle = q; g.fillRect(i * 33 - 12, 0, 18, h); } });
  const g = group(mesh(body, wet(c, { map: stripes, coat: 0.8, rough: 0.3 }))), fin = wet('#e4572e');
  for (const d of [-0.5, 0, 0.5]) g.add(mesh(sphere(12), fin, [0.28 + Math.cos(d) * 0.05, 0.07, 0.28 + Math.sin(d) * 0.09], [0.11, 0.016, 0.042], [0, -d, 0]));
  for (let i = 0; i < 5; i++) { const a = 2.3 + i * 0.42; g.add(mesh(sphere(8), fin, [Math.cos(a) * 0.16, 0.05, Math.sin(a) * 0.14], [0.05, 0.012, 0.016], [0, -a, 0.4])); }
  g.scale.setScalar(s); return group(g);
}
/** Khứa cá: khoanh tròn có da, thịt và xương giữa. */
export function fishSteak(flesh = '#f7e3d6', skin = '#6f7b80', s = 1): THREE.Group {
  const o: [number, number][] = [[0, 0.34], [0.3, 0.28], [0.46, 0.05], [0.4, -0.2], [0.16, -0.34], [0.06, -0.12], [-0.06, -0.12], [-0.16, -0.34], [-0.4, -0.2], [-0.46, 0.05], [-0.3, 0.28], [0, 0.34]];
  const g = group(mesh(slab('fishskin', o, 0.2, 0.03), wet(skin, { coat: 0.8 })), mesh(slab('fishflesh', o.map(([x, y]) => [x * 0.93, y * 0.93] as [number, number]), 0.235, 0.015), wet(flesh, { bump: noiseBump(), bumpScale: 0.8 }), [0, 0.0, 0]), mesh(cyl(0.06, 0.06, 0.28, 14), mat('#fffaf0'), [0, 0.13, -0.06]), mesh(cyl(0.028, 0.028, 0.285, 10), mat('#c9a68d'), [0, 0.13, -0.06]));
  g.scale.setScalar(s); return group(g);
}
function noodles(key: string, c: string, r: number, n: number, R = 0.42, flat = 1): THREE.Group {
  const g = group(), rr = rng(hash(key)), m = wet(c, { coat: 0.35 });
  for (let i = 0; i < n; i++) {
    const pts: THREE.Vector3[] = [], a0 = rr() * TAU, rad = R * (0.35 + rr() * 0.65), y = 0.04 + (1 - rad / R) * 0.2 + rr() * 0.1, w = 0.7 + rr() * 0.8;
    for (let k = 0; k < 9; k++) { const a = a0 + k * 0.55 * w, q = rad * (0.78 + 0.28 * Math.sin(k * 1.7 + a0)); pts.push(V(Math.cos(a) * q, y + Math.sin(k * 1.3 + a0) * 0.035, Math.sin(a) * q)); }
    const t = mesh(geo(`nd${key}${i}`, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, r, 6)), m); t.scale.y = flat; g.add(t);
  }
  return g;
}
const egg = (c: string, s = 1) => mesh(geo('egg', () => { const g = new THREE.SphereGeometry(1, 32, 24), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const y = p.getY(i); const k = 1 - y * 0.13; p.setXYZ(i, p.getX(i) * k, y * 1.24, p.getZ(i) * k); } g.computeVertexNormals(); return g; }), wet(c, { rough: 0.42, coat: 0.35 }), [0, 0.2 * s, 0], 0.2 * s, [0, 0, 1.35]);

export function phin(): THREE.Group {
  const m = metal('#d9dde0', 0.22);
  return group(
    mesh(lathe('phinplate', [[0, 0], [0.48, 0], [0.5, 0.02], [0.48, 0.04], [0, 0.04]]), m),
    mesh(latheSharp('phincup', [[0.29, 0.04], [0.3, 0.5], [0.33, 0.52], [0.33, 0.54], [0.28, 0.54], [0.265, 0.08], [0, 0.08]]), metal('#d9dde0', 0.22)),
    mesh(lathe('phinlid', [[0.32, 0.54], [0.335, 0.545], [0.32, 0.575], [0.2, 0.595], [0, 0.6]]), m), mesh(sphere(16), m, [0, 0.63, 0], 0.04),
    mesh(torus(0.1, 0.018), m, [0.36, 0.3, 0], [1, 1.2, 1]),
  );
}
const ice = (key: string) => { const r = rng(hash(key)), g = group(); for (let i = 0; i < 4; i++) g.add(mesh(box(0.3, 0.28, 0.3, 0.06, 4), mat('#dff3fb', { rough: 0.08, coat: 1, opacity: 0.5 }), [(i % 2) * 0.34 - 0.17 + r() * 0.06, 0.14 + (i > 2 ? 0.26 : 0), Math.floor(i / 2) * 0.32 - 0.16], undefined, [r() * 0.3, r() * 2, r() * 0.3])); return g; };

const cartonFace = () => tex('carton', 256, 400, (g, w, h) => { g.fillStyle = '#f5fbff'; g.fillRect(0, 0, w, h); g.fillStyle = '#69b845'; g.fillRect(0, h * 0.74, w, h * 0.26); g.fillStyle = '#2b7cc9'; g.beginPath(); g.ellipse(w / 2, h * 0.76, w * 0.75, h * 0.1, 0, 0, TAU); g.fill(); g.textAlign = 'center'; g.font = '76px "Dela Gothic One", sans-serif'; g.fillText('SỮA', w / 2, h * 0.3); g.fillText('TƯƠI', w / 2, h * 0.52); });
const PROPS: Record<string, B> = {
  'Nước mắm': () => bottle('NƯỚC\nMẮM', '#8f3a0d', '#f6c12c', '#7c1d0f', '#c62828'),
  'Dầu ăn': () => bottle('DẦU ĂN', '#f2c230', '#fff6d0', '#946200', '#e08a00', 1.06),
  'Dầu hào': () => bottle('DẦU\nHÀO', '#2b140b', '#c9252b', '#ffe9a8', '#1d1d1d', 0.96),
  Giấm: () => bottle('GIẤM\nGẠO', '#f3edc9', '#ffffff', '#2f6b3c', '#2f8f4e', 0.98),
  Vodka: () => bottle('VODKA', '#dfeef5', '#16325c', '#ffffff', '#b9c3cc', 1.02),
  'Si-rô vani': () => bottle('VANI', '#5a2a14', '#fff3df', '#5a2a14', '#3a1d10', 0.82),
  'Tương hoisin': () => jar('TƯƠNG\nHOISIN', '#3c170c', '#b3261e', '#ffe9b8', '#f2b632'),
  'Bơ đậu phộng': () => jar('ĐẬU\nPHỘNG', '#b97a36', '#fff0d2', '#8a4b12', '#c8372d'),
  'Cà phê hòa tan': () => jar('HÒA\nTAN', '#4a2614', '#d9c5a3', '#4a2614', '#6b3a1e'),
  'Sữa đặc': () => can('SỮA\nĐẶC', '#1f4fa8', '#ffffff', '#f6c12c'),
  'Nước cốt dừa': () => can('CỐT\nDỪA', '#ffffff', '#23703a', '#2f8f4e'),
  'Sữa tươi': () => group(mesh(box(0.5, 0.78, 0.5, 0.03), mat('#ffffff', { map: cartonFace(), rough: 0.4 }), [0, 0.39, 0]), mesh(geo('roof', () => { const g = new THREE.CylinderGeometry(0.02, 0.36, 0.26, 4, 1); g.rotateY(Math.PI / 4); return g; }), mat('#f5fbff'), [0, 0.9, 0]), mesh(box(0.5, 0.1, 0.04, 0.01), mat('#2b7cc9'), [0, 1.04, 0])),
  'Đường': () => powder('duong', '#fffdf7', [['#ffffff', 200, 1.6], ['#e8e2d0', 160, 1.2]]),
  'Muối': () => powder('muoi', '#f4f8fb', [['#ffffff', 240, 1.4], ['#cfd9e2', 120, 1.2]], 0.05, 0.4),
  'Tiêu': () => powder('tieu', '#5b4a3c', [['#1f1a16', 420, 2], ['#a5927c', 160, 1.6]], 0.05, 0.36),
  'Bột nghệ': () => powder('nghe', '#f0a416', [['#d98500', 120, 2]]),
  'Cà phê xay': () => powder('cafe', '#3d2012', [['#1f0f07', 320, 2], ['#6a3d24', 160, 1.6]], 0.06),
  'Cà phê Robusta': () => powder('robusta', '#34190e', [['#170a04', 320, 2], ['#5d3420', 160, 1.6]], 0.06),
  'Bột gạo': () => pouch('BỘT\nGẠO', '#fbf6e9', '#c62828'),
  'Bột bắp': () => pouch('BỘT\nBẮP', '#f6e08c', '#8a6400'),
  'Bột mì': () => pouch('BỘT\nMÌ', '#e7d3b1', '#5d4022'),
  'Đường phèn': () => { const g = enamelDish(), r = rng(5); for (let i = 0; i < 11; i++) g.add(mesh(geo(`ro${i % 3}`, () => new THREE.OctahedronGeometry(0.11, 0)), mat('#ffe7ae', { rough: 0.12, coat: 1, opacity: 0.82 }), [(r() - 0.5) * 0.5, 0.18 + r() * 0.14, (r() - 0.5) * 0.5], 0.8 + r() * 0.6, [r() * 3, r() * 3, r() * 3])); return g; },
  'Đường thốt nốt': () => { const g = enamelDish(), p = lathe('puck', [[0, 0], [0.17, 0], [0.19, 0.03], [0.18, 0.09], [0.12, 0.115], [0, 0.12]]); [[-0.16, 0.12, 0.02], [0.17, 0.12, 0.08], [0.01, 0.21, -0.06]].forEach((q, i) => g.add(mesh(p, mat('#b9782f', { rough: 0.8, bump: noiseBump(), bumpScale: 1 }), q as [number, number, number], undefined, [0.1 * i, i, 0.12]))); return g; },
  'Nước ấm': () => group(mesh(lathe('jug', [[0, 0.02], [0.26, 0], [0.32, 0.08], [0.33, 0.4], [0.28, 0.62], [0.31, 0.76], [0.3, 0.77], [0.265, 0.63], [0.31, 0.4], [0.3, 0.09], [0, 0.05]]), glass('#dff6ff', 0.3)), mesh(cyl(0.29, 0.3, 0.42, 40), mat('#bfe6f5', { opacity: 0.55, rough: 0.05 }), [0, 0.27, 0]), mesh(torus(0.17, 0.03, Math.PI * 1.1), glass('#dff6ff', 0.45), [0.34, 0.42, 0], [1, 1.2, 1], [0, 0, -1.7])),
  'Nước sôi': () => group(mesh(lathe('kettle', [[0, 0.02], [0.36, 0], [0.42, 0.1], [0.4, 0.36], [0.24, 0.54], [0.16, 0.57], [0, 0.58]]), metal('#d5dadd', 0.2)), mesh(tube('spout', [[-0.34, 0.2, 0], [-0.52, 0.34, 0], [-0.6, 0.52, 0]], 0.055, 16), metal('#d5dadd', 0.2)), mesh(torus(0.27, 0.03, Math.PI), mat('#22262a', { rough: 0.5 }), [0, 0.56, 0], [1, 1, 1]), mesh(sphere(14), mat('#22262a'), [0, 0.62, 0], 0.05)),
  'Nước dừa': () => group(mesh(blob('coco', 0.04, 2), glaze('#6fb443', { rough: 0.45, coat: 0.3 }), [0, 0.4, 0], [0.44, 0.44, 0.44]), mesh(cyl(0.22, 0.27, 0.1, 30), mat('#f6f1dd', { rough: 0.8 }), [0, 0.79, 0]), mesh(cyl(0.13, 0.13, 0.02, 24), wet('#e8f4f2', { rough: 0.05 }), [0, 0.842, 0]), mesh(cyl(0.022, 0.022, 0.6, 12), mat('#e34234'), [0.06, 1.02, 0], undefined, [0, 0, -0.25])),

  Chanh: () => group(mesh(blob('lime', 0.02, 3), glaze('#6cae2e', { bump: noiseBump(), bumpScale: 0.8, rough: 0.4 }), [-0.2, 0.22, -0.08], [0.25, 0.22, 0.22], [0, 0.4, 0]), citrusHalf(0.23, '#c9e27a', '#86bd3c', [0.22, 0, 0.14])),
  'Cà chua': () => { const one = () => group(mesh(lathe('tomato', [[0, 0.03], [0.14, 0.0], [0.29, 0.12], [0.3, 0.26], [0.19, 0.4], [0.06, 0.4], [0, 0.375]]), glaze('#e0301e', { rough: 0.2 })), ...[0, 1, 2, 3, 4].map((i) => { const l = leaf('tl', 0.17, 0.06, DARKGREEN, 0.3); l.position.y = 0.39; l.rotation.y = (i * TAU) / 5; return l; })); return group(at(one(), -0.24, 0, 0.06), at(one(), 0.25, 0, -0.12, 1), ); },
  Thơm: () => { const g = group(mesh(lathe('pine', [[0, 0.03], [0.22, 0], [0.33, 0.2], [0.33, 0.5], [0.22, 0.74], [0, 0.78]]), mat('#ffffff', { map: tex('pine', 256, 256, (c, w, h) => { c.fillStyle = '#e39a1c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8a5a10'; c.lineWidth = 5; for (let i = -10; i < 20; i++) { c.beginPath(); c.moveTo(i * 26, 0); c.lineTo(i * 26 + h * 0.7, h); c.moveTo(i * 26, h); c.lineTo(i * 26 + h * 0.7, 0); c.stroke(); } c.fillStyle = '#6b7a1e'; for (let y = 0; y < 14; y++) for (let x = 0; x < 11; x++) { c.beginPath(); c.arc(x * 26 + (y % 2 ? 13 : 0), y * 18.5, 4, 0, TAU); c.fill(); } }), rough: 0.6 }))); for (let i = 0; i < 16; i++) { const l = leaf('pl', 0.42 - i * 0.012, 0.09, i % 2 ? '#4d8b3a' : '#6aa84f', 0.15); l.position.y = 0.74 + i * 0.006; l.rotation.set(-1.1 - i * 0.02 + (i % 3) * 0.12, i * 2.4, 0, 'YXZ'); l.rotation.x = 0.55 + i * 0.05; g.add(l); } g.scale.setScalar(0.95); return group(g); },
  'Đậu bắp': () => { const g = group(); for (let i = 0; i < 5; i++) { const o = group(mesh(lathe('okra', [[0, 0], [0.05, 0.02], [0.085, 0.2], [0.08, 0.42], [0.04, 0.64], [0, 0.74]], 6), wet(i % 2 ? '#6fa73c' : '#83b94a', { coat: 0.2 })), mesh(cyl(0.05, 0.035, 0.07, 8), mat('#b7c98a'), [0, -0.02, 0])); o.rotation.set(Math.PI / 2, 0, 0.2 * (i - 2) , 'YXZ'); o.position.set((i - 2) * 0.16, 0.09 + (i % 2) * 0.03, -0.35); g.add(o); } return g; },
  'Giá đỗ': () => sprouts(34, 0.4),
  'Sả': () => { const g = group(); for (let i = 0; i < 4; i++) { const o = group(mesh(lathe('lemongrass', [[0, 0], [0.06, 0.02], [0.07, 0.12], [0.045, 0.5], [0.035, 1.05], [0, 1.1]]), wet(i % 2 ? '#d9e7a8' : '#c5dc8d'))); o.rotation.set(Math.PI / 2, 0, 0.08 * (i - 1.5)); o.position.set((i - 1.5) * 0.15, 0.07 + (i % 2) * 0.05, -0.55); g.add(o); } g.add(tie()); return g; },
  Gừng: () => ginger('#dcb56f'),
  'Hành tây': () => group(at(bulb('onion', '#d9953f', 0.3, '#d8c7a0', '#8f5518'), -0.16, 0, 0), at(group(mesh(sphere(30), wet('#f7f0d6'), [0, 0, 0], [0.26, 0.2, 0.26]), ...[0.22, 0.16, 0.1].map((r) => mesh(torus(r, 0.008), mat('#cfd39a'), [0, 0.02 + (0.22 - r) * 0.1, 0], undefined, [Math.PI / 2, 0, 0]))), 0.3, 0.14, 0.2)),
  'Hành tím': () => group(at(bulb('shal', '#9b3b63', 0.18, '#d8c7a0', '#5e1c3b'), -0.24, 0, 0.05), at(bulb('shal', '#9b3b63', 0.2, '#d8c7a0', '#5e1c3b'), 0.1, 0, -0.14, 1), at(bulb('shal', '#9b3b63', 0.16, '#d8c7a0', '#5e1c3b'), 0.3, 0, 0.18, 2)),
  Tỏi: () => group(at(garlic(0.27), -0.16, 0, -0.05), ...[[0.22, 0.12, 0.5], [0.3, -0.12, 2], [0.08, 0.28, 3.4]].map(([x, z, r]) => { const c = mesh(blob('clove', 0.04, 2), wet('#f8efdc'), [x!, 0.08, z!], [0.08, 0.08, 0.13], [0, r!, 0]); return c; })),
  'Ớt': () => group(at(chili('#d7261e'), 0, 0, -0.1, 0.2), at(chili('#e0452a', 0.9), 0.02, 0, 0.16, -0.35), at(chili('#c01b1b', 0.82), -0.02, 0.09, 0.03, 1.1)),
  'Cà rốt': () => { const c = (x: number, r: number) => { const o = group(mesh(lathe('carrot', [[0, 0], [0.03, 0.02], [0.11, 0.45], [0.15, 0.85], [0.12, 0.96], [0, 0.98]]), wet('#ee7b1a', { coat: 0.3 })), ...[0, 1, 2].map((i) => { const l = leaf('ct', 0.4, 0.12, GREEN, 0.1); l.position.y = 0.95; l.rotation.set(-1.35, 0, (i - 1) * 0.5); return l; })); o.rotation.set(Math.PI / 2, 0, r); o.position.set(x, 0.13, -0.45); return o; }; return group(c(-0.15, 0.1), c(0.17, -0.15)); },
  'Su hào': () => { const g = group(mesh(blob('kohl', 0.03, 2), wet('#a9cf72'), [0, 0.34, 0], [0.38, 0.33, 0.38])); for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; g.add(mesh(tube(`ks${i}`, [[Math.cos(a) * 0.2, 0.58, Math.sin(a) * 0.2], [Math.cos(a) * 0.34, 0.8, Math.sin(a) * 0.34], [Math.cos(a) * 0.44, 0.98, Math.sin(a) * 0.44]], 0.022, 10), wet('#c4dd95'))); const l = leaf('kl', 0.34, 0.24, GREEN, 0.2); l.position.set(Math.cos(a) * 0.4, 0.92, Math.sin(a) * 0.4); l.rotation.set(0.5, -a - Math.PI / 2, 0, 'YXZ'); g.add(l); } g.scale.setScalar(0.92); return group(g); },
  'Dưa leo': () => { const g = group(); [[-0.1, 0], [0.16, 0.1]].forEach(([z, r]) => { const m = mesh(geo('cuc', () => new THREE.CapsuleGeometry(0.12, 0.66, 10, 24)), wet('#4f8f35', { bump: noiseBump(), bumpScale: 1.6, coat: 0.5 }), [0, 0.12, z!], undefined, [0, r!, Math.PI / 2]); g.add(m); }); return g; },
  Me: () => { const g = group(); [[0, 0, 0.2], [0.05, 0.22, -0.2], [-0.06, -0.24, 0.5]].forEach(([x, z, r], i) => g.add(mesh(tube(`me${i}`, [[-0.4, 0.09, 0], [-0.15, 0.1, 0.09], [0.15, 0.1, 0.08], [0.42, 0.09, -0.04]], 0.085, 26), mat('#8b5a33', { rough: 0.85, bump: noiseBump(), bumpScale: 1.6 }), [x!, i === 0 ? 0.1 : 0, z!], undefined, [0, r!, 0]))); g.add(mesh(blob('mepulp', 0.1, 3), wet('#4b2413'), [0.2, 0.1, 0.34], [0.18, 0.1, 0.14])); return g; },
  'Rau muống': () => { const g = greens('rm', 9, '#3f9130', '#8fc45a', 1.15, 0.15, 0.46); g.add(tie('#e2b04a')); return g; },
  'Rau sống': () => { const g = group(); for (let i = 0; i < 9; i++) { const a = i * 2.4, l = mesh(bend(slab('lettuce', [[0, 0], [0.22, 0.14], [0.3, 0.36], [0.16, 0.56], [0, 0.6], [-0.16, 0.56], [-0.3, 0.36], [-0.22, 0.14], [0, 0]], 0.008, 0.005), 'lettuceb', (v) => { const d = Math.hypot(v.x, v.z); v.y += d * d * 0.9 + Math.sin(Math.atan2(v.x, v.z) * 13) * 0.05 * d * 1.6; }), wet(i % 3 ? '#8fd04f' : '#b4e070', { side: THREE.DoubleSide })); l.position.set(Math.cos(a) * 0.08, 0.04 + i * 0.016, Math.sin(a) * 0.08); l.rotation.set(0.15 + i * 0.04, a, 0, 'YXZ'); g.add(l); } for (let i = 0; i < 7; i++) { const a = i * 1.7 + 0.4, l = leaf('mint', 0.22, 0.15, i % 2 ? '#2f8a3b' : '#7b3f72', 0.3); l.position.set(Math.cos(a) * 0.16, 0.26, Math.sin(a) * 0.16); l.rotation.set(-0.3, a, 0, 'YXZ'); g.add(l); } return g; },
  'Ngò om': () => herbs('ngoom', '#5fae3a', 8),
  'Hành ngò': () => { const g = group(), r = rng(4); for (let i = 0; i < 16; i++) { const o = ring(i % 4 ? '#58a83a' : '#e6f2c8', 0.045 + r() * 0.02, 0.05, 0.55); o.position.set((r() - 0.5) * 0.7, 0.02 + r() * 0.06, (r() - 0.5) * 0.7); o.rotation.set(r() * 2, r() * 3, r()); g.add(o); } const h = herbs('ngo', '#4f9d3a', 4); h.scale.setScalar(0.55); g.add(h); return g; },

  'Xương bò': () => group(bone(0.42, 0), at(bone(0.34, 1), 0.1, 0.02, 0.28, 0.9)),
  'Nạm bò': () => mesh2(box(0.86, 0.34, 0.56, 0.12, 6), wet('#ffffff', { map: marble('nam', '#a83a32', '#f5d9c4', 40), bump: noiseBump(), bumpScale: 0.7 }), 0.18),
  'Nạm thái': () => { const g = group(); for (let i = 0; i < 4; i++) { const s = slice('nt', 0.26, 0.15, wet('#ffffff', { map: marble('namc', '#8a5a42', '#e2c19d', 34) }), 0.02, 0.04); s.position.set(i * 0.11 - 0.2, 0.05 + i * 0.035, i * 0.03); s.rotation.set(0.12, 0.3, 0.08); g.add(s); } return g; },
  'Bò tái': () => { const g = group(); for (let i = 0; i < 6; i++) { const s = slice('bt', 0.28, 0.19, wet('#ffffff', { map: marble('tai', '#d8424a', '#ffd9cf', 22), side: THREE.DoubleSide }), 0.035, 0.018); const a = (i * TAU) / 6; s.position.set(Math.cos(a) * 0.18, 0.05 + i * 0.022, Math.sin(a) * 0.18); s.rotation.y = -a; g.add(s); } return g; },
  'Thịt ba chỉ': () => { const g = group(); [[-0.22, 0, 0.1], [0.24, 0, 0.16], [0.0, 0, -0.26]].forEach(([x, y, z], i) => { const c = porkCube('raw', 0.42); c.position.x += x!; c.position.y += y!; c.position.z += z!; c.rotation.y = i * 0.6; g.add(c); }); return g; },
  'Thịt ba chỉ lát': () => { const g = group(); for (let i = 0; i < 3; i++) { const s = mesh(bend(box(0.86, 0.05, 0.24, 0.02, 3), 'rasher', (v) => { v.y += Math.sin(v.x * 9) * 0.035; }), wet('#ffffff', { map: tex('rasher', 128, 128, (c, w, h) => { [['#f4d8bd', 0], ['#fff1e0', 0.1], ['#d45848', 0.3], ['#fff1e0', 0.52], ['#c94a3e', 0.66], ['#f7dcc6', 0.92]].forEach(([k, f]) => { c.fillStyle = k as string; c.fillRect(0, (f as number) * h, w, h); }); }) }), [0, 0.07 + i * 0.045, (i - 1) * 0.2], undefined, [0, 0.12 * (i - 1), 0]); g.add(s); } return g; },
  'Thịt luộc': () => { const c = group(); for (let i = 0; i < 5; i++) c.add(mesh(box(0.07, 0.34, 0.44, 0.02, 3), bellyMats('done'), [i * 0.13 - 0.28, 0.17 + i * 0.004, 0], undefined, [0, 0, 0.18 + i * 0.04])); return c; },
  'Thịt băm': () => mince('#d6695c', 60),
  'Thịt xay': () => mince('#cf5f55', 80),
  'Chả viên': () => group(mesh(blob('patty', 0.05, 3), wet('#b5654a', { bump: noiseBump(), bumpScale: 2 }), [0, 0.11, 0], [0.3, 0.11, 0.3])),
  'Cá khứa': () => group(at(fishSteak(), -0.06, 0, -0.08), at(fishSteak(), 0.08, 0.25, 0.12, 0.5)),
  'Tôm': () => group(at(shrimp('#a9b0ad', 1), -0.2, 0, 0.02), at(shrimp('#a9b0ad', 0.9), 0.26, 0, 0.1, 2.2)),
  'Tôm khô': () => { const g = enamelDish(), r = rng(3); for (let i = 0; i < 14; i++) { const s = shrimp('#e8743a', 0.3 + r() * 0.1); s.position.set((r() - 0.5) * 0.5, 0.14 + r() * 0.12, (r() - 0.5) * 0.5); s.rotation.set(r(), r() * 6, r()); g.add(s); } return g; },

  'Trứng tiệt trùng': () => group(at(group(egg('#e2b184', 1.1)), -0.16, 0, -0.08), at(group(egg('#eac39b', 1.1)), 0.24, 0, 0.02, 1), at(group(egg('#dca678', 1.1)), 0, 0, 0.3, 2.2)),
  'Trứng luộc': () => group(at(group(egg('#fffaf0', 1.15)), -0.2, 0, -0.02), at(group(egg('#fffaf0', 1.15)), 0.22, 0, 0.1, 1)),
  'Lòng đỏ': () => group(mesh(sphere(30), wet('#f59a12', { coat: 1, rough: 0.12 }), [0, 0.1, 0], [0.24, 0.15, 0.24])),
  'Kem trứng': () => foamCap(0.4),
  'Bánh phở': () => noodles('pho', '#fffbf0', 0.03, 26, 0.44, 0.55),
  Bún: () => noodles('bun', '#ffffff', 0.02, 40, 0.42),
  'Bánh tráng': () => { const g = group(); for (let i = 0; i < 7; i++) g.add(mesh(cyl(0.52, 0.52, 0.012, 60), mat('#fbf6ea', { rough: 0.5, opacity: 0.92, map: weave() }), [0, 0.02 + i * 0.024, 0], undefined, [0, i, 0])); return g; },
  'Bánh tráng ướt': () => group(mesh(bend(geo('rp', () => { const g = new THREE.CircleGeometry(1, 64, 0, TAU); g.rotateX(-Math.PI / 2); return g; }), 'rpwet', (v) => { v.y = 0.0; }), mat('#fdf8ee', { rough: 0.16, coat: 1, opacity: 0.62, map: weave(), side: THREE.DoubleSide }), [0, 0.03, 0], 0.9)),
  'Vỏ bánh xèo': () => group(crepe(false)),
  Phin: phin,
  'Đá viên': () => ice('da'),
  'Hồi quế đinh hương': () => { const g = group(at(anise(0.26), -0.2, 0.06, 0.14), at(anise(0.22), 0.26, 0.06, 0.24, 0.6), at(anise(0.2), 0.06, 0.06, -0.32, 0.3)); for (const [x, z, r] of [[-0.16, -0.14, 0.5], [0.3, -0.12, -0.5]] as const) g.add(mesh(geo('cinn', () => new THREE.TorusGeometry(0.07, 0.03, 8, 20, 5)), mat('#8a4a22'), [x, 0.08, z], [1, 1, 10], [0, r + Math.PI / 2, 0])); for (let i = 0; i < 6; i++) g.add(group(mesh(cyl(0.012, 0.018, 0.13, 6), mat('#4a2614'), [0.0, 0.03, 0], undefined, [0, i * 1.3, Math.PI / 2]), mesh(sphere(8), mat('#5d3018'), [0.07 * Math.cos(i * 1.3), 0.035, -0.07 * Math.sin(i * 1.3)], 0.028)).translateX((i % 3) * 0.14 - 0.14).translateZ(0.36 + Math.floor(i / 3) * 0.1)); return g; },
};

// ---- Phần dùng lại ở món hoàn chỉnh ----
function mesh2(g: THREE.BufferGeometry, m: THREE.Material, y: number) { return group(mesh(g, m, [0, y, 0])); }
export function citrusHalf(r: number, flesh: string, skin: string, p: [number, number, number]): THREE.Group {
  const t = tex(`cit${flesh}`, 256, 256, (g, w) => { const c = w / 2; g.fillStyle = skin; g.fillRect(0, 0, w, w); g.fillStyle = '#f4f7df'; g.beginPath(); g.arc(c, c, c * 0.93, 0, TAU); g.fill(); g.fillStyle = flesh; for (let i = 0; i < 9; i++) { g.save(); g.translate(c, c); g.rotate((i * TAU) / 9); g.beginPath(); g.moveTo(0, -c * 0.08); g.arc(0, 0, c * 0.82, -Math.PI / 2 - 0.28, -Math.PI / 2 + 0.28); g.fill(); g.restore(); } });
  const g = group(mesh(geo('half', () => new THREE.SphereGeometry(1, 32, 16, 0, TAU, Math.PI / 2, Math.PI / 2)), glaze(skin), [0, r, 0], r), mesh(geo('disc', () => { const d = new THREE.CircleGeometry(1, 40); d.rotateX(-Math.PI / 2); return d; }), wet('#ffffff', { map: t }), [0, r + 0.002, 0], r));
  g.position.set(...p); g.rotation.x = 0.35; return g;
}
export function garlic(r: number): THREE.Group { return group(mesh(geo(`gar${r}`, () => { const g = lathe('garl', [[0, 0.01], [0.6, 0], [1.02, 0.5], [0.86, 1.0], [0.32, 1.35], [0.14, 1.7], [0.1, 2], [0, 2.02]], 60).clone(), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), k = y < 1.35 ? 1 + 0.07 * Math.cos(Math.atan2(z, x) * 8) : 1; p.setXYZ(i, x * k * r, y * r, z * k * r); } g.computeVertexNormals(); return g; }), wet('#f6ecdf', { coat: 0.15 }))); }
export function sprouts(n: number, R: number, seed = 8): THREE.Group {
  const stem = geo('sprout', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, 0), V(0.06, 0.02, 0.12), V(-0.03, 0.03, 0.26), V(0.04, 0.02, 0.4)]), 16, 0.018, 7)), head = geo('sprouth', () => { const g = new THREE.SphereGeometry(0.04, 12, 8); g.scale(1, 0.8, 1.5); g.translate(0, 0.005, -0.03); return g; });
  const place = (_: number, o: THREE.Object3D, r: () => number) => { const a = r() * TAU, q = Math.sqrt(r()) * R * 0.75; o.position.set(Math.cos(a) * q, 0.03 + r() * 0.2 * (1.1 - q / R), Math.sin(a) * q); o.rotation.set((r() - 0.5) * 0.5, r() * TAU, (r() - 0.5) * 0.6); };
  return group(scatter(stem, wet('#fffdf2'), n, place, seed), scatter(head, wet('#efd25a'), n, place, seed));
}
export function ginger(c: string): THREE.Group { const m = mat(c, { rough: 0.7, bump: noiseBump(), bumpScale: 1.4 }), g = group(); ([[0, 0.14, 0, 0.3, 0.15, 0.17, 0], [-0.3, 0.12, 0.06, 0.17, 0.12, 0.13, 0.5], [0.3, 0.13, -0.05, 0.18, 0.13, 0.14, -0.3], [0.1, 0.14, 0.2, 0.11, 0.1, 0.18, 0.2], [-0.1, 0.16, -0.2, 0.1, 0.1, 0.16, 0.4], [0.42, 0.14, 0.14, 0.1, 0.09, 0.14, -0.5]] as const).forEach(([x, y, z, a, b, d, r], i) => g.add(mesh(blob(`gin${i % 2}`, 0.07, 3), m, [x, y, z], [a, b, d], [0, r, 0]))); return g; }
export function herbs(key: string, c: string, n: number): THREE.Group {
  const g = group(), r = rng(hash(key));
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r(), x = Math.cos(a) * 0.3, z = Math.sin(a) * 0.3; g.add(mesh(tube(`${key}s${i}`, [[0, 0.03, 0.1], [x * 0.5, 0.14, z * 0.5], [x, 0.18, z]], 0.014, 12), wet('#9fcf6a'))); for (let k = 0; k < 4; k++) { const l = leaf(`${key}`, 0.15 + r() * 0.05, 0.11, r() > 0.5 ? c : LEAF, 0.2); l.position.set(x * (0.7 + k * 0.1), 0.17 + r() * 0.05, z * (0.7 + k * 0.1)); l.rotation.set((r() - 0.5) * 0.6, r() * TAU, 0, 'YXZ'); g.add(l); } }
  return g;
}
function bone(l: number, k: number): THREE.Group {
  const m = mat('#f5ead2', { rough: 0.6, coat: 0.2 }), red = wet('#c25a48'), g = group(mesh(cyl(0.11, 0.11, l * 1.5, 22), m, [0, 0.16, 0], undefined, [0, 0, Math.PI / 2]));
  for (const s of [-1, 1]) g.add(mesh(sphere(20), m, [s * l * 0.82, 0.19, 0.08], 0.14), mesh(sphere(20), m, [s * l * 0.82, 0.15, -0.09], 0.13));
  g.add(mesh(cyl(0.07, 0.07, 0.02, 18), red, [l * 0.82 + 0.1, 0.17, 0], undefined, [0, 0, Math.PI / 2]), mesh(blob('bmeat', 0.2, 3), red, [k ? 0.06 : -0.08, 0.2, 0.05], [0.2, 0.06, 0.1])); return g;
}
function mince(c: string, n: number): THREE.Group { const worm = geo('worm', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.11, 0, 0), V(-0.03, 0.03, 0.03), V(0.05, 0, -0.02), V(0.12, 0.02, 0.02)]), 10, 0.032, 7)); return group(mesh(mound('mince', 0.05), wet(c), [0, 0.0, 0], [0.36, 0.42, 0.36]), scatter(worm, wet('#ffffff', { map: marble(`mi${c}`, c, '#ffe3d6', 18) }), n, (i, o, r) => { const a = i * 2.4, q = Math.sqrt(i / n) * 0.4; o.position.set(Math.cos(a) * q, 0.04 + 0.22 * Math.sqrt(Math.max(0, 1 - (q / 0.42) ** 2)), Math.sin(a) * q); o.rotation.set(r() * 0.8, r() * TAU, r() * 0.6); o.scale.setScalar(0.8 + r() * 0.6); }, 9)); }
export function anise(r: number): THREE.Group { const g = group(); for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; g.add(mesh(sphere(12), mat('#7a3b1a', { rough: 0.6 }), [Math.cos(a) * r * 0.55, 0, Math.sin(a) * r * 0.55], [r * 0.46, r * 0.17, r * 0.15], [0, -a, 0]), mesh(sphere(8), glaze('#b5672e'), [Math.cos(a) * r * 0.6, r * 0.12, Math.sin(a) * r * 0.6], [r * 0.12, r * 0.08, r * 0.08])); } return g; }
const weave = () => tex('weave', 256, 256, (g, w, h) => { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(190,170,130,.5)'; g.lineWidth = 1.6; for (let i = -16; i < 32; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16 + h, h); g.moveTo(i * 16, h); g.lineTo(i * 16 + h, 0); g.stroke(); } }, [2, 2]);
/** Vỏ bánh xèo: tròn mỏng lỗ chỗ, hoặc đã gập đôi. */
export function crepe(folded: boolean): THREE.Mesh {
  const skin = tex('xeo', 512, 512, (g, w, h, r) => { const c = w / 2, gr = g.createRadialGradient(c, c, c * 0.2, c, c, c); gr.addColorStop(0, '#ffd75a'); gr.addColorStop(0.72, '#f5b52a'); gr.addColorStop(0.93, '#d9821a'); gr.addColorStop(1, '#a85510'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const a = r() * TAU, q = Math.sqrt(r()) * c, s = 1 + r() * 5 * (q / c); g.fillStyle = r() > 0.5 ? 'rgba(160,80,10,.28)' : 'rgba(255,240,170,.4)'; g.beginPath(); g.arc(c + Math.cos(a) * q, c + Math.sin(a) * q, s, 0, TAU); g.fill(); } });
  const m = wet('#ffffff', { map: skin, bump: noiseBump(), bumpScale: 1.6, side: THREE.DoubleSide, coat: 0.5 });
  const g = geo(`crepe${folded}`, () => {
    const q = new THREE.CircleGeometry(1, 90, 0, folded ? Math.PI : TAU); const n = new THREE.RingGeometry(0.001, 1, folded ? 70 : 90, 16, 0, folded ? Math.PI : TAU); q.dispose(); n.rotateX(-Math.PI / 2);
    const p = n.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z), a = Math.atan2(z, x), lace = 1 + 0.02 * Math.sin(a * 19) * d; const h = folded ? 0.34 * Math.sqrt(Math.max(0, 1 - d * d)) * (0.55 + 0.45 * Math.sin(-a)) + 0.03 + 0.012 * Math.sin(a * 31) * d : 0.015 + Math.pow(d, 6) * 0.07 + 0.01 * Math.sin(a * 17) * d; p.setXYZ(i, x * lace, h, z * lace); }
    n.computeVertexNormals(); return n;
  });
  return mesh(g, m, [0, 0.02, 0], folded ? 1 : 0.95);
}
export function foamCap(r: number): THREE.Group { return group(mesh(lathe(`foam${r}`, [[r, 0], [r, 0.02], [r * 0.9, 0.09], [r * 0.62, 0.125], [r * 0.3, 0.12], [r * 0.16, 0.17], [0, 0.19]]), wet('#fbe7a8', { rough: 0.5, bump: noiseBump(), bumpScale: 0.35, coat: 0.3, sheen: '#fff5d0' }))); }
export { leaf, ring, slice, shrimp, noodles, egg, chili, bellyMats, marble, bulb };

export function makeProp(name: string): THREE.Group {
  const f = PROPS[name];
  if (!f) { console.warn('Thiếu hình cho nguyên liệu:', name); return group(mesh(sphere(), mat('#ff00aa'), [0, 0.3, 0], 0.3)); }
  const o = f(); o.name = name; return o;
}
export const hasProp = (name: string) => name in PROPS;
export const PROP_NAMES = Object.keys(PROPS);
