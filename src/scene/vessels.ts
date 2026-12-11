/**
 * Pots, pans, bowls and glasses.
 *
 * `inner` is the usable radius, `y0` the height of the inside floor, `h` the usable depth, `r` the outer radius and
 * `top` the height of the rim. The stage uses these numbers to place food and liquid, so keep them in step with the
 * shapes below.
 */
import * as THREE from 'three';
import type { VesselId } from '../data/types.ts';
import {
  cyl,
  flesh,
  geo,
  glass,
  glaze,
  group,
  lathe,
  latheSharp,
  mat,
  mesh,
  metal,
  scatter,
  sphere,
  TAU,
  tex,
  torus,
  tube,
} from './kit.ts';
import { fbm, noise, smoothstep } from './noise.ts';
import { ball, ink, limb, over, sculpt, type Painter } from './sculpt.ts';

export interface Vessel {
  g: THREE.Group;
  inner: number;
  y0: number;
  h: number;
  flat?: boolean;
  station: 'prep' | 'stove' | 'serve';
  r: number;
  top: number;
}

const DS = { side: THREE.DoubleSide } as const;
type Profile = [number, number][];

/** Hand-painted lotus scroll in cobalt, running around a bowl. */
const blueWhite = (rep: number) =>
  tex(
    `lam${rep}`,
    1024,
    512,
    (g, w, h, r) => {
      g.fillStyle = '#f9f7ee';
      g.fillRect(0, 0, w, h);
      g.scale(2, 2);
      g.strokeStyle = g.fillStyle = '#2450a4';
      g.lineCap = 'round';
      g.fillRect(0, 10, w, 11);
      g.fillRect(0, 30, w, 3);
      g.fillRect(0, h / 2 - 26, w, 6);
      for (let k = 0; k < 2; k++) {
        const ox = k * 256 + 128;
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(ox - 128, 150);
        g.bezierCurveTo(ox - 70, 70, ox + 70, 220, ox + 128, 150);
        g.stroke();
        for (let i = 0; i < 5; i++) {
          g.save();
          g.translate(ox, 128);
          g.rotate((i - 2) * 0.5);
          // the brush leaves more pigment at the tip than at the base
          const wash = g.createLinearGradient(0, 14, 0, -52);
          wash.addColorStop(0, '#7f9cd0');
          wash.addColorStop(1, '#1d418c');
          g.fillStyle = wash;
          g.beginPath();
          g.moveTo(0, 14);
          g.quadraticCurveTo(22, -20, 0, -52);
          g.quadraticCurveTo(-22, -20, 0, 14);
          g.fill();
          g.restore();
        }
        for (const [x, y, a] of [
          [-84, 112, -0.6],
          [-62, 176, 2.3],
          [74, 188, 0.7],
          [92, 118, 2.6],
        ] as const) {
          g.save();
          g.translate(ox + x, y);
          g.rotate(a);
          g.globalAlpha = 0.66;
          g.beginPath();
          g.ellipse(0, 0, 24, 9, 0, 0, TAU);
          g.fill();
          g.globalAlpha = 0.9;
          g.lineWidth = 1.6;
          g.beginPath();
          g.moveTo(-24, 0);
          g.lineTo(26, 0);
          g.stroke();
          g.restore();
        }
      }
      // iron specks in the clay
      g.fillStyle = '#8a7a5c';
      for (let i = 0; i < 60; i++) {
        g.globalAlpha = 0.12 + r() * 0.25;
        g.beginPath();
        g.arc(r() * 512, r() * 256, 0.4 + r() * 0.8, 0, TAU);
        g.fill();
      }
      g.globalAlpha = 1;
    },
    [rep, 1],
  );

/** White glaze: slightly uneven, as it runs a little before it sets. */
const china = () =>
  glaze('#fbf9f0', { rough: 0.2, coat: 1, soft: 0.35, grain: 5, relief: 0.012, mottle: 0.1, tint: '#efe7d2', ...DS });
const painted = (rep: number) =>
  mat('#ffffff', { rough: 0.22, coat: 1, soft: 0.25, grain: 5, relief: 0.012, map: blueWhite(rep), ...DS });
const cobalt = () => glaze('#2450a4', { grain: 9, mottle: 0.35, tint: '#7f97c8' });
const enamel = (c: string) => glaze(c, { rough: 0.24, grain: 6, relief: 0.014, mottle: 0.12, tint: '#d7dde6', ...DS });

const rimRing = (r: number, y: number, t: number, m: THREE.Material) =>
  mesh(torus(r, t), m, [0, y, 0], undefined, [Math.PI / 2, 0, 0]);
/** Lathe whose surface is painted, for clay and iron that have seen many fires. */
const thrown = (key: string, pts: Profile, paint: Painter) =>
  sculpt(`pot-${key}`, () => lathe(`raw-${key}`, pts, 110).clone(), paint);

/** Fired clay: warm and patchy, black where the flames reach. `burn` is the height of the soot. */
const clayPaint =
  (burn: number): Painter =>
  (p, _n, d) => {
    d.c.copy(ink('#b0592c'));
    over(d, '#d18a55', smoothstep(0, 0.6, fbm(p.x * 2.2, p.y * 4, p.z * 2.2)) * 0.6);
    over(d, '#7c3416', smoothstep(0, 0.6, -fbm(p.x * 3 + 4, p.y * 5, p.z * 3)) * 0.55);
    const soot = burn > 0 ? smoothstep(burn, 0, p.y + noise(p.x * 4, p.y * 3, p.z * 4) * 0.13) : 0;
    over(d, '#1d120e', soot * 0.88);
    // finger grooves left by the potter's wheel
    d.push = Math.sin(p.y * 70) * 0.004 + noise(p.x * 11, p.y * 11, p.z * 11) * 0.006;
  };
const bisque = () =>
  flesh({ rough: 0.86, coat: 0, soft: 0.12, grain: 46, relief: 0.22, mottle: 0.3, tint: '#c99a78', ...DS });

/** End-grain chopping block: growth rings, radial cracks, knife marks. */
const logSlice = (oiled: boolean) =>
  tex(`log${oiled}`, 1024, 1024, (g, w, _h, r) => {
    const c = w / 2;
    g.fillStyle = oiled ? '#cd9657' : '#dcb27a';
    g.fillRect(0, 0, w, w);
    const wob = [r() * 6, r() * 6, r() * 6];
    const outline = (q: number, a: number) =>
      q *
      (1 + 0.05 * Math.sin(a * 2 + wob[0]!) + 0.025 * Math.sin(a * 3 + wob[1]!) + 0.008 * Math.sin(a * 9 + wob[2]!));
    for (let q = 6; q < c * 1.1; q += 4 + r() * 13) {
      g.strokeStyle = oiled ? '#7a4419' : '#9a6a34';
      g.globalAlpha = 0.12 + r() * 0.34;
      g.lineWidth = 1 + r() * 4.5;
      g.beginPath();
      for (let a = 0; a <= TAU + 0.05; a += 0.05)
        g.lineTo(c + 26 + Math.cos(a) * outline(q, a), c - 14 + Math.sin(a) * outline(q, a));
      g.stroke();
    }
    const heart = g.createRadialGradient(c + 26, c - 14, 0, c + 26, c - 14, c * 0.62);
    heart.addColorStop(0, 'rgba(110,56,20,.42)');
    heart.addColorStop(1, 'rgba(110,56,20,0)');
    g.globalAlpha = 1;
    g.fillStyle = heart;
    g.fillRect(0, 0, w, w);
    for (let i = 0; i < 260; i++) {
      const a = r() * TAU;
      const q = c * (0.1 + r() * 0.9);
      const l = 10 + r() * 46;
      g.strokeStyle = '#6a3a14';
      g.globalAlpha = 0.05 + r() * 0.12;
      g.lineWidth = 0.6 + r() * 1.2;
      g.beginPath();
      g.moveTo(c + 26 + Math.cos(a) * q, c - 14 + Math.sin(a) * q);
      g.lineTo(c + 26 + Math.cos(a) * (q + l), c - 14 + Math.sin(a) * (q + l));
      g.stroke();
    }
    for (let i = 0; i < 90; i++) {
      // knife marks, mostly in one direction
      const x = c + (r() - 0.5) * c * 1.1;
      const y = c + (r() - 0.5) * c * 1.1;
      const a = -0.5 + (r() - 0.5) * 0.5;
      const l = 30 + r() * 110;
      g.strokeStyle = r() > 0.5 ? '#fbe6c0' : '#5a3012';
      g.globalAlpha = 0.1 + r() * 0.2;
      g.lineWidth = 1 + r() * 1.2;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
    g.globalAlpha = 1;
  });
function boardOf(sheet: boolean): Vessel {
  const bark = sculpt(
    'bark',
    () => new THREE.CylinderGeometry(1.29, 1.27, 0.17, 160, 8, true),
    (p, _n, d) => {
      const a = Math.atan2(p.z, p.x);
      const ribs = noise(Math.cos(a) * 24, p.y * 5, Math.sin(a) * 24);
      d.c.copy(ink('#8a5a30'));
      over(d, '#5a3417', smoothstep(0, 0.5, ribs) * 0.8);
      over(d, '#b98850', smoothstep(0, 0.5, -ribs) * 0.5);
      d.push = ribs * 0.022 - 0.03 * smoothstep(0.065, 0.085, Math.abs(p.y));
    },
  );
  const face = geo('boardface', () => new THREE.CircleGeometry(1.275, 110).rotateX(-Math.PI / 2));
  const g = group(
    mesh(
      bark,
      flesh({ rough: 0.9, coat: 0, soft: 0.1, grain: 30, relief: 0.3, mottle: 0.3, tint: '#8a6a48' }),
      [0, 0.083, 0],
    ),
    mesh(
      face,
      mat('#ffffff', { map: logSlice(!sheet), rough: 0.56, coat: 0.12, grain: 60, relief: 0.06 }),
      [0, 0.168, 0],
    ),
  );
  return { g, inner: 0.9, y0: 0.17, h: 0.1, flat: true, station: 'prep', r: 1.35, top: 0.18 };
}

const BUILD: Record<VesselId, () => Vessel> = {
  pot() {
    const navy = glaze('#12244d');
    const g = group(
      mesh(
        latheSharp(
          'potout',
          [
            [0, 0],
            [0.96, 0],
            [1.02, 0.05],
            [1.05, 0.14],
            [1.05, 1.0],
            [1.1, 1.04],
          ],
          96,
        ),
        enamel('#2456b0'),
      ),
      mesh(
        latheSharp(
          'potin',
          [
            [1.09, 1.045],
            [1.0, 1.0],
            [1.0, 0.1],
            [0.94, 0.06],
            [0, 0.06],
          ],
          96,
        ),
        enamel('#fbfaf4'),
      ),
      rimRing(1.095, 1.045, 0.03, navy),
      // white speckle band, as on old enamelware
      scatter(
        sphere(6),
        glaze('#f4f6fb'),
        150,
        (_i, o, r) => {
          const a = r() * TAU;
          const s = 0.006 + r() * r() * 0.02;
          o.position.set(Math.cos(a) * 1.052, 0.16 + r() * 0.8, Math.sin(a) * 1.052);
          o.rotation.set(0, -a, 0);
          o.scale.set(s * 0.25, s, s);
        },
        4,
      ),
    );
    const handle = tube(
      'poth',
      [
        [0, 0.02, -0.2],
        [0.18, 0.05, -0.16],
        [0.22, 0.05, 0],
        [0.18, 0.05, 0.16],
        [0, 0.02, 0.2],
      ],
      0.045,
    );
    for (const s of [-1, 1]) g.add(mesh(handle, navy, [s * 1.04, 0.72, 0], [s, 1, 1]));
    return { g, inner: 0.99, y0: 0.07, h: 0.92, station: 'stove', r: 1.3, top: 1.05 };
  },

  clay() {
    const outside = thrown(
      'clay',
      [
        [0, 0],
        [0.62, 0],
        [0.86, 0.12],
        [1.03, 0.36],
        [1.0, 0.56],
        [1.06, 0.66],
      ],
      clayPaint(0.34),
    );
    const inside = glaze('#54230f', { rough: 0.3, grain: 7, relief: 0.03, mottle: 0.5, tint: '#a5684a', ...DS });
    const handle = sculpt(
      'clayhandle',
      limb(
        [
          [0, 0, 0],
          [0.2, 0.06, 0],
          [0.42, 0.12, 0],
          [0.6, 0.16, 0],
        ],
        (t) => 0.115 - t * 0.03 + 0.012 * Math.pow(t, 6),
        30,
        24,
      ),
      (p, n, d, u, v) => {
        clayPaint(-1)(p, n, d, u, v);
        d.push = Math.sin(u * 60) * 0.003;
      },
    );
    const g = group(
      mesh(outside, bisque()),
      mesh(
        lathe(
          'clayi',
          [
            [1.04, 0.67],
            [0.95, 0.57],
            [0.97, 0.38],
            [0.82, 0.18],
            [0.6, 0.08],
            [0, 0.07],
          ],
          96,
        ),
        inside,
      ),
      rimRing(1.05, 0.665, 0.035, glaze('#6f321a', { grain: 8, mottle: 0.4, tint: '#b98262' })),
      mesh(handle, bisque(), [0.97, 0.42, 0]),
      scatter(sphere(8), bisqueDot(), 26, (k, q) => {
        const a = (k / 26) * TAU;
        q.position.set(Math.cos(a) * 1.035, 0.4, Math.sin(a) * 1.035);
        q.scale.setScalar(0.026);
      }),
    );
    return { g, inner: 0.94, y0: 0.09, h: 0.5, station: 'stove', r: 1.3, top: 0.67 };
  },

  pan() {
    // carbon steel, seasoned: blue-brown where the oil has baked on, bare rings from the scraper
    const steel = thrown(
      'pan',
      [
        [0, 0],
        [0.9, 0.0],
        [1.12, 0.06],
        [1.3, 0.3],
        [1.32, 0.32],
        [1.28, 0.325],
        [1.1, 0.1],
        [0.88, 0.045],
        [0, 0.04],
      ],
      (p, _n, d) => {
        const q = Math.hypot(p.x, p.z);
        d.c.copy(ink('#3a3d42'));
        over(d, '#5d4a3a', smoothstep(0.1, 0.6, fbm(p.x * 1.8, 3, p.z * 1.8)) * 0.6);
        over(d, '#23262b', smoothstep(0.5, 1.2, q) * 0.6);
        over(d, '#7e8488', smoothstep(0.25, 0.5, noise(q * 46, 1, 2)) * 0.35 * smoothstep(1.05, 0.8, q));
      },
    );
    // steel socket and wooden handle on one axis, rising away from the rim
    const grip = group(
      mesh(cyl(0.05, 0.065, 0.36, 18), metal('#8d949b'), [0.14, 0, 0], undefined, [0, 0, -Math.PI / 2]),
      mesh(
        geo('panh', () => new THREE.CapsuleGeometry(0.085, 0.95, 8, 22)),
        mat('#8f5227', {
          rough: 0.5,
          coat: 0.45,
          grain: 26,
          stretch: [4, 0.35, 4],
          mottle: 0.75,
          tint: '#5c3014',
          relief: 0.1,
        }),
        [0.83, 0, 0],
        undefined,
        [0, 0, -Math.PI / 2],
      ),
    );
    grip.position.set(1.23, 0.29, 0.36);
    grip.rotation.set(0, -0.28, 0.2, 'YZX');
    const g = group(
      mesh(
        steel,
        flesh({
          rough: 0.4,
          metal: 0.6,
          coat: 0.25,
          soft: 0,
          grain: 34,
          relief: 0.06,
          mottle: 0.25,
          tint: '#8a8f96',
          ...DS,
        }),
      ),
      rimRing(1.3, 0.32, 0.018, metal('#8d949b', 0.35)),
      grip,
    );
    return { g, inner: 1.0, y0: 0.05, h: 0.24, station: 'stove', r: 1.4, top: 0.33 };
  },

  grill() {
    const coal = flesh({
      rough: 1,
      coat: 0,
      soft: 0,
      grain: 5,
      relief: 0.35,
      mottle: 0,
      glow: '#ff3a08',
      glowPower: 0.55,
    });
    const lump = sculpt('coal', ball(4), (p, n, d) => {
      const facet = Math.round(noise(n.x * 1.7, n.y * 1.7, n.z * 1.7) * 4) / 4;
      p.multiplyScalar(0.15 * (1 + facet * 0.5));
      d.c.copy(ink('#1c1614'));
      over(d, '#b9b2aa', smoothstep(-0.1, 0.5, n.y * 0.6 + noise(n.x * 5, n.y * 5, n.z * 5)) * 0.75); // ash
    });
    const g = group(
      mesh(
        thrown(
          'brazier',
          [
            [0, 0],
            [0.8, 0],
            [1.02, 0.2],
            [1.12, 0.52],
            [1.12, 0.6],
            [1.04, 0.6],
            [0.98, 0.42],
            [0, 0.4],
          ],
          (p, n, d, u, v) => {
            clayPaint(-1)(p, n, d, u, v);
            over(d, '#1a100c', smoothstep(0.5, 0.62, p.y + noise(p.x * 5, p.y * 5, p.z * 5) * 0.08) * 0.8); // soot on the lip
          },
        ),
        bisque(),
      ),
      scatter(lump, coal, 52, (k, q, r) => {
        const a = k * 2.4;
        const d = Math.sqrt(k / 52) * 0.88;
        q.position.set(Math.cos(a) * d, 0.43 + r() * 0.06, Math.sin(a) * d);
        q.rotation.set((r() - 0.5) * 0.7, r() * 6, (r() - 0.5) * 0.7);
        q.scale.setScalar(0.7 + r() * 0.6);
      }),
    );
    const wire = mat('#8f959a', { metal: 0.85, rough: 0.42, grain: 18, mottle: 0.5, tint: '#4a3a30' });
    for (let i = -6; i <= 6; i++) {
      const z = i * 0.16;
      const l = Math.sqrt(Math.max(0.01, 1.14 ** 2 - z * z)) * 2;
      g.add(mesh(cyl(0.013, 0.013, l, 8), wire, [0, 0.68, z], undefined, [0, 0, Math.PI / 2]));
      if (i % 3 === 0) g.add(mesh(cyl(0.015, 0.015, l, 8), wire, [z, 0.665, 0], undefined, [Math.PI / 2, 0, 0]));
    }
    g.add(rimRing(1.14, 0.68, 0.025, wire));
    g.userData.coal = coal;
    return { g, inner: 0.82, y0: 0.7, h: 0.1, flat: true, station: 'stove', r: 1.3, top: 0.72 };
  },

  bowl() {
    const g = group(
      mesh(
        lathe(
          'mixo',
          [
            [0, 0],
            [0.42, 0],
            [0.5, 0.05],
            [0.86, 0.3],
            [1.06, 0.66],
            [1.1, 0.68],
          ],
          96,
        ),
        enamel('#3aa39a'),
      ),
      mesh(
        lathe(
          'mixi',
          [
            [1.09, 0.685],
            [1.0, 0.64],
            [0.8, 0.32],
            [0.45, 0.1],
            [0, 0.08],
          ],
          96,
        ),
        enamel('#fbfaf4'),
      ),
      rimRing(1.095, 0.685, 0.028, glaze('#12615b')),
    );
    return { g, inner: 0.95, y0: 0.1, h: 0.54, station: 'prep', r: 1.15, top: 0.69 };
  },

  basin() {
    const g = group(
      mesh(
        lathe(
          'baso',
          [
            [0, 0],
            [0.9, 0],
            [1.1, 0.12],
            [1.3, 0.42],
            [1.36, 0.43],
          ],
          96,
        ),
        enamel('#f2f7f7'),
      ),
      mesh(
        lathe(
          'basi',
          [
            [1.35, 0.435],
            [1.24, 0.4],
            [1.04, 0.13],
            [0.88, 0.05],
            [0, 0.05],
          ],
          96,
        ),
        enamel('#e6f3f3'),
      ),
      rimRing(1.35, 0.435, 0.03, glaze('#d8432b')),
    );
    return { g, inner: 1.2, y0: 0.06, h: 0.36, station: 'prep', r: 1.4, top: 0.44 };
  },

  board: () => boardOf(false),
  sheet: () => boardOf(true),

  dip() {
    const g = group(
      mesh(
        lathe(
          'dipo',
          [
            [0, 0],
            [0.4, 0],
            [0.44, 0.08],
            [0.78, 0.3],
            [0.92, 0.58],
            [0.94, 0.6],
          ],
          96,
        ),
        painted(3),
      ),
      mesh(
        lathe(
          'dipi',
          [
            [0.935, 0.605],
            [0.86, 0.56],
            [0.72, 0.3],
            [0.4, 0.13],
            [0, 0.11],
          ],
          96,
        ),
        china(),
      ),
      rimRing(0.935, 0.605, 0.018, cobalt()),
    );
    return { g, inner: 0.84, y0: 0.12, h: 0.45, station: 'prep', r: 0.98, top: 0.61 };
  },

  soup() {
    const g = group(
      mesh(
        lathe(
          'soupo',
          [
            [0, 0],
            [0.5, 0],
            [0.54, 0.12],
            [0.94, 0.34],
            [1.22, 0.78],
            [1.25, 0.8],
          ],
          96,
        ),
        painted(4),
      ),
      mesh(
        lathe(
          'soupi',
          [
            [1.245, 0.805],
            [1.16, 0.75],
            [0.88, 0.34],
            [0.5, 0.17],
            [0, 0.15],
          ],
          96,
        ),
        china(),
      ),
      rimRing(1.245, 0.805, 0.02, cobalt()),
    );
    return { g, inner: 1.12, y0: 0.18, h: 0.58, station: 'serve', r: 1.3, top: 0.81 };
  },

  plate() {
    const band = (key: string, a: number, b: number) =>
      geo(key, () => new THREE.RingGeometry(a, b, 96).rotateX(-Math.PI / 2));
    const g = group(
      mesh(
        lathe(
          'plo',
          [
            [0, 0],
            [0.7, 0],
            [0.78, 0.05],
            [1.2, 0.17],
            [1.36, 0.22],
            [1.34, 0.245],
            [1.16, 0.2],
            [0.76, 0.09],
            [0, 0.08],
          ],
          110,
        ),
        china(),
      ),
      rimRing(1.345, 0.232, 0.02, cobalt()),
      mesh(band('plr', 1.0, 1.05), cobalt(), [0, 0.168, 0]),
    );
    return { g, inner: 0.86, y0: 0.1, h: 0.12, flat: true, station: 'serve', r: 1.4, top: 0.25 };
  },

  glass() {
    const wall = mesh(
      latheSharp(
        'gls',
        [
          [0, 0.0],
          [0.5, 0],
          [0.52, 0.04],
          [0.6, 1.36],
          [0.575, 1.365],
          [0.5, 0.1],
          [0, 0.09],
        ],
        96,
      ),
      glass(),
    );
    const g = group(wall, rimRing(0.588, 1.36, 0.014, glass('#e6f2f4', 0.4)));
    return { g, inner: 0.5, y0: 0.1, h: 1.2, station: 'serve', r: 0.85, top: 1.37 };
  },

  cup() {
    const g = group(
      mesh(
        lathe(
          'cupo',
          [
            [0, 0.04],
            [0.34, 0.04],
            [0.5, 0.2],
            [0.6, 0.6],
            [0.62, 0.8],
          ],
          96,
        ),
        painted(2),
      ),
      mesh(
        lathe(
          'cupi',
          [
            [0.615, 0.805],
            [0.57, 0.78],
            [0.55, 0.58],
            [0.45, 0.22],
            [0.3, 0.12],
            [0, 0.11],
          ],
          96,
        ),
        china(),
      ),
      rimRing(0.617, 0.805, 0.014, cobalt()),
      mesh(torus(0.2, 0.045, Math.PI * 1.2), china(), [0.62, 0.46, 0], undefined, [0, 0, -Math.PI * 0.6]),
      mesh(
        lathe(
          'sau',
          [
            [0, 0],
            [0.5, 0],
            [0.9, 0.09],
            [0.92, 0.11],
            [0.88, 0.115],
            [0.48, 0.04],
            [0, 0.035],
          ],
          96,
        ),
        china(),
      ),
      rimRing(0.905, 0.108, 0.014, cobalt()),
    );
    return { g, inner: 0.555, y0: 0.14, h: 0.6, station: 'serve', r: 0.98, top: 0.81 };
  },

  tray: () => ({ g: group(), inner: 2, y0: 0.02, h: 0.1, flat: true, station: 'prep', r: 2.2, top: 0.1 }),
};
function bisqueDot() {
  return mat('#c9794a', { rough: 0.85, soft: 0.1, grain: 10, mottle: 0.3, tint: '#a5684a' });
}

export const makeVessel = (id: VesselId): Vessel => BUILD[id]();

/** Glass lid for steps that cook covered. */
export const lid = (r: number): THREE.Group =>
  group(
    mesh(
      lathe(
        `lid${r}`,
        [
          [r, 0],
          [r, 0.02],
          [r * 0.85, 0.12],
          [r * 0.4, 0.27],
          [0, 0.3],
        ],
        96,
      ),
      glass('#cfe3e6', 0.2),
    ),
    rimRing(r, 0.01, 0.03, metal()),
    mesh(sphere(20), mat('#22262a', { rough: 0.4, coat: 0.4 }), [0, 0.37, 0], 0.09),
  );

/** Lacquered wooden chopsticks: square at the hand, round at the tip. */
export const chopsticks = (): THREE.Group => {
  const stick = sculpt(
    'chopstick',
    limb(
      [
        [0, 0, -1.25],
        [0, 0, 0],
        [0, 0, 1.25],
      ],
      (t) => 0.018 + t * 0.012,
      40,
      14,
    ),
    (p, _n, d, u) => {
      d.c.copy(ink('#8a4520'));
      over(d, '#4f220c', smoothstep(0, 0.5, noise(p.x * 60, p.y * 60, p.z * 2.5)) * 0.7);
      over(d, '#c8372d', smoothstep(0.93, 0.94, u));
      over(d, '#e8c15a', smoothstep(0.915, 0.92, u) * smoothstep(0.935, 0.93, u));
    },
  );
  const g = group();
  const m = flesh({ rough: 0.4, coat: 0.6, soft: 0.1, grain: 20, relief: 0.04, mottle: 0.2, tint: '#7a4020' });
  for (const s of [0, 1]) g.add(mesh(stick, m, [s * 0.12, 0.05, 0], undefined, [0, s * -0.05, 0]));
  return g;
};

/** Short porcelain soup spoon with a deep flat bowl. */
export const spoon = (c = '#fbf9f0'): THREE.Group => {
  const g = sculpt(
    `spoon${c}`,
    () => new THREE.PlaneGeometry(2, 2, 22, 90).rotateX(-Math.PI / 2),
    (p, _n, d) => {
      const across = p.x;
      const t = (p.z + 1) / 2; // 0 at the bowl's tip, 1 at the end of the handle
      const L = 1.15;
      const e = Math.min(1, Math.abs(t - 0.22) / 0.22); // 0 at the middle of the bowl, 1 at its ends
      const round = Math.sqrt(Math.max(0, 1 - e * e));
      const half = Math.max(0.19 * round, smoothstep(0.3, 0.46, t) * (0.05 + 0.02 * t));
      const rim = Math.min(1, t < 0.44 ? 1 - round * round * (1 - across * across) : 1);
      p.set(
        across * half,
        0.02 + rim * rim * 0.09 + smoothstep(0.4, 1, t) * 0.16 + (t > 0.44 ? across * across * 0.012 : 0),
        (t - 0.22) * L,
      );
      d.c.copy(ink(c));
      d.shade = 0.9 + 0.1 * Math.abs(across);
    },
  );
  return group(
    mesh(g, flesh({ rough: 0.2, coat: 1, soft: 0.3, grain: 5, relief: 0.01, mottle: 0.08, tint: '#e6ddc6', ...DS })),
  );
};
