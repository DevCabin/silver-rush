import {critterPortrait} from "./critter-portraits.js";

// Decoration only: the existing form controls still own the submitted values.
const ns="http://www.w3.org/2000/svg";
const scenes={
  lighthouse:['#263d63','<circle cx="118" cy="24" r="11" fill="#fff1bd"/><path d="M0 53h160v39H0" fill="#277c91"/><path d="M0 76q32-27 65-15t57 14l38 17H0Z" fill="#cf9b68"/><path d="m48 76 6-38h20l6 38Z" fill="#fff2d7"/><path d="M53 50h22l2 9H51Zm-3-22 14-12 15 12Z" fill="#df524d"/><path d="M53 28h22v12H53Z" fill="#ffdc7a"/><path d="M75 30 153 10v43L75 38Z" fill="#ffdf8a" opacity=".55"/><path d="M59 76V64h9v12Z" fill="#344c61"/>'],
  lantern:['#34595a','<circle cx="81" cy="32" r="25" fill="#f7c76b" opacity=".24"/><path d="M0 71 30 35l37 36 31-21 62 21v22H0" fill="#233f42"/><path d="M67 74 72 32h18l7 42" fill="#efb071"/><path d="M72 47h21l2 10H70M69 34l12-13 12 13Z" fill="#a95743"/><rect x="76" y="34" width="10" height="9" rx="2" fill="#fff0aa"/><path d="M90 37 148 22v28Z" fill="#ffe596" opacity=".45"/>'],
  classic:['#574f67','<path d="M0 67 42 44l24 23 28-19 66 20v26H0" fill="#403c57"/><path d="m45 80 8-23 18-9 22 9 13 24Z" fill="#8789aa"/><path d="m68 64-2-29 13-12 13 15-7 23Z" fill="#bde8ea"/><path d="m79 24 1 43 12-29Z" fill="#7eb5cc"/><path d="m101 38 4-8 4 8 8 4-8 4-4 8-4-8-8-4Z" fill="#fff1af"/>'],
  chicks:['#597c63','<path d="M0 74q32-41 71-15t89-9v42H0" fill="#3d6753"/><ellipse cx="83" cy="62" rx="28" ry="19" fill="#ffc75e"/><circle cx="96" cy="44" r="19" fill="#ffe28c"/><path d="m113 44 14 6-14 5" fill="#f58c51"/><path d="M69 64q11 9 23 0" stroke="#e8a956" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="104" cy="43" r="2.8" fill="#342f35"/>'],
  'map-thief':['#4e7889','<path d="M0 67q39-17 80-4t80-5v34H0" fill="#c99a63"/><path d="M47 28 69 22l23 8 21-7-6 49-20 6-23-8-22 5Z" fill="#ffe0a0"/><path d="m50 63 18-15 17 10 13-17" stroke="#a8724f" stroke-width="2.5" fill="none" stroke-dasharray="3 4"/><path d="m94 36 9 10m1-10-11 10" stroke="#b84843" stroke-width="3" stroke-linecap="round"/>'],
  woodland:['#6b9c7a','<circle cx="117" cy="24" r="11" fill="#f8da8b"/><path d="M0 69 47 42l24 13 23-15 66 26v26H0" fill="#416a54"/><path d="M62 90 83 63l23-12-14 16-9 23Z" fill="#e9b573"/><path d="M7 75 24 45H14l19-29 19 29H42l17 30Zm100-2 13-20h-8l15-23 16 23h-8l14 20Z" fill="#254f44"/>'],
  mountain:['#7badc4','<path d="M0 82 50 21l31 40 30-52 49 73v10H0" fill="#485c84"/><path d="m29 47 21-26 15 20-10-2-6 10-7-8Zm61-3 21-35 23 34-14-5-9 9-6-10Z" fill="#e4f5f4"/><path d="M0 74q46-12 160-3v21H0" fill="#a8d6e3"/>'],
  beach:['#6db2b5','<circle cx="118" cy="23" r="13" fill="#ffdf89"/><path d="M0 48h160v44H0Z" fill="#479ba6"/><path d="M0 75q46-24 78-8t82 2v23H0Z" fill="#f3c184"/><path d="M0 66q45-20 83-5t77 0" stroke="#d9eee1" stroke-width="3" fill="none"/><path d="M36 75q3-25 14-42m-2 1q-13-12-26 0m26 0q14-10 24 1m-24-1q12 2 14 13" fill="none" stroke="#2b6155" stroke-width="4" stroke-linecap="round"/>']
};
const sceneNotes={lighthouse:"Bring the beach light back.",lantern:"Find the lens. Light the beacon.",classic:"Mine ten silver.",chicks:"Guide lost chicks home.",'map-thief':"Follow Captain Clack’s clues."};
function picture(value){
  if(!scenes[value])return null;
  const [fill,art]=scenes[value],svg=document.createElementNS(ns,"svg");
  svg.setAttribute("viewBox","0 0 160 92");
  svg.setAttribute("aria-hidden","true");
  svg.classList.add("choice-scene");
  // All SVG artwork is local, fixed markup, never user input.
  svg.innerHTML='<rect width="160" height="92" fill="'+fill+'"/>'+art;
  return svg;
}
export function createWorkshopUI(editor,garmentIcon){
  const groups=new Map();
  let look;
  const config={
    mission:{className:"scenic mission-tiles",art:picture,notes:sceneNotes},
    terrain:{className:"scenic terrain-tiles",art:picture},
    clue:{className:"chips"},chickCount:{className:"numbers"},
    yield:{className:"chips silver-tiles"},
    ...Object.fromEntries(["hat","hatColor","outfit","outfitType"].map(slot=>[slot,{className:"garments",
      art:value=>look&&garmentIcon({id:value,slot},look)}]))
  };
  for(const [name,options] of Object.entries(config)){
    const select=editor.elements.namedItem(name);
    const title=editor.querySelector('label[for="'+select.id+'"]');
    const group=document.createElement("div");
    title.id=select.id+"-title";
    group.className="workshop-choices "+options.className;
    group.setAttribute("role","radiogroup");
    group.setAttribute("aria-labelledby",title.id);
    if(select.hasAttribute("aria-describedby"))group.setAttribute("aria-describedby",select.getAttribute("aria-describedby"));
    select.after(group);select.hidden=true;
    // This label now names the group rather than clicking the hidden control.
    title.removeAttribute("for");title.classList.add("choice-heading");
    groups.set(name,{select,group,options,signature:""});
  }
  function refresh(nextLook=look){
    look=nextLook;
    for(const [name,entry] of groups){
      const {select,group,options}=entry;
      const items=Array.from(select.options);
      const signature=JSON.stringify([items.map(({value,label,disabled})=>[value,label,disabled]),select.disabled,
        options.className==="garments"?look:null]);
      if(signature!==entry.signature){
        const focused=group.contains(document.activeElement)?document.activeElement.value:null;
        const cards=items.map(option=>{
          const card=document.createElement("label"),radio=document.createElement("input"),tile=document.createElement("span");
          card.className="workshop-choice";radio.type="radio";radio.name="card-"+name;radio.value=option.value;
          radio.disabled=select.disabled||option.disabled;
          radio.checked=option.value===select.value;
          tile.className="choice-tile";
          const art=options.art?.(option.value);
          if(art)tile.append(art);
          const label=document.createElement("span");
          label.className="choice-name";
          const [nameText,...details]=option.label.split(" · ");
          label.textContent=nameText;tile.append(label);
          const hint=details.join(" · ")||options.notes?.[option.value];
          if(hint){
            const detail=document.createElement("small");
            detail.textContent=hint;tile.append(detail);
          }
          if(option.disabled)card.classList.add("choice-locked");
          radio.addEventListener("change",()=>{
            if(!radio.checked)return;
            select.value=radio.value;
            select.dispatchEvent(new Event("change",{bubbles:true}));
            refresh();
          });
          card.append(radio,tile);
          return card;
        });
        group.replaceChildren(...cards);
        entry.signature=signature;
        if(focused!==null){
          const radios=[...group.querySelectorAll("input:not(:disabled)")];
          (radios.find(radio=>radio.value===focused)??radios.find(radio=>radio.checked))?.focus({preventScroll:true});
        }
      }
      for(const radio of group.querySelectorAll("input"))radio.checked=radio.value===select.value;
    }
  }
  function focus(select){
    const controls=groups.get(select.name)?.group;
    const target=controls?.querySelector("input:checked:not(:disabled)")??controls?.querySelector("input:not(:disabled)");
    (target??select).focus();
  }
  editor.querySelector("#chick-count-title").prepend(critterPortrait("chicks"));
  for(const input of editor.querySelectorAll(".critter-grid input")){
    const label=input.closest("label"),name=label.textContent.trim(),row=document.createElement("div");
    row.className="critter-stepper";
    label.prepend(critterPortrait(input.name));
    label.htmlFor=input.id="count-"+input.name;
    const stepper=document.createElement("div");
    stepper.className="stepper-buttons";
    function button(delta){
      const result=document.createElement("button");
      result.type="button";result.textContent=delta<0?"−":"+";
      result.setAttribute("aria-label",(delta<0?"Fewer ":"More ")+name);
      result.addEventListener("click",()=>{
        if(result.getAttribute("aria-disabled")==="true")return;
        delta<0?input.stepDown():input.stepUp();
        input.dispatchEvent(new Event("input",{bubbles:true}));
        input.dispatchEvent(new Event("change",{bubbles:true}));
      });
      return result;
    }
    const less=button(-1),more=button(1);
    function sync(){
      less.setAttribute("aria-disabled",String(input.value!==""&&input.valueAsNumber<=Number(input.min)));
      more.setAttribute("aria-disabled",String(input.value!==""&&input.valueAsNumber>=Number(input.max)));
    }
    label.before(row);row.append(label,stepper);stepper.append(less,input,more);
    input.addEventListener("input",sync);sync();
  }
  return {refresh,focus};
}
