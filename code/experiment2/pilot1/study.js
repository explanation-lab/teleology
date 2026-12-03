(() => {
  "use strict";
  const version="willow-exploration-adult-pilot1-v3",key="willow.experiment2.pilot1.v3";
  const root=document.querySelector("#experiment"),review=window.ValleyReview;
  const ids=place=>Object.keys(Places[place].parts);
  function shuffled(list){
    const copy=[...list];
    for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}
    return copy;
  }
  function newRun(){
    const places=["meadow","workshop"];
    return {version,session:crypto.randomUUID?.()||String(Date.now())+"-"+Math.random().toString(36).slice(2),
      order:review?places:shuffled(places),cardOrders:Object.fromEntries(places.map(p=>[p,review?ids(p):shuffled(ids(p))])),
      step:0,visited:[],events:[],answers:[],openAction:null};
  }
  let run;
  if(!review){try{run=JSON.parse(sessionStorage.getItem(key));}catch{}}
  if(run?.version!==version)run=newRun();
  function save(){if(!review){try{sessionStorage.setItem(key,JSON.stringify(run));}catch{ /* Download remains available. */ }}}
  function log(type,fields={}){
    if(review)return;
    run.events.push({sequence:run.events.length+1,time:new Date().toISOString(),type,...fields});save();
  }
  function timeline(){
    const list=[{phase:"welcome",group:"start"}];
    for(const [i,place] of run.order.entries()){
      if(i)list.push({phase:"hub",place});
      list.push({phase:"travel",place},{phase:"explore",place});
      if(review)for(const feature of ids(place))list.push({phase:"action",place,feature});
      list.push({phase:"return",place});
    }
    for(const place of run.order){
      list.push({phase:"instructions",place});
      for(const feature of run.cardOrders[place])list.push({phase:"yes_no",place,feature});
      list.push({phase:"best_choice",place});
    }
    list.push({phase:"end",group:"end"});return list;
  }
  let steps=timeline(),epoch=0,current,stage,loadingStage,departButton=null,goReview;
  function el(tag,text,cls){const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;}
  function button(text,fn){
    const b=el("button",text,"pill");b.type="button";b.addEventListener("click",fn);return b;
  }
  function caption(text,label,fn,emphasis=false){
    const surface=el("section",null,"screen"),footer=el("footer",null,"caption"),h=el("h1");
    surface.dataset.phase=current.phase;h.tabIndex=-1;
    if(emphasis)purposeText(h,text);else h.textContent=text;
    footer.append(h);const b=label?button(label,fn):null;if(b)footer.append(b);
    surface.append(footer);root.replaceChildren(surface);h.focus({preventScroll:true});return b;
  }
  function purposeText(h,text){
    const split=text.indexOf(" are for");
    if(split<0){h.textContent=text;return;}
    const strong=el("strong");strong.append(el("em","for"));
    h.replaceChildren(document.createTextNode(text.slice(0,split+5)),strong,document.createTextNode(text.slice(split+8)));
  }
  const fullButton=document.querySelector("#full-screen"),fullHelp=document.querySelector(".fullscreen-help");
  function isFull(){return Boolean(document.fullscreenElement||document.webkitFullscreenElement);}
  function syncFull(){fullButton.hidden=!review&&isFull();fullButton.textContent=isFull()?"Exit full screen":"Full screen";fullHelp.hidden=true;}
  function enterFull(){
    if(isFull())return;
    const page=document.documentElement,request=page.requestFullscreen||page.webkitRequestFullscreen;
    const help=()=>{fullHelp.textContent="Use your browser’s full-screen command to expand the study.";fullHelp.hidden=false;};
    if(request){try{Promise.resolve(request.call(page)).catch(help);}catch{help();}}else help();
  }
  fullButton.onclick=()=>isFull()?(document.exitFullscreen||document.webkitExitFullscreen)?.call(document):enterFull();
  for(const e of ["fullscreenchange","webkitfullscreenchange"])document.addEventListener(e,syncFull);syncFull();

  function hasExplored(place){return run.events.some(e=>e.place===place&&e.type==="action_complete");}
  function next(index,followVisit=false){
    if(review){goReview(index??run.step+1,undefined,followVisit);return;}
    run.step=index??run.step+1;save();render();
  }
  function leave(place){
    if(current.phase!=="explore"||!departButton||departButton.disabled)return;
    stage.interrupt();const visit=run.order.indexOf(place)+1;
    log("visit_exit",{place,visit});
    if(!review){
      const observed=[...new Set(run.events.filter(e=>e.type==="action_start"&&e.place===place).map(e=>e.feature))];
      run.cardOrders[place]=[...observed,...run.cardOrders[place].filter(id=>!observed.includes(id))];
      steps=timeline();
      if(visit===2)log("exploration_finished");
    }
    next(steps.findIndex(s=>s.place===place&&s.phase==="return"),true);
  }
  const hooks={
    start(place,feature){
      if(review)return;
      const attempt=run.events.filter(e=>e.type==="action_start"&&e.place===place&&e.feature===feature).length+1;
      run.openAction={place,visit:run.order.indexOf(place)+1,feature,attempt,action_id:run.events.length+1};
      log("action_start",{...run.openAction,first_attempt:attempt===1,input_part:Places[place].parts[feature][0]});
    },
    presented(place,feature,time){if(run.openAction)log("outcome_presented",{...run.openAction,animation_ms:Math.round(time*1000)});},
    end(place,feature,time,complete){
      if(run.openAction){
        const a=run.openAction;run.openAction=null;
        log(complete?"action_complete":"action_interrupted",{...a,animation_ms:Math.round(time*1000)});
      }
      if(complete&&departButton&&place===current.place)departButton.disabled=false;
    },
    failure(){if(current.phase!=="yes_no"&&current.phase!=="best_choice")problem();}
  };
  function problem(){caption("The valley couldn’t open. Open the study over HTTP in a browser with WebGL enabled.","Try again",()=>location.reload());}
  function getStage(){
    if(!loadingStage){
      const completed=run.events.filter(e=>e.type==="action_complete"&&e.feature==="purpose").map(e=>e.place);
      loadingStage=openTrail(hooks,new Set(completed),Boolean(review)).then(result=>{
        stage=result;if(current.phase==="yes_no"||current.phase==="best_choice")stage.pause();return result;
      });
    }
    return loadingStage;
  }
  let cardBank=null;
  function makeBank(place){
    const surface=el("section",null,"screen purpose-screen"),cards=el("div",null,"cards");
    const footer=el("footer",null,"caption"),heading=el("h1"),hands=el("div",null,"hands"),cue=el("p",VisitWords.choose,"choice-cue");
    heading.tabIndex=-1;
    const options=run.cardOrders[place].map(id=>{
      const tile=el("button",null,"card"),img=el("img");tile.type="button";tile.dataset.feature=id;
      img.alt="";img.draggable=false;img.src="assets/cards/"+place+"-"+id+".jpg";
      tile.append(img,el("span",Places[place].parts[id][1]));cards.append(tile);return tile;
    });
    for(const id of ["yes","no"]){
      const hand=el("button",null,"hand"),img=el("img");hand.type="button";hand.dataset.answer=id;
      hand.setAttribute("aria-label",id==="yes"?"Yes":"No");img.alt="";img.src="assets/"+id+".webp";
      hand.append(img);hands.append(hand);
    }
    footer.append(heading,hands,cue);surface.append(cards,footer);
    return {place,surface,options,heading,hands,cue};
  }
  function question(s,token){
    stage?.pause();
    if(!cardBank||cardBank.place!==s.place)cardBank=makeBank(s.place);
    const {surface,options,heading,hands,cue}=cardBank,order=run.cardOrders[s.place],item=Places[s.place];
    if(!surface.isConnected)root.replaceChildren(surface);
    surface.dataset.phase=s.phase;const rating=s.phase==="yes_no";
    const prompt=rating?VisitWords.question(item,s.feature):VisitWords.best(item);
    purposeText(heading,prompt);heading.focus({preventScroll:true});hands.hidden=!rating;cue.hidden=rating;
    let ready=null,closed=false;const onset=performance.now();
    function answer(response,position,picked){
      if(token!==epoch||ready===null||closed)return;closed=true;
      const now=performance.now();
      if(!review){
        const feature=rating?s.feature:response;
        const row={place:s.place,visit:run.order.indexOf(s.place)+1,question:s.phase,prompt,feature,response,
          card_order:[...order],highlight_position:rating?order.indexOf(feature)+1:null,response_position:position,
          outcome_presented:run.events.some(e=>e.type==="outcome_presented"&&e.place===s.place&&e.feature===feature),
          rt:Math.round(now-ready),response_available_ms:Math.round(ready-onset)};
        run.answers.push(row);run.step++;log("answer",row);
        if(steps[run.step].phase==="end")log("complete");
      }
      picked.classList.add("picked");surface.querySelectorAll("button").forEach(b=>b.disabled=true);
      setTimeout(()=>{if(epoch===token){if(review)next();else render();}},160);
    }
    options.forEach((b,i)=>{
      b.disabled=true;b.classList.remove("picked");b.removeAttribute("aria-label");
      if(rating&&order[i]===s.feature)b.setAttribute("aria-current","true");else b.removeAttribute("aria-current");
      b.onclick=rating?null:()=>answer(order[i],i+1,b);
    });
    Array.from(hands.children).forEach((b,i)=>{
      b.disabled=true;b.classList.remove("picked");b.onclick=rating?()=>answer(b.dataset.answer,i+1,b):null;
    });
    async function enable(){
      try{
        await Promise.all(Array.from(surface.querySelectorAll("img"),img=>img.decode()));
        if(token!==epoch)return;
        ready=performance.now();for(const b of rating?hands.children:options)b.disabled=false;
      }catch{
        if(token!==epoch)return;
        const retry=button("Reload pictures",()=>{retry.remove();surface.querySelectorAll("img").forEach(img=>{if(!img.naturalWidth)img.src=img.src;});enable();});
        retry.classList.add("error");surface.append(retry);
      }
    }
    surface.querySelector(".error")?.remove();enable();return;
  }
  function download(){
    const url=URL.createObjectURL(new Blob([JSON.stringify(run,null,2)],{type:"application/json"}));
    const a=el("a");a.href=url;a.download="willow-exploration-"+run.session+".json";
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  async function render(restart=false,followVisit=false){
    const token=++epoch,s=steps[run.step],item=Places[s.place];current=s;departButton=null;
    stage?.interrupt();
    if(s.phase==="yes_no"||s.phase==="best_choice"){question(s,token);return;}
    if(!stage){caption(s.phase==="welcome"?"Welcome to Willow Valley!":"Opening Willow Valley…");}
    try{await getStage();}catch(error){console.error(error);if(epoch===token)problem();return;}
    if(epoch!==token)return;
    const advance=()=>{if(epoch===token)next(undefined,followVisit);};
    if(s.phase==="welcome"){
      stage.show("hub",{pan:true});caption(VisitWords.welcome,"Start exploring",()=>{
        if(!review){enterFull();log("journey_started",{visit_order:[...run.order]});}advance();
      });
    }else if(s.phase==="travel"||s.phase==="return"){
      const arriving=s.phase==="travel",from=arriving?"hub":s.place,to=arriving?s.place:"hub";
      if(restart&&!followVisit)stage.show(from);
      const b=caption(arriving?VisitWords.travel(item):VisitWords.back,
        review&&!followVisit?"Continue":null,advance);if(b)b.hidden=true;
      stage.travel(from,to,()=>{if(token!==epoch)return;if(b)b.hidden=false;else advance();});
    }else if(s.phase==="hub"){
      const manual=review&&!followVisit;
      stage.show("hub",{orbit:true,onOrbitComplete:manual?null:advance});
      caption(VisitWords.hub(item),manual?"Visit "+item.place:null,advance);
    }else if(s.phase==="explore"){
      stage.show(s.place,{interactive:true});
      if(!review&&!run.visited.includes(s.place)){
        run.visited.push(s.place);log("visit_enter",{place:s.place,visit:run.visited.length});
      }
      departButton=caption(VisitWords.explore(item),VisitWords.finish,()=>leave(s.place));
      departButton.disabled=!hasExplored(s.place);
    }else if(s.phase==="action"){
      stage.show(s.place);caption(item.parts[s.feature][1]+".");stage.preview(s.feature);
    }else if(s.phase==="instructions"){
      stage.show(s.place);caption(VisitWords.instructions(item),"Start questions",advance,true);
    }else{
      stage.show("hub",{pan:true});caption(VisitWords.end,review?null:"Save answers",download);
    }
  }
  if(review){
    goReview=review.open(steps,(index,followVisit)=>{run.step=index;render(true,followVisit);});
  }else{
    if(run.openAction){const a=run.openAction;run.openAction=null;log("action_interrupted",{...a,reason:"refresh"});}
    if(run.step>0&&steps[run.step].phase!=="end")log("session_resumed",{step:run.step});
    document.addEventListener("visibilitychange",()=>{if(current?.phase==="explore")log(document.hidden?"tab_hidden":"tab_visible",{place:current.place});});
    render(true);
  }
})();
