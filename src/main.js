import {MAP_THIEF_TITLE,MAP_THIEF_SEED,MAP_THIEF_REWARD,mapThiefMission,startMapThief,mapThiefClue,nearbyMapThief,useMapThief} from "./map-thief.js";
import {adventureHash,adventureName,readAdventureHash} from "./adventure-link.js";
import {terrainProfile,terrainTheme} from "./terrain.js";
import "./style.css";
import {createInput} from "./input.js";
import {createSound,footsteps} from "./sound.js";
import {createWardrobeUI,garmentIcon} from "./wardrobe-ui.js";
import {createWorkshopUI} from "./workshop-ui.js";
import {createStreamer,districtAt,makePlan,generateSection,SECTION_COUNT,DEFAULT_SEED,WORLD_BOUNDS,nextMapSeed} from "./world.js";
import {startRun,step,STEP,nearestOre,remainingAt} from "./sim.js";
import {createView} from "./view.js";
import {adventureRules,CRITTER_KINDS} from "./rules.js";
import {LANTERN_SEED,LANTERN_TITLE,LIGHTHOUSE_SEED,LIGHTHOUSE_TITLE,LIGHTHOUSE_ASCENT,isBeachStory,CLASSIC_TITLE,REPAIR_SILVER,DEFAULT_CHICK_COUNT,adventureChoice,lanternMission,storySection,nearbyStory,useStory,lanternDirection} from "./mission.js";
import {CHICKS_SEED,CHICKS_TITLE,chickMission,startRescue,updateRescue,rescueDirection} from "./chick-rescue.js";
import {ANIMALS,HEARTS,SWORD_REACH,loadAnimals,nearbyAnimal} from "./animals.js";

const feedback=document.querySelector("#feedback"),score=document.querySelector("#score");
const district=document.querySelector("#district"),telemetry=document.querySelector("#world-info");
const replay=document.querySelector("#replay"),reroll=document.querySelector("#regenerate");
const mine=document.querySelector("#mine"), hearts=document.querySelector("#hearts");
const heartIcons=[...hearts.children];
const animalInfo=document.querySelector("#animal-info");
const hotbar=[...document.querySelectorAll("[data-tool]")];
const creator=document.querySelector("#creator"), editor=document.querySelector("#creator-form");
const applied=document.querySelector("#applied"), critterCount=document.querySelector("#critter-count"), preview=document.querySelector("#hero-preview");
const game=document.querySelector("#game"), start=document.querySelector("#start");
const resume=document.querySelector("#resume"), error=document.querySelector("#error");
const terrainInput=document.querySelector("#terrain-choice"),terrainNote=document.querySelector("#terrain-note");
const choiceInput=document.querySelector("#mission-choice"),clueInput=document.querySelector("#mission-clue"),chickCountInput=document.querySelector("#chick-count");
const hotbarPanel=document.querySelector(".hotbar"),toolKeys=document.querySelector("#tool-keys");
const complete=document.querySelector("#mission-complete"),postcard=document.querySelector("#mission-postcard");
const title=document.querySelector("#play-title"),goalText=document.querySelector("#active-goal"),lensStatus=document.querySelector("#lens-status");
let draftTerrain="woodland",draftSeed=DEFAULT_SEED, plan, stream, run, view, playing=false, frameId=null,choice,mission,rescue,treasure;
let storyNotice="",runName="",incoming=null,sharedRun=false;
const huntDone=()=>choice?.id==="classic"&&run.silver>=plan.goal;
const finished=()=>Boolean(run?.lanternLit||run?.rescue?.complete||run?.treasure?.complete||huntDone());
const storySeed=chosen=>chosen.id==="lighthouse"?LIGHTHOUSE_SEED:chosen.id==="lantern"?LANTERN_SEED:chosen.id==="chicks"?CHICKS_SEED:chosen.id==="map-thief"?MAP_THIEF_SEED:null;
const peaceful=()=>Boolean(rescue||treasure||mission?.lighthouse);
const beaconName=()=>mission?.lighthouse?"lighthouse":"beacon";
const lightAction=()=>mission?.lighthouse?"Climb & light":"Light beacon";
const byId=id=>document.getElementById(id);
const shared=byId("shared"),sharedTitle=byId("shared-title"),sharedError=byId("shared-error");
const edit=byId("edit"),nameInput=byId("adventure-name"),shareResult=byId("share-result");
const shareStatus=byId("share-status"),shareURL=byId("adventure-url");
const mapCard=byId("treasure-map"),mapStatus=byId("map-status"),mapIcon=byId("map-clue-icon");
const mapTiles=[...byId("map-pieces").children],crabCelebration=byId("crab-celebration");
const hideShare=()=>{shareResult.hidden=true;shareURL.value="";};

const input=createInput();
const sounds=createSound(document.querySelector("#sound")),feet=footsteps();
const workshop=createWorkshopUI(editor,garmentIcon);
const wardrobe=createWardrobeUI(editor,preview,workshop.refresh,workshop.focus);
let last=performance.now(),carry=0,notice=0,queued=false;
let blockers=[],ores=[],animals=[],active=[];
const messages={
  far:"Get close to a sparkling boulder first.",
  hit:"Silver found! Swing again.",
  depleted:"Boulder cleared! Keep following the trail.",
  empty:"This boulder is empty. Follow the trail to the next one."
};
function syncSections(){
  const change=stream.update(run.z);
  if(active.length&&!change.added.length&&!change.removed.length)return;
  view.changeSections(change);
  active=change.sections;
  ores=active.flatMap(s=>s.ores);
  blockers=[...active.flatMap(s=>s.trees),...ores];
  if(mission)blockers.push({...mission.beacon,radius:1.05});
  if(rescue)blockers.push({x:rescue.coop.x+2.45,z:rescue.coop.z-.35,radius:.80});
  animals=loadAnimals(run,active.flatMap(s=>s.enemies));
  telemetry.textContent="Seed "+plan.seed+" · "+active.length+"/"+SECTION_COUNT+" sections nearby";
}
function setText(node,text){if(node.textContent!==text)node.textContent=text;}
function paint(near){
  setText(district,terrainProfile(plan.terrain).name+" · "+districtAt(run.z,plan.terrain));
  setText(score,treasure?"Map pieces: "+run.treasure.pieces+" / 3":rescue?"Chicks home: "+run.rescue.home+" / "+run.rescue.chicks.length:mission?"Repair silver: "+Math.min(run.silver,REPAIR_SILVER)+" / "+REPAIR_SILVER:"Silver: "+run.silver+" / "+plan.goal);
  lensStatus.hidden=!mission&&!rescue;
  if(mission)setText(lensStatus,run.lensFound?"Lens: found":"Lens: missing");
  if(rescue)setText(lensStatus,"Following: "+(run.rescue.found-run.rescue.home));
  postcard.hidden=!mission||run.z<7||run.lanternLit;
  heartIcons.forEach((icon,i)=>{
    const fill=run.hearts>=i+1?"full":run.hearts>i?"half":"empty";
    if(icon.dataset.fill!==fill)icon.dataset.fill=fill;
  });
  const heartLabel=run.hearts+" of "+HEARTS+" hearts";
  if(hearts.getAttribute("aria-label")!==heartLabel)hearts.setAttribute("aria-label",heartLabel);
  const animal=nearbyAnimal(run,animals,6),name=animal && ANIMALS[animal.kind].name;
  setText(animalInfo,name?(animal.alert?"Watch out: ":"Nearby: ")+name:"");
  const combat={
    swordMiss:"Get closer to an animal to shoo it.",
    shooHit:run.resultName+" is getting spooked!",
    shooed:run.resultName+" ran away! Walk over the heart to heal.",
    healed:"Heart collected!",
    bumped:run.resultName+" bumped you! Get some space.",
    retreated:"Back at the Trailhead with all your silver."
  };
  const target=nearbyStory(run,mission);
  const hint=run.tool==="sword"?
    (animal && Math.hypot(run.x-animal.x,run.z-animal.z)<=SWORD_REACH?"Press E or Shoo to swing your toy sword.":"Toy sword equipped. Press 1 for the pickaxe."):
    near&&remainingAt(run,near)>0?"Press E or Mine to gather silver.":
    near?messages.empty:"Follow the trail, then search off the trail for hidden silver.";
  if(treasure){
    const progress=run.treasure,clue=mapThiefClue(progress);
    const ready=nearbyMapThief(progress,treasure,run);
    mapCard.classList.toggle("assembled",progress.pieces===3);
    mapTiles.forEach((tile,i)=>tile.classList.toggle("found",i<progress.pieces));
    setText(mapStatus,progress.pieces===3?"Map complete":progress.pieces+" of 3 map pieces");
    setText(mapIcon,choice.clue==="tracks"&&progress.pieces<3?"":clue.icon);
    setText(feedback,storyNotice&&notice>0?storyNotice:ready?
      (progress.pieces===3?"Press E or Dig to uncover the treasure.":"Press E or Pick up to take the map scrap."):
      choice.clue==="tracks"?clue.riddle:clue.picture);
  }else if(rescue)setText(feedback,storyNotice&&notice>0?storyNotice:rescueDirection(run.rescue,rescue,run));
  else if(mission){
    const storyHint=target==="lens"?"Press E or Pick up lens to take the missing lens.":
      target==="beacon"?(run.lensFound&&run.silver>=REPAIR_SILVER?"Press E or "+lightAction()+" to restore it.":"Press E or Check "+beaconName()+" to see what it needs."):
      near&&remainingAt(run,near)>0&&run.tool==="pickaxe"&&run.silver<REPAIR_SILVER?
        "Press E or Mine to gather repair silver.":lanternDirection(run,mission);
    setText(feedback,storyNotice&&notice>0?storyNotice:
      notice>0&&combat[run.result]?combat[run.result]:
      storyHint);
  }else setText(feedback,notice>0&&combat[run.result]?combat[run.result]:
    notice>0&&messages[run.result]?messages[run.result]:hint);
  for(const button of hotbar){
    const pressed=String(button.dataset.tool===run.tool);
    if(button.getAttribute("aria-pressed")!==pressed)button.setAttribute("aria-pressed",pressed);
  }
  setText(mine,treasure?(run.treasure.pieces===3?"Dig · E":"Pick up · E"):target==="lens"?"Pick up lens · E":target==="beacon"?
    (run.lensFound&&run.silver>=REPAIR_SILVER?lightAction()+" · E":"Check "+beaconName()+" · E"):
    run.tool==="sword"?"Shoo · E":"Mine · E");
  mine.disabled=finished()||Boolean(treasure&&!nearbyMapThief(run.treasure,treasure,run));
  feedback.hidden=finished();
}
function clearTime(){carry=0;last=performance.now();queued=false;feet.reset();}
function showGame(){
  sounds.unlock();
  creator.hidden=true;shared.hidden=true;game.hidden=false;view.resize();
  input.setEnabled(true);clearTime();
  playing=true;
  frameId=requestAnimationFrame(frame);
  document.querySelector("#play-title").focus({preventScroll:true});window.scrollTo(0,0);
}
function showSetup(){
  wardrobe.sync();
  playing=false;cancelAnimationFrame(frameId);frameId=null;
  input.setEnabled(false);clearTime();
  game.hidden=true;creator.hidden=false;
  resume.hidden=finished();
  document.querySelector("#launch-note").textContent=finished()?
    "Change the clue or critters and give someone else a turn.":"Start a fresh run with these choices, or resume without applying them.";
  start.textContent="Start new run";
  document.querySelector("#setup-title").focus({preventScroll:true});window.scrollTo(0,0);
}
function draftChoice(){return adventureChoice(choiceInput.value,clueInput.value,Number(chickCountInput.value));}
const selectedTerrain=chosen=>isBeachStory(chosen.id)?"beach":draftTerrain;
const chickLabel=count=>count+" "+(count===1?"chick":"chicks");
function begin(seed,rules=draftRules(),chosen=draftChoice(),terrain=selectedTerrain(chosen),name=adventureName(nameInput.value),fromLink=false){
  const next=makePlan(storySeed(chosen)??seed,rules.critters,rules.silverPerSwing,isBeachStory(chosen.id)?"beach":terrain);
  if(!view){
    // The canvas needs a measured host, but setup should stay usable without WebGL.
    game.hidden=false;
    try{view=createView(document.querySelector("#view"));}
    catch(err){
      game.hidden=true;
      const message=fromLink?sharedError:error;
      message.hidden=false;
      message.textContent="The 3D view couldn’t start. Try a current Chrome, Edge, or Safari browser with graphics acceleration enabled.";
      console.error(err);return;
    }
  }
  error.hidden=true;sharedError.hidden=true;
  runName=name;sharedRun=fromLink;
  setText(edit,fromLink?"Back to adventure":"Edit adventure");
  byId("remix").textContent=fromLink?"Back to adventure":"Remix adventure";
  plan=next;choice=chosen;mission=lanternMission(plan,choice);rescue=chickMission(plan,choice);treasure=mapThiefMission(plan,choice);
  stream=createStreamer(plan,(p,i)=>storySection(generateSection(p,i),mission,p.critters));
  run=startRun(plan,rules);
  run.rescue=startRescue(rescue,run);
  run.treasure=startMapThief(treasure);
  run.lighthouseAscent=0;
  hearts.hidden=hotbarPanel.hidden=peaceful();
  toolKeys.hidden=Boolean(rescue||mission?.lighthouse);mine.hidden=Boolean(rescue);
  mapCard.hidden=!treasure;crabCelebration.hidden=!treasure;
  setText(byId("tool-action-label"),treasure?"Pick up or dig":"Use tool");
  complete.hidden=true;byId("finish-wardrobe").hidden=choice.id!=="classic";
  storyNotice="";notice=0;active=[];
  setText(title,runName||(treasure?MAP_THIEF_TITLE:rescue?CHICKS_TITLE:mission?.lighthouse?LIGHTHOUSE_TITLE:mission?LANTERN_TITLE:CLASSIC_TITLE));
  setText(goalText,treasure?"Find the torn treasure map":rescue?"Bring "+chickLabel(rescue.chicks.length)+" to the coop":mission?"Restore the "+beaconName():"Gather 10 silver");
  if(mission){
    setText(byId("postcard-district"),mission.districts[2]);
    postcard.setAttribute("aria-label","The "+beaconName()+" at "+mission.districts[2]+" has gone dark");
    setText(byId("postcard-caption"),mission.lighthouse?"The lighthouse is dark.":"The beacon is dark.");
  }
  setText(byId("finish-title"),treasure?"Treasure found!":rescue?(rescue.chicks.length===1?"The chick is safe!":"All "+rescue.chicks.length+" chicks are safe!"):mission?.lighthouse?"The lighthouse is shining!":"The beacon is lit!");
  setText(byId("finish-detail"),treasure?"You found "+MAP_THIEF_REWARD+" silver and earned Captain Clack’s crab hat. It’s in your wardrobe!":rescue?"You brought "+(rescue.chicks.length===1?"the chick":"every chick")+" back to the coop at "+rescue.homeDistrict+".":mission?.lighthouse?"You fitted the lens and repaired the lamp. Watch its beam sweep the coast!":"You brought the "+terrainProfile(plan.terrain).name+" trail back to life.");
  view.reset(plan,mission,plan.critters.goose>0&&!mission?.lighthouse,rescue,treasure);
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
  const choice=draftChoice(),lantern=choice.id==="lantern",chicks=choice.id==="chicks",mapThief=choice.id==="map-thief",lighthouse=choice.id==="lighthouse",story=lantern||chicks||mapThief||lighthouse,terrain=selectedTerrain(choice);
  const profile=terrainProfile(terrain);
  const map=makePlan(storySeed(choice)??draftSeed,undefined,1,terrain);
  const {minX,maxX,minZ,maxZ}=WORLD_BOUNDS;
  terrainInput.value=terrain;
  terrainInput.disabled=isBeachStory(choice.id);
  setText(clueInput.options[0],mapThief?"Picture clues":"Clue in plain sight");
  setText(clueInput.options[1],mapThief?"Riddles":"Follow the tracks");
  setText(terrainNote,mapThief?"Captain Clack only steals maps on the Beach.":lighthouse?"The lighthouse adventure takes place on the Beach.":story?"Each terrain has a fixed trail for this story.":"Each terrain has its own routes. Reroll for a different map.");
  const sx=176/(maxX-minX),sy=93/(maxZ-minZ);
  const x=n=>12+sx*(n-minX),y=n=>6+sy*(n-minZ);
  const points=map.routes.flat().map(([wx,wz])=>[x(wx),y(wz)].join(" "));
  document.querySelector("#preview-trail").setAttribute("d","M"+points.join(" L"));
  const swatch=color=>"#"+color.toString(16).padStart(6,"0");
  document.querySelector(".map-preview").setAttribute("aria-label",profile.name+" trail preview");
  const water=document.querySelector("#preview-water");
  const shore=terrain==="beach"?x(map.bounds.maxX):200;
  water.setAttribute("x",shore);
  water.setAttribute("width",200-shore);
  document.querySelector("#preview-trail").setAttribute("stroke",terrain==="woodland"?"#ffe28d":swatch(profile.trail));
  document.querySelector("#preview-ground").setAttribute("fill",swatch(map.layout.ground));
  document.querySelectorAll(".preview-glade").forEach((ellipse,i)=>{
    const glade=map.glades[i];
    for(const [key,value] of Object.entries({cx:x(glade.x),cy:y(glade.z),rx:sx*glade.rx,ry:sy*glade.rz,fill:swatch(map.layout.patch)}))
      ellipse.setAttribute(key,value);
  });
  const spawn=document.querySelector("#preview-spawn");
  spawn.setAttribute("cx",x(map.spawn.x));spawn.setAttribute("cy",y(map.spawn.z));
  setText(document.querySelector("#layout-name"),map.layout.name);
  setText(document.querySelector("#seed-label"),"Map "+map.seed);
  reroll.hidden=story;
  byId("mining-rule").hidden=chicks||mapThief;
  byId("chick-count-field").hidden=!chicks;
  setText(byId("critter-note"),mapThief?"Choose friendly animals. Captain Clack always appears.":lighthouse?"Choose friendly wildlife. No animals will chase you.":chicks?"Choose 0–10 of each friendly animal. Rescue chicks are set separately above.":"Choose 0–10 of each. All zeros make a peaceful hunt.");
  document.querySelector("#clue-field").hidden=!story;
  document.querySelector("#mission-map-note").hidden=!story;
  setText(document.querySelector("#mission-brief"),mapThief?"Captain Clack stole the map! Pick picture clues or riddles. No timer, no fighting.":lighthouse?"The lighthouse went dark in a storm. Follow the clues to its washed-up lens, then mine silver for the repair. No timer, no fighting.":chicks?"Follow the clues to find "+chickLabel(choice.chickCount)+", then guide "+(choice.chickCount===1?"it":"them")+" into the marked coop at "+profile.districts[0]+". Wildlife here is friendly.":lantern?
    "The ridge beacon has gone dark. Find its missing lens and mine four silver to get it shining again.":
    "Explore "+profile.name+" and gather ten silver. There’s a hidden boulder in each mining district.");
  setText(document.querySelector("#setup-goal"),mapThief?"Find three map scraps and dig up the treasure.":lighthouse?"Find the lens, mine 4 silver, and light the lighthouse.":chicks?"Find "+chickLabel(choice.chickCount)+" and lead "+(choice.chickCount===1?"it":"them")+" home.":lantern?"Find the lens, mine 4 silver, and light the beacon.":"Gather 10 silver.");
  workshop.refresh();
}
function paintApplied(){
  setText(document.querySelector("#active-layout"),plan.layout.name);
  setText(applied,mission?.lighthouse?"Friendly wildlife · up to "+run.rules.silverPerSwing+" silver per swing":peaceful()?"Wildlife will wander, but won’t chase you.":"Active rule: up to "+run.rules.silverPerSwing+" silver per swing");
  const count=Object.values(plan.critters).reduce((total,n)=>total+n,0);
  setText(critterCount,count===0?"Critters this run: none":"Critters this run: "+count);
}
editor.addEventListener("submit",event=>{
  event.preventDefault();
  if(!playing)begin(draftSeed);
});
paintMap();
choiceInput.addEventListener("change",paintMap);
chickCountInput.addEventListener("change",paintMap);
terrainInput.addEventListener("change",()=>{draftTerrain=terrainTheme(terrainInput.value);paintMap();});
replay.addEventListener("click",()=>{begin(plan.seed,run.rules,choice,plan.terrain,runName,sharedRun);title.focus({preventScroll:true});});
document.querySelector("#remix").addEventListener("click",()=>{
  if(sharedRun){showShared();return;}
  choiceInput.value=choice.id;clueInput.value=choice.clue;chickCountInput.value=choice.chickCount??DEFAULT_CHICK_COUNT;if(!isBeachStory(choice.id))draftTerrain=plan.terrain;paintMap();showSetup();workshop.focus(clueInput);
});
byId("finish-wardrobe").addEventListener("click",()=>{
  if(sharedRun)leaveShared();else showSetup();
  const shop=byId("wardrobe");
  shop.open=true;
  shop.querySelector("summary").focus();
});
resume.addEventListener("click",showGame);
edit.addEventListener("click",()=>sharedRun?showShared():showSetup());
reroll.addEventListener("click",()=>{
  draftSeed=nextMapSeed(draftSeed,crypto.getRandomValues(new Uint32Array(1))[0]);
  hideShare();paintMap();
});
editor.addEventListener("input",hideShare);
editor.addEventListener("change",hideShare);
byId("wardrobe-shop").addEventListener("click",hideShare);

// Sharing the draft does not start a run or modify the local wardrobe.
byId("copy-adventure").addEventListener("click",async()=>{
  if(!editor.reportValidity())return;
  const chosen=draftChoice(),url=new URL(location.href);
  if(!["http:","https:"].includes(url.protocol)){
    shareResult.hidden=false;shareURL.parentElement.hidden=true;
    setText(shareStatus,"Open the hosted Silver Rush site to make a link you can send.");
    return;
  }
  url.hash=adventureHash({name:nameInput.value,seed:draftSeed,rules:draftRules(),choice:chosen,terrain:selectedTerrain(chosen)});
  shareResult.hidden=false;shareURL.parentElement.hidden=false;shareURL.value=url.href;
  setText(shareStatus,"Copy the play link to send this adventure.");
  try{
    await navigator.clipboard.writeText(url.href);
    if(shareURL.value===url.href)setText(shareStatus,"Link copied! Send it to your next player.");
  }catch{
    if(shareURL.value===url.href){shareURL.focus();shareURL.select();}
  }
});
shareURL.addEventListener("focus",()=>shareURL.select());
function clearSharedHash(){
  if(location.hash.startsWith("#adventure="))history.replaceState(null,"",location.pathname+location.search);
}
function showShared(){
  playing=false;cancelAnimationFrame(frameId);frameId=null;input.setEnabled(false);clearTime();
  game.hidden=true;creator.hidden=true;shared.hidden=false;
  const {name,seed,rules,choice,terrain}=incoming;
  const layout=makePlan(seed,rules.critters,rules.silverPerSwing,terrain).layout.name;
  const goal=choice.id==="lighthouse"?"Find the washed-up lens, mine four silver, and light the lighthouse.":choice.id==="map-thief"?"Find three map scraps and follow the X.":choice.id==="chicks"?"Find "+chickLabel(choice.chickCount)+" and return to the coop at "+terrainProfile(terrain).districts[0]+".":choice.id==="lantern"?"Find the lens, mine four silver, and light the beacon.":"Gather ten silver.";
  setText(sharedTitle,name);
  setText(byId("shared-about"),terrainProfile(terrain).name+" · "+layout+". "+goal);
  sharedTitle.focus({preventScroll:true});window.scrollTo(0,0);
}
function receiveLink(){
  const decoded=readAdventureHash(location.hash);
  if(decoded.status==="absent"){if(incoming)leaveShared();return;}
  if(decoded.status==="invalid"){
    leaveShared();error.hidden=false;
    setText(error,"That adventure link is incomplete or from a different version. You can still build your own adventure.");
    return;
  }
  error.hidden=true;sharedError.hidden=true;
  incoming=decoded.adventure;showShared();
}
byId("play-shared").addEventListener("click",()=>{
  const {seed,rules,choice,terrain,name}=incoming;
  begin(seed,rules,choice,terrain,name,true);
});
function leaveShared(){
  wardrobe.sync();
  playing=false;cancelAnimationFrame(frameId);frameId=null;input.setEnabled(false);clearTime();
  clearSharedHash();incoming=null;shared.hidden=true;game.hidden=true;creator.hidden=false;
  sharedError.hidden=true;sharedRun=false;resume.hidden=true;
  start.textContent="Play adventure";
  setText(byId("launch-note"),"Happy with your adventure? Head to the Trailhead.");
  byId("setup-title").focus({preventScroll:true});
}
byId("leave-shared").addEventListener("click",leaveShared);
window.addEventListener("hashchange",receiveLink);
receiveLink();
document.addEventListener("visibilitychange",clearTime);
window.addEventListener("blur",clearTime);
function frame(now){
  if(!playing)return;
  const dt=Math.max(0,Math.min((now-last)/1000,.05));last=now;carry+=dt;
  const state=input.sample();
  queued ||= state.use;
  if(state.tool&&!mission?.lighthouse)run.tool=state.tool;
  while(carry>=STEP&&!finished()){
    // One tap belongs to one tick even when the frame needs several ticks.
    const action=queued;
    queued=false;
    const before=run.hearts,beforeGuard=run.guard,beforeSilver=run.silver,beforeX=run.x,beforeZ=run.z;
    if(run.result==="retreated"||run.result==="bumped")run.result=notice>0?run.result:"start";
    if(action)storyNotice="";
    const mapEvent=action&&treasure?useMapThief(run.treasure,treasure,run):null;
    if(mapEvent==="treasure"){
      run.walking=false;input.setEnabled(false);sounds.play("lit");
      wardrobe.reward("map-thief",MAP_THIEF_REWARD);
      run.treasure.prizeLook={...run.rules,hat:"crab",hatColor:"original"};
      complete.hidden=false;byId("finish-title").focus({preventScroll:true});
      break;
    }
    if(mapEvent){
      sounds.play("lens");
      storyNotice=mapEvent==="map-ready"?"The map clicked together! Follow the red X.":"Map scrap found!";
      notice=1.5;
    }
    const story=action?useStory(run,mission):null;
    if(story==="lit"){
      run.walking=false;input.setEnabled(false);
      if(!mission.lighthouse){
        sounds.play("lit");complete.hidden=false;byId("finish-title").focus({preventScroll:true});
      }
      break;
    }
    if(story==="lens"){
      sounds.play("lens");storyNotice="Lens found! "+lanternDirection(run,mission);notice=2.3;
    }else if(story==="needs-parts"){
      storyNotice="The "+beaconName()+" still needs "+(!run.lensFound&&run.silver<REPAIR_SILVER?"the lens and repair silver.":
        !run.lensFound?"its missing lens.":(REPAIR_SILVER-run.silver)+" more silver.");
      notice=2.3;
    }
    step(run,{...state,use:action&&!story&&!rescue&&!treasure},STEP,plan,blockers,ores,animals,peaceful());
    // Bank the final swing before displaying the finish screen.
    if(run.silver>beforeSilver)wardrobe.earn(run.silver-beforeSilver);
    if(huntDone()){
      run.walking=false;input.setEnabled(false);sounds.play("lit");
      setText(byId("finish-title"),"Silver Hunt complete!");
      setText(byId("finish-detail"),"You earned "+run.silver+" silver this hunt. Wardrobe balance: "+wardrobe.balance()+" silver.");
      complete.hidden=false;byId("finish-title").focus({preventScroll:true});
      break;
    }
    if(rescue){
      const result=updateRescue(run.rescue,rescue,run,STEP);
      if(result==="chick"||result==="coop"){
        sounds.play(result);
        storyNotice=result==="chick"?"A chick joined you! "+rescueDirection(run.rescue,rescue,run):"A chick is safely back in the coop!";
        notice=2.2;
      }
      if(result==="rescued"){
        run.walking=false;input.setEnabled(false);sounds.play("lit");
        complete.hidden=false;byId("finish-title").focus({preventScroll:true});
        break;
      }
    }
    if(run.effect)sounds.play(run.effect);
    if(run.healed)sounds.play("heart");
    if(action&&run.result!=="start"||run.hearts!==before||run.healed)notice=1.6;
    if(run.result==="retreated"&&run.guard>beforeGuard){
      feet.reset();view.recenter();
      syncSections();
    }else if(feet.moved(Math.hypot(run.x-beforeX,run.z-beforeZ)))sounds.play("step");
    carry-=STEP;
  }
  if(finished())carry=0;
  if(mission?.lighthouse&&run.lanternLit&&run.lighthouseAscent<LIGHTHOUSE_ASCENT){
    run.lighthouseAscent=Math.min(LIGHTHOUSE_ASCENT,run.lighthouseAscent+dt);
    if(run.lighthouseAscent===LIGHTHOUSE_ASCENT){
      sounds.play("lit");complete.hidden=false;byId("finish-title").focus({preventScroll:true});
    }
  }
  syncSections();
  notice=Math.max(0,notice-dt);
  const near=nearestOre(run,ores);
  paint(near);view.draw(run,dt,near);
  frameId=requestAnimationFrame(frame);
}
