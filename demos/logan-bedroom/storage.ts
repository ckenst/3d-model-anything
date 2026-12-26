import * as T from 'three';
import { box, cushion, cylinder, lathe, mesh, sphere, tube, type V3 } from '../../packages/room-runtime/helpers';

/** Measured table footprint; remaining furniture is estimated from posed photos 14–20. */
export async function buildStorage(): Promise<T.Group> {
  const root=new T.Group();root.name='logan-storage-and-toys';
  const mat=(color:string,roughness=.8,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const bronze=mat('#74633a',.42,.65),shelf=mat('#b1ada1'),cream=mat('#f2eee1'),yellow=mat('#efd164');
  const white=mat('#eceee8'),blue=mat('#78919c'),wood=mat('#d6b887'),dark=mat('#333b3d');
  const red=mat('#b92c23',.48),green=mat('#5ca845',.55),purple=mat('#51416e'),navy=mat('#22294c');
  const aqua=mat('#5da8b1'),paper=mat('#e3e4d5'),skin=mat('#dbc7a9'),cloth=mat('#d5d5d1',1),black=mat('#24282a');
  const block=(g:T.Object3D,name:string,size:V3,pos:V3,material:T.Material)=>{const m=box(size,pos,material);m.name=name;g.add(m);return m;};
  const rod=(g:T.Object3D,name:string,a:V3,b:V3,r:number,material:T.Material)=>{
    const start=new T.Vector3(...a),end=new T.Vector3(...b),delta=end.clone().sub(start);
    const m=mesh(new T.CylinderGeometry(r,r,delta.length(),10),material,name);m.position.copy(start.add(end).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());g.add(m);return m;
  };
  const item=(name:string,pos:V3,yaw=0)=>{const g=new T.Group();g.name=name;g.position.set(...pos);g.rotation.y=yaw;g.userData.physics={type:'static'};root.add(g);return g;};
  const estimated=(g:T.Group,detail:string)=>{g.userData.reference=detail;g.userData.measurement='Photo/pose estimate; not independently measured';};
  const table=item('bronze-changing-table',[.623,0,1.312],Math.PI);
  table.userData.reference='RoomPlan storage footprint .877 × .481 m; curved rails, shelves and pad from photos 14–20';
  const w=.877,d=.481,px=w/2-.018,pz=d/2-.018;
  for(const x of [-px,px])for(const z of [-pz,pz]){rod(table,'bronze-upright',[x,.025,z],[x,z<0?1.01:.908,z],.012,bronze);table.add(cylinder(.019,.012,[x,.019,z],bronze,12));}
  for(const y of [.135,.452,.789]){
    block(table,'inset-gray-shelf',[w-.045,.014,d-.045],[0,y,0],shelf);
    for(const z of [-pz,pz])rod(table,'shelf-edge',[-px,y-.008,z],[px,y-.008,z],.011,bronze);
    for(const x of [-px,px])rod(table,'shelf-side',[x,y-.008,-pz],[x,y-.008,pz],.011,bronze);
  }
  for(const [z,top] of [[-pz,1.01],[pz,.908]]){
    table.add(tube([[-px,.8,z],[-px,top-.03,z],[-px+.035,top,z],[px-.035,top,z],[px,top-.03,z],[px,.8,z]],.012,bronze,32));
    for(let n=0;n<13;n++){
      const x=-px+.035+n*(w-.105)/12;
      if(z<0)table.add(tube([[x-.024,.806,z],[x-.024,top-.045,z],[x,top-.021,z],[x+.024,top-.045,z],[x+.024,.806,z]],.0055,bronze,14));
      else{rod(table,'front-spindle',[x,.803,z],[x,top-.015,z],.0055,bronze);table.add(sphere(.012,[x,.847,z],bronze,[.8,1.25,.8]));}
    }
  }
  for(const x of [-px,px])rod(table,'side-guard',[x,.871,-pz],[x,.871,pz],.011,bronze);
  table.add(cushion([.79,.065,.408],[0,.828,0],.033,yellow,3));
  for(const z of [-.168,.168])table.add(cushion([.77,.055,.065],[0,.866,z],.025,yellow,3));
  const liner=new T.Shape();liner.moveTo(-.32,-.13);liner.quadraticCurveTo(-.37,0,-.30,.13);liner.lineTo(.22,.14);liner.quadraticCurveTo(.37,.12,.34,-.07);liner.quadraticCurveTo(.30,-.15,.22,-.13);liner.closePath();
  const pad=mesh(new T.ShapeGeometry(liner,16),white,'white-changing-liner');pad.rotation.x=-Math.PI/2;pad.position.y=.864;table.add(pad);
  table.add(tube([[-.13,.869,-.08],[-.06,.877,-.03],[-.08,.873,.04],[-.06,.87,.08]],.003,cloth,12));
  for(let stack=0;stack<3;stack++)for(let n=0;n<5-stack;n++){const m=cushion([.14,.018,.12],[-.24+stack*.145,.473+n*.021,-.08],.008,white,2);m.rotation.y=.05*(stack-1);table.add(m);}
  table.add(cushion([.27,.12,.21],[.225,.516,.02],.047,white,3),cushion([.265,.018,.205],[.225,.576,.02],.009,paper,2));
  block(table,'warmer-lid-seam',[.19,.002,.002],[.225,.582,.055],shelf);block(table,'warmer-indicator',[.021,.005,.003],[.225,.493,.126],green);
  table.add(cylinder(.025,.132,[-.04,.526,.12],aqua,16),cylinder(.026,.018,[-.04,.602,.12],white,16));
  for(let n=0;n<3;n++)table.add(cushion([.15,.025,.13],[-.30,.478+n*.023,.095],.01,n%2?navy:purple,2));
  block(table,'striped-storage-basket',[.27,.19,.32],[-.255,.24,-.01],cream);
  for(let n=0;n<5;n++)block(table,'basket-horizontal-stripe',[.272,.018,.323],[-.255,.163+n*.036,-.01],black);
  for(let n=0;n<7;n++){const pack=cushion([.16+(n%2)*.025,.045,.14],[.05+(n%3)*.085,.174+Math.floor(n/3)*.049,(n%2)*.12-.06],.016,n%3===0?aqua:white,2);pack.rotation.y=(n%3-1)*.18;table.add(pack);}
  table.add(cushion([.22,.065,.22],[.27,.204,.015],.018,navy,2));
  for(let n=0;n<4;n++)block(table,'package-print',[.13,.002,.012],[.27,.239,.015+(n-1.5)*.028],white);

  const rack=item('wood-sling-book-rack',[-.55,0,1.335],Math.PI);estimated(rack,'Stepped sling rack, photos 17–20; estimated .66 m wide, .86 m high');
  const shape=new T.Shape();shape.moveTo(-.19,0);shape.lineTo(.19,0);shape.lineTo(-.105,.855);shape.quadraticCurveTo(-.115,.885,-.145,.86);shape.closePath();
  for(const x of [-.325,.325]){const g=new T.ExtrudeGeometry(shape,{depth:.018,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.003,bevelThickness:.003});const m=mesh(g,wood,'sloped-wood-side');m.rotation.y=Math.PI/2;m.position.x=x-.009;rack.add(m);}
  block(rack,'bottom-plinth',[.65,.018,.39],[0,.023,0],wood);block(rack,'bin-top-shelf',[.65,.023,.36],[0,.255,0],wood);
  for(const [x,color,name] of [[-.158,yellow,'yellow-bin'],[.158,red,'red-bin']] as const){
    const b=new T.Group();b.name=name;rack.add(b);block(b,'bin-bottom',[.292,.012,.295],[x,.045,.025],color);
    for(const s of [-1,1])block(b,'bin-side',[.009,.18,.295],[x+s*.145,.135,.025],color);
    for(const z of [-.119,.17])block(b,'bin-face',[.292,.18,.009],[x,.135,z],color);
    block(b,'open-interior',[.275,.004,.27],[x,.10,.025],dark);b.add(cushion([.085,.028,.005],[x,.157,.176],.002,bronze,2),cushion([.065,.014,.006],[x,.157,.180],.002,black,2));
  }
  // Only individual cover faces sample photo 18. Pages, bindings, slings are geometry.
  const atlas=await new T.TextureLoader().loadAsync('/data/captures/logan-bedroom/photos/0018.jpg');atlas.colorSpace=T.SRGBColorSpace;
  const coverMat=new T.MeshStandardMaterial({map:atlas,roughness:.8});
  const cover=(g:T.Group,width:number,height:number,uv:number[])=>{const geo=new T.PlaneGeometry(width,height),attr=geo.getAttribute('uv');for(let i=0;i<4;i++)attr.setXY(i,uv[i*2]/960,1-uv[i*2+1]/1280);const m=mesh(geo,coverMat,'photographed-book-cover');m.position.z=.012;g.add(m);};
  const covers=[[319,669,397,681,315,726,393,738],[397,679,465,687,393,735,462,745],[468,685,541,698,465,740,538,753],[312,716,405,730,307,767,401,780],[410,732,472,739,407,776,468,786],[474,740,536,749,470,786,532,795],[304,763,379,774,300,806,374,816],[384,775,454,783,380,818,450,828],[458,785,532,795,454,829,527,838],[297,807,375,818,292,852,371,860],[379,820,458,830,375,863,454,873],[459,832,526,840,455,875,521,882]];
  for(let row=0;row<4;row++){
    const y=.365+row*.115,z=.112-row*.066;block(rack,'sling-bottom',[.616,.015,.078],[0,y-.01,z-.025],cream);rack.add(cushion([.615,.095,.012],[0,y+.025,z+.02],.005,cream,2));rod(rack,'white-pocket-rod',[-.322,y+.079,z+.027],[.322,y+.079,z+.027],.008,white);
    for(let n=0;n<3;n++){const book=new T.Group();book.name=`display-book-${row}-${n}`;book.position.set((n-1)*.195,y+.12,z-.015);book.rotation.x=-.10;const h=.19+(n%2)*.015;block(book,'page-block',[.185,h,.018],[0,0,0],paper);cover(book,.189,h+.004,covers[(3-row)*3+n]);rack.add(book);}
  }
  for(const x of [-.23,.23]){const book=new T.Group();book.position.set(x,.278,.105);book.rotation.x=-Math.PI/2;book.rotation.z=x*.5;block(book,'board-book-pages',[.17,.17,.014],[0,0,0],paper);cover(book,.172,.172,covers[x<0?0:8]);rack.add(book);}

  const rocker=item('small-white-spindle-rocker',[1.40,0,.22],-Math.PI/2);estimated(rocker,'Child rocker under window, photos 14–16; estimated .36 × .46 m footprint');
  for(const x of [-.145,.145]){
    rocker.add(tube([[x,.065,-.265],[x,.027,-.15],[x,.02,.06],[x,.045,.235]],.017,cream,22));
    for(const z of [-.125,.13]){rod(rocker,'turned-leg',[x,.045,z*1.25],[x*.85,.265,z],.012,cream);rocker.add(sphere(.017,[x*.94,.135,z*1.12],cream,[1,.8,1]));}
    rod(rocker,'side-stretcher',[x,.12,-.14],[x,.12,.145],.01,cream);rocker.add(tube([[x,.395,-.13],[x,.375,.07],[x,.355,.15]],.015,cream,16));rod(rocker,'arm-post',[x,.267,.11],[x,.365,.11],.009,cream);rod(rocker,'back-stile',[x,.25,-.14],[x,.64,-.17],.011,cream);
  }
  rocker.add(cushion([.34,.025,.32],[0,.269,0],.012,cream,2));rod(rocker,'front-stretcher',[-.145,.11,.145],[.145,.11,.145],.01,cream);
  for(let i=-2;i<=2;i++)rod(rocker,'back-spindle',[i*.05,.28,-.13],[i*.054,.597,-.168],.006,cream);
  const crest=new T.Shape();crest.moveTo(-.17,.58);crest.quadraticCurveTo(-.18,.66,0,.65);crest.quadraticCurveTo(.18,.66,.17,.58);crest.quadraticCurveTo(0,.595,-.17,.58);const crestMesh=mesh(new T.ExtrudeGeometry(crest,{depth:.015,bevelEnabled:true,bevelThickness:.003,bevelSize:.003,bevelSegments:2}),cream,'scalloped-back-crest');crestMesh.position.z=-.18;rocker.add(crestMesh);
  const ottoman=item('blue-square-ottoman',[1.46,0,-.27],-Math.PI/2);estimated(ottoman,'Blue footstool beside rocker, photo 16; approximate .44 m width');
  for(const x of [-.16,.16])for(const z of [-.16,.16])block(ottoman,'short-dark-foot',[.04,.035,.04],[x,.025,z],dark);
  ottoman.add(cushion([.44,.255,.43],[0,.167,0],.03,blue,3),cushion([.45,.065,.44],[0,.321,0],.028,blue,3));ottoman.add(tube([[-.20,.33,-.205],[.20,.33,-.205],[.21,.33,.19],[-.20,.33,.205],[-.21,.33,-.19],[-.20,.33,-.205]],.0025,cloth,36));

  const toys=item('window-toy-tub',[1.40,0,.72],-Math.PI/2);estimated(toys,'Red tub with large green/white astronaut plush, photos 14–16; soft shapes and small details approximate');
  toys.add(lathe([[.12,.02],[.15,.04],[.185,.29],[.19,.31],[.175,.315],[.168,.29],[.135,.06]],red,24));
  const astronaut=new T.Group();astronaut.name='green-white-astronaut-plush';astronaut.position.set(0,.26,0);astronaut.rotation.x=-.28;toys.add(astronaut);
  astronaut.add(sphere(.14,[0,.28,0],white,[1.15,1.15,.75]),sphere(.125,[0,.34,.035],green,[1.17,.60,.78]),sphere(.09,[0,.435,-.02],purple,[1,1.1,1]),sphere(.07,[0,.465,.01],skin,[1,.85,.85]));block(astronaut,'black-waist',[.19,.067,.115],[0,.16,.015],black);
  for(const s of [-1,1]){rod(astronaut,'soft-upper-arm',[s*.14,.34,0],[s*.19,.23,.035],.052,white);astronaut.add(sphere(.051,[s*.19,.24,.04],green,[1,.6,1]));rod(astronaut,'soft-forearm',[s*.19,.23,.035],[s*.185,.12,.095],.045,white);astronaut.add(sphere(.035,[s*.185,.10,.10],white,[.85,1.2,.7]));rod(astronaut,'plush-leg',[s*.07,.16,.025],[s*.08,-.055,.19],.058,white);astronaut.add(sphere(.062,[s*.08,-.06,.205],green,[1,.8,1.15]),sphere(.056,[s*.08,-.09,.225],white,[1,.65,1.3]));}
  block(astronaut,'purple-chest-panel',[.075,.04,.012],[0,.35,.135],purple);for(let i=0;i<3;i++)astronaut.add(sphere(.009,[-.025+i*.025,.355,.145],[red,blue,yellow][i],[1,.7,.4]));
  toys.add(sphere(.095,[-.17,.29,-.015],green,[.8,1.2,.75]),sphere(.055,[-.20,.38,.025],green,[.8,.8,1.5]),tube([[-.12,.25,-.04],[-.13,.40,-.10],[-.10,.54,-.12]],.018,green,16));
  const hamper=item('mint-rope-hamper',[1.49,0,1.28]);estimated(hamper,'Partially occluded mint hamper behind toy tub, photos 14–16');const mint=mat('#a3b7aa');hamper.add(lathe([[.14,.02],[.16,.07],[.17,.53],[.165,.55],[.15,.55],[.15,.49]],mint,24));
  for(let n=0;n<23;n++){const ring=mesh(new T.TorusGeometry(.163,.0035,5,24),mint,'woven-rope-course');ring.rotation.x=Math.PI/2;ring.position.y=.08+n*.019;hamper.add(ring);}hamper.add(tube([[-.055,.54,.15],[-.05,.58,.15],[.05,.58,.15],[.055,.54,.15]],.009,cream,12));
  const playset=item('red-farm-playset',[-.10,0,.95],Math.PI);estimated(playset,'Red/white toy farm beside rack, photos 17–19');playset.add(cushion([.34,.025,.27],[0,.025,0],.012,green,2));block(playset,'red-barn-body',[.18,.28,.15],[0,.18,-.01],red);
  for(const s of [-1,1]){const roof=block(playset,'white-pitched-roof',[.13,.025,.19],[s*.055,.34,-.01],cream);roof.rotation.z=-s*.45;}block(playset,'barn-door',[.085,.11,.008],[0,.12,.071],cream);block(playset,'red-door-inset',[.066,.087,.009],[0,.116,.078],red);
  for(const x of [-.115,.115]){playset.add(cylinder(.035,.025,[x,.07,.07],yellow,16));rod(playset,'fence-post',[x,.04,.11],[x,.13,.11],.013,white);}playset.add(sphere(.023,[0,.375,0],yellow,[1,1.4,1]));
  const villain=item('purple-caped-space-toy',[-.39,0,.87],Math.PI+.15);estimated(villain,'Purple helmeted toy with red cape, photos 17–19; small details approximate');villain.add(lathe([[.065,.01],[.07,.025],[.043,.25],[.055,.29]],navy,16),sphere(.068,[0,.34,0],navy,[.9,1.15,.85]));
  const cape=new T.Shape();cape.moveTo(-.07,.30);cape.lineTo(-.12,.03);cape.lineTo(.025,.06);cape.lineTo(.08,.04);cape.lineTo(.07,.30);cape.closePath();const capeMat=mat('#9f302c',1);capeMat.side=T.DoubleSide;const capeMesh=mesh(new T.ShapeGeometry(cape),capeMat,'red-cape');capeMesh.position.z=-.04;villain.add(capeMesh,cushion([.12,.095,.045],[0,.27,.04],.022,dark,2));block(villain,'helmet-visor',[.075,.015,.012],[0,.355,.058],black);block(villain,'helmet-highlight',[.016,.055,.012],[.025,.392,.038],white);
  for(const s of [-1,1]){rod(villain,'articulated-arm',[s*.07,.29,0],[s*.075,.17,.02],.022,navy);villain.add(sphere(.025,[s*.075,.16,.02],dark));}
  return root;
}
