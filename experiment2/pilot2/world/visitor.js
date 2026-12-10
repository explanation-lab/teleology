// The visitor stays on the public side of a viewing window. The field and the
// window share a scene, so the animal or device behind the glass is the real model.
function makeVisitor(valley) {
  const T=THREE,{v,group,mesh,box,oval,beam,setBeam,tube,casting,wood,paint,ramp}=Model;
  const root=group(valley.scene), frame=group(root);
  const cedar=wood(0xb77a48), railWood=wood(0x996040), trim=paint(0x315a52,.16), brass=paint(0xca9c51,.48);
  const skin=0xb67551, hair=0x3c2929, jacket=0x407e80, scarf=0xd8603b, hat=0xedb653;
  const placeNames={hub:"Willow Valley",meadow:"Willow Meadow",workshop:"Village Workshop"};
  const postLeft=-2.52,postRight=2.45;
  for(let i=0;i<10;i++)box(root,cedar,0,-.095,.05+i*.30,5.5,.18,.288);
  for(const x of [postLeft,postRight]){
    box(root,railWood,x,-1.4,1.7,.16,2.75,.18);
    box(frame,cedar,x,1.48,0,.16,2.98,.20);
    for(const y of [.71,2.87])mesh(frame,new T.SphereGeometry(.035,10,8),brass,x,y,.115);
    const brace=box(frame,railWood,x+(x<0?.22:-.22),2.61,-.03,.115,.68,.15);brace.rotation.z=x<0?-.76:.76;
  }
  box(frame,railWood,-.035,2.99,0,5.19,.18,.25);
  box(frame,trim,-.035,2.855,-.012,5.01,.05,.11);
  box(frame,cedar,-.035,.67,.015,5.0,.15,.29);
  box(frame,trim,-.035,.76,.0,5.0,.04,.15);
  for(const x of [-2.38,-1.78,-1.18,-.58,.02,.62,1.22,1.82,2.35])box(frame,cedar,x,.29,0,.079,.57,.092);
  const glass=mesh(frame,new T.PlaneGeometry(4.86,2.12),new T.MeshBasicMaterial({
    color:0xb4e6e6,transparent:true,opacity:.105,side:T.DoubleSide,depthWrite:false
  }),-.035,1.805,0);
  glass.castShadow=glass.receiveShadow=false;
  const glint=new T.MeshBasicMaterial({color:0xeafffb,transparent:true,opacity:.42,depthWrite:false});
  for(const [x,y,length] of [[1.96,2.57,.25],[2.11,2.55,.13],[-2.13,1.19,.20],[-2.01,1.15,.12]]){
    const strip=mesh(frame,new T.PlaneGeometry(.018,length),glint,x,y,.009);
    strip.rotation.z=-.62;strip.castShadow=false;
  }
  const shutter=group(frame,0,2.84,-.07);
  for(let i=0;i<12;i++){
    const slat=box(shutter,i%2?trim:paint(0x426e60),-.035,-.089-i*.175,0,4.85,.179,.04);
    slat.castShadow=false;
  }
  casting(frame,brass,1.99,.75,.17,.25,.12,.065,.024);
  const sheet=(w,h)=>{
    const c=document.createElement("canvas");c.width=w;c.height=h;
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
    return {ctx:c.getContext("2d"),tex};
  };
  const sign=sheet(1024,128);
  box(frame,trim,0,3.01,.15,2.04,.27,.08);
  const signFace=mesh(frame,new T.PlaneGeometry(1.96,.24),new T.MeshBasicMaterial({map:sign.tex}),0,3.01,.193);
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
  oval(face,hat,0,.24,-.015,.315,.17,.283);
  oval(face,0xcb8a37,0,.21,.032,.323,.058,.298);
  oval(face,hat,0,.21,.173,.342,.037,.29);
  const arms=[-1,1].map(side=>{
    const sleeve=beam(root,jacket,v(),v(0,1,0),.134),cuff=beam(root,0x325d60,v(),v(0,1,0),.119);
    const fore=beam(root,skin,v(),v(0,1,0),.075),palm=oval(root,skin,0,0,0,.10,.119,.077);
    const thumb=oval(root,skin,0,0,0,.044,.066,.044);
    return (goal,bend)=>{
      const shoulder=root.worldToLocal(torso.localToWorld(v(side*.272,.50,0)));
      const elbow=shoulder.clone().lerp(goal,.55).add(bend);
      const wrist=elbow.clone().lerp(goal,.43);
      setBeam(sleeve,shoulder,elbow,.13);setBeam(cuff,elbow,wrist,.105);setBeam(fore,wrist,goal,.075);
      palm.position.copy(goal);thumb.position.copy(goal).add(v(-side*.074,.018,.038));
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
  const ripple=mesh(frame,new T.RingGeometry(.083,.095,32),new T.MeshBasicMaterial({color:0xfff5d1,transparent:true,opacity:0,depthWrite:false}),-.74,1.66,.025);
  ripple.castShadow=false;
  let mode="welcome",site="hub",age=0,closeAt=null;
  function set(place,phase,message=""){
    site=place;mode=phase;age=0;closeAt=null;root.visible=true;setSign(place);writePaper(message);
    paper.visible=phase==="receipt";shutter.visible=phase==="preview"||phase==="message";
  }
  function pose(station){
    if(!station){root.position.set(11,5.3,31);root.rotation.y=.30;return;}
    const f=station.framing(null,0),right=v(Math.cos(f.angle),0,-Math.sin(f.angle)),near=v(Math.sin(f.angle),0,Math.cos(f.angle));
    root.position.copy(station.site).add(v(f.look.x,site==="workshop"?.50:0,f.look.z))
      .addScaledVector(near,site==="workshop"?2.18:1.9).addScaledVector(right,-.75);
    root.rotation.y=f.angle;
  }
  function camera(aspect){
    const scale=Math.max(1,1.45/aspect),look=root.localToWorld(v(-.02,1.46,.05));
    const eye=root.localToWorld(v(.22,2.01,6.02)).sub(look).multiplyScalar(scale).add(look);
    return {eye,look,fov:36};
  }
  function tick(dt,reduced){
    age+=dt;
    const opening=reduced?1:ramp(age,.04,.92),give=reduced?1:ramp(age,0,1.38);
    shutter.scale.y=closeAt!==null?(reduced?1:.01+.99*ramp(age-closeAt,0,.48)):(1-opening)*.99+.01;
    const point=mode==="preview"?1-ramp(age,2.0,3.45):0,read=mode==="receipt"?give:0;
    const wave=mode==="welcome"&&!reduced?1-ramp(age,1.35,2.35):0;
    body.rotation.y=.13+point*1.10;torso.rotation.z=.016*Math.sin(age*1.8);
    face.rotation.set(read*.45,point*.74-.07,read*.06);
    const blink=1-.91*Math.exp(-Math.pow(((age+1.3)%4.7-.11)/.056,2));eyes.forEach(e=>e.scale.y=blink);
    root.updateWorldMatrix(true,true);
    const left=v(-1.65,.99,.79).lerp(v(-1.82,2.07,.92),wave);
    if(wave)left.x+=wave*.105*Math.sin(8*age);
    const right=v(-1.0,1.17,.87).lerp(v(-.74,1.65,.06),point);
    if(mode==="message")right.lerp(v(-.87,1.26,1.07),.87);
    paper.position.lerpVectors(v(.44,.83,2.15),v(-1.25,1.48,1.03),give);
    if(mode==="receipt"){
      paper.position.y+=.22*Math.sin(Math.PI*give);const turn=reduced?1:ramp(age,1.42,2.26);
      paper.rotation.set(-.55+.32*give,-.16*give+Math.PI*turn,-.11+.16*give);
      left.lerp(paper.position.clone().add(v(-.275,-.12,.011)),give);
      right.lerp(paper.position.clone().add(v(.275,-.12,.011)),give);
    }
    arms[0](left,v(-.12,-.11,.055));arms[1](right,v(.13,-.10,.115));
    const tap=mode==="preview"&&age>.75&&age<2.1&&!reduced?(age-.75)/1.35:1;
    ripple.scale.setScalar(.68+tap*2.9);ripple.material.opacity=(1-tap)*.8;
    return mode==="receipt"&&give>=1;
  }
  return {root,set,pose,camera,tick,close(){closeAt=age;shutter.visible=true;}};
}
