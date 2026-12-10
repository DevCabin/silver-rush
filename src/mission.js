import {terrainProfile} from "./terrain.js";
import {DEFAULT_SEED,LANTERN_NEST,trailX,generateSection} from "./world.js";

export const LANTERN_SEED=DEFAULT_SEED;
export const REPAIR_SILVER=4;
export const LIGHTHOUSE_TITLE="The Dark Lighthouse";
export const LIGHTHOUSE_SEED=DEFAULT_SEED;
export const LIGHTHOUSE_ASCENT=1.2;
export const isBeachStory=id=>id==="map-thief"||id==="lighthouse";
export const LANTERN_TITLE="Light the Lost Lantern";
export const CLASSIC_TITLE="The Silver Hunt";
const range=1.98;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

export const DEFAULT_CHICK_COUNT=3;
export const MAX_CHICK_COUNT=10;

export function adventureChoice(mission,clue,chickCount){
  const id=["lantern","chicks","map-thief","lighthouse"].includes(mission)?mission:"classic";
  const choice={id,clue:clue==="tracks"?"tracks":"sign"};
  if(id==="chicks")choice.chickCount=Number.isInteger(chickCount)?Math.min(MAX_CHICK_COUNT,Math.max(1,chickCount)):DEFAULT_CHICK_COUNT;
  return Object.freeze(choice);
}

// Authored beats on a fixed seed. Only use the known-good map in this playtest.
export function lanternMission(plan,choice){
  const lighthouse=choice.id==="lighthouse";
  if(choice.id!=="lantern"&&(!lighthouse||plan.terrain!=="beach"))return null;
  const stash=plan.ores[1].find(o=>o.hidden),center=trailX(plan,1,stash.z);
  const side=Math.sign(stash.x-center);
  const lens={x:stash.approachX-side*.05,z:stash.z};
  const fork={x:center+side*1.25,z:lens.z,side};
  let nest={...LANTERN_NEST};
  if(plan.terrain!=="woodland"){
    const section=generateSection(plan,1);
    const blockers=[...section.trees,...section.ores];
    const spot=[[1.75,1.35],[1.45,-1.65],[-1.5,1.65],[-1.8,-1.3]]
      .map(([x,z])=>({x:lens.x+side*x,z:lens.z+z}))
      .find(p=>p.z>-6.4&&p.z<6.4&&p.x>plan.bounds.minX+1&&p.x<plan.bounds.maxX-1&&
        blockers.every(b=>distance(p,b)>b.radius+.64));
    nest=spot??{x:fork.x,z:fork.z+.7};
  }
  // The Beach's fixed route has a clear spur to the water here.
  const beaconZ=lighthouse?-10.5:-19.2,trail=trailX(plan,2,beaconZ);
  const beacon={x:lighthouse?plan.bounds.maxX-3:trail,z:beaconZ};
  return {lighthouse,lens,fork,nest,beacon,spur:lighthouse?{x:trail,z:beaconZ}:null,
    clue:choice.clue,districts:terrainProfile(plan.terrain).districts};
}

export function storySection(section,mission,critters){
  if(!mission||mission.lighthouse||section.i===0)return section;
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
  if(mission.lighthouse){
    if(run.lanternLit)return "The lighthouse is shining again!";
    if(!run.lensFound)return run.z>=7?"Follow the boardwalk to Palm Cove. The missing lens washed ashore there.":
      "The lens washed up in Palm Cove. "+(mission.clue==="tracks"?"Follow the tracks off the boardwalk.":"Look for the little arrow sign beside the boardwalk.");
    if(run.silver<REPAIR_SILVER)return "Lens found! Mine "+(REPAIR_SILVER-run.silver)+" more silver from the sparkling boulders.";
    return "You have the lens and enough silver. Follow the boardwalk to Silver Point, then turn toward the water at the plank path.";
  }
  if(run.lanternLit)return "The beacon is lit. You brought the trail back to life!";
  const [,middle,far]=mission.districts;
  if(run.z>=7)return "Start by following the trail into "+middle+".";
  if(!run.lensFound){
    if(run.z<0)return "The lens is in "+middle+". Follow the clue off the trail.";
    return mission.clue==="tracks"?"Follow the little tracks off the trail in "+middle+".":"Look for the broken lantern post in "+middle+". Its arrow points toward the lens.";
  }
  if(run.silver<REPAIR_SILVER)return "The lens is safe. Mine "+(REPAIR_SILVER-run.silver)+" more silver to repair the beacon.";
  return "You have both parts! Follow the trail to the beacon at the far end of "+far+".";
}
