const directions={
  KeyW:"up",ArrowUp:"up",KeyS:"down",ArrowDown:"down",
  KeyA:"left",ArrowLeft:"left",KeyD:"right",ArrowRight:"right"
};
const mining=new Set(["KeyE","Space"]);
export function createInput(root=document){
  const keys=new Set(), pointers=new Map();
  let wantsMine=false;
  function clear(){keys.clear();pointers.clear();wantsMine=false;}
  function keyDown(event){
    if(event.target?.closest?.("input, select, textarea, [contenteditable]")) return;
    if(directions[event.code]){event.preventDefault();keys.add(event.code);}
    if(mining.has(event.code) && !(event.code==="Space" && event.target?.closest?.("button, summary"))){event.preventDefault();if(!event.repeat) wantsMine=true;}
  }
  function keyUp(event){keys.delete(event.code);}
  window.addEventListener("keydown",keyDown);
  window.addEventListener("keyup",keyUp);
  window.addEventListener("blur",clear);
  window.addEventListener("pagehide",clear);
  root.addEventListener("visibilitychange",()=>{if(root.hidden) clear();});
  root.querySelectorAll("[data-dir]").forEach(button=>{
    button.addEventListener("pointerdown",e=>{
      e.preventDefault();pointers.set(e.pointerId,button.dataset.dir);
      button.setPointerCapture?.(e.pointerId);
    });
    const release=e=>pointers.delete(e.pointerId);
    for(const name of ["pointerup","pointercancel","lostpointercapture"]) button.addEventListener(name,release);
  });
  root.querySelector("#mine").addEventListener("click",()=>{wantsMine=true;});
  return {clear, sample(){
    const active=new Set([...Array.from(keys,k=>directions[k]),...pointers.values()]);
    const value={x:Number(active.has("right"))-Number(active.has("left")),
      z:Number(active.has("down"))-Number(active.has("up")),mine:wantsMine};
    wantsMine=false;
    return value;
  }};
}
