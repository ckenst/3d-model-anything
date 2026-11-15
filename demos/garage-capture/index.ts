import { loadRackItems } from './rack-items';
import * as T from 'three';
import { buildMiddleItems } from './middle-items';
import { buildOverhead, overheadLights } from './overhead';
import { buildGarageDoor, garageDoorHeight } from './garage-door';
import { buildWorkshopItem, addWorkshopWallDetails } from './workshop-wall';
import { cornerDoor, addStorageWallDetails } from './storage-wall';
import { addDoorSideStorage } from './door-side-storage';
import { buildLaundryItem, addLaundryWallDetails } from './laundry-wall';
import { PLYLoader } from 'three/addons/loaders/PLYLoader.js';
import { wallMatrix, wallShape, type WallDef } from '../../packages/room-runtime/walls';
import type { RoomModule, V3 } from '../../packages/room-runtime/types';

type Opening = { kind: string; u0: number; u1: number; v0: number; v1: number };
type Capture = {
  transform: { worldToRoom: number[] }; polygon: [number, number][];
  walls: { index: number; origin: V3; u: V3; n: V3; length: number; height: number; openings: Opening[] }[];
  objects: { category: string; center: V3; size: V3; rotY: number }[];
  photos: { position: number[]; forward: number[]; up: number[]; fovY: number; aspect: number }[];
};
const base = '/data/captures/garage';
const eave = 2.833, ridge = 4.26;
const mat = (color: string, roughness = 0.85) => new T.MeshStandardMaterial({ color, roughness });
function block(parent: T.Object3D, name: string, size: V3, position: V3, material: T.Material) {
  const m = new T.Mesh(new T.BoxGeometry(...size), material);
  m.name = name; m.position.set(...position); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
function beam(parent: T.Object3D, name: string, a: V3, b: V3, width: number, depth: number, material: T.Material) {
  const start = new T.Vector3(...a), end = new T.Vector3(...b), delta = end.clone().sub(start);
  const m = block(parent, name, [width, delta.length(), depth], start.add(end).multiplyScalar(.5).toArray() as V3, material);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0), delta.normalize());
}
function panel(parent: T.Object3D, name: string, points: V3[], material: T.Material) {
  const g = new T.BufferGeometry().setFromPoints(points.map(p => new T.Vector3(...p)));
  g.setIndex(points.length === 3 ? [0,1,2] : [0,1,2,0,2,3]); g.computeVertexNormals();
  const m = new T.Mesh(g, material); m.name = name; m.receiveShadow = true; parent.add(m);
}
export const garageCapture: RoomModule = {
  id: 'garage-capture', label: 'Garage · local capture',
  async build() {
    const response = await fetch(`${base}/room.json`);
    if (!response.ok) throw new Error('Garage capture missing: restore data/captures/garage.');
    const scan: Capture = await response.json();
    await loadRackItems(base);
    // Preserve original capture JSON. Add the photo-confirmed omission to this model only.
    scan.walls = scan.walls.map(w => w.index === 1 ? {...w, openings:[...w.openings, cornerDoor]} : w);
    scan.walls = scan.walls.map(w => w.index === 2 ? {...w, openings:w.openings.map(o=>o.u1-o.u0>3?{...o,v1:garageDoorHeight}:o)} : w);
    const group = new T.Group(); group.name = 'garage-editable-model';
    const paint = mat('#d8cbb8'), white = mat('#e8e8e2'), metal = mat('#555a5b', .45), wood = mat('#745039'), blue = mat('#16448b');
    paint.side = wood.side = T.DoubleSide;
    // RoomPlan's 4.23 m wall estimates reach the ridge. Mesh/photos show 2.83 m eaves.
    const walls = scan.walls.map(w => {
      const def: WallDef = { ...w, name: `garage-wall-${w.index}`, origin: new T.Vector3(...w.origin), u: new T.Vector3(...w.u), n: new T.Vector3(...w.n), thickness: .12, height: eave, panels: [], crown: false, ext: [0,0], openings: w.openings.map(o=>({...o,kind:'rect' as const})) };
      const g = new T.Group(); g.name = def.name;
      const geometry = new T.ExtrudeGeometry(wallShape(def,0),{depth:.12,bevelEnabled:false}); geometry.translate(0,0,-.12);
      const face = new T.Mesh(geometry,paint); face.receiveShadow = true; g.add(face);
      if (w.index >= 2) panel(g,'gable',[[0,eave,0],[w.length,eave,0],[w.length/2,ridge,0]],paint);
      for (const o of w.openings) {
        if (w.index === 1 && o === cornerDoor) continue; // Detailed six-panel door below.
        const width=o.u1-o.u0, height=o.v1-o.v0;
        if (width>3) {
          buildGarageDoor(g,o);
        } else {
          block(g,'personnel-door',[width-.03,height-.02,.045],[(o.u0+o.u1)/2,height/2,-.015],white);
          block(g,'door-handle',[.10,.035,.045],[o.u1-.13,1,.045],metal);
        }
      }
      g.applyMatrix4(wallMatrix(def)); group.add(g); return { def, group:g };
    });
    addStorageWallDetails(walls[1].group);
    addDoorSideStorage(walls[1].group);
    addWorkshopWallDetails(walls[0].group);
    const floor = new T.Shape(scan.polygon.map(([x,z])=>new T.Vector2(x,-z)));
    const floorMesh = new T.Mesh(new T.ShapeGeometry(floor).rotateX(-Math.PI/2),mat('#8e8877'));
    floorMesh.name='concrete-floor'; floorMesh.receiveShadow=true; group.add(floorMesh);
    const roof = buildOverhead(eave,ridge); group.add(roof);
    group.add(buildMiddleItems());
    // Named, separately editable components stay inside their measured object bounds.
    scan.objects.forEach((o,i)=>{
      // Photo-guided totes, cartons and slatted frame replace this ambiguous scan box.
      if(i===5 || i===3)return;
      const item = new T.Group(); item.name=`${o.category}-${i}`; item.position.set(o.center[0],o.center[1]-o.size[1]/2,o.center[2]); item.rotation.y=o.rotY;
      item.userData.measurement={...o}; item.userData.detail='Photo-guided approximation within RoomPlan bounds';
      const [w,h,d]=o.size;
      if(buildWorkshopItem(item,i,o.size) || buildLaundryItem(item,i,o.size)) {
        // Replaces the schematic object with photo-guided editable components.
      } else if(o.category==='washerDryer') {
        for(const x of [-w/4,w/4]) {
          block(item,'laundry-appliance',[w/2-.025,h-.12,d],[x,(h-.12)/2,0],white);
          block(item,'control-panel',[w/2-.03,.15,.13],[x,h-.075,-d/2+.07],white);
          for(let n=0;n<3;n++) block(item,'control-knob',[.035,.035,.025],[x+(n-1)*.13,h-.06,-d/2+.15],metal);
          block(item,'top-lid',[w/2-.13,.018,d*.65],[x,h-.11,.03],white);
        }
      } else if(o.category==='refrigerator'||i===7||i===8||i===9||i===10) {
        const surface=i===10?blue:white;
        block(item,'cabinet-body',[w,h,d],[0,h/2,0],surface);
        const count=i===10?7:2;
        for(let n=0;n<count;n++) {
          block(item,'front-panel',[i===10?w-.035:w/2-.014,i===10?h/count-.014:h-.03,.018],[i===10?0:(n-.5)*w/2,i===10?(n+.5)*h/count:h/2,d/2+.012],surface);
          block(item,'handle',[i===10?w*.85:.025,.025,i===10?.025:.04],[i===10?0:(n-.5)*.12,i===10?(n+.8)*h/count:h*.5,d/2+.035],metal);
        }
      } else if(o.category==='chair') {
        block(item,'seat',[w,.05,d*.8],[0,.45,0],white);block(item,'back',[w,h-.45,.04],[0,(h+.45)/2,-d*.4],white);
        for(const x of [-w*.4,w*.4])for(const z of [-d*.35,d*.35])block(item,'leg',[.035,.45,.035],[x,.225,z],white);
      } else {
        for(const x of [-w/2+.02,w/2-.02])for(const z of [-d/2+.02,d/2-.02])block(item,'rack-upright',[.035,h,.035],[x,h/2,z],metal);
        const levels=Math.max(3,Math.round(h/.42));
        for(let s=0;s<levels;s++) {
          const y=.06+s*(h-.12)/(levels-1);block(item,'shelf',[w,.025,d],[0,y,0],metal);
          if(s<levels-1)for(let n=0;n<3;n++)block(item,'stored-bin',[w/3-.045,Math.min(.26,h/levels*.72),d*.8],[(n-1)*w/3,y+.15,0],mat(['#aaa9a1','#454b4e','#9f855f'][(i+n+s)%3]));
        }
      }
      // Wall storage follows cutaway visibility.
      const wallIndex=Math.abs(o.center[0])>2 ? (o.center[0]<0?0:1) : o.center[2]>2?3:-1;
      if(wallIndex>=0){group.updateMatrixWorld(true);walls[wallIndex].group.attach(item);}else group.add(item);
    });
    group.updateMatrixWorld(true);
    addLaundryWallDetails(walls[3].group);
    const lights=new T.Group();lights.add(new T.HemisphereLight('#e1e8ed','#8b7358',1.2));
    for(const [x,y,z] of overheadLights) {
      const light=new T.PointLight('#fff3dc',40,9,2);light.position.set(x,y-.08,z);light.castShadow=true;light.shadow.mapSize.set(1024,1024);light.shadow.bias=-.00015;light.shadow.normalBias=.012;lights.add(light);
    }
    return { group,lights,walls,ceiling:[roof],wallTop:ridge,exposure:1.05,
      render:{ao:{radius:.25,intensity:.8},envSize:128,envBounces:1},
      camera:{orbit:[8,7,9],target:[0,1.2,0],walk:[0,1.6,1],walkLook:[0,1.4,-3]},
      environment:{center:[0,1.4,0],intensity:.45},
      walkable:(x,z)=>Math.abs(x)<2.7&&Math.abs(z)<3.25,
      layout:{note:'Measured footprint and object bounds; roof corrected using LiDAR and photos. Small stored items are approximate.',polygon:scan.polygon,walls:scan.walls.map(w=>({a:[w.origin[0],w.origin[2]],b:[w.origin[0]+w.u[0]*w.length,w.origin[2]+w.u[2]*w.length],u:[w.u[0],w.u[2]],length:w.length,openings:w.openings})),objects:scan.objects.map(o=>({...o,center:[o.center[0],o.center[2]]}))},
      photos:scan.photos.map((p,i)=>({...p,url:`${base}/photos/${String(i).padStart(4,'0')}.jpg`})),
      referenceAvailable:true,referenceKind:'scan',
      async loadReference(){
        const [geometry,response]=await Promise.all([new PLYLoader().loadAsync(`${base}/room-0.ply`),fetch(`${base}/room-0-colors.bin`)]);
        if(!response.ok)throw new Error('Garage scan color cache missing');
        const bytes=new Uint8Array(await response.arrayBuffer()),count=geometry.getAttribute('position').count;
        if(bytes.length!==count*3)throw new Error('Garage scan colors do not match mesh vertices');
        const colors=new Float32Array(bytes.length),color=new T.Color();
        for(let i=0;i<count;i++){color.setRGB(bytes[i*3]/255,bytes[i*3+1]/255,bytes[i*3+2]/255,T.SRGBColorSpace);color.toArray(colors,i*3);}
        geometry.setAttribute('color',new T.BufferAttribute(colors,3));geometry.applyMatrix4(new T.Matrix4().fromArray(scan.transform.worldToRoom));
        const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}));mesh.name='original-colored-lidar';return mesh;
      },
    };
  },
};
