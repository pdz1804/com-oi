/** Beef, pork and bones: layers, fibres and marbling painted on dense shapes. */
import * as THREE from 'three';
import { flesh, group, mesh, rng, scatter, TAU, type Place } from '../kit.ts';
import { fbm, noise, ridge, smoothstep } from '../noise.ts';
import { chunk, limb, over, puck, sculpt, type Painter, ink } from '../sculpt.ts';

export type Doneness = 'raw' | 'done' | 'braised';

const BELLY: Record<Doneness, { skin: string; fat: string; lean: string; deep: string }> = {
  raw: { skin: '#eac4a2', fat: '#fbe9d8', lean: '#c9473f', deep: '#8e2226' },
  done: { skin: '#e4c496', fat: '#fbf0dc', lean: '#c59a80', deep: '#8d6048' },
  braised: { skin: '#7a3010', fat: '#c9853c', lean: '#6f2d12', deep: '#3b1408' },
};
/** Heights of the bands in pork belly from skin (1) down to the last lean (0). */
const BANDS: [number, 'skin' | 'fat' | 'lean'][] = [
  [0.93, 'skin'],
  [0.74, 'fat'],
  [0.55, 'lean'],
  [0.42, 'fat'],
  [0.17, 'lean'],
  [0.1, 'fat'],
  [-1, 'lean'],
];

/** Paint pork belly. `y` is 0..1 from bottom to skin; x and z locate the fibres. */
function paintBelly(d: Parameters<Painter>[2], x: number, y: number, z: number, k: Doneness, seed: number): void {
  const c = BELLY[k];
  const wavy = y + noise(x * 5 + seed, z * 5, seed) * 0.035 + noise(x * 14, z * 14, seed + 4) * 0.014;
  let i = BANDS.findIndex(([from]) => wavy > from);
  if (i < 0) i = BANDS.length - 1;
  const kind = BANDS[i]![1];
  const top = i === 0 ? 1.1 : BANDS[i - 1]![0];
  const edge = Math.min(wavy - BANDS[i]![0], top - wavy); // distance to the nearest seam between layers
  d.c.copy(ink(c[kind]));
  if (kind === 'lean') {
    const fibre = noise(x * 9 + seed, y * 46, z * 9) * 0.6 + noise(x * 30, y * 90, z * 30) * 0.4;
    over(d, c.deep, smoothstep(0.02, 0.55, fibre) * 0.75);
    over(d, c.fat, ridge(x * 4 + seed, y * 13, z * 4, 7) * (k === 'braised' ? 0.35 : 0.7));
    d.push = -0.006 + fibre * 0.003;
  } else if (kind === 'fat') {
    over(d, c.lean, smoothstep(0.25, 0.6, fbm(x * 6, y * 22, z * 6 + seed)) * 0.35);
    d.push = 0.004 + smoothstep(0, 0.04, edge) * 0.004;
  } else {
    over(d, c.deep, 0.12 + Math.max(0, noise(x * 22, 0, z * 22)) * 0.3);
    d.push = noise(x * 24, 2, z * 24) * 0.003;
  }
  d.shade = 0.8 + 0.2 * smoothstep(0, 0.025, edge);
}

const bellySkin = (k: Doneness) =>
  flesh(
    k === 'braised'
      ? { rough: 0.24, coat: 0.9, soft: 0.8, grain: 34, relief: 0.12, mottle: 0.3, tint: '#b06a3a' }
      : {
          rough: k === 'raw' ? 0.36 : 0.46,
          coat: k === 'raw' ? 0.5 : 0.25,
          soft: 0.85,
          grain: 40,
          relief: 0.1,
          mottle: 0.22,
          tint: '#e9b9a4',
        },
  );

export function porkCube(k: Doneness, s = 0.4, seed = 1): THREE.Mesh {
  const g = sculpt(`belly${k}${s}${seed}`, chunk(s, s * 0.98, s * 0.94, s * 0.11, s / 26), (p, _n, d) => {
    paintBelly(d, p.x / s, p.y / (s * 0.98) + 0.5, p.z / s, k, seed * 3.7);
    d.push = d.push * (s / 0.4) + noise((p.x / s) * 2 + seed, (p.y / s) * 2, (p.z / s) * 2) * s * 0.04;
    // cooked meat shrinks and rounds off
    if (k !== 'raw') p.multiplyScalar(1 - 0.06 * noise(p.x * 9, seed, p.z * 9));
  });
  return mesh(g, bellySkin(k), [0, s * 0.49, 0]);
}

/** Boiled belly, sliced and fanned out. */
export function boiledSlices(): THREE.Group {
  const g = group();
  for (let i = 0; i < 6; i++) {
    const w = 0.5;
    const h = 0.34;
    const q = sculpt(`boiled${i}`, chunk(0.05, h, w, 0.016, 0.015), (p, _n, d) => {
      paintBelly(d, p.z / w, p.y / h + 0.5, i * 0.3, 'done', 2 + i * 0.12);
      p.x += noise(p.y * 5, p.z * 5, i) * 0.014;
    });
    g.add(
      mesh(q, bellySkin('done'), [0, 0.05 + i * 0.028, 0.32 - i * 0.13], undefined, [
        0.2,
        Math.PI / 2 + i * 0.05 - 0.12,
        Math.PI / 2 - 0.2,
        'YXZ',
      ] as never),
    );
  }
  return g;
}

/** Thin strips of pork belly, raw or fresh off the charcoal. */
export function rasher(k: 'raw' | 'grilled', seed = 1): THREE.Mesh {
  const L = 0.9;
  const W = 0.25;
  const g = sculpt(`rasher${k}${seed}`, chunk(L, 0.042, W, 0.016, 0.014), (p, _n, d) => {
    const across = p.z / W + 0.5 + noise(p.x * 3, seed) * 0.05;
    paintBelly(d, p.x * 2.4, across, p.y, k === 'raw' ? 'raw' : 'braised', seed * 2.1);
    if (k === 'grilled') {
      const bar = Math.abs(((p.x * 3.2 + p.z * 1.6 + 20) % 1) - 0.5);
      over(d, '#1d0a05', smoothstep(0.13, 0.04, bar) * 0.75);
      over(d, '#d98a3e', smoothstep(0.1, 0.6, noise(p.x * 8, seed, p.z * 12)) * 0.5);
      over(d, '#1d0a05', smoothstep(0.36, 0.5, Math.abs(p.z / W)) * 0.45);
    }
    d.push *= 0.8;
    p.y += Math.sin(p.x * 8 + seed) * 0.03 + Math.cos(p.z * 9 + p.x * 4) * 0.012;
    p.z += Math.sin(p.x * 4 + seed * 2) * 0.02;
  });
  return mesh(g, bellySkin(k === 'raw' ? 'raw' : 'braised'));
}
export const rashers = (): THREE.Group =>
  group(
    ...[0, 1, 2, 3].map((i) => {
      const m = rasher('raw', i + 1);
      m.position.set((i % 2) * 0.05 - 0.02, 0.06 + i * 0.03, (i - 1.5) * 0.19);
      m.rotation.set(0.12, 0.1 * (i - 1.5), 0);
      return m;
    }),
  );

const beefSkin = (o: Parameters<typeof flesh>[0] = {}) =>
  flesh({ rough: 0.34, coat: 0.5, soft: 0.9, grain: 42, relief: 0.12, mottle: 0.3, tint: '#d98a80', ...o });

/** Brisket: long fibres, a fat cap, silver skin. */
export function brisket(): THREE.Group {
  const g = sculpt('brisket', chunk(0.92, 0.36, 0.56, 0.1, 0.02), (p, n, d) => {
    const fibre = noise(p.x * 3, p.y * 34, p.z * 34) * 0.6 + noise(p.x * 8, p.y * 70, p.z * 70) * 0.4;
    d.c.copy(ink('#a22c2e'));
    over(d, '#5e1119', smoothstep(0, 0.6, fibre) * 0.7);
    over(d, '#f2d3bd', ridge(p.x * 2.4, p.y * 7, p.z * 7, 6) * 0.8);
    const cap = smoothstep(0.1, 0.17, p.y + noise(p.x * 4, 3, p.z * 4) * 0.09 - p.z * 0.35);
    over(d, '#f6e2c8', cap);
    over(d, '#d98d76', cap * smoothstep(0.1, 0.6, fbm(p.x * 7, p.y * 7, p.z * 7)) * 0.55);
    d.push = fibre * 0.006 * (1 - cap) + cap * 0.012 + noise(p.x * 3, p.y * 3, p.z * 3) * 0.05;
    d.shade = 0.86 + 0.14 * n.y;
  });
  return group(mesh(g, beefSkin(), [0, 0.2, 0]));
}

const sliceOutline = (seed: number, w: number, h: number) => (a: number) => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const r = 1 / Math.pow(Math.pow(Math.abs(c / w), 2.6) + Math.pow(Math.abs(s / h), 2.6), 1 / 2.6);
  return r * (1 + noise(c * 1.6 + seed, s * 1.6, seed) * 0.22);
};
/** A slice of beef that drapes: raw (rosy, marbled) or simmered brisket (grey-brown, stringy). */
export function beefSlice(k: 'raw' | 'done', seed = 1): THREE.Mesh {
  const raw = k === 'raw';
  const w = raw ? 0.3 : 0.28;
  const h = raw ? 0.2 : 0.16;
  const g = sculpt(
    `beef${k}${seed}`,
    puck(sliceOutline(seed, w, h), raw ? 0.016 : 0.02, 22, 84, 0.3),
    (p, _n, d, _u, v) => {
      const rim = v > 1 ? 2 - v : v;
      const fibre = noise(p.x * 46, seed, p.z * 10) * 0.6 + noise(p.x * 90, seed, p.z * 22) * 0.4;
      d.c.copy(ink(raw ? '#b5202f' : '#8c5f49'));
      over(d, raw ? '#e0606a' : '#b98a70', smoothstep(-0.1, 0.6, fibre) * 0.6);
      over(d, raw ? '#6f0d1c' : '#5c3626', smoothstep(0.1, 0.6, -fibre) * 0.45);
      over(d, raw ? '#ffe3d8' : '#e6cbac', ridge(p.x * 8 + seed * 5, seed, p.z * 8, 13) * 0.85);
      over(d, raw ? '#fff0e4' : '#ecd6b4', smoothstep(0.9, 1, rim) * smoothstep(-0.1, 0.15, p.z) * 0.9);
      const drape = raw ? 0.045 : 0.016;
      p.y += Math.sin(p.x * 11 + seed * 2) * drape + Math.cos(p.z * 14 + seed) * drape * 0.7;
      d.push = fibre * 0.002;
    },
  );
  return mesh(g, beefSkin({ side: THREE.DoubleSide, thin: raw ? 0.5 : 0.1, coat: raw ? 0.6 : 0.4 }));
}
/** Raw slices folded over each other like a butcher's fan. */
export function rawBeef(): THREE.Group {
  const g = group();
  const r = rng(5);
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4;
    const q = i < 5 ? 0.25 : 0.1;
    const s = beefSlice('raw', (i % 4) + 1);
    s.position.set(Math.cos(a) * q, 0.06 + i * 0.022, Math.sin(a) * q * 0.85);
    s.rotation.set((r() - 0.5) * 0.35, -a + r(), (r() - 0.5) * 0.35);
    g.add(s);
  }
  return g;
}
export function cookedBeef(): THREE.Group {
  const g = group();
  // thin slices fanned out, each resting on the one before
  for (let i = 0; i < 7; i++) {
    const s = beefSlice('done', (i % 3) + 1);
    s.position.set(i * 0.095 - 0.29, 0.05 + i * 0.016, Math.sin(i * 1.3) * 0.04);
    s.rotation.set(0.05, Math.PI / 2 - 0.25 + i * 0.07, 0.3);
    g.add(s);
  }
  return g;
}

/** Minced meat: strands straight out of the grinder, lean and fat mixed. */
export function mince(lean: string, n: number, seed = 9, deep = '#8c2226'): THREE.Group {
  const strand = (k: number) =>
    sculpt(
      `strand${lean}${k}`,
      limb(
        [
          [-0.1, 0, 0],
          [-0.035, 0.03 - k * 0.02, 0.03],
          [0.035, 0.005, -0.025 + k * 0.02],
          [0.1, 0.015, 0.02],
        ],
        (t) => 0.026 * (0.75 + 0.25 * Math.sin(t * Math.PI)) * (1 + 0.1 * Math.sin(t * 30)),
        16,
        8,
      ),
      (p, _n, d) => {
        d.c.copy(ink(lean));
        over(d, deep, smoothstep(0, 0.6, noise(p.x * 26, p.y * 26, k)) * 0.5);
        over(d, '#ffe6da', ridge(p.x * 9 + k * 3, p.y * 9, p.z * 9, 5) * 0.9);
      },
    );
  const heap: Place = (i, o, r) => {
    const a = i * 2.4;
    const q = Math.sqrt(i / n) * 0.43;
    o.position.set(
      Math.cos(a) * q,
      0.03 + r() * 0.02 + 0.21 * Math.sqrt(Math.max(0, 1 - (q / 0.44) ** 2)),
      Math.sin(a) * q,
    );
    o.rotation.set((r() - 0.5) * 0.9, r() * TAU, (r() - 0.5) * 0.9);
    o.scale.setScalar(0.8 + r() * 0.55);
  };
  const core = sculpt(
    'mincecore',
    () => new THREE.SphereGeometry(1, 40, 24),
    (p, _n, d) => {
      p.y = Math.max(0, p.y);
      d.c.copy(ink(lean));
      d.shade = 0.6;
    },
  );
  const m = beefSkin({ rough: 0.4, mottle: 0.35, coat: 0.35 });
  return group(
    mesh(core, m, [0, 0, 0], [0.34, 0.2, 0.34]),
    scatter(strand(0), m, Math.ceil(n / 2), (i, o, r) => heap(i * 2, o, r), seed),
    scatter(strand(1), m, Math.floor(n / 2), (i, o, r) => heap(i * 2 + 1, o, r), seed + 1),
  );
}

/** Pork patty, raw-seasoned or charred. */
export function patty(k: 'raw' | 'grilled', seed = 1): THREE.Mesh {
  const done = k === 'grilled';
  const g = sculpt(
    `patty${k}${seed}`,
    puck((a) => 0.29 * (1 + noise(Math.cos(a) * 2 + seed, Math.sin(a) * 2) * 0.12), 0.17, 22, 72, 0.75),
    (p, _n, d, _u, v) => {
      const lump = fbm(p.x * 11 + seed, p.y * 11, p.z * 11);
      d.c.copy(ink(done ? '#7c3814' : '#b9705a'));
      over(d, done ? '#c8752c' : '#dba08a', smoothstep(0, 0.6, lump) * 0.7);
      over(d, done ? '#2a0f06' : '#8a3f34', smoothstep(0.05, 0.6, -lump) * 0.7);
      const fleck = noise(p.x * 34 + seed, p.y * 34, p.z * 34);
      over(d, done ? '#37511f' : '#5b8a3a', smoothstep(0.46, 0.56, fleck) * 0.85);
      if (done && v < 1) {
        const bar = Math.abs(((p.x * 6.2 + p.z * 1.1 + 20) % 1) - 0.5);
        over(d, '#160805', smoothstep(0.19, 0.08, bar) * 0.92);
        d.push -= smoothstep(0.19, 0.08, bar) * 0.008;
      }
      if (done) over(d, '#1d0b05', smoothstep(0.82, 1, v > 1 ? 2 - v : v) * 0.6);
      d.push += lump * 0.022;
      p.y += (1 - Math.min(1, (p.x * p.x + p.z * p.z) / 0.09)) * 0.03 * Math.sign(p.y);
      d.shade = 0.75 + 0.25 * smoothstep(-0.5, 0.2, lump);
    },
  );
  return mesh(
    g,
    flesh(
      done
        ? { rough: 0.3, coat: 0.85, soft: 0.5, grain: 30, relief: 0.3, mottle: 0.4, tint: '#8a4a22' }
        : { rough: 0.44, coat: 0.35, soft: 0.8, grain: 30, relief: 0.25, mottle: 0.3, tint: '#c98a78' },
    ),
  );
}

/** Beef marrow bone cut across: hard ring, soft marrow, scraps of meat left by the butcher. */
export function marrowBone(len: number, seed = 1): THREE.Group {
  const R = 0.15;
  const shaft = sculpt(
    `shaft${len}${seed}`,
    limb(
      [
        [-len, 0, 0],
        [-len * 0.4, 0.012, 0.01],
        [len * 0.4, 0, -0.01],
        [len, 0.01, 0],
      ],
      (t) => R * (1 + 0.42 * Math.pow(Math.abs(t - 0.5) * 2, 3)),
      60,
      40,
      0.86,
    ),
    (p, _n, d, u, v) => {
      d.c.copy(ink('#ecdcbd'));
      over(d, '#c79f74', smoothstep(0, 0.6, fbm(p.x * 6, p.y * 6, p.z * 6 + seed)) * 0.55);
      const scrap = smoothstep(
        0.08,
        0.3,
        noise(p.x * 4.5 + seed * 3, v * 4, seed) + noise(p.x * 14, p.y * 14, p.z * 14) * 0.25,
      );
      over(d, '#a83232', scrap);
      over(d, '#f3d2bd', scrap * ridge(p.x * 9, p.y * 9, p.z * 9, 5) * 0.8);
      const open = smoothstep(0, 0.06, u) * smoothstep(1, 0.94, u);
      d.push = (scrap * 0.018 + noise(p.x * 18, p.y * 18, p.z * 18) * 0.003) * open;
    },
  );
  const end = sculpt(
    `marrow${seed}`,
    puck(() => 1, 0.02, 26, 64, 0.1),
    (p, _n, d, _u, v) => {
      const rough = noise(p.x * 7, seed, p.z * 7) * 0.05;
      const r = (v > 1 ? 2 - v : v) + rough;
      d.c.copy(ink('#f3e7cd'));
      over(d, '#d9b98e', smoothstep(0.78, 0.6, r) * 0.6); // spongy ring
      over(d, '#e8a08a', smoothstep(0.62, 0.55, r));
      over(d, '#b9463c', smoothstep(0.1, 0.6, fbm(p.x * 4, seed, p.z * 4)) * smoothstep(0.62, 0.5, r) * 0.8);
      d.push = -smoothstep(0.64, 0.56, r) * 0.04;
    },
  );
  const bone = flesh({ rough: 0.5, coat: 0.25, soft: 0.5, grain: 22, relief: 0.06, mottle: 0.25, tint: '#e0bfa0' });
  const g = group(mesh(shaft, bone));
  for (const s of [-1, 1]) {
    const e = mesh(
      end,
      bone,
      [s * (len + 0.004), s > 0 ? 0.01 : 0, 0],
      [R * 1.24, 1, R * 1.44],
      [0, 0, (-s * Math.PI) / 2],
    );
    g.add(e);
  }
  g.position.y = R * 1.15;
  return group(g);
}
