import * as T from "three";
import {framing,follow} from "./camera.js";
import {remainingAt,SWING_TIME} from "./sim.js";
import {OUTFITS} from "./rules.js";
const TAU=Math.PI*2;
const pigment=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.87,...extra});
const mat={
  grass:pigment(0x8fca52), earth:pigment(0x96643e), trail:pigment(0xeac289),
  bark:pigment(0x915838), leaf:[pigment(0x46a759),pigment(0x64c956),pigment(0x28845b)],
  boulder:pigment(0x6d858a), silver:pigment(0xc3faff,{metalness:.28,roughness:.24,emissive:0x2a7a8c,emissiveIntensity:.42}),
  cream:pigment(0xffd69f), hat:pigment(0xf3ab3a), coat:pigment(0x2ca99b),
  boots:pigment(0x513a48), flower:[pigment(0xffd867),pigment(0xffa4cf),pigment(0xfff3b8)]
};
const ball=new T.SphereGeometry(1,12,8);
const trunk=new T.CylinderGeometry(.76,1,1,10);
const chip=new T.IcosahedronGeometry(1,0);
const block=new T.BoxGeometry(1,1,1);
const rockShape=new T.DodecahedronGeometry(1,0);

function mesh(parent,geo,material,x,y,z,sx=1,sy=sx,sz=sx){
  const m=new T.Mesh(geo,material);
  m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;
  parent.add(m);return m;
}
function slab(scene,width,depth,radius,top,thickness,material){
  const w=width/2,d=depth/2,p=new T.Shape();
  p.moveTo(-w+radius,-d);p.lineTo(w-radius,-d);p.quadraticCurveTo(w,-d,w,-d+radius);
  p.lineTo(w,d-radius);p.quadraticCurveTo(w,d,w-radius,d);
  p.lineTo(-w+radius,d);p.quadraticCurveTo(-w,d,-w,d-radius);
  p.lineTo(-w,-d+radius);p.quadraticCurveTo(-w,-d,-w+radius,-d);
  const g=new T.ExtrudeGeometry(p,{depth:thickness,bevelEnabled:true,bevelThickness:.09,bevelSize:.08,bevelSegments:2,curveSegments:6});
  const m=mesh(scene,g,material,0,top-thickness,0);
  m.rotation.x=-Math.PI/2; m.castShadow=false;
}
function makeTrail(scene,world){
  const vertices=[],indices=[];
  // All section edges share an identical end point and the same fixed ribbon width.
  world.path.forEach(([x,z],i)=>{
    vertices.push(x-.70,.106,z,x+.70,.106,z);
    if(i<world.path.length-1){const j=i*2;indices.push(j,j+1,j+2,j+1,j+3,j+2);}
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  const trail=mesh(scene,geo,mat.trail,0,0,0);trail.castShadow=false;trail.userData.ownedGeometry=true;
}
function makeForest(scene,trees){
  // One batch per geometry and pigment keeps a larger map inexpensive to draw.
  const treeParts=[
    { geo:trunk, pigments:[mat.bark], pos:[0,.68,0], size:[.23,1.35,.23] },
    { geo:ball, pigments:mat.leaf, pos:[0,1.65,0], size:[.78,.74,.73] },
    { geo:ball, pigments:mat.leaf, pos:[-.37,1.52,.13], size:[.53,.53,.52], shift:1 },
    { geo:ball, pigments:mat.leaf, pos:[.34,1.52,.12], size:[.51,.51,.49], shift:1 },
    { geo:ball, pigments:[mat.leaf[1]], pos:[.02,2.08,-.08], size:[.62,.54,.60] }
  ];
  const transform=new T.Object3D();
  for(const part of treeParts){
    for(let i=0;i<part.pigments.length;i++){
      const patch=trees.filter((_,j)=>(j+(part.shift??0))%part.pigments.length===i);
      const batch=new T.InstancedMesh(part.geo,part.pigments[i],patch.length);
      batch.castShadow=true;batch.receiveShadow=true;
      patch.forEach((t,j)=>{
        transform.position.set(t.x+part.pos[0]*t.scale,part.pos[1]*t.scale,t.z+part.pos[2]*t.scale);
        transform.scale.set(...part.size.map(n=>n*t.scale));
        transform.updateMatrix();
        batch.setMatrixAt(j,transform.matrix);
      });
      scene.add(batch);
    }
  }
}
function makeHero(scene){
  const g=new T.Group();scene.add(g);
  const coat=mat.coat.clone();
  mesh(g,ball,coat,0,.59,0,.32,.36,.25);
  mesh(g,ball,mat.hat,0,.74,-.22,.22,.21,.12);
  mesh(g,ball,mat.cream,0,.98,0,.252,.255,.235);
  const hats=Object.fromEntries(["explorer","cap","beanie"].map(name=>{
    const h=new T.Group();g.add(h);return [name,h];
  }));
  mesh(hats.explorer,ball,mat.hat,0,1.16,0,.39,.06,.35);
  mesh(hats.explorer,ball,mat.hat,0,1.23,-.015,.26,.16,.24);
  const cap=pigment(0xe25864);
  mesh(hats.cap,ball,cap,0,1.2,-.025,.275,.14,.23);
  mesh(hats.cap,ball,cap,0,1.155,.21,.225,.038,.23);
  const knit=pigment(0x875ccc);
  mesh(hats.beanie,ball,knit,0,1.24,0,.263,.19,.246);
  mesh(hats.beanie,ball,knit,0,1.15,0,.279,.057,.259);
  mesh(hats.beanie,ball,mat.cream,0,1.43,0,.083);
  for(const x of [-.085,.085]) mesh(g,ball,mat.boots,x,1,.212,.026,.035,.019);
  const legs=[-.145,.145].map(x=>mesh(g,ball,mat.boots,x,.19,.05,.115,.165,.15));
  const arm=new T.Group();arm.position.set(.3,.77,.02);g.add(arm);
  mesh(arm,ball,mat.cream,.035,-.15,0,.115,.19,.12);
  const handle=mesh(arm,block,mat.bark,.03,-.19,.13,.055,.55,.06);handle.rotation.x=.73;
  const head=mesh(arm,block,mat.boulder,.03,.01,.28,.32,.082,.091);head.rotation.z=.2;
  mesh(g,ball,coat,-.31,.63,.07,.105,.18,.112);
  let last=null;
  function dressHero(rules){
    if(rules===last)return;
    last=rules;
    coat.color.setHex(OUTFITS[rules.outfit]);
    for(const [name,part] of Object.entries(hats))part.visible=name===rules.hat;
  }
  return {g,legs,arm,dressHero};
}
function makeOre(scene,o){
  const g=new T.Group();g.position.set(o.x,0,o.z);scene.add(g);
  const rock=mesh(g,rockShape,mat.boulder,0,.57,0,.94,.77,.8);
  rock.rotation.y=.47;
  const veins=[[-.42,.76,.43,.23],[.14,.99,.43,.24],[.52,.67,.27,.20]].map(([x,y,z,s],i)=>{
    const m=mesh(g,chip,mat.silver,x,y,z,s,s*1.32,s*.75);m.rotation.set(.1,i,.24);return m;
  });
  const sparkle=mesh(g,chip,mat.silver,.05,1.68,.08,.17,.24,.17);
  sparkle.castShadow=false;
  return {veins,sparkle};
}
function dress(scene,world){
  // Decorative flowers and stones don't create hidden blockers.
  world.flowers.forEach(([x,z],i)=>{
    for(let j=0;j<3;j++){
      const y=.14+j*.065,px=x+(j-1)*.17,pz=z+Math.sin(j)*.22;
      mesh(scene,trunk,mat.leaf[2],px,y/2,pz,.025,y,.025);
      const fleck=mesh(scene,ball,mat.flower[(i+j)%3],px,y,pz,.102,.057,.102);
      fleck.castShadow=false;
    }
  });
  world.stones.forEach(([x,z],i)=>{
    const tall=i<4?.39:.19;
    const stone=mesh(scene,chip,mat.boulder,x,tall*.78,z,.29,tall,.22);
    stone.rotation.y=i;
  });
  for(const [x,z] of world.signs){
    const sign=new T.Group();sign.position.set(x,0,z);sign.rotation.y=-.11;scene.add(sign);
    mesh(sign,block,mat.bark,0,.40,0,.10,.76,.11);
    const plank=mesh(sign,block,mat.hat,0,.75,0,.60,.26,.10);plank.rotation.z=.05;
    mesh(sign,chip,mat.silver,.04,.76,.071,.13,.085,.021);
  }
}
export function createView(host,world){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFShadowMap;
  renderer.outputColorSpace=T.SRGBColorSpace;
  host.append(renderer.domElement);
  renderer.domElement.setAttribute("aria-label","3D Woodland clearing");
  const scene=new T.Scene();scene.background=new T.Color(0x9ed2b0);
  scene.add(new T.HemisphereLight(0xfff1cb,0x5d816c,2.08));
  const sun=new T.DirectionalLight(0xffead4,2.05);sun.position.set(-6,12,5);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-13,right:13,top:12,bottom:-12,near:1,far:35});
  sun.shadow.bias=-.0003;sun.shadow.normalBias=.022;
  scene.add(sun,sun.target);
  const width=world.bounds.maxX-world.bounds.minX+1.6;
  const depth=world.bounds.maxZ-world.bounds.minZ+1.6;
  slab(scene,width,depth,1.1,-.18,.77,mat.earth);
  slab(scene,width+.05,depth+.03,1.1,0,.24,mat.grass);
  const ground=mesh(scene,new T.PlaneGeometry(100,100),pigment(0x9ac6a9),0,-1.04,0);
  ground.rotation.x=-Math.PI/2;ground.castShadow=false;
  const hero=makeHero(scene),loaded=new Map();
  const cam=new T.OrthographicCamera(-9,9,6,-6,.1,100);
  const focus={x:0,z:0};
  let phase=0,armed=false;
  function resize(){
    const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight),aspect=w/h;
    const {halfWidth,halfHeight}=framing(aspect);
    Object.assign(cam,{left:-halfWidth,right:halfWidth,top:halfHeight,bottom:-halfHeight});
    cam.updateProjectionMatrix();renderer.setSize(w,h,false);
  }
  new ResizeObserver(resize).observe(host);resize();
  function addSection(section){
    const group=new T.Group();
    makeTrail(group,section);makeForest(group,section.trees);dress(group,section);
    const ore=section.ores.map(node=>({node,...makeOre(group,node)}));
    scene.add(group);loaded.set(section.i,{group,ore});
  }
  function removeSection(i){
    const entry=loaded.get(i);if(!entry)return;
    scene.remove(entry.group);
    entry.group.traverse(m=>{
      if(m.userData.ownedGeometry)m.geometry.dispose();
      if(m.isInstancedMesh)m.dispose();
    });
    loaded.delete(i);
  }
  return {
    changeSections({added,removed}){
      removed.forEach(s=>removeSection(s.i));added.forEach(addSection);
    },
    reset(){armed=false;for(const i of loaded.keys())removeSection(i);},
    draw(run,dt,near){
    phase+=dt;
    follow(focus,run,dt,!armed);armed=true;
    sun.target.position.set(focus.x,0,focus.z);
    sun.position.set(focus.x-6,12,focus.z+5);
    cam.position.set(focus.x,14,focus.z+13);
    cam.lookAt(focus.x,0,focus.z);
    hero.dressHero(run.rules);
    hero.g.position.set(run.x,0,run.z);hero.g.rotation.y=run.heading;
    const stride=run.walking?Math.sin(phase*14)*.09:0;
    hero.legs[0].position.z=.05+stride;hero.legs[1].position.z=.05-stride;
    hero.arm.rotation.x=run.swing>0?-.98*Math.sin(Math.PI*run.swing/SWING_TIME):stride;
    for(const {ore} of loaded.values())for(const item of ore){
      const left=remainingAt(run,item.node);
      item.veins.forEach((m,i)=>{m.visible=i<left;});
      item.sparkle.visible=left>0;item.sparkle.rotation.y=phase*2.1;
      item.sparkle.position.y=1.62+Math.sin(phase*3.8)*.12;
      item.sparkle.scale.setScalar((near?.id===item.node.id ? .23 : .16)*(1+.24*Math.sin(phase*5)));
    }
    renderer.render(scene,cam);
  }};
}
