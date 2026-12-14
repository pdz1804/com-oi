/** What an ingredient looks like once it is in the pot: peeled, sliced, or down to a single piece. */
import * as THREE from 'three';
import {
  bananaSlices,
  coins,
  garlicBits,
  onionRings,
  peanuts,
  sesameSeeds,
  sticks,
  strew,
  tapiocaPearls,
  wedges,
} from './food/garnish.ts';
import { hockRound, porkChop, shoulder } from './food/cuts.ts';
import { thickBun } from './food/doughs.ts';
import { leaves, scallions } from './food/greens.ts';
import { annattoSeeds, chiliFlakes, mincedLemongrass } from './food/larder.ts';
import { driedShrimp } from './food/seafood.ts';
import { chili } from './food/vegetables.ts';
import { flesh, group, scatter, TAU, type Place } from './kit.ts';
import { makeProp } from './props.ts';
import { ink, limb, over, sculpt } from './sculpt.ts';

/** Keep the first piece of a prop that shows several. */
const single = (name: string) => {
  const g = makeProp(name);
  g.children.slice(1).forEach((c) => c.removeFromParent());
  g.children[0]!.position.set(0, 0, 0);
  return g;
};
const PREPARED: Record<string, () => THREE.Object3D> = {
  Tỏi: () => group(garlicBits(34, strew(0.5, 0.03, { h: 0.04 }))),
  'Hành tím': () => onionRings('shallot', 22, strew(0.5, 0.03, { h: 0.06 })),
  'Hành tây': () => onionRings('onion', 16, strew(0.45, 0.03, { h: 0.08 })),
  Gừng: () => group(sticks('ginger', 24, strew(0.42, 0.04, { h: 0.06, tilt: 0.4 }))),
  'Tôm khô': () => driedShrimp(12, 0.42, 0.03),
  'Cà chua': () => group(wedges('tomato', 5, strew(0.36, 0.1, { tilt: 1.2, size: [0.95, 1.05] }))),
  Thơm: () => group(wedges('pineapple', 5, strew(0.36, 0.06, { h: 0.1, tilt: 0.6, size: [0.95, 1.05] }))),
  'Đậu bắp': () => group(coins('okra', 14, strew(0.45, 0.05, { h: 0.06, tilt: 1.6, size: [1, 1.4] }))),
  'Cà rốt': () => group(coins('carrot', 13, strew(0.46, 0.04, { h: 0.18, tilt: 1.2, size: [1, 1.35] }))),
  'Su hào': () => group(coins('kohlrabi', 13, strew(0.46, 0.04, { h: 0.18, tilt: 1.2, size: [1, 1.3] }))),
  'Dưa leo': () => group(coins('cucumber', 12, strew(0.44, 0.04, { h: 0.12, tilt: 1, size: [1, 1.3] }))),
  'Chuối chín': () => group(bananaSlices(16, strew(0.46, 0.05, { h: 0.08, tilt: 0.5, size: [0.95, 1.1] }))),
  'Bột báng': () => group(tapiocaPearls(160, strew(0.5, 0.02, { h: 0.03 }), false)),
  'Bột báng nở': () => group(tapiocaPearls(160, strew(0.5, 0.03, { h: 0.06 }), true)),
  'Đậu phộng rang': () => group(peanuts(26, strew(0.34, 0.08, { h: 0.02, tilt: 1.2, size: [0.8, 1.1] }))),
  'Mè rang': () => group(sesameSeeds(220, strew(0.36, 0.09, { h: 0.02 }))),
  'Cá khứa': () => single('Cá khứa'),
  'Trứng luộc': () => single('Trứng luộc'),
  'Rau muống': choppedSpinach,
  'Hành lá': () => scallions(60, 0.5, 0.03, 4, 0.06),
  'Sả băm': () => mincedLemongrass(110, strew(0.5, 0.04, { h: 0.04, tilt: 1 })),
  'Ớt khô': () => chiliFlakes(90, strew(0.5, 0.03, { h: 0.04, tilt: 1 })),
  'Hạt điều màu': () => group(annattoSeeds(40, strew(0.46, 0.04, { h: 0.02 }))),
  'Bún sợi to': () => group(thickBun()),
  'Giò heo': () => hockRound('raw', 1),
  'Vai heo': () => shoulder('raw', 1),
  'Sườn cốt lết': () => {
    const chop = porkChop('raw', 1);
    chop.position.y = 0.06;
    return group(chop);
  },
  Ớt: () =>
    group(
      ...[0, 1].map((i) => {
        const c = chili(0.8, i + 1);
        c.position.set(0, 0, i * 0.3 - 0.15);
        c.rotation.y = i;
        return c;
      }),
    ),
};
function choppedSpinach(): THREE.Group {
  const stem = sculpt(
    'choppedstem',
    limb(
      [
        [-0.5, 0, 0],
        [-0.15, 0.06, 0.1],
        [0.2, 0.03, -0.08],
        [0.52, 0, 0.04],
      ],
      (t) => 0.038 - t * 0.012,
      22,
      9,
    ),
    (_p, _n, d, u) => {
      d.c.copy(ink('#a9cf6e'));
      over(d, '#6fa83c', u);
    },
  );
  const toss: Place = (_i, o, q) => {
    o.position.set((q() - 0.5) * 0.8, 0.05 + q() * 0.44, (q() - 0.5) * 0.8);
    o.rotation.set((q() - 0.5) * 0.8, q() * TAU, (q() - 0.5) * 0.8);
  };
  return group(scatter(stem, flesh({ rough: 0.3, coat: 0.5, thin: 0.2 }), 26, toss, 4), leaves('spinach', 44, toss, 9));
}

export const isPrepared = (name: string): boolean => name in PREPARED;
export const makePrepared = (name: string): THREE.Object3D => PREPARED[name]?.() ?? makeProp(name);
