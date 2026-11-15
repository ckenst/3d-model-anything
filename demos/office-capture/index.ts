import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildWall, wallMatrix, type WallDef } from '../../packages/room-runtime/walls';
import { box, cushion, mesh } from '../../packages/room-runtime/helpers';
import { loadTextures, materials } from '../../packages/room-runtime/materials';
import type { BuiltRoom, PhotoPose, RoomModule, RoomLayout } from '../../packages/room-runtime/types';
import { addPhotoDetails, deskWoodMaterial } from './photo-details';
import { addStandingDesk } from './workstation';
import { addRefinedLoungeChair } from './lounge-chair';
import { shelving, shelfBoardCenters, upperHeight } from './measured-shelving';
import { addWovenRug } from './woven-rug';
import { addCeilingFixtures, recessedLightPositions } from './ceiling-fixtures';
import { addLowerCabinet } from './cabinet-interiors';
import { woodPlankFloor } from './wood-plank-floor';
import { alcoveOpeningTop } from './measured-alcove';

type ScanOpening = { kind: string; u0: number; u1: number; v0: number; v1: number };
type ScanWall = {
  index: number; origin: number[]; u: number[]; n: number[]; length: number; height: number;
  openings: ScanOpening[];
};
type ScanObject = { category: string; center: number[]; size: number[]; rotY: number };
type CaptureScan = { polygon: [number, number][]; walls: ScanWall[]; objects: ScanObject[]; photos: Array<{
  file: string; position: number[]; forward: number[]; up: number[]; fovY: number; aspect: number;
}> };

// RoomPlan bounds for the floor box, office chair, and drawer tower that the
// owner chose to clear from the rebuilt office.
const omittedFurniture = new Set([1, 2, 7]);

const SCAN_URL = '/data/captures/office/room.json';
let scanPromise: Promise<CaptureScan> | undefined;

async function loadScan() {
  return scanPromise ??= fetch(SCAN_URL).then(async (response) => {
    if (!response.ok) throw new Error(`Office scan not found at ${SCAN_URL}. Copy the exported room bundle into data/captures-in/office and run the scan conversion first.`);
    return await response.json() as CaptureScan;
  });
}

function insidePolygon(polygon: [number, number][], x: number, z: number) {
  let hit = false;
  for (let i = 0; i < polygon.length; i++) {
    const [x1, z1] = polygon[i];
    const [x2, z2] = polygon[(i + 1) % polygon.length];
    if ((z1 > z) !== (z2 > z) && x < x1 + ((z - z1) * (x2 - x1)) / (z2 - z1)) hit = !hit;
  }
  return hit;
}

function floorMesh(polygon: [number, number][], material: THREE.Material, y: number) {
  const shape = new THREE.Shape(polygon.map(([x, z]) => new THREE.Vector2(x, -z)));
  const geometry = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2);
  const floor = mesh(geometry, material, 'office-capture-floor');
  floor.position.y = y;
  floor.castShadow = false;
  return floor;
}

function buildWalls(scan: CaptureScan, wallMaterial: THREE.Material, deskWallMaterial: THREE.Material, trimMaterial: THREE.Material, palette: ReturnType<typeof materials>) {
  return scan.walls.map((source) => {
    const def: WallDef = {
      name: `office-capture-${source.index}`,
      origin: new THREE.Vector3(...source.origin as [number, number, number]),
      u: new THREE.Vector3(...source.u as [number, number, number]),
      n: new THREE.Vector3(...source.n as [number, number, number]),
      length: source.length,
      thickness: 0.12,
      height: source.height,
      openings: source.openings.map((opening) => ({
        kind: 'rect',
        u0: opening.u0,
        u1: opening.u1,
        v0: opening.v0,
        v1: source.index === 7 ? alcoveOpeningTop : Math.min(opening.v1, source.height - 0.02),
        casing: opening.kind === 'door',
      })),
      panels: [],
      crown: false,
      baseboardGaps: source.openings.map((opening) => [opening.u0 - 0.08, opening.u1 + 0.08]),
      material: source.index === 3 ? deskWallMaterial : wallMaterial,
      trimMaterial,
      ext: [0, 0],
    };
    const fullOpening = source.openings.find((opening) =>
      opening.u0 <= 0.001 && opening.u1 >= source.length - 0.001 && opening.v0 === 0);
    if (fullOpening) {
      const group = new THREE.Group();
      group.name = `wall-${def.name}`;
      // Use the owner's shelf-to-soffit measurement for the closet opening.
      const openingTop = source.index === 7 ? alcoveOpeningTop : fullOpening.v1;
      const beam = box(
        [source.length, source.height - openingTop, def.thickness],
        [source.length / 2, (source.height + openingTop) / 2, -def.thickness / 2],
        wallMaterial,
      );
      beam.name = 'overhead-beam';
      group.add(beam);
      group.applyMatrix4(wallMatrix(def));
      return { def, group };
    }
    return { def, group: buildWall(def, palette) };
  });
}

function addTable(parent: THREE.Group, size: number[], material: THREE.Material, trim: THREE.Material) {
  const [width, height, depth] = size;
  const topY = height;
  parent.add(box([width, 0.06, depth], [0, topY, 0], material, 2));
  const legHeight = topY - 0.04;
  const legX = width / 2 - 0.12;
  for (const x of [-legX, legX]) {
    parent.add(box([0.06, legHeight, 0.07], [x, legHeight / 2, 0], trim));
    parent.add(box([0.085, 0.025, depth * 0.75], [x, 0.014, 0], trim));
  }
}

function addStorage(parent: THREE.Group, size: number[], material: THREE.Material, trim: THREE.Material) {
  const [width, height, depth] = size;
  const sideThickness = height > 1.15 ? 0.016 : 0.036;
  parent.add(box([width, height, 0.016], [0, height / 2, -depth / 2], material));
  for (const x of [-width / 2 + sideThickness / 2, width / 2 - sideThickness / 2]) {
    parent.add(box([sideThickness, height, depth], [x, height / 2, 0], material));
  }
  for (const y of [0.015, height - 0.015]) {
    parent.add(box([width, 0.03, depth], [0, y, 0], material));
  }
  for (const y of shelfBoardCenters) {
    parent.add(box([width - sideThickness, shelving.boardThickness, depth], [0, y, 0], trim));
  }
  parent.add(box([0.014, height, depth], [0, height / 2, 0], material));
}

function measuredObjectSize(object: ScanObject, index: number): [number, number, number] {
  if (index === 0) return [shelving.width, shelving.lowerHeight, shelving.lowerDepth];
  if (index === 4) return [shelving.width, upperHeight, shelving.upperDepth];
  return object.size as [number, number, number];
}

function addSofa(parent: THREE.Group, size: number[], fabric: THREE.Material, dark: THREE.Material) {
  const [width, height, depth] = size;
  const baseH = Math.max(0.16, height * 0.28);
  const seatH = Math.max(0.10, height * 0.14);
  parent.add(cushion([width * 0.92, baseH, depth * 0.74], [0, baseH / 2, 0.05], 0.045, fabric));
  parent.add(cushion([width * 0.82, seatH, depth * 0.52], [0, baseH + seatH / 2, 0.08], 0.035, fabric));
  parent.add(cushion([width * 0.88, height * 0.53, depth * 0.22], [0, height * 0.59, -depth * 0.28], 0.05, fabric));
  for (const x of [-width * 0.43, width * 0.43]) {
    parent.add(cushion([width * 0.12, height * 0.52, depth * 0.78], [x, height * 0.34, 0.02], 0.04, dark));
  }
}

function addStorageBin(parent: THREE.Group, size: number[], material: THREE.Material, dark: THREE.Material) {
  const [width, height, depth] = size;
  parent.add(cushion([width, height - 0.02, depth], [0, height / 2, 0], 0.024, material));
  parent.add(box([width + 0.015, 0.025, depth + 0.015], [0, height - 0.01, 0], material));
  parent.add(box([0.12, 0.014, 0.004], [0, height * 0.68, depth / 2 + 0.004], dark));
}

function addDrawerTower(parent: THREE.Group, size: number[], material: THREE.Material, dark: THREE.Material) {
  const [width, height, depth] = size;
  parent.add(box([width, height, depth], [0, height / 2, 0], material));
  for (let i = 0; i < 3; i++) {
    const y = height * (i + 0.5) / 3;
    parent.add(box([width * 0.92, height / 3 - 0.016, 0.02], [0, y, depth / 2 + 0.012], material));
    parent.add(box([width * 0.37, 0.015, 0.012], [0, y, depth / 2 + 0.029], dark));
  }
}

function addChair(parent: THREE.Group, size: number[], fabric: THREE.Material, dark: THREE.Material) {
  const [width, height, depth] = size;
  const seat = Math.min(0.5, Math.max(0.3, height * 0.42));
  parent.add(cushion([width * 0.78, 0.12, depth * 0.52], [0, seat, 0.04], 0.035, fabric));
  parent.add(cushion([width * 0.78, height * 0.54, 0.13], [0, seat + height * 0.24, -depth * 0.23], 0.04, fabric));
  for (const x of [-width * 0.43, width * 0.43]) parent.add(box([0.035, seat, 0.035], [x, seat / 2, 0.02], dark));
}

function addFurniture(scan: CaptureScan, root: THREE.Group, bookshelfWall: THREE.Group, mats: {
  wood: THREE.Material; cabinet: THREE.Material; fabric: THREE.Material; darkFabric: THREE.Material; trim: THREE.Material;
}, leftCabinetPhoto: THREE.Texture, rightCabinetPhoto: THREE.Texture) {
  scan.objects.forEach((object, index) => {
    // This RoomPlan storage box is the open alcove shelf, modeled with its wall below.
    if (index === 5 || omittedFurniture.has(index)) return;
    const item = new THREE.Group();
    item.name = `scan-object-${object.category}-${index}`;
    const size = measuredObjectSize(object, index);
    const floorOffset = index === 4 ? shelving.lowerHeight : object.category === 'storage'
      ? Math.max(0, object.center[1] - size[1] / 2)
      : 0;
    item.position.set(object.center[0], floorOffset, object.center[2]);
    item.rotation.y = object.rotY;
    item.userData.reference = `RoomPlan ${object.category} bounds`;
    item.userData.measuredHeight = size[1];
    if (object.category === 'table' && index === 3) {
      const windowWall = scan.walls[1];
      const wallOrigin = new THREE.Vector3(...windowWall.origin as [number, number, number]);
      const wallNormal = new THREE.Vector3(...windowWall.n as [number, number, number]);
      const deskCenter = new THREE.Vector3(...object.center as [number, number, number]);
      const localX = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), object.rotY);
      const scannedGap = deskCenter.sub(wallOrigin).dot(wallNormal);
      // Owner measured 23.5 in to the desktop edge (including its bevel).
      const currentGap = 23.5 * .0254 + (size[0] / 2 + .004) * localX.dot(wallNormal);
      item.position.addScaledVector(wallNormal, currentGap - scannedGap);
      // Proposed layout: 3 in overlap past the 23.5 in desktop edge,
      // then 1/4 in clearance to the outside of the 0.11 m-wide foot.
      const leftLegX = (26.75 * 0.0254 - currentGap) / localX.dot(wallNormal) + 0.055;
      addStandingDesk(item, size[0], size[1], mats.wood, leftLegX);
    }
    else if (index === 1) addStorageBin(item, size, mats.cabinet, mats.trim);
    else if (object.category === 'table') addTable(item, size, mats.wood, mats.darkFabric);
    else if (index === 7) addDrawerTower(item, size, mats.cabinet, mats.trim);
    else if (index === 0) addLowerCabinet(item, size[0], size[1], size[2], leftCabinetPhoto, rightCabinetPhoto);
    else if (object.category === 'storage') addStorage(item, size, mats.cabinet, mats.trim);
    else if (object.category === 'sofa' && index === 6) addRefinedLoungeChair(item, size);
    else if (object.category === 'sofa') addSofa(item, size, mats.fabric, mats.darkFabric);
    else if (object.category === 'chair') addChair(item, size, mats.fabric, mats.darkFabric);
    else item.add(box(size, [0, object.center[1], 0], mats.cabinet));
    // The built-in shelving belongs to the west wall. Hide its solid back
    // together with that wall when the camera is outside the cutaway.
    (index === 0 || index === 4 ? bookshelfWall : root).add(item);
  });
}

async function loadColoredScan() {
  const gltf = await new GLTFLoader().loadAsync('/data/captures/office/recon/scan_room.glb');
  gltf.scene.name = 'office-capture-photo-colored-lidar';
  const color = new THREE.Color();
  gltf.scene.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const colors = object.geometry.getAttribute('color');
    if (!colors) return;
    // The reconstruction stores photographed sRGB samples; glTF vertex colors are linear.
    for (let i = 0; i < colors.count; i++) {
      color.setRGB(colors.getX(i), colors.getY(i), colors.getZ(i), THREE.SRGBColorSpace);
      colors.setXYZ(i, color.r, color.g, color.b);
    }
    colors.needsUpdate = true;
    object.material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false });
  });
  return gltf.scene;
}

function roomLayout(scan: CaptureScan): RoomLayout {
  return {
    note: 'RoomPlan measurements from the local House Capture export. Furniture boxes are bounds, not final geometry.',
    polygon: scan.polygon,
    walls: scan.walls.map((wall) => ({
      a: [wall.origin[0], wall.origin[2]],
      b: [wall.origin[0] + wall.u[0] * wall.length, wall.origin[2] + wall.u[2] * wall.length],
      u: [wall.u[0], wall.u[2]],
      length: wall.length,
      openings: wall.openings.map((opening) => ({ kind: opening.kind, u0: opening.u0, u1: opening.u1 })),
    })),
    objects: scan.objects.flatMap((object, index) => omittedFurniture.has(index) ? [] : [{
      category: object.category,
      center: [object.center[0], object.center[2]],
      size: measuredObjectSize(object, index),
      rotY: object.rotY,
    }]),
  };
}

export const officeCapture: RoomModule = {
  id: 'office-capture',
  label: 'Office scan · local',
  async build(): Promise<BuiltRoom> {
    const scan = await loadScan();
    await loadTextures();
    const wallMaterial = new THREE.MeshStandardMaterial({ color: '#eee9df', roughness: 0.92 });
    const deskWallMaterial = new THREE.MeshStandardMaterial({ color: '#3d5f85', roughness: 0.94 });
    const trimMaterial = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.72 });
    const wood = deskWoodMaterial();
    const cabinet = new THREE.MeshStandardMaterial({ color: '#d7d4cc', roughness: 0.78 });
    const fabric = new THREE.MeshStandardMaterial({ color: '#e7e0d3', roughness: 1 });
    const darkFabric = new THREE.MeshStandardMaterial({ color: '#34383b', roughness: 0.94 });
    const photoLoader = new THREE.TextureLoader();
    const [monitorPhoto, jerseyPhoto, mapPhoto, rightShelfPhoto, rugReference, leftCabinetPhoto, rightCabinetPhoto, posterPhoto, comicPhoto, footballPhoto, deskWallPhoto, chargeWallPhoto] = await Promise.all([
      photoLoader.loadAsync('/data/captures/office/reference-photos/IMG_2306.jpeg'),
      photoLoader.loadAsync('/data/captures/office/reference-photos/derived/IMG_2307.jpg'),
      photoLoader.loadAsync('/data/captures/office/reference-photos/derived/IMG_2315.jpg'),
      photoLoader.loadAsync('/data/captures/office/reference-photos/derived/IMG_2310.jpg'),
      photoLoader.loadAsync('/data/captures/office/reference-photos/ikea-rug-reference.jpg'),
      photoLoader.loadAsync('/data/captures/office/reference-photos/cabinet-left.jpg'),
      photoLoader.loadAsync('/data/captures/office/reference-photos/cabinet-right.jpg'),
      photoLoader.loadAsync('/data/captures/office/reference-photos/derived/IMG_2311.jpg'),
      photoLoader.loadAsync('/data/captures/office/reference-photos/derived/IMG_2312.jpg'),
      photoLoader.loadAsync('/data/captures/office/reference-photos/derived/IMG_2308.jpg'),
      photoLoader.loadAsync('/data/captures/office/reference-photos/IMG_2304.jpeg'),
      photoLoader.loadAsync('/data/captures/office/reference-photos/IMG_2305.jpeg'),
    ]);
    monitorPhoto.colorSpace = THREE.SRGBColorSpace;
    jerseyPhoto.colorSpace = THREE.SRGBColorSpace;
    mapPhoto.colorSpace = THREE.SRGBColorSpace;
    rightShelfPhoto.colorSpace = THREE.SRGBColorSpace;
    leftCabinetPhoto.colorSpace = THREE.SRGBColorSpace;
    rightCabinetPhoto.colorSpace = THREE.SRGBColorSpace;
    posterPhoto.colorSpace = THREE.SRGBColorSpace;
    comicPhoto.colorSpace = THREE.SRGBColorSpace;
    footballPhoto.colorSpace = THREE.SRGBColorSpace;
    deskWallPhoto.colorSpace = THREE.SRGBColorSpace;
    chargeWallPhoto.colorSpace = THREE.SRGBColorSpace;
    const group = new THREE.Group();
    group.name = 'office-capture-rebuilt';
    const walls = buildWalls(scan, wallMaterial, deskWallMaterial, trimMaterial, materials());
    const ceiling = new THREE.Group();
    ceiling.name = 'office-capture-ceiling';
    const height = scan.walls[0]?.height ?? 2.464;
    const ceilingMesh = floorMesh(scan.polygon,
      new THREE.MeshStandardMaterial({ color: '#f5f2eb', roughness: 1, side: THREE.DoubleSide }), height);
    ceiling.add(ceilingMesh);
    addCeilingFixtures(ceiling, height);
    group.add(woodPlankFloor(scan.polygon), ceiling, ...walls.map((wall) => wall.group));
    addFurniture(scan, group, walls[0].group, { wood, cabinet, fabric, darkFabric, trim: trimMaterial }, leftCabinetPhoto, rightCabinetPhoto);
    addWovenRug(group, rugReference);
    addPhotoDetails(group, walls, monitorPhoto, jerseyPhoto, mapPhoto, jerseyPhoto, rightShelfPhoto, posterPhoto, comicPhoto, footballPhoto, deskWallPhoto, chargeWallPhoto);

    const lights = new THREE.Group();
    lights.name = 'office-capture-lights';
    lights.add(new THREE.HemisphereLight('#dce7f2', '#b99d80', 1.9));
    for (const [x, z] of recessedLightPositions) {
      const light = new THREE.PointLight('#fff4df', 8, 7, 2);
      light.position.set(x, height - 0.12, z);
      light.castShadow = true;
      light.shadow.mapSize.set(512, 512);
      lights.add(light);
    }

    const photoPoses: PhotoPose[] = scan.photos.map((photo) => ({
      url: `/data/captures/office/${photo.file}`,
      position: photo.position,
      forward: photo.forward,
      up: photo.up,
      fovY: photo.fovY,
      aspect: photo.aspect,
    }));
    const target: [number, number, number] = [0, 0.9, 0];
    return {
      layout: roomLayout(scan),
      group,
      lights,
      walls,
      ceiling: [ceiling],
      wallTop: height,
      exposure: 1.08,
      render: { toneMapping: THREE.AgXToneMapping, shadowType: THREE.PCFShadowMap, ao: { radius: 0.32, intensity: 0.85, halfRes: true }, envSize: 256, envBounces: 1, envNeutral: true },
      walkable: (x, z) => insidePolygon(scan.polygon, x, z),
      camera: { orbit: [4.8, 4.2, 5.2], target, walk: [0, 1.6, -1.1], walkLook: [0.4, 1.45, 0.3] },
      environment: { center: [0, 1.1, 0], intensity: 0.75 },
      loadReference: loadColoredScan,
      referenceAvailable: true,
      referenceKind: 'scan',
      photos: photoPoses,
    };
  },
};
