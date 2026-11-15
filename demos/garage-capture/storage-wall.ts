import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { V3 } from '../../packages/room-runtime/types';

// Projected independently from photo 32 and 36 onto the measured x=2.8125 wall.
// Occlusion by the refrigerator makes the far jamb an estimate, not RoomPlan data.
export const cornerDoor = {kind:'door',u0:5.715,u1:6.525,v0:0,v1:2.065};

/** Coordinates are wall-local: u increases toward the refrigerator; +z faces inside. */
export function addStorageWallDetails(wall:T.Object3D) {
  const details=new T.Group();details.name='storage-wall-refinement';wall.add(details);
  const mat=(color:string,roughness=.7,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const ivory=mat('#d3d0c2'),dark=mat('#252a29'),aluminum=mat('#a8adaa',.32,.75),wood=mat('#917154'),brass=mat('#aa9256',.3,.65);
  const red=mat('#a3333d',.95),blackFabric=mat('#242a29',1),green=mat('#626b48',1),cardboard=mat('#ac8e60');
  function box(name:string,s:V3,p:V3,m:T.Material=ivory,r=0,host:T.Object3D=details){
    const geometry=r?new RoundedBoxGeometry(...s,3,r):new T.BoxGeometry(...s);
    const mesh=new T.Mesh(geometry,m);mesh.name=name;mesh.position.set(...p);mesh.castShadow=mesh.receiveShadow=true;host.add(mesh);return mesh;
  }
  function tube(name:string,points:V3[],radius:number,m:T.Material=aluminum,host:T.Object3D=details){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const mesh=new T.Mesh(new T.TubeGeometry(curve,16,radius,8,false),m);mesh.name=name;mesh.castShadow=true;host.add(mesh);return mesh;
  }
  function disk(name:string,r:number,depth:number,p:V3,m:T.Material=dark,host:T.Object3D=details){
    const mesh=new T.Mesh(new T.CylinderGeometry(r,r,depth,24),m);mesh.rotation.x=Math.PI/2;mesh.position.set(...p);mesh.name=name;mesh.castShadow=true;host.add(mesh);return mesh;
  }
  // Six-panel closed door, with visible wood surround and brass lock/lever.
  const {u0,u1,v1}=cornerDoor,mid=(u0+u1)/2,w=u1-u0;
  box('corner-door-slab',[w-.025,v1-.025,.042],[mid,v1/2,-.012],ivory);
  for(const u of [u0-.025,u1+.025])box('exposed-wood-jamb',[.055,v1+.075,.055],[u,(v1+.075)/2,.012],wood);
  box('wood-header',[w+.11,.055,.055],[mid,v1+.045,.012],wood);
  for(const u of [u0+.012,u1-.012])box('painted-inner-jamb',[.025,v1,.035],[u,v1/2,.040],ivory);
  box('painted-inner-header',[w,.028,.035],[mid,v1-.006,.04],ivory);
  for(const [y,h] of [[.41,.56],[1.13,.66],[1.79,.29]])for(const side of [-1,1]){
    const x=mid+side*w*.235,pw=w*.37;
    box('door-panel-recess',[pw,h,.006],[x,y,.012],mat('#c4c1b4'));
    box('raised-door-panel',[pw-.035,h-.035,.014],[x,y,.019],ivory,.008);
    for(const xx of [x-pw/2,x+pw/2])box('panel-molding',[.012,h+.014,.017],[xx,y,.026],ivory);
    for(const yy of [y-h/2,y+h/2])box('panel-molding',[pw+.012,.012,.017],[x,yy,.026],ivory);
  }
  const handleU=u0+.12;
  box('deadbolt-plate',[.055,.065,.015],[handleU,1.04,.045],brass,.005);
  disk('deadbolt',.018,.014,[handleU,1.04,.062],brass);
  disk('lever-rosette',.026,.017,[handleU,.89,.05],brass);
  tube('brass-lever',[[handleU,.89,.055],[handleU,.89,.095],[handleU+.09,.90,.095]],.009,brass);
  for(const y of [.24,1.03,1.84])box('door-hinge',[.018,.065,.018],[u1-.02,y,.047],aluminum);
  box('door-sill',[w,.018,.16],[mid,.009,.045],aluminum);
  box('corner-doormat',[.70,.012,.39],[mid,.01,.32],mat('#48464a',1));

  // Hook rail and wall-mounted extension ladder, evidenced by photos 36 and 92.
  box('black-hook-rail',[3.55,.12,.045],[3.55,2.56,.04],dark);
  for(const u of [2.1,2.55,2.95,4.1,4.75,5.1])tube('rail-hook',[[u,2.55,.06],[u,2.40,.09],[u,2.36,.14],[u,2.42,.18]],.009,dark);
  const ladder=new T.Group();ladder.name='aluminum-extension-ladder';ladder.position.set(3.91,.27,.16);ladder.rotation.x=-.055;details.add(ladder);
  for(const x of [-.21,.21]){
    box('ladder-outer-rail',[.055,2.43,.07],[x,1.215,0],aluminum,.004,ladder);
    box('ladder-inner-rail',[.04,2.16,.05],[x*.80,1.39,.07],aluminum,.004,ladder);
    box('rubber-ladder-foot',[.07,.12,.09],[x,.06,0],dark,.008,ladder);
  }
  for(let n=0;n<8;n++){
    box('ladder-rung',[.42,.035,.085],[0,.20+n*.30,.015],aluminum,.005,ladder);
    for(const offset of [-.022,0,.022])box('rung-grip',[.39,.004,.004],[0,.219+n*.30,.015+offset],dark,0,ladder);
  }
  tube('ladder-rope',[[-.15,.35,.11],[-.15,2.25,.11],[.15,2.25,.11],[.15,.75,.11]],.005,ivory,ladder);
  // Hanging racket case and long fabric bag have different silhouettes.
  const racket=box('olive-racket-case',[.62,.31,.12],[2.74,2.20,.17],green,.10);racket.rotation.z=-.25;
  box('racket-handle-sleeve',[.27,.12,.10],[2.33,2.32,.17],green,.035).rotation.z=-.25;
  tube('racket-shoulder-strap',[[2.32,2.42,.21],[2.32,1.89,.27],[2.88,1.87,.29],[3.00,2.30,.22]],.012,blackFabric);
  const bag=box('hanging-black-equipment-bag',[.34,.91,.19],[3.21,1.78,.21],blackFabric,.08);bag.rotation.z=.10;
  tube('bag-zipper',[[3.24,1.38,.315],[3.18,1.82,.32],[3.21,2.15,.315]],.003,aluminum);
  tube('bag-hanging-loop',[[3.11,2.17,.20],[3.18,2.42,.16],[3.27,2.18,.20]],.012,dark);

  // Equipment clustered below the ladder, leaving the door's opening clear.
  const dumbbellRack=new T.Group();dumbbellRack.name='weights-and-red-duffel';dumbbellRack.position.set(4.54,0,.79);details.add(dumbbellRack);
  for(const x of [-.23,.23])box('weight-stand-leg',[.04,.68,.06],[x,.34,0],dark,.003,dumbbellRack);
  box('weight-stand-base',[.66,.06,.43],[0,.035,0],dark,.005,dumbbellRack);
  for(const y of [.27,.56]){
    tube('dumbbell-shaft',[[-.18,y,.10],[.18,y,.10]],.023,aluminum,dumbbellRack);
    for(const x of [-.23,-.18,-.13,.13,.18,.23]){
      const plate=disk('weight-plate',.11,.035,[x,y,.10],dark,dumbbellRack);plate.rotation.z=Math.PI/2;plate.rotation.x=0;
    }
  }
  box('red-duffel-bag',[.61,.29,.34],[0,.79,0],red,.10,dumbbellRack);
  for(const x of [-.19,.19]){
    box('duffel-webbing',[.035,.27,.355],[x,.79,0],dark,.005,dumbbellRack);
    tube('duffel-handle',[[x,.88,-.10],[x,1.01,0],[x,.88,.10]],.012,dark,dumbbellRack);
  }
  // Rolled exercise mat, folded metal frame and long-handled tools.
  box('folded-black-mat',[.55,.93,.10],[5.05,.49,.66],dark,.025).rotation.z=-.06;
  for(let n=0;n<7;n++)box('mat-fold-seam',[.55,.006,.01],[5.05,.10+n*.13,.718],mat('#454747'));
  for(const u of [3.20,3.30,3.40,3.50])box('folded-canopy-leg',[.035,1.22,.045],[u,.62,.65],aluminum,.003).rotation.z=.055;
  const bucket=new T.Mesh(new T.CylinderGeometry(.17,.14,.34,24),dark);bucket.position.set(3.62,.17,1.03);bucket.name='tool-bucket';details.add(bucket);
  for(let n=0;n<5;n++){
    const x=3.62+(n-2)*.05,tip=x+(n-2)*.07;
    tube('tool-handle',[[x,.12,1.03],[tip,1.23+n*.07,1.06]],.013,mat(['#287caa','#575c50','#b52d3a','#d4bf60','#426a5b'][n]));
  }
  // Distinct boxes beside the ladder, rather than repeating identical bins.
  for(let n=0;n<3;n++){
    box('stacked-carton',[.43,.26,.40],[2.82,.14+n*.27,.40],cardboard,.003);
    box('blue-packing-tape',[.065,.004,.40],[2.82,.272+n*.27,.40],mat('#306594'));
  }
  const rolled=new T.Mesh(new T.CylinderGeometry(.25,.25,.39,28),cardboard);rolled.name='large-rolled-packing-sheet';rolled.position.set(2.80,1.02,.43);rolled.rotation.z=.23;details.add(rolled);
  // Open carton and teal/cream booster seat visible in the foreground of photo 36.
  const carton=new T.Group();carton.name='open-box-with-booster-seat';carton.position.set(4.12,0,1.42);carton.rotation.y=-.15;details.add(carton);
  const cw=.60,ch=.60,cd=.55;
  box('open-box-base',[cw,.018,cd],[0,.012,0],cardboard,0,carton);
  for(const x of [-cw/2,cw/2])box('carton-side',[.014,ch,cd],[x,ch/2,0],cardboard,0,carton);
  for(const z of [-cd/2,cd/2])box('carton-front-back',[cw,ch,.014],[0,ch/2,z],cardboard,0,carton);
  for(const side of [-1,1]){
    const flap=box('open-cardboard-flap',[cw,.012,.16],[0,ch+.035,side*(cd/2+.07)],cardboard,0,carton);flap.rotation.x=side*.48;
    box('small-tape-tab',[.09,.03,.004],[.12,ch-.04,side*(cd/2+.009)],mat('#406c9e'),0,carton);
  }
  const booster=new T.Group();booster.name='teal-child-booster-seat';booster.position.set(0,ch+.04,0);booster.rotation.x=-.13;booster.rotation.z=.13;carton.add(booster);
  const teal=mat('#309e8f',.45),cream=mat('#dedfce',.5);
  box('booster-cream-base',[.43,.09,.37],[0,0,0],cream,.035,booster);
  box('booster-seat-pad',[.29,.07,.28],[0,.065,.025],teal,.03,booster);
  box('booster-back',[.37,.29,.065],[0,.21,-.14],teal,.03,booster);
  for(const side of [-1,1]){
    box('booster-arm-support',[.07,.17,.25],[side*.18,.13,.015],cream,.025,booster);
    box('booster-teal-arm',[.09,.06,.27],[side*.18,.23,.02],teal,.025,booster);
  }
  box('booster-crotch-post',[.07,.13,.07],[0,.12,.14],cream,.025,booster);
  tube('booster-safety-strap',[[-.16,.10,.10],[0,.11,.12],[.16,.10,.10]],.012,dark,booster);
  // Small adjacent carton and a folded gate, both independently editable.
  box('small-floor-carton',[.28,.27,.33],[4.60,.135,1.47],cardboard,.002);
  const gate=new T.Group();gate.name='folded-child-gate';gate.position.set(3.47,.60,.86);gate.rotation.z=-.12;details.add(gate);
  for(const x of [-.23,.23])box('gate-frame',[.045,1.12,.04],[x,0,0],ivory,.004,gate);
  for(const y of [-.54,.54])box('gate-frame',[.50,.045,.04],[0,y,0],ivory,.004,gate);
  for(let n=0;n<7;n++)box('gate-slat',[.018,1.06,.025],[-.19+n*.063,0,0],ivory,.002,gate);
  // Overhead platforms and luggage now belong to the roof cutaway assembly.
  details.userData.provenance='Photo 32/36 door projection; photo-guided equipment shapes and positions are approximate.';
}
