/** Leaves and herbs. Every leaf is one painted blade; bunches are instanced copies. */
import * as THREE from 'three';
import { flesh, group, mesh, rng, scatter, TAU, type Place } from '../kit.ts';
import { noise, smoothstep } from '../noise.ts';
import { blade, limb, over, sculpt, type BladeShape, ink } from '../sculpt.ts';

type Look = Parameters<typeof flesh>[0];
export const leafSkin = (o: Look = {}) =>
  flesh({
    side: THREE.DoubleSide,
    thin: 0.75,
    soft: 0.3,
    rough: 0.48,
    coat: 0.18,
    grain: 60,
    relief: 0.08,
    mottle: 0.18,
    tint: '#b9d08a',
    ...o,
  });
const stemSkin = () => flesh({ rough: 0.4, coat: 0.3, soft: 0.6, thin: 0.2, grain: 40, relief: 0.05, mottle: 0.12 });
const saw = (x: number) => Math.abs((((x % 1) + 1) % 1) - 0.5);
const oval = (t: number) => Math.pow(Math.max(0, Math.sin(Math.min(1, t * 0.98 + 0.02) * Math.PI)), 0.75);

interface LeafTone {
  base: string;
  vein: string;
  edge?: string;
  /** Side veins per leaf. */
  veins?: number;
}
const paintLeaf = (key: string, shape: BladeShape, tone: LeafTone): THREE.BufferGeometry =>
  sculpt(`leaf${key}`, blade(shape), (p, _n, d, u, v) => {
    d.c.copy(ink(tone.base));
    if (tone.edge) over(d, tone.edge, smoothstep(0.35, 1, Math.abs(u)) * 0.8);
    over(d, tone.vein, smoothstep(0.12, 0, Math.abs(u)) * (1 - v * 0.5) * 0.9);
    over(d, tone.vein, smoothstep(0.13, 0.02, saw(v * (tone.veins ?? 6) - Math.abs(u) * 1.3)) * 0.4);
    d.shade = 0.86 + 0.14 * smoothstep(0, 0.4, Math.abs(u)) + noise(p.x * 9, p.z * 9, 3) * 0.1;
  });

export type LeafKind =
  'spinach' | 'mint' | 'perilla' | 'cilantro' | 'ricepaddy' | 'basil' | 'balm' | 'lettuce' | 'butter';
/** Water spinach, mint, perilla, cilantro, rice paddy herb, basil, Vietnamese balm, and two lettuces. */
export function leafShape(k: LeafKind): THREE.BufferGeometry {
  switch (k) {
    case 'spinach':
      // arrow-shaped: widest near the stem
      return paintLeaf(
        k,
        {
          length: 0.46,
          width: 0.17,
          outline: (t) => Math.pow(1 - t, 0.62) * smoothstep(0, 0.1, t) * 1.05,
          droop: 0.4,
          along: 12,
          across: 6,
        },
        { base: '#2f7a22', vein: '#9cc768', veins: 7 },
      );
    case 'mint':
      return paintLeaf(
        k,
        {
          length: 0.2,
          width: 0.14,
          outline: (t) => oval(t) * (0.94 + 0.06 * Math.sin(t * 60)),
          fold: 0.35,
          frill: [0.005, 6],
          along: 14,
          across: 6,
        },
        { base: '#2c7f35', vein: '#8fc57a', veins: 7 },
      );
    case 'perilla':
      return paintLeaf(
        k,
        {
          length: 0.28,
          width: 0.22,
          outline: (t) => Math.pow(oval(t), 0.9) * (0.92 + 0.08 * Math.sin(t * 70)),
          fold: 0.3,
          frill: [0.012, 6],
          along: 16,
          across: 8,
        },
        { base: '#4c6d3a', vein: '#a86a92', edge: '#6b2c58', veins: 6 },
      );
    case 'cilantro':
      // three lobes with a ragged edge
      return paintLeaf(
        k,
        {
          length: 0.15,
          width: 0.17,
          outline: (t) =>
            (0.35 + 0.65 * Math.abs(Math.sin(t * Math.PI * 2.5))) *
            Math.pow(Math.max(0, Math.sin((t * 0.9 + 0.1) * Math.PI)), 0.5),
          fold: 0.25,
          along: 16,
          across: 4,
        },
        { base: '#3c8f2b', vein: '#a4d06a', veins: 4 },
      );
    case 'ricepaddy':
      return paintLeaf(
        k,
        { length: 0.13, width: 0.075, outline: oval, fold: 0.25, droop: 0.5, along: 8, across: 4 },
        { base: '#56a336', vein: '#b9dd84', veins: 4 },
      );
    case 'basil':
      return paintLeaf(
        k,
        { length: 0.24, width: 0.13, outline: oval, fold: 0.5, droop: 0.4, along: 12, across: 6 },
        { base: '#2f7d2a', vein: '#93c46a', veins: 6 },
      );
    case 'balm':
      // pale green and saw-toothed, longer than mint
      return paintLeaf(
        k,
        {
          length: 0.23,
          width: 0.125,
          outline: (t) => Math.pow(oval(t), 1.1) * (0.88 + 0.12 * Math.abs(Math.sin(t * 34))),
          fold: 0.28,
          frill: [0.006, 7],
          along: 34,
          across: 6,
        },
        { base: '#4a8c33', vein: '#93bf62', veins: 7 },
      );
    case 'lettuce':
    case 'butter':
      return sculpt(
        `leaf${k}`,
        blade({
          length: 0.62,
          width: 0.62,
          outline: (t) => 0.3 + 0.7 * Math.pow(Math.max(0, Math.sin(Math.min(1, t * 0.8 + 0.12) * Math.PI)), 0.7),
          fold: 0.2,
          droop: -0.35,
          frill: [k === 'lettuce' ? 0.04 : 0.02, k === 'lettuce' ? 5 : 3],
          along: 30,
          across: 20,
        }),
        (p, _n, d, u, v) => {
          const rim = Math.max(Math.abs(u), v);
          d.c.copy(ink('#dcecaa'));
          over(d, '#86c443', smoothstep(0.15, 0.8, rim + noise(p.x * 5, p.z * 5, 2) * 0.25));
          over(d, '#5aa02c', smoothstep(0.8, 1.05, rim + noise(p.x * 9, p.z * 9, 4) * 0.15) * 0.8);
          over(d, '#f2f4d4', smoothstep(0.13, 0.02, Math.abs(u)) * smoothstep(0.95, 0.2, v) * 0.95); // thick white rib
          const net = saw(v * 6 - Math.abs(u) * 1.8 + noise(p.x * 6, p.z * 6) * 0.4);
          over(d, '#eef3c4', smoothstep(0.07, 0.01, net) * 0.35);
          d.push = noise(p.x * 11, p.z * 11, 5) * 0.014; // blistered surface
          d.shade = 0.84 + 0.16 * smoothstep(0, 0.6, rim);
        },
      );
  }
}
export const leafOf = (k: LeafKind, o: Look = {}): THREE.Mesh => mesh(leafShape(k), leafSkin(o));

/** Instanced leaves placed by a callback. */
export const leaves = (k: LeafKind, n: number, place: Place, seed = 1, o: Look = {}): THREE.InstancedMesh => {
  const m = scatter(
    leafShape(k),
    leafSkin(o),
    n,
    (i, t, r) => {
      t.rotation.order = 'YXZ';
      place(i, t, r);
    },
    seed,
  );
  return m;
};

const stem = (key: string, path: [number, number, number][], r0: number, r1: number, from: string, to: string) =>
  sculpt(
    `stem${key}`,
    limb(path, (t) => r0 + (r1 - r0) * t, 18, 9),
    (p, _n, d, u, v) => {
      d.c.copy(ink(from));
      over(d, to, u);
      over(d, '#ffffff', smoothstep(0.2, 0.5, noise(v * 14, u * 2, 1)) * 0.16);
      d.push = noise(p.x * 8, p.y * 8, p.z * 8) * 0.004;
    },
  );

/** Bunch of water spinach: hollow pale stems at the front, arrow leaves at the back. */
export function waterSpinach(): THREE.Group {
  const g = group();
  const r = rng(12);
  const STEMS = 13;
  const tips: { x: number; y: number; z: number }[] = [];
  for (let i = 0; i < STEMS; i++) {
    const x = (i / (STEMS - 1) - 0.5) * 0.4;
    const y = 0.05 + (i % 3) * 0.06 + r() * 0.02;
    const fan = x * 1.6 + (r() - 0.5) * 0.16;
    const s = stem(
      `rm${i}`,
      [
        [x * 0.75, y, 0.56 + r() * 0.04],
        [x * 0.7, y + 0.02, 0.18],
        [x + fan * 0.2, y + 0.04, -0.18],
        [x + fan * 0.7, y + 0.02, -0.6],
      ],
      0.034,
      0.016,
      '#c6dd94',
      '#6fa83c',
    );
    g.add(mesh(s, stemSkin()));
    tips.push({ x, y, z: fan });
  }
  g.add(
    leaves(
      'spinach',
      62,
      (i, o, q) => {
        const t = tips[i % STEMS]!;
        const along = (i / 62) * 0.95 + q() * 0.06; // how far up the stem
        o.position.set(t.x + t.z * along * 0.75, t.y + 0.04 + q() * 0.07, 0.02 - along * 0.66);
        o.rotation.set(0.05 + q() * 0.3, (q() - 0.5) * 2.1 - t.x * 2, (q() - 0.5) * 0.8);
        o.scale.setScalar(0.72 + q() * 0.42);
      },
      4,
    ),
  );
  return g;
}

/** Straw tie around a bunch. */
export const tie = (z = 0.22, w = 0.25, y = 0.11, h = 0.115): THREE.Group => {
  const g = group();
  for (const k of [-1, 1]) {
    const pts = Array.from({ length: 13 }, (_, i) => {
      const a = (i / 12) * TAU;
      return [Math.cos(a) * w, y + Math.sin(a) * h, z + k * 0.018 + Math.sin(a * 2 + k) * 0.008] as [
        number,
        number,
        number,
      ];
    });
    const s = sculpt(
      `tie${k}${z}${w}`,
      limb(pts, () => 0.013, 48, 7),
      (_p, _n, d, u) => {
        d.c.copy(ink('#d9b25a'));
        over(d, '#8f6a2c', smoothstep(0.2, 0.5, noise(u * 40, 0, 1)) * 0.6);
      },
    );
    g.add(mesh(s, flesh({ rough: 0.8, coat: 0, soft: 0.2 })));
  }
  return g;
};

/** Plate of raw leaves: frilly lettuce underneath, mint, perilla and rice paddy herb on top. */
export function saladPlate(): THREE.Group {
  const g = group();
  g.add(
    leaves(
      'lettuce',
      11,
      (i, o, r) => {
        // leaves spread from one heart: the outer ones lie down, the inner ones stand
        const inner = i / 11;
        const a = i * 2.4;
        o.position.set(-Math.sin(a) * 0.02, 0.03 + inner * 0.05, -Math.cos(a) * 0.02);
        o.rotation.set(0.06 + inner * 0.75, a, (r() - 0.5) * 0.25);
        o.scale.setScalar(0.84 - inner * 0.22);
      },
      2,
    ),
  );
  const top =
    (n: number, R: number, y: number): Place =>
    (i, o, r) => {
      const a = i * 2.4 + r();
      const q = Math.sqrt((i + 0.5) / n) * R;
      o.position.set(Math.cos(a) * q, y + r() * 0.05, Math.sin(a) * q);
      o.rotation.set(-0.1 - r() * 0.5, a + r(), (r() - 0.5) * 0.8);
      o.scale.setScalar(0.8 + r() * 0.35);
    };
  g.add(leaves('mint', 8, top(8, 0.2, 0.25), 3), leaves('perilla', 4, top(4, 0.26, 0.22), 7));
  return g;
}

/** Sprigs fanned out on the board. */
export function sprigs(k: 'cilantro' | 'ricepaddy' | 'basil' | 'mint' | 'balm', n: number, seed = 1): THREE.Group {
  const g = group();
  const r = rng(seed * 97 + n);
  const ends: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 1.9 - 0.95 + (r() - 0.5) * 0.2;
    ends.push([Math.sin(a), -Math.cos(a)]);
    const [x, z] = ends[i]!;
    const s = stem(
      `${k}${seed}${i}`,
      [
        [x * 0.04, 0.03 + (i % 3) * 0.02, 0.36 + z * -0.04],
        [x * 0.1, 0.06 + (i % 2) * 0.03, 0.1],
        [x * 0.28, 0.1, z * 0.2],
        [x * 0.46, 0.11, z * 0.44],
      ],
      0.013,
      0.007,
      '#b4d37c',
      k === 'basil' ? '#7a4a6a' : k === 'balm' ? '#8a5a6a' : '#7cb54a',
    );
    g.add(mesh(s, stemSkin()));
  }
  const per = k === 'ricepaddy' ? 12 : k === 'cilantro' ? 9 : 7;
  g.add(
    leaves(
      k,
      n * per,
      (i, o, q) => {
        const [x, z] = ends[i % n]!;
        const t = 0.34 + (Math.floor(i / n) / per) * 0.72;
        const side = Math.floor(i / n) % 2 ? 1 : -1;
        o.position.set(x * 0.46 * t, 0.085 + t * 0.03 + q() * 0.05, z * 0.46 * t + (1 - t) * 0.12);
        o.rotation.set(0.1 + q() * 0.35, -Math.atan2(x, -z) + side * (0.5 + q() * 0.8), (q() - 0.5) * 0.7);
        o.scale.setScalar(0.75 + q() * 0.5);
      },
      seed,
    ),
  );
  return g;
}

/** Whole scallions, roots towards the cook. */
export function scallionBunch(n = 9): THREE.Group {
  const g = group();
  const r = rng(21);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1) - 0.5) * 0.42;
    const y = 0.045 + (i % 2) * 0.06;
    const fan = x * 0.5 + (r() - 0.5) * 0.08;
    const s = sculpt(
      `scallionstalk${i}`,
      limb(
        [
          [x * 0.8, y, 0.56],
          [x * 0.75, y + 0.005, 0.36],
          [x * 0.8, y + 0.02, 0.05],
          [x + fan, y + 0.04, -0.34],
          [x + fan * 2.1, y + 0.015, -0.66],
        ],
        (t) => (t < 0.1 ? 0.02 + t * 0.26 : t < 0.2 ? 0.046 - (t - 0.1) * 0.16 : 0.03 - (t - 0.2) * 0.02),
        46,
        14,
      ),
      (p, _n, d, u, v) => {
        d.c.copy(ink('#f7f8e8'));
        over(d, '#b9d98a', smoothstep(0.22, 0.42, u));
        over(d, '#3f8f2c', smoothstep(0.36, 0.62, u + noise(v * 6, u * 3, i) * 0.06));
        over(d, '#2c6f22', smoothstep(0.8, 1, u) * 0.6);
        d.push = noise(v * 14, u * 2, i) * 0.002;
        if (u > 0.5) p.y += Math.sin(v * TAU) * 0.004; // the green tubes are slightly crushed
      },
    );
    g.add(mesh(s, stemSkin()));
  }
  const root = sculpt(
    'scallionroot',
    limb(
      [
        [0, 0, 0],
        [0.012, -0.012, 0.05],
        [-0.006, -0.03, 0.1],
      ],
      () => 0.003,
      8,
      5,
    ),
    (_p, _n, d) => d.c.copy(ink('#e9dfc2')),
  );
  g.add(
    scatter(
      root,
      stemSkin(),
      n * 6,
      (i, o, q) => {
        const k = i % n;
        o.position.set((k / (n - 1) - 0.5) * 0.42 * 0.8 + (q() - 0.5) * 0.03, 0.045 + (k % 2) * 0.06, 0.555);
        o.rotation.set((q() - 0.5) * 0.9, (q() - 0.5) * 1.2, 0);
      },
      3,
    ),
  );
  return g;
}

/** Sliced scallion: green tubes, white rings near the root. */
export function scallionRing(white = false): THREE.BufferGeometry {
  return sculpt(
    `scallion${white}`,
    () => {
      const wall = [
        [0.6, 0],
        [0.98, 0],
        [1, 0.08],
        [1, 0.92],
        [0.98, 1],
        [0.6, 1],
        [0.58, 0.9],
        [0.58, 0.1],
        [0.6, 0],
      ].map(([x, y]) => new THREE.Vector2(x! * 0.034, (y! - 0.5) * 0.046));
      return new THREE.LatheGeometry(wall, 14);
    },
    (p, _n, d) => {
      const rim = Math.hypot(p.x, p.z) / 0.034;
      d.c.copy(ink(white ? '#eef3d8' : '#4f9a2c'));
      over(d, white ? '#cfe3a0' : '#a9d56e', smoothstep(0.95, 0.65, rim) * 0.8);
      p.x *= 1.12;
    },
  );
}
export const scallions = (n: number, R: number, y: number, seed = 1, h = 0.03): THREE.Group => {
  const place: Place = (_i, o, r) => {
    const a = r() * TAU;
    const q = Math.sqrt(r()) * R;
    o.position.set(Math.cos(a) * q, y + r() * h, Math.sin(a) * q);
    o.rotation.set((r() - 0.5) * 1.7, r() * TAU, (r() - 0.5) * 1.7);
    o.scale.setScalar(0.8 + r() * 0.7);
  };
  const m = flesh({ rough: 0.3, coat: 0.5, soft: 0.6, thin: 0.4, side: THREE.DoubleSide, grain: 50, relief: 0.04 });
  return group(
    scatter(scallionRing(), m, Math.ceil(n * 0.78), place, seed),
    scatter(scallionRing(true), m, Math.max(1, Math.floor(n * 0.22)), place, seed + 5),
  );
};

/** A pot of basil seen from above: a low dome of leaves on short stems. */
export function basilPot(seed = 1): THREE.Group {
  const N = 110;
  const dome = leaves(
    'basil',
    N,
    (i, o, r) => {
      const a = i * 2.4;
      const q = Math.sqrt((i + 0.5) / N);
      const y = 0.1 + 0.52 * Math.sqrt(Math.max(0, 1 - q * q * 0.94)) + r() * 0.05;
      o.position.set(Math.cos(a) * q * 0.42, y, Math.sin(a) * q * 0.42);
      o.rotation.set(0.35 - q * 0.7 + r() * 0.3, -a - Math.PI / 2 + (r() - 0.5) * 1.2, (r() - 0.5) * 0.5);
      o.scale.setScalar(1 + r() * 0.55 - q * 0.15);
    },
    seed,
  );
  const g = group(dome);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4;
    const s = stem(
      `basil${i}`,
      [
        [Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1],
        [Math.cos(a) * 0.17, 0.25, Math.sin(a) * 0.17],
        [Math.cos(a) * 0.24, 0.5, Math.sin(a) * 0.24],
      ],
      0.018,
      0.009,
      '#7f9a52',
      '#8fbf5a',
    );
    g.add(mesh(s, stemSkin()));
  }
  g.rotation.y = seed;
  return group(g);
}
