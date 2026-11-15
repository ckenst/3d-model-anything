import { pair } from './footwear';
import { addShelfItems } from './rack-items';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { V3 } from '../../packages/room-runtime/types';

// Object bounds remain from RoomPlan; finer construction is interpreted from
// capture photos 8, 12, 68, 76 and 80, not additional surveyed measurements.
function kit(root:T.Object3D){
  const mat=(color:string,roughness=.7,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const white=mat('#dfdfd5'),black=mat('#242a29'),steel=mat('#a0a9a7',.32,.7),wood=mat('#ae8956'),blue=mat('#153b9d',.35),red=mat('#ae2431',.95);
  function box(name:string,s:V3,p:V3,m:T.Material=white,r=0,host:T.Object3D=root){
    const a=new T.Mesh(r?new RoundedBoxGeometry(...s,2,Math.min(r,...s.map(v=>v/3))):new T.BoxGeometry(...s),m);a.name=name;a.position.set(...p);a.castShadow=a.receiveShadow=true;host.add(a);return a;
  }
  function tube(name:string,pts:V3[],r:number,m:T.Material=steel,host:T.Object3D=root){
    const a=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),12,r,8,false),m);a.name=name;a.castShadow=true;host.add(a);return a;
  }
  function cyl(name:string,r:number,h:number,p:V3,m:T.Material=steel,host:T.Object3D=root){
    const a=new T.Mesh(new T.CylinderGeometry(r,r,h,16),m);a.name=name;a.position.set(...p);a.castShadow=true;host.add(a);return a;
  }
  function wireShelf(x:number,y:number,z:number,w:number,d:number,finish=steel){
    for(const side of [-1,1])box('wire-shelf-edge',[w,.025,.014],[x,y,z+side*d/2],finish);
    for(let k=0;k<=Math.ceil(w/.04);k++)box('wire-shelf-rod',[.004,.004,d],[x-w/2+k*w/Math.ceil(w/.04),y,z],finish);
  }
  return {mat,white,black,steel,wood,blue,red,box,tube,cyl,wireShelf};
}
export function buildWorkshopItem(root:T.Group,index:number,size:V3){
  if(![2,4,8,10].includes(index))return false;
  const [w,h,d]=size;
  const {mat,white,black,steel,wood,blue,red,box,tube,cyl,wireShelf}=kit(root);
  if(index===4){
    // Photo 13 shows open sides and five shelf boards on narrow pine posts.
    const pine=mat('#be955f'), step=(h-.14)/4;
    const shelf=(level:number)=>.075+level*step;
    for(const x of [-w/2+.012,w/2-.012])for(const z of [-d/2+.012,d/2-.012]){
      box('pine corner upright',[.024,h,.024],[x,h/2,z],pine);
    }
    for(let level=0;level<5;level++){
      box('pine shelf board',[w,.018,d],[0,shelf(level)-.009,0],pine);
    }
    pair(root,'cream trainers with green heels',-.128,shelf(0),.028,'trainer','#4f9471','#e5dcc7',.85,0,true);
    pair(root,'dark walking shoes',.11,shelf(0),.012,'trainer','#323236','#454348',1,.16,true);
    pair(root,'red and black trainers',-.14,shelf(1),.028,'trainer','#b9373e','#494245',.91,-.13,true);
    pair(root,'burgundy trainers',.044,shelf(1),.032,'trainer','#832d37','#e0d2c4',.90,.25);
    pair(root,'small tan slip-ons',.193,shelf(1),.012,'slip-on','#a07554','#4d3d36',.64,-.12,true);
    pair(root,'tall brown boots',-.13,shelf(2),.01,'boot','#5e4739','#493a32',1.13,-.18,true);
    pair(root,'black shoes with white soles',.13,shelf(2),.02,'slip-on','#373537','#e4dcd0',.97,.12,true);
    pair(root,'tan leather boots',-.14,shelf(3),.022,'boot','#b27042','#826245',.87,.03);
    pair(root,'black strap shoes atop boots',-.14,shelf(3)+.19,.018,'strap','#302f30','#eee3ce',.77,.06);
    const y=shelf(3);
    box('WetJet bottle body',[.108,.22,.083],[.065,y+.11,.03],mat('#745089'),.017);
    box('bottle shoulder',[.080,.055,.066],[.065,y+.235,.03],mat('#866898'),.014);
    cyl('white screw cap',.026,.032,[.065,y+.275,.03],white);
    const labelCanvas=document.createElement('canvas');
    labelCanvas.width=192; labelCanvas.height=144;
    const ink=labelCanvas.getContext('2d')!;
    ink.fillStyle='#f1eee4'; ink.fillRect(0,0,192,144);
    ink.fillStyle='#553771'; ink.fillRect(0,12,192,90);
    ink.textAlign='center'; ink.fillStyle='white'; ink.font='italic bold 32px sans-serif';
    ink.fillText('Swiffer',96,49); ink.font='bold 29px sans-serif'; ink.fillText('WETJET',96,85);
    const labelMap=new T.CanvasTexture(labelCanvas); labelMap.colorSpace=T.SRGBColorSpace;
    box('WetJet printed label',[.097,.094,.003],[.065,y+.115,.074],
      new T.MeshStandardMaterial({map:labelMap,roughness:.65}));
    // Small foil decorations and a blue cylindrical item on the highest board.
    for(const [x,color] of [[-.15,'#b48a34'],[.06,'#996443'],[.17,'#ad526b']] as const){
      cyl('foil decoration base',.023,.043,[x,shelf(4)+.022,0],mat(color));
      for(const drift of [-.034,0,.034])tube('foil spray',[[x,shelf(4)+.04,0],[x+drift*.45,shelf(4)+.10,0],[x+drift,shelf(4)+.14,.012]],.003,mat(color));
    }
    cyl('blue cylinder',.017,.12,[0,shelf(4)+.019,.04],blue).rotation.z=Math.PI/2;
  }else if(index===2){
    // RoomPlan merged the coat rack and adjacent storage shelves into one box.
    const cw=w*.42,cx=-w/2+cw/2,sw=.62,sx=-w/2+cw+.025+sw/2;
    for(const x of [cx-cw/2,cx+cw/2])for(const z of [-d/2+.02,d/2-.02])cyl('coat-rack-post',.014,h,[x,h/2,z],white);
    for(const y of [.08,.33,.58,h-.02])wireShelf(cx,y,0,cw,d,white);
    tube('clothing-rail',[[cx-cw/2,h-.28,0],[cx+cw/2,h-.28,0]],.015,white);
    for(const y of [.08,.33,.58,h-.02]){
      box('front wire lip',[cw,.009,.009],[cx,y+.030,d/2],white);
      for(let i=0;i<12;i++){
        const left=cx-cw/2+i*cw/12;
        tube('wire shelf front brace',[[left,y,d/2],[left+cw/24,y+.03,d/2],[left+cw/12,y,d/2]],.0025,white);
      }
    }
    pair(root,'black red-trim trainers',cx-.28,.086,.085,'trainer','#75363b','#25272a',.87,0,true);
    pair(root,'light casual shoes',cx-.06,.086,.04,'slip-on','#c2b6a4','#e0d7c5',.90,-.18,true);
    pair(root,'blue athletic shoes',cx+.11,.086,.025,'trainer','#354963','#cecdc5',.77,.20);
    pair(root,'white gum-sole sneakers',cx+.29,.086,.12,'trainer','#bcb9b1','#a17e59',.80,.07,true);
    pair(root,'gray low trainers',cx-.27,.336,.11,'trainer','#989a94','#d5d4ca',.86,.18,true);
    pair(root,'dark trainers with red lining',cx-.055,.336,.085,'trainer','#482e34','#302d30',.93,-.32,true);
    pair(root,'dark ankle shoes',cx+.17,.336,.005,'slip-on','#282d31','#3b3f42',1.02,.15);
    pair(root,'cream sandals',cx-.31,.586,.11,'strap','#cbbda8','#eadcc3',.82,-.24);
    box('folded green textile',[.31,.027,.24],[cx+.02,.60,.09],mat('#3b5946'),.012);
    for(let n=0;n<4;n++){
      const garmentStart=root.children.length;
      const x=cx-cw*.30+n*cw*.20,top=h-.35,jacket=n===0?red:mat(n===2?'#6b6d69':'#252b2d',1);
      tube('coat-hanger',[[x,top+.07,0],[x-.15,top-.04,.03],[x+.15,top-.04,.03],[x,top+.07,0],[x,top+.15,0]],.007,white);
      const length=n===0?.70:1.02,center=top-length/2-.04;
      box('jacket-torso',[.30,length,.13],[x,center,.04],jacket,.045);
      for(const side of [-1,1]){
        const sleeve=box('jacket-sleeve',[.11,length*.83,.12],[x+side*.19,center-.03,.04],jacket,.035);sleeve.rotation.z=side*.15;
      }
      tube('jacket-zipper',[[x,top-.04,.112],[x,top-length,.112]],.0025,steel);
      if(n===0)for(let k=0;k<7;k++)box('puffer-quilt-seam',[.24,.003,.002],[x,top-.10-k*.09,.108],mat('#87232d'));
      tube('coat-collar',[[x-.07,top-.07,.10],[x-.06,top+.015,.05],[x+.06,top+.015,.05],[x+.07,top-.07,.10]],.02,jacket);
      // Front red jacket sits ahead of the darker coats rather than intersecting them.
      if(n===0)for(const part of root.children.slice(garmentStart))part.position.z+=.18;
    }
    const spacing = (h - .10) / 4;
    const top = .04 + 3 * spacing;
    for (const x of [sx-sw/2,sx+sw/2]) for (const z of [-d/2,d/2]) {
      box('storage-upright',[.035,top,.035],[x,top/2,z],black);
    }
    for (let row = 0; row < 4; row++) {
      const y = .04 + row * spacing;
      box('storage-board',[sw,.026,d],[sx,y,0],wood);
      addShelfItems(root, 'b', row, sx, y + .013, 0, sw - .035, spacing, d);
    }
  }else if(index===8){
    box('wall-cabinet-back',[w,h,.018],[0,h/2,-d/2],wood);
    for(const x of [-w/2,0,w/2])box('cabinet-side',[.025,h,d],[x,h/2,0],white);
    for(const y of [.015,h/2,h-.015])box('cabinet-shelf',[w,.025,d],[0,y,0],wood);
    for(const x of [-w*.375,-w*.125]){
      box('closed-cabinet-door',[w/4-.01,h-.01,.022],[x,h/2,d/2+.014],white);
      box('inset-door-panel',[w/4-.08,h-.09,.008],[x,h/2,d/2+.03],mat('#d4d7cc'));
    }
    for(let row=0;row<2;row++)for(let n=0;n<5;n++){
      const x=w*.06+n*w*.085,y=.03+row*h/2,rad=.025+(n%2)*.012;
      cyl('paint-can-or-spray',rad,.13+(n%3)*.05,[x,y+.09,0],mat(['#d9dfd6','#365b8d','#b9af46','#4b5552','#e0e0d8'][n]));
      cyl('container-lid',rad+.002,.012,[x,y+.16+(n%3)*.025,0],white);
    }
  }else{
    const bottom=.12,body=h-bottom;
    box('blue-tool-chest',[w,body,d],[0,bottom+body/2,0],blue,.009);
    box('wood-worktop',[w+.02,.028,d+.035],[0,h+.014,0],wood,.004);
    const front=d/2+.012;
    box('full-width-top-drawer',[w-.055,.14,.025],[0,h-.10,front],blue,.004);
    box('top-drawer-pull',[w-.12,.022,.024],[0,h-.075,front+.022],steel,.003);
    for(const side of [-1,1])for(let row=0;row<4;row++){
      const dh=row===3?.23:.095,y=row===3?.26:h-.23-row*.11;
      box('split-tool-drawer',[w/2-.05,dh,.024],[side*w*.25,y,front],blue,.003);
      box('drawer-metal-pull',[w/2-.09,.018,.026],[side*w*.25,y+dh*.35,front+.023],steel,.003);
    }
    for(const x of [-w*.4,w*.4])for(const z of [-d*.35,d*.35]){
      const wheel=cyl('tool-chest-caster',.045,.035,[x,.055,z],black);wheel.rotation.z=Math.PI/2;
      box('caster-fork',[.025,.075,.07],[x,.09,z],steel);
    }
    const screen=box('small-display-frame',[.36,.23,.035],[-.12,h+.15,0],white,.004);screen.rotation.x=-.12;
    box('display-glass',[.32,.19,.007],[-.12,h+.15,.023],mat('#252c2c',.22));
    for(let n=0;n<4;n++)box('worktop-folded-cloth',[.23,.035,.17],[w*.28,h+.045+n*.03,-.04],mat('#648d3b'),.015).rotation.y=n*.12;
    cyl('worktop-tin',.07,.035,[-w*.37,h+.045,.08],white);
  }
  root.userData.detail='Photo-guided workshop and coat/shoe storage; measured overall bounds, estimated small details';
  return true;
}

export function addWorkshopWallDetails(wall:T.Object3D){
  const root=new T.Group();root.name='workshop-wall-fixtures';wall.add(root);
  const {mat,white,black,steel,wood,box,tube,cyl,wireShelf}=kit(root);
  // Wall 0 coordinates: u=3.3848-z, +out points into garage.
  const peg=5.40;
  box('black-tool-board',[.89,.66,.025],[peg,1.42,.035],black);
  // Tiny shallow holes read as a perforated surface without heavy boolean meshes.
  const holeMat=mat('#080c0d');
  const holes=new T.InstancedMesh(new T.CircleGeometry(.004,6),holeMat,24*17);let i=0;const matrix=new T.Matrix4();
  for(let x=0;x<24;x++)for(let y=0;y<17;y++){matrix.makeTranslation(peg-.41+x*.035,1.12+y*.035,.049);holes.setMatrixAt(i++,matrix);}holes.name='tool-board-perforations';root.add(holes);
  for(let n=0;n<7;n++){
    const x=peg-.33+n*.065;
    tube('screwdriver-shaft',[[x,1.21,.07],[x,1.49,.07]],.004,steel);
    box('screwdriver-grip',[.023,.085,.025],[x,1.53,.07],mat(n%2?'#5b3633':'#3a4140'),.006);
  }
  tube('square-tool',[[peg-.09,1.36,.08],[peg+.07,1.27,.08],[peg+.15,1.41,.08]],.014,steel);
  for(let row=0;row<5;row++)for(let n=0;n<5;n++){
    const x=4.43+(n-2)*.11,y=1.20+row*.10,m=mat(row<2?'#224a80':'#7c2b32');
    box('parts-bin-base',[.10,.012,.10],[x,y,.10],m);
    box('parts-bin-front',[.10,.045,.012],[x,y+.025,.15],m);
    for(const side of [-1,1])box('parts-bin-side',[.008,.075,.10],[x+side*.048,y+.04,.10],m);
  }
  // Coiled yellow extension lead and lumber by garage door.
  for(let n=0;n<5;n++){
    const pts:V3[]=[];for(let j=0;j<=32;j++){const a=j/32*Math.PI*2;pts.push([6.14+(.13+n*.008)*Math.cos(a),1.10+(.22+n*.006)*Math.sin(a),.09+n*.01]);}
    tube('yellow-extension-cord',pts,.006,mat('#cfaf22'));
  }
  box('cord-hook',[.045,.09,.06],[6.14,1.35,.07],black);
  for(let n=0;n<9;n++){
    const height=.80+(n%4)*.20;
    box('stacked-lumber',[.07+(n%2)*.04,height,.025],[6.30+n*.026,height/2,.16+n*.035],n%3?wood:white).rotation.z=-.08+n*.012;
  }
  box('narrow-brown-wall-cabinet',[.26,.86,.25],[6.09,2.02,.15],mat('#66503b'));
  box('brown-cabinet-panel',[.20,.77,.018],[6.09,2.02,.287],mat('#795f42'));
  tube('hanging-hand-saw',[[6.35,2.21,.09],[6.29,1.75,.13]],.022,steel);
  // Additional wire rack between the combined clothing/storage bounds and bench.
  for(const u of [3.30,4.12])for(const z of [.05,.56])cyl('wire-rack-post',.013,2.05,[u,1.025,z],steel);
  const wireSpacing = .36;
  for (let row = 0; row <= 5; row++) {
    const y = row * wireSpacing;
    if (row > 0) wireShelf(3.71,y,.30,.84,.52);
    addShelfItems(root, 'c', row, 3.71, y + .014, .30, .80, wireSpacing, .52);
  }
  // Brooms and dustpan near the laundry-side door.
  for(let n=0;n<4;n++)tube('cleaning-tool-handle',[[.45+n*.07,.45,.10],[.45+n*.07,2.02,.10]],.012,mat(['#b9a72e','#d2d5c8','#305e84','#4d704b'][n]));
  box('broom-head',[.26,.08,.09],[.49,.49,.13],mat('#355a79'),.008);
  for(let n=0;n<22;n++)box('broom-bristle',[.006,.13,.07],[.37+n*.011,.385,.13],black);
  box('blue-dustpan',[.27,.25,.04],[.73,.67,.11],mat('#365d83'),.025);
  // Red shop vacuum under a short work surface.
  const vacuum=cyl('red-shop-vacuum',.20,.46,[4.25,.27,.37],mat('#a02c30'));vacuum.name='red-shop-vacuum';
  cyl('vacuum-black-lid',.21,.09,[4.25,.54,.37],black);
  tube('vacuum-hose',[[4.25,.53,.52],[4.52,.65,.62],[4.57,.13,.61],[4.25,.06,.65]],.035,black);
  box('small-work-surface',[.68,.045,.58],[4.25,.96,.33],wood);
  for(const u of [3.96,4.54])box('bench-leg',[.04,.93,.04],[u,.465,.53],black);
  // Leaning flat-packed carton from photos 68/76, offset to retain tool visibility.
  box('leaning-flat-pack',[.45,1.43,.06],[4.72,.72,.73],mat('#ad9368')).rotation.x=-.10;
  root.userData.provenance='Photos 8, 12, 68, 76, 80; fixtures and accessory dimensions approximate.';
}
