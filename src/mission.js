import {DEFAULT_SEED,trailX} from "./world.js";

export const LANTERN_SEED=DEFAULT_SEED;
export const REPAIR_SILVER=4;
export const LANTERN_TITLE="Light the Lost Lantern";
export const CLASSIC_TITLE="The Silver Hunt";
const range=1.98;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

export function adventureChoice(mission,clue){
  return Object.freeze({id:mission==="lantern"?"lantern":"classic",clue:clue==="tracks"?"tracks":"sign"});
}

// Authored beats on a fixed seed. Only use the known-good map in this playtest.
export function lanternMission(plan,choice){
  if(choice.id!=="lantern")return null;
  const stash=plan.ores[1].find(o=>o.hidden),center=trailX(plan,1,stash.z);
  const side=Math.sign(stash.x-center);
  const lens={x:stash.approachX-side*.05,z:stash.z};
  const fork={x:center+side*1.25,z:lens.z,side};
  const nest={x:-6.2,z:4.8}; // Fern Switchbacks; a clear spot beyond the lens.
  const beaconZ=-19.2;
  return {lens,fork,nest,beacon:{x:trailX(plan,2,beaconZ),z:beaconZ},clue:choice.clue};
}

export function storySection(section,mission,critters){
  if(!mission||section.i===0)return section;
  // Move the first goose, never add an extra animal or ignore a count of zero.
  const enemies=section.enemies.filter(e=>e.kind!=="goose"||e.slot!==0);
  if(section.i===1&&critters.goose>0)enemies.push({id:"1:goose:lens",kind:"goose",slot:0,...mission.nest,nesting:true});
  return {...section,enemies};
}

export function nearbyStory(run,mission){
  if(!mission||run.lanternLit)return null;
  if(!run.lensFound&&distance(run,mission.lens)<=range)return "lens";
  if(distance(run,mission.beacon)<=range+.45)return "beacon";
  return null;
}
export function useStory(run,mission){
  const target=nearbyStory(run,mission);
  if(target==="lens"){run.lensFound=true;return "lens";}
  if(target==="beacon"){
    if(!run.lensFound||run.silver<REPAIR_SILVER)return "needs-parts";
    run.lanternLit=true;return "lit";
  }
  return null;
}

export function lanternDirection(run,mission){
  if(run.lanternLit)return "The beacon is lit. You brought the trail back to life!";
  if(run.z>=7)return "Start by following the trail into Midwood.";
  if(!run.lensFound){
    if(run.z<0)return "The lens is back in Midwood. Look where the clue leads into the grove.";
    return mission.clue==="tracks"?"Follow the little tracks off the trail in Midwood.":"Look for the broken lantern post in Midwood. Its arrow points toward the grove.";
  }
  if(run.silver<REPAIR_SILVER)return "The lens is safe. Mine "+(REPAIR_SILVER-run.silver)+" more silver to repair the beacon.";
  return "You have both parts! Follow the trail to the beacon at the far end of Silver Ridge.";
}
