async function openTrail(callbacks, completedOutcomes, reviewing) {
  const T=THREE,{v,ramp}=Model,canvas=document.querySelector("#world"),overlay=document.querySelector("#parts");
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const valley=createValleyScene(renderer),camera=valley.camera,aim=v();
  const visitor=makeVisitor(valley);visitor.root.visible=false;
  const stations={meadow:await makeMeadow(valley),workshop:makeWorkshop(valley)};
  // A soft pool and a narrow shaft make the referent visible through the open glass.
  const lamp=new T.SpotLight(0xffedbc,58,14,.39,.78,2);
  const focusGroup=new T.Group();valley.scene.add(focusGroup);focusGroup.add(lamp,lamp.target);
  const glow=document.createElement("canvas");glow.width=glow.height=128;
  const ctx=glow.getContext("2d"),falloff=ctx.createRadialGradient(64,64,0,64,64,64);
  falloff.addColorStop(0,"rgba(255,236,157,.65)");falloff.addColorStop(.52,"rgba(255,232,147,.42)");falloff.addColorStop(1,"rgba(255,224,130,0)");
  ctx.fillStyle=falloff;ctx.fillRect(0,0,128,128);
  const pool=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(glow),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
  pool.rotation.x=-Math.PI/2;focusGroup.add(pool);
  const shaft=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    vertexShader:"varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"varying vec2 st;void main(){float w=mix(.49,.13,st.y);float edge=1.-smoothstep(w*.24,w,abs(st.x-.5));gl_FragColor=vec4(1.,.89,.57,.22*edge*smoothstep(0.,.17,st.y)*(1.-smoothstep(.52,1.,st.y)));}"
  }));focusGroup.add(shaft);focusGroup.visible=false;
  function lightSubject(site){
    const animal=site==="meadow",station=stations[site];
    focusGroup.visible=true;valley.shadeForNote(true);focusGroup.position.copy(station.site).add(animal?v(-.47,.04,.36):v(-.42,1.34,0));
    lamp.position.set(-.68,4.65,1.35);lamp.target.position.set(0,animal?1:.55,0);
    pool.position.y=.055;pool.scale.set(animal?3.3:2.65,animal?2.65:1.35,1);
    shaft.position.set(-.11,2.09,-.06);shaft.rotation.set(0,-.30,.085);shaft.scale.set(animal?2.9:2.45,4.1,1);
  }
  const cable=makeCableway(valley,stations);
  for(const place of completedOutcomes)stations[place].setPurposeComplete(true);
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const raycaster=new T.Raycaster(),pointer=new T.Vector2(),screenPoint=v();
  const markers=new Map();
  const regions=makeDiscoveryRegions(renderer,valley.scene,camera);
  for(const station of Object.values(stations))regions.prepare(station.object);
  let regionArea=0,previewMap=null,renderedYaw=null,mappedYaw=null,renderedAction=false;
  if(reviewing){
    previewMap=document.createElement("canvas");previewMap.className="region-preview";previewMap.hidden=true;
    canvas.after(previewMap);
    window.addEventListener("reviewregions",()=>{
      previewMap.hidden=!allowInput||!document.querySelector("#show-regions").checked;
      if(!previewMap.hidden&&renderedYaw!==null){
        if(positionDirty)locateParts();else regions.paintPreview(previewMap);
      }
    });
  }
  const duration=6.2;
  let conversation=false,mode="",operation=null,control=null,onReceived=null;
  let hardware=null,hatchFocus=null;
  function clearHardware(){
    visitor.mark(null);control=null;hardware=null;hatchFocus=null;
  }
  function positionHardware(){
    if(!hardware||hardware.hidden)return;
    visitor.controlPoint(mode,screenPoint).project(camera);
    hardware.style.left=(1+screenPoint.x)*width/2+"px";hardware.style.top=(1-screenPoint.y)*height/2+"px";
  }
  function arm(fn,button,ready){
    hardware=button;
    const enable=()=>{
      visitor.mark(mode);control=fn;hardware.hidden=false;positionHardware();ready();
    };
    if(mode==="ladder"){
      hatchFocus={elapsed:0,duration:reduced?0:1.12,enable};
    }else enable();
  }
  let place="hub",journey=null,action=null,clock=0,lastFrame=null,active=true,allowInput=true,raf=0;
  let yaw=0,slowFrames=0;
  let width=0,height=0,positionDirty=true,lookOffset=0,drag=null,canLook=false,panTime=0,panAcross=false,onOrbitEnd=null;
  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight;positionDirty=true;mappedYaw=null;
    renderer.setSize(width,height,false);camera.aspect=width/Math.max(1,height);camera.updateProjectionMatrix();
  }
  let resizePending=false;
  new ResizeObserver(()=>{resizePending=true;}).observe(canvas);resize();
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
    // Keep the resting target above the exploration instructions on short viewports.
    if(height<650&&width<=640)look.y-=half*.26;
    else if(height<=490)look.y-=half*.17;
    const distance=half/Math.tan(T.MathUtils.degToRad(fov/2));
    const angle=f.angle+yaw;
    const offset=v(Math.sin(angle),f.lift,Math.cos(angle)).normalize().multiplyScalar(distance);
    return {eye:look.clone().add(offset),look,fov};
  }
  function setCamera(f){camera.position.copy(f.eye);aim.copy(f.look);camera.fov=f.fov;camera.lookAt(aim);camera.updateProjectionMatrix();camera.updateMatrixWorld();}
  const cabinBounds=new T.Box3(v(-4.35,-2.05,-1.95),v(4.35,5.65,5.95));
  const sightLine=new T.Ray(),localEye=v(),localAim=v(),intersection=v();
  function clearFieldView(view){
    // Near the suspended car, cut away its foreground wall before it can cover
    // the target. Keep the parked lift visible from unobstructed ground angles.
    visitor.root.worldToLocal(localEye.copy(view.eye));
    const station=stations[place];
    station.object.localToWorld(localAim.set(0,place==="meadow"?1.0:.65,0));
    visitor.root.worldToLocal(localAim);
    sightLine.origin.copy(localEye);sightLine.direction.subVectors(localAim,localEye).normalize();
    const hit=sightLine.intersectBox(cabinBounds,intersection);
    visitor.root.visible=!(cabinBounds.containsPoint(localEye)||hit&&localEye.distanceToSquared(hit)<localEye.distanceToSquared(localAim));
  }
  function enableParts(){
    overlay.replaceChildren();markers.clear();
    if(!stations[place]||journey||!allowInput)return;
    for(const [id,[label]] of Object.entries(Places[place].parts)){
      const button=document.createElement("button");
      button.className="part-focus";button.type="button";button.setAttribute("aria-label",label);
      button.addEventListener("focus",()=>{if(positionDirty&&renderedYaw!==null)locateParts();});
      button.addEventListener("click",()=>startAction(id,false,"keyboard"));
      overlay.append(button);markers.set(id,button);
    }
  }
  function toggleMarkers(show){overlay.hidden=!show;}
  function locateParts(){
    positionDirty=false;
    if(!allowInput||!markers.size||!width||!height)return;
    const map=regions.layout(stations[place],width,height);regionArea=map.area;
    mappedYaw=renderedYaw;
    if(previewMap&&!previewMap.hidden)regions.paintPreview(previewMap);
    for(const [id,button] of markers){
      const pos=map.centers.get(id);if(!pos)continue;
      button.style.left=pos.x+"px";button.style.top=pos.y+"px";
    }
  }
  function hit(ev){
    if(!allowInput||!active||renderedYaw===null)return null;
    if(positionDirty)locateParts();
    const rect=canvas.getBoundingClientRect();
    return regions.hit(ev.clientX-rect.left,ev.clientY-rect.top,rect.width,rect.height);
  }
  function pickDetails(){
    return {view_yaw_rad:+(renderedYaw??yaw).toFixed(4),region_area_css_px2:+regionArea.toFixed(1)};
  }
  function rotate(amount,source){
    if(action)interrupt("turned_view");
    if(place==="hub"){lookOffset=T.MathUtils.clamp(lookOffset+amount,-1,1);return;}
    yaw=Math.atan2(Math.sin(yaw+amount),Math.cos(yaw+amount));
    if(source==="keyboard")callbacks.rotate(place,yaw,source);
  }
  function onHardware(e){
    if(!control||operation||journey)return false;
    const rect=canvas.getBoundingClientRect();
    pointer.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);
    raycaster.setFromCamera(pointer,camera);
    return raycaster.intersectObjects(visitor.targets(mode),true).some(hit=>{
      for(let node=hit.object;node;node=node.parent)if(!node.visible)return false;
      return true;
    });
  }
  canvas.addEventListener("click",e=>{if(onHardware(e))control("scene");});
  canvas.addEventListener("pointerdown",e=>{
    if(e.button!==0||!e.isPrimary||(!canLook&&!allowInput)||journey)return;
    if(drag||(allowInput&&renderedYaw===null))return;
    const target=hit(e);
    drag={x:e.clientX,y:e.clientY,lastX:e.clientX,startYaw:yaw,moved:false,id:e.pointerId,target,details:target?pickDetails():null};
    canvas.setPointerCapture(e.pointerId);
  });
  function cancelDrag(e){if(drag?.id===e.pointerId)drag=null;}
  canvas.addEventListener("lostpointercapture",cancelDrag);
  canvas.addEventListener("pointercancel",cancelDrag);
  canvas.addEventListener("pointermove",e=>{
    if(drag&&drag.id===e.pointerId){
      if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>=7)drag.moved=true;
      if(drag.moved){rotate((drag.lastX-e.clientX)/width*5.2,"pointer");drag.lastX=e.clientX;}
    }
    canvas.style.cursor=drag?.moved?"grabbing":(onHardware(e)||hit(e)?"pointer":canLook||allowInput?"grab":"");
  });
  canvas.addEventListener("pointerup",e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const {moved,startYaw,target,details}=drag;drag=null;
    if(moved){if(stations[place]&&Math.abs(yaw-startYaw)>.015)callbacks.rotate(place,yaw,e.pointerType);return;}
    if(target)startAction(target,false,e.pointerType,details);
    else if(allowInput&&stations[place])callbacks.miss(place,e.pointerType);
  });
  canvas.addEventListener("keydown",e=>{
    if(!allowInput||journey||!["ArrowLeft","ArrowRight"].includes(e.key))return;
    e.preventDefault();rotate(e.key==="ArrowLeft"?-.26:.26,"keyboard");
  });
  function startAction(id,preview=false,source="review",details=null){
    if(journey||!active||(!allowInput&&!preview)||!stations[place])return;
    if(action)interrupt("selected_part",id);
    action={id,elapsed:0,shown:false};
    toggleMarkers(allowInput);canvas.style.cursor="";callbacks.start(place,id,source,details||pickDetails());
  }
  function interrupt(reason="left_scene",nextFeature=null){
    if(action){const old=action;action=null;callbacks.end(place,old.id,old.elapsed,false,reason,nextFeature);}
  }
  function show(to,{interactive=false,pan=false,orbit=false,onOrbitComplete=null}={}){
    interrupt();
    renderedYaw=null;renderedAction=false;positionDirty=true;
    if(previewMap)previewMap.hidden=true;
    clearHardware();focusGroup.visible=false;valley.shadeForNote(false);conversation=false;visitor.root.visible=false;operation=null;control=null;onReceived=null;
    for(const [id,station] of Object.entries(stations))station.setPurposeComplete(!reviewing&&completedOutcomes.has(id));
    stations[place]?.tick(null,0,clock);
    journey=null;place=to;allowInput=interactive;canLook=pan;panAcross=orbit;onOrbitEnd=onOrbitComplete;panTime=0;lookOffset=0;yaw=0;drag=null;
    canvas.tabIndex=interactive?0:-1;
    canvas.setAttribute("aria-label",interactive?"Exploration scene. Use the arrow keys to look around. Tab to a part and press Enter to try it.":"Willow Valley scene");
    for(const id of ["meadow","workshop"])stations[id].root.visible=to==="hub"||id===to;
    if(interactive&&stations[to]){
      visitor.set(to,"waiting");visitor.dock(cable.docks[to],cable.yaw);visitor.tick(0,true);
    }
    canvas.style.cursor=pan?"grab":"";canvas.classList.toggle("look",pan);
    valley.lightAt(stations[to]?.site||null);setCamera(frame(to,null,0));
    stations[to]?.tick(null,0,clock);stations[to]?.object.updateWorldMatrix(true,true);enableParts();toggleMarkers(interactive);resume();
  }
  function meet(to,phase,message="",received=null){
    show(to);conversation=true;mode=phase;onReceived=received;
    // Rowan always sees the resting target when the shutter is open.
    stations[to]?.setPurposeComplete(false);stations[to]?.tick(null,0,0);
    visitor.set(to,phase,message);visitor.dock(cable.docks[to],cable.yaw);
    if(phase==="preview"||phase==="message"){
      const station=stations[to];
      visitor.pointAt(station.site.clone().add(station.framing(null,0).look));
    }
    if(phase==="message")lightSubject(to);
    valley.lightAt(visitor.root.position);visitor.tick(0,reduced);
    setCamera(visitor.camera(camera.aspect,phase==="descent"||phase==="ascent"));
  }
  function operate(done){
    if(operation)return;
    clearHardware();operation={time:0,duration:reduced?0:.80,done};
  }
  function climb(to,direction,done){
    meet(to,direction);
    journey={kind:"ladder",time:0,duration:reduced?0:4.30,done};
  }
  function travel(from,to,done){
    meet(from,"ride");
    for(const station of Object.values(stations)){station.root.visible=true;station.setPurposeComplete(false);station.tick(null,0,0);}
    const distance=cable.docks[from].distanceTo(cable.docks[to]);
    journey={kind:"cable",from,to,time:0,duration:reduced?0:Math.max(4.6,distance/4.5),done};
  }
  function pause(){active=false;lastFrame=null;cancelAnimationFrame(raf);raf=0;toggleMarkers(false);}
  function resume(){active=true;lastFrame=null;if(!raf&&!document.hidden)raf=requestAnimationFrame(draw);}
  document.addEventListener("visibilitychange",()=>{
    lastFrame=null;if(document.hidden){cancelAnimationFrame(raf);raf=0;}else if(active&&!raf)raf=requestAnimationFrame(draw);
  });
  canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();interrupt();pause();callbacks.failure();});
  function draw(now){
    raf=0;if(!active||document.hidden)return;
    if(resizePending){resize();resizePending=false;}
    const dt=lastFrame===null?0:Math.min((now-lastFrame)/1000,.45);lastFrame=now;clock+=dt;
    slowFrames=dt>.12?slowFrames+1:0;
    if(slowFrames>=8&&renderer.getPixelRatio()>.7){
      renderer.setPixelRatio(Math.max(.7,renderer.getPixelRatio()*.78));slowFrames=0;
    }
    const s=stations[place];let received=false;
    let afterFrame=null;
    if(journey){
      const j=journey;j.time+=dt;
      const u=j.duration?Math.min(1,j.time/j.duration):1;
      if(j.kind==="cable"){
        // Quintic easing starts and ends at zero speed and acceleration.
        const distance=u*u*u*(10+u*(-15+6*u));
        visitor.root.position.copy(cable.point(j.from,j.to,distance));
        valley.lightAt(visitor.root.position);visitor.tick(dt,reduced);
        setCamera(visitor.camera(camera.aspect));
      }else{
        visitor.tick(dt,reduced,0,u);setCamera(visitor.camera(camera.aspect,true));
      }
      if(u===1){journey=null;afterFrame=j.done;}
    }else if(conversation){
      let progress=0;
      if(operation){
        operation.time+=dt;progress=operation.duration?ramp(operation.time,0,operation.duration):1;
        if(progress===1){afterFrame=operation.done;operation=null;}
      }
      // A reviewer may hold a completed ride or climb before choosing Continue.
      const exterior=mode==="ascent"||mode==="descent";
      let enableHatch=null;
      if(hatchFocus){
        hatchFocus.elapsed+=dt;
        const u=hatchFocus.duration?ramp(hatchFocus.elapsed,0,hatchFocus.duration):1;
        visitor.setHatchPan(u);
        if(u===1){enableHatch=hatchFocus.enable;hatchFocus=null;}
      }
      received=visitor.tick(dt,reduced,progress,exterior?1:0);
      setCamera(visitor.camera(camera.aspect,exterior));if(enableHatch)enableHatch();positionHardware();
    }else if(s){
      if(action)action.elapsed=Math.min(duration,action.elapsed+dt);
      const id=action?.id,u=(action?.elapsed||0)/duration;
      s.tick(id,u,clock,yaw+s.framing(null,0).angle);const view=frame(place,id,u);if(allowInput){clearFieldView(view);s.clearView?.(view.eye);}setCamera(view);
    }else{
      panTime+=dt;setCamera(frame("hub",null,0));
      if(onOrbitEnd&&panTime>=2.35){const done=onOrbitEnd;onOrbitEnd=null;done();}
    }
    if(!reduced)valley.breeze(clock);valley.wheel.rotation.z=.31+clock*.39;renderer.render(valley.scene,camera);
    if(allowInput&&s){
      // Orbit events queue a new yaw. Pick against the pose actually drawn, including
      // during a drag or animation. Zorp also breathes and moves its wings at rest.
      const first=renderedYaw===null;
      if(first&&previewMap)previewMap.hidden=!document.querySelector("#show-regions").checked;
      const settled=!action&&!drag?.moved&&(renderedAction||mappedYaw!==yaw);
      if(first||yaw!==renderedYaw||action||renderedAction||place==="meadow")positionDirty=true;
      renderedYaw=yaw;renderedAction=Boolean(action);
      // Keep keyboard targets in position when the scene settles. During motion,
      // an unseen map is lazy, but a visible map or focus ring must match this frame.
      if(positionDirty&&(first||settled||(previewMap&&!previewMap.hidden)||overlay.contains(document.activeElement)))locateParts();
    }
    if(afterFrame)afterFrame();
    if(received&&onReceived){const done=onReceived;onReceived=null;done();}
    if(action){
      // Timestamp the first rendered identifiable consequence, independently of initiation.
      const threshold=action.id==="purpose"?(place==="meadow"?.53:.84):
        ({behavior:place==="meadow"?.54:.29,protection:.34,spots:.31,color:.31,size:.31,shape:.31,inside:.38})[action.id];
      if(!action.shown&&action.elapsed>=duration*threshold){
        action.shown=true;callbacks.presented(place,action.id,action.elapsed);
      }
      if(action.elapsed>=duration){
        const {id,elapsed}=action;if(id==="purpose"){s.setPurposeComplete(true);if(!reviewing)completedOutcomes.add(place);}action=null;callbacks.end(place,id,elapsed,true);
        toggleMarkers(allowInput);
      }
    }
    if(!raf&&active&&!document.hidden)raf=requestAnimationFrame(draw);
  }
  stations.meadow.tick(null,0,0);stations.workshop.tick(null,0,0);setCamera(frame("hub",null,0));
  resume();
  function speakerPosition(){
    const p=visitor.mouthPosition(screenPoint).project(camera);
    return {x:(1+p.x)*width/2,y:(1-p.y)*height/2};
  }
  return {show,meet,speakerPosition,speaking:visitor.speaking,operate,climb,travel,arm,interrupt,pause,resume,preview(id){startAction(id,true);}};
}
