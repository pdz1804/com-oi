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
  /** The source only gives a minimum, so waiting longer is never wrong. ok[1] is then just the end of the slider. */
  atLeast?: true;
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
  /** [not yet, just right, too far]. When doing more does no harm, looks[2] is null. */
  looks: [string, string, string | null];
  /** Read a thermometer instead of judging by colour. */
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

export type Gesture = 'stir' | 'chop' | 'wash' | 'flip' | 'roll' | 'drop' | 'pour' | 'probe' | 'spread' | 'dry';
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

/** The 3D scene of one step. Every step describes itself in full, so a saved game can resume at any step. */
export interface Fx {
  v: VesselId;
  has?: string[];
  add?: string[];
  liq?: string;
  lvl?: number;
  to?: string;
  /** Colours that follow the cue at 0, 50 and 100. */
  tint?: { on: 'liq' | 'food'; c: [string, string, string] };
  cue?: 'foam' | 'oil' | 'wilt' | 'dissolve' | 'boil' | 'color';
  hot?: boolean;
}

export interface Step {
  g: number;
  /** Indexes of the steps that must come first. When omitted: every step with a smaller g. */
  need?: number[];
  verb: VerbId;
  /** Name of the job, without giving away any number. */
  label: string;
  /** Full instruction, shown in Learn mode and on the recipe sheet. */
  how: string;
  why: string;
  /** Food-safety note, shown in every mode. */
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
export type Cat = 'Món nước' | 'Món mặn' | 'Cuốn & chấm' | 'Đồ uống' | 'Chè';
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
