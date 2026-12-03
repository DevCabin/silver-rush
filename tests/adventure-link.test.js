import test from "node:test";
import assert from "node:assert/strict";
import {adventureHash,adventureName,makeAdventure,readAdventureHash} from "../src/adventure-link.js";
import {makePlan,generateSection} from "../src/world.js";
import {LANTERN_SEED} from "../src/mission.js";
import {startRun} from "../src/sim.js";

const raw={
 name:"  René’s 🏖️ challenge  ",seed:0xffffffff,terrain:"beach",
 choice:{id:"classic",clue:"sign"},
 rules:{hat:"bucket",hatColor:"sky",outfit:"sunset",outfitType:"vest",silverPerSwing:10,
   critters:{chicken:0,pig:2,bear:10,goose:1,raccoon:5},wallet:666},
};
const fromHash=s=>JSON.parse(Buffer.from(s.split("=")[1],"base64url").toString("utf8"));
const asHash=s=>"#adventure="+Buffer.from(JSON.stringify(s)).toString("base64url");

test("the named adventure round-trips including Unicode, maximum seeds and cosmetic loans",()=>{
 const a=makeAdventure(raw),k=adventureHash({...raw,score:99,currentPosition:50});
 assert.ok(k.length<400);
 const decoded=readAdventureHash(k);
 assert.deepEqual(decoded,{status:"ok",adventure:a});
 assert.equal(decoded.adventure.rules.hat,"bucket");
 assert.equal(decoded.adventure.rules.wallet,undefined);
 assert.equal(decoded.adventure.score,undefined);
 assert.equal(a.name,"René’s 🏖️ challenge");
});

test("a fresh visitor gets the same streamed map and starts at zero with full health",()=>{
 const unpacked=readAdventureHash(adventureHash(raw)).adventure;
 const build=a=>makePlan(a.seed,a.rules.critters,a.rules.silverPerSwing,a.terrain);
 const host=build(makeAdventure(raw)), guest=build(unpacked);
 assert.deepEqual(guest,host);
 for(let i=0;i<3;i++)assert.deepEqual(generateSection(guest,i),generateSection(host,i));
 const run=startRun(guest,unpacked.rules);
 assert.equal(run.silver,0);assert.equal(run.hearts,3);assert.equal(run.rules.silverPerSwing,10);
});

test("lantern missions keep their fixed world and the chosen clue",()=>{
 const {adventure}=readAdventureHash(adventureHash({...raw,name:"",choice:{id:"lantern",clue:"tracks"}}));
 assert.equal(adventure.seed,LANTERN_SEED);
 assert.equal(adventure.terrain,"beach");
 assert.equal(adventure.choice.clue,"tracks");
 assert.equal(adventure.name,"Light the Lost Lantern");
});

test("missing, incompatible, and malformed payloads do not silently change the rules",()=>{
 assert.deepEqual(readAdventureHash("#elsewhere"),{status:"absent"});
 for(const h of ["#adventure=", "#adventure=a", "#adventure="+ "A".repeat(1801)])assert.equal(readAdventureHash(h).status,"invalid");
 for(const [i,v] of [[0,2],[1,"bad\nname"],[2,-1],[3,"other"],[4,"fake"],[5,"swamp"],[6,"alien"],[10,7],[11,11],[12,1.5]]){
   const broken=fromHash(adventureHash(raw));broken[i]=v;
   assert.equal(readAdventureHash(asHash(broken)).status,"invalid");
 }
});

test("name length is bounded and a split emoji does not make invalid JSON",()=>{
 const name=adventureName("a".repeat(47)+"🪙");
 assert.equal(name.length,48);
 assert.ok(name.isWellFormed());
 assert.equal(adventureName("a".repeat(47)+" rest"),"a".repeat(47));
});


test("free beanie colors survive a share link without changing its format",()=>{
  for(const hatColor of ["pine","cranberry"]){
    const hash=adventureHash({...raw,rules:{...raw.rules,hat:"beanie",hatColor}});
    const decoded=readAdventureHash(hash);
    assert.equal(fromHash(hash)[0],1);
    assert.equal(decoded.status,"ok");
    assert.equal(decoded.adventure.rules.hat,"beanie");
    assert.equal(decoded.adventure.rules.hatColor,hatColor);
    const invalid=fromHash(hash);
    invalid[6]="cap";
    assert.deepEqual(readAdventureHash(asHash(invalid)),{status:"invalid"});
  }
});


test("legacy Woodland links stay byte-compatible, and new terrain and flock counts round-trip",()=>{
  for(const id of ["classic","lantern","chicks"]){
    const hash=adventureHash({...raw,terrain:"woodland",choice:{id,clue:"tracks"}});
    assert.equal(fromHash(hash)[0],1);
    const archived=fromHash(hash);
    assert.equal(readAdventureHash(asHash(archived)).status,"ok");
    if(id==="chicks")assert.equal(readAdventureHash(asHash(archived)).adventure.choice.chickCount,3);
  }
  for(const terrain of ["woodland","mountain","beach"])for(const chickCount of [1,10]){
    const hash=adventureHash({...raw,terrain,choice:{id:"chicks",clue:"tracks",chickCount}});
    assert.equal(fromHash(hash)[0],2);
    assert.equal(readAdventureHash(hash).adventure.terrain,terrain);
    assert.equal(readAdventureHash(hash).adventure.choice.chickCount,chickCount);
    for(const invalid of [0,11,1.5,"10"]){
      const data=fromHash(hash);data[data.length-1]=invalid;
      assert.equal(readAdventureHash(asHash(data)).status,"invalid");
    }
  }
  for(const terrain of ["mountain","beach"]){
    const hash=adventureHash({...raw,terrain,choice:{id:"lantern",clue:"sign"}});
    assert.equal(fromHash(hash)[0],2);
    assert.equal(readAdventureHash(hash).adventure.terrain,terrain);
    assert.equal(readAdventureHash(hash).adventure.choice.chickCount,undefined);
  }
});
