// Rowan rides in the same cabin as the participant and stays aboard at each stop.
function makeVisitor(valley) {
  const T=THREE,{v,group,mesh,box,oval,tube,casting,paint,ramp}=Model;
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
  function makeArm(side){
    // The sleeve follows the shoulder, elbow and wrist as one tapered surface.
    const rings=[[-.07,.024],[0,.094],[.12,.123],[.30,.116],[.45,.104],[.5,.103],
      [.55,.102],[.72,.097],[.88,.086],[.90,.090],[.98,.085],[1,.075]];
    const sides=16,geometry=new T.BufferGeometry(),indices=[];
    const positions=new T.Float32BufferAttribute(rings.length*sides*3,3);
    positions.setUsage(T.DynamicDrawUsage);geometry.setAttribute("position",positions);
    for(let r=0;r<rings.length-1;r++){
      for(let j=0;j<sides;j++){
        const i=r*sides+j,k=r*sides+(j+1)%sides;
        indices.push(i,i+sides,k,k,i+sides,k+sides);
      }
    }
    geometry.setIndex(indices);
    const cuffStart=9*sides*6;
    geometry.addGroup(0,cuffStart,0);geometry.addGroup(cuffStart,indices.length-cuffStart,1);
    const sleeve=mesh(root,geometry,jacket);sleeve.material=[paint(jacket),paint(0x35696c)];
    sleeve.frustumCulled=false;
    const hand=group(root);
    oval(hand,skin,0,.017,0,.061,.064,.046);
    oval(hand,skin,0,.080,0,.078,.088,.049);
    // The rounded fingertips overlap at their bases and follow the palm as a unit.
    const lengths=[.048,.055,.053,.042];
    const fingers=lengths.map((length,i)=>{
      const digit=oval(hand,skin,side*(i-1.5)*.034,.139,0,.023,length,.032);
      digit.rotation.x=.13;digit.rotation.z=-side*(i-1.5)*.055;return digit;
    });
    const thumbBase=oval(hand,skin,0,0,0,.034,.048,.034);
    const thumbPad=oval(hand,skin,0,0,0,.033,.043,.027);
    const up=v(0,1,0);
    function thumbSegment(m,a,b){
      const delta=b.clone().sub(a);m.position.copy(a).lerp(b,.5);
      m.scale.y=delta.length()*.5+.022;m.quaternion.setFromUnitVectors(up,delta.normalize());
    }
    const normal=v(),tangent=v(),across=v(),bend=v(),center=v(),axis=v(),elbow=v(),wrist=v();
    const handX=v(),handY=v(),handZ=v(),basis=new T.Matrix4();
    const upper=.39,lower=.35;
    return (shoulder,goal,pole,direction,palmNormal,pose,grip)=>{
      axis.subVectors(goal,shoulder);
      const reach=T.MathUtils.clamp(axis.length(),.14,upper+lower-.007);
      axis.normalize();wrist.copy(shoulder).addScaledVector(axis,reach);
      bend.copy(pole).addScaledVector(axis,-pole.dot(axis)).normalize();
      const along=(upper*upper-lower*lower+reach*reach)/(2*reach);
      elbow.copy(shoulder).addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,upper*upper-along*along)));
      normal.crossVectors(axis,bend).normalize();
      const upperDir=v().subVectors(elbow,shoulder),lowerDir=v().subVectors(wrist,elbow);
      const turnIn=elbow.clone().addScaledVector(upperDir,-.23),turnOut=elbow.clone().addScaledVector(lowerDir,.23);
      rings.forEach(([t,radius],r)=>{
        if(t<=.385){center.copy(shoulder).addScaledVector(upperDir,2*t);tangent.copy(upperDir);}
        else if(t>=.615){center.copy(wrist).addScaledVector(lowerDir,-2*(1-t));tangent.copy(lowerDir);}
        else{
          const u=(t-.385)/.23;
          center.copy(turnIn).multiplyScalar((1-u)**2).addScaledVector(elbow,2*u*(1-u)).addScaledVector(turnOut,u*u);
          tangent.copy(upperDir).lerp(lowerDir,u);
        }
        across.crossVectors(normal,tangent.normalize()).normalize();
        for(let j=0;j<sides;j++){
          const a=j*2*Math.PI/sides,c=radius*Math.cos(a),d=radius*Math.sin(a);
          positions.setXYZ(r*sides+j,center.x+c*normal.x+d*across.x,center.y+c*normal.y+d*across.y,center.z+c*normal.z+d*across.z);
        }
      });
      positions.needsUpdate=true;geometry.computeVertexNormals();
      hand.position.copy(wrist);handY.copy(lowerDir).normalize().lerp(direction,pose).normalize();
      handX.crossVectors(handY,palmNormal).normalize();handZ.crossVectors(handX,handY);
      hand.quaternion.setFromRotationMatrix(basis.makeBasis(handX,handY,handZ));
      // The palm and curled fingers cradle the reverse. The thumb pad presses the face.
      const base=v(-side*.032,.048,.012).lerp(v(side*.034,.066,.014),grip);
      const joint=v(-side*.059,.084,.027).lerp(v(side*.029,.112,.076),grip);
      const pad=v(-side*.080,.119,.032).lerp(v(-side*.052,.141,.068),grip);
      thumbSegment(thumbBase,base,joint);thumbSegment(thumbPad,joint,pad);
      fingers.forEach((finger,i)=>{
        finger.position.z=-.014*grip;
        finger.rotation.x=.13+(.35+.07*i)*grip;
      });
    };
  }
  const arms=[makeArm(-1),makeArm(1)];
  const paper=group(root),paperInk=sheet(640,416);
  const paperMaterial=new T.MeshBasicMaterial({map:paperInk.tex});
  mesh(paper,new T.PlaneGeometry(.65,.42,24,4),paperMaterial);
  const back=sheet(320,208),backInk=back.ctx;
  backInk.fillStyle="#f6e8bd";backInk.fillRect(0,0,320,208);backInk.fillStyle="#406a5a";
  backInk.font="italic 31px Georgia";backInk.fillText("Rowan",34,101);
  backInk.strokeStyle="#ac9c75";backInk.strokeRect(258,21,37,45);backInk.fillStyle="#c7744f";backInk.fillRect(263,26,27,35);
  back.tex.needsUpdate=true;
  const paperBack=mesh(paper,new T.PlaneGeometry(.65,.42,24,4),new T.MeshBasicMaterial({map:back.tex}),0,0,-.002);
  paperBack.rotation.y=Math.PI;
  for(const [index,page] of paper.children.entries()){
    const pos=page.geometry.attributes.position;
    for(let i=0;i<pos.count;i++){
      const bend=.024*(1-(pos.getX(i)/.325)**2);
      pos.setZ(i,index?-bend:bend);
    }
    page.geometry.computeVertexNormals();
  }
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
  // The address faces the participant. The handwritten side faces Rowan.
  paper.children[0].material=paperBack.material;paperBack.material=paperMaterial;
  const pickup=v(-1.28,1.42,1.06),reading=v(-1.30,1.55,1.02);
  let mode="welcome",site="hub",age=0,speaking=false,gesture=0,hatchPan=0,readCamera=0;
  const target=v(),gaze=v();
  function pointAt(worldPoint){
    root.worldToLocal(target.copy(worldPoint));
    gaze.copy(target).sub(v(-1.31,2.02,.59)).normalize();
  }
  function set(place,phase,message=""){
    mode=phase;site=place;age=0;hatchPan=0;readCamera=0;speaking=false;gesture=0;root.visible=true;setSign(place);writePaper(message);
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
    const target=v(0,mode==="preview"?1.31:1.45,0);
    if(mode==="ladder")target.lerp(v(1.56,.14,1.35),hatchPan);
    if(mode==="receipt")target.lerp(v(-.69,1.52,.58),readCamera);
    const look=root.localToWorld(target);
    const fov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(27))*Math.max(1,1.52/aspect)));
    return {eye,look,fov};
  }
  function tick(dt,reduced,operation=0,climb=0){
    age+=dt;
    const boarding=mode==="welcome"?1:mode==="ride"&&site==="hub"&&!reduced?1-ramp(age,0,.60):0;
    lift.update(mode,operation,climb,boarding);
    const give=reduced?1:ramp(age,.08,1.02),grip=mode==="receipt"?(reduced?1:ramp(age,.97,1.24)):0;
    const liftNote=reduced?1:ramp(age,1.26,2.08);readCamera=reduced?1:ramp(age,.12,1.65);
    const desired=speaking?1:0;
    gesture=reduced?desired:T.MathUtils.damp(gesture,desired,5,dt);
    const point=mode==="preview"?gesture:0,read=mode==="receipt"?give:0;
    // Hold the greeting through the first sentences, then let the hand rest.
    const wave=mode==="welcome"?gesture*(reduced?1:1-ramp(age,4.2,5.4)):0;
    const looking=mode==="message"?.84*(reduced?1:ramp(age,0,.78)):point;
    body.rotation.y=mode==="welcome"?.50:.13+looking*1.27;
    torso.rotation.z=reduced?0:.016*Math.sin(age*1.8);
    const headYaw=T.MathUtils.clamp(Math.atan2(gaze.x,gaze.z)-1.40,-1.15,1.15);
    face.rotation.order="YXZ";
    face.rotation.set(read*.45+looking*Math.asin(-gaze.y),-.07+looking*(headYaw+.07),read*.06);
    const voicing=speaking||age<2.1&&["message","lock","take_key","open_window"].includes(mode);
    mouth.scale.y=.006+(voicing&&!reduced?.024*Math.sin(age*8.5)**2:0);
    const blink=1-.91*Math.exp(-Math.pow(((age+1.3)%4.7-.11)/.056,2));eyes.forEach(e=>e.scale.y=blink);
    root.updateWorldMatrix(true,true);
    if(mode==="receipt"){
      paper.position.lerpVectors(v(.08,.96,2.07),pickup,give).lerp(reading,liftNote);
      paper.rotation.set(-.27-.19*liftNote,.04-.10*liftNote,-.07*(1-give));
    }
    for(const [i,side] of [-1,1].entries()){
      const shoulder=root.worldToLocal(torso.localToWorld(v(side*.26,.51,0)));
      const wrist=root.worldToLocal(body.localToWorld(v(side*.34,.84,.12)));
      const pole=v(side*.74,-.40,-.55),direction=v(0,-1,0),palmNormal=v(-side*.65,0,.70);
      let pose=0;
      if(side<0){
        const swing=reduced?0:Math.sin(age*5.4);
        wrist.lerp(shoulder.clone().add(v(-.36+.035*swing,.40,.13)),wave);
        pole.lerp(v(-1,-.65,.08),wave);direction.lerp(v(-.18+.36*swing,1,.06).normalize(),wave);
        palmNormal.lerp(v(.18,0,1),wave);
        // A relaxed, palm-up reach leads the eye to the site without singling out a feature.
        wrist.lerp(shoulder.clone().add(v(.665,-.125,-.18)),point);
        pole.lerp(v(.14,-1,.25),point);
        const present=v(.80,-.06,-.39).lerp(target.clone().sub(wrist).normalize(),.30).normalize();
        direction.lerp(present,point);palmNormal.lerp(v(.05,.95,.45),point);
        pose=wave+point;
      }
      if(mode==="receipt"){
        const offset=v(side*.347,-.245,-.047).applyQuaternion(paper.quaternion);
        const contact=(give<1?pickup:paper.position).clone().add(offset);
        wrist.lerp(contact,give);
        direction.lerp(v(0,1,0).applyQuaternion(paper.quaternion),give);
        palmNormal.lerp(v(0,0,1).applyQuaternion(paper.quaternion),give);pose=give;
      }
      arms[i](shoulder,wrist,pole,direction.normalize(),palmNormal.normalize(),pose,grip);
    }
    return mode==="receipt"&&liftNote>=1;
  }
  return {root,set,dock,camera,tick,pointAt,mouthPosition(out){return face.localToWorld(out.set(0,-.11,.244));},speaking(value){speaking=value;},setHatchPan(u){hatchPan=u;},mark:lift.mark,controlPoint:lift.controlPoint,targets:lift.targets};
}
