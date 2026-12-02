import {ANIMALS} from './animals.js';
import {LOOK_DEFAULTS,normalizeLook} from './wardrobe.js';
export const CRITTER_MAX=10;
export const CRITTER_KINDS=Object.freeze(Object.keys(ANIMALS));
const defaultCritters=Object.freeze(Object.fromEntries(CRITTER_KINDS.map(kind=>[kind,1])));
export function critterCounts(raw={}){
  return Object.freeze(Object.fromEntries(CRITTER_KINDS.map(kind=>{
    const count=raw?.[kind];
    return [kind,Number.isInteger(count)?Math.min(CRITTER_MAX,Math.max(0,count)):defaultCritters[kind]];
  })));
}
export const SILVER_YIELDS=Object.freeze([1,3,5,10]);
export const silverYield=value=>SILVER_YIELDS.includes(value)?value:1;
export const DEFAULT_RULES=Object.freeze({...LOOK_DEFAULTS,silverPerSwing:1,critters:defaultCritters});

// HTML provides friendly choices; this function is the actual data boundary.
export function adventureRules(raw={}){
  return Object.freeze({
    ...normalizeLook(raw),
    silverPerSwing:silverYield(raw.silverPerSwing),
    critters:critterCounts(raw.critters)
  });
}
