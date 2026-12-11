(async () => {
  "use strict";
  const version="willow-discovery-pilot3-adult-v5",query=new URLSearchParams(location.search);
  const root=document.querySelector("#experiment"),world=document.querySelector("#app"),review=window.ValleyReview;
  const sites=Object.keys(Places);
  const features=place=>Object.keys(Places[place].parts);
  const layouts={
    inside_forward:{mirrorButtons:false,mirrorFeatures:false},
    inside_reverse:{mirrorButtons:false,mirrorFeatures:true},
    behavior_forward:{mirrorButtons:true,mirrorFeatures:false},
    behavior_reverse:{mirrorButtons:true,mirrorFeatures:true}
  };
  let lab=null,psych=null;
  if(!review&&(query.has("study")||query.has("PROLIFIC_PID")||query.has("mode"))){
    const status=document.createElement("section");
    status.className="message";status.setAttribute("role","status");status.textContent="Opening Willow Valley…";root.replaceChildren(status);
    const {default:connect}=await import("./vendor/explanation-lab-client.js");
    lab=await connect({experimentVersion:version});
    if(lab.study.experimentVersion!==version||!Object.hasOwn(layouts,lab.launch.condition))
      throw Error("Please open the current study link provided by the researcher.");
    if(lab.launch.preflightToken){root.textContent="Sandbox connection verified.";return;}
  }
  const launchIdentity=lab?[lab.launch.studyKey,lab.launch.mode,lab.launch.condition,lab.launch.participant]:["preview"];
  const key="willow.experiment2.pilot3.v5:"+JSON.stringify(launchIdentity);
  function shuffled(items){
    const result=[...items];
    for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}
    return result;
  }
  function newRun(){
    const orderOf=items=>review?[...items]:shuffled(items);
    const condition=lab?.launch.condition??orderOf(Object.keys(layouts))[0];
    const {mirrorButtons,mirrorFeatures}=layouts[condition];
    const groupOrder=mirrorButtons?["activity","inside"]:["inside","activity"];
    const buttonLayouts=Object.fromEntries(sites.map(place=>[place,groupOrder.flatMap((path,groupIndex)=>{
      const items=[...Places[place].discoveries[path]];
      if(mirrorFeatures!==(place==="workshop"))items.reverse();
      return items.map((feature,i)=>({path,feature,label:Paths[path].options[mirrorButtons?1-i:i],
        position:i+1,category_position:groupIndex+1}));
    })]));
    return {version,condition,started_at:Date.now(),category_order:groupOrder,button_layouts:buttonLayouts,
      session:crypto.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2),
      order:orderOf(sites),card_orders:Object.fromEntries(sites.map(p=>[p,review?features(p):shuffled(features(p))])),
      step:0,events:[],messages:[],choices:[],drafts:{},active_ms:{},open_action:null};
  }
  let run;
  if(!review){try{run=JSON.parse(sessionStorage.getItem(key));}catch{}}
  if(run?.version!==version)run=newRun();
  function save(){if(!review&&run.consent?.accepted){try{sessionStorage.setItem(key,JSON.stringify(run));}catch{/* Export still works without tab storage. */}}}
  function log(type,fields={}){
    if(review)return;
    run.events.push({sequence:run.events.length+1,time:new Date().toISOString(),type,...fields});save();
  }
  const steps=[{phase:"consent",group:"start"},{phase:"welcome",group:"start"}];
  for(const place of run.order){
    for(const phase of ["travel","preview","descent","explore"])steps.push({phase,place});
    if(review)for(const feature of features(place))steps.push({phase:"action",place,feature});
    for(const phase of ["ascent","open_window","message","receipt"])steps.push({phase,place});
    if(place===run.order.at(-1))steps.push({phase:"return",place});
  }
  for(const place of run.order)steps.push({phase:"best_choice",place});
  steps.push({phase:"demographics",group:"end"},{phase:"end",group:"end"});
  const visit=place=>run.order.indexOf(place)+1;
  let epoch=0,current,stage,loading,goReview,started=null,clockKey=null;
  function checkpoint(){
    if(started!==null){const now=performance.now();run.active_ms[clockKey]=(run.active_ms[clockKey]||0)+now-started;started=now;save();}
  }
  function startClock(){
    clockKey=[current.phase,current.place].filter(Boolean).join(".");
    started=document.hidden?null:performance.now();
  }
  function elapsed(){checkpoint();return Math.round(run.active_ms[clockKey]||0);}
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden){checkpoint();started=null;}else if(clockKey)started=performance.now();
    if(current?.phase==="explore")log(document.hidden?"tab_hidden":"tab_visible",{place:current.place});
  });
  window.addEventListener("pagehide",()=>{checkpoint();started=null;});
  window.addEventListener("pageshow",e=>{if(e.persisted&&clockKey&&!document.hidden)started=performance.now();});
  function el(tag,text,cls){const node=document.createElement(tag);if(cls)node.className=cls;if(text)node.textContent=text;return node;}
  function button(text,fn){const b=el("button",text,"pill primary");b.type="button";b.onclick=fn;return b;}
  function screen(cls){
    const section=el("section",null,"screen "+(cls||""));section.dataset.phase=current.phase;
    root.replaceChildren(section);return section;
  }
  function focus(h){h.tabIndex=-1;h.focus({preventScroll:true});}
  const fullButton=document.querySelector("#full-screen"),fullHelp=document.querySelector(".fullscreen-help");
  const isFull=()=>Boolean(document.fullscreenElement||document.webkitFullscreenElement);
  function syncFull(){fullButton.hidden=!review&&isFull();fullButton.textContent=isFull()?"Exit full screen":"Full screen";fullHelp.hidden=true;}
  function enterFull(){
    if(isFull())return;
    const page=document.documentElement,request=page.requestFullscreen||page.webkitRequestFullscreen;
    const help=()=>{fullHelp.textContent="Use your browser’s full-screen command to expand the study.";fullHelp.hidden=false;};
    if(request){try{Promise.resolve(request.call(page)).catch(help);}catch{help();}}else help();
  }
  fullButton.onclick=()=>isFull()?(document.exitFullscreen||document.webkitExitFullscreen)?.call(document):enterFull();
  for(const name of ["fullscreenchange","webkitfullscreenchange"])document.addEventListener(name,syncFull);syncFull();

  function move(index=run.step+1,follow=true){
    if(review){goReview(index,undefined,follow);return;}
    checkpoint();started=null;clockKey=null;run.step=index;save();
    psych.finishTrial({phase:current.phase,place:current.place??null});
  }
  function panel(kicker,title,body,label,fn){
    const card=el("article",null,"editorial"),h=el("h1",title);
    if(kicker)card.append(el("p",kicker,"eyebrow"));
    card.append(h);if(body)card.append(el("p",body));if(label)card.append(button(label,fn));
    screen().append(card);focus(h);return card;
  }
  function footer(title,detail,label,fn){
    const bar=el("footer",null,"activity-footer"),copy=el("div"),h=el("h1",title),p=el("p",detail);
    copy.append(h,p);bar.append(copy);const b=label?button(label,fn):null;if(b)bar.append(b);
    screen().append(bar);focus(h);return {p,b};
  }
  function markPlaying(feature){
    for(const b of root.querySelectorAll(".path-button")){
      b.classList.toggle("playing",b.dataset.feature===feature);
    }
  }
  const inputSource=event=>event.pointerType||(event.detail===0?"keyboard":"button");
  function explorationDock(place,previewFeature){
    const dock=el("div",null,"exploration-dock"),controls=el("div",null,"exploration-controls");
    const categories=el("div",null,"path-options"),groups=[];
    categories.setAttribute("role","group");categories.setAttribute("aria-label","What to explore");
    controls.append(el("p","Drag "+Places[place].subject+" to turn it.","explore-hint"),categories);
    dock.append(controls);
    const layout=run.button_layouts[place];
    const lastChange=run.events.findLast(e=>e.place===place&&(e.type==="category_open"||e.type==="category_close"));
    let selected=previewFeature?layout.find(slot=>slot.feature===previewFeature).path:
      lastChange?.type==="category_open"?lastChange.path:null;

    function updateGroups(){
      for(const {path,trigger,panel} of groups){
        panel.hidden=path!==selected;trigger.setAttribute("aria-expanded",String(!panel.hidden));
      }
    }
    for(const [index,path] of run.category_order.entries()){
      const label=Paths[path].label;
      const trigger=button(label,event=>{
        const previous=selected;
        selected=previous===path?null:path;
        updateGroups();
        log(selected?"category_open":"category_close",{place,visit:visit(place),path,category_label:label,
          category_position:index+1,previous_path:previous,input:inputSource(event),exploration_rt_ms:elapsed()});
      });
      trigger.id="category-"+path;trigger.classList.add("category-button");
      const panel=el("div",null,"path-options discovery-options");panel.id="options-"+path;
      trigger.setAttribute("aria-controls",panel.id);panel.setAttribute("role","group");panel.setAttribute("aria-labelledby",trigger.id);
      for(const slot of layout.filter(slot=>slot.path===path)){
        const option=button(slot.label,event=>stage.play(slot.feature,inputSource(event)));
        option.classList.add("path-button");option.dataset.feature=slot.feature;panel.append(option);
      }
      groups.push({path,trigger,panel});categories.append(trigger);controls.append(panel);
    }
    updateGroups();return dock;
  }
  const hooks={
    rotate(place,angle,input,start,delta,travel){
      log("rotate",{place,visit:visit(place),input,angle_rad:angle,start_angle_rad:start,delta_rad:delta,
        travel_rad:travel,feature:run.open_action?.feature??null,action_id:run.open_action?.action_id??null,exploration_rt_ms:elapsed()});
    },
    miss(place,input){log("touch_without_action",{place,visit:visit(place),input,exploration_rt_ms:elapsed()});},
    start(place,feature,input,view){
      markPlaying(feature);
      if(review){
        if(current.phase==="action"&&feature!==current.feature){
          goReview(steps.findIndex(s=>s.phase==="action"&&s.place===place&&s.feature===feature),undefined,false,true);
        }
        return;
      }
      const attempt=1+run.events.filter(e=>e.type==="action_start"&&e.place===place&&e.feature===feature).length;
      const {path,position,label,category_position}=run.button_layouts[place].find(slot=>slot.feature===feature);
      const opened=run.events.findLast(e=>e.type==="category_open"&&e.place===place&&e.path===path);
      const pathAttempt=1+run.events.filter(e=>e.type==="action_start"&&e.place===place&&e.path===path).length;
      run.open_action={place,feature,path,category_position,category_open_sequence:opened.sequence,start_active_ms:elapsed(),
        button_position:position,button_label:label,path_attempt:pathAttempt,attempt,visit:visit(place),action_id:run.events.length+1};
      log("action_start",{...run.open_action,input,...view,exploration_rt_ms:elapsed(),part:Places[place].parts[feature][0]});
    },
    presented(place,feature,t){
      if(run.open_action)log("outcome_presented",{...run.open_action,animation_ms:Math.round(t*1000)});
    },
    end(place,feature,t,complete,reason,nextFeature){
      markPlaying(null);
      if(!run.open_action)return;
      const a=run.open_action;run.open_action=null;log(complete?"action_complete":"action_interrupted",{...a,animation_ms:Math.round(t*1000),...(complete?{}:{reason,next_feature:nextFeature})});
    },
    failure(){showFailure();}
  };
  function showFailure(){
    stopSpeech?.();
    panel(null,"Willow Valley couldn’t open","This visit needs a browser with 3D graphics enabled.","Try again",()=>location.reload());
  }
  function getStage(){
    if(!loading){
      const done=run.events.filter(e=>e.type==="action_complete"&&e.feature==="purpose").map(e=>e.place);
      loading=openTrail(hooks,new Set(done),Boolean(review)).then(result=>stage=result);
    }
    return loading;
  }
  function exposure(place){
    const events=run.events.filter(e=>e.place===place);
    const started=events.filter(e=>e.type==="action_start");
    const shown=events.filter(e=>e.type==="outcome_presented");
    const rotations=events.filter(e=>e.type==="rotate"),opened=events.filter(e=>e.type==="category_open");
    const feature_counts=run.button_layouts[place].map(slot=>{
      const count=type=>events.filter(e=>e.feature===slot.feature&&e.type===type).length;
      const presented=count("outcome_presented");
      return {...slot,description:Places[place].parts[slot.feature][1],clicks:count("action_start"),
        presented,was_presented:presented>0,completed:count("action_complete"),interrupted:count("action_interrupted")};
    });
    return {available_features:features(place),feature_counts,started_order:started.map(e=>e.feature),
      first_category_opened:opened[0]?.path??null,category_open_order:opened.map(e=>e.path),
      inside_category_opens:opened.filter(e=>e.path==="inside").length,behavior_category_opens:opened.filter(e=>e.path==="activity").length,
      presented_order:shown.map(e=>e.feature),path_order:started.map(e=>e.path),first_path:started[0]?.path||null,
      inside_clicks:started.filter(e=>e.path==="inside").length,behavior_clicks:started.filter(e=>e.path==="activity").length,
      rotation_count:rotations.length,rotated:rotations.length>0,
      rotation_degrees:Math.round(rotations.reduce((sum,e)=>sum+e.travel_rad,0)*180/Math.PI),
      both_presented:shown.some(e=>e.feature==="purpose")&&shown.some(e=>e.path==="inside"),
      exploration_active_ms:Math.round(run.active_ms["explore."+place]||0)};
  }
  let stopSpeech=null;
  function talk(script,label,act,onReady){
    const sentences=Array.isArray(script)?script:[script];
    const surface=screen("conversation"),stack=el("div",null,"bubble-stack");
    const bubble=el("div",null,"rowan-bubble"),words=el("p",null,"bubble-words");
    words.setAttribute("aria-live","polite");words.setAttribute("aria-atomic","true");
    bubble.setAttribute("role","group");bubble.setAttribute("aria-label","Rowan");
    const ns="http://www.w3.org/2000/svg",drawing=document.createElementNS(ns,"svg");
    const outline=document.createElementNS(ns,"path");
    drawing.setAttribute("aria-hidden","true");drawing.append(outline);bubble.append(drawing,words);
    const b=label?button(label,()=>act("button")):null;
    if(b){b.hidden=true;b.disabled=true;stack.append(bubble,b);}else stack.append(bubble);
    surface.append(stack);
    // A single closed outline forms both the curved balloon and its tapered tail.
    // Place the tip beside Rowan’s projected mouth in either tablet orientation.
    let mouth=stage.speakerPosition();
    function position(){
      if(!surface.isConnected)return;
      const w=bubble.offsetWidth,h=bubble.offsetHeight;
      const x=Math.max(10,Math.min(innerWidth-w-12,Math.max(innerWidth*.50-w/2,mouth.x+Math.min(65,innerWidth*.045))));
      const y=Math.max(12,Math.min(innerHeight-h-66,mouth.y-h-Math.min(32,innerHeight*.035)));
      stack.style.left=x+"px";stack.style.top=y+"px";
      const tx=mouth.x-x+11,ty=mouth.y-y-4;
      outline.setAttribute("d",
        "M "+w*.50+" 1.6 C "+w*.84+" 0 "+(w-1.6)+" "+h*.15+" "+(w-1.6)+" "+h*.49+
        " S "+w*.84+" "+(h-1.6)+" "+w*.50+" "+(h-1.6)+
        " Q "+w*.36+" "+h+" "+w*.27+" "+h*.94+
        " Q "+w*.15+" "+(h+8)+" "+tx+" "+ty+
        " Q "+w*.11+" "+h*.86+" "+w*.12+" "+h*.78+
        " Q 1.6 "+h*.68+" 1.6 "+h*.49+" C 1.6 "+h*.17+" "+w*.18+" 1.6 "+w*.50+" 1.6 Z");
    }
    // Measure the full script once. Neither the body animation nor a shorter sentence moves the balloon.
    function measure(){
      const currentText=words.textContent;bubble.style.height="";
      bubble.style.width=Math.round(Math.min(innerWidth*.56,460))+"px";
      let height=0;
      for(const sentence of sentences){words.textContent=sentence;height=Math.max(height,bubble.offsetHeight);}
      words.textContent=currentText;bubble.style.height=height+"px";position();
    }
    measure();
    let next=0;
    const forward=button("Next",deliver);
    stack.append(forward);
    function deliver(){
      words.textContent=sentences[next++];position();
      const finished=next===sentences.length;
      forward.hidden=finished;stage.speaking(!finished);
      if(!finished)return;
      if(b){b.hidden=false;b.disabled=false;}
      if(["welcome","preview"].includes(current.phase))
        log("briefing_complete",{phase:current.phase,place:current.place||"hub",active_ms:elapsed()});
      onReady?.();
    }
    // Refresh the anchor after the 3D camera has adopted a new viewport.
    let frame=0;
    function resized(){cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{frame=requestAnimationFrame(()=>{mouth=stage.speakerPosition();measure();});});}
    window.addEventListener("resize",resized);
    stopSpeech=()=>{
      cancelAnimationFrame(frame);
      window.removeEventListener("resize",resized);
      stage.speaking(false);stopSpeech=null;
    };
    focus(bubble);stage.speaking(true);
    deliver();
    return {surface,b};
  }
  function cabinControl(s,token,advance){
    const step=LiftControls[s.phase];
    stage.meet(s.place,s.phase);
    if(s.phase==="preview")log("visitor_window",{place:s.place,visit:visit(s.place),pose:"rest"});
    startClock();
    let readyAt=0;
    const cue=el("button",null,"hardware-control");cue.type="button";cue.hidden=true;cue.disabled=true;
    cue.setAttribute("aria-label",step.label);cue.dataset.hardware=s.phase;
    cue.onclick=e=>act(e.detail===0?"keyboard":"scene");
    const item=Places[s.place];
    const words=s.phase==="preview"?VisitWords.preview(item,visit(s.place)):"Open the window so I can see "+item.subject+".";
    talk(words,null,null,()=>{
      const surface=root.querySelector(".screen");surface.append(cue);
      stage.arm(act,cue,()=>{readyAt=elapsed();cue.disabled=false;});
    });
    function act(input){
      if(token!==epoch||cue.disabled)return;
      cue.hidden=true;cue.disabled=true;const rt=elapsed();
      const done=()=>{
        if(token!==epoch)return;
        log(step.event,{place:s.place,visit:visit(s.place),input,rt_ms:rt,control_rt_ms:rt-readyAt});advance();
      };
      stage.operate(done);
    }
  }
  function writeMessage(s,token){
    const place=s.place,bar=talk(VisitWords.message).surface,paper=el("form",null,"writing-paper");
    const label=el("label","To Rowan"),input=el("textarea"),send=button("Hand Rowan your note");
    input.id="visitor-message";input.rows=2;input.autocomplete="off";label.htmlFor=input.id;
    input.value=run.drafts[place]||"";send.type="submit";send.disabled=!input.value.trim();
    input.oninput=()=>{run.drafts[place]=input.value;checkpoint();save();send.disabled=!input.value.trim();};
    paper.append(label,input,send);bar.append(paper);
    paper.onsubmit=e=>{
      e.preventDefault();if(token!==epoch||!input.value.trim())return;
      const row={place,visit:visit(place),prompt:VisitWords.message,text:input.value,recipient:"Rowan",
        visitor_view:"gondola_window_at_rest",rt_ms:elapsed(),...exposure(place)};
      run.messages=run.messages.filter(m=>m.place!==place);run.messages.push(row);delete run.drafts[place];
      log("message_handed_over",{place,visit:visit(place)});move();
    };
    startClock();
  }
  function choice(s,token){
    const surface=screen("purpose-screen"),cards=el("div",null,"cards"),bar=el("footer",null,"caption");
    const order=run.card_orders[s.place],prompt=VisitWords.best(Places[s.place]),h=el("h1",prompt);surface.dataset.phase="best_choice";
    const buttons=order.map((id,i)=>{
      const b=el("button",null,"card"),img=el("img");b.type="button";b.disabled=true;b.dataset.feature=id;
      img.alt="";img.src=valleyAsset("assets/cards/"+s.place+"-"+id+".jpg");
      b.append(img,el("span",Places[s.place].parts[id][1]));cards.append(b);
      b.onclick=()=>{
        if(token!==epoch||b.disabled)return;
        const row={place:s.place,visit:visit(s.place),prompt,feature:id,label:Places[s.place].parts[id][1],
          position:i+1,card_order:[...order],rt_ms:elapsed()};
        if(!review){run.choices.push(row);log("choice_saved",{place:s.place,feature:id});}
        move();
      };return b;
    });
    bar.append(h,el("p","Choose one picture.","choice-cue"));surface.append(cards,bar);focus(h);
    Promise.all([...cards.querySelectorAll("img")].map(img=>img.decode())).then(()=>{
      if(token===epoch){startClock();buttons.forEach(b=>b.disabled=false);}
    }).catch(()=>{if(token===epoch)showFailure();});
  }
  function download(){
    const a=el("a"),url=URL.createObjectURL(new Blob([JSON.stringify(run,null,2)],{type:"application/json"}));
    a.href=url;a.download="willow-discovery-pilot3-"+run.session+".json";document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  function submissionRows(){
    const rows=[{trial_type:"consent",trial_role:"consent",...run.consent},
      {trial_type:"visit_order",order:run.order,category_order:run.category_order}];
    for(const e of run.events)rows.push({trial_type:"visit_event",trial_role:"process",...e});
    for(const place of run.order){
      const note=run.messages.find(row=>row.place===place),choice=run.choices.find(row=>row.place===place);
      if(!note||!choice||!run.consent?.accepted||!run.demographics)throw Error("The visit is incomplete.");
      const {feature_counts, ...summary}=exposure(place);
      rows.push({trial_type:"exploration_summary",trial_role:"response",place,visit:visit(place),...summary});
      for(const feature of feature_counts)rows.push({trial_type:"discovery_counts",trial_role:"response",place,visit:visit(place),...feature});
      rows.push({trial_type:"rowan_note",trial_role:"response",place,visit:note.visit,prompt:note.prompt,
        recipient:note.recipient,visitor_view:note.visitor_view,text:note.text,rt_ms:note.rt_ms},
        {trial_type:"best_choice",trial_role:"response",...choice});
    }
    rows.push({trial_type:"demographics",trial_role:"demographic",...run.demographics});
    return rows.map((row,i)=>({...row,study_step:i+1,condition:run.condition}));
  }
  let submitting=false;
  async function finishLab(){
    if(submitting)return;
    if(!run.receipt){
      if(!run.events.some(e=>e.type==="complete"))log("complete");
      submitting=true;panel(null,"Saving your responses…","Please keep this window open.");
      try{
        const result=await lab.submit(submissionRows(),{durationMs:Date.now()-run.started_at,showRetryScreen:false,
          metadata:{experimentVersion:version,schemaVersion:lab.study.schemaVersion??"2.0.0",demographicFields:DEMOGRAPHIC_FIELDS}});
        run.receipt={id:result.id,mode:result.mode};save();
      }catch(error){
        console.error(error);panel(null,"Your responses still need to be saved","Please keep this window open and try again.","Try again",finishLab);return;
      }finally{submitting=false;}
    }
    if(lab.launch.mode==="production"){location.assign(lab.study.completionUrl);return;}
    panel(null,"Your responses have been saved","Thank you for visiting Willow Valley!");
  }
  function showForm(phase,token){
    const consent=phase==="consent",surface=el("section",null,"form-screen"),form=el("form",null,"study-form");
    surface.dataset.phase=phase;form.innerHTML=consent?DISCOVERY_CONSENT:DISCOVERY_DEMOGRAPHICS;
    const actions=el("div",null,"form-actions");form.append(actions);surface.append(form);root.replaceChildren(surface);
    focus(form.querySelector("h1,h2"));startClock();
    if(consent){
      actions.append(button("I agree",()=>{
        if(token!==epoch)return;
        run.consent={accepted:true,version:"discovery-adult-v1",rt_ms:elapsed()};move();
      }),button("I do NOT agree",()=>{
        if(token!==epoch)return;
        checkpoint();started=null;clockKey=null;
        panel(null,"Thank you","You have chosen not to participate. You may close this window.");
      }));
    }else{
      const finish=button("Finish study");finish.type="submit";actions.append(finish);
      form.onsubmit=e=>{
        e.preventDefault();if(token!==epoch)return;
        const data=new FormData(form);
        run.demographics={...Object.fromEntries(DEMOGRAPHIC_FIELDS.map(field=>[field,data.get(field)||null])),rt_ms:elapsed()};
        move();
      };
    }
  }
  async function render(follow=false){
    stopSpeech?.();checkpoint();started=null;clockKey=null;
    const token=++epoch,s=steps[run.step];current=s;stage?.interrupt();
    const form=s.phase==="consent"||s.phase==="demographics";
    const still=form||s.phase==="best_choice";
    world.inert=still;world.style.visibility=still?"hidden":"visible";
    if(still){stage?.pause();if(form)showForm(s.phase,token);else choice(s,token);return;}
    if(s.phase==="end"&&lab){stage?.pause();await finishLab();return;}
    if(!stage)panel(null,"Opening Willow Valley…");
    try{await getStage();}catch(error){console.error(error);if(token===epoch)showFailure();return;}
    if(token!==epoch){if(current.phase==="best_choice")stage.pause();return;}
    const advance=()=>{if(epoch===token)move();};
    if(s.phase==="welcome"){
      stage.meet("hub","welcome");startClock();
      talk(VisitWords.assignment,"Explore",()=>{
        if(!review){enterFull();log("journey_started",{visit_order:[...run.order]});}advance();
      });
    }else if(LiftControls[s.phase]){
      cabinControl(s,token,advance);
    }else if(s.phase==="message"||s.phase==="receipt"){
      const note=run.messages.find(m=>m.place===s.place);
      const acknowledge=()=>{
        if(token!==epoch)return;
        if(!run.events.some(e=>e.type==="note_received"&&e.place===s.place))log("note_received",{place:s.place,visit:visit(s.place)});
        talk("Thanks! I’ve got your note.",visit(s.place)<run.order.length?"Ride to the next stop":"Ride back with Rowan",advance);
      };
      stage.meet(s.place,s.phase,note?.text||"",s.phase==="receipt"?acknowledge:null);
      if(s.phase==="message")writeMessage(s,token);else screen("conversation");
    }else if(s.phase==="travel"||s.phase==="return"||s.phase==="descent"||s.phase==="ascent"){
      const outward=s.phase==="travel",ladder=s.phase==="descent"||s.phase==="ascent";
      const from=outward?(run.order[visit(s.place)-2]||"hub"):s.place,to=outward?s.place:"hub";
      const title=ladder?(s.phase==="descent"?"You climb down the rope ladder":"You climb back up to Rowan"):
        (outward?"Riding to "+Places[s.place].place:"Riding back to the valley station");
      const manual=review&&!follow,{b}=footer(title,"",manual?"Continue":null,advance);
      if(b)b.hidden=true;
      const arrived=()=>{
        if(token!==epoch)return;
        if(ladder)log(s.phase==="descent"?"reached_ground":"returned_to_cabin",{place:s.place,visit:visit(s.place)});
        if(b)b.hidden=false;else advance();
      };
      if(ladder)stage.climb(s.place,s.phase,arrived);else stage.travel(from,to,arrived);
    }else if(s.phase==="explore"||s.phase==="action"){
      stage.show(s.place,{interactive:true});startClock();
      if(!review&&!run.events.some(e=>e.type==="visit_enter"&&e.place===s.place))
        log("visit_enter",{place:s.place,visit:visit(s.place),available_features:features(s.place)});
      const leave=button("Return",()=>{
        if(token!==epoch)return;
        stage.interrupt();log("visit_exit",{place:s.place,visit:visit(s.place),active_ms:elapsed()});
        move(steps.findIndex(step=>step.phase==="ascent"&&step.place===s.place));
      });
      const surface=screen(),dock=explorationDock(s.place,s.feature);
      leave.classList.add("return-control");surface.append(dock,leave);
      document.querySelector("#world").focus({preventScroll:true});
      if(s.phase==="action")stage.play(s.feature);
    }else{
      stage.meet("hub","end");
      if(!review&&!run.events.some(e=>e.type==="complete"))log("complete");
      panel(null,"Thank you for visiting Willow Valley!",review?"This is the end of the participant visit.":"Your visit is complete. You can save a copy of your responses.",review?null:"Save responses",download);
    }
  }
  if(review)goReview=review.open(steps,(index,follow,sameScene)=>{run.step=index;if(sameScene)current=steps[index];else render(follow);});
  else{
    if(run.open_action){const a=run.open_action;run.open_action=null;log("action_interrupted",{...a,reason:"page_reload",
      elapsed_active_ms:Math.max(0,Math.round(run.active_ms["explore."+a.place]-a.start_active_ms))});}
    if(run.step>0&&steps[run.step].phase!=="end")log("session_resumed",{step:run.step});
    save();
    if(steps[run.step].phase==="end"){await render();return;}
    const host=el("div");host.hidden=true;document.body.append(host);
    psych=initJsPsych({display_element:host,on_finish:()=>render()});
    class ValleyStep {
      static info={name:"willow-discovery",version:"1.0.0",parameters:{}};
      trial(){render().catch(failed);}
    }
    await psych.run(steps.slice(run.step,-1).map(()=>({type:ValleyStep})));
  }
})().catch(failed);
function failed(error){
  console.error(error);
  const message=document.createElement("section");message.className="message";
  const title=document.createElement("h1"),detail=document.createElement("p");
  title.textContent="The visit could not open";detail.textContent=error.message;
  message.append(title,detail);document.querySelector("#experiment").replaceChildren(message);
}
