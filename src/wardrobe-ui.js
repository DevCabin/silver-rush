import {SHOP,SLOTS,pickerOptions,lookColors,normalizeLook,loadWardrobe,saveWardrobe,earnSilver,unlockItem} from "./wardrobe.js";

const cssColor=n=>"#"+n.toString(16).padStart(6,"0");
const category={hat:"Hat",hatColor:"Hat color",outfit:"Clothing color",outfitType:"Clothing style"};
export function createWardrobeUI(editor,preview){
  const get=id=>document.getElementById(id);
  const balance=get("wardrobe-balance"),wallet=get("game-wallet"),shop=get("wardrobe-shop");
  const status=get("wardrobe-status"),saveWarning=get("wardrobe-storage");
  const select=Object.fromEntries(SLOTS.map(slot=>[slot,editor.elements.namedItem(slot)]));
  let storage;
  try{storage=window.localStorage;}catch{/* Playing still works if storage is blocked. */}
  let state=loadWardrobe(storage);
  function refreshChoices(){
    for(const slot of SLOTS){
      select[slot].replaceChildren(...pickerOptions(slot,state.owned).map(item=>{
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
  }
  function paintBalances(){
    balance.textContent=state.balance+" silver to spend";
    wallet.textContent="Wardrobe: "+state.balance+" silver";
  }
  function paintShop(){
    const rows=SHOP.map(item=>{
      const li=document.createElement("li"),label=document.createElement("div"),name=document.createElement("strong");
      label.className="shop-item";
      if(item.color!==undefined){
        const swatch=document.createElement("span");
        swatch.className="shop-swatch";swatch.style.backgroundColor=cssColor(item.color);
        swatch.setAttribute("aria-hidden","true");name.append(swatch);
      }
      name.append(item.name);
      const detail=document.createElement("small");
      detail.textContent=category[item.slot]+" · "+item.cost+" silver";
      label.append(name,detail);li.append(label);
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
          const next=unlockItem(state,item.key);
          if(next===state)return;
          update(next);refreshChoices();paintShop();select[item.slot].focus();
          status.textContent=item.name+" unlocked and selected for your next hunt.";
        });
        li.append(button);
      }
      return li;
    });
    shop.replaceChildren(...rows);
  }
  function update(next){
    state=next;
    saveWarning.hidden=saveWardrobe(storage,state);
    paintBalances();
  }
  for(const slot of SLOTS)select[slot].addEventListener("change",()=>{
    const look=normalizeLook(Object.fromEntries(SLOTS.map(slot=>[slot,select[slot].value])),state.owned);
    update({...state,look});refreshChoices();
  });
  if(!storage)saveWarning.hidden=false;
  refreshChoices();paintBalances();paintShop();
  return {
    look:()=>state.look,
    earn(amount){
      const next=earnSilver(state,amount);
      if(next!==state){update(next);paintShop();}
    }
  };
}
