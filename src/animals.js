export const ANIMALS=Object.freeze({
  chicken:Object.freeze({name:'Angry Chicken',hp:1,heart:.5,speed:2.9,notice:4.6,radius:.28}),
  pig:Object.freeze({name:'Grumpy Pig',hp:2,heart:1,speed:2.2,notice:4.3,radius:.40}),
  bear:Object.freeze({name:'Hungry Bear',hp:3,heart:1,speed:1.75,notice:5.2,radius:.57}),
  goose:Object.freeze({name:'Silly Goose',hp:1,heart:.5,speed:2.5,notice:4.3,radius:.34}),
  raccoon:Object.freeze({name:'Sneaky Raccoon',hp:2,heart:1,speed:2.65,notice:3.9,radius:.37})
});
export const HEARTS=3;
export const SWORD_REACH=2.05;
const LEASH=6.8;
const TRAILHEAD=7;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

export function loadAnimals(run,specs){
  return specs.map(spec=>{
    if(!run.animals.has(spec.id)){
      const {hp}=ANIMALS[spec.kind];
      run.animals.set(spec.id,{...spec,x:spec.x,z:spec.z,homeX:spec.x,homeZ:spec.z,
        hp,heading:Math.PI/2,alert:false,moving:false,flash:0,idleTime:0});
    }
    return run.animals.get(spec.id);
  });
}
export function nearbyAnimal(run,animals,range){
  let target=null, closest=range;
  for(const animal of animals)if(animal.hp>0){
    const d=distance(run,animal);
    if(d<=closest){target=animal;closest=d;}
  }
  return target;
}
function advance(animal,target,speed,dt,blockers,bounds){
  animal.moving=false;
  const dx=target.x-animal.x,dz=target.z-animal.z,d=Math.hypot(dx,dz);
  if(d<.04)return;
  const step=Math.min(d,speed*dt)/d, radius=ANIMALS[animal.kind].radius;
  const blocked=(x,z)=>z>TRAILHEAD-.15||x<bounds.minX+radius||x>bounds.maxX-radius||z<bounds.minZ+radius||z>bounds.maxZ-radius||blockers.some(b=>Math.hypot(b.x-x,b.z-z)<b.radius+radius);
  const beforeX=animal.x,beforeZ=animal.z,x=animal.x+dx*step,z=animal.z+dz*step;
  if(!blocked(x,animal.z))animal.x=x;
  if(!blocked(animal.x,z))animal.z=z;
  animal.moving=beforeX!==animal.x||beforeZ!==animal.z;
  if(animal.moving)animal.heading=Math.atan2(dx,dz);
}
function wander(animal,home,dt){
  if(distance(animal,home)>(animal.nesting?.65:2.05))return home;
  animal.idleTime=(animal.idleTime??0)+dt;
  const offset=Math.abs(home.x*.83+home.z*.69)+(animal.slot??0)*.37;
  const beat=animal.idleTime+offset%4.7;
  if(beat%4.7>2.55)return null; // stop and look around
  const phase=Math.floor(beat/4.7)*2.39996+offset;
  const radius=animal.nesting?.43:1.43;
  return {x:home.x+Math.cos(phase)*radius,z:home.z+Math.sin(phase)*radius};
}
export function updateAnimals(run,animals,dt,blockers,spawn,bounds={minX:-28,maxX:28,minZ:-21,maxZ:21},peaceful=false){
  run.guard=Math.max(0,run.guard-dt);
  for(const animal of animals){
    animal.flash=Math.max(0,animal.flash-dt);
    if(animal.hp<=0)continue;
    const spec=ANIMALS[animal.kind], home={x:animal.homeX,z:animal.homeZ};
    const chasing=!peaceful&&run.z<TRAILHEAD-.25&&distance(run,home)<(animal.nesting?3.0:LEASH)&&
      distance(animal,run)<(animal.nesting?2.75:animal.alert?spec.notice+1:spec.notice);
    animal.alert=chasing;
    const idle=chasing?null:wander(animal,home,dt);
    if(chasing||idle)advance(animal,chasing?run:idle,chasing?spec.speed:distance(animal,home)>(animal.nesting?.65:2.05)?1.6:.78,dt,blockers,bounds);
    else animal.moving=false;

    if(!chasing||run.guard>0||distance(animal,run)>spec.radius+.43)continue;
    run.hearts--;
    run.guard=1.35;
    run.result="bumped";
    run.resultName=spec.name;
    if(run.hearts<=0){
      run.x=spawn.x;run.z=spawn.z;run.heading=Math.PI;
      run.walking=false;run.hearts=HEARTS;run.result="retreated";
      for(const other of animals){other.x=other.homeX;other.z=other.homeZ;other.alert=false;other.moving=false;}
      break;
    }
  }
}
