/** Noodles, rice paper, eggs, batter, spices, ice and the phin filter. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  flesh,
  geo,
  group,
  hash,
  lathe,
  latheSharp,
  mat,
  mesh,
  rng,
  scatter,
  sphere,
  TAU,
  tex,
  torus,
  V,
  wet,
} from '../kit.ts';
import { fbm, noise, smoothstep } from '../noise.ts';
import { ball, chunk, limb, over, puck, sculpt, ink } from '../sculpt.ts';

// ---- Noodles ----

interface NestShape {
  /** Bundles of strands and strands per bundle. */
  bundles: number;
  strands: number;
  /** Strand thickness, nest radius, nest height. */
  r: number;
  R: number;
  h: number;
  /** Thickness over width: 1 is round vermicelli, 0.2 a flat ribbon. */
  flat?: number;
}
/** One strand. Its section is an ellipse that stays roughly level and twists a little, so wide strands read as ribbon. */
function strand(path: THREE.Vector3[], wide: number, thin: number, twist: number): THREE.BufferGeometry {
  const ALONG = 34;
  const ROUND = 6;
  const curve = new THREE.CatmullRomCurve3(path);
  const pos: number[] = [];
  const idx: number[] = [];
  const side = V();
  const up = V();
  for (let i = 0; i <= ALONG; i++) {
    const t = i / ALONG;
    const c = curve.getPoint(t);
    const ahead = curve.getTangent(t);
    side.crossVectors(ahead, V(0, 1, 0)).normalize();
    side.applyAxisAngle(ahead, Math.sin(t * 5 + twist) * 0.5);
    up.crossVectors(side, ahead);
    for (let j = 0; j < ROUND; j++) {
      const a = (j / ROUND) * TAU;
      const x = Math.cos(a) * wide;
      const y = Math.sin(a) * thin;
      pos.push(c.x + side.x * x + up.x * y, c.y + side.y * x + up.y * y, c.z + side.z * x + up.z * y);
      if (i === ALONG) continue;
      const here = i * ROUND + j;
      const next = i * ROUND + ((j + 1) % ROUND);
      idx.push(here, here + ROUND, next, next, here + ROUND, next + ROUND);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** Cooked noodles fall in bundles: strands in a bundle run side by side, bundles loop over each other. */
export function noodleNest(key: string, s: NestShape): THREE.Mesh {
  const g = geo(`nest${key}`, () => {
    const r = rng(hash(key));
    const parts: THREE.BufferGeometry[] = [];
    const tone = new THREE.Color();
    const pale = new THREE.Color('#fffef8');
    const deep = new THREE.Color('#e6dcc0');
    for (let b = 0; b < s.bundles; b++) {
      const layer = b / s.bundles;
      const R = s.R * (0.55 + 0.4 * r()) * (1 - layer * 0.28);
      const cx = (r() - 0.5) * s.R * 0.55;
      const cz = (r() - 0.5) * s.R * 0.55;
      const a0 = r() * TAU;
      const sweep = 2.2 + r() * 2.6;
      const squeeze = 0.6 + r() * 0.35;
      const spin = r() * Math.PI;
      for (let k = 0; k < s.strands; k++) {
        const off = (k - (s.strands - 1) / 2) * s.r * 2.15;
        const lift = (r() - 0.3) * s.r * 2.4;
        const wob = r() * 9;
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i <= 9; i++) {
          const t = i / 9;
          const a = a0 + t * sweep;
          const rad = R + off + Math.sin(t * 7 + wob) * s.r * 0.7;
          const x = Math.cos(a) * rad * 0.8;
          const z = Math.sin(a) * rad * 0.8 * squeeze;
          const px = cx + x * Math.cos(spin) - z * Math.sin(spin);
          const pz = cz + x * Math.sin(spin) + z * Math.cos(spin);
          const q = Math.min(1, Math.hypot(px, pz) / s.R);
          const dome = s.h * Math.sqrt(Math.max(0, 1 - q * q * 0.92));
          pts.push(V(px, s.r + dome * (0.25 + layer * 0.75) + lift + Math.sin(t * 5 + wob) * s.r * 0.8, pz));
        }
        const t = strand(pts, s.r, s.r * (s.flat ?? 1), wob);
        const pos = t.attributes.position as THREE.BufferAttribute;
        const col = new Float32Array(pos.count * 3);
        for (let i = 0; i < pos.count; i++) {
          // strands at the bottom of the nest get less light
          const up = Math.min(1, pos.getY(i) / (s.h + s.r * 2));
          tone
            .copy(deep)
            .lerp(pale, 0.35 + up * 0.65)
            .multiplyScalar(0.66 + 0.34 * up);
          tone.toArray(col, i * 3);
        }
        t.setAttribute('color', new THREE.BufferAttribute(col, 3));
        parts.push(t);
      }
    }
    return mergeGeometries(parts);
  });
  return mesh(
    g,
    flesh({ rough: 0.22, coat: 0.55, soft: 0.8, thin: 0.5, grain: 30, relief: 0.03, mottle: 0.08, tint: '#f1e6cc' }),
  );
}
/** Flat pho noodles. */
export const pho = (R = 0.46, bundles = 9): THREE.Mesh =>
  noodleNest(`pho${R}${bundles}`, { bundles: bundles + 1, strands: 6, r: R * 0.05, R, h: R * 0.4, flat: 0.3 });
/** Round rice vermicelli. */
export const bun = (R = 0.44, bundles = 11): THREE.Mesh =>
  noodleNest(`bun${R}${bundles}`, { bundles, strands: 8, r: R * 0.036, R, h: R * 0.5 });

// ---- Rice paper, crepe ----

/** Woven bamboo marks that rice paper keeps from the drying rack. */
const weave = (bump: boolean) =>
  tex(
    `weave${bump}`,
    256,
    256,
    (g, w, h, r) => {
      g.fillStyle = bump ? '#808080' : '#fffdf6';
      g.fillRect(0, 0, w, h);
      for (let y = 0; y < 16; y++)
        for (let x = 0; x < 16; x++) {
          const over2 = (x + y) % 2;
          g.fillStyle = bump ? (over2 ? '#a4a4a4' : '#5e5e5e') : `rgba(186,160,112,${over2 ? 0.1 : 0.26 + r() * 0.1})`;
          g.save();
          g.translate(x * 16 + 8, y * 16 + 8);
          g.rotate(over2 ? Math.PI / 4 : -Math.PI / 4);
          g.fillRect(-9, -2.4, 18, 4.8);
          g.restore();
        }
    },
    [3, 3],
    !bump,
  );
export function ricePaperStack(): THREE.Group {
  const g = group();
  const m = mat('#fffaf0', {
    rough: 0.5,
    opacity: 0.9,
    map: weave(false),
    bump: weave(true),
    bumpScale: 1.2,
    soft: 0.6,
    thin: 0.5,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 8; i++) {
    const sheet = geo(`sheet${i % 4}`, () => {
      const c = new THREE.CylinderGeometry(0.52, 0.52, 0.009, 72, 1);
      const p = c.attributes.position as THREE.BufferAttribute;
      for (let k = 0; k < p.count; k++) {
        const a = Math.atan2(p.getZ(k), p.getX(k));
        const q = Math.hypot(p.getX(k), p.getZ(k)) / 0.52;
        p.setY(k, p.getY(k) + q * q * 0.012 * Math.sin(a * 3 + i * 2));
      }
      c.computeVertexNormals();
      return c;
    });
    g.add(
      mesh(sheet, m, [((i * 7) % 5) * 0.006 - 0.012, 0.02 + i * 0.022, ((i * 3) % 5) * 0.006 - 0.012], undefined, [
        0,
        i * 1.1,
        0,
      ]),
    );
  }
  return g;
}
export const wetRicePaper = (): THREE.Group =>
  group(
    mesh(
      geo('wetpaper', () => new THREE.CircleGeometry(1, 72).rotateX(-Math.PI / 2)),
      mat('#fdf8ee', {
        rough: 0.14,
        coat: 1,
        opacity: 0.6,
        map: weave(false),
        bump: weave(true),
        bumpScale: 0.5,
        side: THREE.DoubleSide,
      }),
      [0, 0.03, 0],
      0.9,
    ),
  );

/** Sizzling crepe: lacy brown rim, pores where the batter bubbled. Flat in the pan or folded on the plate. */
export function crepe(folded: boolean): THREE.Mesh {
  const base = () => {
    const n = new THREE.RingGeometry(0.001, 1, folded ? 110 : 170, 40, 0, folded ? Math.PI : TAU);
    n.rotateX(-Math.PI / 2);
    return n;
  };
  const g = sculpt(`crepe${folded}`, base, (p, _n, d) => {
    const q = Math.hypot(p.x, p.z);
    const a = Math.atan2(p.z, p.x);
    const ragged =
      noise(Math.cos(a) * 7, Math.sin(a) * 7, 1) * 0.045 + noise(Math.cos(a) * 22, Math.sin(a) * 22, 2) * 0.02;
    const pore =
      smoothstep(0.22, 0.5, noise(p.x * 17, 1, p.z * 17)) + smoothstep(0.28, 0.5, noise(p.x * 34, 4, p.z * 34)) * 0.6;
    const toast = smoothstep(0.45, 1, q + fbm(p.x * 2.5, 2, p.z * 2.5) * 0.3);
    d.c.copy(ink('#f6c23a'));
    over(d, '#ffe28a', smoothstep(0, 0.6, fbm(p.x * 5, 7, p.z * 5)) * 0.6);
    over(d, '#d9821c', toast * 0.75);
    over(d, '#8a430c', smoothstep(0.86, 1, q + ragged * 2) * 0.85);
    over(d, toast > 0.4 ? '#a8560f' : '#e39a22', pore * 0.7);
    const bow = Math.sqrt(Math.max(0, 1 - q * q));
    const lift = folded
      ? 0.34 * bow * (0.55 + 0.45 * Math.sin(-a)) + 0.03 + 0.016 * Math.sin(a * 27) * q
      : 0.015 + Math.pow(q, 6) * 0.07 + 0.012 * Math.sin(a * 17) * q;
    p.set(p.x * (1 + ragged * q), lift - pore * 0.012 + fbm(p.x * 4, 3, p.z * 4) * 0.02, p.z * (1 + ragged * q));
    d.shade = 1 - pore * 0.12;
  });
  return mesh(
    g,
    flesh({
      side: THREE.DoubleSide,
      rough: 0.36,
      coat: 0.55,
      soft: 0.4,
      thin: 0.3,
      grain: 44,
      relief: 0.2,
      mottle: 0.3,
      tint: '#e89a3a',
    }),
    [0, 0.02, 0],
    folded ? 1 : 0.95,
  );
}

// ---- Eggs ----

export type EggState = 'shell' | 'boiled' | 'braised';
export function egg(k: EggState, s = 1, seed = 1): THREE.Mesh {
  const g = sculpt(`egg${k}${seed}`, ball(20), (p, n, d) => {
    const y = n.y;
    p.set(n.x * (1 - y * 0.13), y * 1.24, n.z * (1 - y * 0.13));
    if (k === 'shell') {
      d.c.copy(ink(['#d9a273', '#e3b58c', '#cf9566'][seed % 3]!));
      over(d, '#f0cfae', smoothstep(-0.3, 0.7, fbm(n.x * 2 + seed, n.y * 2, n.z * 2)) * 0.6);
      over(d, '#a8683c', smoothstep(0.42, 0.58, noise(n.x * 15 + seed, n.y * 15, n.z * 15)) * 0.45);
    } else if (k === 'boiled') {
      d.c.copy(ink('#fffaf1'));
      over(d, '#f1e4cf', smoothstep(0, 0.7, fbm(n.x * 2, n.y * 2, n.z * 2 + seed)) * 0.5);
    } else {
      d.c.copy(ink('#b9722f'));
      over(d, '#7d3d12', smoothstep(0, 0.6, fbm(n.x * 2.4 + seed, n.y * 2.4, n.z * 2.4)) * 0.75);
      over(d, '#e3a659', smoothstep(0.1, 0.6, -fbm(n.x * 2.4 + seed, n.y * 2.4, n.z * 2.4)) * 0.6);
    }
  });
  const skin =
    k === 'shell'
      ? flesh({ rough: 0.55, coat: 0.05, soft: 0.5, grain: 60, relief: 0.09, mottle: 0.12, tint: '#e9c7a4' })
      : flesh({
          rough: 0.2,
          coat: 0.75,
          soft: 0.9,
          grain: 24,
          relief: 0.03,
          mottle: 0.1,
          tint: k === 'braised' ? '#c98a4d' : '#f5e7d2',
        });
  return mesh(g, skin, [0, 0.2 * s, 0], 0.2 * s, [0, seed * 0.7, Math.PI / 2]);
}
export const yolk = (): THREE.Group => {
  const g = sculpt('yolk', ball(16), (p, n, d) => {
    p.y *= n.y > 0 ? 0.62 : 0.5;
    d.c.copy(ink('#f08c0c'));
    over(d, '#ffb52e', smoothstep(0.1, 0.9, n.y) * 0.8);
  });
  return group(mesh(g, flesh({ rough: 0.08, coat: 1, soft: 1, grain: 0, relief: 0 }), [0, 0.12, 0], 0.24));
};
/** Whipped egg cream, peaked in the middle. */
export function foamCap(r: number): THREE.Group {
  const g = sculpt(
    `foam${r}`,
    () =>
      lathe(
        `foambase${r}`,
        [
          [r, 0],
          [r, 0.02],
          [r * 0.9, 0.09],
          [r * 0.62, 0.125],
          [r * 0.3, 0.12],
          [r * 0.16, 0.17],
          [0, 0.19],
        ],
        90,
      ).clone(),
    (p, n, d) => {
      const a = Math.atan2(p.z, p.x);
      const q = Math.hypot(p.x, p.z) / r;
      const whisk = Math.sin(a * 2 + q * 11) * 0.5 + 0.5; // track left by the whisk
      d.c.copy(ink('#f8dc94'));
      over(d, '#fff4cf', whisk * 0.7);
      over(d, '#e2ad54', smoothstep(0.35, 0.6, noise(p.x * 20, 1, p.z * 20)) * 0.3);
      d.push = (whisk - 0.5) * 0.014 * r * smoothstep(1, 0.7, q) + noise(p.x * 14, p.y * 14, p.z * 14) * 0.005;
      d.shade = 0.9 + whisk * 0.1 * Math.max(0, n.y);
    },
  );
  return group(
    mesh(
      g,
      flesh({
        rough: 0.42,
        coat: 0.25,
        soft: 1,
        grain: 70,
        relief: 0.14,
        mottle: 0.1,
        tint: '#f1cf86',
        side: THREE.DoubleSide,
      }),
    ),
  );
}

// ---- Dry spices ----

export function anise(r: number): THREE.Group {
  const pod = sculpt(
    'anisepod',
    limb(
      [
        [0.1, 0, 0],
        [0.45, 0.02, 0],
        [0.8, 0.05, 0],
        [1.05, 0.12, 0],
      ],
      (t) => 0.17 * Math.pow(Math.sin(Math.min(1, t * 0.9 + 0.1) * Math.PI), 0.7),
      18,
      12,
    ),
    (p, n, d) => {
      d.c.copy(ink('#7d4320'));
      over(d, '#b87a45', smoothstep(0, 0.6, noise(p.x * 9, p.y * 9, p.z * 9)) * 0.7);
      const seam = smoothstep(0.6, 0.98, n.y); // the pod splits open along the top
      over(d, '#3b1a0a', seam * 0.8);
      d.push = -seam * 0.07 + noise(p.x * 14, p.y * 14, p.z * 14) * 0.012;
    },
  );
  const seed = sculpt('aniseseed', ball(5), (p, _n, d) => {
    p.set(p.x * 0.13, p.y * 0.07, p.z * 0.085);
    d.c.copy(ink('#a85f24'));
  });
  const bark = flesh({ rough: 0.65, coat: 0.05, soft: 0.2, grain: 30, relief: 0.3, mottle: 0.35, tint: '#8a5a34' });
  const shiny = flesh({ rough: 0.12, coat: 1, soft: 0.3 });
  const g = group();
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8;
    const k = 0.9 + ((i * 5) % 3) * 0.08;
    g.add(mesh(pod, bark, [0, 0, 0], k, [0, -a, 0]));
    if (i % 3) g.add(mesh(seed, shiny, [Math.cos(a) * 0.55 * k, 0.1, Math.sin(a) * 0.55 * k], 1, [0, -a, 0]));
  }
  g.scale.setScalar(r);
  return group(g);
}
/** Quill of bark rolled from both edges. */
export function cinnamon(len = 0.7): THREE.Mesh {
  const g = sculpt(
    `cinnamon${len}`,
    () => {
      const pos: number[] = [];
      const uv: number[] = [];
      const idx: number[] = [];
      const A = 90;
      const L = 24;
      for (let j = 0; j <= L; j++)
        for (let i = 0; i <= A; i++) {
          const s = (i / A) * 2 - 1;
          const turn = Math.abs(s) * 8.2;
          const r = 0.02 + (1 - Math.abs(s)) * 0.058;
          const side = s < 0 ? -1 : 1;
          pos.push(
            (j / L - 0.5) * len,
            Math.sin(-Math.PI / 2 + turn) * r + 0.08,
            side * (Math.cos(-Math.PI / 2 + turn) * r + 0.0) + side * 0.07 * (1 - Math.pow(1 - Math.abs(s), 6)),
          );
          uv.push(i / A, j / L);
        }
      for (let j = 0; j < L; j++)
        for (let i = 0; i < A; i++) {
          const a = j * (A + 1) + i;
          idx.push(a, a + 1, a + A + 1, a + A + 1, a + 1, a + A + 2);
        }
      const q = new THREE.BufferGeometry();
      q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      q.setIndex(idx);
      q.computeVertexNormals();
      return q;
    },
    (p, _n, d, u, v) => {
      d.c.copy(ink('#9a5526'));
      over(d, '#c98a52', smoothstep(0, 0.5, noise(v * 3, u * 40, 1)) * 0.7);
      over(d, '#5e2d10', smoothstep(0.15, 0.5, noise(v * 7, u * 22, 5)) * 0.5);
      p.y += noise(v * 4, u * 3, 2) * 0.006;
    },
  );
  return mesh(
    g,
    flesh({
      side: THREE.DoubleSide,
      rough: 0.72,
      coat: 0,
      soft: 0.2,
      grain: 30,
      relief: 0.3,
      stretch: [0.2, 2, 2],
      mottle: 0.35,
      tint: '#8a5228',
    }),
  );
}
export function spices(): THREE.Group {
  const place = <T extends THREE.Object3D>(o: T, x: number, z: number, y: number, ry = 0) => {
    o.position.set(x, y, z);
    o.rotation.y = ry;
    return o;
  };
  const g = group(
    place(cinnamon(0.78), 0.0, -0.2, 0, 0.42),
    place(cinnamon(0.66), 0.06, -0.02, 0.0, -0.3),
    place(anise(0.22), -0.24, 0.2, 0.05),
    place(anise(0.19), 0.2, 0.26, 0.05, 0.4),
    place(anise(0.16), -0.02, 0.4, 0.04, 0.2),
  );
  const bud = sculpt(
    'clovebud',
    limb(
      [
        [0, 0, 0.09],
        [0, 0, 0],
        [0.004, 0, -0.07],
        [0.004, 0, -0.1],
      ],
      (t) => (t > 0.72 ? 0.026 : 0.012 + t * 0.008),
      14,
      8,
    ),
    (p, _n, d) => {
      d.c.copy(ink('#5a2e16'));
      over(d, '#8f5a30', smoothstep(0, 0.5, noise(p.x * 40, p.y * 40, p.z * 40)) * 0.6);
    },
  );
  g.add(
    scatter(
      bud,
      flesh({ rough: 0.75, coat: 0, soft: 0.1, relief: 0.2 }),
      9,
      (i, o, r) => {
        o.position.set(-0.42 + r() * 0.9, 0.026, 0.34 + r() * 0.18);
        o.rotation.set(0, i * 2.1, 0);
      },
      6,
    ),
  );
  return g;
}

// ---- Ice, phin ----

export function iceCube(s: number, seed = 1): THREE.Group {
  const g = sculpt(`ice${seed}`, chunk(1, 0.94, 0.98, 0.17, 0.08), (p, _n, d) => {
    d.push = noise(p.x * 3 + seed, p.y * 3, p.z * 3) * 0.05;
    d.c.copy(ink('#f2fbff'));
  });
  const cloud = sculpt(`icecloud${seed}`, ball(8), (p, _n, d) => {
    d.push = fbm(p.x * 3 + seed, p.y * 3, p.z * 3) * 0.5;
    d.c.copy(ink('#ffffff'));
  });
  const shell = mat('#e6f6fd', { vertex: true, rough: 0.04, coat: 1, opacity: 0.16, grain: 8, relief: 0.05 });
  const core = mesh(cloud, mat('#ffffff', { vertex: true, rough: 0.9, opacity: 0.26 }), [0.04, 0, 0], 0.3);
  core.castShadow = false;
  const o = group(core, mesh(g, shell));
  o.scale.setScalar(s);
  return o;
}
export function iceCubes(): THREE.Group {
  const g = group();
  const r = rng(hash('da'));
  for (let i = 0; i < 5; i++) {
    const c = iceCube(0.3, (i % 3) + 1);
    c.position.set((i % 2) * 0.34 - 0.17 + r() * 0.06, i > 3 ? 0.42 : 0.145, (Math.floor(i / 2) % 2) * 0.33 - 0.16);
    c.rotation.set(r() * 0.16, r() * 1.2, r() * 0.16);
    g.add(c);
  }
  return g;
}

const aluminium = () => mat('#d3d7da', { metal: 0.95, rough: 0.3, grain: 60, relief: 0.05, stretch: [0.4, 3, 0.4] });
/** Vietnamese drip filter: saucer, ribbed cup, press lid. */
export function phin(): THREE.Group {
  const m = aluminium();
  const g = group(
    mesh(
      lathe('phinplate', [
        [0, 0],
        [0.4, 0],
        [0.48, 0.012],
        [0.51, 0.04],
        [0.49, 0.05],
        [0.4, 0.035],
        [0, 0.04],
      ]),
      m,
    ),
    mesh(
      latheSharp('phincup', [
        [0.28, 0.04],
        [0.285, 0.07],
        [0.3, 0.075],
        [0.3, 0.095],
        [0.288, 0.1],
        [0.298, 0.42],
        [0.31, 0.425],
        [0.31, 0.445],
        [0.3, 0.45],
        [0.305, 0.5],
        [0.335, 0.52],
        [0.335, 0.535],
        [0.29, 0.535],
        [0.265, 0.08],
        [0, 0.08],
      ]),
      mat('#d3d7da', { metal: 0.95, rough: 0.26, side: THREE.DoubleSide }),
    ),
    mesh(
      lathe('phinlid', [
        [0.335, 0.535],
        [0.342, 0.545],
        [0.33, 0.57],
        [0.24, 0.588],
        [0.2, 0.6],
        [0.06, 0.606],
        [0, 0.606],
      ]),
      m,
    ),
    mesh(
      lathe('phinknob', [
        [0, 0.6],
        [0.025, 0.605],
        [0.022, 0.63],
        [0.045, 0.655],
        [0.04, 0.685],
        [0, 0.695],
      ]),
      mat('#22262a', { rough: 0.35, coat: 0.5 }),
    ),
  );
  for (const s of [-1, 1]) g.add(mesh(torus(0.085, 0.014), m, [s * 0.35, 0.3, 0], [1, 1.35, 1]));
  return g;
}

/** Roasted coffee bean with its crease. */
export const bean = (): THREE.BufferGeometry =>
  sculpt('bean', ball(8), (p, n, d) => {
    const crease = smoothstep(0.16, 0.03, Math.abs(n.x + Math.sin(n.z * 3) * 0.06)) * smoothstep(0.1, 0.5, n.y);
    p.set(p.x * 0.07, p.y * (n.y > 0 ? 0.036 : 0.05), p.z * 0.1);
    d.c.copy(ink('#4a2512'));
    over(d, '#7a4726', smoothstep(0, 0.6, noise(n.x * 4, n.y * 4, n.z * 4)) * 0.5);
    over(d, '#1b0a04', crease);
    d.push = -crease * 0.012;
  });

/** Peanut halves and crumbs for sauces and toppings. */
export const peanut = (): THREE.BufferGeometry =>
  sculpt('peanut', ball(6), (p, n, d) => {
    p.set(p.x * 0.05, p.y * 0.026, p.z * 0.034);
    d.c.copy(ink('#e0ad62'));
    over(d, '#a86a2c', smoothstep(0, 0.5, noise(n.x * 3, n.y * 3, n.z * 3)) * 0.6);
  });
/** Thin puck used for palm sugar. */
export const palmSugar = (): THREE.BufferGeometry =>
  sculpt(
    'palmsugar',
    puck((a) => 0.185 * (1 + noise(Math.cos(a) * 3, Math.sin(a) * 3) * 0.06), 0.11, 14, 48, 0.5),
    (p, _n, d) => {
      d.c.copy(ink('#a8682a'));
      over(d, '#d49a4e', smoothstep(0, 0.6, fbm(p.x * 8, p.y * 8, p.z * 8)) * 0.75);
      d.push = fbm(p.x * 14, p.y * 14, p.z * 14) * 0.008;
    },
  );
/** Beads of fat and drops floating on a broth. */
export const oilDrops = (n: number, R: number, y: number, c: string, seed = 1): THREE.InstancedMesh => {
  const m = scatter(
    sphere(14),
    wet(c, { opacity: 0.5, rough: 0.05, coat: 1 }),
    n,
    (_i, o, r) => {
      const a = r() * TAU;
      const q = Math.sqrt(r()) * R;
      const s = 0.015 + r() * r() * 0.05;
      o.position.set(Math.cos(a) * q, y, Math.sin(a) * q);
      o.scale.set(s, s * 0.12, s);
    },
    seed,
  );
  m.castShadow = false;
  return m;
};
export const peppercorn = (): THREE.BufferGeometry =>
  sculpt('pepper', ball(2), (_p, n, d) => {
    d.c.copy(ink('#3a2a20'));
    over(d, '#8a7460', smoothstep(0.1, 0.6, noise(n.x * 4, n.y * 4, n.z * 4)) * 0.6);
    d.push = noise(n.x * 6, n.y * 6, n.z * 6) * 0.22;
  });
