/** Bread, tofu, broken rice, thick noodles and steamed rice sheets. */
import * as THREE from 'three';
import { clamp, flesh, group, mesh, scatter, TAU, type Place } from '../kit.ts';
import { fbm, noise, smoothstep } from '../noise.ts';
import { ball, chunk, ink, limb, over, puck, sculpt, type Painter } from '../sculpt.ts';
import { noodleNest } from './staples.ts';

type Dab = Parameters<Painter>[2];

// ---- Bread ----

const crustSkin = () =>
  flesh({ rough: 0.46, coat: 0.22, soft: 0.5, grain: 34, relief: 0.14, mottle: 0.3, tint: '#b3692a' });
const crumbSkin = () =>
  flesh({ rough: 0.9, coat: 0, soft: 0.9, grain: 30, relief: 0.35, mottle: 0.12, tint: '#f0deb8' });

const LOAF = 0.52;
const loafRadius = (t: number) => 0.185 * Math.pow(Math.max(0, Math.sin(clamp(t) * Math.PI)), 0.46);
const paintCrust = (d: Dab, x: number, up: number, z: number) => {
  const bake = fbm(x * 3, up * 2, z * 3);
  d.c.copy(ink('#d68f3c'));
  over(d, '#f0bf72', smoothstep(0, 0.6, bake) * 0.65);
  over(d, '#a85a1c', smoothstep(0.35, 1, up) * 0.55 + smoothstep(0.1, 0.6, -bake) * 0.3);
  over(d, '#e9c88e', smoothstep(-0.35, -0.9, up) * 0.8); // pale underside
  const blister = smoothstep(0.3, 0.5, noise(x * 30, up * 8, z * 30));
  over(d, '#f4d096', blister * 0.35);
  d.push += blister * 0.003;
  return bake;
};
/** Vietnamese loaf: short, light, one long split along the top where the crust burst open. */
export function loaf(): THREE.Group {
  const g = sculpt(
    'loaf',
    limb(
      [
        [-LOAF, 0, 0],
        [-LOAF * 0.4, 0.012, 0],
        [LOAF * 0.4, 0.012, 0],
        [LOAF, 0, 0],
      ],
      loafRadius,
      90,
      60,
    ),
    (p, n, d) => {
      const bake = paintCrust(d, p.x, n.y, p.z);
      // the split: pale torn crumb with a raised ear on one side
      const line = p.z + Math.sin(p.x * 5) * 0.02 - 0.01;
      const along = smoothstep(LOAF * 0.82, LOAF * 0.6, Math.abs(p.x));
      const torn = smoothstep(0.052, 0.03, Math.abs(line) + noise(p.x * 14, 1) * 0.014) * along * (n.y > 0 ? 1 : 0);
      over(d, '#f2cf92', torn * 0.85);
      over(d, '#fbe6bd', torn * smoothstep(0, 0.5, noise(p.x * 26, 2, p.z * 26)) * 0.7);
      const ear = smoothstep(0.03, 0, Math.abs(line - 0.058)) * along * (n.y > 0 ? 1 : 0);
      over(d, '#7c3d10', ear * 0.8);
      d.push += ear * 0.022 - torn * 0.012 + bake * 0.008;
      p.y = p.y * 0.86 + 0.155;
      if (p.y < 0.02) p.y = 0.02 - (0.02 - p.y) * 0.3;
    },
  );
  return group(mesh(g, crustSkin()));
}
/**
 * Loaf slit along one side and opened flat on its hinge, crumb side up, so the filling can be laid on it.
 * Both halves come from one lathe-like half shell with a hollow crumb.
 */
export function loafOpen(): THREE.Group {
  const half = (side: 1 | -1) =>
    sculpt(
      `loafhalf${side}`,
      limb(
        [
          [-LOAF, 0, 0],
          [-LOAF * 0.4, 0, 0],
          [LOAF * 0.4, 0, 0],
          [LOAF, 0, 0],
        ],
        loafRadius,
        90,
        60,
      ),
      (p, n, d) => {
        const up = n.y;
        if (up > -0.04) {
          // cut face: flatten the upper half of the loaf into a shallow trough
          const r = Math.abs(p.z) / Math.max(0.02, loafRadius((p.x / LOAF + 1) / 2));
          const hole = fbm(p.x * 13, side, p.z * 13);
          p.y = -0.03 * smoothstep(1, 0.2, r) + hole * 0.012;
          d.c.copy(ink('#fbf0d4'));
          over(d, '#dcbb80', smoothstep(0, 0.45, -hole) * 0.85);
          over(d, '#c98238', smoothstep(0.86, 0.97, r));
        } else {
          paintCrust(d, p.x, -up, p.z);
          p.y *= 0.82;
        }
      },
    );
  const g = group();
  for (const side of [1, -1] as const) {
    const m = mesh(half(side), crumbSkin());
    m.position.set(0, side > 0 ? 0.16 : 0.175, side * 0.148);
    m.rotation.x = side > 0 ? -0.16 : 0.42;
    g.add(m);
  }
  return g;
}

// ---- Tofu ----

const tofuSkin = (fried: boolean) =>
  flesh(
    fried
      ? { rough: 0.5, coat: 0.4, soft: 0.6, grain: 26, relief: 0.4, mottle: 0.35, tint: '#c87f22' }
      : { rough: 0.36, coat: 0.4, soft: 1, grain: 40, relief: 0.05, mottle: 0.08, tint: '#f6eeda' },
  );
/** One cube of tofu: wet and cloth-marked, or fried to a blistered golden crust. */
export function tofuCube(k: 'raw' | 'fried', s = 0.34, seed = 1): THREE.Mesh {
  const fried = k === 'fried';
  const g = sculpt(`tofu${k}${seed}${s}`, chunk(s, s * 0.86, s, s * (fried ? 0.12 : 0.08), s / 22), (p, n, d) => {
    const x = p.x / s;
    const y = p.y / s;
    const z = p.z / s;
    if (fried) {
      const puff = fbm(x * 4 + seed, y * 4, z * 4);
      const blister = smoothstep(0.12, 0.5, noise(x * 13 + seed, y * 13, z * 13));
      d.c.copy(ink('#e2a040'));
      over(d, '#f6cd74', smoothstep(0, 0.6, puff) * 0.7);
      over(d, '#b0661a', smoothstep(0.1, 0.6, -puff) * 0.6 + blister * 0.2);
      const edge = Math.max(Math.min(Math.abs(x), Math.abs(y)), Math.min(Math.abs(y), Math.abs(z)));
      over(d, '#a1560f', smoothstep(0.36, 0.5, edge) * 0.45);
      d.push = puff * s * 0.016 + blister * s * 0.008 - smoothstep(0.1, 0.5, 0.5 - edge) * s * 0.012;
    } else {
      const weave = Math.sin(x * 60) * Math.sin((Math.abs(n.y) > 0.5 ? z : y) * 60); // marks of the pressing cloth
      d.c.copy(ink('#fbf7ea'));
      over(d, '#e9e0c6', smoothstep(0.2, 0.8, weave) * 0.35 + smoothstep(0.1, 0.6, fbm(x * 3, y * 3, z * 3)) * 0.35);
      d.push = weave * s * 0.004 + noise(x * 3 + seed, y * 3, z * 3) * s * 0.02;
    }
  });
  return mesh(g, tofuSkin(fried), [0, s * 0.43, 0]);
}
/** A block of tofu with two cubes cut from it. */
export function tofuBlock(): THREE.Group {
  const g = sculpt('tofublock', chunk(0.78, 0.26, 0.46, 0.035, 0.022), (p, n, d) => {
    const weave = Math.sin(p.x * 80) * Math.sin((Math.abs(n.y) > 0.5 ? p.z : p.y) * 80);
    d.c.copy(ink('#fbf7ea'));
    over(d, '#e9e0c6', smoothstep(0.2, 0.8, weave) * 0.35 + smoothstep(0.1, 0.6, fbm(p.x * 3, p.y * 3, p.z * 3)) * 0.3);
    d.push = weave * 0.0015 + noise(p.x * 4, p.y * 4, p.z * 4) * 0.01;
  });
  const a = tofuCube('raw', 0.27, 2);
  a.position.set(-0.2, 0.115, 0.36);
  a.rotation.y = 0.3;
  const b = tofuCube('raw', 0.27, 3);
  b.position.set(0.2, 0.115, 0.4);
  b.rotation.y = -0.35;
  return group(mesh(g, tofuSkin(false), [0, 0.13, -0.16]), a, b);
}
export const tofuPile = (n = 6): THREE.Group => {
  const g = group();
  for (let i = 0; i < n; i++) {
    const m = tofuCube('fried', 0.27, (i % 3) + 1);
    const top = i >= 4;
    m.position.set(
      top ? (i - 4.5) * 0.28 : (i % 2) * 0.32 - 0.16,
      (top ? 0.24 : 0) + 0.116,
      top ? 0 : Math.floor(i / 2) * 0.32 - 0.16,
    );
    m.rotation.set(0, i * 1.3, top ? 0.14 : 0);
    g.add(m);
  }
  return g;
};

/** Bún lá: fine rice vermicelli pressed into a sheet and cut in squares, the way bún đậu is served in Hà Nội. */
export function pressedBun(n = 6): THREE.Group {
  const g = sculpt('bunla', chunk(0.3, 0.07, 0.3, 0.025, 0.01), (p, nn, d) => {
    const along = Math.abs(nn.y) > 0.5 ? p.z : p.y;
    const strand = Math.sin(p.x * 260 + noise(p.x * 6, along * 6, 1) * 9 + along * 40);
    d.c.copy(ink('#fbf8ee'));
    over(d, '#e4ddc8', smoothstep(0.3, 1, strand) * 0.55);
    d.push = strand * 0.0018 + noise(p.x * 9, p.y * 9, p.z * 9) * 0.004;
  });
  const skin = flesh({ rough: 0.42, coat: 0.35, soft: 0.9, grain: 30, relief: 0.1 });
  const o = group();
  for (let i = 0; i < n; i++) {
    const top = i >= 4;
    const m = mesh(g, skin, [
      top ? (i - 4.5) * 0.24 : (i % 2) * 0.31 - 0.155,
      top ? 0.1 : 0.035,
      top ? 0.02 : Math.floor(i / 2) * 0.31 - 0.155,
    ]);
    m.rotation.set(0, (i % 3) * 0.08 - 0.08, top ? 0.1 * (i % 2 ? 1 : -1) : 0);
    o.add(m);
  }
  return o;
}

// ---- Broken rice ----

/** Chipped halves of rice, shorter and rounder than whole grains. */
const chip = (cooked: boolean) =>
  sculpt(`ricechip${cooked}`, ball(1), (p, n, d) => {
    const k = cooked ? 1.35 : 1;
    p.set(p.x * 0.019 * k, p.y * 0.0115 * k, p.z * 0.0125 * k);
    if (n.x > 0.55) p.x = 0.55 * 0.019 * k + (p.x - 0.55 * 0.019 * k) * 0.3; // the broken end
    d.c.copy(ink(cooked ? '#fffdf4' : '#f6efdc'));
    over(d, cooked ? '#ebe4d0' : '#d9ccaa', smoothstep(0.2, -0.8, n.y) * 0.6);
  });
const riceSkin = () => flesh({ rough: 0.4, coat: 0.3, soft: 0.8, relief: 0 });
/** Grains over a dome, with a solid core so nothing shows through. */
export function riceMound(R: number, h: number, n: number, cooked: boolean, seed = 4): THREE.Group {
  const core = sculpt(
    `ricecore${R}${h}${cooked}`,
    () => new THREE.SphereGeometry(1, 56, 24, 0, TAU, 0, Math.PI / 2),
    (p, _n, d) => {
      const bump = noise(p.x * 30, p.y * 30, p.z * 30);
      p.set(p.x * R * 0.98, p.y * h * 0.96, p.z * R * 0.98);
      d.c.copy(ink(cooked ? '#f4eedd' : '#e2d7bb'));
      over(d, '#b9ac8c', smoothstep(0.1, 0.5, -bump) * 0.5);
      d.push = bump * 0.008;
    },
  );
  const place: Place = (i, o, r) => {
    const a = i * 2.39996;
    const q = Math.sqrt((i + 0.5) / n);
    o.position.set(
      Math.cos(a) * q * R + (r() - 0.5) * 0.02,
      h * Math.sqrt(Math.max(0, 1 - q * q * 0.98)) + (r() - 0.4) * 0.012,
      Math.sin(a) * q * R + (r() - 0.5) * 0.02,
    );
    o.rotation.set(r() * TAU, r() * TAU, r() * TAU);
    o.scale.setScalar(0.85 + r() * 0.4);
  };
  return group(mesh(core, riceSkin()), scatter(chip(cooked), riceSkin(), n, place, seed));
}

// ---- Thick round noodles ----

/** Bún bò noodles: round and almost twice as thick as bún. */
export const thickBun = (R = 0.46, bundles = 8): THREE.Mesh =>
  noodleNest(`thickbun${R}${bundles}`, { bundles, strands: 5, r: R * 0.062, R, h: R * 0.46 });
/** The same noodles dry: straight sticks tied in a bundle. */
export function dryThickBun(): THREE.Group {
  const rod = sculpt(
    'bunrod',
    limb(
      [
        [-0.5, 0, 0],
        [0, 0.004, 0],
        [0.5, 0, 0],
      ],
      () => 0.016,
      10,
      9,
    ),
    (_p, _n, d, u) => {
      d.c.copy(ink('#f7f1df'));
      over(d, '#e4d8b8', smoothstep(0.1, 0.5, noise(u * 7, 1)) * 0.5);
    },
  );
  const rods = scatter(
    rod,
    flesh({ rough: 0.36, coat: 0.3, soft: 0.9, thin: 0.3, relief: 0.03 }),
    90,
    (i, o, r) => {
      const a = i * 2.39996;
      const q = Math.sqrt(i / 90) * 0.155;
      o.position.set((r() - 0.5) * 0.06, 0.16 + Math.sin(a) * q * 0.9, Math.cos(a) * q * 1.25);
      o.rotation.set(0, (r() - 0.5) * 0.04, (r() - 0.5) * 0.03);
    },
    5,
  );
  const band = sculpt(
    'bunband',
    () => new THREE.CylinderGeometry(1, 1, 0.12, 60, 4, true).rotateZ(Math.PI / 2),
    (p, _n, d) => {
      p.set(p.x, p.y * 0.156, p.z * 0.212);
      d.c.copy(ink('#c62828'));
      over(d, '#f2c14a', smoothstep(0.034, 0.042, Math.abs(p.x)));
    },
  );
  const paper = flesh({ rough: 0.6, coat: 0.1, relief: 0.02, side: THREE.DoubleSide });
  return group(rods, mesh(band, paper, [-0.24, 0.16, 0]), mesh(band, paper, [0.24, 0.16, 0]));
}

// ---- Steamed rice sheet ----

const sheetSkin = (o: Parameters<typeof flesh>[0] = {}) =>
  flesh({ rough: 0.12, coat: 1, soft: 1, thin: 0.5, grain: 16, relief: 0.03, mottle: 0.06, tint: '#f3ecd8', ...o });
/** A thin round sheet, fresh from the pan. Glossy, slightly rippled, almost see-through at the rim. */
export function steamedSheet(): THREE.Group {
  const g = sculpt(
    'ricesheet',
    puck((a) => 0.96 + noise(Math.cos(a) * 2.5, Math.sin(a) * 2.5) * 0.05, 0.014, 46, 120, 0.4),
    (p, _n, d, _u, v) => {
      const rim = v > 1 ? 2 - v : v;
      const wave = fbm(p.x * 2.4, 3, p.z * 2.4);
      d.c.copy(ink('#fdfaf0'));
      over(d, '#e9e3d0', smoothstep(0.1, 0.6, wave) * 0.45);
      over(d, '#ffffff', smoothstep(0.93, 1, rim) * 0.6);
      const bubble = smoothstep(0.42, 0.55, noise(p.x * 13, 5, p.z * 13));
      p.y += wave * 0.022 + bubble * 0.008 + 0.012;
      d.shade = 0.94 + 0.06 * (1 - bubble);
    },
  );
  return group(mesh(g, sheetSkin({ side: THREE.DoubleSide }), [0, 0.02, 0]));
}
/** Mince and wood ear laid in a line, ready to be rolled. */
export function rollFilling(n = 90): THREE.Group {
  const crumb = (key: string, c: string, light: string, flat: number) =>
    sculpt(`crumb${key}`, ball(3), (p, n2, d) => {
      p.set(p.x * 0.046, p.y * 0.034 * flat, p.z * 0.04);
      d.c.copy(ink(c));
      over(d, light, smoothstep(0, 0.6, noise(n2.x * 4, n2.y * 4, n2.z * 4)) * 0.6);
      d.push = noise(n2.x * 5, n2.y * 5, n2.z * 5) * 0.012;
    });
  const line: Place = (_i, o, r) => {
    const x = (r() + r() - 1) * 0.62;
    const q = r() * 0.11;
    const a = r() * Math.PI;
    o.position.set(x, 0.03 + Math.sin(a) * q * 0.8, Math.cos(a) * q);
    o.rotation.set(r() * TAU, r() * TAU, r() * TAU);
    o.scale.setScalar(0.75 + r() * 0.6);
  };
  const m = flesh({ rough: 0.4, coat: 0.4, soft: 0.7, grain: 30, relief: 0.15, mottle: 0.2, tint: '#b98a66' });
  return group(
    scatter(crumb('pork', '#b08662', '#d8b48f', 1), m, n, line, 3),
    scatter(crumb('ear', '#3a2a22', '#6a5140', 0.4), m, Math.floor(n * 0.35), line, 8),
  );
}
/** Finished rolls side by side, the filling showing through the skin. */
export function steamedRolls(n = 4, L = 0.62): THREE.Group {
  const g = group();
  for (let i = 0; i < n; i++) {
    const seed = (i % 3) + 1;
    const q = sculpt(
      `steamedroll${seed}${L}`,
      limb(
        [
          [-L, 0, 0],
          [-L * 0.3, 0.006, 0.008],
          [L * 0.3, 0.004, -0.008],
          [L, 0, 0],
        ],
        (t) => 0.098 * Math.pow(Math.sin(Math.min(1, Math.max(0, t * 0.96 + 0.02)) * Math.PI), 0.2),
        80,
        40,
      ),
      (p, n2, d) => {
        const under = fbm(p.x * 6 + seed, p.y * 7, p.z * 7);
        d.c.copy(ink('#f8f3e6'));
        over(d, '#b98f70', smoothstep(0.02, 0.5, under) * 0.42); // pork
        over(d, '#4c3a30', smoothstep(0.36, 0.52, noise(p.x * 15 + seed * 3, p.y * 15, p.z * 15)) * 0.42); // wood ear
        const fold = Math.sin(p.x * 22 + n2.y * 3 + seed) * 0.5 + noise(p.x * 9, n2.y * 2, seed);
        d.push = fold * 0.0055;
        over(d, '#ffffff', smoothstep(0.4, 1, fold) * 0.35);
        p.y = p.y * 0.82 + 0.085;
      },
    );
    g.add(
      mesh(q, sheetSkin(), [((i * 3) % 4) * 0.02 - 0.03, 0, (i - (n - 1) / 2) * 0.205], undefined, [
        0,
        (i % 2 ? -1 : 1) * 0.03,
        0,
      ]),
    );
  }
  return g;
}
