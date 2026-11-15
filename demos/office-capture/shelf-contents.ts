import * as THREE from 'three';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import { box, cushion, cylinder, lathe, mesh, tube, type V3 } from '../../packages/room-runtime/helpers';
import { openBaySpans } from './measured-shelving';

type Crop = [number, number, number, number];
type Point = [number, number];
const material = (color: string, roughness = 0.7, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

// Reference coordinates refer to the 1824 × 1368 previews; UVs also work
// with the original, higher-resolution images. No whole-bay photo backdrops.
function photoFace(photo: THREE.Texture, w: number, h: number, crop: Crop) {
  const [l, t, r, b] = crop;
  const geometry = new THREE.PlaneGeometry(w, h);
  const uv = geometry.getAttribute('uv');
  uv.setXY(0, l / 1824, 1 - t / 1368); uv.setXY(1, r / 1824, 1 - t / 1368);
  uv.setXY(2, l / 1824, 1 - b / 1368); uv.setXY(3, r / 1824, 1 - b / 1368);
  return mesh(geometry, new THREE.MeshBasicMaterial({ map: photo, toneMapped: false }));
}

// Traced silhouettes retain the actual collectible's face. Their rear and side
// depths are photo-estimated, not a photogrammetric reconstruction.
function photoVolume(photo: THREE.Texture, outline: Point[], crop: Crop, w: number, h: number, depth: number, side: THREE.Material, name: string, relief = 0) {
  const [l, t, r, b] = crop;
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2((x - l) / (r - l) * w - w / 2, (b - y) / (b - t) * h)));
  let geometry: THREE.BufferGeometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: relief ? 0.004 : 0.0015, bevelThickness: 0.0015, bevelSegments: 3, curveSegments: 16 });
  if (relief) geometry = new TessellateModifier(0.012, 7).modify(geometry);
  const uv = geometry.getAttribute('uv'), pos = geometry.getAttribute('position');
  for (let i = 0; i < pos.count; i++) uv.setXY(i,
    (l + (pos.getX(i) / w + 0.5) * (r - l)) / 1824,
    1 - (b - pos.getY(i) / h * (b - t)) / 1368);
  if (relief) {
    // Tessellation removes groups; restore cap/side assignments before sculpting.
    const normal = geometry.getAttribute('normal');
    geometry.clearGroups();
    let start = 0, previous = Math.abs(normal.getZ(0)) > 0.99 ? 0 : 1;
    for (let i = 3; i <= pos.count; i += 3) {
      const current = i < pos.count && Math.abs(normal.getZ(i)) > 0.99 ? 0 : 1;
      if (current !== previous || i === pos.count) {
        geometry.addGroup(start, i - start, previous); start = i; previous = current;
      }
    }
    for (let i = 0; i < pos.count; i++) {
      const xx = pos.getX(i) / (w * 0.55), yy = (pos.getY(i) / h - 0.53) / 0.6;
      const dome = Math.sqrt(Math.max(0, 1 - xx * xx - yy * yy));
      pos.setZ(i, pos.getZ(i) + relief * dome * Math.max(0, pos.getZ(i) / depth));
    }
    geometry.computeVertexNormals();
  }
  const faceMaterial = relief
    ? new THREE.MeshStandardMaterial({ map: photo, color: '#bcbcbc', roughness: 0.48 })
    : new THREE.MeshBasicMaterial({ map: photo, toneMapped: false });
  const object = mesh(geometry, [faceMaterial, side], name);
  object.userData.modeling = 'photo-traced front with estimated side depth';
  return object;
}

function displayCase(parent: THREE.Object3D, x: number, y: number, width: number, height: number, depth: number) {
  parent.add(box([width, 0.009, depth], [x, y + 0.0045, 0], material('#24262a', 0.3)));
  // Fine edges convey acrylic without overlapping translucent surfaces.
  const caseGeometry = new THREE.BoxGeometry(width, height, depth);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(caseGeometry), new THREE.LineBasicMaterial({ color: '#8d9ba3', transparent: true, opacity: 0.36 }));
  edges.position.set(x, y + height / 2, 0); parent.add(edges);
  caseGeometry.dispose();
}

function football(parent: THREE.Object3D, photo: THREE.Texture, crop: Crop, x: number, y: number, width: number, height: number) {
  const group = new THREE.Group(); group.name = 'signed-football-in-acrylic-case'; group.position.set(x, y + 0.015 + height / 2, 0.005); parent.add(group);
  const brown = material('#603b2e', 0.85);
  // Two matched halves: photographic autographs on the visible leather face.
  const front = new THREE.SphereGeometry(1, 40, 24, 0, Math.PI);
  const positions = front.getAttribute('position'), uv = front.getAttribute('uv');
  const [l,t,r,b] = crop;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), yy = positions.getY(i);
    uv.setXY(i, (l + (x + 1) / 2 * (r - l)) / 1824, 1 - (t + (1 - yy) / 2 * (b - t)) / 1368);
  }
  const skin = mesh(front, new THREE.MeshBasicMaterial({ map: photo, toneMapped: false }));
  skin.scale.set(width / 2, height / 2, height / 2); group.add(skin);
  const back = mesh(new THREE.SphereGeometry(1, 40, 24, Math.PI, Math.PI), brown);
  back.scale.copy(skin.scale); group.add(back);
  for (const xx of [-width * 0.28, width * 0.28]) group.add(cushion([0.032, 0.022, 0.08], [xx, -height / 2 + 0.002, 0], 0.005, material('#121416')));
}

function book(parent: THREE.Object3D, photo: THREE.Texture, crop: Crop, x: number, y: number, w: number, h: number, depth = 0.18, facing = false) {
  const g = new THREE.Group(); g.name = facing ? 'displayed-book-with-photo-cover' : 'individual-photo-spine-book';
  g.position.set(x, y, facing ? -0.035 : 0.005); parent.add(g);
  const page = material('#d4cfbf'); const cover = material('#26333b', 0.85);
  g.add(box([w - 0.003, h - 0.004, depth - 0.004], [0, h / 2, 0], page));
  for (const xx of [-w / 2, w / 2]) g.add(box([0.0015, h, depth], [xx, h / 2, 0], cover));
  const face = photoFace(photo, w, h, crop); face.position.set(0, h / 2, depth / 2 + 0.001); g.add(face);
  for (let i=1;i<5;i++) g.add(box([w - .004,.0006,depth-.012],[0,h-.002-i*.002,0],material('#b9b4a5')));
}

function plant(parent: THREE.Object3D, x: number, y: number, z: number, color: string, trailing = false, purple = false) {
  const g = new THREE.Group(); g.name = trailing ? 'trailing-pothos-in-green-pot' : 'shelf-plant'; g.position.set(x,y,z); parent.add(g);
  g.add(lathe([[.035,0],[.043,.008],[.048,.076],[.047,.082],[.040,.082],[.039,.070]],material(color, .65)));
  g.add(cylinder(.040,.006,[0,.071,0],material('#302922')));
  const green = new THREE.MeshStandardMaterial({color:purple?'#474e39':'#33612f',side:THREE.DoubleSide,roughness:.75});
  const vein = material(purple?'#b9b6a1':'#a6b36b');
  for(let i=0;i<10;i++) {
    const a=i*2.4, reach=.045+(i%3)*.018;
    const end:V3=[Math.cos(a)*reach,.13+(i%4)*.027,Math.sin(a)*reach];
    g.add(tube([[0,.073,0],[end[0]*.35,.12,end[2]*.4],end],.0013,green,8));
    const leaf = new THREE.Shape(); leaf.moveTo(0,0); leaf.bezierCurveTo(-.045,.025,-.04,.073,0,.105); leaf.bezierCurveTo(.04,.073,.045,.025,0,0);
    const geo=new THREE.ShapeGeometry(leaf,12), p=geo.getAttribute('position');
    for(let j=0;j<p.count;j++) p.setZ(j,.009*Math.sin(p.getY(j)/.105*Math.PI)-Math.abs(p.getX(j))*.18);
    geo.computeVertexNormals(); const blade=mesh(geo,green); blade.position.set(...end); blade.rotation.set(-.6+(i%3)*.3,a,.55); g.add(blade);
    const stem=tube([[0,0,0],[0,.05,.009],[0,.103,0]],.0007,vein,8); blade.add(stem);
  }
  if(trailing) for(let i=0;i<2;i++) g.add(tube([[0,.1,0],[.09,.11,.05],[.15,.03,.11],[.20,-.02,.17]],.002,green,16));
}

function mug(parent: THREE.Object3D, photo: THREE.Texture, crop: Crop, x:number,y:number,z:number) {
  const g = new THREE.Group(); g.name='49ers-ceramic-stein'; g.position.set(x,y,z); parent.add(g);
  const ceramic=material('#e9dfc1',.27), gold=material('#ab8a43',.36,.55);
  g.add(lathe([[.034,0],[.043,.004],[.043,.012],[.036,.018],[.034,.106],[.038,.122],[.038,.129],[.032,.129],[.030,.117],[.029,.024],[0,.024]],ceramic,40));
  const handle=mesh(new THREE.TorusGeometry(.033,.007,10,28,Math.PI*1.65),ceramic);
  handle.position.set(.043,.077,0); handle.rotation.z=-Math.PI*.825; g.add(handle);
  for(const yy of [.019,.112]) {const rim=mesh(new THREE.TorusGeometry(.035,.0009,6,32),gold);rim.rotation.x=Math.PI/2;rim.position.y=yy;g.add(rim);}
  const decalGeometry = new THREE.CylinderGeometry(.0348,.0355,.075,24,1,true,-.8,1.6);
  const decalUV = decalGeometry.getAttribute('uv');
  const [l,t,r,b] = crop;
  for (let i=0;i<decalUV.count;i++) decalUV.setXY(i,
    (l+decalUV.getX(i)*(r-l))/1824, 1-(b-decalUV.getY(i)*(b-t))/1368);
  const face=mesh(decalGeometry,new THREE.MeshBasicMaterial({map:photo,toneMapped:false}));
  face.position.y=.066;g.add(face);
}

function photoDisplay(parent:THREE.Object3D,photo:THREE.Texture,crop:Crop,x:number,y:number,w:number,h:number,color:string) {
  const g=new THREE.Group();g.position.set(x,y,-.018);g.rotation.x=-.06;parent.add(g);
  g.add(box([w,h,.018],[0,h/2,0],material(color)));
  const p=photoFace(photo,w-.008,h-.008,crop);p.position.set(0,h/2,.010);g.add(p);
}

export function addRefinedShelfContents(root: THREE.Group, left: THREE.Texture, right: THREE.Texture, lower: THREE.Texture) {
  const shelving=root.getObjectByName('scan-object-storage-4'); if(!shelving)return;
  const group=new THREE.Group();group.name='individual-office-shelf-collectibles';shelving.add(group);
  const y=openBaySpans.map(span=>span[0]+.002);
  const black=material('#181b1d',.4), brass=material('#806d3d',.4,.65), cream=material('#d7ceb2',.4);

  // Top: full-size helmet at left, three signed balls, each in its own case.
  const helmet=photoVolume(left,[[733,449],[730,368],[745,307],[789,266],[853,244],[925,256],[978,287],[1007,330],[1008,362],[1044,380],[1049,413],[1034,454],[940,456],[875,445],[827,459]], [730,244,1049,459],.29,.202,.12,black,'black-49ers-helmet',.045);
  helmet.position.set(-.67,y[3],-.085);group.add(helmet);
  const faceMask=material('#a08d60',.38,.6);
  // Gold cage extends beyond the printed shell, with open space between bars.
  for(const lift of [.028,.070])group.add(tube([[-.56,y[3]+.12+lift,.025],[-.515,y[3]+.10+lift,.075],[-.50,y[3]+.04+lift,.09],[-.55,y[3]+.015+lift,.085]],.003,faceMask,16));
  const topH=openBaySpans[3][1]-y[3];
  for(const [x,photo,crop] of [[-.235,left,[1244,294,1534,444]],[.235,right,[517,153,794,276]],[.68,right,[1030,163,1282,292]]] as [number,THREE.Texture,Crop][]) {
    displayCase(group,x,y[3],.37,topH-.012,.23);
    football(group,photo,crop,x,y[3],.32,Math.min(.16,topH-.035));
  }

  // Second: brass diving helmet, badges, actual book covers, and display hilt.
  const dive=photoVolume(left,[[770,728],[781,711],[787,649],[808,625],[839,610],[876,622],[894,650],[894,710],[915,731],[898,756],[847,768],[796,757]], [770,610,915,768],.145,.159,.065,brass,'brass-diving-helmet',.028);
  dive.position.set(-.70,y[2],-.03);group.add(dive);
  const port=mesh(new THREE.TorusGeometry(.025,.003,10,32),brass);port.position.set(-.70,y[2]+.095,.075);group.add(port);
  photoDisplay(group,left,[1010,513,1228,763],-.38,y[2],.18,.245,'#222527');
  book(group,left,[1435,512,1629,760],-.10,y[2],.145,.244,.036,true);
  book(group,right,[465,353,658,606],.105,y[2],.145,.244,.025,true);
  for(let i=0;i<5;i++)group.add(box([.12-i*.009,.014,.075],[.245,y[2]+.007+i*.014,-.01],material(['#8b2624','#163b7a','#d7cbb5','#443838','#163b7a'][i])));
  const metal=material('#aaaeb0',.25,.85);
  displayCase(group,.66,y[2],.33,.14,.14);
  const hilt=cylinder(.019,.25,[.66,y[2]+.067,.015],metal);hilt.rotation.z=Math.PI/2;group.add(hilt);
  for(let i=0;i<12;i++){const ring=cylinder(.021,.006,[.64+i*.006,y[2]+.067,.015],black);ring.rotation.z=Math.PI/2;group.add(ring);}
  for(const x of [.56,.75])group.add(box([.009,.04,.035],[x,y[2]+.028,.01],black));

  // Third: freestanding letters and miniature helmet, ceramic mugs, plant,
  // family photo, and the distinctive stormtrooper silhouette.
  for(const [outline,crop,x,w] of [
    [[[757,863],[863,862],[885,892],[880,934],[854,949],[877,964],[881,1034],[860,1059],[753,1057]], [753,862,885,1059],-.80,.105],
    [[[1016,867],[1051,868],[1080,901],[1102,870],[1146,873],[1143,1055],[1108,1055],[1105,940],[1082,980],[1054,944],[1053,1059],[1019,1059]],[1016,867,1146,1059],-.54,.105],
  ] as [Point[],Crop,number,number][]) {
    const letter=photoVolume(left,outline,crop,w,.18,.025,cream,'decorative-shelf-letter');letter.position.set(x,y[1],-.10);group.add(letter);
  }
  const ampersand = photoVolume(left,
    [[912,864],[946,864],[964,888],[961,924],[944,947],[967,986],[962,1022],[941,1044],[903,1045],[889,1023],[893,990],[911,961],[901,938],[892,910],[897,880]],
    [889,864,967,1045],.065,.17,.020,material('#4e264b'),'purple-decorative-ampersand');
  ampersand.position.set(-.68,y[1],-.105);group.add(ampersand);
  const toyColors=['#248c84','#18345d','#d7ab21','#17191c'];
  for(let i=0;i<4;i++) {
    const figure=new THREE.Group();figure.name='small-display-minifigure';
    figure.position.set(-.82+i*.027,y[1],.105);group.add(figure);
    const suit=material(toyColors[i]);
    for(const xx of [-.004,.004])figure.add(box([.006,.013,.007],[xx,.0065,0],suit));
    figure.add(box([.015,.014,.009],[0,.020,0],suit));
    figure.add(cylinder(.005,.008,[0,.031,0],material('#d5ac50')));
    for(const xx of [-.010,.010])figure.add(cylinder(.0025,.013,[xx,.020,0],suit,8));
  }
  const mini=photoVolume(left,[[909,1052],[905,1008],[922,964],[958,943],[994,946],[1021,967],[1035,1005],[1058,1020],[1058,1068],[1015,1076],[971,1067]], [905,943,1058,1076],.14,.118,.055,material('#ae945e',.4,.5),'miniature-gold-49ers-helmet',.022);
  mini.position.set(-.65,y[1],.025);group.add(mini);
  for(const [x,z,crop] of [[-.38,-.03,[1235,949,1307,1043]],[-.25,.035,[1322,970,1402,1073]],[-.13,-.025,[1447,948,1513,1054]],[.09,.015,[540,803,592,881]],[.18,-.035,[628,801,673,860]]] as [number,number,Crop][])mug(group,x<0?left:right,crop,x,y[1],z);
  group.add(cushion([.18,.026,.032],[-.52,y[1]+.013,.098],.004,material('#966235')));
  plant(group,.34,y[1],.01,'#e6e0d7',false,true);
  photoDisplay(group,right,[901,722,1007,876],.51,y[1],.13,.19,'#d8d8d2');
  const trooper=photoVolume(right,[[1083,885],[1055,861],[1042,828],[1051,787],[1071,744],[1080,700],[1096,666],[1130,640],[1182,626],[1232,634],[1272,653],[1278,884],[1239,907],[1190,903],[1160,887],[1126,903]], [1042,626,1278,907],.235,.28,.12,cream,'stormtrooper-helmet-with-photo-face',.05);
  trooper.position.set(.745,y[1],-.06);group.add(trooper);

  // Bottom: one row of books, each with its own spine (no duplicate row).
  const boundaries=[560,578,599,623,652,679,711,736,760,780,805,833,860,883,905,932,960,990,1014,1040,1065,1090,1117,1145,1175,1208,1235,1260,1288,1321,1357];
  for(let i=0;i<boundaries.length-1;i++){
    const w=.84*(boundaries[i+1]-boundaries[i])/(1357-560);
    const x=-.87+.84*((boundaries[i]+boundaries[i+1])/2-560)/(1357-560);
    const h=.24+(i%5)*.014;
    book(group,lower,[boundaries[i],235+(i%4)*9,boundaries[i+1],468],x,y[0],w-.001,h,.20);
  }
  for(let i=0;i<12;i++)book(group,right,[459+i*28,1090,486+i*28,1318],.035+i*.029,y[0],.027,.25+(i%3)*.013,.17);
  plant(group,-.48,y[0],.13,'#a32b23'); plant(group,-.28,y[0],.14,'#244938',true);
  // The toy grouping is separated from the wall with a traced outline. Its
  // fine brick construction is retained in the photo rather than guessed.
  const toys=photoVolume(right,[[884,1309],[884,1253],[905,1209],[925,1164],[989,1169],[1001,1145],[1065,1147],[1100,1111],[1148,1120],[1168,1167],[1220,1168],[1226,1222],[1272,1224],[1280,1308],[1242,1316],[1222,1289],[1184,1334],[1133,1336],[1100,1306],[1061,1342],[1023,1332],[1002,1286],[959,1318],[926,1296]], [884,1111,1280,1342],.40,.235,.055,material('#313634'),'lego-display-photo-traced-volume');
  toys.position.set(.65,y[0],-.025);group.add(toys);
  // Front sign: actual yellow lettering on a thin freestanding display, with
  // a close silhouette, instead of a full rectangular shelf photograph.
  const sign=photoVolume(lower,[[1426,352],[1473,350],[1483,361],[1481,380],[1512,348],[1545,347],[1550,357],[1585,348],[1648,347],[1654,369],[1660,382],[1653,404],[1627,413],[1658,424],[1658,448],[1644,471],[1600,474],[1580,461],[1560,477],[1513,476],[1504,463],[1493,479],[1449,480],[1445,459],[1433,479],[1397,478],[1400,419],[1420,417],[1409,404],[1408,378]], [1397,347,1660,480],.27,.135,.022,material('#c79d12'),'yellow-star-wars-shelf-sign');
  sign.position.set(.36,y[0],.112);group.add(sign);
}
