/** Bottles, cans, bags and small dishes. The brand printed on them is the game's own; no real product is imitated. */
import * as THREE from 'three';
import {
  cyl,
  flesh,
  geo,
  glass,
  glaze,
  group,
  liquid,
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
  tube,
  V,
} from '../kit.ts';
import { fbm, noise, ridge, smoothstep } from '../noise.ts';
import { ball, chunk, over, puck, sculpt, ink } from '../sculpt.ts';
import { riceMound } from './doughs.ts';
import { chiliCoins, peanuts, sesameSeeds, strew } from './garnish.ts';
import { annattoSeeds, chiliFlakes, mincedLemongrass } from './larder.ts';
import { palmSugar, peppercorn } from './staples.ts';

// ---- Printed labels ----

type Emblem = 'fish' | 'shrimp' | 'drop' | 'leaf' | 'cup' | 'cow' | 'nut' | 'star' | 'grain' | 'palm';
function emblem(g: CanvasRenderingContext2D, k: Emblem, x: number, y: number, s: number): void {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.beginPath();
  switch (k) {
    case 'fish':
      g.ellipse(-0.1, 0, 0.62, 0.3, 0, 0, TAU);
      g.moveTo(0.42, 0);
      g.lineTo(0.95, -0.34);
      g.lineTo(0.95, 0.34);
      break;
    case 'shrimp':
      // a curled body with a fanned tail
      g.arc(0, 0, 0.72, -2.5, 1.5);
      g.lineTo(-0.34, 0.92);
      g.lineTo(-0.3, 0.42);
      g.arc(0, 0, 0.3, 1.5, -2.5, true);
      g.closePath();
      break;
    case 'drop':
      g.moveTo(0, -0.8);
      g.bezierCurveTo(0.7, 0.05, 0.5, 0.7, 0, 0.7);
      g.bezierCurveTo(-0.5, 0.7, -0.7, 0.05, 0, -0.8);
      break;
    case 'leaf':
      g.moveTo(-0.8, 0.5);
      g.quadraticCurveTo(-0.5, -0.7, 0.8, -0.6);
      g.quadraticCurveTo(0.7, 0.6, -0.8, 0.5);
      break;
    case 'cup':
      g.moveTo(-0.6, -0.3);
      g.lineTo(0.5, -0.3);
      g.lineTo(0.36, 0.5);
      g.lineTo(-0.46, 0.5);
      g.closePath();
      g.moveTo(0.82, 0);
      g.arc(0.52, 0.0, 0.24, 0, TAU);
      break;
    case 'cow':
      g.ellipse(0, 0.05, 0.42, 0.52, 0, 0, TAU);
      g.moveTo(-0.4, -0.3);
      g.lineTo(-0.85, -0.5);
      g.lineTo(-0.45, -0.05);
      g.moveTo(0.4, -0.3);
      g.lineTo(0.85, -0.5);
      g.lineTo(0.45, -0.05);
      break;
    case 'nut':
      g.arc(-0.34, 0, 0.4, 0, TAU);
      g.moveTo(0.74, 0);
      g.arc(0.36, 0, 0.36, 0, TAU);
      break;
    case 'star':
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU - Math.PI / 2;
        const r = i % 2 ? 0.32 : 0.8;
        g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      break;
    case 'grain':
      for (let i = 0; i < 6; i++) {
        const side = i % 2 ? 1 : -1;
        g.moveTo(side * 0.24, 0.5 - i * 0.2);
        g.ellipse(side * 0.24, 0.4 - i * 0.2, 0.12, 0.24, side * 0.6, 0, TAU);
      }
      break;
    case 'palm':
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI + (i / 6) * Math.PI;
        g.moveTo(0, 0);
        g.quadraticCurveTo(Math.cos(a) * 0.5, Math.sin(a) * 0.8 - 0.1, Math.cos(a) * 0.9, Math.sin(a) * 0.55);
        g.quadraticCurveTo(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0, 0);
      }
      g.rect(-0.07, 0, 0.14, 0.75);
      break;
  }
  g.fill();
  g.restore();
}
interface Print {
  text: string;
  bg: string;
  ink: string;
  accent: string;
  mark: Emblem;
}
const FONT = '"Dela Gothic One", sans-serif';
/** Draws one printed face centred on (cx, cy). */
function face(g: CanvasRenderingContext2D, p: Print, cx: number, cy: number, w: number, h: number): void {
  const lines = p.text.split('\n');
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = p.accent;
  g.beginPath();
  g.arc(cx, cy - h * 0.27, h * 0.16, 0, TAU);
  g.fill();
  g.fillStyle = p.bg;
  emblem(g, p.mark, cx, cy - h * 0.27, h * 0.11);
  g.fillStyle = p.ink;
  let size = (h * 0.5) / lines.length;
  g.font = `${size}px ${FONT}`;
  size *= Math.min(1, (w * 0.9) / Math.max(...lines.map((t) => g.measureText(t).width)));
  g.font = `${size}px ${FONT}`;
  lines.forEach((t, i) => g.fillText(t, cx, cy + h * 0.15 + (i - (lines.length - 1) / 2) * size * 1.08));
  g.globalAlpha = 0.75;
  g.font = `600 ${h * 0.055}px sans-serif`;
  g.fillText('CƠM ƠI! · HÀNG BẾP NHÀ', cx, cy + h * 0.42);
  g.globalAlpha = 1;
}
/** Wrap-around label with two faces, coloured bands and a little shelf wear. */
const wrap = (p: Print, aspect: number) =>
  tex(`wrap-${p.text}${p.bg}${aspect.toFixed(2)}`, 1536, Math.round(1536 / aspect), (g, w, h, r) => {
    g.fillStyle = p.bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = p.accent;
    g.fillRect(0, 0, w, h * 0.06);
    g.fillRect(0, h * 0.94, w, h * 0.06);
    g.globalAlpha = 0.5;
    g.fillRect(0, h * 0.075, w, h * 0.012);
    g.fillRect(0, h * 0.913, w, h * 0.012);
    g.globalAlpha = 1;
    for (const cx of [w * 0.25, w * 0.75]) face(g, p, cx, h * 0.5, w * 0.27, h * 0.86);
    // ingredient table on the seams
    g.fillStyle = p.ink;
    for (const cx of [0, w * 0.5, w])
      for (let i = 0; i < 9; i++) {
        g.globalAlpha = 0.35;
        g.fillRect(cx - w * 0.05, h * (0.2 + i * 0.07), w * (0.06 + r() * 0.04), h * 0.02);
      }
    g.globalAlpha = 0.05;
    for (let i = 0; i < 500; i++) {
      g.fillStyle = r() > 0.5 ? '#000' : '#fff';
      g.fillRect(r() * w, r() * h, 1 + r() * 14, 1 + r() * 2);
    }
    g.globalAlpha = 1;
  });
const label = (p: Print, r: number, h: number, y: number) =>
  mesh(
    cyl(r, r, h, 64, true),
    mat('#ffffff', { map: wrap(p, (TAU * r) / h), rough: 0.48, coat: 0.2, grain: 90, relief: 0.03 }),
    [0, y, 0],
    undefined,
    [0, Math.PI / 2, 0],
  );

// ---- Bottles, jars, cans, bags ----

interface BottleLook extends Print {
  liquid: string;
  cap: string;
  tall?: number;
  /** Clear liquids let the light through. */
  clear?: boolean;
}
/** Glass shell over a separate body of liquid, so the neck stays empty and the shoulder catches the window light. */
function bottle(b: BottleLook): THREE.Group {
  const t = b.tall ?? 1;
  const outer: [number, number][] = [
    [0, 0.02],
    [0.22, 0],
    [0.275, 0.03],
    [0.285, 0.09],
    [0.285, 0.7 * t],
    [0.262, 0.8 * t],
    [0.17, 0.92 * t],
    [0.098, 1.0 * t],
    [0.088, 1.1 * t],
    [0.102, 1.115 * t],
    [0.102, 1.14 * t],
  ];
  const fill: [number, number][] = [
    [0, 0.05],
    [0.2, 0.04],
    [0.25, 0.07],
    [0.26, 0.12],
    [0.26, 0.69 * t],
    [0.238, 0.78 * t],
    [0.15, 0.905 * t],
    [0.09, 0.97 * t],
    [0, 0.972 * t],
  ];
  const shell = mesh(lathe(`glass${t}`, outer), glass());
  shell.castShadow = false;
  const ribs = geo('capribs', () => {
    const g = new THREE.CylinderGeometry(0.118, 0.122, 0.15, 96, 1);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const r = Math.hypot(p.getX(i), p.getZ(i));
      if (r < 0.05) continue;
      const k = i % 2 ? 1 : 0.955;
      p.setX(i, p.getX(i) * k);
      p.setZ(i, p.getZ(i) * k);
    }
    g.computeVertexNormals();
    return g;
  });
  return group(
    mesh(
      lathe(`fill${t}`, fill),
      glaze(b.liquid, { rough: 0.1, soft: b.clear ? 0.9 : 0.6, ...(b.clear && { opacity: 0.72 }) }),
    ),
    shell,
    label(b, 0.291, 0.44 * t, 0.4 * t),
    mesh(ribs, glaze(b.cap, { rough: 0.38, coat: 0.3 }), [0, 1.19 * t, 0]),
    mesh(cyl(0.126, 0.126, 0.02, 40), glaze(b.cap), [0, 1.11 * t, 0]),
  );
}

const tin = () => mat('#cfd4d8', { metal: 0.95, rough: 0.26, grain: 70, relief: 0.04, stretch: [3, 0.3, 3] });
function can(p: Print): THREE.Group {
  const body = latheSharp('canbody', [
    [0, 0.02],
    [0.3, 0.02],
    [0.31, 0],
    [0.348, 0],
    [0.352, 0.02],
    [0.345, 0.04],
    [0.336, 0.05],
    [0.336, 0.65],
    [0.345, 0.66],
    [0.352, 0.68],
    [0.348, 0.7],
    [0.33, 0.7],
    [0.322, 0.665],
    [0.29, 0.66],
    [0.284, 0.668],
    [0.2, 0.668],
    [0.194, 0.66],
    [0, 0.66],
  ]);
  return group(mesh(body, tin()), label(p, 0.34, 0.57, 0.35));
}
function jar(p: Print, inside: string): THREE.Group {
  const shell = mesh(
    lathe('jarglass', [
      [0, 0.02],
      [0.3, 0],
      [0.348, 0.05],
      [0.352, 0.12],
      [0.352, 0.5],
      [0.31, 0.6],
      [0.285, 0.64],
      [0.285, 0.68],
    ]),
    glass(),
  );
  shell.castShadow = false;
  const lid = latheSharp('jarlid', [
    [0.302, 0.625],
    [0.31, 0.635],
    [0.31, 0.735],
    [0.296, 0.755],
    [0.26, 0.757],
    [0.25, 0.748],
    [0, 0.748],
  ]);
  return group(
    mesh(
      lathe('jarfill', [
        [0, 0.05],
        [0.28, 0.04],
        [0.325, 0.08],
        [0.33, 0.14],
        [0.33, 0.5],
        [0.3, 0.57],
        [0, 0.575],
      ]),
      glaze(inside, { rough: 0.14, soft: 0.6 }),
    ),
    shell,
    label(p, 0.357, 0.34, 0.29),
    mesh(lid, glaze(p.accent, { rough: 0.3 })),
  );
}

/** Paper bag: soft creases, folded top, one printed front. */
function bag(p: Print): THREE.Group {
  const body = sculpt(`bag${p.bg}`, chunk(0.66, 0.84, 0.32, 0.07, 0.025), (q, _n, d) => {
    const y = q.y / 0.42;
    const pinch = y > 0.25 ? 1 - Math.pow((y - 0.25) / 0.75, 1.3) * 0.86 : 1;
    const crease = ridge(q.x * 3.4, q.y * 3.4, q.z * 5, 10);
    q.z *= pinch * (1.06 + 0.1 * Math.cos(q.x * 5));
    q.x *= 1 - 0.05 * smoothstep(0.2, 0.9, y) + 0.03 * Math.sin(y * 2);
    d.c.copy(ink(p.bg));
    d.shade = 1 - crease * 0.14 * smoothstep(-0.2, 0.5, Math.abs(y));
    d.push = noise(q.x * 5, q.y * 5, q.z * 5) * 0.018 - crease * 0.01;
    over(d, p.ink, y > 0.9 ? 0.9 : 0);
  });
  const front = geo('bagfront', () => {
    const g = new THREE.PlaneGeometry(0.54, 0.54, 12, 12);
    const q = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < q.count; i++) {
      const y = (q.getY(i) - 0.03) / 0.42;
      const pinch = y > 0.25 ? 1 - Math.pow((y - 0.25) / 0.75, 1.3) * 0.86 : 1;
      q.setZ(i, 0.16 * pinch * (1.06 + 0.1 * Math.cos(q.getX(i) * 5)) + 0.022);
    }
    g.computeVertexNormals();
    return g;
  });
  const art = tex(`bag-${p.text}${p.bg}`, 512, 512, (g, w, h) => {
    g.fillStyle = p.bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = p.accent;
    g.lineWidth = 9;
    g.strokeRect(14, 14, w - 28, h - 28);
    g.lineWidth = 2.5;
    g.strokeRect(28, 28, w - 56, h - 56);
    face(g, p, w / 2, h / 2, w * 0.82, h * 0.86);
  });
  const g = group(
    mesh(
      body,
      flesh({ rough: 0.82, coat: 0, soft: 0.15, grain: 46, relief: 0.14, mottle: 0.1, tint: '#e6dcc8' }),
      [0, 0.42, 0],
    ),
    mesh(front, mat('#ffffff', { map: art, rough: 0.7 }), [0, 0.39, 0]),
    mesh(chunkOf(0.64, 0.05, 0.075), mat(p.accent, { rough: 0.6 }), [0, 0.82, 0.02]),
  );
  g.rotation.x = -0.16;
  return group(g);
}
const chunkOf = (w: number, h: number, d: number) => geo(`ch${w}${h}${d}`, chunk(w, h, d, 0.012, 0.03));

function carton(): THREE.Group {
  const p: Print = { text: 'SỮA\nTƯƠI', bg: '#f7fbff', ink: '#1f5fa8', accent: '#1f6fc0', mark: 'cow' };
  const art = tex('carton', 512, 800, (g, w, h) => {
    g.fillStyle = p.bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#69b845';
    g.beginPath();
    g.moveTo(0, h * 0.82);
    g.bezierCurveTo(w * 0.3, h * 0.72, w * 0.6, h * 0.86, w, h * 0.77);
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.fill();
    g.fillStyle = '#4e9a30';
    g.beginPath();
    g.moveTo(0, h * 0.9);
    g.bezierCurveTo(w * 0.4, h * 0.83, w * 0.7, h * 0.95, w, h * 0.88);
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.fill();
    face(g, p, w / 2, h * 0.42, w * 0.86, h * 0.62);
  });
  const roof = geo('roof', () => {
    const a = 0.25;
    const q = new THREE.BufferGeometry();
    const P = [
      [-a, 0, a],
      [a, 0, a],
      [a, 0.2, 0],
      [-a, 0.2, 0],
      [a, 0, -a],
      [-a, 0, -a],
    ].map((x) => V(...(x as [number, number, number])));
    const tri = [0, 1, 2, 0, 2, 3, 4, 5, 3, 4, 3, 2, 1, 4, 2, 5, 0, 3];
    q.setFromPoints(tri.map((i) => P[i]!));
    q.computeVertexNormals();
    return q;
  });
  const card = mat('#f3f8fd', { rough: 0.35, coat: 0.3 });
  return group(
    mesh(chunkOf(0.5, 0.74, 0.5), card, [0, 0.37, 0]),
    ...[0, 1, 2, 3].map((i) => {
      const s = mesh(
        geo('cside', () => new THREE.PlaneGeometry(0.484, 0.724)),
        mat('#ffffff', { map: art, rough: 0.35, coat: 0.3 }),
      );
      s.position.set(Math.sin((i * Math.PI) / 2) * 0.2515, 0.37, Math.cos((i * Math.PI) / 2) * 0.2515);
      s.rotation.y = (i * Math.PI) / 2;
      return s;
    }),
    mesh(roof, card, [0, 0.735, 0]),
    mesh(chunkOf(0.5, 0.1, 0.03), glaze('#1f6fc0'), [0, 0.975, 0]),
    mesh(cyl(0.07, 0.07, 0.05, 28), glaze('#d8432b'), [0, 0.86, 0.14], undefined, [0.9, 0, 0]),
  );
}

// ---- Enamel dishes and what is in them ----

/** White enamel dish with a blue rim, the one found in every Vietnamese kitchen. */
export const enamelDish = (r = 0.46, rim = '#1f4fa8'): THREE.Group =>
  group(
    mesh(
      lathe(`dish${r}`, [
        [0, 0.03],
        [r * 0.5, 0.02],
        [r * 0.62, 0.05],
        [r * 0.9, 0.2],
        [r, 0.26],
        [r * 0.97, 0.275],
        [r * 0.86, 0.215],
        [r * 0.58, 0.085],
        [0, 0.07],
      ]),
      glaze('#fbfbf6', {
        side: THREE.DoubleSide,
        rough: 0.2,
        coat: 1,
        grain: 14,
        relief: 0.02,
        mottle: 0.05,
        tint: '#e6e4da',
      }),
    ),
    mesh(torus(r * 0.985, 0.018), glaze(rim, { grain: 30, mottle: 0.5, tint: '#2a2f3a' }), [0, 0.27, 0], undefined, [
      Math.PI / 2,
      0,
      0,
    ]),
  );

interface Pile {
  c: string;
  light: string;
  dark: string;
  /** Shader grain: larger is finer. */
  grain: number;
  relief: number;
  h?: number;
  rough?: number;
  coat?: number;
}
const pile = (key: string, p: Pile): THREE.Mesh => {
  const g = sculpt(
    `pile${key}`,
    () => new THREE.SphereGeometry(1, 72, 30, 0, TAU, 0, Math.PI / 2),
    (q, _n, d) => {
      const lump = fbm(q.x * 3, q.y * 3, q.z * 3);
      const speck = noise(q.x * 26, q.y * 26, q.z * 26);
      const rim = Math.hypot(q.x, q.z);
      d.c.copy(ink(p.c));
      over(d, p.light, smoothstep(0, 0.6, lump + speck * 0.5) * 0.7);
      over(d, p.dark, smoothstep(0.1, 0.6, -speck) * 0.6);
      d.push = lump * 0.07 * (1 - rim * 0.7) + speck * 0.012;
      d.shade = 0.8 + 0.2 * smoothstep(1, 0.7, rim);
      q.y *= 0.5;
    },
  );
  const skin = flesh({
    rough: p.rough ?? 0.92,
    coat: p.coat ?? 0,
    soft: 0.4,
    grain: p.grain,
    relief: p.relief,
    mottle: 0.3,
    tint: p.dark,
  });
  return mesh(g, skin, [0, 0.11, 0], [0.37, p.h ?? 0.5, 0.37]);
};
/** Loose grains on top of a pile, so its outline is not smooth. */
const grains = (g: THREE.BufferGeometry, m: THREE.Material, n: number, s: number, h = 0.21, seed = 1) =>
  scatter(
    g,
    m,
    n,
    (_i, o, r) => {
      const a = r() * TAU;
      const q = Math.sqrt(r()) * 0.36;
      o.position.set(
        Math.cos(a) * q,
        0.11 + h * Math.sqrt(Math.max(0.02, 1 - (q / 0.39) ** 2)) + (r() - 0.5) * 0.012,
        Math.sin(a) * q,
      );
      o.rotation.set(r() * 6, r() * 6, r() * 6);
      o.scale.setScalar(s * (0.6 + r() * 0.8));
    },
    seed,
  );
const crystal = () => geo('crystal', () => new THREE.BoxGeometry(1, 1.15, 0.9));

const sugar = () =>
  group(
    enamelDish(),
    pile('sugar', { c: '#fbf8ef', light: '#ffffff', dark: '#e2dac6', grain: 110, relief: 0.35 }),
    grains(crystal(), mat('#fffdf6', { rough: 0.15, coat: 0.6 }), 260, 0.013, 0.24),
  );
const salt = () =>
  group(
    enamelDish(),
    pile('salt', { c: '#f3f7fa', light: '#ffffff', dark: '#ccd7e0', grain: 60, relief: 0.4, h: 0.42 }),
    grains(crystal(), mat('#f7fbff', { rough: 0.12, coat: 0.8 }), 240, 0.021, 0.2, 2),
  );
const pepper = () =>
  group(
    enamelDish(),
    pile('pepper', { c: '#3a2c22', light: '#5d4a3a', dark: '#17100c', grain: 40, relief: 0.5, h: 0.34 }),
    grains(
      peppercorn(),
      flesh({ rough: 0.7, coat: 0.1, soft: 0.1, relief: 0.3, grain: 8, mottle: 0.5, tint: '#8f7a64' }),
      260,
      0.03,
      0.165,
      3,
    ),
  );
const turmeric = () =>
  group(enamelDish(), pile('turmeric', { c: '#e8940f', light: '#f8b733', dark: '#b96406', grain: 70, relief: 0.25 }));
const coffee = (c: string, light: string, seed: number) =>
  group(
    enamelDish(),
    pile(`coffee${c}`, { c, light, dark: '#120805', grain: 60, relief: 0.6, rough: 0.8 }),
    grains(
      geo('speck', () => new THREE.IcosahedronGeometry(1, 0)),
      mat(light, { rough: 0.7 }),
      240,
      0.011,
      0.24,
      seed,
    ),
  );

/** Loose bits heaped over a pile in an enamel dish. */
const heaped = (key: string, look: Pile, bits: (place: ReturnType<typeof strew>) => THREE.Object3D): THREE.Group =>
  group(enamelDish(), pile(key, look), bits(strew(0.33, 0.1, { dome: 0.2, h: 0.03, tilt: 1.6, size: [0.8, 1.3] })));
const annatto = () =>
  heaped('annatto', { c: '#8f2a16', light: '#b8482a', dark: '#4a120a', grain: 30, relief: 0.4, h: 0.4 }, (p) =>
    annattoSeeds(230, p),
  );
const driedChili = () =>
  heaped('chiliflakes', { c: '#a3180f', light: '#d0401c', dark: '#560c07', grain: 40, relief: 0.4, h: 0.4 }, (p) =>
    chiliFlakes(260, p),
  );
const sesameDish = () =>
  heaped('sesame', { c: '#e2c38a', light: '#f4dfae', dark: '#a8814a', grain: 90, relief: 0.3, h: 0.36 }, (p) =>
    sesameSeeds(420, p),
  );
const peanutDish = () =>
  heaped('peanut', { c: '#c99a5e', light: '#e6c08a', dark: '#8a5c2c', grain: 30, relief: 0.5, h: 0.36 }, (p) =>
    peanuts(46, p),
  );
const lemongrassDish = () =>
  heaped('lemongrass', { c: '#dcd9aa', light: '#f4f1cc', dark: '#a9ad6c', grain: 40, relief: 0.4, h: 0.4 }, (p) =>
    mincedLemongrass(260, p),
  );
/** Shrimp paste beaten pale and foamy with sugar, lime and hot oil, chilli on top. */
const shrimpPasteBowl = () => {
  const l = liquid('#9a7080', 0.4, { rough: 0.5 });
  l.position.y = 0.2;
  const foam = scatter(
    sphere(6),
    mat('#c8aab4', { rough: 0.3, coat: 0.6 }),
    70,
    (_i, o, r) => {
      const a = r() * TAU;
      const d = Math.sqrt(r()) * 0.34;
      o.position.set(Math.cos(a) * d, 0.205, Math.sin(a) * d);
      o.scale.setScalar(0.008 + r() * r() * 0.02);
    },
    4,
  );
  return group(enamelDish(), l, foam, chiliCoins(5, 0.2, 0.21, 6));
};
const brokenRice = () => {
  const rice = riceMound(0.37, 0.24, 900, false);
  rice.position.y = 0.1;
  return group(enamelDish(), rice);
};

function rockSugar(): THREE.Group {
  const g = enamelDish();
  const r = rng(5);
  const m = mat('#ffe6a8', { rough: 0.08, coat: 1, opacity: 0.86, soft: 1 });
  for (let i = 0; i < 14; i++) {
    const c = geo(`rock${i % 4}`, () => {
      const q = new THREE.DodecahedronGeometry(0.1, 0);
      const p = q.attributes.position as THREE.BufferAttribute;
      for (let k = 0; k < p.count; k++) {
        const s = 1 + noise(p.getX(k) * 14 + i, p.getY(k) * 14, p.getZ(k) * 14) * 0.5;
        p.setXYZ(k, p.getX(k) * s * 1.15, p.getY(k) * s * 0.85, p.getZ(k) * s);
      }
      q.computeVertexNormals();
      return q;
    });
    const a = i * 2.4;
    const q = Math.sqrt(i / 14) * 0.27;
    g.add(
      mesh(c, m, [Math.cos(a) * q, 0.2 + (1 - q / 0.3) * 0.14, Math.sin(a) * q], 0.8 + r() * 0.5, [
        r() * 3,
        r() * 3,
        r() * 3,
      ]),
    );
  }
  return g;
}
function palmSugarDish(): THREE.Group {
  const g = enamelDish();
  const m = flesh({ rough: 0.72, coat: 0.08, soft: 0.5, grain: 44, relief: 0.35, mottle: 0.3, tint: '#8a5220' });
  const spots = [
    [-0.16, 0.15, 0.04],
    [0.17, 0.15, 0.08],
    [0.0, 0.25, -0.05],
  ] as const;
  spots.forEach(([x, y, z], i) => g.add(mesh(palmSugar(), m, [x, y, z], undefined, [0.1 * i, i, 0.12])));
  return g;
}

// ---- Water and coconut ----

function jug(): THREE.Group {
  const water = mat('#a9d8e6', { opacity: 0.34, rough: 0.04, coat: 1 });
  const side = glass();
  const g = group(
    mesh(
      lathe('jugwater', [
        [0, 0.06],
        [0.25, 0.06],
        [0.295, 0.12],
        [0.3, 0.4],
        [0.275, 0.52],
        [0, 0.521],
      ]),
      water,
    ),
    mesh(
      lathe('jug', [
        [0, 0.03],
        [0.26, 0],
        [0.32, 0.07],
        [0.335, 0.38],
        [0.29, 0.6],
        [0.3, 0.72],
        [0.335, 0.78],
        [0.32, 0.785],
        [0.275, 0.7],
        [0.27, 0.6],
        [0.312, 0.38],
        [0.3, 0.09],
        [0, 0.06],
      ]),
      side,
    ),
    mesh(
      tube(
        'jughandle',
        [
          [0.28, 0.66, 0],
          [0.46, 0.66, 0],
          [0.5, 0.46, 0],
          [0.42, 0.26, 0],
          [0.31, 0.22, 0],
        ],
        0.03,
        30,
      ),
      glass('#cfe3e6', 0.25),
    ),
  );
  return g;
}
function kettle(): THREE.Group {
  const steel = mat('#cfd5d9', { metal: 0.96, rough: 0.16, grain: 30, relief: 0.02, stretch: [0.4, 4, 0.4] });
  const black = mat('#1f2327', { rough: 0.45, coat: 0.3 });
  return group(
    mesh(
      lathe('kettle', [
        [0, 0.02],
        [0.36, 0],
        [0.425, 0.06],
        [0.43, 0.16],
        [0.38, 0.36],
        [0.26, 0.5],
        [0.2, 0.53],
      ]),
      steel,
    ),
    mesh(
      lathe('kettlelid', [
        [0.215, 0.525],
        [0.21, 0.545],
        [0.14, 0.585],
        [0, 0.6],
      ]),
      steel,
    ),
    mesh(
      lathe('kettleknob', [
        [0, 0.59],
        [0.025, 0.6],
        [0.05, 0.635],
        [0.035, 0.665],
        [0, 0.67],
      ]),
      black,
    ),
    mesh(
      tube(
        'kettlespout',
        [
          [-0.36, 0.18, 0],
          [-0.5, 0.27, 0],
          [-0.57, 0.42, 0],
          [-0.67, 0.5, 0],
        ],
        0.052,
        24,
      ),
      steel,
    ),
    mesh(
      tube(
        'kettlearch',
        [
          [-0.27, 0.5, 0],
          [-0.29, 0.76, 0],
          [0, 0.94, 0],
          [0.29, 0.76, 0],
          [0.27, 0.5, 0],
        ],
        0.02,
        40,
      ),
      steel,
    ),
    mesh(
      tube(
        'kettlegrip',
        [
          [-0.2, 0.85, 0],
          [0, 0.94, 0],
          [0.2, 0.85, 0],
        ],
        0.04,
        20,
      ),
      black,
    ),
  );
}
/** Young coconut trimmed for drinking: pale fibrous husk cut to a point, a cap of green left on. */
function coconut(): THREE.Group {
  const husk = sculpt('coconut', ball(26), (p, n, d) => {
    const a = Math.atan2(n.z, n.x);
    const cut = smoothstep(0.2, 0.75, n.y);
    const facet = Math.abs(((a / TAU) * 11 + 20) % 1) - 0.5;
    p.y = n.y > 0.8 ? 0.8 + (n.y - 0.8) * 0.15 : n.y;
    d.c.copy(ink('#5c9c34'));
    over(d, '#93bf4e', smoothstep(-0.2, 0.6, fbm(n.x * 2, n.y * 2, n.z * 2)) * 0.6);
    over(d, '#f2ead0', cut);
    over(d, '#d2bd8c', cut * smoothstep(0.1, 0.5, noise(a * 14, n.y * 2, 1)) * 0.7);
    d.push = -cut * 0.06 * (1 - Math.cos(facet * TAU)) * 0.4 + noise(n.x * 3, n.y * 3, n.z * 3) * 0.03;
  });
  const mouth = sculpt(
    'cocomouth',
    puck((a) => 0.15 * (1 + 0.05 * Math.sin(a * 5)), 0.03, 12, 40, 0.3),
    (_p, _n, d, _u, v) => {
      d.c.copy(ink('#fdfbf2'));
      over(d, '#cfe2dd', smoothstep(0.75, 0.6, v > 1 ? 2 - v : v));
    },
  );
  const straw = tex(
    'straw',
    64,
    64,
    (g, w, h) => {
      g.fillStyle = '#fffdf6';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#d8432b';
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(w, h / 2);
      g.lineTo(w, h);
      g.lineTo(0, h / 2);
      g.fill();
    },
    [1, 7],
  );
  return group(
    mesh(
      husk,
      flesh({ rough: 0.5, coat: 0.2, soft: 0.5, grain: 40, relief: 0.14, mottle: 0.2, tint: '#cdd8a0' }),
      [0, 0.43, 0],
      0.44,
    ),
    mesh(mouth, flesh({ rough: 0.2, coat: 0.6, soft: 0.8 }), [0, 0.785, 0]),
    mesh(
      cyl(0.024, 0.024, 0.6, 18),
      mat('#ffffff', { map: straw, rough: 0.35, coat: 0.4 }),
      [0.07, 1.0, 0],
      undefined,
      [0, 0, -0.25],
    ),
  );
}

// ---- The shelf ----

const RED = '#c62828';
export const PANTRY: Record<string, () => THREE.Group> = {
  'Nước mắm': () =>
    bottle({
      text: 'NƯỚC\nMẮM',
      bg: '#f6c73c',
      ink: '#7c1d0f',
      accent: '#a3261a',
      mark: 'fish',
      liquid: '#8f3a0d',
      cap: RED,
    }),
  'Dầu ăn': () =>
    bottle({
      text: 'DẦU\nĂN',
      bg: '#fff6d8',
      ink: '#8a5a00',
      accent: '#e08a00',
      mark: 'drop',
      liquid: '#f0bb1c',
      cap: '#e08a00',
      tall: 1.06,
      clear: true,
    }),
  'Dầu hào': () =>
    bottle({
      text: 'DẦU\nHÀO',
      bg: '#b81f24',
      ink: '#ffe9a8',
      accent: '#f2c14a',
      mark: 'star',
      liquid: '#2b140b',
      cap: '#1d1d1d',
      tall: 0.96,
    }),
  Giấm: () =>
    bottle({
      text: 'GIẤM\nGẠO',
      bg: '#fbfdf6',
      ink: '#2a6238',
      accent: '#2f8f4e',
      mark: 'grain',
      liquid: '#f1eac0',
      cap: '#2f8f4e',
      tall: 0.98,
      clear: true,
    }),
  Vodka: () =>
    bottle({
      text: 'VODKA',
      bg: '#16325c',
      ink: '#ffffff',
      accent: '#c3ccd4',
      mark: 'star',
      liquid: '#e2f1f7',
      cap: '#b9c3cc',
      tall: 1.02,
      clear: true,
    }),
  'Si-rô vani': () =>
    bottle({
      text: 'SI-RÔ\nVANI',
      bg: '#fff3df',
      ink: '#5a2a14',
      accent: '#a5622e',
      mark: 'leaf',
      liquid: '#5a2a14',
      cap: '#3a1d10',
      tall: 0.82,
    }),
  'Tương hoisin': () =>
    jar({ text: 'TƯƠNG\nHOISIN', bg: '#b3261e', ink: '#ffe9b8', accent: '#f2b632', mark: 'star' }, '#3c170c'),
  'Bơ đậu phộng': () =>
    jar({ text: 'ĐẬU\nPHỘNG', bg: '#fff0d2', ink: '#8a4b12', accent: '#c8372d', mark: 'nut' }, '#b97a36'),
  'Cà phê hòa tan': () =>
    jar({ text: 'CÀ PHÊ\nHÒA TAN', bg: '#e0cca8', ink: '#4a2614', accent: '#6b3a1e', mark: 'cup' }, '#4a2614'),
  'Mắm tôm': () =>
    jar({ text: 'MẮM\nTÔM', bg: '#f3e3ea', ink: '#5a2746', accent: '#7c3a62', mark: 'shrimp' }, '#8d6576'),
  'Mắm ruốc': () =>
    jar({ text: 'MẮM\nRUỐC', bg: '#f7dcb4', ink: '#7a2412', accent: '#b3401e', mark: 'shrimp' }, '#7a4636'),
  Mayonnaise: () =>
    jar({ text: 'MAYON\nNAISE', bg: '#fdfbf0', ink: '#1f5c8f', accent: '#e8b422', mark: 'drop' }, '#f8efcf'),
  'Sữa đặc': () => can({ text: 'SỮA\nĐẶC', bg: '#1f4fa8', ink: '#ffffff', accent: '#f6c12c', mark: 'cow' }),
  'Nước cốt dừa': () => can({ text: 'CỐT\nDỪA', bg: '#fbfdf8', ink: '#23703a', accent: '#2f8f4e', mark: 'palm' }),
  'Sữa tươi': carton,
  Đường: sugar,
  Muối: salt,
  Tiêu: pepper,
  'Bột nghệ': turmeric,
  'Cà phê xay': () => coffee('#3a1c0e', '#6b3d22', 4),
  'Cà phê Robusta': () => coffee('#2a130a', '#553019', 5),
  'Bột gạo': () => bag({ text: 'BỘT\nGẠO', bg: '#fbf6e9', ink: '#b3261e', accent: '#c62828', mark: 'grain' }),
  'Bột bắp': () => bag({ text: 'BỘT\nBẮP', bg: '#f7df86', ink: '#7a5600', accent: '#a87800', mark: 'grain' }),
  'Bột mì': () => bag({ text: 'BỘT\nMÌ', bg: '#e6d0ab', ink: '#5d4022', accent: '#7a5630', mark: 'grain' }),
  'Bột báng': () => bag({ text: 'BỘT\nBÁNG', bg: '#f4f6fb', ink: '#1f4fa8', accent: '#3a6fd0', mark: 'grain' }),
  'Mè rang': sesameDish,
  'Đậu phộng rang': peanutDish,
  'Bột năng': () => bag({ text: 'BỘT\nNĂNG', bg: '#e4efe6', ink: '#1f5c3a', accent: '#2f8f4e', mark: 'leaf' }),
  'Hạt điều màu': annatto,
  'Ớt khô': driedChili,
  'Sả băm': lemongrassDish,
  'Gạo tấm': brokenRice,
  'Bát mắm tôm': shrimpPasteBowl,
  'Đường phèn': rockSugar,
  'Đường thốt nốt': palmSugarDish,
  'Nước ấm': jug,
  'Nước sôi': kettle,
  'Nước dừa': coconut,
};
