import * as THREE from 'three';
import {Batch,polygon,ribbon,hash} from './geometry.js';
import {makeCar} from './actors.js';
function mat(color,extra={}){return new THREE.MeshStandardMaterial({color,roughness:.75,...extra})}
function box(parent,w,h,d,x,y,z,material){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),typeof material==='number'?mat(material):material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function cylinder(parent,r,h,x,y,z,material){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,10),typeof material==='number'?mat(material):material);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m}
function textBoard(parent,text,w,h,x,y,z,color='#245e50',bg='#fff7d9',rotation=0){const c=document.createElement('canvas');c.width=1024;c.height=256;const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,1024,256);ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 88px "Apple SD Gothic Neo", sans-serif';ctx.fillText(text,512,134,960);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,roughness:.8,side:THREE.DoubleSide}));m.position.set(x,y,z);m.rotation.y=rotation;parent.add(m);return m}
export function buildSchool(scene,data){
 const school=new THREE.Group();scene.add(school);const campus=new Batch();polygon(campus,data.school,.018,0xd6c9a9);scene.add(campus.mesh(new THREE.MeshStandardMaterial({vertexColors:true,roughness:1})));
 box(school,85,.03,36,-9,.045,20,0x94a47d);const lines=new Batch();ribbon(lines,[[-48,5],[29,5],[29,35],[-48,35],[-48,5]],.18,.075,0xf3edcc);ribbon(lines,[[-9,5],[-9,35]],.15,.08,0xf3edcc);for(let i=0;i<32;i++){const a=i/32*Math.PI*2,b=(i+1)/32*Math.PI*2;ribbon(lines,[[-9+Math.cos(a)*7,20+Math.sin(a)*7],[-9+Math.cos(b)*7,20+Math.sin(b)*7]],.13,.08,0xf3edcc)}scene.add(lines.mesh(new THREE.MeshStandardMaterial({vertexColors:true,roughness:1})));
 textBoard(school,'인천가현초등학교',27,2.8,22,13.3,-3.98);textBoard(school,'함께 배우고, 안전하게 자라요',14,1.15,22,10.8,-3.95,'#70745e','#e8d9b9');
 // 지도 윤곽에 더한 교육용 간판·운동장 디테일이다.
 for(const x of [70.7,75.4])box(school,.7,3.4,.7,x,1.7,24,0xd7cfb9);textBoard(school,'가현초  |  안전한 한 걸음',9,1.3,73,4,24,'#fff7df','#1e6452',Math.PI/2);
 for(const z of [-49,42])for(let x=-58;x<69;x+=12){box(school,3.8,.6,1.4,x,.35,z,0xbfb7a0);box(school,3.6,.7,1.2,x,.9,z,mat(0x789665));}
 for(const x of [-47,28]){box(school,.15,2.4,7,x,1.2,20,0xe9e4cc);for(const z of [16.5,23.5])box(school,.2,2.4,.2,x,1.2,z,0xe9e4cc);}
 return school;
}
function ring(radius,color){const m=new THREE.Mesh(new THREE.RingGeometry(radius-.13,radius,64),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.8,side:THREE.DoubleSide,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=.24;return m}
export function createScenario(scene){
 const root=new THREE.Group();scene.add(root);const beacon=new THREE.Group();scene.add(beacon);beacon.add(ring(1.65,0xf2c65f));const pole=cylinder(beacon,.045,2.6,0,1.3,0,0xebcb76);box(beacon,1.1,.65,.035,.52,2.23,0,0xf6d27b);const goal=new THREE.Group();goal.add(ring(1.7,0xf4d479));cylinder(goal,.035,2.6,0,1.3,0,0xe9d9a1);box(goal,.9,.55,.03,.44,2.25,0,0xf6d27b);goal.visible=false;scene.add(goal);
 const routeGeo=new THREE.SphereGeometry(.14,6,4),routeMat=new THREE.MeshBasicMaterial({color:0xf7e8a1}),route=new THREE.InstancedMesh(routeGeo,routeMat,60);route.count=0;scene.add(route);const dummy=new THREE.Object3D();
 let id='',signal=[],bus=null,smoke=[],swing=null,step=0,mission=null,hazard=null,started=0;
 const clear=()=>{while(root.children.length){const o=root.children.pop();o.traverse(child=>{child.geometry?.dispose();if(child.material){const arr=Array.isArray(child.material)?child.material:[child.material];for(const m of arr){m.map?.dispose();m.dispose()}}});}signal=[];bus=null;smoke=[];swing=null;hazard=null;};
 const cone=(x,z)=>{const m=new THREE.Mesh(new THREE.ConeGeometry(.32,.8,12),mat(0xe6a15d));m.position.set(x,.4,z);root.add(m);box(root,.6,.08,.6,x,.08,z,0x797d64)};
 function load(m){clear();mission=m;id=m.id;root.position.set(m.point[0],.13,m.point[1]);beacon.position.copy(root.position);beacon.visible=true;goal.visible=false;route.count=0;
   if(id==='crosswalk'){
    for(let x=1;x<24;x+=2.2)box(root,1.25,.02,3.8,x,.06,0,0xf6efd5);
    cylinder(root,.09,3.8,0,1.9,-3,0x556c5a);box(root,.65,1.35,.42,0,3.35,-3,0x263b35);
    for(let i=0;i<2;i++){const bulb=new THREE.Mesh(new THREE.SphereGeometry(.19,12,12),mat(i?0x466952:0xe76c59,{emissive:i?0x000000:0xee5c43,emissiveIntensity:.5}));bulb.position.set(0,3.62-i*.55,-2.75);root.add(bulb);signal.push(bulb)}
    textBoard(root,'멈추고 · 살피고 · 걸어요',7,1.1,13,3.7,-4.3);bus=makeCar(0xb5b7a0);bus.position.set(13,0,-17);root.add(bus);
   }else if(id==='blindspot'){
    bus=new THREE.Group();box(bus,2.5,2.7,7.5,0,1.55,0,0xd0b660);box(bus,2.54,.85,5.4,0,2,.1,0x496367);box(bus,2.54,.18,7.4,0,.6,0,0xf3e3af);for(const x of [-1.2,1.2])for(const z of [-2.5,2.5]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.45,.45,.3,12),mat(0x334239));w.rotation.z=Math.PI/2;w.position.set(x,.45,z);bus.add(w)}bus.position.set(8,0,-8);bus.rotation.y=Math.PI/2;root.add(bus);const ball=new THREE.Mesh(new THREE.SphereGeometry(.32,14,10),mat(0xe3a156));ball.position.set(7,.32,-2);root.add(ball);cone(3,-2);cone(3,2);
   }else if(id==='bicycle'){
    const bike=new THREE.Group();for(const x of [-.85,.85]){const w=new THREE.Mesh(new THREE.TorusGeometry(.56,.035,8,24),mat(0x495e50));w.position.set(x,.6,0);bike.add(w)}const frame=new Batch();for(const pair of [[[-.85,.6],[0,1.3]],[[0,1.3],[.85,.6]],[[-.85,.6],[.2,.6]],[[.2,.6],[0,1.3]]])ribbon(frame,pair.map(p=>[p[0],0]),.05,.6,0x73a691);box(bike,1.2,.05,.08,0,.8,0,0x32806b);box(bike,.05,.6,.08,0,1,0,0x32806b);box(bike,.4,.08,.2,0,1.35,0,0x364b40);box(bike,.1,.65,.06,.75,1.2,0,0x657e6a);box(bike,.3,.05,.5,.75,1.53,0,0x364b40);bike.position.set(-3,0,-3);root.add(bike);const helmet=new THREE.Mesh(new THREE.SphereGeometry(.42,16,10,0,Math.PI*2,0,Math.PI*.55),mat(0xd8ad51));helmet.position.set(-3,1.5,-3);root.add(helmet);
   }else if(id==='playground'){
    for(const x of [-2,2]){cylinder(root,.1,3.5,x,1.75,-5,0x7b9670)}box(root,4.2,.15,.15,0,3.5,-5,0x7b9670);swing=new THREE.Group();swing.position.set(0,3.4,-5);for(const x of [-.5,.5])cylinder(swing,.025,2.5,x,-1.25,0,0x737e68);box(swing,1.2,.13,.5,0,-2.5,0,0xd9ae59);root.add(swing);const safe=ring(3.4,0xdeb568);safe.position.set(0,.15,-5);root.add(safe);
   }else if(id==='rain'){
    const puddle=new THREE.Mesh(new THREE.CircleGeometry(2.4,32),new THREE.MeshStandardMaterial({color:0x6e9aa1,metalness:.5,roughness:.1,transparent:true,opacity:.7}));puddle.rotation.x=-Math.PI/2;puddle.scale.set(1,1.7,1);puddle.position.set(0,.12,7);root.add(puddle);hazard={x:m.point[0],z:m.point[1]+7,r:3.1};
   }else if(id==='help'){
    box(root,2.6,2.7,1.2,-4,1.4,-4,0xe9dfbf);textBoard(root,'도움 요청 연습',2.8,.6,-4,2.3,-3.35);textBoard(root,'보호자와 확인해요',2.5,.4,-4,1.4,-3.34,'#496e50','#e9dfbf');
   }else if(id==='electric'){
    box(root,1.6,2,.65,4,1,-2,0x677c70);textBoard(root,'고압 · 접근 금지',2,.6,4,1.5,-1.64,'#54442a','#efd17b');const wire=new THREE.CatmullRomCurve3([new THREE.Vector3(4,1,-2),new THREE.Vector3(3,.18,1),new THREE.Vector3(6,.1,4),new THREE.Vector3(3,.1,7)]);const cable=new THREE.Mesh(new THREE.TubeGeometry(wire,24,.07,6,false),mat(0x303a32));root.add(cable);for(const x of [0,8])for(const z of [0,9])cone(x,z);hazard={x:m.point[0]+4,z:m.point[1]+4,r:5};
   }else if(id==='fire'){
    box(root,6,3.8,3,-4,1.9,-5,0xd7cbb1);box(root,1.3,2.5,.08,-4,1.25,-3.45,0x325a4c);textBoard(root,'가상 대피 연습',5,.8,-4,3.2,-3.4);textBoard(root,'비상구 →',2,.5,3,2,-2,'#ffffff','#37866a');for(let i=0;i<6;i++){const puff=new THREE.Mesh(new THREE.SphereGeometry(.65+hash(i)*.5,12,8),new THREE.MeshBasicMaterial({color:0x98a49c,transparent:true,opacity:.17,depthWrite:false}));puff.position.set(-4+hash(i)*3,3+hash(i+8)*2,-5);root.add(puff);smoke.push(puff)}
   }else if(id==='earthquake'){
    box(root,3,.15,1.6,0,1.55,-3,0xc8a36b);for(const x of [-1.3,1.3])for(const z of [-3.6,-2.4])box(root,.12,1.5,.12,x,.75,z,0x8b795e);textBoard(root,'튼튼한 탁자 아래에서 보호해요',6,.8,0,3,-5);
   }else{
    textBoard(root,'휴대전화는 멈춘 뒤에',5,.8,3,2.7,-4);for(const z of [4,8,12,16])box(root,.45,.02,.75,0,.09,z,0xf3d880);
   }
 }
 function setGoal(point,origin){goal.visible=!!point;if(!point){route.count=0;return;}goal.position.set(point[0],.15,point[1]);const len=Math.hypot(point[0]-origin[0],point[1]-origin[1]),count=Math.min(60,Math.ceil(len/1.2));route.count=count;for(let i=0;i<count;i++){const t=(i+.5)/count;dummy.position.set(THREE.MathUtils.lerp(origin[0],point[0],t),.28,THREE.MathUtils.lerp(origin[1],point[1],t));dummy.updateMatrix();route.setMatrixAt(i,dummy.matrix)}route.instanceMatrix.needsUpdate=true;route.computeBoundingSphere();}
 return {load,setGoal,beacon,goal,getHazard:()=>hazard,update(time,state){beacon.position.y=.13+Math.sin(time*2)*.08;goal.position.y=.15+Math.sin(time*2)*.08;if(swing)swing.rotation.x=Math.sin(time*1.6)*.28;if(signal.length){const green=state.missionId===id&&state.stageIndex>=3;signal[0].material.emissive.set(green?0x000000:0xec634e);signal[0].material.color.set(green?0x694a41:0xec634e);signal[1].material.color.set(green?0xa4da8a:0x3b5b45);signal[1].material.emissive.set(green?0x76a762:0x000000)}if(bus){const running=state.stepType==='wait';if(running&&step!==state.stageIndex){started=time;step=state.stageIndex}const progress=running?Math.min(1,(time-started)/3.2):1;if(id==='crosswalk')bus.position.z=-17+progress*10;if(id==='blindspot')bus.position.x=8+progress*14;}smoke.forEach((s,i)=>{s.position.y=3+(time*.5+i*.5)%3;s.material.opacity=.12*(1-(s.position.y-3)/3)})},dispose(){clear()}};
}
