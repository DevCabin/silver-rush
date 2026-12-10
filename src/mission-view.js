import {LIGHTHOUSE_ASCENT} from "./mission.js";
import * as T from "three";

const box=new T.BoxGeometry(1,1,1),ball=new T.SphereGeometry(1,16,10);
const ring=new T.TorusGeometry(1,.035,6,36),tube=new T.CylinderGeometry(.84,1,1,12);
const pigment=(color,options={})=>new T.MeshStandardMaterial({color,...options});
const stone=pigment(0x546777),mortar=pigment(0xa9a797),wood=pigment(0x86613a);
const trim=pigment(0xb88645),blue=pigment(0x94e9ff,{emissive:0x2699bd,emissiveIntensity:.85});
const track=pigment(0x6e4e33),straw=pigment(0xb18d55),cap=pigment(0x334344);

const lighthouseRed=pigment(0xbb4542),roof=new T.ConeGeometry(.82,.64,12);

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
  const lampY=mission.lighthouse?5.15:2.94;
  const beamGeometry=mission.lighthouse?new T.CylinderGeometry(.22,1.65,15,12,1,true):null;
  const beamMaterial=beamGeometry?new T.MeshBasicMaterial({color:0xffda82,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}):null;
  const beamPivot=new T.Group();
  if(mission.lighthouse){
    // Planks peel away from the main trail and lead toward the shore.
    for(let x=mission.spur.x+.28;x<mission.beacon.x-1.15;x+=.59){
      const plank=mesh(root,box,Math.round(x)%2?wood:trim,x,.105,mission.spur.z,.51,.075,.88);
      plank.rotation.y=.06*Math.sin(x*2);
      plank.castShadow=false;
    }
    for(const signZ of [-.74,.74]){
      mesh(root,box,wood,mission.spur.x+.7,.43,mission.spur.z+signZ,.13,.83,.13);
      mesh(root,ball,blue,mission.spur.x+.7,.88,mission.spur.z+signZ,.13);
    }
    mesh(beacon,tube,stone,0,.18,0,1.08,.35,1.08);
    mesh(beacon,tube,mortar,0,1.02,0,.89,1.48,.89);
    mesh(beacon,tube,lighthouseRed,0,2.21,0,.83,.96,.83);
    mesh(beacon,tube,mortar,0,3.16,0,.76,.96,.76);
    mesh(beacon,tube,lighthouseRed,0,4.02,0,.69,.77,.69);
    mesh(beacon,tube,cap,0,4.53,0,.91,.28,.91);
    mesh(beacon,box,cap,0,.83,.765,.46,1.36,.18);
    mesh(beacon,box,blue,0,3.15,-.60,.32,.52,.06);
    for(const x of [-.29,.29])mesh(beacon,box,wood,x,2.45,.93,.075,4.71,.075);
    for(let rung=0;rung<11;rung++)mesh(beacon,box,trim,0,.36+rung*.4,.95,.64,.07,.07);
    for(const x of [-.43,.43])for(const z of [-.43,.43])
      mesh(beacon,box,cap,x,lampY,z,.11,1,.11);
    mesh(beacon,tube,lighthouseRed,0,5.79,0,.82,.33,.82);
    mesh(beacon,roof,lighthouseRed,0,6.14,0,1);
    mesh(beacon,ball,trim,0,6.50,0,.11);
    beacon.add(beamPivot);beamPivot.position.y=lampY;
    const beam=mesh(beamPivot,beamGeometry,beamMaterial,7.7,0,0);
    beam.rotation.z=Math.PI/2;beam.castShadow=false;beam.receiveShadow=false;
    beamPivot.visible=false;
  }else{
    mesh(beacon,tube,stone,0,.24,0,1.05,.32,1.05);
    mesh(beacon,tube,mortar,0,.51,0,.82,.28,.82);
    mesh(beacon,tube,stone,0,1.41,0,.56,1.76,.56);
    mesh(beacon,tube,trim,0,2.38,0,.74,.3,.74);
    for(const x of [-.44,.44])for(const z of [-.44,.44])
      mesh(beacon,box,cap,x,2.89,z,.13,.94,.13);
    mesh(beacon,tube,cap,0,3.42,0,.80,.32,.80);
    mesh(beacon,ball,trim,0,3.64,0,.15);
  }
  const glass=pigment(0x344650,{emissive:0xffac38,emissiveIntensity:0});
  mesh(beacon,ball,glass,0,lampY,0,.45,.45,.45);
  const light=new T.PointLight(0xffbf64,0,18,2);
  light.position.y=lampY+.15;beacon.add(light);
  const aura=new T.MeshBasicMaterial({color:0xffc66c,transparent:true,opacity:0,depthWrite:false});
  const halo=mesh(beacon,ring,aura,0,.15,0,1);
  halo.rotation.x=-Math.PI/2;halo.castShadow=false;halo.visible=false;
  let elapsed=0;
  return {
    draw(run,dt,phase){
      lens.visible=!run.lensFound;
      lensGlass.rotation.y=phase*1.7;lensTrim.rotation.y=phase*1.7;
      lensGlass.position.y=lensTrim.position.y=.78+Math.sin(phase*3)*.13;
      if(!run.lanternLit||mission.lighthouse&&run.lighthouseAscent<LIGHTHOUSE_ASCENT)return;
      elapsed+=dt;
      const warm=Math.min(1,.18+elapsed*1.65);
      glass.color.setHex(0xffd176);glass.emissiveIntensity=1.9*warm;
      light.intensity=65*warm;
      if(beamMaterial){
        beamPivot.visible=true;
        beamPivot.rotation.y=.98*Math.sin(elapsed*1.15);
        beamMaterial.opacity=.38*warm;
      }
      halo.visible=true;halo.scale.setScalar(1.2+3.5*Math.min(1,elapsed));aura.opacity=.35-.20*Math.min(elapsed,1);
    },
    dispose(){scene.remove(root);glass.dispose();aura.dispose();light.dispose();beamGeometry?.dispose();beamMaterial?.dispose();}
  };
}

export function makeChickView(scene,mission,mesh){
  const root=new T.Group(),coop=new T.Group();
  root.add(coop);scene.add(root);
  const feather=pigment(0xffd24d),beak=pigment(0xff813b),eye=pigment(0x2a2225);
  const paint=pigment(0xc56746),roof=pigment(0x75425a),marker=pigment(0xffe48f);
  const owned=[feather,beak,eye,paint,roof,marker];
  coop.position.set(mission.coop.x,0,mission.coop.z);
  const edge=mesh(coop,ring,marker,0,.09,0,mission.coop.radius);
  edge.rotation.x=-Math.PI/2;edge.castShadow=false;
  // The little house sits beyond the circle so the hero can walk into it.
  mesh(coop,box,paint,2.45,.58,-.35,1.65,1.0,1.05);
  const roofGeo=new T.ConeGeometry(1.21,.66,4);
  mesh(coop,roofGeo,roof,2.45,1.28,-.35,1,.88,.85).rotation.y=Math.PI/4;
  mesh(coop,box,eye,2.45,.43,.195,.40,.57,.04);
  for(const x of [1.41,3.49])mesh(coop,box,trim,x,.32,.31,.13,.62,.14);

  const models=mission.chicks.map(chick=>{
    const body=new T.Group(),clue=new T.Group();root.add(body,clue);
    mesh(body,ball,feather,0,.32,0,.31,.30,.34);
    mesh(body,ball,feather,0,.61,.13,.23);
    mesh(body,ball,beak,0,.55,.35,.10,.066,.12);
    for(const x of [-.099,.099])mesh(body,ball,eye,x,.66,.31,.039);
    for(const x of [-.15,.15])mesh(body,ball,beak,x,.09,.15,.086,.045,.12);
    const {x,z,side}=chick.clue;
    if(mission.clue==="sign"){
      clue.position.set(x+side*.7,0,z);
      mesh(clue,box,wood,0,.39,0,.10,.74,.10);
      mesh(clue,box,trim,0,.77,0,.65,.31,.12);
      mesh(clue,ball,marker,side*.19,.79,.075,.12);
      const arrow=mesh(clue,tube,marker,side*.37,.77,0,.16,.25,.12);
      arrow.rotation.z=-side*Math.PI/2;
    }else{
      for(let i=0;i<5;i++){
        const f=(i+1)/6,m=mesh(clue,ball,track,x+(chick.x-x)*f,.105,z+(i%2?.20:-.20),.12,.03,.09);
        m.castShadow=false;
      }
    }
    return {body,clue};
  });
  return {
    draw(run,_dt,phase){
      for(const [i,chick] of run.rescue.chicks.entries()){
        const model=models[i];
        model.body.position.set(chick.x,chick.moving?Math.abs(Math.sin(phase*14+i))*.09:0,chick.z);
        model.body.rotation.y=chick.heading;
        model.clue.visible=chick.state==="waiting";
      }
      edge.scale.setScalar(mission.coop.radius*(run.rescue.complete?1+.07*Math.sin(phase*5):1));
    },
    dispose(){scene.remove(root);roofGeo.dispose();owned.forEach(m=>m.dispose());}
  };
}
