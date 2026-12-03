import test from "node:test";
import assert from "node:assert/strict";
import {makePlan,generateSection,createStreamer,trailX} from "../src/world.js";
import {startRun,HERO_RADIUS} from "../src/sim.js";
import {LANTERN_SEED,REPAIR_SILVER,adventureChoice,lanternMission,storySection,nearbyStory,useStory,lanternDirection} from "../src/mission.js";

const plan=makePlan(LANTERN_SEED),choice=adventureChoice("lantern","sign"),mission=lanternMission(plan,choice);
test("lantern completion requires proximity, the lens, and four silver in any order",()=>{
  const run=startRun(plan);
  assert.equal(useStory(run,mission),null);
  Object.assign(run,mission.beacon,{silver:REPAIR_SILVER});
  assert.equal(useStory(run,mission),"needs-parts");
  assert.equal(run.lanternLit,false);
  Object.assign(run,mission.lens,{silver:0});
  assert.equal(useStory(run,mission),"lens");
  assert.equal(useStory(run,mission),null);
  assert.equal(run.lensFound,true);
  Object.assign(run,mission.beacon,{silver:REPAIR_SILVER-1});
  assert.equal(useStory(run,mission),"needs-parts");
  run.silver++;
  assert.equal(useStory(run,mission),"lit");
  assert.equal(run.silver,REPAIR_SILVER);
  assert.equal(run.lanternLit,true);
  assert.equal(useStory(run,mission),null);
  const replay=startRun(plan);
  assert.equal(replay.lanternLit,false);
  assert.equal(replay.lensFound,false);
});
test("clue choice changes the direction hint but keeps the lens reachable on the same map",()=>{
  const tracks=lanternMission(plan,adventureChoice("lantern","tracks")),run={...startRun(plan),z:6};
  assert.deepEqual(mission.lens,tracks.lens);
  assert.match(lanternDirection(run,mission),/lantern post/);
  assert.match(lanternDirection(run,tracks),/tracks/);
  const sections=[0,1,2].map(i=>generateSection(plan,i)),blockers=sections.flatMap(s=>[...s.trees,...s.ores]);
  const clear=(x,z)=>blockers.every(b=>Math.hypot(x-b.x,z-b.z)>b.radius+HERO_RADIUS);
  const x=trailX(plan,1,mission.lens.z);
  for(let j=0;j<=64;j++)assert.ok(clear(x+(mission.lens.x-x)*j/64,mission.lens.z));
  const z=mission.beacon.z+1.15,atBeacon={...startRun(plan),x:trailX(plan,2,z),z};
  assert.ok(clear(atBeacon.x,z));
  assert.equal(nearbyStory(atBeacon,mission),"beacon");
});
test("nest relocates one enabled goose, respects peaceful settings, and leaves classic unchanged",()=>{
  assert.equal(lanternMission(plan,adventureChoice("classic","tracks")),null);
  for(const count of [0,1,2,3,10]){
    const p=makePlan(LANTERN_SEED,{goose:count});
    const story=lanternMission(p,choice);
    const stream=createStreamer(p,(p,i)=>storySection(generateSection(p,i),story,p.critters));
    const get=i=>storySection(generateSection(p,i),story,p.critters);
    const all=[0,1,2].flatMap(i=>get(i).enemies).filter(e=>e.kind==="goose");
    assert.equal(all.length,count);
    assert.equal(all.filter(e=>e.nesting).length,Math.min(count,1));
    assert.equal(stream.update(3).sections.find(s=>s.i===1).enemies.filter(e=>e.nesting).length,Math.min(count,1));
    const ridge=generateSection(p,2);
    assert.equal(storySection(ridge,null,p.critters),ridge);
  }
});
test("mountain and beach lanterns have a clear lens path, reachable beacon, and valid nest",()=>{
  for(const terrain of ["mountain","beach"]){
    const plan=makePlan(LANTERN_SEED,{goose:0},1,terrain);
    for(const clue of ["sign","tracks"]){
      const mission=lanternMission(plan,adventureChoice("lantern",clue)),run=startRun(plan);
      const sections=[0,1,2].map(i=>generateSection(plan,i));
      const blocks=sections.flatMap(s=>[...s.trees,...s.ores]);
      const clear=(x,z,r=HERO_RADIUS)=>x>plan.bounds.minX+r&&x<plan.bounds.maxX-r&&
        blocks.every(b=>Math.hypot(x-b.x,z-b.z)>b.radius+r);
      let x=trailX(plan,1,mission.lens.z);
      for(let i=0;i<=64;i++)assert.ok(clear(x+(mission.lens.x-x)*i/64,mission.lens.z));
      assert.ok(clear(mission.nest.x,mission.nest.z,.34));
      assert.match(lanternDirection(run,mission),terrain==="mountain"?/Frost Pass/:/Palm Cove/);
      Object.assign(run,mission.lens);
      assert.equal(useStory(run,mission),"lens");
      const z=mission.beacon.z+1.48;
      Object.assign(run,{x:trailX(plan,2,z),z,silver:REPAIR_SILVER});
      assert.ok(clear(run.x,run.z));
      assert.equal(useStory(run,mission),"lit");
    }
  }
});
