import { addShelfItems } from './rack-items';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { V3 } from '../../packages/room-runtime/types';

// Measurements come from room.json; construction and accessories are interpreted
// from capture photos 24, 28, 32 and 84. Detail dimensions are approximate metres.
export function buildLaundryItem(parent: T.Group, index: number, size: V3): boolean {
  if (![0, 1, 6, 7, 9, 11].includes(index)) return false;
  const [w,h,d] = size;
  const material = (color: string, roughness=.65, metalness=0) => new T.MeshStandardMaterial({color,roughness,metalness});
  const enamel=material('#efeee8',.28), edge=material('#c5c6c2',.38), dark=material('#242728',.75);
  const chrome=material('#b7b9b5',.26,.75), brass=material('#a08b48',.3,.65), paper=material('#af8f60');
  const cloth=material('#797a77',1), white=material('#e3e1d8',.85);
  function box(name:string,s:V3,p:V3,m:T.Material=enamel,r=.004,host:T.Object3D=parent){
    const mesh=new T.Mesh(r ? new RoundedBoxGeometry(...s,2,Math.min(r,...s.map(x=>x/3))) : new T.BoxGeometry(...s),m);
    mesh.name=name;mesh.position.set(...p);mesh.castShadow=mesh.receiveShadow=true;host.add(mesh);return mesh;
  }
  function cylinder(name:string,r:number,length:number,p:V3,m:T.Material=chrome,front=false,host:T.Object3D=parent){
    const mesh=new T.Mesh(new T.CylinderGeometry(r,r,length,16),m);mesh.name=name;mesh.position.set(...p);if(front)mesh.rotation.x=Math.PI/2;mesh.castShadow=true;host.add(mesh);return mesh;
  }
  function pull(x:number,y:number,z:number,length=.13){
    for(const dy of [-length/2,length/2])cylinder('handle-standoff',.006,.028,[x,y+dy,z-.008],chrome,true);
    cylinder('brushed-metal-pull',.008,length,[x,y,z+.008]);
  }
  function label(text:string,width:number,height:number,p:V3,bg='#e8e5dc',fg='#303333',host:T.Object3D=parent){
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
    const ctx=canvas.getContext('2d')!;ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);ctx.fillStyle=fg;ctx.font='bold 32px sans-serif';ctx.fillText(text,20,76,470);
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
    const mesh=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshStandardMaterial({map:texture,roughness:.9}));mesh.position.set(...p);mesh.name='printed-label';host.add(mesh);
  }
  function basket(p:V3,s:V3,oval=false){
    const g=new T.Group();g.name=oval?'vented-laundry-basket':'woven-storage-basket';g.position.set(...p);parent.add(g);
    const [bw,bh,bd]=s;
    box('basket-base',[bw*.83,.018,bd*.83],[0,.01,0],white,.015,g);
    if(oval){
      for(const side of [-1,1]) {
        const shape=new T.Shape();shape.moveTo(-bw*.43,0);shape.lineTo(bw*.43,0);shape.lineTo(bw/2,bh);shape.lineTo(-bw/2,bh);shape.closePath();
        for(let row=0;row<3;row++)for(let col=0;col<4;col++){
          const hole=new T.Path();hole.absellipse((col-1.5)*bw*.20,.065+row*.067,.023,.013,.35,Math.PI*2+.35,true,.40);shape.holes.push(hole);
        }
        const wall=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.008,bevelEnabled:true,bevelSize:.002,bevelThickness:.002,bevelSegments:1,steps:1,curveSegments:10}),white);
        wall.name='oval-vent-basket-wall';wall.position.z=side*bd*.47;wall.rotation.x=side*.10;wall.castShadow=true;g.add(wall);
        box('basket-end',[.012,bh,bd*.90],[side*bw*.46,bh/2,0],white,.005,g);
      }
    }else{
    // Open lattice: genuine gaps, so alternate viewpoints retain depth.
    for(let row=0;row<6;row++){
      const y=.035+row*(bh-.035)/5,scale=.84+.16*y/bh;
      for(const side of [-1,1]){
        box('basket-horizontal-weave',[bw*scale,.012,.014],[0,y,side*bd*scale/2],white,.005,g);
        box('basket-side-weave',[.014,.012,bd*scale],[side*bw*scale/2,y,0],white,.005,g);
      }
    }
    for(let n=0;n<12;n++)for(const side of [-1,1]){
      const x=(n/11-.5)*bw*.94;
      const slat=box('basket-upright',[.012,bh,.014],[x,bh/2,side*bd*.46],white,.005,g);slat.rotation.x=side*.12;
    }
    for(let n=0;n<7;n++)for(const side of [-1,1])box('basket-side-upright',[.014,bh,.012],[side*bw*.46,bh/2,(n/6-.5)*bd*.9],white,.004,g);
    }
    for(const side of [-1,1])box('basket-rim',[bw+.025,.025,.025],[0,bh,side*bd/2],white,.01,g);
    for(const side of [-1,1])box('basket-rim-side',[.025,.025,bd],[side*bw/2,bh,0],white,.01,g);
    return g;
  }
  function foldedCloth(host:T.Object3D,p:V3,color:T.Material=cloth){
    for(let n=0;n<3;n++){const m=box('folded-fabric',[.22,.035,.17],[p[0]+n*.007,p[1]+n*.028,p[2]],color,.016,host);m.rotation.y=n*.09;}
  }
  function carton(p:V3,s:V3,color:T.Material=paper,text=''){
    box('cardboard-carton',s,p,color,.002);
    box('packing-tape',[.035,.003,s[2]],[p[0],p[1]+s[1]/2+.002,p[2]],material('#bca77f'),0);
    if(text)label(text,s[0]*.85,s[1]*.23,[p[0],p[1],p[2]+s[2]/2+.003]);
  }
  if(index===11){
    const aw=w/2-.014,bodyH=h-.17;
    for(const [n,x] of [-w/4,w/4].entries()){
      box(n===0?'dryer-body':'washer-body',[aw,bodyH,d],[x,bodyH/2,0],enamel,.018);
      box('bottom-plinth',[aw-.025,.055,d-.02],[x,.035,0],edge,.004);
      box('top-enamel-lip',[aw+.008,.035,d+.008],[x,bodyH+.008,0],enamel,.012);
      const controls=box('sloped-control-console',[aw-.025,.155,.12],[x,h-.075,-d/2+.07],enamel,.028);controls.rotation.x=-.15;
      for(let k=0;k<5;k++){
        const cx=x+(k-2)*aw*.175,cy=h-.07,cz=-d/2+.145;
        cylinder('dial-bezel',k===2?.040:.027,.012,[cx,cy,cz],chrome,true);
        cylinder('dial-face',k===2?.034:.022,.019,[cx,cy,cz+.009],edge,true);
        box('dial-indicator',[.003,.014,.003],[cx,cy+.013,cz+.022],dark,0);
      }
      label('CYCLES   •   TEMPERATURE   •   START',aw*.78,.025,[x,h-.125,-d/2+.145]);
      if(n===0){
        box('dryer-door-gasket',[aw*.83,bodyH*.70,.022],[x,bodyH*.52,d/2+.013],edge,.045);
        box('dryer-front-door',[aw*.81,bodyH*.68,.026],[x,bodyH*.52,d/2+.027],enamel,.045);
        pull(x-aw*.29,bodyH*.58,d/2+.06,.18);
        cylinder('dryer-door-badge',.022,.003,[x-aw*.29,bodyH*.78,d/2+.044],dark,true);
      }else{
        box('washer-lid-seam',[aw*.88,.008,d*.73],[x,bodyH+.030,.045],edge,.025);
        box('washer-lid',[aw*.86,.015,d*.71],[x,bodyH+.038,.045],enamel,.025);
        box('lid-grip',[aw*.27,.009,.027],[x,bodyH+.049,d*.36],edge,.006);
      }
    }
    const top=bodyH+.045;
    const b=basket([-w*.36,top,-.03],[.28,.22,.31]);
    foldedCloth(b,[0,.13,0]);
    carton([-w*.16,top+.085,.10],[.33,.17,.28],white,'PRIORITY MAIL');
    const tray=basket([-w*.16,top+.17,.10],[.30,.085,.25]);
    for(let i=0;i<4;i++){
      const toy=new T.Group();toy.name='toy-vehicle';tray.add(toy);toy.position.set((i%2-.5)*.13,.12+Math.floor(i/2)*.05,((i*3)%2-.5)*.10);toy.rotation.y=i*.55;
      box('toy-body',[.12,.045,.065],[0,0,0],material(['#d4b223','#3999bb','#c13c36','#d7a71b'][i]),.006,toy);
      box('toy-cab',[.05,.04,.06],[.02,.04,0],material('#66a5ba'),.004,toy);
      for(const xx of [-.035,.035])for(const zz of [-.035,.035])cylinder('toy-wheel',.018,.014,[xx,-.018,zz],dark,true,toy);
    }
  }else if(index===7||index===0){
    box('cabinet-case',[w,h,d],[0,h/2,0]);
    const doors=index===7?4:1;
    for(let n=0;n<doors;n++){
      const dw=w/doors,x=-w/2+(n+.5)*dw;
      box('flat-cabinet-door',[dw-.009,h-.018,.023],[x,h/2,d/2+.013],enamel,.002);
      pull(x+(n%2===0?1:-1)*(dw/2-.045),index===7?.13:.91,d/2+.045,.13);
    }
    if(index===0)box('pantry-toe-kick',[w-.05,.065,d-.06],[0,.033,.015],edge);
  }else if(index===9){
    box('cabinet-carcass',[w-.025,h-.10,d-.025],[0,(h-.10)/2+.06,0]);
    box('countertop-overhang',[w+.035,.035,d+.04],[0,h,0],white,.009);
    const drawerY=h-.14;
    box('drawer-front',[w-.035,.18,.03],[0,drawerY,d/2+.015]);
    box('drawer-recess',[w-.13,.085,.008],[0,drawerY,d/2+.034],white);
    for(const x of [-w*.25,w*.25])cylinder('brass-drawer-knob',.014,.027,[x,drawerY,d/2+.06],brass,true);
    for(const side of [-1,1]){
      const x=side*w*.25,dh=h-.34;
      box('shaker-door',[w/2-.018,dh,.027],[x,.09+dh/2,d/2+.017]);
      box('recessed-door-panel',[w/2-.095,dh-.09,.006],[x,.09+dh/2,d/2+.034],white);
      cylinder('brass-door-knob',.013,.025,[side*.035,h-.29,d/2+.06],brass,true);
    }
    const laundry=basket([-.12,h+.02,.04],[.42,.27,.34],true);foldedCloth(laundry,[.04,.24,0]);
    foldedCloth(laundry,[-.06,.31,-.05],dark);
    carton([.22,h+.15,-.08],[.13,.28,.16],material('#d27730'),'STORAGE');
    carton([.10,h+.055,-.20],[.19,.10,.17],material('#944c4a'));
    const bag=box('paper-bag',[.28,.30,.22],[.05,.16,d/2+.27],paper,.022);bag.rotation.z=.08;
    for(const x of [-.07,.07])box('bag-fold',[.12,.025,.21],[x,.32,d/2+.27],paper,.004).rotation.z=x*2;
    label('PACKING',.11,.10,[.10,.15,d/2+.384]);
  }else if(index===6){
    box('refrigerator-case',[w,h,d],[0,h/2,0],enamel,.015);
    for(const [n,x] of [-w*.275,w*.225].entries()){
      const dw=n===0?w*.45:w*.55;
      box('refrigerator-door',[dw-.009,h-.06,.05],[x,h/2+.01,d/2+.022],enamel,.01);
      pull(n===0?-.045:.035,h*.56,d/2+.075,.62);
    }
    label('NOTES',.14,.18,[-.20,h*.55,d/2+.051],'#ddd5a7');
    label('REMINDERS',.16,.12,[-.20,h*.43,d/2+.052]);
    box('television-frame',[1.16,.68,.065],[.02,h+.38,-.05],dark,.009);
    box('television-screen',[1.10,.62,.008],[.02,h+.38,-.012],material('#111a20',.19),.002);
    for(const x of [-.40,.40])box('television-foot',[.14,.025,.14],[x,h+.03,-.03],dark);
  }else if(index===1){
    for(const x of [-w/2+.035,w/2-.035])for(const z of [-d/2+.035,d/2-.035])cylinder('rack-post',.026,h,[x,h/2,z],dark);
    const spacing = (h - .12) / 4;
    for (let level = 0; level < 5; level++) {
      const y = .06 + level * spacing;
      box('thick-plastic-shelf', [w,.045,d], [0,y,0], dark,.008);
      addShelfItems(parent, 'f', level, 0, y + .0225, 0, w - .07, spacing, d);
    }
  }
  parent.userData.detail='Photo-guided laundry/storage refinement; measured overall bounds, approximate detail dimensions';
  return true;
}

/** Fixtures between and behind the laundry objects, in room coordinates. */
export function addLaundryWallDetails(wall:T.Object3D) {
  const fixtures=new T.Group();fixtures.name='laundry-wall-fixtures';
  const white=new T.MeshStandardMaterial({color:'#e4dfd1',roughness:.8});
  const metal=new T.MeshStandardMaterial({color:'#999a93',roughness:.55});
  const box=(name:string,s:V3,p:V3,m:T.Material=white)=>{
    const mesh=new T.Mesh(new T.BoxGeometry(...s),m);mesh.name=name;mesh.position.set(...p);mesh.castShadow=mesh.receiveShadow=true;fixtures.add(mesh);return mesh;
  };
  // Rear wall runs from +X to -X; these fixtures use room coordinates then attach.
  box('laundry-water-box',[.25,.24,.035],[-.58,1.20,3.335]);
  box('water-box-recess',[.20,.18,.015],[-.58,1.20,3.310],metal);
  for(const x of [-.64,-.52]){
    const curve=new T.CatmullRomCurve3([new T.Vector3(x,1.20,3.28),new T.Vector3(x,.95,3.15),new T.Vector3(x,.60,3.16)]);
    const hose=new T.Mesh(new T.TubeGeometry(curve,16,.013,8,false),metal);hose.name='washer-hose';fixtures.add(hose);
  }
  box('surface-conduit',[.018,1.4,.022],[-.74,2.04,3.345]);
  const roll= new T.Mesh(new T.CylinderGeometry(.046,.046,.72,20),white);roll.name='rolled-sheet-beside-washer';roll.position.set(-.99,.36,2.49);roll.rotation.z=.035;fixtures.add(roll);
  const trim=new T.MeshStandardMaterial({color:'#e7dfd4',roughness:.5});
  // Existing measured personnel door spans x=-2.6875…-1.8175.
  for(const x of [-2.72,-1.79])box('door-casing',[.065,2.29,.035],[x,1.145,3.345],trim);
  box('door-header-casing',[1.0,.065,.035],[-2.255,2.27,3.345],trim);
  for(const y of [.51,1.50]){
    const panelH=y<1?.65:.98;
    box('door-inset-panel',[.66,panelH,.012],[-2.25,y,3.358],trim);
    for(const x of [-2.59,-1.91])box('door-panel-stile',[.018,panelH+.03,.02],[x,y,3.34],trim);
    for(const yy of [y-panelH/2,y+panelH/2])box('door-panel-rail',[.70,.018,.02],[-2.25,yy,3.34],trim);
  }
  box('door-step',[.92,.07,.28],[-2.25,.035,3.18],metal);
  box('entry-mat',[.75,.012,.42],[-2.25,.012,2.85],new T.MeshStandardMaterial({color:'#292b29',roughness:1}));
  fixtures.updateMatrixWorld(true);wall.attach(fixtures);
}
