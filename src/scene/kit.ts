// Materials, surface patterns and basic solids. Everything is drawn by code, no file is loaded.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Surface, type SurfaceDetail } from './surface.ts';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const TAU = Math.PI * 2;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Repeatable random numbers from a seed: the same dish is always laid out the same way. */
export const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const hash = (s: string) => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
};
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = (t: number) => 1 - Math.pow(1 - clamp(t), 3);

// ---- Materials ----
type MatOpts = {
  rough?: number;
  metal?: number;
  coat?: number;
  map?: THREE.Texture;
  bump?: THREE.Texture;
  bumpScale?: number;
  glow?: string;
  glowPower?: number;
  opacity?: number;
  side?: THREE.Side;
  sheen?: string;
  vertex?: boolean;
} & Partial<SurfaceDetail>;
const cache = new Map<string, Surface>();
export function mat(color: string, o: MatOpts = {}): Surface {
  const key = color + JSON.stringify({ ...o, map: o.map?.uuid, bump: o.bump?.uuid });
  let m = cache.get(key);
  if (!m) {
    const { grain, mottle, tint, relief, stretch, soft, thin } = o;
    const detail = Object.fromEntries(
      Object.entries({ grain, mottle, tint, relief, stretch, soft, thin }).filter(([, v]) => v !== undefined),
    );
    m = new Surface(
      {
        color,
        roughness: o.rough ?? 0.62,
        metalness: o.metal ?? 0,
        clearcoat: o.coat ?? 0,
        clearcoatRoughness: 0.18,
        side: o.side ?? THREE.FrontSide,
        transparent: (o.opacity ?? 1) < 1,
        opacity: o.opacity ?? 1,
        vertexColors: o.vertex ?? false,
        ...(o.map && { map: o.map }),
        ...(o.bump && { bumpMap: o.bump, bumpScale: o.bumpScale ?? 1 }),
        ...(o.glow && { emissive: new THREE.Color(o.glow), emissiveIntensity: o.glowPower ?? 1 }),
        ...(o.sheen && { sheen: 1, sheenRoughness: 0.5, sheenColor: new THREE.Color(o.sheen) }),
      },
      detail,
    );
    if ((o.opacity ?? 1) < 1) m.depthWrite = false;
    cache.set(key, m);
  }
  return m;
}
/** Sculpted food: colour comes from the vertices, fine detail from the shader. */
export const flesh = (o: MatOpts = {}) =>
  mat('#ffffff', { vertex: true, rough: 0.5, soft: 0.6, grain: 26, relief: 0.012, mottle: 0.3, tint: '#e8d8cc', ...o });
export const glaze = (c: string, o: MatOpts = {}) => mat(c, { rough: 0.3, coat: 0.9, ...o });
export const wet = (c: string, o: MatOpts = {}) => mat(c, { rough: 0.42, coat: 0.55, ...o });
export const metal = (c = '#cfd4d8', rough = 0.28) => mat(c, { metal: 0.92, rough });
export const glass = (c = '#cfe3e6', opacity = 0.12) =>
  mat(c, { rough: 0.04, coat: 1, opacity, side: THREE.DoubleSide });

// ---- Patterns painted on a canvas ----
const texCache = new Map<string, THREE.CanvasTexture>();
export function tex(
  key: string,
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D, w: number, h: number, r: () => number) => void,
  repeat?: [number, number],
  srgb = true,
): THREE.CanvasTexture {
  let t = texCache.get(key);
  if (!t) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d')!, w, h, rng(hash(key)));
    t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (repeat) t.repeat.set(...repeat);
    texCache.set(key, t);
  }
  return t;
}
export const speckle = (key: string, base: string, dots: [string, number, number][], size = 256) =>
  tex(`sp-${key}`, size, size, (g, w, h, r) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (const [c, n, s] of dots) {
      g.fillStyle = c;
      for (let i = 0; i < n; i++) {
        g.globalAlpha = 0.35 + r() * 0.65;
        g.beginPath();
        g.ellipse(r() * w, r() * h, s * (0.4 + r()), s * (0.4 + r()), r() * 3, 0, TAU);
        g.fill();
      }
    }
    g.globalAlpha = 1;
  });
export const noiseBump = () =>
  tex(
    'noise',
    256,
    256,
    (g, w, h, r) => {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) {
        const v = Math.floor(r() * 255);
        g.fillStyle = `rgba(${v},${v},${v},.22)`;
        g.beginPath();
        g.arc(r() * w, r() * h, 1 + r() * 7, 0, TAU);
        g.fill();
      }
    },
    undefined,
    false,
  );
export const wood = (key: string, base: string, dark: string, repeat: [number, number] = [1, 1]) =>
  tex(
    `wood-${key}`,
    512,
    512,
    (g, w, h, r) => {
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      const planks = 4,
        ph = h / planks;
      for (let p = 0; p < planks; p++) {
        g.fillStyle = dark;
        g.globalAlpha = 0.05 + r() * 0.12;
        g.fillRect(0, p * ph, w, ph);
        for (let i = 0; i < 26; i++) {
          g.globalAlpha = 0.06 + r() * 0.14;
          g.strokeStyle = dark;
          g.lineWidth = 0.6 + r() * 2.2;
          g.beginPath();
          const y = p * ph + r() * ph,
            a = 2 + r() * 7,
            f = 1 + Math.floor(r() * 3),
            o = r() * 6;
          for (let x = 0; x <= w; x += 16)
            g.lineTo(x, Math.min((p + 1) * ph - 2, Math.max(p * ph + 2, y + Math.sin((x / w) * TAU * f + o) * a)));
          g.stroke();
        }
        g.globalAlpha = 0.45;
        g.fillStyle = dark;
        g.fillRect(0, p * ph, w, 2.4);
      }
      g.globalAlpha = 1;
    },
    repeat,
  );
/** Encaustic cement tile: an eight-petal flower in a square. */
export const cementTile = (a: string, b: string, c: string, repeat: [number, number]) =>
  tex(
    `tile-${a}${b}${c}${repeat.join()}`,
    512,
    512,
    (g, w) => {
      const s = w / 2;
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++) {
          g.save();
          g.translate(i * s + s / 2, j * s + s / 2);
          g.fillStyle = a;
          g.fillRect(-s / 2, -s / 2, s, s);
          g.fillStyle = b;
          for (let k = 0; k < 4; k++) {
            g.save();
            g.rotate((k * Math.PI) / 2);
            g.beginPath();
            g.moveTo(-s / 2, -s / 2);
            g.arc(-s / 2, -s / 2, s * 0.3, 0, Math.PI / 2);
            g.fill();
            g.restore();
          }
          for (let k = 0; k < 8; k++) {
            g.save();
            g.rotate((k * TAU) / 8);
            g.fillStyle = k % 2 ? b : c;
            g.beginPath();
            g.moveTo(0, 0);
            g.quadraticCurveTo(s * 0.11, -s * 0.17, 0, -s * (k % 2 ? 0.28 : 0.36));
            g.quadraticCurveTo(-s * 0.11, -s * 0.17, 0, 0);
            g.fill();
            g.restore();
          }
          g.fillStyle = a;
          g.beginPath();
          g.arc(0, 0, s * 0.06, 0, TAU);
          g.fill();
          g.strokeStyle = 'rgba(40,60,60,.28)';
          g.lineWidth = 3;
          g.strokeRect(-s / 2, -s / 2, s, s);
          g.restore();
        }
    },
    repeat,
  );
/** Label for bottles and cans. */
export const label = (text: string, bg: string, ink: string, accent = ink, aspect = 3) =>
  tex(`lb-${text}${bg}${aspect}`, 1024, Math.round(1024 / aspect), (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = accent;
    g.fillRect(0, 0, w, h * 0.09);
    g.fillRect(0, h * 0.91, w, h * 0.09);
    g.fillStyle = ink;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const lines = text.split('\n');
    let size = (h * 0.72) / lines.length;
    g.font = `${size}px "Dela Gothic One", sans-serif`;
    const widest = Math.max(...lines.map((t) => g.measureText(t).width));
    size *= Math.min(1, (w * 0.31) / widest);
    g.font = `${size}px "Dela Gothic One", sans-serif`;
    for (const cx of [w * 0.25, w * 0.75])
      lines.forEach((t, i) => g.fillText(t, cx, h * 0.515 + (i - (lines.length - 1) / 2) * size * 1.12));
  });

// ---- Solids ----
export function mesh(
  geo: THREE.BufferGeometry,
  m: THREE.Material,
  p?: THREE.Vector3 | [number, number, number],
  s?: number | [number, number, number],
  r?: [number, number, number],
): THREE.Mesh {
  const o = new THREE.Mesh(geo, m);
  if (Array.isArray(p)) o.position.set(...p);
  else if (p) o.position.copy(p);
  if (typeof s === 'number') o.scale.setScalar(s);
  else if (s) o.scale.set(...s);
  if (r) o.rotation.set(...r);
  o.castShadow = o.receiveShadow = true;
  return o;
}
export const group = (...c: THREE.Object3D[]) => {
  const g = new THREE.Group();
  if (c.length) g.add(...c);
  return g;
};
export const at = <T extends THREE.Object3D>(o: T, x = 0, y = 0, z = 0, ry = 0): T => {
  o.position.set(x, y, z);
  o.rotation.y = ry;
  return o;
};

const geoCache = new Map<string, THREE.BufferGeometry>();
export const geo = <T extends THREE.BufferGeometry>(key: string, f: () => T): T => {
  let g = geoCache.get(key);
  if (!g) {
    g = f();
    geoCache.set(key, g);
  }
  return g as T;
};
export const sphere = (seg = 28) => geo(`sph${seg}`, () => new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7)));
export const cyl = (a: number, b: number, h: number, seg = 32, open = false) =>
  geo(`cy${[a, b, h, seg, open].join()}`, () => new THREE.CylinderGeometry(a, b, h, seg, 1, open));
export const box = (x: number, y: number, z: number, r = 0.06, seg = 4) =>
  geo(
    `bx${[x, y, z, r, seg].join()}`,
    () => new RoundedBoxGeometry(x, y, z, seg, Math.min(r, x / 2.01, y / 2.01, z / 2.01)),
  );
export const torus = (R: number, r: number, arc = TAU) =>
  geo(`to${[R, r, arc].join()}`, () => new THREE.TorusGeometry(R, r, 14, 56, arc));
export const lathe = (key: string, pts: [number, number][], seg = 64) =>
  geo(
    `la-${key}`,
    () =>
      new THREE.LatheGeometry(
        new THREE.CatmullRomCurve3(
          pts.map(([x, y]) => V(x, y, 0)),
          false,
          'centripetal',
        )
          .getPoints(pts.length * 7)
          .map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)),
        seg,
      ),
  );
export const latheSharp = (key: string, pts: [number, number][], seg = 64) =>
  geo(
    `ls-${key}`,
    () =>
      new THREE.LatheGeometry(
        pts.map(([x, y]) => new THREE.Vector2(x, y)),
        seg,
      ),
  );
export const tube = (key: string, pts: [number, number, number][], r: number, seg = 40, closed = false) =>
  geo(
    `tu-${key}${r}`,
    () =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(
          pts.map((p) => V(...p)),
          closed,
        ),
        seg,
        r,
        8,
        closed,
      ),
  );
/** A naturally uneven round solid: a root, a piece of meat, a ball of dough. */
export const blob = (key: string, amp = 0.12, freq = 2.2, detail = 10): THREE.BufferGeometry =>
  geo(`bl-${key}${amp}${freq}`, () => {
    const g = new THREE.IcosahedronGeometry(1, detail),
      p = g.attributes.position as THREE.BufferAttribute,
      v = V(),
      r = rng(hash(key)),
      o = [r() * 9, r() * 9, r() * 9];
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const n =
        Math.sin(v.x * freq + o[0]!) * Math.cos(v.y * freq * 1.1 + o[1]!) + Math.sin(v.z * freq * 1.3 + o[2]!) * 0.7;
      v.multiplyScalar(1 + n * amp);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    return smooth(g);
  });
/** A heap of grains: a low mound with a bumpy surface. */
export const mound = (key: string, rough = 0.03) =>
  geo(`mo-${key}${rough}`, () => {
    const g = new THREE.SphereGeometry(1, 48, 20, 0, TAU, 0, Math.PI / 2),
      p = g.attributes.position as THREE.BufferAttribute,
      r = rng(hash(key));
    for (let i = 0; i < p.count; i++) {
      const k = 1 + (r() - 0.5) * rough * 2;
      p.setXYZ(i, p.getX(i) * k, Math.max(0, p.getY(i)) * k * 0.52, p.getZ(i) * k);
    }
    g.computeVertexNormals();
    return g;
  });
/** A flat sheet with any outline, slightly curved: leaf, slice of meat, pastry. */
export const slab = (key: string, outline: [number, number][], thick = 0.05, bevel = 0.02): THREE.BufferGeometry =>
  geo(`sl-${key}${thick}`, () => {
    const s = new THREE.Shape();
    const c = new THREE.SplineCurve(outline.map(([x, y]) => new THREE.Vector2(x, y)));
    const pts = c.getPoints(outline.length * 6);
    s.setFromPoints(pts);
    const g = new THREE.ExtrudeGeometry(s, {
      depth: thick,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 10,
    });
    g.rotateX(-Math.PI / 2);
    g.computeBoundingBox();
    const b = g.boundingBox!,
      uv = g.attributes.uv as THREE.BufferAttribute,
      p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++)
      uv.setXY(i, (p.getX(i) - b.min.x) / (b.max.x - b.min.x), (p.getZ(i) - b.min.z) / (b.max.z - b.min.z));
    return smooth(g);
  });
/** Weld duplicate vertices so curved surfaces shade smoothly. */
export const smooth = (g: THREE.BufferGeometry) => {
  g.deleteAttribute('normal');
  const m = mergeVertices(g, 1e-4);
  m.computeVertexNormals();
  return m;
};
export function bend(g: THREE.BufferGeometry, key: string, f: (v: THREE.Vector3) => void): THREE.BufferGeometry {
  return geo(`be-${key}`, () => {
    const c = g.clone(),
      p = c.attributes.position as THREE.BufferAttribute,
      v = V();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      f(v);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    c.computeVertexNormals();
    return c;
  });
}
export type Place = (i: number, o: THREE.Object3D, r: () => number) => void;
/** Scatter many copies of one solid. */
export function scatter(
  g: THREE.BufferGeometry,
  m: THREE.Material,
  n: number,
  place: Place,
  seed = 1,
): THREE.InstancedMesh {
  const im = new THREE.InstancedMesh(g, m, n),
    o = new THREE.Object3D(),
    r = rng(seed);
  for (let i = 0; i < n; i++) {
    o.position.set(0, 0, 0);
    o.rotation.set(0, 0, 0);
    o.scale.setScalar(1);
    place(i, o, r);
    o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
  }
  im.castShadow = im.receiveShadow = true;
  return im;
}

// ---- Liquids ----
export interface Liquid extends THREE.Mesh {
  material: THREE.MeshPhysicalMaterial;
  userData: { u: { uTime: { value: number }; uBoil: { value: number } } };
}
export const clock = { value: 0 };
export function liquid(color: string, radius: number, opts: { opacity?: number; rough?: number } = {}): Liquid {
  const m = new THREE.MeshPhysicalMaterial({
    color,
    roughness: opts.rough ?? 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    transparent: opts.opacity !== undefined,
    opacity: opts.opacity ?? 1,
  });
  const u = { uTime: clock, uBoil: { value: 0.12 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPos = position.xz;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
      varying vec2 vPos; uniform float uTime; uniform float uBoil;
      float hh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      vec2 waves(vec2 p){ float t = uTime; vec2 g = vec2(0.);
        g += vec2(cos(p.x*7.+t*1.6), 0.)*.5; g += vec2(0., cos(p.y*8.-t*1.3))*.5; vec2 d = vec2(.7,.7); g += d*cos(dot(p,d)*13.+t*2.4)*.45;
        // bubbles: rings that grow and burst, each cell on its own beat
        for(int i=0;i<2;i++){ float s = 5. + float(i)*4.; vec2 c = floor(p*s); vec2 f = fract(p*s)-.5; float k = hh(c+float(i)*7.); float life = fract(t*(.5+k*.9)+k*9.);
          vec2 o = f - (vec2(hh(c+1.7),hh(c+4.1))-.5)*.5; float r = length(o); float R = .36*life; float ring = smoothstep(.1,.0,abs(r-R))*(1.-life)*step(1.-uBoil, hh(c+9.3)+.05);
          g += normalize(o+1e-4)*ring*9.*uBoil; }
        return g; }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        { vec2 w = waves(vPos)*(.035+.16*uBoil); normal = normalize(normal + (viewMatrix*vec4(w.x,0.,w.y,0.)).xyz); }`,
      );
  };
  const o = mesh(
    geo(`liq${radius}`, () => {
      const g = new THREE.CircleGeometry(radius, 56);
      g.rotateX(-Math.PI / 2);
      return g;
    }),
    m,
  ) as unknown as Liquid;
  o.castShadow = false;
  o.userData.u = u;
  return o;
}

/** Multiplies whatever lies behind it, the way broth or stained glass filters light. */
export const stain = (c: string): THREE.MeshBasicMaterial => {
  const m = new THREE.MeshBasicMaterial({
    color: c,
    blending: THREE.MultiplyBlending,
    premultipliedAlpha: true,
    transparent: true,
    depthWrite: false,
  });
  m.toneMapped = false;
  return m;
};

/** Free the geometry in a group, except shared solids and materials. */
export function drop(o: THREE.Object3D | null) {
  o?.removeFromParent();
  o?.traverse((m) => {
    if (m instanceof THREE.InstancedMesh) m.dispose();
    const own = (m as THREE.Mesh).userData?.own as THREE.Material[] | undefined;
    own?.forEach((x) => x.dispose());
  });
}
