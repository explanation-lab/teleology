// A continuous three.js world hosts the visits. Fixed-length, silent movies also
// serve every visit when WebGL is unavailable or the study is opened from a file.
const ValleyPlayer=(() => {
  const M=PilotMaterials;
  const frame=document.getElementById("landscape"),photo=document.getElementById("photo"),
    video=document.getElementById("movie"),canvas=document.getElementById("world");
  let renderer=null,valley=null,habitats=null,meadow=null,version=0,raf=0,look=0,drag=null;
  let resizeLive=null,visiblePlayer=null,redraw=null,actionAspect=0;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  function resize(){
    const w=frame.clientWidth,h=frame.clientHeight;
    if(!w||!h)return;
    if(actionAspect){
      const ratio=(w/h)/actionAspect;
      frame.classList.toggle("fit-action",ratio>1.15||ratio<.80);
    }
    if(renderer){renderer.setSize(w,h,false);resizeLive?.(w,h);redraw?.();}
  }
  new ResizeObserver(resize).observe(frame);
  canvas.onpointerdown=e=>{if(!canvas.classList.contains("look"))return;drag={x:e.clientX,look};canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{if(drag)look=THREE.MathUtils.clamp(drag.look+(drag.x-e.clientX)/frame.clientWidth*2,-1,1);};
  canvas.onlostpointercapture=()=>{drag=null;};
  function show(el){for(const other of [photo,video,canvas])other.hidden=other!==el;}
  function stop(){
    version++;cancelAnimationFrame(raf);visiblePlayer=null;resizeLive=null;redraw=null;
    video.onended=video.onerror=video.onloadeddata=null;video.pause();
    actionAspect=0;frame.classList.remove("fit-action","approved-film");
    frame.hidden=true;canvas.classList.remove("look");drag=null;
  }
  function init3D(){
    if(!renderer){
      renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});
      renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));renderer.shadowMap.enabled=true;
      renderer.shadowMap.type=THREE.PCFSoftShadowMap;valley=createValleyScene(renderer);resize();
    }
  }
  async function stage(phase,animal,feature,done,problem){
    stop();const epoch=version;frame.hidden=false;
    const world=["welcome","hub","travel","end"].includes(phase), travel=phase==="travel",
      clip=phase==="clip",id=feature?.id||"intro";
    const aspect=frame.clientWidth/frame.clientHeight,portrait=aspect<.9;
    const wideAction=["B1","B2","B3","B4","B5"].includes(id),tabletAction=wideAction&&aspect>=1.10&&aspect<=1.53;
    if(wideAction)actionAspect=portrait?3/4:tabletAction?4/3:16/9;
    const base=world?"media/world/":"media/"+animal.id+"/";
    const variant=portrait?"portrait/":tabletAction?"tablet/":"";
    const intro=(portrait?"portrait/":"")+"intro.jpg";
    const src=world?base+intro:PilotMaterials.file(animal,intro);
    photo.src=M.asset(src);show(photo);resize();
    const alive=()=>version===epoch;
    let finished=false;
    function complete(mode){if(alive()&&!finished){finished=true;done(mode);}}
    function retry(){problem(()=>{if(alive())stage(phase,animal,feature,done,problem);});}
    function film(){
      if(!clip&&!travel){
        photo.decode().then(()=>complete("still")).catch(()=>{if(alive())retry();});return;
      }
      video.muted=true;video.defaultMuted=true;
      const path=travel?base+variant+"travel-"+animal.id+".mp4":M.featureFile(animal,id,"mp4",variant);
      video.dataset.clipFile=path.split("?")[0];
      video.src=M.asset(path);
      video.poster=photo.src;show(video);visiblePlayer=video;
      video.onended=()=>complete("movie");video.onerror=()=>{if(alive())retry();};
      if(!document.hidden)video.play().catch(e=>{if(alive()&&e.name!=="AbortError")retry();});
    }
    // These fixed cuts are the reviewed stimuli in every orientation and rendering mode.
    if(clip&&Object.hasOwn(M.approvedFrames,id)){
      frame.classList.add("approved-film");film();photo.hidden=false;return;
    }
    // Reference movies use the same poses and timestamps in both framings.
    // Very tall or very wide displays can also reframe the live camera.
    if(clip&&aspect>=.38&&aspect<=2.55&&!frame.classList.contains("fit-action")){film();return;}
    if((location.protocol==="file:"&&!window.ValleyAssets)||!window.THREE){film();return;}
    try{
      init3D();
      let scene;
      if(world){(await habitats)?.hide();scene=valley;}
      else if(animal.id==="A1"){meadow??=createMeadowScene(renderer,M.asset("author/"+M.meadowFile));scene=await meadow;}
      else {habitats??=createHabitatScenes(renderer,valley,M.asset("author/"+M.castFile));scene=await habitats;}
      if(!alive())return;
      const shot=travel?"travel-"+animal.id:world?"valley":id;
      resizeLive=scene.resize;resize();show(canvas);
      canvas.classList.toggle("look",world&&!travel);
      const duration=travel?4.5:clip?6:null;
      let elapsed=0,previous=null;
      function draw(now){
        if(!alive())return;
        if(previous!==null&&!document.hidden)elapsed+=Math.max(0,now-previous)/1000;
        previous=document.hidden?null:now;
        const t=travel&&reduced?4.5:Math.min(elapsed,duration??Infinity);
        if(!document.hidden){redraw=()=>scene.draw(shot,t,world?look:animal);redraw();}
        if(!duration)complete("scene");
        if(duration&&(elapsed>=duration||travel&&reduced)){complete("scene");return;}
        raf=requestAnimationFrame(draw);
      }
      visiblePlayer={resetClock:()=>{previous=null;}};raf=requestAnimationFrame(draw);
    } catch(e){
      if(alive()){
        console.warn("Using the recorded scene.",e.message);show(photo);film();
      }
    }
  }
  document.addEventListener("visibilitychange",()=>{
    if(visiblePlayer===video){
      if(document.hidden)video.pause();
      else if(!video.ended)video.play().catch(()=>video.onerror?.());
    }else visiblePlayer?.resetClock();
  });
  return {stage,stop};
})();
