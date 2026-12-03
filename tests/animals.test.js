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

test('the final shoo drops one heart at the animal, with size deciding its value',()=>{
  for(const [kind,value] of Object.entries({chicken:.5,goose:.5,pig:1,raccoon:1,bear:1})){
    const {run,animal}=fixture(kind);
    Object.assign(run,{x:animal.x,z:animal.z+1.45,tool:'sword'});
    for(let i=0;i<ANIMALS[kind].hp;i++){
      run.swing=0;
      step(run,{use:true},STEP,plan,[],[],[animal]);
      assert.equal(run.heartDrops.size,animal.hp?0:1);
    }
    const drop=run.heartDrops.get(animal.id);
    assert.equal(drop.value,value);
    assert.deepEqual([drop.x,drop.z],[animal.x,animal.z]);
    run.swing=0;
    step(run,{use:true},STEP,plan,[],[],[animal]);
    assert.strictEqual(run.heartDrops.get(animal.id),drop);
    assert.equal(startRun(plan).heartDrops.size,0);
  }
});

test('drops wait through the poof, survive unloaded animals, and heal once without overflowing',()=>{
  for(const [kind,start,expected] of [['chicken',2,2.5],['bear',1.5,2.5],['pig',2.5,3]]){
    const {run,animal}=fixture(kind);
    animal.hp=1;
    Object.assign(run,{x:animal.x,z:animal.z,tool:'sword'});
    step(run,{use:true},STEP,plan,[],[],[animal]);
    const drop=run.heartDrops.get(animal.id);
    run.hearts=start;
    step(run,{},STEP,plan,[],[]);
    assert.equal(run.hearts,start);
    run.x+=1;
    for(let i=0;i<60;i++)step(run,{},STEP,plan,[],[]);
    assert.equal(run.hearts,start);
    assert.equal(drop.delay,0);
    run.x=drop.x;
    step(run,{},STEP,plan,[],[]);
    assert.equal(run.hearts,expected);
    assert.equal(run.healed,expected-start);
    assert.equal(run.heartDrops.size,0);
    step(run,{},STEP,plan,[],[]);
    assert.equal(run.healed,0);
    assert.equal(run.hearts,expected);
  }
});

test('full health leaves the heart available, and a bump on half a heart retreats safely',()=>{
  const {run,animal}=fixture('goose');
  Object.assign(run,{x:animal.x,z:animal.z,tool:'sword'});
  step(run,{use:true},STEP,plan,[],[],[animal]);
  for(let i=0;i<60;i++)step(run,{},STEP,plan,[],[]);
  assert.equal(run.hearts,HEARTS);
  assert.equal(run.heartDrops.size,1);
  const [bear]=loadAnimals(run,[specs.find(s=>s.kind==='bear')]);
  Object.assign(run,{hearts:.5,x:bear.x,z:bear.z,guard:0,silver:2});
  step(run,{},STEP,plan,[],[],[bear]);
  assert.equal(run.result,'retreated');
  assert.equal(run.hearts,HEARTS);
  assert.equal(run.silver,2);
  assert.equal(run.heartDrops.size,1);
});

test("idle animals mill and pause near their homes without crossing into the Trailhead",()=>{
  const {run,animal}=fixture('chicken');
  let steps=0,pauses=0;
  for(let i=0;i<1400;i++){
    updateAnimals(run,[animal],STEP,[],plan.spawn,plan.bounds);
    if(animal.moving)steps++;else pauses++;
    assert.ok(Math.hypot(animal.x-animal.homeX,animal.z-animal.homeZ)<1.5);
    assert.ok(animal.z<7);
    assert.equal(animal.alert,false);
  }
  assert.ok(steps>0&&pauses>0);
});
test("wildlife can wander close to the player in the chick mission without chasing or hurting them",()=>{
  const {run,animal}=fixture('bear');
  run.x=animal.x;run.z=animal.z;
  for(let i=0;i<480;i++)updateAnimals(run,[animal],STEP,[],plan.spawn,plan.bounds,true);
  assert.equal(run.hearts,HEARTS);
  assert.equal(animal.alert,false);
  assert.ok(Math.hypot(animal.x-animal.homeX,animal.z-animal.homeZ)>.15);
});
