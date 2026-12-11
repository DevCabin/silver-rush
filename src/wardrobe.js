// Each option is cosmetic. A catalog entry is the only place that sets its price.
export const CATALOG=Object.freeze(Object.fromEntries(Object.entries({
  hat:[
    {id:"explorer",name:"Explorer",color:0xf3ab3a},
    {id:"cap",name:"Trail cap",color:0xe25864},
    {id:"beanie",name:"Beanie",color:0x875ccc},
    {id:"bucket",name:"Bucket hat",color:0x2ab487,cost:10},
    {id:"crab",name:"Captain Clack’s crab hat",color:0xf36a47,reward:"map-thief"}
  ],
  hatColor:[
    {id:"original",name:"Original"},
    {id:"pine",name:"Pine Green",color:0x397e54,forHat:"beanie"},
    {id:"cranberry",name:"Cranberry",color:0x9b314c,forHat:"beanie"},
    {id:"sunrise",name:"Sunrise",color:0xff834f,cost:3},
    {id:"sky",name:"Sky Blue",color:0x5ac9ff,cost:5}
  ],
  outfit:[
    {id:"teal",name:"Teal",color:0x2ca99b},
    {id:"berry",name:"Berry",color:0xb84182},
    {id:"blue",name:"Blue",color:0x477bc4},
    {id:"fern",name:"Fern Green",color:0x83ae48,cost:6},
    {id:"sunset",name:"Sunset Gold",color:0xe5a133,cost:7}
  ],
  outfitType:[
    {id:"jacket",name:"Explorer jacket"},
    {id:"vest",name:"Trail vest",cost:12}
  ]
}).map(([slot,options])=>[slot,Object.freeze(options.map(Object.freeze))])));
export const SLOTS=Object.freeze(Object.keys(CATALOG));
export const LOOK_DEFAULTS=Object.freeze(Object.fromEntries(SLOTS.map(slot=>[slot,CATALOG[slot][0].id])));
const key=(slot,id)=>slot+":"+id;
const unlocks=Object.fromEntries(SLOTS.flatMap(slot=>CATALOG[slot].filter(option=>option.cost).map(option=>[
  key(slot,option.id),{...option,slot}
])));
export const SHOP=Object.freeze(Object.entries(unlocks)
  .map(([id,item])=>Object.freeze({...item,key:id})).sort((a,b)=>a.cost-b.cost));
const storyRewards=Object.fromEntries(SLOTS.flatMap(slot=>CATALOG[slot].filter(option=>option.reward).map(option=>[
  option.reward,{...option,slot,key:key(slot,option.id)}
])));
const rewardKeys=new Set(Object.values(storyRewards).map(option=>option.key));
export const WALLET_KEY="silver-rush-wardrobe-v1";

const isLocked=(slot,option,owned)=>Boolean((option.cost||option.reward)&&!owned.includes(key(slot,option.id)));
const fitsHat=(option,hat)=>!option.forHat||option.forHat===hat;
export function availableOptions(slot,owned,hat){
  return CATALOG[slot].filter(option=>fitsHat(option,hat)&&!isLocked(slot,option,owned));
}
export function pickerOptions(slot,owned,hat){
  return CATALOG[slot].filter(option=>fitsHat(option,hat)).map(option=>{
    const locked=isLocked(slot,option,owned);
    return {id:option.id,disabled:locked,
      label:locked?option.name+(option.reward?" · Complete The Map Thief":(" · "+option.cost+" silver · Locked")):option.name};
  });
}
export function normalizeLook(raw,owned=null){
  const find=(slot,hat)=>(owned===null?CATALOG[slot].filter(o=>fitsHat(o,hat)):availableOptions(slot,owned,hat))
    .find(o=>o.id===raw?.[slot])?.id??LOOK_DEFAULTS[slot];
  const hat=find("hat");
  return Object.fromEntries(SLOTS.map(slot=>[slot,slot==="hat"?hat:find(slot,hat)]));
}
export function lookColors(look){
  const hat=CATALOG.hat.find(o=>o.id===look.hat);
  const dye=CATALOG.hatColor.find(o=>o.id===look.hatColor&&fitsHat(o,look.hat));
  const outfit=CATALOG.outfit.find(o=>o.id===look.outfit);
  return {hat:dye?.color??hat?.color??CATALOG.hat[0].color,outfit:outfit?.color??CATALOG.outfit[0].color};
}
export function normalizeWardrobe(raw){
  const balance=Number.isSafeInteger(raw?.balance)&&raw.balance>=0?raw.balance:0;
  const owned=Array.isArray(raw?.owned)?[...new Set(raw.owned.filter(id=>typeof id==="string"&&(Object.hasOwn(unlocks,id)||rewardKeys.has(id))))]:[];
  return {balance,owned,look:normalizeLook(raw?.look,owned)};
}
export function earnSilver(state,amount){
  if(!Number.isSafeInteger(amount)||amount<=0)return state;
  return {...state,balance:Math.min(Number.MAX_SAFE_INTEGER,state.balance+amount)};
}
export function unlockItem(state,id){
  const option=Object.hasOwn(unlocks,id)?unlocks[id]:null;
  if(!option||state.owned.includes(id)||state.balance<option.cost)return state;
  return {...state,balance:state.balance-option.cost,owned:[...state.owned,id],
    look:{...state.look,[option.slot]:option.id}};
}
export function loadWardrobe(storage){
  try{return normalizeWardrobe(JSON.parse(storage.getItem(WALLET_KEY)));}
  catch{return normalizeWardrobe(null);}
}
export function grantStoryReward(state,story){
  const reward=Object.hasOwn(storyRewards,story)?storyRewards[story]:null;
  if(!reward||state.owned.includes(reward.key))return state;
  return {...state,owned:[...state.owned,reward.key]};
}
export function saveWardrobe(storage,state){
  try{storage.setItem(WALLET_KEY,JSON.stringify(state));return true;}
  catch{return false;}
}

// Read the latest saved wallet before changing it so an older Workshop tab
// can't overwrite silver earned or spent in a different tab.
export function createWardrobeWallet(storage){
  let state=loadWardrobe(storage),saved=true;
  function sync(){
    if(!saved)return false; // Keep this visit's progress if saving failed.
    let latest;
    try{latest=normalizeWardrobe(JSON.parse(storage.getItem(WALLET_KEY)));}
    catch{return false;}
    if(JSON.stringify(latest)===JSON.stringify(state))return false;
    state=latest;return true;
  }
  return {
    get state(){return state;},
    get saved(){return saved;},
    sync,
    change(apply){
      const refreshed=sync();
      const next=apply(state);
      if(next===state)return refreshed;
      state=next;saved=saveWardrobe(storage,state);
      return true;
    }
  };
}
