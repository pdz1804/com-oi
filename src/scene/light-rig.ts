/**
 * Kitchen light used for reflections: a bright window, a warm ceiling lamp, a dim room behind the cook.
 * Rendered once into an environment map, so shiny things reflect a room instead of a grey void.
 */
import * as THREE from 'three';

const panel = (w: number, h: number, colour: string, power: number, p: [number, number, number]): THREE.Mesh => {
  const m = new THREE.MeshBasicMaterial({
    color: new THREE.Color(colour).multiplyScalar(power),
    side: THREE.DoubleSide,
  });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  o.position.set(...p);
  o.lookAt(0, 0, 0);
  return o;
};

function room(): THREE.Scene {
  const s = new THREE.Scene();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(30, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader:
        'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      // ceiling → wall → counter, with the wall on the window side a little brighter
      fragmentShader: `varying vec3 vP; void main(){ vec3 d = normalize(vP);
        vec3 c = mix(vec3(.50,.47,.42), vec3(.86,.88,.86), smoothstep(-.1,.75,d.y));
        c = mix(vec3(.66,.57,.45), c, smoothstep(-.35,.1,d.y)); // the pale counter throws light back up
        c *= .72 + .42 * smoothstep(-.6,.9,d.x * .7 - d.z * .5);
        c *= 1. - .5 * smoothstep(.45, 1., d.z) * smoothstep(-.3, .2, d.y); // the cook stands here: gives glass its edges
        gl_FragColor = vec4(c, 1.); }`,
    }),
  );
  s.add(dome);
  // window in four panes, so highlights on bottles and bowls read as a window
  for (const x of [-1, 1])
    for (const y of [-1, 1]) s.add(panel(3.6, 3.6, '#fff4dc', 9, [9 + x * 1.6, 9.5 + y * 2, -8 + x * 1.9]));
  s.add(panel(9, 3, '#ffe2b4', 3.2, [-5, 12, 4])); // lamp
  s.add(panel(5, 7, '#cfe8f2', 1.6, [-13, 4, 2])); // cool bounce from the doorway
  return s;
}

/** Strength that matches the direct sun used across the game. */
export const ROOM_LIGHT = 0.62;

export function kitchenLight(r: THREE.WebGLRenderer): THREE.Texture {
  const g = new THREE.PMREMGenerator(r);
  const scene = room();
  const map = g.fromScene(scene, 0.015).texture;
  scene.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      const { geometry, material } = o as THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
      geometry.dispose();
      material.dispose();
    }
  });
  g.dispose();
  return map;
}
