import {ANIMALS} from './animals.js';
export const CRITTER_MAX=3;
export const CRITTER_KINDS=Object.freeze(Object.keys(ANIMALS));
const defaultCritters=Object.freeze(Object.fromEntries(CRITTER_KINDS.map(kind=>[kind,1])));
export function critterCounts(raw={}){
  return Object.freeze(Object.fromEntries(CRITTER_KINDS.map(kind=>{
    const count=raw?.[kind];
    return [kind,Number.isInteger(count)?Math.min(CRITTER_MAX,Math.max(0,count)):defaultCritters[kind]];
  })));
}
const hats=['explorer','cap','beanie'];
export const OUTFITS=Object.freeze({teal:0x2ca99b,berry:0xb84182,blue:0x477bc4});
const yields=[1,3];
export const DEFAULT_RULES=Object.freeze({hat:'explorer',outfit:'teal',silverPerSwing:1,critters:defaultCritters});

// HTML provides friendly choices; this function is the actual data boundary.
export function adventureRules(raw={}){
  return Object.freeze({
    hat:hats.includes(raw.hat)?raw.hat:DEFAULT_RULES.hat,
    outfit:Object.hasOwn(OUTFITS,raw.outfit)?raw.outfit:DEFAULT_RULES.outfit,
    silverPerSwing:yields.includes(raw.silverPerSwing)?raw.silverPerSwing:DEFAULT_RULES.silverPerSwing,
    critters:critterCounts(raw.critters)
  });
}
