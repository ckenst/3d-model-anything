import * as THREE from 'three';
import { box } from '../../packages/room-runtime/helpers';

const white = new THREE.MeshStandardMaterial({ color: '#f4f3ef', roughness: 0.76 });
const panel = new THREE.MeshStandardMaterial({ color: '#eeede8', roughness: 0.81 });
const paleWood = new THREE.MeshStandardMaterial({ color: '#d4b999', roughness: 0.85 });
const dark = new THREE.MeshStandardMaterial({ color: '#161b1c', roughness: 0.75 });
const metal = new THREE.MeshStandardMaterial({ color: '#a4a7a4', metalness: 0.7, roughness: 0.35 });

function croppedPhoto(photo: THREE.Texture, crop: [number, number, number, number], width: number, height: number) {
  const [left, top, right, bottom] = crop;
  const source = photo.image as HTMLImageElement;
  const geometry = new THREE.PlaneGeometry(width, height);
  const uv = geometry.getAttribute('uv');
  uv.setXY(0, left / source.width, 1 - bottom / source.height);
  uv.setXY(1, right / source.width, 1 - bottom / source.height);
  uv.setXY(2, left / source.width, 1 - top / source.height);
  uv.setXY(3, right / source.width, 1 - top / source.height);
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: photo, side: THREE.DoubleSide, toneMapped: false }));
}

export function addLowerCabinet(parent: THREE.Group, width: number, height: number, depth: number,
  leftPhoto: THREE.Texture, rightPhoto: THREE.Texture) {
  const bayWidth = width / 2;
  const front = depth / 2;
  const shelfLevels = [height * 0.35, height * 0.68];
  parent.add(box([width, height, 0.016], [0, height / 2, -front], white));
  for (const x of [-width / 2 + 0.012, 0, width / 2 - 0.012]) {
    parent.add(box([0.024, height, depth], [x, height / 2, 0], white));
  }
  for (const y of [0.012, height - 0.012]) {
    parent.add(box([width, 0.024, depth], [0, y, 0], white));
  }
  for (const y of shelfLevels) for (const x of [-bayWidth / 2, bayWidth / 2]) {
    parent.add(box([bayWidth - 0.025, 0.018, depth - 0.03], [x, y, 0], paleWood));
  }

  // The three photographed rows sit on shallow solids, with actual shelf
  // boards and doors in front. These crops retain the identifiable contents.
  const bays = [
    { x: -bayWidth / 2, photo: leftPhoto, rows: [
      [314, 309, 923, 467], [314, 493, 923, 629], [314, 647, 923, 826],
    ] },
    { x: bayWidth / 2, photo: rightPhoto, rows: [
      [280, 286, 1000, 416], [280, 430, 1000, 602], [280, 628, 1000, 833],
    ] },
  ] as const;
  const edges = [0.027, ...shelfLevels, height - 0.027];
  for (const bay of bays) for (let row = 0; row < 3; row++) {
    const bottom = edges[row] + (row ? 0.018 : 0);
    const top = edges[row + 1] - (row < 2 ? 0.018 : 0);
    const face = croppedPhoto(bay.photo, [...bay.rows[2 - row]] as [number, number, number, number],
      bayWidth - 0.052, top - bottom);
    face.name = `${bay.x < 0 ? 'left' : 'right'}-cabinet-photo-row-${row + 1}`;
    face.position.set(bay.x, (top + bottom) / 2, front - 0.065);
    parent.add(face);
    parent.add(box([bayWidth - 0.052, top - bottom, 0.13], [bay.x, (top + bottom) / 2, front - 0.13],
      bay.x < 0 ? paleWood : dark));
  }

  // Keep the four doors closed by default; their pivots can still be used
  // later if the viewer adds an interaction to inspect the interiors.
  const doorWidth = bayWidth / 2 - 0.008;
  for (let bay = 0; bay < 2; bay++) for (const side of [-1, 1]) {
    const bayCenter = (bay - 0.5) * bayWidth;
    const hingeX = bayCenter + side * (bayWidth / 2 - 0.012);
    const pivot = new THREE.Group();
    pivot.name = `${bay ? 'right' : 'left'}-cabinet-${side < 0 ? 'left' : 'right'}-door-closed`;
    pivot.position.set(hingeX, height / 2, front + 0.018);
    pivot.rotation.y = 0;
    parent.add(pivot);
    const doorX = -side * doorWidth / 2;
    pivot.add(box([doorWidth, height - 0.043, 0.023], [doorX, 0, 0], white));
    pivot.add(box([doorWidth * 0.78, height * 0.76, 0.003], [doorX, 0, 0.013], panel));
    for (const y of [-height * 0.32, height * 0.32]) {
      pivot.add(box([0.018, 0.038, 0.008], [0, y, -0.018], metal));
    }
  }
}
