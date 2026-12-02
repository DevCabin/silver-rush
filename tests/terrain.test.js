import test from 'node:test';
import assert from 'node:assert/strict';
import {terrainTheme,terrainProfile} from '../src/terrain.js';
import {CRITTER_KINDS} from '../src/rules.js';
import {makePlan,generateSection,nextMapSeed,trailX,districtAt} from '../src/world.js';
import {startRun,step,STEP,HERO_RADIUS,MINE_REACH} from '../src/sim.js';

test('terrain selection changes routes, has four named rerolls, and defaults to the original Woodland',()=>{
  const original=makePlan();
  assert.deepEqual(makePlan(undefined,undefined,1,'unknown'),original);
  assert.equal(terrainTheme('__proto__'),'woodland');
  assert.equal(original.layout.name,'Fern Switchbacks');
  const firstRoutes=[];
  for(const name of ['woodland','mountain','beach']){
    const p=makePlan(undefined,undefined,1,name);
    firstRoutes.push(p.routes);
    assert.equal(p.terrain,name);
    assert.equal(districtAt(p.spawn.z,p.terrain),terrainProfile(name).districts[0]);
    const names=new Set();
    for(let seed=0;seed<4;seed++){
      names.add(makePlan(seed,undefined,1,name).layout.name);
      assert.notEqual(makePlan(seed,undefined,1,name).layout.name,makePlan(nextMapSeed(seed,seed),undefined,1,name).layout.name);
    }
    assert.equal(names.size,4);
  }
  assert.notDeepEqual(firstRoutes[0],firstRoutes[1]);
  assert.notDeepEqual(firstRoutes[1],firstRoutes[2]);
});

test('new terrains spawn fifty critters, keep a safe entrance and keep ore reachable',()=>{
  const counts=Object.fromEntries(CRITTER_KINDS.map(kind=>[kind,10]));
  for(const terrain of ['mountain','beach'])for(let j=0;j<256;j++){
    const seed=Math.imul(j,2654435761)>>>0;
    const p=makePlan(seed,counts,1,terrain),sections=[0,1,2].map(i=>generateSection(p,i));
    const ores=sections.flatMap(s=>s.ores),animals=sections.flatMap(s=>s.enemies);
    const blockers=[...ores,...sections.flatMap(s=>s.trees)];
    assert.equal(ores.reduce((sum,o)=>sum+o.amount,0),10);
    assert.equal(sections[0].enemies.length,0);
    for(const kind of CRITTER_KINDS)assert.equal(animals.filter(a=>a.kind===kind).length,10);
    const clear=(x,z)=>x>=p.bounds.minX+HERO_RADIUS&&x<=p.bounds.maxX-HERO_RADIUS&&
      blockers.every(b=>Math.hypot(b.x-x,b.z-z)>b.radius+HERO_RADIUS);
    for(const s of sections){
      assert.equal(s.ores.filter(o=>o.hidden).length,s.i?1:0);
      for(let n=0;n<=56;n++){
        const z=s.top-n/4;
        assert.ok(clear(trailX(p,s.i,z),z),terrain+' blocked route '+seed);
      }
      for(const ore of s.ores){
        const center=trailX(p,s.i,ore.z);
        for(let n=0;n<=24;n++)assert.ok(clear(center+(ore.approachX-center)*n/24,ore.z),terrain+' blocked ore '+seed);
        assert.ok(Math.abs(ore.approachX-ore.x)<MINE_REACH);
      }
    }
    for(const a of animals){
      assert.ok(a.x<p.bounds.maxX);
      assert.ok(blockers.every(b=>Math.hypot(b.x-a.x,b.z-a.z)>b.radius+.57));
    }
  }
});

test('Beach coastline bounds movement on the sand side',()=>{
  const p=makePlan(undefined,undefined,1,'beach'),run=startRun(p);
  assert.ok(p.bounds.maxX<makePlan().bounds.maxX);
  for(let n=0;n<500;n++)step(run,{x:1},STEP,p,[],[]);
  assert.equal(run.x,p.bounds.maxX-HERO_RADIUS);
});
