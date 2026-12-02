import test from "node:test";
import assert from "node:assert/strict";
import {createInput} from "../src/input.js";

test("setup does not consume gameplay keys; returning to play clears held input",()=>{
  const browser=new EventTarget();
  const root=new EventTarget();
  const mine=new EventTarget();
  root.querySelector=()=>mine;
  root.querySelectorAll=()=>[];
  const original=globalThis.window;
  globalThis.window=browser;
  try{
    const input=createInput(root);
    const key=code=>{
      const event=new Event("keydown",{cancelable:true});
      Object.defineProperty(event,"code",{value:code});
      browser.dispatchEvent(event);
      return event.defaultPrevented;
    };
    const idle={x:0,z:0,use:false,tool:null};
    assert.equal(key("ArrowUp"),false);
    mine.dispatchEvent(new Event("click"));
    assert.deepEqual(input.sample(),idle);
    input.setEnabled(true);
    assert.equal(key("ArrowUp"),true);
    assert.equal(key("KeyE"),true);
    assert.deepEqual(input.sample(),{...idle,z:-1,use:true});
    key("Digit2");
    input.setEnabled(false);
    assert.equal(key("ArrowDown"),false);
    input.setEnabled(true);
    assert.deepEqual(input.sample(),idle);
  }finally{
    if(original===undefined)delete globalThis.window;
    else globalThis.window=original;
  }
});
