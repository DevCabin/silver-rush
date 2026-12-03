import {DEFAULT_SEED,generateSection,trailX} from "./world.js";

export const CHICKS_SEED=DEFAULT_SEED;
export const CHICKS_TITLE="The Runaway Chicks";
const TRAIL_STEP=.16;
const FIND_RADIUS=1.15;
const FOLLOW_SPEED=5.7;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

export function chickMission(plan,choice){
  if(choice.id!=="chicks")return null;
  const sections=[0,1,2].map(i=>generateSection(plan,i));
  const spots=[[0,10,1],[1,1.25,-1],[2,-13,1]];
  const chicks=spots.map(([section,z,side],i)=>{
    const center=trailX(plan,section,z);
    const blockers=[...sections[section].trees,...sections[section].ores];
    // Keep the chick and the approach clear without changing the existing map.
    const clear=(x,radius)=>blockers.every(b=>Math.hypot(b.x-x,b.z-z)>b.radius+radius);
    const offsets=[side*2.35,-side*2.35,side*1.75,-side*1.75,side*1.2,-side*1.2];
    const d=offsets.find(o=>[.25,.5,.75,1].every(f=>clear(center+o*f,.58)))??0;
    return {id:i,x:center+d,z,clue:{x:center,z,side:Math.sign(d)||side}};
  });
  return {chicks,coop:{x:trailX(plan,0,16.2),z:16.2,radius:1.65},clue:choice.clue};
}

export function startRescue(mission,run){
  if(!mission)return null;
  return {chicks:mission.chicks.map(c=>({...c,state:"waiting",heading:Math.PI,moving:false})),
    distance:0,trail:[{x:run.x,z:run.z,at:0}],nextOrder:0,found:0,home:0,complete:false};
}

function track(rescue,hero){
  const last=rescue.trail.at(-1);
  const gap=distance(last,hero);
  if(gap<TRAIL_STEP)return;
  rescue.distance+=gap;
  rescue.trail.push({x:hero.x,z:hero.z,at:rescue.distance});
  if(rescue.trail.length>64)rescue.trail.shift();
}
function breadcrumb(rescue,target){
  const trail=rescue.trail;
  for(let i=trail.length-1;i>0;i--){
    const a=trail[i-1],b=trail[i];
    if(a.at>target)continue;
    const f=Math.min(1,(target-a.at)/(b.at-a.at));
    return {x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f};
  }
  return trail[0];
}
function walk(chick,to,dt){
  const dx=to.x-chick.x,dz=to.z-chick.z,d=Math.hypot(dx,dz);
  chick.moving=d>.055;
  if(!chick.moving)return;
  const t=Math.min(d,FOLLOW_SPEED*dt)/d;
  chick.x+=dx*t;chick.z+=dz*t;chick.heading=Math.atan2(dx,dz);
}

export function updateRescue(rescue,mission,hero,dt){
  if(!rescue||rescue.complete)return null;
  track(rescue,hero);
  let event=null,rank=0;
  const inCoop=distance(hero,mission.coop)<=mission.coop.radius;
  for(const chick of rescue.chicks){
    if(chick.state!=="waiting"||distance(chick,hero)>FIND_RADIUS)continue;
    chick.state="following";chick.joinAt=rescue.distance;chick.order=rescue.nextOrder++;
    rescue.found++;event="chick";
  }
  for(const chick of rescue.chicks.filter(c=>c.state==="following").sort((a,b)=>a.order-b.order)){
    const slot={x:mission.coop.x+(chick.id-1)*.65,z:mission.coop.z+.42};
    const target=inCoop?slot:breadcrumb(rescue,Math.max(chick.joinAt,rescue.distance-.72-rank*.62));
    rank++;
    walk(chick,target,dt);
    if(inCoop&&distance(chick,slot)<=.16){
      chick.state="home";chick.moving=false;rescue.home++;event="coop";
    }
  }
  if(rescue.home===rescue.chicks.length){rescue.complete=true;return "rescued";}
  return event;
}

export function rescueDirection(rescue,mission,hero){
  if(rescue.complete)return "All three chicks are safe!";
  if(rescue.found===rescue.chicks.length)return "All three found! Walk into the marked coop area at the Trailhead and wait for them to catch up.";
  if(distance(hero,mission.coop)<2.8)return "Follow the trail to find the chicks. Walk close and they’ll follow you back here.";
  return mission.clue==="tracks"?"Watch for little tracks beside the trail. Walk close to a chick and it’ll follow.":"Look for the yellow chick signs beside the trail. Walk close to a chick and it’ll follow.";
}
