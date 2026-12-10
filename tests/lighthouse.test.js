import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {makePlan,generateSection,sectionAt,trailX} from "../src/world.js";
import {step,STEP,startRun,remainingAt,SWING_TIME} from "../src/sim.js";
import {LIGHTHOUSE_SEED,LIGHTHOUSE_TITLE,LIGHTHOUSE_ASCENT,REPAIR_SILVER,adventureChoice,lanternMission,storySection,lanternDirection,useStory} from "../src/mission.js";
import {adventureHash,readAdventureHash} from "../src/adventure-link.js";
import {makeLanternView} from "../src/mission-view.js";

const plan=makePlan(LIGHTHOUSE_SEED,{goose:1},1,"beach");
const mission=lanternMission(plan,adventureChoice("lighthouse","sign"));
test("both lighthouse clue styles share a fixed Beach route with all wildlife left in place",()=>{
  const tracks=lanternMission(plan,adventureChoice("lighthouse","tracks"));
  assert.equal(mission.lighthouse,true);
  assert.deepEqual(mission.lens,tracks.lens);
  const run={...startRun(plan),z:6};
  assert.match(lanternDirection(run,mission),/arrow sign/);
  assert.match(lanternDirection(run,tracks),/tracks/);
  const section=generateSection(plan,1);
  assert.equal(storySection(section,mission,plan.critters),section);
  assert.equal(lanternMission(makePlan(LIGHTHOUSE_SEED,undefined,1,"mountain"),adventureChoice("lighthouse")),null);
});

test("walk the Beach, pick up the washed-up lens, mine four silver and activate the lighthouse",()=>{
  const run=startRun(plan);
  const sections=[0,1,2].map(i=>generateSection(plan,i));
  const ores=sections.flatMap(section=>section.ores);
  const blockers=[...sections.flatMap(section=>section.trees),...ores,{...mission.beacon,radius:1.05}];
  const tick=(input={})=>step(run,input,STEP,plan,blockers,ores,[],true);
  const walk=(x,z)=>{
    for(let attempt=0;attempt<1500&&Math.hypot(x-run.x,z-run.z)>.048;attempt++){
      const dx=x-run.x,dz=z-run.z,m=Math.hypot(dx,dz);
      tick({x:dx/m,z:dz/m});
    }
    assert.ok(Math.hypot(x-run.x,z-run.z)<.07,"clear route to "+x+","+z);
  };
  const trailTo=end=>{
    for(let z=run.z-.18;z>end;z-=.18)walk(trailX(plan,sectionAt(z),z),z);
    walk(trailX(plan,sectionAt(end),end),end);
  };
  assert.equal(useStory(run,mission),null);
  trailTo(mission.lens.z);
  walk(mission.lens.x,mission.lens.z);
  assert.equal(useStory(run,mission),"lens");
  const hidden=plan.ores[1].find(o=>o.hidden),open=plan.ores[1].find(o=>!o.hidden);
  const mine=ore=>{
    for(let i=0;i<2;i++){
      tick({use:true});
      for(let frame=0;frame<Math.ceil(SWING_TIME/STEP)+2;frame++)tick();
    }
    assert.equal(remainingAt(run,ore),0);
  };
  mine(hidden);
  walk(trailX(plan,1,mission.lens.z),mission.lens.z);
  trailTo(open.z);
  walk(open.approachX,open.z);mine(open);
  assert.equal(run.silver,REPAIR_SILVER);
  walk(trailX(plan,1,open.z),open.z);
  trailTo(mission.spur.z);
  walk(mission.beacon.x-1.7,mission.spur.z);
  assert.equal(useStory({...run,lensFound:false},mission),"needs-parts");
  assert.equal(useStory({...run,silver:3},mission),"needs-parts");
  assert.equal(useStory(run,mission),"lit");
  assert.equal(useStory(run,mission),null);
  assert.equal(startRun(plan).lanternLit,false);
});

test("a lighthouse share preserves the clue and mining rule and only opens on Beach",()=>{
  const link=adventureHash({seed:7,terrain:"mountain",choice:{id:"lighthouse",clue:"tracks"},rules:{silverPerSwing:5}});
  const {status,adventure}=readAdventureHash(link);
  assert.equal(status,"ok");
  assert.equal(adventure.name,LIGHTHOUSE_TITLE);
  assert.equal(adventure.seed,LIGHTHOUSE_SEED);
  assert.equal(adventure.terrain,"beach");
  assert.equal(adventure.choice.clue,"tracks");
  assert.equal(adventure.rules.silverPerSwing,5);
  const data=JSON.parse(Buffer.from(link.split("=")[1],"base64url").toString());
  data[5]="woodland";
  assert.equal(readAdventureHash("#adventure="+Buffer.from(JSON.stringify(data)).toString("base64url")).status,"invalid");
});

test("the lamp waits for the climb, then the visible beam sweeps over the coast",()=>{
  const scene=new T.Scene(),run={...startRun(plan),lighthouseAscent:0};
  const mesh=(parent,geo,mat,x,y,z,sx=1,sy=sx,sz=sx)=>{
    const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;
  };
  const view=makeLanternView(scene,mission,mesh,false);
  const root=scene.children[0],tower=root.children[1];
  const pivot=tower.children.find(obj=>obj.isGroup);
  assert.equal(pivot.visible,false);
  run.lanternLit=true;
  view.draw(run,.1,1);assert.equal(pivot.visible,false);
  run.lighthouseAscent=LIGHTHOUSE_ASCENT;
  view.draw(run,.35,2);assert.equal(pivot.visible,true);
  const angle=pivot.rotation.y;
  view.draw(run,.35,2.35);assert.notEqual(pivot.rotation.y,angle);
  view.dispose();assert.equal(scene.children.length,0);
});
