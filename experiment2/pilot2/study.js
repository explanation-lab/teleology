(() => {
  "use strict";
  const version="willow-visitor-message-v1",key="willow.experiment2.pilot2.v1";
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
      step:0,practice:{rotate:false,lid:false,switch:false},events:[],messages:[],choices:[],drafts:{},active_ms:{},open_action:null};
  }
  let run;
  if(!review){try{run=JSON.parse(sessionStorage.getItem(key));}catch{}}
  if(run?.version!==version)run=newRun();
  function save(){if(!review){try{sessionStorage.setItem(key,JSON.stringify(run));}catch{/* Export still works without tab storage. */}}}
  function log(type,fields={}){
    if(review)return;
    run.events.push({sequence:run.events.length+1,time:new Date().toISOString(),type,...fields});save();
  }
  const steps=[{phase:"welcome",group:"start"},{phase:"practice",group:"start"}];
  for(const place of run.order){
    steps.push({phase:"travel",place},{phase:"preview",place},{phase:"explore",place});
    if(review)for(const feature of features(place))steps.push({phase:"action",place,feature});
    steps.push({phase:"message",place},{phase:"return",place});
  }
  for(const place of run.order)steps.push({phase:"best_choice",place});
  steps.push({phase:"end",group:"end"});
  const visit=place=>run.order.indexOf(place)+1;
  let epoch=0,current,stage,loading,goReview,updatePractice,started=null,clockKey=null;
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
  function practiceDone(id){
    run.practice[id]=true;save();updatePractice?.();
  }
  const hooks={
    rotate(place,angle,input){log("rotate",{place,angle_rad:+angle.toFixed(3),input});if(place==="practice")practiceDone("rotate");},
    miss(place,input){log("touch_without_action",{place,input});},
    start(place,feature,input){
      if(review)return;
      const attempt=1+run.events.filter(e=>e.type==="action_start"&&e.place===place&&e.feature===feature).length;
      run.open_action={place,feature,attempt,visit:visit(place),action_id:run.events.length+1};
      log("action_start",{...run.open_action,input,part:(place==="practice"?PracticeParts:Places[place].parts)[feature][0]});
    },
    presented(place,feature,t){
      if(run.open_action)log("outcome_presented",{...run.open_action,animation_ms:Math.round(t*1000)});
      if(place==="practice")practiceDone(feature);
    },
    end(place,feature,t,complete){
      if(!run.open_action)return;
      const a=run.open_action;run.open_action=null;log(complete?"action_complete":"action_interrupted",{...a,animation_ms:Math.round(t*1000)});
    },
    failure(){showFailure();}
  };
  function showFailure(){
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
  function pictureScreen(s,token){
    const writing=s.phase==="message",layout=el("div",null,"note-layout"),figure=el("figure",null,"visitor-picture");
    const photo=el("img");photo.alt=s.place==="meadow"?"The animal resting in Willow Meadow":"The object resting in the Village Workshop";
    const picture="assets/"+s.place+"-view.jpg";photo.src=valleyAsset(picture);
    figure.append(photo,el("figcaption","The next visitor’s picture"));
    const copy=el("div",null,"note-copy"),title=writing?VisitWords.message:"This is what the next visitor will see.";
    const h=el("h1",title);copy.append(el("p",Places[s.place].place,"eyebrow"),h);
    const input=el("textarea"),b=button(writing?"Save message":"Explore",()=>{
      if(token!==epoch||b.disabled)return;
      if(writing){
        if(!input.value.trim())return;
        const row={place:s.place,visit:visit(s.place),prompt:title,text:input.value,visitor_picture:picture,rt_ms:elapsed(),...exposure(s.place)};
        if(!review){run.messages.push(row);delete run.drafts[s.place];log("message_saved",{place:s.place,visit:visit(s.place)});}
      }
      move();
    });
    b.disabled=true;
    if(writing){
      const label=el("label","Your message");label.htmlFor="visitor-message";input.id=label.htmlFor;input.rows=3;
      input.value=run.drafts[s.place]||"";input.autocomplete="off";
      input.oninput=()=>{run.drafts[s.place]=input.value;checkpoint();save();b.disabled=!photoReady||!input.value.trim();};
      copy.append(label,input);
    }else copy.append(el("p","They can look at this picture. You get to explore."));
    copy.append(b);layout.append(figure,copy);screen().append(layout);focus(h);
    let photoReady=false;
    photo.decode().then(()=>{if(epoch===token){photoReady=true;startClock();b.disabled=writing&&!input.value.trim();}}).catch(()=>{if(epoch===token)showFailure();});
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
    checkpoint();started=null;clockKey=null;updatePractice=null;
    const token=++epoch,s=steps[run.step];current=s;stage?.interrupt();
    const still=["preview","message","best_choice"].includes(s.phase);
    world.inert=still;world.style.visibility=still?"hidden":"visible";
    if(still){
      stage?.pause();
      if(s.phase==="best_choice")choice(s,token);else pictureScreen(s,token);
      return;
    }
    if(!stage)panel(null,"Opening Willow Valley…");
    try{await getStage();}catch(error){console.error(error);if(token===epoch)showFailure();return;}
    if(token!==epoch){if(["preview","message","best_choice"].includes(current.phase))stage.pause();return;}
    const advance=()=>{if(epoch===token)move();};
    if(s.phase==="welcome"){
      stage.show("hub",{pan:true});
      panel(null,VisitWords.welcome,VisitWords.assignment,"Start visit",()=>{
        if(!review){enterFull();log("journey_started",{visit_order:[...run.order]});}advance();
      });
    }else if(s.phase==="practice"){
      stage.show("practice",{interactive:true});const {p,b}=footer("Try the controls","","Continue",advance);
      updatePractice=()=>{
        const next=!run.practice.rotate?"Drag sideways to look around the box. Use the left and right arrow keys if you prefer.":
          !run.practice.lid?"Touch the lid to open the box. You can also use Tab and Enter to try a part.":
          !run.practice.switch?"Touch the round button on the front.":"You’re ready to visit Willow Valley.";
        p.textContent=next;b.disabled=!Object.values(run.practice).every(Boolean);
      };updatePractice();
    }else if(s.phase==="travel"||s.phase==="return"){
      const arriving=s.phase==="travel",from=arriving?"hub":s.place,to=arriving?s.place:"hub";
      stage.show(from);
      const manual=review&&!follow;
      const {b}=footer(arriving?"On the way to "+Places[s.place].place:"Back to Willow Valley","",manual?"Continue":null,advance);
      if(b)b.hidden=true;
      stage.travel(from,to,()=>{if(token!==epoch)return;if(b)b.hidden=false;else advance();});
    }else if(s.phase==="explore"){
      stage.show(s.place,{interactive:true});startClock();
      if(!review&&!run.events.some(e=>e.type==="visit_enter"&&e.place===s.place))
        log("visit_enter",{place:s.place,visit:visit(s.place),available_features:features(s.place)});
      footer(Places[s.place].place,"Drag to look around. Touch parts to see what happens.","Finish exploring",()=>{
        if(token!==epoch)return;
        stage.interrupt();log("visit_exit",{place:s.place,visit:visit(s.place),active_ms:elapsed()});
        move(steps.findIndex(step=>step.phase==="message"&&step.place===s.place));
      });
    }else if(s.phase==="action"){
      stage.show(s.place);footer(Places[s.place].place,Places[s.place].parts[s.feature][1]);stage.preview(s.feature);
    }else{
      stage.show("hub",{pan:true});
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
