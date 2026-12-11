/** Small things that carry the flavour: wood ear, annatto, dried chilli, minced lemongrass, fried shallots, pickles. */
import * as THREE from 'three';
import { flesh, group, scatter, TAU, type Place } from '../kit.ts';
import { noise, smoothstep } from '../noise.ts';
import { ball, chunk, ink, over, puck, sculpt } from '../sculpt.ts';
import { mounded, sticks } from './garnish.ts';

// ---- Wood ear ----

/** Wood ear mushroom: a thin dark cup with a ruffled rim, velvety grey underneath. */
const ear = (seed: number) =>
  sculpt(
    `woodear${seed}`,
    puck((a) => 0.2 * (1 + 0.22 * Math.sin(a * 2 + seed) + 0.1 * Math.sin(a * 5 + seed * 2)), 0.016, 24, 80, 0.5),
    (p, n, d, u, v) => {
      const rim = v > 1 ? 2 - v : v;
      const a = u * TAU;
      d.c.copy(ink('#3b241b'));
      over(d, '#7a4e38', smoothstep(0, 0.6, noise(p.x * 9, seed, p.z * 9)) * 0.55 + smoothstep(0.8, 1, rim) * 0.35);
      over(d, '#8d7a6c', smoothstep(0.1, -0.6, n.y) * 0.7);
      p.y += rim * rim * (0.085 + 0.05 * Math.sin(a * 4 + seed) + 0.022 * Math.sin(a * 9 + seed * 3));
      const vein = Math.abs(noise(p.x * 12 + seed, 3, p.z * 12));
      d.push = -smoothstep(0.06, 0, vein) * 0.006;
      d.shade = 0.75 + 0.25 * rim;
    },
  );
const earSkin = () =>
  flesh({
    side: THREE.DoubleSide,
    rough: 0.28,
    coat: 0.65,
    soft: 0.6,
    thin: 0.35,
    grain: 30,
    relief: 0.08,
    tint: '#8a5a40',
  });
export function woodEar(): THREE.Group {
  const g = group();
  for (let k = 0; k < 3; k++)
    g.add(
      scatter(
        ear(k + 1),
        earSkin(),
        4,
        (i, o, r) => {
          const j = i * 3 + k;
          const a = j * 2.4;
          const q = Math.sqrt(j / 12) * 0.36;
          o.position.set(Math.cos(a) * q, 0.04 + (1 - q / 0.4) * 0.16 + r() * 0.03, Math.sin(a) * q);
          o.rotation.set((r() - 0.5) * 1.1, r() * TAU, (r() - 0.5) * 1.1);
          o.scale.setScalar(0.7 + r() * 0.4);
        },
        k + 4,
      ),
    );
  return g;
}
const shred = (key: string, c: string, light: string, w: number, h: number, l: number) =>
  sculpt(`shred${key}`, chunk(l, h, w, Math.min(w, h) * 0.35, Math.min(w, h) * 0.55), (p, _n, d) => {
    d.c.copy(ink(c));
    over(d, light, smoothstep(-0.1, 0.5, noise(p.x * 18, p.y * 60, p.z * 40)) * 0.65);
    p.y += Math.sin(p.x * 16) * 0.008;
  });
export const choppedEar = (n = 60): THREE.Group =>
  group(
    scatter(
      shred('ear', '#35211a', '#80533c', 0.03, 0.014, 0.085),
      earSkin(),
      n,
      mounded(n, 0.46, 0.08, { tilt: 1 }),
      4,
    ),
  );

// ---- Lemongrass, chilli, annatto ----

const damp = (o: Parameters<typeof flesh>[0] = {}) =>
  flesh({ rough: 0.4, coat: 0.35, soft: 0.6, grain: 30, relief: 0.1, mottle: 0.15, ...o });
/** Lemongrass chopped as fine as crumbs, pale with a little green and violet. */
export const mincedLemongrass = (n: number, place: Place, seed = 3): THREE.Group =>
  group(
    scatter(shred('sa', '#e9e6bc', '#fbf8de', 0.018, 0.014, 0.05), damp(), Math.ceil(n * 0.7), place, seed),
    scatter(shred('sagreen', '#a9c46c', '#d5e0a0', 0.016, 0.012, 0.045), damp(), Math.floor(n * 0.22), place, seed + 1),
    scatter(shred('saviolet', '#c39aae', '#ead3dc', 0.016, 0.012, 0.04), damp(), Math.ceil(n * 0.08), place, seed + 2),
  );
/** Crushed dried chilli: curled red skin and flat pale seeds. */
export const chiliFlakes = (n: number, place: Place, seed = 5): THREE.Group => {
  const skin = sculpt(
    'chiliflake',
    puck((a) => 0.034 * (1 + 0.35 * Math.sin(a * 2) + 0.2 * Math.sin(a * 5)), 0.006, 3, 12, 0.2),
    (p, n2, d) => {
      d.c.copy(ink('#b01a10'));
      over(d, '#e0491c', smoothstep(0, 0.8, n2.y) * 0.5);
      over(d, '#5e0d08', smoothstep(0.1, -0.8, n2.y) * 0.6);
      p.y += p.x * p.x * 7;
    },
  );
  const seedShape = sculpt('chiliseed', ball(3), (p, _n, d) => {
    p.set(p.x * 0.014, p.y * 0.005, p.z * 0.012);
    d.c.copy(ink('#f0d08a'));
  });
  const m = damp({ side: THREE.DoubleSide, rough: 0.5, coat: 0.2, tint: '#e0592a' });
  return group(
    scatter(skin, m, Math.ceil(n * 0.72), place, seed),
    scatter(seedShape, m, Math.floor(n * 0.28), place, seed + 1),
  );
};
/** Annatto: small brick-red pebbles, pinched at one end. */
export const annattoSeeds = (n: number, place: Place, seed = 6): THREE.InstancedMesh =>
  scatter(
    sculpt('annatto', ball(2), (p, n2, d) => {
      const k = 1 - smoothstep(-0.2, 1, n2.x) * 0.45;
      p.set(p.x * 0.042, p.y * 0.032 * k, p.z * 0.034 * k);
      d.c.copy(ink('#a8331a'));
      over(d, '#d4562a', smoothstep(0, 0.6, noise(n2.x * 4, n2.y * 4, n2.z * 4)) * 0.6);
      over(d, '#5e170c', smoothstep(0.7, 1, n2.x) * 0.7);
    }),
    flesh({ rough: 0.72, coat: 0.05, soft: 0.3, grain: 20, relief: 0.25, mottle: 0.3, tint: '#d8673a' }),
    n,
    place,
    seed,
  );

// ---- Fried shallots ----

/** Shallot rings fried crisp: wavy, golden, darker along the rim. */
export const friedShallots = (n: number, R: number, h: number, seed = 7): THREE.Group => {
  const curl = (k: number) =>
    sculpt(
      `friedshallot${k}`,
      () => new THREE.TorusGeometry(0.07 - k * 0.018, 0.0105, 7, 30, TAU * (0.62 + k * 0.16)).rotateX(Math.PI / 2),
      (p, n2, d) => {
        const a = Math.atan2(p.z, p.x);
        d.c.copy(ink('#d9952f'));
        over(d, '#f4c766', smoothstep(0, 0.6, noise(p.x * 30, k, p.z * 30)) * 0.7);
        over(d, '#93480f', smoothstep(0.3, 0.9, (p.x * n2.x + p.z * n2.z) / 0.07) * 0.6);
        p.y = p.y * 1.5 + Math.sin(a * 3 + k) * 0.016;
      },
    );
  const crisp = flesh({ rough: 0.36, coat: 0.5, soft: 0.5, thin: 0.3, grain: 30, relief: 0.15, tint: '#e0a040' });
  const each = Math.ceil(n / 3);
  const place = mounded(each * 3, R, h, { tilt: 1.1 });
  return group(...[0, 1, 2].map((k) => scatter(curl(k), crisp, each, (i, o, r) => place(i * 3 + k, o, r), seed + k)));
};

// ---- Pickles ----

/** Daikon and carrot cut into matchsticks. */
export const daikonSticks = (n = 46): THREE.Group => group(sticks('daikon', n, mounded(n, 0.36, 0.2)));
export const carrotSticks = (n = 46): THREE.Group => group(sticks('carrot', n, mounded(n, 0.36, 0.2)));
export const cucumberSticks = (n = 20): THREE.Group =>
  group(sticks('cucumber', n, mounded(n, 0.24, 0.12, { tilt: 0.35, size: [1.3, 1.7] })));
/** Two parts daikon to one part carrot, mixed. */
export function pickles(n = 84): THREE.Group {
  const place = mounded(n, 0.38, 0.24);
  const third = Math.floor(n / 3);
  return group(
    sticks('daikon', n - third, (i, o, r) => place(i + Math.floor(i / 2) + 1, o, r), 3),
    sticks('carrot', third, (i, o, r) => place(i * 3, o, r), 9),
  );
}
