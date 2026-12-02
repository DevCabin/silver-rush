import test from 'node:test';
import assert from 'node:assert/strict';
import {ANIMALS,HEARTS,loadAnimals,updateAnimals} from '../src/animals.js';
import {makePlan,generateSection} from '../src/world.js';
import {startRun,step,STEP,remainingAt} from '../src/sim.js';
const plan=makePlan();
const sections=[0,1,2].map(i=>generateSection(plan,i));
const specs=sections.flatMap(s=>s.enemies);
const fixture=kind=>{
  const run=startRun(plan);
  const [animal]=loadAnimals(run,[specs.find(s=>s.kind===kind)]);
  return {run,animal};
};
test('five named animals span distinct strengths; the Trailhead has none',()=>{
  assert.deepEqual(sections.map(s=>s.enemies.length),[0,2,3]);
  assert.deepEqual(specs.map(s=>ANIMALS[s.kind].name),['Angry Chicken','Grumpy Pig','Hungry Bear','Silly Goose','Sneaky Raccoon']);
  assert.deepEqual(specs.map(s=>ANIMALS[s.kind].hp),[1,2,3,1,2]);
});
test('an alert animal pursues nearby, but will not cross into the safe trailhead',()=>{
  const {run,animal}=fixture('chicken');
  run.x=animal.x;run.z=animal.z+2;
  updateAnimals(run,[animal],.1,[],plan.spawn);
  assert.equal(animal.alert,true);assert.ok(animal.z>animal.homeZ);
  run.z=7.2;
  for(let i=0;i<120;i++)updateAnimals(run,[animal],STEP,[],plan.spawn);
  assert.ok(animal.z<7);assert.equal(animal.alert,false);assert.equal(run.hearts,HEARTS);
});
test('only the sword shoos; a shooed animal remains gone until Replay',()=>{
  const {run,animal}=fixture('chicken');run.x=animal.x;run.z=animal.z+1.6;
  step(run,{use:true},STEP,plan,[],[],[animal]);assert.equal(animal.hp,1);
  run.tool='sword';
  step(run,{use:true},STEP,plan,[],[],[animal]);assert.equal(animal.hp,0);assert.equal(run.result,'shooed');
  const spec=specs.find(s=>s.kind==='chicken');
  assert.equal(loadAnimals(run,[spec])[0].hp,0);
  assert.equal(loadAnimals(startRun(plan),[spec])[0].hp,1);
});
test('swinging the toy sword at a boulder does not mine it',()=>{
  const run=startRun(plan),[ore]=sections[1].ores;
  run.x=ore.x;run.z=ore.z+1.4;run.tool='sword';
  step(run,{use:true},STEP,plan,[],[ore]);
  assert.equal(run.silver,0);assert.equal(remainingAt(run,ore),ore.amount);
});
test('bumps have a cooldown; the last heart returns you safely with your silver',()=>{
  const {run,animal}=fixture('bear');
  run.x=animal.x;run.z=animal.z;run.silver=4;
  updateAnimals(run,[animal],STEP,[],plan.spawn);
  assert.equal(run.hearts,2);
  updateAnimals(run,[animal],STEP,[],plan.spawn);
  assert.equal(run.hearts,2);
  run.hearts=1;run.guard=0;
  updateAnimals(run,[animal],STEP,[],plan.spawn);
  assert.deepEqual({x:run.x,z:run.z},plan.spawn);
  assert.equal(run.hearts,HEARTS);assert.equal(run.silver,4);assert.equal(run.result,'retreated');
});
