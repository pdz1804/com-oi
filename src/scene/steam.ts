/** Steam and smoke: soft points that rise, sway and fade. Colour slides toward grey when something is burning. */
import * as THREE from 'three';
import { V } from './kit.ts';

const WHITE = new THREE.Color('#ffffff');
const SMOKE = new THREE.Color('#4a4340');

export class Steam {
  readonly o: THREE.Points;
  private readonly n: number;
  private life: Float32Array;
  private seed: Float32Array;
  amount = 0;
  tone = 0;
  origin = V();
  spread = 0.7;
  constructor(n = 46) {
    this.n = n;
    this.life = new Float32Array(n).map(() => Math.random());
    this.seed = new Float32Array(n).map(() => Math.random());
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aL', new THREE.BufferAttribute(new Float32Array(n), 1));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uS: { value: 300 }, uA: { value: 0 }, uC: { value: WHITE.clone() } },
      vertexShader:
        'attribute float aL; varying float vL; uniform float uS; void main(){ vL=aL; vec4 q=modelViewMatrix*vec4(position,1.); gl_PointSize=uS*(.35+aL*1.1)/-q.z; gl_Position=projectionMatrix*q; }',
      fragmentShader:
        'varying float vL; uniform float uA; uniform vec3 uC; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.0,d)*sin(vL*3.14159)*uA; gl_FragColor=vec4(uC,a*a*1.6); }',
    });
    this.o = new THREE.Points(g, m);
    this.o.frustumCulled = false;
    this.o.renderOrder = 5;
  }
  tick(dt: number, rate = 1, h = 1) {
    const m = this.o.material as THREE.ShaderMaterial;
    m.uniforms.uA!.value +=
      ((this.amount > 0.02 ? 0.22 + this.amount * 0.34 : 0) - m.uniforms.uA!.value) * Math.min(1, dt * 3);
    m.uniforms.uS!.value = h * 0.95;
    (m.uniforms.uC!.value as THREE.Color).lerp(this.tone > 0.5 ? SMOKE : WHITE, Math.min(1, dt * 3));
    this.o.visible = m.uniforms.uA!.value > 0.01;
    if (!this.o.visible) return;
    const p = this.o.geometry.attributes.position as THREE.BufferAttribute,
      l = this.o.geometry.attributes.aL as THREE.BufferAttribute;
    for (let i = 0; i < this.n; i++) {
      let t = this.life[i]! + dt * (0.22 + this.seed[i]! * 0.22) * rate;
      if (t > 1) {
        t -= 1;
        this.seed[i] = Math.random();
      }
      this.life[i] = t;
      const a = this.seed[i]! * 40,
        d = Math.sqrt(this.seed[i]!) * this.spread;
      p.setXYZ(
        i,
        this.origin.x + Math.cos(a) * d + Math.sin(t * 5 + a) * 0.14 * t,
        this.origin.y + t * 1.9,
        this.origin.z + Math.sin(a) * d * 0.8,
      );
      l.setX(i, t);
    }
    p.needsUpdate = l.needsUpdate = true;
  }
}
