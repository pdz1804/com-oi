/** Roots, bulbs and fruit. */
import * as THREE from 'three';
import { at, flesh, group, mesh, scatter, TAU, V } from '../kit.ts';
import { fbm, noise, ridge, smoothstep } from '../noise.ts';
import { ball, blade, fromField, limb, over, puck, sculpt, weld, ink } from '../sculpt.ts';

type Look = Parameters<typeof flesh>[0];
const rind = (o: Look = {}) =>
  flesh({ rough: 0.32, coat: 0.5, soft: 0.45, grain: 50, relief: 0.15, mottle: 0.2, tint: '#dfe6b8', ...o });
const dryRoot = (o: Look = {}) =>
  flesh({ rough: 0.78, coat: 0, soft: 0.35, grain: 34, relief: 0.35, mottle: 0.4, tint: '#b98f5c', ...o });
const thinLeaf = (o: Look = {}) => flesh({ side: THREE.DoubleSide, thin: 0.6, rough: 0.55, coat: 0.12, ...o });

/** 0 on a line, 0.5 between lines: the building block of every stripe and lattice. */
const saw = (x: number) => Math.abs((((x % 1) + 1) % 1) - 0.5);

/** Profile turned around the y axis. In the painter `u` is the angle 0..1 and `v` runs bottom to top. */
const turned =
  (profile: [number, number][], around = 72, along = 48) =>
  (): THREE.BufferGeometry => {
    const curve = new THREE.CatmullRomCurve3(
      profile.map(([x, y]) => V(x, y, 0)),
      false,
      'centripetal',
    );
    const pts = curve.getPoints(along).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));
    return new THREE.LatheGeometry(pts, around);
  };

/** Scatter copies into a loose, domed pile. */
export function heap(
  g: THREE.BufferGeometry,
  m: THREE.Material,
  n: number,
  R: number,
  h: number,
  seed = 1,
  tilt = 0.7,
): THREE.InstancedMesh {
  return scatter(
    g,
    m,
    n,
    (_i, o, r) => {
      const a = r() * TAU;
      const q = Math.sqrt(r()) * R * 0.82;
      o.position.set(Math.cos(a) * q, 0.025 + r() * h * Math.max(0.15, 1 - (q / R) ** 2), Math.sin(a) * q);
      o.rotation.set((r() - 0.5) * tilt, r() * TAU, (r() - 0.5) * tilt);
      o.scale.setScalar(0.82 + r() * 0.36);
    },
    seed,
  );
}

// ---- Citrus ----

export function lime(r = 0.24): THREE.Mesh {
  const g = sculpt('lime', ball(26), (p, n, d) => {
    const end = Math.pow(Math.abs(n.x), 14);
    p.x *= 1.08 + end * 0.11;
    p.y *= 0.95;
    d.c.copy(ink('#4f8f1f'));
    over(d, '#8fbf37', smoothstep(-0.3, 0.6, fbm(n.x * 1.6, n.y * 1.6, n.z * 1.6)) * 0.75);
    over(d, '#d3d774', smoothstep(0.1, 0.7, noise(n.x * 1.4 + 5, n.y * 1.4, n.z * 1.4)) * 0.45);
    over(d, '#5d4a22', smoothstep(0.985, 1, n.x) * 0.9);
    const pore = smoothstep(0.1, 0.55, noise(n.x * 21, n.y * 21, n.z * 21));
    d.push = -pore * 0.016 + noise(n.x * 2, n.y * 2, n.z * 2) * 0.02;
    d.shade = 1 - pore * 0.14;
  });
  return mesh(g, rind({ rough: 0.28, coat: 0.7 }), [0, 0.95 * r, 0], r);
}

/** Half a lime, cut side up: wet segments, white pith, thin rind. */
export function limeHalf(r: number, p: [number, number, number]): THREE.Group {
  const face = sculpt(
    'limeface',
    puck(() => 1, 0.04, 40, 162, 0.3),
    (_p, _n, d, u, v) => {
      const k = v > 1 ? 2 - v : v;
      const wall = smoothstep(0.4, 0.47, 0.5 - saw(u * 9 + 0.5) + (0.05 * (1 - k)) / Math.max(0.12, k));
      const pulp = (1 - wall) * smoothstep(0.1, 0.16, k) * smoothstep(0.9, 0.86, k);
      const cell = noise(u * 190, k * 9, 1) * 0.6 + noise(u * 90, k * 5, 4) * 0.4;
      d.c.copy(ink('#f2f3d2'));
      over(d, '#cfe07a', pulp);
      over(d, '#8fb534', pulp * smoothstep(0, 0.5, cell) * 0.65);
      over(d, '#f4f8cf', pulp * smoothstep(0.15, 0.6, -cell) * 0.6);
      over(d, '#4f8f1f', smoothstep(0.95, 0.985, k));
      d.push = pulp * (0.012 + cell * 0.01);
    },
  );
  const shell = sculpt(
    'limeshell',
    () => new THREE.SphereGeometry(1, 64, 32, 0, TAU, Math.PI / 2, Math.PI / 2),
    (_p, n, d) => {
      d.c.copy(ink('#4f8f1f'));
      over(d, '#8fbf37', smoothstep(-0.2, 0.6, noise(n.x * 3, n.y * 3, n.z * 3)) * 0.6);
      d.push = -smoothstep(0.1, 0.55, noise(n.x * 21, n.y * 21, n.z * 21)) * 0.014;
    },
  );
  const juicy = flesh({ rough: 0.16, coat: 0.9, soft: 0.9, grain: 20, relief: 0.1, mottle: 0.1, tint: '#e6efb0' });
  const g = group(mesh(shell, rind(), [0, r, 0], r), mesh(face, juicy, [0, r, 0], r));
  g.position.set(...p);
  g.rotation.x = 0.38;
  return g;
}

// ---- Tomato ----

export function tomato(seed = 1, s = 1): THREE.Group {
  const fruit = sculpt(`tomato${seed}`, ball(26), (p, n, d) => {
    const a = Math.atan2(n.z, n.x);
    const lobe = Math.cos(a * 5 + seed) * 0.6 + Math.cos(a * 3 + seed * 2) * 0.4;
    const pole = Math.pow(Math.abs(n.y), 6);
    const k = 1 + lobe * 0.035 * (1 - pole) + lobe * 0.05 * Math.pow(Math.max(0, n.y), 3);
    p.set(p.x * k, p.y * 0.84 - Math.pow(Math.max(0, n.y), 9) * 0.16, p.z * k);
    d.c.copy(ink('#cf1d12'));
    over(d, '#ee5a24', smoothstep(0.1, 0.8, n.y + noise(n.x * 2, n.y * 2, n.z * 2 + seed) * 0.5) * 0.65);
    over(d, '#e8a23a', smoothstep(0.82, 0.99, n.y) * 0.7);
    over(d, '#f28a4a', smoothstep(0.45, 0.6, noise(n.x * 26, n.y * 26, n.z * 26)) * 0.25);
  });
  const stem = sculpt(
    'tomstem',
    limb(
      [
        [0, 0, 0],
        [0.01, 0.06, 0.01],
        [0.04, 0.13, 0.02],
      ],
      (t) => 0.024 - t * 0.008,
      8,
      8,
    ),
    (_p, _n, d) => d.c.copy(ink('#5d7f2f')),
  );
  const sepal = sculpt(
    'sepal',
    blade({
      length: 0.2,
      width: 0.06,
      outline: (t) => Math.pow(1 - t, 0.7) * Math.min(1, 0.4 + t * 4),
      droop: 0.5,
      along: 10,
      across: 4,
    }),
    (_p, _n, d, _u, v) => {
      d.c.copy(ink('#3d7a26'));
      over(d, '#a5bf5a', v * 0.4);
    },
  );
  const skin = rind({ rough: 0.16, coat: 1, soft: 0.7, relief: 0.03, mottle: 0.12, tint: '#ff9a6a' });
  const o = group(mesh(fruit, skin, [0, 0.26, 0], 0.3), mesh(stem, flesh({ rough: 0.7 }), [0, 0.455, 0]));
  for (let i = 0; i < 6; i++)
    o.add(mesh(sepal, thinLeaf(), [0, 0.455, 0], undefined, [0.1, (i * TAU) / 6 + (i % 2) * 0.14, 0]));
  o.scale.setScalar(s);
  return group(o);
}

/** Wedge of tomato: skin, wall, seeds in jelly. */
export function tomatoWedge(): THREE.Mesh {
  const g = sculpt(
    'tomwedge',
    fromField(
      (x, y, z) => Math.max(Math.hypot(x, y * 1.1, z) - 0.27, -(x * 0.78 + z * 0.62), -(x * 0.78 - z * 0.62)),
      V(-0.05, -0.3, -0.3),
      V(0.32, 0.3, 0.3),
      40,
    ),
    (p, _n, d) => {
      const r = Math.hypot(p.x, p.y * 1.1, p.z) / 0.27;
      d.c.copy(ink('#c81c12'));
      if (r > 0.965) return;
      d.c.copy(ink('#ee6a4a'));
      const jelly = smoothstep(0.78, 0.7, r) * smoothstep(0.2, 0.32, r);
      over(d, '#e8552a', jelly * 0.8);
      over(d, '#f7d68a', jelly * smoothstep(0.25, 0.4, noise(p.x * 34, p.y * 34, p.z * 34)));
    },
  );
  return mesh(g, rind({ rough: 0.16, coat: 1, soft: 0.9, relief: 0.03 }));
}

// ---- Onion family ----

const papery = () =>
  flesh({
    rough: 0.34,
    coat: 0.45,
    soft: 0.6,
    grain: 26,
    relief: 0.12,
    stretch: [3, 0.25, 3],
    mottle: 0.35,
    tint: '#c08a5a',
  });
interface BulbTone {
  base: string;
  light: string;
  vein: string;
  neck: string;
}
const bulb = (key: string, tone: BulbTone, shape: [number, number][], seed: number) =>
  sculpt(`bulb${key}${seed}`, turned(shape, 96, 56), (p, n, d, u, v) => {
    const cx = Math.cos(u * TAU);
    const cz = Math.sin(u * TAU);
    d.c.copy(ink(tone.base));
    over(d, tone.light, smoothstep(-0.2, 0.6, noise(cx * 2, v * 2, cz * 2 + seed)) * 0.7);
    over(d, tone.vein, smoothstep(0.18, 0.42, Math.abs(noise(cx * 17, v * 0.5, cz * 17 + seed))) * 0.55);
    over(d, tone.neck, smoothstep(0.8, 0.95, v));
    over(d, '#8c6a42', smoothstep(0.07, 0.01, v));
    const lift = smoothstep(0.35, 0.75, noise(cx * 1.5 + seed * 3, v * 2.2, cz * 1.5)); // a loose flake of skin
    over(d, tone.light, lift * 0.5);
    d.push = noise(cx * 9 + seed, cz * 9, v * 0.7) * 0.005 + lift * 0.008;
    d.shade = 0.9 + 0.1 * n.y;
    p.x += smoothstep(0.75, 1, v) * noise(v * 4, seed) * 0.05;
  });

export function onion(s = 1): THREE.Group {
  const g = bulb(
    'onion',
    { base: '#c47a2c', light: '#e6ae5e', vein: '#8a4716', neck: '#c9a46a' },
    [
      [0, 0.02],
      [0.1, 0],
      [0.29, 0.14],
      [0.335, 0.31],
      [0.22, 0.49],
      [0.07, 0.57],
      [0.045, 0.66],
      [0.05, 0.7],
      [0, 0.7],
    ],
    1,
  );
  const o = group(mesh(g, papery()));
  o.scale.setScalar(s);
  return group(o);
}

export function onionHalf(): THREE.Group {
  const face = sculpt(
    'onionface',
    puck((a) => 0.27 * (1 - 0.05 * Math.cos(a * 2)), 0.03, 40, 72, 0.4),
    (p, _n, d, _u, v) => {
      const k = (v > 1 ? 2 - v : v) + noise(p.x * 5, 1, p.z * 5) * 0.03;
      const layer = saw(k * 6.2) * 2;
      d.c.copy(ink('#f7f3dc'));
      over(d, '#c9d39a', smoothstep(0.72, 0.98, layer) * 0.75);
      over(d, '#dfe6b4', smoothstep(0.3, 0, k) * 0.7);
      over(d, '#c98a3c', smoothstep(0.96, 1, k));
      d.push = -smoothstep(0.8, 1, layer) * 0.007;
    },
  );
  const back = sculpt(
    'onionback',
    () => new THREE.SphereGeometry(0.268, 48, 24, 0, TAU, Math.PI / 2, Math.PI / 2),
    (_p, n, d) => {
      d.c.copy(ink('#ead9a8'));
      over(d, '#c98a3c', smoothstep(0.1, 0.5, noise(n.x * 12, n.y, n.z * 12)) * 0.6);
    },
  );
  const wet = flesh({ rough: 0.18, coat: 0.8, soft: 0.8, relief: 0.04, mottle: 0.1 });
  const g = group(mesh(back, papery(), [0, 0.25, 0]), mesh(face, wet, [0, 0.25, 0]));
  g.rotation.x = 0.45;
  return group(g);
}

export function shallot(seed = 1, s = 1): THREE.Group {
  const g = bulb(
    'shallot',
    { base: '#8c3557', light: '#c4708a', vein: '#561531', neck: '#b98a6a' },
    [
      [0, 0.02],
      [0.05, 0],
      [0.16, 0.1],
      [0.185, 0.2],
      [0.12, 0.33],
      [0.035, 0.42],
      [0.018, 0.5],
      [0, 0.52],
    ],
    seed,
  );
  const o = group(mesh(g, papery()));
  o.scale.setScalar(s);
  return group(o);
}

/** Garlic head: cloves pressing through papery skin streaked with purple. */
export function garlic(r: number): THREE.Group {
  const CLOVES = 9;
  const profile: [number, number][] = [
    [0, 0.03],
    [0.2, 0],
    [0.62, 0.05],
    [1, 0.44],
    [0.94, 0.86],
    [0.5, 1.22],
    [0.19, 1.45],
    [0.13, 1.75],
    [0.12, 1.95],
    [0, 1.96],
  ];
  const g = sculpt('garlichead', turned(profile, 144, 64), (p, _n, d, u, v) => {
    const a = u * TAU;
    const wave = Math.abs(Math.sin((a * CLOVES) / 2 + noise(v * 2, 1) * 0.4));
    const body = smoothstep(0.02, 0.2, v) * smoothstep(0.86, 0.55, v);
    const k = 1 + (Math.pow(wave, 0.6) - 0.75) * 0.2 * body;
    p.x *= k;
    p.z *= k;
    d.c.copy(ink('#f4ecdd'));
    const streak = Math.abs(noise(Math.cos(a) * 15, v * 0.8, Math.sin(a) * 15));
    over(d, '#b98aa0', smoothstep(0.2, 0.55, streak) * 0.45 * smoothstep(0.95, 0.4, v));
    over(d, '#cdb58c', smoothstep(0.8, 1, v) * 0.7 + smoothstep(0.08, 0, v) * 0.8);
    d.shade = 0.68 + 0.32 * smoothstep(0, 0.45, wave * body + (1 - body));
  });
  const skin = flesh({
    rough: 0.48,
    coat: 0.12,
    soft: 0.7,
    grain: 9,
    relief: 0.05,
    stretch: [3, 0.3, 3],
    mottle: 0.2,
    tint: '#e4d2c0',
  });
  return group(mesh(g, skin, [0, 0, 0], r));
}

export function clove(seed = 1): THREE.Mesh {
  const g = sculpt(
    `clove${seed}`,
    limb(
      [
        [0, 0.07, 0.13],
        [0.012, 0.085, 0.02],
        [0, 0.07, -0.16],
      ],
      (t) => 0.078 * Math.pow(Math.sin(Math.min(1, t * 0.86 + 0.1) * Math.PI), 0.62),
      26,
      22,
    ),
    (p, n, d, u) => {
      d.c.copy(ink('#f6e9cc'));
      over(d, '#d9b98a', smoothstep(0.1, 0, u) * 0.9);
      over(d, '#fffaf0', smoothstep(0.2, 0.9, n.y) * 0.5);
      p.y *= 1 - 0.25 * smoothstep(0, -1, n.y);
      d.push = noise(p.x * 12 + seed, p.y * 12, p.z * 12) * 0.006;
    },
  );
  return mesh(g, flesh({ rough: 0.3, coat: 0.35, soft: 0.9, grain: 22, relief: 0.07, mottle: 0.15, tint: '#eed9ac' }));
}

export function garlicSet(): THREE.Group {
  const g = group(at(garlic(0.28), -0.15, 0, -0.06));
  for (const [i, x, z, ry] of [
    [1, 0.26, 0.04, 0.7],
    [2, 0.14, 0.3, 2.2],
    [3, 0.36, -0.2, 3.6],
  ] as const)
    g.add(at(clove(i), x, 0, z, ry));
  return g;
}

// ---- Roots and stems ----

/** Ginger hand: rounded fingers welded together, ring scars, a blush at the growing tips. */
export function ginger(): THREE.Group {
  const fingers: [THREE.Vector3, THREE.Vector3, number, number][] = [
    [V(-0.3, 0.15, 0.04), V(0.3, 0.15, -0.02), 0.145, 0.15],
    [V(-0.28, 0.14, 0.05), V(-0.47, 0.12, 0.2), 0.12, 0.085],
    [V(-0.12, 0.15, 0), V(-0.2, 0.15, -0.3), 0.11, 0.09],
    [V(0.12, 0.15, 0), V(0.18, 0.14, 0.3), 0.12, 0.085],
    [V(0.28, 0.15, 0), V(0.5, 0.17, -0.16), 0.125, 0.09],
    [V(0.06, 0.17, -0.04), V(0.1, 0.3, -0.1), 0.1, 0.07],
  ];
  const q = V();
  const ab = V();
  const field = (x: number, y: number, z: number) => {
    let dist = 1;
    for (const [a, b, ra, rb] of fingers) {
      q.set(x, y, z).sub(a);
      ab.copy(b).sub(a);
      const t = Math.min(1, Math.max(0, q.dot(ab) / ab.lengthSq()));
      const r = (ra + (rb - ra) * t) * (1 + 0.07 * Math.sin(t * 9 + x * 8));
      dist = weld(dist, q.addScaledVector(ab, -t).length() - r, 0.09);
    }
    return dist + noise(x * 7, y * 7, z * 7) * 0.016;
  };
  const g = sculpt('ginger', fromField(field, V(-0.65, -0.05, -0.48), V(0.68, 0.46, 0.48), 74), (p, _n, d) => {
    const run = Math.abs(p.x) > Math.abs(p.z) * 0.9 ? p.x : p.z;
    const ring = Math.pow(Math.abs(Math.sin(run * 30 + noise(p.x * 5, p.y * 5, p.z * 5) * 2)), 14);
    d.c.copy(ink('#c99c58'));
    over(d, '#e4c488', smoothstep(-0.1, 0.5, fbm(p.x * 6, p.y * 6, p.z * 6)) * 0.8);
    over(d, '#8a5c2a', ring * 0.6 + smoothstep(0.3, 0.6, noise(p.x * 22, p.y * 22, p.z * 22)) * 0.4);
    const tip = Math.min(...fingers.slice(1).map(([, b, , rb]) => b.distanceTo(p) - rb * 0.9));
    over(d, '#e7a78c', smoothstep(0.03, -0.02, tip) * 0.35);
    d.push = -ring * 0.006;
    d.shade = 0.82 + 0.18 * smoothstep(0, 0.2, p.y);
  });
  return group(mesh(g, dryRoot({ rough: 0.62, coat: 0.08, relief: 0.22, tint: '#b88a52' })));
}

export function chili(s = 1, seed = 1): THREE.Group {
  const pod = sculpt(
    `chili${seed}`,
    limb(
      [
        [-0.4, 0.085, 0],
        [-0.2, 0.1, 0.07],
        [0.05, 0.1, 0.1],
        [0.27, 0.075, 0.04],
        [0.45, 0.06, -0.09],
      ],
      (t) => 0.078 * Math.pow(Math.max(0, 1 - Math.pow(t, 2.4)), 0.8) * Math.min(1, 0.62 + t * 4),
      60,
      22,
    ),
    (p, n, d, u) => {
      d.c.copy(ink('#b50f0c'));
      over(d, '#e8311a', smoothstep(-0.1, 0.8, n.y + noise(p.x * 5, seed) * 0.5) * 0.7);
      over(d, '#6f8a26', smoothstep(0.07, 0, u) * 0.6);
      d.push =
        noise(p.x * 9, p.y * 14 + seed, p.z * 14) * 0.008 - Math.pow(Math.abs(Math.sin(p.x * 24 + seed)), 10) * 0.002;
    },
  );
  const stem = sculpt(
    'chilistem',
    limb(
      [
        [-0.385, 0.09, 0],
        [-0.43, 0.1, -0.005],
        [-0.52, 0.13, -0.03],
        [-0.6, 0.19, -0.04],
      ],
      (t) => (t < 0.18 ? 0.058 - t * 0.16 : 0.021 + Math.max(0, t - 0.85) * 0.06),
      24,
      12,
    ),
    (_p, _n, d, u) => {
      d.c.copy(ink('#4b7a24'));
      over(d, '#8fae4a', smoothstep(0.1, 0.5, u) * 0.5);
    },
  );
  const skin = rind({ rough: 0.14, coat: 1, soft: 0.6, relief: 0.03, mottle: 0.1, tint: '#ff7a4a' });
  const g = group(mesh(pod, skin), mesh(stem, flesh({ rough: 0.6, coat: 0.1 })));
  g.scale.setScalar(s);
  return g;
}

export function carrot(seed = 1): THREE.Group {
  const root = sculpt(
    `carrot${seed}`,
    turned(
      [
        [0, 0],
        [0.016, 0.02],
        [0.06, 0.2],
        [0.1, 0.5],
        [0.142, 0.84],
        [0.13, 0.94],
        [0.06, 0.97],
        [0, 0.96],
      ],
      48,
      90,
    ),
    (p, _n, d, u, v) => {
      const cx = Math.cos(u * TAU);
      const cz = Math.sin(u * TAU);
      const groove =
        Math.pow(Math.abs(Math.sin(v * 34 + noise(cx * 2, v * 6, cz * 2 + seed) * 3)), 12) *
        smoothstep(0.1, 0.45, noise(cx * 1.4 + seed, v * 9, cz * 1.4) + 0.25);
      d.c.copy(ink('#e56a12'));
      over(d, '#f79a3c', smoothstep(-0.2, 0.5, noise(cx * 2, v * 3, cz * 2)) * 0.6);
      over(d, '#a8460c', groove * 0.65);
      over(d, '#7f9a3a', smoothstep(0.93, 1, v) * 0.8);
      d.push = -groove * 0.006 + noise(p.x * 6, v * 5, p.z * 6 + seed) * 0.012;
    },
  );
  // feathery tops: each frond is a thin stalk with deep cuts between the leaflets
  const frond = sculpt(
    'frond',
    blade({
      length: 0.46,
      width: 0.2,
      outline: (t) =>
        0.07 +
        smoothstep(0.25, 0.4, t) *
          Math.pow(Math.abs(Math.sin(t * 30)), 2) *
          Math.sin(Math.min(1, t * 0.8 + 0.12) * Math.PI),
      droop: 0.3,
      along: 66,
      across: 2,
    }),
    (_p, _n, d, u, v) => {
      d.c.copy(ink('#3f8a2c'));
      over(d, '#8fc45a', smoothstep(0.35, 0, Math.abs(u)) * 0.7 + v * 0.2);
    },
  );
  const o = group(mesh(root, rind({ rough: 0.42, coat: 0.25, soft: 0.7, relief: 0.14, tint: '#f7b26a' })));
  for (let i = 0; i < 9; i++) {
    const l = mesh(frond, thinLeaf(), [0, 0.92, 0], 0.8 + (i % 3) * 0.14);
    l.rotation.set(Math.PI / 2 + 0.1 + (i % 3) * 0.14, 0, (i - 4) * 0.2, 'YXZ');
    o.add(l);
  }
  return group(o);
}

/** White radish: thick, smooth, green at the shoulder, with stubs of leaf stalk. */
export function daikon(): THREE.Group {
  const root = sculpt(
    'daikon',
    limb(
      [
        [0.56, 0.17, 0.05],
        [0.2, 0.18, 0.03],
        [-0.2, 0.17, -0.01],
        [-0.46, 0.14, -0.05],
        [-0.66, 0.1, -0.1],
      ],
      (t) => 0.172 * Math.pow(Math.max(0, Math.sin(Math.min(1, t * 0.86 + 0.1) * Math.PI)), 0.42) * (1 - t * 0.3),
      90,
      44,
    ),
    (p, _n, d, u, v) => {
      d.c.copy(ink('#faf9ee'));
      over(d, '#b6cf7c', smoothstep(0.24, 0.04, u + noise(v * 5, 2) * 0.05) * 0.75);
      const ring = Math.pow(Math.abs(Math.sin(u * 30 + noise(v * 5, u * 5) * 2)), 18);
      const pit = ring * smoothstep(0.12, 0.45, noise(v * 7, u * 12, 3));
      over(d, '#cfc7a4', pit * 0.8 + smoothstep(0.85, 1, u) * 0.4);
      d.push = -pit * 0.006 + noise(p.x * 4, p.y * 4, p.z * 4) * 0.012;
    },
  );
  const stub = sculpt(
    'daikonstub',
    limb(
      [
        [0, 0, 0],
        [0.07, 0.012, 0],
        [0.15, 0.05, 0],
      ],
      (t) => 0.026 - t * 0.006,
      10,
      9,
    ),
    (_p, _n, d, u) => {
      d.c.copy(ink('#b9d47e'));
      over(d, '#6f9f3e', u);
    },
  );
  const g = group(mesh(root, rind({ rough: 0.3, coat: 0.45, soft: 0.9, relief: 0.06, tint: '#eef0da' })));
  for (let i = 0; i < 7; i++)
    g.add(
      mesh(stub, thinLeaf(), [0.55, 0.17 + Math.cos(i * 0.9) * 0.04, 0.05 + Math.sin(i * 0.9) * 0.05], undefined, [
        Math.cos(i * 0.9) * -0.4,
        (i - 3) * -0.18,
        0.12 + Math.cos(i * 0.9) * 0.4,
      ]),
    );
  g.rotation.y = 0.28;
  return group(g);
}

/** Round slice of tomato: flesh walls, jelly and seeds. */
export function tomatoSlice(): THREE.Mesh {
  const g = sculpt(
    'tomslice',
    puck((a) => 0.2 * (1 + 0.03 * Math.cos(a * 5)), 0.04, 30, 84, 0.2),
    (p, _n, d, u, v) => {
      const k = v > 1 ? 2 - v : v;
      const wall = smoothstep(0.34, 0.46, 0.5 - saw(u * 6) + 0.02 / Math.max(0.1, k));
      const jelly = (1 - wall) * smoothstep(0.24, 0.34, k) * smoothstep(0.82, 0.74, k);
      d.c.copy(ink('#ee6248'));
      over(d, '#f6a58a', smoothstep(0.3, 0, k) * 0.7);
      over(d, '#e2462a', jelly);
      over(d, '#f7dc94', jelly * smoothstep(0.22, 0.4, noise(p.x * 42, 1, p.z * 42)));
      over(d, '#c41a10', smoothstep(0.92, 0.98, k));
      d.push = -jelly * 0.005;
    },
  );
  return mesh(g, rind({ rough: 0.14, coat: 1, soft: 0.9, relief: 0.03 }));
}

export function carrotCoin(): THREE.Mesh {
  const g = sculpt(
    'carrotcoin',
    puck((a) => 0.13 * (1 + 0.03 * Math.cos(a * 5)), 0.035, 18, 48, 0.2),
    (_p, _n, d, u, v) => {
      const k = v > 1 ? 2 - v : v;
      d.c.copy(ink('#ef7a1c'));
      over(d, '#f9a94a', smoothstep(0.5, 0.36, k) * 0.8);
      over(d, '#d95f0e', smoothstep(0.1, 0.5, noise(u * 40, k * 4, 1)) * smoothstep(0.4, 0.6, k) * 0.5);
    },
  );
  return mesh(g, flesh({ rough: 0.24, coat: 0.6, soft: 0.8, relief: 0.06, tint: '#f7b26a' }));
}

export function kohlrabi(): THREE.Group {
  const globe = sculpt('kohl', ball(26), (p, n, d) => {
    p.y *= 0.88;
    d.c.copy(ink('#9cc568'));
    over(d, '#cfe3a0', smoothstep(0.2, -0.7, n.y) * 0.8 + smoothstep(0, 0.6, noise(n.x * 3, n.y * 3, n.z * 3)) * 0.4);
    let scar = 0; // where old leaves fell off
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      const y = 0.15 + (i / 9) * 0.65;
      const r = Math.sqrt(1 - y * y);
      const dist = Math.hypot(n.x - Math.cos(a) * r, (n.y - y) * 2.2, n.z - Math.sin(a) * r);
      scar = Math.max(scar, smoothstep(0.2, 0.08, dist));
    }
    over(d, '#c3d894', scar * 0.6);
    d.push = scar * 0.02 + noise(n.x * 3, n.y * 3, n.z * 3) * 0.03;
  });
  const leaf = sculpt(
    'kohlleaf',
    blade({
      length: 0.5,
      width: 0.28,
      outline: (t) => Math.pow(Math.max(0, Math.sin(Math.min(1, Math.max(0, t * 1.1 - 0.12)) * Math.PI)), 0.7),
      droop: 0.45,
      frill: [0.02, 5],
    }),
    (_p, _n, d, u, v) => {
      d.c.copy(ink('#3f8a35'));
      over(d, '#a9cf82', smoothstep(0.1, 0, Math.abs(u)) * 0.9);
      over(d, '#a9cf82', smoothstep(0.08, 0, saw(v * 7 - Math.abs(u) * 1.6)) * 0.4);
    },
  );
  const o = group(mesh(globe, rind({ rough: 0.4, coat: 0.3, soft: 0.6, relief: 0.06 }), [0, 0.32, 0], 0.37));
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4;
    const tilt = 0.5 + (i % 3) * 0.16;
    const stem = sculpt(
      `kstem${i % 3}`,
      limb(
        [
          [0, 0, 0],
          [0, 0.16, -0.05 - tilt * 0.08],
          [0, 0.33, -0.12 - tilt * 0.22],
        ],
        (t) => 0.026 - t * 0.012,
        12,
        8,
      ),
      (_p, _n, d) => d.c.copy(ink('#bcd98c')),
    );
    const s = group(
      mesh(stem, flesh({ rough: 0.5, coat: 0.2 })),
      mesh(leaf, thinLeaf(), [0, 0.28, -0.1 - tilt * 0.18], 0.8, [0.55 - tilt * 0.3, 0, 0]),
    );
    s.position.set(Math.cos(a) * 0.14, 0.56, Math.sin(a) * 0.14);
    s.rotation.y = -a - Math.PI / 2;
    o.add(s);
  }
  return group(o);
}

export function kohlrabiCoin(): THREE.Mesh {
  const g = sculpt(
    'kohlcoin',
    puck((a) => 0.14 * (1 + 0.05 * Math.cos(a * 3)), 0.032, 16, 44, 0.2),
    (p, _n, d, _u, v) => {
      const k = v > 1 ? 2 - v : v;
      d.c.copy(ink('#eff5d8'));
      over(d, '#d3e4a8', smoothstep(0.6, 1, k) * 0.8 + smoothstep(0.1, 0.5, noise(p.x * 20, 1, p.z * 20)) * 0.3);
    },
  );
  return mesh(g, flesh({ rough: 0.22, coat: 0.6, soft: 0.9, thin: 0.3, relief: 0.05 }));
}

export function cucumber(seed = 1): THREE.Mesh {
  const g = sculpt(
    `cuc${seed}`,
    limb(
      [
        [-0.46, 0.125, 0],
        [-0.15, 0.13, 0.025],
        [0.2, 0.13, 0.02],
        [0.47, 0.12, -0.03],
      ],
      (t) => 0.125 * Math.pow(Math.max(0, Math.sin(Math.min(1, Math.max(0, t * 0.97 + 0.015)) * Math.PI)), 0.24),
      90,
      36,
    ),
    (p, n, d, u, v) => {
      const stripe = Math.sin(v * TAU * 9 + noise(u * 5, v * 3, seed) * 1.4) * 0.5 + 0.2 + u * 0.35;
      d.c.copy(ink('#2f6e24'));
      over(d, '#9cc86a', smoothstep(0.1, 0.5, stripe) * 0.62);
      over(d, '#d9dfa0', smoothstep(0.93, 1, u) * 0.6 + smoothstep(0.2, -0.9, n.y) * 0.2);
      const wart = smoothstep(0.32, 0.55, noise(p.x * 17 + seed, p.y * 17, p.z * 17));
      over(d, '#1f4f1c', wart * 0.35);
      d.push = wart * 0.012 + Math.cos(v * TAU * 9) * 0.002;
    },
  );
  return mesh(g, rind({ rough: 0.36, coat: 0.35, soft: 0.4, relief: 0.1, tint: '#b9d48a' }));
}

export function cucumberCoin(): THREE.Mesh {
  const g = sculpt(
    'cuccoin',
    puck(() => 0.13, 0.035, 22, 60, 0.2),
    (p, _n, d, u, v) => {
      const k = v > 1 ? 2 - v : v;
      d.c.copy(ink('#e4efb9'));
      over(d, '#c4dc8a', smoothstep(0.55, 0.35, k) * 0.7);
      const petal = smoothstep(0.25, 0.5, Math.cos(u * TAU * 12) * 0.5 + 0.2);
      over(d, '#f7f5d8', petal * smoothstep(0.2, 0.3, k) * smoothstep(0.56, 0.46, k));
      over(d, '#2f6e24', smoothstep(0.93, 0.98, k));
      d.push = noise(p.x * 30, 1, p.z * 30) * 0.002;
    },
  );
  return mesh(g, flesh({ rough: 0.2, coat: 0.7, soft: 0.8, relief: 0.05 }));
}

export function okra(seed = 1): THREE.Group {
  const pod = sculpt(
    `okra${seed}`,
    turned(
      [
        [0, 0],
        [0.052, 0.01],
        [0.07, 0.04],
        [0.082, 0.2],
        [0.075, 0.4],
        [0.042, 0.62],
        [0.012, 0.76],
        [0, 0.78],
      ],
      60,
      40,
    ),
    (p, _n, d, u, v) => {
      const rib = Math.pow(Math.abs(Math.cos(u * Math.PI * 5)), 1.6);
      p.x *= 0.86 + rib * 0.2;
      p.z *= 0.86 + rib * 0.2;
      p.x += Math.sin(v * 2.4 + seed) * 0.03;
      d.c.copy(ink('#5f9a34'));
      over(d, '#a9cf6a', rib * 0.6);
      over(d, '#dbe3a4', smoothstep(0.05, 0, v) + smoothstep(0.9, 1, v) * 0.5);
      d.shade = 0.8 + rib * 0.2;
    },
  );
  const cap = sculpt(
    'okracap',
    turned(
      [
        [0, -0.09],
        [0.03, -0.09],
        [0.03, -0.03],
        [0.062, 0],
        [0.074, 0.025],
        [0.066, 0.035],
      ],
      30,
      16,
    ),
    (_p, _n, d, _u, v) => {
      d.c.copy(ink('#8fb050'));
      over(d, '#e9ebc4', smoothstep(0.2, 0, v));
    },
  );
  return group(
    mesh(pod, rind({ rough: 0.55, coat: 0.08, soft: 0.5, relief: 0.22, grain: 70, tint: '#dfeab0' })),
    mesh(cap, flesh({ rough: 0.65, side: THREE.DoubleSide })),
  );
}

export function okraCoin(): THREE.Mesh {
  const g = sculpt(
    'okracoin',
    puck((a) => 0.1 * (0.86 + 0.14 * Math.pow(Math.abs(Math.cos(a * 2.5)), 1.4)), 0.07, 20, 70, 0.2),
    (p, _n, d, u, v) => {
      const k = v > 1 ? 2 - v : v;
      const hole =
        smoothstep(0.1, 0.45, Math.cos(u * TAU * 5) * 0.6 + 0.2) *
        smoothstep(0.22, 0.34, k) *
        smoothstep(0.78, 0.66, k);
      d.c.copy(ink('#d7e5a4'));
      over(d, '#8aa548', hole);
      over(d, '#fbf8e2', hole * smoothstep(0.1, 0.35, noise(p.x * 60, 2, p.z * 60)));
      over(d, '#5f9a34', smoothstep(0.88, 0.97, k));
      if (v !== 1) d.push = -hole * 0.016;
    },
  );
  return mesh(g, flesh({ rough: 0.28, coat: 0.6, soft: 0.8, relief: 0.05 }));
}

export function pineapple(): THREE.Group {
  const body = sculpt(
    'pineapple',
    turned(
      [
        [0, 0.02],
        [0.17, 0],
        [0.28, 0.12],
        [0.325, 0.34],
        [0.3, 0.58],
        [0.19, 0.74],
        [0, 0.77],
      ],
      156,
      96,
    ),
    (_p, _n, d, u, v) => {
      // diamond lattice made of two families of spirals, with a spiky eye in every cell
      const edge = 1 - Math.min(saw(u * 13 + v * 4.5 + 0.5), saw(u * 13 - v * 4.5 + 0.5)) * 2;
      const eye = 1 - edge;
      const body2 = smoothstep(0, 0.08, v) * smoothstep(1, 0.92, v);
      d.c.copy(ink('#d98a1a'));
      over(d, '#f2b733', smoothstep(0.15, 0.6, eye) * 0.8);
      over(d, '#7a8a2c', smoothstep(0.35, 1, v) * 0.45 + smoothstep(0.72, 0.95, edge) * 0.3);
      over(d, '#5d3a12', smoothstep(0.86, 1, edge) * 0.8);
      over(d, '#7a4a1c', smoothstep(0.78, 0.94, eye) * 0.9);
      d.push = (Math.pow(eye, 0.6) * 0.042 + smoothstep(0.78, 0.94, eye) * 0.014) * body2;
      d.shade = 0.62 + 0.38 * smoothstep(0, 0.35, eye);
    },
  );
  const leaf = sculpt(
    'pineleaf',
    blade({
      length: 0.5,
      width: 0.085,
      outline: (t) => Math.pow(1 - t, 0.75) * (0.9 + 0.1 * Math.abs(Math.sin(t * 40))),
      fold: 0.7,
      droop: 0.55,
      along: 24,
      across: 4,
    }),
    (_p, _n, d, u, v) => {
      d.c.copy(ink('#4f8238'));
      over(d, '#b6c98c', smoothstep(0.3, 0, v) * 0.7 + smoothstep(0.7, 1, Math.abs(u)) * 0.4);
      over(d, '#b58a4a', smoothstep(0.86, 1, v) * 0.6);
    },
  );
  const g = group(mesh(body, rind({ rough: 0.5, coat: 0.15, soft: 0.4, relief: 0.2, tint: '#e0b060' })));
  const m = thinLeaf({ rough: 0.5, thin: 0.3 });
  for (let i = 0; i < 26; i++) {
    const k = i / 26;
    const l = mesh(leaf, m, [0, 0.72 + k * 0.1, 0], 0.62 + 0.42 * Math.sin(Math.min(1, k + 0.25) * Math.PI));
    l.rotation.set(0.35 + k, i * 2.4, 0, 'YXZ');
    g.add(l);
  }
  g.scale.setScalar(0.95);
  return group(g);
}

/** Fan of fresh pineapple with its core and fibres. */
export function pineapplePiece(): THREE.Mesh {
  const g = sculpt(
    'pinepiece',
    fromField(
      (x, y, z) => Math.max(Math.hypot(x, z) - 0.31, Math.abs(y) - 0.04, -(x * 0.8 + z * 0.6), -(x * 0.8 - z * 0.6)),
      V(-0.04, -0.07, -0.34),
      V(0.36, 0.07, 0.34),
      60,
    ),
    (p, _n, d) => {
      const r = Math.hypot(p.x, p.z);
      const fibre = noise(Math.atan2(p.z, p.x) * 22, r * 4, 1);
      d.c.copy(ink('#f5bb2c'));
      over(d, '#fbe08a', smoothstep(0.1, 0.6, fibre) * 0.8 + smoothstep(0.09, 0.05, r) * 0.8);
      over(d, '#d98a14', smoothstep(0.27, 0.31, r) * 0.6 + smoothstep(0.2, 0.6, -fibre) * 0.4);
      d.push = fibre * 0.006;
    },
  );
  return mesh(g, flesh({ rough: 0.2, coat: 0.8, soft: 0.9, relief: 0.08, mottle: 0.2, tint: '#f7c860' }));
}

export function lemongrass(): THREE.Group {
  const stalk = (seed: number) =>
    sculpt(
      `lemongrass${seed}`,
      limb(
        [
          [0, 0, 0.55],
          [0.01, 0.005, 0.1],
          [-0.01, 0.01, -0.3],
          [0.03 * seed - 0.05, 0.03, -0.62],
        ],
        (t) => 0.068 * (t < 0.12 ? 0.72 + t * 2.4 : 1 - (t - 0.12) * 0.62),
        60,
        26,
      ),
      (p, _n, d, u, v) => {
        d.c.copy(ink('#e9e6c4'));
        over(d, '#8fb552', smoothstep(0.35, 0.95, u + noise(v * 9, u * 3, seed) * 0.16));
        over(d, '#b98aa0', smoothstep(0.02, 0.1, u) * smoothstep(0.4, 0.15, u) * 0.4);
        const sheath = (((v * 3 + u * 1.3 + seed * 0.3) % 1) + 1) % 1; // outer leaves wrap around the stalk
        over(d, '#c9c48a', smoothstep(0.92, 1, sheath) * 0.8);
        over(d, '#a3b862', smoothstep(0.2, 0.5, noise(v * 60, u * 2, seed)) * 0.5);
        d.push = sheath * 0.008;
        d.shade = 0.75 + 0.25 * smoothstep(0, 0.1, sheath);
        if (u <= 0) over(d, '#b9a25a', saw(Math.hypot(p.x, p.y) * 96));
      },
    );
  const m = flesh({
    rough: 0.46,
    coat: 0.2,
    soft: 0.6,
    grain: 40,
    relief: 0.15,
    stretch: [2, 2, 0.15],
    mottle: 0.2,
    tint: '#cfd39a',
  });
  const g = group();
  const lay = [
    [1, -0.21, 0.065, 0.1],
    [2, -0.07, 0.07, 0.03],
    [3, 0.08, 0.065, -0.05],
    [4, 0.0, 0.175, 0.06],
    [2, 0.2, 0.065, -0.13],
  ] as const;
  for (const [i, x, y, r] of lay) g.add(mesh(stalk(i), m, [x, y, 0], 0.98, [0, r, 0]));
  return g;
}

export function tamarind(): THREE.Group {
  const pod = (seed: number) =>
    sculpt(
      `tam${seed}`,
      limb(
        [
          [-0.44, 0.1, 0.02],
          [-0.16, 0.11, 0.11 - seed * 0.02],
          [0.15, 0.1, 0.09],
          [0.44, 0.09, -0.05],
        ],
        (t) =>
          0.088 *
          Math.pow(Math.max(0, Math.sin(Math.min(1, t * 0.94 + 0.03) * Math.PI)), 0.3) *
          (1 + 0.13 * Math.abs(Math.sin(t * Math.PI * 4.5 + seed))),
        80,
        26,
        0.86,
      ),
      (p, _n, d, u) => {
        d.c.copy(ink('#8f5f36'));
        over(d, '#c39762', smoothstep(0, 0.6, fbm(p.x * 8, p.y * 8 + seed, p.z * 8)) * 0.75);
        over(d, '#4d2a14', ridge(p.x * 10, p.y * 10, p.z * 10 + seed, 8) * 0.5);
        over(d, '#4d2a14', Math.pow(Math.abs(Math.cos(u * Math.PI * 4.5 + seed)), 10) * 0.45);
        d.push = fbm(p.x * 16, p.y * 16, p.z * 16) * 0.004;
      },
    );
  const pulp = sculpt(
    'tampulp',
    limb(
      [
        [-0.26, 0.09, 0],
        [-0.05, 0.12, 0.05],
        [0.14, 0.1, 0.02],
        [0.28, 0.08, -0.04],
      ],
      (t) =>
        0.082 *
        Math.pow(Math.max(0, Math.sin(Math.min(1, t * 0.9 + 0.05) * Math.PI)), 0.4) *
        (1 + 0.22 * Math.abs(Math.sin(t * Math.PI * 3.5))),
      60,
      22,
    ),
    (p, _n, d) => {
      d.c.copy(ink('#5a2610'));
      over(d, '#8f4a1e', smoothstep(0, 0.6, noise(p.x * 12, p.y * 12, p.z * 12)) * 0.7);
      d.push = noise(p.x * 14, p.y * 14, p.z * 14) * 0.012;
    },
  );
  const shell = dryRoot({ rough: 0.8, relief: 0.4, tint: '#a5794a' });
  const sticky = flesh({ rough: 0.22, coat: 0.8, soft: 0.7, relief: 0.12 });
  return group(
    mesh(pod(1), shell, [0.02, 0, -0.26], undefined, [0, 0.16, 0]),
    mesh(pod(2), shell, [-0.04, 0, -0.04], undefined, [0, -0.12, 0]),
    mesh(pulp, sticky, [0.06, 0, 0.26], undefined, [0, 0.25, 0]),
  );
}

/** Bean sprouts: crisp white stems, yellow heads, a wisp of root. */
export function sprouts(n: number, R: number, seed = 8): THREE.Group {
  const one = (k: number) =>
    sculpt(
      `sprout${k}`,
      limb(
        [
          [0, 0, -0.2],
          [0.05 - k * 0.04, 0.02, -0.08],
          [-0.03 + k * 0.03, 0.03, 0.06],
          [0.02, 0.015, 0.19],
          [0.05, 0, 0.28],
        ],
        (t) =>
          t < 0.16 ? 0.034 * Math.sin((t / 0.16) * Math.PI * 0.8 + 0.5) : t > 0.8 ? 0.005 : 0.019 - (t - 0.16) * 0.006,
        30,
        9,
      ),
      (_p, _n, d, u) => {
        d.c.copy(ink('#fbfbee'));
        over(d, '#e9c64e', smoothstep(0.2, 0.12, u));
        over(d, '#a9a04a', smoothstep(0.04, 0, u) * 0.6);
        over(d, '#e0d2a4', smoothstep(0.72, 0.95, u) * 0.8);
      },
    );
  const m = flesh({ rough: 0.2, coat: 0.7, soft: 0.9, thin: 0.6, grain: 20, relief: 0.03, mottle: 0.1 });
  const g = group();
  for (let k = 0; k < 3; k++) g.add(heap(one(k), m, Math.ceil(n / 3), R, 0.22, seed + k));
  return g;
}

/** A ripe banana, curved, with darker tips and a few brown freckles. */
export function banana(seed = 1): THREE.Group {
  const fruit = sculpt(
    `banana${seed}`,
    limb(
      [
        [-0.46, 0.2, 0],
        [-0.26, 0.09, 0],
        [0, 0.05, 0],
        [0.26, 0.09, 0],
        [0.44, 0.2, 0],
      ],
      (t) => 0.095 * Math.pow(Math.max(0, Math.sin(Math.PI * t)), 0.55),
      64,
      20,
    ),
    (p, _n, d, u) => {
      // five flat faces along the peel
      const a = Math.atan2(p.z, p.y);
      d.push = -Math.pow(Math.abs(Math.sin(a * 2.5)), 6) * 0.006;
      d.c.copy(ink('#f2c62e'));
      over(d, '#e3a91c', smoothstep(0.3, 1, noise(p.x * 3, seed, p.z * 3) + 0.4) * 0.4);
      over(d, '#5a3a17', Math.max(smoothstep(0.1, 0.02, u), smoothstep(0.9, 0.98, u)) * 0.85);
      over(d, '#7a4a1c', smoothstep(0.72, 0.8, noise(p.x * 26, p.y * 26 + seed, p.z * 26)) * 0.8);
    },
  );
  return group(mesh(fruit, rind({ rough: 0.42, coat: 0.25, soft: 0.5, relief: 0.03, tint: '#ffe07a' })));
}

/** A diagonal slice of peeled banana: an oval coin with the faint seed star in the middle. */
export function bananaSlice(): THREE.Mesh {
  const g = sculpt(
    'bananaslice',
    puck(
      (a) => (0.12 / Math.hypot(Math.cos(a) / 1.3, Math.sin(a) / 0.85)) * (1 + 0.03 * Math.cos(a * 5)),
      0.03,
      18,
      56,
      0.35,
    ),
    (p, _n, d, _u, v) => {
      const k = v > 1 ? 2 - v : v;
      d.c.copy(ink('#f6e7b6'));
      over(d, '#fbf3d9', smoothstep(0.45, 0.2, k) * 0.6);
      over(d, '#e3d19c', smoothstep(0.1, 0.02, k) * 0.5);
      over(d, '#e8cf8e', smoothstep(0.92, 0.99, k) * 0.8);
      d.push = noise(p.x * 30, 2, p.z * 30) * 0.002;
    },
  );
  return mesh(g, flesh({ rough: 0.3, coat: 0.5, soft: 0.9, relief: 0.04, tint: '#fff1c4' }));
}
