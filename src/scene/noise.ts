/** Deterministic 3D noise used to sculpt and paint ingredients. No randomness at runtime. */

const PERM = (() => {
  const table = new Uint8Array(512);
  const order = Array.from({ length: 256 }, (_, i) => i);
  let seed = 20260111;
  for (let i = 255; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    const j = (seed >>> 8) % (i + 1);
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  for (let i = 0; i < 512; i++) table[i] = order[i & 255]!;
  return table;
})();

const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function grad(hash: number, x: number, y: number, z: number): number {
  const h = hash & 15;
  const u = h < 8 ? x : y;
  const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
  return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
}

/** Perlin noise, roughly -1..1. */
export function noise(x: number, y = 0, z = 0): number {
  const fx = Math.floor(x);
  const fy = Math.floor(y);
  const fz = Math.floor(z);
  const X = fx & 255;
  const Y = fy & 255;
  const Z = fz & 255;
  const dx = x - fx;
  const dy = y - fy;
  const dz = z - fz;
  const u = fade(dx);
  const v = fade(dy);
  const w = fade(dz);
  const A = PERM[X]! + Y;
  const B = PERM[X + 1]! + Y;
  const AA = PERM[A]! + Z;
  const AB = PERM[A + 1]! + Z;
  const BA = PERM[B]! + Z;
  const BB = PERM[B + 1]! + Z;
  return mix(
    mix(
      mix(grad(PERM[AA]!, dx, dy, dz), grad(PERM[BA]!, dx - 1, dy, dz), u),
      mix(grad(PERM[AB]!, dx, dy - 1, dz), grad(PERM[BB]!, dx - 1, dy - 1, dz), u),
      v,
    ),
    mix(
      mix(grad(PERM[AA + 1]!, dx, dy, dz - 1), grad(PERM[BA + 1]!, dx - 1, dy, dz - 1), u),
      mix(grad(PERM[AB + 1]!, dx, dy - 1, dz - 1), grad(PERM[BB + 1]!, dx - 1, dy - 1, dz - 1), u),
      v,
    ),
    w,
  );
}

/** Layered noise: soft clouds of colour, lumpy surfaces. Roughly -1..1. */
export function fbm(x: number, y = 0, z = 0, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise(x, y, z);
    x *= 2.03;
    y *= 2.03;
    z *= 2.03;
    amp *= 0.5;
  }
  return sum * 1.6;
}

/** Thin bright lines on a dark field: fat marbling, cracks, veins. 0..1. */
export function ridge(x: number, y = 0, z = 0, sharp = 3): number {
  return Math.pow(1 - Math.min(1, Math.abs(fbm(x, y, z, 3)) * 1.7), sharp);
}

export const smoothstep = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
