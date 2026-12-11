/**
 * Development page: look at every ingredient, vessel or dish under the game's own light. Not part of the build.
 * dev-gallery.html?show=hero|vessel|prop|names&names=Chanh,Tôm&gap=1.5
 */
import '@fontsource/dela-gothic-one/vietnamese-400.css';
import '@fontsource/dela-gothic-one/latin-400.css';
import * as THREE from 'three';
import { RECIPES } from '../data/recipes.ts';
import type { VesselId } from '../data/types.ts';
import { makeHero } from './dishes.ts';
import * as meat from './food/meat.ts';
import * as green from './food/greens.ts';
import * as pantry from './food/pantry.ts';
import * as sea from './food/seafood.ts';
import * as staples from './food/staples.ts';
import * as veg from './food/vegetables.ts';
import { group, mat, mesh } from './kit.ts';
import { kitchenLight, ROOM_LIGHT } from './light-rig.ts';
import { makeProp, PROP_NAMES } from './props.ts';
import { chopsticks, makeVessel, spoon } from './vessels.ts';

const query = new URLSearchParams(location.search);
const what = query.get('show') ?? 'hero';
const W = innerWidth;
const H = innerHeight;
await document.fonts.load('40px "Dela Gothic One"', 'ƯỚẮ');

const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setPixelRatio(devicePixelRatio);
r.setSize(W, H);
r.shadowMap.enabled = true;
r.toneMapping = THREE.NeutralToneMapping;
document.body.append(r.domElement);

const s = new THREE.Scene();
s.background = new THREE.Color('#8fc1bb');
s.environment = kitchenLight(r);
s.environmentIntensity = ROOM_LIGHT;

const VESSELS: VesselId[] = [
  'pot',
  'clay',
  'pan',
  'grill',
  'bowl',
  'basin',
  'board',
  'dip',
  'soup',
  'plate',
  'glass',
  'cup',
];
/** Every function that makes one model, by its name in the code. */
const lab = new Map<string, unknown>(Object.entries({ ...meat, ...sea, ...veg, ...green, ...staples, ...pantry }));
const items: THREE.Object3D[] =
  what === 'hero'
    ? RECIPES.filter((d) => !query.get('names') || query.get('names')!.split(',').includes(d.id)).map((d) =>
        makeHero(d.id),
      )
    : what === 'vessel'
      ? VESSELS.map((v) => makeVessel(v).g).concat(chopsticks(), spoon())
      : what === 'lab'
        ? query
            .get('names')!
            .split(';')
            .map((q) => {
              const [f, ...a] = q.split(':');
              const make = lab.get(f!);
              if (typeof make !== 'function') throw new Error(`No model function called ${f}`);
              return (make as (...options: unknown[]) => THREE.Object3D)(...a.map((x) => (Number.isNaN(+x) ? x : +x)));
            })
        : (query.get('names')?.split(',') ?? PROP_NAMES).map(makeProp);

/** Triangles per model, to find what is too heavy. */
const cost = items.map((o) => {
  let n = 0;
  o.traverse((c) => {
    if (!(c instanceof THREE.Mesh)) return;
    const { geometry } = c as THREE.Mesh;
    n +=
      ((geometry.index ?? geometry.getAttribute('position')).count / 3) *
      (c instanceof THREE.InstancedMesh ? c.count : 1);
  });
  return [o.name, Math.round(n)] as const;
});

const small = what === 'prop' || what === 'lab';
const gap = Number(query.get('gap') ?? (small ? 1.4 : 3.7));
const cols = Math.max(1, Math.round(Math.sqrt(items.length * (W / H) * (small ? 0.75 : 0.8))));
const rows = Math.ceil(items.length / cols);
items.forEach((o, i) => {
  const g = group(o);
  g.position.set(((i % cols) - (cols - 1) / 2) * gap, 0, (Math.floor(i / cols) - (rows - 1) / 2) * gap);
  s.add(g);
});
s.add(mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), mat('#a9d2cc', { rough: 0.9 })));

const sun = new THREE.DirectionalLight('#ffe9c4', 2.5);
sun.position.set(8, 14, 7);
sun.castShadow = true;
const q = cols * gap * 0.75;
Object.assign(sun.shadow.camera, { left: -q, right: q, top: q, bottom: -q, near: 1, far: 45 });
sun.shadow.mapSize.set(4096, 4096);
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.02;
s.add(sun);

const h = rows * gap * 0.39 + 0.75;
const cam = new THREE.OrthographicCamera((-h * W) / H, (h * W) / H, h, -h, 0.1, 100);
cam.position.set(0, 24, 19);
cam.lookAt(0, 0, 0);
r.render(s, cam);
Object.assign(window, { cost, ready: true, triangles: r.info.render.triangles });
