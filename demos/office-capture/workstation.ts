import * as THREE from 'three';
import { box, cushion, cylinder, mesh } from '../../packages/room-runtime/helpers';

const steel = new THREE.MeshStandardMaterial({ color: '#17191c', metalness: 0.64, roughness: 0.48 });
const trim = new THREE.MeshStandardMaterial({ color: '#493021', roughness: 0.68 });

/** Photo-guided standing desk inside RoomPlan's table bounds. Local +Z faces the chair. */
export function addStandingDesk(parent: THREE.Group, width: number, height: number, wood: THREE.Material, leftLegX: number) {
  const half = width / 2;
  const back = -0.40;
  const outline = new THREE.Shape();
  outline.moveTo(-half, -back);
  outline.lineTo(half, -back);
  outline.lineTo(half, -0.38);
  // The slab's front is gently irregular rather than the straight edge of a box.
  for (let i = 20; i >= 0; i--) {
    const x = -half + i * width / 20;
    const z = 0.38 + 0.012 * Math.sin(i * 1.13) + 0.004 * Math.sin(i * 3.7);
    outline.lineTo(x, -z);
  }
  outline.lineTo(-half, -back);
  const slab = new THREE.ExtrudeGeometry(outline, {
    depth: 0.039, bevelEnabled: true, bevelSegments: 2, steps: 1,
    bevelSize: 0.004, bevelThickness: 0.003, curveSegments: 3,
  });
  slab.rotateX(-Math.PI / 2);
  const top = mesh(slab, [wood, trim], 'walnut-live-edge-desktop');
  top.position.y = height - 0.039;
  parent.add(top);

  const rightLegX = half - 0.13;
  for (const x of [leftLegX, rightLegX]) {
    const leg = new THREE.Group();
    leg.name = x < 0 ? 'left-telescoping-leg' : 'right-telescoping-leg';
    leg.position.x = x;
    parent.add(leg);
    leg.add(box([0.10, 0.47, 0.08], [0, 0.235, 0], steel));
    leg.add(box([0.086, height - 0.45, 0.07], [0, (height + 0.45) / 2, 0], steel));
    leg.add(box([0.11, 0.035, 0.77], [0, 0.018, 0.04], steel, 0.012));
    for (const z of [-0.32, 0.40]) leg.add(box([0.12, 0.009, 0.09], [0, 0.005, z], trim));
    leg.add(box([0.13, 0.027, 0.50], [0, height - 0.069, 0], steel));
  }
  parent.add(box([rightLegX - leftLegX, 0.045, 0.055], [(leftLegX + rightLegX) / 2, height - 0.10, 0], steel));

  // Visible under the front-left edge in the new straight-on photographs.
  const controller = new THREE.Group();
  controller.name = 'standing-desk-control-pad';
  controller.position.set(-half + 0.18, height - 0.082, 0.37);
  parent.add(controller);
  controller.add(cushion([0.20, 0.032, 0.056], [0, 0, 0], .012, steel));
  const rim = new THREE.MeshStandardMaterial({color:'#878c91',metalness:.6,roughness:.4});
  const dark = new THREE.MeshStandardMaterial({color:'#080e14',roughness:.4});
  controller.add(cushion([.184,.024,.003],[0,0,.029],.009,rim));
  controller.add(cushion([.178,.019,.004],[0,0,.031],.007,dark));
  controller.add(cushion([.043,.012,.002],[.057,0,.034],.003,dark));
  for (let i=0;i<5;i++) {
    const button=cylinder(.004,.003,[-.070+i*.021,0,.035],rim);
    button.rotation.x=Math.PI/2;controller.add(button);
  }
  // Visible motor housings, column collars and a cable tray under the slab.
  for(const x of [leftLegX,rightLegX]) {
    parent.add(cushion([.17,.065,.12],[x,height-.083,-.04],.009,steel));
    parent.add(box([.103,.014,.083],[x,.47,0],dark));
    for(const z of [-.23,.23]) {
      const bolt=cylinder(.004,.003,[x,height-.085,z],rim);parent.add(bolt);
    }
  }
  parent.add(box([.62,.012,.12],[0,height-.16,-.27],steel));
  for(const z of [-.325,-.215]) parent.add(box([.62,.045,.008],[0,height-.137,z],steel));
  for(let i=0;i<12;i++) parent.add(box([.016,.002,.08],[-.27+i*.048,height-.153,-.27],dark));
  const wire=new THREE.CatmullRomCurve3([
    new THREE.Vector3(leftLegX,height-.1,-.27),new THREE.Vector3(leftLegX,height-.16,-.54),
    new THREE.Vector3(leftLegX,.34,-.54),new THREE.Vector3(leftLegX,.10,-.54)
  ]);
  parent.add(mesh(new THREE.TubeGeometry(wire,32,.003,6,false),dark));
}
