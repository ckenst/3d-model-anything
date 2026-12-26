import * as T from 'three';
import { box, cushion, mesh } from '../../packages/room-runtime/helpers';
import type { BuiltRoom, V3 } from '../../packages/room-runtime/types';

const mat = (color: string, roughness = .85) => new T.MeshStandardMaterial({ color, roughness });
function block(parent: T.Object3D, name: string, size: V3, at: V3, material: T.Material) {
  const o = box(size, at, material); o.name = name; parent.add(o); return o;
}
function cylinder(parent: T.Object3D, name: string, radius: number, height: number, at: V3, material: T.Material) {
  const o = mesh(new T.CylinderGeometry(radius, radius, height, 32), material, name);
  o.position.set(...at); parent.add(o); return o;
}
function canvasTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  draw(canvas.getContext('2d')!);
  const texture = new T.CanvasTexture(canvas); texture.colorSpace = T.SRGBColorSpace; texture.anisotropy = 8;
  return texture;
}

function floorTexture() {
  // Staggered long oak boards; individual grain lines run along each board.
  return canvasTexture(1536, 1336, ctx => {
    const colors = ['#b7a58d','#c0af98','#b09e88','#bba88e','#c7b69d','#b3a18a'];
    const random = (n: number) => { const x = Math.sin(n * 47.13) * 8472.33; return x - Math.floor(x); };
    for (let col = 0; col < 19; col++) {
      const x = col * 84;
      for (let row = -1; row < 4; row++) {
        const y = row * 560 + (col % 3) * 178;
        ctx.fillStyle = colors[Math.floor(random(col * 7 + row + 20) * colors.length)];
        ctx.fillRect(x, y, 84, 560);
        for (let n = 0; n < 38; n++) {
          ctx.strokeStyle = n % 3 ? 'rgba(84,62,40,.10)' : 'rgba(245,231,207,.18)';
          ctx.lineWidth = n % 7 ? .6 : 1.1; ctx.beginPath();
          for (let k = 0; k < 34; k++) {
            const gx = x + n * 2.2 + Math.sin(k * .3 + n * .19) * (1 + Math.sin(n) ** 2 * 3);
            if (!k) ctx.moveTo(gx, y); else ctx.lineTo(gx, y + k * 17);
          }
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(93,77,58,.18)'; ctx.fillRect(x, y, 84, 1.2);
      }
      ctx.fillStyle = 'rgba(86,72,58,.18)'; ctx.fillRect(x, 0, 1.1, 1336);
    }
  });
}

function roadRug() {
  const texture = canvasTexture(1200, 880, ctx => {
    ctx.fillStyle = '#869780'; ctx.fillRect(0, 0, 1200, 880);
    const road = (points: [number, number][]) => {
      ctx.lineJoin = ctx.lineCap = 'round';
      for (const [width, color, dashed] of [[90,'#b8b6a4',false],[77,'#6f7774',false],[2,'#dad5bd',true]] as const) {
        ctx.beginPath(); points.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
        ctx.lineWidth = width; ctx.strokeStyle = color; ctx.setLineDash(dashed ? [13,14] : []); ctx.stroke();
      }
      ctx.setLineDash([]);
    };
    road([[90,80],[1080,80],[1115,180],[1115,735],[1000,800],[130,800],[85,700],[85,80]]);
    road([[85,300],[390,300],[390,80]]); road([[390,300],[750,300],[750,800]]);
    road([[85,565],[390,565],[390,800]]); road([[390,565],[1115,565]]);
    road([[750,300],[1115,300]]);
    const tree = (x: number, y: number, s = 1) => {
      ctx.fillStyle='#7d6b4e';ctx.fillRect(x-3*s,y+8*s,6*s,21*s);
      ctx.fillStyle='#345e4e';
      for(const [dx,dy,r] of [[-10,0,15],[10,0,17],[0,-15,17]]) {ctx.beginPath();ctx.arc(x+dx*s,y+dy*s,r*s,0,Math.PI*2);ctx.fill();}
    };
    const house = (x:number,y:number,w:number,h:number,color:string) => {
      ctx.fillStyle='#d8cfad';ctx.fillRect(x-5,y-5,w+10,h+10);
      ctx.fillStyle=color;ctx.fillRect(x,y,w,h);
      ctx.fillStyle='#664c3c';ctx.beginPath();ctx.moveTo(x-7,y+8);ctx.lineTo(x+w/2,y-18);ctx.lineTo(x+w+7,y+8);ctx.fill();
      for(let k=0;k<3;k++){ctx.fillStyle='#dfd8a6';ctx.fillRect(x+9+k*(w-16)/3,y+20,11,15);}
      ctx.fillStyle='#4c5e61';ctx.fillRect(x+w*.43,y+h-24,14,24);
    };
    house(180,155,105,80,'#ab5948');house(480,150,140,75,'#baab65');house(885,158,100,66,'#50768a');
    house(175,380,105,85,'#ac9f6d');house(468,383,100,75,'#995845');house(890,383,116,76,'#c5b477');
    house(498,654,140,68,'#ae6250');house(885,665,110,69,'#987e60');
    for(const [x,y] of [[155,670],[260,690],[320,180],[660,180],[625,420],[995,220],[315,430],[840,700],[680,700]])tree(x,y,1.3);
    ctx.strokeStyle='#a6c1b0';ctx.lineWidth=32;ctx.beginPath();ctx.moveTo(440,350);ctx.bezierCurveTo(590,320,630,485,700,500);ctx.stroke();
    ctx.strokeStyle='#477c76';ctx.lineWidth=19;ctx.stroke();
    // Rail line and small crosswalks echo the photographed town/road play mat.
    ctx.strokeStyle='#5c6252';ctx.lineWidth=5;ctx.strokeRect(815,345,245,170);
    for(let x=815;x<1060;x+=17){ctx.fillStyle='#b6b298';ctx.fillRect(x,337,5,21);ctx.fillRect(x,506,5,21);}
    for(const [x,y] of [[380,620],[820,555],[85,650]]) for(let k=0;k<6;k++){ctx.fillStyle='#e4dfca';ctx.fillRect(x-27+k*10,y-9,5,24);}
    ctx.strokeStyle='#d5cfb8';ctx.lineWidth=11;ctx.strokeRect(6,6,1188,868);
    for(let y=0;y<880;y+=3){ctx.fillStyle='rgba(240,231,204,.06)';ctx.fillRect(0,y,1200,1);}
  });
  const rug = new T.Group(); rug.name='road-pattern-play-rug'; rug.userData.physics={type:'static'};
  rug.userData.detail='Photo-guided approximate footprint and reconstructed road-map motif.';
  const surface = mesh(new T.PlaneGeometry(2.13,1.48), new T.MeshStandardMaterial({ map:texture, roughness:1, side:T.DoubleSide }), 'woven-road-map');
  surface.rotation.x=-Math.PI/2; surface.position.set(.56,.012,.29);surface.castShadow=false;rug.add(surface);
  return rug;
}

function curtains(wall: T.Object3D) {
  const fabric = mat('#d3d0c7',1); fabric.side=T.DoubleSide;
  for(let panel=0;panel<4;panel++) {
    const width=.76, height=2.30;
    const geo=new T.PlaneGeometry(width,height,64,24), p=geo.getAttribute('position');
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i),y=p.getY(i), down=(height/2-y)/height;
      const fold=Math.sin((x+width/2)/width*Math.PI*2*5.5+panel*.8)*(.027+down*.016);
      p.setXYZ(i,x+Math.sin(down*4+panel)*.009,y+Math.sin(x*31+panel)*.009*down,fold+Math.sin(x*70)*.004);
    }
    geo.computeVertexNormals();
    const curtain=mesh(geo,fabric,`curtain-panel-${panel}`);
    curtain.position.set(.39+panel*.765,1.177,.105);wall.add(curtain);
    const hem=mesh(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:38},(_,i)=>{
      const x=-width/2+i*width/37;return new T.Vector3(x,.045,Math.sin((x+width/2)/width*Math.PI*11+panel*.8)*.043);
    })),70,.004,4,false),fabric,'curtain-lower-hem');
    hem.position.set(curtain.position.x,0,.105);wall.add(hem);
  }
  block(wall,'curtain-track',[3.06,.035,.042],[1.552,2.357,.085],mat('#d4d1c8',.5));
}

function bookLedges(wall: T.Object3D, photo: T.Texture, white: T.Material) {
  // Crops from the supplied photo preserve the actual book cover graphics.
  const crops = [[378,395,194,119],[380,548,186,102],[385,685,185,85],[392,821,174,107]];
  for(let row=0;row<4;row++) {
    const y=1.49-row*.35, center=.45;
    block(wall,'wall-book-ledge',[.53,.022,.105],[center,y,.07],white);
    block(wall,'book-ledge-lip',[.53,.045,.014],[center,y+.025,.12],white);
    const [sx,sy,sw,sh]=crops[row];
    const tex=canvasTexture(768,384,ctx=>ctx.drawImage(photo.image as HTMLImageElement,sx,sy,sw,sh,0,0,768,384));
    const covers=mesh(new T.PlaneGeometry(.49,.255),new T.MeshStandardMaterial({map:tex,roughness:.92}),'photo-book-covers');
    covers.position.set(center,y+.143,.075); covers.rotation.x=-.055;wall.add(covers);
  }
}

export function addRoomDetails(room: BuiltRoom, booksPhoto: T.Texture) {
  const white=mat('#eeece3',.7), dark=mat('#343735',.6), brass=mat('#aa864d',.35);
  const floor=room.group.getObjectByName('floor') as T.Mesh;
  (floor.material as T.Material).dispose();
  const geometry=floor.geometry, pos=geometry.getAttribute('position'), uv=geometry.getAttribute('uv');
  for(let i=0;i<pos.count;i++)uv.setXY(i,(pos.getX(i)+1.7851)/3.5702,(pos.getZ(i)+1.5525)/3.105);
  uv.needsUpdate=true;
  floor.material=new T.MeshStandardMaterial({map:floorTexture(),roughness:.82,side:T.DoubleSide});
  floor.name='floor-oak-planks';
  room.group.add(roadRug());
  for(const {def,group} of room.walls) {
    const slab=group.getObjectByName('slab') as T.Mesh;
    (slab.material as T.MeshStandardMaterial).color.set('#e9e7df');
    const gaps=def.openings.filter(o=>o.v0===0).map(o=>[o.u0,o.u1]).sort((a,b)=>a[0]-b[0]);
    let start=0;
    for(const [a,b] of [...gaps,[def.length,def.length]]) {
      if(a>start+.01) {
        block(group,'baseboard',[a-start,.105,.018],[(a+start)/2,.0525,.011],white);
        block(group,'baseboard-cap',[a-start,.014,.023],[(a+start)/2,.106,.014],white);
      }
      start=b;
    }
    for(const o of def.openings) {
      if(o.kind!=='rect')continue;
      block(group,'door-casing-top',[o.u1-o.u0+.105,.06,.028],[(o.u0+o.u1)/2,o.v1+.03,.016],white);
      for(const u of [o.u0-.027,o.u1+.027])block(group,'door-casing-side',[.054,o.v1-o.v0,.028],[u,(o.v0+o.v1)/2,.016],white);
    }
  }
  const closet=room.walls[2].group;
  block(closet,'closet-dark-track',[2.16,.03,.035],[1.972,2.044,.002],dark);
  for(let i=0;i<2;i++) {
    block(closet,`closet-sliding-panel-${i}`,[1.076,2.01,.035],[1.436+i*1.072,1.012,-.018+i*.025],white);
    const pull=cylinder(closet,'recessed-closet-pull',.008,.003,[1.94+i*.064,.98,.027+i*.025],brass);pull.rotation.x=Math.PI/2;
  }
  bookLedges(closet,booksPhoto,white);
  curtains(room.walls[1].group);
  const south=room.walls[3].group;
  block(south,'entry-switch-plate',[.13,.115,.014],[2.50,1.07,.016],white);
  for(const u of [2.47,2.53])block(south,'switch-rocker',[.027,.065,.009],[u,1.07,.028],white);
  block(south,'return-vent-frame',[.36,.15,.015],[3.04,2.265,.012],white);
  block(south,'return-vent-dark',[.32,.115,.015],[3.04,2.265,.023],dark);
  for(let i=0;i<18;i++)block(south,'vent-slat',[.007,.115,.013],[2.884+i*.018,2.265,.034],white);
  // Entry remains open as in the interior photos. Keep the leaf with its wall cutaway.
  const door=new T.Group();door.name='door-entry-open';door.position.set(3.43,0,0);door.rotation.y=-Math.PI*.47;
  block(door,'door-leaf',[.74,2.08,.035],[-.37,1.04,0],white);
  block(door,'door-lever',[.105,.025,.028],[-.65,.98,.045],brass);south.add(door);
  const camera=new T.Group();camera.name='wall-baby-monitor';
  cylinder(camera,'camera-mount',.043,.018,[0,0,0],white).rotation.x=Math.PI/2;
  const head=mesh(new T.SphereGeometry(.045,20,12),white,'monitor-housing');head.position.set(0,.035,.045);camera.add(head);
  cylinder(camera,'monitor-black-lens',.029,.006,[0,.035,.085],dark).rotation.x=Math.PI/2;
  camera.position.set(3.36,1.93,.03);room.walls[0].group.add(camera);
  const ceiling=room.ceiling[0];
  const fixtures=new T.Group();fixtures.name='ceiling-fan-and-downlights';
  cylinder(fixtures,'fan-canopy',.102,.075,[0,2.385,0],white);
  cylinder(fixtures,'fan-downrod',.028,.115,[0,2.29,0],white);
  cylinder(fixtures,'fan-motor',.138,.085,[0,2.215,0],white);
  cylinder(fixtures,'fan-light-diffuser',.124,.028,[0,2.163,0],mat('#f4f2e8',.6));
  for(let i=0;i<4;i++) {
    const blade=new T.Group();blade.name='fan-blade';blade.rotation.y=i*Math.PI/2+.22;
    const shape=new T.Shape();shape.moveTo(.09,-.055);shape.lineTo(.56,-.09);shape.quadraticCurveTo(.65,-.085,.66,-.04);shape.lineTo(.66,.09);shape.quadraticCurveTo(.64,.13,.58,.12);shape.lineTo(.09,.06);shape.closePath();
    const b=mesh(new T.ExtrudeGeometry(shape,{depth:.009,bevelEnabled:true,bevelSize:.004,bevelThickness:.003,bevelSegments:2}),white,'white-fan-blade');
    b.rotation.x=-Math.PI/2;b.position.y=2.2;blade.add(b);fixtures.add(blade);
  }
  const lamp=mat('#fffaf1',.4);lamp.emissive.set('#fff5df');lamp.emissiveIntensity=2;
  room.lights.clear();room.lights.add(new T.HemisphereLight('#e5ebf0','#b5ab99',1.6));
  for(const x of [-1.05,1.05])for(const z of [-.91,.91]) {
    cylinder(fixtures,'recessed-light-trim',.075,.012,[x,2.412,z],white);
    cylinder(fixtures,'recessed-light-diffuser',.056,.008,[x,2.404,z],lamp);
    const light=new T.PointLight('#fff3df',11,7,2);light.position.set(x,2.35,z);
    // Two shadow maps are enough to keep detail readable without excessive GPU cost.
    light.castShadow=z<0;light.shadow.mapSize.set(1024,1024);light.shadow.bias=-.00015;light.shadow.normalBias=.012;
    room.lights.add(light);
  }
  room.group.add(fixtures);room.ceiling.push(fixtures);
  // The retained ceiling mesh is still independently hidden above the wall top.
  ceiling.name='ceiling-painted';
}
