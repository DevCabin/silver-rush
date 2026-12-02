import * as T from "three";

const box=new T.BoxGeometry(1,1,1),ball=new T.SphereGeometry(1,16,10);
const ring=new T.TorusGeometry(1,.035,6,36),tube=new T.CylinderGeometry(.84,1,1,12);
const pigment=(color,options={})=>new T.MeshStandardMaterial({color,...options});
const stone=pigment(0x546777),mortar=pigment(0xa9a797),wood=pigment(0x86613a);
const trim=pigment(0xb88645),blue=pigment(0x94e9ff,{emissive:0x2699bd,emissiveIntensity:.85});
const track=pigment(0x6e4e33),straw=pigment(0xb18d55),cap=pigment(0x334344);

export function makeLanternView(scene,mission,mesh,hasGoose){
  const root=new T.Group(),lens=new T.Group(),beacon=new T.Group(),clue=new T.Group();
  scene.add(root);root.add(lens,beacon,clue);
  lens.position.set(mission.lens.x,0,mission.lens.z);
  mesh(lens,tube,stone,0,.24,0,.32,.29,.32);
  const lensGlass=mesh(lens,ball,blue,0,.78,0,.34,.34,.09);
  const lensTrim=mesh(lens,ring,trim,0,.78,0,.37);
  const {fork}=mission;
  if(mission.clue==="sign"){
    clue.position.set(fork.x,0,fork.z);
    mesh(clue,box,wood,0,.5,0,.13,.92,.13);
    mesh(clue,box,trim,0,.9,0,.76,.30,.16);
    const arrow=mesh(clue,tube,trim,fork.side*.48,.9,0,.23,.33,.14);
    arrow.rotation.z=-fork.side*Math.PI/2;
    mesh(clue,box,cap,0,1.21,0,.29,.39,.22).rotation.z=.35;
    mesh(clue,ball,blue,0,.9,.105,.085);
  }else{
    // Pairs of stamped prints taper toward the grove, but do not mark it on the map.
    for(let i=0;i<7;i++){
      const f=i/7,x=fork.x+(mission.lens.x-fork.x)*f;
      const footprint=mesh(clue,ball,track,x,.11,mission.lens.z+(i%2?.29:-.19),.15,.024,.10);
      footprint.castShadow=false;
    }
  }
  if(hasGoose){
    mesh(root,ball,straw,mission.nest.x,.18,mission.nest.z,.54,.13,.42);
    for(let i=0;i<3;i++)mesh(root,ball,mortar,mission.nest.x+(i-1)*.17,.29,mission.nest.z+(i%2)*.16,.11,.12,.085);
  }

  beacon.position.set(mission.beacon.x,0,mission.beacon.z);
  mesh(beacon,tube,stone,0,.24,0,1.05,.32,1.05);
  mesh(beacon,tube,mortar,0,.51,0,.82,.28,.82);
  mesh(beacon,tube,stone,0,1.41,0,.56,1.76,.56);
  mesh(beacon,tube,trim,0,2.38,0,.74,.3,.74);
  for(const x of [-.44,.44])for(const z of [-.44,.44])
    mesh(beacon,box,cap,x,2.89,z,.13,.94,.13);
  mesh(beacon,tube,cap,0,3.42,0,.80,.32,.80);
  mesh(beacon,ball,trim,0,3.64,0,.15);
  const glass=pigment(0x344650,{emissive:0xffac38,emissiveIntensity:0});
  mesh(beacon,ball,glass,0,2.94,0,.45,.45,.45);
  const light=new T.PointLight(0xffbf64,0,18,2);
  light.position.y=3.09;beacon.add(light);
  const aura=new T.MeshBasicMaterial({color:0xffc66c,transparent:true,opacity:0,depthWrite:false});
  const halo=mesh(beacon,ring,aura,0,.15,0,1);
  halo.rotation.x=-Math.PI/2;halo.castShadow=false;halo.visible=false;
  let elapsed=0;
  return {
    draw(run,dt,phase){
      lens.visible=!run.lensFound;
      lensGlass.rotation.y=phase*1.7;lensTrim.rotation.y=phase*1.7;
      lensGlass.position.y=lensTrim.position.y=.78+Math.sin(phase*3)*.13;
      if(!run.lanternLit)return;
      elapsed+=dt;
      const warm=Math.min(1,.18+elapsed*1.65);
      glass.color.setHex(0xffd176);glass.emissiveIntensity=1.9*warm;
      light.intensity=65*warm;
      halo.visible=true;halo.scale.setScalar(1.2+3.5*Math.min(1,elapsed));aura.opacity=.35-.20*Math.min(elapsed,1);
    },
    dispose(){scene.remove(root);glass.dispose();aura.dispose();light.dispose();}
  };
}
