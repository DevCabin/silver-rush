// The window size is in world units, independent of the size of the woodland.
export function framing(aspect){
  const halfHeight=aspect>=1.25 ? 5.75 : aspect>=.85 ? 6.05 : 5.25;
  return {halfHeight,halfWidth:halfHeight*aspect};
}

export function follow(focus, hero, dt, snap=false){
  const blend=snap ? 1 : 1-Math.exp(-8*dt);
  focus.x+=(hero.x-focus.x)*blend;
  // Look a little ahead along the northbound route while keeping the hero in frame.
  focus.z+=(hero.z-1.1-focus.z)*blend;
  return focus;
}
