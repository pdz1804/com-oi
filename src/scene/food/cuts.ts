/** Cuts with a shape of their own: beef shank, pork hock, blade chop, shoulder steak and steamed pork roll. */
import * as THREE from 'three';
import { at, flesh, group, mesh, scatter, TAU } from '../kit.ts';
import { fbm, noise, ridge, smoothstep } from '../noise.ts';
import { ink, limb, over, puck, sculpt, type Painter } from '../sculpt.ts';

type Cooked = 'raw' | 'done';
type Dab = Parameters<Painter>[2];

const meatSkin = (o: Parameters<typeof flesh>[0] = {}) =>
  flesh({ rough: 0.34, coat: 0.5, soft: 0.9, grain: 40, relief: 0.12, mottle: 0.28, tint: '#d98a80', ...o });

const TONE = {
  raw: { lean: '#b5323a', light: '#dd6f6a', deep: '#741722', fat: '#f7e3cf', skin: '#efcbb2', bone: '#f1e4cd' },
  done: { lean: '#8f5c46', light: '#bb8a6c', deep: '#56301f', fat: '#ecd6b4', skin: '#d8a877', bone: '#e3cfab' },
};

/** Lobes of muscle with pale sinew between them, seen on a cut face. */
function paintMuscle(d: Dab, x: number, z: number, k: Cooked, seed: number, sinew = 0.8): void {
  const t = TONE[k];
  const fibre = noise(x * 40, seed, z * 40) * 0.6 + noise(x * 80, seed, z * 80) * 0.4;
  d.c.copy(ink(t.lean));
  over(d, t.light, smoothstep(-0.1, 0.6, fibre) * 0.55);
  over(d, t.deep, smoothstep(0.1, 0.6, -fibre) * 0.4);
  over(d, k === 'raw' ? '#f3d9cc' : '#dcb98f', ridge(x * 3.4 + seed, seed, z * 3.4, 9) * sinew);
}

// ---- Beef shank ----

/** Boneless shank: a spindle of muscle in silver skin, one end trimmed flat. */
export function beefShank(k: Cooked = 'raw', seed = 1): THREE.Group {
  const t = TONE[k];
  const body = sculpt(
    `shank${k}${seed}`,
    limb(
      [
        [-0.46, 0.2, 0],
        [-0.2, 0.22, 0.03],
        [0.15, 0.21, 0.0],
        [0.48, 0.13, -0.05],
      ],
      (u) => 0.07 + 0.145 * Math.pow(Math.sin(Math.min(1, u * 0.8 + 0.2) * Math.PI), 0.75),
      70,
      44,
      0.92,
    ),
    (_p, n, d, u, v) => {
      const groove = Math.abs(Math.sin(v * Math.PI * 3 + noise(u * 2, seed) * 1.2)); // muscles run along the shank
      const fibre = noise(u * 5, v * 46, seed) * 0.6 + noise(u * 12, v * 90, seed) * 0.4;
      d.c.copy(ink(t.lean));
      over(d, t.light, smoothstep(0, 0.6, fibre) * 0.5);
      over(d, t.deep, smoothstep(0.35, 0.05, groove) * 0.6);
      over(d, t.fat, ridge(u * 2 + seed, v * 8, seed, 6) * 0.65);
      over(d, k === 'raw' ? '#d9b9c0' : '#c89c78', smoothstep(0.1, 0.5, fbm(u * 3, v * 5, seed)) * 0.55); // silver skin
      over(d, t.fat, smoothstep(0.86, 0.98, u) * 0.8); // tendon at the thin end
      d.push = -smoothstep(0.35, 0, groove) * 0.018 + fibre * 0.004;
      d.shade = 0.86 + 0.14 * n.y;
    },
  );
  const face = sculpt(
    `shankface${k}`,
    puck((a) => 0.15 * (1 + 0.06 * Math.cos(a * 3)), 0.02, 22, 64, 0.3),
    (p, _n, d, _u, v) => {
      paintMuscle(d, p.x * 2.6, p.z * 2.6, k, 4, 1);
      over(d, t.fat, smoothstep(0.88, 1, v > 1 ? 2 - v : v) * 0.8);
    },
  );
  return group(
    mesh(body, meatSkin({ tint: k === 'raw' ? '#d98a80' : '#b98560' })),
    mesh(face, meatSkin({ coat: 0.7 }), [-0.462, 0.2, 0], undefined, [0, 0, Math.PI / 2]),
  );
}
/** Simmered shank, sliced thin. Clear tendon runs through the lean like the veins of a leaf. */
export function shankSlices(n = 6): THREE.Group {
  const g = group();
  for (let i = 0; i < n; i++) {
    const seed = (i % 3) + 1;
    const q = sculpt(
      `shankslice${seed}`,
      puck((a) => 0.185 * (1 + 0.16 * Math.cos(a * 2 + seed) + 0.07 * Math.cos(a * 3 + seed)), 0.02, 26, 84, 0.3),
      (p, _n, d, _u, v) => {
        const rim = v > 1 ? 2 - v : v;
        paintMuscle(d, p.x * 2.2, p.z * 2.2, 'done', seed * 3, 0);
        const tendon = ridge(p.x * 4.6 + seed * 4, seed, p.z * 4.6, 7);
        over(d, '#e9bd7c', smoothstep(0.15, 0.75, tendon) * 0.95);
        over(d, '#5a3222', smoothstep(0.9, 1, rim) * 0.6);
        p.y += Math.sin(p.x * 9 + seed) * 0.012;
        d.push = -tendon * 0.003;
      },
    );
    g.add(
      mesh(
        q,
        meatSkin({ side: THREE.DoubleSide, coat: 0.65, rough: 0.26, tint: '#b98560' }),
        [i * 0.1 - n * 0.05 + 0.05, 0.05 + i * 0.014, Math.sin(i * 1.4) * 0.04],
        undefined,
        [0.06, i * 0.4, 0.28],
      ),
    );
  }
  return g;
}

// ---- Pork hock ----

/** Hock sawn across: skin, fat, a ring of lean and two bones. */
export function hockRound(k: Cooked = 'raw', seed = 1, R = 0.34, h = 0.24): THREE.Group {
  const t = TONE[k];
  const pale = k === 'raw';
  const round = (a: number) => R * (1 + 0.05 * Math.cos(a * 2 + seed) + 0.03 * Math.sin(a * 3 + seed * 2));
  const body = sculpt(`hock${k}${seed}${R}`, puck(round, h, 34, 96, 0.22), (p, _n, d, u, v) => {
    const top = v < 1;
    const r = Math.hypot(p.x, p.z) / round(u * TAU);
    const wavy = r + noise(p.x * 6 + seed, seed, p.z * 6) * 0.05;
    paintMuscle(d, p.x * 1.7, p.z * 1.7, k, seed * 2.3, 0.9);
    if (pale)
      over(d, '#e48f86', 0.35); // pork is paler than beef
    else over(d, '#c79a78', 0.45);
    over(d, t.fat, smoothstep(0.7, 0.76, wavy));
    over(d, t.skin, smoothstep(0.9, 0.94, wavy));
    const side = Math.abs(p.y) < h * 0.46 && r > 0.94;
    if (side) {
      d.c.copy(ink(t.skin));
      over(d, pale ? '#d99a83' : '#a8672f', smoothstep(0, 0.6, fbm(p.x * 5, p.y * 9, p.z * 5 + seed)) * 0.5);
    }
    for (const [bx, bz, br] of [
      [0.04, -0.03, 0.115],
      [-0.14, 0.1, 0.06],
    ] as const) {
      const q = Math.hypot(p.x / R - bx / 0.34, p.z / R - bz / 0.34) * 0.34;
      over(d, t.bone, smoothstep(br + 0.012, br - 0.006, q));
      over(d, pale ? '#c9605a' : '#8c5638', smoothstep(br * 0.62, br * 0.45, q) * 0.85); // marrow
      if (top) d.push += smoothstep(br + 0.012, br - 0.01, q) * 0.014 - smoothstep(br * 0.6, br * 0.4, q) * 0.02;
    }
    d.push += noise(p.x * 9, p.y * 9, p.z * 9 + seed) * 0.008;
  });
  return group(
    mesh(body, meatSkin(pale ? { tint: '#eab9a4', soft: 1 } : { tint: '#c99460', rough: 0.24, coat: 0.85, soft: 1 }), [
      0,
      h / 2,
      0,
    ]),
  );
}

// ---- Pork chop ----

const chopOutline = (a: number) => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  // broad eye of meat on one side, curling into a narrow tail
  return 0.36 * (1 + 0.3 * c + 0.12 * Math.cos(a * 2 - 0.5) - 0.1 * Math.max(0, s) * (1 - c) * 0.6);
};
/** Dark bars left by the grill wires. */
const charBars = (d: Dab, x: number, z: number, strength: number) => {
  const bar = Math.abs(((x * 5.4 + z * 1.4 + 20) % 1) - 0.5);
  over(d, '#180a05', smoothstep(0.2, 0.07, bar) * strength);
  d.push -= smoothstep(0.2, 0.07, bar) * 0.005;
};
/** Bone-in blade chop. Grilled, it carries char bars and bits of lemongrass from the marinade. */
export function porkChop(k: 'raw' | 'grilled', seed = 1): THREE.Mesh {
  const raw = k === 'raw';
  const g = sculpt(`chop${k}${seed}`, puck(chopOutline, 0.1, 40, 110, 0.5), (p, _n, d, u, v) => {
    const rim = v > 1 ? 2 - v : v;
    const edge = rim + noise(p.x * 7 + seed, seed, p.z * 7) * 0.05;
    const fibre = noise(p.x * 34, seed, p.z * 12) * 0.6 + noise(p.x * 70, seed, p.z * 26) * 0.4;
    d.c.copy(ink(raw ? '#d8726a' : '#8a3f16'));
    over(d, raw ? '#eea79a' : '#c8772c', smoothstep(-0.1, 0.6, fibre + fbm(p.x * 3, seed, p.z * 3) * 0.6) * 0.65);
    over(d, raw ? '#b34848' : '#4f1f0a', smoothstep(0.1, 0.6, -fibre) * 0.45);
    over(d, raw ? '#fbeadb' : '#d79a52', ridge(p.x * 3.2 + seed, seed, p.z * 3.2, 8) * 0.8);
    const back = Math.cos(u * TAU + 0.9);
    over(d, raw ? '#fbeedd' : '#d08a3c', smoothstep(0.82, 0.88, edge) * smoothstep(-0.2, 0.3, back)); // fat along the back
    // the blade bone lies near the narrow end
    const bx = p.x + 0.16;
    const bz = p.z + 0.02 + bx * 0.5;
    const bone = Math.hypot(bx * 0.75, bz * 2.3);
    over(d, raw ? '#f4ead6' : '#dcc094', smoothstep(0.125, 0.105, bone));
    over(d, raw ? '#c98a80' : '#8c5a34', smoothstep(0.07, 0.04, bone) * 0.7);
    if (v < 1) d.push += smoothstep(0.13, 0.1, bone) * 0.012;
    if (!raw) {
      if (v < 1) charBars(d, p.x, p.z, 0.75 * (1 - smoothstep(0.125, 0.105, bone) * 0.5));
      over(d, '#1d0b05', smoothstep(0.88, 1, rim) * 0.65);
      const bit = noise(p.x * 30 + seed, p.y * 30, p.z * 30);
      over(d, '#d9b65c', smoothstep(0.42, 0.52, bit) * 0.8);
      d.push += smoothstep(0.42, 0.52, bit) * 0.006;
    }
    d.push += noise(p.x * 5 + seed, p.y * 5, p.z * 5) * 0.014;
    p.y += Math.sin(p.x * 4 + seed) * 0.012;
  });
  return mesh(
    g,
    meatSkin(
      raw
        ? { tint: '#eab0a0' }
        : { rough: 0.28, coat: 0.85, soft: 0.5, grain: 30, relief: 0.25, mottle: 0.4, tint: '#8a4a22' },
    ),
  );
}
export const chops = (k: 'raw' | 'grilled'): THREE.Group => {
  const [a, b] = [porkChop(k, 1), porkChop(k, 2)];
  a.position.set(-0.04, 0.07, -0.1);
  b.position.set(0.06, 0.17, 0.14);
  b.rotation.set(0.12, 0.5, 0);
  return group(a, b);
};

// ---- Shoulder steak ----

/** Thin pieces of shoulder: rosy and marbled, or lacquered brown off the grill. */
export function shoulder(k: 'raw' | 'grilled', n = 4): THREE.Group {
  const raw = k === 'raw';
  const g = group();
  for (let i = 0; i < n; i++) {
    const seed = (i % 3) + 1;
    const q = sculpt(
      `shoulder${k}${seed}`,
      puck(
        (a) => {
          const c = Math.cos(a) / 0.27;
          const s = Math.sin(a) / 0.18;
          return (
            Math.pow(Math.pow(Math.abs(c), 3) + Math.pow(Math.abs(s), 3), -1 / 3) * (1 + 0.1 * Math.sin(a * 3 + seed))
          );
        },
        0.065,
        24,
        84,
        0.5,
      ),
      (p, _n, d, _u, v) => {
        const rim = v > 1 ? 2 - v : v;
        const fibre = noise(p.x * 14, seed, p.z * 42) * 0.6 + noise(p.x * 30, seed, p.z * 80) * 0.4;
        d.c.copy(ink(raw ? '#cf5f5b' : '#7c3512'));
        over(d, raw ? '#eb9a8e' : '#c06d28', smoothstep(-0.1, 0.6, fibre) * 0.6);
        over(d, raw ? '#a33b41' : '#42190a', smoothstep(0.1, 0.6, -fibre) * 0.5);
        over(d, raw ? '#fbe9da' : '#d89448', ridge(p.x * 5 + seed * 3, seed, p.z * 5, 7) * 0.9);
        if (!raw) {
          if (v < 1) charBars(d, p.x * 1.2, p.z, 0.6);
          over(d, '#1b0a05', smoothstep(0.86, 1, rim) * 0.6);
          over(d, '#dcbc66', smoothstep(0.44, 0.53, noise(p.x * 32, seed, p.z * 32)) * 0.8);
        }
        p.y += Math.sin(p.x * 8 + seed * 2) * 0.016 + Math.cos(p.z * 10) * 0.01;
        d.push += fibre * 0.003;
      },
    );
    const m = mesh(
      q,
      meatSkin(
        raw
          ? { tint: '#e9a89a' }
          : { rough: 0.24, coat: 0.95, soft: 0.5, grain: 30, relief: 0.2, mottle: 0.35, tint: '#8a4a22' },
      ),
    );
    m.position.set((i % 2) * 0.2 - 0.1, 0.05 + i * 0.045, (i - (n - 1) / 2) * 0.17);
    m.rotation.set(0.1, i * 0.55 - 0.6, (i % 2 ? -1 : 1) * 0.06);
    g.add(m);
  }
  return g;
}

// ---- Steamed pork roll ----

const ROLL = { pale: '#f0dcc4', pore: '#d9b99a', rim: '#e6c9a4' };
const paintRoll = (d: Dab, x: number, y: number, z: number, rim: number) => {
  d.c.copy(ink(ROLL.pale));
  over(d, '#f9eddc', smoothstep(0, 0.6, fbm(x * 5, y * 5, z * 5)) * 0.6);
  const pore = smoothstep(0.42, 0.55, noise(x * 26, y * 26, z * 26)); // tiny steam holes
  over(d, ROLL.pore, pore * 0.75);
  over(d, ROLL.rim, smoothstep(0.93, 1, rim) * 0.9);
  d.push = -pore * 0.006;
};
const rollSkin = () =>
  flesh({ rough: 0.34, coat: 0.4, soft: 1, grain: 46, relief: 0.06, mottle: 0.12, tint: '#f2d9bc' });
const rollSlice = (R: number) =>
  sculpt(
    `giosplice${R}`,
    puck(() => R, 0.045, 24, 64, 0.2),
    (p, _n, d, _u, v) => paintRoll(d, p.x, p.y, p.z, v > 1 ? 2 - v : v),
  );
/** Chả lụa: the log still in its banana leaf at one end, two slices cut from the other. */
export function porkRoll(): THREE.Group {
  const R = 0.2;
  const log = sculpt(
    'giolog',
    limb(
      [
        [-0.3, 0, 0],
        [0, 0, 0],
        [0.3, 0, 0],
      ],
      () => R,
      40,
      48,
    ),
    (p, _n, d) => paintRoll(d, p.x, p.y, p.z, 1),
  );
  const leaf = sculpt(
    'gioleaf',
    limb(
      [
        [-0.5, 0, 0],
        [-0.36, 0, 0],
        [0.02, 0, 0],
      ],
      (t) => (t < 0.16 ? 0.11 + t * 0.64 : R + 0.014 + (t > 0.92 ? (t - 0.92) * 0.12 : 0)),
      60,
      56,
    ),
    (_p, _n, d, u, v) => {
      const vein = Math.abs(((v * 26) % 1) - 0.5);
      d.c.copy(ink('#4d6f2c'));
      over(d, '#7f9a44', smoothstep(0.2, 0.5, noise(u * 3, v * 6, 2)) * 0.7);
      over(d, '#2f4a1c', smoothstep(0.12, 0.02, vein) * 0.5);
      over(d, '#8a6a34', smoothstep(0.94, 1, u) * 0.7);
      d.push = -smoothstep(0.1, 0, vein) * 0.003 + noise(u * 6, v * 8, 4) * 0.008;
    },
  );
  const string = sculpt(
    'giostring',
    () => new THREE.TorusGeometry(R + 0.022, 0.01, 8, 60).rotateY(Math.PI / 2),
    (_p, _n, d) => d.c.copy(ink('#d8b66a')),
  );
  const g = group(
    at(group(mesh(log, rollSkin())), 0.08, R, -0.08),
    at(
      group(mesh(leaf, flesh({ rough: 0.5, coat: 0.25, soft: 0.4, grain: 30, relief: 0.1, side: THREE.DoubleSide }))),
      0.08,
      R + 0.002,
      -0.08,
    ),
  );
  for (const x of [-0.22, -0.02]) g.add(mesh(string, flesh({ rough: 0.8, coat: 0 }), [x + 0.02, R + 0.002, -0.08]));
  g.add(
    mesh(rollSlice(R), rollSkin(), [0.16, 0.03, 0.3], undefined, [0, 0.4, 0.04]),
    mesh(rollSlice(R), rollSkin(), [0.4, 0.07, 0.26], undefined, [0, 1, -0.16]),
  );
  return g;
}
/** Slices of pork roll leaning on each other. */
export const rollSlices = (n = 5): THREE.Group =>
  group(
    scatter(
      rollSlice(0.19),
      rollSkin(),
      n,
      (i, o) => {
        o.position.set((i - (n - 1) / 2) * 0.13, 0.07 + i * 0.012, Math.sin(i * 1.8) * 0.03);
        o.rotation.set(0.08, i * 0.7, 0.34);
      },
      3,
    ),
  );
