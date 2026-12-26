import { localCapture } from '../local-capture';
import * as THREE from 'three';
import { batchStatic } from '../../packages/room-runtime/batch';
import type { RoomModule } from '../../packages/room-runtime/types';
import { addRoomDetails } from './room-details';
import { buildFurniture } from './furniture';
import { buildStorage } from './storage';

const measured = localCapture('logan-bedroom', 'Logan’s bedroom · local capture');

export const loganBedroom: RoomModule = {
  id: measured.id,
  label: measured.label,
  async build() {
    const room = await measured.build();
    // Replace the four RoomPlan detection boxes, keeping the measured shell,
    // original scan loader, floor plan, and matched-camera photo poses.
    const baselineMaterials = new Set<THREE.Material>();
    for (const child of [...room.group.children]) {
      if (!(child instanceof THREE.Mesh) || !child.userData.measurement) continue;
      child.geometry.dispose();
      for (const material of Array.isArray(child.material) ? child.material : [child.material]) baselineMaterials.add(material);
      room.group.remove(child);
    }
    for (const material of baselineMaterials) material.dispose();
    const books = await new THREE.TextureLoader().loadAsync('/data/captures/logan-bedroom/photos/0025.jpg');
    books.colorSpace = THREE.SRGBColorSpace;
    addRoomDetails(room, books);
    books.dispose();
    const furniture = buildFurniture(), storage = await buildStorage();
    room.group.add(furniture, storage);
    room.group.name = 'logan-bedroom-refined';
    room.group.userData.refinement = {
      measured: 'RoomPlan walls, openings and main furniture positions; original scan and photo poses retained.',
      modeled: 'Photo-guided furniture, layered bedding, upholstery, shelving, accessories, curtains, fan and trim.',
      approximate: 'Small-object dimensions, textiles, road-rug motif and some accessory placements.',
    };
    room.layout!.note = 'Measured RoomPlan shell and main furniture anchors with photo-guided detail. Small objects, fabric patterns and accessory placements are approximate; Scan preserves the original capture.';
    room.exposure = .86;
    room.environment.intensity = .55;
    room.render = { ...room.render, ao: { radius:.19, intensity:.7, halfRes:true }, envSize:128, envBounces:1 };
    // View from the closet/entry side so the bed, curtain wall and storage are visible.
    room.camera.orbit = [-4.1,3.65,4.6];
    room.camera.target = [.12,.95,0];
    let optimized = false;
    room.optimize = options => {
      if (optimized) return;
      optimized = true;
      return batchStatic(room.group, [...room.walls.map(w => w.group), ...room.ceiling], { mergeDynamic:options?.static });
    };
    return room;
  },
};
