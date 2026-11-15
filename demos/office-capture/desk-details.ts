import * as THREE from 'three';
import { box, cylinder, mesh, type V3 } from '../../packages/room-runtime/helpers';

// workstation.ts extrudes the slab to height, with a 3 mm top bevel.
// The parent group retains the original height - .76 integration convention.
const DESKTOP = 0.763;
const UP = new THREE.Vector3(0, 1, 0);

function material(color: string, roughness = 0.6, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function group(parent: THREE.Object3D, name: string, position: V3) {
  const result = new THREE.Group();
  result.name = name;
  result.position.set(...position);
  parent.add(result);
  return result;
}

/** Rounded XY profile with actual thickness, including on very thin devices. */
function rounded(width: number, height: number, depth: number, radius: number,
  finish: THREE.Material, position: V3 = [0, 0, 0]) {
  const x = width / 2, y = height / 2;
  const r = Math.min(radius, x, y);
  const shape = new THREE.Shape();
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y); shape.quadraticCurveTo(x, -y, x, -y + r);
  shape.lineTo(x, y - r); shape.quadraticCurveTo(x, y, x - r, y);
  shape.lineTo(-x + r, y); shape.quadraticCurveTo(-x, y, -x, y - r);
  shape.lineTo(-x, -y + r); shape.quadraticCurveTo(-x, -y, -x + r, -y);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: false, curveSegments: 8, steps: 1,
  });
  geometry.translate(0, 0, -depth / 2);
  const result = mesh(geometry, finish);
  result.position.set(...position);
  return result;
}

function flat(width: number, depth: number, thickness: number, radius: number,
  finish: THREE.Material, position: V3) {
  const result = rounded(width, depth, thickness, radius, finish, position);
  result.rotation.x = -Math.PI / 2;
  return result;
}

function rod(parent: THREE.Object3D, a: V3, b: V3, radius: number, finish: THREE.Material) {
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
  const direction = end.clone().sub(start);
  const result = mesh(new THREE.CylinderGeometry(radius, radius, direction.length(), 16), finish);
  result.position.copy(start.add(end).multiplyScalar(0.5));
  result.quaternion.setFromUnitVectors(UP, direction.normalize());
  parent.add(result);
  return result;
}

function beam(parent: THREE.Object3D, a: V3, b: V3, width: number, depth: number,
  finish: THREE.Material) {
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
  const direction = end.clone().sub(start);
  const result = box([width, direction.length(), depth], [0, 0, 0], finish);
  result.position.copy(start.add(end).multiplyScalar(0.5));
  result.quaternion.setFromUnitVectors(UP, direction.normalize());
  parent.add(result);
}

function cable(parent: THREE.Object3D, points: V3[], finish: THREE.Material, radius = 0.002) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  parent.add(mesh(new THREE.TubeGeometry(curve, 32, radius, 6, false), finish));
}

function labelTexture(draw: (ctx: CanvasRenderingContext2D) => void, width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  draw(canvas.getContext('2d')!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function addMonitor(parent: THREE.Group, photo: THREE.Texture,
  black: THREE.Material, metal: THREE.Material, rubber: THREE.Material) {
  const monitor = group(parent, 'curved-monitor-with-matched-casing', [0.04, 1.10, -0.275]);
  // All shell surfaces follow precisely the same parabolic curve as the old screen.
  const curve = (x: number) => 0.040 * (x / 0.51) ** 2;
  const shellGeometry = new THREE.BoxGeometry(1.06, 0.465, 0.045, 64, 8, 1);
  const p = shellGeometry.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const corner = Math.max(0, Math.abs(x) - 0.522);
    const limit = 0.2245 + Math.sqrt(Math.max(0, 0.008 ** 2 - corner ** 2));
    p.setXYZ(i, x, Math.max(-limit, Math.min(limit, y)), p.getZ(i) - 0.023 + curve(x));
  }
  shellGeometry.computeVertexNormals();
  monitor.add(mesh(shellGeometry, black, 'curved-rear-shell-and-bezel'));
  const geometry = new THREE.PlaneGeometry(1.02, 0.43, 64, 1);
  const positions = geometry.getAttribute('position'), uv = geometry.getAttribute('uv');
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), y = positions.getY(i);
    positions.setZ(i, curve(x) + 0.0007);
    // Inner screen corners in IMG_2306, expressed in the reference preview.
    // Interpolate the photographed quadrilateral onto the curved display.
    const s = x / 1.02 + 0.5, t = 0.5 - y / 0.43;
    const topX = 405 + s * (1372 - 405), bottomX = 424 + s * (1336 - 424);
    const topY = 408 + s * (426 - 408), bottomY = 764 + s * (782 - 764);
    uv.setXY(i, (topX * (1 - t) + bottomX * t) / 1824,
      1 - (topY * (1 - t) + bottomY * t) / 1368);
  }
  geometry.computeVertexNormals();
  const screen = mesh(geometry, new THREE.MeshBasicMaterial({ map: photo, toneMapped: false }), 'original-photo-screen');
  screen.castShadow = false;
  monitor.add(screen);
  monitor.add(rounded(0.22, 0.18, 0.035, 0.018, black, [0, -0.035, -0.056]));
  for (let i = 0; i < 23; i++) {
    monitor.add(box([0.004, 0.025, 0.001], [-0.165 + i * 0.015, 0.16, -0.044], rubber));
  }
  const logo = labelTexture(ctx => {
    ctx.fillStyle = '#1c1e20'; ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#adb1b4'; ctx.textAlign = 'center'; ctx.font = '30px sans-serif';
    ctx.fillText('DELL', 128, 44);
  }, 256, 64);
  const badge = mesh(new THREE.PlaneGeometry(0.028, 0.007), new THREE.MeshBasicMaterial({ map: logo }));
  badge.position.set(0, -0.225, 0.001); monitor.add(badge);

  // Offset rear foot and articulated support follow the right-hand base visible in 2306.
  const support = group(parent, 'monitor-offset-foot-and-rear-arm', [0, DESKTOP, 0]);
  support.add(flat(0.235, 0.155, 0.012, 0.015, rubber, [0.43, 0.006, -0.31]));
  support.add(flat(0.223, 0.145, 0.012, 0.018, black, [0.43, 0.018, -0.31]));
  beam(support, [0.43, 0.024, -0.35], [0.43, 0.205, -0.365], 0.045, 0.042, black);
  beam(support, [0.43, 0.195, -0.365], [0.22, 0.25, -0.36], 0.036, 0.036, metal);
  beam(support, [0.22, 0.25, -0.36], [0.04, 0.302, -0.345], 0.035, 0.035, black);
  for (const point of [[0.43, 0.195, -0.365], [0.22, 0.25, -0.36], [0.04, 0.302, -0.345]] as V3[]) {
    rod(support, [point[0], point[1], point[2] - 0.021], [point[0], point[1], point[2] + 0.021], 0.027, black);
  }
  cable(support, [[0.04, 0.27, -0.345], [0.16, 0.12, -0.365], [0.39, 0.06, -0.36], [0.59, 0.01, -0.29]], rubber);

  const webcam = group(monitor, 'webcam-and-bezel-clip', [0, 0.247, 0.005]);
  webcam.add(box([0.032, 0.016, 0.045], [0, -0.01, -0.014], rubber));
  webcam.add(box([0.03, 0.023, 0.006], [0, -0.016, 0.01], black));
  webcam.add(rounded(0.103, 0.033, 0.030, 0.012, black, [0, 0.012, -0.005]));
  webcam.add(rounded(0.095, 0.027, 0.002, 0.010, rubber, [0, 0.012, 0.011]));
  rod(webcam, [0.01, 0.012, 0.012], [0.01, 0.012, 0.015], 0.010, metal);
  rod(webcam, [0.01, 0.012, 0.015], [0.01, 0.012, 0.016], 0.007,
    material('#142737', 0.13, 0.4));
  rod(webcam, [0.029, 0.012, 0.012], [0.029, 0.012, 0.014], 0.0017, material('#86a284'));
}

function addKeyboard(parent: THREE.Group, silver: THREE.Material, black: THREE.Material) {
  const keyboard = group(parent, 'full-keyboard-with-navigation-and-number-pad', [0.01, DESKTOP + 0.004, 0.075]);
  keyboard.add(flat(0.46, 0.125, 0.010, 0.008, silver, [0, 0.005, 0]));
  const keys: { x: number; z: number; width: number; depth: number; text: string }[] = [];
  const unit = 0.0188;
  const row = (z: number, labels: string[], widths: number[] = []) => {
    let x = -0.221;
    labels.forEach((text, i) => {
      const width = (widths[i] ?? 1) * unit;
      keys.push({ x: x + width / 2, z, width: width - 0.003, depth: 0.0145, text });
      x += width;
    });
  };
  row(-0.048, ['esc', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'], [1.5]);
  row(-0.029, ['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '−', '=', 'delete'], [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5]);
  row(-0.010, ['tab', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\'], [1.5]);
  row(0.009, ['caps', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'", 'return'], [1.7, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.8]);
  row(0.028, ['shift', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', 'shift'], [2.2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.3]);
  row(0.047, ['fn', 'ctrl', 'opt', 'cmd', '', 'cmd', 'opt'], [1, 1.2, 1.2, 1.5, 6.9, 1.5, 1.2]);
  const extra = (x: number, z: number, text: string, w = 1) => keys.push({ x, z, text, width: unit * w - 0.003, depth: 0.0145 });
  [['ins', 'home', '↑'], ['del', 'end', '↓']].forEach((r, j) => r.forEach((t, i) => extra(0.073 + i * unit, -0.029 + j * 0.019, t)));
  extra(0.092, 0.028, '↑');
  ['←', '↓', '→'].forEach((t, i) => extra(0.073 + i * unit, 0.047, t));
  const numbers = [['clear', '=', '/', '*'], ['7', '8', '9', '−'], ['4', '5', '6', '+'], ['1', '2', '3', 'enter']];
  numbers.forEach((r, j) => r.forEach((t, i) => extra(0.151 + i * unit, -0.048 + j * 0.023, t)));
  extra(0.1604, 0.047, '0', 2); extra(0.1886, 0.047, '.'); extra(0.2074, 0.047, 'enter');
  // Batch keycaps; the printed legends are one transparent atlas above the caps.
  const prototype = flat(1, 1, 0.0024, 0.06, black, [0, 0, 0]);
  prototype.geometry.rotateX(-Math.PI / 2);
  const caps = new THREE.InstancedMesh(prototype.geometry, black, keys.length);
  const matrix = new THREE.Matrix4();
  keys.forEach((key, i) => {
    matrix.compose(new THREE.Vector3(key.x, 0.0112, key.z), new THREE.Quaternion(), new THREE.Vector3(key.width, 1, key.depth));
    caps.setMatrixAt(i, matrix);
  });
  caps.castShadow = caps.receiveShadow = true; keyboard.add(caps);
  const legends = labelTexture(ctx => {
    ctx.fillStyle = '#dbdfe0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    keys.forEach(key => {
      ctx.font = `${key.text.length > 2 ? 10 : 14}px sans-serif`;
      ctx.fillText(key.text, (key.x / 0.46 + 0.5) * 1536, (key.z / 0.125 + 0.5) * 416);
    });
  }, 1536, 416);
  const printing = mesh(new THREE.PlaneGeometry(0.46, 0.125), new THREE.MeshBasicMaterial({
    map: legends, transparent: true, depthWrite: false,
  }));
  printing.rotation.x = -Math.PI / 2; printing.position.y = 0.0125;
  printing.castShadow = false; keyboard.add(printing);
}

function addPanelLight(parent: THREE.Group, x: number, black: THREE.Material,
  metal: THREE.Material, rubber: THREE.Material) {
  const left = x < 0;
  const stand = group(parent, left ? 'left-panel-light' : 'right-panel-light', [x, DESKTOP, -0.365]);
  stand.add(flat(0.065, 0.072, 0.008, 0.012, black, [0, 0.004, 0]));
  stand.add(box([0.018, 0.058, 0.018], [0, -0.023, -0.036], black));
  stand.add(box([0.065, 0.008, 0.055], [0, -0.049, -0.014], black));
  rod(stand, [0, -0.055, 0], [0, -0.035, 0], 0.007, metal);
  const sections: [number, number, number][] = [[0.008, 0.31, 0.014], [0.285, 0.49, 0.011], [0.465, 0.595, 0.0085]];
  sections.forEach(([bottom, top, radius]) => {
    rod(stand, [0, bottom, 0], [0, top, 0], radius, black);
    rod(stand, [0, top - 0.020, 0], [0, top + 0.005, 0], radius + 0.005, rubber);
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5, r = radius + 0.005;
      rod(stand, [Math.cos(a) * r, top - 0.017, Math.sin(a) * r],
        [Math.cos(a) * r, top + 0.002, Math.sin(a) * r], 0.001, black);
    }
  });
  rod(stand, [-0.016, 0.606, 0], [0.016, 0.606, 0], 0.014, black);
  rod(stand, [0, 0.60, 0], [0, 0.633, 0], 0.007, metal);
  const head = group(stand, 'rounded-panel-housing-and-diffuser', [0, 0.766, 0]);
  head.rotation.set(-0.07, left ? 0.12 : -0.22, left ? 0.025 : 0.20);
  head.add(rounded(0.365, 0.275, 0.034, 0.050, black));
  head.add(rounded(0.347, 0.257, 0.003, 0.044, rubber, [0, 0, 0.018]));
  head.add(rounded(0.333, 0.243, 0.003, 0.039, new THREE.MeshStandardMaterial({
    color: '#f5f0df', roughness: 0.72, emissive: '#fff1d7', emissiveIntensity: 0.18,
  }), [0, 0, 0.020]));
  head.add(rounded(0.11, 0.08, 0.012, 0.012, black, [0, -0.02, -0.021]));
  for (let i = 0; i < 13; i++) {
    head.add(box([0.004, 0.075, 0.001], [-0.123 + i * 0.0205, 0.025, -0.0175], rubber));
  }
  // Socket reaches the pivot even when the diffuser is tilted.
  rod(stand, [0, 0.621, 0], [0, 0.647, 0], 0.009, black);
  cable(stand, [[0.035, 0.69, -0.025], [0.03, 0.60, -0.02], [0.019, 0.35, -0.005], [0.02, 0.01, -0.03]], rubber, 0.0018);
}

function addMicrophone(parent: THREE.Group, black: THREE.Material, metal: THREE.Material,
  rubber: THREE.Material) {
  const boom = group(parent, 'low-articulated-microphone-boom', [0, DESKTOP, 0]);
  boom.add(flat(0.065, 0.07, 0.008, 0.012, black, [-0.39, 0.004, -0.35]));
  boom.add(box([0.05, 0.052, 0.014], [-0.39, -0.02, -0.39], black));
  boom.add(box([0.05, 0.008, 0.07], [-0.39, -0.046, -0.363], black));
  rod(boom, [-0.39, 0.008, -0.35], [-0.39, 0.102, -0.35], 0.018, black);
  const a: V3 = [-0.39, 0.10, -0.35], b: V3 = [-0.70, 0.115, -0.22], c: V3 = [-0.46, 0.061, 0.015];
  beam(boom, a, b, 0.030, 0.033, black);
  beam(boom, b, c, 0.035, 0.030, black);
  // Narrow inset side rails and three independent swivel hubs.
  beam(boom, [-0.695, 0.127, -0.217], [-0.46, 0.073, 0.015], 0.012, 0.034, metal);
  for (const p of [a, b, c]) {
    rod(boom, [p[0], p[1] - 0.023, p[2]], [p[0], p[1] + 0.023, p[2]], 0.024, black);
    boom.add(cylinder(0.011, 0.002, [p[0], p[1] + 0.025, p[2]], metal));
  }
  rod(boom, [-0.46, 0.065, 0.015], [-0.46, 0.118, 0.015], 0.011, black);
  const mic = group(boom, 'microphone-yoke-and-capsule', [-0.46, 0.17, 0.015]);
  // U-shaped yoke remains attached at both sides of the capsule.
  const yoke = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.048, 0.03, 0), new THREE.Vector3(-0.048, -0.03, 0),
    new THREE.Vector3(-0.03, -0.052, 0), new THREE.Vector3(0.03, -0.052, 0),
    new THREE.Vector3(0.048, -0.03, 0), new THREE.Vector3(0.048, 0.03, 0),
  ]);
  mic.add(mesh(new THREE.TubeGeometry(yoke, 28, 0.004, 8, false), metal));
  rod(mic, [-0.055, 0.03, 0], [0.055, 0.03, 0], 0.009, black);
  const capsule = group(mic, 'tilted-mic-body-and-grille', [0, 0.03, 0]);
  capsule.rotation.x = 0.38;
  capsule.add(cylinder(0.034, 0.061, [0, -0.01, 0], black));
  capsule.add(mesh(new THREE.CapsuleGeometry(0.035, 0.025, 8, 24), material('#17191a', 0.96)));
  for (let i = 0; i < 12; i++) {
    const ring = mesh(new THREE.TorusGeometry(0.0352, 0.00055, 4, 32), rubber);
    ring.rotation.x = Math.PI / 2; ring.position.y = -0.012 + i * 0.003;
    capsule.add(ring);
  }
  cable(boom, [[-0.46, 0.15, 0.008], [-0.50, 0.08, 0.035], [-0.59, 0.065, -0.10], [-0.69, 0.11, -0.23], [-0.53, 0.07, -0.30], [-0.40, 0.015, -0.35]], rubber);
}

function addWatch(parent: THREE.Group, silver: THREE.Material, rubber: THREE.Material) {
  const watch = group(parent, 'blue-strap-watch-on-felt', [-0.045, DESKTOP + 0.004, 0.262]);
  watch.rotation.y = -0.14;
  const blue = material('#243f5a', 0.88);
  watch.add(flat(0.23, 0.022, 0.003, 0.006, blue, [0, 0.0015, 0]));
  watch.add(cylinder(0.024, 0.010, [0, 0.005, 0], silver));
  watch.add(cylinder(0.0218, 0.002, [0, 0.011, 0], rubber));
  const dialTexture = labelTexture(ctx => {
    ctx.fillStyle = '#13222a'; ctx.fillRect(0, 0, 256, 256);
    ctx.translate(128, 128); ctx.strokeStyle = '#dadacb';
    for (let i = 0; i < 60; i++) {
      ctx.save(); ctx.rotate(i * Math.PI / 30); ctx.lineWidth = i % 5 ? 1.5 : 5;
      ctx.beginPath(); ctx.moveTo(0, -108); ctx.lineTo(0, i % 5 ? -102 : -91); ctx.stroke(); ctx.restore();
    }
    ctx.lineCap = 'round'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-48, -41); ctx.lineTo(0, 0); ctx.lineTo(60, -68); ctx.stroke();
    ctx.strokeStyle = '#bd7255'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(20, 86); ctx.stroke();
  }, 256, 256);
  const dial = mesh(new THREE.CircleGeometry(0.0195, 48), new THREE.MeshBasicMaterial({ map: dialTexture }));
  dial.rotation.x = -Math.PI / 2; dial.position.y = 0.0122; watch.add(dial);
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12;
    watch.add(box([0.0015, 0.007, 0.0015], [Math.cos(a) * 0.024, 0.005, Math.sin(a) * 0.024], silver));
  }
  rod(watch, [0, 0.006, 0.022], [0, 0.006, 0.027], 0.004, silver);
  for (let i = 0; i < 8; i++) watch.add(cylinder(0.0012, 0.0003, [0.04 + i * 0.008, 0.0032, 0], rubber));
  for (const x of [-0.102, -0.089]) watch.add(flat(0.005, 0.026, 0.005, 0.002, blue, [x, 0.0025, 0]));
  for (const z of [-0.012, 0.012]) rod(watch, [-0.12, 0.002, z], [-0.108, 0.002, z], 0.0015, silver);
  rod(watch, [-0.12, 0.002, -0.012], [-0.12, 0.002, 0.012], 0.0015, silver);
}

/** Photo-guided accessories; replace the original addDeskDetails call with this. */
export function addRefinedDeskDetails(root: THREE.Group, screenPhoto: THREE.Texture) {
  const desk = root.getObjectByName('scan-object-table-3');
  if (!desk) return;
  const black = material('#101317', 0.58, 0.08);
  const rubber = material('#111417', 0.9);
  const metal = material('#24292d', 0.48, 0.7);
  const silver = material('#b8bcbc', 0.36, 0.72);
  const g = group(desk, 'refined-workstation-from-photos-2302-2306', [0, (desk.userData.measuredHeight as number) - 0.76, 0]);
  g.userData.reference = 'IMG_2302.jpeg / IMG_2306.jpeg; accessory dimensions estimated from photos';
  addMonitor(g, screenPhoto, black, metal, rubber);
  const felt = material('#535955', 0.98);
  g.add(flat(0.83, 0.35, 0.004, 0.013, felt, [0.13, DESKTOP + 0.002, 0.155]));
  g.add(flat(0.012, 0.027, 0.0008, 0.002, material('#995327'), [-0.278, DESKTOP + 0.0044, 0.13]));
  addKeyboard(g, silver, rubber);
  const trackpad = group(g, 'black-glass-trackpad', [0.43, DESKTOP + 0.004, 0.22]);
  trackpad.add(flat(0.16, 0.115, 0.005, 0.008, silver, [0, 0.0025, 0]));
  trackpad.add(flat(0.157, 0.112, 0.001, 0.007, material('#141a1e', 0.22, 0.15), [0, 0.0055, 0]));
  const mini = group(g, 'silver-mac-mini', [0.64, DESKTOP, -0.285]);
  mini.add(cylinder(0.065, 0.003, [0, 0.0015, 0], rubber));
  mini.add(flat(0.145, 0.145, 0.049, 0.022, silver, [0, 0.0275, 0]));
  mini.add(flat(0.137, 0.137, 0.001, 0.021, material('#a9aeae', 0.46, 0.65), [0, 0.0525, 0]));
  for (const x of [-0.035, -0.013]) mini.add(rounded(0.012, 0.004, 0.001, 0.002, rubber, [x, 0.019, 0.0727]));
  rod(mini, [0.017, 0.019, 0.072], [0.017, 0.019, 0.073], 0.003, rubber);
  rod(mini, [0.049, 0.014, 0.072], [0.049, 0.014, 0.073], 0.0012, material('#e6e9dc'));
  // Small inset top mark, represented by editable silhouette geometry.
  const emblem = new THREE.Shape();
  emblem.moveTo(0, 0.008); emblem.bezierCurveTo(-0.014, 0.018, -0.019, -0.006, -0.006, -0.013);
  emblem.bezierCurveTo(0, -0.010, 0.002, -0.014, 0.006, -0.012);
  emblem.bezierCurveTo(0.011, -0.010, 0.012, -0.005, 0.012, -0.004);
  emblem.bezierCurveTo(0.004, -0.002, 0.004, 0.005, 0.012, 0.007);
  emblem.bezierCurveTo(0.006, 0.014, 0.001, 0.009, 0, 0.008);
  const logo = mesh(new THREE.ShapeGeometry(emblem), metal);
  logo.rotation.x = -Math.PI / 2; logo.position.y = 0.0531; mini.add(logo);
  const leaf = flat(0.008, 0.003, 0.0003, 0.0015, metal, [0.002, 0.0531, -0.016]);
  leaf.rotation.y = -0.6; mini.add(leaf);

  const laptop = group(g, 'closed-dark-laptop', [-0.57, DESKTOP, 0.19]);
  laptop.rotation.y = -0.06;
  for (const x of [-0.15, 0.15]) for (const z of [-0.09, 0.09]) laptop.add(cylinder(0.008, 0.0015, [x, 0.00075, z], rubber));
  laptop.add(flat(0.405, 0.267, 0.009, 0.009, black, [0, 0.006, 0]));
  laptop.add(flat(0.404, 0.266, 0.0013, 0.009, rubber, [0, 0.01115, 0]));
  laptop.add(flat(0.405, 0.267, 0.004, 0.009, material('#30373b', 0.5, 0.25), [0, 0.0138, 0]));
  rod(laptop, [-0.16, 0.009, -0.13], [0.16, 0.009, -0.13], 0.0045, metal);
  laptop.add(rounded(0.042, 0.002, 0.001, 0.001, rubber, [0, 0.008, 0.1338]));
  for (const z of [-0.075, -0.048]) laptop.add(box([0.001, 0.003, 0.012], [-0.203, 0.006, z], rubber));

  const puck = group(g, 'white-oval-charging-puck', [0.43, DESKTOP, -0.155]);
  puck.rotation.y = -0.15;
  puck.add(flat(0.088, 0.065, 0.004, 0.030, rubber, [0, 0.002, 0]));
  puck.add(flat(0.092, 0.068, 0.019, 0.032, material('#e8e7df', 0.46), [0, 0.0135, 0]));
  puck.add(flat(0.079, 0.055, 0.002, 0.026, material('#929794', 0.58), [0, 0.024, -0.002]));
  for (let i = 0; i < 5; i++) puck.add(flat(0.0012, 0.010, 0.0004, 0.0005, rubber, [-0.008 + i * 0.004, 0.0252, -0.012]));
  puck.add(rounded(0.008, 0.0025, 0.001, 0.001, rubber, [0, 0.009, 0.0345]));
  cable(g, [[0.65, DESKTOP + 0.012, -0.35], [0.72, DESKTOP + 0.004, -0.32], [0.74, DESKTOP + 0.003, -0.23]], rubber);
  addWatch(g, silver, rubber);
  addPanelLight(g, -0.36, black, metal, rubber);
  addPanelLight(g, 0.80, black, metal, rubber);
  addMicrophone(g, black, metal, rubber);
}
