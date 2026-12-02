import {terrainProfile,terrainTheme} from "./terrain.js";
import {critterCounts,CRITTER_KINDS,CRITTER_MAX,silverYield} from "./rules.js";
export const WORLD_BOUNDS=Object.freeze({minX:-28,maxX:28,minZ:-21,maxZ:21});
export const SECTION_SIZE=14;
export const SECTION_COUNT=3;
export const LOOK_AHEAD=10.75;
export const MINING_GOAL=10;
export const DEFAULT_SEED=10429;
export const LANTERN_NEST=Object.freeze({x:-6.2,z:4.8});
export const LABELS=["Trailhead","Midwood","Silver Ridge"];
// Shapes and palettes change together. The seed varies each shape a little.
const LAYOUTS=[
  {name:"Mossy Bend",anchors:[9,-12,-15,-4],bends:[-1,-3,-1],ground:0x84bd59,leaf:[0x3b9863,0x65bf70,0x277756],patch:0xa6ce69,skip:.18},
  {name:"Fern Switchbacks",anchors:[-13,10,-11,12],bends:[0,1,-1],ground:0x8fca52,leaf:[0x4da759,0x78c756,0x378957],patch:0xb5d66d,skip:.28},
  {name:"Amber Crossing",anchors:[-11,12,15,1],bends:[1,3,2],ground:0x9cc361,leaf:[0xbd853d,0xdbac47,0x568e43],patch:0xcfce73,skip:.31},
  {name:"Clover Hollow",anchors:[0,-9,12,-2],bends:[-4,2,3],ground:0x80b876,leaf:[0x429f76,0x85c55c,0x336e62],patch:0xaad98b,skip:.22}
];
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
const layoutIndex=seed=>(seed>>>0)%LAYOUTS.length;
export function nextMapSeed(previous,candidate){
  const seed=candidate>>>0;
  // A reroll always changes the route family, no matter how unlucky the draw.
  return layoutIndex(seed)===layoutIndex(previous)?(seed+1)>>>0:seed;
}
export function makePlan(seed=DEFAULT_SEED,critters=undefined,silverPerSwing=1,terrain="woodland"){
  terrain=terrainTheme(terrain);
  const profile=terrainProfile(terrain),index=layoutIndex(seed),rng=random(seed,111);
  let layout=LAYOUTS[index];
  if(profile.routes){
    const [name,anchors,bends]=profile.routes[index];
    layout={name,anchors,bends,ground:profile.ground,leaf:profile.leaf,patch:profile.patch,skip:profile.skip};
  }
  const bounds=profile.maxX?{...WORLD_BOUNDS,maxX:profile.maxX}:WORLD_BOUNDS;
  const anchors=layout.anchors.map(x=>x+Math.round((rng()-.5)*4));
  const plan={seed:seed>>>0,bounds,terrain,layout,anchors,critters:critterCounts(critters),goal:MINING_GOAL};
  plan.spawn={x:trailX(plan,0,18.6),z:18.6};
  plan.routes=LABELS.map((_,i)=>Array.from({length:33},(_,j)=>{
    const z=sectionTop(i)-j*SECTION_SIZE/32;
    return [trailX(plan,i,z),z];
  }));
  plan.glades=LABELS.map((_,i)=>{
    const z=sectionTop(i)-(3.1+rng()*7.7),side=rng()<.5?-1:1;
    const x=trailX(plan,i,z)+side*(2.5+rng()*2.2);
    return {x:terrain==="beach"?Math.min(x,bounds.maxX-4.2):x,z,rx:3.1+rng()*2.1,rz:2.1+rng()*1.6};
  });
  // Reserve locations, including for disabled critters, before placing trees or ore.
  plan.homes=LABELS.map((_,i)=>Object.entries(CRITTER_HOMES).flatMap(([kind,slots])=>
    slots.flatMap(([section,z,offset],slot)=>section===i?
      [{id:i+':'+kind+':'+slot,kind,z,x:clamp(trailX(plan,i,z)+offset,bounds.minX+2,bounds.maxX-2),slot}]:[])));
  plan.ores=[[],...[1,2].map(i=>{
    // A rich ridge boulder makes the higher settings meaningful without changing the map.
    const amount=i===2?Math.max(i+1,silverYield(silverPerSwing)):i+1;
    const visible=oreSite(plan,i,0,amount,false);
    return [visible,oreSite(plan,i,1,i+1,true,visible)];
  })];
  return plan;
}
function sectionTop(i){return WORLD_BOUNDS.maxZ-i*SECTION_SIZE;}
export function sectionAt(z){
  return clamp(Math.floor((WORLD_BOUNDS.maxZ-z)/SECTION_SIZE),0,SECTION_COUNT-1);
}
export function districtAt(z,terrain){return terrainProfile(terrain).districts[sectionAt(z)];}
const insideLand=(plan,x,margin)=>x>=plan.bounds.minX+margin&&x<=plan.bounds.maxX-margin;
export function trailX(plan,i,z){
  const t=clamp((sectionTop(i)-z)/SECTION_SIZE,0,1);
  // Both the smooth step and the bend reach a flat tangent at the seam.
  const bulge=16*t*t*(1-t)*(1-t);
  return plan.anchors[i]+(plan.anchors[i+1]-plan.anchors[i])*ease(t)+plan.layout.bends[i]*bulge;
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
function distanceToSegment(x,z,ax,az,bx,bz){
  const dx=bx-ax,dz=bz-az;
  const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1);
  return Math.hypot(x-ax-t*dx,z-az-t*dz);
}
function nearTrail(plan,x,z,radius){
  return plan.routes.some(path=>path.some(([ax,az],j)=>
    j>0&&distanceToSegment(x,z,ax,az,...path[j-1])<radius));
}
function insideGlade(g,x,z,pad=0){
  return ((x-g.x)/(g.rx+pad))**2+((z-g.z)/(g.rz+pad))**2<1;
}
function groveAt(plan,i,ore,other,angle){
  const trees=[],top=sectionTop(i),bottom=top-SECTION_SIZE,homes=plan.homes.flat();
  const trails=[ore,other].map(o=>[trailX(plan,i,o.z),o.z,o.approachX,o.z]);
  for(const radius of [3.2,4.1,5]){
    for(let j=0;j<16;j++){
      const a=2*Math.PI*j/16+angle,x=ore.x+Math.cos(a)*radius,z=ore.z+Math.sin(a)*radius;
      if(!insideLand(plan,x,1.2)||z<bottom+.9||z>top-.9||nearTrail(plan,x,z,2.1))continue;
      if(plan.glades.some(g=>insideGlade(g,x,z,1)))continue;
      if(trails.some(t=>distanceToSegment(x,z,...t)<1.55))continue;
      if([other,...homes,...trees].some(o=>Math.hypot(x-o.x,z-o.z)<2.4))continue;
      const scale=1.05+j%3*.08;
      trees.push({x,z,scale,radius:.63*scale});
      if(trees.length===3)return trees;
    }
  }
  return trees;
}
function oreSite(plan,i,j,amount,hidden,visible){
  const radius=.81, top=sectionTop(i),rng=random(plan.seed,80+2*i+j);
  // Stashes can be early OR late in either district, rather than always the second stop.
  const hiddenFirst=(plan.seed+i)%2===0;
  const early=hidden===hiddenFirst;
  const min=early?2.05:8.2,max=early?5.8:11.75;
  const side=rng()<.5?-1:1;
  const offsets=hidden?[8,9.5,11,12]:[2.7,3.25,3.85,4.5,5.2];
  for(const depth of [min+rng()*(max-min),(min+max)/2,min,min+.8,max-.8,max]){
    const z=top-depth,center=trailX(plan,i,z);
    for(const direction of [side,-side]){
      for(const offset of offsets){
        const x=center+direction*offset;
        if(!insideLand(plan,x,2.5)||nearTrail(plan,x,z,hidden?5.2:1.55))continue;
        if(hidden&&plan.glades.some(g=>insideGlade(g,x,z,.75)))continue;
        if(plan.homes.flat().some(o=>Math.hypot(o.x-x,o.z-z)<1.65))continue;
        const ore={id:i+":"+j,x,z,amount,radius,hidden,approachX:x-direction*1.5};
        if(hidden){
          ore.grove=groveAt(plan,i,ore,visible,rng()*2*Math.PI);
          if(ore.grove.length<2)continue;
        }
        return ore;
      }
    }
  }
  throw new Error("No valid silver site in section "+i);
}
// Bonus homes fit into the landscape after trees and ore are placed. Lay out
// every bonus slot in a fixed order, then apply counts, so other homes never move.
function bonusHomes(plan,i,trees){
  if(i===0||CRITTER_KINDS.every(kind=>plan.critters[kind]<=CRITTER_HOMES[kind].length))return [];
  const rng=random(plan.seed,150+i),top=sectionTop(i),candidates=[];
  for(let row=0;row<5;row++){
    for(let col=0;col<25;col++){
      candidates.push({x:-25.2+col*2.1,z:top-2-row*2.4});
    }
  }
  for(let j=candidates.length-1;j>0;j--){
    const k=Math.floor(rng()*(j+1));
    [candidates[j],candidates[k]]=[candidates[k],candidates[j]];
  }
  const ore=plan.ores[i],reserved=[...plan.homes.flat(),LANTERN_NEST];
  const open=candidates.filter(({x,z})=>
    insideLand(plan,x,1.7)&&!nearTrail(plan,x,z,3.35)&&
    reserved.every(home=>Math.hypot(x-home.x,z-home.z)>=2.25)&&
    trees.every(tree=>Math.hypot(x-tree.x,z-tree.z)>tree.radius+.58)&&
    ore.every(o=>Math.hypot(x-o.x,z-o.z)>o.radius+.8&&
      distanceToSegment(x,z,trailX(plan,i,o.z),o.z,o.approachX,o.z)>1.65));
  const homes=[];
  for(const [kindIndex,kind] of CRITTER_KINDS.entries()){
    for(let slot=CRITTER_HOMES[kind].length;slot<CRITTER_MAX;slot++){
      if(1+(slot+kindIndex)%2!==i)continue;
      const site=open[homes.length];
      if(!site)throw new Error("No valid bonus critter home in section "+i);
      homes.push({...site,id:i+':'+kind+':'+slot,kind,slot});
    }
  }
  return homes;
}
export function generateSection(plan,i){
  if(!Number.isInteger(i)||i<0||i>=SECTION_COUNT)throw new RangeError("Invalid terrain section");
  const rng=random(plan.seed,i),top=sectionTop(i),bottom=top-SECTION_SIZE;
  const path=plan.routes[i],ores=plan.ores[i],homes=plan.homes[i],glade=plan.glades[i];
  const keepClear=[...plan.ores.flat(),...plan.homes.flat()];
  const trees=ores.flatMap(o=>o.grove??[]),grove=trees.slice(),flowers=[],stones=[],signs=[];
  function canPlant(x,z){
    return !plan.glades.some(g=>insideGlade(g,x,z,1))&&
      !ores.some(o=>distanceToSegment(x,z,trailX(plan,i,o.z),o.z,o.approachX,o.z)<1.55)&&
      !nearTrail(plan,x,z,2.1)&&keepClear.every(o=>Math.hypot(o.x-x,o.z-z)>=2.4);
  }
  for(let row=0;row<4;row++){
    for(let col=0;col<14;col++){
      const x=-26+col*4+(rng()-.5)*2.8,z=top-1.7-row*3.5+(rng()-.5)*1.75;
      const scale=.69+.72*rng(),omit=rng()<plan.layout.skip;
      if(omit||(plan.terrain==="beach"&&!insideLand(plan,x,1.08))||!canPlant(x,z)||grove.some(t=>Math.hypot(t.x-x,t.z-z)<1.9))continue;
      trees.push({x,z,scale,radius:.63*scale});
    }
  }
  for(let j=0;j<4;j++){
    const z=top-2-j*3.05,side=j%2?1:-1;
    flowers.push([trailX(plan,i,z)+side*(1.55+rng()*1.1),z]);
  }
  for(let j=0;j<9;j++){
    const a=2*Math.PI*j/9+rng()*.28,r=.6+rng()*.32;
    flowers.push([glade.x+Math.cos(a)*glade.rx*r,glade.z+Math.sin(a)*glade.rz*r]);
  }
  for(const o of ores)stones.push([o.x-1.1,o.z+.5],[o.x+.97,o.z-.39]);
  signs.push([trailX(plan,i,top-1.3)-1.22,top-1.3]);
  const enemies=[...homes,...bonusHomes(plan,i,trees)].filter(home=>home.slot<plan.critters[home.kind]);
  return {i,top,bottom,path,trees,ores,flowers,stones,signs,enemies,glade};
}
export function createStreamer(plan,build=generateSection){
  let active=new Map();
  return { update(z){
    const retain=sectionsNear(z),added=[],removed=[];
    for(const [i,section] of active){
      if(!retain.includes(i)){removed.push(section);active.delete(i);}
    }
    for(const i of retain)if(!active.has(i)){
      const section=build(plan,i);active.set(i,section);added.push(section);
    }
    return {added,removed,sections:[...active.values()].sort((a,b)=>a.i-b.i)};
  }};
}
