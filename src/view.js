import {LIGHTHOUSE_ASCENT} from "./mission.js";
import {makeMapThiefView} from "./map-thief-view.js";
import {terrainProfile} from "./terrain.js";
import {WORLD_BOUNDS} from "./world.js";
import * as T from "three";
import {makeLanternView,makeChickView} from "./mission-view.js";
import {framing,follow} from "./camera.js";
import {remainingAt,SWING_TIME,HEART_DROP_DELAY} from "./sim.js";
import {CATALOG,lookColors} from "./wardrobe.js";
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
const gladeShape=new T.CircleGeometry(1,40);
const cone=new T.ConeGeometry(1,1,7);
const frost=pigment(0xe8f4ff), shale=pigment(0x899caf);
const foamLine=new T.MeshBasicMaterial({color:0xb8f0e7,side:T.DoubleSide});
const wetSand=new T.MeshBasicMaterial({color:0xddb077,side:T.DoubleSide});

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
  return m;
}
function makeTrail(scene,world,trailMaterial){
  const vertices=[],indices=[];
  // All section edges share an identical end point and the same fixed ribbon width.
  world.path.forEach(([x,z],i)=>{
    // The width is measured across the trail, so a switchback doesn't pinch.
    const [prevX,prevZ]=world.path[Math.max(0,i-1)], [nextX,nextZ]=world.path[Math.min(world.path.length-1,i+1)];
    const slope=i===0||i===world.path.length-1?0:(nextX-prevX)/(nextZ-prevZ);
    const w=.70*Math.hypot(1,slope);
    vertices.push(x-w,.106,z,x+w,.106,z);
    if(i<world.path.length-1){const j=i*2;indices.push(j,j+1,j+2,j+1,j+3,j+2);}
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  const trail=mesh(scene,geo,trailMaterial,0,0,0);trail.castShadow=false;trail.userData.ownedGeometry=true;
}
function makeForest(scene,trees,leaf,terrain){
  // One batch per geometry and pigment keeps a larger map inexpensive to draw.
  const woodland=[
    { geo:trunk, pigments:[mat.bark], pos:[0,.68,0], size:[.23,1.35,.23] },
    { geo:ball, pigments:leaf, pos:[0,1.65,0], size:[.78,.74,.73] },
    { geo:ball, pigments:leaf, pos:[-.37,1.52,.13], size:[.53,.53,.52], shift:1 },
    { geo:ball, pigments:leaf, pos:[.34,1.52,.12], size:[.51,.51,.49], shift:1 },
    { geo:ball, pigments:[leaf[1]], pos:[.02,2.08,-.08], size:[.62,.54,.60] }
  ];
  const pine=[
    {geo:trunk,pigments:[mat.bark],pos:[0,.46,0],size:[.18,.91,.18]},
    ...[0,1,2].flatMap(i=>{
      const r=.91-.20*i,y=1.1+i*.59,h=1.08-i*.08;
      return [
        {geo:cone,pigments:leaf,pos:[0,y,0],size:[r,h,r]},
        {geo:cone,pigments:[frost],pos:[0,y+.16,0],size:[r*.73,h*.68,r*.73]}
      ];
    })
  ];
  const palm=[
    {geo:trunk,pigments:[mat.bark],pos:[-.05,.77,0],size:[.14,1.56,.14],rotation:[0,0,-.07]},
    {geo:trunk,pigments:[mat.bark],pos:[.13,1.73,0],size:[.11,.69,.11],rotation:[0,0,-.35]},
    ...Array.from({length:6},(_,i)=>{
      const a=i*Math.PI/3;
      return {geo:ball,pigments:leaf,pos:[.25+Math.cos(a)*.48,2.04+Math.sin(i)*.06,Math.sin(a)*.48],
        size:[.73,.075,.195],rotation:[0,-a,-.22],shift:i};
    }),
    {geo:ball,pigments:[mat.bark],pos:[.27,1.97,.13],size:[.15,.12,.13]}
  ];
  const treeParts=terrain==="mountain"?pine:terrain==="beach"?palm:woodland;
  const transform=new T.Object3D();
  for(const part of treeParts){
    for(let i=0;i<part.pigments.length;i++){
      const patch=trees.filter((_,j)=>(j+(part.shift??0))%part.pigments.length===i);
      if(!patch.length)continue;
      const batch=new T.InstancedMesh(part.geo,part.pigments[i],patch.length);
      batch.castShadow=true;batch.receiveShadow=true;
      patch.forEach((t,j)=>{
        transform.position.set(t.x+part.pos[0]*t.scale,part.pos[1]*t.scale,t.z+part.pos[2]*t.scale);
        transform.scale.set(...part.size.map(n=>n*t.scale));
        transform.rotation.set(...(part.rotation??[0,0,0]),"YXZ");
        transform.updateMatrix();
        batch.setMatrixAt(j,transform.matrix);
      });
      scene.add(batch);
    }
  }
}
function makeHero(scene){
  const g=new T.Group();scene.add(g);
  const coat=mat.coat.clone(),hatPigment=mat.hat.clone();
  mesh(g,ball,coat,0,.59,0,.32,.36,.25);
  mesh(g,ball,mat.hat,0,.74,-.22,.22,.21,.12);
  mesh(g,ball,mat.cream,0,.98,0,.252,.255,.235);
  const hats=Object.fromEntries(CATALOG.hat.map(({id:name})=>{
    const h=new T.Group();g.add(h);return [name,h];
  }));
  mesh(hats.explorer,ball,hatPigment,0,1.16,0,.39,.06,.35);
  mesh(hats.explorer,ball,hatPigment,0,1.23,-.015,.26,.16,.24);
  mesh(hats.cap,ball,hatPigment,0,1.2,-.025,.275,.14,.23);
  mesh(hats.cap,ball,hatPigment,0,1.155,.21,.225,.038,.23);
  mesh(hats.beanie,ball,hatPigment,0,1.24,0,.263,.19,.246);
  mesh(hats.beanie,ball,hatPigment,0,1.15,0,.279,.057,.259);
  mesh(hats.beanie,ball,mat.cream,0,1.43,0,.083);
  mesh(hats.bucket,ball,hatPigment,0,1.215,0,.275,.145,.252);
  mesh(hats.bucket,ball,hatPigment,0,1.135,0,.365,.068,.339);
  mesh(hats.bucket,ball,mat.boots,0,1.182,0,.28,.037,.256);
  mesh(hats.crab,ball,hatPigment,0,1.225,0,.335,.16,.27);
  for(const side of [-1,1]){
    mesh(hats.crab,ball,hatPigment,side*.35,1.235,.04,.16,.075,.08).rotation.z=side*.4;
    mesh(hats.crab,ball,mat.cream,side*.115,1.36,.105,.069,.073,.06);
    mesh(hats.crab,ball,mat.boots,side*.115,1.37,.15,.031,.039,.029);
  }
  const vest=new T.Group();g.add(vest);
  const vestTrim=pigment(0xffe3a4);
  mesh(vest,block,vestTrim,0,.59,.251,.034,.30,.025);
  for(const x of [-.12,.12]){
    mesh(vest,block,mat.boots,x,.525,.235,.12,.118,.051);
    mesh(vest,block,vestTrim,x,.572,.266,.114,.028,.021);
  }
  for(const x of [-.085,.085]) mesh(g,ball,mat.boots,x,1,.212,.026,.035,.019);
  const legs=[-.145,.145].map(x=>mesh(g,ball,mat.boots,x,.19,.05,.115,.165,.15));
  const arm=new T.Group();arm.position.set(.3,.77,.02);g.add(arm);
  mesh(arm,ball,mat.cream,.035,-.15,0,.115,.19,.12);
  const pick=new T.Group(),sword=new T.Group();arm.add(pick,sword);
  const handle=mesh(pick,block,mat.bark,.03,-.19,.13,.055,.55,.06);handle.rotation.x=.73;
  const head=mesh(pick,block,mat.boulder,.03,.01,.28,.32,.082,.091);head.rotation.z=.2;
  const foam=pigment(0x60ddeb);
  mesh(sword,block,mat.boots,.034,-.025,.12,.072,.23,.075);
  mesh(sword,block,mat.hat,.034,.10,.17,.29,.075,.105);
  const blade=mesh(sword,ball,foam,.034,.31,.19,.089,.27,.045);
  blade.rotation.x=-.12;
  const leftSleeve=mesh(g,ball,coat,-.31,.63,.07,.105,.18,.112);
  const rightSleeve=mesh(arm,ball,coat,.035,-.052,0,.112,.105,.115);
  let last=null;
  function dressHero(rules){
    if(rules===last)return;
    last=rules;
    const colors=lookColors(rules);
    coat.color.setHex(colors.outfit);hatPigment.color.setHex(colors.hat);
    vest.visible=rules.outfitType==="vest";
    leftSleeve.material=vest.visible?mat.cream:coat;
    rightSleeve.visible=!vest.visible;
    for(const [name,part] of Object.entries(hats))part.visible=name===rules.hat;
  }
  return {g,legs,arm,dressHero,pick,sword};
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
const fur={chicken:pigment(0xfff3dc),pig:pigment(0xe991a9),bear:pigment(0x9e643d),goose:pigment(0xfffaf0),raccoon:pigment(0x9296ad)};
const accent={chicken:pigment(0xf45b5e),pig:pigment(0xc25c7e),bear:pigment(0x583a31),goose:pigment(0xee8951),raccoon:pigment(0x393a52)};
const puffMaterial=pigment(0xfff7db);
function animalModel(scene,kind){
  const root=new T.Group(),body=new T.Group();root.add(body);scene.add(root);
  const base=fur[kind], trim=accent[kind];
  const part=(m,x,y,z,a,b,c)=>mesh(body,ball,m,x,y,z,a,b,c);
  const eye=(x,y,z)=>part(mat.boots,x,y,z,.055,.064,.033);
  const feet=[];
  if(kind==="chicken"){
    part(base,0,.34,0,.32,.30,.37);
    part(base,0,.67,.20,.24,.25,.25);
    part(mat.hat,0,.59,.45,.10,.058,.113);
    part(trim,0,.91,.18,.071,.10,.115);
    part(base,0,.47,-.37,.15,.20,.10);
    eye(-.103,.69,.398);eye(.103,.69,.398);
    for(const x of [-.13,.13])feet.push(part(mat.hat,x,.062,.12,.060,.072,.094));
  }else if(kind==="pig"){
    part(base,0,.38,-.06,.42,.35,.52);
    part(base,0,.55,.28,.35,.30,.33);
    part(trim,0,.45,.54,.23,.166,.14);
    for(const x of [-.21,.21]){
      part(trim,x,.81,.30,.104,.134,.086);
      eye(x*.75,.62,.535);
      part(mat.boots,x*.48,.46,.662,.031,.044,.018);
      for(const z of [-.31,.29])feet.push(part(trim,x,.145,z,.092,.145,.101));
    }
  }else if(kind==="goose"){
    part(base,0,.39,-.08,.40,.35,.54);
    part(base,0,.94,.27,.16,.49,.15);
    part(base,0,1.30,.34,.228,.20,.237);
    part(trim,0,1.235,.57,.125,.065,.16);
    eye(-.102,1.35,.52);eye(.102,1.35,.52);
    for(const x of [-.16,.16])feet.push(part(trim,x,.072,.13,.084,.077,.13));
  }else if(kind==="raccoon"){
    part(base,0,.37,-.09,.36,.34,.46);
    part(mat.cream,0,.57,.30,.32,.255,.26);
    part(trim,0,.60,.508,.31,.095,.103);
    part(trim,0,.47,.59,.075,.061,.039);
    for(const x of [-.22,.22]){
      part(trim,x,.79,.25,.092,.108,.074);
      part(mat.cream,x*.69,.604,.598,.038,.037,.019);
      for(const z of [-.31,.25])feet.push(part(trim,x,.145,z,.089,.14,.106));
    }
    for(let i=0;i<5;i++)part(i%2?base:trim,0,.36+i*.048,-.41-i*.11,.137-i*.013,.124-i*.01,.13);
  }else{
    part(base,0,.63,-.12,.56,.57,.66);
    part(base,0,.97,.33,.44,.39,.42);
    part(mat.cream,0,.84,.679,.268,.170,.197);
    part(trim,0,.91,.842,.125,.079,.057);
    for(const x of [-.31,.31]){
      part(trim,x,1.28,.30,.13,.13,.11);
      eye(x*.64,.99,.68);
      for(const z of [-.40,.24])feet.push(part(trim,x,.19,z,.132,.18,.13));
    }
  }
  const baseZ=feet.map(f=>f.position.z);
  const puff=mesh(root,ball,puffMaterial,0,.36,0,.38);puff.castShadow=false;
  puff.visible=false;
  return {root,body,feet,baseZ,puff};
}
function dress(scene,world,terrain){
  // Decorative flowers and stones don't create hidden blockers.
  world.flowers.forEach(([x,z],i)=>{
    if(terrain!=="woodland"){
      const snow=terrain==="mountain";
      const fleck=mesh(scene,snow?chip:ball,snow?(i%3?frost:shale):mat.flower[(i+1)%3],x,.14,z,
        snow?.22:.14,snow?.16:.055,snow?.20:.095);
      fleck.rotation.y=i;fleck.castShadow=false;
      return;
    }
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
  if(terrain==="mountain"){
    for(const [i,t] of world.trees.entries())if(i%5===0){
      const ridge=mesh(scene,rockShape,shale,t.x,.93,t.z,.72,1.19,.63);
      ridge.rotation.z=.09;
      mesh(scene,rockShape,frost,t.x-.09,1.64,t.z,.51,.60,.46).rotation.z=.09;
    }
  }
  for(const [x,z] of world.signs){
    const sign=new T.Group();sign.position.set(x,0,z);sign.rotation.y=-.11;scene.add(sign);
    mesh(sign,block,mat.bark,0,.40,0,.10,.76,.11);
    const plank=mesh(sign,block,mat.hat,0,.75,0,.60,.26,.10);plank.rotation.z=.05;
    mesh(sign,chip,mat.silver,.04,.76,.071,.13,.085,.021);
  }
}
// Two reusable camera-facing icons. The half heart keeps a visible outline.
function heartMaterial(half){
  const stamp=document.createElement("canvas");stamp.width=stamp.height=96;
  const ctx=stamp.getContext("2d");
  const shape=new Path2D("M48 79C39 73 12 55 12 34C12 16 34 10 48 27C62 10 84 16 84 34C84 55 57 73 48 79Z");
  ctx.shadowColor="#ff8aa4";ctx.shadowBlur=10;
  ctx.fillStyle=half?"#613348":"#ff638c";ctx.fill(shape);
  ctx.shadowBlur=0;
  if(half){
    ctx.save();ctx.clip(shape);ctx.fillStyle="#ff638c";ctx.fillRect(0,0,48,96);ctx.restore();
  }
  ctx.strokeStyle="#ffe7e9";ctx.lineWidth=4;ctx.stroke(shape);
  const texture=new T.CanvasTexture(stamp);texture.colorSpace=T.SRGBColorSpace;
  return new T.SpriteMaterial({map:texture,depthWrite:false,toneMapped:false});
}
// A strip just beyond the walkable slab. Foam moves, not the collision edge.
function coastStrip(parent,edge,width,y,material,phase,extent=45){
  const vertices=[],triangles=[];
  for(let i=0;i<=72;i++){
    const z=-extent+i*extent/36,offset=Math.sin(z*.46+phase)*.19+Math.sin(z*.94-phase)*.08;
    vertices.push(edge+offset,y,z,edge+offset+width,y,z);
    if(i<72){const j=i*2;triangles.push(j,j+1,j+2,j+1,j+3,j+2);}
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(vertices,3));geo.setIndex(triangles);
  const strip=mesh(parent,geo,material,0,0,0);strip.castShadow=false;
  return strip;
}
export function createView(host){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFShadowMap;
  renderer.outputColorSpace=T.SRGBColorSpace;
  host.append(renderer.domElement);
  renderer.domElement.setAttribute("aria-label","3D Woodland clearing");
  const scene=new T.Scene();scene.background=new T.Color(0x9ed2b0);
  const ambient=new T.HemisphereLight(0xfff1cb,0x5d816c,2.08);scene.add(ambient);
  const sun=new T.DirectionalLight(0xffead4,2.05);sun.position.set(-6,12,5);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-13,right:13,top:12,bottom:-12,near:1,far:35});
  sun.shadow.bias=-.0003;sun.shadow.normalBias=.022;
  scene.add(sun,sun.target);
  const width=WORLD_BOUNDS.maxX-WORLD_BOUNDS.minX+1.6;
  const depth=WORLD_BOUNDS.maxZ-WORLD_BOUNDS.minZ+1.6;
  const earth=mat.earth.clone(),land=new T.Group();scene.add(land);
  slab(land,width,depth,1.1,-.18,.77,earth);
  const turf=mat.grass.clone(),trail=mat.trail.clone(),gladeColor=turf.clone();
  const leaf=mat.leaf.map(m=>m.clone());
  slab(land,width+.05,depth+.03,1.1,0,.24,turf);
  const ground=mesh(scene,new T.PlaneGeometry(100,100),pigment(0x9ac6a9),0,-1.04,0);
  ground.rotation.x=-Math.PI/2;ground.castShadow=false;
  const surf=new T.Group();scene.add(surf);
  coastStrip(surf,-1.7,2.18,.096,wetSand,.7,21.6);
  const water=mesh(surf,new T.PlaneGeometry(72,96),new T.MeshBasicMaterial({color:0x3ab4bd}),
    36.68,-.125,0);
  water.rotation.x=-Math.PI/2;water.castShadow=false;
  const waves=[
    coastStrip(surf,.65,.28,.109,foamLine,1),
    coastStrip(surf,1.45,.18,-.11,foamLine,2.6),
    coastStrip(surf,3.35,.11,-.11,foamLine,3.8)
  ];
  const hero=makeHero(scene),loaded=new Map();
  const heartArt={half:heartMaterial(true),full:heartMaterial(false)};
  const cam=new T.OrthographicCamera(-9,9,6,-6,.1,100);
  const focus={x:0,z:0};
  let phase=0,armed=false,storyView=null,terrain="woodland";
  function resize(){
    const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight),aspect=w/h;
    const {halfWidth,halfHeight}=framing(aspect);
    Object.assign(cam,{left:-halfWidth,right:halfWidth,top:halfHeight,bottom:-halfHeight});
    cam.updateProjectionMatrix();renderer.setSize(w,h,false);
  }
  new ResizeObserver(resize).observe(host);resize();
  function addSection(section){
    const group=new T.Group();
    const {x,z,rx,rz}=section.glade;
    const clearing=mesh(group,gladeShape,gladeColor,x,.099,z,rx,rz,1);
    clearing.rotation.x=-Math.PI/2;clearing.castShadow=false;
    makeTrail(group,section,trail);makeForest(group,section.trees,leaf,terrain);dress(group,section,terrain);
    const ore=section.ores.map(node=>({node,...makeOre(group,node)}));
    const beasts=section.enemies.map(spec=>({id:spec.id,...animalModel(group,spec.kind)}));
    scene.add(group);loaded.set(section.i,{group,ore,beasts});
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
  let lighthouse=null;
  return {
    resize,
    changeSections({added,removed}){
      removed.forEach(s=>removeSection(s.i));added.forEach(addSection);
    },
    recenter(){armed=false;},
    reset(plan,mission,hasGoose,rescue,treasure){
      lighthouse=mission?.lighthouse?mission.beacon:null;
      terrain=plan.terrain;
      const profile=terrainProfile(terrain),{layout,bounds}=plan;
      renderer.domElement.setAttribute("aria-label","3D "+profile.name+" terrain");
      scene.background.setHex(profile.sky);
      ambient.color.setHex(terrain==="mountain"?0xcfe5ff:0xfff1cb);
      ambient.groundColor.setHex(terrain==="mountain"?0x6e84a2:0x5d816c);
      sun.color.setHex(terrain==="mountain"?0xe5f3ff:0xffead4);
      ground.material.color.setHex(profile.backdrop);
      earth.color.setHex(profile.earth);
      trail.color.setHex(profile.trail);
      land.position.x=(bounds.maxX+bounds.minX)/2;
      land.scale.x=(bounds.maxX-bounds.minX+1.6)/width;
      surf.position.x=bounds.maxX;
      surf.visible=terrain==="beach";
      storyView?.dispose();storyView=mission?makeLanternView(scene,mission,mesh,hasGoose):rescue?makeChickView(scene,rescue,mesh):treasure?makeMapThiefView(scene,treasure,mesh):null;
      armed=false;for(const i of loaded.keys())removeSection(i);
      turf.color.setHex(layout.ground);gladeColor.color.setHex(layout.patch);
      for(let i=0;i<leaf.length;i++)leaf[i].color.setHex(layout.leaf[i]);
    },
    draw(run,dt,near){
    phase+=dt;
    if(surf.visible)waves.forEach((wave,i)=>{wave.position.x=Math.sin(phase*1.3+i)*.22;});
    const climbing=Boolean(lighthouse&&run.lanternLit);
    const t=climbing?run.lighthouseAscent/LIGHTHOUSE_ASCENT:0;
    const entry=Math.min(1,t*4);
    const heroX=climbing?run.x+(lighthouse.x-run.x)*entry:run.x;
    const heroZ=climbing?run.z+(lighthouse.z+1.02-run.z)*entry:run.z;
    const heroY=climbing?Math.max(0,(t-.25)/.75)*4.64:0;
    follow(focus,climbing?{x:lighthouse.x+Math.min(3.5,cam.right*.52),z:lighthouse.z}:run,dt,!armed);armed=true;
    sun.target.position.set(focus.x,0,focus.z);
    sun.position.set(focus.x-6,12,focus.z+5);
    const lift=climbing?Math.min(1,t)*1.15:0;
    cam.position.set(focus.x,14+lift,focus.z+13);
    cam.lookAt(focus.x,lift,focus.z);
    hero.dressHero(run.treasure?.prizeLook??run.rules);
    hero.pick.visible=!run.rescue&&!run.treasure&&run.tool==="pickaxe";hero.sword.visible=!run.rescue&&!run.treasure&&run.tool==="sword";
    hero.g.position.set(heroX,heroY,heroZ);hero.g.rotation.y=climbing?Math.PI:run.heading;
    if(climbing)hero.pick.visible=false;
    const stride=run.walking||climbing&&t<1?Math.sin(phase*14)*.09:0;
    hero.legs[0].position.z=.05+stride;hero.legs[1].position.z=.05-stride;
    hero.arm.rotation.x=run.swing>0?-.98*Math.sin(Math.PI*run.swing/SWING_TIME):stride;
    for(const {ore} of loaded.values())for(const item of ore){
      const left=remainingAt(run,item.node);
      item.veins.forEach((m,i)=>{m.visible=i<left;});
      item.sparkle.visible=left>0;item.sparkle.rotation.y=phase*2.1;
      item.sparkle.position.y=1.62+Math.sin(phase*3.8)*.12;
      item.sparkle.scale.setScalar((near?.id===item.node.id ? .23 : .16)*(1+.24*Math.sin(phase*5)));
    }
    for(const {beasts} of loaded.values())for(const model of beasts){
      const a=run.animals.get(model.id),drop=run.heartDrops.get(model.id);
      if(drop){
        if(!model.heart){
          model.heart=new T.Sprite(drop.value===.5?heartArt.half:heartArt.full);
          model.root.parent.add(model.heart);
        }
        model.heart.visible=true;
        const rise=1-drop.delay/HEART_DROP_DELAY;
        model.heart.position.set(drop.x,.41+rise*.63+Math.sin(phase*4+drop.x)*.17,drop.z);
        model.heart.scale.setScalar((drop.value===.5?.86:1.08)*Math.min(1,.16+rise*1.7));
      }else if(model.heart)model.heart.visible=false;
      if(!a){model.root.visible=false;continue;}
      model.root.visible=a.hp>0||a.flash>0;
      model.root.position.set(a.x,0,a.z);model.root.rotation.y=a.heading;
      model.body.visible=a.hp>0;
      model.body.position.y=a.moving?Math.abs(Math.sin(phase*(a.alert?15:8)))*(a.alert?.09:.038):0;
      model.feet.forEach((f,j)=>{f.position.z=model.baseZ[j]+(a.moving?Math.sin(phase*(a.alert?16:8)+j*Math.PI)*(a.alert?.065:.043):0);});
      model.puff.visible=a.hp===0&&a.flash>0;
      model.puff.scale.setScalar(.28+(.26-a.flash)*1.4);
    }
    storyView?.draw(run,dt,phase);
    renderer.render(scene,cam);
  }};
}
