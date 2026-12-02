const directions={
  KeyW:"up",ArrowUp:"up",KeyS:"down",ArrowDown:"down",
  KeyA:"left",ArrowLeft:"left",KeyD:"right",ArrowRight:"right"
};
const mining=new Set(["KeyE","Space"]);
export function createInput(root=document){
  const keys=new Set(), pointers=new Map();
  let wantsUse=false, selectedTool=null, enabled=false;
  function clear(){keys.clear();pointers.clear();wantsUse=false;selectedTool=null;}
  function keyDown(event){
    if(!enabled || event.target?.closest?.("input, select, textarea, [contenteditable]")) return;
    if(event.code==="Digit1"||event.code==="Digit2"){selectedTool=event.code==="Digit1"?"pickaxe":"sword";}
    if(directions[event.code]){event.preventDefault();keys.add(event.code);}
    if(mining.has(event.code) && !(event.code==="Space" && event.target?.closest?.("button, summary"))){event.preventDefault();if(!event.repeat) wantsUse=true;}
  }
  function keyUp(event){keys.delete(event.code);}
  window.addEventListener("keydown",keyDown);
  window.addEventListener("keyup",keyUp);
  window.addEventListener("blur",clear);
  window.addEventListener("pagehide",clear);
  root.addEventListener("visibilitychange",()=>{if(root.hidden) clear();});
  root.querySelectorAll("[data-dir]").forEach(button=>{
    button.addEventListener("pointerdown",e=>{
      if(!enabled)return;
      e.preventDefault();pointers.set(e.pointerId,button.dataset.dir);
      button.setPointerCapture?.(e.pointerId);
    });
    const release=e=>pointers.delete(e.pointerId);
    for(const name of ["pointerup","pointercancel","lostpointercapture"]) button.addEventListener(name,release);
  });
  root.querySelector("#mine").addEventListener("click",()=>{if(enabled)wantsUse=true;});
  root.querySelectorAll("[data-tool]").forEach(button=>button.addEventListener("click",()=>{if(enabled)selectedTool=button.dataset.tool;}));
  return {setEnabled(next){enabled=next;clear();}, sample(){
    const active=new Set([...Array.from(keys,k=>directions[k]),...pointers.values()]);
    const value={x:Number(active.has("right"))-Number(active.has("left")),
      z:Number(active.has("down"))-Number(active.has("up")),use:wantsUse,tool:selectedTool};
    wantsUse=false;selectedTool=null;
    return value;
  }};
}
