async function openTrail(callbacks, completedOutcomes, reviewing) {
  const T=THREE,{v,ramp}=Model,canvas=document.querySelector("#world"),overlay=document.querySelector("#parts");
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const valley=createValleyScene(renderer),camera=valley.camera,aim=v();
  const stations={practice:makePractice(),meadow:await makeMeadow(valley),workshop:makeWorkshop(valley)};
  for(const place of completedOutcomes)stations[place].setPurposeComplete(true);
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const raycaster=new T.Raycaster(),pointer=new T.Vector2(),screenPoint=v();
  const markers=new Map();
  const stageDuration=()=>place==="practice"?2.0:6.2;
  let place="hub",journey=null,action=null,clock=0,lastFrame=null,active=true,allowInput=true,raf=0;
  let yaw=0,slowFrames=0;
  let width=0,height=0,positionDirty=true,lookOffset=0,drag=null,canLook=false,panTime=0,panAcross=false,onOrbitEnd=null;
  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight;positionDirty=true;
    renderer.setSize(width,height,false);camera.aspect=width/Math.max(1,height);camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);resize();
  function frame(destination,id,u){
    if(destination==="hub"){
      const center=v(-1,1.65,-5),factor=Math.max(1,Math.min(1.65,1.28/camera.aspect));
      const eye=v(18,22,39).sub(center).multiplyScalar(factor);
      if(panAcross)eye.applyAxisAngle(v(0,1,0),.16*ramp(panTime,0,2.35));
      eye.add(center);eye.x+=Math.sin(clock*.16)*.6+lookOffset*5;eye.z-=lookOffset*1.8;center.x+=lookOffset*2.3;
      return {eye,look:center,fov:43};
    }
    const s=stations[destination],f=s.framing(id,u),look=s.site.clone().add(f.look);
    const fov=33,half=Math.max(f.height,f.width/camera.aspect)/2;
    // Compose short viewports above the instructions and the Finish exploring button.
    if(height<650&&width<=640)look.y-=half*.26;
    else if(height<=490)look.y-=half*.17;
    const distance=half/Math.tan(T.MathUtils.degToRad(fov/2));
    const angle=f.angle+yaw*(id?1-Model.pulse(u,0,.15,.84,1):1);
    const offset=v(Math.sin(angle),f.lift,Math.cos(angle)).normalize().multiplyScalar(distance);
    return {eye:look.clone().add(offset),look,fov};
  }
  function setCamera(f){camera.position.copy(f.eye);aim.copy(f.look);camera.fov=f.fov;camera.lookAt(aim);camera.updateProjectionMatrix();camera.updateMatrixWorld();}
  function enableParts(){
    overlay.replaceChildren();markers.clear();
    if(!stations[place]||journey||!allowInput)return;
    for(const [id,[label]] of Object.entries(place==="practice"?PracticeParts:Places[place].parts)){
      const button=document.createElement("button");
      button.className="part-focus";button.type="button";button.setAttribute("aria-label",label);
      button.addEventListener("click",()=>startAction(id,false,"keyboard"));
      overlay.append(button);markers.set(id,button);
    }
  }
  function toggleMarkers(show){overlay.hidden=!show;}
  function locateParts(){
    positionDirty=false;
    for(const [id,button] of markers){
      stations[place].anchors[id].getWorldPosition(screenPoint);screenPoint.project(camera);
      button.style.left=((screenPoint.x+1)*width/2)+"px";button.style.top=((1-screenPoint.y)*height/2)+"px";
    }
  }
  function intersect(x,y,rect){
    pointer.set((x-rect.left)/rect.width*2-1,1-(y-rect.top)/rect.height*2);
    raycaster.setFromCamera(pointer,camera);
    for(const contact of raycaster.intersectObject(stations[place].object,true)){
      let node=contact.object,id=null,visible=true;
      while(node){if(!node.visible)visible=false;if(!id)id=node.userData.part;node=node.parent;}
      if(visible)return stations[place].partAt?.(contact) || id;
    }
    return null;
  }
  function hit(ev,forActivation=false){
    if(!stations[place]||journey||action||!allowInput||!active)return null;
    const rect=canvas.getBoundingClientRect(),center=intersect(ev.clientX,ev.clientY,rect);
    if(center||!forActivation)return center;
    // A tap just outside a narrow wing, spike or tray edge can still reach that
    // visible surface. A direct contact always has priority over this tolerance.
    for(const radius of [4,ev.pointerType==="touch"?13:8]){
      for(let i=0;i<8;i++){
        const angle=i*Math.PI/4,id=intersect(ev.clientX+radius*Math.cos(angle),ev.clientY+radius*Math.sin(angle),rect);
        if(id)return id;
      }
    }
    return null;
  }
  function rotate(amount,source){
    if(place==="hub"){lookOffset=T.MathUtils.clamp(lookOffset+amount,-1,1);return;}
    yaw=T.MathUtils.clamp(yaw+amount,-Math.PI,Math.PI);positionDirty=true;
    if(source==="keyboard")callbacks.rotate(place,yaw,source);
  }
  canvas.addEventListener("pointerdown",e=>{
    if(e.button!==0||!e.isPrimary||(!canLook&&!allowInput)||action||journey)return;
    drag={x:e.clientX,y:e.clientY,lastX:e.clientX,startYaw:yaw,moved:false,id:e.pointerId};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("lostpointercapture",()=>{drag=null;});
  canvas.addEventListener("pointermove",e=>{
    if(drag&&drag.id===e.pointerId){
      if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>=7)drag.moved=true;
      if(drag.moved){rotate((drag.lastX-e.clientX)/width*5.2,"pointer");drag.lastX=e.clientX;}
    }
    canvas.style.cursor=drag?.moved?"grabbing":(hit(e)?"pointer":canLook||allowInput?"grab":"");
  });
  canvas.addEventListener("pointerup",e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const {moved,startYaw}=drag;drag=null;
    if(moved){if(stations[place]&&Math.abs(yaw-startYaw)>.015)callbacks.rotate(place,yaw,e.pointerType);return;}
    const id=hit(e,true);
    if(id)startAction(id,false,e.pointerType);
    else if(allowInput&&stations[place]&&!action)callbacks.miss(place,e.pointerType);
  });
  canvas.addEventListener("keydown",e=>{
    if(!allowInput||action||journey||!["ArrowLeft","ArrowRight"].includes(e.key))return;
    e.preventDefault();rotate(e.key==="ArrowLeft"?-.26:.26,"keyboard");
  });
  function startAction(id,preview=false,source="review"){
    if(action||journey||!active||(!allowInput&&!preview)||!stations[place])return;
    action={id,elapsed:0,shown:false,returnFocus:document.activeElement===markers.get(id)};
    toggleMarkers(false);canvas.style.cursor="";callbacks.start(place,id,source);
  }
  function interrupt(){
    if(action){callbacks.end(place,action.id,action.elapsed,false);action=null;}
  }
  function show(to,{interactive=false,pan=false,orbit=false,onOrbitComplete=null}={}){
    interrupt();
    if(reviewing)for(const station of Object.values(stations))station.setPurposeComplete?.(false);
    stations[place]?.tick(null,0,clock);
    journey=null;place=to;allowInput=interactive;canLook=pan;panAcross=orbit;onOrbitEnd=onOrbitComplete;panTime=0;lookOffset=0;yaw=0;drag=null;
    canvas.tabIndex=interactive?0:-1;
    for(const id of ["meadow","workshop"])stations[id].root.visible=to==="hub"||id===to;
    canvas.style.cursor=pan?"grab":"";canvas.classList.toggle("look",pan);
    valley.lightAt(stations[to]?.site||null);setCamera(frame(to,null,0));
    stations[to]?.tick(null,0,clock);stations[to]?.object.updateWorldMatrix(true,true);enableParts();locateParts();toggleMarkers(interactive);resume();
  }
  function travel(from,to,onArrival){
    if(place!==from||journey)show(from);
    const fromEye=camera.position.clone(),fromAim=aim.clone(),fromFov=camera.fov;
    interrupt();stations[from]?.tick(null,0,clock);show(to);
    const target=frame(to,null,0),out=to==="hub",stop=out?from:to,site=stations[stop].site;
    // Pilot 2's descent from the village panorama passes over the bridge into the meadow.
    // The workshop branches through the village dooryard on this side of the river.
    const waypoints=stop==="meadow"
      ?[v(8,13,22),v(-.3,6.0,5.3),v((site.x-.6)*.56,5.5,site.z*.53)]
      :[v(13,14,30),v(9,7.4,25),v(6.4,4.6,23)];
    if(out)waypoints.reverse();
    journey={elapsed:0,duration:reduced?0:4.48,path:new T.CatmullRomCurve3([fromEye,...waypoints,target.eye]),
      oldAim:fromAim,oldFov:fromFov,target,onArrival};
    valley.lightAt(null);setCamera({eye:fromEye,look:fromAim,fov:fromFov});
  }
  function pause(){active=false;lastFrame=null;cancelAnimationFrame(raf);raf=0;toggleMarkers(false);}
  function resume(){active=true;lastFrame=null;if(!raf&&!document.hidden)raf=requestAnimationFrame(draw);}
  document.addEventListener("visibilitychange",()=>{
    lastFrame=null;if(document.hidden){cancelAnimationFrame(raf);raf=0;}else if(active&&!raf)raf=requestAnimationFrame(draw);
  });
  canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();interrupt();pause();callbacks.failure();});
  function draw(now){
    raf=0;if(!active||document.hidden)return;
    const dt=lastFrame===null?0:Math.min((now-lastFrame)/1000,.45);lastFrame=now;clock+=dt;
    slowFrames=dt>.12?slowFrames+1:0;
    if(slowFrames>=8&&renderer.getPixelRatio()>.7){
      renderer.setPixelRatio(Math.max(.7,renderer.getPixelRatio()*.78));slowFrames=0;
    }
    const s=stations[place],duration=stageDuration();
    if(journey){
      journey.elapsed+=dt;
      const j=journey,u=j.duration?ramp(j.elapsed,.05,j.duration):1;
      setCamera({eye:j.path.getPoint(u),look:j.oldAim.clone().lerp(j.target.look,j.duration?ramp(j.elapsed,.10,3.80):1),
        fov:T.MathUtils.lerp(j.oldFov,j.target.fov,u)});
      if(u>=1){journey=null;valley.lightAt(s?.site||null);j.onArrival();}
    }else if(s){
      if(action)action.elapsed=Math.min(duration,action.elapsed+dt);
      const id=action?.id,u=(action?.elapsed||0)/duration;
      s.tick(id,u,clock);setCamera(frame(place,id,u));if(!action&&positionDirty)locateParts();
    }else{
      panTime+=dt;setCamera(frame("hub",null,0));
      if(onOrbitEnd&&panTime>=2.35){const done=onOrbitEnd;onOrbitEnd=null;done();}
    }
    valley.wheel.rotation.z=.31+clock*.39;renderer.render(place==="practice"?stations.practice.scene:valley.scene,camera);
    if(action){
      // Timestamp the first rendered identifiable consequence, independently of initiation.
      const threshold=place==="practice"?.4:action.id==="purpose"?(place==="meadow"?.53:.84):
        ({behavior:place==="meadow"?.54:.29,protection:.34,band_color:.31,color:.31,size:.31,shape:.31,inside:.38})[action.id];
      if(!action.shown&&action.elapsed>=duration*threshold){
        action.shown=true;callbacks.presented(place,action.id,action.elapsed);
      }
      if(action.elapsed>=duration){
        const {id,elapsed,returnFocus}=action;if(id==="purpose")s.setPurposeComplete(true);action=null;callbacks.end(place,id,elapsed,true);
        toggleMarkers(allowInput);if(returnFocus&&allowInput)markers.get(id)?.focus({preventScroll:true});
      }
    }
    if(!raf&&active&&!document.hidden)raf=requestAnimationFrame(draw);
  }
  stations.meadow.tick(null,0,0);stations.workshop.tick(null,0,0);setCamera(frame("hub",null,0));
  resume();
  return {show,travel,interrupt,pause,resume,preview(id){startAction(id,true);}};
}
