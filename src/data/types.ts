export type VerbId = 'chon' | 'dong' | 'soche' | 'cho' | 'lua' | 'hen' | 'canh' | 'tay';
export type Band = [number, number];

export interface Pick {
  k: 'pick';
  pts: number;
  need: string[];
  decoys: string[];
  id?: string;
  core?: boolean;
  what?: string;
}
export interface Num {
  k: 'num';
  pts: number;
  what: string;
  unit: string;
  target: number;
  ok: Band;
  bad: Band;
  id?: string;
  core?: boolean;
}
export interface Heat {
  k: 'heat';
  pts: number;
  what: string;
  target: number;
  also?: number[];
  id?: string;
  core?: boolean;
}
export interface Cue {
  k: 'cue';
  pts: number;
  what: string;
  unit: string;
  target: number;
  ok: Band;
  bad: Band;
  /** [chưa tới, vừa đúng, quá tay]. Làm thêm không hại thì looks[2] = null. */
  looks: [string, string, string | null];
  /** Đọc kim nhiệt kế thay vì nhìn màu món. */
  probe?: true;
  id?: string;
  core?: boolean;
}
export interface Act {
  k: 'act';
  pts: number;
  what: string;
  alts: string[];
  g: Gesture;
  id?: string;
  core?: boolean;
}
export type Check = Pick | Num | Heat | Cue | Act;

export type Gesture = 'stir' | 'chop' | 'wash' | 'flip' | 'roll' | 'drop' | 'pour' | 'probe';
export type VesselId =
  | 'basin'
  | 'board'
  | 'bowl'
  | 'clay'
  | 'dip'
  | 'glass'
  | 'cup'
  | 'grill'
  | 'pan'
  | 'plate'
  | 'pot'
  | 'soup'
  | 'sheet'
  | 'tray';

/** Cảnh 3D của một bước. Mỗi bước tự mô tả đủ, nên mở lại ván dở ở bước nào cũng dựng đúng hình. */
export interface Fx {
  v: VesselId;
  has?: string[];
  add?: string[];
  liq?: string;
  lvl?: number;
  to?: string;
  /** Màu chạy theo dấu hiệu 0 → 50 → 100 */
  tint?: { on: 'liq' | 'food'; c: [string, string, string] };
  cue?: 'foam' | 'oil' | 'wilt' | 'dissolve' | 'boil' | 'color';
  hot?: boolean;
}

export interface Step {
  g: number;
  /** Chỉ số các bước phải xong trước. Bỏ trống: mọi bước có g nhỏ hơn. */
  need?: number[];
  verb: VerbId;
  /** Tên việc, không lộ con số. */
  label: string;
  /** Hướng dẫn đầy đủ, hiện ở chế độ Học và trong công thức. */
  how: string;
  why: string;
  /** Lời nhắc an toàn, hiện ở mọi chế độ. */
  warn?: string;
  checks: Check[];
  fx: Fx;
}
export interface Hazard {
  ids: string[];
  heat?: string;
  min: number;
  msg: string;
}
export type Cat = 'Món nước' | 'Món mặn' | 'Cuốn & chấm' | 'Đồ uống';
export interface Dish {
  id: string;
  name: string;
  en: string;
  cat: Cat;
  v: number;
  level: 1 | 2 | 3;
  serves: string;
  minutes: number;
  chef: string;
  from: string;
  source: string;
  tag: string;
  note: string;
  bg: string;
  ink: string;
  ing: [string, string][];
  hazards: Hazard[];
  steps: Step[];
}
export type PickResult = { missing: string[]; extra: string[] };
export type CheckResult = PickResult | number | boolean | null | undefined;
export type Results = CheckResult[][];
export type Mode = 'hoc' | 'luyen' | 'thi';
