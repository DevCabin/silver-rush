import "./style.css";
import {createInput} from "./input.js";
import {createSound,footsteps} from "./sound.js";
import {createWardrobeUI} from "./wardrobe-ui.js";
import {createStreamer,districtAt,makePlan,SECTION_COUNT,DEFAULT_SEED,nextMapSeed} from "./world.js";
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
const game=document.querySelector("#game"), start=document.querySelector("#start");
const resume=document.querySelector("#resume"), error=document.querySelector("#error");
let draftSeed=DEFAULT_SEED, plan, stream, run, view, playing=false, frameId=null;

const input=createInput();
const sounds=createSound(document.querySelector("#sound")),feet=footsteps();
const wardrobe=createWardrobeUI(editor,preview);
let last=performance.now(),carry=0,notice=0,queued=false;
let blockers=[],ores=[],animals=[],active=[];
const messages={
  far:"Get close to a sparkling boulder first.",
  hit:"Silver found! Swing again.",
  depleted:"Boulder cleared! Keep following the trail.",
  done:"Silver Hunt complete! Replay this world or edit your adventure.",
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
    near?messages.empty:"Follow the trail, then search the woods for hidden silver.";
  setText(feedback,notice>0&&combat[run.result]?combat[run.result]:
    run.silver>=plan.goal?messages.done:notice>0&&messages[run.result]?messages[run.result]:hint);
  for(const button of hotbar){
    const pressed=String(button.dataset.tool===run.tool);
    if(button.getAttribute("aria-pressed")!==pressed)button.setAttribute("aria-pressed",pressed);
  }
  setText(mine,run.tool==="sword"?"Shoo · E":"Mine · E");
}
function clearTime(){carry=0;last=performance.now();queued=false;feet.reset();}
function showGame(){
  sounds.unlock();
  creator.hidden=true;game.hidden=false;view.resize();
  input.setEnabled(true);clearTime();
  playing=true;
  frameId=requestAnimationFrame(frame);
  document.querySelector("#play-title").focus({preventScroll:true});window.scrollTo(0,0);
}
function showSetup(){
  playing=false;cancelAnimationFrame(frameId);frameId=null;
  input.setEnabled(false);clearTime();
  game.hidden=true;creator.hidden=false;
  resume.hidden=false;
  document.querySelector("#launch-note").textContent="Start a fresh run with these choices, or resume without applying them.";
  start.textContent="Start new run";
  document.querySelector("#setup-title").focus({preventScroll:true});window.scrollTo(0,0);
}
function begin(seed,rules=draftRules()){
  const next=makePlan(seed,rules.critters);
  if(!view){
    // The canvas needs a measured host, but setup should stay usable without WebGL.
    game.hidden=false;
    try{view=createView(document.querySelector("#view"),next);}
    catch(err){
      game.hidden=true;error.hidden=false;
      error.textContent="The 3D view couldn’t start. Try a current Chrome, Edge, or Safari browser with graphics acceleration enabled.";
      console.error(err);return;
    }
  }
  error.hidden=true;
  plan=next;stream=createStreamer(plan);run=startRun(plan,rules);
  notice=0;active=[];view.reset(plan.layout);
  syncSections();paint(null);paintApplied();
  if(!playing)showGame();
  else{input.setEnabled(true);clearTime();}
  view.draw(run,0,null);
}
function draftRules(){
  const values=new FormData(editor);
  const critters=Object.fromEntries(CRITTER_KINDS.map(kind=>[kind,Number(values.get(kind))]));
  return adventureRules({...wardrobe.look(),silverPerSwing:Number(values.get("yield")),critters});
}
function paintMap(){
  // Use the same lightweight plan as play; stashes are intentionally not shown.
  const map=makePlan(draftSeed),{minX,maxX,minZ,maxZ}=map.bounds;
  const sx=176/(maxX-minX),sy=93/(maxZ-minZ);
  const x=n=>12+sx*(n-minX),y=n=>6+sy*(n-minZ);
  const points=map.routes.flat().map(([wx,wz])=>[x(wx),y(wz)].join(" "));
  document.querySelector("#preview-trail").setAttribute("d","M"+points.join(" L"));
  const swatch=color=>"#"+color.toString(16).padStart(6,"0");
  document.querySelector("#preview-ground").setAttribute("fill",swatch(map.layout.ground));
  document.querySelectorAll(".preview-glade").forEach((ellipse,i)=>{
    const glade=map.glades[i];
    for(const [key,value] of Object.entries({cx:x(glade.x),cy:y(glade.z),rx:sx*glade.rx,ry:sy*glade.rz,fill:swatch(map.layout.patch)}))
      ellipse.setAttribute(key,value);
  });
  const spawn=document.querySelector("#preview-spawn");
  spawn.setAttribute("cx",x(map.spawn.x));spawn.setAttribute("cy",y(map.spawn.z));
  setText(document.querySelector("#layout-name"),map.layout.name);
  setText(document.querySelector("#seed-label"),"Map "+draftSeed);

}
function paintApplied(){
  setText(document.querySelector("#active-layout"),plan.layout.name);
  setText(applied,"Active rule: up to "+run.rules.silverPerSwing+" silver per swing");
  const count=Object.values(plan.critters).reduce((total,n)=>total+n,0);
  setText(critterCount,count===0?"Critters this run: none":"Critters this run: "+count);
}
editor.addEventListener("submit",event=>{
  event.preventDefault();
  if(!playing)begin(draftSeed);
});
paintMap();
replay.addEventListener("click",()=>begin(plan.seed,run.rules));
resume.addEventListener("click",showGame);
document.querySelector("#edit").addEventListener("click",showSetup);
reroll.addEventListener("click",()=>{
  draftSeed=nextMapSeed(draftSeed,crypto.getRandomValues(new Uint32Array(1))[0]);
  paintMap();
});
document.addEventListener("visibilitychange",clearTime);
window.addEventListener("blur",clearTime);
function frame(now){
  if(!playing)return;
  const dt=Math.max(0,Math.min((now-last)/1000,.05));last=now;carry+=dt;
  const state=input.sample();
  queued ||= state.use;
  if(state.tool)run.tool=state.tool;
  while(carry>=STEP){
    // One tap belongs to one tick even when the frame needs several ticks.
    const action=queued;
    queued=false;
    const before=run.hearts,beforeGuard=run.guard,beforeSilver=run.silver,beforeX=run.x,beforeZ=run.z;
    if(run.result==="retreated"||run.result==="bumped")run.result=notice>0?run.result:"start";
    step(run,{...state,use:action},STEP,plan,blockers,ores,animals);
    if(run.effect)sounds.play(run.effect);
    if(run.silver>beforeSilver)wardrobe.earn(run.silver-beforeSilver);
    if(action&&run.result!=="start"||run.hearts!==before)notice=1.6;
    if(run.result==="retreated"&&run.guard>beforeGuard){
      feet.reset();view.recenter();
      syncSections();
    }else if(feet.moved(Math.hypot(run.x-beforeX,run.z-beforeZ)))sounds.play("step");
    carry-=STEP;
  }
  syncSections();
  notice=Math.max(0,notice-dt);
  const near=nearestOre(run,ores);
  paint(near);view.draw(run,dt,near);
  frameId=requestAnimationFrame(frame);
}
