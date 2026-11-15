import * as THREE from 'three';
import { box, mesh } from '../../packages/room-runtime/helpers';

const INCH = 0.0254;
const RUG_WIDTH = (5 * 12 + 11) * INCH;
const RUG_DEPTH = (3 * 12 + 11) * INCH;
const UNDER_DESK = 6 * INCH;

function weaveTexture(reference: THREE.Texture) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 684;
  const ctx = canvas.getContext('2d')!;
  // Rotate the clean woven area of the owner's product photo so the long
  // direction runs along the desk. The crop excludes the screenshot controls.
  ctx.translate(canvas.width, 0);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(reference.image as HTMLImageElement, 225, 225, 567, 800,
    0, 0, canvas.height, canvas.width);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  return texture;
}

export function addWovenRug(root: THREE.Group, reference: THREE.Texture) {
  const desk = root.getObjectByName('scan-object-table-3');
  if (!desk) return;

  // The long side runs along the desk. The back edge extends exactly 6 in
  // behind the desktop's front edge (local +Z = toward the room).
  const towardRoom = new THREE.Vector3(0, 0, 1).applyEuler(desk.rotation);
  const rug = new THREE.Group();
  rug.name = 'ikea-woven-rug-3ft11x5ft11';
  rug.position.copy(desk.position)
    .addScaledVector(towardRoom, 0.38 + RUG_DEPTH / 2 - UNDER_DESK);
  rug.rotation.y = desk.rotation.y;
  rug.userData.sizeMeters = [RUG_WIDTH, RUG_DEPTH];
  rug.userData.underDeskMeters = UNDER_DESK;
  root.add(rug);

  const edge = new THREE.MeshStandardMaterial({ color: '#a99f94', roughness: 1 });
  const backing = box([RUG_WIDTH, 0.008, RUG_DEPTH], [0, 0.004, 0], edge);
  backing.castShadow = false;
  rug.add(backing);

  const surface = mesh(
    new THREE.PlaneGeometry(RUG_WIDTH, RUG_DEPTH),
    new THREE.MeshStandardMaterial({ map: weaveTexture(reference), color: '#decfc0', roughness: 1, side: THREE.DoubleSide }),
    'warm-ivory-woven-surface',
  );
  surface.rotation.x = -Math.PI / 2;
  surface.position.y = 0.009;
  surface.castShadow = false;
  rug.add(surface);
}
