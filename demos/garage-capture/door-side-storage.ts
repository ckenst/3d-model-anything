import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { V3 } from '../../packages/room-runtime/types';

/** East-wall u runs from the garage opening toward the ladder. Photos 44, 48, 92. */
export function addDoorSideStorage(wall:T.Object3D) {
  const root=new T.Group();root.name='garage-door-side-storage';wall.add(root);
  const material=(color:string,roughness=.75,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const white=material('#dddcd1'),steel=material('#929b98',.36,.7),black=material('#252b2c'),blue=material('#32698b'),card=material('#af9165');
  const clear=new T.MeshStandardMaterial({color:'#c1cbd0',transparent:true,opacity:.29,roughness:.55,depthWrite:false});
  function box(name:string,s:V3,p:V3,m:T.Material=white,r=0,host:T.Object3D=root){const mesh=new T.Mesh(r?new RoundedBoxGeometry(...s,3,r):new T.BoxGeometry(...s),m);mesh.name=name;mesh.position.set(...p);mesh.castShadow=mesh.receiveShadow=true;host.add(mesh);return mesh;}
  function tube(name:string,p:V3[],radius=.012,m:T.Material=steel,host:T.Object3D=root){const mesh=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(v=>new T.Vector3(...v))),20,radius,8,false),m);mesh.name=name;mesh.castShadow=true;host.add(mesh);return mesh;}
  function parcel(name:string,p:V3,s:V3,color=card){const g=new T.Group();g.name=name;g.position.set(...p);root.add(g);box('carton',s,[0,s[1]/2,0],color,.005,g);box('packing-tape',[.055,.004,s[2]],[0,s[1]+.003,0],white,0,g);box('shipping-label',[s[0]*.38,s[1]*.25,.002],[-s[0]*.15,s[1]*.55,s[2]/2+.002],white,0,g);return g;}
  // Five tall translucent totes. Contents are separate shapes behind thin plastic walls.
  for(let n=0;n<5;n++){
    const g=new T.Group();g.name=`clear-storage-tote-${n+1}`;g.position.set(1.43,.06+n*.385,.36);root.add(g);
    const w=.94,h=.35,d=.61;
    for(let j=0;j<5;j++){
      const colors=['#ad9b7b','#535f65','#e4ded0','#8d4653','#68828b'];
      box('packed-household-item',[.15+(j%2)*.08,.12+((j+n)%3)*.055,.27],[-.34+j*.16,.10+((j+n)%2)*.05,.01],material(colors[(j+n)%5]),.022,g);
    }
    box('tote-bottom',[w,.018,d],[0,.01,0],clear,0,g);
    for(const x of [-w/2,w/2])box('translucent-side',[.012,h,d],[x,h/2,0],clear,0,g);
    for(const z of [-d/2,d/2])box('translucent-front-back',[w,h,.012],[0,h/2,z],clear,0,g);
    box('overhanging-lid',[w+.045,.025,d+.04],[0,h+.014,0],material(n===4?'#68767c':'#a7b1b1'),.008,g);
    for(const x of [-.43,.43])box('lid-latch',[.075,.045,.035],[x,h-.005,d/2+.02],black,.006,g);
    box('inventory-label',[.12,.07,.003],[.08,.21,d/2+.009],white,0,g);
  }
  // Slim chrome wire shelving directly beside the door track.
  const sx=.56,sw=.64,sd=.48;
  for(const x of [sx-sw/2,sx+sw/2])for(const z of [.09,.09+sd])tube('wire-rack-post',[[x,.03,z],[x,1.64,z]],.014);
  for(const y of [.12,.53,.96,1.42]){
    for(const z of [.09,.09+sd])box('shelf-edge',[sw,.028,.018],[sx,y,z],steel);
    for(let j=0;j<15;j++)box('shelf-wire',[.006,.007,sd],[sx-sw/2+j*sw/14,y,.09+sd/2],steel);
  }
  for(let j=0;j<4;j++)parcel('shelf-supply-box',[.36+(j%2)*.28,1.44+Math.floor(j/2)*.20,.34],[.25,.19,.34],material(['#d4d4c5','#b3974d','#e1dfd3','#e4e2d7'][j]));
  for(let j=0;j<5;j++)box('shelf-books',[.045,.27,.25],[.37+j*.065,.69,.29],j%2?white:card).rotation.z=-.18;
  for(let j=0;j<3;j++)box('shallow-parts-case',[.44,.075,.34],[sx,.18+j*.085,.32],material('#8e9692'),.01);
  parcel('blue-lid-carton',[.76,.97,.35],[.36,.21,.37]);box('blue-box-lid',[.39,.035,.40],[.76,1.2,.35],blue);
  // Box stack and the tall white slatted frame visible immediately left of the ladder.
  parcel('lower-appliance-carton',[2.20,.05,.35],[.57,.70,.58]);
  parcel('middle-storage-carton',[2.20,.75,.35],[.57,.63,.58]);
  parcel('insulation-carton',[2.20,1.38,.31],[.61,.47,.54],material('#a44b5b'));
  parcel('small-appliance-carton',[2.20,1.85,.31],[.53,.43,.49],material('#d6c7aa'));
  const frame=new T.Group();frame.name='leaning-white-slatted-frame';frame.position.set(2.16,.05,.79);frame.rotation.x=-.12;root.add(frame);
  for(const x of [-.28,.28])box('frame-upright',[.055,1.35,.055],[x,.675,0],white,.007,frame);
  for(let j=0;j<9;j++)box('frame-cross-slat',[.54,.04,.035],[0,.19+j*.14,0],white,.005,frame);
  // Small three-tier utility cart in front of the wire shelf.
  const cart=new T.Group();cart.name='white-three-tier-utility-cart';cart.position.set(.88,0,.98);root.add(cart);
  for(const x of [-.20,.20])for(const z of [-.16,.16]){
    tube('cart-upright',[[x,.07,z],[x,.82,z]],.013,white,cart);
    box('cart-caster',[.035,.07,.055],[x,.035,z],black,.015,cart);
  }
  for(const y of [.14,.43,.72]){
    box('tray-base',[.45,.02,.38],[0,y,0],white,0,cart);
    for(const z of [-.19,.19])box('tray-rim',[.45,.07,.012],[0,y+.035,z],white,0,cart);
    for(const x of [-.22,.22])box('tray-end',[.012,.07,.38],[x,y+.035,0],white,0,cart);
    box('cart-stored-gear',[.28,.11,.24],[0,y+.08,0],y>.6?black:material('#8b5550'),.035,cart);
  }
  // Filled recycling/storage sacks: irregular, tied silhouettes, with muted contents.
  const bagMat=new T.MeshStandardMaterial({color:'#b8c5c3',roughness:.8,transparent:true,opacity:.44,depthWrite:false});
  const sackPositions:V3[]=[[1.48,.33,1.02],[1.99,.30,1.10],[1.54,.28,1.62],[2.13,.29,1.67],[1.87,.72,.88]];
  sackPositions.forEach((p,i)=>{
    const g=new T.Group();g.name=`filled-storage-sack-${i+1}`;g.position.set(...p);root.add(g);
    for(let j=0;j<5;j++)box('bag-contents',[.16,.17,.20],[(j%2-.5)*.23,(Math.floor(j/2)-1)*.12,((j+i)%2-.5)*.19],material(['#c5d0c9','#abbbb0','#ddd7cd','#be938a','#939fa1'][j]),.025,g);
    const geo=new T.SphereGeometry(1,20,16);const a=geo.attributes.position;
    for(let j=0;j<a.count;j++){const x=a.getX(j),y=a.getY(j),z=a.getZ(j);const ripple=1+.055*Math.sin(x*19+y*13+i)*Math.cos(z*17);a.setXYZ(j,x*.29*ripple,y*.32*ripple,z*.28*ripple);}geo.computeVertexNormals();
    const shell=new T.Mesh(geo,bagMat);shell.name='creased-plastic-sack';g.add(shell);
    tube('gathered-bag-neck',[[-.05,.25,0],[0,.38,.01],[.04,.40,.02]],.035,white,g);
    tube('bag-tie',[[-.07,.33,0],[0,.35,.035],[.07,.33,0]],.008,blue,g);
  });
  // Folded green fabric chair/frame and blue folding stand bridge the gap to the ladder.
  const folded=new T.Group();folded.name='folded-green-garden-chair';folded.position.set(2.52,.12,1.02);folded.rotation.z=-.16;root.add(folded);
  for(const x of [-.23,.23])tube('chair-folded-frame',[[x,0,.04],[x,1.10,0],[x*.9,1.20,.03]],.014,steel,folded);
  box('folded-chair-fabric',[.43,.78,.045],[0,.70,.015],material('#526443'),.015,folded);
  for(const x of [2.69,3.08])tube('blue-folding-stand',[[x,.04,1.20],[x,1.05,.92]],.018,blue);
  box('stand-crossbar',[.45,.04,.04],[2.88,1.04,.92],blue);
  // Brushed-metal pedal bin, photographed just in front of the storage pile.
  const bin=new T.Mesh(new T.CylinderGeometry(.20,.20,.66,40),steel);bin.name='stainless-pedal-bin';bin.position.set(2.78,.35,1.56);bin.castShadow=true;root.add(bin);
  const lid=new T.Mesh(new T.CylinderGeometry(.21,.21,.045,40),black);lid.name='bin-black-lid';lid.position.set(2.78,.70,1.56);root.add(lid);
  box('bin-foot-pedal',[.12,.025,.11],[2.78,.035,1.79],black,.01);
  root.userData.provenance='Photos 44/48/92; east-wall alignment measured, individual storage dimensions and occluded contents approximate.';
}
