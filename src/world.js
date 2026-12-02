import {critterCounts} from "./rules.js";
export const WORLD_BOUNDS=Object.freeze({minX:-28,maxX:28,minZ:-21,maxZ:21});
export const SECTION_SIZE=14;
export const SECTION_COUNT=3;
export const LOOK_AHEAD=10.75;
export const MINING_GOAL=10;
export const DEFAULT_SEED=10429;
export const LABELS=["Trailhead","Midwood","Silver Ridge"];
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const ease=t=>t*t*(3-2*t);

// A fresh stream per (seed, section) means exploration order cannot change a section.
function random(seed,salt){
  let state=(seed^Math.imul(salt+1,0x9e3779b1))>>>0;
  return ()=>{
    state=(state+0x6D2B79F5)>>>0;
    let n=Math.imul(state^(state>>>15),state|1);
    n^=n+Math.imul(n^(n>>>7),n|61);
    return ((n^(n>>>14))>>>0)/4294967296;
  };
}
export function makePlan(seed=DEFAULT_SEED,critters=undefined){
  const rng=random(seed,111);
  const anchors=[-11, ...Array.from({length:3},(_,i)=>Math.round(-8+5*i+8*rng())||0)];
  return {seed:seed>>>0,bounds:WORLD_BOUNDS,anchors,critters:critterCounts(critters),
    spawn:{x:trailX({anchors},0,18.6),z:18.6},
    // Four set-aside nodes: 2 + 2 + 3 + 3. No generation order can spend them twice.
    budgets:[[],[2,2],[3,3]],goal:MINING_GOAL};
}
function sectionTop(i){return WORLD_BOUNDS.maxZ-i*SECTION_SIZE;}
export function sectionAt(z){
  return clamp(Math.floor((WORLD_BOUNDS.maxZ-z)/SECTION_SIZE),0,SECTION_COUNT-1);
}
export function districtAt(z){return LABELS[sectionAt(z)];}
export function trailX(plan,i,z){
  const t=clamp((sectionTop(i)-z)/SECTION_SIZE,0,1);
  return plan.anchors[i]+(plan.anchors[i+1]-plan.anchors[i])*ease(t);
}
export function sectionsNear(z){
  return LABELS.flatMap((_,i)=>{
    const top=sectionTop(i),bottom=top-SECTION_SIZE;
    return z+LOOK_AHEAD>=bottom&&z-LOOK_AHEAD<=top?[i]:[];
  });
}
// [section, z, distance to the side of the trail]. All homes are reserved,
// even when empty, so tuning a critter count cannot move trees or silver.
const CRITTER_HOMES={
  chicken:[[1,3.65,2.7],[1,5.75,-6.7],[2,-8.2,-7.5]],
  pig:[[1,-4.65,-2.7],[1,1.3,8.9],[2,-19.1,-8.1]],
  bear:[[2,-13.15,-2.7],[2,-11.9,-8.9],[2,-19.0,8.7]],
  goose:[[2,-9.6,5.7],[1,5.4,7.2],[1,-5.6,8.4]],
  raccoon:[[2,-17.5,5.7],[1,-.7,-8.6],[2,-15.7,-7.7]]
};
export function generateSection(plan,i){
  if(!Number.isInteger(i)||i<0||i>=SECTION_COUNT)throw new RangeError("Invalid Woodland section");
  const rng=random(plan.seed,i),top=sectionTop(i),bottom=top-SECTION_SIZE;
  const path=Array.from({length:33},(_,j)=>{
    const z=top-j*SECTION_SIZE/32;
    return [trailX(plan,i,z),z];
  });
  const ores=plan.budgets[i].map((amount,j)=>{
    const z=top-(j?10.15:4.35);
    const side=(j+i)%2===0?1:-1;
    return {id:i+":"+j,x:trailX(plan,i,z)+2.05*side,z,amount,radius:.81};
  });

  const homes=Object.entries(CRITTER_HOMES).flatMap(([kind,slots])=>
    slots.flatMap(([section,z,offset],slot)=>section===i?
      [{id:i+':'+kind+':'+slot,kind,z,x:trailX(plan,i,z)+offset,slot}]:[]));
  const enemies=homes.filter(home=>home.slot<plan.critters[home.kind]);
  const keepClear=[...ores,...homes];
  const trees=[],flowers=[],stones=[], signs=[];
  for(let row=0;row<4;row++){
    for(let col=0;col<14;col++){
      const x=-26+col*4+(rng()-.5)*2.8,z=top-1.7-row*3.5+(rng()-.5)*1.75;
      const scale=.75+.5*rng();
      const offset=Math.abs(x-trailX(plan,i,z));
      if(offset<3.55||rng()<.25||keepClear.some(o=>Math.hypot(o.x-x,o.z-z)<2.85))continue;
      trees.push({x,z,scale,radius:.63*scale});
    }
  }
  for(let j=0;j<4;j++){
    const z=top-2-j*3.05;
    const side=j%2?1:-1;
    flowers.push([trailX(plan,i,z)+side*(1.55+rng()*1.1),z]);
  }
  if(i>0)for(const o of ores) stones.push([o.x-1.1,o.z+.5],[o.x+.97,o.z-.39]);
  signs.push([trailX(plan,i,top-1.3)-1.22,top-1.3]);
  return {i,top,bottom,path,trees,ores,flowers,stones,signs,enemies};
}
export function createStreamer(plan){
  let active=new Map();
  return { update(z){
    const retain=sectionsNear(z),added=[],removed=[];
    for(const [i,section] of active){
      if(!retain.includes(i)){removed.push(section);active.delete(i);}
    }
    for(const i of retain)if(!active.has(i)){
      const section=generateSection(plan,i);active.set(i,section);added.push(section);
    }
    return {added,removed,sections:[...active.values()].sort((a,b)=>a.i-b.i)};
  }};
}
