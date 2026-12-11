/** The kitchen: terrazzo counter, cement tiles, gas stove, shelves, a window and its light. Also the hand tools. */
import * as THREE from 'three';
import { basilPot } from './food/greens.ts';
import { garlic } from './food/vegetables.ts';
import {
  at,
  box,
  cementTile,
  cyl,
  flesh,
  geo,
  glaze,
  group,
  lathe,
  latheSharp,
  mat,
  mesh,
  metal,
  scatter,
  TAU,
  tex,
  torus,
  tube,
  wood,
} from './kit.ts';
import { fbm, noise, smoothstep } from './noise.ts';
import { makeProp } from './props.ts';
import { over, sculpt, ink } from './sculpt.ts';

export const STATION = { prep: -5, stove: 0, serve: 5 } as const;
export const STOVE_TOP = 0.78;

// ---- Surfaces ----

/** Polished terrazzo: marble chips of every size in pale cement. */
const terrazzo = () =>
  tex(
    'terrazzo',
    1536,
    1536,
    (g, w, h, r) => {
      g.fillStyle = '#e6e0d1';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) {
        g.globalAlpha = 0.1 + r() * 0.25;
        g.fillStyle = r() > 0.5 ? '#fffdf6' : '#b3aa97';
        g.fillRect(r() * w, r() * h, 1 + r() * 2.4, 1 + r() * 2.4);
      }
      const chips = ['#f8f5ec', '#f8f5ec', '#efe7d6', '#bdb6a5', '#8d9a92', '#a9583f', '#4b5653', '#cda964', '#d3cdbd'];
      const chip = (x: number, y: number, s: number, c: string) => {
        const n = 5 + Math.floor(r() * 3);
        const turn = r() * TAU;
        const pts: [number, number][] = [];
        for (let k = 0; k < n; k++) {
          const a = turn + (k / n) * TAU;
          const q = s * (0.62 + r() * 0.55);
          pts.push([Math.cos(a) * q, Math.sin(a) * q * (0.7 + r() * 0.3)]);
        }
        // draw wrapped copies so the texture tiles
        for (const ox of [-w, 0, w])
          for (const oy of [-h, 0, h]) {
            if (x + ox < -40 || x + ox > w + 40 || y + oy < -40 || y + oy > h + 40) continue;
            g.beginPath();
            pts.forEach(([px, py]) => g.lineTo(x + ox + px, y + oy + py));
            g.closePath();
            g.globalAlpha = 0.94;
            g.fillStyle = c;
            g.fill();
            g.globalAlpha = 0.16;
            g.strokeStyle = '#5c5547';
            g.lineWidth = 1.4;
            g.stroke();
          }
      };
      for (let i = 0; i < 1700; i++)
        chip(r() * w, r() * h, 2.5 + Math.pow(r(), 2.6) * 19, chips[Math.floor(r() * chips.length)]!);
      g.globalAlpha = 1;
    },
    [5, 1.6],
  );

/** Reed mat for serving: flat stalks with coloured bands woven in. */
const reedMat = (bump: boolean) =>
  tex(
    `reed${bump}`,
    768,
    768,
    (g, w, h, r) => {
      const row = 8;
      for (let y = 0; y < h; y += row) {
        const v = 92 + r() * 70;
        g.fillStyle = bump ? `rgb(${v},${v},${v})` : `hsl(${36 + r() * 8} ${40 + r() * 16}% ${54 + r() * 14}%)`;
        g.fillRect(0, y, w, row);
        g.fillStyle = bump ? '#202020' : 'rgba(90,60,24,.5)';
        g.fillRect(0, y + row - 1.6, w, 1.6);
        // cotton warp passing over and under
        for (let x = 12; x < w; x += 48) {
          if ((Math.floor(y / row) + Math.floor(x / 48)) % 2) continue;
          g.fillStyle = bump ? '#f0f0f0' : 'rgba(255,240,206,.65)';
          g.fillRect(x, y, 4, row - 1);
        }
      }
      if (bump) return;
      const band = (x: number, t: number, c: string) => {
        g.fillStyle = c;
        g.globalCompositeOperation = 'multiply';
        g.fillRect(x, 0, t, h);
        g.globalCompositeOperation = 'source-over';
      };
      for (const x of [46, 70, w - 82, w - 58]) band(x, 12, '#d8584a');
      for (const x of [104, w - 122]) band(x, 18, '#4f9a86');
    },
    undefined,
    !bump,
  );

/** Grout lines of the wall tiles, pressed in. */
const grout = (repeat: [number, number]) =>
  tex(
    `grout${repeat.join()}`,
    256,
    256,
    (g, w) => {
      g.fillStyle = '#c8c8c8';
      g.fillRect(0, 0, w, w);
      const s = w / 2;
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++)
          for (let k = 0; k < 6; k++) {
            const v = 30 + k * 30;
            g.strokeStyle = `rgb(${v},${v},${v})`;
            g.lineWidth = 1;
            g.strokeRect(i * s + k + 0.5, j * s + k + 0.5, s - 2 * k - 1, s - 2 * k - 1);
          }
    },
    repeat,
    false,
  );

/** Outside the window: a soft sunny garden, out of focus. */
const garden = () =>
  tex('garden', 256, 256, (g, w, h, r) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#c9ecf6');
    sky.addColorStop(0.5, '#fff7da');
    sky.addColorStop(1, '#f4e3a4');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 150; i++) {
      const y = h * (0.5 + r() * 0.55);
      const s = 8 + r() * 26;
      const x = r() * w;
      const q = g.createRadialGradient(x, y, 0, x, y, s);
      const c = ['86,148,72', '126,178,84', '58,112,62', '196,206,110'][Math.floor(r() * 4)];
      q.addColorStop(0, `rgba(${c},.6)`);
      q.addColorStop(0.75, `rgba(${c},.4)`);
      q.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = q;
      g.fillRect(x - s, y - s, s * 2, s * 2);
    }
  });

/** Banana leaf under the ingredients: pleated along its veins, split at the edge, drying at the tips. */
function bananaLeaf(): THREE.Mesh {
  const L = 4.9;
  const W = 3.6;
  const TEARS: [number, number, number][] = [
    [-1.62, 1, 0.34],
    [-0.4, 1, 0.22],
    [1.2, 1, 0.42],
    [2.05, 1, 0.2],
    [-2.0, -1, 0.26],
    [-0.95, -1, 0.4],
    [0.52, -1, 0.24],
    [1.72, -1, 0.36],
  ];
  const g = sculpt(
    'bananaleaf',
    () => new THREE.PlaneGeometry(L, W, 230, 96).rotateX(-Math.PI / 2),
    (p, _n, d) => {
      const u = p.x / (L / 2);
      const side = p.z < 0 ? -1 : 1;
      const across = Math.abs(p.z) / (W / 2);
      const taper = 1 - Math.pow(Math.abs(u), 5) * 0.42;
      const vein = p.x - Math.abs(p.z) * 0.22; // veins leave the midrib at a slight angle
      let half = taper * (1 + noise(p.x * 1.8, side * 4) * 0.035);
      let tear = 0;
      for (const [x, s, deep] of TEARS) {
        if (s !== side) continue;
        const gap = Math.abs(vein + 0.3 - x) / 0.055;
        if (gap < 1) {
          half *= 1 - deep * (1 - gap);
          tear = Math.max(tear, 1 - gap);
        }
      }
      const pleat = noise(vein * 10, side * 2) * 0.6 + noise(vein * 26, side * 5) * 0.4;
      const rib = smoothstep(0.034, 0.012, across);
      d.c.copy(ink('#2f7a2c'));
      over(d, '#5da544', smoothstep(-0.1, 0.55, pleat) * 0.75);
      over(d, '#1f5c24', smoothstep(0.1, 0.6, -pleat) * 0.55);
      over(d, '#8fbf55', smoothstep(0.2, 0.7, fbm(p.x * 0.8, 3, p.z * 0.8)) * 0.4);
      over(
        d,
        '#b98f45',
        smoothstep(0.93, 1.0, across + noise(p.x * 5, side * 3) * 0.04) * 0.75 +
          tear * smoothstep(0.7, 1, across) * 0.5,
      );
      over(d, '#c6dc8a', rib * 0.95);
      p.z *= half;
      p.y =
        0.02 +
        across * 0.03 +
        pleat * 0.012 * smoothstep(0, 0.1, across) +
        fbm(p.x * 0.7, 1, p.z * 0.7) * 0.02 +
        rib * 0.025;
      p.y = Math.max(0.006, p.y);
      d.shade = 0.9 + pleat * 0.12;
    },
  );
  const leaf = mesh(
    g,
    flesh({
      rough: 0.42,
      coat: 0.35,
      soft: 0.1,
      thin: 0.2,
      grain: 34,
      relief: 0.14,
      stretch: [2.4, 1, 0.1],
      mottle: 0.28,
      tint: '#8fb75a',
      side: THREE.DoubleSide,
    }),
    [STATION.prep, 0, 0.05],
  );
  leaf.castShadow = false;
  return leaf;
}

// ---- The room ----

export interface Kitchen {
  g: THREE.Group;
  stove: THREE.Group;
  knob: THREE.Group;
  flames: THREE.InstancedMesh;
  flameMat: THREE.ShaderMaterial;
  leaf: THREE.Object3D;
  sun: THREE.DirectionalLight;
  fill: THREE.HemisphereLight;
  glow: THREE.PointLight;
}

const TEAL = '#1d5b57';

function walls(g: THREE.Group): void {
  const stone = mat('#ffffff', { map: terrazzo(), rough: 0.2, coat: 0.75 });
  g.add(mesh(box(26, 0.5, 6.4, 0.12, 5), stone, [0, -0.25, 0.1]));
  g.add(mesh(box(26, 3, 0.3, 0.05), mat(TEAL, { rough: 0.5, coat: 0.2 }), [0, -2, 3.0]));
  const repeat: [number, number] = [10, 1];
  const tiles = mat('#ffffff', {
    map: cementTile('#ece9d8', '#2c746d', '#d99a30', repeat),
    bump: grout(repeat),
    bumpScale: 2.2,
    rough: 0.34,
    coat: 0.4,
    grain: 2.2,
    mottle: 0.3,
    tint: '#d9cfb6',
  });
  const plaster = mat('#86bfb5', { rough: 0.95, grain: 5, relief: 0.1, mottle: 0.16, tint: '#c9ddd2' });
  g.add(
    mesh(new THREE.PlaneGeometry(26, 2.6), tiles, [0, 1.3, -3.0]),
    mesh(new THREE.PlaneGeometry(26, 9), plaster, [0, 7.05, -3.02]),
    mesh(box(26, 0.14, 0.12, 0.03), mat(TEAL, { rough: 0.35, coat: 0.5 }), [0, 2.62, -2.97]),
  );
}

function windowFrame(): THREE.Group {
  const w = group(mesh(new THREE.PlaneGeometry(3.5, 3), new THREE.MeshBasicMaterial({ map: garden() }), [0, 0, 0]));
  const paint = mat('#fbf8ea', { rough: 0.45, coat: 0.2, grain: 8, relief: 0.05, mottle: 0.1, tint: '#ddd6c0' });
  const iron = mat(TEAL, { rough: 0.35, metal: 0.3, coat: 0.4 });
  const bars = [
    [0, 1.55, 3.8, 0.18],
    [0, -1.55, 3.8, 0.18],
    [-1.8, 0, 0.18, 3.2],
    [1.8, 0, 0.18, 3.2],
    [0, 0, 0.12, 3],
  ] as const;
  for (const [x, y, bw, bh] of bars) w.add(mesh(box(bw, bh, 0.16, 0.03), paint, [x, y, 0.05]));
  for (let i = 0; i < 4; i++) {
    const x = -1.35 + i * 0.9;
    w.add(
      mesh(torus(0.27, 0.018), iron, [x, 0.5, 0.1]),
      mesh(torus(0.27, 0.018), iron, [x, -0.5, 0.1]),
      mesh(cyl(0.016, 0.016, 3, 8), iron, [x, 0, 0.1]),
    );
  }
  return w;
}

function shelves(g: THREE.Group): void {
  const plank = mat('#ffffff', {
    map: wood('shelf', '#b1703b', '#54290f'),
    rough: 0.5,
    coat: 0.15,
    grain: 20,
    relief: 0.05,
  });
  const rows: [number, string[]][] = [
    [-5.4, ['Tiêu', 'Nước mắm', 'Bơ đậu phộng', 'Dầu ăn', 'Sữa đặc']],
    [7.6, ['Nước cốt dừa', 'Giấm', 'Cà phê hòa tan', 'Tương hoisin', 'Đường phèn']],
  ];
  for (const [x, goods] of rows) {
    g.add(mesh(box(4.6, 0.14, 0.9, 0.03), plank, [x, 3.35, -2.5]));
    goods.forEach((n, i) => g.add(at(makeProp(n), x - 1.8 + i * 0.9, 3.42, -2.5, 0.2)));
  }
}

function rail(g: THREE.Group): void {
  g.add(mesh(cyl(0.025, 0.025, 6, 10), metal(), [-0.6, 3.1, -2.75], undefined, [0, 0, Math.PI / 2]));
  const tools: [number, THREE.Group, number][] = [
    [-2.9, ladle(), 1],
    [-2.1, spatula(), 1],
    [-1.3, ladle(), 0.85],
  ];
  for (const [x, tool, s] of tools) {
    const q = group(tool);
    q.rotation.x = Math.PI / 2 + 0.06;
    q.scale.setScalar(s);
    g.add(at(group(q), x, 3.02, -2.66));
  }
  const braid = group(
    mesh(cyl(0.03, 0.02, 1.6, 8), mat('#cbb787', { rough: 0.9, grain: 30, relief: 0.3 }), [0, -0.7, 0]),
  );
  for (let i = 0; i < 6; i++) {
    const b = garlic(0.15);
    b.position.set((i % 2 ? 1 : -1) * 0.1, -0.3 - i * 0.2, 0.05);
    b.rotation.z = (i % 2 ? -1 : 1) * 0.7;
    braid.add(b);
  }
  g.add(at(braid, -0.2, 3.1, -2.7));
}

const FLAME_VERTEX = /* glsl */ `
uniform float uTime, uHeat;
varying float vY, vK;
void main() {
  vec3 p = position;
  float id = float(gl_InstanceID);
  vY = p.y;
  vK = uHeat;
  float flicker = .82 + .18 * sin(uTime * 13. + id * 2.1) + .1 * sin(uTime * 29. + id * 5.);
  p.y *= (.16 + uHeat * .62) * flicker;
  p.x += sin(uTime * 9. + id + vY * 4.) * .03 * vY;
  p.xz *= .75 + uHeat * .6;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.);
}`;
const FLAME_FRAGMENT = /* glsl */ `
varying float vY, vK;
void main() {
  vec3 base = vec3(.05, .30, .95), middle = vec3(.35, .72, 1.), tip = vec3(1., .52, .06);
  vec3 c = mix(base, middle, smoothstep(.0, .45, vY));
  c = mix(c, tip, smoothstep(.4, .8, vY) * smoothstep(.2, .7, vK));
  float a = (1. - smoothstep(.55, 1., vY)) * smoothstep(0., .05, vK);
  gl_FragColor = vec4(c, a * .82);
  #include <colorspace_fragment>
}`;

function stoveTop(): Pick<Kitchen, 'stove' | 'knob' | 'flames' | 'flameMat'> {
  const stove = group();
  const enamel = glaze('#f3f0e3', { rough: 0.24, coat: 1, grain: 10, relief: 0.015, mottle: 0.06, tint: '#dcd6c2' });
  const iron = mat('#24282b', { rough: 0.62, metal: 0.45, grain: 26, relief: 0.22 });
  const steel = mat('#bcc2c6', { metal: 0.94, rough: 0.28, grain: 60, relief: 0.05, stretch: [0.5, 1, 0.5] });
  stove.add(
    mesh(box(3.7, 0.46, 3.3, 0.14, 6), enamel, [0, 0.27, 0]),
    mesh(box(3.72, 0.1, 3.32, 0.05), glaze('#c93a24'), [0, 0.1, 0]),
    mesh(
      lathe(
        'drip',
        [
          [0, 0],
          [1.2, 0],
          [1.38, 0.03],
          [1.42, 0.06],
          [1.34, 0.07],
          [1.1, 0.04],
          [0, 0.04],
        ],
        96,
      ),
      steel,
      [0, 0.48, 0],
    ),
    mesh(
      lathe('burner', [
        [0.2, 0],
        [0.62, 0],
        [0.64, 0.1],
        [0.56, 0.14],
        [0, 0.14],
      ]),
      iron,
      [0, 0.5, 0],
    ),
    mesh(cyl(0.4, 0.44, 0.05, 48), mat('#8a6a35', { metal: 0.85, rough: 0.4, grain: 30, relief: 0.1 }), [0, 0.655, 0]),
  );
  for (let i = 0; i < 4; i++) {
    const a = (i * TAU) / 4 + TAU / 8;
    const c = Math.cos(a);
    const s = Math.sin(a);
    stove.add(
      mesh(box(0.95, 0.07, 0.07, 0.02), iron, [c * 0.92, STOVE_TOP - 0.035, s * 0.92], undefined, [0, -a, 0]),
      mesh(box(0.07, 0.28, 0.07, 0.02), iron, [c * 1.32, STOVE_TOP - 0.16, s * 1.32], undefined, [0, -a, 0]),
    );
  }
  const knob = group(
    mesh(cyl(0.24, 0.27, 0.16, 48), glaze('#26292c'), [0, 0, 0.08], undefined, [Math.PI / 2, 0, 0]),
    mesh(cyl(0.285, 0.285, 0.03, 48), steel, [0, 0, 0.01], undefined, [Math.PI / 2, 0, 0]),
    mesh(box(0.07, 0.36, 0.07, 0.02), glaze('#f2b632'), [0, 0.04, 0.18]),
  );
  stove.add(at(knob, 0, 0.27, 1.66));

  const flameMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uHeat: { value: 0 } },
    vertexShader: FLAME_VERTEX,
    fragmentShader: FLAME_FRAGMENT,
  });
  const cone = geo('flame', () => new THREE.ConeGeometry(0.1, 1, 10, 6, true).translate(0, 0.5, 0));
  const flames = scatter(cone, flameMat, 34, (i, o) => {
    const a = (i / 34) * TAU;
    o.position.set(Math.cos(a) * 0.84, 0.56, Math.sin(a) * 0.84);
    o.rotation.set(Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8);
  });
  flames.castShadow = flames.receiveShadow = false;
  flames.frustumCulled = false;
  stove.add(flames);
  return { stove, knob, flames, flameMat };
}

export function makeKitchen(): Kitchen {
  const g = group();
  walls(g);
  g.add(at(windowFrame(), 2.2, 4.75, -2.95));
  shelves(g);
  rail(g);
  const clay = mat('#bb5c35', {
    rough: 0.88,
    side: THREE.DoubleSide,
    grain: 18,
    relief: 0.2,
    mottle: 0.35,
    tint: '#e0a07c',
  });
  for (const [x, z, s, seed] of [
    [-2.3, -2.25, 1, 1],
    [2.75, -2.3, 1.15, 2],
    [8.2, -2.1, 1.2, 3],
  ] as const) {
    const pot = group(
      mesh(
        latheSharp('flowerpot', [
          [0, 0],
          [0.34, 0],
          [0.46, 0.6],
          [0.5, 0.6],
          [0.51, 0.62],
          [0.51, 0.69],
          [0.5, 0.7],
          [0.43, 0.7],
          [0.4, 0.6],
          [0, 0.6],
        ]),
        clay,
      ),
      at(basilPot(seed), 0, 0.6, 0),
    );
    pot.scale.setScalar(s);
    g.add(at(pot, x, 0, z));
  }
  const leaf = bananaLeaf();
  const reed = mesh(
    box(4.4, 0.035, 3.3, 0.015),
    mat('#ffffff', { map: reedMat(false), bump: reedMat(true), bumpScale: 1.6, rough: 0.85 }),
    [STATION.serve, 0.018, 0.05],
  );
  reed.castShadow = false;
  g.add(leaf, reed);
  const hob = stoveTop();
  g.add(hob.stove);

  const sun = new THREE.DirectionalLight('#ffe3b4', 2.6);
  sun.position.set(5, 9, 5);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 24 });
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 4;
  const fill = new THREE.HemisphereLight('#e2f6ff', '#c98f5a', 0.22);
  const glow = new THREE.PointLight('#ff7a2a', 0, 5, 1.6);
  glow.position.set(0, 0.5, 1.3);
  g.add(sun, sun.target, fill, glow);
  return { g, ...hob, leaf, sun, fill, glow };
}

// ---- Hand tools ----

const handle = () =>
  mat('#844722', {
    rough: 0.46,
    coat: 0.35,
    grain: 22,
    relief: 0.1,
    stretch: [0.3, 2, 2],
    mottle: 0.35,
    tint: '#5a2c12',
  });

export function ladle(): THREE.Group {
  const steel = mat('#d5dadd', { metal: 0.95, rough: 0.2, side: THREE.DoubleSide });
  return group(
    mesh(
      lathe('ladle', [
        [0, 0],
        [0.2, 0.04],
        [0.28, 0.16],
        [0.29, 0.2],
        [0.26, 0.2],
        [0.18, 0.07],
        [0, 0.03],
      ]),
      steel,
    ),
    mesh(
      tube(
        'ladleh',
        [
          [0, 0.18, 0.27],
          [0, 0.42, 0.42],
          [0, 1.0, 0.75],
          [0, 1.65, 1.12],
        ],
        0.03,
        20,
      ),
      steel,
    ),
    mesh(
      tube(
        'ladleg',
        [
          [0, 1.3, 0.92],
          [0, 1.65, 1.12],
          [0, 1.85, 1.24],
        ],
        0.055,
        10,
      ),
      handle(),
    ),
  );
}
export function spatula(): THREE.Group {
  const w = mat('#b9763f', { rough: 0.6, grain: 24, relief: 0.1, stretch: [2, 2, 0.2], mottle: 0.35, tint: '#8a4f24' });
  return group(
    mesh(box(0.34, 0.035, 0.52, 0.015), w, [0, 0.04, 0]),
    mesh(
      tube(
        'spath',
        [
          [0, 0.05, 0.24],
          [0, 0.3, 0.6],
          [0, 1.1, 1.2],
          [0, 1.6, 1.55],
        ],
        0.04,
        16,
      ),
      w,
    ),
  );
}
export function knife(): THREE.Group {
  const blade = geo('blade', () => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(1.15, 0);
    s.quadraticCurveTo(1.25, 0.2, 1.16, 0.44);
    s.lineTo(0, 0.44);
    s.lineTo(0, 0);
    return new THREE.ExtrudeGeometry(s, {
      depth: 0.025,
      bevelEnabled: true,
      bevelSize: 0.008,
      bevelThickness: 0.008,
      bevelSegments: 2,
    });
  });
  const steel = mat('#dfe4e7', { metal: 0.96, rough: 0.16, grain: 40, relief: 0.02, stretch: [0.2, 3, 1] });
  const g = group(
    mesh(blade, steel),
    mesh(
      geo('kh', () => new THREE.CapsuleGeometry(0.075, 0.55, 8, 16)),
      handle(),
      [-0.36, 0.34, 0.012],
      undefined,
      [0, 0, Math.PI / 2],
    ),
  );
  for (const x of [-0.55, -0.36, -0.17])
    g.add(mesh(cyl(0.018, 0.018, 0.16, 12), metal('#d8c48a', 0.3), [x, 0.34, 0.012], undefined, [Math.PI / 2, 0, 0]));
  return g;
}
export function whisk(): THREE.Group {
  const steel = metal('#e2e6e9', 0.2);
  const g = group();
  for (let i = 0; i < 5; i++) {
    const loop = mesh(
      tube(
        'whisk',
        [
          [0, 0.75, 0],
          [0.17, 0.45, 0],
          [0.2, 0.16, 0],
          [0, 0, 0],
          [-0.2, 0.16, 0],
          [-0.17, 0.45, 0],
          [0, 0.75, 0],
        ],
        0.011,
        40,
      ),
      steel,
    );
    loop.rotation.y = (i * Math.PI) / 5;
    g.add(loop);
  }
  g.add(mesh(cyl(0.05, 0.045, 0.9, 16), glaze('#c93a24', { rough: 0.35 }), [0, 1.15, 0]));
  return g;
}
