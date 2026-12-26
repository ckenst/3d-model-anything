import * as THREE from 'three';
import { PLYLoader } from 'three/addons/loaders/PLYLoader.js';
import { wallMatrix, wallShape, type WallDef } from '../packages/room-runtime/walls';
import type { BuiltRoom, PhotoPose, RoomModule, V3 } from '../packages/room-runtime/types';

interface Capture {
  transform: { worldToRoom: number[] };
  polygon: [number, number][];
  walls: { index: number; origin: V3; u: V3; n: V3; length: number; height: number;
    openings: { kind: string; u0: number; u1: number; v0: number; v1: number }[] }[];
  objects: { category: string; center: V3; size: V3; rotY: number }[];
  photos: (Omit<PhotoPose, 'url'> & { file: string })[];
}

/** Saved PLY colors are coverage diagnostics; the separate cache contains photographed RGB. */
export function colorScanGeometry(geometry: THREE.BufferGeometry, bytes: Uint8Array, worldToRoom: number[]) {
  const count = geometry.getAttribute('position').count;
  if (bytes.length !== count * 3) throw new Error('Scan colors do not match mesh vertices');
  const colors = new Float32Array(bytes.length);
  const color = new THREE.Color();
  for (let i = 0; i < count; i++) {
    color.setRGB(bytes[i * 3] / 255, bytes[i * 3 + 1] / 255, bytes[i * 3 + 2] / 255, THREE.SRGBColorSpace);
    color.toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.applyMatrix4(new THREE.Matrix4().fromArray(worldToRoom));
}

/** Measured import baseline. Furniture is represented by editable detection bounds. */
export function buildCapture(scan: Capture, base: string, id: string): BuiltRoom {
  const group = new THREE.Group();
  group.name = `${id}-measured-baseline`;
  const paint = new THREE.MeshStandardMaterial({ color: '#e8e4dc', roughness: 0.95, side: THREE.DoubleSide });
  const floorMaterial = new THREE.MeshStandardMaterial({ color: '#b2a491', roughness: 1, side: THREE.DoubleSide });
  const furniture = new THREE.MeshStandardMaterial({ color: '#8f9da6', roughness: 0.9 });
  const walls = scan.walls.map(w => {
    const def: WallDef = {
      ...w, name: `${id}-${w.index}`, origin: new THREE.Vector3(...w.origin),
      u: new THREE.Vector3(...w.u), n: new THREE.Vector3(...w.n), thickness: 0.1,
      panels: [], crown: false, ext: [0, 0],
      openings: w.openings.map(o => ({ ...o, kind: 'rect' as const })),
    };
    const wall = new THREE.Group();
    wall.name = `wall-${w.index}`;
    const geometry = new THREE.ExtrudeGeometry(wallShape(def, 0), { depth: def.thickness, bevelEnabled: false });
    geometry.translate(0, 0, -def.thickness);
    const slab = new THREE.Mesh(geometry, paint);
    slab.name = 'slab';
    slab.castShadow = slab.receiveShadow = true;
    wall.add(slab);
    wall.applyMatrix4(wallMatrix(def));
    group.add(wall);
    return { def, group: wall };
  });
  const wallTop = Math.max(...scan.walls.map(w => w.height));
  const shape = new THREE.Shape(scan.polygon.map(([x, z]) => new THREE.Vector2(x, -z)));
  const floor = new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), floorMaterial);
  floor.name = 'floor';
  floor.receiveShadow = true;
  const ceiling = new THREE.Mesh(floor.geometry.clone(), paint);
  ceiling.name = 'ceiling';
  ceiling.position.y = wallTop;
  group.add(floor, ceiling);
  scan.objects.forEach((object, index) => {
    const item = new THREE.Mesh(new THREE.BoxGeometry(...object.size), furniture);
    item.name = `${object.category}-${index + 1}`;
    item.position.set(...object.center);
    item.rotation.y = object.rotY;
    item.castShadow = item.receiveShadow = true;
    item.userData.measurement = structuredClone(object);
    item.userData.detail = 'RoomPlan detection bounds; furniture shape and finish are approximate.';
    item.userData.physics = { type: 'static' };
    group.add(item);
  });
  const walkable = (x: number, z: number) => {
    let inside = false;
    for (let i = 0, j = scan.polygon.length - 1; i < scan.polygon.length; j = i++) {
      const [xi, zi] = scan.polygon[i], [xj, zj] = scan.polygon[j];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
    }
    return inside;
  };
  const bounds = new THREE.Box2().setFromPoints(scan.polygon.map(p => new THREE.Vector2(...p)));
  const center = bounds.getCenter(new THREE.Vector2());
  const size = bounds.getSize(new THREE.Vector2());
  const distance = Math.max(size.x, size.y);
  const lights = new THREE.Group();
  lights.add(new THREE.HemisphereLight('#e5edf5', '#998575', 2));
  const light = new THREE.PointLight('#fff4e4', 22, distance * 3, 2);
  light.position.set(center.x, wallTop - 0.15, center.y);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.bias = -0.00015;
  light.shadow.normalBias = 0.012;
  lights.add(light);
  const target: V3 = [center.x, wallTop * 0.4, center.y];
  return {
    group, lights, walls, ceiling: [ceiling], wallTop, exposure: 1.05,
    render: { ao: { radius: 0.25, intensity: 0.7 }, envSize: 128, envBounces: 1 },
    walkable,
    camera: { orbit: [center.x + distance, distance * 0.85, center.y + distance], target,
      walk: [center.x, 1.6, center.y], walkLook: [center.x, 1.5, bounds.min.y] },
    environment: { center: target, intensity: 0.5 },
    layout: {
      note: 'Imported RoomPlan measurements. Furniture shows detection bounds; colors and the flat ceiling are schematic. Use Scan for the captured appearance.',
      polygon: scan.polygon,
      walls: scan.walls.map(w => ({ a: [w.origin[0], w.origin[2]],
        b: [w.origin[0] + w.u[0] * w.length, w.origin[2] + w.u[2] * w.length],
        u: w.u, length: w.length, openings: w.openings })),
      objects: scan.objects,
    },
    photos: scan.photos.map((photo, i) => ({ ...photo, url: `${base}/photos/${String(i).padStart(4, '0')}.jpg` })),
    referenceAvailable: true, referenceKind: 'scan',
    async loadReference() {
      const [geometry, response] = await Promise.all([
        new PLYLoader().loadAsync(`${base}/room-0.ply`), fetch(`${base}/room-0-colors.bin`),
      ]);
      try {
        if (!response.ok) throw new Error(`Scan color cache missing: restore ${base.slice(1)}.`);
        colorScanGeometry(geometry, new Uint8Array(await response.arrayBuffer()), scan.transform.worldToRoom);
        const reference = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false }));
        reference.name = `${id}-colored-lidar`;
        return reference;
      } catch (error) { geometry.dispose(); throw error; }
    },
  };
}

export function localCapture(id: string, label: string): RoomModule {
  const base = `/data/captures/${id}`;
  return { id, label, async build() {
    const response = await fetch(`${base}/room.json`);
    if (!response.ok) throw new Error(`Local capture missing: restore ${base.slice(1)}.`);
    return buildCapture(await response.json(), base, id);
  } };
}
