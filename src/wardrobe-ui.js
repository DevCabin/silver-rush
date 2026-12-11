import {SHOP,SLOTS,pickerOptions,lookColors,normalizeLook,createWardrobeWallet,WALLET_KEY,earnSilver,unlockItem,grantStoryReward} from "./wardrobe.js";

const cssColor=n=>"#"+n.toString(16).padStart(6,"0");
const category={hat:"Hat",hatColor:"Hat color",outfit:"Clothing color",outfitType:"Clothing style"};
// Each entry has a silhouette, then a few strokes that still read at small sizes.
const garmentArt={
  explorer:["M4 24q0-2 3-3l5-1 2-10q1-3 5-3h10q4 0 5 3l2 10 5 1q3 1 3 3 0 5-20 5T4 24Z","M13 18q11 4 22 0"],
  cap:["M6 23v-4a14 14 0 0 1 28 0v1l8 3q3 2 0 5c-4 2-12-2-17-2H9q-3 0-3-3Z","M8 20h24M21 8q-5 5-5 12"],
  beanie:["M10 24v-5a14 14 0 0 1 28 0v5l1 4q0 3-4 3H13q-4 0-4-3Z M20 7a4 4 0 1 1 8 0a4 4 0 1 1-8 0Z","M10 23h28M17 26v3m7-3v3m7-3v3"],
  bucket:["M9 25l5-16h20l5 16 4 5q-19 6-38 0Z","M11 21q13 4 26 0M9 26q15 4 30 0"],
  crab:["M6 21q0-5 5-5l3 2q2-7 10-7t10 7l3-2q5 0 5 5 0 5-8 4v5H14v-5q-8 1-8-4Z","M14 25h20m-15-7h1m8 0h1"],
  jacket:["M17 7q7 6 14 0l10 5 4 10-8 4-3-7v17H14V19l-3 7-8-4 4-10Z","m17 7 7 12 7-12M24 19v17m-7-10h4m6 0h4"],
  vest:["M15 7h5l4 9 4-9h5l2 10 3 4v15H10V21l3-4Z","M24 16v20m-10-13h7v6h-7Zm13 0h7v6h-7Z"]
};
export function garmentIcon(item,look){
  const next={...look,[item.slot]:item.id},colors=lookColors(next);
  const isHat=item.slot==="hat"||item.slot==="hatColor",shape=isHat?next.hat:next.outfitType;
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox","0 0 48 42");
  svg.setAttribute("class","shop-icon");
  svg.setAttribute("aria-hidden","true");
  svg.dataset.garment=shape;
  for(const [i,outline] of garmentArt[shape].entries()){
    const path=document.createElementNS(svg.namespaceURI,"path");
    path.setAttribute("d",outline);
    path.setAttribute("fill",i?"none":cssColor(isHat?colors.hat:colors.outfit));
    path.setAttribute("class",i?"shop-icon-detail":"shop-icon-body");
    svg.append(path);
  }
  return svg;
}
export function createWardrobeUI(editor,preview,onChoices=()=>{},focusChoice=element=>element.focus()){
  const get=id=>document.getElementById(id);
  const balance=get("wardrobe-balance"),wallet=get("game-wallet"),shop=get("wardrobe-shop");
  const status=get("wardrobe-status"),saveWarning=get("wardrobe-storage");
  const select=Object.fromEntries(SLOTS.map(slot=>[slot,editor.elements.namedItem(slot)]));
  let storage;
  try{storage=window.localStorage;}catch{/* Playing still works if storage is blocked. */}
  const ledger=createWardrobeWallet(storage);
  let state=ledger.state;
  function refreshChoices(){
    for(const slot of SLOTS){
      select[slot].replaceChildren(...pickerOptions(slot,state.owned,state.look.hat).map(item=>{
        const option=new Option(item.label,item.id);
        option.disabled=item.disabled;
        return option;
      }));
      select[slot].value=state.look[slot];
    }
    const colors=lookColors(state.look);
    preview.dataset.hat=state.look.hat;
    preview.dataset.outfit=state.look.outfit;
    preview.dataset.outfitType=state.look.outfitType;
    preview.style.setProperty("--preview-hat",cssColor(colors.hat));
    preview.style.setProperty("--preview-coat",cssColor(colors.outfit));
    onChoices(state.look);
  }
  function paintBalances(){
    balance.textContent=state.balance+" silver to spend";
    wallet.textContent="Wardrobe: "+state.balance+" silver";
  }
  function paintShop(){
    const rows=SHOP.map(item=>{
      const li=document.createElement("li"),label=document.createElement("div"),name=document.createElement("strong");
      label.className="shop-item";
      name.textContent=item.name;
      const detail=document.createElement("small");
      detail.textContent=category[item.slot]+" · "+item.cost+" silver";
      label.append(name,detail);
      const identity=document.createElement("div");
      identity.className="shop-identity";
      identity.append(garmentIcon(item,state.look),label);li.append(identity);
      if(state.owned.includes(item.key)){
        const owned=document.createElement("span");
        owned.className="shop-owned";owned.textContent="Unlocked";li.append(owned);
      }else{
        const button=document.createElement("button"),shortfall=item.cost-state.balance;
        button.type="button";button.className="reset shop-action";
        button.disabled=shortfall>0;
        button.textContent=shortfall>0?"Need "+shortfall+" more":"Unlock";
        button.setAttribute("aria-label",shortfall>0?
          item.name+" needs "+shortfall+" more silver":"Unlock "+item.name+" for "+item.cost+" silver");
        button.addEventListener("click",()=>{
          let purchased=false;
          change(current=>{
            const next=unlockItem(current,item.key);
            purchased=next!==current;
            return next;
          });
          if(!purchased)return;
          focusChoice(select[item.slot]);
          status.textContent=item.name+" unlocked and selected for your next hunt.";
        });
        li.append(button);
      }
      return li;
    });
    shop.replaceChildren(...rows);
  }
  function refresh(){
    state=ledger.state;
    saveWarning.hidden=Boolean(storage)&&ledger.saved;
    refreshChoices();paintBalances();paintShop();
  }
  function sync(){if(ledger.sync())refresh();}
  function change(apply){if(ledger.change(apply))refresh();}
  for(const slot of SLOTS)select[slot].addEventListener("change",()=>{
    const value=select[slot].value;
    change(current=>({...current,look:normalizeLook({...current.look,[slot]:value},current.owned)}));
  });
  window.addEventListener("storage",event=>{
    if(event.storageArea===storage&&(event.key===WALLET_KEY||event.key===null))sync();
  });
  window.addEventListener("pageshow",sync);
  window.addEventListener("focus",sync);
  refresh();
  return {
    look:()=>state.look,
    balance:()=>state.balance,
    sync,
    reward(story,amount){change(current=>grantStoryReward(earnSilver(current,amount),story));},
    earn(amount){change(current=>earnSilver(current,amount));}
  };
}
