// Rowan rides in the same cabin as the participant and stays aboard at each stop.
function makeVisitor(valley) {
  const T=THREE,{v,group,mesh,box,oval,beam,setBeam,tube,casting,paint,ramp}=Model;
  const root=group(valley.scene),frame=group(root),lift=buildLift(root);
  const trim=paint(0x315a52,.16),brass=paint(0xca9c51,.48);
  const skin=0xb67551, hair=0x3c2929, jacket=0x407e80, scarf=0xd8603b, hat=0xedb653;
  const placeNames={hub:"Willow Valley",meadow:"Willow Meadow",workshop:"Village Workshop"};
  const sheet=(w,h)=>{
    const c=document.createElement("canvas");c.width=w;c.height=h;
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
    return {ctx:c.getContext("2d"),tex};
  };
  const sign=sheet(1024,128);
  box(frame,trim,0,2.77,.15,2.04,.27,.08);
  const signFace=mesh(frame,new T.PlaneGeometry(1.96,.24),new T.MeshBasicMaterial({map:sign.tex}),0,2.77,.193);
  signFace.castShadow=false;
  function setSign(place){
    const c=sign.ctx;c.fillStyle="#28564e";c.fillRect(0,0,1024,128);c.fillStyle="#fff2c9";
    c.textAlign="center";c.textBaseline="middle";c.font="bold 76px Georgia";c.fillText(placeNames[place],512,66,966);sign.tex.needsUpdate=true;
  }

  const body=group(root,-1.31,0,.59);body.scale.setScalar(1.13);
  const hips=group(body),torso=group(body,0,.86,0);
  for(const side of [-1,1]){
    oval(hips,0x324e64,side*.146,.39,0,.126,.39,.148);
    oval(hips,0x694c36,side*.147,.115,.058,.143,.123,.208);
    oval(hips,0x53392e,side*.146,.061,.078,.149,.044,.216);
  }
  oval(torso,jacket,0,.28,0,.33,.46,.226);
  box(torso,0x315963,0,.27,.213,.023,.65,.024);
  for(const y of [.12,.30,.48])oval(torso,brass,.055,y,.215,.019,.019,.012);
  const pocket=casting(torso,0x36706f,-.18,.24,.188,.144,.16,.041,.025);pocket.rotation.z=-.08;
  oval(torso,scarf,0,.646,.014,.222,.109,.191);
  const scarfEnd=oval(torso,scarf,.125,.50,.209,.072,.182,.041);scarfEnd.rotation.z=.21;
  const face=group(torso,0,.932,.012);
  oval(face,skin,0,.0,.019,.284,.337,.253);
  oval(face,hair,0,.118,-.064,.288,.245,.225);
  for(const side of [-1,1]){
    oval(face,skin,side*.268,-.006,0,.054,.075,.048);
    oval(face,hair,side*.248,.082,-.002,.055,.099,.123);
  }
  const eyes=[];
  for(const side of [-1,1]){
    const eye=group(face,side*.106,.052,.238);eyes.push(eye);
    oval(eye,0xfff2db,0,0,0,.046,.052,.022);
    oval(eye,0x342829,.004,0,.022,.027,.037,.012);
    oval(eye,0xfff8e6,-.005,.012,.032,.008,.009,.006);
    tube(face,hair,[v(side*.155,.132,.21),v(side*.105,.144,.24),v(side*.068,.132,.242)],.014,8);
  }
  oval(face,skin,0,-.025,.258,.056,.059,.048);
  tube(face,0x7f4536,[v(-.081,-.108,.228),v(-.012,-.126,.247),v(.071,-.105,.228)],.012,10);
  const mouth=oval(face,0x814636,-.003,-.118,.239,.062,.030,.011);
  oval(face,hat,0,.24,-.015,.315,.17,.283);
  oval(face,0xcb8a37,0,.21,.032,.323,.058,.298);
  oval(face,hat,0,.21,.173,.342,.037,.29);
  // Extend one finger along the line from Rowan’s hand to the actual resting target.
  const finger=beam(root,skin,v(),v(0,1,0),.034),fingertip=oval(root,skin,0,0,0,.034,.034,.034);
  const arms=[-1,1].map(side=>{
    const sleeve=beam(root,jacket,v(),v(0,1,0),.134),cuff=beam(root,0x325d60,v(),v(0,1,0),.119);
    const fore=beam(root,skin,v(),v(0,1,0),.075),palm=oval(root,skin,0,0,0,.10,.119,.077);
    const thumb=oval(root,skin,0,0,0,.044,.066,.044);
    const fingers=side<0?[-1.5,-.5,.5,1.5].map(()=>oval(root,skin,0,0,0,.025,.07,.024)):[];
    return (goal,bend,wave=0,point=0)=>{
      const shoulder=root.worldToLocal(torso.localToWorld(v(side*.272,.50,0)));
      const elbow=shoulder.clone().lerp(goal,.55).add(bend);
      const wrist=elbow.clone().lerp(goal,.43);
      setBeam(sleeve,shoulder,elbow,.13);setBeam(cuff,elbow,wrist,.105);setBeam(fore,wrist,goal,.075);
      palm.position.copy(goal);palm.scale.y=.119-point*.036;
      thumb.position.copy(goal).add(v(-side*(.074+wave*.021),.018+wave*.035,.038));
      for(const [i,digit] of fingers.entries()){
        digit.visible=wave>.06;
        if(!digit.visible)continue;
        const spread=i-1.5;
        digit.position.copy(goal).add(v(spread*.047,.07+wave*(.063-.009*Math.abs(spread)),.003));
        digit.rotation.z=-spread*.12;digit.scale.y=wave*(.083-.012*Math.abs(spread));
      }
    };
  });
  const paper=group(root),paperInk=sheet(640,416);
  const paperMaterial=new T.MeshBasicMaterial({map:paperInk.tex});
  mesh(paper,new T.PlaneGeometry(.65,.42),paperMaterial);
  const back=sheet(320,208),backInk=back.ctx;
  backInk.fillStyle="#f6e8bd";backInk.fillRect(0,0,320,208);backInk.fillStyle="#406a5a";
  backInk.font="italic 31px Georgia";backInk.fillText("Rowan",34,101);
  backInk.strokeStyle="#ac9c75";backInk.strokeRect(258,21,37,45);backInk.fillStyle="#c7744f";backInk.fillRect(263,26,27,35);
  back.tex.needsUpdate=true;
  const paperBack=mesh(paper,new T.PlaneGeometry(.65,.42),new T.MeshBasicMaterial({map:back.tex}),0,0,-.002);
  paperBack.rotation.y=Math.PI;
  function writePaper(message){
    const c=paperInk.ctx;c.fillStyle="#fff2cc";c.fillRect(0,0,640,416);
    c.fillStyle="#356257";c.font="bold 42px Georgia";c.fillText("To Rowan",42,67);
    c.strokeStyle="#c8b88f";c.beginPath();c.moveTo(42,89);c.lineTo(599,89);c.stroke();
    c.font="28px Georgia";let x=42,y=141;
    for(const word of message.split(/\s+/)){
      const w=c.measureText(word+" ").width;if(x>42&&x+w>601){y+=40;x=42;}
      if(y>380)break;c.fillText(word,x,y,555);x+=w;
    }
    paperInk.tex.needsUpdate=true;
  }
  let mode="welcome",site="hub",age=0,speaking=false,gesture=0;
  const target=v(),gaze=v();
  function pointAt(worldPoint){
    root.worldToLocal(target.copy(worldPoint));
    gaze.copy(target).sub(v(-1.31,2.02,.59)).normalize();
  }
  function set(place,phase,message=""){
    mode=phase;site=place;age=0;speaking=false;gesture=0;root.visible=true;setSign(place);writePaper(message);
    paper.visible=phase==="receipt";
  }
  function dock(position,yaw){
    root.position.copy(position);root.rotation.y=yaw;root.updateWorldMatrix(true,true);
    const hatch=root.localToWorld(v(1.72,0,1.03));
    lift.setLength(root.position.y-valley.elevation(hatch.x,hatch.z)-.045);
  }
  function camera(aspect,outside=false){
    if(mode==="welcome"){
      const look=root.localToWorld(v(aspect<1?.32:1.25,1.45,.76));
      const offset=v(2.1,1.04,7.15).applyAxisAngle(v(0,1,0),root.rotation.y);
      return {eye:look.clone().add(offset),look,fov:46};
    }
    if(outside){
      const look=root.localToWorld(v(.3,.78,1.4));
      const offset=v(7.8,.15,6.1).applyAxisAngle(v(0,1,0),root.rotation.y).multiplyScalar(Math.max(1,1.38/aspect));
      return {eye:look.clone().add(offset),look,fov:46};
    }
    // Keep the eye and the horizon fixed within the cabin, even as it docks.
    const eye=root.localToWorld(v(.10,2.55,3.58));
    const look=root.localToWorld(mode==="ladder"?v(.91,.80,.33):v(0,mode==="preview"?1.31:1.45,0));
    const fov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(27))*Math.max(1,1.52/aspect)));
    return {eye,look,fov};
  }
  function tick(dt,reduced,operation=0,climb=0){
    age+=dt;
    const boarding=mode==="welcome"?1:mode==="ride"&&site==="hub"&&!reduced?1-ramp(age,0,.60):0;
    lift.update(mode,operation,climb,boarding);
    const give=reduced?1:ramp(age,0,1.38);
    const desired=speaking?1:0;
    gesture=reduced?desired:T.MathUtils.damp(gesture,desired,5,dt);
    const point=mode==="preview"?gesture:0,read=mode==="receipt"?give:0;
    // Hold the greeting through the first sentences, then let the hand rest.
    const wave=mode==="welcome"?gesture*(reduced?1:1-ramp(age,4.2,5.4)):0;
    body.rotation.y=mode==="welcome"?.50:.13+point*1.27;
    torso.rotation.z=reduced?0:.016*Math.sin(age*1.8);
    const headYaw=T.MathUtils.clamp(Math.atan2(gaze.x,gaze.z)-1.40,-1.15,1.15);
    face.rotation.order="YXZ";
    face.rotation.set(read*.45+point*Math.asin(-gaze.y),-.07+point*(headYaw+.07),read*.06);
    mouth.scale.y=.006+(speaking&&!reduced?.024*Math.sin(age*8.5)**2:0);
    const blink=1-.91*Math.exp(-Math.pow(((age+1.3)%4.7-.11)/.056,2));eyes.forEach(e=>e.scale.y=blink);
    root.updateWorldMatrix(true,true);
    const left=v(-1.65,.99,.79).lerp(v(-1.88,2.28,.86),wave);
    if(wave&&!reduced){left.x+=wave*.16*Math.sin(6.8*age);left.y+=wave*.05*Math.cos(6.8*age);}
    const right=v(-1.0,1.17,.87).lerp(v(-.54,1.49,.10),point);
    finger.visible=fingertip.visible=point>.08;
    if(finger.visible){
      const knuckle=right.clone().add(v(.078,.042,0));
      const tip=knuckle.clone().addScaledVector(target.clone().sub(knuckle).normalize(),.29*point);
      setBeam(finger,knuckle,tip,.034);fingertip.position.copy(tip);
    }
    if(mode==="message")right.lerp(v(-.87,1.26,1.07),.87);
    paper.position.lerpVectors(v(.44,.83,2.15),v(-1.25,1.48,1.03),give);
    if(mode==="receipt"){
      paper.position.y+=.22*Math.sin(Math.PI*give);const turn=reduced?1:ramp(age,1.42,2.26);
      paper.rotation.set(-.55+.32*give,-.16*give+Math.PI*turn,-.11+.16*give);
      left.lerp(paper.position.clone().add(v(-.275,-.12,.011)),give);
      right.lerp(paper.position.clone().add(v(.275,-.12,.011)),give);
    }
    arms[0](left,v(-.12-.13*wave,-.11,.055),wave);arms[1](right,v(.13,-.10,.115),0,point);
    return mode==="receipt"&&give>=1;
  }
  return {root,set,dock,camera,tick,pointAt,speaking(value){speaking=value;},targets:lift.targets};
}
