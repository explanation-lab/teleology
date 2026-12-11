// Pilot 2's reviewer controls operate on the same screens and scenes as the participant timeline.
window.ValleyReview={
  open(steps,render){
    const $=id=>document.getElementById(id),site=$("review-animal"),screen=$("review-screen"),tools=$("review-tools");
    const names={welcome:"Meet Rowan in the gondola",
      travel:"Cable ride to site", preview:"Rowan explains exploration", lock:"Lock the window", take_key:"Take the key",
      ladder:"At the ladder hatch",descent:"Climb down",explore:"Explore freely",ascent:"Climb back up",
      unlock:"Unlock the window",open_window:"Reopen the window",return:"Return cable ride",
      action:"Play", message:"Write to Rowan", receipt:"Rowan receives the note", best_choice:"Best purpose · follow-up", end:"Thank you"};
    const list=steps.map(s=>({...s,id:[s.place,s.phase,s.feature].filter(Boolean).join("."),group:s.group||s.place,
      label:names[s.phase]+(s.feature?" · "+Places[s.place].parts[s.feature][1].toLowerCase():"")}));
    site.add(new Option("Meet Rowan","start"));
    for(const [id,p] of Object.entries(Places))site.add(new Option(p.name+" · "+p.place,id));
    site.add(new Option("End of visit","end"));
    let current=0;
    const local=location.protocol==="file:";
    function params(){return new URLSearchParams(local?location.hash.slice(1):location.search);}
    function param(key,value,method){
      const url=new URL(location.href),p=params();if(value)p.set(key,value);else p.delete(key);
      if(local)url.hash=p;else url.search=p;history[method](null,"",url);
    }
    function cover(){
      const covered=list[current].phase==="best_choice"&&$("cover-labels").checked;
      document.body.classList.toggle("cover-pictures",covered);
      document.querySelectorAll(".card").forEach((b,i)=>{if(covered)b.setAttribute("aria-label","Picture "+(i+1));else b.removeAttribute("aria-label");});
    }
    function show(index,write="pushState",followVisit=false,sameScene=false){
      if(index<0||index>=list.length)return;
      current=index;const s=list[index],groups=new Map();site.value=s.group;screen.replaceChildren();
      for(const step of list.filter(item=>item.group===s.group)){
        const block={action:"Interactions",message:"Visitor message",receipt:"Visitor message",best_choice:"After both messages"}[step.phase]||"Visit";
        if(!groups.has(block)){const g=document.createElement("optgroup");g.label=block;groups.set(block,g);screen.append(g);}
        groups.get(block).append(new Option(step.label,step.id));
      }
      screen.value=s.id;$("review-prev").disabled=index===0;$("review-next").disabled=index===list.length-1;
      if(write&&params().get("step")!==s.id)param("step",s.id,write);
      $("review-labels").hidden=s.phase!=="best_choice";$("cover-labels").checked=params().get("labels")==="covered";
      $("review-regions").hidden=!["explore","action"].includes(s.phase);
      $("show-regions").checked=params().get("regions")==="1";
      render(index,followVisit,sameScene);cover();
    }
    function fromURL(){
      const id=(params().get("step")||"").replace(/^workshop\.action\.band_color$/,"workshop.action.spots");
      return Math.max(0,list.findIndex(s=>s.id===id));
    }
    site.onchange=()=>{
      const first=list.findIndex(s=>s.group===site.value&&s.phase==="explore");
      show(first<0?list.findIndex(s=>s.group===site.value):first);
    };
    screen.onchange=()=>show(list.findIndex(s=>s.id===screen.value));
    $("review-prev").onclick=()=>show(current-1);$("review-next").onclick=()=>show(current+1);$("review-replay").onclick=()=>show(current,false);
    $("show-regions").onchange=()=>{
      param("regions",$("show-regions").checked?"1":null,"replaceState");
      window.dispatchEvent(new Event("reviewregions"));
    };
    $("cover-labels").onchange=()=>{param("labels",$("cover-labels").checked?"covered":null,"replaceState");cover();};
    const toggle=$("toggle-review");
    function setTools(open){tools.hidden=!open;toggle.setAttribute("aria-expanded",String(open));toggle.textContent=open?"Hide controls":"Show controls";}
    toggle.onclick=()=>setTools(tools.hidden);
    for(const event of ["fullscreenchange","webkitfullscreenchange"])document.addEventListener(event,()=>{
      if(document.fullscreenElement||document.webkitFullscreenElement)setTools(false);
    });
    window.addEventListener("popstate",()=>show(fromURL(),false));show(fromURL(),"replaceState");return show;
  }
};
