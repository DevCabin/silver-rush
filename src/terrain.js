// A theme is terrain data, not a second game engine: each still uses the same
// trail, blocker grid, mining rules, and streamed 3D sections.
const TERRAIN = {
  woodland: {
    name:"Woodland", districts:["Trailhead","Midwood","Silver Ridge"], trail:0xeac289,
    sky:0x9ed2b0, backdrop:0x9ac6a9, earth:0x96643e
  },
  mountain: {
    name:"Snowy Mountain", districts:["Base Camp","Frost Pass","Silver Summit"], trail:0x9cb8d5,
    ground:0xdcecf6, patch:0xc6ddeb, leaf:[0x1d5b63,0x358076,0x2a686c],
    sky:0xbacfe7, backdrop:0xc3d8ee, earth:0x71849c, skip:.33,
    routes:[
      ["Snowcap Traverse",[-7,13,2,-14],[3,-4,3]],
      ["Frostpine Switchback",[12,-10,9,-6],[-3,3,-3]],
      ["Glacier Steps",[-14,-1,13,-5],[4,-3,2]],
      ["White Peak Pass",[2,14,-12,8],[1,-4,4]]
    ]
  },
  beach: {
    name:"Beach", districts:["Landing","Palm Cove","Silver Point"], trail:0xdeaa69,
    ground:0xf0d495, patch:0xf7e6b1, leaf:[0x3b9261,0x6ab66f,0x478566],
    sky:0xb8e6e2, backdrop:0x259dad, earth:0xba956d, maxX:24, skip:.44,
    routes:[
      ["Seaglass Strand",[17,10,-6,13],[-1,3,1]],
      ["Driftwood Bay",[17,4,13,-3],[3,1,-2]],
      ["Suncrest Cove",[15,8,-9,15],[3,-3,2]],
      ["Golden Tide",[18,-1,12,6],[1,-3,3]]
    ]
  }
};
export function terrainTheme(value){
  return value==="mountain"||value==="beach"?value:"woodland";
}
export function terrainProfile(value){return TERRAIN[terrainTheme(value)];}
