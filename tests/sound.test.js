import test from "node:test";
import assert from "node:assert/strict";
import {footsteps} from "../src/sound.js";
import {startRun,step,STEP} from "../src/sim.js";
import {makePlan,generateSection} from "../src/world.js";
import {loadAnimals} from "../src/animals.js";

test("foot shuffles count distance moved, not repeated keys or frames at rest",()=>{
  const feet=footsteps();
  for(let i=0;i<200;i++)assert.equal(feet.moved(0),false);
  assert.equal(feet.moved(1),false);
  assert.equal(feet.moved(.5),true);
  assert.equal(feet.moved(1),false);
  feet.reset();
  assert.equal(feet.moved(.5),false);
});
test("only real mining and shoo hits emit one-tick sound effects",()=>{
  const plan=makePlan(),run=startRun(plan),section=generateSection(plan,1);
  const [node]=section.ores;
  step(run,{use:true},STEP,plan,[],[node]);
  assert.equal(run.effect,null);
  run.x=node.x;run.z=node.z+1.55;
  step(run,{use:true},STEP,plan,[],[node]);
  assert.equal(run.effect,"mine");
  step(run,{use:true},STEP,plan,[],[node]);assert.equal(run.effect,null);
  run.tool="sword";run.swing=0;
  step(run,{use:true},STEP,plan,[],[],[]);assert.equal(run.effect,null);
  const [pig]=loadAnimals(run,[section.enemies.find(a=>a.kind==="pig")]);
  run.x=pig.x;run.z=pig.z+1.4;run.swing=0;
  step(run,{use:true},STEP,plan,[],[],[pig]);assert.equal(run.effect,"shooHit");
  run.swing=0;
  step(run,{use:true},STEP,plan,[],[],[pig]);assert.equal(run.effect,"shooed");
  step(run,{},STEP,plan,[],[],[pig]);assert.equal(run.effect,null);
});
