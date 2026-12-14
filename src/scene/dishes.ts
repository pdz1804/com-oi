/** The finished dishes, shown on the menu, in thumbnails and on the results screen. About 1.4 units in radius. */
import * as THREE from 'three';
import {
  bananaSlices,
  chiliCoins,
  coins,
  cracklings,
  garlicBits,
  onionRings,
  peanuts,
  pepperGrains,
  sticks,
  strew,
  tomatoSlices,
  wedges,
  sesameSeeds,
  tapiocaPearls,
} from './food/garnish.ts';
import { leaves, leafOf, saladPlate, scallions, sprigs } from './food/greens.ts';
import { beefSlice, boiledSlices, patty, porkCube, rasher } from './food/meat.ts';
import { chops, hockRound, rollSlices, shankSlices, shoulder } from './food/cuts.ts';
import { loaf, loafOpen, pressedBun, riceMound, steamedRolls, thickBun, tofuPile } from './food/doughs.ts';
import { chiliFlakes, cucumberSticks, friedShallots, pickles } from './food/larder.ts';
import { fishSteak, shrimp } from './food/seafood.ts';
import { anise, bean, bun, crepe, egg, foamCap, iceCube, oilDrops, phin, pho } from './food/staples.ts';
import { banana, carrotCoin, chili, garlic, kohlrabiCoin, lime, limeHalf, sprouts } from './food/vegetables.ts';
import { cyl, flesh, geo, glass, group, liquid, mat, mesh, rng, scatter, sphere, stain, TAU, tex } from './kit.ts';
import { limb, over, sculpt, ink } from './sculpt.ts';
import { noise, smoothstep } from './noise.ts';
import { chopsticks, makeVessel, spoon } from './vessels.ts';

/** Add `o` to `g` at a position, turned by `ry`, scaled by `s`, then tilted. */
const put = <T extends THREE.Object3D>(
  g: THREE.Object3D,
  o: T,
  x: number,
  y: number,
  z: number,
  ry = 0,
  s = 1,
  rx = 0,
  rz = 0,
): T => {
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz, 'YXZ');
  o.scale.multiplyScalar(s);
  g.add(o);
  return o;
};
/**
 * Liquid in a bowl. Clear broth is two layers: one multiplies whatever lies below, the way stained glass does, and a
 * faint one on top carries the ripples and the shine. A single see-through disc would look like milk tea instead.
 */
const pool = (g: THREE.Object3D, c: string, r: number, y: number, o: { clear?: boolean; opacity?: number } = {}) => {
  const l = liquid(c, r, { opacity: o.clear ? 0.2 : o.opacity });
  l.position.y = y;
  l.renderOrder = 2;
  g.add(l);
  if (!o.clear) return;
  const tint = mesh(
    geo(`tint${r}`, () => new THREE.CircleGeometry(r, 56).rotateX(-Math.PI / 2)),
    stain(c),
    [0, y - 0.004, 0],
  );
  tint.castShadow = tint.receiveShadow = false;
  tint.renderOrder = 1;
  g.add(tint);
};

const HERO: Record<string, () => THREE.Group> = {
  'pho-bo'() {
    const g = makeVessel('soup').g;
    pool(g, '#c98a3a', 1.08, 0.62, { clear: true });
    put(g, pho(0.86, 13), 0, 0.46, 0.04, 0.4);
    for (let i = 0; i < 6; i++)
      put(
        g,
        beefSlice('raw', (i % 4) + 1),
        -0.5 + i * 0.17,
        0.8 + i * 0.012,
        0.34 - i * 0.06,
        0.5 + i * 0.3,
        1.16,
        0.14,
        (i % 2) * 0.1,
      );
    for (let i = 0; i < 5; i++)
      put(
        g,
        beefSlice('done', (i % 3) + 1),
        0.02 + i * 0.15,
        0.82 + i * 0.016,
        -0.46 + i * 0.07,
        -0.4 + i * 0.12,
        1.2,
        0.14,
      );
    g.add(
      onionRings('onion', 11, strew(0.6, 0.86, { tilt: 0.7 }), 6),
      scallions(90, 0.8, 0.82, 3, 0.08),
      chiliCoins(9, 0.6, 0.9, 3),
      oilDrops(46, 1.02, 0.628, '#f0b24a', 2),
      pepperGrains(40, strew(0.8, 0.84, { h: 0.05 }), 0.012),
    );
    put(g, sprigs('cilantro', 5, 5), -0.14, 0.86, -0.1, 0.7, 0.72);
    put(g, sprigs('basil', 3, 6), 0.42, 0.86, 0.4, 2.2, 0.72);
    put(g, chopsticks(), 1.55, 0.02, 0.1, 0.18);
    put(g, limeHalf(0.2, [0, 0, 0]), -1.45, 0, 0.75, 0.5);
    put(g, anise(0.17), -1.5, 0.04, 0.22);
    return g;
  },

  'bun-bo-hue'() {
    const g = makeVessel('soup').g;
    pool(g, '#c4552a', 1.08, 0.62, { clear: true });
    put(g, thickBun(0.84, 10), 0, 0.44, 0.04, 0.3);
    put(g, shankSlices(6), -0.3, 0.68, 0.34, 0.5, 1.5);
    put(g, hockRound('done', 2), 0.42, 0.6, -0.12, 0.8, 1.25);
    put(g, shankSlices(4), -0.36, 0.7, -0.42, 2.4, 1.4);
    g.add(
      oilDrops(70, 1.02, 0.628, '#e8662c', 3),
      onionRings('onion', 9, strew(0.62, 0.8, { tilt: 0.7 }), 8),
      scallions(80, 0.78, 0.8, 6, 0.08),
      chiliFlakes(40, strew(0.7, 0.8, { h: 0.04 }), 4),
    );
    put(g, sprigs('cilantro', 4, 7), 0.04, 0.82, 0.3, 1.2, 0.7);
    put(g, chopsticks(), 1.55, 0.02, 0.1, 0.18);
    put(g, limeHalf(0.2, [0, 0, 0]), -1.45, 0, 0.75, 0.5);
    put(g, chili(0.9, 3), -1.5, 0, 0.12, 1.2);
    return g;
  },

  'banh-mi'() {
    const g = group();
    const b = loafOpen();
    put(b, shoulder('grilled', 6), -0.2, 0.2, 0.02, 0.1, 0.46);
    put(b, pickles(60), 0.12, 0.22, 0.04, 0, 0.55);
    put(b, cucumberSticks(10), 0.3, 0.24, 0.02, 0.1, 0.6);
    put(b, sprigs('cilantro', 4, 3), 0.32, 0.27, -0.04, 1.6, 0.42);
    b.add(chiliCoins(5, 0.14, 0.28, 9));
    put(g, b, -0.1, 0, 0.2, -0.35, 2.3);
    put(g, loaf(), 0.35, 0, -0.85, -0.2, 1.9);
    const d = makeVessel('dip').g;
    put(d, pickles(70), 0, 0.16, 0, 0, 0.9);
    put(g, d, 1.15, 0, 0.5, 0, 0.6);
    return g;
  },

  'com-tam-suon-nuong'() {
    const g = makeVessel('plate').g;
    put(g, riceMound(0.56, 0.34, 1500, true, 9), -0.36, 0.1, -0.05);
    put(g, chops('grilled'), 0.42, 0.12, 0.04, 0.4, 1.35);
    put(g, scallions(60, 0.36, 0, 5, 0.06), 0.42, 0.32, 0.02);
    put(g, tomatoSlices(4, strew(0.2, 0, { tilt: 0.3 })), -0.05, 0.14, 0.72);
    g.add(coins('cucumber', 6, strew(0.22, 0.14, { tilt: 0.3 }), 6));
    g.children.at(-1)!.position.set(-0.55, 0, 0.6);
    const d = makeVessel('dip').g;
    pool(d, '#dc9436', 0.8, 0.46, { clear: true });
    d.add(chiliCoins(10, 0.55, 0.47, 7), garlicBits(24, strew(0.6, 0.465), 'raw', 8));
    put(g, d, 1.3, 0, 0.9, 0, 0.5);
    return g;
  },

  'banh-cuon'() {
    const g = makeVessel('plate').g;
    put(g, steamedRolls(5), -0.08, 0.1, -0.16, 0.1, 1.32);
    put(g, friedShallots(110, 0.32, 0.08, 9), -0.06, 0.27, -0.16, 0, 1.1);
    put(g, rollSlices(5), -0.5, 0.1, 0.72, 0.6, 1.1);
    put(g, sprouts(30, 0.32, 4), 0.42, 0.12, 0.66);
    const d = makeVessel('dip').g;
    pool(d, '#e3a44c', 0.8, 0.46, { clear: true });
    d.add(chiliCoins(8, 0.5, 0.47, 3), garlicBits(18, strew(0.55, 0.465), 'raw', 4));
    put(g, d, 1.3, 0, 0.9, 0, 0.5);
    return g;
  },

  'bun-dau-mam-tom'() {
    const g = group();
    const tray = makeVessel('board').g;
    put(tray, pressedBun(6), -0.52, 0.2, -0.38, 0.1, 1.4);
    put(tray, tofuPile(6), 0.56, 0.2, -0.46, 0.4, 1.1);
    put(tray, boiledSlices(), 0.62, 0.2, 0.38, -0.3, 1.05);
    put(tray, sprigs('balm', 5, 2), -0.62, 0.22, 0.4, 2.5, 0.9);
    tray.add(coins('cucumber', 7, strew(0.2, 0.22, { tilt: 0.4 }), 2));
    tray.children.at(-1)!.position.set(-0.04, 0, 0.7);
    put(g, tray, -0.1, 0, 0, 0, 1.05);
    const d = makeVessel('dip').g;
    pool(d, '#9a7080', 0.8, 0.46);
    d.add(chiliCoins(6, 0.3, 0.47, 5));
    put(g, d, -0.08, 0.22, 0.12, 0, 0.42);
    put(g, limeHalf(0.2, [0, 0, 0]), 1.35, 0, 0.9, 0.5);
    put(g, chopsticks(), 1.5, 0, -0.3, 0.3, 0.8);
    return g;
  },

  'banh-xeo'() {
    const g = makeVessel('plate').g;
    put(g, saladPlate(), -0.55, 0.12, -0.62, 0.6, 1.35);
    put(g, saladPlate(), 0.3, 0.1, -0.82, 2.2, 1.05);
    put(g, crepe(true), 0, 0.12, 0.42, -0.06, 1.28);
    put(g, sprouts(54, 0.62, 5), 0.05, 0.18, 0.5, 0, 1.1);
    for (let i = 0; i < 5; i++)
      put(
        g,
        shrimp('cooked', 0.52),
        -0.76 + i * 0.37,
        0.19 + (i % 2) * 0.05,
        0.62 + Math.sin(i) * 0.06,
        i * 1.3 + 0.4,
        1,
        0.1,
      );
    for (let i = 0; i < 4; i++) put(g, porkCube('done', 0.2, i + 1), -0.56 + i * 0.36, 0.26, 0.7, i, 1, 0.3);
    g.add(scallions(26, 0.5, 0.36, 8, 0.05));
    const d = makeVessel('dip').g;
    pool(d, '#dc9638', 0.78, 0.42, { clear: true });
    d.add(chiliCoins(6, 0.45, 0.43, 4), garlicBits(14, strew(0.5, 0.425), 'raw', 4));
    put(d, sticks('carrot', 8, strew(0.45, 0.43, { tilt: 0.2 })), 0, 0, 0);
    put(g, d, 1.28, 0, 0.82, 0, 0.52);
    return g;
  },

  'bun-cha'() {
    const g = group();
    const b = makeVessel('soup').g;
    const r = rng(8);
    pool(b, '#d08a36', 1.02, 0.56, { clear: true });
    for (let i = 0; i < 6; i++) {
      // patties fill the near side, belly slices the far side, so each can be told apart
      const a = [0.1, 0.85, 1.6, 2.35, 3.1, 1.25][i]!;
      put(
        b,
        patty('grilled', (i % 3) + 1),
        Math.cos(a) * (i === 5 ? 0.1 : 0.64),
        0.6 + r() * 0.04,
        Math.sin(a) * (i === 5 ? 0.1 : 0.6) + 0.05,
        r() * 3,
        1.04,
        (r() - 0.5) * 0.5,
        (r() - 0.5) * 0.3,
      );
    }
    for (let i = 0; i < 5; i++)
      put(
        b,
        rasher('grilled', (i % 3) + 1),
        -0.34 + i * 0.17,
        0.64 + i * 0.03,
        -0.52 + (i % 2) * 0.16,
        1.15 - i * 0.2,
        0.78,
      );
    for (let i = 0; i < 10; i++)
      put(
        b,
        i % 2 ? carrotCoin() : kohlrabiCoin(),
        (r() - 0.5) * 1.5,
        0.58 + r() * 0.05,
        (r() - 0.5) * 1.5,
        0,
        1,
        (r() - 0.5) * 0.7,
        (r() - 0.5) * 0.7,
      );
    b.add(
      chiliCoins(9, 0.85, 0.585, 5),
      garlicBits(24, strew(0.9, 0.57), 'raw', 5),
      oilDrops(34, 0.96, 0.566, '#f2b65a', 4),
    );
    put(g, b, -0.5, 0, 0.16, 0, 0.92);
    const p = makeVessel('plate').g;
    put(p, bun(0.74, 13), 0.12, 0.08, 0.1, 0);
    put(p, saladPlate(), -0.5, 0.1, -0.62, 0, 0.95);
    put(p, sprigs('mint', 5, 4), 0.5, 0.15, -0.5, 0.4, 1);
    put(g, p, 0.98, 0, -0.55, 0.5, 0.74);
    put(g, chopsticks(), 1.22, 0, 0.95, 1.3, 0.8);
    return g;
  },

  'thit-kho-trung'() {
    const g = makeVessel('clay').g;
    pool(g, '#6b2a0c', 0.92, 0.44, { opacity: 0.93 });
    const cubes = [
      [0.42, 0.27, 0.32, 0.2],
      [-0.42, 0.27, 0.32, 0.9],
      [0.02, 0.27, -0.48, 1.4],
      [-0.5, 0.25, -0.32, 2],
      [0.52, 0.25, -0.28, 0.6],
      [0, 0.36, 0.62, 0.4],
    ] as const;
    cubes.forEach(([x, y, z, a], i) =>
      put(g, group(porkCube('braised', 0.42, i + 1)), x, y, z, a, 1, i % 2 ? 0.12 : 0.85, 0.1),
    );
    put(g, group(egg('braised', 1.14, 1)), 0.03, 0.33, 0.08, 0.5);
    put(g, group(egg('braised', 1.1, 2)), -0.62, 0.31, 0.02, 2.2);
    put(g, group(egg('braised', 1.12, 3)), 0.46, 0.32, 0.02, 1.2);
    put(g, chili(0.66, 1), 0.06, 0.68, -0.16, 0.5);
    put(g, chili(0.56, 2), -0.24, 0.64, 0.42, 2.2);
    g.add(
      pepperGrains(46, strew(0.72, 0.6, { h: 0.12 }), 0.016),
      scallions(34, 0.62, 0.62, 9, 0.1),
      oilDrops(30, 0.86, 0.447, '#d98a3a', 6),
    );
    return g;
  },

  'ca-kho-to'() {
    const g = makeVessel('clay').g;
    pool(g, '#4f1c07', 0.92, 0.4, { opacity: 0.95 });
    put(g, fishSteak('caramel', 1.2, 1), -0.28, 0.3, 0.16, 0.4, 1, 0.1);
    put(g, fishSteak('caramel', 1.12, 2), 0.36, 0.34, -0.18, 2.4, 1, -0.1, 0.1);
    put(g, fishSteak('caramel', 0.95, 3), 0.28, 0.46, 0.42, 4.2, 1, 0.16);
    put(g, chili(0.72, 1), -0.34, 0.7, -0.3, 0.9);
    put(g, chili(0.58, 2), 0.14, 0.78, 0.12, 2.7);
    g.add(
      scallions(80, 0.72, 0.64, 12, 0.14),
      cracklings(16, strew(0.6, 0.68, { h: 0.08 })),
      pepperGrains(60, strew(0.66, 0.66, { h: 0.12 }), 0.015),
      garlicBits(18, strew(0.62, 0.66, { h: 0.08 }), 'fried', 3),
    );
    return g;
  },

  'canh-chua-ca'() {
    const g = makeVessel('soup').g;
    pool(g, '#e8a23a', 1.08, 0.6, { clear: true });
    put(g, fishSteak('poached', 1.0, 1), -0.3, 0.46, -0.16, 0.5, 1, 0.22);
    put(g, fishSteak('poached', 0.84, 2), 0.28, 0.5, -0.42, 2.8, 1, -0.16);
    const tom = [
      [0.46, 0.12, 0.3],
      [0.05, 0.52, 2],
      [-0.64, 0.38, 4],
      [0.72, 0.42, 5],
    ] as const;
    for (const [x, z, a] of tom)
      put(
        g,
        wedges('tomato', 1, (_i, o) => o.rotation.set(0, 0, 0)),
        x,
        0.66,
        z,
        a,
        1,
        0.5,
        0.3,
      );
    const pine = [
      [0.72, -0.14, 1],
      [-0.1, 0.18, 3.6],
      [0.32, 0.62, 5],
      [-0.78, -0.18, 0.4],
    ] as const;
    for (const [x, z, a] of pine)
      put(
        g,
        wedges('pineapple', 1, (_i, o) => o.rotation.set(0, 0, 0)),
        x,
        0.67,
        z,
        a,
        1,
        0.3,
        0.12,
      );
    g.add(
      coins('okra', 15, strew(0.86, 0.66, { tilt: 1 }), 4),
      chiliCoins(6, 0.7, 0.7, 21),
      garlicBits(26, strew(0.8, 0.64), 'fried', 5),
      oilDrops(44, 1.02, 0.607, '#f6b23f', 7),
    );
    put(g, sprouts(24, 0.5, 3), 0.1, 0.6, 0.12);
    put(g, sprigs('ricepaddy', 7, 3), 0.02, 0.7, -0.02, 0.4, 0.92);
    put(g, spoon(), 1.5, 0.02, 0.6, 2.6, 1.3);
    return g;
  },

  'rau-muong-xao-toi'() {
    const g = makeVessel('plate').g;
    const r = rng(17);
    pool(g, '#6d6d1c', 0.86, 0.115, { opacity: 0.75 });
    const dome = (q: number) => 0.08 + 0.4 * Math.sqrt(Math.max(0, 1 - q * q));
    for (let k = 0; k < 3; k++) {
      const stem = sculpt(
        `friedstem${k}`,
        limb(
          [
            [-0.46, 0, 0],
            [-0.14, 0.05, 0.1 - k * 0.07],
            [0.18, 0.03, -0.08 + k * 0.06],
            [0.48, 0, 0.03],
          ],
          (t) => 0.034 - t * 0.01,
          24,
          9,
        ),
        (p, _n, d, u, v) => {
          d.c.copy(ink('#7fae3e'));
          over(d, '#b9d678', smoothstep(0.5, 0, u) * 0.7);
          over(d, '#4f7f22', smoothstep(0.1, 0.5, noise(p.x * 9, v * 8, k)) * 0.5);
        },
      );
      g.add(
        scatter(
          stem,
          flesh({ rough: 0.16, coat: 0.95, soft: 0.6, thin: 0.2, grain: 40, relief: 0.05 }),
          26,
          (i, o, q) => {
            const a = i * 2.4 + k;
            const d = Math.sqrt((i + 0.4) / 26) * 0.86;
            o.position.set(Math.cos(a) * d, dome(d / 0.95) - 0.03 + q() * 0.06, Math.sin(a) * d);
            o.rotation.set((q() - 0.5) * 0.5, q() * TAU, (q() - 0.5) * 0.5);
          },
          5 + k,
        ),
      );
    }
    g.add(
      leaves(
        'spinach',
        84,
        (_i, o, q) => {
          const a = q() * TAU;
          const d = Math.sqrt(q()) * 0.92;
          o.position.set(Math.cos(a) * d, dome(d / 0.96) + 0.01 + q() * 0.05, Math.sin(a) * d);
          o.rotation.set((q() - 0.6) * 0.6, q() * TAU, (q() - 0.5) * 0.9);
          o.scale.set(0.8 + q() * 0.3, 1, 0.8 + q() * 0.4);
        },
        3,
        { rough: 0.15, coat: 0.9, thin: 0.5, mottle: 0.3, tint: '#8fb04a' },
      ),
      garlicBits(
        64,
        (_i, o, q) => {
          const a = q() * TAU;
          const d = Math.sqrt(q()) * 0.66;
          o.position.set(Math.cos(a) * d, dome(d / 0.95) + 0.085 + q() * 0.02, Math.sin(a) * d);
          o.rotation.set(q(), q() * 6, q());
          o.scale.setScalar(0.8 + q() * 0.6);
        },
        'fried',
        6,
      ),
    );
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4;
      const d = 0.16 + i * 0.065;
      put(g, shrimp('dried', 0.36), Math.cos(a) * d, dome(d / 0.95) + 0.06, Math.sin(a) * d, r() * 6, 1, r() * 0.5);
    }
    put(g, chiliCoins(10, 0.56, 0, 14), 0, 0.5, 0);
    return g;
  },

  'goi-cuon'() {
    const g = makeVessel('plate').g;
    put(g, leafOf('butter'), 0.2, 0.12, 0.8, 0.4, 1.9);
    put(g, leafOf('butter'), -0.3, 0.12, 0.72, -0.7, 1.9);
    put(g, leafOf('lettuce'), 0.75, 0.12, -0.1, -1.4, 1.5);
    const skin = mat('#fffaf0', { rough: 0.1, coat: 1, opacity: 0.42, soft: 0.6, grain: 9, relief: 0.06 });
    // what shows through the wrapper: vermicelli, herbs, pork and lettuce, running along the roll
    const filling = sculpt(
      'rollfilling',
      () => new THREE.CapsuleGeometry(0.178, 0.82, 24, 60).rotateZ(Math.PI / 2),
      (p, n, d) => {
        const strand = noise(p.x * 3, p.y * 34, p.z * 34);
        d.c.copy(ink('#f7f4e8'));
        over(d, '#d8d2ba', smoothstep(0.1, 0.5, strand) * 0.8);
        const green = smoothstep(0.05, 0.3, noise(p.x * 4.5, n.y * 1.6, n.z * 1.6 + 3));
        over(d, '#5f9f35', green * 0.9);
        over(d, '#2f7a2a', green * smoothstep(0, 0.4, noise(p.x * 14, p.y * 14, p.z * 14)) * 0.7);
        over(d, '#e6c0a4', smoothstep(0.2, 0.36, noise(p.x * 3.6 + 9, n.y * 1.4, n.z * 1.4)) * 0.85);
        d.push = strand * 0.008;
      },
    );
    const roll = (seed: number) => {
      const o = group(
        mesh(filling, flesh({ rough: 0.4, soft: 0.6, coat: 0.2 }), [0, 0.215, 0], undefined, [seed * 1.7, 0, 0]),
      );
      for (let i = 0; i < 3; i++) put(o, shrimp('cooked', 0.44), -0.33 + i * 0.33, 0.28, 0.02, 0.5 + i * 0.25);
      put(o, leafOf('mint'), 0.5, 0.37, 0.02, Math.PI / 2 + 0.1, 1.2);
      put(o, leafOf('cilantro'), -0.1, 0.385, 0.06, 1.1, 1);
      const wrapper = mesh(
        geo('rollskin', () => new THREE.CapsuleGeometry(0.222, 0.86, 16, 44).rotateZ(Math.PI / 2)),
        skin,
        [0, 0.215, 0],
      );
      wrapper.castShadow = false;
      o.add(wrapper);
      return o;
    };
    put(g, roll(1), -0.22, 0.1, -0.36, 0.2, 1.1);
    put(g, roll(2), -0.2, 0.1, 0.16, 0.16, 1.1);
    put(g, roll(3), -0.16, 0.1, 0.66, 0.1, 1.1);
    put(g, roll(4), -0.2, 0.46, -0.08, 0.24, 1.1);
    const d = makeVessel('dip').g;
    pool(d, '#42190c', 0.8, 0.46);
    d.add(peanuts(30, strew(0.42, 0.47, { size: [0.7, 1.3] })), chiliCoins(5, 0.35, 0.49, 3));
    put(g, d, 1.18, 0.02, 0.5, 0, 0.56);
    return g;
  },

  'nuoc-mam-cham'() {
    const g = group();
    const d = makeVessel('dip').g;
    pool(d, '#dc9436', 0.86, 0.5, { clear: true });
    d.add(
      chiliCoins(28, 0.68, 0.51, 5),
      chiliCoins(10, 0.64, 0.515, 15, 'orange'),
      garlicBits(44, strew(0.72, 0.505, { tilt: 0.4, size: [0.45, 0.85] }), 'raw', 6),
      sticks('carrot', 13, strew(0.6, 0.52, { tilt: 0.16 })),
      oilDrops(16, 0.78, 0.507, '#f3c568', 3),
    );
    put(g, d, 0, 0, 0, 0, 1.22);
    put(g, limeHalf(0.27, [0, 0, 0]), -1.2, 0, 0.72, 0.5, 1, 0.3);
    put(g, group(lime(0.26)), -1.38, 0, 0.1, 0.8);
    put(g, garlic(0.26), 1.26, 0, 0.56, 0.4);
    put(g, chili(1, 1), 1.12, 0, 1.05, 0.5);
    put(g, chili(0.9, 2), 0.86, 0, 1.24, 0.1);
    return g;
  },

  'ca-phe-sua-da'() {
    const g = group();
    const v = makeVessel('glass').g;
    const layers = tex('coffeelayers', 64, 512, (c, w, h, r) => {
      const q = c.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, '#24100a');
      q.addColorStop(0.42, '#4b2411');
      q.addColorStop(0.68, '#96602f');
      q.addColorStop(0.83, '#e6c690');
      q.addColorStop(0.9, '#f5e3bd');
      q.addColorStop(1, '#f8ebce');
      c.fillStyle = q;
      c.fillRect(0, 0, w, h);
      // wisps where milk rises into the coffee
      for (let i = 0; i < 26; i++) {
        c.globalAlpha = 0.12 + r() * 0.16;
        c.strokeStyle = '#f0d6a6';
        c.lineWidth = 1 + r() * 4;
        const x = r() * w;
        const y = h * (0.82 - r() * 0.1);
        c.beginPath();
        c.moveTo(x, y);
        c.bezierCurveTo(x + r() * 20 - 10, y - 40, x + r() * 30 - 15, y - 80, x + r() * 30 - 15, y - 90 - r() * 130);
        c.stroke();
      }
      c.globalAlpha = 1;
    });
    v.add(
      mesh(cyl(0.565, 0.5, 1.08, 64), mat('#ffffff', { map: layers, rough: 0.1, coat: 1, soft: 0.5 }), [0, 0.64, 0]),
    );
    const r = rng(7);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05;
      put(
        v,
        iceCube(0.34, (i % 3) + 1),
        Math.cos(a) * 0.27,
        1.16 + (i % 2) * 0.15,
        Math.sin(a) * 0.27,
        r() * 3,
        0.92,
        r() * 0.7,
        r() * 0.7,
      );
    }
    // condensation on the outside of the glass
    const dew = scatter(
      sphere(8),
      mat('#f4fcff', { rough: 0.02, coat: 1, opacity: 0.6 }),
      120,
      (_i, o, q) => {
        const a = q() * TAU;
        const y = 0.12 + q() * 1.05;
        const R = 0.522 + y * 0.06;
        o.position.set(Math.cos(a) * R, y, Math.sin(a) * R);
        o.rotation.set(0, -a, 0);
        const s = 0.007 + q() * q() * 0.018;
        o.scale.set(s * 0.6, s * 1.2, s);
      },
      9,
    );
    dew.castShadow = false;
    v.add(dew);
    put(g, v, -0.28, 0, 0, 0, 1.12);
    put(g, phin(), 0.98, 0, 0.36, 0.5, 1.05);
    put(g, mesh(cyl(0.022, 0.022, 1.5, 16), glass('#ffffff', 0.5)), -0.08, 1.1, -0.1, 0, 1, 0, -0.16);
    g.add(
      scatter(
        bean(),
        flesh({ rough: 0.34, coat: 0.45, soft: 0.1, grain: 20, relief: 0.06 }),
        18,
        (i, o, q) => {
          o.position.set(0.34 + q() * 1.0, 0.05, 0.9 + q() * 0.45);
          if (i > 11) o.position.set(-1.0 - q() * 0.35, 0.05, 0.5 + q() * 0.6);
          o.rotation.set(0, q() * 6, i % 3 === 0 ? Math.PI : 0.2);
        },
        4,
      ),
    );
    return g;
  },

  'ca-phe-trung'() {
    const g = group();
    const b = makeVessel('soup').g;
    pool(b, '#cfeaf0', 1.08, 0.5, { opacity: 0.5 });
    const cup = makeVessel('cup').g;
    for (const x of [...cup.children].slice(-2)) x.removeFromParent(); // the saucer stays in the cupboard
    pool(cup, '#2a130a', 0.555, 0.66);
    put(cup, foamCap(0.56), 0, 0.66, 0);
    cup.add(
      scatter(
        sphere(6),
        mat('#5d2f16', { rough: 0.9 }),
        170,
        (_i, o, r) => {
          const a = r() * TAU;
          const d = Math.pow(r(), 1.5) * 0.36;
          o.position.set(Math.cos(a) * d, 0.8 - d * 0.07, Math.sin(a) * d);
          o.scale.setScalar(0.004 + r() * 0.007);
        },
        5,
      ),
    );
    put(g, b, 0, 0, 0, 0, 0.92);
    put(g, cup, 0, 0.24, 0, 0.5, 1.18);
    put(g, spoon('#d9dde0'), 1.42, 0.02, 0.5, 2.7, 1.05);
    put(g, group(egg('shell', 1.25, 1)), -1.34, 0, 0.66, 0.4);
    return g;
  },
  'che-chuoi'() {
    const g = group();
    const b = makeVessel('soup').g;
    pool(b, '#f3ead2', 1.08, 0.5, { opacity: 0.84 });
    b.add(
      tapiocaPearls(150, strew(0.92, 0.47, { h: 0.045 }), true),
      bananaSlices(13, strew(0.72, 0.51, { h: 0.03, tilt: 0.25, size: [1.05, 1.2] })),
      peanuts(16, strew(0.38, 0.56, { tilt: 1.2, size: [0.7, 1] })),
      sesameSeeds(150, strew(0.46, 0.56, { h: 0.02 })),
    );
    put(g, b, 0, 0, 0, 0, 1.12);
    put(g, banana(2), 1.28, 0, 0.74, 0.7, 1.05);
    put(g, spoon('#d9dde0'), -1.42, 0.02, 0.5, 0.4, 1.05);
    return g;
  },
};

export function makeHero(id: string): THREE.Group {
  const make = HERO[id];
  if (!make) throw new Error(`No model for dish ${id}`);
  return group(make());
}
