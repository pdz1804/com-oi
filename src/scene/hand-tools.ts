/** Things the cook holds during a step: bottles to pour from, a thermometer, a spoon. */
import * as THREE from 'three';
import type { Fx } from '../data/types.ts';
import { cyl, group, mat, mesh, sphere, wet } from './kit.ts';
import { ladle } from './kitchen.ts';
import { makeProp } from './props.ts';

/** What the cook holds over the pot for each measured ingredient: model, colour of the stream, how it falls. */
export const SOURCE: Record<string, [string, string, 'liquid' | 'powder' | 'drop']> = {
  'Nước mắm': ['Nước mắm', '#a3480f', 'liquid'],
  'Cốt me': ['Nước ấm', '#8a4a22', 'liquid'],
  'Nước cốt chanh': ['Chanh', '#eaf2b0', 'liquid'],
  'Nước ấm': ['Nước ấm', '#cfeef8', 'liquid'],
  Nước: ['Nước ấm', '#cfeef8', 'liquid'],
  'Nước ủ': ['Nước sôi', '#d8f0f7', 'liquid'],
  'Nước rót tiếp': ['Nước sôi', '#d8f0f7', 'liquid'],
  'Nước dừa': ['Nước dừa', '#eef7f3', 'liquid'],
  'Nước cốt dừa': ['Nước cốt dừa', '#ffffff', 'liquid'],
  'Nước màu': ['Tương hoisin', '#6b2a0e', 'liquid'],
  'Nước luộc thịt': ['Nước ấm', '#ead9b4', 'liquid'],
  'Sữa đặc': ['Sữa đặc', '#f7e8c2', 'liquid'],
  Vodka: ['Vodka', '#eaf6fb', 'liquid'],
  'Si-rô vani': ['Si-rô vani', '#6b3417', 'liquid'],
  'Dầu hào': ['Dầu hào', '#3a1a0c', 'liquid'],
  'Tương hoisin': ['Tương hoisin', '#5b2410', 'liquid'],
  'Dầu nóng': ['Dầu ăn', '#f0bb1c', 'liquid'],
  Giấm: ['Giấm', '#f3edc9', 'liquid'],
  'Nước nấu cơm': ['Nước ấm', '#cfeef8', 'liquid'],
  'Bột mỗi lá': ['Nước ấm', '#fbf8ee', 'liquid'],
  'Mắm tôm': ['Mắm tôm', '#8d6576', 'powder'],
  'Mắm ruốc': ['Mắm ruốc', '#7a4636', 'powder'],
  'Sả băm': ['Sả băm', '#dfe0a4', 'powder'],
  'Thịt nướng': ['Thịt nướng sả', '#8f4a20', 'drop'],
  'Đồ chua': ['Đồ chua', '#f3e9d2', 'drop'],
  'Bột cho một cái': ['Nước ấm', '#f3c64c', 'liquid'],
  Đường: ['Đường', '#ffffff', 'powder'],
  Muối: ['Muối', '#ffffff', 'powder'],
  'Bột gạo': ['Bột gạo', '#fffaf0', 'powder'],
  'Bột bắp': ['Bột bắp', '#fbeaa6', 'powder'],
  'Đường thốt nốt': ['Đường thốt nốt', '#b9782f', 'powder'],
  'Cà phê': ['Cà phê xay', '#3d2012', 'powder'],
  'Hoa hồi': ['Hoa hồi', '#7a3b1a', 'drop'],
  'Lòng đỏ': ['Trứng tiệt trùng', '#f59a12', 'drop'],
  Tỏi: ['Tỏi', '#f6e3b0', 'drop'],
  Ớt: ['Ớt', '#d7261e', 'drop'],
};

/** Meat thermometer: the dial faces the cook, and the needle reaching the green band means done. */
export const thermometer = () => {
  const hand = group(
    mesh(new THREE.BoxGeometry(0.045, 0.24, 0.02), mat('#1c2430'), [0, 0.1, 0]),
    mesh(sphere(10), mat('#1c2430'), [0, 0, 0], 0.045),
  );
  hand.position.z = 0.075;
  const dial = group(
    mesh(cyl(0.34, 0.34, 0.09, 48), mat('#fffdf2', { rough: 0.35, coat: 0.8 }), [0, 0, 0], undefined, [
      Math.PI / 2,
      0,
      0,
    ]),
    mesh(new THREE.TorusGeometry(0.34, 0.04, 12, 48), mat('#d8432b', { coat: 0.8 }), [0, 0, 0.04]),
    mesh(
      new THREE.TorusGeometry(0.25, 0.028, 8, 20, 0.9),
      mat('#2f7d32', { rough: 0.6 }),
      [0, 0, 0.055],
      undefined,
      [0, 0, 0.25],
    ),
    hand,
  );
  dial.position.y = 1.3;
  dial.rotation.set(-1.05, 0, 0.3);
  const o = group(mesh(cyl(0.028, 0.012, 1.2, 12), mat('#d5dadd', { metal: 0.9, rough: 0.2 }), [0, 0.6, 0]), dial);
  o.userData.hand = hand;
  return o;
};
/** Folded kitchen cloth for drying food before it meets hot oil. */
export const cloth = () =>
  group(
    mesh(new THREE.BoxGeometry(0.9, 0.07, 0.62, 6, 1, 6), mat('#f4efe4', { rough: 0.95 }), [0, 0, 0]),
    mesh(new THREE.BoxGeometry(0.9, 0.072, 0.07), mat('#2f6f8f', { rough: 0.95 }), [0, 0, 0.18]),
  );
/** Long steel spoon for tall glasses. */
export const spoonThin = () => {
  const g = group(
    mesh(sphere(16), mat('#d5dadd', { metal: 0.9, rough: 0.2 }), [0, 0.05, 0], [0.12, 0.03, 0.16]),
    mesh(cyl(0.018, 0.018, 2, 10), mat('#d5dadd', { metal: 0.9, rough: 0.2 }), [0, 1.0, 0]),
  );
  return g;
};
/** Whatever is tipped over the bowl in a pouring step, with its stream. */
export const pourPot = (fx: Fx) => {
  const c =
      (fx.v === 'soup' || fx.v === 'pot') && fx.liq
        ? fx.liq
        : fx.v === 'cup' && fx.has?.includes('Kem trứng')
          ? '#fbe7a8'
          : '#d8f0f7',
    o = fx.v === 'soup' ? group(ladle()) : makeProp('Nước ấm');
  const s = mesh(cyl(0.05, 0.03, 1.3, 12), wet(c));
  s.name = 'dong';
  s.castShadow = false;
  s.position.set(0.62, -0.1, 0);
  s.visible = false;
  const g = group(o, s);
  if (fx.v === 'soup') o.rotation.y = Math.PI / 2;
  return g;
};
