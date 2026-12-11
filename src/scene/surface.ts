/**
 * The one lit material of the game. It is a physical material plus three things real food has and plastic does not:
 * fine mottling and relief computed from object-space noise, and light that bleeds through soft or thin parts.
 *
 * Keeping a single class matters for speed: every ingredient shares the same few GPU programs, so nothing has to be
 * compiled in the middle of cooking.
 */
import * as THREE from 'three';

export interface SurfaceDetail {
  /** Noise cells per unit. 0 turns fine detail off. */
  grain: number;
  /** How strongly `tint` is mixed in by the noise, 0..1. */
  mottle: number;
  /** Colour multiplied in where the noise is high. */
  tint: string;
  /** Height of the fine relief. */
  relief: number;
  /** Stretch of the noise along x, y, z: fibres, grain, streaks. */
  stretch: [number, number, number];
  /** Light scattered inside soft things: meat, fruit, dough. 0..1. */
  soft: number;
  /** Light passing through thin things: leaves, noodles. 0..1. */
  thin: number;
}

const DEFAULT: SurfaceDetail = {
  grain: 0,
  mottle: 0,
  tint: '#ffffff',
  relief: 0,
  stretch: [1, 1, 1],
  soft: 0,
  thin: 0,
};

const VERTEX_HEAD = /* glsl */ `#include <common>
varying vec3 vSpot;`;
const VERTEX_BODY = /* glsl */ `#include <begin_vertex>
vSpot = position;
#ifdef USE_INSTANCING
  vSpot += instanceMatrix[3].xyz * 7.0 + float(gl_InstanceID) * 0.37; // every copy gets its own pattern
#endif`;

const FRAGMENT_HEAD = /* glsl */ `#include <common>
varying vec3 vSpot;
uniform vec4 uDetail; // grain, mottle, relief, soft
uniform vec3 uTint;
uniform vec3 uStretch;
uniform float uThin;
float spotHash(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float spotNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(spotHash(i), spotHash(i + vec3(1,0,0)), f.x), mix(spotHash(i + vec3(0,1,0)), spotHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(spotHash(i + vec3(0,0,1)), spotHash(i + vec3(1,0,1)), f.x), mix(spotHash(i + vec3(0,1,1)), spotHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float spotHeight = 0.;`;

const FRAGMENT_COLOUR = /* glsl */ `#include <color_fragment>
if (uDetail.x > 0.) {
  vec3 q = vSpot * uStretch * uDetail.x;
  float broad = spotNoise(q * .31), fine = spotNoise(q);
  spotHeight = fine * .65 + broad * .35;
  float m = smoothstep(.35, .8, broad * .55 + fine * .45);
  diffuseColor.rgb *= mix(vec3(1.), uTint, m * uDetail.y);
}`;

const FRAGMENT_ROUGH = /* glsl */ `#include <roughnessmap_fragment>
if (uDetail.x > 0.) roughnessFactor = clamp(roughnessFactor + (spotHeight - .5) * .28, .05, 1.);`;

const FRAGMENT_NORMAL = /* glsl */ `#include <normal_fragment_maps>
if (uDetail.z > 0.) {
  vec3 q = vSpot * uStretch * uDetail.x;
  float e = .22, h0 = spotNoise(q);
  vec3 slope = (vec3(spotNoise(q + vec3(e,0,0)), spotNoise(q + vec3(0,e,0)), spotNoise(q + vec3(0,0,e))) - h0) / e;
  // object-space slope → view space through the screen derivatives, so no tangent or UV is needed
  vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
  vec3 sx = dFdx(vSpot), sy = dFdy(vSpot);
  float gx = dot(slope, sx * uStretch), gy = dot(slope, sy * uStretch);
  vec3 r1 = cross(py, normal), r2 = cross(normal, px);
  float det = dot(px, r1) * (gl_FrontFacing ? 1. : -1.);
  vec3 g = sign(det) * (gx * r1 + gy * r2) * uDetail.z;
  normal = normalize(abs(det) * normal - g);
}`;

// Embers: the glow shows through cracks in the ash
const FRAGMENT_GLOW = /* glsl */ `#include <emissivemap_fragment>
if (uDetail.x > 0.) {
  float ember = smoothstep(.42, .7, spotHeight);
  totalEmissiveRadiance *= ember * 1.9;
  if (dot(emissive, vec3(1.)) > 0.) diffuseColor.rgb *= 1. - ember * .9;
}`;

// Glass is clear where you look through it and solid where it shines. Plain alpha would fade the shine too.
const FRAGMENT_OUT = /* glsl */ `if (opacity < 1.) {
  vec3 shine = totalSpecular;
  #ifdef USE_CLEARCOAT
    shine += (clearcoatSpecularDirect + clearcoatSpecularIndirect) * material.clearcoat;
  #endif
  float edge = pow(1. - min(1., abs(dot(normal, normalize(vViewPosition)))), 4.);
  diffuseColor.a = min(1., diffuseColor.a + dot(shine, vec3(.3)) * .9 + edge * .35);
}
#include <opaque_fragment>`;

const FRAGMENT_LIGHT = /* glsl */ `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{
  vec3 sun = directionalLights[0].direction, sunlight = directionalLights[0].color;
  float facing = dot(normal, sun);
  float wrap = max(0., (facing + .55) / 1.55) - max(0., facing);
  vec3 blood = pow(max(diffuseColor.rgb, vec3(.0001)), vec3(1.35)) * 1.15; // light comes out deeper in colour than it went in
  reflectedLight.directDiffuse += blood * sunlight * wrap * uDetail.w * .42;
  reflectedLight.directDiffuse += diffuseColor.rgb * sunlight * max(0., -facing) * uThin * .5;
}
#endif`;

export class Surface extends THREE.MeshPhysicalMaterial {
  detail: SurfaceDetail = { ...DEFAULT };
  private readonly u = {
    uDetail: { value: new THREE.Vector4() },
    uTint: { value: new THREE.Color('#ffffff') },
    uStretch: { value: new THREE.Vector3(1, 1, 1) },
    uThin: { value: 0 },
  };

  constructor(params: THREE.MeshPhysicalMaterialParameters = {}, detail: Partial<SurfaceDetail> = {}) {
    super(params);
    this.setDetail(detail);
  }

  setDetail(detail: Partial<SurfaceDetail>): this {
    const d = Object.assign(this.detail, detail);
    this.u.uDetail.value.set(d.grain, d.mottle, d.relief, d.soft);
    this.u.uTint.value.set(d.tint);
    this.u.uStretch.value.set(...d.stretch);
    this.u.uThin.value = d.thin;
    return this;
  }

  override copy(source: THREE.MeshPhysicalMaterial): this {
    super.copy(source);
    if (source instanceof Surface) this.setDetail(source.detail);
    return this;
  }

  override customProgramCacheKey(): string {
    return 'surface';
  }

  override onBeforeCompile(shader: THREE.WebGLProgramParametersWithUniforms): void {
    Object.assign(shader.uniforms, this.u);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', VERTEX_HEAD)
      .replace('#include <begin_vertex>', VERTEX_BODY);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', FRAGMENT_HEAD)
      .replace('#include <color_fragment>', FRAGMENT_COLOUR)
      .replace('#include <roughnessmap_fragment>', FRAGMENT_ROUGH)
      .replace('#include <normal_fragment_maps>', FRAGMENT_NORMAL)
      .replace('#include <emissivemap_fragment>', FRAGMENT_GLOW)
      .replace('#include <lights_fragment_end>', FRAGMENT_LIGHT)
      .replace('#include <opaque_fragment>', FRAGMENT_OUT);
  }
}
