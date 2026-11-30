(async () => {
  "use strict";
  const M=PilotMaterials,query=new URLSearchParams(location.search),stage=ValleyPlayer;
  const slots=["leftmost","center_left","center_right","rightmost"];
  const root=document.querySelector("#experiment");
  const reviewing=Boolean(window.ValleyReview);
  // jsPsych clears its trial container between answers. Keep this row mounted across the five judgments.
  const purposeDisplay=document.createElement("div");
  let displayedOptions=null;
  let lab=null;
  function message(title,copy){
    purposeDisplay.remove();stage.stop();
    root.innerHTML='<section class="message"><h1 tabindex="-1"></h1><p role="status"></p></section>';
    root.querySelector("h1").textContent=title;root.querySelector("p").textContent=copy;
    root.querySelector("h1").focus();
  }
  if(!reviewing&&query.has("study")){
    try{
      if(window.ValleyAssets)throw Error("Open the online study link provided by the researcher.");
      const {default:connect}=await import("./vendor/explanation-lab-client.js");
      lab=await connect({experimentVersion:M.version});
      if(lab.study.experimentVersion!==M.version)throw Error("Please open the Willow Valley link provided by the researcher.");
    }catch(e){message("The visit could not start",e.message);return;}
  }
  const cohort=query.get("cohort")||lab?.launch.condition;
  if(!reviewing&&(cohort==="child"||lab?.launch.condition==="child")){
    message("This pilot is for adults","Please use the study link provided by the researcher.");return;
  }
  const labels={study_version:M.version,cohort:"adult",consent_version:"teleology-exp1-adult-pilot-consent-v1",
    ...(lab?{condition:lab.launch.condition}:{participant_id:query.get("pid")||null})};
  const resumeKey="willow-valley."+M.version;
  const launchId=location.pathname+location.search;
  let run;
  if(!reviewing)try{
    const prior=JSON.parse(sessionStorage.getItem(resumeKey));
    if(prior?.launch===launchId&&prior.plans?.length===M.animals.length&&Array.isArray(prior.rows)){
      run=prior;
      // A legacy run at the welcome screen has shown no stimuli or card positions yet.
      if(!run.rows.length)for(const plan of run.plans)delete plan.options;
    }
  }catch{}
  const psych=reviewing?null:initJsPsych({display_element:"experiment",
    on_data_update(row){
      if(row.study_step!==run.rows.length+1)throw Error("The visit sequence changed unexpectedly.");
      run.rows.push(row);if(run.rows[0].consented)save();
    },
    on_finish:finish,
  });
  function planAnimal(id){
    const properties=ANIMALS.find(a=>a.id===id).properties.map(f=>f.id);
    return {id,order:reviewing?properties:psych.randomization.shuffle(properties)};
  }
  if(!run)run={launch:launchId,session:globalThis.crypto?.randomUUID?.()||"v-"+Date.now()+"-"+Math.random().toString(36).slice(2),
    plans:(reviewing?M.animals:psych.randomization.shuffle([...M.animals])).map(planAnimal),rows:[],started:Date.now()};
  function save(){
    try{sessionStorage.setItem(resumeKey,JSON.stringify(run));}catch{}
    if(!lab){try{localStorage.setItem("teleology.pilot2."+run.session,JSON.stringify(run.rows));}catch{}}
  }
  const visits=run.plans.map(p=>p.id);
  psych?.data.addProperties({...labels,session_id:run.session,animal_order:visits,presentation_audio:"none"});
  function fields(f){return {feature_id:f.id,feature_text:f.text,category:f.category,norming_item_id:f.normingItemId};}
  function buildVisit(plan,visit){
    const animal=ANIMALS.find(a=>a.id===plan.id),habitat=M.habitats[animal.id];
    const byId=id=>animal.properties.find(f=>f.id===id);
    // Started runs from the earlier procedure resume with their saved layout.
    const options=(plan.options??plan.order).map(byId);
    const layout=options.map((f,i)=>({...fields(f),position:i+1,slot:slots[i],clip_position:plan.order.indexOf(f.id)+1}));
    const data={animal_id:animal.id,animal_name:animal.name,habitat:habitat.name,visit_position:visit+1,
      clip_order:plan.order,card_order_policy:plan.options?"independent_shuffle":"clip_order",option_layout:layout,...(habitat.stimulusRevision?{stimulus_revision:habitat.stimulusRevision}:{})};
    const step=(phase,feature=null)=>({phase,animal,habitat,feature,options,data});
    return [step(visit?"hub":"welcome"),step("travel"),step("intro"),...plan.order.map(id=>step("clip",byId(id))),
      step("instructions"),...plan.order.map(id=>step("yes_no",byId(id))),step("best_choice")];
  }
  const steps=[{phase:"consent"},...run.plans.flatMap(buildVisit),{phase:"demographics"}];
  const displayMode=document.getElementById("full-screen"),displayHelp=document.querySelector(".fullscreen-help");
  const isFull=()=>Boolean(document.fullscreenElement||document.webkitFullscreenElement);
  function syncDisplayMode(){
    const full=isFull();
    displayMode.hidden=full&&!reviewing;displayMode.textContent=full?"Exit full screen":"Full screen";
    displayHelp.hidden=true;
  }
  function fullscreenHelp(){
    displayHelp.textContent="Use your browser’s full-screen command to expand the study.";
    if(window.top!==window.self&&(reviewing||run.rows.length===0)){
      const link=document.createElement("a");link.href=location.href;link.target="_blank";link.rel="noopener";
      link.textContent="Open this study in a browser tab";displayHelp.replaceChildren(link);
    }
    displayHelp.hidden=false;
  }
  async function enterFullScreen(){
    if(isFull())return;
    try{
      const page=document.documentElement;
      if(page.requestFullscreen)await page.requestFullscreen({navigationUI:"hide"});
      else if(page.webkitRequestFullscreen)page.webkitRequestFullscreen();
      else fullscreenHelp();
    }catch{fullscreenHelp();}
  }
  displayMode.onclick=async()=>{
    if(!isFull()){await enterFullScreen();return;}
    try{
      if(document.exitFullscreen)await document.exitFullscreen();
      else document.webkitExitFullscreen();
    }catch{fullscreenHelp();}
  };
  for(const e of ["fullscreenchange","webkitfullscreenchange"])document.addEventListener(e,syncDisplayMode);
  for(const e of ["fullscreenerror","webkitfullscreenerror"])document.addEventListener(e,fullscreenHelp);
  syncDisplayMode();
  function ending(){
    purposeDisplay.remove();
    root.innerHTML='<section class="screen" data-phase="end"><footer class="caption"><h1 tabindex="-1">Thank you for visiting Willow Valley!</h1></footer></section>';
    const caption=root.querySelector(".caption");
    stage.stage("end",null,null,()=>{},()=>{});
    caption.querySelector("h1").focus();
    return caption;
  }
  let submitting=false;
  async function finish(){
    if(submitting)return;
    if(!run.rows[0]?.consented){
      message("Thank you","You have chosen not to participate. You may close this window.");return;
    }
    const responses=run.rows.filter(r=>r.phase==="yes_no"||r.phase==="best_choice");
    if(responses.length!==5*run.plans.length||run.rows.at(-1)?.phase!=="demographics"){message("This visit is incomplete","Please let the researcher know.");return;}
    if(lab){
      submitting=true;message("Saving your answers","Please keep this window open.");
      try{
        await lab.submitAndRedirect(run.rows,{durationMs:Date.now()-run.started,metadata:{
          experimentVersion:M.version,schemaVersion:"4.0.0",demographicFields:DEMOGRAPHIC_FIELDS,animalCount:run.plans.length,responseCount:responses.length},showRetryScreen:false});
      }catch(e){
        submitting=false;message("Your answers still need to be saved","Please keep this window open and try again.");
        const b=document.createElement("button");b.className="pill";b.textContent="Try again";b.onclick=finish;
        root.querySelector(".message").append(b);return;
      }
    }
    try{sessionStorage.removeItem(resumeKey);}catch{}
    const caption=ending();
    if(!lab){
      const download=()=>new jsPsychModule.DataCollection(run.rows.filter(r=>["consent","response","demographic"].includes(r.trial_role))).localSave("csv","willow-valley-"+run.session+".csv");
      const b=document.createElement("button");b.className="pill";b.textContent="Save answers";b.onclick=download;caption.append(b);download();
    }
  }
  class StudyForm {
    static info={name:"willow-valley-form",version:"1.0.0",parameters:{index:{type:jsPsychModule.ParameterType.INT,default:undefined}}};
    constructor(engine){this.engine=engine;}
    trial(display,{index}){
      const phase=steps[index].phase,consent=phase==="consent",started=performance.now();
      purposeDisplay.remove();stage.stop();
      const buttons=consent
        ? '<button type="button" class="pill" value="agree">I agree</button><button type="button" class="pill" value="decline">I do NOT agree</button>'
        : '<button type="submit" class="pill">Finish study</button>';
      display.innerHTML=`<div class="form-screen" data-phase="${phase}"><form class="study-form">${consent?EXPERIMENT_1_CONSENT:EXPERIMENT_1_DEMOGRAPHICS}<div class="form-actions">${buttons}</div></form></div>`;
      const form=display.querySelector("form"),heading=form.querySelector("h1,h2");
      heading.tabIndex=-1;heading.focus({preventScroll:true});
      let closed=false;
      this.dispose=()=>{closed=true;};
      const complete=(extra)=>{
        if(closed)return;
        closed=true;
        this.engine.finishTrial({study_step:index+1,phase,task:phase,trial_role:consent?"consent":"demographic",
          rt:Math.round(performance.now()-started),...extra});
      };
      if(consent){
        for(const button of form.querySelectorAll("button")){
          button.onclick=()=>complete({response:button.textContent,consented:button.value==="agree"});
        }
      }else{
        form.onsubmit=event=>{
          event.preventDefault();
          const answers=new FormData(form);
          const response=Object.fromEntries(DEMOGRAPHIC_FIELDS.map(name=>[name,answers.get(name)||null]));
          complete({response,...response});
        };
      }
    }
  }
  const pluginFor=phase=>phase==="consent"||phase==="demographics"?StudyForm:Visit;
  class Visit {
    static info={name:"willow-valley",version:"2.0.0",parameters:{index:{type:jsPsychModule.ParameterType.INT,default:undefined}}};
    constructor(engine){this.engine=engine;}
    trial(display,trial){
      const {phase,animal,habitat,feature,options,data}=steps[trial.index],onset=performance.now();
      const rating=phase==="yes_no",choice=phase==="best_choice";
      if(rating||choice){
        if(!purposeDisplay.isConnected){
          display.replaceChildren();root.prepend(purposeDisplay);
        }
        display=purposeDisplay;
      }else purposeDisplay.remove();
      const i=feature?data.clip_order.indexOf(feature.id):-1;
      let available=null,closed=false,prompt,mode=null,pending;
      this.dispose=()=>{closed=true;clearTimeout(pending);stage.stop();};
      const $=s=>display.querySelector(s);
      const row={...data,study_step:trial.index+1,phase,...(feature?fields(feature):{}),clip_position:i<0?null:i+1};
      function ready(kind){
        if(closed)return;
        mode=kind;if(available===null)available=performance.now();
        display.querySelectorAll(rating?".hand":choice?".card":"button[disabled]").forEach(b=>b.disabled=false);
      }
      const finishTrial=(extra={},selection=null)=>{
        if(closed||available===null)return;
        closed=true;const now=performance.now();
        const result={...row,prompt,stimulus_mode:mode,trial_role:selection?"response":"presentation",
          ...(selection?{rt:Math.round(now-available),response_available_ms:Math.round(available-onset),rt_from_onset_ms:Math.round(now-onset)}:{}),...extra};
        const next=()=>{stage.stop();this.engine.finishTrial(result);};
        if(selection){selection.classList.add("picked");display.querySelectorAll("button").forEach(b=>b.disabled=true);pending=setTimeout(next,160);}
        else next();
      };
      function retry(fn){
        if(closed)return;
        let button=$(".error");
        if(!button){button=document.createElement("button");button.className="pill error";button.textContent="Try again";$(".screen").append(button);}
        button.onclick=()=>{button.remove();fn();};
      }
      function footer(text,buttons){
        prompt=text;
        const heading=phase==="instructions"?M.purposeHTML(prompt):prompt;
        display.innerHTML=`<section class="screen" data-phase="${phase}"><footer class="caption"><h1 tabindex="-1">${heading}</h1>${buttons}</footer></section>`;
        $("h1").focus({preventScroll:true});
      }
      function next(label){return `<button type="button" class="pill next" disabled>${label}</button>`;}
      if(rating||choice){
        stage.stop();
        if(displayedOptions!==options){
          const cards=options.map(f=>`<button class="card" type="button" data-feature="${f.id}" disabled><img src="${M.asset(M.featureFile(animal,f.id,"jpg"))}" alt="" draggable="false"><span>${f.text[0].toUpperCase()+f.text.slice(1)}</span></button>`).join("");
          const hands=["yes","no"].map(k=>`<button type="button" class="hand" data-answer="${k}" aria-label="${k==="yes"?"Yes":"No"}" disabled><img src="${M.asset("media/controls/"+k+".webp")}" alt=""></button>`).join("");
          display.innerHTML=`<section class="screen purpose-screen"><div class="cards">${cards}</div><footer class="caption"><h1 tabindex="-1"></h1><div class="hands">${hands}</div><p class="choice-cue" hidden>${M.choosePicture}</p></footer></section>`;
          displayedOptions=options;
        }
        $(".screen").dataset.phase=phase;
        $(".error")?.remove();
        prompt=rating?M.question(animal,feature):M.best(animal);
        $("h1").innerHTML=M.purposeHTML(prompt);
        $(".hands").hidden=choice;$(".choice-cue").hidden=rating;
        display.querySelectorAll(".card").forEach((button,index)=>{
          const f=options[index];
          button.disabled=true;button.classList.remove("picked");
          if(rating&&f.id===feature.id)button.setAttribute("aria-current","true");
          else button.removeAttribute("aria-current");
          button.onclick=choice?()=>finishTrial({...fields(f),clip_position:data.clip_order.indexOf(f.id)+1,
            response:f.id,response_position:index+1,response_slot:slots[index]},button):null;
        });
        display.querySelectorAll(".hand").forEach((button,index)=>{
          button.disabled=true;button.classList.remove("picked");
          button.onclick=rating?()=>finishTrial({response:button.dataset.answer,response_position:index+1},button):null;
        });
        if(rating){
          row.answer_positions=["yes","no"];
          const index=options.indexOf(feature);
          row.highlight_position=index+1;row.highlight_slot=slots[index];
        }
        $("h1").focus({preventScroll:true});
        const images=Array.from(display.querySelectorAll(".card img"));
        const decode=()=>Promise.all(images.map(img=>img.decode())).then(()=>ready(rating?"four_stills_highlighted":"four_stills")).catch(()=>retry(()=>{
          images.filter(img=>!img.naturalWidth).forEach(img=>img.src=img.src);decode();
        }));
        decode();return;
      }
      const copy={
        welcome:[M.welcome,"Start exploring"],hub:["Back in Willow Valley. Let’s visit another animal.","Visit "+habitat.name],
        travel:[M.travel(habitat),"Meet "+animal.name],intro:[M.intro(animal,habitat),"Watch first clip"],
        clip:[feature?M.clip(animal,feature):"",i===3?"Go to questions":"Watch next clip"],instructions:[M.instructions(animal),"Start questions"],
      }[phase];
      footer(copy[0],next(copy[1]));
      $(".next").onclick=()=>{
        if(!reviewing&&phase==="welcome")enterFullScreen();
        finishTrial(phase==="clip"?{clip_file:mode==="movie"?document.getElementById("movie").dataset.clipFile:null,clip_duration_ms:6000}:{});
      };
      stage.stage(phase,animal,feature,ready,retry);
    }
  }
  if(reviewing){
    let active;
    ValleyReview.open(steps,(index,advance)=>{
      active?.dispose();stage.stop();
      if(index===steps.length){ending();return;}
      const Plugin=pluginFor(steps[index].phase);
      active=new Plugin({finishTrial:advance});active.trial(root,{index});
    });
    return;
  }
  if(run.rows.length===steps.length){await finish();return;}
  const timeline=steps.map(({phase},index)=>({type:pluginFor(phase),index}));
  const remaining=timeline.slice(Math.max(1,run.rows.length));
  const afterConsent={timeline:remaining,conditional_function:()=>run.rows[0]?.consented===true};
  psych.run(run.rows.length?[afterConsent]:[timeline[0],afterConsent]);
})().catch(e=>{
  ValleyPlayer.stop();const display=document.getElementById("experiment");
  display.innerHTML='<section class="message"><h1>The visit could not open</h1><p></p></section>';
  display.querySelector("p").textContent=e.message;
});
