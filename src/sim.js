import {makePlan} from "./world.js";
import {adventureRules} from "./rules.js";
import {ANIMALS,HEARTS,SWORD_REACH,nearbyAnimal,updateAnimals} from "./animals.js";

export const STEP=1/120;
export const SPEED=4.2;
export const HERO_RADIUS=.32;
export const MINE_REACH=1.82;
export const SWING_TIME=.28;
export const HEART_DROP_DELAY=.45;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

export function startRun(plan=makePlan(),rules=undefined){
  return {x:plan.spawn.x,z:plan.spawn.z,heading:Math.PI,walking:false,
    rules:adventureRules(rules),tool:"pickaxe",hearts:HEARTS,guard:0,animals:new Map(),heartDrops:new Map(),healed:0,silver:0,oreLeft:new Map(),swing:0,result:"start",resultName:"",effect:null,lensFound:false,lanternLit:false};
}
export function remainingAt(run,node){return run.oreLeft.get(node.id)??node.amount;}
export function nearestOre(run,ores){
  let best=null,bestDistance=MINE_REACH+Number.EPSILON;
  for(const node of ores){
    const d=distance(run,node);
    if(d<bestDistance){best=node;bestDistance=d;}
  }
  return best;
}
function moveLeg(run,axis,amount,plan,blockers){
  const key=axis.toUpperCase();
  const next=clamp(run[axis]+amount,plan.bounds["min"+key]+HERO_RADIUS,plan.bounds["max"+key]-HERO_RADIUS);
  const point={x:run.x,z:run.z,[axis]:next};
  if(!blockers.some(o=>distance(point,o)<o.radius+HERO_RADIUS))run[axis]=next;
}
export function step(run,input,dt,plan,blockers,ores,animals=[],peaceful=false){
  const {x=0,z=0,use=false}=input;
  run.effect=null;
  run.healed=0;
  const len=Math.hypot(x,z),beforeX=run.x,beforeZ=run.z;
  if(len>0){
    const scale=SPEED*dt/Math.max(1,len);
    moveLeg(run,"x",x*scale,plan,blockers);
    moveLeg(run,"z",z*scale,plan,blockers);
    run.heading=Math.atan2(x,z);
  }
  run.walking=run.x!==beforeX||run.z!==beforeZ;
  run.swing=Math.max(0,run.swing-dt);
  if(use&&run.swing===0 && run.tool==="sword"){
    const animal=nearbyAnimal(run,animals,SWORD_REACH);
    run.swing=SWING_TIME;
    if(!animal)run.result="swordMiss";
    else {
      run.heading=Math.atan2(animal.x-run.x,animal.z-run.z);
      run.guard=Math.max(run.guard,.36);
      animal.hp--;animal.flash=.26;
      run.result=animal.hp?"shooHit":"shooed";run.effect=run.result;
      const spec=ANIMALS[animal.kind];
      run.resultName=spec.name;
      if(!animal.hp)run.heartDrops.set(animal.id,{x:animal.x,z:animal.z,value:spec.heart,delay:HEART_DROP_DELAY});
    }
  }else if(use&&run.swing===0){
    const node=nearestOre(run,ores);
    if(!node)run.result="far";
    else if(!remainingAt(run,node))run.result="empty";
    else {
      const available=remainingAt(run,node);
      const gained=Math.min(available,run.rules.silverPerSwing);
      const left=available-gained;
      run.oreLeft.set(node.id,left);
      run.swing=SWING_TIME;
      run.silver+=gained;run.effect="mine";
      run.heading=Math.atan2(node.x-run.x,node.z-run.z);
      run.result=run.silver>=plan.goal?"done":left?"hit":"depleted";
    }
  }
  updateAnimals(run,animals,dt,blockers,plan.spawn,plan.bounds,peaceful);
  for(const [id,drop] of run.heartDrops){
    drop.delay=Math.max(0,drop.delay-dt);
    if(drop.delay>0||run.hearts>=HEARTS||distance(run,drop)>.77)continue;
    const gained=Math.min(drop.value,HEARTS-run.hearts);
    run.hearts+=gained;
    run.healed+=gained;
    run.heartDrops.delete(id);
    run.result="healed";
  }
  return run;
}
