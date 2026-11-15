import * as THREE from 'three';
import { box, cushion, cylinder, mesh } from '../../packages/room-runtime/helpers';
import { wallMatrix, type WallDef } from '../../packages/room-runtime/walls';
import { addClosetAcousticPanels } from './acoustic-panels';
import { shelving as measuredShelving } from './measured-shelving';
import { addRefinedShelfContents } from './shelf-contents';
import { addRefinedDeskDetails } from './desk-details';
import { alcoveOpeningTop, alcoveShelf } from './measured-alcove';

type Wall = { def: WallDef; group: THREE.Object3D };
const mat = (color: string, roughness = 0.8, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });
const white = mat('#f6f5f0');
const black = mat('#16191d', 0.58);
const navy = new THREE.MeshBasicMaterial({ color: '#172438' });

export function deskWoodMaterial() {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#92582e';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 120; i++) {
    const y = (i * 73) % 512;
    const shade = i % 5 === 0 ? 'rgba(36,18,9,.65)' : i % 3 === 0 ? 'rgba(220,151,70,.55)' : 'rgba(59,29,12,.38)';
    ctx.strokeStyle = shade;
    ctx.lineWidth = i % 7 === 0 ? 7 : 1.5;
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 16) {
      const wave = Math.sin(x * 0.026 + i * 2.1) * (2 + i % 4);
      if (x === 0) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1.25, 1.25);
  return new THREE.MeshPhysicalMaterial({ map: texture, color: '#e0c5a8', roughness: 0.32, specularIntensity: 0.35 });
}

// Staggered amber and brown glued strips from the proposed tabletop reference.
function sideTabletopMaterial() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const context = canvas.getContext('2d')!;
  const colors = ['#98613b', '#69432e', '#af784b', '#594034', '#885331', '#b68456'];
  const stripWidth = 64;
  for (let strip = 0; strip < 16; strip++) {
    let start = -((strip * 97) % 300);
    let segment = 0;
    while (start < 1024) {
      const length = 240 + ((strip * 73 + segment * 113) % 270);
      context.fillStyle = colors[(strip * 7 + segment * 3) % colors.length];
      context.fillRect(strip * stripWidth, start, stripWidth, length);
      context.save();
      context.beginPath();
      context.rect(strip * stripWidth, start, stripWidth, length);
      context.clip();
      for (let grain = 0; grain < 22; grain++) {
        context.strokeStyle = grain % 3 === 0 ? 'rgba(245,198,115,.18)' : 'rgba(49,22,9,.19)';
        context.lineWidth = grain % 5 === 0 ? 1.4 : .65;
        context.beginPath();
        for (let y = start; y <= start + length; y += 8) {
          const x = strip * stripWidth + grain * 3 + Math.sin(y * .014 + strip) * 3
            + Math.sin(y * .031 + grain * .3) * 1.5;
          if (y === start) context.moveTo(x, y);
          else context.lineTo(x, y);
        }
        context.stroke();
      }
      context.restore();
      start += length;
      segment++;
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1 / .72, 1 / 1.45);
  // Top UVs are X/Z. Rotate the strip length onto X, the cabinet depth.
  texture.rotation = Math.PI / 2;
  texture.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: texture, color: '#e0c5a8', roughness: .34 });
}

// Fine longitudinal grain and occasional knots in the unfinished pine surround.
function pineMaterial() {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 512;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#c7ab80'; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 180; i++) {
    c.strokeStyle = i % 4 ? 'rgba(104,73,38,.14)' : 'rgba(240,218,176,.35)';
    c.lineWidth = i % 7 === 0 ? 1.5 : .6;
    c.beginPath();
    for (let y = 0; y <= 512; y += 4) {
      const x = i * 2.9 + Math.sin(y * .013 + i * .7) * 2.2;
      if (!y) c.moveTo(x,y); else c.lineTo(x,y);
    }
    c.stroke();
  }
  for (const [x,y] of [[110,150],[370,390]]) {
    for(let r=3;r<24;r+=3) {
      c.strokeStyle='rgba(100,68,32,.18)'; c.beginPath();
      c.ellipse(x,y,r*.42,r,0,0,Math.PI*2);c.stroke();
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 1.5); map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({map, roughness:.76});
}

function detailCable(parent: THREE.Object3D, points: [number,number,number][], material: THREE.Material) {
  parent.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),32,.0025,6,false),material));
}

function photoPlane(photo: THREE.Texture, width: number, height: number, crop: [number, number, number, number]) {
  const [left, top, right, bottom] = crop;
  const geometry = new THREE.PlaneGeometry(width, height);
  const uv = geometry.getAttribute('uv');
  uv.setXY(0, left / 1824, 1 - top / 1368);
  uv.setXY(1, right / 1824, 1 - top / 1368);
  uv.setXY(2, left / 1824, 1 - bottom / 1368);
  uv.setXY(3, right / 1824, 1 - bottom / 1368);
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: photo, toneMapped: false, side: THREE.DoubleSide }));
}

// Straighten a photographed frame without changing the source image. The
// four points follow its inner corners in the perspective reference photo.
function rectifiedPhoto(photo: THREE.Texture, width: number, height: number,
  corners: [[number, number], [number, number], [number, number], [number, number]]) {
  const geometry = new THREE.PlaneGeometry(width, height, 16, 16);
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  const source = photo.image as HTMLImageElement;
  const [topLeft, topRight, bottomRight, bottomLeft] = corners;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i) / width + 0.5;
    const y = 0.5 - position.getY(i) / height;
    const topX = topLeft[0] * (1 - x) + topRight[0] * x;
    const topY = topLeft[1] * (1 - x) + topRight[1] * x;
    const bottomX = bottomLeft[0] * (1 - x) + bottomRight[0] * x;
    const bottomY = bottomLeft[1] * (1 - x) + bottomRight[1] * x;
    uv.setXY(i, (topX * (1 - y) + bottomX * y) / source.width,
      1 - (topY * (1 - y) + bottomY * y) / source.height);
  }
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: photo, toneMapped: false, side: THREE.DoubleSide }));
}

// The original iPhone photo is larger than the 1824 × 1368 reference preview
// used to identify corners. Convert preview coordinates to source pixels.
function referencePhoto(photo: THREE.Texture, width: number, height: number,
  previewCorners: [[number, number], [number, number], [number, number], [number, number]]) {
  const source = photo.image as HTMLImageElement;
  const corners = previewCorners.map(([x, y]): [number, number] => [
    x * source.width / 1824, y * source.height / 1368,
  ]) as [[number, number], [number, number], [number, number], [number, number]];
  return rectifiedPhoto(photo, width, height, corners);
}

function addDeskWallArt(wall: Wall, photo: THREE.Texture) {
  const display = new THREE.Group();
  display.name = 'three-framed-pictures-right-of-acoustic-panels';
  display.applyMatrix4(wallMatrix(wall.def));
  wall.group.add(display);
  const addFrame = (name: string, u: number, y: number, width: number, height: number,
    backing: THREE.Material,
    corners: [[number, number], [number, number], [number, number], [number, number]]) => {
    const frame = box([width, height, 0.029], [u, y, 0.070], backing);
    frame.name = `${name}-frame`;
    display.add(frame);
    const face = referencePhoto(photo, width - 0.006, height - 0.006, corners);
    face.name = `${name}-from-photo-2304`;
    face.position.set(u, y, 0.087);
    display.add(face);
  };
  addFrame('seahorse', 2.52, 1.65, 0.16, 0.25, mat('#674b34'),
    [[482, 208], [646, 209], [648, 394], [483, 392]]);
  addFrame('jellyfish', 2.74, 1.69, 0.205, 0.35, black,
    [[653, 144], [858, 140], [861, 431], [654, 433]]);
  addFrame('framed-card-display', 2.65, 1.31, 0.41, 0.27, mat('#352b26'),
    [[514, 455], [801, 452], [804, 676], [517, 679]]);
}

function addChargingWall(wall: Wall, photo: THREE.Texture) {
  // The measured 32 × 16.5 in rack is on the short bare stretch of the
  // window wall, between the curtain and the desk-wall corner.
  const rack = new THREE.Group();
  rack.name = 'charging-wall-above-rolling-drawers';
  rack.applyMatrix4(wallMatrix(wall.def));
  wall.group.add(rack);
  const width = 16.5 * 0.0254;
  const height = 32 * 0.0254;
  const curtainEnd = wall.def.length - 22 * 0.0254;
  const u = (curtainEnd + wall.def.length) / 2;
  const y = 1.42;
  rack.add(box([width, height, 0.025], [u, y, 0.035], black));
  const front = referencePhoto(photo, width - 0.012, height - 0.012,
    [[614, 450], [743, 449], [745, 786], [616, 787]]);
  front.name = 'charging-rack-from-photo-2305';
  front.position.set(u, y, 0.052);
  rack.add(front);
  // Stand-off hardware, shallow wire trays and device pockets in front of the photo.
  const charcoal = mat('#151a20', .64, .15);
  const rubber = mat('#090d12', .85);
  for (const dx of [-width/2+.016,width/2-.016]) {
    rack.add(box([.012,height,.016],[u+dx,y,.06],charcoal));
    for(let j=0;j<13;j++) rack.add(box([.004,.010,.004],[u+dx,y-height/2+.035+j*.061,.07],rubber));
  }
  for (const dy of [.29,.02]) {
    rack.add(box([width*.87,.012,.095],[u,y+dy,.103],charcoal));
    rack.add(box([width*.87,.009,.008],[u,y+dy+.049,.147],charcoal));
    for(let j=0;j<19;j++) rack.add(box([.002,.049,.002],[u-width*.4+j*width*.8/18,y+dy+.025,.147],charcoal));
    for(const side of [-1,1]) rack.add(box([.008,.052,.095],[u+side*width*.435,y+dy+.025,.103],charcoal));
  }
  rack.add(cushion([.27,.17,.022],[u,y-.28,.08],.012,mat('#788088')));
  rack.add(cushion([.29,.12,.028],[u,y-.35,.101],.012,charcoal));
  rack.add(box([.28,.014,.05],[u,y-.407,.09],rubber));
  for(const dx of [-.10,.075]) detailCable(rack,[[u+dx,y-.12,.082],[u+dx+.03,y-.02,.10],[u+dx+.045,y-.25,.105],[u+dx+.02,y-.36,.12]],rubber);
  // Main feed hugs the wall and passes through the side tabletop's grommet.
  const holeU = 1.425 - wall.def.origin.x;
  detailCable(rack,[[u+.13,y-.34,.105],[u+.13,y-.43,.025],[holeU,.72,.025],[holeU,.68,.0999],[holeU,.61,.0999],[holeU,.10,.025]],rubber);
}

function addCurtains(wall: Wall) {
  const { def, group } = wall;
  const curtains = new THREE.Group();
  curtains.name = 'pleated-ivory-curtains';
  curtains.applyMatrix4(wallMatrix(def));
  group.add(curtains);
  // Wall local U runs from the shelving wall toward the desk. Leave 3 in
  // between the curtain edge and the front of the deeper lower bookcase.
  const start = measuredShelving.lowerDepth + 3 * 0.0254;
  const end = def.length - 22 * 0.0254;
  const width = end - start;
  curtains.add(box([width, 0.025, 0.03], [(start + end) / 2, 2.27, 0.11], black));
  const fabric = new THREE.MeshStandardMaterial({ color: '#d2d0ca', roughness: 1, side: THREE.DoubleSide });
  for (let panel = 0; panel < 2; panel++) {
    const x0 = start + panel * width / 2;
    const x1 = start + (panel + 1) * width / 2;
    const nx = 80, ny = 16;
    const positions: number[] = [];
    const uv: number[] = [];
    const indices: number[] = [];
    for (let iy = 0; iy <= ny; iy++) {
      const t = iy / ny;
      const y = 0.035 + t * 2.21;
      for (let ix = 0; ix <= nx; ix++) {
        const s = ix / nx;
        const u = x0 + (x1 - x0) * s;
        const pleat = Math.sin(s * Math.PI * 16) * (0.042 + 0.018 * (1 - t));
        const sway = Math.sin(s * Math.PI * 3 + panel) * (1 - t) * 0.019;
        positions.push(u + sway, y + Math.sin(s * Math.PI * 12) * (1 - t) * 0.012, 0.11 + pleat);
        uv.push(s, t);
        if (ix < nx && iy < ny) {
          const a = iy * (nx + 1) + ix, b = a + nx + 1;
          indices.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    curtains.add(mesh(geometry, fabric, `drape-panel-${panel + 1}`));
  }
}

/** Product dimensions: Hampton Bay Avondale DB30-B. Finish/details are visual approximations. */
function addClosetDrawerBase(alcove: THREE.Group, openingWidth: number) {
  const width = 30 * .0254, depth = 24 * .0254, height = 34.5 * .0254;
  const cabinet = new THREE.Group();
  cabinet.name = 'avondale-30-inch-ink-blue-closet-drawer-base';
  // Wall-local +X is right when facing the closet. Owner requested
  // 1–2 in at the right return for drawer clearance; use 2 in.
  const wallClearance = 2 * .0254;
  cabinet.position.set(openingWidth - wallClearance - width / 2, 0, 0);
  cabinet.userData.reference = 'Hampton Bay DB30-B: 30 W × 24 D × 34.5 H inches';
  alcove.add(cabinet);
  const blue = mat('#253d50', .55);
  const recess = mat('#203446', .66);
  const toe = .1143, panel = .019;
  // Recessed toe kick, full-height side panels and cabinet back.
  cabinet.add(box([width, toe, depth - .0762], [0, toe / 2, (depth - .0762) / 2], recess));
  for (const sign of [-1, 1]) {
    cabinet.add(box([panel, height - toe, depth],
      [sign * (width - panel) / 2, (height + toe) / 2, depth / 2], blue));
  }
  cabinet.add(box([width, height - toe, panel], [0, (height + toe) / 2, panel / 2], blue));
  cabinet.add(box([width - 2 * panel, height - toe, .012],
    [0, (height + toe) / 2, depth - .035], recess));
  // Shallow upper drawer and two deeper Shaker fronts; proportions estimated.
  const gap = .004, topDrawer = .1524;
  const lowerDrawer = (height - toe - topDrawer - 4 * gap) / 2;
  let bottom = toe + gap;
  for (const [index, drawerHeight] of [lowerDrawer, lowerDrawer, topDrawer].entries()) {
    const y = bottom + drawerHeight / 2;
    const faceWidth = width - .008;
    if (index === 2) {
      cabinet.add(box([faceWidth, drawerHeight, .019], [0, y, depth - .0095], blue));
    } else {
      const rail = .057;
      cabinet.add(box([faceWidth, drawerHeight, .009], [0, y, depth - .0235], blue));
      for (const sign of [-1, 1]) {
        cabinet.add(box([rail, drawerHeight, .019],
          [sign * (faceWidth - rail) / 2, y, depth - .0095], blue));
        cabinet.add(box([faceWidth - 2 * rail, rail, .019],
          [0, y + sign * (drawerHeight - rail) / 2, depth - .0095], blue));
      }
    }
    bottom += drawerHeight + gap;
  }
  // Same strip pattern and finish as the side table. X is left/right here,
  // so the existing X-oriented grain runs across the drawer fronts.
  const thickness = .0254, overhang = .0127;
  const top = cushion([width + overhang, thickness, depth + overhang],
    [-overhang / 2, height + thickness / 2, (depth + overhang) / 2], .003, sideTabletopMaterial());
  top.name = 'matching-butcher-block-top-left-to-right-grain';
  cabinet.add(top);
}

function addMapAlcove(wall: Wall, photo: THREE.Texture) {
  const { def, group } = wall;
  const alcove = new THREE.Group();
  alcove.name = 'map-and-closet-alcove';
  addClosetDrawerBase(alcove, def.length);
  alcove.applyMatrix4(wallMatrix(def));
  group.add(alcove);
  // The owner measured the shelf's front-to-back depth and the clear height
  // above it at 12 inches each. The rod sits just beyond the shelf edge.
  const center = def.length / 2;
  const shelfCenter = 0.02 + alcoveShelf.depth / 2;
  const shelfFront = 0.02 + alcoveShelf.depth;
  const shelfY = alcoveShelf.top - alcoveShelf.thickness / 2;
  alcove.add(box([def.length - 0.07, alcoveShelf.thickness, alcoveShelf.depth],
    [center, shelfY, shelfCenter], white));
  alcove.add(box([def.length - 0.07, 0.065, 0.035], [center, shelfY - 0.025, shelfFront], white));
  const rod = cylinder(0.015, def.length - 0.12, [center, alcoveShelf.top - 0.15, shelfFront + 0.025], white, 16);
  rod.rotation.z = Math.PI / 2;
  rod.name = 'round-closet-rod';
  alcove.add(rod);
  alcove.add(box([0.035, 0.21, 0.025], [center, 1.61, 0.08], white));
  const support = mesh(new THREE.TubeGeometry(new THREE.LineCurve3(
    new THREE.Vector3(center, 1.49, 0.09),
    new THREE.Vector3(center, shelfY - 0.03, shelfFront - 0.015)), 1, 0.015, 8), white);
  support.name = 'single-closet-support-bracket';
  alcove.add(support);
  // The ships, box, and backpacks are identifiable in the frontal photo.
  // Keep that detail at the rear plane, with the main objects in 3D ahead.
  const upperContents = rectifiedPhoto(photo, def.length - 0.12, alcoveShelf.clearHeight - 0.015,
    [[317, 172], [1395, 126], [1395, 331], [317, 353]]);
  upperContents.name = 'photographed-upper-closet-shelf';
  upperContents.position.set(center, (alcoveShelf.top + alcoveOpeningTop) / 2, 0.045);
  alcove.add(upperContents);
  addClosetAcousticPanels(alcove, def.length, alcoveOpeningTop, def.height ?? 2.464);
  const poster = mat('#748f9b');
  alcove.add(box([1.18, 0.67, 0.013], [1.18, 1.12, 0.05], poster));
  // The lower part of this source photo includes a framed jersey and boxes;
  // crop above them so they do not appear printed onto the map.
  const map = photoPlane(photo, 1.17, 0.60, [617, 500, 1154, 740]);
  map.name = 'pin-world-map-from-photo-2315';
  map.position.set(1.18, 1.145, 0.063);
  alcove.add(map);
  const storageBox = new THREE.Group();
  storageBox.name = 'white-storage-box-on-closet-shelf';
  storageBox.position.set(1.28, 0, shelfCenter);
  storageBox.add(box([0.28, 0.26, 0.25], [0, alcoveShelf.top + 0.13, 0], mat('#ecebe6')));
  storageBox.add(box([0.30, 0.025, 0.27], [0, alcoveShelf.top + 0.2725, 0], navy));
  storageBox.add(box([0.073, 0.018, 0.004], [0, alcoveShelf.top + 0.205, 0.129], black));
  alcove.add(storageBox);
  const bags = new THREE.Group();
  bags.name = 'backpacks-on-upper-closet-shelf';
  bags.add(cushion([0.34, 0.27, 0.24], [1.82, alcoveShelf.top + 0.135, shelfCenter], 0.055, black));
  bags.add(cushion([0.25, 0.21, 0.24], [1.57, alcoveShelf.top + 0.105, shelfCenter], 0.045, navy));
  bags.add(cushion([0.17, 0.12, 0.025], [1.82, alcoveShelf.top + 0.14, shelfFront - 0.005], 0.025, mat('#24262b')));
  alcove.add(bags);
}

function addDeskSideStorage(root: THREE.Group) {
  // Photos 2303 and 2305, plus the owner's combined measurement:
  // 27 in along the wall × 29.5 in into the room × 25 in high.
  const unit = new THREE.Group();
  unit.name = 'proposed-desk-side-storage-with-straight-cap';
  unit.position.set(1.175, 0, -1.337);
  root.add(unit);
  const cabinet = new THREE.Group();
  cabinet.name = 'black-rolling-drawer-cabinet';
  cabinet.position.set(-0.145, 0, 0.025);
  unit.add(cabinet);
  const steel = mat('#14181c', 0.56, 0.35);
  const steelFace = mat('#20262a', 0.62, 0.18);
  cabinet.add(cushion([0.44, 0.575, 0.38], [0, 0.335, 0], .012, steel));
  // Two shallow drawers and a deeper filing drawer, as visible in IMG_2303.
  for (const [y,h] of [[.187,.254],[.389,.139],[.535,.139]]) {
    cabinet.add(cushion([.018,h,.35],[-.228,y,0],.005,steelFace));
    cabinet.add(box([.005,.022,.245],[-.240,y+h/2-.035,0],black));
    cabinet.add(cushion([.016,.009,.245],[-.246,y+h/2-.045,0],.003,steel));
  }
  for(const z of [-.182,.182]) cabinet.add(box([.014,.56,.008],[-.224,.335,z],steel));
  const lock = cylinder(.009,.004,[-.244,.571,.15],mat('#a2a6a8',.3,.8));
  lock.rotation.z=Math.PI/2; cabinet.add(lock);
  cabinet.add(box([.005,.009,.002],[-.248,.571,.15],black));
  for (const x of [-0.16, 0.16]) for (const z of [-0.14, 0.14]) {
    cabinet.add(box([.018,.031,.025],[x,.049,z],steel));
    const wheel = cylinder(0.025, 0.026, [x, 0.025, z], black);
    wheel.rotation.z = Math.PI / 2; cabinet.add(wheel);
    const hub = cylinder(.011,.028,[x,.025,z],steelFace);
    hub.rotation.z=Math.PI/2; cabinet.add(hub);
  }
  const woodFrame = new THREE.Group();
  woodFrame.name = 'L-shaped-white-painted-frame';
  unit.add(woodFrame);
  const pine = mat('#f6f5f0', .55);
  // Cabinet faces -X. Its left side is -Z (window wall); its back is +X.
  // The two returns occupy those wall gaps, leaving the front and right open.
  // New cap and rear return end 3 in past the desktop's 23.5 in wall gap.
  // Keep the existing window-side inset; trim the desk-side end straight.
  const depth = 29.5 * .0254;
  const backX = .35, leftZ = -.40, topY = .622;
  const windowWallZ = -1.7769;
  const rightEdgeZ = windowWallZ + (23.5 + 3) * .0254;
  const width = rightEdgeZ - unit.position.z - leftZ;
  const frontX = backX - depth + .0125;
  const rightZ = leftZ + width;
  woodFrame.add(box([.025,.61,width],[backX,.305,leftZ+width/2],pine));
  woodFrame.add(box([depth-.025,.61,.025],[(frontX+backX-.0125)/2,.305,leftZ+.0125],pine));
  // Broad top behind the drawers and a narrower return down their left side.
  woodFrame.add(box([.20,.025,width],[backX-.0875,topY,leftZ+width/2],pine));
  woodFrame.add(box([depth-.20,.025,.20],[(frontX+backX-.1875)/2,topY,leftZ+.10],pine));
  // The exposed front end closes the left return, not the cabinet's right side.
  woodFrame.add(box([.025,.61,.20],[frontX+.0125,.305,leftZ+.10],pine));
  for(const z of [leftZ+.04,rightZ-.04]) {
    const screw=cylinder(.003,.002,[backX-.101,topY+.013,z],mat('#807a6e',.4,.6));
    woodFrame.add(screw);
  }
  // Proposed continuous cap over both the pine returns and rolling cabinet.
  // Depth is owner-measured; width follows the proposed overlap.
  // One-inch slab thickness is a visual estimate.
  const slabThickness = .0254;
  const slabBottom = topY + .0125;
  const slabTop = slabBottom + slabThickness;
  // Real cable opening near the back/window corner; diameter is estimated.
  const holeX = backX - .10, holeZ = leftZ + .07, holeRadius = .025;
  const outline = new THREE.Shape();
  outline.moveTo(frontX, -leftZ);
  outline.lineTo(frontX + depth, -leftZ);
  outline.lineTo(frontX + depth, -(leftZ + width));
  outline.lineTo(frontX, -(leftZ + width));
  outline.closePath();
  const cableHole = new THREE.Path();
  cableHole.absarc(holeX, -holeZ, holeRadius, 0, Math.PI * 2, true);
  outline.holes.push(cableHole);
  const capGeometry = new THREE.ExtrudeGeometry(outline, {
    depth: slabThickness, bevelEnabled: false, curveSegments: 32,
  });
  capGeometry.rotateX(-Math.PI / 2);
  // Match the meter-based X/Z UVs used by the previous rounded cap.
  const capPositions = capGeometry.getAttribute('position');
  const capUV = capGeometry.getAttribute('uv');
  for (let i = 0; i < capPositions.count; i++)
    capUV.setXY(i, capPositions.getX(i), capPositions.getZ(i));
  const tabletop = mesh(capGeometry, sideTabletopMaterial());
  tabletop.position.y = slabBottom;
  tabletop.name = 'proposed-amber-butcher-block-corner-top';
  unit.add(tabletop);
  const grommet = mesh(new THREE.TorusGeometry(holeRadius, .003, 8, 40), black);
  grommet.rotation.x = Math.PI / 2;
  grommet.position.set(holeX, slabTop + .001, holeZ);
  grommet.name = 'rear-cable-pass-through';
  unit.add(grommet);

  const lamp = new THREE.Group();
  lamp.name = 'warm-mushroom-lamp-on-side-table';
  lamp.position.set(backX - .20, slabTop, leftZ + .34);
  lamp.add(cylinder(.052, .14, [0, .07, 0], mat('#eee1c4', .65)));
  const shade = mesh(new THREE.SphereGeometry(.105, 32, 20),
    new THREE.MeshStandardMaterial({ color: '#fff0c9', emissive: '#ffbd60', emissiveIntensity: .65, roughness: .6 }));
  shade.scale.set(1, .62, 1);
  shade.position.y = .185;
  lamp.add(shade);
  unit.add(lamp);

  const speaker = cushion([.13,.20,.13],[frontX+.17,slabTop+.10,leftZ+.10],.043,mat('#d2d2cc',.95));
  speaker.name='small-speaker-on-corner-tabletop'; unit.add(speaker);
  detailCable(unit,[[frontX+.17,slabTop+.006,leftZ+.04],[holeX-.08,slabTop+.006,leftZ+.04],[holeX,slabTop+.006,holeZ],[holeX,slabBottom-.04,holeZ],[backX-.02,.50,leftZ+.025],[backX-.02,.10,leftZ+.025]],white);
  detailCable(unit,[[backX-.20,slabTop+.005,leftZ+.34],[backX-.03,slabTop+.005,leftZ+.34],[backX-.03,slabTop+.005,holeZ],[holeX,slabTop,holeZ]],white);

}

function addFramedJersey(wall: Wall, photo: THREE.Texture, posterPhoto: THREE.Texture, footballPhoto: THREE.Texture) {
  const display = new THREE.Group();
  display.name = 'three-framed-pieces-beside-door';
  display.applyMatrix4(wallMatrix(wall.def));
  wall.group.add(display);
  // Photo 2311 places the tall Sunny poster between the door and jersey.
  const posterU = 0.49;
  display.add(box([0.45, 0.95, 0.025], [posterU, 1.73, 0.047], black));
  const poster = rectifiedPhoto(posterPhoto, 0.42, 0.92,
    [[484, 245], [779, 169], [777, 867], [484, 837]]);
  poster.name = 'sunny-poster-from-photo-2311';
  poster.position.set(posterU, 1.73, 0.063);
  display.add(poster);
  const u = 1.33;
  display.add(box([0.62, 0.82, 0.045], [u, 1.70, 0.05], black));
  display.add(box([0.58, 0.78, 0.006], [u, 1.70, 0.077], mat('#25272b')));
  const jersey = photoPlane(photo, 0.56, 0.76, [134, 536, 584, 1170]);
  jersey.name = 'kaepernick-jersey-from-photo-2307';
  jersey.position.set(u, 1.70, 0.086);
  display.add(jersey);
  display.add(box([0.50, 0.34, 0.035], [u, 0.99, 0.04], mat('#473628')));
  const smallerPhoto = rectifiedPhoto(footballPhoto, 0.47, 0.31,
    [[64, 317], [409, 316], [412, 546], [113, 546]]);
  smallerPhoto.name = 'framed-football-photo-from-photo-2308';
  smallerPhoto.position.set(u, 0.99, 0.061);
  display.add(smallerPhoto);
  // Air return above the jersey in photo 0025.
  display.add(box([0.36, 0.17, 0.018], [u, 2.27, 0.04], white));
  display.add(box([0.31, 0.12, 0.002], [u, 2.27, 0.051], black));
  for (let i = 0; i < 13; i++) {
    display.add(box([0.008, 0.115, 0.003], [u - 0.147 + i * 0.0245, 2.27, 0.054], white));
  }
}

function addComicAboveDoor(wall: Wall, photo: THREE.Texture) {
  const print = new THREE.Group();
  print.name = 'comic-print-above-door';
  print.applyMatrix4(wallMatrix(wall.def));
  wall.group.add(print);
  const u = (wall.def.openings[0].u0 + wall.def.openings[0].u1) / 2;
  // The room scan leaves the doorway empty; the reference photo shows a
  // closed, plain white leaf with its brass lever on the bookcase side.
  const door = new THREE.Group();
  door.name = 'closed-office-door';
  print.add(door);
  door.add(box([0.73, 2.015, 0.035], [u, 1.008, 0.02], mat('#ecebe6')));
  const brass = mat('#ae8a35', 0.35, 0.65);
  door.add(box([0.045, 0.11, 0.012], [u + 0.286, 0.88, 0.047], brass));
  door.add(box([0.10, 0.016, 0.025], [u + 0.249, 0.88, 0.059], brass));
  print.add(box([0.79, 0.27, 0.008], [u, 2.29, 0.028], white));
  const artwork = photoPlane(photo, 0.77, 0.25, [588, 77, 1460, 374]);
  artwork.name = 'comic-art-from-photo-2312';
  artwork.position.set(u, 2.29, 0.034);
  print.add(artwork);
}

export function addPhotoDetails(root: THREE.Group, walls: Wall[], monitorPhoto: THREE.Texture, jerseyPhoto: THREE.Texture, mapPhoto: THREE.Texture, leftShelfPhoto: THREE.Texture, rightShelfPhoto: THREE.Texture, posterPhoto: THREE.Texture, comicPhoto: THREE.Texture, footballPhoto: THREE.Texture, deskWallPhoto: THREE.Texture, chargeWallPhoto: THREE.Texture) {
  addRefinedDeskDetails(root, monitorPhoto);
  addDeskSideStorage(root);
  addDeskWallArt(walls[3], deskWallPhoto);
  addChargingWall(walls[1], chargeWallPhoto);
  addCurtains(walls[1]);
  addMapAlcove(walls[4], mapPhoto);
  addRefinedShelfContents(root, leftShelfPhoto, rightShelfPhoto, footballPhoto);
  addFramedJersey(walls[0], jerseyPhoto, posterPhoto, footballPhoto);
  addComicAboveDoor(walls[5], comicPhoto);
}
