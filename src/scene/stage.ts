// The 3D stage: the turning menu, the kitchen, every cooking step and the finished dish.
// It only takes orders from the UI and knows nothing about scores.
import * as THREE from 'three';
import type { Dish, Check, Fx, Gesture, Num, Step } from '../data/types.ts';
import { makeHero } from './dishes.ts';
import {
  clamp,
  clock,
  cyl,
  drop,
  ease,
  geo,
  glaze,
  group,
  hash,
  liquid,
  mat,
  mesh,
  rng,
  scatter,
  sphere,
  TAU,
  tex,
  V,
  wet,
  type Liquid,
  stain,
} from './kit.ts';
import { knife, ladle, makeKitchen, spatula, STATION, STOVE_TOP, whisk, type Kitchen } from './kitchen.ts';
import { cloth, pourPot, SOURCE, spoonThin, thermometer } from './hand-tools.ts';
import { kitchenLight, ROOM_LIGHT } from './light-rig.ts';
import { makeProp } from './props.ts';
import { isPrepared, makePrepared } from './prepared.ts';
import { Steam } from './steam.ts';
import { lid, makeVessel, type Vessel } from './vessels.ts';

export interface Frame {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Food {
  o: THREE.Object3D;
  home: THREE.Vector3;
  s: number;
  in: number;
  go: boolean;
  mats: { m: THREE.MeshPhysicalMaterial; base: THREE.Color }[];
  spin: number;
  /** Height of the model at scale 1, to float it at the right depth. */
  tall: number;
}
export interface TrayItem {
  name: string;
  o: THREE.Group;
  plate: THREE.Mesh;
  on: boolean;
  p: THREE.Vector3;
}

/** Vessels whose liquid is a thin broth, and the few liquids in them that are thick all the same. */
const CLEAR_IN: Fx['v'][] = ['pot', 'soup', 'dip', 'basin'];
const CLOUDY = ['#5b2a16', '#cdbda4', '#8d6576', '#f7f3e6'];
/** Thin sheets that cover the whole vessel and are rolled up around their filling. */
const SHEETS = ['Bánh tráng ướt', 'Lá bánh cuốn'];
/** Pieces cut larger than the vessel's share would make them, except on the grill, which has its own size. */
const SIZE: Record<string, number> = { 'Vai heo': 1.5, 'Sườn cốt lết': 1.6, 'Bánh mì': 1.7 };
/**
 * Plated dishes: when the food that names the layout is there, each named food takes its own place: x, z and size in units of the
 * vessel's inner radius, and the height above its floor.
 */
const PLATED: Record<string, Record<string, [x: number, z: number, y: number, s: number]>> = {
  'Bánh mì xẻ': {
    'Bánh mì xẻ': [0, 0, 0, 1.75],
    'Thịt nướng sả': [-0.5, 0.02, 0.3, 0.62],
    'Đồ chua': [0.06, 0.06, 0.32, 0.6],
    'Dưa leo thanh': [0.5, 0.1, 0.34, 0.5],
    'Ngò rí': [0.3, -0.16, 0.36, 0.5],
  },
  'Cơm tấm': {
    'Cơm tấm': [-0.3, -0.12, 0, 1.3],
    'Sườn nướng': [0.36, 0.02, 0.02, 1.05],
    'Mỡ hành': [0.36, 0.02, 0.2, 0.6],
    'Cà chua lát': [0.02, 0.62, 0.01, 0.6],
    'Dưa leo lát': [-0.42, 0.58, 0.01, 0.6],
  },
  'Bánh cuốn': {
    'Bánh cuốn': [0, -0.16, 0, 1.05],
    'Chả lụa lát': [-0.56, -0.5, 0, 0.8],
    'Giá đỗ chần': [0.56, 0.56, 0, 0.56],
    'Hành phi': [0, -0.16, 0.17, 0.66],
  },
  'Đậu rán': {
    'Bát mắm tôm': [0, 0, 0, 0.55],
    'Bún lá': [-0.46, -0.3, 0, 0.75],
    'Đậu rán': [0.46, -0.3, 0, 0.7],
    'Thịt luộc': [0.46, 0.34, 0.02, 0.65],
    'Dưa leo lát': [-0.44, 0.38, 0, 0.7],
    'Kinh giới': [-0.05, -0.66, 0, 0.6],
  },
};
const WHITE = new THREE.Color('#ffffff');

const isTime = (u: string) => ['giây', 'phút', 'giờ'].includes(u);
const col = (a: string | THREE.Color) => new THREE.Color(a);
/** Three colours that follow the cue at 0, 50 and 100. */
const three3 = (c: [string, string, string], v: number) =>
  v < 50 ? col(c[0]).lerp(col(c[1]), clamp(v / 50)) : col(c[1]).lerp(col(c[2]), clamp((v - 50) / 50));

export class Stage {
  readonly ok: boolean = true;
  calm = false;
  pixelMax = 2;
  private r!: THREE.WebGLRenderer;
  private s = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(28, 1, 0.1, 120);
  private kit!: Kitchen;
  private show = group();
  private shadowFloor!: THREE.Mesh;
  private pool!: THREE.Mesh;
  private W = 1;
  private H = 1;
  private frame: Frame = { x: 0, y: 0, w: 1, h: 1 };
  private view = V(); // free area kept for the main subject
  private mode: 'menu' | 'cook' = 'menu';
  private camT = { p: V(), w: 3.4, h: 2.6, el: 0.7, az: 0 };
  private camC = { p: V(), d: 14, el: 0.7, az: 0, ox: 0, oy: 0 };
  private snap = true;
  private bg = col('#0f5c56');
  private bgC = col('#0f5c56');
  private heroes = new Map<string, THREE.Group>();
  private hero: {
    id: string;
    o: THREE.Group;
    t: number;
    floats: { o: THREE.Object3D; a: number; y: number; r: number; s: number; v: number }[];
    ring: THREE.Group;
  } | null = null;
  private leaving: { o: THREE.Object3D; t: number; dir: number }[] = [];
  yaw = 0;
  private yawV = 0;
  private spinning = true;
  private root = group();
  private vessel: Vessel | null = null;
  private foods: Food[] = [];
  private liq: Liquid | null = null;
  private filter: THREE.Mesh | null = null;
  private fx: Fx | null = null;
  private step: Step | null = null;
  private lidO: THREE.Group | null = null;
  private heatNow = 0;
  heatTo = 0;
  private boilTo = 0.1;
  private steam = new Steam();
  private lvl = 0;
  private lvlTo = 0;
  private liqC = col('#fff');
  private liqTo = col('#fff');
  private bubbles!: THREE.InstancedMesh;
  private bubT = new Float32Array(26).map(() => Math.random());
  private src: {
    o: THREE.Group;
    stream: THREE.Mesh;
    grains: THREE.InstancedMesh;
    kind: 'liquid' | 'powder' | 'drop';
    on: number;
    pour: boolean;
    top: number;
  } | null = null;
  private tool: { o: THREE.Object3D; g: Gesture | 'whisk'; a: number; lift: number; p: number; vis: number } | null =
    null;
  private swirl = 0;
  private lapse = 0;
  private sunA = 0;
  trayItems: TrayItem[] = [];
  private conf!: THREE.InstancedMesh;
  private confP: { p: THREE.Vector3; v: THREE.Vector3; r: THREE.Vector3; l: number }[] = [];
  private ptr = new THREE.Vector2();
  private last = 0;
  private raf = 0;
  private slow = 0;
  private tmp = new THREE.Object3D();
  private shake = 0;
  onTick: ((dt: number) => void) | null = null;

  constructor(canvas: HTMLCanvasElement) {
    try {
      this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    } catch {
      this.ok = false;
      return;
    }
    const r = this.r;
    r.debug.checkShaderErrors = false;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 1.02;
    this.s.environment = kitchenLight(r);
    this.s.environmentIntensity = ROOM_LIGHT;
    this.s.background = this.bgC;
    this.kit = makeKitchen();
    this.s.add(
      this.kit.g,
      this.show,
      this.root,
      this.steam.o,
      this.kit.sun,
      this.kit.sun.target,
      this.kit.fill,
      this.kit.glow,
    ); // lights stay at the top level: a changed light count makes every shader compile again
    this.shadowFloor = mesh(
      new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2),
      new THREE.ShadowMaterial({ opacity: 0.34 }),
    );
    this.shadowFloor.castShadow = false;
    const glow = tex('glow', 256, 256, (g, w) => {
      const q = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      q.addColorStop(0, 'rgba(255,255,255,.42)');
      q.addColorStop(0.55, 'rgba(255,255,255,.14)');
      q.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = q;
      g.fillRect(0, 0, w, w);
    });
    this.pool = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, toneMapped: false }),
    );
    this.pool.position.y = -0.02;
    this.show.add(this.shadowFloor, this.pool);
    this.bubbles = new THREE.InstancedMesh(sphere(10), mat('#ffffff', { rough: 0.05, coat: 1, opacity: 0.5 }), 26);
    this.bubbles.frustumCulled = false;
    this.bubbles.visible = false;
    this.root.add(this.bubbles);
    this.conf = new THREE.InstancedMesh(
      geo('conf', () => new THREE.CircleGeometry(0.06, 5)),
      new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }),
      90,
    );
    this.conf.frustumCulled = false;
    this.conf.count = 0;
    this.s.add(this.conf);
    canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
    addEventListener('pointermove', (e) => this.ptr.set((e.clientX / this.W) * 2 - 1, (e.clientY / this.H) * 2 - 1), {
      passive: true,
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.stop();
      else this.start();
    });
    this.resize();
    this.setMode('menu');
  }
  start() {
    if (!this.ok || this.raf) return;
    this.last = performance.now();
    const f = (t: number) => {
      this.raf = requestAnimationFrame(f);
      this.tick(Math.min(0.05, (t - this.last) / 1000));
      this.last = t;
    };
    this.raf = requestAnimationFrame(f);
  }
  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }
  resize() {
    if (!this.ok) return;
    this.W = innerWidth;
    this.H = innerHeight;
    this.r.setPixelRatio(Math.min(this.pixelMax, devicePixelRatio));
    this.r.setSize(this.W, this.H, false);
    const small = Math.min(this.W, this.H) < 600;
    if (this.kit) this.kit.sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
    this.cam.aspect = this.W / this.H;
    this.snap = true;
  }
  /** The part of the screen the UI does not cover: the main subject always fits inside it. */
  setFrame(f: Frame) {
    if (this.frame.w <= 1) this.snap = true;
    const moved =
      Math.abs(f.x - this.frame.x) +
        Math.abs(f.y - this.frame.y) +
        Math.abs(f.w - this.frame.w) +
        Math.abs(f.h - this.frame.h) >
      2;
    this.frame = f;
    if (moved && this.trayItems.length) this.layoutTray();
  }
  project(p: THREE.Vector3) {
    const v = this.view.copy(p).project(this.cam);
    return { x: ((v.x + 1) / 2) * this.W, y: ((1 - v.y) / 2) * this.H };
  }

  // ---- Compile shaders early so that play never stutters ----
  private keep: THREE.Object3D[] = [];
  private async warm(o: THREE.Object3D) {
    await this.r.compileAsync(o, this.cam, this.s);
  }
  /** Before the curtain: the first dish. Then in the background: the kitchen, then the dishes nearest to the one on show. */
  async ready() {
    if (this.ok) {
      await this.warm(this.s);
    }
  }
  async prepare(dishes: Dish[]) {
    if (!this.ok) return;
    const idle = () =>
      new Promise<void>((r) =>
        'requestIdleCallback' in window ? requestIdleCallback(() => r(), { timeout: 400 }) : setTimeout(r, 60),
      );
    for (const o of [liquid('#d98e3c', 1, { opacity: 0.5 }), liquid('#d98e3c', 1), mesh(sphere(8), stain('#d98e3c'))]) {
      this.keep.push(o);
      await this.warm(o);
    }
    const seen = new Set<string>(),
      once = async (key: string, make: () => THREE.Object3D) => {
        if (seen.has(key)) return;
        seen.add(key);
        await idle();
        await this.warm(make());
      };
    for (const d of dishes) {
      await once(`mon:${d.id}`, () => this.heroOf(d.id));
      const first = d.steps[0]!.checks[0]!;
      if (first.k === 'pick') for (const n of [...first.need, ...first.decoys]) await once(n, () => makeProp(n));
      for (const s of d.steps) {
        await once(`do:${s.fx.v}`, () => makeVessel(s.fx.v).g);
        for (const n of [...(s.fx.has ?? []), ...(s.fx.add ?? [])]) {
          await once(n, () => makeProp(n));
          if (isPrepared(n)) await once(`prepared:${n}`, () => makePrepared(n));
        }
      }
    }
    for (const t of [knife, ladle, spatula, whisk, spoonThin, cloth]) await once(t.name || String(t), t);
  }

  // ---- Menu and finished dish ----
  private heroOf(id: string) {
    let h = this.heroes.get(id);
    if (!h) {
      h = makeHero(id);
      this.heroes.set(id, h);
    }
    return h;
  }
  setMode(m: 'menu' | 'cook') {
    if (!this.ok) return;
    this.mode = m;
    this.kit.g.visible = this.root.visible = m === 'cook';
    this.show.visible = m === 'menu';
    this.snap = true;
    if (m === 'cook') {
      this.clearHero();
    } else {
      this.clearStep();
      this.heatTo = 0;
    }
  }
  private clearHero() {
    if (this.hero) {
      this.hero.o.removeFromParent();
      drop(this.hero.ring);
      this.hero = null;
    }
    this.leaving.forEach((l) => l.o.removeFromParent());
    this.leaving = [];
  }
  menu(id: string, bg: string, floats: string[], dir = 0, opts: { w?: number; h?: number; el?: number } = {}) {
    if (!this.ok) return;
    if (this.mode !== 'menu') this.setMode('menu');
    this.bg.set(bg);
    if (this.snap) this.bgC.copy(this.bg);
    this.camT = { p: V(0, 0.42, 0), w: opts.w ?? 3.7, h: opts.h ?? 3.0, el: opts.el ?? 0.66, az: 0 };
    if (this.hero?.id === id) return;
    if (this.hero) {
      this.leaving.push({ o: this.hero.o, t: 0, dir: dir || 1 });
      drop(this.hero.ring);
    }
    this.leaving = this.leaving.filter((l) => {
      if (l.o === this.heroes.get(id)) {
        l.o.removeFromParent();
        return false;
      }
      return true;
    });
    const o = this.heroOf(id);
    o.position.set(dir * 5, 0, 0);
    o.scale.setScalar(dir ? 0.6 : 0.01);
    this.show.add(o);
    const ring = group(),
      r = rng(hash(id));
    const list = floats.map((n, i) => {
      const q = makeProp(n);
      const s = 0.36 + r() * 0.1;
      q.scale.setScalar(0.001);
      q.traverse((m) => {
        if ((m as THREE.Mesh).isMesh) m.castShadow = false;
      });
      ring.add(q);
      return {
        o: q,
        a: (i / floats.length) * TAU + 0.35 + r() * 0.3,
        y: 0.55 + r() * 1.15,
        r: 1.95 + r() * 0.35,
        s,
        v: 1,
      };
    });
    this.show.add(ring);
    this.hero = { id, o, t: 0, floats: list, ring };
    this.yaw = -0.35;
    this.yawV = 0;
    this.spinning = true;
  }
  turn(dx: number) {
    this.yawV = dx * 0.9;
    this.yaw += dx * 0.009;
    this.spinning = false;
  }
  /** Render a small transparent picture of a dish. Used to make the menu thumbnails. */
  thumb(id: string, size = 320): string {
    const t = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    t.setSize(size, size);
    t.toneMapping = THREE.NeutralToneMapping;
    t.shadowMap.enabled = true;
    const s = new THREE.Scene();
    s.environment = kitchenLight(t);
    s.environmentIntensity = ROOM_LIGHT;
    const o = makeHero(id);
    o.rotation.y = -0.3;
    s.add(o);
    const l = new THREE.DirectionalLight('#ffe9c4', 2.2);
    l.position.set(4, 9, 5);
    l.castShadow = true;
    l.shadow.bias = -0.001;
    l.shadow.normalBias = 0.03;
    s.add(l, new THREE.HemisphereLight('#ffffff', '#c98f5a', 0.5));
    // fill the frame with the dish itself; chopsticks and garnish may run off the edge
    const box = new THREE.Box3().setFromObject(o);
    const c = box.getCenter(V());
    const half = Math.min(2.15, box.getSize(V()).x / 2);
    const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 60);
    const d = (half / Math.tan(THREE.MathUtils.degToRad(12))) * 0.98;
    cam.position.set(c.x * 0.7, c.y + d * 0.68, c.z * 0.5 + d * 0.74);
    cam.lookAt(c.x * 0.7, c.y, c.z * 0.5);
    t.render(s, cam);
    const u = t.domElement.toDataURL('image/webp', 0.9);
    t.dispose();
    return u;
  }

  // ---- One cooking step ----
  private clearStep() {
    for (const f of this.foods) {
      f.mats.forEach((m) => m.m.dispose());
      drop(f.o);
    }
    this.foods = [];
    if (this.vessel) drop(this.vessel.g);
    this.vessel = null;
    if (this.liq) {
      this.liq.material.dispose();
      (this.filter?.material as THREE.Material | undefined)?.dispose();
      this.filter = null;
      this.liq.removeFromParent();
      this.liq = null;
    }
    this.clearSource();
    if (this.tool) drop(this.tool.o);
    this.tool = null;
    if (this.lidO) drop(this.lidO);
    this.lidO = null;
    this.grains = null;
    this.clearTray();
    this.steam.amount = 0;
    this.boilTo = 0.1;
    this.lapse = 0;
    this.swirl = 0;
  }
  private clearSource() {
    if (this.src) {
      drop(this.src.o);
      this.src.stream.removeFromParent();
      drop(this.src.grains);
      this.src = null;
    }
  }
  private clearTray() {
    this.trayItems.forEach((t) => {
      drop(t.o);
      t.plate.removeFromParent();
    });
    this.trayItems = [];
  }
  private grains: THREE.InstancedMesh | null = null;

  openStep(step: Step) {
    if (!this.ok) return;
    if (this.mode !== 'cook') this.setMode('cook');
    this.clearStep();
    this.step = step;
    const fx = (this.fx = step.fx),
      v = (this.vessel = makeVessel(fx.v));
    this.heatTo = 0;
    const x = STATION[v.station],
      grill = fx.v === 'grill';
    this.kit.stove.visible = !grill;
    const y = v.station === 'stove' && !grill ? STOVE_TOP : v.station === 'serve' ? 0.035 : 0.04;
    v.g.position.set(x, y, 0.05);
    v.g.scale.setScalar(0.001);
    this.root.add(v.g);
    this.kit.leaf.scale.set(1, 1, 1);
    const fr = fx.v === 'pan' ? 1.32 : fx.v === 'clay' ? 1.08 : 1;
    this.kit.flames.scale.set(fr, 1, fr);
    const wide = v.station === 'stove' ? 1.3 : 1.22;
    this.camT = {
      p: V(x, y + v.top * 0.55, 0.05),
      w: v.r * 2 * wide,
      h: v.r * 2 * wide * 0.92,
      el: fx.v === 'glass' ? 0.5 : fx.v === 'pot' || fx.v === 'cup' ? 0.86 : 0.82,
      az: 0,
    };
    if (fx.has?.includes('Phin') || fx.add?.includes('Phin')) {
      this.camT.p.y += fx.v === 'glass' ? 0.5 : 0.2;
      this.camT.h *= fx.v === 'glass' ? 1.5 : 1.15;
    }
    this.base = { y: this.camT.p.y, h: this.camT.h };
    if (fx.liq) {
      const clear = CLEAR_IN.includes(fx.v) && !CLOUDY.includes(fx.liq);
      this.liq = liquid(fx.liq, 1, {
        opacity: clear
          ? 0.24
          : fx.v === 'clay'
            ? 0.8
            : fx.v === 'pan' && !fx.tint
              ? 0.42
              : fx.v === 'glass'
                ? 0.82
                : 0.96,
      });
      if (clear) {
        // broth filters the light like stained glass, so food stays visible below the surface
        this.filter = mesh(
          geo('filter', () => new THREE.CircleGeometry(1, 56).rotateX(-Math.PI / 2)),
          stain(fx.liq),
          [0, -0.004, 0],
        );
        this.filter.castShadow = this.filter.receiveShadow = false;
        this.filter.renderOrder = 1;
        this.liq.renderOrder = 2;
        this.liq.add(this.filter);
      }
      this.liqC.set(fx.liq);
      this.liqTo.set(fx.liq);
      this.lvl = this.lvlTo = fx.lvl ?? 0.5;
      v.g.add(this.liq);
      if (fx.v === 'glass') {
        const col2 = mesh(cyl(1, 1, 1, 40), wet(fx.liq));
        col2.name = 'cot';
        (col2.material as THREE.Material) = (col2.material as THREE.MeshPhysicalMaterial).clone();
        v.g.add(col2);
      }
    }
    (fx.has ?? []).forEach((n) => this.addFood(n, true));
    (fx.add ?? []).forEach((n) => this.addFood(n, false));
    this.placeFoods();
    if (fx.cue === 'dissolve') {
      this.grains = scatter(
        sphere(6),
        mat('#ffffff', { rough: 0.3 }),
        220,
        (_i, o, r) => {
          const a = r() * TAU,
            d = Math.sqrt(r()) * v.inner * 0.7;
          o.position.set(Math.cos(a) * d, v.y0 + v.h * (fx.lvl ?? 0.5) + 0.005 + r() * 0.02, Math.sin(a) * d);
          o.scale.setScalar(0.014 + r() * 0.014);
        },
        3,
      );
      v.g.add(this.grains);
    }
    this.opened = 0;
    this.tone(0);
  }
  private opened = 1;
  private base = { y: 0, h: 2 };
  private addFood(name: string, inside: boolean) {
    const v = this.vessel!,
      raw = v.station === 'prep' && (this.fx!.v === 'board' || this.fx!.v === 'tray'),
      o = raw ? makeProp(name) : makePrepared(name),
      mats: Food['mats'] = [],
      own = new Map<THREE.Material, THREE.MeshPhysicalMaterial>();
    o.traverse((m) => {
      const q = m as THREE.Mesh;
      if (!q.isMesh) return;
      const a = q.material as THREE.MeshPhysicalMaterial;
      let b = own.get(a);
      if (!b) {
        b = a.clone();
        own.set(a, b);
        mats.push({ m: b, base: a.color.clone() });
      }
      q.material = b;
    });
    const g = group(o);
    g.name = name;
    const tall = new THREE.Box3().setFromObject(o).max.y;
    this.foods.push({ o: g, home: V(), s: 1, in: inside ? 1 : 0, go: inside, mats, spin: Math.random() * TAU, tall });
    v.g.add(g);
  }
  private placeFoods() {
    const v = this.vessel!,
      fx = this.fx!,
      special = new Set([
        ...SHEETS,
        'Phin',
        'Vỏ bánh xèo',
        'Kem trứng',
        'Bánh phở',
        'Bún',
        'Bún sợi to',
        'Nạm thái',
        'Bò tái',
        'Bắp bò thái',
        'Giò heo chín',
        'Gạo tấm ướt',
        'Cơm tấm nồi',
      ]);
    const loose = this.foods.filter((f) => !special.has(f.o.name)),
      n = loose.length,
      deep = !v.flat && (fx.lvl ?? 0) > 0.15;
    const surf = v.y0 + v.h * (fx.lvl ?? 0),
      base = v.y0 + (fx.v === 'pan' ? 0.02 : 0);
    // whatever its size, about a third of each piece shows above the liquid
    const floor = (f: Food, size: number) => (deep ? Math.max(v.y0 + 0.01, surf - f.tall * size * 0.64) : base);
    const crepe = this.foods.some((f) => f.o.name === 'Vỏ bánh xèo'),
      paper = this.foods.some((f) => SHEETS.includes(f.o.name));
    const s = v.inner * ([0.95, 0.95, 0.74, 0.66, 0.62, 0.56, 0.52, 0.48][Math.min(n, 7)] ?? 0.46) * (crepe ? 0.86 : 1);
    loose.forEach((f, i) => {
      const a = i * 2.399 + 0.5,
        R = n === 1 ? 0 : v.inner * (n === 2 ? 0.4 : 0.56) * (n > 5 ? Math.sqrt((i + 0.7) / n) * 1.12 : 1);
      f.home.set(
        Math.cos(a) * R,
        floor(f, s) + (crepe ? 0.07 : paper ? 0.05 : 0) + (n > 5 ? (n - i) * 0.012 : 0),
        Math.sin(a) * R,
      );
      f.s = s;
      f.o.rotation.y = a * 1.3;
      if (fx.v === 'grill') {
        f.home.x = (i - (n - 1) / 2) * 0.46 * v.inner;
        f.home.z = (i % 2 ? 0.34 : -0.3) * v.inner;
        f.s = 0.72;
      }
      if (fx.v === 'glass') {
        f.home.set(Math.cos(a) * 0.12, surf - 0.1 + i * 0.1, Math.sin(a) * 0.12);
        f.s = 0.4;
      }
      if (fx.v !== 'grill') f.s *= SIZE[f.o.name] ?? 1;
      if (paper) {
        f.home.set([0, 0, -0.28, 0.28][i] ?? 0, 0.2 + i * 0.05, 0.42 - (i > 1 ? 0.06 : 0));
        f.s = i === 0 ? 0.62 : i === 1 ? 0.62 : 0.42;
      }
    });
    for (const f of this.foods)
      switch (f.o.name) {
        case 'Phin':
          f.home.set(0, v.top - 0.02, 0);
          f.s = fx.v === 'glass' ? 1.36 : 1.4;
          break;
        case 'Bánh tráng ướt':
        case 'Lá bánh cuốn':
          f.home.set(0, fx.v === 'basin' ? surf + 0.01 : fx.v === 'pan' ? v.y0 + 0.01 : v.y0 - 0.02, 0);
          f.s = v.inner * 1.02;
          break;
        case 'Vỏ bánh xèo':
          f.home.set(0, v.y0 + 0.01, 0);
          f.s = v.inner * 1.06;
          break;
        case 'Kem trứng':
          f.home.set(0, surf, 0);
          f.s = v.inner / 0.4;
          break;
        case 'Bánh phở':
        case 'Bún sợi to':
        case 'Bún': {
          if (paper) break;
          const k = this.foods.filter((x) => x.o.name === f.o.name).indexOf(f);
          f.s = v.inner * (fx.v === 'soup' ? 1.75 : 1.5);
          f.home.set(k * 0.24 - (n ? 0 : 0.1), floor(f, f.s) + (fx.v === 'soup' ? 0.1 : 0), k * 0.2);
          break;
        }
        case 'Gạo tấm ướt':
        case 'Cơm tấm nồi':
          f.home.set(0, v.y0, 0);
          f.s = v.inner;
          f.o.rotation.y = 0;
          break;
        case 'Giò heo chín':
          f.home.set(0.3, surf + 0.02, 0.12);
          f.s = 1.25;
          break;
        case 'Bắp bò thái':
        case 'Nạm thái':
          f.home.set(-0.34, surf + 0.14, -0.34);
          f.s = 1.12;
          break;
        case 'Bò tái':
          f.home.set(0.32, surf + 0.14, 0.1);
          f.s = 1.12;
          break;
      }
    const plate = Object.entries(PLATED).find(([k]) => this.foods.some((f) => f.o.name === k))?.[1];
    if (plate)
      for (const f of this.foods) {
        const at = plate[f.o.name];
        if (!at) continue;
        f.home.set(at[0] * v.inner, v.y0 + at[2], at[1] * v.inner);
        f.s = at[3] * v.inner;
      }
    for (const f of this.foods)
      if (paper && f.o.name === 'Bún') {
        f.home.set(0, 0.26, 0.42);
        f.s = 0.62;
      }
  }

  /** Start a check: clear the old tool and bring in the new one. */
  beginCheck(c: Check, j: number) {
    if (!this.ok || !this.step) return;
    this.clearSource();
    if (this.tool) {
      drop(this.tool.o);
      this.tool = null;
    }
    this.lapse = 0;
    const st = this.step,
      hasDrop = st.checks.some((x) => x.k === 'act' && x.g === 'drop'),
      firstHeat = st.checks[0]!.k === 'heat';
    const measured = st.checks.some((x) => x.k === 'num' && !isTime(x.unit));
    if (!hasDrop && !measured && (!firstHeat || j > 0)) this.foods.forEach((f) => (f.go = true));
    if (c.k === 'num' && !isTime(c.unit)) this.openSource(c);
    this.camT.p.y = this.base.y + (this.src ? (this.fx!.v === 'glass' && this.base.h < 3 ? 0.4 : 0.16) : 0);
    this.camT.h = this.base.h * (this.src ? (this.fx!.v === 'glass' && this.base.h < 3 ? 1.6 : 1.22) : 1);
    this.needle = 0;
    if (c.k === 'cue' && c.probe) {
      this.openTool('probe');
      this.tool!.p = 1;
    }
    if (c.k === 'cue' && this.fx!.cue === 'foam') this.tool = this.addTool(whisk(), 'whisk');
    if (c.k === 'cue' && this.fx!.cue === 'dissolve') this.tool = this.addTool(ladle(), 'stir');
    if (c.k === 'num' && isTime(c.unit) && /Đậy nắp|Ngâm trứng/.test(c.what)) {
      this.lidO = lid(this.vessel!.r * 0.94);
      this.lidO.position.y = this.vessel!.top + 1.6;
      this.vessel!.g.add(this.lidO);
    }
  }
  endCheck(c: Check) {
    if (!this.ok) return;
    if (this.src) this.src.pour = false;
    this.lapse = 0;
    const st = this.step!,
      nums = st.checks.filter((x) => x.k === 'num' && !isTime(x.unit)),
      k = nums.indexOf(c);
    const waits = this.foods.filter((f) => !f.go);
    if (k >= 0 && waits.length)
      waits.slice(0, Math.ceil(waits.length / (nums.length - k))).forEach((f) => (f.go = true));
    if (c.k === 'act' && c.g === 'drop') this.foods.forEach((f) => (f.go = true));
    if (c.k === 'num' && isTime(c.unit) && this.lidO) {
      drop(this.lidO);
      this.lidO = null;
    }
  }
  heat(level: number) {
    this.heatTo = level / 4;
    this.boilTo = this.fx?.cue === 'boil' || (this.fx?.lvl ?? 0) > 0.2 ? 0.08 + level * 0.2 : 0.06 + level * 0.05;
    this.steam.amount = level * 0.16;
    this.lapse = 0;
  }
  /** The pot on the stove for steps that are timed or watched. */
  simmer(level = 0.5) {
    if (!this.fx?.hot) return;
    this.heatTo = level;
    this.boilTo = (this.fx.lvl ?? 0) > 0.2 ? 0.2 + level * 0.5 : 0.2;
    this.steam.amount = 0.25 + level * 0.45;
  }
  private openSource(c: Num) {
    const [name, color, kind] = SOURCE[c.what] ?? ['Nước ấm', '#cfeef8', 'drop'];
    if (c.unit === 'cm') return;
    const v = this.vessel!,
      o = group(makeProp(name));
    o.scale.setScalar(0.001);
    const top = v.top + 0.55;
    o.position.set(-1.0, top, -0.2);
    v.g.add(o);
    const stream = mesh(cyl(0.035, 0.022, 1, 12), wet(color));
    stream.castShadow = false;
    stream.visible = false;
    v.g.add(stream);
    const gr = scatter(sphere(6), mat(color, { rough: 0.8 }), 60, (_i, q) => q.scale.setScalar(0.001));
    gr.frustumCulled = false;
    gr.visible = false;
    v.g.add(gr);
    this.src = { o, stream, grains: gr, kind, on: 0, pour: false, top };
  }
  /** Measuring: frac is the share of the target amount. */
  measure(c: Num, frac: number, pouring: boolean) {
    if (!this.ok || !this.vessel) return;
    if (this.src) this.src.pour = pouring;
    const nums = this.step!.checks.filter((x) => x.k === 'num' && !isTime(x.unit)),
      k = nums.indexOf(c);
    if (c.unit === 'cm') {
      this.foods.forEach((f) => {
        f.go = true;
        f.o.userData.k = clamp(frac, 0.2, 2);
      });
      return;
    }
    if (this.liq && this.fx!.v !== 'pan')
      this.lvlTo = (this.fx!.lvl ?? 0.5) * (0.35 + 0.65 * clamp((k + Math.min(1.35, frac)) / nums.length, 0, 1.25));
  }
  time(v: number, target: number, p: number) {
    // p: how much of the fast-forward has passed, 0 to 1. v: the value the player set
    if (!this.ok || !this.fx) return;
    this.lapse = Math.sin(clamp(p) * Math.PI);
    const at = clamp((v * p) / target, 0, 2) * 50;
    this.tone(at);
    if (this.lidO) this.lidO.userData.down = 1;
    this.sunA = p * TAU * 0.5;
    if (this.fx.hot) {
      this.simmer(this.heatTo > 0.01 ? Math.max(this.heatTo, 0.25) : 0.45);
      this.steam.amount = 0.5 + this.lapse * 0.5;
    }
    if (this.fx.to && this.liq) {
      this.liqTo.set(this.fx.liq!).lerp(col(this.fx.to), clamp(at / 50));
      if (this.fx.v === 'glass') this.lvlTo = (this.fx.lvl ?? 0.4) * (0.45 + 0.55 * clamp(at / 50, 0, 1.3));
    }
    this.steam.tone = at > 85 && this.fx.hot ? 1 : 0;
  }
  cue(v: number) {
    if (!this.ok || !this.fx) return;
    if (this.tool?.g === 'probe') {
      this.needle = v;
      this.simmer(0.55);
      return;
    }
    this.tone(v);
    const k = this.fx.cue ?? 'color';
    if (this.fx.hot) this.simmer(0.55);
    if (k === 'boil') {
      this.boilTo = 0.05 + clamp(v / 50) * 0.95;
      this.steam.amount = clamp(v / 60);
    } else if (k === 'oil') {
      this.boilTo = clamp((v - 22) / 60) * 0.8;
      this.steam.amount = clamp((v - 45) / 40);
      this.steam.tone = v > 66 ? 1 : 0;
    } else if (this.fx.hot) {
      this.steam.amount = 0.3 + clamp(v / 100) * 0.5;
      this.steam.tone = v > 66 ? 1 : 0;
    }
    if (k === 'foam') this.lvlTo = (this.fx.lvl ?? 0.3) * (1 + clamp(v / 60) * 1.35);
    if (k === 'wilt') this.foods.forEach((f) => (f.o.userData.y = 1.15 - clamp(v / 100) * 0.75));
    if (k === 'dissolve' && this.grains) {
      this.grains.scale.y = 1;
      this.grains.count = Math.round(220 * (1 - clamp(v / 45)));
      this.swirl = 1.6;
    }
  }
  private tone(v: number) {
    const t = this.fx?.tint;
    if (!t) return;
    const c = three3(t.c, v);
    if (t.on === 'liq') this.liqTo.copy(c);
    else this.foods.forEach((f) => f.mats.forEach((q) => q.m.color.copy(q.base).lerp(c, 0.78)));
  }
  private addTool(o: THREE.Object3D, g: Gesture | 'whisk') {
    const q = group(o);
    q.scale.setScalar(0.001);
    this.vessel!.g.add(q);
    return { o: q, g, a: 0, lift: 0, p: 0, vis: 0 };
  }
  private needle = 0;
  /** Put the tool in hand. Called after the player has chosen a method, so the tool never gives away the answer. */
  openTool(g: Gesture) {
    if (!this.ok || !this.vessel) return;
    if (this.tool) drop(this.tool.o);
    const o =
      g === 'chop'
        ? this.fx!.v === 'bowl'
          ? null
          : knife()
        : g === 'stir'
          ? this.fx!.v === 'glass'
            ? spoonThin()
            : ladle()
          : g === 'flip'
            ? spatula()
            : g === 'pour'
              ? pourPot(this.fx!)
              : g === 'probe'
                ? thermometer()
                : g === 'spread'
                  ? spatula()
                  : g === 'dry'
                    ? cloth()
                    : null;
    if (o) this.tool = this.addTool(o, g);
    else this.tool = { o: group(), g, a: 0, lift: 0, p: 0, vis: 0 };
    if (g === 'wash') {
      const s = mesh(cyl(0.07, 0.05, 2.6, 14), mat('#cfeef8', { rough: 0.05, coat: 1, opacity: 0.6 }));
      s.position.set(0, this.vessel.top + 1.1, -0.1);
      this.tool.o = group(s);
      this.tool.o.scale.setScalar(0.001);
      this.vessel.g.add(this.tool.o);
    }
  }
  gesture(p: number, moving: boolean) {
    if (!this.tool) return;
    const d = p - this.tool.p;
    this.tool.p = p;
    this.tool.lift = moving ? 1 : 0;
    this.tool.a += Math.max(0, d) * 26 + (moving ? 0.02 : 0);
    if (this.tool.g === 'stir') this.swirl = moving ? 2.2 : 0.4;
    if (this.tool.g === 'drop') {
      const w = this.foods.filter((f) => !f.go);
      if (w.length && p > 1 - w.length / (this.fx!.add?.length || 1)) w[0]!.go = true;
    }
    if (this.tool.g === 'chop' && d > 0) this.tool.lift = 1;
  }

  // ---- Ingredient tray ----
  tray(names: string[]) {
    if (!this.ok) return;
    if (this.mode !== 'cook') this.setMode('cook');
    this.clearStep();
    this.camT.el = 0.95;
    this.trayItems = names.map((name) => {
      const o = group(makeProp(name)),
        plate = mesh(
          geo('tplate', () => new THREE.CylinderGeometry(0.66, 0.6, 0.06, 48)),
          glaze('#ffffff'),
        );
      plate.scale.setScalar(0.001);
      this.root.add(o, plate);
      o.scale.setScalar(0.001);
      return { name, o, plate, on: false, p: V() };
    });
    this.layoutTray();
    this.opened = 0;
  }
  private layoutTray() {
    const n = this.trayItems.length,
      a = this.frame.w / Math.max(1, this.frame.h),
      cols = a > 1.25 ? Math.min(n, n > 8 ? 4 : n > 6 ? 4 : 3) : 3,
      rows = Math.ceil(n / cols),
      gx = 1.42,
      gz = 1.62;
    this.trayItems.forEach((t, i) => {
      const row = Math.floor(i / cols),
        inRow = row === rows - 1 ? n - row * cols : cols;
      t.p.set(STATION.prep + ((i % cols) - (inRow - 1) / 2) * gx, 0.05, (row - (rows - 1) / 2) * gz);
      t.o.position.copy(t.p);
      t.plate.position.copy(t.p);
    });
    this.camT = { p: V(STATION.prep, 0.2, 0.12), w: cols * gx + 0.25, h: rows * gz * 0.92 + 0.5, el: 0.98, az: 0 };
    this.kit.leaf.scale.set((cols * gx + 1.3) / 4.9, 1, (rows * gz + 1.1) / 3.6);
  }
  trayToggle(name: string, on: boolean) {
    const t = this.trayItems.find((x) => x.name === name);
    if (t) {
      t.on = on;
      t.o.userData.hop = 1;
    }
  }
  trayAt(x: number, y: number) {
    let best: string | null = null,
      bd = 70;
    for (const t of this.trayItems) {
      const q = this.project(V(t.p.x, 0.35, t.p.z)),
        d = Math.hypot(q.x - x, q.y - y);
      if (d < bd) {
        bd = d;
        best = t.name;
      }
    }
    return best;
  }
  trayLabel(t: TrayItem) {
    return this.project(V(t.p.x, 0.02, t.p.z + 0.62));
  }

  burst(kind: 'good' | 'ok' | 'win', colors = ['#f2b632', '#e0301e', '#6cae2e', '#ffffff']) {
    if (!this.ok || this.calm) return;
    const n = kind === 'win' ? 90 : kind === 'good' ? 34 : 12,
      o = this.mode === 'menu' ? V(0, 0.8, 0) : this.camT.p.clone().add(V(0, 0.5, 0));
    this.confP = Array.from({ length: n }, (_, i) => {
      const a = Math.random() * TAU,
        u = 1.6 + Math.random() * 2.8;
      this.conf.setColorAt(i, col(colors[i % colors.length]!));
      return {
        p: o.clone(),
        v: V(Math.cos(a) * u * 0.8, 2.4 + Math.random() * 3, Math.sin(a) * u * 0.6),
        r: V(Math.random() * 6, Math.random() * 6, 0),
        l: 1 + Math.random() * 0.7,
      };
    });
    if (this.conf.instanceColor) this.conf.instanceColor.needsUpdate = true;
  }
  bump() {
    if (!this.calm) this.shake = 1;
  }

  private tick(dt: number) {
    clock.value += dt;
    const t = clock.value,
      k = (s: number) => 1 - Math.exp(-dt * s);
    if (this.mode === 'menu') this.tickMenu(dt, t, k);
    else this.tickCook(dt, t, k);
    this.tickCam(dt, t, k);
    this.tickConf(dt);
    this.onTick?.(dt);
    this.r.render(this.s, this.cam);
    // On a slow machine, lower the resolution instead of stuttering.
    if (dt > 0.028) this.slow += dt;
    else this.slow = Math.max(0, this.slow - dt * 0.5);
    if (this.slow > 2.5 && this.pixelMax > 1) {
      this.slow = 0;
      this.pixelMax = Math.max(1, this.pixelMax - 0.5);
      this.r.setPixelRatio(Math.min(this.pixelMax, devicePixelRatio));
    }
  }
  private tickMenu(dt: number, t: number, k: (s: number) => number) {
    this.bgC.lerp(this.bg, k(5));
    if (this.spinning && !this.calm) this.yaw += dt * 0.16;
    this.yaw += this.yawV * dt;
    this.yawV *= 1 - k(3);
    if (Math.abs(this.yawV) < 0.02) this.spinning = true;
    const h = this.hero;
    if (h) {
      h.t += dt;
      h.o.position.x *= 1 - k(7);
      h.o.position.y = this.calm ? 0 : Math.sin(Math.min(1, h.t / 0.75) * Math.PI) * 0.35;
      h.o.scale.setScalar(THREE.MathUtils.lerp(h.o.scale.x, 1, k(8)));
      h.o.rotation.y = this.yaw;
      h.floats.forEach((f, i) => {
        const a = f.a + this.yaw * 0.5,
          q = clamp(h.t * 1.5 - i * 0.07),
          o2 = this.calm ? 1 : 1 + 2.7 * Math.pow(q - 1, 3) + 1.7 * (q - 1) ** 2;
        f.o.position.set(
          Math.cos(a) * f.r * o2,
          f.y + (this.calm ? 0 : Math.sin(t * 1.1 + i * 1.9) * 0.1),
          Math.sin(a) * f.r * 0.8 * o2,
        );
        f.o.rotation.set(Math.sin(t * 0.5 + i) * 0.25, t * 0.25 + i, Math.cos(t * 0.4 + i) * 0.2);
        const q2 = this.project(this.tmp.position.copy(f.o.position)),
          b = this.frame,
          // As the camera sees it: an ingredient drifting across the dish would look like part of it.
          up = f.o.position.y * Math.cos(this.camT.el) - f.o.position.z * Math.sin(this.camT.el),
          overDish = Math.hypot(f.o.position.x / 1.75, (up - 0.25) / 1.15) < 1,
          clear = !overDish && q2.y > b.y + 44 && q2.x > b.x + 26 && q2.x < b.x + b.w - 20 ? 1 : 0;
        f.v += (clear - f.v) * k(7);
        f.o.scale.setScalar(Math.max(0.001, f.s * o2 * f.v));
      });
    }
    this.leaving = this.leaving.filter((l) => {
      l.t += dt * 2.6;
      l.o.position.x = -l.dir * 6 * l.t * l.t;
      l.o.scale.setScalar(Math.max(0.01, 1 - l.t * 0.5));
      if (l.t >= 1) {
        l.o.removeFromParent();
        return false;
      }
      return true;
    });
    const sun = this.kit.sun;
    this.kit.glow.intensity = 0;
    sun.position.set(4, 9, 5);
    sun.target.position.set(0, 0, 0);
    this.steam.amount =
      h && ['pho-bo', 'canh-chua-ca', 'thit-kho-trung', 'ca-kho-to', 'ca-phe-trung', 'bun-cha'].includes(h.id)
        ? 0.42
        : 0;
    this.steam.tone = 0;
    this.steam.origin.set(0, 0.6, 0);
    this.steam.tick(dt, 1, this.H);
  }
  private tickCook(dt: number, t: number, k: (s: number) => number) {
    const v = this.vessel;
    this.opened += dt;
    const inn = this.calm ? 1 : ease(this.opened / 0.5);
    this.heatNow += (this.heatTo - this.heatNow) * k(5);
    const kt = this.kit;
    kt.flameMat.uniforms.uHeat!.value = this.heatNow;
    kt.flameMat.uniforms.uTime!.value = t;
    kt.flames.visible = this.heatNow > 0.02;
    kt.knob.rotation.z += (-this.heatTo * 3.6 - kt.knob.rotation.z) * k(9);
    kt.glow.intensity = (this.fx?.v === 'grill' ? 1.1 : this.heatNow * 4) * (0.9 + Math.sin(t * 17) * 0.08);
    kt.glow.position.set(0, this.fx?.v === 'grill' ? 1.15 : 0.42, this.fx?.v === 'grill' ? 0.3 : 0);
    const sun = kt.sun,
      tx = this.camT.p.x;
    const sw = this.calm ? 0 : Math.sin(this.sunA) * this.lapse;
    sun.position.set(tx + 4.2 - sw * 8, 9, 4.6);
    sun.target.position.set(tx, 0.3, 0);
    sun.color.set('#ffe3b0').lerp(col('#ff9a5a'), this.lapse * 0.5);
    for (const i of this.trayItems) {
      const q = this.calm ? 1 : ease((this.opened - this.trayItems.indexOf(i) * 0.035) / 0.4);
      i.o.userData.hop = Math.max(0, (i.o.userData.hop ?? 0) - dt * 2.4);
      const h = i.o.userData.hop as number;
      i.o.position.y = i.p.y + (i.on ? 0.09 : 0) + Math.sin(h * Math.PI) * 0.45;
      i.o.scale.setScalar(Math.max(0.001, 0.94 * q * (i.on ? 1.06 : 1)));
      i.o.rotation.y += ((i.on ? Math.sin(t * 1.4) * 0.25 : 0) - i.o.rotation.y) * k(6);
      const ps = i.plate.scale.x + ((i.on ? 1 : 0.001) - i.plate.scale.x) * k(12);
      i.plate.scale.setScalar(ps);
    }
    if (!v) {
      this.steam.tick(dt, 1, this.H);
      return;
    }
    v.g.scale.setScalar(Math.max(0.001, inn));
    v.g.rotation.y =
      this.tool?.g === 'stir' && this.fx!.v === 'pan'
        ? Math.sin(this.tool.a * 1.2) * 0.12 * this.tool.lift
        : v.g.rotation.y * (1 - k(6));
    if (this.liq) {
      this.lvl += (this.lvlTo - this.lvl) * k(4);
      this.liqC.lerp(this.liqTo, k(5));
      this.liq.material.color.copy(this.liqC);
      if (this.filter)
        (this.filter.material as THREE.MeshBasicMaterial).color
          .copy(this.liqC)
          .lerp(WHITE, 0.12)
          .offsetHSL(0, 0.08, 0.02);
      const y = v.y0 + v.h * this.lvl,
        R = rimAt(this.fx!.v, v, y);
      this.liq.position.y = y;
      this.liq.scale.set(R, 1, R);
      const u = this.liq.userData.u;
      u.uBoil.value += ((this.heatNow > 0.02 || !this.fx!.hot ? this.boilTo : 0.05) - u.uBoil.value) * k(2);
      const c = v.g.getObjectByName('cot') as THREE.Mesh | undefined;
      if (c) {
        const h = Math.max(0.01, y - v.y0);
        c.scale.set(R * 0.985, h, R * 0.985);
        c.position.y = v.y0 + h / 2;
        (c.material as THREE.MeshPhysicalMaterial).color.copy(this.liqC);
      }
      const b = u.uBoil.value;
      this.bubbles.visible = this.fx!.hot === true && b > 0.22;
      if (this.bubbles.visible) {
        if (this.bubbles.parent !== v.g) v.g.add(this.bubbles);
        for (let i = 0; i < 26; i++) {
          let l = this.bubT[i]! + dt * (1 + (i % 5) * 0.25);
          if (l > 1) l -= 1;
          this.bubT[i] = l;
          const a = i * 2.4 + Math.floor(t * (1 + (i % 5) * 0.25) + i) * 1.7,
            d = Math.sqrt(((i * 7) % 26) / 26) * R * 0.86,
            s = Math.sin(l * Math.PI) * 0.07 * b * (i / 26 < b ? 1 : 0);
          this.tmp.position.set(Math.cos(a) * d, y, Math.sin(a) * d);
          this.tmp.scale.setScalar(Math.max(0.0001, s));
          this.tmp.rotation.set(0, 0, 0);
          this.tmp.updateMatrix();
          this.bubbles.setMatrixAt(i, this.tmp.matrix);
        }
        this.bubbles.instanceMatrix.needsUpdate = true;
      }
    } else this.bubbles.visible = false;
    this.swirl *= 1 - k(1.5);
    const boil = this.liq?.userData.u.uBoil.value ?? 0,
      float = !v.flat && (this.fx!.lvl ?? 0) > 0.15 && this.fx!.v !== 'glass';
    this.foods.forEach((f, i) => {
      if (f.go) f.in = Math.min(1, f.in + dt * (this.calm ? 9 : 2.2));
      f.o.visible = f.in > 0;
      if (!f.o.visible) return;
      const e = f.in,
        fall = (1 - e) * (1 - e) * 3,
        b = e > 0.75 ? Math.sin((e - 0.75) * 4 * Math.PI) * 0.08 * (1 - e) * 4 : 0;
      const bob = float ? Math.sin(t * 2.1 + f.spin) * 0.015 * (1 + boil * 2.4) : 0;
      const dy = this.fx!.cue === undefined && float ? (this.lvl - (this.fx!.lvl ?? 0)) * v.h : 0;
      if (this.swirl > 0.02 && f.o.name !== 'Phin') {
        const c = Math.cos(dt * this.swirl),
          s = Math.sin(dt * this.swirl),
          x = f.home.x,
          z = f.home.z;
        f.home.x = x * c - z * s;
        f.home.z = x * s + z * c;
        f.o.rotation.y -= dt * this.swirl;
      }
      f.o.position.set(f.home.x, f.home.y + fall + b + bob + dy, f.home.z);
      const q = f.o.userData,
        ky = (q.y as number) ?? 1,
        kk = (q.k as number) ?? 1;
      f.o.scale.set(f.s * kk, f.s * ky, f.s * kk);
      if (this.tool?.g === 'flip' && this.tool.p > 0) {
        const a = clamp(this.tool.p * this.foods.length - i);
        f.o.rotation.z = a * Math.PI * (a < 1 ? 1 : 2) * (a < 1 ? 1 : 0);
        f.o.position.y += Math.sin(a * Math.PI) * 0.5;
      }
      if (this.tool?.g === 'roll' && this.tool.p > 0) {
        const p = this.tool.p;
        if (SHEETS.includes(f.o.name)) {
          f.o.scale.set(f.s * (1 - clamp(p * 2.2) * 0.38), f.s, f.s * (1 - clamp((p - 0.4) * 1.7) * 0.66));
          f.o.position.z = 0.42 * clamp((p - 0.4) * 1.7);
        } else {
          const u = clamp((p - 0.3) * 1.5);
          f.o.scale.multiplyScalar(1 - u * 0.18);
          f.o.position.z = THREE.MathUtils.lerp(f.home.z, 0.3, u);
          f.o.position.y = f.home.y * (1 - u * 0.3);
        }
      }
      if (this.tool?.g === 'wash' && this.tool.lift) {
        f.o.position.x += Math.sin(t * 22 + i) * 0.03;
        f.o.rotation.y += dt * 1.4;
      }
    });
    if (this.tool?.g === 'roll') this.rollUp(this.tool.p);
    if (this.lidO) {
      const to = this.lidO.userData.down ? v.top + 0.01 : v.top + 1.2;
      this.lidO.position.y += (to - this.lidO.position.y) * k(9);
    }
    this.tickSource(t, k, v);
    this.tickTool(dt, k, v);
    this.steam.origin.set(v.g.position.x, v.g.position.y + v.top * 0.8, 0);
    this.steam.spread = v.inner * 0.6;
    this.steam.tick(dt, 1 + this.lapse * 4, this.H);
  }
  private rollO: THREE.Mesh | null = null;
  private rollUp(p: number) {
    if (p < 0.55) {
      if (this.rollO) this.rollO.visible = false;
      return;
    }
    if (!this.rollO || this.rollO.parent !== this.vessel!.g) {
      this.rollO = mesh(
        geo('rollbig', () => new THREE.CapsuleGeometry(0.27, 0.92, 10, 30).rotateZ(Math.PI / 2)),
        mat('#fff9ee', { rough: 0.12, coat: 1, opacity: 0.5 }),
      );
      this.vessel!.g.add(this.rollO);
    }
    const u = clamp((p - 0.55) / 0.45);
    this.rollO.visible = true;
    this.rollO.scale.set(0.8 + u * 0.35, u, u);
    this.rollO.position.set(0, 0.2 + 0.24 * u, 0.34);
    this.rollO.rotation.x = -u * 5;
  }
  private tickSource(t: number, k: (s: number) => number, v: Vessel) {
    const s = this.src;
    if (!s) return;
    s.on += ((s.pour ? 1 : 0) - s.on) * k(10);
    const sc = s.o.scale.x + (0.92 - s.o.scale.x) * k(9);
    s.o.scale.setScalar(sc);
    const tilt = s.kind === 'drop' ? -0.35 : -1.75;
    s.o.rotation.z = THREE.MathUtils.lerp(-0.12, tilt, s.on);
    s.o.position.set(
      THREE.MathUtils.lerp(-v.r * 0.86, -0.72, s.on),
      s.top + (this.calm ? 0 : Math.sin(t * 2) * 0.03) + s.on * 0.42,
      -0.1,
    );
    const surf = v.y0 + v.h * (this.liq ? this.lvl : 0.1);
    const x0 = s.o.position.x + 0.72,
      y0 = s.top + 0.28;
    s.stream.visible = s.kind === 'liquid' && s.on > 0.5;
    if (s.stream.visible) {
      const h = Math.max(0.05, y0 - surf);
      s.stream.scale.set(1 + Math.sin(t * 31) * 0.1, h, 1 + Math.cos(t * 27) * 0.1);
      s.stream.position.set(x0, surf + h / 2, -0.1);
    }
    s.grains.visible = s.kind !== 'liquid' && s.on > 0.4;
    if (s.grains.visible) {
      const n = s.kind === 'powder' ? 60 : 5;
      for (let i = 0; i < 60; i++) {
        const l = (t * (s.kind === 'powder' ? 2.4 : 1.6) + i * 0.377) % 1,
          a = i * 2.4;
        this.tmp.position.set(
          x0 + Math.cos(a) * 0.1 * (0.4 + l),
          y0 - (y0 - surf) * l * l,
          -0.1 + Math.sin(a) * 0.1 * (0.4 + l),
        );
        this.tmp.scale.setScalar(i < n ? (s.kind === 'powder' ? 0.022 : 0.07) : 0.0001);
        this.tmp.updateMatrix();
        s.grains.setMatrixAt(i, this.tmp.matrix);
      }
      s.grains.instanceMatrix.needsUpdate = true;
    }
  }
  private tickTool(dt: number, k: (s: number) => number, v: Vessel) {
    const q = this.tool;
    if (!q) return;
    q.vis += (1 - q.vis) * k(8);
    q.o.scale.setScalar(Math.max(0.001, q.vis));
    const a = q.a,
      R = v.inner * 0.42;
    if (q.g === 'stir') {
      q.o.position.set(Math.cos(a) * R, v.y0 + v.h * 0.3, Math.sin(a) * R);
      q.o.rotation.set(-0.32, 0.5, 0);
    } else if (q.g === 'whisk') {
      this.tool!.a += dt * 13;
      this.swirl = 2.4;
      q.o.position.set(Math.cos(a) * R * 0.8, v.y0 + 0.03, Math.sin(a) * R * 0.8);
      q.o.rotation.set(0.3, a * 2, 0.22);
    } else if (q.g === 'chop') {
      const c = this.fx!.v === 'bowl' ? 0 : Math.abs(Math.sin(a * 1.2));
      q.o.position.set(-0.5, v.y0 + 0.06 + (q.lift ? c * 0.5 : 0.5), 0.1 + Math.sin(q.p * 3) * 0.3);
      q.o.rotation.set(0, 0.5, 0.06);
      if (this.fx!.v === 'board')
        this.foods.forEach((f, i) => {
          f.o.position.x += (i - (this.foods.length - 1) / 2) * q.p * 0.3;
        });
    } else if (q.g === 'flip') {
      q.o.position.set(0.15, v.y0 + 0.12 + Math.abs(Math.sin(a)) * 0.35, 0.4);
      q.o.rotation.set(-0.15, 0.35, 0);
    } else if (q.g === 'spread' || q.g === 'dry') {
      q.o.position.set(Math.sin(a * 0.9) * v.inner * 0.6, v.y0 + (q.g === 'dry' ? 0.42 : 0.3), 0.12);
      q.o.rotation.set(q.g === 'dry' ? 0 : -0.15, 0.35, 0);
    } else if (q.g === 'pour') {
      const u = clamp(q.p * 1.6);
      q.o.position.set(-0.92, v.top + 0.75, -0.1);
      q.o.rotation.z = -0.2 - u * 1.15;
      const st = q.o.getObjectByName('dong');
      if (st) {
        st.visible = q.lift > 0 && u > 0.25;
        st.rotation.z = -q.o.rotation.z;
      }
    } else if (q.g === 'probe') {
      q.o.position.set(0.02, v.top + 0.1 + (1 - Math.min(1, q.p * 2)) * 0.8, -0.3);
      q.o.rotation.set(0.35, 0, -0.3);
      (q.o.children[0]!.userData.hand as THREE.Object3D).rotation.z = 1.08 - this.needle * 0.0375;
    } // the green band matches 40 to 64 on the scoring scale
    else if (q.g === 'wash') {
      q.o.scale.setScalar(q.lift ? 1 : 0.001);
    }
  }
  private tickCam(dt: number, t: number, k: (s: number) => number) {
    const c = this.camC,
      g = this.camT,
      f = this.frame,
      tan = 2 * Math.tan(THREE.MathUtils.degToRad(this.cam.fov / 2)),
      d = Math.max((g.w * this.H) / Math.max(60, f.w), (g.h * this.H) / Math.max(60, f.h)) / tan,
      ox = this.W / 2 - (f.x + f.w / 2),
      oy = this.H / 2 - (f.y + f.h / 2),
      q = this.snap || this.calm ? 1 : k(this.mode === 'menu' ? 6 : 4.2);
    this.snap = false;
    c.p.lerp(g.p, q);
    c.d += (d - c.d) * q;
    c.el += (g.el - c.el) * q;
    c.az += (g.az - c.az) * q;
    c.ox += (ox - c.ox) * q;
    c.oy += (oy - c.oy) * q;
    this.shake = Math.max(0, this.shake - dt * 4);
    const pa = this.calm ? 0 : this.ptr.x * 0.07,
      pe = this.calm ? 0 : this.ptr.y * 0.03,
      sh = Math.sin(t * 60) * this.shake * 0.05;
    const el = c.el + pe,
      az = c.az + pa;
    this.cam.position.set(
      c.p.x + Math.sin(az) * Math.cos(el) * c.d + sh,
      c.p.y + Math.sin(el) * c.d,
      c.p.z + Math.cos(az) * Math.cos(el) * c.d,
    );
    this.cam.lookAt(c.p.x + sh, c.p.y, c.p.z);
    this.cam.setViewOffset(this.W, this.H, c.ox, c.oy, this.W, this.H);
  }
  private tickConf(dt: number) {
    const c = this.confP;
    this.conf.count = c.length;
    if (!c.length) return;
    c.forEach((p, i) => {
      p.l -= dt;
      p.v.y -= 7 * dt;
      p.v.multiplyScalar(1 - dt * 0.8);
      p.p.addScaledVector(p.v, dt);
      this.tmp.position.copy(p.p);
      this.tmp.rotation.set(p.r.x + p.l * 7, p.r.y + p.l * 5, 0);
      this.tmp.scale.setScalar(Math.max(0.0001, Math.min(1, p.l * 2.5) * 1.1));
      this.tmp.updateMatrix();
      this.conf.setMatrixAt(i, this.tmp.matrix);
    });
    this.conf.instanceMatrix.needsUpdate = true;
    if (c.every((p) => p.l <= 0)) this.confP = [];
  }
}
/** Radius of the liquid surface at height y, for each kind of vessel. */
function rimAt(id: Fx['v'], v: Vessel, y: number) {
  const f = clamp((y - v.y0) / v.h);
  return id === 'pot'
    ? 0.985
    : id === 'glass'
      ? 0.5 + f * 0.07
      : id === 'pan'
        ? 0.9 + f * 0.2
        : v.inner * (0.58 + 0.42 * Math.pow(f, 0.55));
}
