import * as THREE from 'three';
import { box, mesh } from '../../packages/room-runtime/helpers';
import { wallMatrix, type WallDef } from '../../packages/room-runtime/walls';

type Point = [number, number];
const blue = new THREE.MeshLambertMaterial({ color: '#032457' });
const black = new THREE.MeshLambertMaterial({ color: '#090b10' });
const polygon: Point[] = [
  [-0.325, -0.135], [-0.325, 0.135], [0, 0.285],
  [0.325, 0.135], [0.325, -0.135], [0, -0.285],
];

function shape(points: Point[]) {
  const path = new THREE.Shape();
  points.forEach(([x, y], index) => index ? path.lineTo(x, y) : path.moveTo(x, y));
  path.closePath();
  return path;
}

function clip(points: Point[], a: number, b: number, c: number): Point[] {
  const result: Point[] = [];
  for (let i = 0; i < points.length; i++) {
    const p = points[i], q = points[(i + 1) % points.length];
    const fp = a * p[0] + b * p[1] + c;
    const fq = a * q[0] + b * q[1] + c;
    if (fp >= 0) result.push(p);
    if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) {
      const t = fp / (fp - fq);
      result.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
    }
  }
  return result;
}

function tile(color: THREE.Material, name: string, flatTopHalfHeight?: number) {
  const group = new THREE.Group();
  group.name = name;
  // Rotate the actual pad profile to put flat edges at the top and bottom,
  // then trim it to the soffit. Preserve its original width and relief scale.
  const fit = (points: Point[]): Point[] => {
    if (flatTopHalfHeight === undefined) return points;
    const turned = points.map(([x, y]): Point => [-y, x]);
    return clip(clip(turned, 0, -1, flatTopHalfHeight), 0, 1, flatTopHalfHeight);
  };
  const base = new THREE.ExtrudeGeometry(shape(fit(polygon)), {
    depth: 0.038, bevelEnabled: true, bevelSegments: 2,
    bevelSize: 0.004, bevelThickness: 0.003,
  });
  group.add(mesh(base, color, 'hexagonal-foam-body'));
  // Raised foam bands meet at the center to form the photographed nested chevrons.
  for (const centerY of [0.12, 0.025, -0.07, -0.165]) {
    for (const side of [-1, 1]) {
      let band = clip(polygon, side, 0, 0);
      // y - centerY - slope * |x| lies inside this narrow raised stripe.
      band = clip(band, -0.82 * side, 1, -centerY + 0.025);
      band = clip(band, 0.82 * side, -1, centerY + 0.025);
      band = fit(band);
      if (band.length < 3) continue;
      const ridge = new THREE.ExtrudeGeometry(shape(band), {
        depth: 0.011, bevelEnabled: true, bevelSegments: 2,
        bevelSize: 0.003, bevelThickness: 0.002,
      });
      const raised = mesh(ridge, color, 'chevron-ridge');
      raised.position.z = 0.044;
      group.add(raised);
    }
  }
  return group;
}

export function addAcousticPanels(wall: { def: WallDef; group: THREE.Object3D }) {
  const panels = new THREE.Group();
  panels.name = 'blue-and-black-hexagonal-acoustic-panels';
  panels.applyMatrix4(wallMatrix(wall.def));
  wall.group.add(panels);
  const upper = [0.9, 1.34, 1.78, 2.22];
  const lower = [1.12, 1.56, 2.0];
  upper.forEach((u, index) => {
    const unit = tile(index === 0 ? black : blue, `upper-foam-${index + 1}`);
    unit.scale.setScalar(0.70);
    unit.position.set(u, 2.00, 0.055);
    panels.add(unit);
  });
  lower.forEach((u, index) => {
    const unit = tile(index === 2 ? black : blue, `lower-foam-${index + 1}`);
    unit.scale.set(0.70, index === 2 ? 0.86 : 0.70, 0.70);
    unit.position.set(u, index === 2 ? 1.68 : 1.71, 0.055);
    panels.add(unit);
  });
}

// Five pads at their original modeled width fit across the closet soffit.
// Their top and bottom are cut flat to fill its measured height.
export function addClosetAcousticPanels(parent: THREE.Object3D, width: number, openingTop: number, wallTop: number) {
  const panels = new THREE.Group();
  panels.name = 'blue-and-black-hexagonal-pads-above-closet';
  const scale = 0.70;
  const count = 5;
  const pitch = width / count;
  const halfHeight = (wallTop - openingTop - 0.008) / (2 * scale);
  for (let index = 0; index < count; index++) {
    const color = index === 0 || index === count - 1 ? black : blue;
    const unit = tile(color, `closet-foam-${index + 1}`, halfHeight);
    unit.scale.setScalar(scale);
    unit.position.set(pitch * (index + 0.5), (openingTop + wallTop) / 2, 0.70);
    panels.add(unit);
  }
  parent.add(panels);
}

/** Proposed finish, estimated from the supplied slatted-wall reference photo.
 * Costco confirms the Walnut finish; color, pitch and seams remain visual approximations.
 */
export function addSlattedDeskWall(wall: { def: WallDef; group: THREE.Object3D }) {
  const panels = new THREE.Group();
  panels.name = 'proposed-floor-to-ceiling-dark-walnut-slats';
  panels.applyMatrix4(wallMatrix(wall.def));
  wall.group.add(panels);
  const height = wall.def.height ?? 2.4384;
  const width = wall.def.length;
  const felt = new THREE.MeshStandardMaterial({ color: '#121212', roughness: 1 });
  // Just proud of the existing trim so the proposal reads as a continuous wall.
  panels.add(box([width, height, .009], [width / 2, height / 2, .032], felt));
  const canvas = document.createElement('canvas');
  canvas.width = 128; canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#847061'; ctx.fillRect(0, 0, 128, 512);
  for (let i = 0; i < 65; i++) {
    ctx.strokeStyle = i % 3 ? 'rgba(35,22,16,.18)' : 'rgba(205,179,150,.16)';
    ctx.lineWidth = .5 + i % 3 * .35;
    ctx.beginPath();
    for (let y = 0; y <= 512; y += 8) {
      const x = (i * 37) % 128 + Math.sin(y * .016 + i) * 1.8;
      if (!y) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const grain = new THREE.CanvasTexture(canvas);
  grain.colorSpace = THREE.SRGBColorSpace;
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.repeat.set(1 / .032, 1 / .65);
  grain.anisotropy = 8;
  const finishes = ['#867366', '#756457', '#99816d', '#806c5d', '#8d7969'].map(color =>
    new THREE.MeshStandardMaterial({ color, map: grain, roughness: .78 }));
  const pitch = .040, slatWidth = .027;
  const rows = 5, seam = .006;
  for (let x = .009, column = 0; x < width; x += pitch, column++) {
    const actualWidth = Math.min(slatWidth, width - x);
    for (let row = 0; row < rows; row++) {
      const h = height / rows - (row < rows - 1 ? seam : 0);
      panels.add(box([actualWidth, h, .016],
        [x + actualWidth / 2, row * height / rows + h / 2, .0445],
        finishes[(column * 7 + row) % finishes.length]));
    }
  }
}
