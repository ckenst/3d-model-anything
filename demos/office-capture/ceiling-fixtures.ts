import * as THREE from 'three';
import { mesh } from '../../packages/room-runtime/helpers';

// The four positions also locate the room's existing ceiling lights.
export const recessedLightPositions: [number, number][] = [
  [-0.85, -0.90], [0.85, -0.90], [-0.85, 0.85], [0.85, 0.85],
];

function recessedLight(height: number, x: number, z: number) {
  const fixture = new THREE.Group();
  fixture.name = 'white-recessed-light';
  fixture.position.set(x, height, z);

  const shadow = new THREE.MeshStandardMaterial({ color: '#87877f', roughness: 1 });
  const trim = new THREE.MeshStandardMaterial({ color: '#f7f6f0', roughness: 0.55 });
  const diffuser = new THREE.MeshBasicMaterial({ color: '#fff5e6', toneMapped: false });
  const aperture = mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.003, 32), shadow);
  aperture.position.y = -0.003;
  fixture.add(aperture);
  const ring = mesh(new THREE.TorusGeometry(0.097, 0.010, 8, 32), trim);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.009;
  fixture.add(ring);
  const lens = mesh(new THREE.CylinderGeometry(0.081, 0.081, 0.002, 32), diffuser);
  lens.position.y = -0.012;
  lens.castShadow = false;
  fixture.add(lens);
  return fixture;
}

function fanBlade(material: THREE.Material) {
  const outline = new THREE.Shape();
  outline.moveTo(0.13, -0.045);
  outline.quadraticCurveTo(0.32, -0.09, 0.52, -0.105);
  outline.quadraticCurveTo(0.72, -0.108, 0.75, -0.052);
  outline.quadraticCurveTo(0.77, 0.035, 0.70, 0.075);
  outline.quadraticCurveTo(0.49, 0.105, 0.30, 0.075);
  outline.quadraticCurveTo(0.18, 0.055, 0.13, 0.045);
  outline.closePath();
  const geometry = new THREE.ExtrudeGeometry(outline, {
    depth: 0.012, bevelEnabled: true, bevelThickness: 0.002,
    bevelSize: 0.003, bevelSegments: 2,
  });
  geometry.rotateX(Math.PI / 2);
  return mesh(geometry, material, 'white-fan-blade');
}

function ceilingFan(height: number) {
  const fan = new THREE.Group();
  fan.name = 'white-three-blade-ceiling-fan';
  fan.position.set(0.02, height, -0.06);
  const white = new THREE.MeshStandardMaterial({ color: '#f4f3ee', roughness: 0.54 });
  const lens = new THREE.MeshBasicMaterial({ color: '#fffaf1', toneMapped: false });

  const canopy = mesh(new THREE.CylinderGeometry(0.092, 0.075, 0.055, 24), white);
  canopy.position.y = -0.03;
  fan.add(canopy);
  const stem = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.095, 16), white);
  stem.position.y = -0.097;
  fan.add(stem);
  const motor = mesh(new THREE.CylinderGeometry(0.125, 0.14, 0.082, 32), white);
  motor.position.y = -0.16;
  fan.add(motor);

  for (let i = 0; i < 3; i++) {
    const blade = fanBlade(white);
    blade.rotation.y = i * 2 * Math.PI / 3;
    blade.position.y = -0.155;
    fan.add(blade);
  }
  const light = mesh(new THREE.CylinderGeometry(0.153, 0.146, 0.035, 32), lens);
  light.name = 'ceiling-fan-light';
  light.position.y = -0.218;
  light.castShadow = false;
  fan.add(light);
  return fan;
}

export function addCeilingFixtures(ceiling: THREE.Group, height: number) {
  for (const [x, z] of recessedLightPositions) {
    ceiling.add(recessedLight(height, x, z));
  }
  ceiling.add(ceilingFan(height));
}
