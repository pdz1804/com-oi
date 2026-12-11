/**
 * Sculpting kit: dense base shapes whose vertices are pushed and painted by a small function.
 *
 * Colour lives on the vertices, so there are no texture files and no UV seams. Pixel-level detail comes from the
 * shared "flesh" shader in `kit.ts`. Every result is cached by key because the same ingredient is shown many times.
 */
import * as THREE from 'three';
import { geo, TAU, V } from './kit.ts';
import { smoothstep } from './noise.ts';

/** What a painter may change on each vertex. `push` moves along the normal; `shade` darkens crevices (1 = untouched). */
export interface Dab {
  push: number;
  shade: number;
  c: THREE.Color;
}
export type Painter = (p: THREE.Vector3, n: THREE.Vector3, d: Dab, u: number, v: number) => void;

const colours = new Map<string, THREE.Color>();
/** Cached colour lookup; painters run on thousands of vertices. */
export const ink = (c: string): THREE.Color => {
  let k = colours.get(c);
  if (!k) colours.set(c, (k = new THREE.Color(c)));
  return k;
};
/** Blend a colour over the current one. */
export const over = (d: Dab, c: string, amount: number): void => {
  if (amount > 0) d.c.lerp(ink(c), Math.min(1, amount));
};

/**
 * Join vertices that share a place and rebuild smooth normals. Same idea as three's `mergeVertices`, but it hashes
 * numbers instead of building a string per vertex, which made that call the slowest part of entering the kitchen.
 */
export function fuse(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const pos = g.attributes.position!.array as Float32Array;
  const col = g.attributes.color?.array as Float32Array | undefined;
  const old = g.index?.array;
  const count = pos.length / 3;
  const size = 1 << Math.ceil(Math.log2(count * 2 + 2));
  const slot = new Int32Array(size).fill(-1);
  const grid = new Int32Array(count * 3);
  const home = new Uint32Array(count);
  let kept = 0;
  for (let i = 0; i < count; i++) {
    const x = Math.round(pos[i * 3]! * 1e4);
    const y = Math.round(pos[i * 3 + 1]! * 1e4);
    const z = Math.round(pos[i * 3 + 2]! * 1e4);
    let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & (size - 1);
    for (; ; h = (h + 1) & (size - 1)) {
      const k = slot[h]!;
      if (k < 0) {
        slot[h] = kept;
        grid.set([x, y, z], kept * 3);
        for (let a = 0; a < 3; a++) {
          pos[kept * 3 + a] = pos[i * 3 + a]!;
          if (col) col[kept * 3 + a] = col[i * 3 + a]!;
        }
        home[i] = kept++;
        break;
      }
      if (grid[k * 3] === x && grid[k * 3 + 1] === y && grid[k * 3 + 2] === z) {
        home[i] = k;
        break;
      }
    }
  }
  const total = old?.length ?? count;
  const index = new Uint32Array(total);
  let n = 0;
  for (let i = 0; i < total; i += 3) {
    const a = home[old ? old[i]! : i]!;
    const b = home[old ? old[i + 1]! : i + 1]!;
    const c = home[old ? old[i + 2]! : i + 2]!;
    if (a === b || b === c || c === a) continue;
    index[n] = a;
    index[n + 1] = b;
    index[n + 2] = c;
    n += 3;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos.slice(0, kept * 3), 3));
  if (col) out.setAttribute('color', new THREE.BufferAttribute(col.slice(0, kept * 3), 3));
  out.setIndex(new THREE.BufferAttribute(index.slice(0, n), 1));
  out.computeVertexNormals();
  return out;
}

/** Run a painter over a base shape, weld it, and rebuild smooth normals. */
export function sculpt(key: string, base: () => THREE.BufferGeometry, paint: Painter): THREE.BufferGeometry {
  return geo(`sculpt-${key}`, () => {
    const g = base();
    const pos = g.attributes.position as THREE.BufferAttribute;
    const nor = g.attributes.normal as THREE.BufferAttribute;
    const uv = g.attributes.uv as THREE.BufferAttribute | undefined;
    const col = new Float32Array(pos.count * 3);
    const p = V();
    const n = V();
    const d: Dab = { push: 0, shade: 1, c: new THREE.Color() };
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i);
      n.fromBufferAttribute(nor, i);
      d.push = 0;
      d.shade = 1;
      d.c.setRGB(1, 1, 1);
      paint(p, n, d, uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
      pos.setXYZ(i, p.x + n.x * d.push, p.y + n.y * d.push, p.z + n.z * d.push);
      col[i * 3] = d.c.r * d.shade;
      col[i * 3 + 1] = d.c.g * d.shade;
      col[i * 3 + 2] = d.c.b * d.shade;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.deleteAttribute('normal');
    if (uv) g.deleteAttribute('uv');
    return fuse(g);
  });
}

const balls = new Map<number, THREE.BufferGeometry>();
/** Evenly tessellated ball. three's icosphere repeats each vertex about six times, so it is joined before painting. */
export const ball =
  (detail = 24) =>
  (): THREE.BufferGeometry => {
    if (!balls.has(detail)) {
      const g = new THREE.IcosahedronGeometry(1, detail);
      g.deleteAttribute('uv');
      balls.set(detail, fuse(g));
    }
    return balls.get(detail)!.clone();
  };

/** Rounded block with even tessellation on the faces, so layers and fibres can be painted on it. */
export const chunk =
  (w: number, h: number, d: number, r: number, step = 0.02) =>
  (): THREE.BufferGeometry => {
    const g = new THREE.BoxGeometry(w, h, d, Math.ceil(w / step), Math.ceil(h / step), Math.ceil(d / step));
    const pos = g.attributes.position as THREE.BufferAttribute;
    const nor = g.attributes.normal as THREE.BufferAttribute;
    const half = V(w / 2 - r, h / 2 - r, d / 2 - r);
    const p = V();
    const core = V();
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i);
      core.copy(p).clamp(V(-half.x, -half.y, -half.z), half);
      p.sub(core);
      if (p.lengthSq() > 1e-9) p.normalize();
      nor.setXYZ(i, p.x, p.y, p.z);
      pos.setXYZ(i, core.x + p.x * r, core.y + p.y * r, core.z + p.z * r);
    }
    return g;
  };

/**
 * Flat piece with a free outline: slices, steaks, coins, patties. In the painter `u` is the angle (0..1) and `v` runs
 * 0 at the centre of the top face, 1 at the rim, 2 at the centre of the bottom face.
 */
export const puck =
  (outline: (a: number) => number, thick: number, rings = 18, seg = 72, soft = 0.4) =>
  (): THREE.BufferGeometry => {
    const pos: number[] = [];
    const nor: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    const rows: [number, number, number, number][] = []; // radius factor, height, v, normal tilt
    for (let i = 0; i <= rings; i++) rows.push([(i / rings) * (1 - 0.02), 1, i / rings, 0]);
    const edge = 6;
    for (let i = 1; i < edge; i++) {
      const t = (i / edge) * Math.PI;
      rows.push([1 - 0.02 + Math.sin(t) * 0.02, Math.cos(t), 1, Math.sin(t)]);
    }
    for (let i = rings; i >= 0; i -= 2) rows.push([(i / rings) * (1 - 0.02), -1, 2 - i / rings, 0]);
    rows.forEach(([k, y, v, tilt]) => {
      for (let j = 0; j <= seg; j++) {
        const a = (j / seg) * TAU;
        const r = outline(a) * k;
        const bevel = tilt > 0 ? 1 : 1 - soft * Math.pow(Math.min(1, v > 1 ? 2 - v : v), 10);
        pos.push(Math.cos(a) * r, (y * thick * bevel) / 2, Math.sin(a) * r);
        nor.push(Math.cos(a) * tilt, tilt > 0.5 ? 0 : Math.sign(y), Math.sin(a) * tilt);
        uv.push(j / seg, v);
      }
    });
    for (let i = 0; i < rows.length - 1; i++)
      for (let j = 0; j < seg; j++) {
        const a = i * (seg + 1) + j;
        const b = a + seg + 1;
        idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  };

/**
 * Tube whose radius changes along its path: roots, stems, shrimp, bones. In the painter `u` runs along the path and `v`
 * around it. Both ends are closed.
 */
export const limb =
  (path: [number, number, number][], radius: (t: number) => number, along = 60, around = 24, squash = 1) =>
  (): THREE.BufferGeometry => {
    const curve = new THREE.CatmullRomCurve3(path.map((q) => V(...q)));
    const frames = curve.computeFrenetFrames(along, false);
    const pos: number[] = [];
    const nor: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    const push = (c: THREE.Vector3, n: THREE.Vector3, r: number, t: number, v: number) => {
      pos.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r);
      nor.push(n.x, n.y, n.z);
      uv.push(t, v);
    };
    const n = V();
    for (let i = -1; i <= along + 1; i++) {
      const k = Math.min(along, Math.max(0, i));
      const t = k / along;
      const c = curve.getPointAt(t);
      const r = i < 0 || i > along ? 0 : radius(t);
      for (let j = 0; j <= around; j++) {
        const a = (j / around) * TAU;
        n.copy(frames.normals[k]!)
          .multiplyScalar(Math.cos(a) * squash)
          .addScaledVector(frames.binormals[k]!, Math.sin(a));
        push(c, n, r, t, j / around);
      }
    }
    const row = around + 1;
    for (let i = 0; i < along + 2; i++)
      for (let j = 0; j < around; j++) {
        const a = i * row + j;
        idx.push(a, a + 1, a + row, a + row, a + 1, a + row + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  };

export interface BladeShape {
  length: number;
  width: number;
  /** Half width along the leaf, 0..1 → 0..1. */
  outline: (t: number) => number;
  /** How far the tip droops (positive) or lifts (negative). */
  droop?: number;
  /** Valley along the midrib. */
  fold?: number;
  /** Ruffle amplitude at the rim and how many waves. */
  frill?: [number, number];
  along?: number;
  across?: number;
}
/** Leaf growing from the origin toward -Z. In the painter `u` is -1..1 across and `v` 0..1 from stem to tip. */
export const blade = (s: BladeShape) => (): THREE.BufferGeometry => {
  const { length, width, outline, droop = 0.25, fold = 0.3, frill = [0, 0], along = 22, across = 10 } = s;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= along; i++)
    for (let j = 0; j <= across; j++) {
      const t = i / along;
      const k = (j / across) * 2 - 1;
      const half = outline(t) * width * 0.5;
      const rim = Math.pow(Math.abs(k), 1.6);
      const wave = frill[0] * rim * Math.sin(t * frill[1] * TAU + (k > 0 ? 0.8 : 2.6)) * smoothstep(0, 0.15, t);
      pos.push(
        k * half,
        Math.abs(k) * half * fold +
          Math.sin(t * Math.PI * 0.62) * droop * length * 0.55 -
          t * t * droop * length * 0.5 +
          wave,
        -t * length,
      );
      uv.push(k, t);
    }
  for (let i = 0; i < along; i++)
    for (let j = 0; j < across; j++) {
      const a = i * (across + 1) + j;
      const b = a + across + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

/** Smooth union of two distances; `k` is the width of the weld. */
export const weld = (a: number, b: number, k: number): number => {
  const h = Math.max(0, k - Math.abs(a - b)) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};

/** Mesh the zero level of a distance function (surface nets). For knobbly things that no lathe can make. */
export const fromField =
  (field: (x: number, y: number, z: number) => number, min: THREE.Vector3, max: THREE.Vector3, cells = 56) =>
  (): THREE.BufferGeometry => {
    const size = max.clone().sub(min);
    const step = Math.max(size.x, size.y, size.z) / cells;
    const nx = Math.ceil(size.x / step) + 1;
    const ny = Math.ceil(size.y / step) + 1;
    const nz = Math.ceil(size.z / step) + 1;
    const at = (x: number, y: number, z: number) => x + nx * (y + ny * z);
    const val = new Float32Array(nx * ny * nz);
    for (let z = 0; z < nz; z++)
      for (let y = 0; y < ny; y++)
        for (let x = 0; x < nx; x++) val[at(x, y, z)] = field(min.x + x * step, min.y + y * step, min.z + z * step);
    const pos: number[] = [];
    const idx: number[] = [];
    const cell = new Int32Array(nx * ny * nz).fill(-1);
    for (let z = 0; z < nz - 1; z++)
      for (let y = 0; y < ny - 1; y++)
        for (let x = 0; x < nx - 1; x++) {
          let count = 0;
          let sx = 0;
          let sy = 0;
          let sz = 0;
          for (let e = 0; e < 12; e++) {
            const axis = e >> 2;
            const o = [0, 0, 0];
            o[(axis + 1) % 3] = e & 1;
            o[(axis + 2) % 3] = (e >> 1) & 1;
            const a = val[at(x + o[0]!, y + o[1]!, z + o[2]!)]!;
            const q = [...o];
            q[axis] = 1;
            const b = val[at(x + q[0]!, y + q[1]!, z + q[2]!)]!;
            if (a < 0 === b < 0) continue;
            const t = a / (a - b);
            sx += x + o[0]! + (axis === 0 ? t : 0);
            sy += y + o[1]! + (axis === 1 ? t : 0);
            sz += z + o[2]! + (axis === 2 ? t : 0);
            count++;
          }
          if (!count) continue;
          cell[at(x, y, z)] = pos.length / 3;
          pos.push(min.x + (sx / count) * step, min.y + (sy / count) * step, min.z + (sz / count) * step);
        }
    for (let z = 1; z < nz - 1; z++)
      for (let y = 1; y < ny - 1; y++)
        for (let x = 1; x < nx - 1; x++) {
          const here = val[at(x, y, z)]! < 0;
          const quad = (a: number, b: number, c: number, d: number, next: number) => {
            if (here === next < 0 || a < 0 || b < 0 || c < 0 || d < 0) return;
            if (here) idx.push(a, b, c, a, c, d);
            else idx.push(a, c, b, a, d, c);
          };
          quad(
            cell[at(x, y - 1, z - 1)]!,
            cell[at(x, y, z - 1)]!,
            cell[at(x, y, z)]!,
            cell[at(x, y - 1, z)]!,
            val[at(x + 1, y, z)]!,
          );
          quad(
            cell[at(x - 1, y, z - 1)]!,
            cell[at(x - 1, y, z)]!,
            cell[at(x, y, z)]!,
            cell[at(x, y, z - 1)]!,
            val[at(x, y + 1, z)]!,
          );
          quad(
            cell[at(x - 1, y - 1, z)]!,
            cell[at(x, y - 1, z)]!,
            cell[at(x, y, z)]!,
            cell[at(x - 1, y, z)]!,
            val[at(x, y, z + 1)]!,
          );
        }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
