/** Shrimp and fish. */
import * as THREE from 'three';
import { flesh, group, mesh, rng } from '../kit.ts';
import { fbm, noise, smoothstep } from '../noise.ts';
import { blade, limb, over, puck, sculpt, ink } from '../sculpt.ts';

export type ShrimpState = 'raw' | 'cooked' | 'dried';
const SHRIMP: Record<ShrimpState, { shell: string; band: string; belly: string; fin: string }> = {
  raw: { shell: '#8f9c99', band: '#3d4b4d', belly: '#d8d2c4', fin: '#b5654a' },
  cooked: { shell: '#f0743a', band: '#c93d1c', belly: '#ffe9da', fin: '#e2502a' },
  dried: { shell: '#e0702f', band: '#a63c17', belly: '#f2b27c', fin: '#b94a20' },
};

/** Curled shrimp with overlapping shell plates, swimming legs and a tail fan. About 0.9 units across. */
export function shrimp(k: ShrimpState, s = 1): THREE.Group {
  const c = SHRIMP[k];
  const PLATES = 6;
  const body = sculpt(
    `shrimp${k}`,
    limb(
      [
        [0.27, 0.15, -0.23],
        [0.08, 0.155, -0.32],
        [-0.17, 0.155, -0.27],
        [-0.31, 0.14, -0.04],
        [-0.24, 0.125, 0.2],
        [-0.03, 0.105, 0.31],
        [0.17, 0.085, 0.3],
      ],
      (t) => {
        const taper = t < 0.1 ? 0.55 + t * 4.5 : 1 - Math.pow((t - 0.1) / 0.9, 1.25) * 0.72;
        const plate = (t * (PLATES + 0.6)) % 1;
        return 0.132 * taper * (1 + 0.075 * (1 - plate) - 0.03); // each plate flares, then tucks under the next
      },
      k === 'dried' ? 60 : 120,
      k === 'dried' ? 14 : 26,
    ),
    (p, n, d, u) => {
      // faces the inside of the curl
      const inner = smoothstep(0.1, 0.9, -(n.x * p.x + n.z * p.z) / Math.max(0.05, Math.hypot(p.x, p.z)));
      const plate = (u * (PLATES + 0.6)) % 1;
      d.c.copy(ink(c.shell));
      over(d, c.belly, inner * 0.85 + smoothstep(0.2, -0.7, n.y) * 0.5);
      over(d, c.band, smoothstep(0.35, 0.02, plate) * (1 - inner) * 0.75);
      over(d, '#fff6ec', smoothstep(0.82, 0.95, plate) * (1 - inner) * (k === 'raw' ? 0.35 : 0.6));
      const speck = noise(p.x * 40, p.y * 40, p.z * 40);
      over(d, c.band, smoothstep(0.25, 0.6, speck) * (1 - inner) * 0.55);
      d.shade = 0.72 + 0.28 * smoothstep(0, 0.12, plate);
      if (k === 'dried') d.push = fbm(p.x * 9, p.y * 9, p.z * 9) * 0.02;
      d.push -= inner * 0.012;
    },
  );
  const shell = flesh({
    rough: k === 'dried' ? 0.55 : 0.2,
    coat: k === 'dried' ? 0.1 : 0.85,
    soft: 1,
    grain: 40,
    relief: 0.06,
    mottle: 0.25,
    tint: k === 'raw' ? '#b9c6c2' : '#ffd0ae',
  });
  const fan = sculpt(
    `tail${k}`,
    blade({
      length: 0.24,
      width: 0.13,
      outline: (t) => Math.pow(Math.sin(Math.min(1, t * 0.78 + 0.1) * Math.PI), 0.7),
      fold: 0.25,
      along: 10,
      across: 6,
    }),
    (_p, _n, d, u, v) => {
      d.c.copy(ink(c.fin));
      over(d, c.band, smoothstep(0.55, 1, v) * 0.7 + smoothstep(0.2, 0, Math.abs(u)) * 0.4);
    },
  );
  const leg = sculpt(
    `legs${k}`,
    blade({ length: 0.15, width: 0.045, outline: (t) => 1 - t * 0.8, droop: 0.5, along: 6, across: 2 }),
    (_p, _n, d, _u, v) => {
      d.c.copy(ink(c.belly));
      over(d, c.fin, v);
    },
  );
  const fin = flesh({ rough: 0.3, coat: 0.6, soft: 0.5, thin: 0.7, grain: 30, relief: 0.05, side: THREE.DoubleSide });
  const g = group(mesh(body, shell));
  for (const a of [-0.62, -0.2, 0.22, 0.6])
    g.add(mesh(fan, fin, [0.16, 0.075, 0.3], undefined, [0.05, -Math.PI / 2 + 0.1 + a, 0]));
  if (k !== 'dried')
    for (let i = 0; i < 6; i++) {
      const a = 2.05 + i * 0.36;
      g.add(
        mesh(leg, fin, [Math.cos(a) * 0.17, 0.075, Math.sin(a) * 0.17 - 0.02], undefined, [
          -0.25,
          Math.PI / 2 - a + Math.PI,
          0,
        ]),
      );
    }
  g.scale.setScalar(s);
  return group(g);
}

/** A loose heap of small dried shrimp. */
export function driedShrimp(n: number, R: number, y: number, seed = 3): THREE.Group {
  const g = group();
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const s = shrimp('dried', 0.3 + r() * 0.12);
    const a = i * 2.4;
    const q = Math.sqrt((i + 0.4) / n) * R;
    s.position.set(Math.cos(a) * q, y + (1 - q / R) * 0.12 + r() * 0.02, Math.sin(a) * q);
    s.rotation.set((r() - 0.5) * 0.9, r() * 6, (r() - 0.5) * 0.9);
    g.add(s);
  }
  return g;
}

export type FishState = 'raw' | 'poached' | 'caramel';
const FISH: Record<FishState, { flesh: string; line: string; blood: string; skin: string; belly: string }> = {
  raw: { flesh: '#f2d3c6', line: '#d99c8c', blood: '#a8403a', skin: '#4b585e', belly: '#d9dcd8' },
  poached: { flesh: '#fbf1e6', line: '#dcc7b2', blood: '#b98a72', skin: '#5d686b', belly: '#dfe0da' },
  caramel: { flesh: '#b5652a', line: '#6f3010', blood: '#4d1e0b', skin: '#2f140a', belly: '#8a4a20' },
};

/** Body cross-section: rounded back, narrower belly with the gut opening. */
const steakOutline = (a: number): number => {
  const s = Math.sin(a); // +1 = belly (toward the viewer), -1 = back
  const body = 0.4 + 0.045 * Math.cos(a * 2) - 0.03 * s;
  const gut = smoothstep(0.34, 0.06, Math.abs(Math.atan2(Math.cos(a), s)));
  return body - gut * 0.2;
};

/** Catfish steak: skin on the rim, flakes of muscle in curved rows, spine in the middle. */
export function fishSteak(k: FishState, s = 1, seed = 1): THREE.Group {
  const c = FISH[k];
  const T = 0.23;
  const cut = sculpt(`steak${k}${seed}`, puck(steakOutline, T, 34, 120, 0.22), (p, _n, d, _u, v) => {
    if (v === 1) {
      // skin on the rim, pale toward the belly
      d.c.copy(ink(c.skin));
      over(d, c.belly, smoothstep(-0.05, 0.28, p.z) * 0.8);
      over(d, c.skin, smoothstep(0.1, 0.5, noise(p.x * 16, p.y * 16, p.z * 16)) * 0.5);
      d.push = noise(p.x * 9, p.y * 9, p.z * 9) * 0.004;
      return;
    }
    const r = Math.hypot(p.x, p.z);
    const a = Math.atan2(p.z, p.x);
    const rim = v > 1 ? 2 - v : v;
    // muscle flakes: nested curves that bend at the midline of each side
    const bend = r * 15 + Math.abs(Math.sin(a)) * 2.4 + noise(p.x * 5 + seed, p.z * 5) * 1.1;
    const flake = Math.abs((bend % 1) - 0.5) * 2;
    const gap = smoothstep(0.82, 1, flake);
    d.c.copy(ink(c.flesh));
    over(d, c.line, gap * 0.75);
    over(d, c.line, smoothstep(0.1, 0.6, fbm(p.x * 8, seed, p.z * 8)) * 0.4);
    // dark lateral line and the flesh around the spine
    over(d, c.blood, smoothstep(0.07, 0.02, Math.abs(p.z + 0.02)) * smoothstep(0.1, 0.33, Math.abs(p.x)) * 0.8);
    over(d, c.blood, smoothstep(0.12, 0.07, Math.hypot(p.x, p.z + 0.07)) * 0.6);
    over(d, k === 'caramel' ? '#e0a050' : '#fffaf0', smoothstep(0.9, 0.97, rim) * 0.5); // fat under the skin
    d.push = -gap * 0.008 * smoothstep(0.1, 0.2, r) + (1 - rim) * 0.012 + noise(p.x * 6, seed, p.z * 6) * 0.008;
    d.shade = 1 - gap * 0.18;
  });
  const bone = sculpt(
    'spine',
    puck((a) => 0.062 * (1 + 0.12 * Math.cos(a * 4)), T + 0.03, 10, 32, 0.2),
    (p, _n, d, _u, v) => {
      const r = Math.hypot(p.x, p.z) / 0.062;
      d.c.copy(ink('#f5ead4'));
      over(d, '#8c4a3a', smoothstep(0.42, 0.28, r));
      if (v !== 1) d.push = -smoothstep(0.5, 0.2, r) * 0.012;
    },
  );
  const spike = sculpt(
    'spike',
    limb(
      [
        [0, 0, 0],
        [0, 0, -0.17],
      ],
      (t) => 0.018 * (1 - t * 0.7),
      8,
      8,
    ),
    (_p, _n, d) => {
      d.c.copy(ink('#f5ead4'));
    },
  );
  const skin = flesh({
    rough: k === 'caramel' ? 0.22 : 0.36,
    coat: k === 'caramel' ? 1 : 0.5,
    soft: 0.8,
    grain: 38,
    relief: 0.14,
    mottle: 0.25,
    tint: k === 'caramel' ? '#8a4218' : '#f0c4b4',
  });
  const o = group(
    mesh(cut, skin, [0, T / 2, 0]),
    mesh(bone, flesh({ rough: 0.5, coat: 0.2 }), [0, T / 2, -0.07]),
    mesh(spike, skin, [0, T + 0.002, -0.12]),
  );
  o.scale.setScalar(s);
  return group(o);
}
