// This script is loaded exclusively by review.html. The selectors and direct
// links expose the same screens the participant timeline renders.
window.ValleyReview={
  open(steps,render){
    const $=id=>document.getElementById(id);
    const animal=$("review-animal"),screen=$("review-screen"),tools=$("review-tools"),toggle=$("toggle-review");
    const labels={consent:"Adult consent",demographics:"Demographic information",welcome:"Welcome to Willow Valley",hub:"Return to the village",travel:"Journey to habitat",intro:"Meet the animal",
      instructions:"Question instructions",clip:"Watch",yes_no:"Yes or No",best_choice:"Choose the best answer"};
    const list=steps.map(s=>({
      id:[s.animal?.id,s.phase,s.feature?.id].filter(Boolean).join("."),
      group:s.animal?.id??(s.phase==="consent"?"start":"end"),label:labels[s.phase]+(s.feature?" · "+s.feature.text:""),phase:s.phase
    }));
    list.push({id:"end",group:"end",label:"Thank you",phase:"end"});
    animal.add(new Option("Start of visit","start"));
    for(const a of ANIMALS)animal.add(new Option(a.name+" · "+PilotMaterials.habitats[a.id].name,a.id));
    animal.add(new Option("End of visit","end"));
    let current;
    function cover(){
      const checked=list[current].phase==="best_choice"&&$("cover-labels").checked;
      document.body.classList.toggle("cover-pictures",checked);
      document.querySelectorAll(".card").forEach((card,i)=>{
        if(checked)card.setAttribute("aria-label","Picture "+(i+1));else card.removeAttribute("aria-label");
      });
    }
    // File URLs permit history changes to the fragment. Hosted reviewer links use the query.
    const local=location.protocol==="file:";
    function params(){return local&&location.hash?new URLSearchParams(location.hash.slice(1)):new URLSearchParams(location.search);}
    function setParam(key,value,method){
      const url=new URL(location.href),state=params();
      if(value)state.set(key,value);else state.delete(key);
      if(local)url.hash=state.toString();else url.search=state.toString();
      history[method](null,"",url);
    }
    $("cover-labels").onchange=()=>{
      setParam("labels",$("cover-labels").checked?"covered":null,"replaceState");cover();
    };
    function show(index,write){
      if(index<0||index>=list.length)return;
      current=index;const item=list[current];
      animal.value=item.group;screen.replaceChildren();
      const groups=new Map();
      for(const s of list.filter(s=>s.group===item.group)){
        const block={clip:"Observation clips",yes_no:"Purpose questions",instructions:"Purpose questions",best_choice:"Final choice"}[s.phase]||"Visit";
        if(!groups.has(block)){
          const group=document.createElement("optgroup");group.label=block;screen.append(group);groups.set(block,group);
        }
        groups.get(block).append(new Option(s.label,s.id));
      }
      screen.value=item.id;$("review-prev").disabled=index===0;$("review-next").disabled=index===list.length-1;
      if(write&&params().get("step")!==item.id)setParam("step",item.id,write==="replace"?"replaceState":"pushState");
      $("review-labels").hidden=item.phase!=="best_choice";
      $("cover-labels").checked=params().get("labels")==="covered";
      render(current,()=>show(index+1,true));cover();
    }
    function fromUrl(){return Math.max(0,list.findIndex(s=>s.id===params().get("step")));}
    animal.onchange=()=>{
      const intro=list.findIndex(s=>s.group===animal.value&&s.phase==="intro");
      show(intro<0?list.findIndex(s=>s.group===animal.value):intro,true);
    };
    screen.onchange=()=>show(list.findIndex(s=>s.id===screen.value),true);
    $("review-prev").onclick=()=>show(current-1,true);$("review-next").onclick=()=>show(current+1,true);
    $("review-replay").onclick=()=>show(current,false);
    function setTools(open){
      tools.hidden=!open;toggle.setAttribute("aria-expanded",String(open));
      toggle.textContent=open?"Hide controls":"Show controls";
    }
    toggle.onclick=()=>setTools(tools.hidden);
    for(const event of ["fullscreenchange","webkitfullscreenchange"])document.addEventListener(event,()=>{
      if(document.fullscreenElement||document.webkitFullscreenElement)setTools(false);
    });
    window.addEventListener("popstate",()=>show(fromUrl(),false));
    show(fromUrl(),"replace");
  }
};
