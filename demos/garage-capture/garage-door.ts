import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { V3 } from '../../packages/room-runtime/types';

// Photo 56 header projected onto the measured door plane gives ~2.12 m.
// Original RoomPlan height (1.947 m) remains unchanged in the source JSON.
export const garageDoorHeight=2.12;
export function buildGarageDoor(parent:T.Group,opening:{u0:number;u1:number;v1:number}){
  const root=new T.Group();root.name='sectional-garage-door-and-hardware';parent.add(root);
  const {u0,u1,v1:h}=opening,w=u1-u0,mid=(u0+u1)/2,rowH=h/4;
  const mat=(color:string,roughness:number,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const paint=mat('#c6d2cc',.42,.12),inset=mat('#bcc8c1',.46,.10),steel=mat('#899a9a',.32,.75),dark=mat('#272c2c',.67),rubber=mat('#171c1b',.95),foil=mat('#eeeee4',.86),timber=mat('#725049',.95);
  function box(name:string,size:V3,p:V3,m:T.Material=steel,r=0){
    const mesh=new T.Mesh(r?new RoundedBoxGeometry(...size,2,r):new T.BoxGeometry(...size),m);mesh.position.set(...p);mesh.name=name;mesh.castShadow=!name.startsWith('panel-') && !name.startsWith('stamped-') && !name.startsWith('recessed-');mesh.receiveShadow=true;root.add(mesh);return mesh;
  }
  function rod(name:string,a:V3,b:V3,r:number,m:T.Material=steel){
    const aa=new T.Vector3(...a),bb=new T.Vector3(...b),v=bb.clone().sub(aa);
    const mesh=new T.Mesh(new T.CylinderGeometry(r,r,v.length(),12),m);mesh.position.copy(aa.add(bb).multiplyScalar(.5));mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());mesh.name=name;mesh.castShadow=true;root.add(mesh);return mesh;
  }
  function line(name:string,pts:V3[],radius:number,m:T.Material=steel){
    const mesh=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),Math.max(24,pts.length*3),radius,8,false),m);mesh.name=name;mesh.castShadow=true;root.add(mesh);return mesh;
  }
  function bolt(x:number,y:number,z:number){rod('hex-bolt',[x,y,z],[x,y,z+.007],.006,steel);}
  box('bottom-weather-seal',[w,.028,.055],[mid,.014,.008],rubber);
  for(let row=0;row<4;row++){
    const y=(row+.5)*rowH;
    box('section-skin',[w,rowH-.017,.033],[mid,y,-.018],paint);
    box('section-lower-seal',[w,.012,.025],[mid,row*rowH+.008,.013],rubber);
    for(let col=0;col<4;col++){
      const pw=w/4-.095,ph=rowH-.11,x=u0+(col+.5)*w/4;
      box('recessed-panel-field',[pw-.035,ph-.035,.006],[x,y,.004],inset);
      // Separate perimeter rails avoid nearly coplanar overlapping stamped layers.
      for(const side of [-1,1]){
        box('panel-vertical-bevel',[.018,ph,.018],[x+side*(pw/2-.009),y,.009],paint,.004);
        box('panel-horizontal-bevel',[pw-.036,.018,.018],[x,y+side*(ph/2-.009),.009],paint,.004);
      }
      if(row===3&&(col===1||col===2)){
        const g=new T.PlaneGeometry(pw-.025,ph-.025,40,16),p=g.getAttribute('position');
        // Wrinkled insulation is geometry, not an unrelated photo pasted on the door.
        for(let i=0;i<p.count;i++){
          const x=p.getX(i),y=p.getY(i),edge=Math.max(0,1-Math.pow(Math.abs(x)/(pw/2),6))*Math.max(0,1-Math.pow(Math.abs(y)/(ph/2),6));
          p.setZ(i,.008*edge*(Math.sin(x*48+y*31)+.45*Math.sin(x*113-y*57)));
        }
        g.computeVertexNormals();const pad=new T.Mesh(g,foil);pad.name='wrinkled-top-panel-insulation';pad.position.set(x,y,.037);pad.receiveShadow=true;root.add(pad);
        rod('insulation-retainer',[x-.12,y,.04],[x-.12,y,.045],.018,foil);
      }
    }
    for(let col=0;col<=4;col++){
      const x=u0+col*w/4;
      box('section-vertical-stile',[.038,rowH-.006,.028],[x,y,.025],steel);
      for(const yy of [y-rowH*.35,y+rowH*.35])bolt(x,yy,.042);
      if(row>0){
        const yy=row*rowH;
        box('hinge-lower-leaf',[.060,.067,.009],[x,yy-.033,.047],steel);
        box('hinge-upper-leaf',[.045,.064,.009],[x,yy+.035,.047],steel);
        rod('hinge-barrel',[x-.036,yy,.059],[x+.036,yy,.059],.009,steel);
        for(const dy of [-.052,.052])bolt(x,yy+dy,.052);
      }
    }
  }
  box('top-reinforcement-strut',[w+.04,.045,.045],[mid,h+.012,.04],steel);
  // Partial brown header finish visible above the door, distinct from wall paint.
  box('brown-header-backing',[w*.61,.40,.012],[u0+w*.305,h+.225,.008],timber);
  const radius=.29,trackY=h+.24,trackEnd=2.65;
  for(const x of [u0-.065,u1+.065]){
    const pts:V3[]=[[x,.04,.10],[x,trackY-radius,.10]];
    for(let j=1;j<=16;j++){const a=j/16*Math.PI/2;pts.push([x,trackY-radius+radius*Math.sin(a),.10+radius*(1-Math.cos(a))]);}
    pts.push([x,trackY,trackEnd]);
    // Two rolled lips and a flat web read as an open channel, not a solid pipe.
    for(const side of [-1,1])line('track-rolled-lip',pts.map(([xx,y,z])=>[xx+side*.024,y,z]),.009,steel);
    box('vertical-track-web',[.045,trackY-radius-.04,.008],[x,(trackY-radius+.04)/2,.076],steel);
    box('overhead-track-web',[.045,.008,trackEnd-.39],[x,trackY-.024,(trackEnd+.39)/2],steel);
    for(let row=0;row<4;row++){
      const yy=row*rowH+.08;
      rod('roller-spindle',[x,yy,.10],[x+(x<mid?.10:-.10),yy,.10],.007,steel);
      rod('nylon-track-roller',[x-.011,yy,.10],[x+.011,yy,.10],.022,dark);
    }
    for(const z of [1.55,2.62]){
      box('track-hanger',[.035,.47,.025],[x,trackY+.235,z],steel);
      for(let n=0;n<7;n++)box('hanger-perforation',[.012,.012,.002],[x,trackY+.035+n*.06,z+.014],dark);
    }
    rod('torsion-cable-drum',[x-.035,h+.29,.13],[x+.035,h+.29,.13],.067,steel);
    line('lift-cable',[[x,.04,.09],[x,h+.29,.09]],.002,steel);
  }
  const shaftY=h+.29;
  rod('torsion-shaft',[u0-.13,shaftY,.13],[u1+.13,shaftY,.13],.016,steel);
  for(const side of [-1,1]){
    const start=mid+side*.10,end=mid+side*.87,pts:V3[]=[];
    for(let j=0;j<=700;j++){const a=j/700*70*Math.PI*2;pts.push([start+(end-start)*j/700,shaftY+.044*Math.cos(a),.13+.044*Math.sin(a)]);}
    const spring=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),1400,.0048,5,false),dark);spring.name='torsion-spring-coils';root.add(spring);
    box('spring-anchor',[.045,.14,.065],[start,shaftY,.10],steel);
  }
  const driveX=mid+.45;
  const motorY=h+.57,motorZ=3.03;
  box('opener-rail',[.067,.06,2.93],[driveX,motorY,1.52],dark);
  for(const x of [driveX-.035,mid+.035])line('rail-drive-chain',[[x,motorY+.035,.10],[x,motorY+.035,motorZ]],.004,dark);
  box('opener-trolley',[.12,.09,.19],[driveX,motorY-.035,.37],steel);
  line('curved-door-arm',[[driveX,motorY-.07,.40],[driveX,h+.18,.36],[driveX,h-.10,.09]],.016,steel);
  box('door-arm-mount',[.10,.22,.018],[driveX,h-.07,.058],steel);
  line('red-release-cord',[[driveX,motorY-.09,.38],[driveX,h-.14,.40]],.003,mat('#a54b43',.9));
  box('release-handle',[.055,.022,.022],[driveX,h-.15,.40],mat('#a83b32',.8),.005);
  box('opener-motor-housing',[.39,.23,.47],[driveX,motorY-.08,motorZ],mat('#d0d4cc',.38),.055);
  box('opener-dark-center',[.40,.13,.23],[driveX,motorY-.09,motorZ],dark,.025);
  for(let n=0;n<5;n++)box('opener-vent',[.025,.008,.085],[driveX-.12+n*.06,motorY-.198,motorZ+.06],dark,.002);
  for(const x of [driveX-.14,mid+.14])box('opener-mounting-angle',[.025,.34,.03],[x,motorY+.16,motorZ],steel);
  line('opener-power-lead',[[driveX+.15,motorY+.02,motorZ],[driveX+.32,motorY+.25,motorZ+.14],[driveX+.42,motorY+.36,motorZ]],.007,dark);
  for(const x of [u0+.025,u1-.025]){
    box('safety-sensor',[.055,.045,.06],[x,.14,.14],dark,.005);
    rod('sensor-wire-vertical',[x,.14,.07],[x,h+.12,.04],.0025,foil);
    rod('sensor-wire-header',[x,h+.12,.04],[mid,h+.12,.04],.0025,foil);
  }
  root.userData.provenance='RoomPlan width; photo-projected height ~2.12 m. Hardware dimensions and overhead reach estimated from photos 44,52,56,60,64.';
}
