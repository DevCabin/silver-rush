import {MAP_THIEF_SEED,MAP_THIEF_TITLE} from "./map-thief.js";
import {adventureRules,CRITTER_KINDS,CRITTER_MAX,SILVER_YIELDS} from "./rules.js";
import {CATALOG,SLOTS,normalizeLook} from "./wardrobe.js";
import {CHICKS_SEED,CHICKS_TITLE} from "./chick-rescue.js";
import {terrainTheme} from "./terrain.js";
import {adventureChoice,CLASSIC_TITLE,LANTERN_TITLE,LANTERN_SEED,LIGHTHOUSE_TITLE,LIGHTHOUSE_SEED,isBeachStory,DEFAULT_CHICK_COUNT,MAX_CHICK_COUNT} from "./mission.js";

// Keep the version tied to the map generator as well as the URL format.
const LEGACY_VERSION=1,VERSION=2;
const PREFIX="#adventure=";
const LIMIT=1800;
export const NAME_LIMIT=48;

export function adventureName(value){
  return String(value??"").replace(/[\p{Cc}\p{Cf}]/gu,"").trim().slice(0,NAME_LIMIT).toWellFormed().trimEnd();
}

export function makeAdventure({name,seed,rules,choice,terrain}){
  const selected=adventureChoice(choice?.id,choice?.clue,choice?.chickCount);
  const story=selected.id!=="classic";
  const storySeed=selected.id==="map-thief"?MAP_THIEF_SEED:selected.id==="chicks"?CHICKS_SEED:selected.id==="lighthouse"?LIGHTHOUSE_SEED:LANTERN_SEED;
  return Object.freeze({
    name:adventureName(name)||(selected.id==="map-thief"?MAP_THIEF_TITLE:selected.id==="chicks"?CHICKS_TITLE:selected.id==="lighthouse"?LIGHTHOUSE_TITLE:story?LANTERN_TITLE:CLASSIC_TITLE),
    seed:story?storySeed:seed>>>0,
    rules:adventureRules(rules),choice:selected,terrain:isBeachStory(selected.id)?"beach":terrainTheme(terrain),
  });
}

export function adventureHash(adventure){
  const {name,seed,rules,choice,terrain}=makeAdventure(adventure);
  const extended=(choice.id!=="classic"&&terrain!=="woodland")||
    (choice.id==="chicks"&&choice.chickCount!==DEFAULT_CHICK_COUNT);
  const data=[extended?VERSION:LEGACY_VERSION,name,seed,choice.id,choice.clue,terrain,
    ...SLOTS.map(slot=>rules[slot]),rules.silverPerSwing,
    ...CRITTER_KINDS.map(kind=>rules.critters[kind])];
  if(extended)data.push(choice.id==="chicks"?choice.chickCount:0);
  const bytes=new TextEncoder().encode(JSON.stringify(data));
  return PREFIX+btoa(String.fromCharCode(...bytes)).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
}

export function readAdventureHash(hash){
  if(!hash.startsWith(PREFIX))return {status:"absent"};
  const encoded=hash.slice(PREFIX.length);
  try{
    if(encoded.length>LIMIT||!/^[\w-]+$/.test(encoded))throw Error();
    const bytes=Uint8Array.from(atob(encoded.replaceAll("-","+").replaceAll("_","/")),c=>c.charCodeAt(0));
    const data=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
    if(!Array.isArray(data))throw Error();
    const [version,name,seed,id,clue,terrain,...options]=data;
    const extended=version===VERSION;
    if((!extended&&version!==LEGACY_VERSION)||data.length!==7+SLOTS.length+CRITTER_KINDS.length+Number(extended)||
       typeof name!=="string"||!name||adventureName(name)!==name||
       !Number.isInteger(seed)||seed<0||seed>0xffffffff||
       !["lantern","classic","chicks","map-thief","lighthouse"].includes(id)||!["sign","tracks"].includes(clue)||
       terrainTheme(terrain)!==terrain||(isBeachStory(id)&&(!extended||terrain!=="beach"||seed!==(id==="lighthouse"?LIGHTHOUSE_SEED:MAP_THIEF_SEED)))||
       (["lantern","chicks"].includes(id)&&(seed!==(id==="chicks"?CHICKS_SEED:LANTERN_SEED)||(!extended&&terrain!=="woodland"))))throw Error();
    const look=Object.fromEntries(SLOTS.map((slot,i)=>{
      if(!CATALOG[slot].some(o=>o.id===options[i]))throw Error();
      return [slot,options[i]];
    }));
    const compatibleLook=normalizeLook(look);
    if(SLOTS.some(slot=>compatibleLook[slot]!==look[slot]))throw Error();
    const silverPerSwing=options[SLOTS.length];
    if(!SILVER_YIELDS.includes(silverPerSwing))throw Error();
    const critters=Object.fromEntries(CRITTER_KINDS.map((kind,i)=>{
      const n=options[SLOTS.length+1+i];
      if(!Number.isInteger(n)||n<0||n>CRITTER_MAX)throw Error();
      return [kind,n];
    }));
    const chickCount=extended?options.at(-1):DEFAULT_CHICK_COUNT;
    if(extended&&(id==="chicks"?(!Number.isInteger(chickCount)||chickCount<1||chickCount>MAX_CHICK_COUNT):chickCount!==0))throw Error();
    return {status:"ok",adventure:makeAdventure({name,seed,rules:{...look,silverPerSwing,critters},choice:{id,clue,chickCount},terrain})};
  }catch{return {status:"invalid"};}
}
