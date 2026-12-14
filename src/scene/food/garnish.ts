/** Things that have been cut: rings, coins, sticks and crumbs, scattered as instanced copies. */
import * as THREE from 'three';
import { flesh, group, mat, scatter, sphere, TAU, type Place } from '../kit.ts';
import { noise, smoothstep } from '../noise.ts';
import { ball, chunk, over, puck, sculpt, ink } from '../sculpt.ts';
import { peanut, peppercorn } from './staples.ts';
import {
  bananaSlice,
  carrotCoin,
  cucumberCoin,
  kohlrabiCoin,
  okraCoin,
  pineapplePiece,
  tomatoSlice,
  tomatoWedge,
} from './vegetables.ts';

const juicy = (o: Parameters<typeof flesh>[0] = {}) =>
  flesh({ rough: 0.24, coat: 0.65, soft: 0.8, grain: 40, relief: 0.06, mottle: 0.12, ...o });

/** Places copies flat-ish on a disc of radius R at height y. `dome` raises the middle. */
export const strew =
  (R: number, y: number, o: { h?: number; tilt?: number; dome?: number; size?: [number, number] } = {}): Place =>
  (_i, t, r) => {
    const { h = 0.03, tilt = 0.6, dome = 0, size = [0.8, 1.25] } = o;
    const a = r() * TAU;
    const q = Math.sqrt(r());
    t.position.set(Math.cos(a) * q * R, y + r() * h + dome * Math.sqrt(1 - q * q * 0.96), Math.sin(a) * q * R);
    t.rotation.set((r() - 0.5) * tilt, r() * TAU, (r() - 0.5) * tilt);
    t.scale.setScalar(size[0] + r() * (size[1] - size[0]));
  };

/** An even, domed pile of n copies: no hole in the middle, whatever the seed. */
export const mounded =
  (n: number, R: number, h: number, o: { tilt?: number; size?: [number, number] } = {}): Place =>
  (i, t, r) => {
    const { tilt = 0.8, size = [0.85, 1.2] } = o;
    const a = i * 2.39996;
    const q = Math.sqrt((i + 0.5) / n);
    t.position.set(Math.cos(a) * q * R, 0.025 + h * (1 - q * q) * (0.35 + r() * 0.65), Math.sin(a) * q * R);
    t.rotation.set((r() - 0.5) * tilt, r() * TAU, (r() - 0.5) * tilt);
    t.scale.setScalar(size[0] + r() * (size[1] - size[0]));
  };

/** Sliced chilli: red wall, pale ribs, a few seeds. */
const chiliCoin = (c: 'red' | 'orange') =>
  sculpt(
    `chilicoin${c}`,
    puck((a) => 0.05 * (1 + 0.05 * Math.sin(a * 3)), 0.024, 10, 28, 0.3),
    (p, _n, d, u, v) => {
      const k = v > 1 ? 2 - v : v;
      const hollow = smoothstep(0.74, 0.62, k);
      const rib = smoothstep(0.75, 0.95, Math.cos(u * TAU * 3));
      d.c.copy(ink(c === 'red' ? '#c5160f' : '#ea7a12'));
      over(d, c === 'red' ? '#7d0d0a' : '#b04a08', hollow * 0.9);
      over(d, '#f6dfae', hollow * Math.max(rib * 0.9, smoothstep(0.3, 0.45, noise(p.x * 84, 3, p.z * 84))));
      if (v !== 1) d.push = -hollow * 0.01 * (1 - rib);
    },
  );
export const chiliCoins = (
  n: number,
  R: number,
  y: number,
  seed = 2,
  c: 'red' | 'orange' = 'red',
): THREE.InstancedMesh =>
  scatter(
    chiliCoin(c),
    juicy({ rough: 0.15, coat: 0.9, tint: '#ff9a6a' }),
    n,
    strew(R, y, { tilt: 0.7, size: [0.75, 1.2] }),
    seed,
  );

const bit = (key: string, c: string, dark: string) =>
  sculpt(`bit${key}`, chunk(0.07, 0.036, 0.048, 0.011, 0.018), (p, _n, d) => {
    d.c.copy(ink(c));
    over(d, dark, smoothstep(0.1, 0.5, noise(p.x * 24, p.y * 24, p.z * 24)) * 0.7);
    d.push = noise(p.x * 16, p.y * 16, p.z * 16) * 0.014;
  });
export const garlicBits = (n: number, place: Place, k: 'raw' | 'fried' = 'raw', seed = 6): THREE.InstancedMesh =>
  scatter(
    bit(`garlic${k}`, k === 'raw' ? '#f7ecd0' : '#e6a53c', k === 'raw' ? '#e6cf9c' : '#a8601a'),
    juicy({ rough: 0.35, coat: 0.4, tint: '#f0d090' }),
    n,
    place,
    seed,
  );

/** One ring of sliced onion or shallot. */
const ring = (key: string, skin: string, inside: string, r: number, wide: number) =>
  sculpt(
    `ring${key}`,
    () => new THREE.TorusGeometry(r, wide, 7, 44).rotateX(Math.PI / 2),
    (p, n, d) => {
      const out = (p.x * n.x + p.z * n.z) / Math.max(0.01, Math.hypot(p.x, p.z));
      p.y *= 1.3;
      d.c.copy(ink(inside));
      over(d, skin, smoothstep(0.35, 0.95, out) * 0.95);
      over(d, '#ffffff', smoothstep(0.2, 0.9, Math.abs(n.y)) * 0.35);
    },
  );
export const onionRings = (k: 'onion' | 'shallot', n: number, place: Place, seed = 4): THREE.Group => {
  const [skin, inside, r] = k === 'onion' ? ['#e6e3b4', '#fbf9ea', 0.16] : ['#93406a', '#f1dbe2', 0.095];
  const m = juicy({ thin: 0.4, rough: 0.2 });
  return group(
    scatter(ring(`${k}a`, skin, inside, r, 0.011), m, Math.ceil(n / 2), place, seed),
    scatter(ring(`${k}b`, skin, inside, r * 0.66, 0.011), m, Math.floor(n / 2), place, seed + 3),
  );
};

/** Matchsticks: ginger, carrot, lemongrass. */
const stick = (key: string, c: string, light: string) =>
  sculpt(`stick${key}`, chunk(0.3, 0.024, 0.026, 0.006, 0.02), (p, _n, d) => {
    d.c.copy(ink(c));
    over(d, light, smoothstep(-0.1, 0.5, noise(p.x * 6, p.y * 40, p.z * 40)) * 0.7);
    p.y += Math.sin(p.x * 7) * 0.014;
  });
const STICK = {
  ginger: ['#e2bb63', '#f6dfa0'],
  carrot: ['#e8741a', '#f9a94a'],
  daikon: ['#f3f2e2', '#ffffff'],
  cucumber: ['#cfe39a', '#f2f6d4'],
} as const;
export const sticks = (k: keyof typeof STICK, n: number, place: Place, seed = 3): THREE.InstancedMesh =>
  scatter(stick(k, STICK[k][0], STICK[k][1]), juicy(), n, place, seed);

const of = (o: THREE.Mesh, n: number, place: Place, seed: number) =>
  scatter(o.geometry, o.material as THREE.Material, n, place, seed);
export const coins = (
  k: 'carrot' | 'kohlrabi' | 'cucumber' | 'okra',
  n: number,
  place: Place,
  seed = 5,
): THREE.InstancedMesh =>
  of({ carrot: carrotCoin, kohlrabi: kohlrabiCoin, cucumber: cucumberCoin, okra: okraCoin }[k](), n, place, seed);
export const tomatoSlices = (n: number, place: Place, seed = 5): THREE.InstancedMesh =>
  of(tomatoSlice(), n, place, seed);
export const wedges = (k: 'tomato' | 'pineapple', n: number, place: Place, seed = 5): THREE.InstancedMesh =>
  of(k === 'tomato' ? tomatoWedge() : pineapplePiece(), n, place, seed);

export const pepperGrains = (n: number, place: Place, s = 0.016, seed = 8): THREE.InstancedMesh =>
  scatter(
    peppercorn(),
    flesh({ rough: 0.7, coat: 0.1, soft: 0.1, relief: 0.2, grain: 8 }),
    n,
    (i, o, r) => {
      place(i, o, r);
      o.scale.setScalar(s * (0.6 + r() * 0.8));
    },
    seed,
  );
export const peanuts = (n: number, place: Place, seed = 8): THREE.InstancedMesh =>
  scatter(peanut(), flesh({ rough: 0.5, coat: 0.15, soft: 0.5, relief: 0.15 }), n, place, seed);

/** Crisp pork fat, the last touch on braised fish. */
export const cracklings = (n: number, place: Place, seed = 7): THREE.InstancedMesh =>
  scatter(
    sculpt('crackling', ball(6), (p, n2, d) => {
      p.set(p.x * 0.06, p.y * 0.034, p.z * 0.044);
      d.c.copy(ink('#e0a54a'));
      over(d, '#a35c18', smoothstep(0, 0.5, noise(n2.x * 4, n2.y * 4, n2.z * 4)) * 0.7);
      d.push = noise(n2.x * 5, n2.y * 5, n2.z * 5) * 0.014;
    }),
    juicy({ rough: 0.3 }),
    n,
    place,
    seed,
  );

export const bananaSlices = (n: number, place: Place, seed = 5): THREE.InstancedMesh =>
  of(bananaSlice(), n, place, seed);

/**
 * Small tapioca pearls (bột báng): chalky white while dry, clear like glass once they have soaked in the hot coconut
 * milk.
 */
export const tapiocaPearls = (n: number, place: Place, soaked: boolean, seed = 6): THREE.InstancedMesh =>
  scatter(
    sphere(10),
    soaked ? mat('#c9cfc6', { rough: 0.04, coat: 1, opacity: 0.8 }) : mat('#fbfaf4', { rough: 0.85 }),
    n,
    (i, o, r) => {
      place(i, o, r);
      o.scale.setScalar(0.034 * (0.85 + r() * 0.3));
    },
    seed,
  );

/** Roasted sesame: tiny flat teardrops, from ivory to toasted gold. */
export const sesameSeeds = (n: number, place: Place, seed = 7): THREE.InstancedMesh =>
  scatter(
    sphere(6),
    mat('#e2bf7c', { rough: 0.45, coat: 0.3 }),
    n,
    (i, o, r) => {
      place(i, o, r);
      o.scale.set(0.011, 0.004, 0.017);
      o.rotation.y = r() * TAU;
    },
    seed,
  );
