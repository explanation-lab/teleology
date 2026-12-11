(() => {
  "use strict";
  const version="willow-discovery-v6",key="willow.experiment2.pilot2.v6";
  const root=document.querySelector("#experiment"),world=document.querySelector("#app"),review=window.ValleyReview;
  const sites=Object.keys(Places);
  const features=place=>Object.keys(Places[place].parts);
  function shuffled(items){
    const result=[...items];
    for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}
    return result;
  }
  function newRun(){
    return {version,session:crypto.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2),
      order:review?sites:shuffled(sites),card_orders:Object.fromEntries(sites.map(p=>[p,review?features(p):shuffled(features(p))])),
      step:0,events:[],messages:[],choices:[],drafts:{},active_ms:{},open_action:null};
  }
  let run;
  if(!review){try{run=JSON.parse(sessionStorage.getItem(key));}catch{}}
  if(run?.version!==version)run=newRun();
  function save(){if(!review){try{sessionStorage.setItem(key,JSON.stringify(run));}catch{/* Export still works without tab storage. */}}}
  function log(type,fields={}){
    if(review)return;
    run.events.push({sequence:run.events.length+1,time:new Date().toISOString(),type,...fields});save();
  }
  const steps=[{phase:"welcome",group:"start"}];
  for(const place of run.order){
    for(const phase of ["travel","preview","lock","take_key","ladder","descent","explore"])steps.push({phase,place});
    if(review)for(const feature of features(place))steps.push({phase:"action",place,feature});
    for(const phase of ["ascent","unlock","open_window","message","receipt"])steps.push({phase,place});
    if(review||place===run.order[1])steps.push({phase:"return",place});
  }
  for(const place of run.order)steps.push({phase:"best_choice",place});
  steps.push({phase:"end",group:"end"});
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
    checkpoint();started=null;clockKey=null;run.step=index;save();render();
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
  const hooks={
    rotate(place,angle,input){log("rotate",{place,angle_rad:+angle.toFixed(3),input});},
    miss(place,input){log("touch_without_action",{place,input});},
    start(place,feature,input,region){
      if(review){
        if(current.phase==="action"&&feature!==current.feature){
          goReview(steps.findIndex(s=>s.phase==="action"&&s.place===place&&s.feature===feature),undefined,false,true);
        }
        return;
      }
      const attempt=1+run.events.filter(e=>e.type==="action_start"&&e.place===place&&e.feature===feature).length;
      run.open_action={place,feature,attempt,visit:visit(place),action_id:run.events.length+1};
      log("action_start",{...run.open_action,input,...region,part:Places[place].parts[feature][0]});
    },
    presented(place,feature,t){
      if(run.open_action)log("outcome_presented",{...run.open_action,animation_ms:Math.round(t*1000)});
    },
    end(place,feature,t,complete,reason,nextFeature){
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
    return {available_features:features(place),started_order:started.map(e=>e.feature),
      presented_order:shown.map(e=>e.feature),both_presented:["purpose","inside"].every(id=>shown.some(e=>e.feature===id)),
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
    let next=0,timer=null,deadline=0,remaining=0,finished=false;
    const briefing=["welcome","preview"].includes(current.phase);
    function schedule(delay){
      remaining=delay;
      if(!document.hidden){
        deadline=performance.now()+delay;
        timer=setTimeout(()=>{timer=null;deliver();},delay);
      }
    }
    function ready(){
      finished=true;stage.speaking(false);
      if(b){b.hidden=false;b.disabled=false;}
      if(briefing)log("briefing_complete",{phase:current.phase,place:current.place||"hub",active_ms:elapsed()});
      onReady?.();
    }
    function deliver(){
      if(!surface.isConnected)return;
      if(document.hidden){remaining=0;return;}
      if(next===sentences.length){ready();return;}
      const sentence=sentences[next++];words.textContent=sentence;position();
      if(!briefing&&current.phase!=="ladder"&&sentences.length===1){ready();return;}
      schedule(Math.max(1900,650+sentence.split(/\s+/).length*330));
    }
    function visibility(){
      if(document.hidden&&timer!==null){
        clearTimeout(timer);timer=null;remaining=Math.max(0,deadline-performance.now());
      }else if(!document.hidden&&!finished&&timer===null)schedule(remaining);
    }

    // Refresh the anchor after the 3D camera has adopted a new viewport.
    let frame=0;
    function resized(){cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{frame=requestAnimationFrame(()=>{mouth=stage.speakerPosition();measure();});});}
    window.addEventListener("resize",resized);document.addEventListener("visibilitychange",visibility);
    stopSpeech=()=>{
      clearTimeout(timer);cancelAnimationFrame(frame);
      window.removeEventListener("resize",resized);document.removeEventListener("visibilitychange",visibility);
      stage.speaking(false);stopSpeech=null;
    };
    focus(bubble);stage.speaking(true);
    if(document.hidden)schedule(0);else deliver();
    return {surface,b};
  }
  function carriedKey(){
    const badge=el("div","Window key","carried-key");
    badge.prepend(el("i"));root.querySelector(".screen").append(badge);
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
    talk(step.line||VisitWords.preview(Places[s.place]),null,null,()=>{
      const surface=root.querySelector(".screen");surface.append(cue);
      if(s.phase==="ladder")surface.querySelector(".bubble-stack").hidden=true;
      stage.arm(act,cue,()=>{readyAt=elapsed();cue.disabled=false;});
    });
    function act(input){
      if(token!==epoch||cue.disabled)return;
      cue.hidden=true;cue.disabled=true;const rt=elapsed();
      const done=()=>{
        if(token!==epoch)return;
        log(step.event,{place:s.place,visit:visit(s.place),input,rt_ms:rt,control_rt_ms:rt-readyAt});advance();
      };
      if(s.phase==="ladder")done();else stage.operate(done);
    }
    if(["ladder","unlock"].includes(s.phase))carriedKey();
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
    a.href=url;a.download="willow-visitor-"+run.session+".json";document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  async function render(follow=false){
    stopSpeech?.();checkpoint();started=null;clockKey=null;
    const token=++epoch,s=steps[run.step];current=s;stage?.interrupt();
    const still=s.phase==="best_choice";
    world.inert=still;world.style.visibility=still?"hidden":"visible";
    if(still){stage?.pause();choice(s,token);return;}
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
        const first=visit(s.place)===1;
        talk(["Thanks for bringing that back.","I’ve got your note."],first?"Ride to the next stop":"Ride back with Rowan",
          first?()=>move(steps.findIndex(step=>step.phase==="travel"&&step.place===run.order[1])):advance);
      };
      stage.meet(s.place,s.phase,note?.text||"",s.phase==="receipt"?acknowledge:null);
      if(s.phase==="message")writeMessage(s,token);else screen("conversation");
    }else if(s.phase==="travel"||s.phase==="return"||s.phase==="descent"||s.phase==="ascent"){
      const outward=s.phase==="travel",ladder=s.phase==="descent"||s.phase==="ascent";
      const from=outward?(run.order[visit(s.place)-2]||"hub"):s.place,to=outward?s.place:"hub";
      const title=ladder?(s.phase==="descent"?"You climb down the rope ladder":"You climb back up to Rowan"):
        (outward?"Riding to "+Places[s.place].place:"Riding back to the valley station");
      const manual=review&&!follow,{b}=footer(title,"",manual?"Continue":null,advance);
      if(b)b.hidden=true;if(ladder)carriedKey();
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
      leave.classList.add("return-control");screen().append(leave);
      document.querySelector("#world").focus({preventScroll:true});
      if(s.phase==="action")stage.preview(s.feature);
    }else{
      stage.meet("hub","end");
      if(!review&&!run.events.some(e=>e.type==="complete"))log("complete");
      panel(null,"Thank you for visiting Willow Valley!",review?"This is the end of the participant visit.":"Your visit is complete. You can save a copy of your responses.",review?null:"Save responses",download);
    }
  }
  if(review)goReview=review.open(steps,(index,follow,sameScene)=>{run.step=index;if(sameScene)current=steps[index];else render(follow);});
  else{
    if(run.open_action){const a=run.open_action;run.open_action=null;log("action_interrupted",{...a,reason:"page_reload"});}
    if(run.step>0&&steps[run.step].phase!=="end")log("session_resumed",{step:run.step});
    save();render();
  }
})();
