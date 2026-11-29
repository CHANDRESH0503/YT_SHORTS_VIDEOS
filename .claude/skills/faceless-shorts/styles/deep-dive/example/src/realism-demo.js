// Single-shot study enabled by ?demo=contact in the Deep Dive example.
import * as THREE from 'three';
import { camera, lightRig } from './core/engine.js';
import { dropAndRoll } from './core/contact-motion.js';
import { easeInOut } from './core/motion.js';

export const duration = 3.25;

function brassBall(radius) {
  const geometry = new THREE.SphereGeometry(radius, 96, 64);
  const vertices = geometry.attributes.position;
  const brass = new THREE.Color('#c08b40');
  const inlay = new THREE.Color('#26302b');
  const color = new THREE.Color();
  const values = new Float32Array(vertices.count * 3);
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i) / radius;
    const y = vertices.getY(i) / radius;
    const z = vertices.getZ(i) / radius;
    const line = Math.abs(0.62 * y + 0.78 * z);
    const stripe = 1 - THREE.MathUtils.smoothstep(line, 0.048, 0.085);
    const latheMarks = 0.96 + 0.04 * Math.cos(100 * (0.62 * y + 0.78 * z));
    color.copy(brass).lerp(inlay, stripe).multiplyScalar(latheMarks + 0.012 * x);
    color.toArray(values, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(values, 3));
  const ball = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    vertexColors: true, metalness: 0.82, roughness: 0.27,
  }));
  ball.rotation.y = -0.28;
  ball.castShadow = true;
  return ball;
}

export function buildShots(engine) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#17262b');
  scene.environment = engine.envMap;
  scene.environmentIntensity = 0.85;

  const radius = 0.126;
  const motion = dropAndRoll({ release: 0.50, height: 0.66, radius, speed: 0.76 });
  const spin = new THREE.Group();
  spin.add(brassBall(radius));
  scene.add(spin);

  const bench = new THREE.Mesh(new THREE.BoxGeometry(5, 0.14, 1.38),
    new THREE.MeshStandardMaterial({ color: '#234047', roughness: 0.64 }));
  bench.position.set(0, -0.07, -0.34);
  bench.receiveShadow = true;
  scene.add(bench);

  const brass = new THREE.MeshStandardMaterial({ color: '#be9861', metalness: 0.55, roughness: 0.42 });
  const rail = new THREE.Mesh(new THREE.BoxGeometry(5, 0.038, 0.028), brass);
  rail.position.set(0, -0.028, 0.355);
  scene.add(rail);
  const shortTick = new THREE.BoxGeometry(0.006, 0.001, 0.027);
  const longTick = new THREE.BoxGeometry(0.008, 0.001, 0.046);
  for (let i = -17; i <= 17; i++) {
    const tick = new THREE.Mesh(i % 5 === 0 ? longTick : shortTick, brass);
    tick.position.set(i * 0.105, 0.0005, 0.23);
    scene.add(tick);
  }
  lightRig(scene, {
    key: '#ffe5c2', keyI: 3.4, keyPos: [-1.4, 2.3, 0.7], target: [0.1, 0, 0],
    rimCol: '#c6e9ff', rimI: 1.6, hemiI: 0.65, shadowBox: 1.5,
  });

  const cam = camera(34);
  const subject = new THREE.Vector3();
  return {
    cues: motion.contacts.map((t, i) => ({ t, type: 'tock', gain: 0.32 * 0.42 ** i })),
    shots: [{
      id: 'S01', at: 0, note: 'brass sphere: drop, rebound, roll and rest',
      draw(localTime, _duration, time, blit) {
        const { x, y, angle } = motion.sample(localTime);
        spin.position.set(x - 0.59, y, 0);
        spin.rotation.z = angle;
        // Ease the camera along the bench on a separate path so the rebounds
        // remain legible against the fixed ruler marks.
        const dolly = easeInOut((localTime - 0.42) / 1.8);
        cam.position.set(-0.21 + 0.7 * dolly, 0.77 - 0.18 * dolly, 1.96 - 0.12 * dolly);
        cam.lookAt(-0.51 + 0.89 * dolly, 0.42 - 0.2 * dolly, 0);
        cam.updateMatrixWorld();
        subject.copy(spin.position).applyMatrix4(cam.matrixWorldInverse);
        engine.render(scene, cam, {
          focus: -subject.z, aperture: 0.002, maxblur: 0.004, bloom: 0,
          grain: 0, vignette: 0.22, warm: 0, t: time,
        });
        blit();
      },
    }],
  };
}
