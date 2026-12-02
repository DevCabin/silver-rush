import test from "node:test";
import assert from "node:assert/strict";
import {makePlan,generateSection} from "../src/world.js";
import {STEP,SPEED,HERO_RADIUS,startRun,step,nearestOre,remainingAt} from "../src/sim.js";

const plan=makePlan(),sections=[0,1,2].map(i=>generateSection(plan,i));
const ores=sections.flatMap(s=>s.ores);
const blockers=[...sections.flatMap(s=>s.trees),...ores];
const tick=(r,input)=>step(r,input,STEP,plan,blockers,ores);
const advance=(r,input,n)=>{for(let i=0;i<n;i++)tick(r,input);};
const near=(node=ores[0])=>({...startRun(plan),x:node.x,z:node.z+1.55});

test("spawn is a fresh run and one run cannot mutate another",()=>{
  const a=startRun(plan),b=startRun(plan);a.oreLeft.set(ores[0].id,0);
  assert.equal(b.silver,0);assert.equal(remainingAt(b,ores[0]),2);
  assert.deepEqual({x:b.x,z:b.z},plan.spawn);
});
test("diagonal movement is normalized",()=>{
  const r=startRun(plan);
  tick(r,{x:1,z:1});
  assert.ok(Math.abs(Math.hypot(r.x-plan.spawn.x,r.z-plan.spawn.z)-SPEED*STEP)<1e-10);
});
test("the hero radius stays inside world bounds",()=>{
  const r={...startRun(plan),x:plan.bounds.maxX-.4,z:7.25};
  for(let i=0;i<60;i++)step(r,{x:1},STEP,plan,[],[]);
  assert.equal(r.x,plan.bounds.maxX-HERO_RADIUS);
});
test("a tree blocks the hero but leaves its tangent free",()=>{
  const tree=sections[0].trees[0],r={...startRun(plan),x:tree.x-tree.radius-HERO_RADIUS-.05,z:tree.z};
  for(let i=0;i<35;i++)step(r,{x:1},STEP,plan,[tree],[]);
  assert.ok(r.x<=tree.x-tree.radius-HERO_RADIUS+1e-8);
  const before=r.z;
  step(r,{x:1,z:1},STEP,plan,[tree],[]);
  assert.ok(r.z>before);
});
test("ore is solid and the player can mine it from nearby",()=>{
  const r=near(),o=ores[0];advance(r,{z:-1},120);
  assert.ok(r.z-o.z>=o.radius+HERO_RADIUS-1e-8);
  assert.equal(nearestOre(r,ores)?.id,o.id);
});
test("out of range gives no silver",()=>{
  const r=startRun(plan);
  tick(r,{mine:true});assert.equal(r.result,"far");assert.equal(r.silver,0);
});
test("cooldown prevents double hits",()=>{
  const r=near();tick(r,{mine:true});tick(r,{mine:true});
  assert.equal(r.silver,1);assert.equal(remainingAt(r,ores[0]),1);
});
test("depleted nodes do not award again",()=>{
  const r=near();for(let i=0;i<3;i++){tick(r,{mine:true});advance(r,{},40);}
  assert.equal(r.silver,2);assert.equal(r.result,"empty");
});
test("all four nodes add up to exactly 10 and finish the hunt",()=>{
  const r=startRun(plan);
  for(const node of ores){
    r.x=node.x;r.z=node.z+1.55;
    for(let i=0;i<node.amount;i++){tick(r,{mine:true});advance(r,{},40);}
  }
  assert.equal(r.silver,plan.goal);assert.equal(r.result,"done");
});
