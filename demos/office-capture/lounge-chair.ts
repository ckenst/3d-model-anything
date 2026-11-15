import * as THREE from 'three';

// IMG_2314/2315: upright bouclé tub, a low continuous drum and a separate seat.
// Canonical scan bounds in metres; all placement belongs to the calling group.
const SCAN = [0.862, 0.794, 0.813] as const;
const ARM_END = 2.22;
const HALF_SHELL = 0.07;
type Surface = (u: number, v: number) => THREE.Vector3;

function mesh(name: string, geometry: THREE.BufferGeometry, material: THREE.Material) {
  const object = new THREE.Mesh(geometry, material);
  object.name = name;
  object.castShadow = object.receiveShadow = true;
  return object;
}

/** Indexed surface with metric UVs, and optional smooth periodic seam. */
function surface(nu: number, nv: number, point: Surface, uvSize: [number, number],
  reverse = false, periodic = false) {
  const positions: number[] = [], uvs: number[] = [], indices: number[] = [];
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      positions.push(...point(i / nu, j / nv).toArray());
      uvs.push(i / nu * uvSize[0], j / nv * uvSize[1]);
      if (i === nu || j === nv) continue;
      const a = j * (nu + 1) + i, b = a + nu + 1;
      if (reverse) indices.push(a, b, a + 1, a + 1, b, b + 1);
      else indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  if (periodic) {
    const normal = geometry.getAttribute('normal');
    for (let j = 0; j <= nv; j++) {
      const a = j * (nu + 1), b = a + nu;
      const n = new THREE.Vector3().fromBufferAttribute(normal, a)
        .add(new THREE.Vector3().fromBufferAttribute(normal, b)).normalize();
      normal.setXYZ(a, n.x, n.y, n.z);
      normal.setXYZ(b, n.x, n.y, n.z);
    }
  }
  return geometry;
}

function fabric(kind: 'boucle' | 'knit') {
  const colorCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  colorCanvas.width = colorCanvas.height = bumpCanvas.width = bumpCanvas.height = 256;
  const color = colorCanvas.getContext('2d')!;
  const bump = bumpCanvas.getContext('2d')!;
  color.fillStyle = kind === 'boucle' ? '#eeeae1' : '#225c7e';
  color.fillRect(0, 0, 256, 256);
  bump.fillStyle = '#777777';
  bump.fillRect(0, 0, 256, 256);
  let seed = 4137;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  if (kind === 'boucle') {
    for (let i = 0; i < 6400; i++) {
      const x = random() * 256, y = random() * 256;
      const radius = 0.5 + random() * 1.4;
      // Wrapped loops keep the tile seam from becoming a fabric seam.
      for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) {
        for (const ctx of [color, bump]) {
          ctx.strokeStyle = ctx === color ? 'rgba(151,145,132,.19)' : '#aaaaaa';
          ctx.lineWidth = 0.65;
          ctx.beginPath();
          ctx.ellipse(x + dx, y + dy, radius, radius * 0.72, i, 0, Math.PI * 1.8);
          ctx.stroke();
        }
      }
    }
  } else {
    // Paired yarn loops, about 4 mm per stitch, rather than isotropic noise.
    for (let y = -16; y <= 256; y += 16) for (let x = -16; x <= 256; x += 16) {
      for (const ctx of [color, bump]) {
        ctx.lineCap = 'round';
        ctx.lineWidth = 4;
        ctx.strokeStyle = ctx === color ? '#17425e' : '#444444';
        ctx.beginPath(); ctx.moveTo(x + 2, y + 2);
        ctx.quadraticCurveTo(x + 3, y + 9, x + 8, y + 13);
        ctx.quadraticCurveTo(x + 13, y + 9, x + 14, y + 2); ctx.stroke();
        ctx.lineWidth = 2;
        ctx.strokeStyle = ctx === color ? '#3f799a' : '#c6c6c6';
        ctx.beginPath(); ctx.moveTo(x + 3, y + 2);
        ctx.quadraticCurveTo(x + 5, y + 8, x + 8, y + 11);
        ctx.moveTo(x + 9, y + 11); ctx.lineTo(x + 13, y + 3); ctx.stroke();
      }
      if ((x / 16 + 3 * y / 16) % 17 === 0) {
        color.fillStyle = '#a9b6ae';
        color.fillRect(x + 6, y + 4, 1.5, 2.5);
      }
    }
  }
  const map = new THREE.CanvasTexture(colorCanvas);
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const texture of [map, bumpMap]) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.setScalar(kind === 'boucle' ? 10 : 15.625);
    texture.anisotropy = 4;
  }
  return new THREE.MeshPhysicalMaterial({
    map, bumpMap, bumpScale: kind === 'boucle' ? 0.00065 : 0.00085,
    roughness: 0.98, sheen: 0.25, sheenRoughness: 0.95,
    sheenColor: new THREE.Color(kind === 'boucle' ? '#fffaf1' : '#80b3c5'),
  });
}

function shellFrame(theta: number) {
  const rx = SCAN[0] / 2 - HALF_SHELL;
  const rz = SCAN[2] / 2 - HALF_SHELL;
  return {
    center: new THREE.Vector3(rx * Math.sin(theta), 0, -rz * Math.cos(theta)),
    outward: new THREE.Vector3(Math.sin(theta) / rx, 0, -Math.cos(theta) / rz).normalize(),
    tangent: new THREE.Vector3(rx * Math.cos(theta), 0, rz * Math.sin(theta)).normalize(),
    top: 0.786 - 0.181 * Math.pow(Math.abs(theta) / ARM_END, 1.65),
  };
}

/** The throw uses this exact shell section, including its round crown. */
function shellPoint(theta: number, s: number) {
  const frame = shellFrame(theta);
  let d: number, y: number, normal: THREE.Vector3;
  if (s < 0.28) {
    y = THREE.MathUtils.lerp(0.28, frame.top - HALF_SHELL, s / 0.28);
    // Bury the lower join inside the drum instead of overlapping coplanar faces.
    d = HALF_SHELL - 0.004 * (1 - THREE.MathUtils.smoothstep(y, 0.28, 0.37));
    normal = frame.outward.clone();
  } else if (s < 0.56) {
    const angle = (s - 0.28) / 0.28 * Math.PI;
    d = HALF_SHELL * Math.cos(angle);
    y = frame.top - HALF_SHELL + HALF_SHELL * Math.sin(angle);
    normal = frame.outward.clone().multiplyScalar(Math.cos(angle));
    normal.y = Math.sin(angle);
  } else if (s < 0.86) {
    d = -HALF_SHELL;
    y = THREE.MathUtils.lerp(frame.top - HALF_SHELL, 0.28, (s - 0.56) / 0.30);
    normal = frame.outward.clone().negate();
  } else {
    const angle = (s - 0.86) / 0.14 * Math.PI;
    d = -HALF_SHELL * Math.cos(angle);
    y = 0.28 - 0.03 * Math.sin(angle);
    normal = new THREE.Vector3(0, -1, 0);
  }
  return { point: frame.center.addScaledVector(frame.outward, d).setY(y), normal };
}

function addShell(group: THREE.Group, material: THREE.Material) {
  group.add(mesh('continuous-u-shaped-boucle-shell', surface(112, 80,
    (u, v) => shellPoint((u * 2 - 1) * ARM_END, v).point, [1.6, 1.05], true), material));
  // Close the fronts with sewn, rounded ends; no separate intersecting spheres.
  for (const side of [-1, 1]) {
    const theta = side * ARM_END, frame = shellFrame(theta);
    const centerY = (0.28 + frame.top) / 2;
    group.add(mesh(`rounded-arm-front-${side}`, surface(80, 14, (u, v) => {
      const angle = v * Math.PI / 2;
      const p = shellPoint(theta, u).point;
      const center = frame.center.clone().setY(centerY);
      return p.sub(center).multiplyScalar(Math.cos(angle)).add(center)
        .addScaledVector(frame.tangent, side * 0.058 * Math.sin(angle));
    }, [0.8, 0.09], side < 0, true), material));
  }
}

function addBaseAndSeat(group: THREE.Group, material: THREE.Material) {
  // Upright barrel sides, with small bottom/top rolls instead of an ellipsoid.
  const rings = [
    [0, 0.018], [0.91, 0.018], [0.975, 0.028], [0.995, 0.052],
    [1, 0.088], [1, 0.286], [0.996, 0.317], [0.975, 0.344],
    [0.92, 0.352], [0, 0.352],
  ];
  group.add(mesh('continuous-rounded-upholstered-drum', surface(128, rings.length - 1, (u, v) => {
    const [r, y] = rings[Math.round(v * (rings.length - 1))];
    const a = u * 2 * Math.PI;
    return new THREE.Vector3(SCAN[0] / 2 * r * Math.sin(a), y, -SCAN[2] / 2 * r * Math.cos(a));
  }, [2.62, 0.4], true, true), material));

  const outline = new THREE.Shape();
  outline.moveTo(0, 0.394);
  outline.bezierCurveTo(0.22, 0.394, 0.372, 0.29, 0.33, 0.15);
  outline.bezierCurveTo(0.293, 0.04, 0.274, -0.10, 0.24, -0.17);
  outline.bezierCurveTo(0.18, -0.27, -0.18, -0.27, -0.24, -0.17);
  outline.bezierCurveTo(-0.274, -0.10, -0.293, 0.04, -0.33, 0.15);
  outline.bezierCurveTo(-0.372, 0.29, -0.22, 0.394, 0, 0.394);
  const contour = outline.getSpacedPoints(128);
  const seatRings = [
    [0, 0.344], [0.93, 0.344], [0.985, 0.354], [1, 0.373],
    [0.985, 0.395], [0.94, 0.409], [0.70, 0.416], [0.35, 0.410], [0, 0.409],
  ];
  group.add(mesh('inset-d-shaped-seat-cushion', surface(128, seatRings.length - 1, (u, v) => {
    const [r, y] = seatRings[Math.round(v * (seatRings.length - 1))];
    const p = contour[Math.round(u * 128)];
    return new THREE.Vector3(p.x * r, y, (p.y - 0.05) * r + 0.05);
  }, [1.9, 0.65], false, true), material));

  const seamMaterial = new THREE.MeshStandardMaterial({ color: '#d9d5cb', roughness: 1 });
  const seam = new THREE.CatmullRomCurve3(contour.slice(0, -1).map(p =>
    new THREE.Vector3(p.x * 0.995, 0.381, (p.y - 0.05) * 0.995 + 0.05)), true);
  group.add(mesh('seat-edge-upholstery-seam', new THREE.TubeGeometry(seam, 144, 0.0011, 5, true), seamMaterial));
  const foot = mesh('recessed-dark-plinth', new THREE.CylinderGeometry(0.29, 0.29, 0.02, 64),
    new THREE.MeshStandardMaterial({ color: '#393735', roughness: 0.95 }));
  foot.position.y = 0.01;
  group.add(foot);
}

function throwPoint(u: number, v: number, offset = 0) {
  // A wider right shoulder matches the visible cream edge in IMG_2314.
  const theta = THREE.MathUtils.lerp(-1.18, 1.38, u);
  const start = 0.105 + 0.014 * Math.sin(u * 9);
  const end = 0.727 + 0.021 * Math.sin(u * 8 + 0.4) + 0.012 * Math.sin(u * 19);
  const s = THREE.MathUtils.lerp(start, end, v);
  const support = shellPoint(theta, s);
  const overCrown = Math.exp(-Math.pow((s - 0.42) / 0.09, 2));
  const fold = Math.pow(0.5 + 0.5 * Math.sin(u * Math.PI * 15 + v * 1.7), 3);
  // Positive clearance on BOTH sides of the crown, also under fold troughs.
  // The underside remains at least 2.5 mm outside the supporting shell.
  const clearance = 0.005 + (0.003 + 0.008 * (1 - overCrown)) * fold;
  return support.point.addScaledVector(support.normal, clearance + offset);
}

function addThrow(group: THREE.Group) {
  const blue = fabric('knit');
  const throwGroup = new THREE.Group();
  throwGroup.name = 'blue-knit-throw-with-cream-binding';
  throwGroup.userData.physics = { type: 'none' };
  group.add(throwGroup);
  throwGroup.add(mesh('throw-outer-folded-surface', surface(112, 88,
    (u, v) => throwPoint(u, v), [0.88, 0.70], true), blue));
  throwGroup.add(mesh('throw-fabric-underside', surface(112, 88,
    (u, v) => throwPoint(u, v, -0.0025), [0.88, 0.70]), blue));

  const edges: Array<(t: number, inset: number) => [number, number]> = [
    (t, inset) => [t, inset], (t, inset) => [t, 1 - inset],
    (t, inset) => [inset, t], (t, inset) => [1 - inset, t],
  ];
  const cream = new THREE.MeshStandardMaterial({
    color: '#d8cfb1', roughness: 1, bumpMap: blue.bumpMap, bumpScale: 0.0006,
    side: THREE.DoubleSide,
  });
  // Binding is another sampling of the draped surface: never a straight strip
  // bridging across folds. Closed edge walls give the cloth actual thickness.
  edges.forEach((edge, i) => {
    const wall = surface(112, 1, (u, v) => {
      const [s, t] = edge(u, 0);
      return throwPoint(s, t, -0.0025 * v);
    }, [i < 2 ? 0.88 : 0.70, 0.0025], i === 1 || i === 2);
    throwGroup.add(mesh(`throw-bound-edge-${i}`, wall, blue));
    throwGroup.add(mesh(`cream-knit-border-${i}`, surface(112, 3, (u, v) => {
      const [s, t] = edge(u, 0.011 + v * 0.009);
      return throwPoint(s, t, 0.00065);
    }, [i < 2 ? 0.88 : 0.70, 0.006]), cream));
  });
}

/** Add chair AND throw at floor zero, centred in X/Z, with +Z facing forward.
 * Call instead of both addLoungeChair and addLoungeDetails to avoid duplicates.
 * The 0.862 × 0.794 × 0.813 m scan sets the envelope; seam/fold details are
 * photo-guided approximations. Cloth thickness extends slightly past the shell.
 */
export function addRefinedLoungeChair(parent: THREE.Group, size: number[]) {
  const chair = new THREE.Group();
  chair.name = 'refined-boucle-lounge-chair';
  chair.scale.set(size[0] / SCAN[0], size[1] / SCAN[1], size[2] / SCAN[2]);
  const boucle = fabric('boucle');
  addBaseAndSeat(chair, boucle);
  addShell(chair, boucle);
  addThrow(chair);
  parent.add(chair);
}
