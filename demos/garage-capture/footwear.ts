import * as T from 'three';

type Style = 'trainer' | 'strap' | 'boot' | 'slip-on';
const palette = new Map<string,T.MeshStandardMaterial>();
function finish(color:string) {
  if (!palette.has(color)) palette.set(color,new T.MeshStandardMaterial({color,roughness:.82}));
  return palette.get(color)!;
}

// Horizontal sections sweep from the toe box back toward the heel opening.
// The final rings turn inward to form a cuff, lining and recessed footbed.
type Section = [width:number, length:number, centerZ:number, height:number];
function shell(sections:Section[], side:number) {
  const points:number[] = [], indices:number[] = [];
  const steps=28;
  for (const [w,l,z,y] of sections) {
    for (let i=0;i<steps;i++) {
      const angle=i*2*Math.PI/steps, fore=Math.cos(angle);
      const x=Math.sin(angle)*w*(1+.10*fore) + side*.008*fore;
      points.push(x,y,z+l*fore);
    }
  }
  for(let ring=1;ring<sections.length;ring++) for(let i=0;i<steps;i++) {
    const a=(ring-1)*steps+i,b=(ring-1)*steps+(i+1)%steps;
    indices.push(a,b,a+steps,b,b+steps,a+steps);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(indices);g.computeVertexNormals();
  return g;
}
export function pair(parent:T.Object3D,name:string,x:number,y:number,z:number,style:Style,
  color:string,sole:string,scale=1,yaw=0, reverse=false) {
  for(const side of [-1,1]) {
    const shoe=new T.Group();
    shoe.name=name+(side<0?' left':' right');
    shoe.position.set(x+side*.053*scale,y,z+side*.009);
    shoe.scale.setScalar(scale);
    shoe.rotation.y=(reverse?Math.PI:0)+yaw+side*.095;
    parent.add(shoe);
    const add=(name:string,sections:Section[],material:string)=>{
      const mesh=new T.Mesh(shell(sections,side),finish(material));
      mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;shoe.add(mesh);
    };
    add('outsole',[[.044,.123,0,.002],[.05,.128,0,.009],[.05,.128,0,.020],[.047,.124,0,.023]],sole);
    const boot=style==='boot',h=boot?.22:.084, heel=-.059;
    add('toe, vamp and heel',[[.048,.125,0,.021],[.048,.124,0,.036],[.046,.110,-.010,.051],
      [.042,.079,-.031,.063],[.041,.052,heel,h-.014],[.043,.054,heel,h]],color);
    add('rolled collar',[[.043,.054,heel,h],[.039,.049,heel,h+.002]],boot?color:'#353436');
    add('dark inner lining',[[.039,.049,heel,h+.002],[.031,.040,heel,h-.032],[.0001,.0001,heel,h-.036]],'#272522');
    const stitch=(name:string,pts:number[][],radius:number,material:string)=>{
      const path=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
      const mesh=new T.Mesh(new T.TubeGeometry(path,12,radius,6,false),finish(material));
      mesh.name=name;shoe.add(mesh);
    };
    if (!boot) {
      // The heel counter and side stitching are visible on the pairs stored heel-out.
      const trim = name.includes('green heels') ? '#e59954' : sole;
      stitch('heel counter', [[-.038,.044,-.097],[-.023,.057,-.119],[0,.060,-.124],
        [.023,.057,-.119],[.038,.044,-.097]],.005,trim);
      for (const edge of [-1,1]) {
        stitch('quarter-panel piping',[[edge*.045,.033,-.08],[edge*.047,.045,-.055],
          [edge*.043,.052,.015],[edge*.035,.046,.061]],.0028,trim);
      }
    }
    if (boot) {
      stitch('shaft seam',[[side*.039,.07,-.064],[side*.042,.14,-.066],[side*.042,h,-.068]],.0017,'#664c40');
      stitch('pull loop',[[0,h-.013,-.108],[0,h+.021,-.117],[0,h+.015,-.100],[0,h-.009,-.10]],.004,color);
    } else if(style!=='slip-on') {
      for(let i=0;i<3;i++){
        const p=.005+i*.017, level=.069-i*.0035;
        stitch(style==='strap'?'instep strap':'crossed lace',[[-.034,level-.013,p],[0,level,p+.005],[.034,level-.014,p+.010]],style==='strap'?.007:.0025,style==='strap'?color:sole);
        if(style==='trainer')stitch('return lace',[[.034,level-.013,p],[0,level+.001,p+.005],[-.034,level-.014,p+.010]],.0025,sole);
      }
    }
  }
}
