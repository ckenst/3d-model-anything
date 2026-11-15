import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { V3 } from '../../packages/room-runtime/types';

/** Photo-guided roof detail. The measured envelope is retained; joinery and props are estimates. */
export const overheadLights: V3[] = [[-1.35,2.75,-.73],[1.30,2.75,-.64]];
function timberTexture(plywood=false){
  const c=document.createElement('canvas');c.width=512;c.height=1024;const ctx=c.getContext('2d')!;
  ctx.fillStyle=plywood?'#b89b69':'#795136';ctx.fillRect(0,0,512,1024);
  let seed=plywood?913:77;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296;};
  for(let i=0;i<850;i++){
    const x=random()*512,phase=random()*6.28,amp=2+random()*(plywood?25:5);
    ctx.beginPath();for(let y=0;y<=1024;y+=8){const xx=x+amp*Math.sin(y*.009+phase)+amp*.3*Math.sin(y*.023+phase);if(y===0)ctx.moveTo(xx,y);else ctx.lineTo(xx,y);}
    ctx.strokeStyle=i%3===0?'rgba(42,24,12,.10)':'rgba(215,165,100,.09)';ctx.lineWidth=.4+random()*1.1;ctx.stroke();
  }
  for(let n=0;n<(plywood?8:5);n++){
    const x=50+random()*410,y=60+random()*900;
    for(let ring=7;ring>=0;ring--){ctx.beginPath();ctx.ellipse(x,y,4+ring*2,9+ring*5,.12,0,Math.PI*2);ctx.strokeStyle='rgba(52,31,17,.20)';ctx.lineWidth=1;ctx.stroke();}
    ctx.fillStyle='rgba(44,27,18,.5)';ctx.beginPath();ctx.ellipse(x,y,4,8,.12,0,Math.PI*2);ctx.fill();
  }
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
}
export function buildOverhead(eave:number,ridge:number){
  const roof=new T.Group();roof.name='photo-refined-overhead';
  const grain=timberTexture(),plygrain=timberTexture(true);
  const wood=new T.MeshStandardMaterial({map:grain,roughness:.95,color:'#c0a68c'});
  const ply=new T.MeshStandardMaterial({map:plygrain,roughness:.9});
  const steel=new T.MeshStandardMaterial({color:'#747d78',metalness:.7,roughness:.45});
  const dark=new T.MeshStandardMaterial({color:'#232b28',roughness:.9});
  const white=new T.MeshStandardMaterial({color:'#dbdfce',roughness:.65});
  const fabric=(color:string)=>new T.MeshStandardMaterial({color,roughness:1});
  function box(name:string,s:V3,p:V3,m:T.Material=wood,r=0){
    const a=new T.Mesh(r?new RoundedBoxGeometry(...s,2,r):new T.BoxGeometry(...s),m);a.name=name;a.position.set(...p);a.castShadow=a.receiveShadow=true;roof.add(a);return a;
  }
  function beam(name:string,a:V3,b:V3,width:number,depth:number,m:T.Material=wood){
    const v=new T.Vector3(...b).sub(new T.Vector3(...a));const center=new T.Vector3(...a).add(new T.Vector3(...b)).multiplyScalar(.5);
    const mesh=box(name,[width,v.length(),depth],center.toArray() as V3,m);mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return mesh;
  }
  function cable(name:string,pts:V3[],r:number,m:T.Material=dark){
    const a=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),32,r,8,false),m);a.name=name;roof.add(a);return a;
  }
  // Individual plank strips follow the sloped envelope, with visible joints.
  for(const side of [-1,1])for(let i=0;i<13;i++){
    const x0=side*(i/13*2.8125),x1=side*((i+1)/13*2.8125-.006),height=(x:number)=>ridge-Math.abs(x)/2.8125*(ridge-eave);
    const points=[x0,height(x0),-3.385,x1,height(x1),-3.385,x1,height(x1),3.385,x0,height(x0),3.385];
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('uv',new T.Float32BufferAttribute([i*.17,0,i*.17+.8,0,i*.17+.8,4,i*.17,4],2));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();
    const m=wood.clone();m.side=T.DoubleSide;m.color.setHSL(.075,.19,.43+(i%4)*.025);
    const plank=new T.Mesh(g,m);plank.name=`roof-plank-${side}-${i}`;plank.receiveShadow=true;roof.add(plank);
  }
  for(let z=-3.27;z<3.35;z+=.61){
    for(const side of [-1,1]){
      beam('sloping-rafter',[side*2.81,eave-.075,z],[0,ridge-.075,z],.055,.155);
      box('rafter-tail-block',[.20,.13,.055],[side*2.68,eave-.10,z]);
    }
  }
  beam('ridge-board',[0,ridge-.10,-3.385],[0,ridge-.10,3.385],.075,.20);
  for(const z of [-2.75,-.92,.91,2.74]){
    beam('cross-tie',[-2.81,eave-.12,z],[2.81,eave-.12,z],.075,.16);
    // Narrow diagonal braces connecting ties into the sloped framing.
    if(z<2)for(const side of [-1,1])beam('diagonal-roof-brace',[side*2.56,eave-.10,z],[side*.38,ridge-.40,z],.045,.10);
  }
  // User-confirmed layout: exactly three storage boards. The two side boards
  // run along Z; the third spans X at the garage-door end (negative Z).
  const boardY=2.84, lengthStart=-2.15, lengthEnd=1.45;
  for(const [name,cx,width] of [
    ['west-lengthwise-storage-board',-1.43,2.02],
    ['east-lengthwise-storage-board',2.16,.84],
  ] as const){
    box(name,[width,.025,lengthEnd-lengthStart],[cx,boardY,(lengthStart+lengthEnd)/2],ply);
    for(const x of [cx-width/2+.025,cx+width/2-.025]){
      beam('lengthwise-board-support',[x,2.77,lengthStart],[x,2.77,lengthEnd],.05,.09);
    }
  }
  box('garage-end-crosswise-storage-board',[5.02,.025,.80],[.07,boardY,-2.55],ply);
  for(const z of [-2.91,-2.19]){
    beam('crosswise-board-support',[-2.44,2.77,z],[2.58,2.77,z],.05,.09);
  }
  const luggageColors=['#294849','#3a454a','#7f5368','#554246'];
  for(const side of [-1,1])for(let n=0;n<4;n++){
    const x=side>0?1.99+(n%2)*.08:-1.40-(n%2)*.28,z=-1.68+n*.72,h=side>0?.27+(n%2)*.05:.38+(n%2)*.11;
    const m=fabric(luggageColors[(n+(side<0?1:0))%4]);
    box('stored-suitcase',[.47,h,.31],[x,2.86+h/2,z],m,.045);
    box('suitcase-zipper-band',[.478,.019,.318],[x,2.86+h*.62,z],dark,.005);
    box('suitcase-handle',[.13,.03,.035],[x,2.89+h,z],dark,.009);
    for(const dz of [-.10,.10])box('luggage-wheel',[.045,.05,.035],[x+side*.19,2.88,z+dz],dark,.009);
  }
  box('overhead-duffel',[.63,.26,.37],[2.02,2.99,1.18],fabric('#793d58'),.08);
  cable('hanging-bag-strap',[[1.84,3.10,1.32],[1.72,2.48,1.35],[1.85,2.39,1.35],[2.05,3.10,1.32]],.014,dark);
  // Inverted cream chair alongside the luggage, visible from photo 40.
  box('stored-chair-seat',[.40,.055,.41],[1.89,2.94,-1.43],white,.025);
  for(const x of [1.73,2.05])for(const z of [-1.58,-1.28])beam('inverted-chair-leg',[x,2.96,z],[x+(x-1.89)*.3,3.28,z],.027,.027,white);
  box('stored-chair-back',[.40,.34,.035],[1.89,2.91,-1.65],white,.02);
  box('overhead-carton',[.54,.40,.46],[-1.8,3.06,-1.75],fabric('#977c55'));
  const bucket=new T.Mesh(new T.CylinderGeometry(.16,.14,.28,24),fabric('#9e3031'));bucket.name='red-overhead-container';bucket.position.set(-1.2,3.01,-1.89);roof.add(bucket);
  // Metal conduit follows the ties; junction boxes and clips remain editable.
  cable('center-conduit',[[.12,2.74,-3.2],[.12,2.74,1.2],[.12,2.74,2.70]],.016,steel);
  cable('laundry-side-conduit',[[.12,2.74,2.70],[-1.7,2.74,2.70],[-2.69,2.66,2.70]],.013,steel);
  for(const z of [-2.75,-.92,.91,2.70]){
    box('conduit-clip',[.06,.022,.028],[.12,2.76,z],steel);
    box('junction-box',[.09,.04,.10],[.12,2.72,z],steel,.006);
  }
  const orange=fabric('#9e694a');
  cable('orange-extension-lead',[[-2.5,2.79,-2.7],[-1.2,2.72,-1.7],[.1,2.76,-.8],[1.5,2.70,-.72],[2.35,2.79,-.7]],.006,orange);
  const luminous=new T.MeshStandardMaterial({color:'#fffbed',emissive:'#fff7dc',emissiveIntensity:4});
  for(const [x,y,z] of overheadLights){
    box('shop-light-reflector',[1.22,.04,.12],[x,y+.035,z],white,.009);
    for(const dz of [-.032,.032])beam('fluorescent-tube',[x-.57,y,z+dz],[x+.57,y,z+dz],.018,.018,luminous);
    for(const end of [-1,1]){
      box('fixture-end-cap',[.035,.045,.12],[x+end*.59,y+.02,z],white,.005);
      cable('fixture-suspension',[[x+end*.49,y+.04,z],[x+end*.49,2.83,z]],.003,steel);
    }
    cable('fixture-power-cord',[[x+.55,y+.04,z],[x+.67,y+.14,z-.09],[x+.40,2.81,z-.20],[.12,2.75,z-.2]],.005,white);
  }
  for(const z of [1.6,2.65])cable('empty-storage-hook',[[-1.9,3.17,z],[-1.9,3.04,z],[-1.9,3.02,z+.07],[-1.9,3.08,z+.09]],.009,dark);
  roof.userData.provenance='Measured eaves/ridge retained; photo-guided boards, joinery, storage, wiring and fixtures are approximate.';
  return roof;
}
