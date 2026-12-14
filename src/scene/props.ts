/**
 * Every ingredient by its Vietnamese name, as used in `data/recipes.ts`. Some have a cooked twin ("Tôm chín",
 * "Thịt kho") so a step never shows raw food that the step before has already cooked.
 * Contract: about one unit wide, 0.3 to 1.3 tall, standing on y = 0, so trays and pots can place any of them.
 */
import * as THREE from 'three';
import { driedShrimp, fishSteak, shrimp } from './food/seafood.ts';
import { chops, beefShank, hockRound, porkRoll, rollSlices, shankSlices, shoulder } from './food/cuts.ts';
import {
  dryThickBun,
  loaf,
  loafOpen,
  pressedBun,
  riceMound,
  rollFilling,
  steamedRolls,
  steamedSheet,
  tofuBlock,
  tofuCube,
  tofuPile,
} from './food/doughs.ts';
import { coins, strew, tomatoSlices } from './food/garnish.ts';
import { saladPlate, scallionBunch, scallions, sprigs, tie, waterSpinach } from './food/greens.ts';
import {
  carrotSticks,
  choppedEar,
  cucumberSticks,
  daikonSticks,
  friedShallots,
  pickles,
  woodEar,
} from './food/larder.ts';
import {
  boiledSlices,
  brisket,
  cookedBeef,
  marrowBone,
  mince,
  patty,
  porkCube,
  rashers,
  rawBeef,
} from './food/meat.ts';
import { enamelDish, PANTRY } from './food/pantry.ts';
import {
  anise,
  bun,
  crepe,
  egg,
  foamCap,
  iceCubes,
  phin,
  pho,
  ricePaperStack,
  spices,
  wetRicePaper,
  yolk,
} from './food/staples.ts';
import {
  banana,
  carrot,
  chili,
  cucumber,
  daikon,
  garlicSet,
  ginger,
  kohlrabi,
  lemongrass,
  lime,
  limeHalf,
  okra,
  onion,
  onionHalf,
  pineapple,
  shallot,
  sprouts,
  tamarind,
  tomato,
} from './food/vegetables.ts';
import { at, group, mat, mesh, sphere } from './kit.ts';

/** Lay something that grows along +y flat on the board, pointing away from the viewer. */
const lay = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number, turn = 0): T => {
  o.rotation.set(Math.PI / 2, 0, turn);
  o.position.set(x, y, z);
  return o;
};

/** Three cubes of belly; the last lies on its side so the layers face the cook. */
const porkPile = (k: 'raw' | 'done' | 'braised'): THREE.Group => {
  const [a, b, c] = [0.44, 0.42, 0.42].map((s, i) => group(porkCube(k, s, i + 1))) as [
    THREE.Group,
    THREE.Group,
    THREE.Group,
  ];
  c.rotation.set(Math.PI / 2, 0, 0.35);
  c.position.set(0, 0.21, 0.12);
  return group(at(a, -0.24, 0, -0.14, 0.2), at(b, 0.26, 0, -0.1, -0.35), group(c));
};

const PROPS: Record<string, () => THREE.Group> = {
  ...PANTRY,

  Chanh: () => group(at(group(lime(0.24)), -0.2, 0, -0.08, 0.4), limeHalf(0.23, [0.24, 0, 0.14])),
  'Cà chua': () => group(at(tomato(1), -0.25, 0, 0.07), at(tomato(2, 0.95), 0.27, 0, -0.12, 1)),
  Thơm: pineapple,
  'Đậu bắp': () =>
    group(
      ...[0, 1, 2, 3, 4].map((i) =>
        lay(okra((i % 3) + 1), (i - 2) * 0.17, 0.085 + (i % 2) * 0.03, -0.32, 0.16 * (i - 2)),
      ),
    ),
  'Giá đỗ': () => sprouts(48, 0.46),
  Sả: () => group(lemongrass(), tie(0.2, 0.3, 0.1, 0.13)),
  Gừng: ginger,
  'Chuối chín': () =>
    group(at(banana(1), 0, 0, -0.16, 0.1), at(banana(2), 0.04, 0, 0.02, -0.08), at(banana(3), 0.1, 0, 0.2, -0.26)),
  'Hành tây': () => group(at(onion(0.95), -0.2, 0, -0.06), at(onionHalf(), 0.3, 0.02, 0.2)),
  'Hành tím': () =>
    group(
      at(shallot(1, 1.08), -0.25, 0, 0.06),
      at(shallot(2, 1.2), 0.1, 0, -0.14, 1),
      at(shallot(3, 0.98), 0.3, 0, 0.2, 2),
    ),
  Tỏi: garlicSet,
  Ớt: () =>
    group(
      at(chili(1, 1), 0, 0, -0.13, 0.2),
      at(chili(0.92, 2), 0.03, 0, 0.17, -0.35),
      at(chili(0.84, 3), -0.02, 0.1, 0.03, 1.1),
    ),
  'Cà rốt': () =>
    group(
      at(group(lay(carrot(1), -0.16, 0.14, -0.36, 0.1), lay(carrot(2), 0.18, 0.14, -0.3, -0.16)), 0, 0, 0.1, Math.PI),
    ),
  'Su hào': kohlrabi,
  'Dưa leo': () => group(at(cucumber(1), 0, 0, -0.14, 0.05), at(cucumber(2), 0.02, 0, 0.16, -0.1)),
  Me: tamarind,
  'Rau muống': () => group(waterSpinach(), tie()),
  'Rau sống': saladPlate,
  'Ngò om': () => sprigs('ricepaddy', 8, 2),
  'Hành ngò': () => {
    const herbs = sprigs('cilantro', 6, 3);
    herbs.position.set(-0.12, 0, 0);
    return group(herbs, at(scallions(34, 0.2, 0.02, 4, 0.06), 0.3, 0, 0.2));
  },

  'Hành lá': () => group(scallionBunch(), tie(0.3, 0.2, 0.08, 0.1)),
  'Ngò rí': () => sprigs('cilantro', 9, 5),
  'Kinh giới': () => sprigs('balm', 8, 4),
  'Củ cải trắng': daikon,
  'Củ cải que': () => daikonSticks(),
  'Cà rốt que': () => carrotSticks(),
  'Đồ chua': () => pickles(),
  'Dưa leo thanh': () => cucumberSticks(),
  'Dưa leo lát': () => group(coins('cucumber', 9, strew(0.3, 0.05, { h: 0.08, tilt: 0.7, size: [1.1, 1.4] }))),
  'Cà chua lát': () => group(tomatoSlices(5, strew(0.26, 0.06, { h: 0.1, tilt: 0.6, size: [0.95, 1.1] }))),
  'Giá đỗ chần': () => sprouts(40, 0.4),
  'Mộc nhĩ': woodEar,
  'Mộc nhĩ băm': () => choppedEar(),
  'Hành phi': () => friedShallots(96, 0.36, 0.2),
  'Mỡ hành': () => scallions(110, 0.36, 0.03, 4, 0.08),

  'Bắp bò': () => beefShank('raw'),
  'Bắp bò chín': () => beefShank('done'),
  'Bắp bò thái': () => shankSlices(),
  'Giò heo': () => group(at(hockRound('raw', 1), -0.14, 0, -0.1), at(hockRound('raw', 2, 0.3), 0.24, 0.1, 0.2, 1.2)),
  'Giò heo chín': () => hockRound('done', 1),
  'Vai heo': () => shoulder('raw'),
  'Thịt nướng sả': () => shoulder('grilled'),
  'Sườn cốt lết': () => chops('raw'),
  'Sườn nướng': () => chops('grilled'),
  'Chả lụa': porkRoll,
  'Chả lụa lát': () => rollSlices(),
  'Xương bò': () => group(at(marrowBone(0.36, 1), -0.02, 0, -0.16, 0.12), at(marrowBone(0.3, 2), 0.06, 0, 0.24, 0.75)),
  'Nạm bò': brisket,
  'Nạm thái': cookedBeef,
  'Bò tái': rawBeef,
  'Thịt ba chỉ': () => porkPile('raw'),
  'Thịt chần': () => porkPile('done'),
  'Thịt kho': () => porkPile('braised'),
  'Thịt ba chỉ lát': rashers,
  'Thịt luộc': boiledSlices,
  'Thịt băm': () => mince('#cf5a52', 130, 9),
  'Thịt băm chín': () => mince('#a9805f', 130, 9, '#6b452c'),
  'Thịt xay': () => mince('#c4483f', 150, 12),
  'Chả viên': () => group(at(group(patty('raw', 1)), 0, 0.09, 0)),
  'Cá khứa': () =>
    group(at(fishSteak('raw', 1, 1), -0.08, 0, -0.1), at(fishSteak('raw', 0.94, 2), 0.1, 0.23, 0.12, 0.5)),
  'Cá chín': () => group(fishSteak('poached', 1, 1)),
  'Cá kho': () => group(fishSteak('caramel', 1, 1)),
  'Tôm chín': () => group(at(shrimp('cooked', 0.92), -0.18, 0, 0), at(shrimp('cooked', 0.8), 0.28, 0, 0.12, 2.3)),
  Tôm: () => group(at(shrimp('raw', 0.98), -0.18, 0, 0), at(shrimp('raw', 0.86), 0.28, 0, 0.12, 2.3)),
  'Tôm khô': () => group(enamelDish(), driedShrimp(18, 0.3, 0.14)),

  'Trứng tiệt trùng': () =>
    group(
      at(group(egg('shell', 1.1, 1)), -0.17, 0, -0.1),
      at(group(egg('shell', 1.1, 2)), 0.25, 0, 0.0, 1),
      at(group(egg('shell', 1.08, 3)), 0.0, 0, 0.3, 2.2),
    ),
  'Trứng luộc': () =>
    group(at(group(egg('boiled', 1.15, 1)), -0.2, 0, -0.04), at(group(egg('boiled', 1.12, 2)), 0.23, 0, 0.12, 1)),
  'Lòng đỏ': yolk,
  'Kem trứng': () => foamCap(0.4),
  'Bánh phở': () => group(pho()),
  Bún: () => group(bun()),
  'Bánh tráng': ricePaperStack,
  'Bánh tráng ướt': wetRicePaper,
  'Vỏ bánh xèo': () => group(crepe(false)),
  'Bún sợi to': dryThickBun,
  'Bánh mì': loaf,
  'Bánh mì xẻ': loafOpen,
  'Đậu phụ': tofuBlock,
  'Đậu phụ miếng': () => group(tofuCube('raw', 0.5, 1)),
  'Đậu rán': () => tofuPile(),
  'Bún lá': () => pressedBun(),
  'Gạo tấm ướt': () => riceMound(1, 0.16, 1900, false),
  'Cơm tấm nồi': () => riceMound(1, 0.34, 2300, true),
  'Cơm tấm': () => riceMound(0.48, 0.3, 1100, true),
  'Lá bánh cuốn': steamedSheet,
  'Nhân bánh cuốn': () => rollFilling(),
  'Bánh cuốn': () => steamedRolls(),
  Phin: phin,
  'Đá viên': iceCubes,
  'Hồi quế đinh hương': spices,
  'Hoa hồi': () =>
    group(
      at(anise(0.3), -0.2, 0.05, 0.08),
      at(anise(0.26), 0.24, 0.05, 0.16, 0.4),
      at(anise(0.24), 0.06, 0.05, -0.28, 0.2),
    ),
};
export function makeProp(name: string): THREE.Group {
  const make = hasProp(name) && PROPS[name];
  if (!make) {
    console.warn('No model for ingredient:', name);
    return group(mesh(sphere(), mat('#ff00aa'), [0, 0.3, 0], 0.3));
  }
  const o = make();
  o.name = name;
  return o;
}
export const hasProp = (name: string): boolean => Object.hasOwn(PROPS, name);
export const PROP_NAMES = Object.keys(PROPS);
