import test from "node:test";
import assert from "node:assert/strict";
import {createStreamer,generateSection,makePlan,nextMapSeed,trailX,sectionsNear,LOOK_AHEAD} from "../src/world.js";
import {framing,follow} from "../src/camera.js";
import {SPEED,STEP,HERO_RADIUS,MINE_REACH,startRun,step,remainingAt} from "../src/sim.js";
const plan=makePlan();
test("the camera shows a slice and sections are preloaded beyond its normal reach",()=>{
  const {halfHeight,halfWidth}=framing(16/9);
  assert.ok(2*halfWidth<(plan.bounds.maxX-plan.bounds.minX)/2);
  // Convert camera-space height to the maximum ground distance, and allow lead and lag.
  assert.ok(halfHeight/Math.sin(Math.atan2(14,13))+1.1+SPEED/8<LOOK_AHEAD);
});
test("follow damps a short move then catches up",()=>{
  const focus={x:0,z:0},target={x:11,z:-12};
  follow(focus,plan.spawn,.016,true);
  assert.deepEqual(focus,{x:plan.spawn.x,z:plan.spawn.z-1.1});
  const first=focus.x;follow(focus,target,.016);
  assert.ok(focus.x>first&&focus.x<target.x);
  for(let i=0;i<120;i++)follow(focus,target,.016);
  assert.ok(Math.abs(focus.x-target.x)<.001);
});
test("same seed, same geometry even with different exploration order",()=>{
  const a=[0,1,2].map(i=>generateSection(plan,i));
  const other=makePlan(plan.seed);
  assert.deepEqual([2,1,0].map(i=>generateSection(other,i)).reverse(),a);
});
test("a different seed changes the forest without changing the silver budget",()=>{
  assert.notDeepEqual(generateSection(makePlan(51),1).trees,generateSection(makePlan(52),1).trees);
  for(const seed of [0,2,10429,99999]){
    const p=makePlan(seed);
    assert.equal([0,1,2].flatMap(i=>generateSection(p,i).ores).reduce((n,o)=>n+o.amount,0),p.goal);
  }
});
test("the section seam matches and its approach never jumps for 128 seeds",()=>{
  for(let seed=0;seed<128;seed++){
    const p=makePlan(seed);
    for(let i=0;i<2;i++){
      const a=generateSection(p,i),b=generateSection(p,i+1);
      assert.deepEqual(a.path.at(-1),b.path[0]);
      const seamZ=a.bottom,seamX=a.path.at(-1)[0];
      // Steeper trails can travel farther in .44 units; the actual join still has a flat tangent.
      assert.ok(Math.abs((trailX(p,i,seamZ+.001)-seamX)/.001)<.001);
      assert.ok(Math.abs((trailX(p,i+1,seamZ-.001)-seamX)/.001)<.001);
    }
  }
});
test("route samples and whole ore approaches remain clear across 512 seeds",()=>{
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  for(let seed=0;seed<512;seed++){
    const p=makePlan(Math.imul(seed,2654435761)>>>0), sections=[0,1,2].map(i=>generateSection(p,i));
    const ores=sections.flatMap(s=>s.ores),trees=sections.flatMap(s=>s.trees);
    const blockers=[...trees,...ores];
    const clear=(pt)=>blockers.every(o=>distance(o,pt)>o.radius+HERO_RADIUS);
    for(const s of sections){
      for(let j=0;j<=112;j++){
        const z=s.top-j/8;
        assert.ok(clear({x:trailX(p,s.i,z),z}),"blocked trail at seed "+seed);
      }
      for(const ore of s.ores){
        const center=trailX(p,s.i,ore.z);
        for(let j=0;j<=40;j++){
          const x=center+(ore.approachX-center)*j/40;
          assert.ok(clear({x,z:ore.z}),"blocked ore approach at seed "+p.seed);
        }
        assert.ok(distance(ore,{x:ore.approachX,z:ore.z})<MINE_REACH);
      }
    }
  }
});
test("every reroll changes the trail family, even for same-family candidates and wraparound",()=>{
  const names=new Set(),palettes=new Set(),shapes=new Set();
  for(const seed of [0,1,2,3]){
    const p=makePlan(seed);names.add(p.layout.name);palettes.add(p.layout.ground);
    shapes.add(p.anchors.slice(1).map((x,i)=>Math.sign(x-p.anchors[i])).join(","));
  }
  assert.equal(names.size,4);assert.equal(palettes.size,4);assert.equal(shapes.size,4);
  for(const seed of [0,1,2,3,0xffffffff]){
    const next=nextMapSeed(seed,seed);
    assert.notEqual(makePlan(seed).layout.name,makePlan(next).layout.name);
  }
});
test("always hide one forest stash in each mining district without changing the ten-silver goal",()=>{
  const stashPositions=new Set(),sideChoices=new Set(),depthChoices=new Set();
  for(let i=0;i<512;i++){
    const p=makePlan(Math.imul(i,2654435761)>>>0),sections=[0,1,2].map(j=>generateSection(p,j));
    assert.equal(sections[0].ores.length,0);
    assert.equal(sections.flatMap(s=>s.ores).reduce((n,o)=>n+o.amount,0),10);
    for(const section of sections.slice(1)){
      const [hidden]=section.ores.filter(o=>o.hidden);
      assert.equal(section.ores.filter(o=>o.hidden).length,1);
      assert.ok(hidden.amount>0);
      const offset=hidden.x-trailX(p,section.i,hidden.z);
      assert.ok(Math.abs(offset)>=7.9999);
      assert.ok(p.routes.flat().every(([x,z])=>Math.hypot(x-hidden.x,z-hidden.z)>=5.19));
      assert.ok(section.trees.some(t=>Math.hypot(t.x-hidden.x,t.z-hidden.z)<5.5),"stash lacks woods at seed "+p.seed);
      stashPositions.add(hidden.x+","+hidden.z);
      sideChoices.add(Math.sign(offset));depthChoices.add(section.top-hidden.z<7);
    }
  }
  assert.ok(stashPositions.size>100);assert.equal(sideChoices.size,2);assert.equal(depthChoices.size,2);
});
test("stream starts with one area, preloads the next, and unloads distant areas",()=>{
  const s=createStreamer(plan);
  assert.deepEqual(sectionsNear(plan.spawn.z),[0]);
  assert.deepEqual(s.update(plan.spawn.z).added.map(c=>c.i),[0]);
  assert.deepEqual(s.update(16).added.map(c=>c.i),[1]);
  assert.deepEqual(s.update(-19).removed.map(c=>c.i),[0,1]);
  assert.deepEqual(s.update(-19).sections.map(c=>c.i),[2]);
});
test("mined silver survives area eviction; Replay gets a fresh ledger",()=>{
  const stream=createStreamer(plan),run=startRun(plan);
  stream.update(plan.spawn.z);
  const before=stream.update(2).sections.find(s=>s.i===1);
  const ore=before.ores[0];
  run.x=ore.x;run.z=ore.z+1.55;
  step(run,{use:true},STEP,plan,before.trees,before.ores);
  assert.equal(remainingAt(run,ore),ore.amount-1);
  assert.ok(stream.update(plan.spawn.z).removed.includes(before));
  const after=stream.update(2).sections.find(s=>s.i===1);
  assert.notEqual(before,after);
  assert.deepEqual(after.ores,before.ores);
  assert.equal(remainingAt(run,after.ores[0]),ore.amount-1);
  assert.equal(remainingAt(startRun(plan),after.ores[0]),ore.amount);
});
