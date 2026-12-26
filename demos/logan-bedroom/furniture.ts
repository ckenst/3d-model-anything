import * as T from 'three';
import { cushion, cylinder, lathe, mesh, pillow, sphere, tube } from '../../packages/room-runtime/helpers';
import type { V3 } from '../../packages/room-runtime/types';

// Anchors and footprints are RoomPlan measurements. Construction, folds and accessory
// dimensions are photo-guided estimates from capture photos 0, 6–7, 27–31 and 35.
type Material = T.MeshStandardMaterial;
const tau = Math.PI * 2;
function part(parent: T.Object3D, name: string, object: T.Object3D) {
  object.name = name; parent.add(object); return object;
}
function group(parent: T.Object3D, name: string, at: V3, yaw = 0) {
  const g = new T.Group(); g.name = name; g.position.set(...at); g.rotation.y = yaw;
  parent.add(g); return g;
}
function solid(parent: T.Object3D, name: string, size: V3, at: V3, material: T.Material, radius = 0.006) {
  return part(parent, name, cushion(size, at, radius, material, 3));
}
function oval(parent: T.Object3D, name: string, size: V3, at: V3, material: T.Material) {
  return part(parent, name, sphere(1, at, material, size));
}
function stroke(parent: T.Object3D, name: string, points: V3[], width: number, material: T.Material) {
  return part(parent, name, tube(points, width, material, Math.max(12, points.length * 5)));
}
function rod(parent: T.Object3D, name: string, a: V3, b: V3, r: number, material: T.Material, bottom = r) {
  const start = new T.Vector3(...a), end = new T.Vector3(...b), d = end.clone().sub(start);
  const m = cylinder(r, d.length(), start.clone().add(end).multiplyScalar(.5).toArray() as V3, material, 16, bottom);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0), d.normalize()); return part(parent, name, m);
}
function cloth(parent: T.Object3D, name: string, surface: (u:number,v:number)=>V3, material: T.Material, nx = 56, ny = 60) {
  const positions: number[] = [], uv: number[] = [], indices: number[] = [];
  for(let j=0;j<=ny;j++) for(let i=0;i<=nx;i++) { const u=i/nx,v=j/ny; positions.push(...surface(u,v)); uv.push(u,1-v); }
  for(let j=0;j<ny;j++) for(let i=0;i<nx;i++) { const a=j*(nx+1)+i,b=a+nx+1;indices.push(a,b,a+1,a+1,b,b+1); }
  const geo = new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
  return part(parent,name,mesh(geo,material));
}
function seeded(seed:number) {return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};}
function texture(draw:(ctx:CanvasRenderingContext2D,s:number)=>void, repeat=1) {
  // buildFurniture is called after the viewer starts; no DOM work at module import.
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
  const ctx=canvas.getContext('2d')!;draw(ctx,1024);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(repeat,repeat);tex.anisotropy=8;return tex;
}
function weave(ctx:CanvasRenderingContext2D,s:number,seed=54) {
  const random=seeded(seed);ctx.globalAlpha=.1;
  for(let i=0;i<13000;i++){ctx.fillStyle=random()>.5?'#ffffff':'#655e50';ctx.fillRect(random()*s,random()*s,random()*2+1,1);}
  ctx.globalAlpha=1;
}
function textile(color:string,map?:T.Texture):Material { return new T.MeshStandardMaterial({color,map:map ?? null,roughness:1,side:T.DoubleSide}); }
function makeMaterials() {
  const stripes=texture((c,s)=>{c.fillStyle='#e9e4cc';c.fillRect(0,0,s,s);for(let x=0;x<s;x+=32){c.fillStyle='#f6f2e0';c.fillRect(x,0,15,s);c.fillStyle='#b6b7ac';c.fillRect(x+18,0,4,s);c.fillStyle='#d1d0b6';c.fillRect(x+24,0,3,s);}weave(c,s);},2.3);
  const blueCloth=texture((c,s)=>{c.fillStyle='#2473a3';c.fillRect(0,0,s,s);weave(c,s);},3);
  const knit=texture((c,s)=>{c.fillStyle='#a4a7a6';c.fillRect(0,0,s,s);c.strokeStyle='#babebd';c.lineWidth=3;for(let x=0;x<s;x+=27)for(let y=0;y<s;y+=23){c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+13,y+17,x+13,y+23);c.quadraticCurveTo(x+13,y+17,x+26,y);c.stroke();}weave(c,s);},2);
  const tortilla=texture((c,s)=>{const random=seeded(832);c.fillStyle='#f4dda4';c.fillRect(0,0,s,s);for(let n=0;n<160;n++){const x=random()*s,y=random()*s,r=2+random()*24;const gradient=c.createRadialGradient(x,y,0,x,y,r*1.8);gradient.addColorStop(0,n%4===0?'#71442a':'#c29250');gradient.addColorStop(.4,'#d4a858');gradient.addColorStop(1,'#f4dda400');c.fillStyle=gradient;c.beginPath();c.ellipse(x,y,r*1.8,r,random()*3,0,tau);c.fill();}weave(c,s);});
  const colorful=texture((c,s)=>{c.fillStyle='#f7f3e4';c.fillRect(0,0,s,s);const colors=['#329ab3','#86b449','#e6bf4e','#db8838','#316d9e'];for(let y=-1;y<7;y++)for(let x=-1;x<7;x++){c.save();c.translate(x*180+(y%2)*90,y*180);c.rotate(Math.PI/4);c.fillStyle=colors[((x+y*3)%5+5)%5];c.beginPath();for(let i=0;i<16;i++){const angle=i*tau/16,r=i%2?58:68;c.lineTo(Math.cos(angle)*r,Math.sin(angle)*r);}c.closePath();c.fill();c.restore();}weave(c,s);});
  const sheet=texture((c,s)=>{c.fillStyle='#f8f5ec';c.fillRect(0,0,s,s);for(let y=0;y<4;y++)for(let x=0;x<4;x++){const a=x*256+128,b=y*256+115;c.save();c.translate(a,b);c.rotate((x%2?1:-1)*.22);c.fillStyle='#a18b6f';c.beginPath();c.ellipse(0,45,65,43,0,0,tau);c.fill();c.fillStyle='#719283';c.beginPath();c.moveTo(-38,-20);c.lineTo(-110,-35);c.quadraticCurveTo(-80,18,-32,11);c.lineTo(32,11);c.quadraticCurveTo(80,18,110,-35);c.lineTo(38,-20);c.closePath();c.fill();c.beginPath();c.ellipse(0,0,43,35,0,0,tau);c.fill();c.fillStyle='#24342e';for(const xx of [-18,18]){c.beginPath();c.ellipse(xx,1,8,12,xx*.015,0,tau);c.fill();}c.strokeStyle='#53695c';c.lineWidth=3;c.beginPath();c.moveTo(-8,19);c.lineTo(8,19);c.stroke();c.fillStyle='#6c7064';c.font='bold 16px sans-serif';c.textAlign='center';c.fillText('THE CHILD',0,109);c.restore();c.fillStyle='#485b57';c.font='24px serif';c.fillText('✦',a+85,b-85);}weave(c,s);},2.5);
  const football=texture((c,s)=>{c.fillStyle='#b0934d';c.fillRect(0,0,s,s);c.fillStyle='#6f1822';c.fillRect(0,0,120,s);c.fillRect(s-120,0,120,s);c.strokeStyle='#f5ead2';c.lineWidth=12;for(const x of [87,s-87]){c.beginPath();c.moveTo(x,0);c.lineTo(x,s);c.stroke();}c.fillStyle='#8a1725';c.strokeStyle='#e3d8b5';c.lineWidth=18;c.beginPath();c.ellipse(s*.52,s*.44,225,150,-.17,0,tau);c.fill();c.stroke();c.fillStyle='#fff4d7';c.font='bold italic 190px Georgia';c.textAlign='center';c.fillText('SF',s*.52,s*.51);c.strokeStyle='#272728';c.lineWidth=15;c.beginPath();c.ellipse(780,830,150,95,.5,0,tau);c.stroke();weave(c,s);});
  const candy=texture((c,s)=>{c.fillStyle='#493226';c.fillRect(0,0,s,s);const figs:[number,number,string][]=[[270,330,'#339a45'],[700,380,'#d52c21'],[480,780,'#efc82f']];for(const [x,y,color] of figs){c.strokeStyle='#eee8d7';c.lineWidth=25;c.beginPath();c.moveTo(x-85,y+80);c.lineTo(x-140,y+160);c.moveTo(x+80,y+80);c.lineTo(x+150,y+160);c.moveTo(x-45,y+120);c.lineTo(x-65,y+225);c.moveTo(x+45,y+120);c.lineTo(x+75,y+225);c.stroke();c.fillStyle=color;c.beginPath();c.ellipse(x,y,110,135,-.15,0,tau);c.fill();c.fillStyle='#fffaf0';c.font='bold 90px Georgia';c.textAlign='center';c.fillText('m',x,y+65);for(const xx of [-35,35]){c.beginPath();c.ellipse(x+xx,y-55,21,35,0,0,tau);c.fill();c.fillStyle='#352a25';c.beginPath();c.ellipse(x+xx+4,y-48,10,18,0,0,tau);c.fill();c.fillStyle='#fffaf0';}}weave(c,s);});
  return { stripe:textile('#ffffff',stripes), piping:textile('#c7c4ae'), blue:textile('#ffffff',blueCloth), knit:textile('#ffffff',knit),
    tortilla:textile('#ffffff',tortilla), colorful:textile('#ffffff',colorful), sheet:textile('#ffffff',sheet), football:textile('#ffffff',football), candy:textile('#ffffff',candy),
    white:new T.MeshStandardMaterial({color:'#f2f1e8',roughness:.6}), shadow:new T.MeshStandardMaterial({color:'#47443b',roughness:.8}),
    table:new T.MeshStandardMaterial({color:'#4c8eaf',roughness:.5}), wood:new T.MeshStandardMaterial({color:'#ac8b58',roughness:.65}),
    plastic:new T.MeshStandardMaterial({color:'#e9ece9',roughness:.37}), bluePlastic:new T.MeshStandardMaterial({color:'#367f9b',roughness:.4}),
    amber:new T.MeshStandardMaterial({color:'#e0ae21',roughness:.38}), nipple:new T.MeshStandardMaterial({color:'#cf9e37',roughness:.55}),
    glass:new T.MeshStandardMaterial({color:'#d6e4de',roughness:.23,transparent:true,opacity:.42,depthWrite:false}),
    red:new T.MeshStandardMaterial({color:'#ba2125',roughness:.58}), black:new T.MeshStandardMaterial({color:'#202425',roughness:.62}),
    gold:textile('#e9ad10'), plushWhite:textile('#eee9d9'), plushBlack:textile('#252a27'), pale:textile('#cdb494') };
}
type Palette=ReturnType<typeof makeMaterials>;

function buildChair(root:T.Group,m:Palette) {
  const chair=group(root,'cream-pinstripe-armchair',[-1.029,0,-.246],.4408);
  chair.userData.physics={type:'static'};
  chair.userData.measurement={footprint:[.774,.99],source:'RoomPlan sofa bounds; upholstery from photos 27–29'};
  // The skirt conceals the swivel base; the broad rolled arms and loose cushions
  // are distinct surfaces, with seam shadows rather than one rounded block.
  part(chair,'concealed-swivel-base',cylinder(.24,.09,[0,.08,0],m.shadow,32));
  solid(chair,'upholstered-lower-frame',[.68,.31,.81],[0,.225,.02],m.stripe,.09);
  const back=solid(chair,'tall-upholstered-back',[.71,.58,.18],[0,.59,-.355],m.stripe,.07);back.rotation.x=-.09;
  for(const sign of [-1,1]) {
    const x=sign*.31;
    solid(chair,`arm-side-${sign}`,[.15,.42,.79],[x,.36,.005],m.stripe,.065);
    const arm=solid(chair,`rolled-arm-${sign}`,[.185,.19,.82],[x,.565,.025],m.stripe,.085);arm.rotation.x=-.035;
    // Oval piping outlines the front rolled arm and the inset side panel.
    const outline:V3[]=[];for(let k=0;k<=36;k++){const a=k*tau/36;outline.push([x+.078*Math.cos(a),.45+.18*Math.sin(a),.431]);}
    stroke(chair,`arm-front-piping-${sign}`,outline,.0026,m.piping);
    stroke(chair,`arm-inner-seam-${sign}`,[[sign*.235,.48,.4],[sign*.237,.55,.19],[sign*.235,.59,-.1],[sign*.245,.6,-.3]],.0025,m.piping);
  }
  const seat=solid(chair,'loose-seat-cushion',[.55,.155,.64],[0,.402,.075],m.stripe,.045);
  const seatPos=(seat as T.Mesh).geometry.getAttribute('position');
  for(let i=0;i<seatPos.count;i++){const x=seatPos.getX(i),y=seatPos.getY(i),z=seatPos.getZ(i);if(y>0)seatPos.setY(i,y-.013*Math.exp(-(x*x+z*z)*25)+.002*Math.sin(x*70+z*12));}
  (seat as T.Mesh).geometry.computeVertexNormals();
  const seatOutline:V3[]=[];for(let k=0;k<=64;k++){const a=k*tau/64;seatOutline.push([.27*Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),.25),.456,.075+.31*Math.sign(Math.sin(a))*Math.pow(Math.abs(Math.sin(a)),.25)]);}
  stroke(chair,'seat-welt',seatOutline,.003,m.piping);
  const backCushion=pillow([.60,.49,.16],m.stripe);backCushion.position.set(0,.644,-.238);backCushion.rotation.x=-.17;part(chair,'soft-loose-back-cushion',backCushion);
  const bpos=backCushion.geometry.getAttribute('position');for(let i=0;i<bpos.count;i++){const x=bpos.getX(i),y=bpos.getY(i),z=bpos.getZ(i);bpos.setZ(i,z+.006*Math.sin(x*38+y*24)*Math.exp(-Math.abs(y)*3));}backCushion.geometry.computeVertexNormals();
  const cushionEdge:V3[]=[];for(let k=0;k<=64;k++){const a=k*tau/64;const x=.295*Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),.25),y=.239*Math.sign(Math.sin(a))*Math.pow(Math.abs(Math.sin(a)),.25);cushionEdge.push([x,y,0]);}
  part(backCushion,'back-cushion-welt',tube(cushionEdge,.0028,m.piping,96));
  // Separate hanging panels: flare, pleats and a scalloped hem avoid a rigid box skirt.
  for(let panel=0;panel<4;panel++) {
    cloth(chair,`slipcover-skirt-${panel}`,(u,v)=>{
      const a=panel*Math.PI/2+u*Math.PI/2;
      const x=.349*Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),.28);
      const z=.427*Math.sign(Math.sin(a))*Math.pow(Math.abs(Math.sin(a)),.28)+.02;
      const fold=(.009*Math.sin(u*43+panel)+.008*Math.sin(u*19))*v;
      const flare=1+v*.075+fold;
      return [x*flare,.235-v*.213+.007*Math.sin(u*27+panel)*v,z*flare];
    },m.stripe,32,16);
  }
  stroke(chair,'skirt-joining-seam',Array.from({length:65},(_,k)=>{const a=k*tau/64;return [.35*Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),.28),.234,.429*Math.sign(Math.sin(a))*Math.pow(Math.abs(Math.sin(a)),.28)+.02] as V3;}),.0027,m.piping);
  const blue=pillow([.42,.32,.12],m.blue);blue.name='blue-throw-pillow';blue.position.set(.025,.888,-.325);blue.rotation.set(-1.0,0,-.1);chair.add(blue);
  return chair;
}

function panda(parent:T.Object3D,m:Palette) {
  const p=group(parent,'black-and-white-panda',[-.11,.55,-.73],-.2);
  oval(p,'panda-body',[.105,.085,.16],[0,0,0],m.plushWhite);
  oval(p,'panda-shoulders',[.115,.08,.065],[0,.01,.08],m.plushBlack);
  oval(p,'panda-head',[.10,.09,.085],[0,.035,.15],m.plushWhite);
  for(const s of [-1,1]) {
    oval(p,'panda-ear',[.036,.035,.023],[s*.073,.103,.13],m.plushBlack);
    oval(p,'panda-eye-patch',[.028,.036,.014],[s*.037,.05,.225],m.plushBlack);
    oval(p,'panda-eye',[.006,.007,.004],[s*.037,.056,.239],m.white);
    oval(p,'panda-leg',[.047,.055,.075],[s*.073,-.055,-.10],m.plushBlack);
    oval(p,'panda-arm',[.042,.05,.085],[s*.10,-.045,.065],m.plushBlack);
  }
  oval(p,'panda-nose',[.022,.015,.012],[0,.013,.235],m.plushBlack);
}
function yellowBear(parent:T.Object3D,m:Palette) {
  const g=group(parent,'yellow-bear-in-red-shirt',[.03,.6,.84],1.6);
  oval(g,'bear-red-shirt',[.145,.115,.17],[0,0,0],m.red);
  oval(g,'bear-round-belly',[.14,.11,.12],[0,-.015,-.13],m.gold);
  oval(g,'bear-head',[.13,.13,.125],[0,.035,.19],m.gold);
  oval(g,'bear-muzzle',[.065,.053,.055],[0,-.005,.287],m.gold);
  for(const s of [-1,1]) {
    oval(g,'bear-ear',[.045,.052,.028],[s*.095,.13,.18],m.gold);
    oval(g,'bear-paw',[.065,.07,.13],[s*.15,-.04,-.05],m.gold);
    oval(g,'bear-arm',[.065,.075,.14],[s*.16,.01,.10],m.gold);
    stroke(g,'sleepy-eye',[[s*.038-.018,.061,.302],[s*.038,.066,.307],[s*.038+.018,.061,.302]],.0025,m.plushBlack);
  }
  oval(g,'bear-nose',[.019,.014,.012],[0,.015,.335],m.plushBlack);
}

function buildBed(root:T.Group,m:Palette) {
  const bed=group(root,'white-child-bed',[.753,0,-1.024],-Math.PI/2);bed.userData.physics={type:'static'};
  bed.userData.measurement={footprint:[1.057,2.064],source:'RoomPlan bed; frame and textiles from photos 6–7, 30–31, 35'};
  const w=1.057,l=2.064;
  // Low white platform with two drawer fronts and inset finger pulls.
  solid(bed,'bed-platform',[w,.19,l],[0,.255,0],m.white,.008);
  for(const z of [-.505,.505]) {
    solid(bed,'drawer-front',[.024,.20,.989],[w/2+.006,.18,z],m.white,.004);
    const pull=part(bed,'drawer-finger-recess',cylinder(.048,.003,[w/2+.021,.27,z],m.shadow,24));pull.rotation.z=Math.PI/2;pull.scale.z=.4;
  }
  solid(bed,'mattress',[w-.075,.145,l-.075],[0,.397,0],m.sheet,.045);
  const bedRail=(x:number,z:number,height:number)=>solid(bed,'square-bed-post',[.046,height,.048],[x,height/2,z],m.white,.004);
  for(const z of [-l/2+.025,l/2-.025]) {
    const h=z<0?.91:.72;
    for(const x of [-w/2+.025,w/2-.025])bedRail(x,z,h);
    solid(bed,'end-top-rail',[w,.056,.037],[0,h-.035,z],m.white,.004);
    solid(bed,'end-lower-rail',[w,.06,.038],[0,.377,z],m.white,.004);
    for(let n=0;n<7;n++)solid(bed,'end-upright-slat',[.036,h-.42,.022],[(n-3)*.135,(h+.36)/2,z],m.white,.003);
    for(const x of [-w/2+.025,w/2-.025])for(const y of [.23,h-.035]){
      const screw=part(bed,'recessed-frame-screw',cylinder(.004,.0015,[x,y,z+(z<0?-.025:.025)],m.shadow,12));screw.rotation.x=Math.PI/2;
    }
  }
  // Long rear rail and a short safety rail along the room-facing side.
  solid(bed,'rear-top-rail',[.035,.055,l],[-w/2+.02,.678,0],m.white,.004);
  for(let i=0;i<12;i++)solid(bed,'rear-slat',[.025,.26,.033],[-w/2+.02,.52,-.91+i*.165],m.white,.003);
  solid(bed,'safety-rail',[.035,.055,1.27],[w/2-.02,.66,-.34],m.white,.004);
  for(const z of [-.94,.265])solid(bed,'safety-rail-post',[.045,.31,.046],[w/2-.02,.525,z],m.white,.004);
  // Pillow sits at the curtain end; its graphic reads as a blue illustrated pillowcase.
  const blueCase=m.colorful.clone();blueCase.color.set('#a9c7dc');
  const headPillow=pillow([.76,.45,.105],blueCase);headPillow.position.set(0,.515,-.73);headPillow.rotation.x=-Math.PI/2+.06;part(bed,'illustrated-head-pillow',headPillow);
  // A loose tortilla-print fleece covers the center, with distinct rolled folds.
  cloth(bed,'rumpled-yellow-fleece',(u,v)=>{
    const x=(u-.5)*1.02,z=-.48+v*1.43;
    const edge=Math.max(0,Math.abs(x)-.42);
    const fold=.021*Math.sin(v*25+u*7)+.012*Math.sin(u*39-v*12)+.012*Math.sin(u*15+v*38);
    const mound=.11*Math.exp(-((x+.22)**2/.06+(z+.05)**2/.08));
    return [x,.492+fold+mound-edge*.4,z+.024*Math.sin(u*17)*Math.sin(v*Math.PI)];
  },m.tortilla,70,90);
  // Curled blanket edge at the head has visible thickness and irregular shadow valleys.
  stroke(bed,'fleece-fold-at-head',[[-.45,.54,-.43],[-.23,.565,-.38],[0,.52,-.41],[.17,.555,-.34],[.4,.535,-.42]],.025,m.tortilla);
  cloth(bed,'bunched-fleece-center',(u,v)=>{const x=-.12+u*.48,z=-.48+v*.45;return [x,.54+.055*Math.sin(v*Math.PI)+.04*Math.sin(u*16+v*8)*Math.sin(v*Math.PI),z];},m.tortilla,32,32);
  // Brown candy-character throw crosses the guardrail, then hangs toward the drawer.
  cloth(bed,'brown-character-throw',(u,v)=>{
    const z=-.94+u*1.22;
    const x=v<.3?.33+v*.61:.513+.022*Math.sin((v-.3)*Math.PI/.7);
    const y=v<.3?.51+v*.52:.666-(v-.3)*.67;
    return [x+.009*Math.sin(u*25)*v,y+.014*Math.sin(u*18+v*9),z];
  },m.candy,64,48);
  // Gold and red football throw over the tall headboard.
  cloth(bed,'gold-and-red-headboard-throw',(u,v)=>{
    const x=(u-.5)*1.12;
    const z=v<.45?-1.028+v*.18:-.947+(v-.45)*.045;
    const y=v<.45?.62+v*.66:.917-(v-.45)*.65;
    return [x,.014*Math.sin(u*26)+y,z+.085+.012*Math.sin(u*22+v*7)];
  },m.football,64,48);
  // Colorful folded fleece draped over the foot end, aqua binding visible underneath.
  const aqua=textile('#77adbb');
  const footDrape=(u:number,v:number):V3=>{
    const x=-.34+u*.48;
    const z=v<.45?.76+v*.59:1.025+(v-.45)*.022;
    const y=v<.45?.54+.16*Math.sin(v*Math.PI/.9):.70-(v-.45)*.72;
    return [x+.006*Math.sin(v*28),y+.012*Math.sin(u*24+v*9),z];
  };
  cloth(bed,'folded-aqua-fleece-lining',(u,v)=>{const p=footDrape(u,v);return[p[0],p[1]-.012,p[2]+.008];},aqua,38,44);
  cloth(bed,'multicolor-foot-blanket',footDrape,m.colorful,38,44);
  for(const u of [0,1])stroke(bed,'aqua-blanket-binding',Array.from({length:41},(_,i)=>footDrape(u,i/40)),.007,aqua);
  // Quilted gray sleep sack, loosely abandoned near the foot rather than a flat rectangle.
  cloth(bed,'gray-quilted-sleep-sack',(u,v)=>{
    const width=.30+.06*Math.sin(v*Math.PI)-.08*Math.exp(-(((v-.12)*8)**2));
    return [.17+(u-.5)*width*2,.51+.014*Math.sin(u*30+v*19)+.045*Math.sin(v*Math.PI),.32+v*.69];
  },m.knit,44,48);
  stroke(bed,'sleep-sack-zipper',[[.17,.525,.38],[.175,.55,.55],[.16,.57,.76],[.19,.54,.98]],.003,m.white);
  solid(bed,'zip-pull',[.014,.008,.025],[.19,.546,.98],m.white,.003);
  panda(bed,m);yellowBear(bed,m);
  // A small purple plush behind the bear is visible at the wall-side foot corner.
  oval(bed,'purple-plush-peeking-out',[.085,.065,.08],[-.28,.57,.90],textile('#705a87'));
  return bed;
}

function buildTable(root:T.Group,m:Palette) {
  const table=group(root,'blue-round-side-table',[-.479,0,-1.323]);table.userData.physics={type:'static'};
  table.userData.measurement={diameter:.46,height:.562,source:'RoomPlan table; accessories from photos 30–31'};
  part(table,'round-tray-top',cylinder(.23,.024,[0,.55,0],m.table,64));
  const lip=lathe([[.222,.551],[.23,.551],[.23,.573],[.224,.573],[.222,.568]],m.table,64);part(table,'raised-tray-rim',lip);
  for(let i=0;i<3;i++){
    const angle=i*tau/3+.3;const a:V3=[Math.cos(angle)*.16,.538,Math.sin(angle)*.16],b:V3=[Math.cos(angle)*.192,.014,Math.sin(angle)*.192];
    rod(table,'tapered-blue-leg',a,b,.013,m.table,.019);
    const tip:V3=[b[0]+(a[0]-b[0])*.16,.098,b[2]+(a[2]-b[2])*.16];rod(table,'natural-wood-leg-tip',b,tip,.014,m.wood,.012);
  }
  const humidifier=group(table,'white-ribbed-humidifier',[.065,.566,-.045]);
  const body=lathe([[0,0],[.065,0],[.078,.012],[.083,.045],[.084,.19],[.08,.235],[.068,.26],[.05,.27]],m.plastic,64);part(humidifier,'rounded-humidifier-tank',body);
  // Fine horizontal grooves around the cylindrical reservoir catch grazing light.
  for(let i=0;i<52;i++){
    const y=.055+i*.0035,r=.084-.006*Math.max(0,(y-.19)/.06);
    const ring=new T.Mesh(new T.TorusGeometry(r,.0006,4,48),m.white);ring.rotation.x=Math.PI/2;ring.position.y=y;part(humidifier,'tank-rib',ring);
  }
  part(humidifier,'recessed-top-well',cylinder(.052,.003,[0,.267,0],m.shadow,48));
  part(humidifier,'rotating-mist-outlet',cylinder(.032,.008,[0,.272,0],m.white,40));
  solid(humidifier,'mist-slot',[.018,.002,.006],[.009,.277,.01],m.shadow,.002);
  for(const x of [-.024,0,.024])oval(humidifier,'front-control',[.005,.004,.001],[x,.025,.08],m.bluePlastic);
  stroke(table,'humidifier-power-cord',[[.065,.568,-.1],[.04,.53,-.19],[.02,.34,-.205],[.02,.02,-.20],[.13,.012,-.19]],.002,m.white);
  // Three translucent bottles and their yellow screw collars/silicone nipples.
  for(const [i,x,z] of [[0,-.005,.14],[1,.07,.13],[2,-.055,.065]]){
    const bottle=group(table,`feeding-bottle-${i}`,[x,.568,z]);
    part(bottle,'bottle-body',lathe([[0,0],[.018,0],[.022,.007],[.022,.087],[.018,.1]],m.glass,28));
    if(i===2)part(bottle,'milk',cylinder(.018,.068,[0,.036,0],m.plushWhite,24));
    part(bottle,'yellow-collar',cylinder(.024,.014,[0,.103,0],m.amber,32));
    part(bottle,'silicone-nipple',lathe([[.016,.11],[.013,.116],[.007,.127],[.006,.143],[.003,.15],[0,.15]],m.nipple,24));
    for(let n=0;n<5;n++)solid(bottle,'volume-mark',[.007,.001,.001],[-.004,.02+n*.012,.0222],m.shadow,.0002);
  }
  // Four upright small canisters form the unmistakable white ring cluster.
  for(const x of [-.082,-.045])for(const z of [-.10,-.055]){
    part(table,'small-white-canister',cylinder(.016,.09,[x,.612,z],m.plastic,24));
    part(table,'canister-lid',cylinder(.019,.009,[x,.661,z],m.white,28));
    part(table,'canister-top-recess',cylinder(.011,.001,[x,.666,z],m.shadow,24));
    solid(table,'canister-label',[.012,.05,.001],[x,.615,z+.016],m.pale,.0005);
  }
  const snack=group(table,'blue-lidded-snack-container',[-.135,.566,.015],.15);
  solid(snack,'clear-snack-box',[.09,.056,.084],[0,.028,0],m.glass,.015);
  for(let i=0;i<5;i++)part(snack,'round-snack',cylinder(.013,.008,[(i%2-.5)*.03,.012+Math.floor(i/2)*.012,(i%3-1)*.015],m.amber,16));
  solid(snack,'blue-container-lid',[.10,.013,.092],[0,.063,0],m.bluePlastic,.017);
  solid(snack,'transparent-lid-window',[.069,.002,.06],[0,.071,0],m.glass,.012);
  return table;
}


function tableSideToys(root:T.Group,m:Palette) {
  const cart=group(root,'red-child-shopping-cart',[-.80,0,-1.25],-.10);cart.userData.physics={type:'static'};
  solid(cart,'perforated-cart-platform',[.24,.022,.23],[0,.065,0],m.red,.018);
  for(let x=0;x<5;x++)for(let z=0;z<5;z++)part(cart,'platform-hole',cylinder(.007,.001,[(x-2)*.039,.0765,(z-2)*.034],m.shadow,10));
  for(const x of [-.122,.122])for(const z of [-.08,.08]){const wheel=part(cart,'cart-wheel',cylinder(.036,.025,[x,.039,z],m.black,24));wheel.rotation.z=Math.PI/2;const hub=part(cart,'cart-hub',cylinder(.019,.027,[x,.039,z],m.plastic,20));hub.rotation.z=Math.PI/2;}
  stroke(cart,'red-push-handle',[[-.105,.07,-.075],[-.105,.34,-.075],[-.087,.405,-.075],[.087,.405,-.075],[.105,.34,-.075],[.105,.07,-.075]],.013,m.red);
  solid(cart,'white-handle-grip',[.05,.027,.027],[0,.403,-.075],m.white,.01);
  const basket=group(cart,'shopping-basket',[0,.15,-.015]);
  solid(basket,'basket-base',[.185,.015,.145],[0,0,0],m.plastic,.012);
  for(const x of [-.088,.088])solid(basket,'basket-side',[.012,.11,.145],[x,.05,0],m.plastic,.005);
  for(const z of [-.067,.067])solid(basket,'basket-end',[.18,.11,.012],[0,.05,z],m.plastic,.005);
  stroke(cart,'basket-red-rim',[[-.10,.26,-.09],[.10,.26,-.09],[.10,.26,.065],[-.10,.26,.065],[-.10,.26,-.09]],.009,m.red);
  part(cart,'pretend-jar',cylinder(.035,.11,[-.037,.23,-.02],m.pale,28));part(cart,'jar-brown-lid',cylinder(.038,.016,[-.037,.293,-.02],m.shadow,28));
  const figure=group(cart,'small-red-hat-figure',[.025,.10,.055]);
  oval(figure,'toy-face',[.034,.031,.025],[0,.035,0],m.pale);oval(figure,'toy-cap',[.037,.015,.028],[0,.063,0],m.red);
  oval(figure,'toy-nose',[.010,.010,.014],[0,.035,.025],m.pale);oval(figure,'toy-moustache',[.020,.006,.004],[0,.025,.026],m.black);
  for(const x of [-.012,.012])oval(figure,'toy-eye',[.005,.007,.002],[x,.048,.024],m.black);
  oval(figure,'toy-overalls',[.025,.022,.02],[0,.003,0],m.bluePlastic);

  const bag=group(root,'red-web-face-rolling-bag',[-.93,0,-.88],-.18);bag.userData.physics={type:'static'};
  oval(bag,'black-bag-edge',[.145,.068,.16],[0,.075,0],m.black);oval(bag,'red-oval-bag-front',[.132,.058,.147],[0,.09,.003],m.red);
  // The web is actual fine cord-like embossed geometry on the bowed red face.
  for(let k=0;k<10;k++){
    const a=k*tau/10;const points:V3[]=[];
    for(let n=0;n<=8;n++){const r=.12*n/8;points.push([Math.cos(a)*r,.15-.027*(r/.12)**2,Math.sin(a)*r*1.1]);}
    stroke(bag,'radial-web-line',points,.0011,m.black);
  }
  for(const r of [.04,.075,.11]){const points:V3[]=[];for(let k=0;k<=40;k++){const a=k*tau/40;points.push([Math.cos(a)*r,.151-.027*(r/.12)**2,Math.sin(a)*r*1.1]);}stroke(bag,'curved-web-line',points,.0011,m.black);}
  for(const sign of [-1,1]){
    const shape=new T.Shape();shape.moveTo(sign*.012,-.045);shape.quadraticCurveTo(sign*.11,-.027,sign*.085,.035);shape.quadraticCurveTo(sign*.045,.045,sign*.012,-.045);
    const eye=mesh(new T.ShapeGeometry(shape),m.white,'large-white-mask-eye');eye.rotation.x=-Math.PI/2;eye.position.y=.152;bag.add(eye);
    stroke(bag,'eye-black-outline',[[sign*.012,.153,-.045],[sign*.065,.145,-.035],[sign*.091,.14,.002],[sign*.085,.142,.035],[sign*.045,.149,.02],[sign*.012,.153,-.045]],.003,m.black);
  }
  stroke(bag,'bag-zipper',Array.from({length:65},(_,k)=>{const a=k*tau/64;return [.143*Math.cos(a),.08,.158*Math.sin(a)] as V3;}),.002,m.shadow);
  stroke(bag,'extended-black-trolley-handle',[[-.07,.06,-.11],[-.07,.47,-.20],[-.05,.51,-.21],[.05,.51,-.21],[.07,.47,-.20],[.07,.06,-.11]],.011,m.black);
  solid(bag,'handle-cross-panel',[.153,.055,.018],[0,.36,-.176],m.black,.01);
  for(const x of [-.11,.11]){const wheel=part(bag,'bag-wheel',cylinder(.024,.022,[x,.035,-.1],m.black,20));wheel.rotation.z=Math.PI/2;}

  const bus=group(root,'yellow-car-transporter',[-.57,0,-.92],.3);bus.userData.physics={type:'static'};
  solid(bus,'yellow-bus-frame',[.10,.092,.24],[0,.075,0],m.amber,.016);
  solid(bus,'dark-open-roof',[.087,.012,.205],[0,.125,-.004],m.shadow,.012);
  for(const x of [-.052,.052]){
    for(let i=0;i<3;i++)solid(bus,'black-side-opening',[.002,.047,.048],[x,.085,-.07+i*.065],m.shadow,.008);
    for(const z of [-.078,.078]){const wheel=part(bus,'transporter-wheel',cylinder(.025,.015,[x,.033,z],m.black,20));wheel.rotation.z=Math.PI/2;const hub=part(bus,'yellow-hub',cylinder(.012,.016,[x,.033,z],m.amber,16));hub.rotation.z=Math.PI/2;}
  }
  const ramp=solid(bus,'lowered-gray-loading-ramp',[.085,.008,.11],[0,.022,.16],m.shadow,.003);ramp.rotation.x=.3;
}

export function buildFurniture(): T.Group {
  const furniture=new T.Group();furniture.name='logan-photo-guided-furniture';
  const materials=makeMaterials();
  buildChair(furniture,materials);buildBed(furniture,materials);buildTable(furniture,materials);tableSideToys(furniture,materials);
  return furniture;
}
