import {DEFAULT_SEED, generateSection, sectionAt, trailX} from "./world.js";

export const MAP_THIEF_TITLE="The Map Thief";
export const MAP_THIEF_SEED=DEFAULT_SEED;
export const MAP_THIEF_REWARD=3;
export const MAP_THIEF_REACH=1.65;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const beats=[
  {landmark:"shell",icon:"🐚",picture:"Find the flipped shell near the boardwalk.",riddle:"I once had a home inside me. Now I’m upside down in the sand."},
  {landmark:"rope",icon:"🪢",picture:"Look for a map scrap on the rope in Palm Cove.",riddle:"I tie things together, but I’m only holding a scrap of paper."},
  {landmark:"crab",icon:"🦀",picture:"Follow Captain Clack’s sideways tracks.",riddle:"My toes point one way, but I walk another. Follow my marks in the sand."},
];
const homeClue={landmark:"log",icon:"❌",picture:"The X is at the driftwood log near the start.",riddle:"The sea carried me here, but I haven’t walked a step. Dig where your adventure began."};

export function mapThiefMission(plan,choice){
  if(choice.id!=="map-thief"||plan.terrain!=="beach")return null;
  const clearSpot=(z,side)=>{
    const i=sectionAt(z),center=trailX(plan,i,z),section=generateSection(plan,i);
    const blockers=[...section.trees,...section.ores];
    const clear=(x,radius)=>x>plan.bounds.minX+radius&&x<plan.bounds.maxX-radius&&blockers.every(b=>distance({x,z},b)>b.radius+radius);
    const dx=[2.1,-2.1,1.6,-1.6,1,-1,0].map(d=>d*side)
      .find(d=>[0,.25,.5,.75,1].every(f=>clear(center+d*f,.55)))??0;
    return {x:center+dx,z};
  };
  const pieces=[clearSpot(13.25,1),clearSpot(1.65,-1),clearSpot(-6.05,1)];
  const tracks=Array.from({length:12},(_,i)=>{
    const f=(i+1)/12,z=pieces[1].z+(pieces[2].z-pieces[1].z)*f;
    const center=trailX(plan,sectionAt(z),z);
    return {x:center+(pieces[2].x-trailX(plan,sectionAt(z),pieces[2].z))*f+(i%2?.23:-.23),z};
  });
  return {pieces,tracks,treasure:clearSpot(17.2,-1),spawn:{...plan.spawn},clue:choice.clue};
}

export function startMapThief(mission){
  return mission?{pieces:0,complete:false}:null;
}
export function mapThiefClue(progress){
  return beats[progress.pieces]??homeClue;
}
export function nearbyMapThief(progress,mission,hero){
  if(!progress||progress.complete)return false;
  return distance(hero,mission.pieces[progress.pieces]??mission.treasure)<=MAP_THIEF_REACH;
}
export function useMapThief(progress,mission,hero){
  if(!nearbyMapThief(progress,mission,hero))return null;
  if(progress.pieces<3){
    progress.pieces++;
    return progress.pieces===3?"map-ready":"piece";
  }
  progress.complete=true;
  return "treasure";
}
