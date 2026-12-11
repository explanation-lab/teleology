// The cabin, its lock and the climbing rig all move in the same local space.
function buildLift(root) {
  const T=THREE,{v,group,mesh,box,oval,beam,setBeam,tube,casting,paint,wood,ramp}=Model;
  const red=paint(0xa93c32,.24),cream=paint(0xf6dfae,.15),teal=paint(0x285856,.27);
  const steel=paint(0x35444b,.45),brass=paint(0xe4a540,.58),rope=0xad8755,deck=wood(0xa9784e);
  const hatchX=1.72,hatchZ=1.43,left=hatchX-.57,right=hatchX+.57,front=hatchZ-.57,back=hatchZ+.57;
  // Four floor sections leave a real opening for the ladder.
  function floor(x0,x1,z0,z1){box(root,deck,(x0+x1)/2,-.07,(z0+z1)/2,x1-x0,.14,z1-z0);}
  floor(-2.61,left,-.12,4.25);floor(right,2.61,-.12,4.25);floor(left,right,-.12,front);floor(left,right,back,4.25);
  for(const x of [-2.53,2.53]){
    box(root,cream,x,1.56,2.04,.13,3.13,4.32);
    box(root,red,x,.40,2.04,.20,.85,4.32);
    box(root,teal,x,2.98,2.04,.18,.22,4.32);
    beam(root,brass,v(x*.98,1.10,.08),v(x*.98,1.10,4.0),.035);
    for(const z of [.04,4.1])box(root,teal,x,1.56,z,.15,3.13,.15);
  }
  // Frosted side lights admit daylight while the front shutter controls Rowan's view.
  const paneCanvas=document.createElement("canvas");paneCanvas.width=384;paneCanvas.height=192;
  const paneInk=paneCanvas.getContext("2d"),tint=paneInk.createLinearGradient(0,0,100,192);
  tint.addColorStop(0,"#729aa0");tint.addColorStop(.60,"#a4c8c0");tint.addColorStop(1,"#628e89");
  paneInk.fillStyle=tint;paneInk.fillRect(0,0,384,192);
  for(let x=-200;x<420;x+=78){
    paneInk.fillStyle="rgba(239,250,232,.18)";paneInk.beginPath();paneInk.moveTo(x,192);paneInk.lineTo(x+92,0);
    paneInk.lineTo(x+119,0);paneInk.lineTo(x+27,192);paneInk.fill();
  }
  const paneTex=new T.CanvasTexture(paneCanvas);paneTex.colorSpace=T.SRGBColorSpace;
  const paneMat=new T.MeshStandardMaterial({map:paneTex,roughness:.34,metalness:.12});
  for(const side of [-1,1]){
    const wall=group(root,side*2.61,0,2.04);wall.rotation.y=side*Math.PI/2;
    casting(wall,teal,0,1.90,.018,3.87,1.58,.10,.18);
    for(const x of [-.93,.93])casting(wall,paneMat,x,1.92,.079,1.71,1.34,.065,.15);
    casting(wall,red,0,.67,.02,4.18,.84,.09,.10);
    box(wall,cream,0,.68,.078,4.04,.058,.028);
    for(const x of [-1.86,1.86])for(const h of [.39,.92])oval(wall,brass,x,h,.092,.026,.026,.016);
  }
  const badgeCanvas=document.createElement("canvas");badgeCanvas.width=704;badgeCanvas.height=160;
  const ink=badgeCanvas.getContext("2d");ink.fillStyle="#254f4e";ink.fillRect(0,0,704,160);
  ink.strokeStyle="#dfc388";ink.lineWidth=5;ink.strokeRect(8,8,688,144);
  ink.fillStyle="#f5dfa3";ink.beginPath();ink.moveTo(37,115);ink.lineTo(78,44);ink.lineTo(99,80);ink.lineTo(119,50);ink.lineTo(157,115);ink.fill();
  ink.font="bold 58px Georgia";ink.textAlign="center";ink.fillText("Willow Valley Lift",423,100,509);
  const badgeTex=new T.CanvasTexture(badgeCanvas);badgeTex.colorSpace=T.SRGBColorSpace;
  const badgeMat=new T.MeshBasicMaterial({map:badgeTex});
  for(const side of [-1,1]){
    const emblem=mesh(root,new T.PlaneGeometry(1.70,.39),badgeMat,side*2.72,.67,2.05);
    emblem.rotation.y=side*Math.PI/2;emblem.castShadow=false;
  }
  const doors=[-1,1].map(side=>{
    const door=group(root,side*2.52,0,4.19),cx=-side*1.26;
    casting(door,teal,cx,1.52,0,2.52,3.06,.14,.083);
    casting(door,paneMat,cx,1.99,.087,2.23,1.49,.066,.13);
    casting(door,red,cx,.61,.085,2.37,.89,.065,.070);
    box(door,cream,cx,.69,.13,2.31,.055,.025);
    box(door,brass,-side*2.28,1.08,.13,.085,.40,.085);
    return door;
  });
  box(root,cream,0,3.14,2.03,5.32,.17,4.48);
  casting(root,red,0,3.26,2.03,5.42,.18,4.56,.075);
  casting(root,teal,0,-.11,-.10,5.28,.22,.23);
  box(root,red,0,.16,-.015,5.18,.38,.15);
  box(root,cream,0,.31,-.10,5.2,.075,.048);
  for(const x of [-2.38,2.38])box(root,teal,x,1.58,0,.22,2.89,.18);
  box(root,teal,0,.41,.015,4.77,.14,.18);
  box(root,teal,0,2.90,.015,5.14,.20,.19);
  for(const x of [-1.85,-.63,.65,1.87]){
    beam(root,steel,v(x,3.01,.72),v(x,2.76,.72),.025);
    mesh(root,new T.TorusGeometry(.087,.020,10,24),brass,x,2.68,.72);
  }
  for(const side of [-1,1]){
    beam(root,steel,v(side*1.46,3.36,1.75),v(side*.27,4.18,1.75),.083);
    box(root,steel,side*.24,4.22,1.75,.12,.34,.25);
  }
  const trolley=group(root,0,4.36,1.75);
  for(const z of [-.29,.29]){
    const wheel=mesh(trolley,new T.CylinderGeometry(.18,.18,.38,20),steel,0,0,z);
    wheel.rotation.z=Math.PI/2;
    for(const side of [-1,1])oval(trolley,brass,side*.20,0,z,.024,.064,.064);
  }
  const shutter=group(root,0,2.82,-.018);
  for(let i=0;i<15;i++)box(shutter,i%2?0x37716a:0x3c7972,0,-.084-.165*i,0,4.67,.167,.07);
  const handle=group(root);
  box(handle,brass,0,0,0,4.66,.075,.12);
  for(const x of [.77,1.12])beam(handle,brass,v(x,0,.035),v(x,-.075,.115),.027);
  beam(handle,brass,v(.77,-.075,.115),v(1.12,-.075,.115),.036);
  const lock=group(root,2.03,.61,.13);
  casting(lock,teal,0,0,0,.72,.50,.15,.08);
  casting(lock,brass,.035,0,.095,.40,.36,.10,.052);
  const bolt=casting(lock,steel,-.31,.09,.09,.39,.087,.07,.027);
  oval(lock,0x453b31,.045,-.01,.161,.046,.071,.014);
  for(const x of [-.31,.31])oval(lock,brass,x,-.16,.089,.023,.023,.015);
  const key=group(lock,.05,-.005,.208),gold=paint(0xf2bf53,.48);
  mesh(key,new T.TorusGeometry(.096,.026,12,32),gold,-.33,0,0);
  box(key,gold,-.095,0,0,.38,.042,.042);
  for(const x of [.015,.085])box(key,gold,x,-.038,0,.042,.099,.04);
  key.scale.setScalar(1.29);
  const ribbon=box(key,0x326e88,-.443,-.063,0,.090,.18,.02);ribbon.rotation.z=-.42;
  const hatch=group(root,left,0,front);
  box(hatch,teal,.57,0,.57,1.13,.10,1.13);
  for(let i=0;i<6;i++)box(hatch,steel,.57,.056,.115+i*.175,.94,.014,.049);
  const latch=group(hatch,.57,.091,.86);
  casting(latch,brass,0,0,0,.34,.035,.20,.014);
  for(const x of [-.10,.10])beam(latch,brass,v(x,.016,0),v(x,.085,0),.026);
  beam(latch,brass,v(-.115,.085,0),v(.115,.085,0),.031);
  const ladder=group(root,hatchX,0,front+.17),rail=group(ladder);
  const rungCount=10;
  for(const side of [-1,1]){
    beam(rail,rope,v(side*.34,0,0),v(side*.34,-1,0),.040);
    beam(root,brass,v(hatchX+side*.34,0,front+.17),v(hatchX+side*.34,.18,front+.17),.035);
  }
  const rungs=Array.from({length:rungCount},()=>{
    const rung=group(ladder);
    beam(rung,deck,v(-.39,0,0),v(.39,0,0),.046);
    for(const side of [-1,1])oval(rung,rope,side*.34,0,0,.057,.064,.055);
    return rung;
  });
  // The climber faces the rope. Alternating hands and boots plant on individual rungs.
  const climber=group(root),coat=0xd28a31,boots=0x594335,trousers=0x354d68,skin=0xb87e59;
  oval(climber,coat,0,.96,0,.23,.35,.165);oval(climber,skin,0,1.48,-.025,.18,.22,.169);
  oval(climber,0x31435b,0,1.62,-.005,.202,.142,.184);
  oval(climber,0x3c596d,0,1.65,-.085,.213,.042,.215);
  casting(climber,0x396965,0,1.0,.13,.33,.43,.14,.065);
  for(const x of [-.124,.124])box(climber,brass,x,.98,.214,.035,.18,.018);
  const legs=[],arms=[];
  for(const side of [-1,1]){
    const limb=(color,r)=>beam(climber,color,v(),v(0,1,0),r);
    legs.push({side,upper:limb(trousers,.086),lower:limb(trousers,.071),tip:oval(climber,boots,0,0,0,.086,.063,.13)});
    arms.push({side,upper:limb(coat,.083),lower:limb(skin,.055),tip:oval(climber,skin,0,0,0,.058,.056,.056)});
  }
  function poseClimber(y,progress,length){
    const spacing=length/rungCount,steps=progress*rungCount,shift=Math.sin(steps*Math.PI);
    climber.position.set(hatchX+.03*shift,y,front+.45);
    for(const limb of [...legs,...arms]){
      const arm=arms.includes(limb),side=limb.side,phase=(steps+(side<0?1:0)+(arm?1:0))%2;
      const swing=ramp(phase,1,2),lift=Math.sin(Math.PI*swing);
      const yTip=(arm?1.24:.07)+(phase-2*swing)*spacing-.06;
      const target=v(side*(arm?.30:.22),yTip,-.255+.085*lift);
      const base=v(side*(arm?.17:.12),arm?1.18:.76,0);
      const joint=base.clone().lerp(target,.50);joint.z+=arm?.16:-.10-.06*lift;
      setBeam(limb.upper,base,joint,arm?.083:.086);setBeam(limb.lower,joint,target,arm?.055:.071);
      limb.tip.position.copy(target);
    }
  }
  const panelTargets={preview:[handle,shutter],lock:[lock,key],take_key:[key],ladder:[hatch],unlock:[lock],open_window:[handle,shutter]};
  const cuePoints={
    preview:group(root,1.04,2.12,.06),open_window:group(root,.93,1.54,.065),
    lock:group(lock,.04,0,.17),unlock:group(lock,.04,0,.17),
    take_key:group(key,-.31,0,0),ladder:group(latch,0,.085,0)
  };
  const marked=[];
  function mark(phase){
    for(const [node,original,glow] of marked){node.material=original;glow.dispose();}
    marked.length=0;
    const emphasis={preview:[handle],open_window:[handle,shutter],lock:[key],take_key:[key],unlock:[bolt],ladder:[latch]};
    for(const part of emphasis[phase]||[])part.traverse(node=>{
      if(!node.isMesh||!node.material.emissive)return;
      const original=node.material,glow=original.clone();
      glow.emissive.set(0xffbb42);glow.emissiveIntensity=.67;node.material=glow;marked.push([node,original,glow]);
    });
    glass.material.opacity=phase==="preview"?.22:.09;
  }
  const glass=mesh(root,new T.PlaneGeometry(4.72,2.44),new T.MeshBasicMaterial({
    color:0xb9e2e2,transparent:true,opacity:.09,side:T.DoubleSide,depthWrite:false
  }),0,1.62,0);
  glass.castShadow=glass.receiveShadow=false;panelTargets.preview.push(glass);
  const gleam=new T.MeshBasicMaterial({color:0xebfffd,transparent:true,opacity:.46,depthWrite:false});
  for(const [x,y] of [[1.91,2.53],[2.04,2.48],[-2.08,1.14]]){
    const line=mesh(root,new T.PlaneGeometry(.018,.24),gleam,x,y,.014);line.rotation.z=-.61;line.castShadow=false;
  }
  let length=2.9;
  function setLength(value){length=Math.max(1.2,value);}
  function update(phase,u,climb,boarding){
    doors.forEach((d,i)=>d.rotation.y=(i?-1:1)*1.48*boarding);
    const closed=["lock","take_key","ladder","descent","waiting","ascent","unlock","open_window"].includes(phase);
    const cover=phase==="preview"?u:phase==="open_window"?1-u:Number(closed);
    shutter.scale.y=.009+.991*cover;handle.position.set(0,2.80-2.40*cover,.068);
    const locked=["take_key","ladder","descent","waiting","ascent","unlock"].includes(phase);
    const throwAmount=phase==="lock"?u:phase==="unlock"?1-ramp(u,.40,1):Number(locked);
    bolt.position.x=-.28-.18*throwAmount;
    const removed=["ladder","descent","waiting","ascent"].includes(phase);
    const away=phase==="take_key"?u:phase==="unlock"?1-ramp(u,0,.48):Number(removed);
    key.visible=away<.99;
    key.position.set(.05-.36*away,-.005-.22*away,.208+.72*away);
    key.rotation.z=-.78*throwAmount-.19*away;
    const pathPhase=phase==="descent"||phase==="ascent";
    const down=phase==="descent"?ramp(climb,.24,.89):phase==="ascent"?1-ramp(climb,.09,.78):0;
    const extended=phase==="descent"?ramp(climb,0,.22):phase==="ascent"?1-ramp(climb,.82,1):Number(phase==="waiting");
    const lid=phase==="descent"?ramp(climb,0,.20)*(1-ramp(climb,.84,1)):phase==="ascent"?ramp(climb,.02,.22)*(1-ramp(climb,.82,1)):0;
    hatch.rotation.z=lid*1.67;ladder.visible=extended>.005;rail.scale.y=Math.max(.002,length*extended);
    rungs.forEach((r,i)=>{r.position.y=-(i+1)*length/rungCount;r.visible=(i+1)/rungCount<=extended+.001;});
    climber.visible=pathPhase;
    if(pathPhase)poseClimber(-length*down,down,length);
  }
  return {update,setLength,mark,controlPoint(phase,out){return cuePoints[phase].getWorldPosition(out);},targets(phase){return panelTargets[phase]||[];}};
}

// Each pair of stops has a surveyed cable centerline. The hanger follows the
// same curve drawn in the world; passengers keep a level seat throughout.
function makeCableway(valley,stations){
  const {v,mesh,beam,box,paint}=Model,T=THREE,yaw=-.30;
  const near=v(Math.sin(yaw),0,Math.cos(yaw)),right=v(Math.cos(yaw),0,-Math.sin(yaw));
  const docks={hub:v(11,10.3,34)};
  for(const [id,s] of Object.entries(stations)){
    const target=s.framing(null,0).look;
    const dock=s.site.clone().add(v(target.x,0,target.z)).addScaledVector(near,id==="meadow"?5.50:4.15).addScaledVector(right,-.85);
    dock.y=valley.elevation(dock.x,dock.z)+(id==="meadow"?2.12:2.40);docks[id]=dock;
  }
  // The car boards at a timber platform above the main valley station.
  const landing=new T.Group();valley.scene.add(landing);
  landing.position.copy(docks.hub);landing.rotation.y=yaw;
  const timber=Model.wood(0xa9815a);
  for(let i=0;i<12;i++)box(landing,timber,0,-.19,4.49+i*.265,5.80,.32,.25);
  for(const x of [-2.7,2.7])for(const z of [4.56,7.22]){
    box(landing,0x495e58,x,-5.28,z,.25,10.25,.25);
    box(landing,timber,x,.50,z,.09,1.10,.09);
  }
  for(const x of [-2.7,2.7])beam(landing,timber,v(x,1.05,4.55),v(x,1.05,7.22),.054);
  const hanger=near.clone().multiplyScalar(1.75);hanger.y=4.18;
  function point(a,b,u){
    const lift=a==="hub"||b==="hub"?1.8:3.4;
    return docks[a].clone().lerp(docks[b],u).add(v(0,lift*Math.sin(Math.PI*u)**2,0));
  }
  const wireMat=paint(0x394a4c,.48),pylon=paint(0x54706e,.23);
  for(const [a,b] of [["hub","meadow"],["meadow","workshop"],["workshop","hub"]]){
    class Cable extends T.Curve{getPoint(t){return point(a,b,t).add(hanger);}}
    const wire=mesh(valley.scene,new T.TubeGeometry(new Cable(),64,.032,7,false),wireMat);
    wire.castShadow=false;
    const top=point(a,b,.5).add(hanger),side=docks[b].clone().sub(docks[a]);
    const offset=v(side.z,0,-side.x).normalize().multiplyScalar(4.45);
    const mast=top.clone().add(offset);mast.y-=.30;
    const foot=v(mast.x,valley.elevation(mast.x,mast.z),mast.z);
    beam(valley.scene,pylon,foot,mast,.16);
    box(valley.scene,0x9b9b85,foot.x,foot.y+.10,foot.z,.64,.22,.64);
    beam(valley.scene,pylon,mast,top.clone().add(v(0,.19,0)),.11);
    beam(valley.scene,pylon,mast.clone().add(v(0,-1.4,0)),top.clone().addScaledVector(offset,.33),.074);
  }
  return {docks,point,yaw};
}
