import * as T from 'three';

type Rack = 'f' | 'b' | 'c';
type ShelfItem = {
  rack: Rack;
  row: number;
  name: string;
  layout: [number, number, number, number, number?, number?];
  color: string;
  outline: [number, number][];
  uv: [number, number, number, number];
};

let items: ShelfItem[] = [];
let fronts: T.MeshStandardMaterial;

export async function loadRackItems(base: string) {
  const location = base + '/rack-details';
  const [response, map] = await Promise.all([
    fetch(location + '/items.json'),
    new T.TextureLoader().loadAsync(location + '/items.jpg'),
  ]);
  if (!response.ok) throw new Error('Unable to load garage shelf inventory geometry.');
  items = await response.json();
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  fronts = new T.MeshStandardMaterial({ map, color: 0xb5b5b5, roughness: 0.88 });
}

/** Photo outlines describe the front of each solid. Depths are estimated from shelf clearance. */
export function addShelfItems(parent: T.Object3D, rack: Rack, row: number, cx: number,
  baseY: number, cz: number, width: number, clearance: number, depth: number) {
  for (const item of items.filter(item => item.rack === rack && item.row === row)) {
    const [center, widthFraction, heightFraction, depthFraction, lift = 0, forward = 0] = item.layout;
    const shape = new T.Shape(item.outline.map(([x, y]) => new T.Vector2(x, 1 - y)));
    const geometry = new T.ExtrudeGeometry(shape, {depth: 1, bevelEnabled: false});
    const [u, v, du, dv] = item.uv;
    const uv = geometry.attributes.uv;
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      uv.setXY(i, u + du * position.getX(i), v + dv * position.getY(i));
    }
    const side = new T.MeshStandardMaterial({color: item.color, roughness: 0.86});
    const mesh = new T.Mesh(geometry, [fronts, side]);
    mesh.name = item.name;
    mesh.scale.set(width * widthFraction, clearance * heightFraction, depth * depthFraction);
    mesh.position.set(cx + width * (center - 0.5 - widthFraction / 2),
      baseY + lift * clearance, cz + depth * (0.44 + forward - depthFraction));
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
  }
}
