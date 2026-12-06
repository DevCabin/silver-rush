import test from "node:test";
import assert from "node:assert/strict";
import {adventureChoice} from "../src/mission.js";
import {adventureHash,readAdventureHash} from "../src/adventure-link.js";
import {generateSection,makePlan,sectionAt,trailX} from "../src/world.js";
import {startRun,step,STEP} from "../src/sim.js";
import {MAP_THIEF_SEED,MAP_THIEF_REACH,mapThiefMission,mapThiefClue,startMapThief,useMapThief} from "../src/map-thief.js";
import {grantStoryReward,normalizeWardrobe,pickerOptions,unlockItem} from "../src/wardrobe.js";

function fixture(clue="sign"){
  const plan=makePlan(MAP_THIEF_SEED,undefined,1,"beach");
  const mission=mapThiefMission(plan,adventureChoice("map-thief",clue));
  return {plan,mission,progress:startMapThief(mission)};
}
test("map scraps unlock in order, and dig succeeds only at the X after all three",()=>{
  const {mission,progress}=fixture();
  assert.equal(useMapThief(progress,mission,mission.treasure),null);
  assert.equal(useMapThief(progress,mission,mission.pieces[2]),null);
  for(const [i,landmark] of ["shell","rope","crab"].entries()){
    assert.equal(mapThiefClue(progress).landmark,landmark);
    assert.equal(useMapThief(progress,mission,mission.pieces[i]),i===2?"map-ready":"piece");
    assert.equal(useMapThief(progress,mission,mission.pieces[i]),null);
  }
  assert.equal(mapThiefClue(progress).landmark,"log");
  assert.equal(useMapThief(progress,mission,mission.treasure),"treasure");
  assert.equal(useMapThief(progress,mission,mission.treasure),null);
  assert.equal(progress.complete,true);
  assert.deepEqual(startMapThief(mission),{pieces:0,complete:false});
});

test("a child can follow the generated trail to every scrap and return to dig",()=>{
  const {plan,mission,progress}=fixture("tracks"),run=startRun(plan);
  const structures=[0,1,2].flatMap(i=>{const s=generateSection(plan,i);return [...s.trees,...s.ores];});
  const center=z=>trailX(plan,sectionAt(z),z);
  function walkTo(x,z){
    for(let time=0;time<520&&Math.hypot(x-run.x,z-run.z)>.055;time++){
      step(run,{x:x-run.x,z:z-run.z},STEP,plan,structures,[]);
      // Move at full pace until close, then use the smaller inputs to settle.
      if(Math.hypot(x-run.x,z-run.z)>.9){
        const d=Math.hypot(x-run.x,z-run.z);
        step(run,{x:(x-run.x)/d,z:(z-run.z)/d},STEP,plan,structures,[]);
      }
    }
    assert.ok(Math.hypot(x-run.x,z-run.z)<.09,`cannot reach ${x},${z}`);
  }
  for(const [i,target] of [...mission.pieces,mission.treasure].entries()){
    walkTo(center(run.z),run.z);
    const dir=Math.sign(target.z-run.z);
    for(let z=run.z+dir*.6; dir*(target.z-z)>0; z+=dir*.6)walkTo(center(z),z);
    walkTo(center(target.z),target.z);
    walkTo(target.x,target.z);
    assert.equal(useMapThief(progress,mission,run),["piece","piece","map-ready","treasure"][i]);
  }
  assert.ok(Math.hypot(plan.spawn.x-mission.treasure.x,plan.spawn.z-mission.treasure.z)<4.5);
  assert.ok(mission.tracks.length>=8);
  assert.ok(mission.pieces.every(p=>p.x+MAP_THIEF_REACH<plan.bounds.maxX));
});

test("shared Map Thief links pin Beach and preserve clue style without changing legacy choices",()=>{
  for(const clue of ["sign","tracks"]){
    const hash=adventureHash({name:"",seed:72,rules:{hat:"crab"},terrain:"mountain",choice:{id:"map-thief",clue}});
    const data=readAdventureHash(hash);
    assert.equal(data.status,"ok");
    const {adventure}=data;
    assert.equal(adventure.name,"The Map Thief");
    assert.equal(adventure.terrain,"beach");
    assert.equal(adventure.seed,MAP_THIEF_SEED);
    assert.deepEqual(adventure.choice,{id:"map-thief",clue});
    assert.equal(adventure.rules.hat,"crab");
    assert.equal(mapThiefMission(makePlan(72,undefined,1,"mountain"),adventure.choice),null);
  }
});

test("Captain Clack’s hat is a story reward, not a shop unlock",()=>{
  const state=normalizeWardrobe({balance:50,look:{hat:"crab"}});
  assert.equal(state.look.hat,"explorer");
  assert.equal(unlockItem(state,"hat:crab"),state);
  assert.equal(pickerOptions("hat",state.owned).find(x=>x.id==="crab").disabled,true);
  const earned=grantStoryReward(state,"map-thief");
  assert.deepEqual(earned.owned,["hat:crab"]);
  assert.equal(grantStoryReward(earned,"map-thief"),earned);
  assert.equal(pickerOptions("hat",earned.owned).find(x=>x.id==="crab").disabled,false);
  assert.equal(normalizeWardrobe({...earned,look:{hat:"crab"}}).look.hat,"crab");
});
