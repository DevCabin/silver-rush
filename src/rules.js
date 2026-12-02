const hats=['explorer','cap','beanie'];
export const OUTFITS=Object.freeze({teal:0x2ca99b,berry:0xb84182,blue:0x477bc4});
const yields=[1,3];
export const DEFAULT_RULES=Object.freeze({hat:'explorer',outfit:'teal',silverPerSwing:1});

// HTML provides friendly choices; this function is the actual data boundary.
export function adventureRules(raw={}){
  return Object.freeze({
    hat:hats.includes(raw.hat)?raw.hat:DEFAULT_RULES.hat,
    outfit:Object.hasOwn(OUTFITS,raw.outfit)?raw.outfit:DEFAULT_RULES.outfit,
    silverPerSwing:yields.includes(raw.silverPerSwing)?raw.silverPerSwing:DEFAULT_RULES.silverPerSwing
  });
}
