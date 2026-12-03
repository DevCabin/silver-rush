import test from "node:test";
import assert from "node:assert/strict";
import {chickMission,startRescue,updateRescue,CHICKS_SEED,CHICKS_TITLE} from "../src/chick-rescue.js";
import {makePlan,generateSection,trailX,sectionAt} from "../src/world.js";
import {startRun,step,STEP} from "../src/sim.js";
import {adventureHash,readAdventureHash} from "../src/adventure-link.js";
import {adventureChoice} from "../src/mission.js";
const plan=makePlan(CHICKS_SEED);
const mission=chickMission(plan,adventureChoice("chicks","sign"));
const point=(x,z)=>({x,z});
const tick=(state,hero,count=1,selected=mission)=>{let event;for(let i=0;i<count;i++)event=updateRescue(state,selected,hero,STEP)??event;return event;};
test("three chicks wait in place until approached, then walk after the player",()=>{
  const state=startRescue(mission,plan.spawn);
  tick(state,plan.spawn,1200);
  assert.deepEqual(state.chicks.map(c=>[c.x,c.z,c.state,c.moving]),mission.chicks.map(c=>[c.x,c.z,"waiting",false]));
  const chick=state.chicks[0],left=chick.x;
  assert.equal(tick(state,point(chick.x,chick.z)),"chick");
  assert.equal(chick.state,"following");
  for(let i=0;i<180;i++)tick(state,point(left+i*.024,chick.z));
  assert.ok(chick.x>left+2);
  assert.equal(state.home,0);
});
function playRescue(terrain, count){
  const plan=makePlan(CHICKS_SEED,undefined,1,terrain);
  const mission=chickMission(plan,adventureChoice("chicks","sign",count));
  const run=startRun(plan),state=startRescue(mission,run);
  const blockers=[0,1,2].flatMap(i=>{const s=generateSection(plan,i);return [...s.trees,...s.ores];});
  function walk(to) {
    for(let i=0;i<1600;i++){
      const x=to.x-run.x,z=to.z-run.z;
      if(Math.hypot(x,z)<.085)return;
      step(run,{x:x*10,z:z*10},STEP,plan,blockers,[],[],true);
      tick(state,run,1,mission);
    }
    assert.fail("could not reach "+JSON.stringify(to)+" from "+JSON.stringify([run.x,run.z]));
  }
  const reachZ=(z)=>{
    const direction=Math.sign(z-run.z);
    for(let at=run.z+direction*.25;direction*(z-at)>0;at+=direction*.25)walk(point(trailX(plan,sectionAt(at),at),at));
    walk(point(trailX(plan,sectionAt(z),z),z));
  };
  for(const chick of [...mission.chicks].sort((a,b)=>b.z-a.z)){
    reachZ(chick.z);
    walk(chick);
    walk(chick.clue);
  }
  assert.equal(state.found,count);
  assert.equal(state.home,0);
  reachZ(mission.coop.z);
  walk(mission.coop);
  tick(state,run,600,mission);
  assert.equal(state.home,count);
  assert.equal(state.complete,true);
  assert.ok(state.chicks.every(c=>c.state==="home"));
  assert.equal(startRescue(mission,plan.spawn).found,0);
  assert.equal(new Set(state.chicks.map(c=>c.x.toFixed(1)+","+c.z.toFixed(1))).size,count);
}
for(const terrain of ["woodland","mountain","beach"]){
  test(terrain+": full rescue works for every count from one to ten",()=>{
    for(let count=1;count<=10;count++)playRescue(terrain,count);
  });
}
test("share links carry the chick mission and clue without altering other missions",()=>{
  const link=adventureHash({seed:999,name:"Chick Trail",choice:{id:"chicks",clue:"tracks"},terrain:"beach"});
  const decoded=readAdventureHash(link);
  assert.equal(decoded.status,"ok");
  assert.equal(decoded.adventure.name,"Chick Trail");
  assert.equal(decoded.adventure.seed,CHICKS_SEED);
  assert.equal(decoded.adventure.terrain,"beach");
  assert.deepEqual(decoded.adventure.choice,{id:"chicks",clue:"tracks",chickCount:3});
  assert.equal(readAdventureHash(adventureHash({choice:{id:"chicks"}})).adventure.name,CHICKS_TITLE);
});
