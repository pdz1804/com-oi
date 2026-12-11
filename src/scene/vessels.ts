// Nồi, chảo, tô, ly. inner: bán kính lòng, y0: đáy lòng, h: sâu lòng.
import * as THREE from 'three';
import type { VesselId } from '../data/types.ts';
import { box, cyl, geo, glass, glaze, group, lathe, latheSharp, mat, mesh, metal, noiseBump, scatter, sphere, TAU, tex, torus, tube, wood } from './kit.ts';

export interface Vessel { g: THREE.Group; inner: number; y0: number; h: number; flat?: boolean; station: 'prep' | 'stove' | 'serve'; r: number; top: number }

/** Men lam: cành sen vẽ tay chạy quanh thành tô. */
const blueWhite = (rep: number) => tex(`lam${rep}`, 512, 256, (g, w, h) => {
  g.fillStyle = '#fbfaf3'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#2450a4'; g.lineCap = 'round';
  g.fillRect(0, 10, w, 12); g.fillRect(0, 30, w, 4); g.fillRect(0, h - 26, w, 7);
  for (let k = 0; k < 2; k++) {
    const ox = k * 256 + 128; g.lineWidth = 7; g.beginPath(); g.moveTo(ox - 128, 150); g.bezierCurveTo(ox - 70, 70, ox + 70, 220, ox + 128, 150); g.stroke();
    for (let i = 0; i < 5; i++) { g.save(); g.translate(ox, 128); g.rotate((i - 2) * 0.5); g.globalAlpha = i % 2 ? 0.75 : 1; g.beginPath(); g.moveTo(0, 14); g.quadraticCurveTo(22, -20, 0, -52); g.quadraticCurveTo(-22, -20, 0, 14); g.fill(); g.restore(); }
    for (const [x, y, r] of [[-84, 112, -0.6], [-62, 176, 2.3], [74, 188, 0.7], [92, 118, 2.6]] as const) { g.save(); g.translate(ox + x, y); g.rotate(r); g.globalAlpha = 0.62; g.beginPath(); g.ellipse(0, 0, 24, 9, 0, 0, TAU); g.fill(); g.restore(); }
  }
}, [rep, 1]);
const DS = { side: THREE.DoubleSide } as const;
const rimRing = (r: number, y: number, t: number, m: THREE.Material) => mesh(torus(r, t), m, [0, y, 0], undefined, [Math.PI / 2, 0, 0]);

const BUILD: Record<VesselId, () => Vessel> = {
  pot() {
    const blue = glaze('#2456b0', DS), white = glaze('#fbfbf5', DS), g = group(
      mesh(latheSharp('potout', [[0, 0], [0.96, 0], [1.02, 0.05], [1.05, 0.14], [1.05, 1.0], [1.1, 1.04]]), blue),
      mesh(latheSharp('potin', [[1.09, 1.045], [1.0, 1.0], [1.0, 0.1], [0.94, 0.06], [0, 0.06]]), white), rimRing(1.095, 1.045, 0.03, glaze('#12244d')),
    );
    for (const s of [-1, 1]) g.add(mesh(tube('poth', [[0, 0.02, -0.2], [0.18, 0.05, -0.16], [0.22, 0.05, 0], [0.18, 0.05, 0.16], [0, 0.02, 0.2]], 0.045), glaze('#12244d'), [s * 1.04, 0.72, 0], [s, 1, 1]));
    return { g, inner: 0.99, y0: 0.07, h: 0.92, station: 'stove', r: 1.3, top: 1.05 };
  },
  clay() {
    const o = mat('#9a4a24', { rough: 0.85, bump: noiseBump(), bumpScale: 1.4, ...DS }), i = glaze('#4a1f0f', { rough: 0.35, ...DS }), g = group(
      mesh(lathe('clayo', [[0, 0], [0.62, 0], [0.86, 0.12], [1.03, 0.36], [1.0, 0.56], [1.06, 0.66]]), o), mesh(lathe('clayi', [[1.04, 0.67], [0.95, 0.57], [0.97, 0.38], [0.82, 0.18], [0.6, 0.08], [0, 0.07]]), i), rimRing(1.05, 0.665, 0.035, glaze('#6b2f17')),
      mesh(cyl(0.085, 0.11, 0.62, 20), o, [1.28, 0.5, 0], undefined, [0, 0, -1.25]),
    );
    g.add(scatter(sphere(8), mat('#c4744a'), 26, (k, q) => { const a = (k / 26) * TAU; q.position.set(Math.cos(a) * 1.035, 0.36, Math.sin(a) * 1.035); q.scale.setScalar(0.03); }));
    return { g, inner: 0.94, y0: 0.09, h: 0.5, station: 'stove', r: 1.3, top: 0.67 };
  },
  pan() {
    const m = mat('#2b2e33', { rough: 0.42, metal: 0.55, ...DS }), g = group(
      mesh(lathe('pan', [[0, 0], [0.9, 0.0], [1.12, 0.06], [1.3, 0.3], [1.32, 0.32], [1.28, 0.325], [1.1, 0.1], [0.88, 0.045], [0, 0.04]]), m), rimRing(1.3, 0.32, 0.018, metal('#8d949b', 0.35)),
      mesh(geo('panh', () => new THREE.CapsuleGeometry(0.085, 0.95, 8, 18)), mat('#8a4f27', { rough: 0.5, coat: 0.4 }), [1.72, 0.5, 0.62], undefined, [0.35, 0, -1.2]), mesh(cyl(0.05, 0.06, 0.3, 14), metal('#8d949b'), [1.32, 0.34, 0.32], undefined, [0.35, 0, -1.2]),
    );
    return { g, inner: 1.0, y0: 0.05, h: 0.24, station: 'stove', r: 1.4, top: 0.33 };
  },
  grill() {
    const g = group(mesh(lathe('grb', [[0, 0], [0.8, 0], [1.02, 0.2], [1.12, 0.52], [1.12, 0.6], [1.04, 0.6], [0.98, 0.42], [0, 0.4]]), mat('#b5552d', { rough: 0.9, bump: noiseBump(), bumpScale: 1.2, ...DS })));
    const coal = mat('#2a1a16', { rough: 1, glow: '#ff3a08', glowPower: 0.55 }); g.add(scatter(geo('coal', () => new THREE.IcosahedronGeometry(0.15, 0)), coal, 46, (k, q, r) => { const a = k * 2.4, d = Math.sqrt(k / 46) * 0.88; q.position.set(Math.cos(a) * d, 0.43 + r() * 0.06, Math.sin(a) * d); q.rotation.set(r() * 3, r() * 3, r() * 3); q.scale.setScalar(0.7 + r() * 0.6); }));
    const wire = metal('#aeb4b8', 0.35); for (let i = -6; i <= 6; i++) { const z = i * 0.16, l = Math.sqrt(Math.max(0.01, 1.14 ** 2 - z * z)) * 2; g.add(mesh(cyl(0.013, 0.013, l, 8), wire, [0, 0.68, z], undefined, [0, 0, Math.PI / 2])); if (i % 3 === 0) g.add(mesh(cyl(0.015, 0.015, l, 8), wire, [z, 0.665, 0], undefined, [Math.PI / 2, 0, 0])); }
    g.add(rimRing(1.14, 0.68, 0.025, wire)); g.userData.coal = coal;
    return { g, inner: 0.82, y0: 0.7, h: 0.1, flat: true, station: 'stove', r: 1.3, top: 0.72 };
  },
  bowl() {
    const g = group(mesh(lathe('mixo', [[0, 0], [0.42, 0], [0.5, 0.05], [0.86, 0.3], [1.06, 0.66], [1.1, 0.68]]), glaze('#3aa39a', DS)), mesh(lathe('mixi', [[1.09, 0.685], [1.0, 0.64], [0.8, 0.32], [0.45, 0.1], [0, 0.08]]), glaze('#fbfbf5', DS)), rimRing(1.095, 0.685, 0.028, glaze('#12615b')));
    return { g, inner: 0.95, y0: 0.1, h: 0.54, station: 'prep', r: 1.15, top: 0.69 };
  },
  basin() {
    const g = group(mesh(lathe('baso', [[0, 0], [0.9, 0], [1.1, 0.12], [1.3, 0.42], [1.36, 0.43]]), glaze('#f2f7f7', DS)), mesh(lathe('basi', [[1.35, 0.435], [1.24, 0.4], [1.04, 0.13], [0.88, 0.05], [0, 0.05]]), glaze('#e6f3f3', DS)), rimRing(1.35, 0.435, 0.03, glaze('#d8432b')));
    return { g, inner: 1.2, y0: 0.06, h: 0.36, station: 'prep', r: 1.4, top: 0.44 };
  },
  board() { return boardOf(false); },
  sheet() { return boardOf(true); },
  dip() {
    const g = group(mesh(lathe('dipo', [[0, 0], [0.4, 0], [0.44, 0.08], [0.78, 0.3], [0.92, 0.58], [0.94, 0.6]]), mat('#ffffff', { rough: 0.25, coat: 1, map: blueWhite(3), ...DS })), mesh(lathe('dipi', [[0.935, 0.605], [0.86, 0.56], [0.72, 0.3], [0.4, 0.13], [0, 0.11]]), glaze('#fbfaf3', DS)), rimRing(0.935, 0.605, 0.018, glaze('#2450a4')));
    return { g, inner: 0.84, y0: 0.12, h: 0.45, station: 'prep', r: 0.98, top: 0.61 };
  },
  soup() {
    const g = group(mesh(lathe('soupo', [[0, 0], [0.5, 0], [0.54, 0.12], [0.94, 0.34], [1.22, 0.78], [1.25, 0.8]]), mat('#ffffff', { rough: 0.22, coat: 1, map: blueWhite(4), ...DS })), mesh(lathe('soupi', [[1.245, 0.805], [1.16, 0.75], [0.88, 0.34], [0.5, 0.17], [0, 0.15]]), glaze('#fdfcf6', DS)), rimRing(1.245, 0.805, 0.02, glaze('#2450a4')));
    return { g, inner: 1.12, y0: 0.18, h: 0.58, station: 'serve', r: 1.3, top: 0.81 };
  },
  plate() {
    const g = group(mesh(lathe('plo', [[0, 0], [0.7, 0], [0.78, 0.05], [1.2, 0.17], [1.36, 0.22], [1.34, 0.245], [1.16, 0.2], [0.76, 0.09], [0, 0.08]]), glaze('#fdfcf6', DS)), rimRing(1.345, 0.232, 0.02, glaze('#2450a4')), mesh(geo('plr', () => { const q = new THREE.RingGeometry(1.0, 1.07, 64); q.rotateX(-Math.PI / 2); return q; }), glaze('#2450a4'), [0, 0.168, 0]));
    return { g, inner: 0.86, y0: 0.1, h: 0.12, flat: true, station: 'serve', r: 1.4, top: 0.25 };
  },
  glass() {
    const g = group(mesh(latheSharp('gls', [[0, 0.0], [0.5, 0], [0.52, 0.04], [0.6, 1.36], [0.575, 1.365], [0.5, 0.1], [0, 0.09]]), glass('#eefcff', 0.26)), rimRing(0.588, 1.36, 0.014, glass('#ffffff', 0.5)));
    return { g, inner: 0.5, y0: 0.1, h: 1.2, station: 'serve', r: 0.85, top: 1.37 };
  },
  cup() {
    const g = group(mesh(lathe('cupo', [[0, 0.04], [0.34, 0.04], [0.5, 0.2], [0.6, 0.6], [0.62, 0.8]]), mat('#ffffff', { rough: 0.22, coat: 1, map: blueWhite(2), ...DS })), mesh(lathe('cupi', [[0.615, 0.805], [0.57, 0.78], [0.55, 0.58], [0.45, 0.22], [0.3, 0.12], [0, 0.11]]), glaze('#fdfcf6', DS)), rimRing(0.617, 0.805, 0.014, glaze('#2450a4')), mesh(torus(0.2, 0.045, Math.PI * 1.2), glaze('#fdfcf6'), [0.62, 0.44, 0], undefined, [0, 0, -1.9]),
      mesh(lathe('sau', [[0, 0], [0.5, 0], [0.9, 0.09], [0.92, 0.11], [0.88, 0.115], [0.48, 0.04], [0, 0.035]]), glaze('#fdfcf6', DS)), rimRing(0.905, 0.108, 0.014, glaze('#2450a4')));
    return { g, inner: 0.555, y0: 0.14, h: 0.6, station: 'serve', r: 0.98, top: 0.81 };
  },
  tray() { return { g: group(), inner: 2, y0: 0.02, h: 0.1, flat: true, station: 'prep', r: 2.2, top: 0.1 }; },
};
function boardOf(sheet: boolean): Vessel {
  const g = group(mesh(cyl(1.28, 1.28, 0.16, 72), mat('#ffffff', { map: wood('board', sheet ? '#e3bd86' : '#d7a468', '#7a451c'), rough: 0.6, coat: 0.15 }), [0, 0.08, 0]), mesh(torus(1.275, 0.045), mat('#b27c42', { rough: 0.6 }), [0, 0.08, 0], [1, 1, 1.6], [Math.PI / 2, 0, 0]));
  return { g, inner: 0.9, y0: 0.17, h: 0.1, flat: true, station: 'prep', r: 1.35, top: 0.18 };
}
export const makeVessel = (id: VesselId): Vessel => BUILD[id]();
/** Nắp đậy, dùng khi bước cần đậy. */
export const lid = (r: number) => group(mesh(lathe(`lid${r}`, [[r, 0], [r, 0.02], [r * 0.85, 0.12], [r * 0.4, 0.27], [0, 0.3]]), glass('#dff2f5', 0.34)), mesh(torus(r, 0.03), metal(), [0, 0.01, 0], undefined, [Math.PI / 2, 0, 0]), mesh(sphere(16), mat('#22262a', { rough: 0.4 }), [0, 0.37, 0], 0.09));
export const chopsticks = () => { const g = group(), m = mat('#7a3b1a', { rough: 0.5, coat: 0.5 }); for (const s of [0, 1]) g.add(mesh(cyl(0.028, 0.018, 2.5, 10), m, [s * 0.12, 0.05, 0], undefined, [Math.PI / 2, 0, s * 0.05])); return g; };
export const spoon = (c = '#fdfcf6') => group(mesh(lathe('spn', [[0, 0], [0.16, 0.03], [0.22, 0.1], [0.2, 0.1], [0.14, 0.045], [0, 0.025]]), glaze(c, DS), [0, 0, 0], [0.85, 1, 1.2]), mesh(box(0.09, 0.035, 0.75, 0.015), glaze(c), [0, 0.15, 0.58], undefined, [-0.14, 0, 0]));
