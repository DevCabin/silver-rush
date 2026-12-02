import test from 'node:test';
import assert from 'node:assert/strict';
import {adventureRules,CRITTER_KINDS,CRITTER_MAX} from '../src/rules.js';
import {generateSection,makePlan} from '../src/world.js';
import {startRun} from '../src/sim.js';

const counts=(number)=>Object.fromEntries(CRITTER_KINDS.map(k=>[k,number]));
const all=(plan)=>[0,1,2].map(i=>generateSection(plan,i));
test('counts clamp, preserve zero, and ignore unknown or fractional entries',()=>{
  assert.deepEqual(adventureRules({critters:{chicken:0,pig:18,bear:-2,goose:1.3,other:7}}).critters,
    {chicken:0,pig:10,bear:0,goose:1,raccoon:1});
});
test('every requested count spawns exactly that many, with no duplicates or animals in the Trailhead',()=>{
  for(let seed=0;seed<128;seed++){
    const options={chicken:seed%11,pig:6,bear:0,goose:10,raccoon:1};
    const sections=all(makePlan(seed,options)),animals=sections.flatMap(s=>s.enemies);
    for(const k of CRITTER_KINDS)assert.equal(animals.filter(a=>a.kind===k).length,options[k]);
    assert.equal(new Set(animals.map(a=>a.id)).size,animals.length);
    assert.deepEqual(sections[0].enemies,[]);
  }
});
test('peaceful and full levels keep the same world; homes are clear of ore and trees',()=>{
  for(let seed=0;seed<128;seed++){
    const peaceful=all(makePlan(seed,counts(0))),full=all(makePlan(seed,counts(CRITTER_MAX)));
    assert.equal(full.flatMap(s=>s.enemies).length,50);
    for(let i=0;i<3;i++){
      const {enemies,...terrain}=peaceful[i];
      const {enemies:animals,...terrainFull}=full[i];
      assert.deepEqual(enemies,[]);
      assert.deepEqual(terrain,terrainFull);
      assert.ok(animals.every(a=>animals.every(b=>a===b||Math.hypot(a.x-b.x,a.z-b.z)>1.15)));
      const sample=generateSection(makePlan(seed,{chicken:5,pig:6,bear:2,goose:7,raccoon:0}),i);
      for(const home of sample.enemies)assert.deepEqual(home,animals.find(a=>a.id===home.id));
      for(const a of animals){
        assert.ok([...terrain.ores,...terrain.trees].every(o=>Math.hypot(o.x-a.x,o.z-a.z)>o.radius+.58));
      }
    }
  }
});
test('a replay snapshots the same critter recipe independently of the form',()=>{
  const raw=counts(0);raw.raccoon=2;
  const chosen=adventureRules({critters:raw}), plan=makePlan(99,chosen.critters);
  const one=startRun(plan,chosen);raw.raccoon=0;
  const two=startRun(plan,one.rules);
  assert.equal(two.rules.critters.raccoon,2);
  assert.deepEqual(two.rules,one.rules);
  assert.equal(all(plan).flatMap(s=>s.enemies).length,2);
});
