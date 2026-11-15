import * as THREE from 'three';

const INCH = 0.0254;
const PLANK_WIDTH = 9 * INCH;
const PLANK_LENGTH = 60 * INCH;

function random(seed: number) {
  const value = Math.sin(seed * 91.113) * 43758.5453;
  return value - Math.floor(value);
}

export function woodPlankFloor(polygon: [number, number][]) {
  const xs = polygon.map(([x]) => x);
  const zs = polygon.map(([, z]) => z);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const scale = 600;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil((maxX - minX) * scale);
  canvas.height = Math.ceil((maxZ - minZ) * scale);
  const ctx = canvas.getContext('2d')!;
  const plankPixels = PLANK_WIDTH * scale;
  const lengthPixels = PLANK_LENGTH * scale;
  const colors = ['#85837c', '#8e8a82', '#88857d', '#969188', '#8c887e'];
  for (let column = 0; column < Math.ceil(canvas.width / plankPixels); column++) {
    const x = column * plankPixels;
    const boardStart = -((column * 0.5) % 1) * lengthPixels;
    for (let row = -1; row < Math.ceil(canvas.height / lengthPixels) + 1; row++) {
      const y = boardStart + row * lengthPixels;
      ctx.fillStyle = colors[Math.floor(random(column * 17 + row * 37 + 9) * colors.length)];
      ctx.fillRect(x, y, plankPixels, lengthPixels);
      // Fine, lengthwise oak grain and occasional nested growth rings.
      for (let grain = 0; grain < 26; grain++) {
        const gx = x + 5 + random(column * 211 + row * 53 + grain) * (plankPixels - 10);
        ctx.strokeStyle = grain % 3 ? 'rgba(68,62,55,.11)' : 'rgba(236,232,220,.14)';
        ctx.lineWidth = grain % 4 ? 0.8 : 1.5;
        ctx.beginPath();
        for (let step = 0; step <= 24; step++) {
          const gy = y + step * lengthPixels / 24;
          const wave = Math.sin(step * 0.62 + grain * 2.3 + row) * (1.5 + grain % 3);
          if (step === 0) ctx.moveTo(gx + wave, gy);
          else ctx.lineTo(gx + wave, gy);
        }
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(72,65,57,.17)';
      ctx.fillRect(x, y, plankPixels, 1.6);
    }
    ctx.fillStyle = 'rgba(72,65,57,.18)';
    ctx.fillRect(x, 0, 1.5, canvas.height);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;

  const shape = new THREE.Shape(polygon.map(([x, z]) => new THREE.Vector2(x, -z)));
  const geometry = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2);
  const positions = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < positions.count; i++) {
    uv.setXY(i, (positions.getX(i) - minX) / (maxX - minX),
      (positions.getZ(i) - minZ) / (maxZ - minZ));
  }
  uv.needsUpdate = true;
  const floor = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    map: texture, color: '#9a9a9a', roughness: 0.85, side: THREE.DoubleSide,
  }));
  floor.name = 'wood-plank-floor-9x60in';
  floor.castShadow = false;
  floor.userData.plankSizeMeters = [PLANK_WIDTH, PLANK_LENGTH];
  return floor;
}
