import * as T from "three";

export function makeMapThiefView(scene,mission,mesh){
  const root=new T.Group(),sphere=new T.SphereGeometry(1,12,8),box=new T.BoxGeometry(1,1,1);
  scene.add(root);
  const pigment=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.82,...extra});
  const red=pigment(0xee653e),claw=pigment(0xffa258),dark=pigment(0x282643),white=pigment(0xfff7d2),
    plank=pigment(0xbb7c49),rope=pigment(0x8b4f2b),paper=pigment(0xfff0a3,{emissive:0x7a5a20,emissiveIntensity:.4}),
    shell=pigment(0xfc95b4),track=pigment(0x9a603f),gold=pigment(0xffbf47);
  const group=(x,z)=>{const g=new T.Group();g.position.set(x,0,z);root.add(g);return g;};
  const [first,second,last]=mission.pieces;
  const walk=group(first.x,first.z+.85);
  for(let i=0;i<5;i++)mesh(walk,box,plank,0,.17,(i-2)*.23,1.85,.16,.21);
  for(const x of [-.68,.68])for(const z of [-.43,.43])mesh(walk,box,rope,x,.15,z,.15,.28,.16);
  const shellSpot=group(first.x,first.z);
  mesh(shellSpot,sphere,shell,0,.2,0,.43,.16,.32);
  for(let i=0;i<5;i++)mesh(shellSpot,sphere,white,(i-2)*.13,.27,-.04,.043,.038,.23).rotation.y=(i-2)*.19;
  const ropeSpot=group(second.x,second.z);
  for(const x of [-.48,.48])mesh(ropeSpot,box,plank,x,.47,0,.12,.88,.13);
  mesh(ropeSpot,box,rope,0,.64,0,.94,.05,.05);
  const papers=mission.pieces.map((p,i)=>{
    const g=group(p.x,p.z);
    const scrap=mesh(g,box,paper,0,i===1?.55:.40,0,.33,.06,.26);
    scrap.rotation.y=(i-1)*.35;
    mesh(g,box,red,.02,i===1?.59:.44,0,.12,.012,.035);
    return g;
  });
  const trail=new T.Group();root.add(trail);
  mission.tracks.forEach(({x,z},i)=>{
    for(const dx of [-.075,.075])mesh(trail,sphere,track,x+dx,.12,z+(i%2?.08:-.08),.105,.015,.046).rotation.y=.4;
  });
  const crab=group(last.x,last.z),body=mesh(crab,sphere,red,0,.33,0,.39,.20,.29);
  for(const side of [-1,1]){
    const eye=mesh(crab,sphere,white,side*.15,.51,.10,.081,.095,.078);
    mesh(crab,sphere,dark,eye.position.x,.527,.163,.036,.052,.027);
    for(let i=0;i<3;i++)mesh(crab,sphere,red,side*.39,.19,(i-1)*.13,.20,.045,.045).rotation.z=side*(.22+i*.12);
    mesh(crab,sphere,claw,side*.52,.31,.23,.17,.085,.11).rotation.y=side*.43;
  }
  const stolen=mesh(crab,box,paper,.08,.31,.32,.31,.045,.23);
  stolen.rotation.y=.27;
  const log=group(mission.treasure.x,mission.treasure.z);
  mesh(log,sphere,plank,.20,.23,.12,.66,.19,.23).rotation.y=.40;
  mesh(log,sphere,rope,.68,.23,-.07,.08,.145,.17);
  const cross=new T.Group();log.add(cross);
  for(const dir of [-1,1])mesh(cross,box,red,-.29,.17,-.28,.56,.024,.075).rotation.y=dir*Math.PI/4;
  const chest=new T.Group();log.add(chest);chest.position.set(-.34,0,-.35);
  mesh(chest,box,plank,0,.35,0,.61,.44,.45);
  mesh(chest,box,gold,0,.55,0,.66,.12,.50);
  mesh(chest,box,gold,0,.37,.241,.13,.15,.027);
  const loot=mesh(chest,sphere,white,0,.8,0,.24,.16,.16);
  let intro=0;
  return {
    draw(run,dt,phase){
      intro+=dt;
      const state=run.treasure;
      for(let i=0;i<papers.length;i++)papers[i].visible=state.pieces===i&&intro>1.55;
      trail.visible=state.pieces===2;
      cross.visible=state.pieces===3&&!state.complete;
      chest.visible=state.complete;
      loot.position.y=.84+Math.sin(phase*4)*.11;
      const t=Math.min(1,intro/1.7);
      crab.visible=intro<1.75||state.pieces===2;
      stolen.visible=intro<1.55;
      if(intro<1.75)crab.position.set(mission.spawn.x+.76+(first.x-mission.spawn.x-.76)*t,0,mission.spawn.z+(first.z-.5-mission.spawn.z)*t);
      else crab.position.set(last.x+.54+Math.sin(phase*5)*.13,0,last.z);
      body.position.y=.33+Math.abs(Math.sin(phase*12))*.035;
    },
    dispose(){scene.remove(root);sphere.dispose();box.dispose();[red,claw,dark,white,plank,rope,paper,shell,track,gold].forEach(m=>m.dispose());}
  };
}
