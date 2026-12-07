// Small silhouettes use the same fur and accent colors as the 3D critters.
const portraits={
  chicken:['#9a3f50','<path d="M15 15q-4-5 1-8 4-1 5 4 0-7 5-6 5 2 1 8" fill="#f45b5e"/><path d="M12 31V22q0-9 10-10 11-1 12 10v9q-2 7-11 7t-11-7" fill="#fff3dc"/><path d="m29 25 11 4-11 4Z" fill="#ffac54"/><path d="M26 32q3 6 6 0" fill="#f45b5e"/><path d="m19 22 7 3" stroke="#563e3e" stroke-width="2.5" stroke-linecap="round"/><circle cx="24" cy="27" r="1.7" fill="#2f292a"/>'],
  pig:['#71436a','<path d="M13 24Q8 11 11 9q5-3 11 7m6 0q7-11 11-7 3 3-3 17" fill="#e991a9"/><path d="m12 13 8 7m17-7-7 7" stroke="#c25c7e" stroke-width="3" stroke-linecap="round"/><ellipse cx="24" cy="26" rx="15" ry="12" fill="#efa0b6"/><ellipse cx="24" cy="31" rx="9" ry="6" fill="#c25c7e"/><path d="M20 30v2m8-2v2" stroke="#6b3d51" stroke-width="2.4" stroke-linecap="round"/><path d="m14 22 5 2m15-2-5 2" stroke="#533348" stroke-width="2.2" stroke-linecap="round"/>'],
  bear:['#485b47','<circle cx="12" cy="13" r="7" fill="#a56b46"/><circle cx="36" cy="13" r="7" fill="#a56b46"/><circle cx="12" cy="13" r="3.5" fill="#583a31"/><circle cx="36" cy="13" r="3.5" fill="#583a31"/><path d="M8 27v-4q0-13 16-13t16 13v4q0 12-16 12T8 27" fill="#a56b46"/><ellipse cx="24" cy="31" rx="10" ry="7" fill="#dcac78"/><path d="M21 28q3-2 6 0 0 3-3 3t-3-3m3 4q3 4 6 0" fill="#583a31"/><circle cx="17" cy="23" r="2" fill="#392a29"/><circle cx="31" cy="23" r="2" fill="#392a29"/>'],
  goose:['#396478','<path d="M12 39q5-5 5-15v-7q0-9 10-9 9 0 10 9 0 8-9 9l1 13Z" fill="#fffaf0"/><path d="M35 17q7 0 9 4-2 6-11 3Z" fill="#ee8951"/><path d="m23 29 1 8" stroke="#e2d4c1" stroke-width="3" stroke-linecap="round"/><circle cx="31" cy="16" r="2.1" fill="#333243"/>'],
  raccoon:['#4d4d69','<path d="M10 25 8 11q0-4 4-3l10 8m4 0 10-8q4-1 4 3l-2 14" fill="#9296ad"/><path d="m12 12 6 7m18-7-6 7" stroke="#393a52" stroke-width="3" stroke-linecap="round"/><path d="M6 29q4-16 18-16t18 16L24 40Z" fill="#acb0c3"/><path d="M8 26q6-8 16 1 10-9 16-1l-6 9-10-3-10 3Z" fill="#393a52"/><circle cx="17" cy="26" r="2" fill="#fff4de"/><circle cx="31" cy="26" r="2" fill="#fff4de"/><path d="M21 32q3-2 6 0l-3 4Z" fill="#2a2b40"/>'],
  chicks:['#56704b','<ellipse cx="21" cy="29" rx="14" ry="10" fill="#ffc75e"/><circle cx="28" cy="20" r="10" fill="#ffe28c"/><path d="m36 20 8 4-8 4Z" fill="#f58c51"/><circle cx="31" cy="19" r="1.8" fill="#342f35"/>']
};

export function critterPortrait(kind){
  const [backdrop,drawing]=portraits[kind];
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox","0 0 48 48");
  svg.setAttribute("aria-hidden","true"); // The adjacent label already names the animal.
  svg.classList.add("critter-portrait");
  svg.dataset.critter=kind;
  svg.innerHTML='<rect width="48" height="48" rx="12" fill="'+backdrop+'"/>'+drawing;
  return svg;
}
