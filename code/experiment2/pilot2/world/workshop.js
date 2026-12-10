function makeWorkshop(valley){
  const T=THREE,{v,group,mesh,oval,box,beam,setBeam,tube,casting,marker,feature,paint,wood,ramp,pulse}=Model;
  const site=v(4.4,valley.elevation(4.4,17.4),17.4),root=group(valley.scene,site.x,site.y,site.z);
  const height=1.31,bench=group(root,0,height,0),timber=wood(0xc89461),legwood=wood(0x986441);
  for(let i=0;i<6;i++)box(bench,i%2?timber:wood(0xd5a371),0,-.073,-.70+i*.28,5.18,.145,.268);
  for(const x of [-2.25,2.25])for(const z of [-.57,.57]){
    box(bench,legwood,x,-.72,z,.18,1.32,.18);
    oval(bench,0x6b5641,x,.004,z,.032,.011,.032);
  }
  for(const z of [-.59,.59]){
    box(bench,legwood,0,-.22,z,4.69,.20,.12);box(bench,legwood,0,-.96,z,4.6,.12,.10);
  }
  for(const x of [-2.25,2.25])box(bench,legwood,x,-.91,0,.13,.12,1.27);
  const device=group(bench,-.38,0,0);
  const green=paint(0x277567,.18),cream=paint(0xf1d8a6,.10),brass=paint(0xb97c37,.54),dark=paint(0x374942,.28);
  const panel=green.clone(),baseColor=panel.color.clone(),plum=new T.Color(0xa977ba);
  feature(casting(device,dark,0,.19,0,1.67,.20,.87,.08),"band_color");
  const feet=group(device);feature(feet,"size");
  for(const x of [-.60,.60])for(const z of [-.31,.31]){
    casting(feet,0x765b43,x,.083,z,.28,.15,.22,.04);
    casting(feet,brass,x,.123,z,.27,.045,.235,.014);
  }
  const chassis=group(device),band=feature(group(chassis),"band_color");
  const bandPaint=paint(0x594f43).clone(),brown=bandPaint.color.clone(),blue=new T.Color(0x2487ee);
  const trimPaint=paint(0xbb8d5e).clone(),tan=trimPaint.color.clone(),lightBlue=new T.Color(0xa6ddff);
  casting(band,bandPaint,0,.335,0,1.71,.22,.92,.095);
  casting(band,trimPaint,0,.345,0,1.72,.038,.93,.012);
  // Loft the enamel casting in horizontal sections so it can draw in at the waist.
  const contour=new T.Shape();
  contour.moveTo(-.59,-.395);contour.lineTo(.59,-.395);contour.quadraticCurveTo(.735,-.395,.735,-.25);
  contour.lineTo(.735,.25);contour.quadraticCurveTo(.735,.395,.59,.395);
  contour.lineTo(-.59,.395);contour.quadraticCurveTo(-.735,.395,-.735,.25);
  contour.lineTo(-.735,-.25);contour.quadraticCurveTo(-.735,-.395,-.59,-.395);
  const enamel=new T.ExtrudeGeometry(contour,{depth:.60,steps:20,bevelEnabled:true,bevelSegments:5,
    bevelThickness:.05,bevelSize:.018,curveSegments:8});
  enamel.translate(0,0,-.30);enamel.rotateX(-Math.PI/2);
  const shell=feature(mesh(chassis,enamel,panel,0,.67,0),"color");
  const narrow=y=>1-.55*Math.exp(-((y/.16)**2));
  Model.waistMorph(shell,narrow,0);
  const escutcheon=feature(casting(chassis,cream,0,.67,.402,.93,.39,.067,.10),"color");
  // Cast fan cuts and slotted screws are part of the enamel side panel.
  for(let i=-2;i<=2;i++)casting(escutcheon,green,i*.105,.01,.043,.052,.12+.033*(2-Math.abs(i)),.061,.022);
  for(const x of [-.59,.59])for(const y of [.48,.86]){
    const screw=oval(chassis,brass,x,y,.396,.037,.037,.012);feature(screw,"color");
    const slot=box(chassis,0x5a563e,x,y,.410,.036,.008,.005);slot.rotation.z=.52;feature(slot,"color");
  }
  const lid=feature(group(chassis,0,.965,-.28),"inside");
  casting(lid,cream,0,.047,.29,1.37,.14,.72,.065);
  casting(lid,green,0,.117,.29,1.25,.075,.64,.030);
  for(const x of [-.42,.42])beam(chassis,brass,v(x-.095,.99,-.30),v(x+.095,.99,-.30),.05);
  const ring=feature(group(lid,-.27,.25,.33),"behavior");
  mesh(ring,new T.TorusGeometry(.21,.040,14,46),brass);
  for(let i=0;i<3;i++){const a=i*2*Math.PI/3;beam(ring,brass,v(),v(.185*Math.cos(a),.185*Math.sin(a),0),.019);}
  oval(ring,cream,0,0,.02,.063,.063,.038);
  oval(ring,0xb7563e,.183,0,.035,.042,.042,.045);
  const end=feature(group(chassis,.67,.64,0),"shape");
  for(let i=0;i<3;i++)casting(end,i%2?cream:brass,i*.067,.0,0,.105,.45-i*.055,.67-i*.042,.055);
  casting(end,dark,.186,-.10,.018,.086,.13,.40,.035);
  const tray=feature(group(device,-.78,.59,.01),"purpose");
  casting(tray,brass,-.36,-.019,0,.81,.084,.62,.05);
  for(const z of [-.29,.29])casting(tray,cream,-.37,.039,z,.81,.13,.075,.032);
  casting(tray,brass,-.755,.045,0,.095,.14,.66,.04);
  const rods=group(chassis);
  casting(chassis,dark,0,.715,0,1.18,.095,.65,.05);
  for(const z of [-.277,.277]){
    casting(chassis,brass,0,.826,z,.82,.15,.075,.048);
    for(const x of [-.22,.22])oval(chassis,brass,x,.90,z,.072,.086,.041);
  }
  for(const x of [-.22,.22]){
    const roller=group(rods,x,.91,.01);feature(roller,"inside");
    beam(roller,dark,v(0,0,-.27),v(0,0,.27),.135);
    for(let i=0;i<6;i++)beam(roller,brass,v(0,0,-.235+i*.086),v(0,0,-.204+i*.086),.142);
    box(roller,cream,0,.138,0,.022,.022,.53);
  }
  // The upper casting retracts for the same one-touch inspection as the animal.
  const reedColors=[0xd8a94b,0xc7943e,0xe8bd67];
  const reeds=group(bench,-.38,0,0);
  for(let i=0;i<8;i++){
    const z=-.205+i*.058,y=.68+.011*(i%3),x=-1.63-.06*(i%4);
    const stalk=beam(reeds,reedColors[i%3],v(x,y,z),v(-.65,y+.007,z+.025*Math.sin(i)),.021);
    stalk.userData.startX=stalk.position.x;
  }
  const bundle=group(bench,1.45,.16,-.065);
  for(let i=0;i<8;i++){
    const a=i*2.4,r=.04+.079*Math.sqrt(i/7),x=r*Math.cos(a),y=r*Math.sin(a);
    beam(bundle,i%2?0x986741:0xae7b4f,v(x,y,-.40-i*.014),v(x+.013,y,.40-i*.011),.040);
  }
  // Use the village visitor's original apron, face palette and proportions.
  const person=group(bench,1.62,-height,-.86);person.scale.setScalar(1.55);person.rotation.y=-.30;
  const skin=0xad7254,hair=0x493239,coat=0x367777,apron=0xe5b883;
  for(const s of [-1,1]){
    oval(person,0x41546a,s*.133,.34,0,.105,.32,.113);oval(person,0x73533e,s*.133,.085,.065,.119,.085,.174);
  }
  oval(person,coat,0,.91,0,.269,.43,.169);
  oval(person,apron,0,.79,.093,.235,.34,.109);oval(person,apron,0,1.04,.105,.141,.177,.101);
  for(const s of [-1,1])tube(person,apron,[v(s*.113,1.04,.18),v(s*.135,1.20,.13),v(s*.096,1.25,.016)],.025);
  oval(person,skin,0,1.29,0,.082,.14,.077);
  const face=group(person,0,1.53,0);
  oval(face,skin,0,0,.01,.234,.279,.208);oval(face,hair,0,.147,-.048,.242,.162,.209);
  oval(face,hair,-.055,.236,-.133,.146,.136,.137);
  for(const s of [-1,1]){
    oval(face,skin,s*.223,-.01,.003,.041,.058,.050);oval(face,0x382d35,s*.084,.02,.202,.026,.036,.016);
    oval(face,0xffe6c9,s*.084-.006,.03,.216,.006,.008,.005);
    tube(face,hair,[v(s*.052,.08,.197),v(s*.089,.091,.191),v(s*.128,.084,.175)],.009,9);
  }
  oval(face,skin,0,-.048,.208,.041,.049,.041);tube(face,0x805047,[v(-.049,-.107,.195),v(0,-.117,.199),v(.051,-.106,.195)],.008,10);
  const arms=[-1,1].map(s=>{
    const sleeve=beam(bench,coat,v(),v(0,1,0),.12),arm=beam(bench,skin,v(),v(0,1,0),.08);
    const hand=oval(bench,skin,0,0,0,.088,.083,.070);
    return target=>{
      const shoulder=bench.worldToLocal(person.localToWorld(v(s*.225,1.14,.016)));
      const elbow=shoulder.clone().lerp(target,.53).add(v(s*.09,-.13,.075));
      setBeam(sleeve,shoulder,elbow,.122);setBeam(arm,elbow,target,.080);hand.position.copy(target);
    };
  });
  const anchor=marker;
  const anchors={behavior:anchor(ring,-.10,.15,0),band_color:anchor(band,.51,.31,.465),
    purpose:anchor(tray,-.755,.06,.21),color:anchor(chassis,-.23,.67,.46),
    size:anchor(feet,-.61,.087,.42),shape:anchor(end,.18,.03,.25),inside:anchor(lid,.39,.15,.46)};
  // Each strand travels from loose reed to braid to the binding on the bundle.
  const paths=Array.from({length:3},(_,i)=>{
    const pos=new Float32Array(65*7*3),g=new T.BufferGeometry(),idx=[];
    for(let j=0;j<64;j++)for(let k=0;k<7;k++){
      const a=j*7+k,b=j*7+(k+1)%7;idx.push(a,b,a+7,b,b+7,a+7);
    }
    g.setAttribute("position",new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));g.setIndex(idx);
    const m=mesh(bench,g,reedColors[i]);m.frustumCulled=false;return m;
  });
  let bound=false;
  function cordPoint(q,wrap,ply){
    const twist=q*Math.PI*22+ply*2*Math.PI/3,a=q*Math.PI*3.8-.55;
    const free=v(.48+q*1.28,.53-.46*Math.sin(q*Math.PI/2)+.016*Math.sin(twist),.02+.020*Math.cos(twist));
    const wrapped=v(1.45+(.155+.014*Math.cos(twist))*Math.cos(a),.18+(.145+.014*Math.cos(twist))*Math.sin(a),-.135+.17*q+.010*Math.sin(twist));
    const point=free.lerp(wrapped,wrap);point.y+=.27*Math.sin(Math.PI*wrap)*q;return point;
  }
  function drawCord(length,wrap){
    paths.forEach((m,i)=>{
      m.visible=length>.005;if(!m.visible)return;
      const g=m.geometry,p=g.attributes.position;
      for(let j=0;j<=64;j++){
        const q=j/64,center=cordPoint(q,wrap,i),dir=cordPoint(q+.001,wrap,i).sub(center).normalize();
        const normal=v(0,0,1).cross(dir).normalize(),side=dir.clone().cross(normal);
        for(let k=0;k<7;k++){
          const a=k*2*Math.PI/7,offset=normal.clone().multiplyScalar(.019*Math.cos(a)).addScaledVector(side,.019*Math.sin(a));
          p.setXYZ(j*7+k,center.x+offset.x,center.y+offset.y,center.z+offset.z);
        }
      }
      p.needsUpdate=true;g.computeVertexNormals();g.setDrawRange(0,Math.round(64*length)*42);
    });
  }
  let lastCord="";
  function tick(id,u,time){
    const p=pulse(u),making=id==="purpose",inspect=id==="inside"?p:0;
    device.scale.setScalar(1+(id==="size"?.29*p:0));
    const pinch=id==="shape"?p:0;
    shell.morphTargetInfluences[0]=pinch;
    escutcheon.scale.x=1-.55*pinch;end.position.x=.67-.27*pinch;
    end.rotation.z=.27*pinch;
    panel.color.copy(baseColor).lerp(plum,id==="color"?p:0);escutcheon.material.color.set(0xf1d8a6);
    const bandChange=id==="band_color"?p:0;
    bandPaint.color.copy(brown).lerp(blue,bandChange);
    trimPaint.color.copy(tan).lerp(lightBlue,bandChange);
    ring.rotation.z=id==="behavior"?Math.PI*8*ramp(u,.05,.88):0;
    lid.rotation.x=-1.92*inspect;shell.scale.y=1-.52*inspect;shell.position.y=.67-.15*inspect;
    escutcheon.position.y=.67-.16*inspect;
    rods.children.forEach((r,i)=>r.rotation.z=(making?ramp(u,.03,.57):inspect)*Math.PI*(i?5:-5));
    const feed=making?ramp(u,.04,.48):0;
    reeds.children.forEach((r,i)=>{r.position.x=r.userData.startX+feed*.98;r.visible=feed<.93-i*.004;});
    const wrap=making?ramp(u,.53,.84):Number(bound),length=making?ramp(u,.16,.52):Number(bound);
    const cordKey=length.toFixed(3)+"/"+wrap.toFixed(3);
    if(lastCord!==cordKey){drawCord(length,wrap);lastCord=cordKey;}
    const reach=making?pulse(u,.35,.55,.82,.97):0;
    const tip=cordPoint(1,wrap,0);tip.y+=.065;const brace=v(1.45,.22,.21);
    arms[0](v(1.14,.22,-.45).lerp(tip,reach));arms[1](v(1.95,.18,-.40).lerp(brace,reach));
    face.rotation.y=-.23*reach;face.rotation.x=.045+.23*reach+.016*Math.sin(time*1.7);
  }
  return {site,root,anchors,object:device,tick,setPurposeComplete(value){bound=value;},
    framing(id,u){const wide=id==="purpose"?pulse(u,0,.20,.87,1):0;
      return {look:v(-.63+.78*wide,height+.59,.06),height:2.58+.26*wide,width:4.04+1.45*wide,
        angle:.26,lift:.33+.075*wide};}};
}
