import test from "node:test";
import assert from "node:assert/strict";
import {LOOK_DEFAULTS,WALLET_KEY,SHOP,availableOptions,pickerOptions,lookColors,normalizeWardrobe,earnSilver,unlockItem,loadWardrobe,saveWardrobe} from "../src/wardrobe.js";
import {startRun,step,STEP} from "../src/sim.js";
import {makePlan,generateSection} from "../src/world.js";

test("starter looks stay free, paid choices are locked until owned",()=>{
  assert.deepEqual(availableOptions("hat",[]).map(o=>o.id),["explorer","cap","beanie"]);
  assert.deepEqual(availableOptions("outfit",[]).map(o=>o.id),["teal","berry","blue"]);
  assert.equal(SHOP.length,6);
  assert.deepEqual(normalizeWardrobe({look:{hat:"bucket",hatColor:"sunrise",outfit:"fern",outfitType:"vest"}}).look,LOOK_DEFAULTS);
  assert.notEqual(lookColors({...LOOK_DEFAULTS,hat:"cap"}).hat,lookColors(LOOK_DEFAULTS).hat);
});
test("every paid look is listed with its price and disabled until bought",()=>{
  const wallet=normalizeWardrobe({balance:50});
  for(const item of SHOP){
    const before=pickerOptions(item.slot,wallet.owned).find(o=>o.id===item.id);
    assert.equal(before.disabled,true);
    assert.equal(before.label,item.name+" · "+item.cost+" silver · Locked");
    const after=unlockItem(wallet,item.key);
    const bought=pickerOptions(item.slot,after.owned).find(o=>o.id===item.id);
    assert.deepEqual(bought,{id:item.id,disabled:false,label:item.name});
  }
  assert.ok(pickerOptions("hat",wallet.owned).some(o=>o.id==="explorer"&&!o.disabled));
});
test("an unlock is affordable, one-time, and auto-selects just its slot",()=>{
  const id="hatColor:sunrise",start=normalizeWardrobe({balance:2,look:{hat:"cap",outfit:"berry"}});
  assert.equal(unlockItem(start,id),start);
  const saved=earnSilver(start,3),paid=unlockItem(saved,id);
  assert.equal(paid.balance,2);
  assert.deepEqual(paid.look,{...LOOK_DEFAULTS,hat:"cap",outfit:"berry",hatColor:"sunrise"});
  assert.equal(unlockItem(paid,id),paid);
  assert.equal(unlockItem(paid,"constructor"),paid);
  assert.equal(earnSilver(paid,-1),paid);
  assert.equal(earnSilver(paid,Infinity),paid);
  assert.notEqual(lookColors(saved.look).hat,lookColors(paid.look).hat);
});
test("mine exact silver once, save across replay, keep hunt score independent of spending",()=>{
  const plan=makePlan(),run=startRun(plan,{silverPerSwing:3});
  const [node]=generateSection(plan,1).ores;
  let wallet=normalizeWardrobe({balance:1});
  run.x=node.x;run.z=node.z+1.55;
  const mine=()=>{const before=run.silver;step(run,{use:true},STEP,plan,[],[node]);wallet=earnSilver(wallet,run.silver-before);};
  mine();
  assert.equal(wallet.balance,3);
  mine();run.swing=0;mine();
  assert.equal(wallet.balance,3);
  wallet=unlockItem(wallet,"hatColor:sunrise");
  assert.equal(run.silver,2);
  assert.equal(wallet.balance,0);
  const replay=startRun(plan,run.rules);
  assert.equal(replay.silver,0);
  assert.equal(replay.rules.hatColor,"original");
  const changed=startRun(plan,wallet.look);
  assert.equal(changed.rules.hatColor,"sunrise");
  assert.deepEqual(wallet.owned,["hatColor:sunrise"]);
});
test("browser storage round trips and bad or unavailable storage degrades safely",()=>{
  const memory=new Map(),storage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
  const loaded=unlockItem(earnSilver(loadWardrobe(storage),13),"outfitType:vest");
  assert.equal(saveWardrobe(storage,loaded),true);
  assert.deepEqual(loadWardrobe(storage),loaded);
  storage.setItem(WALLET_KEY,'not-json');
  assert.deepEqual(loadWardrobe(storage),normalizeWardrobe(null));
  storage.setItem(WALLET_KEY,JSON.stringify({balance:-5,owned:["outfit:fern","bogus","outfit:fern"],look:{outfit:"fern",hat:"bucket"}}));
  assert.deepEqual(loadWardrobe(storage),{balance:0,owned:["outfit:fern"],look:{...LOOK_DEFAULTS,outfit:"fern"}});
  assert.equal(saveWardrobe(null,loaded),false);
  assert.deepEqual(loadWardrobe(null),normalizeWardrobe(null));
});
