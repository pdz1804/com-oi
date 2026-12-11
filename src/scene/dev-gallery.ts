// Trang phụ khi phát triển: soi mọi nguyên liệu, nồi chảo và món. Không nằm trong bản build.
import '@fontsource/dela-gothic-one/vietnamese-400.css';
import '@fontsource/dela-gothic-one/latin-400.css';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RECIPES } from '../data/recipes.ts';
import type { VesselId } from '../data/types.ts';
import { makeHero } from './dishes.ts';
import { group, mat, mesh } from './kit.ts';
import { makeProp, PROP_NAMES } from './props.ts';
import { makeVessel } from './vessels.ts';

const what = new URLSearchParams(location.search).get('show') ?? 'hero', W = innerWidth, H = innerHeight;
await document.fonts.load('40px "Dela Gothic One"', 'ƯỚẮ');
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.shadowMap.enabled = true; r.toneMapping = THREE.NeutralToneMapping; document.body.append(r.domElement);
const s = new THREE.Scene(); s.background = new THREE.Color('#8fc1bb'); s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.42;
const items: THREE.Object3D[] = what === 'hero' ? RECIPES.map((d) => makeHero(d.id)) : what === 'vessel' ? (['pot', 'clay', 'pan', 'grill', 'bowl', 'basin', 'board', 'dip', 'soup', 'plate', 'glass', 'cup'] as VesselId[]).map((v) => makeVessel(v).g) : PROP_NAMES.map(makeProp);
const gap = what === 'prop' ? 1.5 : 3.7, cols = Math.max(1, Math.round(Math.sqrt(items.length * (W / H) * (what === 'prop' ? 0.75 : 0.8)))), rows = Math.ceil(items.length / cols);
items.forEach((o, i) => { const g = group(o); g.position.set(((i % cols) - (cols - 1) / 2) * gap, 0, (Math.floor(i / cols) - (rows - 1) / 2) * gap); s.add(g); });
s.add(mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), mat('#a9d2cc', { rough: 0.9 })));
const sun = new THREE.DirectionalLight('#fff0d0', 2.1); sun.position.set(-8, 16, 8); sun.castShadow = true; const q = cols * gap; Object.assign(sun.shadow.camera, { left: -q, right: q, top: q, bottom: -q }); sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; s.add(sun);
const h = rows * gap * 0.36 + 0.2, cam = new THREE.OrthographicCamera((-h * W) / H, (h * W) / H, h, -h, 0.1, 100); cam.position.set(0, 24, 19); cam.lookAt(0, 0, 0); r.render(s, cam); (window as any).ready = true;
