import "./style.css";
import {createInput} from "./input.js";
import {createStreamer,districtAt,makePlan,SECTION_COUNT} from "./world.js";
import {startRun,step,STEP,nearestOre,remainingAt} from "./sim.js";
import {createView} from "./view.js";
import {adventureRules} from "./rules.js";

const feedback=document.querySelector("#feedback"),score=document.querySelector("#score");
const district=document.querySelector("#district"),telemetry=document.querySelector("#world-info");
const replay=document.querySelector("#replay"),reroll=document.querySelector("#regenerate");
const mine=document.querySelector("#mine");
const creator=document.querySelector("#creator"), editor=document.querySelector("#creator-form");
const applied=document.querySelector("#applied"), preview=document.querySelector("#hero-preview");
try {
  let plan=makePlan(),stream=createStreamer(plan),run=startRun(plan);
  const view=createView(document.querySelector("#view"),plan);
  const input=createInput();
  let last=performance.now(),carry=0,notice=0,queued=false;
  let blockers=[],ores=[],active=[];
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
    telemetry.textContent="Seed "+plan.seed+" · "+active.length+"/"+SECTION_COUNT+" sections nearby";
  }
  function setText(node,text){if(node.textContent!==text)node.textContent=text;}
  function paint(near){
    setText(district,"Woodland · "+districtAt(run.z));
    setText(score,"Silver: "+run.silver+" / "+plan.goal);
    setText(feedback,run.silver>=plan.goal?messages.done:notice>0?messages[run.result]:
      near&&remainingAt(run,near)>0?"Press E or Mine to gather silver.":
      near?messages.empty:"Follow the trail to the sparkling boulders.");
  }
  function clearTime(){carry=0;last=performance.now();queued=false;}
  function begin(seed,rules=run.rules){
    plan=makePlan(seed);stream=createStreamer(plan);run=startRun(plan,rules);
    input.clear();notice=0;active=[];view.reset();clearTime();
    syncSections();paint(null);paintApplied();view.draw(run,0,null);
  }
  function draftRules(){
    const values=new FormData(editor);
    return adventureRules({hat:values.get("hat"),outfit:values.get("outfit"),silverPerSwing:Number(values.get("yield"))});
  }
  function paintDraft(){
    const draft=draftRules();preview.dataset.hat=draft.hat;preview.dataset.outfit=draft.outfit;
  }
  function paintApplied(){
    setText(applied,"Active rule: up to "+run.rules.silverPerSwing+" silver per swing");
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
    queued ||= state.mine;
    while(carry>=STEP){
      // One tap belongs to one tick even when the frame needs several ticks.
      const action=queued;
      queued=false;
      step(run,{...state,mine:action},STEP,plan,blockers,ores);
      if(action&&run.result!=="start")notice=1.4;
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
  editor.querySelectorAll("select,button").forEach(b=>b.disabled=true);
  document.querySelectorAll("[data-dir]").forEach(b=>b.disabled=true);
  console.error(err);
}
