import test from 'node:test';
import assert from 'node:assert/strict';
import {adventureRules,DEFAULT_RULES} from '../src/rules.js';
import {generateSection,makePlan} from '../src/world.js';
import {startRun,step,STEP,remainingAt} from '../src/sim.js';

test('creator values normalize strictly to supported defaults',()=>{
  assert.deepEqual(adventureRules({hat:'unknown',outfit:'constructor',silverPerSwing:100}),DEFAULT_RULES);
  assert.deepEqual(adventureRules({hat:'beanie',outfit:'berry',silverPerSwing:3}),
    {...DEFAULT_RULES,hat:'beanie',outfit:'berry',silverPerSwing:3});
});
test('applied rules are snapshotted and new runs retain only the intended rules',()=>{
  const plan=makePlan(),values={hat:'cap',outfit:'blue',silverPerSwing:3};
  const run=startRun(plan,values);values.hat='beanie';values.silverPerSwing=1;
  assert.equal(run.rules.hat,'cap');assert.equal(run.rules.silverPerSwing,3);
  run.silver=6;
  const replay=startRun(plan,run.rules);
  assert.equal(replay.silver,0);assert.deepEqual(replay.rules,run.rules);
  assert.deepEqual([replay.x,replay.z],[plan.spawn.x,plan.spawn.z]);
});
test('three-per-swing mines a full ridge node, but a smaller node cannot give extra silver',()=>{
  const plan=makePlan(),run=startRun(plan,{silverPerSwing:3});
  const [small]=generateSection(plan,1).ores,[big]=generateSection(plan,2).ores;
  function mine(node){
    run.x=node.x;run.z=node.z+1.55;run.swing=0;
    step(run,{use:true},STEP,plan,[],[node]);
    assert.equal(remainingAt(run,node),0);
  }
  mine(small);assert.equal(run.silver,2);
  mine(big);assert.equal(run.silver,5);
});

test('5 and 10 silver are real yields at the rich ridge boulder without moving terrain',()=>{
  const basePlan=makePlan();
  for(const silverPerSwing of [1,3,5,10]){
    const rules=adventureRules({silverPerSwing});
    assert.equal(rules.silverPerSwing,silverPerSwing);
    const plan=makePlan(undefined,rules.critters,silverPerSwing);
    const [rich,hidden]=plan.ores[2];
    assert.deepEqual({...rich,amount:3},basePlan.ores[2][0]);
    assert.deepEqual(hidden,basePlan.ores[2][1]);
    assert.deepEqual(plan.ores[1],basePlan.ores[1]);
    assert.equal(rich.amount,Math.max(3,silverPerSwing));
    const run=startRun(plan,rules);
    Object.assign(run,{x:rich.approachX,z:rich.z});
    step(run,{use:true},STEP,plan,[],[rich]);
    assert.equal(run.silver,silverPerSwing);
    assert.equal(remainingAt(run,rich),rich.amount-silverPerSwing);
    if(silverPerSwing>=3){
      run.swing=0;
      step(run,{use:true},STEP,plan,[],[rich]);
      assert.equal(run.silver,silverPerSwing);
    }
  }
});
