(() => {
  "use strict";
  const version="willow-gondola-dialogue-v4",key="willow.experiment2.pilot2.v4";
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
    start(place,feature,input){
      if(review){
        if(current.phase==="action"&&feature!==current.feature){
          goReview(steps.findIndex(s=>s.phase==="action"&&s.place===place&&s.feature===feature));
        }
        return;
      }
      const attempt=1+run.events.filter(e=>e.type==="action_start"&&e.place===place&&e.feature===feature).length;
      run.open_action={place,feature,attempt,visit:visit(place),action_id:run.events.length+1};
      log("action_start",{...run.open_action,input,part:Places[place].parts[feature][0]});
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
  function talk(line,label,fn){
    const surface=screen("conversation"),dialogue=el("div",null,"dialogue"),text=el("div",null,"speech");
    const name=el("p","Rowan","speaker"),h=el("h1",line);text.append(name,h);dialogue.append(text);
    if(label)dialogue.append(button(label,fn));surface.append(dialogue);focus(h);return dialogue;
  }
  let stopSpeech=null;
  function guidedTalk(sentences,label,act,onReady){
    const surface=screen("guided-conversation"),stack=el("div",null,"bubble-stack");
    const bubble=el("div",null,"rowan-bubble"),name=el("h1","Rowan","bubble-name");
    const passage=el("div",null,"bubble-words"),live=el("div",null,"spoken-transcript");
    passage.setAttribute("aria-hidden","true");
    live.setAttribute("role","log");live.setAttribute("aria-label","Rowan’s words");
    live.setAttribute("aria-live","polite");live.setAttribute("aria-relevant","additions");
    const words=[];
    for(const sentence of sentences){
      const line=el("p");
      for(const word of sentence.split(" ")){
        const span=el("span",word,"unspoken");
        line.append(span," ");words.push(span);
      }
      passage.append(line);
    }
    const action=el("div",null,"bubble-action"),b=button(label,()=>act("button"));
    b.hidden=true;b.disabled=true;action.append(b);bubble.append(name,passage,live);
    stack.append(bubble,action);surface.append(stack);focus(name);
    let cursor=0,timer=null,deadline=0,remaining=0;
    function schedule(delay){
      remaining=delay;
      if(!document.hidden){
        deadline=performance.now()+delay;
        timer=setTimeout(()=>{timer=null;reveal();},delay);
      }
    }
    function fitBubble(){
      if(cursor){
        const last=words[cursor-1];
        bubble.style.setProperty("--spoken-depth",(last.offsetTop+last.offsetHeight)+"px");
      }
    }
    function reveal(){
      if(!surface.isConnected)return;
      if(document.hidden){remaining=0;return;}
      if(cursor===words.length){
        b.hidden=false;b.disabled=false;stage.speaking(false);
        log("briefing_complete",{phase:current.phase,place:current.place||"hub",active_ms:elapsed()});
        onReady?.();
        return;
      }
      // Measure the actual wrapped line, including on a resized tablet.
      const top=words[cursor].offsetTop,spoken=[];
      while(cursor<words.length&&words[cursor].offsetTop===top){
        const word=words[cursor++];word.classList.remove("unspoken");spoken.push(word.textContent);
      }
      fitBubble();live.append(el("p",spoken.join(" ")));
      schedule(Math.max(1050,Math.min(3100,230*spoken.length+250)));
    }
    function visibility(){
      if(document.hidden&&timer!==null){
        clearTimeout(timer);timer=null;remaining=Math.max(0,deadline-performance.now());
      }else if(!document.hidden&&b.hidden&&timer===null)schedule(remaining);
    }
    const size=new ResizeObserver(fitBubble);size.observe(passage);
    document.addEventListener("visibilitychange",visibility);
    stopSpeech=()=>{
      clearTimeout(timer);size.disconnect();document.removeEventListener("visibilitychange",visibility);
      stage.speaking(false);stopSpeech=null;
    };
    stage.speaking(true);
    if(document.hidden)schedule(0);else reveal();
    return b;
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
    let b,readyAt=elapsed();
    if(s.phase==="preview"){
      b=guidedTalk(VisitWords.preview(Places[s.place]),step.label,act,()=>{
        readyAt=elapsed();stage.arm(act);
      });
    }else{
      b=talk(step.line,step.label,()=>act("button")).querySelector("button");
      stage.arm(act);
    }
    function act(input){
      if(token!==epoch||b.disabled)return;
      b.disabled=true;const rt=elapsed();
      const done=()=>{
        if(token!==epoch)return;
        log(step.event,{place:s.place,visit:visit(s.place),input,rt_ms:rt,control_rt_ms:rt-readyAt});advance();
      };
      if(s.phase==="ladder")done();else stage.operate(done);
    }
    if(["ladder","unlock"].includes(s.phase))carriedKey();
  }
  function writeMessage(s,token){
    const place=s.place,bar=talk(VisitWords.message),paper=el("form",null,"writing-paper");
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
      guidedTalk(VisitWords.assignment,"Explore",()=>{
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
        talk("Thanks for bringing that back. I’ve got your note.",first?"Ride to the next stop":"Ride back with Rowan",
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
    }else if(s.phase==="explore"){
      stage.show(s.place,{interactive:true});startClock();
      if(!review&&!run.events.some(e=>e.type==="visit_enter"&&e.place===s.place))
        log("visit_enter",{place:s.place,visit:visit(s.place),available_features:features(s.place)});
      footer("Click or tap anywhere on the "+(s.place==="meadow"?"animal":"object")+".","Drag sideways to see another side. Explore as much as you like.","Return",()=>{
        if(token!==epoch)return;
        stage.interrupt();log("visit_exit",{place:s.place,visit:visit(s.place),active_ms:elapsed()});
        move(steps.findIndex(step=>step.phase==="ascent"&&step.place===s.place));
      });
      carriedKey();
    }else if(s.phase==="action"){
      stage.show(s.place,{interactive:true});footer(Places[s.place].place,Places[s.place].parts[s.feature][1]);stage.preview(s.feature);carriedKey();
    }else{
      stage.meet("hub","end");
      if(!review&&!run.events.some(e=>e.type==="complete"))log("complete");
      panel(null,"Thank you for visiting Willow Valley!",review?"This is the end of the participant visit.":"Your visit is complete. You can save a copy of your responses.",review?null:"Save responses",download);
    }
  }
  if(review)goReview=review.open(steps,(index,follow)=>{run.step=index;render(follow);});
  else{
    if(run.open_action){const a=run.open_action;run.open_action=null;log("action_interrupted",{...a,reason:"page_reload"});}
    if(run.step>0&&steps[run.step].phase!=="end")log("session_resumed",{step:run.step});
    save();render();
  }
})();
