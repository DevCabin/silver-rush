import "./style.css";
import {createInput} from "./input.js";
import {createStreamer,districtAt,makePlan,SECTION_COUNT} from "./world.js";
import {startRun,step,STEP,nearestOre,remainingAt} from "./sim.js";
import {createView} from "./view.js";
import {adventureRules,CRITTER_KINDS} from "./rules.js";
import {ANIMALS,HEARTS,SWORD_REACH,loadAnimals,nearbyAnimal} from "./animals.js";

const feedback=document.querySelector("#feedback"),score=document.querySelector("#score");
const district=document.querySelector("#district"),telemetry=document.querySelector("#world-info");
const replay=document.querySelector("#replay"),reroll=document.querySelector("#regenerate");
const mine=document.querySelector("#mine"), hearts=document.querySelector("#hearts");
const animalInfo=document.querySelector("#animal-info");
const hotbar=[...document.querySelectorAll("[data-tool]")];
const creator=document.querySelector("#creator"), editor=document.querySelector("#creator-form");
const applied=document.querySelector("#applied"), critterCount=document.querySelector("#critter-count"), preview=document.querySelector("#hero-preview");
try {
  let plan=makePlan(),stream=createStreamer(plan),run=startRun(plan);
  const view=createView(document.querySelector("#view"),plan);
  const input=createInput();
  let last=performance.now(),carry=0,notice=0,queued=false;
  let blockers=[],ores=[],animals=[],active=[];
  const messages={
    far:"Get close to a sparkling boulder first.",
    hit:"Silver found! Swing again.",
    depleted:"Boulder cleared! Keep following the trail.",
    done:"Silver Hunt complete! Replay this world or regenerate a new one.",
    empty:"This boulder is empty. Follow the trail to the next one."
  };
  function syncSections(){
    const change=stream.update(run.z);
    if(active.length&&!change.added.length&&!change.removed.length)return;
    view.changeSections(change);
    active=change.sections;
    ores=active.flatMap(s=>s.ores);
    blockers=[...active.flatMap(s=>s.trees),...ores];
    animals=loadAnimals(run,active.flatMap(s=>s.enemies));
    telemetry.textContent="Seed "+plan.seed+" · "+active.length+"/"+SECTION_COUNT+" sections nearby";
  }
  function setText(node,text){if(node.textContent!==text)node.textContent=text;}
  function paint(near){
    setText(district,"Woodland · "+districtAt(run.z));
    setText(score,"Silver: "+run.silver+" / "+plan.goal);
    setText(hearts,"♥".repeat(run.hearts)+"♡".repeat(HEARTS-run.hearts));
    const heartLabel=run.hearts+" of "+HEARTS+" hearts";
    if(hearts.getAttribute("aria-label")!==heartLabel)hearts.setAttribute("aria-label",heartLabel);
    const animal=nearbyAnimal(run,animals,6),name=animal && ANIMALS[animal.kind].name;
    setText(animalInfo,name?(animal.alert?"Watch out: ":"Nearby: ")+name:"");
    const combat={
      swordMiss:"Get closer to an animal to shoo it.",
      shooHit:run.resultName+" is getting spooked!",
      shooed:run.resultName+" ran away!",
      bumped:run.resultName+" bumped you! Get some space.",
      retreated:"Back at the Trailhead with all your silver."
    };
    const hint=run.tool==="sword"?
      (animal && Math.hypot(run.x-animal.x,run.z-animal.z)<=SWORD_REACH?"Press E or Shoo to swing your toy sword.":"Toy sword equipped. Press 1 for the pickaxe."):
      near&&remainingAt(run,near)>0?"Press E or Mine to gather silver.":
      near?messages.empty:"Follow the trail to the sparkling boulders.";
    setText(feedback,notice>0&&combat[run.result]?combat[run.result]:
      run.silver>=plan.goal?messages.done:notice>0&&messages[run.result]?messages[run.result]:hint);
    for(const button of hotbar){
      const pressed=String(button.dataset.tool===run.tool);
      if(button.getAttribute("aria-pressed")!==pressed)button.setAttribute("aria-pressed",pressed);
    }
    setText(mine,run.tool==="sword"?"Shoo · E":"Mine · E");
  }
  function clearTime(){carry=0;last=performance.now();queued=false;}
  function begin(seed,rules=run.rules){
    const chosen=adventureRules(rules);
    plan=makePlan(seed,chosen.critters);stream=createStreamer(plan);run=startRun(plan,chosen);
    input.clear();notice=0;active=[];view.reset();clearTime();
    syncSections();paint(null);paintApplied();view.draw(run,0,null);
  }
  function draftRules(){
    const values=new FormData(editor);
    const critters=Object.fromEntries(CRITTER_KINDS.map(kind=>[kind,Number(values.get(kind))]));
    return adventureRules({hat:values.get("hat"),outfit:values.get("outfit"),silverPerSwing:Number(values.get("yield")),critters});
  }
  function paintDraft(){
    const draft=draftRules();preview.dataset.hat=draft.hat;preview.dataset.outfit=draft.outfit;
  }
  function paintApplied(){
    setText(applied,"Active rule: up to "+run.rules.silverPerSwing+" silver per swing");
    const count=Object.values(plan.critters).reduce((total,n)=>total+n,0);
    setText(critterCount,count===0?"Critters this run: none":"Critters this run: "+count);
  }
  editor.addEventListener("change",paintDraft);
  editor.addEventListener("submit",event=>{
    event.preventDefault();
    begin(plan.seed,draftRules());
    creator.open=false;
    creator.querySelector("summary").focus();
  });
  paintDraft();paintApplied();
  replay.addEventListener("click",()=>begin(plan.seed));
  reroll.addEventListener("click",()=>{
    let next=crypto.getRandomValues(new Uint32Array(1))[0];
    if(next===plan.seed)next=(next+1)>>>0;
    begin(next);
  });
  document.addEventListener("visibilitychange",clearTime);
  window.addEventListener("blur",clearTime);
  syncSections();paint(null);
  function frame(now){
    const dt=Math.max(0,Math.min((now-last)/1000,.05));last=now;carry+=dt;
    const state=input.sample();
    queued ||= state.use;
    if(state.tool)run.tool=state.tool;
    while(carry>=STEP){
      // One tap belongs to one tick even when the frame needs several ticks.
      const action=queued;
      queued=false;
      const before=run.hearts,beforeGuard=run.guard;
      if(run.result==="retreated"||run.result==="bumped")run.result=notice>0?run.result:"start";
      step(run,{...state,use:action},STEP,plan,blockers,ores,animals);
      if(action&&run.result!=="start"||run.hearts!==before)notice=1.6;
      if(run.result==="retreated"&&run.guard>beforeGuard){
        view.recenter();
        syncSections();
      }
      carry-=STEP;
    }
    syncSections();
    notice=Math.max(0,notice-dt);
    const near=nearestOre(run,ores);
    paint(near);view.draw(run,dt,near);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}catch(err){
  const error=document.querySelector("#error");
  error.hidden=false;
  error.textContent="The 3D view could not start. Try opening this in a current Chrome, Edge, or Safari browser with graphics acceleration enabled.";
  replay.disabled=true;reroll.disabled=true;mine.disabled=true;
  editor.querySelectorAll("select,input,button").forEach(b=>b.disabled=true);
  hotbar.forEach(b=>b.disabled=true);
  document.querySelectorAll("[data-dir]").forEach(b=>b.disabled=true);
  console.error(err);
}
