import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { V3 } from '../../packages/room-runtime/types';

/** Freestanding contents, independent of wall cutaways. Photo poses 0, 44, 48, 84. */
export function buildMiddleItems(){
  const root=new T.Group();root.name='middle-floor-items';
  const mat=(color:string,roughness=.7,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const black=mat('#202426'),rubber=mat('#181c1c',.95),steel=mat('#a5aaa7',.3,.75),red=mat('#b72740'),white=mat('#deded0'),green=mat('#278f68'),yellow=mat('#e5bf22'),fabric=mat('#293e35',1);
  function group(name:string,p:V3,angle=0){const g=new T.Group();g.name=name;g.position.set(...p);g.rotation.y=angle;root.add(g);return g;}
  function box(g:T.Object3D,name:string,s:V3,p:V3,m:T.Material=black,r=.01){const mesh=new T.Mesh(r?new RoundedBoxGeometry(...s,3,r):new T.BoxGeometry(...s),m);mesh.name=name;mesh.position.set(...p);mesh.castShadow=mesh.receiveShadow=true;g.add(mesh);return mesh;}
  function tube(g:T.Object3D,name:string,points:V3[],radius=.015,m:T.Material=steel){const mesh=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),24,radius,8,false),m);mesh.name=name;mesh.castShadow=true;g.add(mesh);return mesh;}
  function wheel(g:T.Object3D,name:string,p:V3,r:number,w:number,m:T.Material=rubber){const mesh=new T.Mesh(new T.CylinderGeometry(r,r,w,40),m);mesh.name=name;mesh.rotation.z=Math.PI/2;mesh.position.set(...p);mesh.castShadow=true;g.add(mesh);return mesh;}
  function ellipsoid(g:T.Object3D,name:string,p:V3,s:V3,m:T.Material){const mesh=new T.Mesh(new T.SphereGeometry(1,24,16),m);mesh.name=name;mesh.position.set(...p);mesh.scale.set(...s);mesh.castShadow=true;g.add(mesh);return mesh;}
  // Stationary cycle: rear saddle, front flywheel, diagonal frame and raised display.
  const bike=group('stationary-exercise-bike',[-.05,0,.32],-.53);
  for(const z of [-.58,.57]){
    box(bike,'stabilizer',[.60,.065,.12],[0,.045,z]);
    for(const x of [-.26,.26])box(bike,'stabilizer-foot',[.075,.025,.14],[x,.014,z],rubber);
  }
  wheel(bike,'flywheel',[0,.39,-.44],.30,.055);
  wheel(bike,'flywheel-machined-ring',[0,.39,-.44],.25,.061,steel);
  wheel(bike,'flywheel-black-face',[0,.39,-.44],.235,.065);
  for(const x of [-.08,.08])tube(bike,'front-fork',[[x,.08,-.58],[x,.44,-.49],[x,1.03,-.32]],.041,black);
  tube(bike,'diagonal-cycle-frame',[[0,.23,.43],[0,.63,.12],[0,.96,-.28]],.075,black);
  tube(bike,'rear-frame',[[0,.08,.57],[0,.37,.28],[0,.76,.34]],.045,black);
  wheel(bike,'crank-housing',[0,.36,.20],.11,.17);
  for(const side of [-1,1]){
    tube(bike,'crank-arm',[[side*.105,.36,.20],[side*.13,.36+side*.12,.20+side*.10]],.016,steel);
    box(bike,'pedal',[.13,.035,.09],[side*.19,.36+side*.12,.20+side*.10]);
    tube(bike,'pedal-cage',[[side*.19-.05,.39+side*.12,.2+side*.10],[side*.19,.45+side*.12,.2+side*.10],[side*.19+.05,.39+side*.12,.2+side*.10]],.008,black);
  }
  box(bike,'adjustable-seat-post',[.043,.42,.045],[0,.79,.34],steel);
  ellipsoid(bike,'saddle-rear',[0,1.01,.40],[.15,.045,.10],rubber);
  ellipsoid(bike,'saddle-nose',[0,1.012,.29],[.064,.035,.14],rubber);
  box(bike,'handlebar-post',[.065,.47,.065],[0,1.09,-.34]);
  tube(bike,'padded-loop-handlebar',[[-.27,1.32,-.55],[-.27,1.21,-.29],[0,1.20,-.20],[.27,1.21,-.29],[.27,1.32,-.55]],.024,rubber);
  tube(bike,'display-stalk',[[0,1.25,-.35],[0,1.48,-.48]],.025,black);
  const monitor=box(bike,'display-bezel',[.53,.33,.035],[0,1.50,-.49],black,.016);monitor.rotation.x=-.12;
  const screen=box(bike,'dark-display-glass',[.495,.292,.004],[0,1.50,-.468],mat('#15191f',.22),.006);screen.rotation.x=-.12;
  box(bike,'resistance-knob',[.065,.07,.065],[0,.96,-.04],red,.015);
  tube(bike,'power-cord',[[0,.08,.38],[.32,.013,.55],[.65,.012,.29],[.78,.012,.54],[.98,.012,.41]],.004,black);
  box(bike,'power-adapter',[.15,.035,.07],[.74,.025,.49]);
  // Red stroller with curved fabric canopy, tubular chassis and open lower basket.
  const stroller=group('red-stroller',[-1.28,0,-.08],.06);
  for(const x of [-.29,.29]){
    wheel(stroller,'large-rear-wheel',[x,.16,-.36],.16,.065);
    wheel(stroller,'small-front-wheel',[x,.11,.40],.11,.045);
    tube(stroller,'silver-stroller-frame',[[x,.16,-.36],[x,.66,.21],[x,.88,-.28]],.025,steel);
    tube(stroller,'front-strut',[[x,.11,.40],[x,.56,.18],[x,.77,-.16]],.022,steel);
  }
  box(stroller,'basket-floor',[.49,.055,.60],[0,.20,-.02],fabric,.035);
  for(const x of [-.24,.24])box(stroller,'basket-side',[.025,.18,.60],[x,.29,-.02],fabric,.015);
  box(stroller,'seat-cushion',[.43,.08,.35],[0,.53,.10],white,.04);
  const back=box(stroller,'padded-seat-back',[.43,.43,.075],[0,.75,-.13],white,.05);back.rotation.x=-.22;
  for(const x of [-.21,.21])box(stroller,'seat-red-side',[.07,.22,.42],[x,.64,.03],red,.035);
  tube(stroller,'handle',[[ -.29,.75,-.27],[-.29,1.03,-.43],[.29,1.03,-.43],[.29,.75,-.27]],.023,black);
  tube(stroller,'front-bumper',[[-.24,.66,.23],[0,.65,.31],[.24,.66,.23]],.023,black);
  // Open-ended curved hood, with stitched ribs, avoids a solid block canopy.
  const canopyGeo=new T.SphereGeometry(1,28,16,0,Math.PI*2,0,Math.PI/2);
  canopyGeo.scale(.29,.27,.32);
  const canopy=new T.Mesh(canopyGeo,new T.MeshStandardMaterial({color:'#c62b48',roughness:.95,side:T.DoubleSide}));canopy.name='curved-red-fabric-canopy';canopy.position.set(0,.85,-.13);canopy.castShadow=true;stroller.add(canopy);
  box(stroller,'red-canopy-back-panel',[.49,.31,.055],[0,.76,-.31],red,.055);
  for(const z of [-.25,-.10,.04])tube(stroller,'canopy-seam',[[-.27,.88,z],[-.19,1.04,z],[0,1.10,z],[.19,1.04,z],[.27,.88,z]],.004,red);
  for(const x of [-.10,.10])tube(stroller,'seat-harness',[[x,.90,-.07],[x*.5,.61,.12],[x,.55,.20]],.012,black);
  box(stroller,'harness-buckle',[.05,.05,.025],[0,.61,.15]);
  // Child's push car and its tall parent handle near the main door.
  const car=group('red-child-push-car',[.80,0,-2.05],-.25);
  box(car,'rounded-car-body',[.43,.19,.73],[0,.22,0],red,.07);
  box(car,'car-bonnet',[.40,.12,.25],[0,.34,.23],red,.05);
  box(car,'black-seat',[.28,.08,.30],[0,.36,-.09],black,.04);
  box(car,'seat-back',[.29,.24,.065],[0,.46,-.24],black,.04);
  for(const x of [-.225,.225])for(const z of [-.22,.25]){wheel(car,'toy-car-tire',[x,.14,z],.115,.065);wheel(car,'toy-car-hub',[x*1.16,.14,z],.065,.008,steel);}
  tube(car,'steering-column',[[0,.30,.12],[0,.52,.10]],.018,black);
  const ring=new T.Mesh(new T.TorusGeometry(.09,.012,8,28),black);ring.name='toy-steering-wheel';ring.rotation.x=-.8;ring.position.set(0,.53,.10);car.add(ring);
  tube(car,'parent-push-handle',[[0,.22,-.32],[0,.86,-.43],[0,1.10,-.44]],.025,black);
  tube(car,'push-handle-loop',[[-.11,1.12,-.44],[-.11,1.20,-.44],[.11,1.20,-.44],[.11,1.12,-.44],[-.11,1.12,-.44]],.018,black);
  // White molded garden chair: fan-shaped slats and arms rather than a solid back.
  function chair(name:string,p:V3,angle:number){const g=group(name,p,angle);box(g,'molded-seat',[.48,.045,.43],[0,.43,0],white,.035);for(const x of [-.21,.21])for(const z of [-.17,.17])tube(g,'tapered-chair-leg',[[x*1.12,.02,z*1.25],[x,.45,z]],.019,white);
    for(const x of [-.25,.25]){tube(g,'arm-support',[[x,.44,.13],[x,.65,.13],[x,.67,-.22]],.021,white);}
    tube(g,'curved-back-rim',[[-.25,.46,-.19],[-.27,.88,-.23],[0,.96,-.27],[.27,.88,-.23],[.25,.46,-.19]],.025,white);
    for(let j=-4;j<=4;j++)tube(g,'fan-back-slat',[[j*.035,.48,-.20],[j*.048,.85+(.04*(1-Math.abs(j)/4)),-.245]],.010,white);return g;}
  chair('white-chair-by-door',[.03,0,-2.52],.12);
  const fallen=chair('overturned-white-chair',[.93,.25,-.73],-.7);fallen.rotation.z=Math.PI/2;
  // Folded kick scooter lies across the floor beside the cycle.
  const scooter=group('folded-silver-kick-scooter',[.40,.035,-.40],.7);
  box(scooter,'scooter-deck',[.12,.035,.43],[0,.055,0],steel,.014);
  box(scooter,'deck-grip',[.09,.004,.31],[0,.075,0],rubber,.006);
  for(const z of [-.23,.24])wheel(scooter,'scooter-wheel',[0,.045,z],.055,.025);
  tube(scooter,'folded-steering-stem',[[0,.06,.18],[0,.10,-.18],[0,.12,-.85]],.018,steel);
  tube(scooter,'scooter-handlebar',[[-.22,.12,-.85],[.22,.12,-.85]],.017,steel);
  for(const x of [-.18,.18])box(scooter,'scooter-grip',[.11,.035,.04],[x,.12,-.85],black,.015);
  // Green toy lawnmower and balls occupy the aisle beside the stroller.
  const mower=group('green-toy-lawnmower',[-1.14,0,.77],.08);
  box(mower,'mower-deck',[.36,.12,.37],[0,.13,0],green,.045);
  box(mower,'yellow-toy-engine',[.20,.07,.18],[0,.22,0],yellow,.025);
  for(const x of [-.19,.19])for(const z of [-.13,.13])wheel(mower,'mower-wheel',[x,.085,z],.075,.04,black);
  tube(mower,'mower-handle',[[-.13,.18,-.14],[-.13,.58,-.36],[.13,.58,-.36],[.13,.18,-.14]],.015,black);
  function ball(name:string,p:V3,r:number,color:T.Material){const g=group(name,p);ellipsoid(g,'ball',[0,r,0],[r,r,r],color);for(const rot of [0,Math.PI/2]){const seam=new T.Mesh(new T.TorusGeometry(r+.001,.0025,6,40),black);seam.rotation.y=rot;seam.position.y=r;g.add(seam);}return g;}
  ball('basketball',[.02,0,-1.31],.12,mat('#b26640'));
  ball('blue-and-cream-play-ball',[-1.45,0,.67],.14,mat('#7caeb5'));
  const can=group('blue-elephant-watering-can',[.19,0,-1.02],.4);
  ellipsoid(can,'watering-can-body',[0,.085,0],[.12,.085,.08],mat('#77a7ce'));
  tube(can,'watering-can-handle',[[-.06,.12,0],[0,.21,0],[.08,.13,0]],.016,mat('#77a7ce'));
  tube(can,'curved-spout',[[.08,.08,0],[.17,.08,0],[.22,.14,0]],.018,mat('#77a7ce'));
  const bag=group('black-floor-duffel',[-1.72,0,.93],.25);box(bag,'soft-duffel',[.50,.25,.30],[0,.14,0],rubber,.09);for(const x of [-.13,.13])tube(bag,'duffel-handle',[[x,.20,-.10],[x,.35,0],[x,.20,.10]],.013,black);
  const tote=group('blue-shopping-bag',[-1.75,0,1.80],-.2);box(tote,'creased-blue-bag',[.35,.28,.24],[0,.15,0],mat('#285aa1'),.045);tube(tote,'bag-carry-handles',[[-.10,.26,0],[-.07,.40,0],[.07,.40,0],[.10,.26,0]],.012,black);
  // Shallow open toy bins behind the cycle, visible from the laundry-facing photo.
  const binMat=new T.MeshStandardMaterial({color:'#d7ded8',transparent:true,opacity:.45,roughness:.65,depthWrite:false});
  for(let n=0;n<2;n++){const g=group(`open-floor-toy-bin-${n}`,[.22+n*.64,0,1.70],-.08);box(g,'bin-bottom',[.59,.018,.42],[0,.025,0],binMat,0);for(const x of [-.29,.29])box(g,'bin-side',[.014,.26,.42],[x,.15,0],binMat,0);for(const z of [-.21,.21])box(g,'bin-end',[.59,.26,.014],[0,.15,z],binMat,0);for(let j=0;j<5;j++)box(g,'stored-toy',[.08,.07,.13],[-.20+j*.10,.075+(j%2)*.06,0],j%2?red:yellow,.015);}
  const cart=group('wire-utility-cart',[-1.88,0,-.10],.03);
  for(const x of [-.22,.22])for(const z of [-.28,.28])wheel(cart,'cart-wheel',[x,.09,z],.085,.035);
  box(cart,'cart-floor',[.46,.025,.60],[0,.20,0],black,0);
  for(const x of [-.23,.23]){
    for(const y of [.23,.38,.54,.70])tube(cart,'basket-horizontal-wire',[[x,y,-.30],[x,y,.30]],.005,black);
    for(let j=0;j<8;j++)tube(cart,'basket-vertical-wire',[[x,.20,-.30+j*.085],[x,.71,-.30+j*.085]],.004,black);
  }
  for(const z of [-.30,.30])for(const y of [.23,.38,.54,.70])tube(cart,'basket-end-wire',[[-.23,y,z],[.23,y,z]],.005,black);
  tube(cart,'cart-tall-handle',[[-.23,.20,-.30],[-.23,1.10,-.36],[.23,1.10,-.36],[.23,.20,-.30]],.015,black);
  for(let j=0;j<5;j++)ellipsoid(cart,'cart-toy',[.10*(j%2?1:-1),.30+j*.07,0],[.14,.10,.13],j%2?red:yellow);
  box(cart,'lime-fabric-bag',[.30,.35,.16],[0,.73,.19],mat('#a1ab3a'),.045);
  tube(cart,'fabric-bag-loop',[[-.10,.86,.19],[0,1.0,.19],[.10,.86,.19]],.012,green);
  const pedal=group('portable-pedal-exerciser',[-.12,0,-1.74],-.3);
  for(const z of [-.21,.21])box(pedal,'exercise-base-foot',[.38,.04,.08],[0,.025,z],black);
  ellipsoid(pedal,'pedal-resistance-case',[0,.19,0],[.09,.19,.16],steel);
  for(const side of [-1,1]){
    tube(pedal,'pedal-crank',[[side*.08,.19,0],[side*.18,.19+side*.07,.10]],.013,black);
    box(pedal,'exercise-pedal',[.12,.025,.09],[side*.22,.19+side*.07,.10],black);
  }
  const carton=group('open-floor-carton',[-.65,0,-2.18],-.28);
  const cardboard=mat('#ae8c58');box(carton,'carton-bottom',[.58,.02,.39],[0,.02,0],cardboard,0);
  for(const x of [-.29,.29])box(carton,'carton-end',[.012,.22,.39],[x,.12,0],cardboard,0);
  for(const z of [-.195,.195]){box(carton,'carton-side',[.58,.22,.012],[0,.12,z],cardboard,0);const flap=box(carton,'open-flap',[.58,.012,.17],[0,.23,z*1.4],cardboard,0);flap.rotation.x=z>0?.4:-.4;}
  box(carton,'packed-black-equipment',[.42,.14,.27],[0,.11,0],black,.025);
  const toy=group('yellow-orange-floor-toy',[.31,0,-1.96],0);
  ellipsoid(toy,'yellow-rounded-shell',[0,.30,0],[.15,.18,.13],yellow);
  tube(toy,'orange-toy-loop',[[-.13,.25,0],[-.20,.49,0],[.03,.55,0],[.14,.35,0]],.045,mat('#de7b18'));
  box(toy,'toy-base',[.27,.06,.23],[0,.04,0],black,.025);
  root.userData.provenance='Photo 84 floor-ray estimates anchor cycle and stroller; photos 0/44/48 guide silhouettes and other placements. Small details approximate.';
  return root;
}
